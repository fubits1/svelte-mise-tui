<!--
	@component
	Discovers mise projects and keeps the selected project row when the task browser closes.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { getRenderer, onKeyPress } from 'opentui-svelte';
	import { label, projects } from './mise.js';
	import TaskBrowser from './App/TaskBrowser.svelte';

	const renderer = getRenderer();
	let project = $state('');
	let selectedIndex = $state(0);
	let listing = $state.raw<ReturnType<typeof projects>>();
	let discovery: AbortController;

	function refreshProjects() {
		discovery?.abort();
		discovery = new AbortController();
		listing = projects(discovery.signal);
		selectedIndex = 0;
	}

	onMount(() => {
		refreshProjects();
		return () => discovery.abort();
	});

	onKeyPress((key) => {
		if (project || key.repeated) return;

		if (key.name === 'f5') refreshProjects();
		if (key.name === 'q' || key.name === 'escape') renderer.destroy();
	});
</script>

<box width="100%" height="100%" flexDirection="column" padding={1}>
	<text><b fg="#82c7bc">mise</b>  {project ? label(project) : 'Projects'}</text>
	{#if project}
		<TaskBrowser {project} onBack={() => { project = ''; }} />
	{:else}
		<box title=" Projects " border borderColor="#597084" flexDirection="column" flexGrow={1}>
			{#await listing}
				<text>Finding projects…</text>
			{:then result}
				{#if result?.options.length}
					<select
						focused
						flexGrow={1}
						showDescription={false}
						options={result.options}
						{selectedIndex}
						onChange={(index) => { selectedIndex = index; }}
						onSelect={(_, option) => { project = option.value; }}
					></select>
				{:else if result}
					<text>No mise projects found.</text>
				{/if}
				{#if result?.warning}<text fg="#efb875">{result.warning}</text>{/if}
			{:catch error}
				<text fg="#efb875">{error instanceof Error ? error.message : String(error)}</text>
			{/await}
		</box>
		<text fg="#a6b8cc">↑↓ select   Enter open   F5 refresh   q quit</text>
	{/if}
</box>
