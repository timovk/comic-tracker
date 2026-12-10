import { useEffect, useMemo, useState } from 'react';
import { catalog } from '../catalog';
import { computeStats } from '../achievements/stats';
import { useStore } from '../state/store';

/** Reading stats for the current progress, recomputed only when progress changes. */
export function useStats() {
  const progress = useStore((s) => s.progress);
  return useMemo(() => computeStats(catalog, progress), [progress]);
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} — Longbox` : 'Longbox';
  }, [title]);
}

type Theme = 'light' | 'dark';
const THEME_KEY = 'longbox:theme';

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem(THEME_KEY) as Theme | null;
    return saved ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#13110F' : '#161311');
  }, [theme]);
  const toggle = () =>
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      return next;
    });
  return [theme, toggle];
}

export const fmt = (n: number) => n.toLocaleString('en-US');
export const pct = (read: number, total: number) => (total ? Math.round((read / total) * 100) : 0);

/** Short date for stamps: "4 Mar 26". */
export function stampDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`;
}
