import { Button, IconButton } from '@tabquest/ui/button';
import { cn } from '@tabquest/ui/lib/cn';
import { Check, ChevronDown, Mountain, Pencil } from 'lucide-react';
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

export const QUEST_CARD = 'glass flex min-h-[26rem] flex-1 flex-col rounded-xl tall:min-h-[28rem]';
export const QUEST_CARD_TOP = 'px-5 pt-4 sm:px-7 tall:pt-5';
export const HEADLINE =
  'text-[2rem] leading-[1.12] font-semibold tracking-[-0.035em] text-balance sm:tall:text-[2.5rem]';

const headline = (quest: Quest): string => {
  const step = nextStep(quest);
  if (step) return step.text;
  return quest.steps.length ? 'All steps done' : 'What is the next step?';
};

const TabIcons = ({ tabs }: { tabs: SavedTab[] }) => (
  <span className="-ml-1 flex pr-1">
    {tabs.slice(0, MAX_ICONS).map((tab) => (
      <SiteIcon
        key={tab.url}
        url={tab.url}
        name={tab.title}
        size={24}
        className="-mr-1 rounded-sm transition-transform duration-200 group-hover:-translate-y-0.5"
      />
    ))}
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
    <section aria-label="Current quest" data-tour="quest" className={QUEST_CARD}>
      <div className={cn(QUEST_CARD_TOP, isListOpen && 'flex-1 pb-5')}>
        <div className="-mr-2 flex items-center gap-1 text-muted-foreground">
          <Mountain size={19} className="mr-1.5 shrink-0" />
          <p className="min-w-0 flex-1 truncate font-medium" title={quest.title}>
            {quest.title}
          </p>
          <Button
            variant="ghost"
            size="sm"
            data-tour="steps"
            className="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
            aria-expanded={isListOpen}
            aria-controls={listId}
            onClick={() => setIsListOpen(!isListOpen)}
          >
            Steps{' '}
            {quest.steps.length > 0 && (
              <span className="tabular-nums">
                {doneCount} / {quest.steps.length}
              </span>
            )}
            <ChevronDown
              size={16}
              className={cn('transition-transform duration-300 ease-out', isListOpen && 'rotate-180')}
            />
          </Button>
          <IconButton label="Edit quest" size="icon-sm" className="tip-end" onClick={onEdit}>
            <Pencil size={17} />
          </IconButton>
        </div>
        <div id={listId} hidden={!isListOpen}>
          <StepList quest={quest} />
        </div>
        {!isListOpen && (
          <div>
            <h1
              key={step?.id ?? 'none'}
              title={headline(quest)}
              className={cn(HEADLINE, 'mt-2 line-clamp-2 animate-deal tall:mt-3')}
            >
              {headline(quest)}
            </h1>
            {quest.note && (
              <p className="mt-1 truncate text-muted-foreground tall:mt-2" title={quest.note}>
                {quest.note}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2 tall:mt-5">
              {tabCount > 0 ? (
                <Button
                  variant="default"
                  className="group gap-2.5 px-4 font-semibold"
                  onClick={() => void attempt(resumeQuest(quest))}
                >
                  <TabIcons tabs={quest.tabs} />
                  Resume {tabCount} {tabCount === 1 ? 'tab' : 'tabs'}
                </Button>
              ) : (
                <Button variant="default" onClick={onSaveTabs}>
                  Save open tabs here
                </Button>
              )}
              {step && (
                <Button
                  variant="ghost"
                  className="border border-border px-3 sm:px-4"
                  onClick={() => void finishStepWithUndo(quest.id, step)}
                >
                  <Check size={18} /> Step done
                </Button>
              )}
              {showsTimer && <FocusTimer questId={quest.id} />}
              {!step && <NextStepForm questId={quest.id} />}
            </div>
          </div>
        )}
      </div>
      {!isListOpen && <QuestClimb quest={quest} />}
      {children}
    </section>
  );
};
