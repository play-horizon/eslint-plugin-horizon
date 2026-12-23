/**
 * The static value of a sibling attribute (`type="submit"`, `name="description"`), which tells
 * the rules what another attribute of the same element holds: the `value` of a button
 * `<input>` is interface text, the `content` of `<meta name="theme-color">` a colour.
 *
 * @module
 */

import type { SvelteAttribute } from './syntax.ts';

/**
 * The static value, lowercase, of the attribute `name` of the element `attribute` is on: none when
 * the element has no such attribute or its value isn't written out (`type={kind}`).
 */
export function staticSibling(attribute: SvelteAttribute, name: string): string | undefined {
	for (const other of attribute.parent.attributes) {
		if (other.type !== 'SvelteAttribute' || other.key.name !== name) {
			continue;
		}
		const [part] = other.value;
		return other.value.length === 1 && part?.type === 'SvelteLiteral'
			? part.value.toLowerCase()
			: undefined;
	}
	return undefined;
}
