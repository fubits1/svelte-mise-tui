<!--
	@component
	Select a row by typing its displayed number, then activate it with Enter.
-->
<script lang="ts">
	import { onKeyPress } from 'opentui-svelte'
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
		options: { name: string; description: string }[]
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

	let numberedOptions = $derived(
		options.map((option, index) => ({
			...option,
			name: `(${rowNumberFormatter.format(index + 1)}) ${option.name}`
		}))
	)
	let digits = $state('')
	let invalid = $derived(digits !== '' && (Number(digits) < 1 || Number(digits) > options.length))

	onKeyPress((key) => {
		if (!focused || key.repeated) return

		const digit = key.sequence
		const isDigit = digit.length === 1 && digit >= '0' && digit <= '9' && !key.ctrl && !key.meta
		if (isDigit) {
			digits = invalid ? digit : digits + digit
			if (!invalid) flushSync(() => onChange(Number(digits) - 1))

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
	{onChange}
	onSelect={(index) => {
		if (focused && !invalid) {
			onSelect(index)
		}
	}}
></select>
{#if invalid}
	<text fg={theme.warning}>
		Choose a row from 1 to {rowNumberFormatter.format(options.length)}.
	</text>
{/if}
