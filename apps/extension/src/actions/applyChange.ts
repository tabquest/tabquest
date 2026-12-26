import type { Change, Decide } from '@/storage/database';
import type { Look, RecordKind, RecordMap, Settings } from '@/storage/records';
import { db } from '@/storage/store';
import { attempt, showToast } from '@/ui/toastStore';

/** Saves a change and tells the person if that failed. Resolves to whether it worked. */
export const applyChange = (decide: Decide, doneText?: string): Promise<boolean> =>
  attempt(db.update(decide), doneText);

export const updateSettings = (edit: Partial<Settings>): Promise<boolean> =>
  applyChange((state) => ({ settings: { ...state.settings, ...edit } }));

export const updateLook = (edit: Partial<Look>): Promise<boolean> =>
  applyChange(({ settings }) => ({ settings: { ...settings, look: { ...settings.look, ...edit } } }));

/** Deletes at once and offers Undo, instead of asking "are you sure?" every time. */
export const removeWithUndo = async <K extends RecordKind>(
  kind: K,
  record: RecordMap[K],
  name: string,
): Promise<void> => {
  const removed = await applyChange((): Change => ({ remove: { [kind]: [record.id] } }));
  const restore = (): Change => ({ put: { [kind]: [record] } });
  if (removed) showToast(`Deleted ${name}`, () => void applyChange(restore));
};
