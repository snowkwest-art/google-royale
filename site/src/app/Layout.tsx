import { Suspense, useEffect, useLayoutEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useSettings, type Theme } from '../progress/settings';
import { useHotkey } from '../ui/hooks';
import { Banners } from './Banners';
import { HotkeysHelp } from './HotkeysHelp';
import { Sidebar } from './Sidebar';

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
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

  return (
    <div className={settings.sidebarCollapsed ? 'shell shell--collapsed' : 'shell'}>
      <button type="button" className="skip" onClick={() => document.getElementById('main')?.focus()}>
        К содержимому
      </button>
      <Sidebar />
      <main id="main" tabIndex={-1} className="main">
        <Banners />
        <Suspense fallback={<p className="loading">Загрузка…</p>}>
          <Outlet />
        </Suspense>
      </main>
      {help && <HotkeysHelp onClose={() => setHelp(false)} />}
    </div>
  );
}
