import { dirname, resolve, sep } from 'node:path'
import { loadMiseMetadata } from '#lib/mise.ts'
import { toPathLabel } from '#lib/projects.ts'

type MiseTask = {
	name: string
	description: string
	source: string
	config_sources?: string[]
	global: boolean
	interactive: boolean
	raw: boolean
}

type Task = { name: string; description: string; terminal: boolean }
export type TaskScope = 'Project' | 'Inherited' | 'Global'
export type TaskGroups = Record<TaskScope, Task[]>
type TaskFamily = {
	name: string
	description: string
	family: string
	value?: never
	terminal?: never
}
export type TaskRow = TaskFamily | (Task & { value: string; family?: never })

async function listTasks(directory: string, signal: AbortSignal): Promise<MiseTask[]> {
	const json = await loadMiseMetadata(
		['tasks', 'ls', '--include-global', '--json'],
		directory,
		signal
	)
	return JSON.parse(json) as MiseTask[]
}

function buildTaskDefinitionKey(task: MiseTask, directory: string) {
	return JSON.stringify([
		task.name,
		task.global,
		...[task.source, ...(task.config_sources ?? [])].map((path) => resolve(directory, path))
	])
}

export async function loadTaskGroups(project: string, signal: AbortSignal): Promise<TaskGroups> {
	const entries = await listTasks(project, signal)
	const groups: TaskGroups = { Project: [], Inherited: [], Global: [] }
	const external = entries.filter(
		(task) =>
			!task.global &&
			![task.source, ...(task.config_sources ?? [])].some((path) =>
				resolve(project, path).startsWith(project + sep)
			)
	)
	const inherited = new Set<string>()
	if (external.length && dirname(project) !== project) {
		const parent = dirname(project)
		for (const task of await listTasks(parent, signal))
			inherited.add(buildTaskDefinitionKey(task, parent))
	}
	for (const entry of entries) {
		const { name, description, source, global } = entry
		const path = resolve(project, source)
		const group = global
			? 'Global'
			: inherited.has(buildTaskDefinitionKey(entry, project))
				? 'Inherited'
				: 'Project'
		const origin = group === 'Project' && path.startsWith(project + sep) ? '' : toPathLabel(path)
		groups[group].push({
			name,
			terminal: entry.interactive || entry.raw,
			description: [description, origin].filter(Boolean).join(' · ')
		})
	}
	return groups
}

const priorityPrefixes = ['start', 'stop', 'reload', 'setup']
const countFormatter = new Intl.NumberFormat()

function getTaskPriority(name: string) {
	const index = priorityPrefixes.findIndex((prefix) => name.startsWith(prefix))
	if (index >= 0) return index

	return name === 'dev' ? priorityPrefixes.length : priorityPrefixes.length + 1
}

export function buildFamilyOptions(tasks: Task[], prefix: string): TaskRow[] {
	const folders = new Map<string, number>()
	const leaves: TaskRow[] = []
	for (const task of tasks) {
		if (!task.name.startsWith(prefix)) continue

		const suffix = task.name.slice(prefix.length)
		const split = suffix.indexOf(':')
		if (split < 0) {
			leaves.push({ ...task, value: task.name })
		} else {
			const family = prefix + suffix.slice(0, split + 1)
			folders.set(family, (folders.get(family) ?? 0) + 1)
		}
	}
	const options = [...folders]
		.map<TaskRow>(([family, count]) => ({
			name: `▸ ${family}* (${countFormatter.format(count)})`,
			description: 'Enter to open',
			family
		}))
		.concat(leaves)
	return options.sort((a, b) => {
		const left = (a.family ?? a.value).slice(prefix.length)
		const right = (b.family ?? b.value).slice(prefix.length)
		return getTaskPriority(left) - getTaskPriority(right) || left.localeCompare(right)
	})
}
