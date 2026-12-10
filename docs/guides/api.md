# Chronaxis package and API reference

Chronaxis renders interactive timelines for project releases, deployments, resource bookings, and event histories. Choose the package that matches the host application.

| Package | Use it for |
| --- | --- |
| `@chronaxis/core` | DOM-free time normalization, layout, and viewport math in Node or the browser |
| `@chronaxis/browser` | Imperative mounting and navigation in a modern browser |
| `@chronaxis/react` | A React 18.2–19 client component and an imperative ref |
| `@chronaxis/vue` | A Vue `^3.5.0` client component and an exposed browser instance |

[Vanilla TypeScript quickstart](./vanilla.md) · [React quickstart](./react.md) · [Vue quickstart](./vue.md)

## Rows and items

Use unique nonempty IDs within each collection and give each item an existing `rowId`. Use millisecond timestamps, `Date` values, or ISO strings with an explicit time zone for date-times. `TimeRangeInput` requires `end > start`. An item can end at its start or omit `end` to represent a point. Set `overlap: { mode: 'stack' }` at mount to give overlapping items in the same row separate lanes. The default mode is `overlay`.

## Mounting and styles

Import `@chronaxis/browser/styles.css` once in any application that renders a timeline. Call `createTimeline` in a browser with a mounted `HTMLElement`. Use `@chronaxis/browser/runtime` when the import must evaluate without CSS or DOM globals, such as in Node. Give the host a usable width and an accessible name.

Pass the starting range as `range` to `createTimeline`, `initialRange` to React, or `:initial-range` to Vue. Use `setRange()`, `fit()`, `zoomIn()`, `zoomOut()`, or `scrollTo()` after mount. In React, use the forwarded `TimelineInstance` ref. In Vue, use the template ref's `instance`. The adapters dispose of the instance on unmount. Call `destroy()` yourself for an imperative mount.

## Data updates and events

`setItems()` replaces items and `setRows()` replaces rows. Use `setData({ rows, items })` when both collections change together. Updates preserve the viewport. In React and Vue, pass replacement `rows` and `items` arrays through props. In particular, Vue watches the array references.

| Browser event | React prop | Vue event | Payload |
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
