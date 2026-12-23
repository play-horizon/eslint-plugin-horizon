/**
 * `horizon/no-literal-text`: no interface text written as a literal in a Svelte component. Every
 * string a user reads or hears comes from where the project keeps its texts (translated messages, a
 * prop), which the rule's `textSource` option names, so the rule reports:
 *
 * - text in markup, and string literals in its `{…}` expressions, the text between the tags of an
 *   `{@html …}` included;
 * - literal values (static or in `{…}`) of the attributes that hold interface text
 *   (`user-facing.ts`);
 * - literal defaults of the component's own props that hold interface text
 *   (`let { closeLabel = 'Close' } = $props()`).
 *
 * Text with no letter (punctuation, digits, symbols, whitespace) isn't interface text in any
 * language, and the text of `<style>` and `<script>` is code.
 *
 * @module
 */

import type { Rule } from 'eslint';

import { stringPieces } from '../string-pieces.ts';
import {
	type Expression,
	type SvelteAttribute,
	type SvelteElement,
	type SvelteMustacheTag,
	type SvelteText,
	type ValuePart,
	type VariableDeclarator
} from '../syntax.ts';
import { htmlTextReader } from './html-text.ts';
import { textPropDefaults } from './prop-defaults.ts';
import { isUserFacing } from './user-facing.ts';

/** The rule's options. */
export interface LiteralTextOptions {
	/** Where a text belongs, as the message names it after "take it from". */
	readonly textSource: string;
}

/** A letter of any script: what makes text language. */
const letter = /\p{L}/u;

/** The component's own blocks, whose text isn't markup. */
const blocks = new Set(['SvelteStyleElement', 'SvelteScriptElement']);

/** The elements whose text isn't markup, where they are written in it (in `<svelte:head>`). */
const codeElements = new Set(['style', 'script']);

/** Where a mustache isn't markup text: in an attribute or a directive, which their listener reads. */
const valueParents = new Set(['SvelteAttribute', 'SvelteStyleDirective', 'SvelteDirective']);

const rule: Rule.RuleModule = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow interface text written as a literal in Svelte components'
		},
		messages: {
			literal: '"{{text}}" is interface text written as a literal: take it from {{textSource}}.'
		},
		schema: [
			{
				type: 'object',
				properties: {
					textSource: {
						type: 'string',
						minLength: 1,
						description: 'Where a text belongs, as the message names it after "take it from".'
					}
				},
				additionalProperties: false
			}
		],
		defaultOptions: [{ textSource: 'a translated message' } satisfies LiteralTextOptions]
	},
	create(context) {
		const source = context.sourceCode.text;
		// ESLint has checked the options against the schema and filled in the default.
		const { textSource } = context.options[0] as LiteralTextOptions;

		function report(text: string, start: number) {
			context.report({
				loc: {
					start: context.sourceCode.getLocFromIndex(start),
					end: context.sourceCode.getLocFromIndex(start + text.length)
				},
				messageId: 'literal',
				data: { text: text.trim(), textSource }
			});
		}

		function reportPieces(expression: Expression, textOf = (value: string) => value) {
			for (const piece of stringPieces(expression, source, 'values')) {
				if (letter.test(textOf(piece.value))) {
					report(piece.text, piece.start);
				}
			}
		}

		function isMarkup({ parent }: SvelteText): boolean {
			return (
				!blocks.has(parent.type) &&
				!(
					parent.type === 'SvelteElement' &&
					codeElements.has(source.slice(...(parent as SvelteElement).name.range))
				)
			);
		}

		function reportParts(parts: readonly ValuePart[]) {
			for (const part of parts) {
				if (part.type === 'SvelteLiteral') {
					if (letter.test(part.value)) {
						report(source.slice(...part.range), part.range[0]);
					}
				} else {
					reportPieces(part.expression);
				}
			}
		}

		return {
			SvelteText(node: Rule.Node) {
				const text = node as unknown as SvelteText;
				if (isMarkup(text) && letter.test(text.value)) {
					const raw = source.slice(...text.range);
					const leading = raw.length - raw.trimStart().length;
					report(raw.trim(), text.range[0] + leading);
				}
			},
			SvelteMustacheTag(node: Rule.Node) {
				const mustache = node as unknown as SvelteMustacheTag;
				if (!valueParents.has(mustache.parent.type)) {
					reportPieces(mustache.expression, mustache.kind === 'raw' ? htmlTextReader() : undefined);
				}
			},
			SvelteAttribute(node: Rule.Node) {
				const attribute = node as unknown as SvelteAttribute;
				const element = attribute.parent.parent;
				if (isUserFacing(attribute, source.slice(...element.name.range))) {
					reportParts(attribute.value);
				}
			},
			VariableDeclarator(node) {
				for (const value of textPropDefaults(node as unknown as VariableDeclarator)) {
					reportPieces(value);
				}
			}
		};
	}
};

export default rule;
