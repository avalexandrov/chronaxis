# `@chronaxis/browser`

Accessible interactive DOM/SVG timelines powered by `@chronaxis/core`.

[Complete Vanilla TypeScript quickstart](https://avalexandrov.github.io/chronaxis/guide/vanilla/)

The `@chronaxis/browser` entry loads the base stylesheet. The stylesheet is also available as `@chronaxis/browser/styles.css` for explicit imports.

Overlap defaults to the backwards-compatible `overlay` mode. `stack` gives same-row concurrent items separate vertical lanes and expands rows automatically; use `laneGap` to override its 4px default. This is creation-time layout configuration.

Import `@chronaxis/browser/runtime` only when a CSS-free, Node-import-safe entry is required. Mounting requires a modern browser. See the [repository README](https://github.com/avalexandrov/chronaxis#readme) for API, styling, accessibility, and browser support details.

## Coding agents

Install the Chronaxis skill in your project for package selection and integration examples.

```sh
npx skills add avalexandrov/chronaxis --skill chronaxis
```
