/**
 * The colour literals of a CSS value, for both colour rules: hex colours (`#fff`), colour
 * functions (`rgb()`, `hsl()`, `oklch()`…) and, where the value is a colour's, colour keywords
 * (`red`, `Canvas`). A colour function that only changes another colour (`oklch(from var(--primary) l
 * c h / 50%)`), or takes its channels from one variable (`hsl(var(--primary) / 50%)`), is no literal
 * by itself: it is read through to that colour. The value is read token by token with css-tree's tokenizer
 * (`@eslint/css-tree`, the parser of `@eslint/css`), not parsed: what an expression produces is
 * often only a part of a value (`translate(`, `px)`), which no parser accepts. `url()` and strings
 * are never colours, and `var()`, `color-mix()`, `light-dark()` and the other functions are read
 * through to their arguments, so `color-mix(in oklch, var(--primary) 50%, transparent)` has none.
 *
 * @module
 */

import { tokenize, tokenTypes } from '@eslint/css-tree';

import { colourKeywords, namedColours } from './keywords.ts';

/** A colour literal, by its offsets in the value it was found in. */
export interface ColourLiteral {
	/** Its text (`#fff`, `rgb(0 0 0)`, `red`). */
	readonly text: string;
	/** Where it starts in the value. */
	readonly start: number;
	/** Where it ends in the value. */
	readonly end: number;
}

/** A token of a value: its type among css-tree's `tokenTypes`, and its offsets. */
interface Token {
	readonly type: number;
	readonly start: number;
	readonly end: number;
}

/** The functions whose result is a colour written out (CSS Color 4 and 5), lowercase. */
const colourFunctions = new Set([
	'rgb',
	'rgba',
	'hsl',
	'hsla',
	'hwb',
	'lab',
	'lch',
	'oklab',
	'oklch',
	'color',
	'device-cmyk'
]);

/**
 * The properties whose values hold colours, so a keyword there is a colour: every property whose
 * name says so (`color`, `background-color`, `accent-color`…), the shorthands and images that
 * take one (`background`, `border`, `box-shadow`, `caret`, `text-stroke`, gradients, `filter`'s
 * `drop-shadow()`), and SVG's paints.
 */
const colourProperty =
	/color|^(?:background|border|outline|box-shadow|text-shadow|text-decoration|text-emphasis|text-stroke|caret|column-rule|fill|stroke|filter|backdrop-filter|mask|list-style|scrollbar)/;

/**
 * Which colour keywords are colours in a value: every one in a colour's (`all`), none in another's
 * (`red` can name an animation), and the named ones in a custom property's (`named`), which can hold
 * anything: the system colours are common words there (`background`, `menu`).
 */
export type Keywords = 'all' | 'named' | 'none';

/** Which colour keywords are colours in the values of `property`. */
export function keywordsIn(property: string): Keywords {
	const name = property.toLowerCase();
	if (name.startsWith('--')) {
		return 'named';
	}
	return colourProperty.test(name.replace(/^-[a-z]+-/, '')) ? 'all' : 'none';
}

/** The keywords read as colours, for each {@link Keywords}. */
const keywordSets: Record<Keywords, ReadonlySet<string>> = {
	all: colourKeywords,
	named: namedColours,
	none: new Set()
};

/** A hex colour: 3, 4, 6 or 8 digits. Any other `#name` is an id. */
const hexColour = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/;

/**
 * The colour literals of `value`, a CSS value or a part of one, in source order.
 *
 * @param keywords Which colour keywords are literals ({@link keywordsIn}); hex colours and colour
 *   functions always are.
 */
export function colourLiterals(value: string, keywords: Keywords): ColourLiteral[] {
	const tokens: Token[] = [];
	tokenize(value, (type, start, end) => {
		tokens.push({ type, start, end });
	});
	const closings = closingTokens(tokens);
	const literals: ColourLiteral[] = [];
	// Where the last colour function ends: its arguments are part of its literal.
	let covered = 0;
	for (const [index, token] of tokens.entries()) {
		if (token.start < covered) {
			continue;
		}
		const text = value.slice(token.start, token.end).toLowerCase();
		let end: number | undefined;
		if (token.type === tokenTypes['Hash'] && hexColour.test(text)) {
			end = token.end;
		} else if (token.type === tokenTypes['Ident'] && keywordSets[keywords].has(text)) {
			end = token.end;
		} else if (
			token.type === tokenTypes['Function'] &&
			// A function's token is its name and its opening parenthesis.
			colourFunctions.has(text.slice(0, -1)) &&
			!isDerived(value, tokens, closings, index)
		) {
			end = tokens[closings.get(index) ?? tokens.length]?.end ?? value.length;
		}
		if (end !== undefined) {
			literals.push({ text: value.slice(token.start, end), start: token.start, end });
			covered = end;
		}
	}
	return literals;
}

/**
 * The index of the parenthesis that closes each function and parenthesis of `tokens`, by the index
 * of the one that opens it: none for one the value is cut in.
 */
function closingTokens(tokens: readonly Token[]): Map<number, number> {
	const closings = new Map<number, number>();
	const open: number[] = [];
	for (const [index, { type }] of tokens.entries()) {
		if (type === tokenTypes['Function'] || type === tokenTypes['LeftParenthesis']) {
			open.push(index);
		} else if (type === tokenTypes['RightParenthesis']) {
			const opening = open.pop();
			if (opening !== undefined) {
				closings.set(opening, index);
			}
		}
	}
	return closings;
}

/**
 * Whether the colour function that opens at the token `index` derives its colour from another one: a
 * relative colour (`rgb(from var(--primary) r g b)`), or one variable that holds every channel, with
 * nothing after it but the opacity (`rgb(var(--channels) / 50%)`, `rgba(var(--channels), 0.5)`).
 */
function isDerived(
	value: string,
	tokens: readonly Token[],
	closings: ReadonlyMap<number, number>,
	index: number
): boolean {
	const values = argumentValues(value, tokens, closings, index);
	// `color()` names its colour space before the channels.
	const isSpaceNamed =
		value.slice(tokens[index]?.start, tokens[index]?.end).toLowerCase() === 'color(' &&
		values[0] !== 'from' &&
		values[0] !== 'var(';
	if (isSpaceNamed) {
		values.shift();
	}
	const [first, separator] = values;
	return (
		first === 'from' ||
		(first === 'var(' &&
			(separator === undefined ||
				separator === '/' ||
				(separator === ',' && !values.slice(2).includes(','))))
	);
}

/**
 * The arguments of the function that opens at the token `index`, lowercase, without the whitespace:
 * the text of each token, and for a function inside, its name and opening parenthesis alone.
 */
function argumentValues(
	value: string,
	tokens: readonly Token[],
	closings: ReadonlyMap<number, number>,
	index: number
): string[] {
	const values: string[] = [];
	const end = closings.get(index) ?? tokens.length;
	for (let position = index + 1; position < end; position += 1) {
		const token = tokens[position];
		if (token && token.type !== tokenTypes['WhiteSpace']) {
			values.push(value.slice(token.start, token.end).toLowerCase());
		}
		if (token?.type === tokenTypes['Function'] || token?.type === tokenTypes['LeftParenthesis']) {
			position = closings.get(position) ?? end;
		}
	}
	return values;
}
