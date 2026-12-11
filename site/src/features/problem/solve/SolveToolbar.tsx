import { useNavigate } from 'react-router';
import type { ProblemCard, ProblemIndexItem } from '../../../content/types';
import { codeStore } from '../../../progress/codeStore';
import { Icon } from '../../../ui/Icon';
import { useHotkey } from '../../../ui/hooks';
import { Timer } from '../../../ui/Timer';
import { OutcomePanel } from '../OutcomePanel';

interface Props {
  item: ProblemIndexItem;
  card: ProblemCard;
  canReset: boolean;
  onReset(): void;
  /** Message of the undo toast (a reset or an opened solution), null = nothing to undo. */
  undo: string | null;
  onUndo(): void;
}

/** Above the editor. Row 1: the function, reset (with undo) and close. Row 2: the timer and the attempt outcome. */
export function SolveToolbar({ item, card, canReset, onReset, undo, onUndo }: Props) {
  const navigate = useNavigate();
  // The draft write is debounced: flush it so the reading page and a reload see the latest code.
  const close = () => {
    codeStore.flush();
    navigate(`/problems/${item.id}`);
  };
  // `e` opens the editor on the reading page; here it closes it. Ignored while typing, so it never fires inside the editor.
  useHotkey('e', close);
  const name = 'function' in card.frontmatter && card.frontmatter.function ? card.frontmatter.function : card.frontmatter.class;
  return (
    <div role="toolbar" aria-label="Инструменты редактора" className="ed__bar">
      <div className="ed__bar-row ed__bar-row--code">
        <code className="ed__fn">{name}</code>
        {undo && (
          <span role="status" className="t-small ed__undo">
            {undo} · <button type="button" className="btn btn--link" onClick={onUndo}>Вернуть</button>
          </span>
        )}
        <span className="ed__bar-end">
          <button type="button" className="btn btn--small" disabled={!canReset} onClick={onReset}>Сбросить к стартовому коду</button>
          <button type="button" className="btn btn--small ed__close" aria-label="Закрыть редактор" title="Закрыть редактор" onClick={close}>
            <Icon name="close" />
          </button>
        </span>
      </div>
      <div className="ed__bar-row ed__bar-row--session">
        {item.timer_minutes && <div className="ed__group"><Timer minutes={item.timer_minutes} hotkey /></div>}
        {item.timer_minutes && <span className="ed__divider" aria-hidden="true" />}
        <div className="ed__group ed__group--attempt"><OutcomePanel item={item} variant="compact" /></div>
      </div>
    </div>
  );
}
