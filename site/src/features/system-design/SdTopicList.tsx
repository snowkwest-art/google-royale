import { Link } from 'react-router';
import { sdTopicMeta, sdTopicTitle, sdTopicUsage } from '../../content/sd';
import type { SdTopicId } from '../../content/types';
import { sdTopicState, type SdTopicState } from '../../domain/sd';
import { plural } from '../../ui/format';

const TAG: Record<SdTopicState, string | null> = { missing: 'конспект готовится', draft: 'черновик', ready: null };

/** The state of a theory topic next to its title (TASK-007); a ready conspectus needs no tag. */
export function SdTopicTag({ id }: { id: SdTopicId }) {
  const text = TAG[sdTopicState(sdTopicMeta(id))];
  return text ? <span className="tag">{text}</span> : null;
}

/** Theory topics as rows, in #/sd and #/sd/topics: the title opens the topic page (every plan topic has one). */
export function SdTopicList({ topics }: { topics: readonly SdTopicId[] }) {
  return (
    <ul className="sd-topics">
      {topics.map((t) => {
        const used = sdTopicUsage(t);
        return (
          <li key={t} className="sd-topic">
            <Link className="sd-topic__title" to={`/sd/topics/${t}`}>{sdTopicTitle(t)}</Link>
            <span className="mono sd-topic__id">{t}</span>
            <span className="t-small meta">{used ? `в ${used} ${plural(used, 'задаче', 'задачах', 'задачах')}` : 'пока ни в одной задаче'}</span>
            <SdTopicTag id={t} />
          </li>
        );
      })}
    </ul>
  );
}
