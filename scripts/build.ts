import { copyFile, readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { compileComponent } from 'opentui-svelte/compile';
import config from '../svelte.config.ts';

await build({
  entryPoints: { 'mise-tui': 'bin/mise-tui.ts', app: 'src/index.ts' },
  outdir: 'dist',
  splitting: true,
  bundle: true,
  platform: 'node',
  target: 'node26',
  format: 'esm',
  external: ['dax', 'opentui-svelte', 'svelte'],
  plugins: [{
    name: 'opentui-svelte',
    setup(builder) {
      builder.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({
        contents: compileComponent(await readFile(path, 'utf8'), path, config),
        loader: 'js'
      }));
    }
  }]
});

await copyFile(new URL('../src/lib/.ignore', import.meta.url), new URL('../dist/.ignore', import.meta.url));
