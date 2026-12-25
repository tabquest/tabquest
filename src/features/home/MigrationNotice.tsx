import { applyChange } from '@/actions/applyChange';
import type { Change } from '@/storage/database';
import type { MigrationReport } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { attempt } from '@/ui/toastStore';

const count = (amount: number, one: string, many = `${one}s`) => `${amount} ${amount === 1 ? one : many}`;

const describeMove = (report: MigrationReport, keptColour: boolean): string => {
  const { moved, rescued, failed, skipped } = report;
  const movedItems = [
    moved.bookmarks && count(moved.bookmarks, 'bookmark'),
    moved.notes && count(moved.notes, 'note'),
    moved.tasks && count(moved.tasks, 'task'),
    moved.favourites && count(moved.favourites, 'favourite site'),
  ].filter(Boolean);
  const sentences = [
    movedItems.length && `${movedItems.join(', ')}. Bookmarks, notes and lists are now in Library.`,
    keptColour
      ? 'Scenes replace the old themes, and your colour stays. Change both in Settings.'
      : 'Scenes replace the old themes: pick one in Settings.',
    rescued && `${count(rescued, 'task')} the old version had hidden ${rescued === 1 ? 'is' : 'are'} back.`,
    failed.length && `Damaged: ${failed.join(', ')}. The original is untouched and you can download it.`,
    skipped && `${count(skipped, 'empty entry', 'empty entries')} skipped.`,
  ];
  return sentences.filter(Boolean).join(' ');
};

const markSeen = () =>
  applyChange(({ meta }): Change | null =>
    meta.migration ? { meta: { ...meta, migration: { ...meta.migration, seen: true } } } : null,
  );

const downloadOriginal = async () =>
  (await import('@/features/settings/dataTransfer')).downloadOriginalV1Data();

/** What happened to a v1 user's data, once, in plain words. */
export const MigrationNotice = () => {
  const { meta, settings } = useAppState();
  const report = meta.migration;
  if (!report || report.seen) return null;
  const hasFailed = report.failed.length > 0;
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-card px-5 py-4">
      <div className="min-w-60 flex-1">
        <h2 className="font-extrabold">
          Welcome to TabQuest 2. {hasFailed ? 'Some old data could not be read.' : 'Your data is all here.'}
        </h2>
        <p className="text-soft">{describeMove(report, settings.accent !== 'scene')}</p>
      </div>
      <div className="flex gap-2">
        {(hasFailed || report.skipped > 0) && (
          <Button onClick={() => void attempt(downloadOriginal())}>Download original</Button>
        )}
        <Button look="main" onClick={() => void markSeen()}>
          Got it
        </Button>
      </div>
    </section>
  );
};
