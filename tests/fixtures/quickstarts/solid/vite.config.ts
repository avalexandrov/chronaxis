import { defineConfig } from 'vite';
import solid from 'vite-plugin-solid';

export default defineConfig({
  plugins: [solid({ ssr: true })],
  build: { rollupOptions: { input: ['index.html', 'hydration/index.html'] } },
});
