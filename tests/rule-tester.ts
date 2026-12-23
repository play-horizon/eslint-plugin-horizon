/**
 * The rule testers of the tests: ESLint's `RuleTester`, run by vitest, for Svelte components
 * (parsed by eslint-plugin-svelte's parser, their scripts and expressions in TypeScript, or in
 * JavaScript by ESLint's own parser), for scripts, and for
 * stylesheets (parsed by `@eslint/css`).
 *
 * @module
 */

import css from '@eslint/css';
import { RuleTester, type Linter } from 'eslint';
import svelte from 'eslint-plugin-svelte';
import tseslint from 'typescript-eslint';
import { describe, it } from 'vitest';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** eslint-plugin-svelte's settings for `.svelte` files, its parser among them. */
const svelteFiles = svelte.configs.base.find(
	(config: Linter.Config) => config.name === 'svelte:base:setup-for-svelte'
);

/** A tester of Svelte components; each case's `filename` ends in `.svelte`. */
export const svelteTester = new RuleTester({
	files: ['**/*.svelte'],
	languageOptions: {
		...svelteFiles?.languageOptions,
		parserOptions: { parser: tseslint.parser }
	}
});

/** A tester of Svelte components without TypeScript. */
export const javaScriptSvelteTester = new RuleTester({
	files: ['**/*.svelte'],
	languageOptions: { ...svelteFiles?.languageOptions }
});

/** A tester of TypeScript scripts. */
export const scriptTester = new RuleTester({
	languageOptions: { parser: tseslint.parser }
});

/** A tester of stylesheets. */
export const cssTester = new RuleTester({
	plugins: { css },
	language: 'css/css',
	languageOptions: { tolerant: true }
});
