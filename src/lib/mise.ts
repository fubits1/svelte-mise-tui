import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { $ } from 'dax'

const exec = promisify(execFile)

export async function loadMiseMetadata(args: string[], cwd: string, signal: AbortSignal) {
	const result = await exec('mise', args, {
		cwd,
		signal,
		maxBuffer: 32 * 1024 * 1024,
		timeout: 60000,
		env: { ...process.env, NO_COLOR: '1' }
	})
	return result.stdout
}

export async function runTask(
	project: string,
	name: string,
	args: string[],
	terminal: boolean,
	signal: AbortSignal,
	append: (chunk: string) => void
) {
	const command = $`mise run --raw ${name} ${args}`.cwd(project).noThrow().signal(signal)
	function createOutputStream() {
		const decoder = new TextDecoder()
		return new WritableStream<Uint8Array>({
			write(bytes) {
				append(decoder.decode(bytes, { stream: true }))
			},
			close() {
				append(decoder.decode())
			}
		})
	}
	let taskCommand: typeof command
	if (terminal) {
		taskCommand = command.stdin('inherit').stdout('inherit').stderr('inherit')
	} else {
		taskCommand = command.stdin('null').stdout(createOutputStream()).stderr(createOutputStream())
		if (
			process.env.FORCE_COLOR === undefined &&
			!process.env.NO_COLOR &&
			process.env.TERM !== 'dumb'
		) {
			const depth = process.stdout.getColorDepth?.() ?? 1
			const colorLevel = depth >= 24 ? 3 : depth >= 8 ? 2 : depth >= 4 ? 1 : 0
			taskCommand = taskCommand.env('FORCE_COLOR', String(colorLevel))
		}
	}
	const result = await taskCommand
	return result.code
}
