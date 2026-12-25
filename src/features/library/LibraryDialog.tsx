import { useState } from 'react';
import { Dialog } from '@/ui/Dialog';
import { BookmarksTab } from './BookmarksTab';
import { ListsTab } from './ListsTab';
import { NotesTab } from './NotesTab';
import { QuestsTab } from './QuestsTab';

const TABS = [
  { id: 'quests', name: 'Quests' },
  { id: 'bookmarks', name: 'Bookmarks' },
  { id: 'notes', name: 'Notes' },
  { id: 'lists', name: 'Lists' },
] as const;
export type LibraryTab = (typeof TABS)[number]['id'];

export interface LibraryDialogProps {
  startTab: LibraryTab;
  /** The note or list to open in `startTab`. Empty for none. */
  focusId: string;
  onClose: () => void;
}

export const LibraryDialog = ({ startTab, focusId, onClose }: LibraryDialogProps) => {
  const [openTab, setOpenTab] = useState<LibraryTab>(startTab);
  return (
    <Dialog title="Library" wide onClose={onClose}>
      <div role="tablist" className="mb-5 flex gap-1 border-b border-line">
        {TABS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={openTab === id}
            onClick={() => setOpenTab(id)}
            className="-mb-px border-b-3 border-transparent px-4 py-2 font-semibold text-soft hover:text-ink aria-selected:border-accent aria-selected:text-ink"
          >
            {name}
          </button>
        ))}
      </div>
      {openTab === 'quests' && <QuestsTab onLeave={onClose} />}
      {openTab === 'bookmarks' && <BookmarksTab />}
      {openTab === 'notes' && <NotesTab openId={startTab === 'notes' ? focusId : ''} />}
      {openTab === 'lists' && <ListsTab openId={startTab === 'lists' ? focusId : ''} />}
    </Dialog>
  );
};
