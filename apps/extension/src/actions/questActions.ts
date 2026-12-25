import { displacedQuest, finishQuest, reopenQuest, toggleStep } from '@/domain/quests';
import type { Decide } from '@/storage/database';
import type { Quest, Step } from '@/storage/records';
import { db } from '@/storage/store';
import { attempt, showToast } from '@/ui/toastStore';
import { applyChange } from './applyChange';

export const finishWithUndo = async (quest: Quest): Promise<void> => {
  if (await applyChange(finishQuest(quest.id)))
    showToast(`Finished: ${quest.title}`, () => void applyChange(reopenQuest(quest.id, quest.status)));
  else showToast('Could not finish the quest');
};

export const finishStepWithUndo = async (questId: string, step: Step): Promise<void> => {
  const toggle = () => applyChange(toggleStep(questId, step.id));
  if (await toggle()) showToast(`Done: ${step.text}`, () => void toggle());
};

export const waitingNote = (quest: Quest): string =>
  `“${quest.title.slice(0, 60)}” is now waiting. Three quests stay open at once.`;

/** For changes that put a quest in front. Says so when that sends another one to waiting. */
export const bringToFront = async (decide: Decide): Promise<boolean> => {
  let displaced: Quest | undefined;
  const saved = await attempt(
    db.update(decide).then((change) => {
      displaced = displacedQuest(change);
    }),
  );
  if (displaced) showToast(waitingNote(displaced));
  return saved;
};
