import { Button, IconButton } from '@tabquest/ui/button';
import { cn } from '@tabquest/ui/lib/cn';
import { Check, ChevronDown, Pencil } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { finishStepWithUndo } from '@/actions/questActions';
import { resumeQuest } from '@/actions/tabActions';
import { nextStep } from '@/domain/quests';
import type { Quest, SavedTab } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { SiteIcon } from '@/ui/SiteIcon';
import { attempt } from '@/ui/toastStore';
import { FocusTimer } from './FocusTimer';
import { NextStepForm } from './NextStepForm';
import { QuestClimb } from './QuestClimb';
import { StepList } from './StepList';

const MAX_ICONS = 3;

export const QUEST_CARD = 'glass relative flex flex-1 animate-rise flex-col rounded-2xl';
export const QUEST_CARD_TOP =
  'relative min-h-72 flex-1 rounded-[inherit] not-last:rounded-b-none p-6 tall:p-7';

const headline = (quest: Quest): string => {
  const step = nextStep(quest);
  if (step) return step.text;
  return quest.steps.length ? 'All steps done. Finish it, or add another?' : 'What is the next step?';
};

const TabIcons = ({ tabs }: { tabs: SavedTab[] }) => (
  <span className="-ml-2 flex">
    {tabs.slice(0, MAX_ICONS).map((tab) => (
      <SiteIcon
        key={tab.url}
        url={tab.url}
        name={tab.title}
        size={26}
        className="-mr-1.5 rounded-sm transition-[margin] duration-300 ease-spring group-hover:-mr-0.5"
      />
    ))}
    <span className="w-2" />
  </span>
);

export interface QuestCardProps {
  quest: Quest;
  onEdit: () => void;
  onSaveTabs: () => void;
  /** The foot of the card. */
  children?: ReactNode;
}

/** The next step, the button that brings its tabs back, and the climb behind them. */
export const QuestCard = ({ quest, onEdit, onSaveTabs, children }: QuestCardProps) => {
  const { focus } = useAppState();
  const [isListOpen, setIsListOpen] = useState(false);
  const listId = useId();
  const step = nextStep(quest);
  const doneCount = quest.steps.filter((other) => other.done).length;
  // A running timer keeps its Stop button after the last step is ticked.
  const showsTimer = step !== undefined || focus?.questId === quest.id;
  const tabCount = quest.tabs.length;
  return (
    <section
      aria-label="Current quest"
      data-tour="quest"
      data-list-open={isListOpen || undefined}
      className={QUEST_CARD}
    >
      <div className={QUEST_CARD_TOP}>
        {!isListOpen && <QuestClimb quest={quest} />}
        <div className="relative -mt-2 -mr-2 flex items-center gap-1">
          <p className="line-clamp-1 flex-1 text-muted-foreground">{quest.title}</p>
          <Button
            variant="ghost"
            size="sm"
            data-tour="steps"
            aria-expanded={isListOpen}
            aria-controls={listId}
            onClick={() => setIsListOpen(!isListOpen)}
          >
            {quest.steps.length ? `Steps ${doneCount} of ${quest.steps.length}` : 'Steps'}
            <ChevronDown
              size={16}
              className={cn('transition-transform duration-300 ease-out', isListOpen && 'rotate-180')}
            />
          </Button>
          <IconButton label="Edit quest" size="icon-sm" className="tip-end" onClick={onEdit}>
            <Pencil size={17} />
          </IconButton>
        </div>
        <div id={listId} className={cn('relative', !isListOpen && 'hidden')}>
          <StepList quest={quest} />
        </div>
        {!isListOpen && (
          // Lets clicks through to the climb, except on what is in it.
          <div className={cn('pointer-events-none relative *:pointer-events-auto', step ? 'pb-28' : 'pb-16')}>
            <h1
              key={step?.id ?? 'none'}
              className="mt-2 line-clamp-2 max-w-[20ch] animate-deal text-[1.875rem] leading-[1.14] font-semibold tracking-[-0.025em] text-balance tall:mt-3 tall:text-[2.375rem]"
            >
              {headline(quest)}
            </h1>
            {quest.note && (
              <p className="mt-2 line-clamp-1 max-w-[44ch] text-muted-foreground">{quest.note}</p>
            )}
            {!step && <NextStepForm questId={quest.id} />}
            <div className="mt-5 flex w-fit flex-wrap items-center gap-2">
              {tabCount > 0 ? (
                <Button variant="default" className="group" onClick={() => void attempt(resumeQuest(quest))}>
                  <TabIcons tabs={quest.tabs} />
                  Resume {tabCount} {tabCount === 1 ? 'tab' : 'tabs'}
                </Button>
              ) : (
                <Button variant="default" onClick={onSaveTabs}>
                  Save open tabs here
                </Button>
              )}
              {step && (
                <Button className="backdrop-blur-md" onClick={() => void finishStepWithUndo(quest.id, step)}>
                  <Check size={18} /> Step done
                </Button>
              )}
              {showsTimer && <FocusTimer questId={quest.id} />}
            </div>
          </div>
        )}
      </div>
      {children}
    </section>
  );
};
