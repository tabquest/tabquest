import { lazy, Suspense } from 'react';
import { waitingNote } from '@/actions/questActions';
import { QuestEditor } from '@/features/quests/QuestEditor';
import { SaveTabsForm } from '@/features/quests/SaveTabsForm';
import { useAppState } from '@/storage/useAppState';
import { Dialog } from '@/ui/Dialog';
import { showToast } from '@/ui/toastStore';
import { AskForTabsDialog } from './AskForTabsDialog';
import type { Panel } from './panel';

// Not needed for the first paint.
const LibraryDialog = lazy(async () => ({
  default: (await import('@/features/library/LibraryDialog')).LibraryDialog,
}));
const SettingsDialog = lazy(async () => ({
  default: (await import('@/features/settings/SettingsDialog')).SettingsDialog,
}));

export interface PagePanelProps {
  panel: Panel;
  onClose: () => void;
  /** The browser has just allowed reading the open tabs. */
  onTabsAllowed: () => void;
}

/** Draws whichever dialog is open. */
export const PagePanel = ({ panel, onClose, onTabsAllowed }: PagePanelProps) => {
  const { quest: quests } = useAppState();
  switch (panel.kind) {
    case 'library':
      return (
        <Suspense>
          <LibraryDialog startTab={panel.tab} focusId={panel.focusId} onClose={onClose} />
        </Suspense>
      );
    case 'settings':
      return (
        <Suspense>
          <SettingsDialog onClose={onClose} />
        </Suspense>
      );
    case 'editQuest': {
      // By id: another tab can change which quest is current while this one is being edited.
      const quest = quests[panel.questId];
      return quest ? <QuestEditor key={quest.id} quest={quest} onClose={onClose} /> : null;
    }
    case 'newQuest':
      return (
        <Dialog title="New quest" onClose={onClose}>
          <SaveTabsForm
            tabs={[]}
            onDone={(displaced) => {
              onClose();
              if (displaced) showToast(waitingNote(displaced));
            }}
          />
        </Dialog>
      );
    case 'saveTabs':
      return (
        <Dialog title="Save these tabs" onClose={onClose}>
          <SaveTabsForm
            tabs={panel.tabs}
            onDone={(displaced) => {
              onClose();
              const note = displaced ? ` ${waitingNote(displaced)}` : '';
              showToast(`Saved. Your tabs are in the quest.${note}`);
            }}
          />
        </Dialog>
      );
    case 'askForTabs':
      return <AskForTabsDialog onAllowed={onTabsAllowed} onClose={onClose} />;
  }
};
