<!--
	@component
	Discovers mise projects and keeps the selected project row when the task browser closes.
-->
<script lang="ts">
	import { onMount } from 'svelte'
	import { getRenderer, onKeyPress, TerminalDimensions } from 'opentui-svelte'
	import {
		discoveryRoot,
		getStartIndex,
		toPathLabel,
		loadProjects,
		type ProjectListing
	} from '#lib/projects.ts'
	import { theme } from '#lib/theme.ts'
	import manifest from '../package.json' with { type: 'json' }
	import NumberedSelect from './App/NumberedSelect.svelte'
	import TaskBrowser from './App/TaskBrowser.svelte'

	const renderer = getRenderer()
	const terminal = new TerminalDimensions()
	const countFormatter = new Intl.NumberFormat()
	let project = $state('')
	let selectedIndex = $state(0)
	let listing = $state.raw<ProjectListing>()
	let errorMessage = $state('')
	let showSkipped = $state(false)
	let detailsHeight = $derived(Math.min(8, Math.max(1, Math.floor(terminal.height / 3))))
	let discoveryController: AbortController

	async function refreshProjects() {
		discoveryController?.abort()
		discoveryController = new AbortController()
		const { signal } = discoveryController
		listing = undefined
		errorMessage = ''
		showSkipped = false
		selectedIndex = 0

		try {
			const result = await loadProjects(signal)
			if (!signal.aborted) {
				listing = result
				selectedIndex = getStartIndex(result.options)
			}
		} catch (error) {
			if (!signal.aborted) {
				errorMessage = error instanceof Error ? error.message : String(error)
			}
		}
	}

	onMount(() => {
		void refreshProjects()
		return () => discoveryController.abort()
	})

	onKeyPress((key) => {
		if (project || key.repeated) return

		if (key.name === 'escape' && showSkipped) {
			showSkipped = false
			return
		}

		if (key.name === 'd' && listing?.skipped.length) showSkipped = !showSkipped
		if (key.name === 'f5') void refreshProjects()
		if (key.name === 'q' || key.name === 'escape') {
			renderer.destroy()
		}
	})
</script>

<box width="100%" height="100%" flexDirection="column" padding={1}>
	<box flexDirection="row" justifyContent="space-between" flexShrink={0}>
		<text fg={theme.text}>
			<b fg={theme.accent}>mtui</b>
			{toPathLabel(project || discoveryRoot)}
		</text>
		<text fg={theme.muted} flexShrink={0}>v{manifest.version}</text>
	</box>
	{#if project}
		<TaskBrowser
			{project}
			onBack={() => {
				project = ''
			}}
		/>
	{:else}
		<box
			title=" Mise Projects "
			border
			borderColor={theme.border}
			flexDirection="column"
			flexGrow={1}
		>
			{#if errorMessage}
				<text fg={theme.error}>{errorMessage}</text>
			{:else if !listing}
				<text>Finding projects…</text>
			{:else if listing.options.length}
				<NumberedSelect
					focused={!showSkipped}
					showDescription={false}
					options={listing.options}
					{selectedIndex}
					onChange={(index) => {
						selectedIndex = index
					}}
					onSelect={(index) => {
						const option = listing?.options[index]
						if (!showSkipped && option) {
							project = option.value
						}
					}}
				/>
			{:else}
				<text>No mise projects found.</text>
			{/if}
			{#if listing?.warning}<text fg={theme.warning}>{listing.warning}</text>{/if}
			{#if listing?.skipped.length}
				<text
					fg={theme.warning}
					flexShrink={0}
					onMouseDown={() => {
						showSkipped = !showSkipped
					}}
				>
					{showSkipped ? '▾' : '▸'} Skipped directories ({countFormatter.format(
						listing.skipped.length
					)}) [d]
				</text>
			{/if}
			{#if showSkipped && listing}
				<scrollbox focused maxHeight={detailsHeight} flexShrink={0}>
					{#each listing.skipped as directory (directory.path)}
						<text>
							<span fg={theme.warning}>{directory.code}</span>
							{toPathLabel(directory.path)}
						</text>
					{/each}
				</scrollbox>
			{/if}
		</box>
		<text fg={theme.muted}>
			{showSkipped
				? '↑↓ scroll   Esc collapse'
				: '↑↓ or number select   Enter open   F5 refresh   q quit'}
		</text>
	{/if}
</box>
