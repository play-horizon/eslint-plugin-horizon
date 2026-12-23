/**
 * Which attributes and props hold interface text, for `no-literal-text`: the HTML and ARIA
 * attributes a user reads or hears, and the props by which components take their texts
 * (`label`, `closeLabel`, `emptyText`, `roleDescription`, `translations`…), and the `content` of the
 * metadata that is text (a page's description).
 *
 * @module
 */

import { staticSibling } from '../static-attribute.ts';
import type { SvelteAttribute } from '../syntax.ts';

/** The attributes and props whose every value is interface text, by their exact name. */
const textAttributes = new Set([
	'alt',
	'title',
	'subtitle',
	'placeholder',
	'description',
	'heading',
	'hint',
	'body',
	'message',
	'prompt',
	'caption',
	'tooltip',
	'label',
	'labels',
	'text',
	'translations',
	'aria-label',
	'aria-description',
	'aria-roledescription',
	'aria-placeholder',
	'aria-valuetext',
	'aria-braillelabel',
	'aria-brailleroledescription'
]);

/** The ends of the camel-case prop names that hold interface text (`closeLabel`, `emptyText`). */
const textPropSuffix =
	/[a-z0-9](?:Label|Labels|Text|Title|Description|Placeholder|Message|Hint|Heading|Caption|Tooltip|Prompt|Translations)$/;

/**
 * The metadata whose `<meta content>` is interface text, by the tag's `name` or `property`: a
 * page's description and title for search engines and link previews. Other metadata (`viewport`,
 * `robots`, `og:type`, `theme-color`) holds values, not text.
 */
const textMetadata = new Set([
	'description',
	'application-name',
	'apple-mobile-web-app-title',
	'og:title',
	'og:description',
	'og:site_name',
	'og:image:alt',
	'twitter:title',
	'twitter:description',
	'twitter:image:alt'
]);

/**
 * Whether a prop or an attribute named `name` holds interface text, whatever it is on: a text
 * attribute of HTML or ARIA, or a prop by which a component takes a text.
 */
export function isTextProp(name: string): boolean {
	return textAttributes.has(name) || textPropSuffix.test(name);
}

/** The `type`s of `<input>` whose `value` is the text of a button. */
const buttonInputTypes = new Set(['button', 'submit', 'reset']);

/**
 * Whether `attribute` holds interface text: by its name, or, for the `content` of text metadata
 * and the `value` of a button `<input>`, by its element.
 *
 * @param elementName The name of the element or component it is on, as written (`input`, `Button`).
 */
export function isUserFacing(attribute: SvelteAttribute, elementName: string): boolean {
	const name = attribute.key.name;
	if (isTextProp(name)) {
		return true;
	}
	switch (elementName) {
		case 'meta':
			return (
				name === 'content' &&
				textMetadata.has(
					staticSibling(attribute, 'name') ?? staticSibling(attribute, 'property') ?? ''
				)
			);
		case 'input':
			return name === 'value' && buttonInputTypes.has(staticSibling(attribute, 'type') ?? '');
		default:
			return false;
	}
}
