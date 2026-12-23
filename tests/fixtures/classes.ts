/**
 * A script that breaks the colour rule on purpose, for the plugin's test: a default-palette class
 * in a `cn()` class list.
 *
 * @module
 */

import { cn } from './messages.ts';

/** A class list with a default-palette class. */
export const card = cn('p-2', 'text-zinc-500');
