/**
 * The hardcoded colours of a Tailwind class list, for both colour rules: a colour literal in an
 * arbitrary value (`bg-[#fff]`, `text-[rgb(0_0_0)]`, `[color:red]`, `bg-(--x,#fff)`) and a class of Tailwind's
 * default palette (`bg-red-500`, `text-white`, `hover:border-slate-200/50`). The classes of a design
 * system's own colours (`bg-primary`, `text-fg`) have names that are none of the palette's.
 *
 * @module
 */

import { colourLiterals, keywordsIn, type Keywords } from './values.ts';

/** A class with a hardcoded colour, by its offsets in the class list. */
export interface ColourClass {
	/** The class, as written. */
	readonly name: string;
	/** Where it starts in the class list. */
	readonly start: number;
	/** Why: a colour literal in its arbitrary value, or a class of the default palette. */
	readonly reason: 'literal' | 'palette';
}

/** The utilities that take a colour of the palette (Tailwind 4.2). */
const colourUtilities =
	'bg|text|border|border-[xytrblse]|border-b[se]|outline|ring|ring-offset|inset-ring|divide|fill|stroke|from|via|to|decoration|accent|caret|placeholder|shadow|inset-shadow|drop-shadow|text-shadow';

/** The colours of Tailwind's default palette (Tailwind 4.2). */
const paletteColours =
	'slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';

/** A class of the default palette, its opacity modifier (`/50`) included. */
const paletteClass = new RegExp(
	`^(?:${colourUtilities})-(?:(?:${paletteColours})-(?:50|[1-9]00|950)|black|white)(?:/[^/]+)?$`
);

/** A utility whose arbitrary value holds colours, alone, without its value. */
const colourUtility = new RegExp(`^(?:${colourUtilities}|bg-linear|bg-radial|bg-conic)$`);

/**
 * A utility with an arbitrary value, `bg-[…]`, or a variable and its fallback, `bg-(--x,…)` (an
 * optional opacity modifier after it): the utility, then the value, in its brackets or parentheses.
 */
const arbitraryValue = /^([a-z][a-z0-9-]*)-(\[.+\]|\(.+\))(?:\/[^/]+)?$/;

/** An arbitrary property, `[property:value]` (an optional opacity modifier after it). */
const arbitraryProperty = /^\[(--[^:\s]+|[a-z-]+):(.+)\](?:\/[^/]+)?$/;

/** The data type hint of an arbitrary value (`[color:var(--x)]`, `[length:2px]`): the type, then the value. */
const typeHint = /^([a-z-]+):(.*)$/;

/**
 * Every class of `classes` (a space-separated class list, as written) with a hardcoded colour, in
 * source order.
 */
export function colourClasses(classes: string): ColourClass[] {
	return [...classes.matchAll(/\S+/g)].flatMap((match) => {
		const reason = reasonOf(utilityOf(match[0]));
		return reason ? [{ name: match[0], start: match.index, reason }] : [];
	});
}

/**
 * The utility of `name`: without its variants (`hover:`, `md:`, `[&>p]:`), its important marks
 * (a leading or trailing `!`) and its negative sign.
 */
function utilityOf(name: string): string {
	let depth = 0;
	let last = 0;
	for (let index = 0; index < name.length; index += 1) {
		const character = name[index];
		if (character === '[' || character === '(') {
			depth += 1;
		} else if (character === ']' || character === ')') {
			depth -= 1;
		} else if (character === ':' && depth === 0) {
			last = index + 1;
		}
	}
	return name.slice(last).replace(/^!|!$/g, '').replace(/^-/, '');
}

/** Why `utility` has a hardcoded colour, if it has one. */
function reasonOf(utility: string): ColourClass['reason'] | undefined {
	if (paletteClass.test(utility)) {
		return 'palette';
	}
	const property = arbitraryProperty.exec(utility);
	if (property?.[1] && property[2]) {
		return hasLiteral(property[2], keywordsIn(property[1]));
	}
	const [, name, enclosed] = arbitraryValue.exec(utility) ?? [];
	if (!name || !enclosed) {
		return undefined;
	}
	const value = enclosed.slice(1, -1);
	// A colour keyword is a colour only in a colour's value: `animate-[highlight_1s]` names an
	// animation, `font-[Mark]` a font. Hex colours and colour functions are colours anywhere.
	const [, hint, hinted] = typeHint.exec(value) ?? [];
	return hint && hinted !== undefined
		? hasLiteral(hinted, hint === 'color' || hint === 'image' ? 'all' : 'none')
		: hasLiteral(value, colourUtility.test(name) ? 'all' : 'none');
}

/** `'literal'` when the arbitrary `value` (its underscores standing for spaces) has a colour literal. */
function hasLiteral(value: string, keywords: Keywords): 'literal' | undefined {
	return colourLiterals(value.replaceAll('_', ' '), keywords).length > 0 ? 'literal' : undefined;
}
