import { Link } from 'react-router-dom';
import { yearsLabel } from '../catalog';
import type { SeriesProgress } from '../achievements/stats';
import { store, useStore } from '../state/store';
import { Cover } from '../ui/Cover';
import { pct, useStats, useTitle } from '../ui/hooks';

const SPINE_COLORS = ['--red', '--blue', '--yellow', '--ink'];

function lastTouched(sp: SeriesProgress, progress: ReturnType<typeof store.get>['progress']) {
  let t = 0;
  for (const i of sp.series.issues) t = Math.max(t, progress[i.id]?.updatedAt ?? 0);
  return t;
}

export function ShelfPage() {
  useTitle('Shelf');
  const stats = useStats();
  const progress = useStore((s) => s.progress);
  const reading = [...stats.inProgressSeries].sort((a, b) => lastTouched(b, progress) - lastTouched(a, progress));
  const box = [...stats.inProgressSeries, ...stats.completedSeries].sort((a, b) => a.series.startYear - b.series.startYear || a.series.title.localeCompare(b.series.title));

  return (
    <>
      <h1 className="page-title">Shelf</h1>
      <p className="lede">
        {reading.length} run{reading.length === 1 ? '' : 's'} in progress · {stats.completedSeries.length} complete
      </p>

      <h2 className="panel-title">
        Up next <small>Most recent first</small>
      </h2>
      {reading.length === 0 ? (
        <div className="empty">
          <h3>Nothing on the shelf yet</h3>
          <p>Start a series from the index and it will wait for you here with the next issue ready to stamp.</p>
          <Link className="btn primary" to="/">
            Browse the index
          </Link>
        </div>
      ) : (
        <div className="upnext">
          {reading.map((sp) => {
            const next = sp.series.issues[sp.nextIndex];
            return (
              <article className="upnext-card" key={sp.series.id}>
                <Link to={`/series/${sp.series.id}`} tabIndex={-1} aria-hidden="true">
                  <Cover seed={next.id} title={sp.series.title} label={next.label} src={next.cover} />
                </Link>
                <div className="body">
                  <div>
                    <h3>
                      <Link to={`/series/${sp.series.id}`}>{sp.series.title}</Link>
                    </h3>
                    <div className="sub">
                      {yearsLabel(sp.series)} · {sp.read}/{sp.total} read
                    </div>
                  </div>
                  <div className="halftone-bar thin">
                    <i style={{ '--p': `${pct(sp.read, sp.total)}%` } as React.CSSProperties} />
                  </div>
                  <button className="btn primary" onClick={() => store.mark([next.id], true, true)}>
                    Read #{next.label}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {box.length > 0 && (
        <>
          <h2 className="panel-title">
            The long box <small>Every run you've started</small>
          </h2>
          <div className="longbox">
            {box.map((sp, i) => {
              const p = pct(sp.read, sp.total);
              const style = {
                '--h': `${72 + (i * 7) % 4 * 7}%`,
                '--p': `${p}%`,
                '--sc': `var(${SPINE_COLORS[i % SPINE_COLORS.length]})`,
                '--dot': `${18 + p * 0.3}%`,
              } as React.CSSProperties;
              return (
                <Link key={sp.series.id} to={`/series/${sp.series.id}`} className={`spine${sp.complete ? ' done' : ''}`} style={style} aria-label={`${sp.series.title}: ${p}% read`}>
                  <div className="fill" />
                  <span className="name">{sp.series.title}</span>
                  <span className="pct">{p}%</span>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
