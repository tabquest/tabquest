import { useDb } from '../../storage';
import { Button } from '../../ui/kit';
import { act, attempt } from '../../ui/toast';

const plural = (n: number, one: string, many = `${one}s`) => (n ? [`${n} ${n === 1 ? one : many}`] : []);

/** What happened to a v1 user's data, once, in plain words. */
export const MovedNotice = () => {
  const { meta, settings } = useDb();
  const m = meta.migration;
  if (!m || m.seen) return null;
  const moved = [
    ...plural(m.moved.bookmarks, 'bookmark'),
    ...plural(m.moved.notes, 'note'),
    ...plural(m.moved.tasks, 'task'),
    ...plural(m.moved.favourites, 'favourite site'),
  ];
  const close = () => act((s) => (s.meta.migration ? { meta: { ...s.meta, migration: { ...s.meta.migration, seen: true } } } : null));
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-card px-5 py-4">
      <div className="min-w-60 flex-1">
        <h2 className="font-extrabold">{m.failed.length ? 'Welcome to TabQuest 2. Some old data could not be read.' : 'Welcome to TabQuest 2. Your data is all here.'}</h2>
        <p className="text-soft">
          {moved.length > 0 && `${moved.join(', ')}. Bookmarks, notes and lists are now in Library. `}
          {settings.accent === 'scene' ? 'Scenes replace the old themes: pick one in Settings. ' : 'Scenes replace the old themes, and your colour stays. Change both in Settings. '}
          {m.rescued > 0 && `${plural(m.rescued, 'task')[0]} the old version had hidden ${m.rescued === 1 ? 'is' : 'are'} back. `}
          {m.failed.length > 0 && `Damaged: ${m.failed.join(', ')}. The original is untouched and you can download it. `}
          {m.skipped > 0 && `${plural(m.skipped, 'empty entry', 'empty entries')[0]} skipped. `}
        </p>
      </div>
      <div className="flex gap-2">
        {(m.failed.length > 0 || m.skipped > 0) && <Button onClick={() => void attempt(import('../settings/data').then((m) => m.downloadRaw()))}>Download original</Button>}
        <Button look="main" onClick={() => void close()}>
          Got it
        </Button>
      </div>
    </section>
  );
};
