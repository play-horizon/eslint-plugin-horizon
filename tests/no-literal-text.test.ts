/**
 * `horizon/no-literal-text` on hand-written Svelte components: literal text in markup, in `{…}`
 * in the attributes that hold interface text and in the defaults of the component's own text props
 * rejected, each error where it is written; messages, text without letters, other attributes and
 * defaults, tags, escape sequences and `<style>` accepted; where a text belongs named as the option
 * says; the same without TypeScript.
 *
 * @module
 */

import rule from '../src/literal-text/rule.ts';
import { javaScriptSvelteTester, svelteTester } from './rule-tester.ts';

const filename = 'Fixture.svelte';

function literal(text: string, line: number, column: number, textSource = 'a translated message') {
	return { messageId: 'literal', data: { text, textSource }, line, column };
}

/** A component whose script is `line`, on its second line. */
function script(line: string): string {
	return `<script lang="ts">\n${line}\n</script>`;
}

svelteTester.run('no-literal-text', rule, {
	valid: [
		{
			filename,
			code: `<script lang="ts">import { m } from './messages';</script>\n<p>{m.common_save()}</p>`
		},
		{ filename, code: '<p title={m.common_close()} aria-label={label}>{count} · {total}</p>' },
		{ filename, code: '<span>— / 42 ×&nbsp;%</span>' },
		{ filename, code: '<input type="text" value="draft" />' },
		{ filename, code: '<a href="/fruits" class="link" data-kind="fruit">{name}</a>' },
		{ filename, code: '<Button label={m.common_save()} closeLabel={labels.close} />' },
		{ filename, code: "<p>{format('Text')}</p>" },
		{ filename, code: '<meta name="viewport" content="width=device-width, initial-scale=1" />' },
		{
			filename,
			code: '<meta name="robots" content="noindex" /><meta property="og:type" content="website" />'
		},
		{ filename, code: "<p>{count > 1 ? plural : single}{kind === 'fruit' ? icon : ''}</p>" },
		{ filename, code: '<style>p::before { content: "Ignored"; }</style>' },
		{
			filename,
			code: '<svelte:head><style>p { margin: 0 }</style><script>run()</script></svelte:head>'
		},
		// Escape sequences of whitespace and punctuation.
		{ filename, code: "<p title={a + '\\n' + b}>{'\\u00a0'}{`${a}\\u2014${b}`}</p>" },
		{ filename, code: script("let { title = '\\n' } = $props();") },
		// Tags, whole or cut by an expression.
		{ filename, code: '{@html \'<br>\'}{@html `<a href="${url}">${name}</a>`}' },
		{
			filename,
			code: '{@html `<a href="${url}" class="${on ? \'active\' : \'idle\'}">${name}</a>`}'
		},
		{ filename, code: '{@html `<style>:root { --size: ${size} }</style>`}' },
		{ filename, code: "{@html on ? '&check;' : '<b>&nbsp;&#215;</b>'}" },
		{
			filename,
			code: "{@html '<script type=\"application/ld+json\">if (a < b) ' + json + '</' + 'script>'}"
		},
		// Defaults that are no text, of props that hold none, and of what isn't a component's prop.
		{ filename, code: script("let { label = '', title = m.title(), hint }: Props = $props();") },
		{ filename, code: script("let { size = 'md', title: name = '—', ...rest } = $props();") },
		{ filename, code: script("let { label = 'Close' } = options;") },
		{ filename, code: script("let { [label]: name = 'Close' } = $props();") },
		{ filename, code: script('const { label, title: [first] } = $props(), props = $props();') },
		{ filename, code: script('let { title = $bindable() } = $props();') }
	],
	invalid: [
		{ filename, code: '<p>Save</p>', errors: [literal('Save', 1, 4)] },
		{
			filename,
			code: '<div>\n\t<h1>  Order now </h1>\n</div>',
			errors: [literal('Order now', 2, 8)]
		},
		{ filename, code: '<p>Prix : 5 €</p>', errors: [literal('Prix : 5 €', 1, 4)] },
		{ filename, code: '{#if ready}<span>Ready</span>{/if}', errors: [literal('Ready', 1, 18)] },
		{ filename, code: "<p>{'Literal'}</p>", errors: [literal('Literal', 1, 6)] },
		{
			filename,
			code: "<p>{online ? 'Online' : `Offline`}</p>",
			errors: [literal('Online', 1, 15), literal('Offline', 1, 26)]
		},
		{
			filename,
			code: "<p title={'Close ' + name}>{'Total: ' + count}</p>",
			errors: [literal('Close', 1, 12), literal('Total:', 1, 30)]
		},
		{ filename, code: '<img src="a.png" alt="A pear" />', errors: [literal('A pear', 1, 23)] },
		{ filename, code: '<input placeholder="Search" />', errors: [literal('Search', 1, 21)] },
		{
			filename,
			code: '<button title="Close {name}">{icon}</button>',
			errors: [literal('Close', 1, 16)]
		},
		{
			filename,
			code: "<button aria-label={'Close'}>{icon}</button>",
			errors: [literal('Close', 1, 22)]
		},
		{ filename, code: '<Dialog closeLabel="Close" />', errors: [literal('Close', 1, 21)] },
		{ filename, code: '<List emptyText="Nothing yet" />', errors: [literal('Nothing yet', 1, 18)] },
		{
			filename,
			code: "<ThemeSwitch labels={{ dark: 'Dark', light: m.light() }} />",
			errors: [literal('Dark', 1, 31)]
		},
		{
			filename,
			code: '<meta name="description" content="Grow fruit" />',
			errors: [literal('Grow fruit', 1, 35)]
		},
		{
			filename,
			code: '<meta property="og:title" content="Orchard" />',
			errors: [literal('Orchard', 1, 36)]
		},
		{ filename, code: '<input type="submit" value="Send" />', errors: [literal('Send', 1, 29)] },
		{
			filename,
			code: '{@html `<style>p {}</style><a class="${c}" title="T">Go ${name}</a>`}',
			errors: [literal('" title="T">Go', 1, 42)]
		},
		{ filename, code: "{@html 'Next >'}", errors: [literal('Next >', 1, 9)] },
		{ filename, code: "{@html '&copy; Orchard'}", errors: [literal('&copy; Orchard', 1, 9)] },
		{
			filename,
			code: "{@html '<style>@media (width < 600px) {}</style>' + '<p>Hello</p>'}",
			errors: [literal('<p>Hello</p>', 1, 54)]
		},
		{
			filename,
			code: "{@html '<script>if (a<b) c(\"</p>\")</' + 'script><p>Hello</p>'}",
			errors: [literal('script><p>Hello</p>', 1, 42)]
		},
		{ filename, code: "{@html '<b>Bold</b>'}", errors: [literal('<b>Bold</b>', 1, 9)] },
		{
			filename,
			code: "<p title={`${on ? 'On' : m.off()}`}>{`${n} ${n > 1 ? 'items' : `item`} left`}</p>",
			errors: [
				literal('On', 1, 20),
				literal('items', 1, 55),
				literal('item', 1, 65),
				literal('left', 1, 71)
			]
		},
		{ filename, code: "<p>{'\\u0041'}</p>", errors: [literal('\\u0041', 1, 6)] },
		{
			filename,
			code: script("let { closeLabel = 'Close', size = 'md' }: Props = $props();"),
			errors: [literal('Close', 2, 21)]
		},
		{
			filename,
			code: script("const { title: heading = 'Hi', 'aria-label': name = `Menu` } = $props();"),
			errors: [literal('Hi', 2, 27), literal('Menu', 2, 54)]
		},
		{
			filename,
			code: script("let { translations = { next: 'Next', page: m.page() } } = $props();"),
			errors: [literal('Next', 2, 31)]
		},
		{
			filename,
			code: script("let { title = $bindable('Untitled') } = $props();"),
			errors: [literal('Untitled', 2, 26)]
		},
		{
			filename,
			code: script("let { title = $bindable('Untitled') as string } = $props() as Props;"),
			errors: [literal('Untitled', 2, 26)]
		},
		{
			filename,
			code: script(
				"let { labels: { close = 'Close', page: { next = 'Next' } = {} } = {}, size: { md = 'M' } } = $props();"
			),
			errors: [literal('Close', 2, 26), literal('Next', 2, 50)]
		},
		{
			filename,
			code: '<p>Save</p>',
			options: [{ textSource: 'a prop' }],
			errors: [literal('Save', 1, 4, 'a prop')]
		}
	]
});

javaScriptSvelteTester.run('no-literal-text without TypeScript', rule, {
	valid: [{ filename, code: '<p title={m.close()}>{`${count} · ${total}`}</p>' }],
	invalid: [
		{
			filename,
			code: "<script>\nlet { title = 'Close' } = $props();\n</script>\n<p>{`${a} of ${b}`}</p>",
			errors: [literal('Close', 2, 16), literal('of', 4, 10)]
		},
		// Two lines, ending as on Windows: the text starts on the second.
		{
			filename,
			code: '<p title={`—\r\n—\r\n${n}Items`}>{x}</p>',
			errors: [literal('Items', 3, 5)]
		}
	]
});
