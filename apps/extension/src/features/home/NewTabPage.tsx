import { Button } from '@tabquest/ui/button';
import { lazy, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { canSeeAllTabs, getWindowTabs } from '@/actions/tabActions';
import { markFeatureUsed, noteNewFeatures } from '@/domain/newFeatures';
import { currentQuest } from '@/domain/quests';
import { Backdrop } from '@/features/appearance/Backdrop';
import { applyScene } from '@/features/appearance/scene';
import type { LibraryTab } from '@/features/library/LibraryDialog';
import { ext } from '@/platform/browser';
import { useAppState } from '@/storage/useAppState';
import { Toasts } from '@/ui/Toasts';
import { attempt, showToast } from '@/ui/toastStore';
import { useNow } from '@/ui/useNow';
import { DayPlan } from './DayPlan';
import { FocusCard } from './FocusCard';
import { OtherQuests } from './OtherQuests';
import { PageFooter } from './PageFooter';
import { PageHeader } from './PageHeader';
import type { Panel } from './panel';
import { Reminders } from './Reminders';
import { SearchBox } from './SearchBox';
import { StartCard } from './StartCard';
import { TimeProgress } from './TimeProgress';
import { useFocusShortcuts } from './useFocusShortcuts';

// Dialogs are not needed for the first paint. They load right after it, so opening one never waits.
const loadPanel = () => import('./PagePanel');
const PagePanel = lazy(async () => ({ default: (await loadPanel()).PagePanel }));
const WelcomeDialog = lazy(async () => ({
  default: (await import('@/features/onboarding/WelcomeDialog')).WelcomeDialog,
}));
const WelcomeBackDialog = lazy(async () => ({
  default: (await import('@/features/onboarding/WelcomeBackDialog')).WelcomeBackDialog,
}));
const GuidedTour = lazy(async () => ({
  default: (await import('@/features/onboarding/GuidedTour')).GuidedTour,
}));

const COLUMNS =
  'grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]';

const markWelcomed = () => applyChange(({ meta }) => ({ meta: { ...meta, welcomed: true } }));

/** For someone who answered "Not now": just search, and a way back to quests. */
const PlainStart = ({ children, onNewQuest }: { children: ReactNode; onNewQuest: () => void }) => (
  <section data-tour="focus" className="self-center">
    <h1 className="mb-5 text-[2.6rem] leading-[1.1] font-medium tracking-[-0.03em]">Where to?</h1>
    {children}
    <Button variant="ghost" className="mt-3 -ml-1" onClick={onNewQuest}>
      Start a quest
    </Button>
  </section>
);

export const NewTabPage = ({ migrationProblem }: { migrationProblem: Error | null }) => {
  const state = useAppState();
  const { settings, meta } = state;
  const hour = useNow('minute').getHours();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [isTouring, setIsTouring] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const taskRef = useRef<HTMLInputElement>(null);

  const current = currentQuest(state);
  const hasQuests = Object.keys(state.quest).length > 0;
  const isPlain = !current && settings.hideStart;
  // People from 1.x hear about their data instead, and are offered the same tour.
  const newsForV1 = meta.migration?.fromV1 && !meta.migration.seen ? meta.migration : null;
  const showsWelcome = !meta.welcomed && !hasQuests && !meta.migration?.fromV1 && !isTouring;

  const openLibrary = (tab: LibraryTab, focusId = '') => {
    setPanel({ kind: 'library', tab, focusId });
    void applyChange(markFeatureUsed('library'));
  };
  const openNewQuest = () => setPanel({ kind: 'newQuest' });
  const editCurrent = () => current && setPanel({ kind: 'editQuest', questId: current.id });
  const startTour = () => {
    setPanel(null);
    setIsTouring(true);
    void markWelcomed();
  };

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
    void loadPanel();
    void applyChange(noteNewFeatures());
  }, []);
  useEffect(() => {
    if (migrationProblem) showToast(`Old data is not moved yet: ${migrationProblem.message}`);
  }, [migrationProblem]);

  const searchBox = <SearchBox inputRef={searchRef} onOpenLibrary={openLibrary} />;
  return (
    <>
      <div
        id="home"
        inert={isTouring}
        className="mx-auto flex min-h-screen w-full max-w-[82.5rem] flex-col gap-4 px-6 py-5 lg:px-12 tall:gap-7 tall:py-7"
      >
        <Backdrop />
        <PageHeader onSaveTabs={saveTabs}>{!isPlain && searchBox}</PageHeader>
        <Reminders />
        {settings.showProgress && (
          <div className={COLUMNS}>
            <TimeProgress />
          </div>
        )}
        <main className={`${COLUMNS} flex-1 content-center`}>
          {isPlain ? (
            <PlainStart onNewQuest={openNewQuest}>{searchBox}</PlainStart>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-4">
              {current ? (
                <FocusCard key={current.id} quest={current} onEdit={editCurrent} onSaveTabs={saveTabs} />
              ) : (
                <StartCard />
              )}
              {hasQuests && (
                <OtherQuests onOpenQuests={() => openLibrary('quests')} onNewQuest={openNewQuest} />
              )}
            </div>
          )}
          <DayPlan inputRef={taskRef} onOpenLists={(group) => openLibrary('lists', group)} />
        </main>
        <PageFooter
          onOpenLibrary={() => openLibrary('bookmarks')}
          onOpenSettings={() => setPanel({ kind: 'settings' })}
          onEditFavourites={() => setPanel({ kind: 'favourites' })}
        />
      </div>
      <Suspense>
        {panel && (
          <PagePanel
            panel={panel}
            onClose={() => setPanel(null)}
            onStartTour={startTour}
            onTabsAllowed={() => void attempt(chooseTabs())}
          />
        )}
        {showsWelcome && <WelcomeDialog onClose={() => void markWelcomed()} onStartTour={startTour} />}
        {newsForV1 && !isTouring && <WelcomeBackDialog report={newsForV1} onStartTour={startTour} />}
        {isTouring && <GuidedTour onClose={() => setIsTouring(false)} />}
      </Suspense>
      <Toasts className="bottom-24" />
    </>
  );
};
