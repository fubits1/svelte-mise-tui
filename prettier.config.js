/** @type {import("prettier").Config} */
const config = {
	useTabs: true,
	tabWidth: 2,
	singleQuote: true,
	trailingComma: 'none',
	semi: false,
	printWidth: 100,
	endOfLine: 'lf',
	plugins: ['prettier-plugin-svelte'],
	overrides: [
		{ files: '*.svelte', options: { parser: 'svelte' } },
		{ files: ['*.yml', '*.yaml'], options: { singleQuote: false } }
	]
}

export default config
