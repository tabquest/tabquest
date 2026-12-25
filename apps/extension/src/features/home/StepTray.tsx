import { cn } from '@tabquest/ui/lib/cn';
import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { Quest } from '@/storage/records';
import { StepList } from './StepList';

/** The sheet under the focus card: what comes after this step. Opens over the page to show every step. */
export const StepTray = ({ quest }: { quest: Quest }) => {
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();
  const upcoming = quest.steps.filter((step) => !step.done)[1];
  const doneCount = quest.steps.filter((step) => step.done).length;
  return (
    <div className={cn('on-paper relative -mt-8 bg-tray pt-8', isOpen ? 'z-20' : 'rounded-b-2xl')}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen(!isOpen)}
        className="group flex min-h-14 w-full items-center gap-3 rounded-b-2xl px-6 text-left tall:px-8"
      >
        <span className="shrink-0 text-muted-foreground">{upcoming ? 'Next up' : 'Steps'}</span>
        <span className="min-w-0 flex-1 truncate font-medium">
          {upcoming?.text ?? 'Add what comes after'}
        </span>
        {quest.steps.length > 0 && (
          <span className="shrink-0 text-[0.9375rem] text-muted-foreground tabular-nums">
            {doneCount} of {quest.steps.length} done
          </span>
        )}
        <ChevronDown
          size={20}
          className={cn(
            'shrink-0 transition-transform duration-300 ease-out group-hover:translate-y-0.5',
            isOpen && 'rotate-180',
          )}
        />
      </button>
      <div
        id={listId}
        inert={!isOpen}
        className={cn(
          'absolute inset-x-0 top-full grid rounded-b-2xl bg-tray shadow-lift transition-[grid-template-rows,opacity,visibility] duration-400 ease-out',
          isOpen ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="overflow-hidden">
          <StepList quest={quest} />
        </div>
      </div>
    </div>
  );
};
