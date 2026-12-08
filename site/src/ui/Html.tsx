// The only place where HTML is injected (ADR-008). The HTML comes from content/ and is sanitized at build time.
export function Html({ html, className }: { html: string; className?: string }) {
  return <div className={className ? `prose ${className}` : 'prose'} dangerouslySetInnerHTML={{ __html: html }} />;
}
