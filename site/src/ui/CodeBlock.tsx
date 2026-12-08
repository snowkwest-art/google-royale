import { useState } from 'react';
import { Html } from './Html';

/** Highlighted code with a copy button. `code` is the raw text that gets copied. */
export function CodeBlock({ code, html }: { code: string; html: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked: the code is still selectable
    }
  }
  return (
    <div className="codeblock">
      <button type="button" className="btn btn--small codeblock__copy" onClick={copy}>
        {copied ? 'Скопировано' : 'Скопировать'}
      </button>
      <Html html={html} />
    </div>
  );
}
