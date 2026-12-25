# Interactive timelines with Solid

Use Solid 1.9 in a TypeScript project using `vite-plugin-solid`. After npm publication, install the matching Chronaxis packages with

```sh
npm install @chronaxis/solid@0.4.0 @chronaxis/browser@0.4.0
```

To use the [0.4.0 release archives](https://github.com/avalexandrov/chronaxis/releases/tag/chronaxis-v0.4.0) directly, download the core, browser and Solid tarballs into the project root and run

```sh
npm install ./chronaxis-core-0.4.0.tgz ./chronaxis-browser-0.4.0.tgz ./chronaxis-solid-0.4.0.tgz
```

Use `"jsx": "preserve"` and `"jsxImportSource": "solid-js"` in your TypeScript compiler options. If you target the minimum `solid-js@1.9.0`, use `babel-preset-solid@1.9.0` for the JSX transform, as in the compatibility test.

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
    <div id="app"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `src/main.tsx`.

```tsx file=src/main.tsx
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { Timeline, type TimelineInstance, type TimelineItem, type TimelineRow } from '@chronaxis/solid';
import '@chronaxis/browser/styles.css';

const rows: TimelineRow[] = [{ id: 'release', label: 'Release' }];
const items: TimelineItem[] = [
  { id: 'prepare', rowId: 'release', label: 'Prepare release', start: '2026-01-05T00:00:00Z', end: '2026-01-09T00:00:00Z' },
  { id: 'verify', rowId: 'release', label: 'Verify release', start: '2026-01-06T00:00:00Z', end: '2026-01-10T00:00:00Z' },
  { id: 'milestone', rowId: 'release', label: 'Release milestone', start: '2026-01-12T00:00:00Z' },
];

function ReleaseTimeline() {
  let timeline: TimelineInstance | null = null;
  const [selected, setSelected] = createSignal('Select an item.');

  function showWeek() {
    timeline?.setRange({ start: '2026-01-05T00:00:00Z', end: '2026-01-10T00:00:00Z' });
  }

  return (
    <>
      <button type="button" onClick={showWeek}>Week view</button>
      <Timeline
        ref={instance => { timeline = instance; }}
        role="region"
        aria-label="Release timeline"
        rows={rows}
        items={items}
        initialRange={{ start: '2026-01-01T00:00:00Z', end: '2026-01-15T00:00:00Z' }}
        overlap={{ mode: 'stack' }}
        onSelectionChange={({ selectedItem }) => setSelected(selectedItem?.label ?? 'Select an item.')}
      />
      <p role="status">{selected()}</p>
    </>
  );
}

const app = document.querySelector('#app');
if (!app) throw new Error('Missing application root');
render(() => <ReleaseTimeline />, app);
```

Run the Vite dev server. Select a task and choose Week view. The ref receives the browser instance on mount and `null` on disposal. The component owns cleanup. Give the host a usable width and import the browser stylesheet once.

## Reactive updates

Pass signal values as `rows={rows()}` and `items={items()}`. Replace arrays to update the timeline. Use a single data signal or Solid’s `batch` to replace both arrays together when row IDs change. The adapter preserves navigation on data updates. Use the exposed instance to change the range after mount.

In server-rendered applications the host starts empty. Solid hydrates the host and the browser timeline mounts on the client. [Shared API reference](./api.md)
