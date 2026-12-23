# eslint-plugin-horizon

[![npm](https://img.shields.io/npm/v/eslint-plugin-horizon.svg)](https://www.npmjs.com/package/eslint-plugin-horizon)
[![CI](https://github.com/play-horizon/eslint-plugin-horizon/actions/workflows/ci.yml/badge.svg)](https://github.com/play-horizon/eslint-plugin-horizon/actions/workflows/ci.yml)

ESLint rules for Svelte 5 projects that translate their interface and take their colours from a
design system: no text and no colour is written out in a component, a script or a stylesheet.

| Rule                                                                | Files              | Rejects                                                                                     |
| ------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------- |
| [`horizon/no-literal-text`](#no-literal-text)                       | `.svelte`          | Interface text written as a literal, in markup, in an attribute or as a text prop's default |
| [`horizon/no-hardcoded-colour`](#no-hardcoded-colour)               | `.svelte`, scripts | A colour literal, and a class of Tailwind's default palette                                 |
| [`horizon/no-hardcoded-colour-in-css`](#no-hardcoded-colour-in-css) | `.css`             | The same in a stylesheet                                                                    |

## Install

```sh
pnpm add --save-dev eslint-plugin-horizon
```

It needs ESLint 10, and works on what these read: `eslint-plugin-svelte` 3 (`.svelte` files, parsed
by `svelte-eslint-parser`), typescript-eslint 8 (TypeScript) and `@eslint/css` 2 (`.css` files).
Install the ones your files need.

## Use

Register the plugin as `horizon` in `eslint.config.js`, and turn on the rules you want for the files
they are for:

```js
import css from '@eslint/css';
import horizon from 'eslint-plugin-horizon';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
	// Without `files`, its rules run on stylesheets too, where they fail.
	{
		files: ['**/*.svelte', '**/*.svelte.js', '**/*.svelte.ts'],
		extends: [svelte.configs.recommended]
	},
	{
		files: ['**/*.svelte'],
		languageOptions: { parserOptions: { parser: tseslint.parser } },
		plugins: { horizon },
		rules: { 'horizon/no-literal-text': ['error', { textSource: 'the messages of src/messages' }] }
	},
	{ files: ['**/*.ts'], languageOptions: { parser: tseslint.parser } },
	{
		files: ['**/*.svelte', '**/*.ts'],
		plugins: { horizon },
		rules: { 'horizon/no-hardcoded-colour': 'error' }
	},
	{
		files: ['**/*.css'],
		plugins: { css, horizon },
		language: 'css/css',
		// Tailwind's at-rules (`@theme`, `@apply`) aren't standard CSS.
		languageOptions: { tolerant: true },
		rules: { 'horizon/no-hardcoded-colour-in-css': 'error' }
	}
);
```

A line that must break a rule says why:
`<!-- eslint-disable-next-line horizon/no-literal-text -- a product's name -->`.

## no-literal-text

**Interface text** is text with a letter of any script (`\p{L}`): punctuation, digits, symbols and
whitespace (`—`, `·`, `42`, `×`) are accepted. The rule reports it:

- in markup, and in the string literals of its `{…}` expressions; in an `{@html …}`, between its tags,
  character references (`&nbsp;`) aside; never in a `<style>` or a `<script>`;
- in the literal value, static or in `{…}`, of an attribute that holds interface text;
- in the default a component gives a prop of its own that holds interface text:
  `let { closeLabel = 'Close' } = $props()`, `$bindable('Untitled')`, and those of the texts taken out
  of it, `let { labels: { close = 'Close' } } = $props()`.

```svelte
<script>
	import { m } from './messages';

	let { closeLabel = 'Close' } = $props(); // ✗
	let { size = 'md' } = $props(); // ✓
</script>

<h1>Welcome</h1>                               <!-- ✗ -->
<p>{online ? 'Online' : m.offline()}</p>       <!-- ✗ 'Online' -->
<input placeholder="Search" />                 <!-- ✗ -->
<p title={m.close()}>{count} · {total}</p>     <!-- ✓ -->
```

The attributes that hold interface text are:

- the HTML and ARIA ones a user reads or hears: `alt`, `title`, `placeholder`, `aria-label`,
  `aria-description`, `aria-roledescription`, `aria-placeholder`, `aria-valuetext`,
  `aria-braillelabel`, `aria-brailleroledescription`, the `value` of a button `<input>`, and the
  `content` of a `<meta>` that holds text (the page's description and application names, and the
  titles, descriptions, site name and image texts of `og:` and `twitter:`);
- the props by which components take their texts: `label`, `labels`, `text`, `title`, `subtitle`,
  `description`, `heading`, `hint`, `body`, `message`, `prompt`, `caption`, `tooltip`, `placeholder`,
  `translations`, and any camel-case prop ending in `Label`, `Labels`, `Text`, `Title`,
  `Description`, `Placeholder`, `Message`, `Hint`, `Heading`, `Caption`, `Tooltip`, `Prompt` or
  `Translations` (`closeLabel`, `emptyText`).

Expressions are read through conditionals, `&&`, `||`, `??`, concatenations (`+`), template literals
and their expressions, arrays, objects and type assertions, never into a call or a variable, whose
value isn't written there. An escape sequence (`'\n'`, `'\u00a0'`) counts as what it stands for.

### Options

`{ textSource: string }`: where a text belongs in your project, which the message names after "take
it from". It is `'a translated message'` by default; a component library that takes its texts from
the app sets `'a prop'`.

## no-hardcoded-colour

A **colour literal** is a hex colour (`#fff`; 3, 4, 6 or 8 digits), a colour function (`rgb()`,
`rgba()`, `hsl()`, `hsla()`, `hwb()`, `lab()`, `lch()`, `oklab()`, `oklch()`, `color()`,
`device-cmyk()`), or, where the value is a colour's (a property whose name says so, the shorthands and
images that take one, SVG paints, the arbitrary values of Tailwind's colour utilities and those hinted
`color:` or `image:`), a named, system or deprecated system colour (`red`, `Canvas`, `WindowText`). A custom
property can hold anything, so only the named colours are literals there, not the system ones
(`--transition: background 0.2s`). The rule reports it in:

- a component's `<style>` block, a `style` attribute and a `style:` directive;
- a custom property given to a component (`--track-colour="…"`);
- an SVG paint attribute (`fill`, `stroke`, `stop-color`, `flood-color`, `lighting-color`, `color`); on
  a component, where `color="green"` can name a variant, only a hex colour or a function;
- `<meta name="theme-color">`;
- a Tailwind arbitrary value (`bg-[#fff]`, `[color:red]`, `bg-(--x,#fff)`).

A **class of Tailwind's default palette** is a colour utility with a colour and shade of Tailwind
4.2's palette (`bg-red-500`, `text-slate-950`) or `black` or `white`, whatever its variants
(`hover:`, `md:`), its important mark or its opacity (`/50`). The rule reports it in a `class`
attribute, a `class:` directive, an `@apply` of a `<style>` block and the arguments of `cn()` and
`clsx()`, in markup and in scripts.

```svelte
<p class="bg-red-500 text-fg">…</p>            <!-- ✗ bg-red-500 -->
<p style="color: #fff">…</p>                   <!-- ✗ -->
<path fill="currentColor" />                   <!-- ✓ -->
<p style:color="var(--danger)">…</p>           <!-- ✓ -->
```

A variable (`var(--primary)`), a class of your own colours (`bg-primary`), `transparent`,
`currentColor` and the CSS-wide keywords (`inherit`, `initial`, `unset`, `revert`, `revert-layer`)
are accepted. So is a colour made from another: a relative one (`oklch(from var(--primary) l c h /
50%)`), or one whose channels are a single variable (`hsl(var(--primary) / 50%)`,
`color(display-p3 var(--primary))`). `url()` and strings
are never colours; `var()`, `color-mix()`, `light-dark()` and the other functions are read through to
their arguments, so the fallback of `var(--x, blue)` and the origin of `rgb(from #fff r g b)` are
reported.

## no-hardcoded-colour-in-css

The same two, in a stylesheet: a colour literal in a declaration, a custom property's included, and
a hardcoded colour in the classes of an `@apply`. A declaration that a condition tests
(`@supports (color: oklch(0 0 0))`) is accepted. The stylesheet that defines your design system's
own colours is the place for literals: leave it out of the rule's `files`.

## How it is made

- `src/index.ts` is the plugin.
- `src/literal-text/` is the text rule: `rule.ts`, which attributes and props hold interface text
  (`user-facing.ts`), the defaults of a component's props (`prop-defaults.ts`) and the text of the
  HTML an `{@html …}` holds (`html-text.ts`).
- `src/colour/` holds the colour rules (`rule.ts` for components and scripts, `css-rule.ts` for
  stylesheets) and what they share: the colour literals of a CSS value (`values.ts`, and
  `keywords.ts`, the colour keywords of css-tree's syntax data) and of a declaration list
  (`declarations.ts`), the hardcoded colours of a class list (`classes.ts`), the comments of CSS
  (`comments.ts`) and the messages (`messages.ts`).
- `src/string-pieces.ts` gives the literal text an expression can produce, `src/static-attribute.ts`
  the static value of a sibling attribute, and `src/syntax.ts` the node shapes the rules read.

`@eslint/css-tree`, the CSS parser of `@eslint/css`, is the only dependency.
[CONTRIBUTING.md](CONTRIBUTING.md) says how to build and test it, and how it is released.

## Licence

[MIT](LICENSE).
