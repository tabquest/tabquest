import { appVersion } from '../../platform/browser';
import type { State } from '../../storage/db';

/** Counts a person can choose to paste into an issue. Never titles, addresses or notes. */
export const usageSummary = (s: State): string => {
  const quests = Object.values(s.quest);
  const days = new Set(quests.flatMap((q) => q.resumes.map((at) => new Date(at).toDateString())));
  const size = (o: object) => Object.keys(o).length;
  return [
    `TabQuest ${appVersion()} (${__BROWSER__}${s.meta.migration?.fromV1 ? ', updated from 1.x' : ''})`,
    `Quests: ${quests.length}, finished: ${quests.filter((q) => q.status === 'done').length}`,
    `Tabs saved in quests: ${quests.reduce((n, q) => n + q.tabs.length, 0)}`,
    `Days with a resume: ${days.size}`,
    `Bookmarks: ${size(s.link)}, notes: ${size(s.note)}, tasks: ${size(s.task)}, favourites: ${size(s.dock)}`,
  ].join('\n');
};
