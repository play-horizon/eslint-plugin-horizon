/**
 * The defaults a Svelte 5 component gives its own text props, for `no-literal-text`: those of
 * `let { … } = $props()` whose prop holds interface text by its name (`user-facing.ts`), a bindable
 * prop's (`$bindable(…)`) and those of the texts taken out of a prop
 * (`let { labels: { close = 'Close' } } = $props()`) included. An app that leaves the prop out shows
 * the default as it is.
 *
 * @module
 */

import type {
	AssignmentPattern,
	Expression,
	ObjectPattern,
	OtherPattern,
	PropertyPattern,
	VariableDeclarator
} from '../syntax.ts';
import { isTextProp } from './user-facing.ts';

/** The default of each text prop `declarator` declares, in source order: none for another variable. */
export function textPropDefaults(declarator: VariableDeclarator): Expression[] {
	const { id, init } = declarator;
	if (id.type !== 'ObjectPattern' || !init || calledRune(init) !== '$props') {
		return [];
	}
	return id.properties.flatMap((property) => {
		if (property.type !== 'Property') {
			return [];
		}
		const name = propName(property);
		return name !== undefined && isTextProp(name) ? defaults(property.value) : [];
	});
}

/** Every default `pattern`, what a text prop is read into, gives: its own, and those inside it. */
function defaults(pattern: AssignmentPattern | ObjectPattern | OtherPattern): Expression[] {
	switch (pattern.type) {
		case 'AssignmentPattern':
			return [...defaults(pattern.left), ...defaultValue(pattern.right)];
		case 'ObjectPattern':
			return pattern.properties.flatMap((property) =>
				property.type === 'Property' ? defaults(property.value) : []
			);
		default:
			return [];
	}
}

/** The name of the prop `property` reads, as its caller writes it: `title` in `title: heading = ''`. */
function propName({ key, computed }: PropertyPattern): string | undefined {
	if (key.type === 'Identifier') {
		return computed ? undefined : key.name;
	}
	return key.type === 'Literal' && typeof key.value === 'string' ? key.value : undefined;
}

/** The value a default gives: what `$bindable(…)` is given, or the default itself. */
function defaultValue(expression: Expression): Expression[] {
	const value = asserted(expression);
	return value.type === 'CallExpression' && calledRune(value) === '$bindable'
		? value.arguments.slice(0, 1)
		: [value];
}

/** The name of the function `expression` calls directly: `$props` in `$props()`. */
function calledRune(expression: Expression): string | undefined {
	const call = asserted(expression);
	return call.type === 'CallExpression' && call.callee.type === 'Identifier'
		? call.callee.name
		: undefined;
}

/** `expression` without its type assertions: `$props()` in `$props() as Props`. */
function asserted(expression: Expression): Expression {
	switch (expression.type) {
		case 'TSAsExpression':
		case 'TSSatisfiesExpression':
		case 'TSNonNullExpression':
			return asserted(expression.expression);
		default:
			return expression;
	}
}
