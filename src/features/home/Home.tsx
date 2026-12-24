import { Library as LibraryIcon, PanelBottomClose, Plus, Settings as Gear } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { askPermission, ext } from '../../platform/browser';
import { useDb } from '../../storage';
import { Button, Dialog, IconButton, Input } from '../../ui/kit';
import { act, attempt, say, Toasts } from '../../ui/toast';
import { useNow } from '../../ui/useNow';
import { Library, type LibraryTab } from '../library/Library';
import { activeQuests, createQuest } from '../quests/model';
import { ParkForm } from '../quests/ParkForm';
import { canSeeAllTabs, windowTabs, type OpenTab } from '../quests/tabs';
import { loadPhoto } from '../settings/photo';
import { applyScene } from '../settings/scene';
import { Settings } from '../settings/Settings';
import { Dock } from './Dock';
import { Clock, Profile, Progress, Weather } from './Header';
import { MovedNotice } from './Notices';
import { QuestCard } from './QuestCard';
import { SearchBox } from './SearchBox';
import { OtherQuests, Reminders, Today } from './Side';

type Panel = { is: 'library'; tab: LibraryTab; id: string } | { is: 'settings' } | { is: 'park'; tabs: OpenTab[] } | { is: 'explain' } | { is: 'new' };

const Backdrop = () => {
  const { photo } = useDb().settings;
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) return setUrl(null);
    let made: string | null = null;
    let live = true;
    loadPhoto()
      .then((blob) => blob && live && setUrl((made = URL.createObjectURL(blob))))
      .catch(() => {});
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [photo]);
  return url ? (
    <div aria-hidden className="fixed inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(color-mix(in srgb, var(--ground) 62%, transparent), color-mix(in srgb, var(--ground) 38%, transparent)), url(${url})` }} />
  ) : (
    <div aria-hidden className="contours fixed inset-0 -z-10" />
  );
};

/** The one question a new person is asked. The answer is their first quest. */
const Start = ({ first }: { first: boolean }) => {
  const [title, setTitle] = useState('');
  const [step, setStep] = useState('');
  return (
    <section className="rounded-2xl bg-card p-6 lg:p-8">
      <h1 className="mb-2 text-3xl leading-tight font-extrabold text-balance lg:text-4xl">What are you in the middle of?</h1>
      <p className="mb-5 max-w-[56ch] text-soft">
        {first ? 'Name it and it becomes a quest. It will be waiting on every new tab, with its tabs and its next step, until you finish it.' : 'Nothing is open. Start the next one.'}
      </p>
      <form
        className="grid max-w-xl gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void act(createQuest({ title, step }));
        }}
      >
        <Input aria-label="Quest" placeholder="Send the client proposal" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <Input aria-label="Next step" placeholder="Next step: add the pricing table" value={step} onChange={(e) => setStep(e.target.value)} />
        <Button type="submit" look="main" className="justify-self-start">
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
  const [current, ...others] = activeQuests(s);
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
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-5 px-6 py-5 lg:px-10 lg:py-7">
      <Backdrop />
      <header className="grid grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_minmax(0,34rem)_1fr]">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <Clock />
          <Weather />
        </div>
        <div className="order-last col-span-full lg:order-none lg:col-span-1">
          <SearchBox inputRef={searchRef} onOpen={openLibrary} />
        </div>
        <div className="flex items-center justify-end gap-2">
          <Button onClick={() => void attempt(startPark())}>
            <PanelBottomClose size={18} /> Park tabs
          </Button>
          <IconButton label="Library" className="bg-card" onClick={() => openLibrary('bookmarks')}>
            <LibraryIcon size={19} />
          </IconButton>
          <IconButton label="Settings" className="bg-card" onClick={() => setPanel({ is: 'settings' })}>
            <Gear size={19} />
          </IconButton>
          {settings.showProfile && <Profile settings={settings} />}
        </div>
      </header>
      {settings.showProgress && <Progress />}
      <MovedNotice />
      <Reminders />
      <main className="grid flex-1 content-center items-start gap-5 md:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        {current ? <QuestCard key={current.id} quest={current} /> : <Start first={!Object.keys(s.quest).length} />}
        <aside className="grid grid-cols-1 gap-3">
          <OtherQuests onOpenQuests={() => openLibrary('quests')} />
          {current && others.length < 2 && (
            <Button look="quiet" className="justify-self-start" onClick={() => setPanel({ is: 'new' })}>
              <Plus size={18} /> New quest
            </Button>
          )}
          <Today inputRef={taskRef} onOpenLists={() => openLibrary('lists')} />
        </aside>
      </main>
      <Dock />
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
