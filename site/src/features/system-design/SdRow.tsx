import { Link } from 'react-router';
import type { SdIndexItem } from '../../content/types';
import type { Status } from '../../domain/types';
import { StatusDot } from '../../ui/Badges';
import { EXTRA_TITLE } from '../../ui/ProblemRow';
import { SD_LEVEL_LABEL, SD_STATUS_LABEL } from '../../ui/labels';

/**
 * One design task in a list. Same grid and language as plan rows (TASK-003): a mandatory task carries
 * the ink bar, an extra one the "доп." tag. Columns: status · id · title · kind · minutes · evidence.
 */
export function SdRow({ item, status, showWeek = false }: { item: SdIndexItem; status: Status; showWeek?: boolean }) {
  const mandatory = item.tier === 'mandatory';
  return (
    <div className={`prow sdrow ${mandatory ? 'prow--main' : 'prow--extra'}`}>
      <StatusDot status={status} labels={SD_STATUS_LABEL} />
      <span className="prow__id">{item.id}</span>
      <span className="prow__main">
        <Link to={`/sd/${item.id}`} className="prow__title">
          {mandatory && <><span className="sr-only">Обязательная:</span>{' '}</>}
          {item.title}
        </Link>
        {(!mandatory || showWeek) && (
          <span className="prow__src">
            {!mandatory && <span className="tag" title={EXTRA_TITLE}>доп.</span>}
            {showWeek && mandatory && <span className="mono">{item.week}</span>}
          </span>
        )}
      </span>
      <span className="prow__fmt"><span className="tag">{SD_LEVEL_LABEL[item.level]}</span></span>
      <span className="prow__min">{item.timer} мин</span>
      <span className="sdrow__ev mono" title={`Доверие ${item.evidence}: ${item.evidenceNote}`}>
        <span className="sr-only">Доверие </span>{item.evidence}
      </span>
    </div>
  );
}
