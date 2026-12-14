import { Link } from 'react-router';
import { baseItems } from '../../content/base';

/** «База»: fundamentals every interview leans on, outside the algorithm plan and the SD plan. */
export default function BasePage() {
  return (
    <section className="page page--base">
      <header className="page__head">
        <p className="t-label eyebrow">Вне плана · {baseItems.length} {baseItems.length === 1 ? 'тема' : 'темы'}</p>
        <h1 className="t-h1">База</h1>
        <p className="t-small meta">Фундамент, на который опираются и алгоритмы, и system design. Не входит в план, КТ и прогресс.</p>
      </header>
      <ul className="base-list">
        {baseItems.map((item) => (
          <li key={item.id} className="card base-item">
            <h2 className="t-h2"><Link to={`/base/${item.id}`}>{item.title}</Link></h2>
            <p className="meta">{item.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
