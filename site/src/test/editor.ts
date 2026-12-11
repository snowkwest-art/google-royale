import { EditorView } from '@codemirror/view';

export function editorView(): EditorView {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom && EditorView.findFromDOM(dom);
  if (!view) throw new Error('no CodeMirror editor on the page');
  return view;
}
export const editorText = () => editorView().state.doc.toString();
/** Replace the whole document the way typing would (a user event, so onChange fires). */
export function typeInEditor(text: string) {
  const view = editorView();
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, userEvent: 'input.type' });
}
