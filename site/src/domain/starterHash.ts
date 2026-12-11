/** Line endings are not part of the text: CRLF and LF starters are the same code. */
export const normalizeEol = (text: string): string => text.replace(/\r\n?/g, '\n');

/** The same text as the starter, ignoring line endings: such a draft is not "the user's code" (D5). */
export const isStarterText = (text: string, starter: string): boolean => normalizeEol(text) === normalizeEol(starter);

/** FNV-1a (32 bit, hex) of the starter code with normalised line endings (ADR-006). Detects a changed starter. */
export function starterHash(text: string): string {
  const s = normalizeEol(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
