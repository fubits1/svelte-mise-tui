<!--
	@component
	Runs a mise task, streams output into the browser and hands interactive tasks the terminal.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { getRenderer, onKeyPress } from 'opentui-svelte';
	import { runTask } from '../../mise.js';

	let { project, name, args, terminal, onClose }: {
		project: string;
		name: string;
		args: string[];
		terminal: boolean;
		onClose: (status?: string) => void;
	} = $props();

	const renderer = getRenderer();
	const execution = new AbortController();
	const outputLimit = 65536;
	let output = $state('');
	let status = $state('');
	let running = $state(true);

	function appendOutput(chunk: string) {
		output = (output + chunk).slice(-outputLimit);
	}

	async function execute() {
		try {
			if (terminal) await renderer.suspend();

			status = await runTask(project, name, args, terminal, execution.signal, appendOutput);
		} catch (error) {
			status = error instanceof Error ? error.message : String(error);
		} finally {
			running = false;
			if (terminal) {
				await renderer.resume();
				onClose(status);
			}
		}
	}

	onMount(() => {
		void execute();
		return () => execution.abort();
	});

	onKeyPress((key) => {
		if (terminal || key.repeated || key.name !== 'escape') return;

		if (running) execution.abort();
		else onClose();
	});
</script>

<box title={` ${name} `} border flexDirection="column" flexBasis={0} minHeight={0} flexGrow={1}>
  <scrollbox focused stickyScroll stickyStart="bottom" minHeight={0} flexGrow={1}>
		<text whiteSpace="pre">{output}</text>
	</scrollbox>
</box>
<text flexShrink={0}>{running ? 'Running…   Esc cancel' : `${status}   Esc back to tasks`}</text>
