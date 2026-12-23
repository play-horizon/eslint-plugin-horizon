/**
 * The colour literals of a list of CSS declarations (`color: red; margin: 0`): the text of a
 * `style` attribute, parsed with css-tree, each value read by `values.ts` with its property; whole, or
 * piece by piece where expressions cut it.
 *
 * @module
 */

import { parse, walk, type CssNode } from '@eslint/css-tree';

import { colourLiterals, keywordsIn, type ColourLiteral } from './values.ts';

/** The colour literals of the declarations `text`, by their offsets in it, in source order. */
export function declarationColours(text: string): ColourLiteral[] {
	const tree = parse(text, {
		context: 'declarationList',
		positions: true,
		onParseError: () => undefined
	});
	const literals: ColourLiteral[] = [];
	walk(tree, (node: CssNode) => {
		if (node.type !== 'Declaration' || !node.value.loc) {
			return undefined;
		}
		const start = node.value.loc.start.offset;
		const value = text.slice(start, node.value.loc.end.offset);
		literals.push(...shifted(colourLiterals(value, keywordsIn(node.property)), start));
		return walk.skip;
	});
	return literals;
}

/** The start of a declaration: its property, then its colon. */
const declarationStart = /^\s*[\w-]+\s*:/;

/**
 * A reader of the pieces of a declaration list, given in source order: those an expression produces,
 * after the static text `before` it. A piece that goes on with a declaration (`red` after `color: `,
 * `: red` after `color`) is read as its value, whose property may be in `before` or in earlier
 * pieces.
 */
export function declarationReader(before: string): (piece: string) => ColourLiteral[] {
	// The declaration being read, as far as it is written out.
	let declaration = lastDeclaration(before);
	return (piece) => {
		if (declarationStart.test(piece)) {
			declaration = lastDeclaration(piece);
			return declarationColours(piece);
		}
		const end = piece.includes(';') ? piece.indexOf(';') : piece.length;
		const start = declaration.includes(':') ? 0 : piece.slice(0, end).indexOf(':') + 1;
		const written = declaration + piece.slice(0, start);
		const property = written.slice(0, Math.max(written.indexOf(':'), 0)).trim();
		const literals = [
			...shifted(colourLiterals(piece.slice(start, end), keywordsIn(property)), start),
			...shifted(declarationColours(piece.slice(end)), end)
		];
		declaration = piece.includes(';') ? lastDeclaration(piece) : declaration + piece;
		return literals;
	};
}

/** The declaration `text` ends in, after its last semicolon. */
function lastDeclaration(text: string): string {
	return text.slice(text.lastIndexOf(';') + 1);
}

/** `literals` as offsets in a text that holds theirs at `offset`. */
function shifted(literals: readonly ColourLiteral[], offset: number): ColourLiteral[] {
	return literals.map(({ text, start, end }) => ({
		text,
		start: start + offset,
		end: end + offset
	}));
}
