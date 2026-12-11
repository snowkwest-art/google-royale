const MAX = 80;
const HEADER = /^export\s+(default\s+)?(async\s+)?(function\b|class\b)/;

// `*` alone, `* text` or `*/`: never `*[Symbol.iterator]() {` or `*gen() {}`, which are generator methods.
const COMMENT_STAR = /^\*(\s|\/|$)/;

const cut = (line: string) => (line.length > MAX ? `${line.slice(0, MAX)}…` : line);

// One line that tells solutions apart: the first line that is not blank, not a comment (line, block or its
// continuation) and not the `export function` / `export class` header. Falls back to the first non-blank line.
export function solutionPreview(code: string): string {
  const lines = code.split('\n').map((l) => l.trim());
  let inBlock = false;
  for (const line of lines) {
    if (inBlock) {
      if (line.includes('*/')) inBlock = false;
      continue;
    }
    if (line === '' || line.startsWith('//') || HEADER.test(line)) continue;
    if (line.startsWith('/*')) {
      inBlock = !line.includes('*/');
      continue;
    }
    if (COMMENT_STAR.test(line)) continue; // a stray block-comment line; `*gen() {}` is code
    return cut(line);
  }
  return cut(lines.find((l) => l !== '') ?? '');
}
