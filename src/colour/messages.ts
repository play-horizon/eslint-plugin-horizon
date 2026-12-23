/**
 * The messages of both colour rules, so markup, scripts and stylesheets say the same.
 *
 * @module
 */

/** The message of each kind of hardcoded colour. */
export const colourMessages = {
	literal:
		'"{{text}}" is a hardcoded colour: use a colour of the design system instead, its CSS variable or its Tailwind class.',
	palette:
		'"{{text}}" is a class of Tailwind\'s default palette: use a colour class of the design system instead.'
} as const;
