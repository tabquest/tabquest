import { Tabs, TabsContent, TabsList, TabsTrigger } from '@tabquest/ui/tabs';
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

export const LibraryDialog = ({ startTab, focusId, onClose }: LibraryDialogProps) => (
  <Dialog title="Library" look="sheet" data-tour="library" onClose={onClose}>
    <Tabs defaultValue={startTab}>
      <TabsList className="mb-5 sm:-ml-4">
        {TABS.map(({ id, name }) => (
          <TabsTrigger key={id} value={id}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="quests">
        <QuestsTab onLeave={onClose} />
      </TabsContent>
      <TabsContent value="bookmarks">
        <BookmarksTab />
      </TabsContent>
      <TabsContent value="notes">
        <NotesTab openId={startTab === 'notes' ? focusId : ''} />
      </TabsContent>
      <TabsContent value="lists">
        <ListsTab openId={startTab === 'lists' ? focusId : ''} />
      </TabsContent>
    </Tabs>
  </Dialog>
);
