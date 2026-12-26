# Chronaxis package and API reference

Chronaxis renders interactive timelines for project releases, deployments, resource bookings, and event histories. Choose the package that matches the host application.

| npm package | Use it for |
| --- | --- |
| [`@chronaxis/core`](https://www.npmjs.com/package/@chronaxis/core) | DOM-free time normalization, layout, and viewport math in Node or the browser |
| [`@chronaxis/browser`](https://www.npmjs.com/package/@chronaxis/browser) | Imperative mounting and navigation in a modern browser |
| [`@chronaxis/react`](https://www.npmjs.com/package/@chronaxis/react) | A React 18.2–19 client component and an imperative ref |
| [`@chronaxis/vue`](https://www.npmjs.com/package/@chronaxis/vue) | A Vue `^3.5.0` client component and an exposed browser instance |
| [`@chronaxis/angular`](https://www.npmjs.com/package/@chronaxis/angular) | A standalone Angular 21 or 22 component with typed outputs and an exposed browser instance |
| [`@chronaxis/svelte`](https://www.npmjs.com/package/@chronaxis/svelte) | A Svelte 5 component with callback props and a `bind:this` handle |
| [`@chronaxis/solid`](https://www.npmjs.com/package/@chronaxis/solid) | A Solid `^1.9.0` component with callback props and a nullable instance ref |

[Vanilla TypeScript quickstart](./vanilla.md) · [React quickstart](./react.md) · [Vue quickstart](./vue.md) · [Angular quickstart](./angular.md) · [Svelte quickstart](./svelte.md) · [Solid quickstart](./solid.md)

## Rows and items

Use unique nonempty IDs within each collection and give each item an existing `rowId`. Use millisecond timestamps, `Date` values, or ISO strings with an explicit time zone for date-times. `TimeRangeInput` requires `end > start`. An item can end at its start or omit `end` to represent a point. Set `overlap: { mode: 'stack' }` at mount to give overlapping items in the same row separate lanes. The default mode is `overlay`.

## Mounting and styles

Import `@chronaxis/browser/styles.css` once in any application that renders a timeline. Call `createTimeline` in a browser with a mounted `HTMLElement`. Use `@chronaxis/browser/runtime` when the import must evaluate without CSS or DOM globals, such as in Node. Give the host a usable width and an accessible name.

Pass the starting range as `range` to `createTimeline`, `initialRange` to React, Svelte, and Solid, `:initial-range` to Vue, or `[initialRange]` to Angular. Use `setRange()`, `fit()`, `zoomIn()`, `zoomOut()`, or `scrollTo()` after mount. In React, use the forwarded `TimelineInstance` ref. In Vue and Angular, use the template reference's `instance`. In Svelte, call `getInstance()` on the `bind:this` handle. In Solid, pass a callback ref that accepts the instance or null. The adapters dispose of the instance on unmount. Call `destroy()` yourself for an imperative mount.

## Data updates and events

`setItems()` replaces items and `setRows()` replaces rows. Use `setData({ rows, items })` when both collections change together. Updates preserve the viewport. In React, Vue, Svelte, and Solid, pass replacement `rows` and `items` arrays through props. In Angular, bind replacement arrays to `[rows]` and `[items]`.

| Browser event or Angular output | React, Svelte or Solid prop | Vue event | Payload |
| --- | --- | --- | --- |
| `itemClick` | `onItemClick` | `@item-click` | Activated `item` from pointer, Enter, or Space |
| `selectionChange` | `onSelectionChange` | `@selection-change` | `selectedItem` or `null`, plus `source` |
| `rangeChange` | `onRangeChange` | `@range-change` | Normalized `range` in milliseconds and `source` |

Browser `timeline.on(event, handler)` returns an unsubscribe function. Custom item and row content callbacks accept DOM `Node`, strings, or `null` as return values. Item snapshots include `id`, `rowId`, normalized `start` and `end`, and any `label` or typed `data` passed in by the caller.

## Compute layout without a browser

Install the standalone Core package.

```sh
npm install @chronaxis/core
```

```ts
import { layoutTimeline, normalizeItems } from '@chronaxis/core';

const scene = layoutTimeline({
  range: { start: 0, end: 100 },
  rows: [{ id: 'release', label: 'Release' }],
  items: normalizeItems([{ id: 'milestone', rowId: 'release', start: 30 }]),
  options: { width: 800, overlap: { mode: 'stack' } },
});

console.log(scene.items);
```
