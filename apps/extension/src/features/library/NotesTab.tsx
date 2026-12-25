import { Button } from '@tabquest/ui/button';
import { Input } from '@tabquest/ui/input';
import { useState } from 'react';
import { containsText } from '@/domain/textSearch';
import { useAppState } from '@/storage/useAppState';
import { EmptyState } from '@/ui/EmptyState';
import { NoteCard } from './NoteCard';
import { NoteEditor } from './NoteEditor';

const NEW_NOTE = 'new';

export const NotesTab = ({ openId }: { openId: string }) => {
  const { note: notesById } = useAppState();
  const [filter, setFilter] = useState('');
  const [editingId, setEditingId] = useState<string | null>(notesById[openId] ? openId : null);
  const notes = Object.values(notesById)
    .filter((note) => containsText(filter, [note.title, note.body, ...note.tags]))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
  return (
    <>
      <div className="mb-4 flex gap-2">
        <Input
          aria-label="Filter"
          placeholder="Find a note"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        <Button variant="default" className="shrink-0" onClick={() => setEditingId(NEW_NOTE)}>
          New note
        </Button>
      </div>
      {!notes.length && (
        <EmptyState>
          {filter.trim() ? 'No note matches.' : 'No notes yet. Notes can be plain text, markdown or code.'}
        </EmptyState>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
        {notes.map((note) => (
          <NoteCard key={note.id} note={note} onOpen={() => setEditingId(note.id)} />
        ))}
      </ul>
      {editingId && (
        <NoteEditor key={editingId} note={notesById[editingId] ?? null} onClose={() => setEditingId(null)} />
      )}
    </>
  );
};
