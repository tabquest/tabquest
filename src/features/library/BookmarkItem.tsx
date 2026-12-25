import { Pencil, Star, Trash2 } from 'lucide-react';
import { applyChange, removeWithUndo } from '@/actions/applyChange';
import { formatTags, toggleLinkStar } from '@/domain/library';
import { hostOf, isWebUrl } from '@/platform/url';
import type { Link } from '@/storage/records';
import { classNames } from '@/ui/classNames';
import { IconButton } from '@/ui/IconButton';
import { SiteIcon } from '@/ui/SiteIcon';

export interface BookmarkItemProps {
  link: Link;
  isGrid: boolean;
  askGoogleForIcon: boolean;
  onEdit: () => void;
}

export const BookmarkItem = ({ link, isGrid, askGoogleForIcon, onEdit }: BookmarkItemProps) => (
  <li
    className={classNames(
      'group relative flex gap-3 rounded-xl hover:bg-well',
      isGrid ? 'flex-col border border-line p-4' : 'items-center px-3 py-2',
    )}
  >
    <SiteIcon url={link.url} name={link.title} askGoogle={askGoogleForIcon} />
    <div className="min-w-0 flex-1">
      <a
        href={isWebUrl(link.url) ? link.url : undefined}
        title={link.url}
        className="block truncate font-semibold after:absolute after:inset-0"
      >
        {link.title}
      </a>
      <p className="truncate text-sm text-soft">{[hostOf(link.url), ...formatTags(link.tags)].join('  ')}</p>
    </div>
    <div className={classNames('relative z-10 flex', isGrid && '-mb-2 -ml-2')}>
      <IconButton
        label={link.pinned ? 'Remove star' : 'Star'}
        aria-pressed={link.pinned}
        onClick={() => void applyChange(toggleLinkStar(link.id))}
      >
        <Star size={17} fill={link.pinned ? 'currentColor' : 'none'} />
      </IconButton>
      <IconButton label="Edit" onClick={onEdit}>
        <Pencil size={16} />
      </IconButton>
      <IconButton label="Delete" onClick={() => void removeWithUndo('link', link, link.title)}>
        <Trash2 size={16} />
      </IconButton>
    </div>
  </li>
);
