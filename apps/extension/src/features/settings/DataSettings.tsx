import { Button } from '@tabquest/ui/button';
import { useAppState } from '@/storage/useAppState';
import { FilePicker } from '@/ui/FilePicker';
import { attempt, showToast } from '@/ui/toastStore';
import { ActionRow } from './ActionRow';
import {
  downloadBackup,
  downloadOriginalV1Data,
  importBrowserBookmarks,
  restoreFromFile,
} from './dataTransfer';

/** Shows the message the work resolves to. */
const report = (work: Promise<string>) => void attempt(work.then((message) => showToast(message)));

export const DataSettings = () => {
  const { meta, unreadable } = useAppState();
  return (
    <>
      <p className="mb-3 text-muted-foreground">
        Everything stays in this browser. Removing the extension deletes it, so keep a backup.
      </p>
      {unreadable.length > 0 && (
        <p className="mb-3 text-destructive">
          {unreadable.length} saved {unreadable.length === 1 ? 'item' : 'items'} cannot be read. Nothing was
          deleted. Please report it.
        </p>
      )}
      <ActionRow title="Backup" hint="Everything except your photo.">
        <Button size="sm" onClick={downloadBackup}>
          Download backup
        </Button>
        <FilePicker
          label="Restore backup"
          accept="application/json,.json"
          onPick={(file) => report(restoreFromFile(file))}
        />
      </ActionRow>
      <ActionRow title="Browser bookmarks" hint="Folders become collections.">
        <Button size="sm" onClick={() => report(importBrowserBookmarks())}>
          Import browser bookmarks
        </Button>
      </ActionRow>
      {meta.migration?.fromV1 && (
        <ActionRow title="Version 1 data" hint="The untouched original, from before the update.">
          <Button size="sm" onClick={() => void attempt(downloadOriginalV1Data())}>
            Download original
          </Button>
        </ActionRow>
      )}
    </>
  );
};
