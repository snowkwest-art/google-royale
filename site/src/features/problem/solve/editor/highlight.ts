import { javascript } from '@codemirror/lang-javascript';
import { highlightCode, tagHighlighter, tags } from '@lezer/highlight';

export interface Segment { text: string; cls: string }

// The same tag groups as the editor's theme (editor/theme.ts); the classes are coloured by the --hl-* variables.
const highlighter = tagHighlighter([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword, tags.operatorKeyword], class: 'hl-keyword' },
  { tag: [tags.string, tags.regexp, tags.special(tags.string)], class: 'hl-string' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], class: 'hl-number' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], class: 'hl-comment' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName), tags.className], class: 'hl-title' },
  { tag: [tags.propertyName, tags.function(tags.propertyName)], class: 'hl-attr' },
]);

// Built once: a language object (and its parser) is not cheap to create.
const parser = javascript().language.parser;

/** Highlights code with the editor's own parser, so a read-only view looks like the editor. Lives in the solve chunk. */
export function highlight(code: string): Segment[] {
  const out: Segment[] = [];
  const tree = parser.parse(code);
  highlightCode(
    code,
    tree,
    highlighter,
    (text, cls) => out.push({ text, cls }),
    () => out.push({ text: '\n', cls: '' }),
  );
  return out;
}
