import { describe, expect, it } from 'vitest';
import { buildCatalog, CatalogError, parseSeries } from './catalog/parse';
import { applyMark, mergeProgress, wins, type Progress } from './state/merge';
import { computeStats } from './achievements/stats';
import { evaluateAchievements } from './achievements/definitions';

const base = { title: 'Hawkeye', start_year: 2012, end_year: 2015, issues: ['1-3', 'Annual 1'] };

describe('catalog parsing', () => {
  it('expands ranges and keeps single issues in order', () => {
    const s = parseSeries('hawkeye-2012', base);
    expect(s.issues.map((i) => i.label)).toEqual(['1', '2', '3', 'Annual 1']);
    expect(s.issues.map((i) => i.id)).toEqual(['hawkeye-2012/1', 'hawkeye-2012/2', 'hawkeye-2012/3', 'hawkeye-2012/annual-1']);
    expect(s.ongoing).toBe(false);
  });

  it('treats a missing end_year as ongoing', () => {
    const { end_year, ...rest } = base;
    void end_year;
    expect(parseSeries('x', rest).ongoing).toBe(true);
  });

  it('accepts numbers and detailed issue entries', () => {
    const s = parseSeries('x', { ...base, issues: [0, 25.1, { number: 26, title: 'Pizza Dog', date: '2013-05' }] });
    expect(s.issues.map((i) => i.label)).toEqual(['0', '25.1', '26']);
    expect(s.issues[2]).toMatchObject({ title: 'Pizza Dog', date: '2013-05' });
  });

  it('rejects bad file names, duplicates, backwards ranges and typos with readable messages', () => {
    expect(() => parseSeries('Hawkeye 2012', base)).toThrow(/lowercase/);
    expect(() => parseSeries('x', { ...base, issues: ['1-3', 2] })).toThrow(/more than once/);
    expect(() => parseSeries('x', { ...base, issues: ['5-1'] })).toThrow(/backwards/);
    expect(() => parseSeries('x', { ...base, titel: 'oops' })).toThrow(/unknown field.*titel/);
    expect(() => parseSeries('x', { ...base, start_year: 2016 })).toThrow(/end_year/);
    expect(() => parseSeries('x', { title: 'No issues', start_year: 2000 })).toThrow(CatalogError);
  });
});

describe('sync merge', () => {
  it('newest change wins regardless of direction', () => {
    const local: Progress = { a: { read: true, readAt: null, updatedAt: 10 }, b: { read: true, readAt: null, updatedAt: 30 } };
    const remote: Progress = { a: { read: false, readAt: null, updatedAt: 20 }, b: { read: false, readAt: null, updatedAt: 25 } };
    const { merged, changed } = mergeProgress(local, remote);
    expect(merged.a.read).toBe(false);
    expect(merged.b.read).toBe(true);
    expect(changed).toEqual(['a']);
  });

  it('is order-independent (two devices converge)', () => {
    const x: Progress = { a: { read: true, readAt: null, updatedAt: 5 } };
    const y: Progress = { a: { read: false, readAt: null, updatedAt: 5 } };
    expect(mergeProgress(x, y).merged).toEqual(mergeProgress(y, x).merged);
    expect(wins(y.a, undefined)).toBe(true);
  });

  it('marks only issues that change, dates single taps and not bulk marks', () => {
    const start: Progress = { a: { read: true, readAt: '2026-01-01T00:00:00.000Z', updatedAt: 1 } };
    const { next, previous } = applyMark(start, ['a', 'b', 'c'], true, { now: 1000, dated: false });
    expect(Object.keys(previous)).toEqual(['b', 'c']);
    expect(next.a.readAt).toBe('2026-01-01T00:00:00.000Z');
    expect(next.b.readAt).toBeNull();
    expect(next.c.updatedAt).toBeGreaterThan(next.b.updatedAt);
    const tapped = applyMark(next, ['a'], false, { now: 2000, dated: true }).next;
    expect(tapped.a).toEqual({ read: false, readAt: null, updatedAt: 2000 });
  });
});

describe('stats and achievements', () => {
  const catalog = buildCatalog([
    parseSeries('one', { title: 'One', start_year: 1963, end_year: 1964, characters: ['Hulk'], events: ['Big'], issues: ['1-3'] }),
    parseSeries('two', { title: 'Two', start_year: 2019, end_year: 2019, characters: ['Hulk', 'Thor'], events: ['Big'], issues: ['1-2'] }),
  ]);
  const at = (d: string) => ({ read: true, readAt: new Date(d).toISOString(), updatedAt: 1 });

  it('counts progress, completions, events and streaks', () => {
    const progress: Progress = {
      'one/1': at('2026-03-01T12:00'),
      'one/2': at('2026-03-02T12:00'),
      'one/3': at('2026-03-03T12:00'),
      'two/1': { read: true, readAt: null, updatedAt: 1 }, // bulk-marked: counts as read, not for streaks
    };
    const s = computeStats(catalog, progress, new Date('2026-03-04T09:00'));
    expect(s.totalRead).toBe(4);
    expect(s.completedSeries.map((x) => x.series.id)).toEqual(['one']);
    expect(s.perSeries.get('two')!.nextIndex).toBe(1);
    expect(s.completedEvents).toEqual([]);
    expect(s.longestStreak).toBe(3);
    expect(s.currentStreak).toBe(3); // read yesterday, so still alive this morning
    expect(s.byCharacter.get('Hulk')).toBe(4);
    expect(s.byDay.size).toBe(3);

    const done = computeStats(catalog, { ...progress, 'two/2': at('2026-03-10T02:30') });
    expect(done.completedEvents).toEqual(['Big']);
    const unlocked = evaluateAchievements(done).filter((a) => a.unlocked).map((a) => a.def.id);
    expect(unlocked).toEqual(expect.arrayContaining(['read-1', 'complete-1', 'event-1', 'every-decade', 'silver-age', 'night-owl']));
    expect(unlocked).not.toContain('read-10');
  });
});
