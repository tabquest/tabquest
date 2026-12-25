import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { hostOf } from '../platform/browser';
import { useDb } from '../storage';
import { Toasts } from './toast';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const looks = {
  main: 'bg-accent text-on-accent font-bold hover:brightness-105 px-5',
  line: 'border border-line bg-card hover:bg-well px-4 font-semibold',
  quiet: 'hover:bg-well px-3 font-semibold',
};
export const Button = ({ look = 'line', className, ...p }: ComponentProps<'button'> & { look?: keyof typeof looks }) => (
  <button
    type="button"
    {...p}
    className={cx(
      'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg text-[15px] whitespace-nowrap transition disabled:opacity-50',
      looks[look],
      className,
    )}
  />
);

/** `label` is both the tooltip and the name screen readers use. */
export const IconButton = ({ label, className, ...p }: ComponentProps<'button'> & { label: string }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    {...p}
    className={cx('grid size-9 shrink-0 place-items-center rounded-lg text-soft transition hover:bg-well hover:text-ink', className)}
  />
);

const box = 'w-full rounded-lg border border-line bg-well px-3 py-2 text-ink placeholder:text-soft';
export const Input = ({ className, ...p }: ComponentProps<'input'>) => <input autoComplete="off" {...p} className={cx(box, 'min-h-10', className)} />;
export const TextArea = ({ className, ...p }: ComponentProps<'textarea'>) => <textarea {...p} className={cx(box, className)} />;
export const Select = ({ className, ...p }: ComponentProps<'select'>) => <select {...p} className={cx(box, 'min-h-10', className)} />;

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  );
};

export const Toggle = ({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void }) => (
  <label className="flex cursor-pointer items-start justify-between gap-4 py-2">
    <span>
      <span className="font-semibold">{label}</span>
      {hint && <span className="block text-sm text-soft">{hint}</span>}
    </span>
    <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5 shrink-0 accent-accent" />
  </label>
);

/** Native dialog: the browser handles focus, Escape and everything behind it. */
export const Dialog = ({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      // React passes an inner dialog's close event up to this one, so check whose it is.
      onClose={(e) => e.target === ref.current && onClose()}
      onMouseDown={(e) => e.target === ref.current && ref.current?.close()}
      className={cx('max-h-[90vh] rounded-2xl bg-card p-0 text-ink shadow-2xl', wide ? 'h-[86vh] w-[min(1040px,94vw)]' : 'w-[min(480px,94vw)]')}
    >
      <div className={cx('flex flex-col', wide ? 'h-full' : 'max-h-[90vh]')}>
        <header className="flex items-center justify-between gap-4 px-6 pt-5 pb-3">
          <h2 id={id} className="text-xl font-extrabold">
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

/** A letter in a steady colour. Real icons are opt-in because they come from Google. */
export const SiteIcon = ({ url, name, size = 32 }: { url: string; name: string; size?: number }) => {
  const { siteIcons } = useDb().settings;
  const host = hostOf(url);
  const hue = [...host].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      aria-hidden
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-lg font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.48, background: `oklch(0.48 0.1 ${hue})` }}
    >
      {(name || host).trim().charAt(0).toUpperCase()}
      {siteIcons && (
        <img
          src={`https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(host)}`}
          alt=""
          className="absolute inset-0 size-full bg-white object-contain p-1"
          onError={(e) => e.currentTarget.remove()}
        />
      )}
    </span>
  );
};

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-10 text-center text-soft">{children}</p>;
