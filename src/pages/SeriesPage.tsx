import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { seriesById, yearsLabel } from '../catalog';
import { isRead, store, useStore } from '../state/store';
import { Cover } from '../ui/Cover';
import { pct, stampDate, useStats, useTitle } from '../ui/hooks';
import { showToast } from '../ui/toast';

type Filter = 'all' | 'unread' | 'read';

export function SeriesPage() {
  const { id = '' } = useParams();
  const series = seriesById.get(id);
  useTitle(series?.title ?? 'Not found');
  const progress = useStore((s) => s.progress);
  const stats = useStats();
  const [filter, setFilter] = useState<Filter>('all');
  const [just, setJust] = useState<string | null>(null);
  const [upTo, setUpTo] = useState('');

  if (!series) {
    return (
      <div className="empty" style={{ marginTop: 40 }}>
        <h3>Series not found</h3>
        <p>It may have been renamed or removed from the catalog.</p>
        <Link className="btn" to="/">
          Back to the index
        </Link>
      </div>
    );
  }

  const sp = stats.perSeries.get(series.id)!;
  const next = sp.nextIndex >= 0 ? series.issues[sp.nextIndex] : undefined;
  const p = pct(sp.read, sp.total);
  const readCount = sp.read;
  const shown = series.issues
    .map((issue, index) => ({ issue, index }))
    .filter(({ issue }) => (filter === 'all' ? true : filter === 'read' ? isRead(progress, issue.id) : !isRead(progress, issue.id)));

  const bulk = (ids: string[], read: boolean, what: string) => {
    const undo = store.mark(ids, read, false);
    if (undo) showToast({ kind: 'info', title: read ? 'Marked read' : 'Marked unread', body: what, undo }, 7000);
  };

  const toggle = (issueId: string, index: number, shift: boolean) => {
    if (shift) {
      bulk(series.issues.slice(0, index + 1).map((i) => i.id), true, `${series.title} up to #${series.issues[index].label}`);
      return;
    }
    store.mark([issueId], !isRead(progress, issueId), true);
    setJust(issueId);
  };

  const [first, ...rest] = series.title.split(' ');
  return (
    <>
      <div className="crumbs">
        <Link to="/">Index</Link> / {series.characters[0] ?? 'Series'} / {series.startYear}
      </div>
      <section className="series-head">
        <div>
          <h1 className="page-title" style={{ marginTop: 0 }}>
            {rest.length ? (
              <>
                {first} <span className="nw">{rest.join(' ')}</span>
              </>
            ) : (
              <span className="nw">{first}</span>
            )}
            {series.volume && <span className="vol">Vol. {series.volume}</span>}
          </h1>
          <div className="meta">
            <span>{yearsLabel(series)}</span>
            <span>
              {series.issues.length} issue{series.issues.length === 1 ? '' : 's'}
            </span>
            <span>{series.ongoing ? 'Ongoing' : 'Finished run'}</span>
            {series.events.map((e) => (
              <span key={e}>Event: {e}</span>
            ))}
          </div>
          {sp.complete && <div className="complete-banner">Complete run</div>}
        </div>
        <aside className="progress-box" aria-label="Series progress">
          <div className="row">
            <span className="lbl">Run progress</span>
            <span className="lbl">{next ? `Next: #${next.label}` : 'All read'}</span>
          </div>
          <div className="row" style={{ marginTop: 6 }}>
            <span className="big">
              {readCount}
              <small> / {sp.total}</small>
            </span>
            <span className="big" style={{ fontSize: 30 }}>
              {p}%
            </span>
          </div>
          <div className={`halftone-bar${sp.complete ? ' done' : ''}`} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ '--p': `${p}%` } as React.CSSProperties} />
          </div>
          <div className="actions">
            {next ? (
              <button className="btn primary" onClick={() => toggle(next.id, sp.nextIndex, false)}>
                Read #{next.label}
              </button>
            ) : (
              <button className="btn" onClick={() => bulk(series.issues.map((i) => i.id), false, `All of ${series.title}`)}>
                Clear all
              </button>
            )}
            {!sp.complete && (
              <button className="btn" onClick={() => bulk(series.issues.map((i) => i.id), true, `All of ${series.title}`)}>
                Mark all
              </button>
            )}
          </div>
          <form
            className="upto"
            onSubmit={(e) => {
              e.preventDefault();
              const idx = series.issues.findIndex((i) => i.id === upTo);
              if (idx >= 0) bulk(series.issues.slice(0, idx + 1).map((i) => i.id), true, `${series.title} up to #${series.issues[idx].label}`);
            }}
          >
            <label className="sr-only" htmlFor="upto">
              Mark read up to issue
            </label>
            <select id="upto" className="select" value={upTo} onChange={(e) => setUpTo(e.target.value)}>
              <option value="">Mark read up to…</option>
              {series.issues.map((i) => (
                <option key={i.id} value={i.id}>
                  #{i.label}
                </option>
              ))}
            </select>
            <button className="btn" disabled={!upTo}>
              Go
            </button>
          </form>
        </aside>
      </section>

      <div className="toolbar">
        <h2>Issues</h2>
        <div className="seg push" role="group" aria-label="Filter issues">
          <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            All {sp.total}
          </button>
          <button aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>
            Unread {sp.total - readCount}
          </button>
          <button aria-pressed={filter === 'read'} onClick={() => setFilter('read')}>
            Read {readCount}
          </button>
        </div>
      </div>
      <p className="note" style={{ margin: '-6px 0 18px' }}>
        Tap a cover to stamp it read.
        <span className="pointer-only"> Shift-click marks everything up to that issue.</span>
        <span className="touch-only"> Use “Mark read up to” to fill in a run you've already read.</span>
      </p>

      <section className="wall" aria-label="Issues">
        {shown.map(({ issue, index }) => {
          const rec = progress[issue.id];
          const read = rec?.read === true;
          const isNext = next?.id === issue.id;
          return (
            <article key={issue.id} className={`issue${read ? ' read' : ''}${isNext ? ' next' : ''}${just === issue.id ? ' just' : ''}`}>
              {isNext && <span className="next-tab">Up next</span>}
              <Cover seed={issue.id} title={series.title} label={issue.label} src={issue.cover}>
                {read && (
                  <div className="stamp">
                    Read{rec.readAt && <small>{stampDate(rec.readAt)}</small>}
                  </div>
                )}
              </Cover>
              <div className="cap">
                <b>#{issue.label}</b>
                <span>{read ? 'Read' : issue.date ?? 'Unread'}</span>
              </div>
              <button
                className="hit"
                aria-pressed={read}
                aria-label={`${series.title} #${issue.label}${issue.title ? `, ${issue.title}` : ''}: ${read ? 'read' : 'unread'}`}
                onClick={(e) => toggle(issue.id, index, e.shiftKey)}
              />
            </article>
          );
        })}
      </section>
    </>
  );
}
