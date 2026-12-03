import { render } from 'opentui-svelte';
import App from './App.svelte';

await render(App, { renderer: { exitOnCtrlC: true } });
