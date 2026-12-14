<!--
	@component
	Footer line with muted key hints, optionally led by a status. Keeps the gaps between hints, which
	opentui-svelte would otherwise collapse to single spaces.
-->
<script lang="ts">
	import type { Snippet } from 'svelte'
	import { theme } from '#lib/theme.ts'

	let { hints, children }: { hints: string[]; children?: Snippet } = $props()
	const gap = '   '
</script>

<text fg={theme.muted} whiteSpace="pre" flexShrink={0}>
	{@render children?.()}{children ? gap : ''}{hints.join(gap)}
</text>
