# Using XView5 in applications

This public repository is a portfolio case study and the MIT-licensed XView5 0.1.0 browser runtime distribution; it is not the editable framework source repository.

- Read [the agent reference](docs/llms.txt) for the actual exported API, template grammar, ownership rules and verification steps.
- Read [the programming guide](GUIDE.md) for complete examples and usage patterns.
- Import only [docs/lib/xview5.min.js](docs/lib/xview5.min.js) (copy alongside your application); use ordinary HTML, CSS and native JavaScript modules. All imports must resolve to one runtime URL.
- Use the runnable public examples in [docs/examples/](docs/examples/), especially [greeting](docs/examples/greeting.html), [tasks](docs/examples/tasks.html), [composition](docs/examples/composition.html) and [multi-binding](docs/examples/multibinding.html).
- Use multi-binding when one target depends on multiple inputs; prefer a named x-binding if its result is reused. Reverse writes target only the first input. See the agent reference for grammar and examples.
- Keep state explicit: declare observable properties, explicit computed dependencies and ObservableCollection mutations. Use actual binding syntax rather than borrowing unsupported APIs from other frameworks.
- Validate runtime behavior locally over HTTP. Await view.ready() after mount and view.flush() after synchronous state changes. Check view.errors, DOM identity and disposal; inspect is for development. Keep HTML/template/module sources trusted and services responsible for security.
- For documentation maintenance, GUIDE.md is the human guide source; keep its static rendered counterpart docs/guide/index.html, llms.txt and examples consistent with the version actually distributed.
- Do not change the runtime artifact, claim untested support, or infer access to private implementation or internal tests.

The case study and archived benchmark data are not runtime correctness tests.
