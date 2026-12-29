# XView5 programming guide

Version 0.1.0 · A browser-native MVVM runtime

XView5 connects ordinary HTML to observable JavaScript objects. Keep presentation in the template, business and presentation state in the ViewModel, and external work in services. It does not introduce a component compiler, JSX, a virtual DOM, a routing system or a required build tool.

[Download the ES module](https://odinhaus.github.io/xview5-showcase/lib/xview5.min.js) · [MIT license](https://odinhaus.github.io/xview5-showcase/lib/LICENSE) · [Live directory demo](https://odinhaus.github.io/xview5-showcase/#demonstration) · [Agent reference](https://odinhaus.github.io/xview5-showcase/llms.txt)

## 1. Get started

Save `xview5.min.js` and an `index.html` next to each other. Add the normal HTML document wrapper, with the following body. Serve the directory via an HTTP server, for example `python -m http.server 8000`, and visit `http://localhost:8000/`. No npm install or bundler is required. Use a single resolved URL for all imports of the runtime.


```html
<div id="app"></div>
<script type="module">
  import { Observable, mount } from "./xview5.min.js";

  const model = new Observable({ name: "World" });
  const view = mount(document.querySelector("#app"), `
    <label>Name <input value="{name}"></label>
    <p>Hello, {name}!</p>
  `, model);

  await view.ready();
</script>
```

[Run the greeting example](https://odinhaus.github.io/xview5-showcase/examples/greeting.html).

The initial property is declared by the Observable constructor. The input's value binding writes changes back to `model.name`; every text consumer of that property updates. Set `model.name = "Ada"` from JavaScript to change the same view. No event wiring or manual DOM updates are needed.

For an external template use `mount(host, "./view.html", model)`. For a reusable compiled template use `compile(htmlOrTemplate)` once and pass the returned definition to each mount. A native template element keeps otherwise inert markup in the document until it is mounted.

## 2. Binding syntax

Bindings are paths and explicit conversion options, not JavaScript expressions. Use an observable computed property or converter for logic.

| Template | Meaning |
| --- | --- |
| `<p>{name}</p>` | Text, escaped as text rather than interpreted as HTML |
| `<input value="{name}">` | Two-way writable text binding |
| `<input type="checkbox" checked="{done}">` | Two-way Boolean binding |
| `<input value="{name; trigger=blur}">` | Write when the field loses focus |
| `<input value="{name; mode=oneWay}">` | Display only; does not write back |
| `<button onclick="{save}">Save</button>` | Call a ViewModel method with its receiver and event |
| `<div data-done="{done}">` | Bind an attribute; ordinary CSS can style it |
| `{person.city; fallback=Unknown; null=Empty}` | Fallback for unresolved path; separate null value |
| `<div x-visible="{enabled}">` | Built-in visibility directive |
| `<div x-datacontext="{person}">{name}</div>` | Change the logical context for a subtree |

Nested paths reconnect if an observable parent changes. A missing writable leaf disables its editor until it is declared. Ordinary unregistered JavaScript properties do not notify. Values for non-checkbox controls are generally strings; a reverse converter can parse numbers.

An event method can be asynchronous. Use ordinary JavaScript control flow in the ViewModel, not expressions such as `{count + 1}` in HTML. Event rejections are reported through the view's error handler.

## 3. Observable state

`new Observable({ ... })` declares fields explicitly. Extend Observable for meaningful ViewModels. Declare later fields using `model.property(name, value)`; call `model.raise(name)` when an external change needs a notification. Plain nested objects are not automatically converted into observables.

```js
const order = new Observable({ quantity: 2, price: 8 });
order.computed("total", ["quantity", "price"],
  () => order.quantity * order.price, { cache: true });

const stop = order.subscribe("total", event => {
  console.log(order.total);
});
order.quantity = 3; // total is now 24
stop();
```

Computed properties take an explicit dependency list. Default getters recompute on read; `cache: true` memoizes until a listed dependency is invalidated. Use paths such as `customer.name` and `lines.[*].amount`. Keep dependencies acyclic and getters pure.

`model.listen(name, handler)` listens to a local notification; `model.subscribe(path, handler)` follows a property path, including replacement of intermediate models. Both return unsubscribe functions. `watch(model, path, handler)` is also exported. Use `model.dispose()` only when your application owns the model and is finished with it.

## 4. Collections and repeated views

Use an ObservableCollection rather than a plain array for reactive collection mutations. Each occurrence has stable identity. Repeating the same value twice still produces two distinct occurrences. `x-repeat` repeats the marked element, while `x-repeat-inner` repeats its children and retains the container.


```html
<div id="app"></div>
<template id="tasks">
  <label>New task <input value="{draft}"></label>
  <button onclick="{add}">Add</button>
  <button onclick="{moveFirst}">Move first to last</button>
  <ul>
    <li x-repeat="{tasks}">
      <label><input type="checkbox" checked="{done}"> {title}</label>
    </li>
  </ul>
  <p>{remaining} remaining</p>
</template>
<script type="module">
  import { Observable, ObservableCollection, compile, mount, transaction }
    from "./xview5.min.js";

  class Tasks extends Observable {
    constructor() {
      super({
        draft: "",
        tasks: new ObservableCollection([
          new Observable({ title: "Write a template", done: false }),
          new Observable({ title: "Mount a view", done: false })
        ])
      });
      this.computed("remaining", ["tasks.[*].done"], () =>
        [...this.tasks].filter(task => !task.done).length);
    }
    add() {
      const title = this.draft.trim();
      if (!title) return;
      transaction(() => {
        this.tasks.push(new Observable({ title, done: false }));
        this.draft = "";
      });
    }
    moveFirst() {
      if (this.tasks.length > 1) this.tasks.move(0, this.tasks.length - 1);
    }
  }

  const model = new Tasks();
  const view = mount(document.querySelector("#app"),
    compile(document.querySelector("#tasks")), model);
  await view.ready();
</script>
```

[Run the task-list example](https://odinhaus.github.io/xview5-showcase/examples/tasks.html).

The row's context is the task, not the Tasks ViewModel. Use `{$parent.draft}` or `{$root.draft}` for an enclosing property. Use `{$index}` for a zero-based index, `{$first}`, `{$last}` and `{$count}` for position, or `{$0}` for the current item itself (including primitives).

Collection operations: `length`, `at(index)`, iteration, `push`, `pop`, `splice`, `clear`, `replaceAt`, `move(from, to)`, `sort(compare)` and `reset(items)`. Move retains surviving DOM identity; reset creates new occurrences. Use `transaction(() => { ... })` or `list.batch(list => { ... })` to publish a synchronous batch. Transactions do not roll back changes and must not return a promise. Await asynchronous work before batching its result.

To refresh keyed data without discarding surviving model and DOM identities, use `reconcile(values, key, update)`. The update callback receives the new data and previous model. Return the old model after patching it to retain its occurrence. Keys must be stable, unique and non-null; duplicate or missing keys are errors.

```js
model.tasks.reconcile(incoming, "id", (data, previous) => {
  return (previous ?? new Observable()).map(data);
});
```

This assumes each existing task and incoming record has a unique id. Add observable fields at creation or through map. A filter projection `list.project(item => !item.done, ["done"])` is a live derived collection; dispose the projection when finished and do not mutate it. `observeItems(paths, handler)` watches individual member values and returns a teardown function.

## 5. Compose views at runtime

The template source and its data context are independent. This is useful when the same record needs different presentations. A nested `x-view` can use a trusted URL, trusted markup string, native template or compiled definition.


```html
<div id="app"></div>
<template id="workspace">
  <label>Presentation
    <select value="{mode}">
      <option value="summary">Summary</option>
      <option value="edit">Edit</option>
    </select>
  </label>
  <x-view src="{editorTemplate}" context="{person}"></x-view>
</template>
<script type="module">
  import { Observable, compile, mount } from "./xview5.min.js";

  const model = new Observable({
    mode: "summary",
    person: new Observable({ name: "Taylor" })
  });
  model.computed("editorTemplate", ["mode"], () =>
    model.mode === "edit"
      ? '<label>Name <input value="{name}"></label>'
      : '<p>Name: {name}</p>');

  const view = mount(document.querySelector("#app"),
    compile(document.querySelector("#workspace")), model);
  await view.ready();
</script>
```

[Run the composition example](https://odinhaus.github.io/xview5-showcase/examples/composition.html).

The source is chosen from known application-owned templates. Editing changes the shared person object; switching the presentation replaces the nested view, not the person model. The host also accepts an observable URL, resolved relative to an external declaring template or the document base for inline markup. Add `shadowed="true"` to a nested x-view for an open shadow root.

For a standalone declarative host, load the module once and use `<x-view src="./workspace.html"></x-view>`. The external template can declare its model with a named constructor, for example:

```html
<template x-datacontext="{#workspace}">
  <x-binding id="workspace" from="./workspace.js"
             export="Workspace" create></x-binding>
  <p>{title}</p>
</template>
```

Here workspace.js must export a zero-argument Workspace constructor with an observable title. Created instances are owned by the declaring scope. Borrowed models and imported exports are not. Constructor arguments can be supplied by nested x-binding nodes as snapshots. Use explicit closing tags for x-binding and x-view.

## 6. Converters, names and directives

A converter is a synchronous transformation; register it in mount options or import a named converter with x-binding. `modelToView` and `viewToModel` support reversible conversion for two-way fields.

```js
const options = {
  converters: {
    Upper: value => String(value ?? "").toUpperCase(),
    Numeric: {
      modelToView: n => String(n),
      viewToModel: text => {
        if (text.trim() === "" || !Number.isFinite(Number(text)))
          throw RangeError("Enter a number");
        return Number(text);
      }
    }
  }
};
```

```html
<p>{name; converter=Upper}</p>
<input value="{quantity; converter=Numeric; trigger=blur}">
```

Pass options as the fourth argument to mount. A converter can receive reactive arguments, e.g. `{price; converter=Format({currency})}`; register Format yourself. The built-ins are And, Or and Not. For aggregate converters over collection members, declare `observe=amount` or use an explicit computed dependency.

Named bindings are lexical and reused within a compiled scope:

```html
<x-binding id="displayName" path="name" converter="Upper"></x-binding>
<h3>{#displayName}</h3>
<p>Selected: {#displayName}</p>
```

The same Upper converter registration is required. A nested context or repeat can establish a new scope. Use `$parent`, `$parent(2)`, `$root`, `$ancestor(Type)` and `$scope(label)` for logical ancestry; declare scopes with `x-scope="label"`. Use `x-ref="search"` and `{$element(search).value}` for a referenced element's supported properties. `view.refs` exposes top-level refs.

### Multi-binding: combine observable inputs

Multi-binding is a first-class feature. A single binding can combine several independently changing inputs, with a synchronous converter producing the target value. Inputs can be ordinary paths, paths in other logical contexts, nested expressions, named values and literals. Unlike concatenating several interpolated strings, the converter receives the actual input values as arguments.

For example, start with an Observable containing quantity and unitPrice, and register a Multiply converter. Either property can change the result:

**Inline**

```html
<output>{[ {quantity}, {unitPrice} ]; converter=Multiply}</output>
<!-- Equivalent alternative forms -->
<output>{args=[{quantity}, {unitPrice}]; converter=Multiply}</output>
<output>{quantity; converter=Multiply({unitPrice})}</output>
```

**Named, reusable declaration**

```html
<x-binding id="total" converter="Multiply">
  <x-binding path="quantity"></x-binding>
  <x-binding path="unitPrice"></x-binding>
</x-binding>
<output>{#total}</output>
<p>Amount due: {#total}</p>
```

Both forms use the same binding grammar. The named result is evaluated within its declaration scope and shared by its consumers; two separate inline expressions may evaluate separately. Inside a repeated row, a named declaration belongs to that occurrence; outside the repeat, it can be shared by the rows.

To mount the examples, import Observable and mount, construct `new Observable({ quantity: 2, unitPrice: 12.5 })` and register the converters below in `mount(host, template, model, { converters })`. The template is the trusted markup above.

```js
function number(text) {
  const n = Number(text);
  if (!String(text).trim() || !Number.isFinite(n) || n < 0)
    throw RangeError("Enter a nonnegative number");
  return n;
}

const converters = {
  NumberValue: { modelToView: String, viewToModel: number },
  Multiply: {
    modelToView: (quantity, price) => quantity * price,
    viewToModel: (total, price) => {
      if (price <= 0) throw RangeError("Price must be positive");
      return number(total) / price;
    }
  }
};
```

**Reverse conversion**

Because Multiply supplies viewToModel, the shared named result can also be used as an editable field:

```html
<input value="{#total; mode=twoWay; trigger=blur}">
```

Editing an amount of 50 at a unit price of 12.5 writes quantity = 4. It does not write to unitPrice. In a multi-binding, reverse conversion targets **only the first input**; other inputs are supplied as current parameters. A non-writable first input or a missing inverse prevents two-way binding. All stages of a converter pipeline need inverses to support reverse conversion. Throw RangeError for invalid input to keep the invalid draft and native validity feedback.

**Nested bindings and shared conditions**

Inputs can themselves be bindings with converters. For example, an editing rule uses two independently observable flags, not a computed field written for this one control:

```html
<input value="{notes}"
       x-enabled="{[ {editingAllowed}, {locked; converter=Not} ]; converter=And}">
```

Or declare the condition once with child bindings and reuse it on multiple controls:

```html
<x-binding id="canEdit" converter="And">
  <x-binding path="editingAllowed"></x-binding>
  <x-binding path="locked" converter="Not"></x-binding>
</x-binding>
<input value="{notes}" x-enabled="{#canEdit}">
<textarea value="{description}" x-enabled="{#canEdit}"></textarea>
```

Here Not is evaluated for locked, then And combines editingAllowed and the inverted flag. Both are built-in converters. These presentation conditions do not enforce service authorization.

**Argument order and literal inputs**

A parent path, if present, supplies the first argument. Child declarations supply subsequent arguments in document order (or use args=[...] in list order). Arguments in converter parentheses follow those inputs. Child expressions can have their own sources, converters, fallback or null values. Choose either args or child declarations; do not mix them. For instance, if you register a formatter named Fixed that accepts a number and a digit count:

```html
<x-binding id="formatted" path="#total" converter="Fixed">
  <x-binding value="2" type="number"></x-binding>
</x-binding>
<output>{#formatted}</output>
```

The equivalent inline pipeline is `{[ {quantity}, {unitPrice} ]; converter=Multiply | Fixed(2)}`. Each stage receives the preceding result and its own parameters. A literal of type number, boolean or null is not a second reactive model property.

[Run the multi-binding example](https://odinhaus.github.io/xview5-showcase/examples/multibinding.html) — change either source, edit the derived total to reverse-convert into quantity, and toggle the nested editing condition.

Built-in directives include `x-enabled`, `x-visible`, `x-focus`, `x-scroll` and `x-ref`. Register custom directives under their x-attribute name in mount options. For example:

```js
const options = {
  directives: {
    "x-select-on-focus": ({ element, signal }) => {
      element.addEventListener("focus", () => element.select(), { signal });
    }
  }
};
```

Then use `<input value="{name}" x-select-on-focus>`. A directive function can return cleanup; a descriptor can provide mounted, updated and disposed hooks. The directive context includes element, value, previousValue, context, view, scope and signal. Bind presentation facts to classes, data attributes and CSS custom properties rather than modifying styles in the ViewModel.

## 7. Data mapping and asynchronous actions

`model.map(data, fields)` patches an existing model. A Mapper stores reusable conversion rules. Validate and allowlist externally supplied data before mapping; a mapping schema is not an allowlist.

```js
import { Mapper, Observable } from "./xview5.min.js";
class Line extends Observable {}
const mapper = new Mapper({
  lines: { itemType: Line, key: "id", fields: { amount: Number } }
});
const order = new Observable();
mapper.map(order, { lines: [{ id: 1, amount: "4" }] });
const first = order.lines.at(0);
mapper.map(order, { lines: [{ id: 1, amount: "8" }] });
// order.lines.at(0) === first; first.amount === 8
```

`model.snapshot()` returns writable declared data as ordinary objects and arrays, with ISO date strings. `model.clone()` makes independent data using compatible zero-argument constructors. Neither copies subscriptions, service references or runtime-added computed definitions.

For async data use `await model.mapAsync(source, fields, {signal})` or `await mapper.mapAsync(model, source, {signal})`. Pass cancellation to fetch as well; validate payloads. For a latest-result-wins read, create a separate `latest()` operation for that purpose:

```js
import { latest } from "./xview5.min.js";
const load = latest();
view.scope.add(load.cancel);
await load(signal => service.getRecord(id, signal),
  result => { model.person = result; });
```

This fragment assumes an existing view, model and application service. A new invocation supersedes the previous result. It does not undo external side effects; serialize or otherwise coordinate writes in the service layer.

## 8. Mount, synchronize, inspect and dispose

| Public API | Purpose |
| --- | --- |
| `compile(htmlOrTemplate, base?)` | Compile a trusted HTML string or native template for reuse |
| `mount(element, source, model, options?)` | Return a view handle immediately; the supplied model is borrowed |
| `await start(element, source, Model, options?)` | Create and own a model, await startup hooks; pass options.services to its constructor |
| `new Templates({limit, load})` | Reuse definitions by URL; optional load(url, signal) returns template markup |
| `await view.flush()` | Drain scheduled synchronous DOM work |
| `await view.ready()` | Also await active template and setup work |
| `view.errors`, `view.diagnostics()` | Errors and numerical runtime diagnostics |
| `view.scope.add(cleanup)` | Register owned cleanup for disposal |
| `view.dispose()` | Remove view-owned nodes and release view-owned subscriptions/resources |
| `new Scope(parent?)` | Own teardown callbacks and an AbortSignal |
| `new Delegate()` | Subscribe handlers with optional receiver; await invoke(...args); false stops sequence |

Use the same view handle for synchronization and teardown. A mount can borrow a shared model; disposing it does not dispose that model. A model created via start is owned by the view. Its optional hooks are initialize(), onMounted(view), onReady(view), and synchronous dispose(). Within lifecycle hooks use flush, not ready, to avoid waiting on the hook itself.

```js
const view = mount(host, plan, model, {
  inspect: true,
  onError(error, details) {
    console.error(details.phase, error);
  }
});
await view.ready();
if (view.errors.length) throw view.errors[0];
model.name = "Updated";
await view.flush();
console.table(view.diagnostics());
view.dispose();
```

This fragment assumes host, plan, model and the mount import already exist. ready does not await arbitrary application work, and neither synchronization method measures subsequent layout or paint. With inspect enabled, template-created DOM elements expose dataContext, parentContext, rootContext and bindingContext for debugging; leave it off in normal production use.

## 9. Security and validation

Only application-controlled, trusted strings may be used as HTML/templates, including raw `x-html`, double-brace bound markup and module imports. Normal single-brace text bindings are data, not HTML. Do not feed user-entered strings directly into template compilation or construct module URLs from untrusted input. Presentation directives do not implement authorization; enforce access in services. Dispose your application-owned subscriptions, projections and controllers explicitly.

Run the four linked examples and exercise the [directory demonstration](https://odinhaus.github.io/xview5-showcase/#demonstration) before adding more complexity. For testing, await ready after mounting and flush after a synchronous mutation; check actual rendered text, write-back, row identity, subscriptions and disposal. Observe errors separately from timing. The distributed v0.1.0 module was qualified with Node state/reactivity checks and Chromium browser regressions; Firefox and WebKit were not qualified for this distribution. Historic benchmark figures were measured on earlier builds, not the minified release.

The released runtime is MIT-licensed. This guide documents its public interface; the editable framework and original internal test harness are not part of the distribution.
