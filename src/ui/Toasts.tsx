import { useEffect, useState, useSyncExternalStore } from 'react';
import { addToastHost, hideToast, subscribeToToasts, toastFor } from './toastStore';

export const Toasts = () => {
  const [host] = useState(() => Symbol('toast host'));
  const toast = useSyncExternalStore(subscribeToToasts, () => toastFor(host));
  useEffect(() => addToastHost(host), [host]);
  const undo = () => {
    toast?.undo?.();
    hideToast();
  };
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {toast && (
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl bg-ink px-5 py-3 font-semibold text-card shadow-xl">
          {toast.text}
          {toast.undo && (
            <button type="button" className="underline underline-offset-4" onClick={undo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
};
