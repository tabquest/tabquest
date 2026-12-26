import { Button } from '@tabquest/ui/button';
import { cn } from '@tabquest/ui/lib/cn';
import { DialogsOnShow } from '@tabquest/ui/lib/dialogsOnShow';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { applyChange } from '@/actions/applyChange';
import { canSeeAllTabs, getWindowTabs } from '@/actions/tabActions';
import { currentQuest } from '@/domain/quests';
import {
  type Feature,
  markFeaturesSeen,
  newStops,
  noteNewFeatures,
  TOUR,
  type TourStop,
} from '@/domain/tour';
import { Backdrop } from '@/features/appearance/Backdrop';
import { applyLook } from '@/features/appearance/look';
import type { LibraryTab } from '@/features/library/LibraryDialog';
import { ext } from '@/platform/browser';
import { useAppState } from '@/storage/useAppState';
import { Toasts } from '@/ui/Toasts';
import { attempt, showToast } from '@/ui/toastStore';
import { useNow } from '@/ui/useNow';
import { DayPlan } from './DayPlan';
import { OtherQuests } from './OtherQuests';
import { PageFooter } from './PageFooter';
import { PageHeader } from './PageHeader';
import { type Panel, panelForTour } from './panel';
import { QuestCard } from './QuestCard';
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

const QUEST_FIRST = 'lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]';
const QUEST_LAST = 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)]';

const markWelcomed = () => applyChange(({ meta }) => ({ meta: { ...meta, welcomed: true } }));

export const NewTabPage = ({ migrationProblem }: { migrationProblem: Error | null }) => {
  const state = useAppState();
  const { settings, meta } = state;
  const { layout, hidden } = settings.look;
  const hour = useNow('minute').getHours();
  const [panel, setPanel] = useState<Panel | null>(null);
  /** The stops of the tour that is running. */
  const [tour, setTour] = useState<readonly TourStop[] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const taskRef = useRef<HTMLInputElement>(null);

  const current = currentQuest(state);
  const hasQuests = Object.keys(state.quest).length > 0;
  // People from 1.x hear about their data instead, and are offered the same tour.
  const newsForV1 = meta.migration?.fromV1 && !meta.migration.seen ? meta.migration : null;
  // After a failed move this is someone from 1.x, and a welcome for new people would look like lost data.
  const showsWelcome = !meta.welcomed && !hasQuests && !meta.migration?.fromV1 && !migrationProblem && !tour;
  const showsQuest = !hidden.includes('quest');
  const showsTasks = !hidden.includes('tasks');

  const openPanel = (next: Panel, feature?: Feature) => {
    setPanel(next);
    if (feature) void applyChange(markFeaturesSeen([feature]));
  };
  const openLibrary = (tab: LibraryTab, focusId = '') =>
    openPanel({ kind: 'library', tab, focusId }, 'library');
  const openNewQuest = () => setPanel({ kind: 'newQuest' });
  const editCurrent = () => current && setPanel({ kind: 'editQuest', questId: current.id });
  const startTour = (stops: readonly TourStop[] = TOUR) => {
    setPanel(null);
    setTour(stops);
    void markWelcomed();
  };
  const endTour = () => {
    setPanel(null);
    if (tour) void applyChange(markFeaturesSeen(tour.map((stop) => stop.id)));
    setTour(null);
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
  useEffect(() => applyLook(settings, hour), [settings, hour]);
  useEffect(() => {
    void loadPanel();
  }, []);
  useEffect(() => {
    if (migrationProblem) showToast(`Your old data is safe, but not moved yet: ${migrationProblem.message}`);
    else void applyChange(noteNewFeatures());
  }, [migrationProblem]);

  const startsPlain = !current && settings.hideStart;
  const otherQuests = hasQuests && (
    <OtherQuests onOpenQuests={() => openLibrary('quests')} onNewQuest={openNewQuest} />
  );
  // Hidden cards stay mounted, so hiding one never loses what was being typed in it.
  const questColumn = !startsPlain && (
    <div key="quest" hidden={!showsQuest} className="flex min-w-0 flex-col">
      {current ? (
        <QuestCard key={current.id} quest={current} onEdit={editCurrent} onSaveTabs={saveTabs}>
          {otherQuests}
        </QuestCard>
      ) : (
        <StartCard>{otherQuests}</StartCard>
      )}
    </div>
  );
  const taskColumn = (
    <div key="tasks" hidden={!showsTasks} className="flex min-w-0 flex-col">
      <DayPlan inputRef={taskRef} onOpenLists={(group) => openLibrary('lists', group)} />
    </div>
  );
  const cards = layout === 'right' ? [taskColumn, questColumn] : [questColumn, taskColumn];
  const cardCount = Number(showsQuest && !startsPlain) + Number(showsTasks);
  const columns = layout === 'right' ? QUEST_LAST : QUEST_FIRST;
  return (
    <>
      <Backdrop hour={hour} />
      <div
        id="home"
        hidden={showsWelcome}
        inert={tour !== null}
        className="mx-auto flex min-h-screen w-full max-w-[77rem] flex-col gap-3 px-4 py-3 sm:px-6 lg:px-10 tall:gap-5 tall:py-6"
      >
        <PageHeader
          onSaveTabs={saveTabs}
          onShowNews={() => startTour(newStops(meta))}
          onSetCity={() => setPanel({ kind: 'settings' })}
        >
          <SearchBox inputRef={searchRef} onOpenLibrary={openLibrary} />
        </PageHeader>
        <Reminders />
        <div
          className={cn(
            'my-auto flex flex-col gap-4 tall:gap-5',
            cardCount === 1 && 'mx-auto w-full max-w-3xl',
          )}
        >
          {settings.showProgress && (
            <div
              data-tour="progress"
              className={cn('grid gap-x-6 gap-y-3 sm:grid-cols-2', cardCount > 1 && columns)}
            >
              <TimeProgress />
            </div>
          )}
          <main className={cn('grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-4', cardCount > 1 && columns)}>
            {cards}
          </main>
        </div>
        {startsPlain && showsQuest && (
          <Button className="glass self-center" onClick={openNewQuest}>
            Start a quest
          </Button>
        )}
        <PageFooter
          onOpenLibrary={() => openLibrary('bookmarks')}
          onCustomise={() => openPanel({ kind: 'customise' }, 'theme')}
          onOpenSettings={() => setPanel({ kind: 'settings' })}
          onEditFavourites={() => setPanel({ kind: 'favourites' })}
        />
      </div>
      <Suspense>
        <DialogsOnShow value={tour !== null}>
          {panel && (
            <PagePanel
              key={tour ? JSON.stringify(panel) : 'panel'}
              panel={panel}
              onClose={() => setPanel(null)}
              onStartTour={startTour}
              onTabsAllowed={() => void attempt(chooseTabs())}
            />
          )}
        </DialogsOnShow>
        {showsWelcome && (
          <WelcomeDialog onClose={() => void markWelcomed()} onStartTour={() => startTour()} />
        )}
        {newsForV1 && !tour && <WelcomeBackDialog report={newsForV1} onStartTour={() => startTour()} />}
        {tour && (
          <GuidedTour stops={tour} onShow={(place) => setPanel(panelForTour(place))} onClose={endTour} />
        )}
      </Suspense>
      <Toasts className="lg:bottom-24" />
    </>
  );
};
