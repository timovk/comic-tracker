import raw from '../generated/catalog.json';
import type { Catalog, Issue, Series } from './types';

export const catalog = raw as Catalog;

export const seriesById = new Map<string, Series>(catalog.series.map((s) => [s.id, s]));

export const issueIndex = new Map<string, { issue: Issue; series: Series; index: number }>();
for (const s of catalog.series) s.issues.forEach((issue, index) => issueIndex.set(issue.id, { issue, series: s, index }));

export const totalIssues = issueIndex.size;

export const allCharacters = [...new Set(catalog.series.flatMap((s) => s.characters))].sort((a, b) => a.localeCompare(b));
export const allEvents = [...new Set(catalog.series.flatMap((s) => s.events))].sort((a, b) => a.localeCompare(b));

export const decadeOf = (year: number) => Math.floor(year / 10) * 10;
export const allDecades = [...new Set(catalog.series.map((s) => decadeOf(s.startYear)))].sort((a, b) => a - b);

export function yearsLabel(s: Series): string {
  if (s.ongoing) return `${s.startYear} – now`;
  if (s.endYear === undefined || s.endYear === s.startYear) return String(s.startYear);
  return `${s.startYear} – ${s.endYear}`;
}

export function displayTitle(s: Series): string {
  return s.volume ? `${s.title} (${s.startYear})` : s.title;
}

export type { Catalog, Issue, Series };
