/** Undo and redo over whole documents. Pure, so every step is easy to reason about. */
import type { TokenDocument } from "./document";

export type Step = { document: TokenDocument; label: string; gesture?: string; at: number };
export type History = { past: Step[]; present: Step; future: Step[] };

/** One drag or one run of arrow keys on a token is a single step. */
const GESTURE_WINDOW_MS = 1200;
const LIMIT = 200;

export const startHistory = (document: TokenDocument, label = "Opened"): History => ({
  past: [],
  present: { document, label, at: 0 },
  future: [],
});

export function commit(
  history: History,
  document: TokenDocument,
  label: string,
  { gesture, at }: { gesture?: string; at: number },
): History {
  const { past, present } = history;
  if (JSON.stringify(document) === JSON.stringify(present.document)) return history;
  const next: Step = { document, label, at, ...(gesture ? { gesture } : {}) };
  const continues =
    gesture !== undefined && present.gesture === gesture && at - present.at < GESTURE_WINDOW_MS;
  return {
    past: continues ? past : [...past, present].slice(-LIMIT),
    present: next,
    future: [],
  };
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redo(history: History): History {
  const [next, ...future] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future };
}
