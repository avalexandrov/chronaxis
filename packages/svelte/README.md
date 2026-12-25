# @chronaxis/svelte

A Svelte 5 timeline component for Chronaxis. This preview is available from a local build. The peer range is `^5.0.0`. Use a Svelte-aware bundler such as Vite with `@sveltejs/vite-plugin-svelte`.

See the [Svelte quickstart](https://github.com/avalexandrov/chronaxis/blob/main/docs/guides/svelte.md) for a complete application. Build from the repository root with `npm run build:packages` and pack with `npm pack -w @chronaxis/svelte`.

## Component API

Import `Timeline` from `@chronaxis/svelte` and `@chronaxis/browser/styles.css` once in your app. Supply `rows`, `items` and `initialRange`. The component forwards HTML attributes such as `class`, `style`, `role` and `aria-label` to its div. Give the host a usable width and leave its contents to Chronaxis.

- Replace the rows or items array to update data. Replacements in one Svelte update reach the browser in a single `setData` call. For large immutable datasets consider `$state.raw`.
- Replace `renderItem`, `renderRowLabel`, `formatTick`, `getItemClassName` or `getRowClassName` to refresh content. Renderers return DOM nodes, text or null.
- Pass `onRangeChange`, `onItemClick` and `onSelectionChange` as callback props. The package exports `TimelineProps<T>` and the browser event and data types.
- Use `bind:this` with `ChronaxisSvelteHandle<T>`. Its `getInstance()` returns the original `TimelineInstance<T>` while mounted and null otherwise. Use `setRange` for later viewport changes. The initial range, viewport limits, interactions, overlap and sizing apply on mount.

Server rendering emits the host only. The component creates the interactive timeline on client mount and destroys it on unmount.
