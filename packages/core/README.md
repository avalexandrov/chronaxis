# `@chronaxis/core`

DOM-independent timeline normalization, scale, ruler, layout, and viewport math.

[Package and API reference](https://avalexandrov.github.io/chronaxis/guide/api/)

```ts
import { layoutTimeline, normalizeItems } from '@chronaxis/core';

const scene = layoutTimeline({
  range: { start: 0, end: 100 },
  rows: [{ id: 'row', label: 'Row' }],
  items: normalizeItems([{ id: 'item', rowId: 'row', start: 10, end: 30 }]),
  options: { width: 800, overlap: { mode: 'stack' } },
});
```

`overlap` defaults to overlay behavior. With `mode: 'stack'`, the core assigns deterministic, per-row temporal lanes before viewport culling and expands rows as needed; touching ranged intervals may reuse a lane. The package is ESM-only, has no runtime dependencies, and does not reference browser or framework APIs. See the [repository README](https://github.com/avalexandrov/chronaxis#readme) for the complete package overview.

## Coding agents

Install the Chronaxis skill in your project for package selection and integration examples.

```sh
npx skills add avalexandrov/chronaxis --skill chronaxis
```
