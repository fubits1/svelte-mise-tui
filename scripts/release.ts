import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as {
	name: string
	version: string
}
const stableVersionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

function runCommand(program: string, ...args: string[]) {
	return execFileSync(program, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trimEnd()
}

function writeActionOutput(name: string, value: string) {
	const delimiter = randomUUID()
	appendFileSync(process.env.GITHUB_OUTPUT!, `${name}<<${delimiter}\n${value}\n${delimiter}\n`)
}

function prepare(bump: string) {
	const index = ['major', 'minor', 'patch'].indexOf(bump)
	if (index < 0) throw new Error('Choose major, minor or patch')

	const latest = runCommand(
		'git',
		'tag',
		'--merged',
		'HEAD',
		'--sort=-version:refname',
		'--list',
		'v*'
	)
		.split('\n')
		.find((tag) => stableVersionPattern.test(tag.slice(1)))
	const baseline = latest?.slice(1) ?? manifest.version
	if (!stableVersionPattern.test(baseline)) throw new Error(`Invalid release baseline: ${baseline}`)

	const parts = baseline.split('.').map(BigInt)
	parts[index] += 1n
	parts.fill(0n, index + 1)
	const tag = 'v' + parts.join('.')
	if (runCommand('git', 'tag', '--list', tag)) throw new Error(`Tag already exists: ${tag}`)

	const history = runCommand(
		'git',
		'log',
		'--no-merges',
		'--format=- %s (%h)',
		latest ? latest + '..HEAD' : 'HEAD'
	)
	if (!history) throw new Error('No changes since the last release')

	const previous = existsSync('CHANGELOG.md') ? readFileSync('CHANGELOG.md', 'utf8') : ''
	const entries = previous.replace(/^# Changelog\r?\n/, '').trimStart()
	if (entries && !entries.startsWith(`## ${latest}\n`)) {
		throw new Error('Finish publishing the previous changelog entry first')
	}
	writeFileSync(
		'CHANGELOG.md',
		`# Changelog\n\n## ${tag}\n\n${history}\n\n${entries}`.trimEnd() + '\n'
	)
	manifest.version = parts.join('.')
	writeFileSync('package.json', JSON.stringify(manifest, null, '\t') + '\n')
	writeActionOutput('tag', tag)
}

type Release = {
	tag_name: string
	draft: boolean
	assets: { name: string; digest: string | null }[]
}

function verify() {
	if (!stableVersionPattern.test(manifest.version)) {
		throw new Error('Expected a stable package version')
	}

	const tag = 'v' + manifest.version
	if (
		runCommand('git', 'tag', '--list', tag) &&
		runCommand('git', 'rev-list', '-1', 'refs/tags/' + tag) !==
			runCommand('git', 'rev-parse', 'HEAD')
	) {
		throw new Error(`${tag} points to a different commit`)
	}
	const entry = readFileSync('CHANGELOG.md', 'utf8').split(/^## (?=v\d+\.\d+\.\d+$)/m)[1] ?? ''
	if (!entry.startsWith(tag + '\n')) throw new Error(`Missing leading changelog entry for ${tag}`)

	const notes = entry.slice(tag.length).trim()
	if (!notes) throw new Error('Release notes are empty')

	const filename = `${manifest.name}-${manifest.version}.tgz`
	const archive = 'dist/' + filename
	const digest = 'sha256:' + createHash('sha256').update(readFileSync(archive)).digest('hex')
	const pages = runCommand(
		'gh',
		'api',
		'--paginate',
		'--slurp',
		`repos/${process.env.GITHUB_REPOSITORY}/releases?per_page=100`
	)
	const release = (JSON.parse(pages) as Release[][]).flat().find((item) => item.tag_name === tag)
	const existing = release?.assets.find((asset) => asset.name === filename)
	if (existing && existing.digest !== digest) throw new Error(`Existing asset differs: ${filename}`)

	writeActionOutput('tag', tag)
	writeActionOutput('archive', archive)
	writeActionOutput('notes', notes)
	writeActionOutput('publish', String(!existing || release?.draft === true))
}

if (process.argv[2] === 'prepare') {
	prepare(process.argv[3])
} else if (process.argv[2] === 'verify') {
	verify()
} else {
	throw new Error('Expected prepare or verify')
}
