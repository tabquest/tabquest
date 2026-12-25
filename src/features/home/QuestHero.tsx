import { Pencil } from 'lucide-react';
import { resumeQuest } from '@/actions/tabActions';
import { nextStep } from '@/domain/quests';
import type { Quest } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { attempt } from '@/ui/toastStore';
import { FocusTimer } from './FocusTimer';
import { NextStepForm } from './NextStepForm';

const headline = (quest: Quest): string => {
  const step = nextStep(quest);
  if (step) return step.text;
  return quest.steps.length ? 'All steps done. Raise the flag, or go on?' : 'What is the next step?';
};

export interface QuestHeroProps {
  quest: Quest;
  onEdit: () => void;
  onSaveTabs: () => void;
}

/** What you were doing and the one button that takes you back to it. */
export const QuestHero = ({ quest, onEdit, onSaveTabs }: QuestHeroProps) => {
  const { focus } = useAppState();
  const hasNextStep = nextStep(quest) !== undefined;
  // A running timer keeps its Stop button after the last step is ticked.
  const showsTimer = hasNextStep || focus?.questId === quest.id;
  const tabCount = quest.tabs.length;
  return (
    <section aria-label="Current quest">
      <div className="flex items-center gap-1">
        <p className="line-clamp-1 text-lg font-semibold text-soft">{quest.title}</p>
        <IconButton label="Edit quest" onClick={onEdit}>
          <Pencil size={16} />
        </IconButton>
      </div>
      <h1 className="mt-1 mb-5 line-clamp-3 text-4xl leading-[1.08] font-extrabold text-balance tall:text-5xl">
        {headline(quest)}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        {!hasNextStep && <NextStepForm questId={quest.id} />}
        {tabCount > 0 ? (
          <Button
            look="main"
            className="min-h-12 px-6 text-lg"
            onClick={() => void attempt(resumeQuest(quest))}
          >
            Resume {tabCount} {tabCount === 1 ? 'tab' : 'tabs'}
          </Button>
        ) : (
          <Button look="main" className="min-h-12 px-6 text-lg" onClick={onSaveTabs}>
            Save open tabs here
          </Button>
        )}
        {showsTimer && <FocusTimer questId={quest.id} />}
      </div>
      {quest.note && <p className="mt-4 line-clamp-2 max-w-[60ch] text-soft">{quest.note}</p>}
    </section>
  );
};
