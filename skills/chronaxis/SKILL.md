---
name: chronaxis
description: Integrate or troubleshoot Chronaxis interactive timelines in Vanilla TypeScript, React, Vue, Angular, Svelte, or Solid, including deployment history, project releases, resource booking, and overlapping timeline items.
---

# Chronaxis integration

Check the app's package manifest or lockfile for the installed Chronaxis version. The current quickstarts target `1.0.0`. For another release, open the matching package README from the [release documentation](https://avalexandrov.github.io/chronaxis/guide/versions.md).

| Application | Package and guide |
| --- | --- |
| Vanilla browser app | `@chronaxis/browser` · [Vanilla guide](https://avalexandrov.github.io/chronaxis/guide/vanilla.md) |
| React 18.2–19 | `@chronaxis/react` and `@chronaxis/browser` · [React guide](https://avalexandrov.github.io/chronaxis/guide/react.md) |
| Vue `^3.5.0` | `@chronaxis/vue` and `@chronaxis/browser` · [Vue guide](https://avalexandrov.github.io/chronaxis/guide/vue.md) |
| Angular 21 or 22 | `@chronaxis/angular` and `@chronaxis/browser` · [Angular guide](https://avalexandrov.github.io/chronaxis/guide/angular.md) |
| Svelte 5 | `@chronaxis/svelte` and `@chronaxis/browser` · [Svelte guide](https://avalexandrov.github.io/chronaxis/guide/svelte.md) |
| Solid 1.9 | `@chronaxis/solid` and `@chronaxis/browser` · [Solid guide](https://avalexandrov.github.io/chronaxis/guide/solid.md) |
| DOM-free normalization or layout | `@chronaxis/core` · [Package and API reference](https://avalexandrov.github.io/chronaxis/guide/api.md) |

- Mount in the browser and give the host a usable width and accessible name. Import `@chronaxis/browser/styles.css` explicitly so the production bundle includes the styles.
- Match each item's `rowId` to a row ID. Use `overlap: { mode: 'stack' }` at mount for separate lanes. Omit an item's `end` for a point event.
- Set the initial viewport with `range` for `createTimeline`, `initialRange` for React, or `:initial-range` for Vue. After mount, call `setRange()` on the instance, React's forwarded ref, or Vue's exposed `instance`.
- Replace the adapter's `rows` or `items` array when data changes. For an imperative timeline, use `setData({ rows, items })` when both collections change together. Use `fit()` or `setRange()` when the viewport also needs to change. Destroy imperative instances when their hosts are removed.

Use the guide's working example as the starting point. Verify the app builds and that the timeline renders, selects items by keyboard, and responds to the requested navigation controls.
