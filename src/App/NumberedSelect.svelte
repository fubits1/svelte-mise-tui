<!--
	@component
	Select a row by typing its displayed number, then activate it with Enter.
-->
<script lang="ts">
	import { onKeyPress } from 'opentui-svelte'
	import type { SelectRenderable } from 'opentui-svelte/core'
	import { flushSync } from 'svelte'
	import { selectionColors, theme } from '#lib/theme.ts'

	let {
		options,
		selectedIndex,
		focused,
		showDescription = true,
		onChange,
		onSelect
	}: {
		options: { name: string; description: string; heading?: boolean }[]
		selectedIndex: number
		focused: boolean
		showDescription?: boolean
		onChange: (index: number) => void
		onSelect: (index: number) => void
	} = $props()
	const rowNumberFormatter = new Intl.NumberFormat(undefined, {
		numberingSystem: 'latn',
		useGrouping: false
	})

	let selectable = $derived(options.flatMap((option, index) => (option.heading ? [] : [index])))
	let numberedOptions = $derived(
		options.map((option, index) =>
			option.heading
				? option
				: {
						...option,
						name: `(${rowNumberFormatter.format(selectable.indexOf(index) + 1)}) ${option.name}`
					}
		)
	)
	let digits = $state('')
	let invalid = $derived(
		digits !== '' && (Number(digits) < 1 || Number(digits) > selectable.length)
	)
	let select: SelectRenderable

	function attachSelect(element: { renderable: SelectRenderable }) {
		select = element.renderable
	}

	// Headings can't be selected, so the highlight continues past them in the direction it moved.
	function changeRow(index: number) {
		if (!options[index]?.heading) {
			onChange(index)
			return
		}

		const after = selectable.find((row) => row > index)
		const before = selectable.findLast((row) => row < index)
		const target = index > selectedIndex ? (after ?? before) : (before ?? after)
		if (target === undefined) return

		select.setSelectedIndex(target)
		onChange(target)
	}

	onKeyPress((key) => {
		if (!focused || key.repeated) return

		const digit = key.sequence
		const isDigit = digit.length === 1 && digit >= '0' && digit <= '9' && !key.ctrl && !key.meta
		if (isDigit) {
			digits = invalid ? digit : digits + digit
			if (!invalid) flushSync(() => onChange(selectable[Number(digits) - 1]))

			return
		}

		if (invalid && key.name === 'return') {
			key.preventDefault()
			key.stopPropagation()
			return
		}

		digits = ''
	})
</script>

<select
	{...selectionColors}
	descriptionColor={theme.muted}
	{focused}
	flexGrow={1}
	minHeight={0}
	{showDescription}
	options={numberedOptions}
	{selectedIndex}
	onChange={changeRow}
	onSelect={(index) => {
		if (focused && !invalid && !options[index]?.heading) {
			onSelect(index)
		}
	}}
	{@attach attachSelect}
></select>
{#if invalid}
	<text fg={theme.warning}>
		Choose a row from 1 to {rowNumberFormatter.format(selectable.length)}.
	</text>
{/if}
