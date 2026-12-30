# XView5

A browser-native MVVM framework built around ordinary HTML, JavaScript and CSS.

[Download XView5 v0.1.0](https://odinhaus.github.io/xview5-showcase/lib/xview5.min.js) · [Try the live demo](https://odinhaus.github.io/xview5-showcase/#demonstration) · [Read the case study](https://odinhaus.github.io/xview5-showcase/)

## Using XView5

[Programming guide](GUIDE.md) · [Web guide](https://odinhaus.github.io/xview5-showcase/guide/) · [Agent reference](docs/llms.txt) · [Live examples](https://odinhaus.github.io/xview5-showcase/#usage)

Start with a single HTML file, a native ES module and an Observable. The guide includes complete runnable examples for two-way binding, [multi-binding](https://odinhaus.github.io/xview5-showcase/examples/multibinding.html), list editing and runtime view composition.

## Origin: one product, different customer experiences

XView began with a commercial problem at InfuseFlow. We had a common healthcare application, but customers wanted different versions of individual sections of their record detail screens. Our original TypeScript frontend accumulated customer-specific conditional code. Over time, it became increasingly difficult to change one customer's experience without having to reason about everyone else's. Maintaining separate builds for each customer would have created a different version of the same problem.

I built XView4 alongside a custom reverse proxy. Rather than embedding every customer variation in the shared application, the proxy could select the appropriate HTML template, ViewModel, or both, based on configuration. If only the layout differed, we could deliver a different template against the existing ViewModel. If behavior differed, we could deliver a different ViewModel as well. The application assembled these pieces at runtime using ordinary HTML, JavaScript and CSS.

### From engineering work to support work

At InfuseFlow, we took the idea further. Views and ViewModel definitions could be represented as data and associated with individual states in the application's workflow system. An administrative interface allowed the support team to configure the supported variations instead of asking engineering to implement each one in shared application code.

This was before generative AI. The important result wasn't just a simpler frontend framework; it was a change in who could deliver a customer-specific solution. Engineering could focus on improving the common product while support could address more of the customers' individual workflow requirements.

### Why this matters for teams and agents

An independently composed view and its ViewModel form a small, well-defined unit of engineering work. Developers can work on related changes within that boundary, with shared interfaces rather than an ever-growing set of customer-specific conditions. The same architectural property is useful when coordinating AI agents: each can work on a bounded piece of an application while the broader product remains coherent.

XView5 carries those lessons forward into a general browser-native MVVM framework. It provides reusable template instructions, targeted DOM updates and scoped ownership of bindings and dynamically composed views in a single ES module. InfuseFlow's reverse proxy, workflow engine and administrative interface were application-specific; they are not components of the XView5 distribution.

## Architecture

- **View:** declarative HTML templates, native DOM and CSS.
- **ViewModel:** explicit observable properties, computed dependencies and asynchronous actions.
- **Services:** domain operations and data access, independent of rendering.
- **Runtime:** compiles templates once, mounts scoped occurrences, updates affected targets and releases resources on disposal.

The focus is on data-intensive applications, predictable composition and lifecycle behavior, rather than providing a complete application platform.

## Performance

A synthetic keyed-list benchmark compared XView5, React, Vue, Angular, Solid and Svelte in Chromium. At 10,000 rows, XView5 recorded the lowest median first-to-last move, middle insertion and removal times among the six tested adapters. Bulk population and clearing were areas for improvement.

![Historical six-framework keyed-list performance: 10,000 rows, selected operations. The dots indicate median milliseconds and whiskers indicate observed min–max ranges.](assets/keyed-list-performance.png)

These measurements describe the tested implementations and workload, not a universal framework ranking. The full case study includes both list sizes, all seven operations and their observed ranges.

## Reducing the cost of bindings

A follow-up experiment, X507, compared shared display instructions with the already optimized PR 5 baseline. Eligible mounted copies share a compiled plan while retaining their own DOM targets and previous values.

![X507: 10,000-row mounted JavaScript heap declined from 34.05 to 24.11 MB; median timing results were mixed.](assets/x507-memory-and-timing.png)

Additional live JavaScript heap fell **29.2%** for the 10,000-row, three-field fixture, including static row scaffolding. The estimated binding increment fell **41.0%** after subtracting matched static markup.

Timing results were less conclusive: pooled median full disposal time fell 15.6%, while clearing a still-mounted 10,000-row list was 6.0% slower. The memory and cleanup improvements justified retaining the change within its eligible scope.

## Case study

[View the interactive case study](https://odinhaus.github.io/xview5-showcase/) — architecture, interactive benchmark comparisons, heap analysis, methodology and a live runtime demonstration.

[Aggregate benchmark data](data/benchmark-results.json) — reported medians, observed ranges, paired changes and per-occurrence memory estimates used for the visualizations.

## Measurement notes

- Historical comparison: headless Chromium 158.0.8127.0, six measured rounds; synthetic lists of 1,000 and 10,000 rows.
- X507: 20 paired trials for list operations and 10 pairs for full disposal; separate heap probes.
- Timings end at DOM commit and exclude subsequent layout and paint, startup, input events and service calls.
- Heap estimates exclude browser-native DOM memory and do not measure peak process memory.
- Adapter choices, small samples, garbage collection and host load limit generalization.

## Distribution

Version **0.1.0** is available as a single, dependency-free ES module, minified to **47.8 kB** (18.4 kB gzip). There is no build step required to use it.

[Download xview5.min.js](https://odinhaus.github.io/xview5-showcase/lib/xview5.min.js) · [MIT license](docs/lib/LICENSE)

Save the module alongside an HTML file, serve the directory over HTTP, and import it:

```html
<div id="app"></div>
<script type="module">
  import { Observable, compile, mount } from "./xview5.min.js";

  const model = new Observable({ message: "Hello XView5" });
  const view = mount(document.querySelector("#app"),
    compile("<p>{message}</p>"), model);
  await view.flush();
  model.message = "Updated";
</script>
```

The minified distribution passed 26 state/reactivity regression tests, a standalone-module check, and all 64 Chromium browser cases, including the reference applications and lifecycle soak tests. Firefox and WebKit were not qualified for this release. The archived comparative benchmarks were not rerun against the minified artifact.

## Demonstration

[Open the live directory demo](https://odinhaus.github.io/xview5-showcase/#demonstration) — populate synthetic lists, edit individual records, batch-update, move, insert, remove, clear and dispose views. Local operation-through-flush timings and DOM identity checks use the actual distributed runtime, not simulated measurements. The interactive demonstration is embedded directly in the case study.

---

This portfolio repository contains architecture notes and aggregate benchmark evidence from December 26, 2026. The MIT license applies to the distributed runtime, not the portfolio documentation or benchmark assets. Editable framework sources, internal tests and the original benchmark harness remain private.
