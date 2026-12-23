/**
 * The text of a piece of HTML that an `{@html …}` holds, for `no-literal-text`: what lies between its
 * tags. An expression can cut the HTML anywhere (`<a href="${url}" class="link">`), so its pieces are
 * read in turn, each from where the one before stopped.
 *
 * @module
 */

/** The start tags whose content is code, not text. */
const codeTag = /^(?:style|script)\b/i;

/** The end tags of that code. */
const codeEndTag = /^\/(?:style|script)\b/i;

/** A character reference (`&nbsp;`), whose name's letters aren't text. */
const characterReference = /&(?:#\d+|#x[\da-f]+|[a-z][a-z\d]*);/gi;

/**
 * A reader of the pieces of some HTML, given in source order: it returns a piece's text, without the
 * tags, whole or cut, without the content of `<style>` and `<script>`, and without character
 * references: one that stands for a letter (`&eacute;`) comes with others written plainly.
 */
export function htmlTextReader(): (piece: string) => string {
	// The tag being read, without its `<`: none between tags.
	let tag: string | undefined;
	let isCode = false;
	return (piece) => {
		let text = '';
		for (const [part] of piece.matchAll(/[<>]|[^<>]+/g)) {
			if (tag === undefined) {
				if (part === '<') {
					tag = '';
				} else if (!isCode) {
					text += part;
				}
			} else if (part === '>') {
				isCode = isCode ? !codeEndTag.test(tag) : codeTag.test(tag);
				tag = undefined;
			} else if (part === '<' && isCode) {
				// In code, the `<` before it was an operator (`a < b`), not a tag's.
				tag = '';
			} else {
				tag += part;
			}
		}
		return text.replace(characterReference, '');
	};
}
