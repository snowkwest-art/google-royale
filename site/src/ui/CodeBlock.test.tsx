import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CodeBlock } from './CodeBlock';

const writeText = vi.fn<(text: string) => Promise<void>>();

describe('CodeBlock', () => {
  afterEach(() => writeText.mockReset());

  function setup() {
    const user = userEvent.setup();
    // After setup(): user-event installs its own clipboard stub, which this replaces.
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<CodeBlock code="const x = 1;" html="<pre><code>const x = 1;</code></pre>" />);
    return user;
  }

  it('copies the raw code and confirms it', async () => {
    writeText.mockResolvedValue();
    const user = setup();
    await user.click(screen.getByRole('button', { name: 'Скопировать' }));
    expect(writeText).toHaveBeenCalledWith('const x = 1;');
    expect(screen.getByRole('button', { name: 'Скопировано' })).toBeInTheDocument();
  });

  it('stays quiet when the clipboard is blocked', async () => {
    writeText.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    const user = setup();
    await user.click(screen.getByRole('button', { name: 'Скопировать' }));
    expect(screen.getByRole('button', { name: 'Скопировать' })).toBeInTheDocument();
  });
});
