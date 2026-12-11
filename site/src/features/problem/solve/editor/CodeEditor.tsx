import { Annotation, Compartment, Prec } from '@codemirror/state';
import { Decoration, EditorView, keymap } from '@codemirror/view';
import { useEffect, useEffectEvent, useRef } from 'react';
import { editorExtensions } from './extensions';

export interface CodeEditorProps {
  value: string;
  onChange(text: string): void;
  /** Esc: hand the focus back to the page (otherwise Tab is trapped for indentation, WCAG 2.1.2). */
  onEscape(): void;
  ariaLabel: string;
  /** 1-based line of the last compile error, painted as a run result (not a lint mark). */
  errorLine?: number | null;
}

/** Changes that come from the `value` prop must not be reported back as edits. */
const external = Annotation.define<boolean>();
const errorLineSlot = new Compartment();

const errorLineExtension = (line: number | null | undefined) =>
  EditorView.decorations.of((view) => {
    if (!line || line < 1 || line > view.state.doc.lines) return Decoration.none;
    return Decoration.set([Decoration.line({ class: 'cm-run-error-line' }).range(view.state.doc.line(line).from)]);
  });

export default function CodeEditor({ value, onChange, onEscape, ariaLabel, errorLine }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const change = useEffectEvent(onChange);
  const escape = useEffectEvent(onEscape);

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      doc: value,
      extensions: editorExtensions([
        // Run and Submit are handled by the page (Ctrl/Cmd + ' and Ctrl/Cmd + Enter, see useSolveHotkeys);
        // here Mod-Enter is only claimed so that the default "insert blank line" does not fire.
        Prec.highest(keymap.of([
          { key: 'Mod-Enter', run: () => true },
          { key: "Mod-'", run: () => true },
          { key: 'Escape', run: () => { escape(); return true; } },
        ])),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        errorLineSlot.of(errorLineExtension(errorLine)),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !u.transactions.some((t) => t.annotation(external))) change(u.state.doc.toString());
        }),
      ]),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The editor is created once; later props are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value }, annotations: external.of(true) });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: errorLineSlot.reconfigure(errorLineExtension(errorLine)) });
  }, [errorLine]);

  return <div ref={host} className="code-editor" />;
}
