import { Button } from '@tabquest/ui/button';
import { downloadJson } from '@/platform/download';
import { db } from '@/storage/store';

const downloadEverything = async () => downloadJson('tabquest-raw-data.json', await db.area.getAll());

/** Shown when the page cannot be drawn: a way out and a way to save your data. */
export const RecoveryPage = ({ error }: { error: Error }) => (
  <main className="grid min-h-screen place-items-center p-6">
    <div className="max-w-md rounded-xl bg-popover p-8">
      <h1 className="mb-2 text-2xl font-semibold">Something broke on this page</h1>
      <p className="mb-4">Your saved data has not been changed. Reloading usually fixes it.</p>
      <p className="mb-6 font-mono text-sm break-words text-muted-foreground">{error.message}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="default" onClick={() => location.reload()}>
          Reload
        </Button>
        <Button onClick={() => void downloadEverything()}>Download my data</Button>
      </div>
    </div>
  </main>
);
