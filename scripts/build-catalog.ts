/**
 * Reads every catalog/series/*.yml file, validates it, and writes src/generated/catalog.json.
 * Run with `npm run catalog`. Exits non-zero with a readable list of problems if any file is invalid.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { buildCatalog, CatalogError, parseSeries } from '../src/catalog/parse';
import type { Series } from '../src/catalog/types';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'catalog', 'series');
const outFile = join(root, 'src', 'generated', 'catalog.json');

const files = readdirSync(dir).filter((f) => !f.startsWith('_') && !f.startsWith('.')).sort();
const series: Series[] = [];
const problems: string[] = [];

for (const file of files) {
  const ext = extname(file);
  const rel = `catalog/series/${file}`;
  if (ext !== '.yml' && ext !== '.yaml') {
    problems.push(`${rel}\n  only .yml files belong in this folder`);
    continue;
  }
  try {
    const raw = parseYaml(readFileSync(join(dir, file), 'utf8'));
    series.push(parseSeries(basename(file, ext), raw));
  } catch (e) {
    const msg = e instanceof CatalogError ? e.message : `could not read the YAML: ${(e as Error).message.split('\n')[0]}`;
    problems.push(`${rel}\n  ${msg}`);
  }
}

if (problems.length) {
  console.error(`\nCatalog has ${problems.length} problem(s):\n\n${problems.join('\n\n')}\n`);
  process.exit(1);
}

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(buildCatalog(series)));
const issues = series.reduce((n, s) => n + s.issues.length, 0);
console.log(`Catalog OK: ${series.length} series, ${issues} issues -> src/generated/catalog.json`);
