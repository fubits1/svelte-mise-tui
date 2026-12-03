<!--
	@component
	Keeps the OpenTUI tab highlight in sync with keyboard and mouse scope changes.
-->
<script lang="ts">
	import { TerminalDimensions } from 'opentui-svelte';
	import type { TabSelectRenderable } from 'opentui-svelte/core';

	let { options, selectedIndex, onSelect }: {
		options: { name: string }[];
		selectedIndex: number;
		onSelect: (index: number) => void;
	} = $props();

	const terminal = new TerminalDimensions();
	let tabWidth = $derived(Math.min(19, Math.max(1, Math.floor((terminal.width - 2) / options.length))));

	function attachSelection(element: { renderable: TabSelectRenderable }) {
		$effect(() => element.renderable.setSelectedIndex(selectedIndex));
	}
</script>

<tab-select
	{options}
	{tabWidth}
	showDescription={false}
	focusable={false}
	{@attach attachSelection}
	onMouseDown={(event) => onSelect(Math.floor((event.x - event.target.x) / tabWidth))}
></tab-select>
