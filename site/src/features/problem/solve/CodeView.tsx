import { useEffect, useState } from 'react';
import type { Segment } from './editor/highlight';

/** Read-only code with the editor's highlighting. Plain text first; the parser loads with the solve chunk. */
export function CodeView({ code, label }: { code: string; label: string }) {
  const [done, setDone] = useState<{ code: string; segments: Segment[] } | null>(null);
  useEffect(() => {
    let live = true;
    // A chunk that fails to load (offline, a new deploy) leaves the plain text, which is already readable.
    import('./editor/highlight')
      .then((m) => {
        if (live) setDone({ code, segments: m.highlight(code) });
      })
      .catch(() => {});
    return () => { live = false; };
  }, [code]);
  const segments = done?.code === code ? done.segments : null;

  return (
    // role: a name is not announced on a generic <pre>. tabIndex: a scrollable region must be reachable from the keyboard.
    <pre className="codeview" role="region" aria-label={label} tabIndex={0}>
      <code>{segments ? segments.map((s, i) => (s.cls ? <span key={i} className={s.cls}>{s.text}</span> : s.text)) : code}</code>
    </pre>
  );
}
