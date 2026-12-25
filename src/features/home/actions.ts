import type { Quest, Task } from '../../storage/schema';
import { act, say } from '../../ui/toast';
import { toggleTask } from '../library/tasks';
import * as M from '../quests/model';

const finished = (quest: Quest) => say(`Summit reached: ${quest.title}`, () => void act(M.editQuest(quest.id, () => quest)));

export const finish = async (quest: Quest): Promise<boolean> => {
  const ok = await act(M.finishQuest(quest.id));
  if (ok) finished(quest);
  return ok;
};

/** Ticks a step. The last one finishes the quest. */
export const tick = async (quest: Quest, stepId: string): Promise<void> => {
  const wasLast = quest.steps.every((x) => x.done !== (x.id === stepId));
  if ((await act(M.toggleStep(quest.id, stepId))) && wasLast) finished(quest);
};

export const complete = async (task: Task): Promise<void> => {
  if ((await act(toggleTask(task.id))) && task.doneAt === null) say(`Done: ${task.title}`, () => void act(toggleTask(task.id)));
};
