import { useSyncExternalStore } from 'react';
import { applyMark, mergeProgress, type Progress, type ReadRecord } from './merge';

const KEY_PROGRESS = 'longbox:progress:v1';
const KEY_PENDING = 'longbox:pending:v1';

function load<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: progress stays in memory and still syncs */
  }
}

export type ChangeSource = 'local' | 'remote' | 'init';

interface State {
  progress: Progress;
  /** Issue IDs changed on this device and not yet confirmed by the server. */
  pending: string[];
  source: ChangeSource;
}

let state: State = {
  progress: load<Progress>(KEY_PROGRESS, {}),
  pending: load<string[]>(KEY_PENDING, []),
  source: 'init',
};
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  save(KEY_PROGRESS, state.progress);
  save(KEY_PENDING, state.pending);
  listeners.forEach((l) => l());
}

export const store = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },

  /** Mark issues read/unread. Returns an undo function, or null if nothing changed. */
  mark(ids: string[], read: boolean, dated: boolean): (() => void) | null {
    const { next, previous } = applyMark(state.progress, ids, read, { now: Date.now(), dated });
    const changed = Object.keys(previous);
    if (!changed.length) return null;
    set({ progress: next, pending: union(state.pending, changed), source: 'local' });
    return () => store.restore(previous);
  },

  /** Put records back to an earlier state (used by undo). Written as a new change so it syncs. */
  restore(previous: Record<string, ReadRecord | undefined>) {
    const progress = { ...state.progress };
    let t = Date.now();
    for (const [id, rec] of Object.entries(previous)) {
      progress[id] = { read: rec?.read ?? false, readAt: rec?.readAt ?? null, updatedAt: t++ };
    }
    set({ progress, pending: union(state.pending, Object.keys(previous)), source: 'local' });
  },

  /** Merge records from the server or a backup file. */
  mergeRemote(remote: Progress, source: ChangeSource = 'remote') {
    const { merged, changed } = mergeProgress(state.progress, remote);
    if (changed.length) set({ ...state, progress: merged, source });
    return changed.length;
  },

  /** Drop IDs from the pending queue once the server has them, unless they changed again meanwhile. */
  confirmPushed(sent: Record<string, number>) {
    const pending = state.pending.filter((id) => state.progress[id]?.updatedAt !== sent[id]);
    if (pending.length !== state.pending.length) set({ ...state, pending });
  },

  /** Queue every local record for upload (used on first sign-in so existing local progress reaches the server). */
  queueAll() {
    set({ ...state, pending: Object.keys(state.progress) });
  },
};

function union(a: string[], b: string[]) {
  return [...new Set([...a, ...b])];
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => select(state));
}

export const isRead = (p: Progress, id: string) => p[id]?.read === true;
