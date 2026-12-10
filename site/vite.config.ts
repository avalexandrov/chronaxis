import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { guidePages, staticDocs } from './docs';

const pages = [
  'index.html',
  ...['project-release', 'deployment', 'booking', 'history'].map((name) => `examples/${name}/index.html`),
  ...guidePages,
  'performance/index.html',
];

export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  plugins: [staticDocs()],
  build: { rollupOptions: { input: Object.fromEntries(pages.map((page) => [page, resolve(import.meta.dirname, page)])) } },
});
