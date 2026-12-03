<!--
	@component
	Keeps the OpenTUI tab highlight in sync with keyboard and mouse scope changes.
-->
<script lang="ts">
	import { TerminalDimensions } from 'opentui-svelte'
	import type { TabSelectRenderable } from 'opentui-svelte/core'
	import { selectionColors, theme } from '#lib/theme.ts'

	let {
		options,
		selectedIndex,
		onSelect
	}: {
		options: { name: string }[]
		selectedIndex: number
		onSelect: (index: number) => void
	} = $props()

	const terminal = new TerminalDimensions()
	let tabWidth = $derived(
		Math.min(19, Math.max(1, Math.floor((terminal.width - 2) / options.length)))
	)
	let labels = $derived(
		options.map(({ name }) => ({
			name: ' '.repeat(Math.max(0, Math.floor((tabWidth - 2 - name.length) / 2))) + name,
			description: ''
		}))
	)

	function attachSelection(element: { renderable: TabSelectRenderable }) {
		element.renderable.focusable = false
		$effect(() => element.renderable.setSelectedIndex(selectedIndex))
	}
</script>

<box flexDirection="row" height={1} flexShrink={0}>
	{#each options as option, index (option.name)}
		<text
			fg={index === selectedIndex ? theme.selection : theme.tab}
			onMouseDown={() => onSelect(index)}
		>
			{'▄'.repeat(tabWidth)}
		</text>
	{/each}
</box>
<tab-select
	{...selectionColors}
	backgroundColor={theme.tab}
	width={tabWidth * options.length}
	options={labels}
	{tabWidth}
	showDescription={false}
	{@attach attachSelection}
	onMouseDown={(event) => {
		if (event.target) {
			onSelect(Math.floor((event.x - event.target.x) / tabWidth))
		}
	}}
></tab-select>
