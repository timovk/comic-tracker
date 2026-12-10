import { useSyncExternalStore } from 'react';
import type { Achievement } from '../achievements/definitions';

export type Toast =
  | { id: number; kind: 'trophy'; trophy: Achievement }
  | { id: number; kind: 'info'; title: string; body: string; undo?: () => void };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

type NewToast = Omit<Extract<Toast, { kind: 'trophy' }>, 'id'> | Omit<Extract<Toast, { kind: 'info' }>, 'id'>;

export function showToast(t: NewToast, ms = 5000) {
  const toast = { ...t, id: nextId++ } as Toast;
  // Keep at most three on screen.
  toasts = [...toasts.slice(-2), toast];
  emit();
  setTimeout(() => dismissToast(toast.id), ms);
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function useToasts() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
  );
}
