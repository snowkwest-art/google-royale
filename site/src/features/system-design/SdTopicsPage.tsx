import { weekById } from '../../content';
import { sdPlan, sdTopicOrder, sdTopicsReady } from '../../content/sd';
import { formatRange } from '../../ui/format';
import { SectionHeader } from '../../ui/Nav';
import { SdTopicList } from './SdTopicList';

/** TASK-007: #/sd/topics, the theory of the SD plan by week (W0–W5). Sits next to the cards in the sidebar's System design group. */
export default function SdTopicsPage() {
  return (
    <section className="page page--sd">
      <header className="page__head">
        <p className="t-label eyebrow">System design · W0–W5</p>
        <h1 className="t-h1">Теория system design</h1>
        <p className="meta-line mono"><span>Конспектов: {sdTopicsReady} из {sdTopicOrder.length}</span></p>
        <p className="t-small meta">
          Конспект темы — варианты, выбор по умолчанию, ответ уровня L5 и вопросы для самопроверки. Тема без конспекта
          тоже открывается: на её странице список задач, где она нужна.
        </p>
      </header>
      {sdPlan.weeks.filter((w) => w.topics.length > 0).map((w) => {
        const week = weekById.get(w.id);
        return (
          <section key={w.id} className="sd-week" aria-labelledby={`sdt-${w.id}-h`}>
            <SectionHeader id={`sdt-${w.id}-h`}>
              {w.id}{week && ` · ${formatRange(week.start, week.end)}`} · {w.focus}
            </SectionHeader>
            <SdTopicList topics={w.topics} />
          </section>
        );
      })}
    </section>
  );
}
