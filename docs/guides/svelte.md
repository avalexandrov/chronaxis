# Interactive timelines with Svelte 5

Use Svelte 5 in a TypeScript project using Vite and `@sveltejs/vite-plugin-svelte`. After npm publication, install the matching Chronaxis packages with

```sh
npm install @chronaxis/svelte@0.4.0 @chronaxis/browser@0.4.0
```

To use the [0.4.0 release archives](https://github.com/avalexandrov/chronaxis/releases/tag/chronaxis-v0.4.0) directly, download the core, browser and Svelte tarballs into the project root and run

```sh
npm install ./chronaxis-core-0.4.0.tgz ./chronaxis-browser-0.4.0.tgz ./chronaxis-svelte-0.4.0.tgz
```

Use the following `svelte.config.js` in the project root for TypeScript preprocessing. If you already have this file, keep your other settings and update the preprocessor. This lets the example compile on the first Svelte 5 release as well.

```js file=svelte.config.js
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default { preprocess: vitePreprocess({ script: true }) };
```

## Mount the timeline

Create `index.html` in the project root.

```html file=index.html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Release timeline</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

Create `src/main.ts` and import the browser stylesheet once.

```ts file=src/main.ts
import { mount } from 'svelte';
import App from './App.svelte';
import '@chronaxis/browser/styles.css';

mount(App, { target: document.getElementById('app')! });
```

Create `src/App.svelte`.

```svelte file=src/App.svelte
<script lang="ts">
  import {
    Timeline, type ChronaxisSvelteHandle, type TimelineItem, type TimelineRow,
  } from '@chronaxis/svelte';

  interface Task { owner: string }
  const rows: TimelineRow[] = [{ id: 'release', label: 'Release' }];
  const items: TimelineItem<Task>[] = [
    { id: 'prepare', rowId: 'release', label: 'Prepare release', start: '2026-01-05', end: '2026-01-09', data: { owner: 'Mina' } },
    { id: 'verify', rowId: 'release', label: 'Verify release', start: '2026-01-06', end: '2026-01-10', data: { owner: 'Alex' } },
    { id: 'milestone', rowId: 'release', label: 'Release milestone', start: '2026-01-12' },
  ];
  let timeline: ChronaxisSvelteHandle<Task> | undefined;
  let selected = $state('Select an item.');

  function showWeek() {
    timeline?.getInstance()?.setRange({ start: '2026-01-05', end: '2026-01-10' });
  }
</script>

<button type="button" onclick={showWeek}>Week view</button>
<Timeline
  bind:this={timeline}
  role="region"
  aria-label="Release timeline"
  {rows}
  {items}
  initialRange={{ start: '2026-01-01', end: '2026-01-15' }}
  overlap={{ mode: 'stack' }}
  onSelectionChange={({ selectedItem }) => selected = selectedItem?.label ?? 'Select an item.'}
/>
<p role="status">{selected}</p>
```

Run the Vite dev server. Select a task with Enter or a click, then choose Week view. The selected task stays visible while the milestone moves outside the viewport.

## Updating and unmounting

Give the host a nonzero width. Replace the `rows` or `items` array to change the data. Use `$state.raw` for large datasets that you replace as a whole. Pass events as callback props, including `onItemClick` and `onRangeChange`. The initial range and layout settings apply on mount.

During server rendering, Svelte emits an empty host. The component creates the browser instance on client mount and disposes of it on unmount. Use the nullable `getInstance()` result for navigation and selection. [Shared API reference](./api.md)
