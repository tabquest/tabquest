import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { classNames } from './classNames';
import { IconButton } from './IconButton';
import { Toasts } from './Toasts';

export interface DialogProps {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}

/** Native dialog: the browser handles focus, Escape and everything behind it. */
export const Dialog = ({ title, onClose, wide = false, children }: DialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // React passes an inner dialog's close event up to this one, so check whose it is.
      onClose={(event) => event.target === ref.current && onClose()}
      onMouseDown={(event) => event.target === ref.current && ref.current?.close()}
      className={classNames(
        'max-h-[90vh] rounded-xl bg-card p-0 text-ink shadow-2xl',
        wide ? 'h-[86vh] w-[min(1040px,94vw)]' : 'w-[min(480px,94vw)]',
      )}
    >
      <div className={classNames('flex flex-col', wide ? 'h-full' : 'max-h-[90vh]')}>
        <header className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
          <h2 id={titleId} className="text-xl font-extrabold">
            {title}
          </h2>
          <IconButton label="Close" onClick={() => ref.current?.close()}>
            <X size={20} />
          </IconButton>
        </header>
        <div className="min-h-0 overflow-y-auto px-6 pb-6">{children}</div>
      </div>
      <Toasts />
    </dialog>
  );
};
