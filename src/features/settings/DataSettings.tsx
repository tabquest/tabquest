import { useAppState } from '@/storage/useAppState';
import { Button } from '@/ui/Button';
import { FilePicker } from '@/ui/FilePicker';
import { attempt, showToast } from '@/ui/toastStore';
import {
  downloadBackup,
  downloadOriginalV1Data,
  importBrowserBookmarks,
  restoreFromFile,
} from './dataTransfer';
import { SettingsSection } from './SettingsSection';

/** Shows the message the work resolves to. */
const report = (work: Promise<string>) => void attempt(work.then((message) => showToast(message)));

export const DataSettings = () => {
  const { meta, unreadable } = useAppState();
  return (
    <SettingsSection title="Your data">
      <p className="mb-3 text-soft">
        Everything is stored in this browser only. Removing the extension deletes it, so keep a backup.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadBackup}>Download backup</Button>
        <FilePicker
          label="Restore backup"
          accept="application/json,.json"
          onPick={(file) => report(restoreFromFile(file))}
        />
        <Button onClick={() => report(importBrowserBookmarks())}>Import browser bookmarks</Button>
        {meta.migration?.fromV1 && (
          <Button onClick={() => void attempt(downloadOriginalV1Data())}>Download original v1 data</Button>
        )}
      </div>
      <p className="mt-2 text-sm text-soft">Backups do not include your photo.</p>
      {unreadable.length > 0 && (
        <p className="mt-3 text-warn">
          {unreadable.length} saved {unreadable.length === 1 ? 'item' : 'items'} cannot be read. Nothing was
          deleted. Please report it.
        </p>
      )}
    </SettingsSection>
  );
};
