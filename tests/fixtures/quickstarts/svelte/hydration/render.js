import { readFileSync, writeFileSync } from 'node:fs';
import { render } from 'svelte/server';
import App from './App.svelte';

const path = 'dist/hydration/index.html';
const { body } = render(App);
if (!body.includes('id="timeline"') || body.includes('data-chronaxis-item-id')) {
  throw new Error('Expected only the Svelte host on the server');
}
writeFileSync(path, readFileSync(path, 'utf8').replace('<!--ssr-->', () => body));
