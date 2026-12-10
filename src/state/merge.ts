/** One issue's read state. Unread issues keep a record too (read: false) so that "unmark" syncs. */
export interface ReadRecord {
  read: boolean;
  /** ISO time the issue was marked read; null when read in bulk (date unknown) or unread. */
  readAt: string | null;
  /** Client clock (ms) of the last change. The newest change wins when devices disagree. */
  updatedAt: number;
}

export type Progress = Record<string, ReadRecord>;

/** Last-writer-wins: true when `incoming` should replace `current`. Ties prefer "read" so the result is deterministic. */
export function wins(incoming: ReadRecord, current: ReadRecord | undefined): boolean {
  if (!current) return true;
  if (incoming.updatedAt !== current.updatedAt) return incoming.updatedAt > current.updatedAt;
  if (incoming.read !== current.read) return incoming.read;
  return (incoming.readAt ?? '') > (current.readAt ?? '');
}

/** Merge remote records into local progress. Returns the merged map and the IDs that changed. */
export function mergeProgress(local: Progress, remote: Progress): { merged: Progress; changed: string[] } {
  const merged = { ...local };
  const changed: string[] = [];
  for (const [id, rec] of Object.entries(remote)) {
    if (wins(rec, merged[id])) {
      merged[id] = rec;
      changed.push(id);
    }
  }
  return { merged, changed };
}

/**
 * Apply a local "mark read/unread" to a set of issues.
 * - dated: single taps record today's date; bulk marks record no date so they can't count towards streaks.
 * - Issues already in the requested state are left untouched (keeps their original date).
 */
export function applyMark(
  progress: Progress,
  ids: string[],
  read: boolean,
  opts: { now: number; dated: boolean },
): { next: Progress; previous: Record<string, ReadRecord | undefined> } {
  const next = { ...progress };
  const previous: Record<string, ReadRecord | undefined> = {};
  let t = opts.now;
  for (const id of ids) {
    const cur = progress[id];
    if ((cur?.read ?? false) === read) continue;
    previous[id] = cur;
    // Strictly increasing timestamps so a quick mark+undo on the same millisecond still orders correctly.
    next[id] = { read, readAt: read && opts.dated ? new Date(opts.now).toISOString() : null, updatedAt: t++ };
  }
  return { next, previous };
}
