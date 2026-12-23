/**
 * The few node shapes the rules read, from the JavaScript syntax tree (ESTree, the
 * expressions of scripts and of Svelte markup) and from `svelte-eslint-parser`'s markup nodes,
 * declared here so the rules stay typed without depending on either tree's own type packages. A
 * listener named after a node type (`SvelteText`) is only ever given nodes of that type, which
 * ESLint's listener type can't say, so the rules convert the node they are given to its shape
 * (`node as unknown as SvelteText`).
 *
 * @module
 */

/** A `[start, end)` range of offsets in the file. */
export type Range = readonly [number, number];

/** A node of the JavaScript syntax tree, read by its `type`. */
export type Expression =
	| Literal
	| TemplateLiteral
	| ConditionalExpression
	| LogicalExpression
	| BinaryExpression
	| ArrayExpression
	| ObjectExpression
	| CallExpression
	| Identifier
	| Wrapper
	| OtherNode;

/** `'text'`, `1`, `true`… */
export interface Literal {
	readonly type: 'Literal';
	readonly value: unknown;
	readonly range: Range;
}

/** `` `text ${value}` ``: its static parts are its quasis, one more than its expressions. */
export interface TemplateLiteral {
	readonly type: 'TemplateLiteral';
	readonly quasis: readonly TemplateElement[];
	readonly expressions: readonly Expression[];
	readonly range: Range;
}

/**
 * A static part of a template literal: its range includes the delimiters around it (`` ` `` or `}`
 * before, `${` after, or `` ` `` when it is the `tail`), and `cooked` is its text, escapes decoded.
 */
export interface TemplateElement {
	readonly type: 'TemplateElement';
	readonly value: { readonly cooked: string };
	readonly tail: boolean;
	readonly range: Range;
}

/** `test ? consequent : alternate`. */
export interface ConditionalExpression {
	readonly type: 'ConditionalExpression';
	readonly consequent: Expression;
	readonly alternate: Expression;
	readonly range: Range;
}

/** `left && right`, `left || right`, `left ?? right`. */
export interface LogicalExpression {
	readonly type: 'LogicalExpression';
	readonly left: Expression;
	readonly right: Expression;
	readonly range: Range;
}

/** `left + right`, and the other binary operators. */
export interface BinaryExpression {
	readonly type: 'BinaryExpression';
	readonly operator: string;
	readonly left: Expression;
	readonly right: Expression;
	readonly range: Range;
}

/** `[a, b]`. */
export interface ArrayExpression {
	readonly type: 'ArrayExpression';
	readonly elements: readonly (Expression | null)[];
	readonly range: Range;
}

/** `{ key: value, ...spread }`. */
export interface ObjectExpression {
	readonly type: 'ObjectExpression';
	readonly properties: readonly (
		| { readonly type: 'Property'; readonly key: Expression; readonly value: Expression }
		| { readonly type: 'SpreadElement'; readonly argument: Expression }
	)[];
	readonly range: Range;
}

/** `callee(arguments)`. */
export interface CallExpression {
	readonly type: 'CallExpression';
	readonly callee: Expression;
	readonly arguments: readonly Expression[];
	readonly range: Range;
}

/** A variable or a function, by its name. */
export interface Identifier {
	readonly type: 'Identifier';
	readonly name: string;
	readonly range: Range;
}

/** `id = init`, in a `let` or a `const`. */
export interface VariableDeclarator {
	readonly type: 'VariableDeclarator';
	readonly id: ObjectPattern | OtherPattern;
	readonly init: Expression | null;
}

/** `{ name, key: name = value, ...rest }`, on the left of a declaration. */
export interface ObjectPattern {
	readonly type: 'ObjectPattern';
	readonly properties: readonly (PropertyPattern | { readonly type: 'RestElement' })[];
}

/** `key: value`, or `name` alone, in an object pattern. */
export interface PropertyPattern {
	readonly type: 'Property';
	readonly key: Expression;
	readonly computed: boolean;
	readonly value: AssignmentPattern | ObjectPattern | OtherPattern;
}

/** `left = right`: a pattern and its default. */
export interface AssignmentPattern {
	readonly type: 'AssignmentPattern';
	readonly left: ObjectPattern | OtherPattern;
	readonly right: Expression;
}

/** A pattern the rules don't look into: a name, or an array pattern. */
export interface OtherPattern {
	readonly type: 'Identifier' | 'ArrayPattern';
}

/** `value as T`, `value satisfies T`, `value!`: `value`, as far as text goes. */
export interface Wrapper {
	readonly type: 'TSAsExpression' | 'TSSatisfiesExpression' | 'TSNonNullExpression';
	readonly expression: Expression;
	readonly range: Range;
}

/**
 * A node the rules don't look into (a member, a spread, a unary operator…); the tree has more types
 * than these, which the rules treat the same way.
 */
export interface OtherNode {
	readonly type: 'MemberExpression' | 'SpreadElement' | 'UnaryExpression';
	readonly range: Range;
}

/** Text in markup (decoded: `&nbsp;` is a no-break space). */
export interface SvelteText {
	readonly type: 'SvelteText';
	readonly value: string;
	readonly range: Range;
	readonly parent: { readonly type: string };
}

/** The static text of an attribute's value. */
export interface SvelteLiteral {
	readonly type: 'SvelteLiteral';
	readonly value: string;
	readonly range: Range;
}

/** `{expression}`, in markup or in an attribute's value; `{@html expression}` is `raw`. */
export interface SvelteMustacheTag {
	readonly type: 'SvelteMustacheTag';
	readonly kind: 'text' | 'raw';
	readonly expression: Expression;
	readonly range: Range;
	readonly parent: { readonly type: string };
}

/** The parts of an attribute's or a directive's value. */
export type ValuePart = SvelteLiteral | SvelteMustacheTag;

/** `name="value"` or `name={value}` on an element or a component. */
export interface SvelteAttribute {
	readonly type: 'SvelteAttribute';
	readonly key: { readonly name: string };
	readonly value: readonly ValuePart[];
	readonly parent: SvelteStartTag;
}

/** `style:property="value"`. */
export interface SvelteStyleDirective {
	readonly type: 'SvelteStyleDirective';
	readonly key: { readonly name: { readonly name: string } };
	readonly value: readonly ValuePart[];
}

/** A directive (`class:name={…}`, `bind:value`…), by its `kind`. */
export interface SvelteDirective {
	readonly type: 'SvelteDirective';
	readonly kind: string;
	readonly key: { readonly name: { readonly name: string; readonly range: Range } };
}

/** An element's or a component's start tag. */
export interface SvelteStartTag {
	readonly type: 'SvelteStartTag';
	readonly attributes: readonly (SvelteAttribute | { readonly type: 'other' })[];
	readonly parent: SvelteElement;
}

/** An element (`html`), a component (`component`) or a special element (`svelte:head`). */
export interface SvelteElement {
	readonly type: 'SvelteElement';
	readonly kind: 'html' | 'component' | 'special';
	readonly name: { readonly range: Range };
}
