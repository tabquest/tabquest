import { Button } from '@tabquest/ui/button';
import { applyChange } from '@/actions/applyChange';
import { downloadOriginalV1Data } from '@/features/settings/dataTransfer';
import type { Change } from '@/storage/database';
import type { MigrationReport } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';
import { attempt } from '@/ui/toastStore';

const count = (amount: number, one: string, many = `${one}s`) => `${amount} ${amount === 1 ? one : many}`;

/** What came along, and where it is now. */
const listMoved = ({ moved }: MigrationReport): [what: string, where: string][] => {
  const rows: [number, string, string][] = [
    [moved.bookmarks, 'bookmark', 'Library'],
    [moved.notes, 'note', 'Library'],
    [moved.tasks, 'task', 'Today, and Lists in Library'],
    [moved.favourites, 'favourite site', 'Bottom of the page'],
  ];
  return rows.filter(([amount]) => amount > 0).map(([amount, what, where]) => [count(amount, what), where]);
};

const describeRest = ({ rescued, failed, skipped }: MigrationReport, keptColour: boolean): string =>
  [
    keptColour
      ? 'Your colour stays. The old themes are now four lights, in Settings.'
      : 'The old themes are now four lights, in Settings.',
    rescued && `${count(rescued, 'task')} the old version had hidden ${rescued === 1 ? 'is' : 'are'} back.`,
    failed.length && `Damaged: ${failed.join(', ')}. The original is untouched and you can download it.`,
    skipped && `${count(skipped, 'empty entry', 'empty entries')} skipped.`,
  ]
    .filter(Boolean)
    .join(' ');

const markSeen = () =>
  applyChange(({ meta }): Change | null =>
    meta.migration ? { meta: { ...meta, migration: { ...meta.migration, seen: true } } } : null,
  );

export interface WelcomeBackDialogProps {
  report: MigrationReport;
  onStartTour: () => void;
}

/** What happened to a v1 user's data, once, in plain words. */
export const WelcomeBackDialog = ({ report, onStartTour }: WelcomeBackDialogProps) => {
  const { accent } = useAppState().settings;
  const hasFailed = report.failed.length > 0;
  const showAround = () => {
    void markSeen();
    onStartTour();
  };
  return (
    <Dialog
      title="Welcome to TabQuest 2"
      hideHeader
      onClose={() => void markSeen()}
      className="w-[min(35rem,calc(100vw-2rem))]"
    >
      <div className="p-9">
        <h2 className="text-[1.9rem] leading-[1.12] font-medium tracking-[-0.03em] text-balance">
          {hasFailed ? 'Some old data could not be read.' : 'New page. Your data is all here.'}
        </h2>
        <dl className="mt-6 grid gap-2.5">
          {listMoved(report).map(([what, where]) => (
            <div key={what} className="flex justify-between gap-6">
              <dt className="font-medium">{what}</dt>
              <dd className="text-muted-foreground">{where}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-muted-foreground">{describeRest(report, accent !== 'scene')}</p>
        <div className="mt-8 flex flex-wrap justify-end gap-2">
          {(hasFailed || report.skipped > 0) && (
            <Button variant="ghost" onClick={() => void attempt(downloadOriginalV1Data())}>
              Download original
            </Button>
          )}
          <Button variant="ghost" onClick={() => void markSeen()}>
            Got it
          </Button>
          <Button variant="default" onClick={showAround}>
            Show me around
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
