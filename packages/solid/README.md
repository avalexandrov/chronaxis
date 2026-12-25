# @chronaxis/solid

```sh
npm install @chronaxis/solid@0.4.0 @chronaxis/browser@0.4.0
```

A Solid component for Chronaxis. It requires `solid-js` matching `^1.9.0`. See the [Solid quickstart](https://avalexandrov.github.io/chronaxis/guide/solid/) for a complete application.

Import `Timeline` from `@chronaxis/solid` and `@chronaxis/browser/styles.css` once in the application. Provide `rows`, `items` and `initialRange`. Pass HTML attributes like `class`, `style` and `aria-label` to the host div. Chronaxis owns its contents.

- Replace arrays and use Solid’s `batch` for paired changes. The adapter calls `setData` once per batch.
- Replace `renderItem`, `renderRowLabel`, `formatTick`, `getItemClassName` or `getRowClassName` to refresh content. Renderers return DOM nodes, strings or null.
- Pass `onRangeChange`, `onItemClick` and `onSelectionChange` as callback props. The package exports `TimelineProps<T>` and the browser data and event types.
- The callback ref receives `TimelineInstance<T>` on mount and null on disposal. Use its `setRange` method to navigate. The initial range, viewport limits, interactions, overlap and sizing apply on mount.

During server rendering Solid emits the empty host. The component creates the interactive timeline on client mount and destroys it on disposal.
