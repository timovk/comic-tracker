import { Link } from 'react-router-dom';
import { issueIndex } from '../catalog';
import { localDay } from '../achievements/stats';
import { useStore } from '../state/store';
import { fmt, pct, stampDate, useStats, useTitle } from '../ui/hooks';

const WEEKS = 16;

function Bars({ rows, fill }: { rows: [string, number][]; fill: string }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <div className="bars">
      {rows.map(([name, n]) => (
        <div className="bar-row" key={name}>
          <span className="name">{name}</span>
          <div className="halftone-bar thin" style={{ '--fill': fill } as React.CSSProperties}>
            <i style={{ '--p': `${pct(n, max)}%` } as React.CSSProperties} />
          </div>
          <span className="n">{fmt(n)}</span>
        </div>
      ))}
    </div>
  );
}

export function StatsPage() {
  useTitle('Stats');
  const stats = useStats();
  const progress = useStore((s) => s.progress);

  // Calendar: WEEKS columns of Monday..Sunday ending this week.
  const today = new Date();
  const start = new Date(today);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const day = localDay(d);
    const n = stats.byDay.get(day) ?? 0;
    return { day, n, future: d > today, level: n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : 3 };
  });

  const decades = stats.decadesInCatalog.map((d) => [`${d}s`, stats.byDecade.get(d) ?? 0] as [string, number]);
  const characters = [...stats.byCharacter].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const recent = Object.entries(progress)
    .filter(([id, r]) => r.read && r.readAt && issueIndex.has(id))
    .sort((a, b) => (b[1].readAt! > a[1].readAt! ? 1 : -1))
    .slice(0, 12);

  return (
    <>
      <h1 className="page-title">Stats</h1>
      <div className="figures">
        <div className="figure">
          <b>{fmt(stats.totalRead)}</b>
          <span>Issues read · {pct(stats.totalRead, stats.totalIssues)}%</span>
        </div>
        <div className="figure">
          <b>{stats.completedSeries.length}</b>
          <span>Series finished</span>
        </div>
        <div className="figure">
          <b>{stats.currentStreak}</b>
          <span>Day streak</span>
        </div>
        <div className="figure">
          <b>{stats.longestStreak}</b>
          <span>Best streak</span>
        </div>
      </div>

      <h2 className="panel-title">
        Reading calendar <small>Last {WEEKS} weeks</small>
      </h2>
      <div className="calendar" role="img" aria-label={`Reading activity over the last ${WEEKS} weeks`}>
        {cells.map((c) => (
          <i key={c.day} data-l={c.level} className={c.future ? 'future' : undefined} title={`${c.day}: ${c.n} issue${c.n === 1 ? '' : 's'}`} />
        ))}
      </div>
      <div className="legend">
        Less <i style={{ border: '1.5px solid var(--ink)' }} />
        <i data-l="1" className="calendar-swatch" style={{ border: '1.5px solid var(--ink)', background: 'radial-gradient(circle, var(--ink) 25%, transparent 30%) 0 0 / 5px 5px' }} />
        <i style={{ border: '1.5px solid var(--ink)', background: 'radial-gradient(circle, var(--ink) 42%, transparent 47%) 0 0 / 5px 5px' }} />
        <i style={{ border: '1.5px solid var(--ink)', background: 'var(--ink)' }} /> More
      </div>
      <p className="note">Only issues stamped one at a time are dated. Bulk marks count towards totals, not the calendar.</p>

      <div className="two-col">
        <section>
          <h2 className="panel-title">
            By decade <small>Series start year</small>
          </h2>
          {decades.length ? <Bars rows={decades} fill="var(--red)" /> : <p className="note">No series yet.</p>}
        </section>
        <section>
          <h2 className="panel-title">
            Top characters <small>Issues read</small>
          </h2>
          {characters.length ? <Bars rows={characters} fill="var(--blue)" /> : <p className="note">Read something to see who you follow most.</p>}
        </section>
      </div>

      <h2 className="panel-title">
        Recently stamped <small>Dated reads</small>
      </h2>
      {recent.length ? (
        <ul className="recent">
          {recent.map(([id, r]) => {
            const { issue, series } = issueIndex.get(id)!;
            return (
              <li key={id}>
                <Link to={`/series/${series.id}`}>
                  {series.title} #{issue.label}
                </Link>
                <span>{stampDate(r.readAt!)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="note">Nothing stamped yet.</p>
      )}
    </>
  );
}
