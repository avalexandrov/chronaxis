# Interactive timelines with Vue 3

Use `@chronaxis/vue` in a Vue 3 application that satisfies `^3.5.0`. The adapter creates its browser instance after mount and exposes it through a Vue template ref.

## Install

Use a Vite project with Vue and TypeScript.

```sh
npm install @chronaxis/vue @chronaxis/browser vue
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
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

Create `src/main.ts`.

```ts file=src/main.ts
import { createApp } from 'vue';
import App from './App.vue';
import '@chronaxis/browser/styles.css';

createApp(App).mount('#app');
```

Create `src/App.vue`.

```vue file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import {
  Timeline,
  type ChronaxisVueHandle,
  type SelectionChangeEvent,
  type TimelineItem,
  type TimelineRow,
} from '@chronaxis/vue';

const rows: TimelineRow[] = [{ id: 'release', label: 'Release' }];
const items: TimelineItem[] = [
  { id: 'prepare', rowId: 'release', label: 'Prepare release', start: '2026-01-05T00:00:00Z', end: '2026-01-09T00:00:00Z' },
  { id: 'verify', rowId: 'release', label: 'Verify release', start: '2026-01-06T00:00:00Z', end: '2026-01-10T00:00:00Z' },
  { id: 'milestone', rowId: 'release', label: 'Release milestone', start: '2026-01-12T00:00:00Z' },
];
const timeline = ref<ChronaxisVueHandle | null>(null);
const selected = ref('Select an item.');

function showWeek() {
  timeline.value?.instance?.setRange({ start: '2026-01-05T00:00:00Z', end: '2026-01-10T00:00:00Z' });
}

function select({ selectedItem }: SelectionChangeEvent) {
  selected.value = selectedItem?.label ?? 'Select an item.';
}
</script>

<template>
  <button type="button" @click="showWeek">Week view</button>
  <Timeline
    ref="timeline"
    role="region"
    aria-label="Release timeline"
    :rows="rows"
    :items="items"
    :initial-range="{ start: '2026-01-01T00:00:00Z', end: '2026-01-15T00:00:00Z' }"
    :overlap="{ mode: 'stack' }"
    @selection-change="select"
  />
  <p role="status">{{ selected }}</p>
</template>
```

Run the Vite dev server. To update the timeline from reactive data, replace the `rows` or `items` array. Use the exposed instance to change the viewport after mount. The adapter disposes of the instance on unmount. [Shared API reference](./api.md)
