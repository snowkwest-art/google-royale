import { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useSettings } from '../progress/settings';
import { useGoKeys, useHotkey } from '../ui/hooks';
import { Banners } from './Banners';
import { HotkeysHelp } from './HotkeysHelp';
import { Sidebar } from './Sidebar';
import { applyTheme } from './theme';

const SKELETON_DELAY_MS = 150;

/** Page-shaped placeholder; shown only if loading takes longer than a blink, so fast pages do not flash (I-05). */
export function PageSkeleton() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), SKELETON_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div className={visible ? 'skeleton is-visible' : 'skeleton'} role="status" aria-label="Загрузка…">
      <span className="skeleton__bar skeleton__bar--bar" />
      <span className="skeleton__bar skeleton__bar--label" />
      <span className="skeleton__bar skeleton__bar--h1" />
      <span className="skeleton__bar skeleton__bar--block" />
      <span className="skeleton__bar skeleton__bar--block skeleton__bar--short" />
    </div>
  );
}

export function Layout() {
  const settings = useSettings();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [help, setHelp] = useState(false);

  // Braces matter: an effect must return a cleanup function or nothing, and Chromium's scrollTo now returns a Promise.
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  // On /problems the page focuses its own search box and keeps the filters in the URL.
  useHotkey('/', () => navigate('/problems', { state: { focusSearch: true } }), pathname !== '/problems');
  useHotkey('?', () => setHelp(true));
  useGoKeys({
    t: () => navigate('/'),
    r: () => navigate('/roadmap'),
    p: () => navigate('/problems'),
    m: () => navigate('/patterns'),
    s: () => navigate('/sd'),
  });

  return (
    <div className={settings.sidebarCollapsed ? 'shell shell--collapsed' : 'shell'}>
      <button type="button" className="skip" onClick={() => document.getElementById('main')?.focus()}>
        К содержимому
      </button>
      <Sidebar onHelp={() => setHelp(true)} />
      <main id="main" tabIndex={-1} className="main">
        <Banners />
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      {help && <HotkeysHelp onClose={() => setHelp(false)} />}
    </div>
  );
}
