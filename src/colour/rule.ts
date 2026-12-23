/**
 * `horizon/no-hardcoded-colour`: no colour written out in Svelte markup or in a script; every
 * colour comes from the design system's tokens. The rule reports a colour literal (`values.ts`) in a
 * `<style>` block (its declarations and its `@apply` classes), in a `style` attribute or a `style:`
 * directive, in a component's custom property (`--track-colour="…"`), in an SVG paint attribute
 * (`fill`, `stroke`, `stop-color`, `flood-color`, `lighting-color`, `color`; no keyword on a
 * component, where `color="green"` can name a variant), in `<meta name="theme-color">`, and in a Tailwind arbitrary value; and a class of
 * Tailwind's default palette (`classes.ts`), in a `class` attribute or a `class:` directive and in
 * the arguments of `cn()` and `clsx()`, in markup and in scripts. Stylesheets (`.css`) have their
 * own rule, `no-hardcoded-colour-in-css`.
 *
 * @module
 */

import type { Rule } from 'eslint';

import { staticSibling } from '../static-attribute.ts';
import { stringPieces, type ObjectPart } from '../string-pieces.ts';
import {
	type CallExpression,
	type SvelteAttribute,
	type SvelteDirective,
	type SvelteStyleDirective,
	type ValuePart
} from '../syntax.ts';
import { colourClasses } from './classes.ts';
import { blankComments } from './comments.ts';
import { declarationColours, declarationReader } from './declarations.ts';
import { colourMessages } from './messages.ts';
import { colourLiterals, keywordsIn, type ColourLiteral, type Keywords } from './values.ts';

/** The SVG presentation attributes that take a colour. */
const paintAttributes = new Set([
	'fill',
	'stroke',
	'stop-color',
	'flood-color',
	'lighting-color',
	'color'
]);

/** The functions whose arguments are class lists. */
const classFunctions = new Set(['cn', 'clsx']);

/**
 * Whether `attribute` is the `content` of `<meta name="theme-color">`, a colour a page takes from
 * the values of its design system's tokens, never from a literal.
 */
function isThemeColour(attribute: SvelteAttribute): boolean {
	return (
		attribute.key.name.toLowerCase() === 'content' &&
		staticSibling(attribute, 'name') === 'theme-color'
	);
}

/** What `svelte-eslint-parser` gives of a component's `<style>` block, parsed by PostCSS. */
interface StyleServices {
	getStyleContext?: () => { status: string; sourceAst?: StyleRoot };
	styleNodeRange?: (node: StyleDeclaration | StyleAtRule) => [number?, number?];
}

/** A `<style>` block's tree. */
interface StyleRoot {
	walkDecls(callback: (declaration: StyleDeclaration) => void): void;
	walkAtRules(name: string, callback: (atRule: StyleAtRule) => void): void;
}

/** A declaration of a `<style>` block: `prop`, `between` (`: `), then its value. */
interface StyleDeclaration {
	prop: string;
	value: string;
	raws: { between?: string; value?: { raw: string } };
}

/** An at-rule of a `<style>` block: `@`, `name`, `afterName`, then its params. */
interface StyleAtRule {
	name: string;
	params: string;
	raws: { afterName?: string; params?: { raw: string } };
}

/** A check of some text found at an offset of the file. */
type Check = (text: string, start: number) => void;

const rule: Rule.RuleModule = {
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow hardcoded colours in Svelte markup and in class lists'
		},
		messages: colourMessages,
		schema: []
	},
	create(context) {
		const { sourceCode } = context;
		const source = sourceCode.text;

		function report(text: string, start: number, messageId: keyof typeof colourMessages) {
			context.report({
				loc: {
					start: sourceCode.getLocFromIndex(start),
					end: sourceCode.getLocFromIndex(start + text.length)
				},
				messageId,
				data: { text }
			});
		}

		const checkClasses: Check = (text, start) => {
			for (const found of colourClasses(text)) {
				report(found.name, start + found.start, found.reason);
			}
		};
		const checkLiterals =
			(read: (text: string) => ColourLiteral[]): Check =>
			(text, start) => {
				for (const literal of read(text)) {
					report(literal.text, start + literal.start, 'literal');
				}
			};
		const checkValue = (keywords: Keywords) =>
			checkLiterals((text) => colourLiterals(text, keywords));

		/**
		 * Checks the value `parts` of an attribute or a directive: its static text as one piece,
		 * each `{…}` blanked out (so the offsets stay the file's), then the literal text of each
		 * `{…}` on its own, with the check `checkAfter` gives for the static text before it.
		 */
		function checkParts(
			parts: readonly ValuePart[],
			objectPart: ObjectPart,
			check: Check,
			checkAfter: (before: string) => Check = () => check
		) {
			const first = parts[0];
			const last = parts.at(-1);
			if (!first || !last) {
				return;
			}
			let text = source.slice(first.range[0], last.range[1]);
			for (const part of parts) {
				if (part.type === 'SvelteMustacheTag') {
					const [start, end] = part.range.map((offset) => offset - first.range[0]);
					text = text.slice(0, start) + ' '.repeat((end ?? 0) - (start ?? 0)) + text.slice(end);
				}
			}
			check(text, first.range[0]);
			for (const part of parts) {
				if (part.type === 'SvelteMustacheTag') {
					const checkPiece = checkAfter(text.slice(0, part.range[0] - first.range[0]));
					for (const piece of stringPieces(part.expression, source, objectPart)) {
						checkPiece(piece.text, piece.start);
					}
				}
			}
		}

		function checkStyleBlock() {
			const services = sourceCode.parserServices as unknown as StyleServices;
			const style = services.getStyleContext?.();
			const range = services.styleNodeRange;
			if (style?.status !== 'success' || !style.sourceAst || !range) {
				return;
			}
			style.sourceAst.walkDecls((declaration) => {
				const [start] = range(declaration);
				if (start !== undefined) {
					const value = declaration.raws.value?.raw ?? declaration.value;
					const offset = start + declaration.prop.length + (declaration.raws.between ?? '').length;
					checkValue(keywordsIn(declaration.prop))(value, offset);
				}
			});
			style.sourceAst.walkAtRules('apply', (atRule) => {
				const [start] = range(atRule);
				if (start !== undefined) {
					const params = atRule.raws.params?.raw ?? atRule.params;
					checkClasses(
						blankComments(params),
						start + 1 + atRule.name.length + (atRule.raws.afterName ?? '').length
					);
				}
			});
		}

		return {
			Program: checkStyleBlock,
			SvelteAttribute(node: Rule.Node) {
				const attribute = node as unknown as SvelteAttribute;
				const name = attribute.key.name.toLowerCase();
				if (name === 'class') {
					checkParts(attribute.value, 'keys', checkClasses);
				} else if (name === 'style') {
					checkParts(attribute.value, 'values', checkLiterals(declarationColours), (before) =>
						checkLiterals(declarationReader(before))
					);
				} else if (name.startsWith('--')) {
					// A custom property given to a component, which can hold a colour.
					checkParts(attribute.value, 'values', checkValue(keywordsIn(name)));
				} else if (paintAttributes.has(name) || isThemeColour(attribute)) {
					const isComponent = attribute.parent.parent.kind === 'component';
					checkParts(attribute.value, 'values', checkValue(isComponent ? 'none' : 'all'));
				}
			},
			SvelteStyleDirective(node: Rule.Node) {
				const directive = node as unknown as SvelteStyleDirective;
				const property = directive.key.name.name;
				checkParts(directive.value, 'values', checkValue(keywordsIn(property)));
			},
			SvelteDirective(node: Rule.Node) {
				const directive = node as unknown as SvelteDirective;
				if (directive.kind === 'Class') {
					checkClasses(directive.key.name.name, directive.key.name.range[0]);
				}
			},
			CallExpression(node) {
				const call = node as unknown as CallExpression;
				if (call.callee.type === 'Identifier' && classFunctions.has(call.callee.name)) {
					for (const argument of call.arguments) {
						for (const piece of stringPieces(argument, source, 'keys')) {
							checkClasses(piece.text, piece.start);
						}
					}
				}
			}
		};
	}
};

export default rule;
