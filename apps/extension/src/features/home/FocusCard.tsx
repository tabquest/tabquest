import { Button, IconButton } from '@tabquest/ui/button';
import { cn } from '@tabquest/ui/lib/cn';
import { Check, Flag, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { finishStepWithUndo, finishWithUndo } from '@/actions/questActions';
import { resumeQuest } from '@/actions/tabActions';
import { nextStep } from '@/domain/quests';
import type { Quest, SavedTab } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { SiteIcon } from '@/ui/SiteIcon';
import { attempt } from '@/ui/toastStore';
import { FocusTimer } from './FocusTimer';
import { NextStepForm } from './NextStepForm';
import { StepTray } from './StepTray';

/** More than this many icons say nothing new. */
const MAX_ICONS = 3;

const headline = (quest: Quest): string => {
  const step = nextStep(quest);
  if (step) return step.text;
  return quest.steps.length ? 'All steps done. Finish it, or keep going?' : 'What is the next step?';
};

/** The one bright sheet on the page. */
export const Paper = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div
    className={cn(
      'on-paper bg-paper-sheet relative z-30 flex animate-rise flex-col rounded-2xl p-6 shadow-lift tall:p-8',
      className,
    )}
  >
    {children}
  </div>
);

const TabIcons = ({ tabs }: { tabs: SavedTab[] }) => (
  <span className="-ml-4 flex">
    {tabs.slice(0, MAX_ICONS).map((tab) => (
      <SiteIcon
        key={tab.url}
        url={tab.url}
        name={tab.title}
        size={34}
        className="-mr-2.5 transition-[margin] duration-300 ease-spring group-hover:-mr-1"
      />
    ))}
    <span className="w-3" />
  </span>
);

export interface FocusCardProps {
  quest: Quest;
  onEdit: () => void;
  onSaveTabs: () => void;
}

/** What you were doing and the one button that takes you back to it. */
export const FocusCard = ({ quest, onEdit, onSaveTabs }: FocusCardProps) => {
  const { focus } = useAppState();
  const step = nextStep(quest);
  // A running timer keeps its Stop button after the last step is ticked.
  const showsTimer = step !== undefined || focus?.questId === quest.id;
  const tabCount = quest.tabs.length;
  return (
    <section aria-label="Current quest" data-tour="focus">
      <Paper className="min-h-60 tall:min-h-72">
        <div className="-mt-2 -mr-3 flex items-center gap-0.5">
          <p className="line-clamp-1 flex-1 text-[1.0625rem] text-muted-foreground">{quest.title}</p>
          <IconButton label="Edit quest" onClick={onEdit}>
            <Pencil size={18} />
          </IconButton>
          <IconButton label="Finish quest" className="tip-end" onClick={() => void finishWithUndo(quest)}>
            <Flag size={18} />
          </IconButton>
        </div>
        <h1
          key={step?.id ?? 'none'}
          className="mt-2 line-clamp-3 max-w-[22ch] animate-deal text-[2rem] leading-[1.12] font-medium tracking-[-0.03em] text-balance tall:mt-4 tall:text-[2.6rem]"
        >
          {headline(quest)}
        </h1>
        {quest.note && <p className="mt-3 line-clamp-2 max-w-[56ch] text-muted-foreground">{quest.note}</p>}
        {!step && <NextStepForm questId={quest.id} />}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
          {tabCount > 0 ? (
            <Button
              variant="default"
              size="lg"
              className="group"
              onClick={() => void attempt(resumeQuest(quest))}
            >
              <TabIcons tabs={quest.tabs} />
              Resume {tabCount} {tabCount === 1 ? 'tab' : 'tabs'}
            </Button>
          ) : (
            <Button variant="default" size="lg" onClick={onSaveTabs}>
              Save open tabs here
            </Button>
          )}
          {step && (
            <Button size="lg" className="px-5" onClick={() => void finishStepWithUndo(quest.id, step)}>
              <Check size={19} /> Step done
            </Button>
          )}
          {showsTimer && <FocusTimer questId={quest.id} />}
        </div>
      </Paper>
      <StepTray quest={quest} />
    </section>
  );
};
