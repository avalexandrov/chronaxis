# @chronaxis/solid

A Solid component for Chronaxis. This local preview requires `solid-js` matching `^1.9.0`. See the [Solid quickstart](https://github.com/avalexandrov/chronaxis/blob/main/docs/guides/solid.md) for a complete application. Build from the repository root with `npm run build:packages` and pack with `npm pack -w @chronaxis/solid`.

Import `Timeline` from `@chronaxis/solid` and `@chronaxis/browser/styles.css` once in the application. Provide `rows`, `items` and `initialRange`. Pass HTML attributes like `class`, `style` and `aria-label` to the host div. Chronaxis owns its contents.

- Replace arrays and use Solid’s `batch` for paired changes. The adapter calls `setData` once per batch.
- Replace `renderItem`, `renderRowLabel`, `formatTick`, `getItemClassName` or `getRowClassName` to refresh content. Renderers return DOM nodes, strings or null.
- Pass `onRangeChange`, `onItemClick` and `onSelectionChange` as callback props. The package exports `TimelineProps<T>` and the browser data and event types.
- The callback ref receives `TimelineInstance<T>` on mount and null on disposal. Use its `setRange` method to navigate. The initial range, viewport limits, interactions, overlap and sizing apply on mount.

During server rendering Solid emits the empty host. The component creates the interactive timeline on client mount and destroys it on disposal.
