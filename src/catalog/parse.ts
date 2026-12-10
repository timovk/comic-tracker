import { z } from 'zod';
import type { Catalog, Issue, Series } from './types';

/** File names become permanent series IDs: lowercase words joined by hyphens. */
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RANGE_RE = /^(\d+)\s*-\s*(\d+)$/;
const MAX_RANGE = 2000;

const year = z
  .number({ error: (iss) => (iss.input === undefined ? 'is required' : 'must be a plain number like 2021 (no quotes)') })
  .int().min(1939, 'must be 1939 or later').max(2100, 'looks wrong');
const text = z.string({ error: (iss) => (iss.input === undefined ? 'is required' : 'must be text') }).trim().min(1, 'cannot be empty');
const month = z
  .union([z.string(), z.number()])
  .transform(String)
  .refine((s) => /^\d{4}(-\d{2})?$/.test(s), 'must look like 2012 or 2012-08');

const issueObject = z
  .object({
    number: z.union([z.string(), z.number()]).transform(String).pipe(text),
    title: text.optional(),
    date: month.optional(),
    cover: z.url('must be a full https:// link').optional(),
  })
  .strict();

const issueEntry = z.union([z.number(), text, issueObject]);

export const seriesFileSchema = z
  .object({
    title: text,
    volume: z.union([z.number().int().positive(), text]).optional(),
    start_year: year,
    end_year: year.optional(),
    ongoing: z.boolean().optional(),
    characters: z.array(text).default([]),
    events: z.array(text).default([]),
    cover: z.url('must be a full https:// link').optional(),
    notes: z.string().optional(),
    issues: z
      .array(issueEntry, { error: (iss) => (iss.input === undefined ? 'is required' : 'must be a list, one issue or range per line starting with "- "') })
      .min(1, 'list at least one issue'),
  })
  .strict()
  .refine((s) => s.end_year === undefined || s.end_year >= s.start_year, {
    message: 'end_year cannot be before start_year',
    path: ['end_year'],
  });

export type SeriesFile = z.infer<typeof seriesFileSchema>;

export class CatalogError extends Error {}

/** Normalise an issue label into the stable part of its ID: "Annual 1" -> "annual-1". */
export function labelKey(label: string): string {
  return label.trim().toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');
}

function expandIssues(slug: string, entries: SeriesFile['issues']): Issue[] {
  const out: Issue[] = [];
  const add = (label: string, extra: Partial<Issue> = {}) => out.push({ id: `${slug}/${labelKey(label)}`, label, ...extra });

  entries.forEach((entry, i) => {
    if (typeof entry === 'number') {
      if (!Number.isInteger(entry) && !Number.isFinite(entry)) throw new CatalogError(`issues[${i}]: "${entry}" is not a valid issue number`);
      add(String(entry));
    } else if (typeof entry === 'string') {
      const m = RANGE_RE.exec(entry);
      if (m) {
        const from = Number(m[1]);
        const to = Number(m[2]);
        if (to < from) throw new CatalogError(`issues[${i}]: range "${entry}" runs backwards`);
        if (to - from + 1 > MAX_RANGE) throw new CatalogError(`issues[${i}]: range "${entry}" is larger than ${MAX_RANGE} issues`);
        for (let n = from; n <= to; n++) add(String(n));
      } else {
        add(entry.trim());
      }
    } else {
      add(entry.number, {
        ...(entry.title && { title: entry.title }),
        ...(entry.date && { date: entry.date }),
        ...(entry.cover && { cover: entry.cover }),
      });
    }
  });

  const seen = new Map<string, string>();
  for (const issue of out) {
    const prev = seen.get(issue.id);
    if (prev !== undefined) {
      const clash = prev === issue.label ? '' : ` (clashes with "${prev}")`;
      throw new CatalogError(`issue "${issue.label}" is listed more than once${clash}`);
    }
    seen.set(issue.id, issue.label);
  }
  return out;
}

function formatZodError(err: z.ZodError): string {
  return err.issues
    .map((iss) => {
      const where = iss.path.length ? iss.path.map((p) => (typeof p === 'number' ? `[${p}]` : p)).join('.').replace(/\.\[/g, '[') : 'file';
      if (iss.code === 'unrecognized_keys') return `${where}: unknown field(s) ${iss.keys.map((k) => `"${k}"`).join(', ')} — check the spelling`;
      return `${where}: ${iss.message}`;
    })
    .join('\n  ');
}

/** Validate one parsed YAML document and turn it into a Series. Throws CatalogError with a readable message. */
export function parseSeries(slug: string, raw: unknown): Series {
  if (!SLUG_RE.test(slug)) {
    throw new CatalogError(`file name "${slug}" must be lowercase letters, numbers and hyphens only (e.g. hawkeye-2012)`);
  }
  if (raw === null || typeof raw !== 'object') throw new CatalogError('file is empty or not in key: value form');
  const result = seriesFileSchema.safeParse(raw);
  if (!result.success) throw new CatalogError(formatZodError(result.error));
  const f = result.data;
  return {
    id: slug,
    title: f.title,
    ...(f.volume !== undefined && { volume: String(f.volume) }),
    startYear: f.start_year,
    ...(f.end_year !== undefined && { endYear: f.end_year }),
    ongoing: f.ongoing ?? f.end_year === undefined,
    characters: f.characters,
    events: f.events,
    ...(f.cover && { cover: f.cover }),
    issues: expandIssues(slug, f.issues),
  };
}

export function buildCatalog(series: Series[]): Catalog {
  const sorted = [...series].sort((a, b) => a.title.localeCompare(b.title) || a.startYear - b.startYear);
  return { generatedAt: new Date().toISOString(), series: sorted };
}
