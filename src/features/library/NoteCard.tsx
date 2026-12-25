import { Copy, Star, Trash2 } from 'lucide-react';
import { applyChange, removeWithUndo } from '@/actions/applyChange';
import { formatTags, toggleNoteStar } from '@/domain/library';
import type { Note } from '@/storage/records';
import { classNames } from '@/ui/classNames';
import { IconButton } from '@/ui/IconButton';
import { attempt } from '@/ui/toastStore';

export const NoteCard = ({ note, onOpen }: { note: Note; onOpen: () => void }) => (
  <li className="relative flex h-44 flex-col rounded-xl border border-line p-4 hover:bg-well">
    <button
      type="button"
      onClick={onOpen}
      className="truncate text-left font-bold after:absolute after:inset-0"
    >
      {note.title || 'Untitled note'}
    </button>
    {/* The wrapper takes the spare height; a clamped line must not stretch or hidden lines show. */}
    <div className="mt-1 min-h-0 flex-1">
      <p
        className={classNames(
          'line-clamp-3 whitespace-pre-wrap text-soft',
          note.kind === 'snippet' ? 'font-mono text-sm' : 'text-[15px]',
        )}
      >
        {note.body}
      </p>
    </div>
    <div className="flex items-center justify-between gap-2">
      <span className="truncate text-sm text-soft">{formatTags(note.tags).join(' ')}</span>
      <span className="relative z-10 -mr-2 -mb-2 flex">
        <IconButton
          label={note.pinned ? 'Remove star' : 'Star'}
          aria-pressed={note.pinned}
          onClick={() => void applyChange(toggleNoteStar(note.id))}
        >
          <Star size={17} fill={note.pinned ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton
          label="Copy text"
          onClick={() => void attempt(navigator.clipboard.writeText(note.body), 'Copied')}
        >
          <Copy size={16} />
        </IconButton>
        <IconButton
          label="Delete note"
          onClick={() => void removeWithUndo('note', note, note.title || 'note')}
        >
          <Trash2 size={16} />
        </IconButton>
      </span>
    </div>
  </li>
);
