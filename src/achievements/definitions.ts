import type { ReadingStats } from './stats';

export type Category = 'milestone' | 'completion' | 'character' | 'era' | 'habit' | 'secret';
export type SealShape = 'burst' | 'frame' | 'diamond' | 'ring' | 'ticket' | 'star';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: Category;
  shape: SealShape;
  /** Short text printed inside the seal. */
  mark: string;
  /** Hidden trophies show as "???" until unlocked. */
  hidden?: boolean;
  /** Returns [current, target]. Unlocked when current >= target. */
  measure: (s: ReadingStats) => [number, number];
}

const milestone = (id: string, name: string, n: number, mark: string): Achievement => ({
  id,
  name,
  description: `Read ${n.toLocaleString('en-US')} issue${n === 1 ? '' : 's'}`,
  category: 'milestone',
  shape: 'burst',
  mark,
  measure: (s) => [s.totalRead, n],
});

const maxOf = (m: Map<unknown, number>) => Math.max(0, ...m.values());

export const ACHIEVEMENTS: Achievement[] = [
  milestone('read-1', 'First appearance', 1, '#1'),
  milestone('read-10', 'Double digits', 10, '10'),
  milestone('read-100', 'Centennial', 100, '100'),
  milestone('read-500', 'Five hundred', 500, '500'),
  milestone('read-1000', 'Four figures', 1000, '1K'),
  milestone('read-5000', 'Long box legend', 5000, '5K'),

  {
    id: 'complete-1',
    name: 'Cover to cover',
    description: 'Finish any series',
    category: 'completion',
    shape: 'frame',
    mark: 'RUN',
    measure: (s) => [s.completedSeries.length, 1],
  },
  {
    id: 'complete-5',
    name: 'Box set',
    description: 'Finish 5 series',
    category: 'completion',
    shape: 'frame',
    mark: '×5',
    measure: (s) => [s.completedSeries.length, 5],
  },
  {
    id: 'complete-25',
    name: 'Completist',
    description: 'Finish 25 series',
    category: 'completion',
    shape: 'frame',
    mark: '×25',
    measure: (s) => [s.completedSeries.length, 25],
  },
  {
    id: 'event-1',
    name: 'Crossover survivor',
    description: 'Finish every series in an event',
    category: 'completion',
    shape: 'frame',
    mark: 'EVENT',
    measure: (s) => [s.completedEvents.length, 1],
  },
  {
    id: 'long-run',
    name: 'Marathon run',
    description: 'Finish a series of 100+ issues',
    category: 'completion',
    shape: 'frame',
    mark: '100+',
    measure: (s) => [s.completedSeries.some((sp) => sp.total >= 100) ? 1 : 0, 1],
  },

  {
    id: 'char-25',
    name: 'Fan favourite',
    description: 'Read 25 issues featuring one character',
    category: 'character',
    shape: 'diamond',
    mark: '25',
    measure: (s) => [maxOf(s.byCharacter), 25],
  },
  {
    id: 'char-100',
    name: 'True believer',
    description: 'Read 100 issues featuring one character',
    category: 'character',
    shape: 'diamond',
    mark: '100',
    measure: (s) => [maxOf(s.byCharacter), 100],
  },
  {
    id: 'cast-10',
    name: 'Ensemble cast',
    description: 'Read issues featuring 10 different characters',
    category: 'character',
    shape: 'diamond',
    mark: '10',
    measure: (s) => [s.byCharacter.size, 10],
  },

  {
    id: 'every-decade',
    name: 'Every decade',
    description: 'Read a series from every decade in your catalog',
    category: 'era',
    shape: 'ring',
    mark: 'ALL',
    measure: (s) => [s.decadesInCatalog.filter((d) => s.byDecade.has(d)).length, Math.max(1, s.decadesInCatalog.length)],
  },
  {
    id: 'silver-age',
    name: 'Silver age',
    description: 'Read a series that started before 1970',
    category: 'era',
    shape: 'ring',
    mark: "'60s",
    measure: (s) => [[...s.byDecade.keys()].some((d) => d < 1970) ? 1 : 0, 1],
  },
  {
    id: 'modern-age',
    name: 'Fresh ink',
    description: 'Read a series that started in the 2020s',
    category: 'era',
    shape: 'ring',
    mark: "'20s",
    measure: (s) => [[...s.byDecade.keys()].some((d) => d >= 2020) ? 1 : 0, 1],
  },

  {
    id: 'binge-10',
    name: 'Binge night',
    description: 'Read 10 issues in one day',
    category: 'habit',
    shape: 'ticket',
    mark: '10',
    measure: (s) => [s.bestDay, 10],
  },
  {
    id: 'streak-7',
    name: 'Weekly pull',
    description: 'Read on 7 days in a row',
    category: 'habit',
    shape: 'ticket',
    mark: '7D',
    measure: (s) => [s.longestStreak, 7],
  },
  {
    id: 'streak-30',
    name: 'Subscriber',
    description: 'Read on 30 days in a row',
    category: 'habit',
    shape: 'ticket',
    mark: '30D',
    measure: (s) => [s.longestStreak, 30],
  },

  {
    id: 'night-owl',
    name: 'Night owl',
    description: 'Mark an issue read between midnight and 4 a.m.',
    category: 'secret',
    shape: 'star',
    mark: '3AM',
    hidden: true,
    measure: (s) => [s.readTimes.some((t) => t.getHours() < 4) ? 1 : 0, 1],
  },
  {
    id: 'giant-size',
    name: 'Giant-size',
    description: 'Read an issue #100',
    category: 'secret',
    shape: 'star',
    mark: '#100',
    hidden: true,
    measure: (s) => [s.readIssueLabels.some((r) => r.label === '100') ? 1 : 0, 1],
  },
  {
    id: 'annual',
    name: 'Annual report',
    description: 'Read an Annual',
    category: 'secret',
    shape: 'star',
    mark: 'ANN',
    hidden: true,
    measure: (s) => [s.readIssueLabels.some((r) => /annual/i.test(r.label)) ? 1 : 0, 1],
  },
  {
    id: 'first-issues',
    name: 'Jumping-on point',
    description: 'Read issue #1 of 10 different series',
    category: 'secret',
    shape: 'star',
    mark: '#1×10',
    hidden: true,
    measure: (s) => [new Set(s.readIssueLabels.filter((r) => r.label === '1').map((r) => r.seriesId)).size, 10],
  },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  milestone: 'Milestones',
  completion: 'Completion',
  character: 'Characters',
  era: 'Eras',
  habit: 'Habits',
  secret: 'Secret',
};

export interface AchievementResult {
  def: Achievement;
  current: number;
  target: number;
  unlocked: boolean;
}

export function evaluateAchievements(stats: ReadingStats): AchievementResult[] {
  return ACHIEVEMENTS.map((def) => {
    const [current, target] = def.measure(stats);
    return { def, current: Math.min(current, target), target, unlocked: current >= target };
  });
}
