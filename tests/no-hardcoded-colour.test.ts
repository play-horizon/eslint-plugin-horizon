/**
 * `horizon/no-hardcoded-colour` on hand-written Svelte components and scripts: a colour literal in
 * a `<style>` block, a `style` attribute, a `style:` directive, a component's custom property, an
 * SVG paint attribute and a Tailwind arbitrary value rejected, as is a class of Tailwind's default
 * palette; a design system's tokens, `transparent`, `currentColor` and the CSS-wide keywords
 * accepted.
 *
 * @module
 */

import rule from '../src/colour/rule.ts';
import { scriptTester, svelteTester } from './rule-tester.ts';

const filename = 'Fixture.svelte';

function colour(messageId: 'literal' | 'palette', text: string, line: number, column: number) {
	return { messageId, data: { text }, line, column };
}

svelteTester.run('no-hardcoded-colour', rule, {
	valid: [
		{ filename, code: '<p class="bg-primary text-fg border-border hover:bg-hover/50">{x}</p>' },
		{
			filename,
			code: '<p class="bg-transparent text-current fill-current bg-[var(--primary)]">{x}</p>'
		},
		{ filename, code: '<p class="bg-(--surface) [color:var(--fg)] grid-cols-[1fr_2fr]">{x}</p>' },
		{
			filename,
			code: '<p class="animate-[highlight_1s_ease-in-out] font-[Mark] w-[length:canvas]">{x}</p>'
		},
		{
			filename,
			code: '<p style="color: var(--fg); background: transparent; border-color: currentColor">{x}</p>'
		},
		{
			filename,
			code: '<p style="color: inherit; fill: initial; stroke: unset; outline-color: revert">{x}</p>'
		},
		{ filename, code: '<p style:color="var(--danger)" style:transition="color 0.2s">{x}</p>' },
		{ filename, code: '<path fill="currentColor" stroke="none" />' },
		{
			filename,
			code: '<meta name="theme-color" content={themeColour} /><meta name="description" content="Red" />'
		},
		{ filename, code: '<Slider --track-colour="var(--primary)" --size="2px" />' },
		{ filename, code: '<path fill="url(#gradient)" stroke="context-stroke" />' },
		{ filename, code: "<p class={[active && 'bg-active', { 'text-muted': quiet }]}>{x}</p>" },
		{
			filename,
			code: '<style>p { color: var(--fg); background: color-mix(in oklch, var(--primary) 50%, transparent); }</style>'
		},
		{ filename, code: '<style>.a { @apply p-2 /* bg-red-500 */ m-2; }</style>' },
		{ filename, code: '<style>p { animation-name: red; font-family: "Red Hat"; }</style>' },
		// Custom properties, which can hold anything.
		{
			filename,
			code: '<p style="--transition: background 0.2s; --animation: highlight 1s">{x}</p>'
		},
		{ filename, code: '<Menu --anchor="menu" --target="#header" color="green" />' },
		// A colour made from a token.
		{
			filename,
			code: '<p class="bg-[oklch(from_var(--primary)_l_c_h/0.5)] text-(--fg,var(--text))">{x}</p>'
		},
		// The parts of a value cut by an expression, which are no CSS value on their own.
		{ filename, code: '<p style:transform={`translate(${x}px, ${y}px)`}>{x}</p>' },
		{ filename, code: "<p style:color={active ? 'var(--fg) !important' : ''}>{x}</p>" },
		{ filename, code: '<p style="transform: translate({x}px, {y}px); width: {w}%;">{x}</p>' },
		{ filename, code: '<p style={`--x: ${x}; }`} class="bg-[;]">{x}</p>' }
	],
	invalid: [
		{
			filename,
			code: '<style>\n\tp { color: #fff; border: 1px solid red; }\n</style>',
			errors: [colour('literal', '#fff', 2, 13), colour('literal', 'red', 2, 37)]
		},
		{
			filename,
			code: '<style>\n\t.a { background: linear-gradient(oklch(0.5 0.1 200), var(--x, blue)); --brand: hsl(10 50% 50%); }\n</style>',
			errors: [
				colour('literal', 'oklch(0.5 0.1 200)', 2, 35),
				colour('literal', 'blue', 2, 64),
				colour('literal', 'hsl(10 50% 50%)', 2, 81)
			]
		},
		{
			filename,
			code: '<style>\n\t.a { @apply bg-red-500 text-fg; }\n</style>',
			errors: [colour('palette', 'bg-red-500', 2, 14)]
		},
		{
			filename,
			code: '<p style="margin: 0; color: rgb(0 0 0 / 50%)">{x}</p>',
			errors: [colour('literal', 'rgb(0 0 0 / 50%)', 1, 29)]
		},
		{
			filename,
			code: '<p style="background: {bg}; color: Canvas">{x}</p>',
			errors: [colour('literal', 'Canvas', 1, 36)]
		},
		{
			filename,
			code: "<p style={'color: #000'}>{x}</p>",
			errors: [colour('literal', '#000', 1, 19)]
		},
		{ filename, code: '<p style:color="red">{x}</p>', errors: [colour('literal', 'red', 1, 17)] },
		{
			filename,
			code: "<p style={'color: ' + '#fff'} class={'p-2 ' + 'bg-red-500'}>{x}</p>",
			errors: [colour('literal', '#fff', 1, 24), colour('palette', 'bg-red-500', 1, 48)]
		},
		{
			filename,
			code: "<p style=\"margin: 0; color: {on ? 'red' : 'var(--fg)'}; animation: {on ? 'red' : 'none'}\">{x}</p>",
			errors: [colour('literal', 'red', 1, 36)]
		},
		{
			filename,
			code: "<p style={'color: ' + (on ? 'red' : 'Canvas')}>{x}</p>",
			errors: [colour('literal', 'red', 1, 30), colour('literal', 'Canvas', 1, 38)]
		},
		{
			filename,
			code: "<p style={`color: ${on ? '#fff' : 'var(--x)'}; fill: ${on ? 'red' : ''}`}>{x}</p>",
			errors: [colour('literal', '#fff', 1, 27), colour('literal', 'red', 1, 62)]
		},
		{
			filename,
			code: "<p class={`p-2 ${on ? 'bg-red-500' : 'bg-muted'} text-white`}>{x}</p>",
			errors: [colour('palette', 'bg-red-500', 1, 24), colour('palette', 'text-white', 1, 50)]
		},
		{
			filename,
			code: '<p class="[--chart-1:#fff] [--shadowColor:#000] [--chart:red]">{x}</p>',
			errors: [
				colour('literal', '[--chart-1:#fff]', 1, 11),
				colour('literal', '[--shadowColor:#000]', 1, 28),
				colour('literal', '[--chart:red]', 1, 49)
			]
		},
		{
			filename,
			code: '<p class="bg-linear-[to_right,red,blue] bg-(--x,#fff)">{x}</p>',
			errors: [
				colour('literal', 'bg-linear-[to_right,red,blue]', 1, 11),
				colour('literal', 'bg-(--x,#fff)', 1, 41)
			]
		},
		{
			filename,
			code: '<p class="[color:#fff]/50 bg-[image:linear-gradient(red,blue)]">{x}</p>',
			errors: [
				colour('literal', '[color:#fff]/50', 1, 11),
				colour('literal', 'bg-[image:linear-gradient(red,blue)]', 1, 27)
			]
		},
		{
			filename,
			code: '<Icon color="#fff" stroke="red" />',
			errors: [colour('literal', '#fff', 1, 14)]
		},
		{ filename, code: '<path fill="#ff0000" />', errors: [colour('literal', '#ff0000', 1, 13)] },
		{
			filename,
			code: '<p style:background={`linear-gradient(${angle}deg, #fff, rgb(${red} 0 0))`}>{x}</p>',
			errors: [colour('literal', '#fff', 1, 52), colour('literal', 'rgb(', 1, 58)]
		},
		{
			filename,
			code: '<p style:color="rgb(calc(1 * 2) 0 0) red">{x}</p>',
			errors: [colour('literal', 'rgb(calc(1 * 2) 0 0)', 1, 17), colour('literal', 'red', 1, 38)]
		},
		{
			filename,
			code: '<meta name="theme-color" content="#000000" />',
			errors: [colour('literal', '#000000', 1, 35)]
		},
		{
			filename,
			code: '<Slider --track-colour="#f00" --thumb={\'red\'} />',
			errors: [colour('literal', '#f00', 1, 25), colour('literal', 'red', 1, 41)]
		},
		{ filename, code: '<circle stroke="black" />', errors: [colour('literal', 'black', 1, 17)] },
		{
			filename,
			code: "<stop stop-color={'hsl(0 0% 0%)'} />",
			errors: [colour('literal', 'hsl(0 0% 0%)', 1, 20)]
		},
		{
			filename,
			code: '<p class="p-2 bg-[#fff]">{x}</p>',
			errors: [colour('literal', 'bg-[#fff]', 1, 15)]
		},
		{
			filename,
			code: '<p class="text-[red] font-[color:tomato] animate-[spin_1s_#fff]">{x}</p>',
			errors: [
				colour('literal', 'text-[red]', 1, 11),
				colour('literal', 'font-[color:tomato]', 1, 22),
				colour('literal', 'animate-[spin_1s_#fff]', 1, 42)
			]
		},
		{
			filename,
			code: '<p class="text-[rgb(0_0_0)] [color:red] shadow-[0_0_2px_oklch(0.5_0.1_20)]">{x}</p>',
			errors: [
				colour('literal', 'text-[rgb(0_0_0)]', 1, 11),
				colour('literal', '[color:red]', 1, 29),
				colour('literal', 'shadow-[0_0_2px_oklch(0.5_0.1_20)]', 1, 41)
			]
		},
		{
			filename,
			code: '<p class="bg-red-500 hover:text-white md:border-slate-200/50 !fill-blue-950">{x}</p>',
			errors: [
				colour('palette', 'bg-red-500', 1, 11),
				colour('palette', 'hover:text-white', 1, 22),
				colour('palette', 'md:border-slate-200/50', 1, 39),
				colour('palette', '!fill-blue-950', 1, 62)
			]
		},
		{
			filename,
			code: "<p class={['p-2', on ? 'bg-green-500' : 'bg-muted', { 'text-black': dark }]}>{x}</p>",
			errors: [colour('palette', 'bg-green-500', 1, 25), colour('palette', 'text-black', 1, 56)]
		},
		{
			filename,
			code: '<p class:bg-sky-400={on}>{x}</p>',
			errors: [colour('palette', 'bg-sky-400', 1, 10)]
		},
		{
			filename,
			code: "<script lang=\"ts\">\n\tconst classes = cn('p-2', on && 'ring-rose-300');\n</script>",
			errors: [colour('palette', 'ring-rose-300', 2, 35)]
		}
	]
});

scriptTester.run('no-hardcoded-colour in scripts', rule, {
	valid: [{ code: "const classes = cn('bg-primary', 'text-fg'); const colour = '#fff';" }],
	invalid: [
		{
			code: "const classes = clsx('bg-[#123456]', { 'text-zinc-500': quiet });",
			errors: [colour('literal', 'bg-[#123456]', 1, 23), colour('palette', 'text-zinc-500', 1, 41)]
		}
	]
});
