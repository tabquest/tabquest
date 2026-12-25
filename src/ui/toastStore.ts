export interface Toast {
  id: number;
  text: string;
  undo?: (() => void) | undefined;
}

const SHOWN_MS = 3500;
const SHOWN_WITH_UNDO_MS = 8000;

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout>;
const listeners = new Set<() => void>();

// An open dialog makes the rest of the page inert, Undo button included. So every dialog
// mounts its own <Toasts/>, and only the newest one shows the message.
let hosts: symbol[] = [];

const notify = () => {
  for (const listener of listeners) listener();
};
const setCurrent = (toast: Toast | null) => {
  current = toast;
  notify();
};

export const showToast = (text: string, undo?: () => void): void => {
  clearTimeout(timer);
  setCurrent({ id: Date.now(), text, undo });
  timer = setTimeout(hideToast, undo ? SHOWN_WITH_UNDO_MS : SHOWN_MS);
};

export const hideToast = (): void => setCurrent(null);

/** The toast this host should show, if it is the newest host. */
export const toastFor = (host: symbol): Toast | null => (hosts.at(-1) === host ? current : null);

export const subscribeToToasts = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const addToastHost = (host: symbol): (() => void) => {
  hosts = [...hosts, host];
  notify();
  return () => {
    hosts = hosts.filter((other) => other !== host);
    notify();
  };
};

/** Runs work that can fail and always tells the person if it did. */
export const attempt = async (work: Promise<unknown>, doneText?: string): Promise<boolean> => {
  try {
    await work;
    if (doneText) showToast(doneText);
    return true;
  } catch (error) {
    console.warn(error); // Already shown to the person, so not an error in the log.
    showToast(`Not saved: ${error instanceof Error ? error.message : 'unknown error'}`);
    return false;
  }
};
