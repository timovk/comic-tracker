/**
 * Two simulated devices syncing through a fake in-memory server that applies the same
 * rules as supabase/schema.sql (newest change wins; pull by server time).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

interface Row { issue_id: string; read: boolean; read_at: string | null; updated_at: number; server_at: string }

function makeServer() {
  const rows = new Map<string, Row>();
  let clock = Date.parse('2026-01-01T00:00:00Z');
  const tick = () => new Date((clock += 1000)).toISOString();
  return {
    rows,
    client: {
      auth: {
        getSession: async () => ({ data: { session: { user: { id: 'user-1', email: 'me@example.com' } } } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      },
      async rpc(_name: string, { rows: incoming }: { rows: Omit<Row, 'server_at'>[] }) {
        for (const r of incoming) {
          const cur = rows.get(r.issue_id);
          if (!cur || cur.updated_at < r.updated_at) rows.set(r.issue_id, { ...r, server_at: tick() });
        }
        return { error: null };
      },
      from() {
        let since = '';
        const q = {
          select: () => q,
          gt: (_c: string, v: string) => ((since = v), q),
          order: () => q,
          range: async (a: number, b: number) => ({
            data: [...rows.values()].filter((r) => r.server_at > since).sort((x, y) => x.server_at.localeCompare(y.server_at)).slice(a, b + 1),
            error: null,
          }),
        };
        return q;
      },
    },
  };
}

/** Load a fresh copy of the store + sync modules with their own localStorage, as a separate device would have. */
async function makeDevice(server: ReturnType<typeof makeServer>, seed: Record<string, string> = {}) {
  vi.resetModules();
  const mem = new Map<string, string>(Object.entries(seed));
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  });
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('window', { addEventListener() {} });
  vi.stubGlobal('document', { addEventListener() {}, visibilityState: 'hidden' });
  vi.doMock('./lib/supabase', () => ({ supabase: server.client }));
  const { store } = await import('./state/store');
  const sync = await import('./state/sync');
  sync.startSync();
  await new Promise((r) => setTimeout(r, 0)); // let getSession resolve and the first sync start
  await sync.syncNow();
  // Each device keeps its own globals; capture them so calls run against the right storage.
  const globals = { localStorage: globalThis.localStorage };
  const run = async <T>(fn: () => T | Promise<T>) => {
    vi.stubGlobal('localStorage', globals.localStorage);
    return fn();
  };
  return { store, sync: () => run(() => sync.syncNow()), mark: (ids: string[], read: boolean) => run(() => store.mark(ids, read, true)), read: (id: string) => store.get().progress[id]?.read ?? false, pending: () => store.get().pending.length };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('sync between two devices', () => {
  it('carries marks, unmarks and conflicting edits across devices', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'Date'], now: Date.parse('2026-06-01T12:00:00Z') });
    const server = makeServer();
    const phone = await makeDevice(server);
    const laptop = await makeDevice(server);

    // Phone reads two issues and syncs: the laptop sees them.
    await phone.mark(['a/1', 'a/2'], true);
    expect(phone.pending()).toBe(2);
    await phone.sync();
    expect(phone.pending()).toBe(0);
    await laptop.sync();
    expect(laptop.read('a/1') && laptop.read('a/2')).toBe(true);

    // Laptop un-marks one: the phone follows.
    vi.setSystemTime(Date.parse('2026-06-01T12:05:00Z'));
    await laptop.mark(['a/2'], false);
    await laptop.sync();
    await phone.sync();
    expect(phone.read('a/2')).toBe(false);

    // Both edit the same issue offline; the later edit wins everywhere.
    vi.setSystemTime(Date.parse('2026-06-01T13:00:00Z'));
    await phone.mark(['a/3'], true);
    vi.setSystemTime(Date.parse('2026-06-01T13:10:00Z'));
    await laptop.mark(['a/3'], true);
    await laptop.mark(['a/3'], false); // laptop changed its mind, later than the phone's mark
    await phone.sync();
    await laptop.sync();
    await phone.sync();
    expect(phone.read('a/3')).toBe(false);
    expect(laptop.read('a/3')).toBe(false);
    expect(server.rows.get('a/3')?.read).toBe(false);
  });

  it('uploads progress made before signing in', async () => {
    const server = makeServer();
    // Progress saved locally while sync was off: nothing queued for upload.
    const device = await makeDevice(server, {
      'longbox:progress:v1': JSON.stringify({ 'b/1': { read: true, readAt: null, updatedAt: 5 } }),
      'longbox:pending:v1': '[]',
    });
    // First sign-in on this device queues everything and syncs.
    expect(server.rows.get('b/1')?.read).toBe(true);
    expect(device.pending()).toBe(0);
  });
});
