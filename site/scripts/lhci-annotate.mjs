// CI only: turns the Lighthouse results in .lighthouseci/ into GitHub annotations, which the API serves without
// auth (job logs it does not). One notice per page with its scores; one error per failed assertion.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '../.lighthouseci');
if (!existsSync(dir)) {
  console.log('::error title=Lighthouse::no .lighthouseci: the collect step failed before any page was measured');
  process.exit(0);
}
const read = (f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
const pct = (c) => (c?.score == null ? '—' : Math.round(c.score * 100));
for (const f of readdirSync(dir).filter((x) => /^lhr-.*\.json$/.test(x)).sort()) {
  const lhr = read(f);
  const url = new URL(lhr.finalDisplayedUrl ?? lhr.requestedUrl).hash || '/';
  const c = lhr.categories ?? {};
  const err = lhr.runtimeError ? ` · runtimeError ${lhr.runtimeError.code}` : '';
  console.log(`::notice title=Lighthouse ${url}::performance ${pct(c.performance)} · accessibility ${pct(c.accessibility)}${err}`);
}
if (existsSync(path.join(dir, 'assertion-results.json'))) {
  for (const a of read('assertion-results.json').filter((x) => !x.passed)) {
    console.log(`::error title=Lighthouse assertion::${a.url} · ${a.auditProperty ?? a.auditId} ${a.actual} < ${a.expected} (${a.level})`);
  }
}
