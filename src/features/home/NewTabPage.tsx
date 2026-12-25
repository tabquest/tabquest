import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { canSeeAllTabs, getWindowTabs } from '@/actions/tabActions';
import { currentQuest } from '@/domain/quests';
import { Backdrop } from '@/features/appearance/Backdrop';
import { applyScene } from '@/features/appearance/scene';
import type { LibraryTab } from '@/features/library/LibraryDialog';
import { ext } from '@/platform/browser';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { Toasts } from '@/ui/Toasts';
import { attempt, showToast } from '@/ui/toastStore';
import { useNow } from '@/ui/useNow';
import { FirstQuestForm } from './FirstQuestForm';
import { MigrationNotice } from './MigrationNotice';
import { OtherQuests } from './OtherQuests';
import { PageFooter } from './PageFooter';
import { PageHeader } from './PageHeader';
import { PagePanel } from './PagePanel';
import type { Panel } from './panel';
import { QuestHero } from './QuestHero';
import { QuestTrail } from './QuestTrail';
import { Reminders } from './Reminders';
import { SearchBox } from './SearchBox';
import { TaskSummary } from './TaskSummary';
import { useFocusShortcuts } from './useFocusShortcuts';

/** For someone who answered "Not now": just search, and a way back to quests. */
const PlainStart = ({ children, onNewQuest }: { children: ReactNode; onNewQuest: () => void }) => (
  <>
    <h1 className="sr-only">New tab</h1>
    {children}
    <Button look="quiet" className="mt-3" onClick={onNewQuest}>
      Start a quest
    </Button>
  </>
);

export const NewTabPage = ({ migrationProblem }: { migrationProblem: Error | null }) => {
  const state = useAppState();
  const { settings } = state;
  const hour = useNow('minute').getHours();
  const [panel, setPanel] = useState<Panel | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const taskRef = useRef<HTMLInputElement>(null);

  const current = currentQuest(state);
  const hasQuests = Object.keys(state.quest).length > 0;
  const isPlain = !current && settings.hideStart;

  const openLibrary = (tab: LibraryTab, focusId = '') => setPanel({ kind: 'library', tab, focusId });
  const openNewQuest = () => setPanel({ kind: 'newQuest' });
  const editCurrent = () => current && setPanel({ kind: 'editQuest', questId: current.id });

  const chooseTabs = async () => {
    const tabs = await getWindowTabs();
    setPanel(tabs.length ? { kind: 'saveTabs', tabs } : null);
    if (!tabs.length) showToast('There are no other websites open in this window.');
  };
  const startSavingTabs = async () => {
    if (ext && (await canSeeAllTabs())) await chooseTabs();
    else setPanel({ kind: 'askForTabs' });
  };
  const saveTabs = () => void attempt(startSavingTabs());

  useFocusShortcuts(useMemo(() => ({ '/': searchRef, q: taskRef }), []));
  useEffect(() => applyScene(settings.scene, settings.accent, hour), [settings.scene, settings.accent, hour]);
  useEffect(() => {
    if (migrationProblem) showToast(`Old data is not moved yet: ${migrationProblem.message}`);
  }, [migrationProblem]);

  const searchBox = <SearchBox inputRef={searchRef} onOpenLibrary={openLibrary} />;
  return (
    <div className="flex min-h-screen flex-col">
      <Backdrop />
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 px-6 pt-5 pb-11 lg:px-10 tall:gap-6 tall:pt-7">
        <PageHeader onSaveTabs={saveTabs}>{!isPlain && searchBox}</PageHeader>
        <MigrationNotice />
        <Reminders />
        <main className="grid flex-1 content-center items-start gap-x-12 gap-y-6 md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className={hasQuests ? 'md:col-span-2 lg:col-span-1' : 'md:col-span-2'}>
            {current && (
              <QuestHero key={current.id} quest={current} onEdit={editCurrent} onSaveTabs={saveTabs} />
            )}
            {isPlain && <PlainStart onNewQuest={openNewQuest}>{searchBox}</PlainStart>}
            {!current && !isPlain && <FirstQuestForm isNewPerson={!hasQuests} />}
          </div>
          {hasQuests && <OtherQuests onOpenQuests={() => openLibrary('quests')} onNewQuest={openNewQuest} />}
          <TaskSummary inputRef={taskRef} onOpenLists={(group) => openLibrary('lists', group)} />
        </main>
      </div>
      <QuestTrail key={current?.id} quest={current} onEdit={editCurrent}>
        <PageFooter
          onOpenLibrary={() => openLibrary('bookmarks')}
          onOpenSettings={() => setPanel({ kind: 'settings' })}
        />
      </QuestTrail>
      {panel && (
        <PagePanel
          panel={panel}
          onClose={() => setPanel(null)}
          onTabsAllowed={() => void attempt(chooseTabs())}
        />
      )}
      <Toasts />
    </div>
  );
};
