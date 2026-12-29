# XView5

A browser-native MVVM framework built around ordinary HTML, JavaScript and CSS.

## Origin: one product, different customer experiences

XView originated at InfuseFlow, where a commercial application needed to support customer-specific portions of record detail screens. The business problem was how to accommodate those differences without maintaining a separate application or release pipeline for every customer.

The approach was to use a reverse proxy to deliver the appropriate customer-specific HTML template, then bind it at runtime to the application's existing ViewModels and behavior. Presentation could vary while the shared product remained common. Ordinary HTML, JavaScript and CSS also offered a simpler authoring experience than requiring each customization to participate in a TypeScript-heavy build process.

XView4 emerged from that need. XView5 develops the same architectural idea into a more general browser-native MVVM framework, with a single ES module, reusable template instructions, targeted DOM updates and scoped ownership of bindings and dynamically composed views.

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

[View the interactive case study](https://odinhaus.github.io/xview5-showcase/) — architecture, interactive benchmark comparisons, heap analysis, methodology and a practical demonstration concept.

[Aggregate benchmark data](data/benchmark-results.json) — reported medians, observed ranges, paired changes and per-occurrence memory estimates used for the visualizations.

## Measurement notes

- Historical comparison: headless Chromium 158.0.8127.0, six measured rounds; synthetic lists of 1,000 and 10,000 rows.
- X507: 20 paired trials for list operations and 10 pairs for full disposal; separate heap probes.
- Timings end at DOM commit and exclude subsequent layout and paint, startup, input events and service calls.
- Heap estimates exclude browser-native DOM memory and do not measure peak process memory.
- Adapter choices, small samples, garbage collection and host load limit generalization.

## Demonstration

A proposed synthetic directory walkthrough would show a field edit, a keyed reorder, a dynamically composed editor, and view disposal, alongside actual node-identity and cleanup checks. The case study contains a clearly labeled concept illustration; a recorded or supervised demonstration of the actual framework can follow.

---

This portfolio repository contains architecture notes and aggregate benchmark evidence from December 26, 2026. The underlying framework and benchmark harness remain private.
