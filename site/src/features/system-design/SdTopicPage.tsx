import { Link, useParams } from 'react-router';
import { weekById } from '../../content';
import { sdCardsOfTopic, sdTopicMeta, sdTopicOrder, sdTopicTitle, sdTopicWeek, useSdTopic } from '../../content/sd';
import type { SdTopicId } from '../../content/types';
import { formatDate, formatRange, plural } from '../../ui/format';
import { Html } from '../../ui/Html';
import { ContextBar, NotFound, type NavTarget } from '../../ui/Nav';
import { SectionToc } from '../../ui/SectionToc';
import { SdTopicTag } from './SdTopicList';

/** A neighbour topic; a mark when it lies in another theory week, as on the SD cards. */
const target = (id: SdTopicId | undefined, from: string | null): NavTarget | null => {
  if (!id) return null;
  const week = sdTopicWeek(id);
  return { to: `/sd/topics/${id}`, id, title: sdTopicTitle(id), crossing: week && week !== from ? week : undefined };
};

/** One line under the title: how many cards use the topic. The list itself follows the text, so the text comes first. */
function TrainSummary({ id }: { id: SdTopicId }) {
  const cards = sdCardsOfTopic(id);
  const extra = cards.filter((c) => c.tier === 'extra').length;
  if (!cards.length) return <p className="t-small meta">Пока ни в одной задаче.</p>;
  return (
    <p className="t-small meta">
      В {cards.length} {plural(cards.length, 'задаче', 'задачах', 'задачах')}: {cards.length - extra} обяз.{extra > 0 && `, ${extra} доп.`}
      {' '}— список в конце страницы.
    </p>
  );
}

/** «Где тренировать»: built from the cards' theory, never written by hand (the build refuses it as a section). */
function WhereToTrain({ id }: { id: SdTopicId }) {
  const cards = sdCardsOfTopic(id);
  if (!cards.length) return null;
  const groups = [
    { label: 'Обязательные', items: cards.filter((c) => c.tier === 'mandatory') },
    { label: 'Дополнительные', items: cards.filter((c) => c.tier === 'extra') },
  ].filter((g) => g.items.length);
  return (
    <nav aria-labelledby="sd-train-h" className="sd-train">
      <h2 id="sd-train-h" className="t-h2">Где тренировать</h2>
      {groups.map((g) => (
        <div key={g.label} role="group" aria-label={g.label} className="chips-inline">
          <span className="t-label">{g.label}</span>
          {g.items.map((c) => (
            <Link key={c.id} className="chip" to={`/sd/${c.id}`}>
              {c.tier === 'extra' ? `доп. · ${c.id} ${c.title}` : `${c.week} ${c.title}`}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

function TopicView({ id }: { id: SdTopicId }) {
  const doc = useSdTopic(id); // null: no conspectus yet; suspends while the chunk loads
  const meta = sdTopicMeta(id);
  const weekId = sdTopicWeek(id);
  const week = weekId ? weekById.get(weekId) : undefined;
  const at = sdTopicOrder.indexOf(id);
  return (
    <div className="page page--sd-topic">
      <ContextBar
        crumbs={[{ label: 'System design', to: '/sd' }, { label: 'Теория', to: '/sd/topics' }, { label: sdTopicTitle(id) }]}
        prev={target(sdTopicOrder[at - 1], weekId)}
        next={target(sdTopicOrder[at + 1], weekId)}
      />
      <div className="with-toc">
        <article className="with-toc__main">
          <header className="page__head">
            <p className="t-label eyebrow">{weekId}{week && ` · ${formatRange(week.start, week.end)}`} · теория</p>
            <h1 className="t-h1">{sdTopicTitle(id)}</h1>
            {meta && (
              <p className="meta-line">
                <span>сверено {formatDate(meta.checked)}</span>
                <SdTopicTag id={id} />
              </p>
            )}
            <TrainSummary id={id} />
          </header>
          {doc
            ? <Html html={doc.html} className="theory t-prose base-doc" />
            : <p className="muted">Конспект готовится. Пока можно тренироваться на задачах ниже.</p>}
          <WhereToTrain id={id} />
        </article>
        {doc && (
          <aside className="toc-col">
            <SectionToc items={doc.toc} />
          </aside>
        )}
      </div>
    </div>
  );
}

/** TASK-007: #/sd/topics/:id. Every plan topic has a page; without a conspectus it is a stub with the cards that use it. */
export default function SdTopicPage() {
  const { id = '' } = useParams();
  if (!sdTopicOrder.includes(id as SdTopicId)) return <NotFound title="Тема не найдена" />;
  return <TopicView key={id} id={id as SdTopicId} />;
}
