# Angular, Svelte and Solid adapter plan

The [Angular](guides/angular.md), [Svelte](guides/svelte.md) and [Solid](guides/solid.md) adapters are included in Chronaxis 0.4.0. All three have packed consumer, hydration and live demo tests.

The workspace builds the Angular adapter with TypeScript 5.9 and tests Angular 22 in separate TypeScript 6 consumers. The Svelte adapter uses the workspace compiler and tests both Svelte 5.0.0 and the locked Svelte 5 version. Solid uses the same approach for 1.9.0 and the locked Solid version. Each package can ship as soon as its own checks pass.

## Shared behavior

Use [React](../packages/react/src/timeline.tsx) and [Vue](../packages/vue/src/Timeline.vue) as the behavioral references. Each component owns one empty, sizeable host. Only `@chronaxis/browser/runtime` creates and manages the timeline inside it. Consumers import `@chronaxis/browser/styles.css` once. Keep time and layout in core, and leave all rendering, input handling and accessibility in browser.

| Input or operation | Expected behavior |
| --- | --- |
| Mount | Require `rows`, `items` and `initialRange`. Pass the current data and `range: initialRange` to `createTimeline<T>` once after client mount. Skip redundant initial `setData`. |
| Creation options | Read `initialRange`, `viewport`, `interactions`, `overlap`, `defaultRowHeight`, `rulerHeight`, `rowLabelWidth`, `itemHeight` and `minimumItemWidth` at creation. Use `instance.setRange` for later viewport changes. Remount to change other creation settings. |
| Data | Compare readonly row and item array references. A paired replacement in one framework update calls `setData({ rows, items })` once with the final pair. Avoid deep observation. Preserve the current viewport. |
| Rendering | Forward `renderItem`, `renderRowLabel`, `formatTick`, `getItemClassName` and `getRowClassName` through stable functions. A replacement or removal refreshes via the same data update. Restore default labels, tick text and classes when removed. |
| Events | Subscribe once to `rangeChange`, `itemClick` and `selectionChange`. Deliver the original payload to the current listener. Changing a listener alone causes no data update. |
| Instance and teardown | Expose the actual `TimelineInstance<T>` while mounted. Unsubscribe, destroy exactly once and clear the handle. Ignore late work after disposal. |

Keep framework-specific lifecycle code local. Share test scenarios first. Defer a public helper package, controlled viewport bindings, framework templates inside items and server-rendered timeline geometry. Server rendering should produce a host that hydrates without duplicate content.

## Implementation sequence

### 1. Prove packaging and establish the test contract

- [x] Build a minimal standalone Angular component against the built browser package. Pack the library and compile a strict consumer outside the workspace. Exercise a typed item click and call `setRange` through a component query.
- [x] Start with Angular 21 alongside the repository's TypeScript 5.9 and CI Node 24. Test Angular 22 separately with TypeScript 6.0 and compatible Node 24 before widening peers. The [Angular compatibility table](https://angular.dev/reference/versions) lists distinct compiler ranges. Record exact working versions in fixtures and recheck support before release.
- [x] Extend [the quickstart checker](../tests/fixtures/quickstarts/check.mjs) with framework-specific compiler arguments, build commands, configuration files and output directories. Derive tarballs from the package lists. Accept Svelte fences and validate extracted filenames. Keep clean installs, single-copy checks and common Chromium assertions. Run existing quickstarts before adding new consumers.
- [ ] Write reusable assertions for mount, paired replacements, callback removal, listener replacement and disposal. Give each framework a small driver for mounting, flushing updates and unmounting. Use disjoint row IDs in successive datasets so a mixed update fails visibly.

**Exit criterion** — A packed Angular consumer builds and runs without source aliases or a root TypeScript upgrade. If blocked, record the failing dependency pair and keep the shared checks usable by the other adapters.

### 2. Deliver each adapter

| Package and proposed peer baseline | Public interface | Implementation and specific risk to test |
| --- | --- | --- |
| `@chronaxis/angular` · Angular 21 and 22 | Standalone `TimelineComponent<T>` with selector `chronaxis-timeline`, typed inputs, camelCase outputs and a readonly nullable `instance` getter | Mount with `afterNextRender`, synchronize changed inputs together and clean up with `DestroyRef`. Test destruction before first render, host sizing, strict template inference and zoneless event updates. Build in partial compilation mode using [Angular library tooling](https://angular.dev/tools/libraries/creating-libraries). Pack the generated distribution directory. |
| `@chronaxis/svelte` · Svelte 5 | Generic `Timeline`, `TimelineProps<T>`, callback props `onRangeChange`, `onItemClick`, `onSelectionChange` and `bind:this` exposing `getInstance()` | Mount and return cleanup from `onMount`. Track only the seven data and rendering references in an effect. Keep browser calls outside dependency tracking. Verify generic declarations with `svelte-check` and a packed [svelte-package](https://svelte.dev/docs/kit/packaging) build. |
| `@chronaxis/solid` · Solid `^1.9.0` | Generic `Timeline`, `TimelineProps<T>`, the same three callback props and `ref(instance)` with `null` on disposal | Use [onMount](https://docs.solidjs.com/reference/lifecycle/on-mount) and [onCleanup](https://docs.solidjs.com/reference/lifecycle/on-cleanup). Read reactive props inside a scoped effect, batch paired signal changes and avoid tracking browser callbacks. Test ref delivery, Solid JSX types and client/server package resolution with a packed Solid consumer. |

Treat peer baselines as candidates. Test the lowest advertised version and a recent compatible version before publishing. Narrow ranges to what passes. For each package, complete the checklist below before calling it ready.

### 3. Per-package delivery checklist

- [ ] Add `packages/<framework>` with a license, README, ESM exports, declarations, framework peers and an exact matching browser dependency. Re-export relevant browser types following [Vue's public entry](../packages/vue/src/index.ts). Keep the framework and browser external. Inspect the tarball for missing files and accidental workspace references.
- [ ] Add positive and negative consumer type tests for generic item data, events, renderers and instance access. Run the shared behavior tests and a DOM-free server build/render test through the framework's supported tooling. Hydrate and remount in a browser to catch duplicate roots or listeners.
- [ ] Add `examples/<framework>`, root build, dev, typecheck and test scripts, lockfile changes and Playwright coverage. Use separate ports in [Playwright](../playwright.config.ts). Exercise keyboard selection, range changes, simultaneous data replacement and teardown with the real browser runtime.
- [ ] Add `docs/guides/<framework>.md` with file-labeled consumer code matching the [Vue quickstart](guides/vue.md) scenario. Verify overlapping lanes, keyboard selection, status text and Week view in the packed consumer. Document host dimensions, CSS, immutable updates, event names and instance access.
- [ ] Update the root README, shared API guide, site navigation, guide registry, demo copying, build scripts and smoke tests. Check generated Markdown and `llms.txt`. Keep unreleased install instructions clearly marked until publication.
- [ ] Follow the coordinated release process. Confirm browser dependency availability before publishing an adapter, then record verified versions and source commits in [release documentation](guides/versions.md) and update the changelog.

## Verification before merging each adapter

Run from the repository root with the CI toolchain and Playwright browsers installed.

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run test:quickstarts -- --browser
npm run test:quickstarts -- --browser --svelte-min
npm run test:quickstarts -- --browser --solid-min
npm run test:angular-compat
npm run test:browser
SITE_BASE=/chronaxis/ npm run build:site
SITE_BASE=/chronaxis/ npm run test:browser -- tests/browser/site.smoke.spec.ts --project=chromium
git diff --check
```

All existing consumers must stay green. A workspace demo alone cannot verify the published entry points, peer dependencies or declarations. Require the packed quickstart and the subpath site check for every new framework.
