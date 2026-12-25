import { Settings as Gear } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { askPermission, ext } from '../../platform/browser';
import { useDb } from '../../storage';
import { Button, Dialog, Field, Input } from '../../ui/kit';
import { act, attempt, say, Toasts } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import { Library, type LibraryTab } from '../library/Library';
import { activeQuests, createQuest } from '../quests/model';
import { QuestEditor } from '../quests/QuestEditor';
import { ParkForm } from '../quests/ParkForm';
import { canSeeAllTabs, windowTabs, type OpenTab } from '../quests/tabs';
import { applyScene } from '../settings/scene';
import { Settings } from '../settings/Settings';
import { Backdrop } from './Backdrop';
import { Dock } from './Dock';
import { Clock, Profile, Progress, Weather } from './Header';
import { MovedNotice } from './Notices';
import { QuestHero } from './QuestHero';
import { SearchBox } from './SearchBox';
import { OtherQuests, Reminders, Today } from './Side';
import { Trail } from './Trail';

type Panel = { is: 'library'; tab: LibraryTab; id: string } | { is: 'settings' } | { is: 'park'; tabs: OpenTab[] } | { is: 'explain' } | { is: 'new' } | { is: 'edit' };

/** The one question a new person is asked. The answer is their first quest. */
const Start = ({ first }: { first: boolean }) => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  return (
    <section>
      <h1 className="mb-2 text-4xl leading-[1.08] font-extrabold text-balance tall:text-5xl">What are you in the middle of?</h1>
      <p className="mb-4 max-w-[52ch] text-lg leading-snug text-soft">
        {first ? 'It becomes a quest: its tabs and next step wait on every new tab until you reach the flag.' : 'Nothing is open. Start the next one.'}
      </p>
      <form
        className="grid max-w-2xl items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          void act(createQuest({ title, step }));
        }}
      >
        <Field label="Quest">{(id) => <Input id={id} placeholder="Send the client proposal" value={title} onChange={(e) => setTitle(e.target.value)} required />}</Field>
        <Field label="Next step">{(id) => <Input id={id} placeholder="Add the pricing table" value={step} onChange={(e) => setStep(e.target.value)} />}</Field>
        <Button type="submit" look="main">
          Start quest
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

  useEffect(() => applyScene(settings.scene, hour), [settings.scene, hour]);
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
            <SearchBox inputRef={searchRef} onOpen={openLibrary} />
          </div>
          <div className="flex items-center justify-end gap-1 lg:pt-2">
            <Button onClick={() => void attempt(startPark())}>
              Park tabs
            </Button>
            {settings.showProfile && <Profile settings={settings} />}
          </div>
        </header>
        <MovedNotice />
        <Reminders />
        <main className="grid flex-1 content-center items-start gap-x-12 gap-y-6 md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className={Object.keys(s.quest).length ? 'md:col-span-2 lg:col-span-1' : 'md:col-span-2'}>{current ? <QuestHero key={current.id} quest={current} onEdit={() => setPanel({ is: 'edit' })} /> : <Start first={!Object.keys(s.quest).length} />}</div>
          {Object.keys(s.quest).length > 0 && <OtherQuests onOpenQuests={() => openLibrary('quests')} onNew={() => setPanel({ is: 'new' })} />}
          <Today inputRef={taskRef} onOpenLists={() => openLibrary('lists')} />
        </main>
      </div>
      <Trail key={current?.id} quest={current} onMore={() => setPanel({ is: 'edit' })}>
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
      {panel?.is === 'edit' && current && <QuestEditor quest={current} onClose={close} />}
      {panel?.is === 'library' && <Library start={panel.tab} focusId={panel.id} onClose={close} />}
      {panel?.is === 'settings' && <Settings onClose={close} />}
      {panel?.is === 'new' && (
        <Dialog title="New quest" onClose={close}>
          <ParkForm tabs={[]} onDone={close} />
        </Dialog>
      )}
      {panel?.is === 'park' && (
        <Dialog title="Park these tabs" onClose={close}>
          <ParkForm tabs={panel.tabs} onDone={() => (close(), say('Parked. Your tabs are safe in the quest.'))} />
        </Dialog>
      )}
      {panel?.is === 'explain' && (
        <Dialog title="Park every open tab" onClose={close}>
          <p className="mb-3">TabQuest saves the tabs in this window to a quest, then closes them. Later, Resume brings them all back.</p>
          <p className="mb-5 text-soft">
            Your browser will ask to let TabQuest “read your browsing history”. That is its wording for seeing which tabs are open. TabQuest does not read your history, and nothing leaves this computer. To park one tab without this, use the toolbar button.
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
