import { isRouteErrorResponse, useRouteError } from 'react-router';
import { NotFound } from '../ui/Nav';
import { isChunkLoadError } from './staleChunk';

export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  const stale = isChunkLoadError(error);
  return (
    <section className="page" role="alert">
      <h1 className="t-h1">{stale ? 'Сайт обновился или нет сети' : 'Что-то пошло не так'}</h1>
      <p>
        {stale
          ? 'Часть страницы не загрузилась. Перезагрузите страницу: отметки сохранены в браузере.'
          : 'Ошибка при показе страницы. Перезагрузите её; если не поможет, вернитесь на главную.'}
      </p>
      <button type="button" className="btn" onClick={() => window.location.reload()}>Перезагрузить</button>
    </section>
  );
}
