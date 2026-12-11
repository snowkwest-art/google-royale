
// The closed list of editor extensions (D4: no hints). Not basicSetup/minimalSetup: they bring autocompletion and lint.
// closeBrackets lives in @codemirror/autocomplete but is an edit, not a hint; only that one export is used.
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { bracketMatching, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { search, searchKeymap } from '@codemirror/search';
import type { Extension } from '@codemirror/state';
import { drawSelection, highlightActiveLine, keymap, lineNumbers } from '@codemirror/view';
import { gprepHighlight, gprepTheme } from './theme';

export function editorExtensions(extra: Extension[] = []): Extension[] {
  return [
    lineNumbers(),
    highlightActiveLine(),
    drawSelection(),
    history(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    syntaxHighlighting(gprepHighlight),
    javascript(),
    search({ top: true }),
    keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...searchKeymap, ...historyKeymap, indentWithTab]),
    gprepTheme,
    ...extra,
  ];
}
