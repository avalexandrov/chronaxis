# Chronaxis

Framework-agnostic timelines for the web.

Chronaxis is a TypeScript library for interactive timeline and chart-style interfaces, usable directly in the browser or through React, Vue, Angular, Svelte, or Solid adapters. Its framework-independent core keeps time, layout, and viewport logic separate from DOM rendering.

**[Explore the interactive demos and guides](https://avalexandrov.github.io/chronaxis/)**

[Package and API reference](docs/guides/api.md) · [Release documentation](docs/guides/versions.md) · [Plain-text documentation index](https://avalexandrov.github.io/chronaxis/llms.txt)

Install the [Chronaxis integration skill](skills/chronaxis/SKILL.md) in your project to give coding agents package selection and setup instructions.

```sh
npx skills add avalexandrov/chronaxis --skill chronaxis
```

[![npm version](https://img.shields.io/npm/v/%40chronaxis%2Fbrowser.svg)](https://www.npmjs.com/package/@chronaxis/browser)
[![weekly downloads](https://img.shields.io/npm/dw/%40chronaxis%2Fbrowser.svg)](https://www.npmjs.com/package/@chronaxis/browser)

![Chronaxis project timeline showing overlapping work arranged in separate stack lanes](docs/assets/chronaxis-preview.png)

## Interactive site

The public-facing site source is in [`site/`](site/). Build all static pages and the existing Vanilla, React, Vue, Angular, Svelte, and Solid live demos with `npm run build:site` (also included in `npm run build`); the deployable output is `site/dist/`. Set `SITE_BASE=/chronaxis/` when building for a repository subpath. The site is published at [avalexandrov.github.io/chronaxis](https://avalexandrov.github.io/chronaxis/).

## Why Chronaxis?

- **Framework-agnostic by design.** `@chronaxis/core` owns time, layout, and viewport math without depending on the DOM or a UI framework.
- **A real browser API.** Use `@chronaxis/browser` directly from vanilla TypeScript or JavaScript; React is optional.
- **A thin React adapter.** `@chronaxis/react` manages the same browser timeline instance instead of maintaining a separate implementation.
- **A thin Vue adapter.** `@chronaxis/vue` mounts that same instance and synchronizes changed collections through `setData()`.
- **Angular 21 and 22.** The [standalone component](docs/guides/angular.md) provides typed outputs and access to the browser instance.
- **Svelte 5.** The [Svelte component](docs/guides/svelte.md) exposes the browser instance through `bind:this` and `getInstance()`.
- **Solid 1.9.** The [Solid component](docs/guides/solid.md) supports batched signal updates and a typed callback ref.
- **Interactive and accessible by default.** Pan, zoom, selection, keyboard activation, typed events, and focus handling are built in.
- **Customizable without giving up structure.** Customize item content, row labels, classes, tick formatting, and visual variables while Chronaxis retains geometry, interaction, and accessibility ownership.
- **Built with large timelines in mind.** Horizontal culling and keyed DOM reuse are part of the renderer, and the development harness profiles datasets of up to 10,000 items.

The 1.x compatibility commitment covers documented public exports, options, events, framework components, CSS variables and stable hooks. Internal DOM structure and exact visual styling may change. [Upgrading from 0.4.0](docs/guides/versions.md#upgrading-from-040)

## Features

- Millisecond, `Date`, and ISO-string time inputs
- Responsive DOM/SVG rendering with horizontal item culling and keyed DOM reuse
- Optional overlap-aware stack lanes with automatic row growth; legacy overlays remain the default
- Pointer pan, Ctrl/Cmd-wheel zoom, imperative navigation, and fit-to-data
- Single selection, keyboard activation, focus handling, and typed events
- Atomic row/item replacement without implicitly changing the viewport
- DOM content callbacks, CSS hooks, and a small set of CSS custom properties
- No third-party runtime dependencies in core or browser

## Packages

All seven packages are available on npm. Angular, Svelte, and Solid support starts with Chronaxis 0.4.0.

| Package | Purpose |
| --- | --- |
| [`@chronaxis/core`](https://www.npmjs.com/package/@chronaxis/core) | Pure normalization, scale, ruler, layout, and viewport math |
| [`@chronaxis/browser`](https://www.npmjs.com/package/@chronaxis/browser) | Browser renderer, interactions, lifecycle, styles, and imperative API |
| [`@chronaxis/react`](https://www.npmjs.com/package/@chronaxis/react) | Declarative React 18.2–19 adapter with an imperative ref |
| [`@chronaxis/vue`](https://www.npmjs.com/package/@chronaxis/vue) | Vue 3.5+ adapter with typed events and an exposed browser instance |
| [`@chronaxis/angular`](https://www.npmjs.com/package/@chronaxis/angular) | Angular 21 or 22 adapter |
| [`@chronaxis/svelte`](https://www.npmjs.com/package/@chronaxis/svelte) | Svelte 5 adapter |
| [`@chronaxis/solid`](https://www.npmjs.com/package/@chronaxis/solid) | Solid 1.9 adapter |

## Installation

[Vanilla TypeScript or JavaScript quickstart](docs/guides/vanilla.md)

```sh
npm install @chronaxis/browser
```

[React quickstart](docs/guides/react.md)

```sh
npm install @chronaxis/react @chronaxis/browser
```

[Vue quickstart](docs/guides/vue.md)

```sh
npm install @chronaxis/vue @chronaxis/browser vue
```

[Angular quickstart](docs/guides/angular.md)

```sh
npm install @chronaxis/angular @chronaxis/browser
```

[Svelte quickstart](docs/guides/svelte.md)

```sh
npm install @chronaxis/svelte @chronaxis/browser
```

[Solid quickstart](docs/guides/solid.md)

```sh
npm install @chronaxis/solid @chronaxis/browser
```

Chronaxis is ESM-only. TypeScript projects using the browser package or a framework adapter need DOM typings.

## Vanilla JavaScript / TypeScript

Follow the [Vanilla TypeScript quickstart](docs/guides/vanilla.md) to create a host, mount the timeline, and change its range. Give the host a usable width. Chronaxis calculates the height from its ruler and rows. Call `destroy()` when removing an imperative mount.

## React

Follow the [React quickstart](docs/guides/react.md) for a complete client component and range control. `rows`, `items`, event handlers, and DOM customization callbacks are reactive. `initialRange`, `viewport`, `interactions`, `overlap`, and geometry options apply at mount. The forwarded `TimelineInstance` ref provides range and selection commands.

## Vue

Follow the [Vue quickstart](docs/guides/vue.md) for a complete Vite integration. Replace the `rows` or `items` arrays to update data. Changes to both in one Vue update use one atomic `setData()` call. `initialRange`, `viewport`, `interactions`, `overlap`, and geometry options apply at mount. The template ref exposes the instance for range and selection commands. [Vue package README](packages/vue/README.md)

## Data model

Rows require unique, non-empty `id` values and labels. Items require a unique `id`, a valid `rowId`, and a `start` time. Omit `end` for a point event or provide an `end` at or after `start`. Items can also carry a label and typed application data. Inputs are copied and time values are normalized to numeric timestamps at the package boundary.

```ts
interface TimelineRow {
  id: string;
  label: string;
  height?: number;
}

interface TimelineItem<T = unknown> {
  id: string;
  rowId: string;
  start: number | Date | string;
  end?: number | Date | string;
  label?: string;
  data?: T;
}
```

## Overlapping items

Chronaxis preserves the `0.1.x` overlay behavior by default. That is useful when overlays are intentional, but same-row bars that overlap in time also share pointer pixels. For concurrent work, opt into stack layout at creation time:

```ts
const timeline = createTimeline(container, {
  range: { start: '2026-01-01', end: '2026-04-01' },
  rows,
  items,
  overlap: {
    mode: 'stack',
    laneGap: 4, // optional; 4px is the default in stack mode
  },
});
```

`stack` assigns lanes independently within each row, so temporally overlapping items receive separate vertical hit targets. Normal ranged items whose intervals only touch (`A.end <= B.start`) may reuse a lane. A zero-duration point at `t` collides with points and ranges that begin at `t`, as well as ranges that contain `t`; it may reuse a lane with a range ending at `t`. Lanes are deterministic—ties are ordered by start time, end time, then source input order—and are calculated from the complete row data before horizontal culling, so pan and zoom never reshuffle visible items vertically.

The configured row height remains a minimum. A stacked row grows to fit the configured `itemHeight`, every needed lane, and the lane gaps; it does not shrink an item simply because the base row is shorter. `laneGap` must be a finite number greater than or equal to zero. A custom row `height` is likewise a minimum in stack mode. Overlay mode retains its original row and item geometry, including its existing effective-height clamp.

In React, pass the same creation-time configuration:

```tsx
<Timeline
  rows={rows}
  items={items}
  initialRange={{ start: '2026-01-01', end: '2026-04-01' }}
  overlap={{ mode: 'stack' }}
/>
```

Changing `overlap` after mount does not reconfigure an existing `Timeline`; remount it when a different creation-time layout policy is required.

## Navigation

The browser instance exposes:

- `setRange(range)` and `getRange()` to write/read the viewport; returned ranges use numeric timestamps.
- `fit()` to fit all current items without changing data.
- `zoomIn()` and `zoomOut()` to zoom around the center.
- `scrollTo(time, { align })` to place a time at `start`, `center`, or `end`.

Pointer dragging pans the plot. Wheel zoom requires Ctrl/Cmd by default so ordinary page scrolling is preserved. Configure creation-time behavior with `interactions.pan` and `interactions.wheelZoom`; configure interactive duration bounds with `viewport.minZoomDuration` and `viewport.maxZoomDuration`.

## Selection and events

Use `selectItem(id)`, `clearSelection()`, and `getSelectedItemId()` for single selection. Selecting an unknown ID throws. `on(type, handler)` returns an unsubscribe function and supports:

| Event | Payload and timing |
| --- | --- |
| `rangeChange` | Normalized `range` and operation `source`; emitted after rendering and coalesced within an animation frame |
| `selectionChange` | Selected normalized item or `null`, plus `pointer`, `keyboard`, `api`, or `data` source; emitted synchronously |
| `itemClick` | Activated normalized item; emitted for pointer, Enter, or Space activation |

Item snapshots are immutable views and preserve the generic `data` type.

## Dynamic data updates

- `setItems(items)` validates items against the current rows.
- `setRows(rows)` rejects rows that would orphan current items.
- `setData({ rows, items })` validates and commits both collections atomically.

Data changes preserve the viewport; call `fit()` explicitly when desired. Removing the selected item clears selection. Failed updates leave the previous state intact. `destroy()` removes DOM, listeners, observers, scheduled work, and subscriptions; later mutations become safe no-ops.

## Custom rendering

`renderItem`, `renderRowLabel`, `formatTick`, `getItemClassName`, and `getRowClassName` are creation options in browser and reactive props in React. Content callbacks return a DOM `Node`, text string, or `null`; they are not framework render functions.

Chronaxis owns item geometry, wrapper identity, focusability, ARIA state, selection, and interaction. Consumers own only the contents and optional classes. React elements and portals are not supported by these low-level callbacks. Keep callbacks presentational and free of side effects because invocation counts may change as rendering is optimized.

## Styling and theming

Import the base stylesheet once:

```ts
import '@chronaxis/browser/styles.css';
```

The default browser ruler scales from 60 to 154 pixels with the container width. Its UTC calendar headings follow the visible range. Set `rulerHeight: 42` for a compact, single-tier ruler. Default bars show diagonal stripes when at least 96 pixels wide. Custom `renderItem` content owns the full bar.

All library selectors are scoped to `.chronaxis`. Stable hooks include `.chronaxis-ruler`, `.chronaxis-row`, `.chronaxis-row-label`, `.chronaxis-item`, and `.chronaxis-item--selected`. Identity is available through `data-chronaxis-item-id` and `data-chronaxis-row-id`.

The supported visual variables are `--chronaxis-font-family`, `--chronaxis-font-size`, `--chronaxis-background`, `--chronaxis-text-color`, `--chronaxis-muted-text-color`, `--chronaxis-border-color`, `--chronaxis-grid-color`, `--chronaxis-row-border-color`, `--chronaxis-row-alt-background`, `--chronaxis-ruler-background`, `--chronaxis-ruler-border-color`, `--chronaxis-item-background`, `--chronaxis-item-text-color`, `--chronaxis-item-border-color`, `--chronaxis-item-border-radius`, `--chronaxis-item-hover-background`, `--chronaxis-item-hover-text-color`, `--chronaxis-item-selected-background`, `--chronaxis-item-selected-text-color`, `--chronaxis-item-selected-outline`, and `--chronaxis-focus-ring`. Every variable has a fallback in the base stylesheet and none changes layout geometry.

## Accessibility

Items expose button semantics, accessible names, `aria-pressed`, keyboard Enter/Space activation, and visible focus. The SVG grid is hidden from assistive technology. Applications should provide an `aria-label` or other accessible name for the timeline host and maintain sufficient contrast when overriding theme colors or rendering custom content.

The browser suite runs automated axe checks, but Chronaxis does not claim formal WCAG conformance. There are no animations, so reduced-motion handling is not currently necessary.

## Browser support

Chronaxis targets current evergreen Chromium, Firefox, and WebKit browsers. It relies on `ResizeObserver`, Pointer Events, `requestAnimationFrame`, and `Intl.DateTimeFormat`; no legacy-browser polyfills are included.

`@chronaxis/core`, `@chronaxis/browser/runtime`, and `@chronaxis/react` can be imported in Node without DOM globals. The default browser entry imports CSS and is intended for bundlers; mounting still requires a browser.

## Performance

The layout engine horizontally culls off-screen items and the browser renderer reuses DOM by stable ID. Stack lane assignment still runs from complete row data before culling, while only horizontally visible items enter the DOM. The development harness covers 100, 1,000, 5,000, and 10,000-item datasets at low, moderate, and heavy overlap densities, plus a one-row pathological-overlap case. It can compare overlay and stack core-layout references alongside public operation-to-paint timing. Results depend mainly on visible content, browser, hardware, and custom renderer complexity and are not performance guarantees. See [the Phase 6 benchmark report](docs/performance-phase-6.md) for methodology and recorded measurements.

## Architecture

```text
@chronaxis/core
      ↑
@chronaxis/browser
      ↑
@chronaxis/react

data
  ↓
layout / lanes / geometry
  ↓
scene
  ↓
browser rendering
```

Core has no DOM dependency. Browser converts core scenes into interactive DOM/SVG. React manages one browser instance without moving viewport state through React renders.

## Development

```sh
npm install
npm test
npm run typecheck
npm run build
npm run test:browser
npm run test:quickstarts -- --browser
```

Use `npm run dev` for the vanilla example, `npm run dev:react` for React, `npm run dev:vue` for Vue, `npm run dev:angular` for the Angular demo, `npm run dev:svelte` for the Svelte demo, `npm run dev:solid` for the Solid demo, and `npm run perf` for the developer benchmark. The [Phase 8 API inventory](docs/api-audit-phase-8.md) records the reviewed public surface.

Chronaxis is available under the [MIT License](LICENSE). See the [changelog](CHANGELOG.md) for release history.
