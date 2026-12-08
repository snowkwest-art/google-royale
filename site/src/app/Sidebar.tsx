import { NavLink } from 'react-router';
import { planProblems, roadmap, weekById } from '../content';
import { positionOf } from '../domain/calendar';
import { tally } from '../domain/metrics';
import { problemsOfWeek } from '../domain/selectors';
import { statusOf } from '../progress/schema';
import { settingsStore, useSettings } from '../progress/settings';
import { useProgress } from '../progress/store';
import { StatusDot } from '../ui/Badges';
import { useToday } from '../ui/hooks';

const NAV = [
  { to: '/', label: 'Сегодня', icon: '◎' },
  { to: '/roadmap', label: 'Роадмап', icon: '☰' },
  { to: '/problems', label: 'Задачи', icon: '≡' },
  { to: '/patterns', label: 'Паттерны', icon: '⬡' },
  { to: '/settings', label: 'Настройки', icon: '⚙' },
];

/** FR-006: sections + tree "phase -> week -> problems" with statuses; the current week is open. */
export function Sidebar() {
  const progress = useProgress();
  const { sidebarCollapsed: collapsed } = useSettings();
  const pos = positionOf(roadmap, useToday());
  const currentWeek = pos.kind === 'break' ? pos.next.id : pos.kind === 'after' ? pos.last.id : pos.week.id;
  const status = (id: string) => statusOf(progress, id);
  const total = tally(planProblems, status);

  return (
    <aside className="sidebar">
      <div className="sidebar__top">
        <span className="brand">L5 prep</span>
        <button
          type="button"
          className="icon-btn"
          aria-label={collapsed ? 'Развернуть панель' : 'Свернуть панель'}
          aria-expanded={!collapsed}
          onClick={() => settingsStore.set({ sidebarCollapsed: !collapsed })}
        >
          {collapsed ? '»' : '«'}
        </button>
      </div>
      <nav aria-label="Разделы">
        <ul className="nav">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink to={n.to} end={n.to === '/'} title={n.label}>
                <span aria-hidden="true" className="nav__icon">{n.icon}</span>
                <span className="nav__label">{n.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Недели плана" className="tree">
        {roadmap.phases.map((phase) => (
          <section key={phase.id}>
            <h2 className="tree__phase">{phase.title}</h2>
            {phase.weeks.map((weekId) => {
              const week = weekById.get(weekId)!;
              return (
                <details key={weekId} open={weekId === currentWeek}>
                  <summary>
                    <NavLink to={`/weeks/${weekId}`}>{weekId} · {week.topic}</NavLink>
                  </summary>
                  <ul>
                    {problemsOfWeek(planProblems, weekId).map((p) => (
                      <li key={p.id}>
                        <StatusDot status={status(p.id)} />
                        <NavLink to={`/problems/${p.id}`}>{p.title ?? p.source.title}</NavLink>
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </section>
        ))}
      </nav>
      <p className="sidebar__progress" title="Задач плана с попыткой">
        {total.done} / {total.total}
      </p>
    </aside>
  );
}
