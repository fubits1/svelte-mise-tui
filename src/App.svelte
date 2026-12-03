<!--
	@component
	Discovers mise projects and keeps the selected project row when the task browser closes.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { getRenderer, onKeyPress, TerminalDimensions } from 'opentui-svelte';
	import { label, projects, type ProjectListing } from '#lib/mise.ts';
	import { selectionColors, theme } from '#lib/theme.ts';
	import TaskBrowser from './App/TaskBrowser.svelte';

	const renderer = getRenderer();
	const terminal = new TerminalDimensions();
	let project = $state('');
	let selectedIndex = $state(0);
	let listing = $state.raw<ProjectListing>();
	let errorMessage = $state('');
	let showSkipped = $state(false);
	let detailsHeight = $derived(Math.min(8, Math.max(1, Math.floor(terminal.height / 3))));
	let discovery: AbortController;

	async function refreshProjects() {
		discovery?.abort();
		discovery = new AbortController();
		const { signal } = discovery;
		listing = undefined;
		errorMessage = '';
		showSkipped = false;
		selectedIndex = 0;

		try {
			const result = await projects(signal);
			if (!signal.aborted) listing = result;
		} catch (error) {
			if (!signal.aborted) errorMessage = error instanceof Error ? error.message : String(error);
		}
	}

	onMount(() => {
		void refreshProjects();
		return () => discovery.abort();
	});

	onKeyPress((key) => {
		if (project || key.repeated) return;

		if (key.name === 'escape' && showSkipped) {
			showSkipped = false;
			return;
		}

		if (key.name === 'd' && listing?.skipped.length) showSkipped = !showSkipped;
		if (key.name === 'f5') void refreshProjects();
		if (key.name === 'q' || key.name === 'escape') renderer.destroy();
	});
</script>

<box width="100%" height="100%" flexDirection="column" padding={1}>
	<text fg={theme.text}><b fg={theme.accent}>mise</b>  {project ? label(project) : 'Projects'}</text>
	{#if project}
		<TaskBrowser {project} onBack={() => { project = ''; }} />
	{:else}
		<box title=" Projects " border borderColor={theme.border} flexDirection="column" flexGrow={1}>
			{#if errorMessage}
				<text fg={theme.error}>{errorMessage}</text>
			{:else if !listing}
				<text>Finding projects…</text>
			{:else}
				{#if listing.options.length}
					<select
						{...selectionColors}
						focused={!showSkipped}
						flexGrow={1}
						minHeight={0}
						showDescription={false}
            options={listing.options}
						{selectedIndex}
						onChange={(index) => { selectedIndex = index; }}
						onSelect={(index) => {
							const option = listing?.options[index];
							if (!showSkipped && option) project = option.value;
						}}
					></select>
				{:else}
					<text>No mise projects found.</text>
				{/if}
				{#if listing.warning}<text fg={theme.warning}>{listing.warning}</text>{/if}
				{#if listing.skipped.length}
					<text fg={theme.warning} flexShrink={0} onMouseDown={() => { showSkipped = !showSkipped; }}>
						{showSkipped ? '▾' : '▸'} Skipped directories ({listing.skipped.length})   [d]
					</text>
					{#if showSkipped}
						<scrollbox focused maxHeight={detailsHeight} flexShrink={0}>
							{#each listing.skipped as directory (directory.path)}
								<text><span fg={theme.warning}>{directory.code}</span>  {label(directory.path)}</text>
							{/each}
						</scrollbox>
					{/if}
				{/if}
			{/if}
		</box>
		<text fg={theme.muted}>{showSkipped ? '↑↓ scroll   Esc collapse' : '↑↓ select   Enter open   F5 refresh   q quit'}</text>
	{/if}
</box>
