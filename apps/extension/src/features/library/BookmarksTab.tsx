import { Button, IconButton } from '@tabquest/ui/button';
import { Input } from '@tabquest/ui/input';
import { cn } from '@tabquest/ui/lib/cn';
import { Grid2x2, List as ListIcon } from 'lucide-react';
import { useState } from 'react';
import { updateSettings } from '@/actions/applyChange';
import { deleteCollection, restoreCollection, shownCollectionId } from '@/domain/groups';
import { containsText } from '@/domain/textSearch';
import type { AppState } from '@/storage/database';
import type { Link } from '@/storage/records';
import { useAppState } from '@/storage/useAppState';
import { EmptyState } from '@/ui/EmptyState';
import { BookmarkEditor } from './BookmarkEditor';
import { BookmarkItem } from './BookmarkItem';
import { GroupSidebar } from './GroupSidebar';

const isInGroup = (state: AppState, link: Link, groupId: string): boolean => {
  switch (groupId) {
    case 'all':
      return true;
    case 'pinned':
      return link.pinned;
    case 'none':
      return shownCollectionId(state, link) === null;
    default:
      return shownCollectionId(state, link) === groupId;
  }
};

export const BookmarksTab = () => {
  const state = useAppState();
  const { link: linksById, collection: collections, settings } = state;
  const [groupId, setGroupId] = useState('all');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<Link | 'new' | null>(null);

  const links = Object.values(linksById).sort((a, b) => b.createdAt - a.createdAt);
  const countIn = (id: string) => links.filter((link) => isInGroup(state, link, id)).length;
  // Typing searches everything, whatever collection is open.
  const shown = links.filter((link) =>
    filter.trim()
      ? containsText(filter, [link.title, link.url, ...link.tags])
      : isInGroup(state, link, groupId),
  );
  const isGrid = settings.linkView === 'grid';
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
      <GroupSidebar
        kind="collection"
        builtIn={[
          { id: 'all', name: 'All', count: countIn('all') },
          { id: 'pinned', name: 'Starred', count: countIn('pinned') },
          { id: 'none', name: 'Unsorted', count: countIn('none') },
        ]}
        groups={Object.values(collections)}
        countIn={countIn}
        selectedId={groupId}
        onSelect={setGroupId}
        deleteGroup={deleteCollection}
        restoreGroup={restoreCollection}
      />
      <div>
        <div className="mb-4 flex flex-wrap gap-2">
          <Input
            className="flex-[1_1_12rem]"
            aria-label="Filter"
            placeholder="Find a bookmark"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
          <IconButton
            className="tip-end"
            label={isGrid ? 'Show as list' : 'Show as grid'}
            onClick={() => void updateSettings({ linkView: isGrid ? 'list' : 'grid' })}
          >
            {isGrid ? <ListIcon size={18} /> : <Grid2x2 size={18} />}
          </IconButton>
          <Button variant="default" className="shrink-0" onClick={() => setEditing('new')}>
            Add bookmark
          </Button>
        </div>
        {!shown.length && (
          <EmptyState>
            {links.length ? 'Nothing here yet.' : 'No bookmarks yet. Add one, or import yours from Settings.'}
          </EmptyState>
        )}
        <ul
          className={cn(
            'grid',
            isGrid ? 'grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3' : 'grid-cols-1 gap-1',
          )}
        >
          {shown.map((link) => (
            <BookmarkItem
              key={link.id}
              link={link}
              isGrid={isGrid}
              askGoogleForIcon={settings.siteIcons}
              onEdit={() => setEditing(link)}
            />
          ))}
        </ul>
      </div>
      {editing && (
        <BookmarkEditor
          link={editing === 'new' ? null : editing}
          startCollectionId={collections[groupId] ? groupId : null}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
};
