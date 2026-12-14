// Layer rules from specs/architect-architecture.md §3, enforced in CI.
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import importX, { createNodeResolver } from 'eslint-plugin-import-x';
import { readdirSync } from 'node:fs';

/** Runtime content modules. content/types.ts is types only and may be imported from any layer. */
const CONTENT_RUNTIME = ['./src/content/index.ts', './src/content/hooks.ts', './src/content/loaders.ts', './src/content/sd.ts', './src/content/base.ts'];
/** TASK-006: the system design index stays out of the initial bundle; only its section and settings import it. */
const SD_IMPORTERS = new Set(['system-design', 'settings']);
const NOT_SD_IMPORTERS = [
  './src/app',
  './src/content/index.ts', './src/content/hooks.ts', './src/content/loaders.ts',
  ...readdirSync(new URL('./src/features', import.meta.url)).filter((f) => !SD_IMPORTERS.has(f)).map((f) => `./src/features/${f}`),
];
/** «База» is its own scope too: only its section imports content/base.ts. */
const NOT_BASE_IMPORTERS = [
  './src/app',
  './src/content/index.ts', './src/content/hooks.ts', './src/content/loaders.ts', './src/content/sd.ts',
  ...readdirSync(new URL('./src/features', import.meta.url)).filter((f) => f !== 'base').map((f) => `./src/features/${f}`),
];
const zone = (target, from, message) => ({ target, from, message });

const FEATURES = ['base', 'checkpoints', 'patterns', 'problem', 'problems', 'roadmap', 'settings', 'today', 'week'];
// §3: features do not import each other. The rule was only on paper until TASK-005.
// roadmap/routeModel.ts is the one shared model (Today and Patterns read it); moving it is the owner's call.
const featureZones = FEATURES.map((f) => ({
  target: `./src/features/${f}`,
  from: FEATURES.filter((o) => o !== f).map((o) => `./src/features/${o}`),
  except: ['./routeModel.ts'],
  message: 'features do not import each other: share through ui/, domain/ or progress/ (§3)',
}));

const TOOLS = {
  group: ['**/tools/**'],
  message: 'tools/ is Node tooling; only features/problem/solve/runner/ imports runner.js and testgen.js (ADR-011)',
};
const CODEMIRROR = {
  group: ['@codemirror/*', '@lezer/*'],
  message: 'CodeMirror is imported only in features/problem/solve/editor/: one closed list of extensions, no hints (D4)',
};
const NOT_TESTS = ['src/**/*.test.{ts,tsx}', 'src/test/**'];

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
    // no-implied-eval only sees a string passed to setTimeout when the timers are known globals.
    languageOptions: { globals: { window: 'readonly', globalThis: 'readonly', setTimeout: 'readonly', setInterval: 'readonly' } },
    settings: { 'import-x/resolver-next': [createNodeResolver({ extensions: ['.ts', '.tsx', '.js', '.mjs'] })] },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // The user's code runs in a worker through a module import; the site itself never evaluates strings.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'import-x/no-restricted-paths': ['error', {
        zones: [
          zone('./src/ui', ['./src/features', './src/progress', './src/app', ...CONTENT_RUNTIME], 'ui/ gets data through props'),
          zone('./src/domain', ['./src/features', './src/ui', './src/progress', './src/app', ...CONTENT_RUNTIME], 'domain/ is pure'),
          zone(['./src/progress', './src/content'], ['./src/features', './src/ui', './src/app'], 'state and data layers do not import UI'),
          zone('./src/features', './src/app', 'features do not import the app shell'),
          zone('./src', './build', 'build/ is Node-only; the app gets content through virtual modules'),
          zone(NOT_SD_IMPORTERS, './src/content/sd.ts', 'system design is its own scope: only features/system-design and settings import content/sd.ts'),
          zone(NOT_BASE_IMPORTERS, './src/content/base.ts', '«База» is its own scope: only features/base imports content/base.ts'),
          ...featureZones,
          // The reading page must not pull the solve mode (and CodeMirror) into its chunk: the route is the only way in.
          zone(
            [
              './src/features/problem/ProblemPage.tsx', './src/features/problem/OutcomePanel.tsx', './src/features/problem/Reveal.tsx',
              './src/features/problem/crumbs.ts', './src/features/problem/submitLine.ts',
            ],
            './src/features/problem/solve',
            'the reading page reaches the solve mode only through the route (otherwise CodeMirror lands in its chunk)',
          ),
        ],
      }],
      'no-restricted-syntax': ['error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Only ui/Html.tsx may inject HTML (ADR-008)' },
        { selector: "MemberExpression[object.name='localStorage']", message: 'Only progress/storage.ts touches localStorage (ADR-004, ADR-012)' },
        { selector: "MemberExpression[property.name='localStorage']", message: 'Only progress/storage.ts touches localStorage (ADR-004, ADR-012)' },
      ],
    },
  },
  { files: ['src/ui/Html.tsx', 'src/progress/storage.ts'], rules: { 'no-restricted-syntax': 'off' } },
  // tools/ and @codemirror are fenced into one folder each. Later blocks override earlier ones for the same files.
  { files: ['src/**/*.{ts,tsx}'], ignores: NOT_TESTS, rules: { 'no-restricted-imports': ['error', { patterns: [TOOLS, CODEMIRROR] }] } },
  { files: ['src/features/problem/solve/runner/**/*.{ts,tsx}'], ignores: NOT_TESTS, rules: { 'no-restricted-imports': ['error', { patterns: [CODEMIRROR] }] } },
  { files: ['src/features/problem/solve/editor/**/*.{ts,tsx}'], ignores: NOT_TESTS, rules: { 'no-restricted-imports': ['error', { patterns: [TOOLS] }] } },
  { files: ['src/test/**', 'src/**/*.test.{ts,tsx}'], rules: { 'no-restricted-syntax': 'off', 'import-x/no-restricted-paths': 'off' } },
);
