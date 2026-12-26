import { XIcon } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { type ComponentProps, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { DialogsOnShow } from '../lib/dialogsOnShow';
import { IconButton } from './button';

const Overlay = ({ dim }: { dim: boolean }) => (
  <DialogPrimitive.Overlay
    data-slot="dialog-overlay"
    className={cn(
      'fixed inset-0 z-50 duration-200 data-[state=closed]:animate-out data-[state=closed]:fill-mode-forwards data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
      dim && 'bg-[#05070d]/55',
    )}
  />
);

/** Radix draws no overlay for a dialog that is not modal. */
const Dimmed = () => <div aria-hidden className="fixed inset-0 z-50 bg-[#05070d]/55" />;

/** As long as the closing movement. */
const CLOSE_MS = 180;

const LOOKS = {
  /** In the middle, for one short question. */
  dialog:
    'inset-0 m-auto h-fit max-h-[88vh] w-[min(30rem,calc(100vw-2rem))] rounded-xl data-[state=open]:zoom-in-96 data-[state=closed]:zoom-out-98 data-[state=open]:slide-in-from-bottom-3',
  /** From the right edge, for a place you stay in for a while. */
  sheet:
    'inset-y-3 right-3 w-[min(57.5rem,calc(100vw-1.5rem))] rounded-xl data-[state=open]:slide-in-from-right-24 data-[state=closed]:slide-out-to-right-24',
  /** Beside the page, which stays bright and usable, so changes are seen as they are made. */
  panel:
    'glass inset-y-3 right-3 w-[min(25rem,calc(100vw-1.5rem))] rounded-xl data-[state=open]:slide-in-from-right-24 data-[state=closed]:slide-out-to-right-24',
};
const SURFACE = 'bg-popover shadow-lift';

export interface DialogProps extends Omit<ComponentProps<typeof DialogPrimitive.Content>, 'title'> {
  title: string;
  onClose: () => void;
  look?: keyof typeof LOOKS;
  /** Whether a click beside it closes it. Off for forms, where one stray click would lose the text. */
  closesOutside?: boolean;
  /** Beside the close button. */
  actions?: ReactNode;
  /** Hides the title from sight, not from screen readers. */
  hideHeader?: boolean;
  /** First-run setup has only the wallpaper behind it. */
  dimBackground?: boolean;
  /** Drawn inside the dialog but outside its scrolling part, such as messages. */
  overlay?: ReactNode;
}

export const Dialog = ({
  title,
  onClose,
  look = 'dialog',
  closesOutside = look === 'sheet',
  actions,
  hideHeader = false,
  dimBackground = true,
  overlay,
  className,
  children,
  ...props
}: DialogProps) => {
  const isOnShow = useContext(DialogsOnShow);
  const isModal = look !== 'panel' && !isOnShow;
  const [isOpen, setIsOpen] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** Moves out first, then tells the owner, who removes it. */
  const close = () => {
    setIsOpen(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(onClose, CLOSE_MS);
  };
  return (
    <DialogPrimitive.Root modal={isModal} open={isOpen} onOpenChange={(next) => !next && close()}>
      <DialogPrimitive.Portal>
        {isOnShow && look !== 'panel' ? <Dimmed /> : <Overlay dim={dimBackground} />}
        <DialogPrimitive.Content
          data-slot={look}
          aria-describedby={undefined}
          inert={isOnShow}
          onOpenAutoFocus={(event) => isOnShow && event.preventDefault()}
          onEscapeKeyDown={(event) => isOnShow && event.preventDefault()}
          // Beside the page, reaching for the page is not a wish to close.
          onInteractOutside={(event) => (!isModal || !closesOutside) && event.preventDefault()}
          {...props}
          className={cn(
            'fixed z-50 flex flex-col overflow-hidden text-foreground duration-300 ease-out data-[state=closed]:animate-out data-[state=closed]:duration-180 data-[state=closed]:fill-mode-forwards data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
            look !== 'panel' && SURFACE,
            LOOKS[look],
            className,
          )}
        >
          <header className={cn('flex items-center gap-2 py-4 pr-4 pl-5 sm:pl-7', hideHeader && 'sr-only')}>
            <DialogPrimitive.Title className="flex-1 truncate text-xl font-semibold tracking-tight">
              {title}
            </DialogPrimitive.Title>
            {actions}
            <DialogPrimitive.Close asChild>
              <IconButton label="Close" className="after:hidden">
                <XIcon size={20} />
              </IconButton>
            </DialogPrimitive.Close>
          </header>
          <div
            className={cn(
              'min-h-0 min-w-0 flex-1 overflow-y-auto',
              !hideHeader && 'px-5 pt-1 pb-5 sm:px-7 sm:pb-7',
            )}
          >
            {children}
          </div>
          {overlay}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
