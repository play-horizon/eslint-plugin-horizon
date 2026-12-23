<!--
@component
A page that breaks the rules on purpose, for the plugin's test: literal text, in markup and as a
prop's default, a default-palette class, a colour literal in a `style` attribute and in an
arbitrary value, and one in the `<style>` block.
-->
<script lang="ts">
	import { m } from './messages.ts';

	let { title = 'Welcome', count }: { title?: string; count: number } = $props();
</script>

<h1>Welcome</h1>
<p {title} class="p-2 bg-red-500 text-fg">{count}</p>
<p style="color: #fff" class="bg-[oklch(0.5_0.1_200)]">{m.title()}</p>

<style>
	p {
		border-color: tomato;
	}
</style>
