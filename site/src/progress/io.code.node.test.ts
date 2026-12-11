import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { setDraft } from './codeActions';
import { emptyCode } from './codeSchema';
import { exportProgress } from './io';
import { emptyProgress } from './schema';

const CONTENT = path.resolve(__dirname, '../../../content');
const starters = ['problems', 'ladder'].flatMap((folder) =>
  readdirSync(path.join(CONTENT, folder))
    .filter((d) => existsSync(path.join(CONTENT, folder, d, 'starter.js')))
    .map((d) => ({ id: d, text: readFileSync(path.join(CONTENT, folder, d, 'starter.js'), 'utf8') })),
);

describe('export never contains a starter.js (D5)', () => {
  it('holds for every starter of the repository', () => {
    const NOW = new Date('2027-01-12T08:00:00.000Z');
    const code = emptyCode(NOW);
    for (const [i, s] of starters.entries()) {
      // The user wrote their own code; the starter is not copied anywhere by the exporter.
      code.problems[`p${i}`] = { draft: `export const mine${i} = ${i};`, draftAt: NOW.toISOString(), starterHash: 'h', solutions: [], custom: [] };
      expect(s.text.trim().length).toBeGreaterThan(20);
    }
    const json = exportProgress(emptyProgress(NOW), NOW, code).json;
    for (const s of starters) expect(json).not.toContain(s.text.trim());
    const keys = new Set(Object.values(JSON.parse(json).code.problems).flatMap((r) => Object.keys(r as object)));
    expect([...keys].sort()).toEqual(['custom', 'draft', 'draftAt', 'solutions', 'starterHash']);
  });

  it('holds after an edit that returned the text to the starter', () => {
    const NOW = new Date('2027-01-12T08:00:00.000Z');
    let code = emptyCode(NOW);
    for (const [i, s] of starters.entries()) {
      code = setDraft(code, `p${i}`, `${s.text}!`, 'h', NOW, s.text);
      code = setDraft(code, `p${i}`, s.text, 'h', NOW, s.text);
    }
    const json = exportProgress(emptyProgress(NOW), NOW, code).json;
    expect(JSON.parse(json).code).toBeUndefined();
    for (const s of starters) expect(json).not.toContain(s.text.trim());
  });
});
