/**
 * The whole plugin in the README's ESLint configuration, on the files of `fixtures/`,
 * which break its rules on purpose: every problem it reports, by rule and position, written out by
 * hand. It shows that the rules work with the Svelte parser, TypeScript's and `@eslint/css`
 * together, and that the package names itself.
 *
 * @module
 */

import path from 'node:path';

import css from '@eslint/css';
import { ESLint } from 'eslint';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { expect, it } from 'vitest';

import packageJson from '../package.json' with { type: 'json' };
import horizon from '../src/index.ts';

const fixtures = path.join(import.meta.dirname, 'fixtures');

const configuration = defineConfig(
	{
		files: ['**/*.svelte', '**/*.svelte.js', '**/*.svelte.ts'],
		extends: [svelte.configs.recommended]
	},
	{
		files: ['**/*.svelte'],
		languageOptions: { parserOptions: { parser: tseslint.parser } },
		plugins: { horizon },
		rules: { 'horizon/no-literal-text': ['error', { textSource: 'a prop' }] }
	},
	{ files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
	{
		files: ['**/*.svelte', '**/*.ts'],
		plugins: { horizon },
		rules: { 'horizon/no-hardcoded-colour': 'error' }
	},
	{
		files: ['**/*.css'],
		plugins: { css, horizon },
		language: 'css/css',
		languageOptions: { tolerant: true },
		rules: { 'horizon/no-hardcoded-colour-in-css': 'error' }
	}
);

it('reports the literal text and the colours of the fixtures, and nothing else', async () => {
	const eslint = new ESLint({
		cwd: fixtures,
		overrideConfigFile: true,
		overrideConfig: configuration
	});
	const results = await eslint.lintFiles(['.']);
	const problems = results.flatMap((result) =>
		result.messages.map(
			({ line, column, ruleId, message }) =>
				`${path.basename(result.filePath)}:${String(line)}:${String(column)} ${ruleId ?? message}`
		)
	);
	expect(problems.sort()).toEqual([
		'Page.svelte:10:17 horizon/no-literal-text',
		'Page.svelte:13:5 horizon/no-literal-text',
		'Page.svelte:14:23 horizon/no-hardcoded-colour',
		'Page.svelte:15:18 horizon/no-hardcoded-colour',
		'Page.svelte:15:31 horizon/no-hardcoded-colour',
		'Page.svelte:19:17 horizon/no-hardcoded-colour',
		'app.css:5:14 horizon/no-hardcoded-colour-in-css',
		'classes.ts:11:32 horizon/no-hardcoded-colour'
	]);
});

it("names itself and its version, which key ESLint's cache", () => {
	expect(horizon.meta).toEqual({
		name: 'eslint-plugin-horizon',
		version: packageJson.version,
		namespace: 'horizon'
	});
});
