/**
 * The ESLint configuration of the plugin's own code: ESLint's recommended rules, typescript-eslint's
 * strict, type-checked rule sets, and every rule Prettier already owns turned off.
 *
 * @module
 */

import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
	{ ignores: ['dist/'] },
	js.configs.recommended,
	tseslint.configs.strictTypeChecked,
	tseslint.configs.stylisticTypeChecked,
	prettier,
	{
		languageOptions: {
			parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }
		}
	}
);
