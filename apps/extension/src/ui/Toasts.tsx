import { cn } from '@tabquest/ui/lib/cn';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { addToastHost, hideToast, subscribeToToasts, toastFor } from './toastStore';

/** `className` can lift the message above something at the bottom of the page. */
export const Toasts = ({ className }: { className?: string }) => {
  const [host] = useState(() => Symbol('toast host'));
  const toast = useSyncExternalStore(subscribeToToasts, () => toastFor(host));
  useEffect(() => addToastHost(host), [host]);
  const undo = () => {
    toast?.undo?.();
    hideToast();
  };
  return (
    <div
      role="status"
      className={cn('pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4', className)}
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex min-h-12 animate-deal items-center gap-4 rounded-control bg-foreground px-6 py-2.5 font-medium text-background shadow-lift"
        >
          <span className="line-clamp-2">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              className="press -mr-2 shrink-0 rounded-sm px-2 underline decoration-1 underline-offset-4"
              onClick={undo}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
};
