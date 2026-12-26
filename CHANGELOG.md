# Changelog

All notable user-facing changes to Chronaxis are documented here.

## 1.0.0

### Changed

- All seven packages now use version `1.0.0`. Public TypeScript APIs and framework peer ranges are unchanged from 0.4.0.
- The browser and framework timelines now show responsive UTC headings, numbered rows, striped bars, inverted hover and yellow selection. The browser ruler grows to 60–154 pixels by default. Set `rulerHeight: 42` for the previous height.
- Updated the website and all demos. See the [migration guide](docs/guides/versions.md#upgrading-from-040) for layout and theme changes.

## 0.4.0

### Added

- `@chronaxis/angular` for Angular 21 and 22 with a standalone `TimelineComponent`, typed outputs and an `instance` getter.
- `@chronaxis/svelte` for Svelte 5 with callback props and a `bind:this` handle exposing `getInstance()`.
- `@chronaxis/solid` for SolidJS `^1.9.0` with batched updates and a callback ref.
- Quickstarts, live demos and packed consumer tests covering server rendering, hydration and remounts for all three adapters.

### Changed

- All seven packages use version `0.4.0`. Each adapter depends on the matching browser release, which depends on the matching core release.

## 0.3.1

### Fixed

- Preserve the default browser stylesheet in tree-shaken production bundles that import from `@chronaxis/browser`.

### Documentation

- Complete Vanilla TypeScript, React, and Vue quickstarts verified against packed packages in CI.
- Static HTML and Markdown guides, a package and API reference, a release archive, and a plain-text documentation index.
- A Chronaxis integration skill for coding agents and package homepage links to the matching guides.

### Packages

- Coordinated `0.3.1` versions for `@chronaxis/core`, `@chronaxis/browser`, `@chronaxis/react`, and `@chronaxis/vue`.

## 0.3.0

### Added

- `@chronaxis/vue`, a thin Vue 3.5+ adapter over the existing browser engine, with typed events, an exposed `TimelineInstance`, and DOM customization callbacks.
- A Vue example demonstrating stack layout, navigation, selection, and dynamic item and atomic row/item updates.
- Vue adapter unit, type, Node import, and real-browser smoke coverage.

### Behavior

- Vue `rows` and `items` updates are reference based and synchronized through one `setData()` call. Nested in-place edits require replacing the collection.
- `initialRange`, viewport, interactions, overlap, and geometry options apply when the Vue component mounts. Browser instance methods control the range afterward.

### Packages

- Coordinated `0.3.0` versions for `@chronaxis/core`, `@chronaxis/browser`, `@chronaxis/react`, and `@chronaxis/vue`.

## 0.2.0

### Added

- Optional overlap-aware item layout through `overlap: { mode: 'overlay' | 'stack', laneGap? }`.
- Deterministic per-row lane assignment, automatic stacked-row growth, and lane placement that remains stable through pan and zoom.
- Overlay and stack comparison in the vanilla example, plus overlap-density and pathological single-row scenarios in the performance harness.

### Fixed

- Stack mode gives temporally overlapping same-row items separate native pointer hit targets, removing the ambiguity caused by visually overlaying bars.

### Compatibility

- `overlay` remains the default, preserving existing `0.1.x` geometry and DOM paint-order behavior unless applications opt into `stack`.

## 0.1.0

### Added

- Framework-independent timeline normalization, scales, UTC ruler generation, layout, and viewport navigation.
- Accessible DOM/SVG browser timeline with pointer pan, modifier-wheel zoom, keyboard activation, single selection, typed events, and imperative controls.
- Dynamic item, row, and atomic data replacement with validated IDs and row references.
- DOM content callbacks, styling hooks, and namespaced CSS custom properties.
- Thin React adapter with reactive data and callbacks, Strict Mode cleanup, and a forwarded browser-instance ref.

### Performance

- Horizontal item culling and keyed DOM reuse.
- Reproducible benchmark coverage for datasets up to 10,000 items and 1,000 rows; measurements are engineering evidence rather than runtime guarantees.

### Accessibility

- Button semantics, accessible names, selected-state exposure, visible focus, Enter/Space activation, and decorative-grid hiding.
- Real-browser axe smoke checks across Chromium, Firefox, and WebKit.

### Packages

- ESM-only `@chronaxis/core`, `@chronaxis/browser`, and `@chronaxis/react` packages.
- Explicit browser runtime and stylesheet exports, generated TypeScript declarations, and MIT licensing.
