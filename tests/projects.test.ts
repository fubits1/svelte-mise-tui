import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'

test('discovery requires mise.toml and applies the same exclusions to tracked and scanned directories', async (t) => {
	const home = await mkdtemp(resolve('tests/.discovery-'))
	t.after(() => rm(home, { recursive: true, force: true }))
	const projectDirectories = [
		'Developer/app',
		'Developer/Library/visible',
		'Developer/app/.claude/worktree-tools',
		'Library/hidden',
		'.Trash/deleted',
		'Developer/app/.claude/worktree/hidden',
		'Developer/app/.claude/worktrees/hidden',
		'elsewhere/tracked'
	]
	for (const directory of projectDirectories) {
		await mkdir(join(home, directory), { recursive: true })
		await writeFile(join(home, directory, 'mise.toml'), '')
	}
	await writeFile(join(home, 'Developer/.tool-versions'), '')
	await mkdir(join(home, 'bin'))
	await writeFile(join(home, 'bin/mise'), '#!/bin/sh\nprintf "%s\\n" "$TRACKED_CONFIGS"\n', {
		mode: 0o755
	})

	async function discover(root: string) {
		const { stdout } = await promisify(execFile)(
			process.execPath,
			[
				'--input-type=module',
				'--eval',
				`
    import { loadProjects } from '#lib/projects.ts';
    const listing = await loadProjects(new AbortController().signal);
    console.log(JSON.stringify(listing.options.map(option => option.value)));
  `
			],
			{
				env: {
					...process.env,
					HOME: home,
					MISE_TUI_ROOT: root,
					PATH: join(home, 'bin'),
					TRACKED_CONFIGS: [
						...projectDirectories.slice(3).map((dir) => join(home, dir, 'mise.toml')),
						join(home, 'Developer/.tool-versions')
					].join('\n')
				}
			}
		)
		return (JSON.parse(stdout) as string[]).map((path) => relative(home, path))
	}

	assert.deepEqual(await discover(''), projectDirectories.slice(0, 3).sort())
	assert.deepEqual(await discover('~/elsewhere'), ['elsewhere/tracked'])
	assert.deepEqual(
		await discover(home),
		[...projectDirectories.slice(0, 3), 'elsewhere/tracked'].sort()
	)
})
