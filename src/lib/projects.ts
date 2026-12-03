import { readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { isIgnoredDirectory } from '#lib/ignored.ts'
import { loadMiseMetadata } from '#lib/mise.ts'

const home = homedir()
const configuredRoot = process.env.MISE_TUI_ROOT || '~/Developer'
export const discoveryRoot =
	configuredRoot === '~' || configuredRoot.startsWith('~/')
		? resolve(home, configuredRoot.slice(2))
		: resolve(configuredRoot)

const startDirectory = process.cwd()

// Options are sorted by path, so the last project that contains the start directory is the deepest.
export function getStartIndex(options: ProjectListing['options']) {
	const index = options.findLastIndex(
		(option) => startDirectory === option.value || startDirectory.startsWith(option.value + sep)
	)
	return Math.max(0, index)
}

export type ProjectListing = {
	options: { name: string; value: string; description: string }[]
	skipped: { path: string; code: string }[]
	warning: string
}

export function toPathLabel(path: string) {
	const suffix = relative(home, path)
	if (suffix === '..' || suffix.startsWith('..' + sep)) return path

	return suffix ? `~/${suffix}` : '~'
}

async function isFile(path: string) {
	return (await stat(path).catch(() => undefined))?.isFile() === true
}

export async function loadProjects(signal: AbortSignal): Promise<ProjectListing> {
	const roots = new Set<string>()
	const warnings: string[] = []
	const skipped: ProjectListing['skipped'] = []
	async function collectTrackedRoots() {
		const output = await loadMiseMetadata(
			['config', 'ls', '--tracked-configs'],
			discoveryRoot,
			signal
		)
		for (const path of output.split('\n')) {
			if (!isAbsolute(path) || basename(path) !== 'mise.toml') continue

			const directory = dirname(path)
			const suffix = relative(discoveryRoot, directory)
			if (
				suffix === '..' ||
				suffix.startsWith('..' + sep) ||
				isIgnoredDirectory(relative(home, directory))
			) {
				continue
			}
			if (await isFile(path)) {
				roots.add(directory)
			}
		}
	}

	async function scan() {
		const pending = [discoveryRoot]
		async function visit(directory: string) {
			signal.throwIfAborted()
			let entries
			try {
				entries = await readdir(directory, { withFileTypes: true })
			} catch (error) {
				const code =
					error instanceof Error && 'code' in error && typeof error.code === 'string'
						? error.code
						: 'UNKNOWN'
				if (code !== 'ENOENT') skipped.push({ path: directory, code })

				return
			}
			for (const entry of entries) {
				const path = join(directory, entry.name)
				if (
					entry.name === 'mise.toml' &&
					(entry.isFile() || (entry.isSymbolicLink() && (await isFile(path))))
				) {
					roots.add(directory)
				}
				if (entry.isDirectory() && !isIgnoredDirectory(relative(home, path))) {
					pending.push(path)
				}
			}
		}
		while (pending.length) await Promise.all(pending.splice(-24).map(visit))
	}

	if (isIgnoredDirectory(relative(home, discoveryRoot))) {
		return { options: [], skipped, warning: '' }
	}

	await Promise.all([
		scan(),
		collectTrackedRoots().catch((error: unknown) => {
			warnings.push(`Tracked configs: ${error instanceof Error ? error.message : String(error)}`)
		})
	])
	return {
		options: [...roots]
			.sort()
			.map((path) => ({ name: toPathLabel(path), value: path, description: '' })),
		skipped: skipped.sort((left, right) => left.path.localeCompare(right.path)),
		warning: warnings.join(' ')
	}
}
