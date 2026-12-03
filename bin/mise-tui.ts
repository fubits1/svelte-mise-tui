#!/usr/bin/env -S node --experimental-ffi --conditions=svelte-custom-renderer
import { register } from 'opentui-svelte/node-hooks';
import config from '../svelte.config.ts';

register(config);
await import('../src/index.ts');
