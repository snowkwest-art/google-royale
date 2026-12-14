import { useParams } from 'react-router';
import { baseById, baseItems, useBaseDoc } from '../../content/base';
import type { BaseIndexItem } from '../../content/types';
import { Html } from '../../ui/Html';
import { ContextBar, NotFound, type NavTarget } from '../../ui/Nav';
import { SectionToc } from '../../ui/SectionToc';

const target = (item: BaseIndexItem | undefined): NavTarget | null =>
  item ? { to: `/base/${item.id}`, id: item.id, title: item.title } : null;

function TopicView({ item }: { item: BaseIndexItem }) {
  const doc = useBaseDoc(item.id); // suspends while the chunk loads
  const at = baseItems.indexOf(item);
  return (
    <div className="page">
      <ContextBar
        crumbs={[{ label: 'База', to: '/base' }, { label: item.title }]}
        prev={target(baseItems[at - 1])}
        next={target(baseItems[at + 1])}
      />
      <div className="with-toc">
        <article className="with-toc__main">
          <header className="page__head">
            <p className="t-label eyebrow">База</p>
            <h1 className="t-h1">{item.title}</h1>
            <p className="t-small meta">{item.summary}</p>
          </header>
          {doc && <Html html={doc.html} className="theory t-prose base-doc" />}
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

export default function BaseTopicPage() {
  const { id = '' } = useParams();
  const item = baseById.get(id);
  if (!item) return <NotFound title="Тема не найдена" />;
  return <TopicView key={item.id} item={item} />;
}
