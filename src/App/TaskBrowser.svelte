<!--
	@component
	Browses a project's task scopes and nested families and collects arguments for the selected task.
-->
<script lang="ts">
	import { onMount } from 'svelte'
	import { getRenderer, onKeyPress } from 'opentui-svelte'
	import {
		buildFamilyOptions,
		loadTaskGroups,
		type TaskGroups,
		type TaskRow,
		type TaskScope
	} from '#lib/tasks.ts'
	import { theme } from '#lib/theme.ts'
	import KeyHints from './KeyHints.svelte'
	import NumberedSelect from './NumberedSelect.svelte'
	import ScopeTabs from './TaskBrowser/ScopeTabs.svelte'
	import TaskOutput from './TaskBrowser/TaskOutput.svelte'

	let { project, onBack }: { project: string; onBack: () => void } = $props()
	const renderer = getRenderer()
	const scopes: TaskScope[] = ['Project', 'Inherited', 'Global']
	const countFormatter = new Intl.NumberFormat()
	type Run = { name: string; args: string[]; terminal: boolean }

	let groups = $state.raw<TaskGroups>()
	let scope = $state<TaskScope>('Project')
	let family = $state('')
	let rows = $derived(buildFamilyOptions(groups?.[scope] ?? [], family))
	let selectedIndex = $state(0)
	let selected = $derived(rows[selectedIndex])
	let args = $state.raw<string[]>([])
	let addingArgument = $state(false)
	let activeRun = $state.raw<Run>()
	let message = $state('')
	let showScopeHint = $derived(
		scope === 'Project' && Boolean(groups?.Inherited.length || groups?.Global.length)
	)
	let taskLoadController: AbortController

	async function refreshTasks() {
		taskLoadController?.abort()
		taskLoadController = new AbortController()
		const { signal } = taskLoadController
		groups = undefined
		openFamily('')

		try {
			const result = await loadTaskGroups(project, signal)
			if (signal.aborted) return

			groups = result
		} catch (error) {
			if (signal.aborted) return

			message = error instanceof Error ? error.message : String(error)
		}
	}

	onMount(() => {
		void refreshTasks()
		return () => taskLoadController.abort()
	})

	function openFamily(prefix: string) {
		family = prefix
		selectedIndex = 0
		args = []
		message = ''
	}

	function selectScope(index: number) {
		const next = scopes[index]
		if (!next || next === scope || addingArgument) return

		scope = next
		openFamily('')
	}

	function selectRow(row: TaskRow) {
		if (row.family) {
			openFamily(row.family)
			return
		}

		if (row.value && !activeRun && !addingArgument) {
			activeRun = { name: row.value, args, terminal: Boolean(row.terminal) }
		}
	}

	function getTasksView() {
		if (!groups && !message) return loading
		if (rows.length) return taskSelect
		if (groups && scope === 'Project') return noProjectTasks
		if (!message) return noScopeTasks
	}

	function highlightRow(index: number) {
		if (selectedIndex === index) return

		selectedIndex = index
		args = []
		message = ''
	}

	function goBack() {
		if (!family) {
			onBack()
			return
		}

		const parentEnd = family.lastIndexOf(':', family.length - 2) + 1
		openFamily(family.slice(0, parentEnd))
	}

	onKeyPress((key) => {
		if (key.repeated || activeRun) return

		if (addingArgument) {
			addingArgument = key.name !== 'escape'
			return
		}

		switch (key.name) {
			case 'escape':
				goBack()
				break
			case 'q':
				renderer.destroy()
				break
			case 'f5':
				void refreshTasks()
				break
			case 'tab': {
				const offset = key.shift ? -1 : 1
				selectScope((scopes.indexOf(scope) + scopes.length + offset) % scopes.length)
				break
			}
			case 'r':
				if (selected?.value) selectRow(selected)

				break
			case 'a':
				if (selected?.value) addingArgument = true

				break
			case 'backspace':
				args = args.slice(0, -1)
				break
		}
	})

	function addArgument(value: string) {
		args = [...args, value]
		addingArgument = false
	}

	function closeOutput(status = '') {
		activeRun = undefined
		message = status
	}
</script>

{#snippet loading()}
	<text>Loading tasks…</text>
{/snippet}

{#snippet taskSelect()}
	{#key scope + '/' + family}
		<NumberedSelect
			focused={!addingArgument}
			options={rows}
			{selectedIndex}
			onChange={highlightRow}
			onSelect={(index) => selectRow(rows[index])}
		/>
	{/key}
{/snippet}

{#snippet noProjectTasks()}
	<text>No Mise tasks defined here yet</text>
	{#if showScopeHint}
		<text fg={theme.muted}>Press Tab to browse inherited or global tasks.</text>
	{/if}
{/snippet}

{#snippet noScopeTasks()}
	<text>No {scope.toLowerCase()} tasks.</text>
{/snippet}

{#snippet footer()}
	{#if args.length}<text>Arguments {JSON.stringify(args)}</text>{/if}
	<KeyHints
		hints={selected?.family
			? ['Tab scope', '↑↓ or number select', 'Enter open family']
			: ['Tab scope', '↑↓ or number select', 'Enter/r run', 'a argument', 'Backspace undo']}
	/>
{/snippet}

{#snippet browser()}
	{#if groups}
		<ScopeTabs
			options={scopes.map((name) => ({
				name: `${name} (${countFormatter.format(groups?.[name].length ?? 0)})`
			}))}
			selectedIndex={scopes.indexOf(scope)}
			onSelect={selectScope}
		/>
	{/if}
	<box
		title={family ? ` ${family}* ` : ' Tasks '}
		border
		borderColor={theme.border}
		flexDirection="column"
		flexGrow={1}
	>
		{@render getTasksView()?.()}
	</box>
	{#if message}<text fg={theme.warning}>{message}</text>{/if}
	{#if addingArgument}
		<text>Type one argument, including any spaces. Enter adds it. Esc cancels.</text>
		<input focused onSubmit={addArgument} />
	{:else}
		{@render footer()}
	{/if}
{/snippet}

{#if activeRun}
	<TaskOutput {project} {...activeRun} onClose={closeOutput} />
{:else}
	{@render browser()}
{/if}
