
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { editorText, editorView, typeInEditor } from '../../../../test/editor';
import CodeEditor from './CodeEditor';

const props = () => ({ onChange: vi.fn(), onEscape: vi.fn(), ariaLabel: 'Код решения' });

describe('CodeEditor', () => {
  it('shows the value in an accessible textbox', () => {
    render(<CodeEditor value="const a = 1;" {...props()} />);
    expect(screen.getByRole('textbox', { name: 'Код решения' })).toBeInTheDocument();
    expect(editorText()).toBe('const a = 1;');
  });

  it('reports edits made by the user', () => {
    const p = props();
    render(<CodeEditor value="a" {...p} />);
    typeInEditor('ab');
    expect(p.onChange).toHaveBeenCalledWith('ab');
  });

  it('follows a new value from outside without reporting it back (reset, undo)', () => {
    const p = props();
    const { rerender } = render(<CodeEditor value="one" {...p} />);
    rerender(<CodeEditor value="two" {...p} />);
    expect(editorText()).toBe('two');
    expect(p.onChange).not.toHaveBeenCalled();
  });

  it('keeps Ctrl+Enter from inserting a blank line (Submit owns that key)', () => {
    render(<CodeEditor value="x" {...props()} />);
    fireEvent.keyDown(editorView().contentDOM, { key: 'Enter', ctrlKey: true });
    expect(editorText()).toBe('x');
  });

  it('Escape leaves the editor through onEscape', () => {
    const p = props();
    render(<CodeEditor value="x" {...p} />);
    fireEvent.keyDown(editorView().contentDOM, { key: 'Escape' });
    expect(p.onEscape).toHaveBeenCalled();
  });

  it('marks the line of a compile error', () => {
    const { container } = render(<CodeEditor value={'a\nb\nc'} errorLine={2} {...props()} />);
    expect(container.querySelectorAll('.cm-run-error-line')).toHaveLength(1);
    expect(container.querySelector('.cm-run-error-line')).toHaveTextContent('b');
  });

  it('shows no hint popups while typing (D4)', () => {
    const { container } = render(<CodeEditor value="" {...props()} />);
    typeInEditor('ret');
    typeInEditor('prices.');
    expect(container.querySelector('.cm-tooltip, .cm-tooltip-autocomplete, .cm-lintRange, .cm-diagnostic')).toBeNull();
  });
});
