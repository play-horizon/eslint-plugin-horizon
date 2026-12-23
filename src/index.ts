/**
 * `eslint-plugin-horizon`: the rules that keep interface text and colours out of Svelte
 * components, scripts and stylesheets, where only translations and a design system's tokens
 * belong.
 *
 * | Rule | Files | Rejects |
 * |---|---|---|
 * | `horizon/no-literal-text` | `.svelte` | interface text written as a literal in markup, or as the default of a text prop |
 * | `horizon/no-hardcoded-colour` | `.svelte`, scripts | colour literals and default-palette classes |
 * | `horizon/no-hardcoded-colour-in-css` | `.css` | colour literals and default-palette `@apply` classes |
 *
 * @module
 */

import { readFileSync } from 'node:fs';

import type { ESLint } from 'eslint';

import hardcodedColourInCss from './colour/css-rule.ts';
import hardcodedColour from './colour/rule.ts';
import literalText from './literal-text/rule.ts';

/** The package's own `package.json`, one directory above this module, built or not. */
const { name, version } = JSON.parse(
	readFileSync(new URL('../package.json', import.meta.url), 'utf8')
) as { name: string; version: string };

/**
 * The plugin, to register under the namespace `horizon` in a flat configuration. ESLint's cache
 * is keyed by `meta`, so a new version of the plugin lints every file again.
 *
 * @example
 * // eslint.config.js
 * import horizon from 'eslint-plugin-horizon';
 * export default [{ plugins: { horizon }, rules: { 'horizon/no-literal-text': 'error' } }];
 */
const plugin: ESLint.Plugin = {
	meta: { name, version, namespace: 'horizon' },
	rules: {
		'no-literal-text': literalText,
		'no-hardcoded-colour': hardcodedColour,
		'no-hardcoded-colour-in-css': hardcodedColourInCss
	}
};

export default plugin;
