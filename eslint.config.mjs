import eslint from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const typescriptFiles = ['**/*.{ts,tsx}'];

export default [
  {
    ignores: ['.output/**', '.wxt/**', 'dist/**', 'node_modules/**', 'zip/**'],
  },
  {
    ...eslint.configs.recommended,
    files: ['**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'no-console': 'warn',
    },
  },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: typescriptFiles,
  })),
  {
    files: typescriptFiles,
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'no-console': 'warn',
    },
  },
  {
    ...reactHooks.configs.flat.recommended,
    files: ['**/*.tsx'],
  },
  {
    files: ['src/content/components/Gift/Controller.tsx'],
    rules: {
      // This content-script component intentionally decorates Steam-owned DOM nodes.
      'react-hooks/immutability': 'off',
    },
  },
];
