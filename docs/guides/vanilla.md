# Interactive timelines with Vanilla TypeScript

Use `@chronaxis/browser` to mount a timeline in a modern browser. This release timeline shows two overlapping tasks and a milestone. The Week view button changes the viewport after mount.

## Install

Use a Vite project with TypeScript and DOM types.

```sh
npm install @chronaxis/browser
```

## Mount the timeline

Create `index.html` in the project root.

```html file=index.html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Release timeline</title>
  </head>
  <body>
    <button id="week" type="button">Week view</button>
    <div id="timeline" role="region" aria-label="Release timeline"></div>
    <p id="status" role="status">Select an item.</p>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

Create `src/main.ts`.

```ts file=src/main.ts
import { createTimeline } from '@chronaxis/browser';
import '@chronaxis/browser/styles.css';

const host = document.querySelector<HTMLElement>('#timeline');
const week = document.querySelector<HTMLButtonElement>('#week');
const status = document.querySelector<HTMLElement>('#status');
if (!host || !week || !status) throw new Error('Missing timeline markup');

const timeline = createTimeline(host, {
  range: { start: '2026-01-01T00:00:00Z', end: '2026-01-15T00:00:00Z' },
  overlap: { mode: 'stack' },
  rows: [{ id: 'release', label: 'Release' }],
  items: [
    { id: 'prepare', rowId: 'release', label: 'Prepare release', start: '2026-01-05T00:00:00Z', end: '2026-01-09T00:00:00Z' },
    { id: 'verify', rowId: 'release', label: 'Verify release', start: '2026-01-06T00:00:00Z', end: '2026-01-10T00:00:00Z' },
    { id: 'milestone', rowId: 'release', label: 'Release milestone', start: '2026-01-12T00:00:00Z' },
  ],
});

const unsubscribe = timeline.on('selectionChange', ({ selectedItem }) => {
  status.textContent = selectedItem?.label ?? 'Select an item.';
});
const showWeek = () => {
  timeline.setRange({ start: '2026-01-05T00:00:00Z', end: '2026-01-10T00:00:00Z' });
};
week.addEventListener('click', showWeek);

import.meta.hot?.dispose(() => {
  week.removeEventListener('click', showWeek);
  unsubscribe();
  timeline.destroy();
});
```

Run the Vite dev server. Keep the explicit stylesheet import so the production bundle includes the base styles. The host needs a usable width, and Chronaxis calculates the height from its ruler and rows. If you embed the example in a route that removes the host, perform the same cleanup in the route's unmount handler.

`range` sets the starting viewport. Use `setRange()` to change it, and `setData({ rows, items })` to replace both collections atomically. An item without `end` renders as a point event. [Shared API reference](./api.md)
