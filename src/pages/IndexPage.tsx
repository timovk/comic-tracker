import { Link, useSearchParams } from 'react-router-dom';
import { allCharacters, allDecades, allEvents, catalog, decadeOf, yearsLabel } from '../catalog';
import { Cover } from '../ui/Cover';
import { fmt, pct, useStats, useTitle } from '../ui/hooks';

const REPO_GUIDE = 'https://github.com/timovk/comic-tracker/blob/main/ADDING-COMICS.md';
type Status = 'all' | 'unread' | 'reading' | 'done';

export function IndexPage() {
  useTitle('Index');
  const stats = useStats();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const character = params.get('character') ?? '';
  const event = params.get('event') ?? '';
  const decade = params.get('decade') ?? '';
  const status = (params.get('status') ?? 'all') as Status;

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const needle = q.trim().toLowerCase();
  const shown = catalog.series.filter((s) => {
    const sp = stats.perSeries.get(s.id)!;
    if (needle && !`${s.title} ${s.startYear} ${s.characters.join(' ')} ${s.events.join(' ')}`.toLowerCase().includes(needle)) return false;
    if (character && !s.characters.includes(character)) return false;
    if (event && !s.events.includes(event)) return false;
    if (decade && decadeOf(s.startYear) !== Number(decade)) return false;
    if (status === 'unread' && sp.read > 0) return false;
    if (status === 'reading' && (sp.read === 0 || sp.complete)) return false;
    if (status === 'done' && !sp.complete) return false;
    return true;
  });

  if (!catalog.series.length) {
    return (
      <>
        <h1 className="page-title">Index</h1>
        <div className="empty" style={{ marginTop: 30 }}>
          <h3>The long box is empty</h3>
          <p>Add a series by creating a file in catalog/series in the repository. The guide walks through it step by step.</p>
          <a className="btn primary" href={REPO_GUIDE} target="_blank" rel="noreferrer">
            How to add comics
          </a>
        </div>
      </>
    );
  }

  const counts = {
    all: catalog.series.length,
    unread: [...stats.perSeries.values()].filter((sp) => sp.read === 0).length,
    reading: stats.inProgressSeries.length,
    done: stats.completedSeries.length,
  };

  return (
    <>
      <h1 className="page-title">Index</h1>
      <p className="lede">
        {fmt(catalog.series.length)} series · {fmt(stats.totalIssues)} issues · {pct(stats.totalRead, stats.totalIssues)}% read
      </p>

      <div className="filters" role="search">
        <label className="field search">
          <span>Search</span>
          <input className="input" type="search" value={q} onChange={(e) => update('q', e.target.value)} placeholder="Title, character, event…" />
        </label>
        <label className="field">
          <span>Character</span>
          <select className="select" value={character} onChange={(e) => update('character', e.target.value)}>
            <option value="">All characters</option>
            {allCharacters.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Event</span>
          <select className="select" value={event} onChange={(e) => update('event', e.target.value)}>
            <option value="">All events</option>
            {allEvents.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Decade</span>
          <select className="select" value={decade} onChange={(e) => update('decade', e.target.value)}>
            <option value="">All decades</option>
            {allDecades.map((d) => (
              <option key={d} value={d}>
                {d}s
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="toolbar">
        <h2>{shown.length === catalog.series.length ? 'All series' : `${shown.length} shown`}</h2>
        <div className="seg push" role="group" aria-label="Reading status">
          {(['all', 'unread', 'reading', 'done'] as Status[]).map((k) => (
            <button key={k} aria-pressed={status === k} onClick={() => update('status', k)}>
              {k === 'all' ? 'All' : k === 'unread' ? 'Unread' : k === 'reading' ? 'Reading' : 'Done'} {counts[k]}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="empty">
          <h3>No matches</h3>
          <p>Nothing in the catalog fits those filters.</p>
          <button className="btn" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="series-grid">
          {shown.map((s) => {
            const sp = stats.perSeries.get(s.id)!;
            const p = pct(sp.read, sp.total);
            return (
              <Link key={s.id} to={`/series/${s.id}`} className="series-card">
                <Cover seed={s.id} title={s.title} label={`'${String(s.startYear).slice(2)}`} boxLabel="EST." src={s.cover} />
                {sp.complete && <span className="done-tag">Complete</span>}
                <h3>{s.title}</h3>
                <div className="sub">
                  <span>{yearsLabel(s)}</span>
                  <span>
                    {sp.read}/{sp.total}
                  </span>
                </div>
                <div className={`halftone-bar thin${sp.complete ? ' done' : ''}`} aria-label={`${p}% read`}>
                  <i style={{ '--p': `${p}%` } as React.CSSProperties} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
