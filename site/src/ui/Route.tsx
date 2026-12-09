import type { CSSProperties } from 'react';
import { Link } from 'react-router';

export interface RouteStation {
  id: string;            // W1
  to: string;
  phase: number;
  done: number;
  total: number;
  note?: string;         // "КТ1", "повтор" instead of n/m
  checkpoint: boolean;
  current: boolean;
  title: string;         // week topic, for the tooltip and the accessible name
}
export interface RoutePhase { id: number; title: string; span: number; current: boolean }

/** Where "you are here" sits: station index plus the share of the week's workdays that have passed. */
export type RoutePin = number | null;

const fill = (s: RouteStation) => (s.total ? Math.round((s.done / s.total) * 100) : 0);
const countText = (s: RouteStation) => s.note ?? `${s.done}/${s.total}`;
const pinStyle = (pin: number, count: number) => ({ '--pin': pin, '--count': count }) as CSSProperties;

/** The 17-station route of the plan (TASK-002, the memorable element). Each station links to its week. */
export function Route({ stations, phases, pin }: { stations: RouteStation[]; phases: RoutePhase[]; pin: RoutePin }) {
  return (
    <div className="route">
      <div className="route__phases" style={{ gridTemplateColumns: phases.map((p) => `${p.span}fr`).join(' ') }} aria-hidden="true">
        {phases.map((p) => (
          <span key={p.id} className={p.current ? 'route__phase is-current' : 'route__phase'}>
            <span className="t-label">{p.id} · {p.title}</span>
          </span>
        ))}
      </div>
      {pin !== null && (
        <div className="route__pin" style={pinStyle(pin, stations.length)} aria-hidden="true">
          <b>Вы здесь</b><i />
        </div>
      )}
      <ol className="route__track" aria-label="Маршрут: доля задач с попыткой по неделям">
        {stations.map((s) => (
          <li key={s.id}>
            <Link
              to={s.to}
              className={`st st--p${s.phase}${s.current ? ' is-current' : ''}${s.checkpoint ? ' is-kt' : ''}`}
              aria-current={s.current ? 'date' : undefined}
              aria-label={`${s.id} · ${s.title}: ${s.note ?? `${s.done} из ${s.total} задач`}`}
              title={`${s.id} · ${s.title}`}
            >
              <span className="st__fill" style={{ height: `${fill(s)}%` }} />
              <span className="st__id">{s.id}</span>
              <span className="st__n">{countText(s)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** 17 ticks under the logo: passed weeks filled, the current one outlined in marker, checkpoints with a diamond. */
export function MiniRoute({ stations }: { stations: RouteStation[] }) {
  const current = stations.find((s) => s.current);
  return (
    <div className="miniroute" role="img" aria-label={current ? `Маршрут: ${current.id} из W0–W${stations.length - 1}` : 'Маршрут плана'}>
      {stations.map((s) => (
        <i
          key={s.id}
          className={`${s.current ? 'is-current ' : ''}${s.checkpoint ? 'is-kt' : ''}`}
          style={{ '--fill': `${fill(s)}%` } as CSSProperties}
        />
      ))}
    </div>
  );
}
