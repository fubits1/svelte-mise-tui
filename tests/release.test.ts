import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { delimiter, join, resolve } from 'node:path'
import { test, type TestContext } from 'node:test'

function createReleaseFixture(testContext: TestContext) {
	const cwd = mkdtempSync(resolve('tests/.release-'))
	testContext.after(() => rmSync(cwd, { recursive: true, force: true }))
	const bin = join(cwd, 'bin')
	mkdirSync(bin)
	mkdirSync(join(cwd, 'dist'))
	const env = {
		PATH: bin + delimiter + process.env.PATH,
		GIT_CONFIG_GLOBAL: '/dev/null',
		GIT_CONFIG_NOSYSTEM: '1',
		GITHUB_OUTPUT: join(cwd, 'outputs'),
		GITHUB_REPOSITORY: 'fixture/repo',
		RELEASES: '[[]]'
	}
	writeFileSync(
		join(bin, 'gh'),
		`#!/bin/sh
[ "$#" -eq 4 ] && [ "$1" = api ] && [ "$2" = --paginate ] && [ "$3" = --slurp ] && [ "$4" = 'repos/fixture/repo/releases?per_page=100' ] || exit 2
printf '%s' "$RELEASES"
`,
		{ mode: 0o755 }
	)
	function write(path: string, value: string) {
		writeFileSync(join(cwd, path), value)
	}
	function read(path: string) {
		return readFileSync(join(cwd, path), 'utf8')
	}
	function runGit(...args: string[]) {
		return execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trimEnd()
	}
	function commit(subject: string) {
		runGit('commit', '--allow-empty', '-qm', subject)
		return runGit('rev-parse', '--short', 'HEAD')
	}
	function run(...args: string[]) {
		write('outputs', '')
		const result = spawnSync(process.execPath, [resolve('scripts/release.ts'), ...args], {
			cwd,
			env,
			encoding: 'utf8'
		})
		if (result.error) throw result.error

		return result
	}
	function expectSuccess(...args: string[]) {
		const result = run(...args)
		assert.equal(result.status, 0, result.stderr)
		return Object.fromEntries(
			Array.from(read('outputs').matchAll(/^(\w+)<<([^\n]+)\n([\s\S]*?)\n\2$/gm), (match) => [
				match[1],
				match[3]
			])
		)
	}
	function expectFailure(message: RegExp, ...args: string[]) {
		const result = run(...args)
		assert.equal(result.status, 1, result.stderr)
		assert.match(result.stderr, message)
		assert.equal(read('outputs'), '')
	}
	runGit('init', '-q')
	runGit('config', 'user.name', 'Fixture')
	runGit('config', 'user.email', 'fixture@example.invalid')
	write('package.json', JSON.stringify({ name: 'fixture', version: '1.2.3' }))
	runGit('add', 'package.json')
	const first = commit('First change')
	return { write, read, runGit, commit, expectSuccess, expectFailure, env, first }
}

for (const [increment, version] of Object.entries({
	major: '2.0.0',
	minor: '1.3.0',
	patch: '1.2.4'
})) {
	test(`first release prepares a ${increment} increment from the package version`, (t) => {
		const repo = createReleaseFixture(t)
		const second = repo.commit('Second change')
		assert.deepEqual(repo.expectSuccess('prepare', increment), { tag: 'v' + version })
		assert.equal(JSON.parse(repo.read('package.json')).version, version)
		assert.equal(
			repo.read('CHANGELOG.md'),
			`# Changelog\n\n## v${version}\n\n- Second change (${second})\n- First change (${repo.first})\n`
		)
	})
}

test('subsequent release includes only new commits and preserves the reviewed changelog', (t) => {
	const repo = createReleaseFixture(t)
	const previous = '## v2.4.0\n\nReviewed notes for the last release.\n'
	repo.write('CHANGELOG.md', '# Changelog\n\n' + previous)
	repo.runGit('add', 'CHANGELOG.md')
	repo.commit('Published version')
	repo.runGit('tag', 'v2.4.0')
	repo.expectFailure(/No changes since the last release/, 'prepare', 'patch')
	const next = repo.commit('New behavior')
	repo.runGit('tag', 'v3.0.0-rc.1')
	assert.deepEqual(repo.expectSuccess('prepare', 'minor'), { tag: 'v2.5.0' })
	assert.equal(
		repo.read('CHANGELOG.md'),
		`# Changelog\n\n## v2.5.0\n\n- New behavior (${next})\n\n${previous}`
	)
	repo.expectFailure(/Finish publishing the previous changelog entry first/, 'prepare', 'minor')
})

test('verify uses reviewed notes and decides publication by tag, asset digest and draft status', (t) => {
	const repo = createReleaseFixture(t)
	const notes = 'Reviewed introduction.\n\n## Details\n\n- Edited by reviewer.'
	repo.write(
		'CHANGELOG.md',
		`# Changelog\n\n## v1.2.3\n\n${notes}\n\n## v1.2.2\n\nPrevious release.\n`
	)
	const name = 'fixture-1.2.3.tgz'
	const archive = 'dist/' + name
	const bytes = 'local archive bytes'
	const digest = 'sha256:' + createHash('sha256').update(bytes).digest('hex')
	repo.write(archive, bytes)
	const tag = 'v1.2.3'
	const expected = { tag, archive, notes, publish: 'true' }
	assert.deepEqual(repo.expectSuccess('verify'), expected)
	repo.runGit('tag', tag)
	function release(draft: boolean, assets: { name: string; digest: string | null }[]) {
		repo.env.RELEASES = JSON.stringify([
			[{ tag_name: 'v1.2.2', draft: false, assets: [{ name, digest: null }] }],
			[{ tag_name: tag, draft, assets }]
		])
	}
	release(false, [{ name: 'other.tgz', digest: null }])
	assert.deepEqual(repo.expectSuccess('verify'), expected)
	release(false, [{ name, digest }])
	assert.deepEqual(repo.expectSuccess('verify'), { ...expected, publish: 'false' })
	release(true, [{ name, digest }])
	assert.deepEqual(repo.expectSuccess('verify'), expected)
	release(false, [{ name, digest: 'sha256:' + '0'.repeat(64) }])
	repo.expectFailure(/Existing asset differs: fixture-1\.2\.3\.tgz/, 'verify')
	repo.commit('Different release commit')
	repo.expectFailure(/v1\.2\.3 points to a different commit/, 'verify')
})
