import { useSyncExternalStore } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Progress } from './merge';
import { store } from './store';

const KEY_CURSOR = 'longbox:cursor:v1';
const KEY_SYNCED_USER = 'longbox:synced-user:v1';
/** Re-read a few seconds before the cursor in case a slower write committed with an earlier timestamp. Merging is idempotent. */
const CURSOR_OVERLAP_MS = 5000;
const PAGE = 1000;
const PUSH_BATCH = 500;

export type SyncPhase = 'off' | 'signed-out' | 'idle' | 'syncing' | 'offline' | 'error';

interface SyncState {
  phase: SyncPhase;
  email: string | null;
  lastSynced: number | null;
  error: string | null;
}

let sync: SyncState = { phase: supabase ? 'signed-out' : 'off', email: null, lastSynced: null, error: null };
const listeners = new Set<() => void>();
const setSync = (patch: Partial<SyncState>) => {
  sync = { ...sync, ...patch };
  listeners.forEach((l) => l());
};

export function useSync(): SyncState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sync,
  );
}

let session: Session | null = null;
let running: Promise<void> | null = null;
let again = false;

interface Row {
  issue_id: string;
  read: boolean;
  read_at: string | null;
  updated_at: number;
  server_at: string;
}

async function push() {
  const { progress, pending } = store.get();
  for (let i = 0; i < pending.length; i += PUSH_BATCH) {
    const ids = pending.slice(i, i + PUSH_BATCH).filter((id) => progress[id]);
    const sent: Record<string, number> = {};
    const rows = ids.map((id) => {
      const r = progress[id];
      sent[id] = r.updatedAt;
      return { issue_id: id, read: r.read, read_at: r.readAt, updated_at: r.updatedAt };
    });
    const { error } = await supabase!.rpc('push_reads', { rows });
    if (error) throw error;
    store.confirmPushed(sent);
  }
}

async function pull() {
  let cursor = localStorage.getItem(KEY_CURSOR) ?? '1970-01-01T00:00:00Z';
  const since = new Date(new Date(cursor).getTime() - CURSOR_OVERLAP_MS).toISOString();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase!
      .from('reads')
      .select('issue_id, read, read_at, updated_at, server_at')
      .gt('server_at', since)
      .order('server_at', { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as Row[];
    const remote: Progress = {};
    for (const r of rows) {
      remote[r.issue_id] = { read: r.read, readAt: r.read_at, updatedAt: Number(r.updated_at) };
      if (r.server_at > cursor) cursor = r.server_at;
    }
    store.mergeRemote(remote);
    if (rows.length < PAGE) break;
  }
  localStorage.setItem(KEY_CURSOR, cursor);
}

/** Push local changes, then pull remote ones. Safe to call often; overlapping calls are coalesced. */
export function syncNow(): Promise<void> {
  if (!supabase || !session) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      if (!navigator.onLine) {
        setSync({ phase: 'offline' });
        return;
      }
      setSync({ phase: 'syncing', error: null });
      try {
        await push();
        await pull();
        setSync({ phase: 'idle', lastSynced: Date.now() });
      } catch (e) {
        setSync({ phase: 'error', error: (e as Error).message || 'Sync failed' });
        return;
      }
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

function onSession(s: Session | null) {
  session = s;
  if (!s) {
    setSync({ phase: 'signed-out', email: null });
    return;
  }
  setSync({ email: s.user.email ?? null, phase: 'idle' });
  // First sign-in on this device (or a different account): upload everything local and pull everything remote.
  if (localStorage.getItem(KEY_SYNCED_USER) !== s.user.id) {
    localStorage.setItem(KEY_SYNCED_USER, s.user.id);
    localStorage.removeItem(KEY_CURSOR);
    store.queueAll();
  }
  void syncNow();
}

let debounce: ReturnType<typeof setTimeout> | undefined;

/** Wire up auth and background sync. Call once at startup. */
export function startSync() {
  if (!supabase) return;
  void supabase.auth.getSession().then(({ data }) => onSession(data.session));
  supabase.auth.onAuthStateChange((event, s) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') onSession(s);
    else session = s;
  });
  store.subscribe(() => {
    if (store.get().source !== 'local') return;
    clearTimeout(debounce);
    debounce = setTimeout(() => void syncNow(), 1200);
  });
  window.addEventListener('online', () => void syncNow());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow();
  });
  setInterval(() => {
    if (document.visibilityState === 'visible') void syncNow();
  }, 60_000);
}

export async function sendSignInEmail(email: string) {
  if (!supabase) throw new Error('Sync is not configured');
  const redirect = window.location.origin + window.location.pathname;
  // shouldCreateUser: false — only the account created in the Supabase dashboard can sign in.
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirect } });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string) {
  if (!supabase) throw new Error('Sync is not configured');
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

export async function signOut() {
  await supabase?.auth.signOut();
}
