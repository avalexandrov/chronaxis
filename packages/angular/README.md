# @chronaxis/angular

```sh
npm install @chronaxis/angular@1.0.0 @chronaxis/browser@1.0.0
```

Standalone Chronaxis adapter for Angular 21 and 22. The supported `@angular/core` peer range is `^21.0.0 || ^22.0.0`. See the [Angular quickstart](https://avalexandrov.github.io/chronaxis/guide/angular/) for a complete application. Import `@chronaxis/browser/styles.css` globally.

Import `TimelineComponent` in the parent component and bind `rows`, `items` and `initialRange` on `<chronaxis-timeline>`. The component exposes the browser types, including `TimelineItem<T>`, `TimelineInstance<T>` and typed event payloads, through the package entry point.

- Replace arrays or change `renderItem`, `renderRowLabel`, `formatTick`, `getItemClassName` or `getRowClassName` to refresh data. Angular batches changes within a single check.
- Listen for `rangeChange`, `itemClick` and `selectionChange`.
- Use the component's `instance` getter for navigation and selection. It returns null before client rendering and after disposal. The component owns cleanup.
- The initial range, viewport limits, interactions, overlap and sizing options apply at creation. Use `instance.setRange` for later viewport changes.

Build from the repository root with `npm run build:packages`. Pack the generated Angular library with `npm pack ./packages/angular/dist`.

## Compatibility checks

The workspace builds the library with Angular 21 and TypeScript 5.9. After building, run `npm run test:quickstarts -- --browser` for the locked workspace versions and `npm run test:angular-compat` for the additional Angular 21 and 22 consumers. Use Node 24.15 or newer in the Node 24 series and install Playwright Chromium first. The Angular 22 consumers use TypeScript 6.0 in temporary projects.

## Server rendering and hydration

Angular renders the empty `<chronaxis-timeline>` host on the server. The adapter creates the browser timeline in `afterNextRender` on the client. Keep the host in both templates and enable Angular hydration on both sides. The timeline needs no `ngSkipHydration` attribute. Read `instance` from client interactions after mount and allow for a null value before then.
