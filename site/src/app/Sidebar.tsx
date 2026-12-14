import { Link, NavLink, useLocation } from 'react-router';
import { extrasSchedule, planProblems, problemById, roadmap, weekById } from '../content';
import { dayKey, weekDays } from '../domain/calendar';
import { extrasOn } from '../domain/extras';
import { countByStatus, tally } from '../domain/metrics';
import { problemsOn, problemsOfWeek } from '../domain/selectors';
import { dayLine, focusWeekId, routeModel } from '../features/roadmap/routeModel';
import { statusOf } from '../progress/schema';
import { settingsStore, useSettings } from '../progress/settings';
import { useProgress } from '../progress/store';
import { Kbd, StatusDot, StatusMeter } from '../ui/Badges';
import { useToday } from '../ui/hooks';
import { Icon, type IconName } from '../ui/Icon';
import { DAY_LABEL } from '../ui/labels';
import { MiniRoute } from '../ui/Route';

/** `name`: the accessible name, when the visible label repeats one from another group («Задачи»). */
type NavItem = { to: string; label: string; name?: string; icon: IconName; keys: string };
/**
 * Three scopes that never mix: the algorithm plan, system design (TASK-006: its cards and, TASK-007, its theory)
 * and the fundamentals («База»).
 */
const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'Алгоритмы',
    items: [
      { to: '/', label: 'Сегодня', icon: 'today', keys: 'g t' },
      { to: '/roadmap', label: 'Роадмап', icon: 'roadmap', keys: 'g r' },
      { to: '/problems', label: 'Задачи', icon: 'problems', keys: 'g p' },
      { to: '/patterns', label: 'Паттерны', icon: 'patterns', keys: 'g m' },
    ],
  },
  {
    title: 'System design',
    items: [
      { to: '/sd', label: 'Задачи', name: 'Задачи system design', icon: 'sd', keys: 'g s' },
      { to: '/sd/topics', label: 'Теория', name: 'Теория system design', icon: 'theory', keys: 'g k' },
    ],
  },
  { title: 'База', items: [{ to: '/base', label: 'База', icon: 'base', keys: 'g b' }] },
];

/** The section a path belongs to (TASK-002, navigation rule 2): weeks and checkpoints live under the roadmap. */
function sectionOf(pathname: string): string {
  if (pathname === '/') return '/';
  if (/^\/(roadmap|weeks|checkpoints)/.test(pathname)) return '/roadmap';
  if (pathname.startsWith('/problems')) return '/problems';
  if (pathname.startsWith('/patterns')) return '/patterns';
  if (/^\/sd\/topics(\/|$)/.test(pathname)) return '/sd/topics'; // before /sd: the theory is its own item
  if (/^\/sd(\/|$)/.test(pathname)) return '/sd';
  if (/^\/base(\/|$)/.test(pathname)) return '/base';
  return '';
}

/** The week the open page belongs to, for the context highlight in "All weeks". */
function contextWeek(pathname: string): string | null {
  const week = /^\/weeks\/([^/]+)/.exec(pathname)?.[1];
  if (week) return week;
  const problem = /^\/problems\/([^/]+)/.exec(pathname)?.[1];
  return (problem && problemById.get(problem)?.week) || null;
}

/**
 * FR-006 + TASK-002 (A-01): mini route and day line, sections in three groups (algorithms, system design, «База»), this week by day,
 * all weeks one line each, progress and settings at the bottom.
 */
export function Sidebar({ onHelp, collapsed, onToggle }: { onHelp: () => void; collapsed: boolean; onToggle: () => void }) {
  const progress = useProgress();
  const { weeksOpen } = useSettings();
  const { pathname } = useLocation();
  const today = useToday();
  const status = (id: string) => statusOf(progress, id);
  const route = routeModel(today, status);
  const focusId = focusWeekId(today);
  const focus = weekById.get(focusId)!;
  const ctxWeek = contextWeek(pathname);
  const openProblem = /^\/problems\/([^/]+)/.exec(pathname)?.[1];
  const section = sectionOf(pathname);
  const counts = countByStatus(planProblems, status);
  const done = counts.clean + counts.hint + counts.unsolved;
  const focusTally = tally(problemsOfWeek(planProblems, focusId), status);

  return (
    <aside className="sidebar" aria-label="Боковая панель">
      <div className="sidebar__head">
        <div className="sidebar__brand">
          <span className="brand">L5<span className="brand__sub">журнал</span></span>
          <button
            type="button"
            className="icon-btn"
            aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
            aria-expanded={!collapsed}
            onClick={onToggle}
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} />
          </button>
        </div>
        <MiniRoute stations={route.stations} />
        <p className="sidebar__day t-label">{dayLine(today)} · {focusId}</p>
      </div>

      <nav aria-label="Разделы" className="nav-groups">
        {NAV.map((group) => (
          <div key={group.title} role="group" aria-label={group.title} className="nav-group">
            <p className="nav-group__title t-label" aria-hidden="true">{group.title}</p>
            <ul className="nav">
              {group.items.map((n) => (
                <li key={n.to}>
                  <Link
                    to={n.to}
                    title={n.name ?? n.label}
                    aria-label={n.name ?? n.label}
                    aria-keyshortcuts={n.keys}
                    aria-current={section === n.to ? 'page' : undefined}
                    className={section === n.to ? 'is-active' : undefined}
                  >
                    <Icon name={n.icon} />
                    <span className="nav__label">{n.label}</span>
                    <span className="nav__keys"><Kbd>{n.keys}</Kbd></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <nav aria-label="Эта неделя" className="sb-block sb-week">
        <h2 className="sb-block__head t-label">
          <NavLink to={`/weeks/${focusId}`}>Эта неделя · {focusId}</NavLink>
          <span>{focusTally.done}/{focusTally.total}</span>
        </h2>
        {focus.mode === 'resolve-only' ? (
          <p className="sb-note">Только перерешивание: правила дней — на странице недели.</p>
        ) : (
          <ul>
            {weekDays(roadmap, focus).map((d) => {
              const key = dayKey(d.date);
              const items = problemsOn(planProblems, d.date);
              const extras = extrasOn(extrasSchedule, d.date);
              const isToday = d.date === today;
              const cls = `dayrow${isToday ? ' is-today' : ''}${d.holiday || !items.length ? ' is-off' : ''}`;
              const current = isToday ? 'date' : undefined;
              // TASK-003: one muted line per day for the ladder steps, linking to the week where they are listed.
              const extraRow = extras.length > 0 && (
                <li key={`${d.date}-extra`} className={`dayrow dayrow--extra${isToday ? ' is-today' : ''}`} aria-current={current}>
                  <span className="dayrow__d">{!items.length && key ? DAY_LABEL[key] : ''}</span>
                  <span />
                  <Link to={`/weeks/${focusId}`} className="dayrow__t" title="Дополнительные задачи дня: не входят в план">
                    +{extras.length} доп.
                  </Link>
                </li>
              );
              if (d.holiday || (!items.length && !extras.length)) {
                return (
                  <li key={d.date} className={cls} aria-current={current}>
                    <span className="dayrow__d">{key ? DAY_LABEL[key] : ''}</span>
                    <span />
                    <span className="dayrow__t">{d.holiday ? 'праздник' : 'без новых задач'}</span>
                  </li>
                );
              }
              return [...items.map((p, i) => (
                <li key={p.id} className={cls} aria-current={current}>
                  <span className="dayrow__d">{i === 0 && key ? DAY_LABEL[key] : ''}</span>
                  <StatusDot status={status(p.id)} />
                  <NavLink
                    to={`/problems/${p.id}`}
                    className={openProblem === p.id ? 'dayrow__t is-open' : 'dayrow__t'}
                    title={p.title ?? p.source.title}
                  >
                    {p.title ?? p.source.title}
                  </NavLink>
                </li>
              )), extraRow];
            })}
          </ul>
        )}
      </nav>

      <nav aria-label="Недели плана" className="sb-block sb-weeks">
        <h2 className="sb-block__head t-label">
          <button
            type="button"
            className="sb-toggle"
            aria-expanded={weeksOpen}
            onClick={() => settingsStore.set({ weeksOpen: !weeksOpen })}
          >
            Все недели
            <Icon name="chevron" className={weeksOpen ? 'is-open' : undefined} />
          </button>
        </h2>
        {weeksOpen && roadmap.phases.map((phase) => (
          <section key={phase.id} aria-label={`Фаза ${phase.id} · ${phase.title}`}>
            <h3 className="sb-phase t-label">{phase.id} · {phase.title}</h3>
            <ul>
              {phase.weeks.map((weekId) => {
                const week = weekById.get(weekId)!;
                const t = tally(problemsOfWeek(planProblems, weekId), status);
                const cls = `weekrow${weekId === focusId ? ' is-now' : ''}${weekId === ctxWeek ? ' is-context' : ''}`;
                return (
                  <li key={weekId}>
                    <NavLink to={`/weeks/${weekId}`} className={cls} title={`${weekId} · ${week.topic}`}>
                      <span className="weekrow__w">{weekId}</span>
                      <span className="weekrow__t">{week.topic}</span>
                      <span className="weekrow__n">{week.mode === 'resolve-only' ? '↺' : `${t.done}/${t.total}`}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <div className="sidebar__foot">
        <p className="sidebar__progress" title="Задач плана с попыткой">
          <span>Прогресс плана</span>
          <span className="mono">{done}/{counts.total}</span>
        </p>
        <StatusMeter counts={counts} label="Прогресс плана" />
        <div className="sidebar__links">
          <NavLink to="/settings" className="sidebar__settings" title="Настройки" aria-label="Настройки">
            <Icon name="settings" /><span className="nav__label">Настройки</span>
          </NavLink>
          <button type="button" className="sidebar__help" onClick={onHelp} aria-keyshortcuts="?" aria-label="Горячие клавиши">
            <Kbd>?</Kbd><span className="nav__label">клавиши</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
