import { Settings as Gear } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { askPermission, ext } from '../../platform/browser';
import { useDb } from '../../storage';
import type { Change, State } from '../../storage/db';
import { Button, Dialog, Field, Input } from '../../ui/kit';
import { act, attempt, say, Toasts } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import type { LibraryTab } from '../library/Library';
import { activeQuests, createQuest } from '../quests/model';
import { QuestEditor } from '../quests/QuestEditor';
import { ParkForm } from '../quests/ParkForm';
import { canSeeAllTabs, windowTabs, type OpenTab } from '../quests/tabs';
import { applyScene } from '../settings/scene';
import { bringToFront, waitingNote } from './actions';
import { Backdrop } from './Backdrop';
import { Dock } from './Dock';
import { Clock, Profile, Progress, Weather } from './Header';
import { MovedNotice } from './Notices';
import { QuestHero } from './QuestHero';
import { SearchBox } from './SearchBox';
import { OtherQuests, Reminders, Today } from './Side';
import { Trail } from './Trail';

// Not needed for the first paint.
const Library = lazy(() => import('../library/Library').then((m) => ({ default: m.Library })));
const Settings = lazy(() => import('../settings/Settings').then((m) => ({ default: m.Settings })));

type Panel = { is: 'library'; tab: LibraryTab; id: string } | { is: 'settings' } | { is: 'park'; tabs: OpenTab[] } | { is: 'explain' } | { is: 'new' } | { is: 'edit'; id: string };

const setHideStart = (s: State): Change => ({ settings: { ...s.settings, hideStart: true } });

/** The one question a new person is asked. The answer is their first quest. */
const Start = ({ first }: { first: boolean }) => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  return (
    <section>
      <h1 className="mb-2 text-4xl leading-[1.08] font-extrabold text-balance tall:text-5xl">What are you in the middle of?</h1>
      <p className="mb-4 max-w-[52ch] text-lg leading-snug text-soft">
        {first ? 'Name it, save its tabs, close them. The next step waits on every new tab, and one click brings the tabs back.' : 'Nothing is open. Start the next one.'}
      </p>
      <form
        className="grid max-w-3xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          void bringToFront(createQuest({ title, step }));
        }}
      >
        <Field label="Quest">{(id) => <Input id={id} placeholder="Send the client proposal" value={title} onChange={(e) => setTitle(e.target.value)} required />}</Field>
        <Field label="Next step">{(id) => <Input id={id} placeholder="Add the pricing table" value={step} onChange={(e) => setStep(e.target.value)} />}</Field>
        <Button type="submit" look="main">
          Start quest
        </Button>
        <Button look="quiet" className="text-soft" onClick={() => void act(setHideStart)}>
          Not now
        </Button>
      </form>
    </section>
  );
};

export const Home = ({ problem }: { problem: Error | null }) => {
  const s = useDb();
  const { settings } = s;
  const hour = useNow('minute').getHours();
  const [panel, setPanel] = useState<Panel | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const taskRef = useRef<HTMLInputElement>(null);
  const [current] = activeQuests(s);
  const openLibrary = (tab: LibraryTab, id = '') => setPanel({ is: 'library', tab, id });
  const close = () => setPanel(null);
  // By id: another tab can change which quest is current while this one is being edited.
  const editing = panel?.is === 'edit' ? s.quest[panel.id] : undefined;
  const started = Object.keys(s.quest).length > 0;
  // Someone who said "Not now" gets a plain search page.
  const plain = !current && settings.hideStart;
  const searchBox = <SearchBox inputRef={searchRef} onOpen={openLibrary} />;

  useEffect(() => applyScene(settings.scene, hour, settings.accent), [settings.scene, hour, settings.accent]);
  useEffect(() => {
    if (problem) say(`Old data is not moved yet: ${problem.message}`);
  }, [problem]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select, dialog')) return;
      const target = { '/': searchRef, q: taskRef }[e.key.toLowerCase()];
      if (!target) return;
      e.preventDefault();
      target.current?.focus();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const showTabs = async () => {
    const tabs = await windowTabs();
    if (tabs.length) setPanel({ is: 'park', tabs });
    else {
      setPanel(null);
      say('There are no other websites open in this window.');
    }
  };
  const startPark = async () => (ext && (await canSeeAllTabs()) ? showTabs() : setPanel({ is: 'explain' }));

  return (
    <div className="flex min-h-screen flex-col">
      <Backdrop />
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 px-6 pt-5 pb-11 lg:px-10 tall:gap-6 tall:pt-7">
        <header className="grid grid-cols-[1fr_auto] items-start gap-x-6 gap-y-4 lg:grid-cols-[1fr_minmax(0,40rem)_1fr]">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <Clock />
            <Weather />
            {settings.showProgress && <Progress />}
          </div>
          <div className="order-last col-span-full lg:order-none lg:col-span-1 lg:pt-1">
            {!plain && searchBox}
          </div>
          <div className="flex items-center justify-end gap-1 lg:pt-2">
            <Button onClick={() => void attempt(startPark())}>
              Save tabs
            </Button>
            {settings.showProfile && <Profile settings={settings} />}
          </div>
        </header>
        <MovedNotice />
        <Reminders />
        <main className="grid flex-1 content-center items-start gap-x-12 gap-y-6 md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className={started ? 'md:col-span-2 lg:col-span-1' : 'md:col-span-2'}>
            {current ? (
              <QuestHero key={current.id} quest={current} onEdit={() => setPanel({ is: 'edit', id: current.id })} onSaveTabs={() => void attempt(startPark())} />
            ) : plain ? (
              <>
                <h1 className="sr-only">New tab</h1>
                {searchBox}
                <Button look="quiet" className="mt-3" onClick={() => setPanel({ is: 'new' })}>
                  Start a quest
                </Button>
              </>
            ) : (
              <Start first={!started} />
            )}
          </div>
          {started && <OtherQuests onOpenQuests={() => openLibrary('quests')} onNew={() => setPanel({ is: 'new' })} />}
          <Today inputRef={taskRef} onOpenLists={(group) => openLibrary('lists', group)} />
        </main>
      </div>
      <Trail key={current?.id} quest={current} onMore={() => current && setPanel({ is: 'edit', id: current.id })}>
        <div className="mx-auto grid max-w-[1400px] grid-cols-[1fr_auto_1fr] items-end gap-4">
          <button type="button" onClick={() => openLibrary('bookmarks')} className="flex min-h-11 items-center gap-2 -ml-3 justify-self-start rounded-lg px-3 font-semibold hover:bg-white/10">
            Library
          </button>
          <Dock />
          <div className="flex items-center gap-2 justify-self-end">
            <span className="hidden items-center gap-2 font-bold lg:flex">
              <img src="/images/icons/icon48.png" alt="" width={24} height={24} className="size-6 rounded" /> TabQuest
            </span>
            <button type="button" title="Settings" aria-label="Settings" onClick={() => setPanel({ is: 'settings' })} className="grid size-11 place-items-center rounded-lg hover:bg-white/10">
              <Gear size={20} />
            </button>
          </div>
        </div>
      </Trail>
      {editing && <QuestEditor key={`edit-${editing.id}`} quest={editing} onClose={close} />}
      <Suspense>
        {panel?.is === 'library' && <Library start={panel.tab} focusId={panel.id} onClose={close} />}
        {panel?.is === 'settings' && <Settings onClose={close} />}
      </Suspense>
      {panel?.is === 'new' && (
        <Dialog title="New quest" onClose={close}>
          <ParkForm tabs={[]} onDone={(pushed) => (close(), pushed && say(waitingNote(pushed)))} />
        </Dialog>
      )}
      {panel?.is === 'park' && (
        <Dialog title="Save these tabs" onClose={close}>
          <ParkForm tabs={panel.tabs} onDone={(pushed) => (close(), say(`Saved. Your tabs are in the quest.${pushed ? ` ${waitingNote(pushed)}` : ''}`))} />
        </Dialog>
      )}
      {panel?.is === 'explain' && (
        <Dialog title="Save every open tab" onClose={close}>
          <p className="mb-3">TabQuest saves the tabs in this window to a quest, then closes them. Resume brings them all back. They are stored only on this computer.</p>
          <p className="mb-5 text-soft">
            Your browser will now ask about “browsing history”. That is its name for seeing which tabs are open; TabQuest never reads your history. Prefer to skip it? The TabQuest button in the browser toolbar saves one tab at a time without asking.
          </p>
          <Button look="main" disabled={!ext} onClick={() => void askPermission('tabs').then((ok) => { if (ok) void attempt(showTabs()); else close(); })}>
            Continue
          </Button>
        </Dialog>
      )}
      <Toasts />
    </div>
  );
};
