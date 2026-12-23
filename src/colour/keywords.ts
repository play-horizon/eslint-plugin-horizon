/**
 * The CSS colour keywords that name a colour of their own, lowercase, as CSS compares them: the
 * named colours, the system colours and the deprecated system colours browsers still accept
 * (`WindowText`), read from css-tree's syntax data (`@eslint/css-tree`, from MDN's), so the list
 * follows the parser's. `transparent`, `currentColor` and the CSS-wide keywords (`inherit`,
 * `initial`, `unset`, `revert`, `revert-layer`) aren't among them: they name no colour of their
 * own, and the colour rules allow them.
 *
 * @module
 */

import syntax from '@eslint/css-tree/definition-syntax-data';

/** The keywords of css-tree's syntax type `type`, lowercase. */
function keywordsOf(type: string): string[] {
	return (syntax.types[type] ?? '').split('|').map((keyword) => keyword.trim().toLowerCase());
}

/** The named colours (`red`), lowercase. */
export const namedColours: ReadonlySet<string> = new Set(keywordsOf('named-color'));

/** Every colour keyword, lowercase. */
export const colourKeywords: ReadonlySet<string> = new Set([
	...namedColours,
	...keywordsOf('system-color'),
	...keywordsOf('deprecated-system-color')
]);
