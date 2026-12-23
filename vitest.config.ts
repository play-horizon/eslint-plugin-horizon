/**
 * The tests' configuration (vitest): the rules' tests and the repository's scripts' tests.
 *
 * @module
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['tests/**/*.test.ts', 'scripts/**/*.test.ts'],
		// A case is a few milliseconds of work, but the first one of a file loads ESLint, TypeScript
		// and the parsers: seconds on a busy machine, past vitest's default 5 seconds.
		testTimeout: 60_000
	}
});
