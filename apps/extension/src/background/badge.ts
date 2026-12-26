import { dueReminders, nextReminderTime } from '@/domain/tasks';
import type { AppState } from '@/storage/database';
import { db } from '@/storage/store';
import { type ExtensionApi, toolbarButton } from './api';

const ALARM = 'next';
const BADGE_COLOUR = '#ff5a36';

const isFocusOver = ({ focus }: AppState, now: number) => focus !== null && focus.endsAt <= now;

const badgeText = (state: AppState, now: number): string => {
  const reminders = dueReminders(state, now).length;
  if (reminders) return String(reminders);
  return isFocusOver(state, now) ? '✓' : '';
};

/** The next moment the badge has to change by itself. */
const nextChange = (state: AppState, now: number): number | undefined => {
  const focusEnd = state.focus && !isFocusOver(state, now) ? state.focus.endsAt : null;
  return [nextReminderTime(state, now), focusEnd].filter((time) => time !== null).sort((a, b) => a - b)[0];
};

/** Shows due reminders and a finished focus timer on the toolbar button. */
export const startBadge = (api: ExtensionApi, ready: Promise<unknown>): void => {
  const button = toolbarButton(api);
  const refresh = async () => {
    await ready;
    const state = db.getState();
    const now = Date.now();
    await button.setBadgeBackgroundColor({ color: BADGE_COLOUR });
    await button.setBadgeText({ text: badgeText(state, now) });
    const next = nextChange(state, now);
    if (next) await api.alarms.create(ALARM, { when: next + 500 });
    else await api.alarms.clear(ALARM);
  };
  db.subscribe(() => void refresh());
  api.alarms.onAlarm.addListener(() => void refresh());
  api.runtime.onStartup.addListener(() => void refresh());
  api.runtime.onInstalled.addListener(() => void refresh());
};
