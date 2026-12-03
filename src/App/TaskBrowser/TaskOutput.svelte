<!--
	@component
	Runs a mise task, streams output into the browser and hands interactive tasks the terminal.
-->
<script lang="ts">
	import { onMount } from 'svelte'
	import { getRenderer, onAnimationTick, onKeyPress } from 'opentui-svelte'
	import {
		EmbeddedTerminalRenderable,
		MouseButton,
		MouseEvent,
		type BoxRenderable
	} from 'opentui-svelte/core'
	import { runTask } from '#lib/mise.ts'
	import { theme } from '#lib/theme.ts'

	let {
		project,
		name,
		args,
		terminal,
		onClose
	}: {
		project: string
		name: string
		args: string[]
		terminal: boolean
		onClose: (status?: string) => void
	} = $props()

	const renderer = getRenderer()
	const executionController = new AbortController()
	let viewport: EmbeddedTerminalRenderable | undefined
	let status = $state('')
	let statusColor = $state(theme.accent)
	let running = $state(true)
	const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
	let frame = $state(0)

	onAnimationTick(
		() => (running && !terminal ? 10 : undefined),
		() => {
			frame = (frame + 1) % frames.length
		}
	)

	function attachTerminal(element: { renderable: BoxRenderable }) {
		const screen = new EmbeddedTerminalRenderable(renderer, {
			width: '100%',
			height: '100%',
			maxScrollback: 1000,
			transparentBackground: true
		})
		element.renderable.add(screen)
		// Piped task output uses LF. Terminal newline mode also returns the cursor to column zero.
		screen.write('\x1b[20h')
		viewport = screen

		return () => {
			viewport = undefined
			screen.destroy()
		}
	}

	function scrollOutput(direction: 'up' | 'down') {
		if (!viewport) return

		// EmbeddedTerminal exposes scrollback navigation through its wheel handler.
		viewport.processMouseEvent(
			new MouseEvent(viewport, {
				type: 'scroll',
				x: viewport.x,
				y: viewport.y,
				button: direction === 'up' ? MouseButton.WHEEL_UP : MouseButton.WHEEL_DOWN,
				modifiers: { shift: false, alt: false, ctrl: false },
				scroll: { direction, delta: 1 }
			})
		)
	}

	async function execute() {
		try {
			if (terminal) await renderer.suspend()

			const code = await runTask(
				project,
				name,
				args,
				terminal,
				executionController.signal,
				(chunk: string) => viewport?.write(chunk)
			)
			status = `${name} exited with status ${code}`
			statusColor = code === 0 ? theme.success : theme.error
		} catch (error) {
			status = error instanceof Error ? error.message : String(error)
			statusColor = theme.error
		} finally {
			running = false
			if (terminal) {
				await renderer.resume()
				onClose(status)
			}
		}
	}

	onMount(() => {
		void execute()
		return () => executionController.abort()
	})

	onKeyPress((key) => {
		if (terminal) return
		if (key.name === 'up' || key.name === 'down') scrollOutput(key.name)
		if (key.repeated || key.name !== 'escape') return

		if (running) {
			executionController.abort()
		} else {
			onClose()
		}
	})
</script>

<box
	title={` ${name} `}
	border
	borderColor={statusColor}
	flexDirection="column"
	flexBasis={0}
	minHeight={0}
	flexGrow={1}
>
	{#if !terminal}
		<box {@attach attachTerminal} minHeight={0} flexGrow={1}></box>
	{/if}
</box>
<text flexShrink={0}>
	<b fg={statusColor}>{running ? `${frames[frame]} Running ${name}` : status}</b>
	<span fg={theme.muted}>
		{running ? '   ↑↓ scroll   Esc cancel' : '   ↑↓ scroll   Esc back to tasks'}
	</span>
</text>
