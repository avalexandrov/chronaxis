import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [svelte()],
  ssr: { noExternal: ['@chronaxis/svelte'] },
  build: { rollupOptions: { input: ['index.html', 'hydration/index.html'] } },
});
