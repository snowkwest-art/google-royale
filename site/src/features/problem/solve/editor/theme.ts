import { HighlightStyle } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

// The editor reads the site's CSS variables (tokens.css), so both themes work with no extra code.
// style-src allows 'unsafe-inline' (index.html CSP), which is what CodeMirror's injected <style> needs.
export const gprepTheme = EditorView.theme({
  '&': { height: '100%', color: 'var(--ink)', backgroundColor: 'var(--paper-raised)', fontSize: '13.5px' },
  '&.cm-focused': { outline: '2px solid var(--pen)', outlineOffset: '-2px' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.55' },
  '.cm-content': { caretColor: 'var(--ink)', padding: '8px 0' },
  '.cm-cursor': { borderLeftColor: 'var(--ink)' },
  '.cm-gutters': { backgroundColor: 'var(--paper-sunken)', color: 'var(--ink-3)', border: 'none', borderRight: '1px solid var(--rule)' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--paper-sunken) 55%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--paper-sunken)', color: 'var(--ink)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: 'var(--pen-wash)' },
  '.cm-matchingBracket': { backgroundColor: 'var(--marker)', color: 'var(--marker-ink)', outline: 'none' },
  '.cm-run-error-line': { backgroundColor: 'color-mix(in srgb, var(--st-unsolved) 14%, transparent)' },
  '.cm-panels': { backgroundColor: 'var(--paper-sunken)', color: 'var(--ink)', borderColor: 'var(--rule)' },
  '.cm-searchMatch': { backgroundColor: 'var(--marker)' },
});

export const gprepHighlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword, tags.operatorKeyword], color: 'var(--hl-keyword)' },
  { tag: [tags.string, tags.regexp, tags.special(tags.string)], color: 'var(--hl-string)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--hl-number)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--hl-comment)', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName), tags.className], color: 'var(--hl-title)', fontWeight: '600' },
  { tag: [tags.propertyName, tags.function(tags.propertyName)], color: 'var(--hl-attr)' },
]);
