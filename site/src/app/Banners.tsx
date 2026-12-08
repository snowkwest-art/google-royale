import { progressStore, useStoreState } from '../progress/store';
import { downloadText } from '../ui/hooks';

/** Storage problems are always visible (NFR-006, design "Error Handling"). */
export function Banners() {
  const { health } = useStoreState();
  if (health === 'memory') {
    return (
      <div className="banner" role="alert">
        Отметки не сохранятся: браузер не даёт писать в localStorage. Экспорт в настройках работает.
      </div>
    );
  }
  if (health === 'recovered') {
    return (
      <div className="banner" role="alert">
        Сохранённый прогресс был повреждён, начат чистый.{' '}
        <button
          type="button"
          className="btn btn--small"
          onClick={() => downloadText('gprep-progress-corrupt.json', progressStore.corruptRaw() ?? '')}
        >
          Скачать повреждённые данные
        </button>{' '}
        <button type="button" className="btn btn--small" onClick={() => progressStore.dismissRecovered()}>
          Закрыть
        </button>
      </div>
    );
  }
  return null;
}
