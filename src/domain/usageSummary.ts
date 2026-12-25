import type { AppState } from '@/storage/database';

/** Counts a person can choose to paste into an issue. Never titles, addresses or notes. */
export const usageSummary = (state: AppState, version: string): string => {
  const quests = Object.values(state.quest);
  const resumeDays = new Set(
    quests.flatMap((quest) => quest.resumes.map((time) => new Date(time).toDateString())),
  );
  const count = (records: object) => Object.keys(records).length;
  return [
    `TabQuest ${version} (${__BROWSER__}${state.meta.migration?.fromV1 ? ', updated from 1.x' : ''})`,
    `Quests: ${quests.length}, finished: ${quests.filter((quest) => quest.status === 'done').length}`,
    `Tabs saved in quests: ${quests.reduce((total, quest) => total + quest.tabs.length, 0)}`,
    `Days with a resume: ${resumeDays.size}`,
    `Bookmarks: ${count(state.link)}, notes: ${count(state.note)}, tasks: ${count(state.task)}, favourites: ${count(state.dock)}`,
  ].join('\n');
};
