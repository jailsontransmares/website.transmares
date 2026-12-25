import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  appType: 'mpa',
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      input: {
        hub: resolve(__dirname, 'hub/index.html')
      }
    }
  }
});
