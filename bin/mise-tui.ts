#!/usr/bin/env -S node --experimental-ffi --conditions=svelte-custom-renderer
import { register } from 'opentui-svelte/node-hooks'

/**
 * WARN: register() reads no config file and falls back to DEFAULT_RENDERER from opentui-svelte/compile.
 * Pass any other compilerOptions set in vite.config.ts as register({ compilerOptions }).
 */
register()
await import('../src/index.ts')
