import type { Catalog, Series } from '../catalog/types';
import type { Progress } from '../state/merge';

export interface SeriesProgress {
  series: Series;
  read: number;
  total: number;
  complete: boolean;
  /** First unread issue in reading order, if any. */
  nextIndex: number;
}

export interface ReadingStats {
  totalRead: number;
  totalIssues: number;
  perSeries: Map<string, SeriesProgress>;
  completedSeries: SeriesProgress[];
  inProgressSeries: SeriesProgress[];
  /** Read issues per character tag (an issue counts for every character on its series). */
  byCharacter: Map<string, number>;
  /** Read issues per decade of the series' start year. */
  byDecade: Map<number, number>;
  decadesInCatalog: number[];
  /** Events whose every series is complete. */
  completedEvents: string[];
  /** Dated reads per local day "YYYY-MM-DD". Bulk marks have no date and are not counted. */
  byDay: Map<string, number>;
  bestDay: number;
  longestStreak: number;
  currentStreak: number;
  readIssueLabels: { label: string; seriesId: string }[];
  readTimes: Date[];
}

export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function computeStats(catalog: Catalog, progress: Progress, today: Date = new Date()): ReadingStats {
  const perSeries = new Map<string, SeriesProgress>();
  const byCharacter = new Map<string, number>();
  const byDecade = new Map<number, number>();
  const byDay = new Map<string, number>();
  const readIssueLabels: ReadingStats['readIssueLabels'] = [];
  const readTimes: Date[] = [];
  let totalRead = 0;
  let totalIssues = 0;

  for (const s of catalog.series) {
    let read = 0;
    let nextIndex = -1;
    s.issues.forEach((issue, i) => {
      const rec = progress[issue.id];
      if (rec?.read) {
        read++;
        readIssueLabels.push({ label: issue.label, seriesId: s.id });
        if (rec.readAt) {
          const t = new Date(rec.readAt);
          readTimes.push(t);
          const day = localDay(t);
          byDay.set(day, (byDay.get(day) ?? 0) + 1);
        }
      } else if (nextIndex === -1) nextIndex = i;
    });
    totalRead += read;
    totalIssues += s.issues.length;
    perSeries.set(s.id, { series: s, read, total: s.issues.length, complete: read === s.issues.length, nextIndex });
    if (read) {
      for (const c of s.characters) byCharacter.set(c, (byCharacter.get(c) ?? 0) + read);
      const dec = Math.floor(s.startYear / 10) * 10;
      byDecade.set(dec, (byDecade.get(dec) ?? 0) + read);
    }
  }

  const all = [...perSeries.values()];
  const eventSeries = new Map<string, SeriesProgress[]>();
  for (const sp of all) for (const e of sp.series.events) eventSeries.set(e, [...(eventSeries.get(e) ?? []), sp]);
  const completedEvents = [...eventSeries].filter(([, list]) => list.every((sp) => sp.complete)).map(([e]) => e);

  // Streaks over days with at least one dated read.
  const days = [...byDay.keys()].map(dayNumber).sort((a, b) => a - b);
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }
  const daySet = new Set(days);
  let currentStreak = 0;
  let cursor = dayNumber(localDay(today));
  if (!daySet.has(cursor)) cursor -= 1; // a streak is still alive if you read yesterday but not yet today
  while (daySet.has(cursor)) {
    currentStreak++;
    cursor--;
  }

  return {
    totalRead,
    totalIssues,
    perSeries,
    completedSeries: all.filter((sp) => sp.complete),
    inProgressSeries: all.filter((sp) => sp.read > 0 && !sp.complete),
    byCharacter,
    byDecade,
    decadesInCatalog: [...new Set(catalog.series.map((s) => Math.floor(s.startYear / 10) * 10))].sort((a, b) => a - b),
    completedEvents,
    byDay,
    bestDay: Math.max(0, ...byDay.values()),
    longestStreak,
    currentStreak,
    readIssueLabels,
    readTimes,
  };
}
