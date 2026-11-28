import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

/** Storage and tracking surfaces that must never hold applicant data. */
const STORAGE_GLOBALS = [
  { name: 'localStorage', message: 'Applicant data must not be persisted (FR-12).' },
  { name: 'sessionStorage', message: 'Applicant data must not be persisted (FR-12).' },
  { name: 'indexedDB', message: 'Applicant data must not be persisted (FR-12).' },
];

const NO_INNER_HTML = {
  selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  message: 'Render rule text as text. dangerouslySetInnerHTML is forbidden.',
};

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'src/validation/generated/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-console': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-globals': ['error', ...STORAGE_GLOBALS],
      'no-restricted-syntax': ['error', NO_INNER_HTML],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.tsx'],
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
    },
  },
  {
    // The pure domain: no React, DOM, network, clock, randomness or console.
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/domain must stay framework-free.' },
            { name: 'react-dom', message: 'src/domain must stay framework-free.' },
          ],
          patterns: [
            { group: ['**/ui', '**/ui/**'], message: 'src/domain must not import UI code.' },
            { group: ['**/lib/logger', '**/lib/clock'], message: 'Inject side effects instead.' },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...STORAGE_GLOBALS,
        { name: 'fetch', message: 'src/domain is pure: no network.' },
        { name: 'Date', message: 'src/domain is pure: inject a clock via ctx.now.' },
        { name: 'console', message: 'src/domain is pure: no console.' },
        { name: 'window', message: 'src/domain is pure: no DOM.' },
        { name: 'document', message: 'src/domain is pure: no DOM.' },
        { name: 'crypto', message: 'src/domain is pure: inject the evaluationId.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'src/domain is deterministic.' },
      ],
    },
  },
  {
    // The single module allowed to write to the console.
    files: ['src/lib/logger.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    // Tests build deliberately malformed configs.
    files: ['tests/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    // CLI scripts report to the terminal.
    files: ['scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
);
