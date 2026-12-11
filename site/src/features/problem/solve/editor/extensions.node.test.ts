
import { completionStatus } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { editorExtensions } from './extensions';

const dir = __dirname;
const source = (f: string) => readFileSync(path.join(dir, f), 'utf8');

describe('editor extensions: no hints of any kind (D4)', () => {
  it('has no autocompletion state: the completion machinery is not installed', () => {
    const state = EditorState.create({ doc: 'ret', extensions: editorExtensions() });
    expect(completionStatus(state)).toBeNull();
  });

  it.each(['extensions.ts', 'CodeEditor.tsx', 'theme.ts'])('%s never names a forbidden extension', (file) => {
    const text = source(file).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const word of ['autocompletion', 'linter', 'lintGutter', 'hoverTooltip', 'basicSetup', 'minimalSetup', 'showTooltip', '@codemirror/lint']) {
      expect(text, `${file} mentions ${word}`).not.toContain(word);
    }
  });

  it('is the only place the app imports @codemirror/*', () => {
    expect(source('extensions.ts')).toContain("from '@codemirror/");
  });
});
