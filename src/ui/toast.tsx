import { useEffect, useState, useSyncExternalStore } from 'react';
import { db } from '../storage';
import type { Change, State } from '../storage/db';
import type { Kind, Records } from '../storage/schema';

interface Toast {
  id: number;
  text: string;
  undo?: () => void;
}
let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout>;
const listeners = new Set<() => void>();
const show = (t: Toast | null) => {
  current = t;
  listeners.forEach((l) => l());
};

export const say = (text: string, undo?: () => void): void => {
  clearTimeout(timer);
  show({ id: Date.now(), text, undo });
  timer = setTimeout(() => show(null), undo ? 8000 : 3500);
};

/** Runs work that can fail and always tells the person if it did. */
export const attempt = async (work: Promise<unknown>, done?: string): Promise<boolean> => {
  try {
    await work;
    if (done) say(done);
    return true;
  } catch (e) {
    console.warn(e); // Already shown to the person, so not an error in the log.
    say(`Not saved: ${e instanceof Error ? e.message : 'unknown error'}`);
    return false;
  }
};

export const act = (decide: (s: State) => Change | null, done?: string): Promise<boolean> => attempt(db.tx(decide), done);

/** Deletes at once and offers Undo, instead of asking "are you sure?" every time. */
export const removeWithUndo = async <K extends Kind>(kind: K, record: Records[K], name: string): Promise<void> => {
  // A focus timer must not outlive its quest.
  const ok = await act((s) => ({ remove: { [kind]: [record.id] }, ...(s.focus?.questId === record.id ? { focus: null } : {}) }));
  if (ok) say(`Deleted ${name}`, () => void act(() => ({ put: { [kind]: [record] } }) as Change));
};

// An open dialog makes the rest of the page inert, Undo button included. So every dialog
// mounts its own <Toasts/>, and only the newest one shows the message.
let hosts: symbol[] = [];
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const Toasts = () => {
  const [me] = useState(() => Symbol());
  const toast = useSyncExternalStore(subscribe, () => (hosts.at(-1) === me ? current : null));
  useEffect(() => {
    hosts = [...hosts, me];
    listeners.forEach((l) => l());
    return () => {
      hosts = hosts.filter((h) => h !== me);
      listeners.forEach((l) => l());
    };
  }, [me]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {toast && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl bg-ink px-5 py-3 font-semibold text-card shadow-xl">
          {toast.text}
          {toast.undo && (
            <button type="button" className="underline underline-offset-4" onClick={() => (toast.undo?.(), show(null))}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
};
