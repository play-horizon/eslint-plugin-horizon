/**
 * `horizon/no-hardcoded-colour-in-css` on hand-written stylesheets: a colour literal in a
 * declaration (a custom property's included) and a default-palette class in an `@apply` rejected;
 * a design system's tokens, `transparent`, `currentColor`, the CSS-wide keywords, Tailwind's at-rules
 * and the declarations a condition tests accepted.
 *
 * @module
 */

import rule from '../src/colour/css-rule.ts';
import { cssTester } from './rule-tester.ts';

function colour(messageId: 'literal' | 'palette', text: string, line: number, column: number) {
	return { messageId, data: { text }, line, column };
}

cssTester.run('no-hardcoded-colour-in-css', rule, {
	valid: [
		{ code: "@import 'tailwindcss';\n@import './theme.css';" },
		{ code: '.a { color: var(--fg); background: transparent; border-color: currentColor; }' },
		{ code: '.a { color: inherit; fill: initial; stroke: unset; outline-color: revert-layer; }' },
		{ code: '.a { background: url(#pattern); transition: color 0.2s; animation-name: red; }' },
		{ code: '.a { @apply bg-surface text-muted; }' },
		{ code: '.a { @apply p-2 /* bg-red-500 */ m-2; }' },
		{ code: '@utility x { /* @apply bg-red-500; */ margin: 0; &:hover { margin: 0; } }' },
		{ code: '@utility x { &:hover { margin: 0; } margin: 0; /* @apply bg-red-500; */ }' },
		{ code: '@theme { --color-*: initial; }' },
		{ code: '@supports (color: oklch(0 0 0)) { .a { margin: 0; } }' },
		{ code: '@container style(--x: red) { .a { margin: 0; } }' },
		{ code: ':root { --transition: background 0.2s; --anchor: #header; }' }
	],
	invalid: [
		{
			code: '.a {\n  color: #fff;\n  background: rgba(0, 0, 0, 0.5);\n}',
			errors: [colour('literal', '#fff', 2, 10), colour('literal', 'rgba(0, 0, 0, 0.5)', 3, 15)]
		},
		{
			code: '.a { border: 1px solid tomato; box-shadow: 0 0 2px var(--shadow, black); }',
			errors: [colour('literal', 'tomato', 1, 24), colour('literal', 'black', 1, 66)]
		},
		{
			code: '@supports (color: red) { .a { color: red; } }',
			errors: [colour('literal', 'red', 1, 38)]
		},
		// At-rules that hold both declarations and rules.
		{
			code: '@theme { --a: #fff; @keyframes b { to { color: red; } } --c: blue; }',
			errors: [
				colour('literal', '#fff', 1, 15),
				colour('literal', 'red', 1, 48),
				colour('literal', 'blue', 1, 62)
			]
		},
		{
			code: '@utility x { color: tan; @apply p-2 bg-red-500; &:hover { margin: 0; } }',
			errors: [colour('literal', 'tan', 1, 21), colour('palette', 'bg-red-500', 1, 37)]
		},
		{
			code: ':root { --brand: oklch(0.6 0.2 30); }',
			errors: [colour('literal', 'oklch(0.6 0.2 30)', 1, 18)]
		},
		{
			code: '.a { color: WindowText; caret: red; -webkit-text-stroke: 1px Highlight; }',
			errors: [
				colour('literal', 'WindowText', 1, 13),
				colour('literal', 'red', 1, 32),
				colour('literal', 'Highlight', 1, 62)
			]
		},
		{
			code: '.a { @apply p-2 bg-amber-400 text-[#111]; }',
			errors: [colour('palette', 'bg-amber-400', 1, 17), colour('literal', 'text-[#111]', 1, 30)]
		}
	]
});
