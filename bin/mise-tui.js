#!/usr/bin/env -S node --experimental-ffi
import { fileURLToPath } from 'node:url';
import { resolveOptions } from 'opentui-svelte/compile';
import { register } from 'opentui-svelte/node-hooks';

register(await resolveOptions({ configFile: fileURLToPath(new URL('../svelte.config.js', import.meta.url)) }));
await import('../src/index.js');
