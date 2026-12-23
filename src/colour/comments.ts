/**
 * The comments of CSS, for the class lists of `@apply`: a class written in one is applied to nothing.
 * (`classes.ts` also reads the lists of `class` attributes, where `/*` opens no comment.)
 *
 * @module
 */

/** `css` with a space in place of each character of its comments, so what is left keeps its offset. */
export function blankComments(css: string): string {
	return css.replace(/\/\*.*?(?:\*\/|$)/gs, (comment) => ' '.repeat(comment.length));
}
