import { chmod, copyFile } from 'node:fs/promises';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import config from './svelte.config.ts';

export default defineConfig({
  plugins: [
    svelte({ configFile: false, ...config }),
    {
      name: 'mise-tui-package',
      async writeBundle() {
        await copyFile('src/lib/.ignore', 'dist/.ignore');
        await chmod('dist/mise-tui.js', 0o755);
      }
    }
  ],
  resolve: { conditions: ['svelte-custom-renderer', 'node', 'import'] },
  build: {
    emptyOutDir: false,
    target: 'node26',
    minify: false,
    lib: {
      entry: { 'mise-tui': 'bin/mise-tui.ts', app: 'src/index.ts' },
      formats: ['es'],
      fileName: (_format, name) => name + '.js'
    },
    rolldownOptions: {
      platform: 'node',
      external: /^(?:node:|(?:dax|opentui-svelte|svelte)(?:\/|$))/
    }
  }
});
