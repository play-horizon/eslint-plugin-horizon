/**
 * Stand-ins for a project's translated messages and class list function, for the fixtures.
 *
 * @module
 */

/** The fixtures' messages. */
export const m = {
	title: (): string => 'Title'
};

/** Joins class lists. */
export function cn(...classes: string[]): string {
	return classes.join(' ');
}
