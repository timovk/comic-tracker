import { useEffect, useMemo, useRef } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { evaluateAchievements } from './achievements/definitions';
import { store } from './state/store';
import { useSync } from './state/sync';
import { fmt, useStats, useTheme } from './ui/hooks';
import { Seal } from './ui/Seal';
import { dismissToast, showToast, useToasts } from './ui/toast';
import { IndexPage } from './pages/IndexPage';
import { ShelfPage } from './pages/ShelfPage';
import { SeriesPage } from './pages/SeriesPage';
import { TrophiesPage } from './pages/TrophiesPage';
import { StatsPage } from './pages/StatsPage';
import { AccountPage } from './pages/AccountPage';

const SEEN_KEY = 'longbox:seen-trophies:v1';

/** Toast newly unlocked trophies after a change made on this device. Unlocks arriving via sync are recorded silently. */
function useTrophyWatcher() {
  const stats = useStats();
  const unlocked = useMemo(() => evaluateAchievements(stats).filter((a) => a.unlocked), [stats]);
  const first = useRef(true);
  useEffect(() => {
    const isFirst = first.current;
    first.current = false;
    const seenRaw = localStorage.getItem(SEEN_KEY);
    const seen = new Set<string>(seenRaw ? JSON.parse(seenRaw) : []);
    const fresh = unlocked.filter((a) => !seen.has(a.def.id));
    // Announce only unlocks caused by a tap on this device after the app has loaded.
    if (fresh.length && !isFirst && store.get().source === 'local') {
      fresh.forEach((a) => showToast({ kind: 'trophy', trophy: a.def }, 6000));
    }
    if (fresh.length || seenRaw === null) {
      fresh.forEach((a) => seen.add(a.def.id));
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
    }
  }, [unlocked]);
}

function Toasts() {
  const toasts = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) =>
        t.kind === 'trophy' ? (
          <div className="toast trophy" key={t.id}>
            <Seal shape={t.trophy.shape} category={t.trophy.category} mark={t.trophy.mark} onToast />
            <div>
              <b>Trophy unlocked</b>
              <span>
                {t.trophy.name} · {t.trophy.description}
              </span>
            </div>
          </div>
        ) : (
          <div className="toast" key={t.id}>
            <div>
              <b>{t.title}</b>
              <span>{t.body}</span>
            </div>
            {t.undo && (
              <button
                className="btn mini"
                onClick={() => {
                  t.undo!();
                  dismissToast(t.id);
                }}
              >
                Undo
              </button>
            )}
          </div>
        ),
      )}
    </div>
  );
}

const PHASE_LABEL = { off: 'Local', 'signed-out': 'Sign in', idle: 'Synced', syncing: 'Syncing', offline: 'Offline', error: 'Sync error' } as const;

function Masthead() {
  const stats = useStats();
  const sync = useSync();
  const [theme, toggleTheme] = useTheme();
  return (
    <header className="masthead">
      <Link to="/" className="wordmark">
        Longbox<small>Reading log · Marvel Comics app</small>
      </Link>
      <nav className="primary" aria-label="Primary">
        <NavLink to="/" end>Index</NavLink>
        <NavLink to="/shelf">Shelf</NavLink>
        <NavLink to="/trophies">Trophies</NavLink>
        <NavLink to="/stats">Stats</NavLink>
      </nav>
      <div className="tally">
        <b>{fmt(stats.totalRead)}</b>
        <span>of {fmt(stats.totalIssues)} issues read</span>
        <div className="tally-tools">
          <Link to="/account" className="sync-chip" data-phase={sync.phase} title="Account and sync">
            <i aria-hidden="true" />
            {PHASE_LABEL[sync.phase]}
          </Link>
          <button className="btn mini" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>
    </header>
  );
}

export function App() {
  useTrophyWatcher();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="ink">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={2} seed={3} />
            <feDisplacementMap in="SourceGraphic" scale={2.2} />
          </filter>
        </defs>
      </svg>
      <div className="page">
        <Masthead />
        <main>
          <Routes>
            <Route path="/" element={<IndexPage />} />
            <Route path="/shelf" element={<ShelfPage />} />
            <Route path="/series/:id" element={<SeriesPage />} />
            <Route path="/trophies" element={<TrophiesPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="*" element={<IndexPage />} />
          </Routes>
        </main>
        <footer className="colophon note">
          <span>Longbox · an unofficial reading log</span>
          <span>Not affiliated with Marvel or WEBTOON</span>
        </footer>
      </div>
      <Toasts />
    </>
  );
}
