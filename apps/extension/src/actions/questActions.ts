import {
  deleteQuest,
  displacedQuest,
  finishQuest,
  reopenQuest,
  restoreQuest,
  setStepDone,
} from '@/domain/quests';
import type { Decide } from '@/storage/database';
import type { Quest, Step } from '@/storage/records';
import { db } from '@/storage/store';
import { attempt, showToast } from '@/ui/toastStore';
import { applyChange } from './applyChange';

export const finishWithUndo = async (quest: Quest): Promise<void> => {
  if (await applyChange(finishQuest(quest.id)))
    showToast(`Finished: ${quest.title}`, () => void bringToFront(reopenQuest(quest.id, quest.status)));
  else showToast('Could not finish the quest');
};

export const finishStepWithUndo = async (questId: string, step: Step): Promise<void> => {
  if (await applyChange(setStepDone(questId, step.id, true)))
    showToast(`Done: ${step.text}`, () => void applyChange(setStepDone(questId, step.id, false)));
};

export const deleteQuestWithUndo = async (quest: Quest): Promise<void> => {
  if (await applyChange(deleteQuest(quest.id)))
    showToast(`Deleted ${quest.title}`, () => void bringToFront(restoreQuest(quest)));
};

export const waitingNote = (quest: Quest): string =>
  `“${quest.title.slice(0, 60)}” is now waiting. Three quests stay open at once.`;

/** For changes that make a quest active. Says so when that sends another one to waiting. */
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
