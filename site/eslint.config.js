// Layer rules from specs/architect-architecture.md §3, enforced in CI.
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import importX, { createNodeResolver } from 'eslint-plugin-import-x';
import { readdirSync } from 'node:fs';

/** Runtime content modules. content/types.ts is types only and may be imported from any layer. */
const CONTENT_RUNTIME = ['./src/content/index.ts', './src/content/hooks.ts', './src/content/loaders.ts', './src/content/sd.ts'];
/** TASK-005: the system design index stays out of the initial bundle; only its section and settings import it. */
const SD_IMPORTERS = new Set(['system-design', 'settings']);
const NOT_SD_IMPORTERS = [
  './src/app',
  './src/content/index.ts', './src/content/hooks.ts', './src/content/loaders.ts',
  ...readdirSync(new URL('./src/features', import.meta.url)).filter((f) => !SD_IMPORTERS.has(f)).map((f) => `./src/features/${f}`),
];
const zone = (target, from, message) => ({ target, from, message });

export default tseslint.config(
  { ignores: ['dist', 'playwright-report', 'test-results', '.lighthouseci'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'import-x': importX },
    settings: { 'import-x/resolver-next': [createNodeResolver({ extensions: ['.ts', '.tsx', '.js', '.mjs'] })] },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'import-x/no-restricted-paths': ['error', {
        zones: [
          zone('./src/ui', ['./src/features', './src/progress', './src/app', ...CONTENT_RUNTIME], 'ui/ gets data through props'),
          zone('./src/domain', ['./src/features', './src/ui', './src/progress', './src/app', ...CONTENT_RUNTIME], 'domain/ is pure'),
          zone(['./src/progress', './src/content'], ['./src/features', './src/ui', './src/app'], 'state and data layers do not import UI'),
          zone('./src/features', './src/app', 'features do not import the app shell'),
          zone('./src', './build', 'build/ is Node-only; the app gets content through virtual modules'),
          zone(NOT_SD_IMPORTERS, './src/content/sd.ts', 'system design is its own scope: only features/system-design and settings import content/sd.ts'),
        ],
      }],
      'no-restricted-syntax': ['error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Only ui/Html.tsx may inject HTML (ADR-008)' },
        { selector: "MemberExpression[object.name='localStorage']", message: 'Only progress/store.ts touches localStorage (ADR-004)' },
        { selector: "MemberExpression[property.name='localStorage']", message: 'Only progress/store.ts touches localStorage (ADR-004)' },
      ],
    },
  },
  { files: ['src/ui/Html.tsx', 'src/progress/store.ts'], rules: { 'no-restricted-syntax': 'off' } },
  { files: ['src/test/**', 'src/**/*.test.{ts,tsx}'], rules: { 'no-restricted-syntax': 'off', 'import-x/no-restricted-paths': 'off' } },
);
