# Interactive project release timelines with React

Use `@chronaxis/react` in a React 18.2–19 application. Mount the timeline in a client component. The ref exposes the browser instance for viewport and selection commands.

## Install

Use a Vite project with React, React DOM, and TypeScript.

```sh
npm install @chronaxis/react @chronaxis/browser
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
    <div id="app"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `src/main.tsx`.

```tsx file=src/main.tsx
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Timeline, type TimelineInstance, type TimelineItem, type TimelineRow } from '@chronaxis/react';
import '@chronaxis/browser/styles.css';

const rows: TimelineRow[] = [{ id: 'release', label: 'Release' }];
const items: TimelineItem[] = [
  { id: 'prepare', rowId: 'release', label: 'Prepare release', start: '2026-01-05T00:00:00Z', end: '2026-01-09T00:00:00Z' },
  { id: 'verify', rowId: 'release', label: 'Verify release', start: '2026-01-06T00:00:00Z', end: '2026-01-10T00:00:00Z' },
  { id: 'milestone', rowId: 'release', label: 'Release milestone', start: '2026-01-12T00:00:00Z' },
];

function ReleaseTimeline() {
  const timeline = useRef<TimelineInstance>(null);
  const [selected, setSelected] = useState('Select an item.');

  function showWeek() {
    timeline.current?.setRange({ start: '2026-01-05T00:00:00Z', end: '2026-01-10T00:00:00Z' });
  }

  return (
    <>
      <button type="button" onClick={showWeek}>Week view</button>
      <Timeline
        ref={timeline}
        role="region"
        aria-label="Release timeline"
        rows={rows}
        items={items}
        initialRange={{ start: '2026-01-01T00:00:00Z', end: '2026-01-15T00:00:00Z' }}
        overlap={{ mode: 'stack' }}
        onSelectionChange={({ selectedItem }) => setSelected(selectedItem?.label ?? 'Select an item.')}
      />
      <p role="status">{selected}</p>
    </>
  );
}

const app = document.querySelector('#app');
if (!app) throw new Error('Missing application root');
createRoot(app).render(<ReleaseTimeline />);
```

Run the Vite dev server. The Week view button calls the mounted instance because `initialRange` applies only at mount. Replace the `rows` and `items` arrays through props for data updates. Import the browser stylesheet once in your application and give the timeline's host a usable width. [Shared API reference](./api.md)
