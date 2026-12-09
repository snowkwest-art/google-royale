#!/usr/bin/env node
// Builds content/booklets/Wxx.md from roadmap.json and the problem cards.
// A booklet is generated only for weeks whose problems all have cards.
// Layout: week header, theory, implement, warm-ups, repeats, JS notes,
// then problems by day (statement, examples, constraints, collapsed hints),
// and all solutions at the end.
// Usage: node tools/build-booklets.mjs [W0 W1 ...]

import { readdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseProblemMd } from './verify.mjs';

const CONTENT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content');
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const DAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const FORMAT = { solo: 'соло', group: 'группа', timed: 'на таймер, Google Doc без запуска' };

const d = (iso) => new Date(`${iso}T12:00:00Z`);
const dayLabel = (iso) => `${DAYS[d(iso).getUTCDay()]} ${d(iso).getUTCDate()} ${MONTHS[d(iso).getUTCMonth()]}`;
function rangeLabel(start, end) {
  const a = d(start); const b = d(end);
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()}–${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
  return `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]} – ${b.getUTCDate()} ${MONTHS[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
}

/** Shift markdown headings by n levels, leaving code blocks untouched. */
function shiftHeadings(md, n) {
  let inCode = false;
  return md.split('\n').map((line) => {
    if (line.startsWith('```')) inCode = !inCode;
    if (!inCode && /^#{1,6} /.test(line)) return '#'.repeat(n) + line;
    return line;
  }).join('\n');
}

/** Card-relative links (../problems/...) become booklet-relative. */
const fixLinks = (md) => md.replace(/\]\(\.\.\/problems\//g, '](../problems/');

function resourceLine(r) {
  const label = r.timecode ? `${r.title} — ${r.timecode}` : r.title;
  const link = r.url ? `[${label}](${r.url})` : label;
  const extra = [r.minutes && `~${r.minutes} мин`, r.note].filter(Boolean).join('; ');
  return `- ${link}${extra ? ` — ${extra}` : ''}`;
}

async function exists(p) { try { await access(p); return true; } catch { return false; } }

async function main() {
  let allLadderDirs = [];
  try { allLadderDirs = await readdir(path.join(CONTENT, 'ladder')); } catch { /* none yet */ }
  const ladderReady = (pid) => {
    const ladder = (roadmap.ladders ?? []).find((l) => l.pattern === pid);
    return Boolean(ladder) && ladder.levels.every((lv) => lv.problems.every((e) => allLadderDirs.some((d) => d.startsWith(`${e.id}-`))));
  };
  const roadmap = JSON.parse(await readFile(path.join(CONTENT, 'roadmap.json'), 'utf8'));
  const dirs = await readdir(path.join(CONTENT, 'problems'));
  const cardDir = (id) => dirs.find((x) => x.startsWith(`${id}-`));
  const wanted = process.argv.slice(2);
  const titleOf = new Map();
  for (const dir of dirs) {
    const { fm } = parseProblemMd(await readFile(path.join(CONTENT, 'problems', dir, 'problem.md'), 'utf8'));
    titleOf.set(fm.id, fm.title);
  }
  const patternTitle = Object.fromEntries(roadmap.patterns.map((p) => [p.id, p.title]));
  const built = [];

  for (const week of roadmap.weeks) {
    if (wanted.length && !wanted.includes(week.id)) continue;
    if (week.mode !== 'new' || !week.problems.every((p) => cardDir(p.id))) continue;
    const phase = roadmap.phases.find((p) => p.id === week.phase);
    const out = [];
    out.push(`# ${week.id} · ${rangeLabel(week.start, week.end)} · ${week.topic}`, '');
    const off = [];
    for (let t = d(week.start); t <= d(week.end); t.setUTCDate(t.getUTCDate() + 1)) {
      const iso = t.toISOString().slice(0, 10);
      const dow = t.getUTCDay();
      if (dow >= 1 && dow <= 5 && !week.workdays.includes(iso)) off.push(dayLabel(iso));
    }
    out.push(`Фаза ${phase.id} «${phase.title}». Рабочих дней: ${week.workdays.length}${off.length ? ` (праздник: ${off.join(', ')})` : ''}. Группа: ${week.group}.`, '');

    if (week.theory.length) out.push('## Теория недели', '', ...week.theory.map(resourceLine), '');
    const conspectuses = [];
    for (const pid of new Set(week.problems.flatMap((p) => p.patterns))) {
      const node = roadmap.patterns.find((p) => p.id === pid);
      if (node?.theory && node.week === week.id && (await exists(path.join(CONTENT, node.theory)))) {
        conspectuses.push(`- [Конспект: ${node.title}](../${node.theory})`);
      }
    }
    if (conspectuses.length) out.push(...conspectuses, '');
    const ladderLinks = [];
    // Patterns of the week's plan problems first, then patterns of this week without plan problems
    // here (matrix in W0: its plan problem is in W13), so every ladder of the week gets a link.
    const weekPatterns = [...week.problems.flatMap((p) => p.patterns), ...roadmap.patterns.filter((n) => n.week === week.id).map((n) => n.id)];
    for (const pid of new Set(weekPatterns)) {
      const node = roadmap.patterns.find((p) => p.id === pid);
      if (node?.week === week.id && ladderReady(pid)) ladderLinks.push(`- [Ступени по желанию: ${node.title}](ladder-${pid}.md)`);
    }
    if (ladderLinks.length) out.push(...ladderLinks, '');
    if (week.implement.length) out.push('## Реализация с нуля', '', ...week.implement.map(resourceLine), '');
    if (week.warmups.length) out.push('## Разминка, 15–20 минут', '', 'Не идёт в счёт задач плана и пропускается первой, если неделя не укладывается.', '', ...week.warmups.map(resourceLine), '');
    if (week.resolve_hint.length) {
      out.push('## Повтор по графику', '', 'Точные даты перерешивания считает движок по статусам. Ориентир из плана:', '');
      out.push(...week.resolve_hint.map((id) => `- ${id} · ${titleOf.get(id) ?? '(карточка ещё не готова)'}`), '');
    }
    if (week.js_notes.length) out.push('## Важно для JS', '', ...week.js_notes.map((n) => `- ${n}`), '');
    if (week.checkpoint) {
      const cp = roadmap.checkpoints.find((c) => c.id === week.checkpoint);
      out.push(`## ${cp.title} · ${dayLabel(cp.date)}`, '');
      if (cp.boss) out.push(cp.boss, '');
      out.push('Критерии (все обязательны):', '', ...cp.criteria.map((c) => `- ${c.text}`), '', `Если не выполнено: ${cp.on_fail}.`, '');
    }

    out.push('## Задачи по дням', '');
    const solutions = [];
    for (const p of week.problems) {
      const dir = cardDir(p.id);
      const { fm, sections } = parseProblemMd(await readFile(path.join(CONTENT, 'problems', dir, 'problem.md'), 'utf8'));
      const get = (t) => sections.find((s) => s.title === t).content;
      const meta = [
        `Формат: ${p.format === 'timed' && week.phase < 3 ? 'на таймер' : FORMAT[p.format]}`,
        `таймер ${p.timer_minutes} мин`,
        `паттерн: ${p.patterns.map((x) => patternTitle[x]).join(', ')}`,
        `оригинал: [${fm.source.title}](${fm.source.url}) (${fm.source.site}, ${fm.source.difficulty})`,
      ].join(' · ');
      out.push(`### ${dayLabel(p.date)} · ${p.id} · ${fm.title}`, '', meta, '');
      const notes = [p.note, p.format === 'group' && 'статус после созвона — не выше «с подсказкой»'].filter(Boolean);
      if (notes.length) out.push(`> ${notes.join('; ')}`, '');
      out.push(`\`${fm.signature}\``, '');
      out.push(fixLinks(shiftHeadings(get('Statement'), 2)), '');
      for (const t of ['Examples', 'Constraints', 'Hints']) out.push(`#### ${t}`, '', fixLinks(shiftHeadings(get(t), 2)), '');
      solutions.push(`### ${p.id} · ${fm.title}`, '');
      for (const t of ['Solution', 'Why it works', 'Complexity', 'Common mistakes', 'Follow-ups', 'Re-solve checklist']) {
        solutions.push(`#### ${t}`, '', fixLinks(shiftHeadings(get(t), 2)), '');
      }
    }
    out.push('---', '', '## Разборы', '', 'Открывать после попытки.', '', ...solutions);
    const file = path.join(CONTENT, 'booklets', `W${week.id.slice(1).padStart(2, '0')}.md`);
    await writeFile(file, out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n');
    built.push(path.basename(file));
  }
  // ladder booklets: one per pattern whose ladder cards are all built
  const ladderRoot = path.join(CONTENT, 'ladder');
  let ladderDirs = [];
  try { ladderDirs = await readdir(ladderRoot); } catch { /* none yet */ }
  for (const ladder of roadmap.ladders ?? []) {
    if (wanted.length && !wanted.includes(ladder.pattern)) continue;
    const entries = ladder.levels.flatMap((lv) => lv.problems.map((e) => ({ ...e, level: lv.level, levelTitle: lv.title })));
    const dirOf = (id) => ladderDirs.find((x) => x.startsWith(`${id}-`));
    if (!entries.every((e) => dirOf(e.id))) continue;
    const node = roadmap.patterns.find((p) => p.id === ladder.pattern);
    const out = [`# Ступени: ${node.title}`, ''];
    out.push(`Дополнительные задачи к теме ${node.week}. Решать их необязательно: они не входят в 62 задачи плана, не влияют на КТ и не перерешиваются. Все уровни открыты сразу, любую задачу можно пропустить.`, '');
    for (const lv of ladder.levels) out.push(`- **${lv.title}** — ${lv.problems.length}`);
    out.push('');
    if (node.theory && (await exists(path.join(CONTENT, node.theory)))) out.push(`Конспект темы: [${node.title}](../${node.theory})`, '');
    const solutions = [];
    let currentLevel = -1;
    for (const e of entries) {
      if (e.level !== currentLevel) { out.push(`## ${e.levelTitle}`, ''); currentLevel = e.level; }
      const { fm, sections } = parseProblemMd(await readFile(path.join(ladderRoot, dirOf(e.id), 'problem.md'), 'utf8'));
      const get = (t) => sections.find((x) => x.title === t).content;
      const src = fm.source.site === 'Original' ? 'своя задача-разминка' : `оригинал: [${fm.source.title}](${fm.source.url}) (${fm.source.site}, ${fm.source.difficulty})`;
      out.push(`### ${e.id} · ${fm.title}`, '', `Ориентир: ${fm.timer_minutes} мин · ${src}`, '', `\`${fm.signature}\``, '');
      out.push(shiftHeadings(get('Statement'), 2), '');
      for (const t of ['Examples', 'Constraints', 'Hints']) out.push(`#### ${t}`, '', shiftHeadings(get(t), 2), '');
      solutions.push(`### ${e.id} · ${fm.title}`, '');
      for (const t of ['Solution', 'Why it works', 'Complexity', 'Common mistakes']) solutions.push(`#### ${t}`, '', shiftHeadings(get(t), 2), '');
    }
    out.push('---', '', '## Разборы', '', 'Открывать после попытки.', '', ...solutions);
    const file = path.join(CONTENT, 'booklets', `ladder-${ladder.pattern}.md`);
    await writeFile(file, out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n');
    built.push(path.basename(file));
  }
  console.log(`booklets: ${built.join(', ') || 'none'}`);
}

await main();
