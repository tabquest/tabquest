import { appVersion } from '@/platform/browser';
import { Dialog } from '@/ui/Dialog';
import { DataSettings } from './DataSettings';
import { HelpSettings } from './HelpSettings';
import { LookSettings } from './LookSettings';
import { PageSettings } from './PageSettings';
import { ProfileSettings } from './ProfileSettings';

export const SettingsDialog = ({ onClose }: { onClose: () => void }) => (
  <Dialog title="Settings" onClose={onClose}>
    <LookSettings />
    <PageSettings />
    <ProfileSettings />
    <DataSettings />
    <HelpSettings />
    <p className="border-t border-line pt-4 text-sm text-soft">
      TabQuest {appVersion()}.{' '}
      <a
        className="underline underline-offset-2"
        href="https://github.com/tabquest/tabquest"
        target="_blank"
        rel="noreferrer"
      >
        Open source on GitHub
      </a>
    </p>
  </Dialog>
);
