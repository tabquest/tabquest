import { useState } from 'react';
import { Dialog } from '../../ui/kit';
import { Bookmarks } from './Bookmarks';
import { Lists } from './Lists';
import { Notes } from './Notes';
import { Quests } from './Quests';

export type LibraryTab = 'quests' | 'bookmarks' | 'notes' | 'lists';
const TABS: [LibraryTab, string][] = [
  ['quests', 'Quests'],
  ['bookmarks', 'Bookmarks'],
  ['notes', 'Notes'],
  ['lists', 'Lists'],
];

export const Library = ({ start, focusId, onClose }: { start: LibraryTab; focusId: string; onClose: () => void }) => {
  const [tab, setTab] = useState(start);
  return (
    <Dialog title="Library" wide onClose={onClose}>
      <div role="tablist" className="mb-5 flex gap-1 border-b border-line">
        {TABS.map(([key, name]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className="-mb-px border-b-3 border-transparent px-4 py-2 font-semibold text-soft hover:text-ink aria-selected:border-accent aria-selected:text-ink"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="min-h-[52vh]">
        {tab === 'quests' && <Quests onLeave={onClose} />}
        {tab === 'bookmarks' && <Bookmarks />}
        {tab === 'notes' && <Notes openId={start === 'notes' ? focusId : ''} />}
        {tab === 'lists' && <Lists openId={start === 'lists' ? focusId : ''} />}
      </div>
    </Dialog>
  );
};
