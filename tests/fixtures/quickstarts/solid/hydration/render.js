import { readFileSync, writeFileSync } from 'node:fs';
import { createComponent } from 'solid-js';
import { generateHydrationScript, renderToString } from 'solid-js/web';
import { App } from './App';

const path = 'dist/hydration/index.html';
const body = renderToString(() => createComponent(App, {}));
if (!body.includes('id="timeline"') || body.includes('data-chronaxis-item-id')) {
  throw new Error('Expected only the Solid host on the server');
}
const html = readFileSync(path, 'utf8')
  .replace('</head>', () => generateHydrationScript() + '</head>')
  .replace('<!--ssr-->', () => body);
writeFileSync(path, html);
