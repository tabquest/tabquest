import { askPermission, ext } from '@/platform/browser';
import { Button } from '@/ui/Button';
import { Dialog } from '@/ui/Dialog';

export interface AskForTabsDialogProps {
  onAllowed: () => void;
  onClose: () => void;
}

/** Says why the browser is about to ask, before it asks. */
export const AskForTabsDialog = ({ onAllowed, onClose }: AskForTabsDialogProps) => {
  const ask = async () => {
    if (await askPermission('tabs')) onAllowed();
    else onClose();
  };
  return (
    <Dialog title="Save every open tab" onClose={onClose}>
      <p className="mb-3">
        TabQuest saves the tabs in this window to a quest, then closes them. Resume brings them all back. They
        are stored only on this computer.
      </p>
      <p className="mb-5 text-soft">
        Your browser will now ask about “browsing history”. That is its name for seeing which tabs are open;
        TabQuest never reads your history. Prefer to skip it? The TabQuest button in the browser toolbar saves
        one tab at a time without asking.
      </p>
      <Button look="main" disabled={!ext} onClick={() => void ask()}>
        Continue
      </Button>
    </Dialog>
  );
};
