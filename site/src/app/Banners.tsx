import { codeStore, useCodeState } from '../progress/codeStore';
import { progressStore, useStoreState } from '../progress/store';
import { downloadText } from '../ui/hooks';

/** Storage problems are always visible (NFR-006, design "Error Handling"). */
export function Banners() {
  const { health } = useStoreState();
  const code = useCodeState();
  return (
    <>
      {health === 'memory' && (
        <div className="banner" role="alert">
          Отметки не сохранятся: браузер не даёт писать в localStorage. Экспорт в настройках работает.
        </div>
      )}
      {health === 'recovered' && (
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
      )}
      {/* One banner is enough when nothing is saved at all. */}
      {code.health === 'memory' && health !== 'memory' && (
        <div className="banner" role="alert">
          Код не сохранится: в localStorage нет места или он недоступен. Скачайте прогресс с кодом в настройках.
        </div>
      )}
      {code.health === 'recovered' && (
        <div className="banner" role="alert">
          {code.dropped > 0
            ? `Часть сохранённого кода была повреждена и пропущена (записей: ${code.dropped}), остальное цело.`
            : 'Сохранённый код был повреждён, начат чистый.'}{' '}
          <button
            type="button"
            className="btn btn--small"
            onClick={() => downloadText('gprep-code-corrupt.json', codeStore.corruptRaw() ?? '')}
          >
            Скачать повреждённые данные
          </button>{' '}
          <button type="button" className="btn btn--small" onClick={() => codeStore.dismissRecovered()}>
            Закрыть
          </button>
        </div>
      )}
    </>
  );
}
