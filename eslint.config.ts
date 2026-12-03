import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import svelte from 'eslint-plugin-svelte'
import tseslint from 'typescript-eslint'

export default defineConfig([
	globalIgnores(['dist/**']),
	js.configs.recommended,
	tseslint.configs.recommended,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		files: ['**/*.svelte'],
		languageOptions: {
			globals: { AbortController: 'readonly' },
			parserOptions: { parser: tseslint.parser }
		}
	}
])
