/**
 * `horizon/no-hardcoded-colour-in-css`: no colour written out in a stylesheet (`.css`, read by
 * `@eslint/css`); every colour comes from the design system's tokens. It reports a colour literal
 * (`values.ts`) in a declaration's value, a custom property's included (the stylesheets that use a
 * design system define no colour of their own, even as a variable), and a hardcoded colour in the
 * classes of an `@apply` (`classes.ts`). A declaration a condition tests (`@supports (color: red)`)
 * styles nothing, and is accepted. Svelte markup and scripts have their own rule,
 * `no-hardcoded-colour`.
 *
 * @module
 */

import type { CSSRuleDefinition } from '@eslint/css';
import type { DeclarationPlain as Declaration, Raw } from '@eslint/css-tree';

import { colourClasses } from './classes.ts';
import { blankComments } from './comments.ts';
import { declarationColours } from './declarations.ts';
import { colourMessages } from './messages.ts';
import { colourLiterals, keywordsIn } from './values.ts';

type MessageId = keyof typeof colourMessages;

const rule: CSSRuleDefinition<{ RuleOptions: []; MessageIds: MessageId }> = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow hardcoded colours in stylesheets'
		},
		messages: colourMessages,
		schema: []
	},
	create(context) {
		const { sourceCode } = context;

		function report(text: string, start: number, messageId: MessageId) {
			context.report({
				loc: {
					start: sourceCode.getLocFromIndex(start),
					end: sourceCode.getLocFromIndex(start + text.length)
				},
				messageId,
				data: { text }
			});
		}

		/**
		 * Checks declarations the parser gave up on: in an at-rule's block that holds both declarations
		 * and rules (`@theme`, `@utility`), it leaves the declarations before a rule in the rule's
		 * prelude, and those after the last one as raw text.
		 */
		function checkRaw(text: string, start: number) {
			for (const literal of declarationColours(text)) {
				report(literal.text, start + literal.start, 'literal');
			}
			for (const apply of blankComments(text).matchAll(/(@apply\s)([^;]+)/gi)) {
				const [, name = '', classes = ''] = apply;
				for (const found of colourClasses(classes)) {
					report(found.name, start + apply.index + name.length + found.start, found.reason);
				}
			}
		}

		return {
			'Block > Raw'(node: Raw) {
				if (node.loc) {
					checkRaw(sourceCode.getText(node), node.loc.start.offset);
				}
			},
			'Rule > Raw.prelude'(node: Raw) {
				if (node.loc) {
					const text = sourceCode.getText(node);
					// The rule's own selector follows the last declaration.
					checkRaw(text.slice(0, text.lastIndexOf(';') + 1), node.loc.start.offset);
				}
			},
			'Block > Declaration'(node: Declaration) {
				const start = node.value.loc?.start.offset;
				if (start === undefined) {
					return;
				}
				const value = sourceCode.getText(node.value);
				for (const literal of colourLiterals(value, keywordsIn(node.property))) {
					report(literal.text, start + literal.start, 'literal');
				}
			},
			Atrule(node) {
				const start = node.prelude?.loc?.start.offset;
				if (node.name.toLowerCase() !== 'apply' || !node.prelude || start === undefined) {
					return;
				}
				for (const found of colourClasses(blankComments(sourceCode.getText(node.prelude)))) {
					report(found.name, start + found.start, found.reason);
				}
			}
		};
	}
};

export default rule;
