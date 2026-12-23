/**
 * The literal text an expression can produce: its string literals and the static parts of its
 * template literals, through the expressions of those, conditionals, `&&` / `||` / `??`,
 * concatenations (`+`), arrays, objects (their values, or, for class lists, their keys) and type
 * assertions, but never into a call, a variable or a member, whose value isn't written there. The
 * rules read the expressions of Svelte components with it: `no-literal-text` for interface text,
 * `no-hardcoded-colour` for styles and class lists.
 *
 * @module
 */

import type { Expression } from './syntax.ts';

/** A piece of literal text. */
export interface Piece {
	/** Its text, as it is written in the file: its escapes (`\n`, `\u00a0`) not decoded. */
	readonly text: string;
	/** What it produces: its escapes decoded. */
	readonly value: string;
	/** Where its text starts in the file. */
	readonly start: number;
}

/** Which part of an object literal holds the text: its values, or its keys (`{ 'a b': on }`). */
export type ObjectPart = 'values' | 'keys';

/**
 * Every piece of literal text `expression` can produce, in source order.
 *
 * @param source The text of the file, which the pieces are sliced from.
 */
export function stringPieces(
	expression: Expression,
	source: string,
	objectPart: ObjectPart
): Piece[] {
	const pieces = (inner: Expression) => stringPieces(inner, source, objectPart);
	switch (expression.type) {
		case 'Literal': {
			const [start, end] = expression.range;
			return typeof expression.value === 'string'
				? [{ text: source.slice(start + 1, end - 1), value: expression.value, start: start + 1 }]
				: [];
		}
		case 'TemplateLiteral':
			return expression.quasis.flatMap((quasi, index) => {
				const start = quasi.range[0] + 1;
				const end = quasi.range[1] - (quasi.tail ? '`' : '${').length;
				const text = { text: source.slice(start, end), value: quasi.value.cooked, start };
				const inner = expression.expressions[index];
				return inner ? [text, ...pieces(inner)] : [text];
			});
		case 'ConditionalExpression':
			return [...pieces(expression.consequent), ...pieces(expression.alternate)];
		case 'LogicalExpression':
			return [...pieces(expression.left), ...pieces(expression.right)];
		case 'BinaryExpression':
			// Only `+` puts its operands' text into its result; a comparison or arithmetic doesn't.
			return expression.operator === '+'
				? [...pieces(expression.left), ...pieces(expression.right)]
				: [];
		case 'ArrayExpression':
			return expression.elements.flatMap((element) => (element ? pieces(element) : []));
		case 'ObjectExpression':
			return expression.properties.flatMap((property) => {
				if (property.type === 'SpreadElement') {
					return pieces(property.argument);
				}
				return pieces(objectPart === 'values' ? property.value : property.key);
			});
		case 'TSAsExpression':
		case 'TSSatisfiesExpression':
		case 'TSNonNullExpression':
			return pieces(expression.expression);
		default:
			// A call, a variable, a member, an operator: what it produces isn't written here.
			return [];
	}
}
