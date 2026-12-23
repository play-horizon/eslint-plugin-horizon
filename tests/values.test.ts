/**
 * The colour literals of CSS values cut anywhere, as the static parts around an expression are
 * (`src/colour/values.ts`, `src/colour/declarations.ts`): reading any part of a value or of a
 * declaration list, whole or piece by piece, ends without an error, and gives literals that are where
 * they say; and which colours made from another are literals.
 *
 * @module
 */

import { describe, expect, it } from 'vitest';

import { declarationColours, declarationReader } from '../src/colour/declarations.ts';
import { colourLiterals } from '../src/colour/values.ts';

/** A value, and a declaration list, with every kind of token that opens, closes or separates. */
const value =
	'url(#a) "b;}" rgb(calc(1px + (2 * 3)) 0 0 / 50%), var(--x, {[red]}); #fff !important /* c */ 5%';
const declarations = `a: ${value}; --b: { c: d }; } color: hsl(1 2% 3%); @media (x) { e: Canvas }`;

/** Every part of `text`. */
function parts(text: string): string[] {
	return Array.from({ length: text.length }, (_, start) =>
		Array.from({ length: text.length - start }, (_, length) =>
			text.slice(start, start + length + 1)
		)
	).flat();
}

describe('colourLiterals', () => {
	it('reads the literals of a whole value', () => {
		expect(colourLiterals(value, 'all')).toEqual([
			{ text: 'rgb(calc(1px + (2 * 3)) 0 0 / 50%)', start: 14, end: 48 },
			{ text: 'red', start: 61, end: 64 },
			{ text: '#fff', start: 69, end: 73 }
		]);
	});

	it('reads any part of a value', () => {
		for (const part of parts(value)) {
			for (const { text, start, end } of colourLiterals(part, 'all')) {
				expect(part.slice(start, end)).toBe(text);
			}
		}
	});
});

describe('a colour made from another', () => {
	it.each([
		'oklch(from var(--primary) l c h / 50%)',
		'hsl( from var(--primary) h s 50%)',
		'hsl(var(--primary))',
		'hsl(var(--primary) / 0.5)',
		'hsla(var(--primary), 0.5)',
		'rgb(var(--primary',
		'rgb(var(--primary) / var(--opacity, 1))',
		'rgba(var(--primary), var(--opacity, 0.5))',
		'color(display-p3 var(--primary) / 50%)'
	])('is no literal: %s', (value) => {
		expect(colourLiterals(value, 'all')).toEqual([]);
	});

	it.each([
		['rgb(from #fff r g b)', '#fff'],
		['oklch(from red l c h)', 'red'],
		['hsl(var(--primary, #000))', '#000'],
		['hsl(var(--hue) 50% 50%)', 'hsl(var(--hue) 50% 50%)'],
		['hsl(var(--hue), 50%, 50%)', 'hsl(var(--hue), 50%, 50%)'],
		['color(display-p3 1 0 0)', 'color(display-p3 1 0 0)'],
		['rgb(', 'rgb(']
	])('is one by what it is made from: %s', (value, literal) => {
		expect(colourLiterals(value, 'all').map(({ text }) => text)).toEqual([literal]);
	});
});

describe('declarationColours', () => {
	it('reads any part of a declaration list', () => {
		for (const part of parts(declarations)) {
			for (const { text, start, end } of declarationColours(part)) {
				expect(part.slice(start, end)).toBe(text);
			}
		}
	});
});

describe('declarationReader', () => {
	it('reads a value by the last property named, before it or in an earlier piece', () => {
		const read = declarationReader('margin: 0; color: ');
		expect(read('red; animation: red 1s; background:')).toEqual([
			{ text: 'red', start: 0, end: 3 }
		]);
		expect(read(' blue')).toEqual([{ text: 'blue', start: 1, end: 5 }]);
		expect(read('; ')).toEqual([]);
		expect(read('red')).toEqual([]);
	});

	it('reads a value whose property is cut before its colon', () => {
		const read = declarationReader('border-');
		expect(read(': 1px solid red; color: #000; --')).toEqual([
			{ text: 'red', start: 12, end: 15 },
			{ text: '#000', start: 24, end: 28 }
		]);
		expect(read(': #fff url(https://a.b/c.png) #111')).toEqual([
			{ text: '#fff', start: 2, end: 6 },
			{ text: '#111', start: 30, end: 34 }
		]);
	});

	it('reads any part of a declaration list, from any other', () => {
		const read = declarationReader('');
		for (const part of parts(declarations)) {
			for (const { text, start, end } of read(part)) {
				expect(part.slice(start, end)).toBe(text);
			}
		}
	});
});
