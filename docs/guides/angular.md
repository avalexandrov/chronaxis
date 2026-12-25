# Interactive timelines with Angular 21 and 22

Use Angular 21 or 22 in an Angular standalone application. After npm publication, install the matching Chronaxis packages with

```sh
npm install @chronaxis/angular@0.4.0 @chronaxis/browser@0.4.0
```

To use the [0.4.0 release archives](https://github.com/avalexandrov/chronaxis/releases/tag/chronaxis-v0.4.0) directly, download the core, browser and Angular tarballs into the project root and run

```sh
npm install ./chronaxis-core-0.4.0.tgz ./chronaxis-browser-0.4.0.tgz ./chronaxis-angular-0.4.0.tgz
```

Use the following HTML for the application's configured index file (usually `src/index.html` in Angular CLI projects).

```html file=index.html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Release timeline</title>
    <base href="/">
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body><app-root></app-root></body>
</html>
```

Import the stylesheet globally in `src/styles.css`.

```css file=src/styles.css
@import '@chronaxis/browser/styles.css';
```

Replace `src/main.ts` with the standalone application.

```ts file=src/main.ts
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { TimelineComponent, type TimelineItem, type TimelineRow } from '@chronaxis/angular';

@Component({
  selector: 'app-root',
  imports: [TimelineComponent],
  template: `
    <button type="button" (click)="timeline.instance?.setRange(week)">Week view</button>
    <chronaxis-timeline #timeline role="region" aria-label="Release timeline"
      [rows]="rows" [items]="items" [initialRange]="range" [overlap]="{ mode: 'stack' }"
      (selectionChange)="selected.set($event.selectedItem?.label ?? 'Select an item.')" />
    <p role="status">{{ selected() }}</p>
  `,
})
class App {
  readonly selected = signal('Select an item.');
  readonly range = { start: '2026-01-01', end: '2026-01-15' };
  readonly week = { start: '2026-01-05', end: '2026-01-10' };
  readonly rows: TimelineRow[] = [{ id: 'release', label: 'Release' }];
  readonly items: TimelineItem[] = [
    { id: 'prepare', rowId: 'release', label: 'Prepare release', start: '2026-01-05', end: '2026-01-09' },
    { id: 'verify', rowId: 'release', label: 'Verify release', start: '2026-01-06', end: '2026-01-10' },
    { id: 'milestone', rowId: 'release', label: 'Release milestone', start: '2026-01-12' },
  ];
}

bootstrapApplication(App);
```

Run `ng serve`. The host needs a nonzero width. Replace the rows or items array to update the timeline. Use the template reference's nullable `instance` to navigate after the first client render. Angular destroys the timeline with the component. [Shared API reference](./api.md)

## Server rendering and hydration

In an Angular SSR app, keep the same timeline component and initial bindings on the server and client. Include `provideClientHydration()` from `@angular/platform-browser` in the application providers shared by both entry points if your app hasn't already enabled hydration.

The server sends an empty timeline host. After Angular hydrates that host, the adapter creates the timeline in the browser. The items and controls inside it require JavaScript. To reserve space while the page loads, set a minimum height on the host that matches your expected row count.
