import { IconButton } from '@tabquest/ui/button';
import { cn } from '@tabquest/ui/lib/cn';
import { Pencil, Star, Trash2 } from 'lucide-react';
import { applyChange, removeWithUndo } from '@/actions/applyChange';
import { formatTags, toggleLinkStar } from '@/domain/library';
import { hostOf, isWebUrl } from '@/platform/url';
import type { Link } from '@/storage/records';
import { SiteIcon } from '@/ui/SiteIcon';

export interface BookmarkItemProps {
  link: Link;
  isGrid: boolean;
  askGoogleForIcon: boolean;
  onEdit: () => void;
}

export const BookmarkItem = ({ link, isGrid, askGoogleForIcon, onEdit }: BookmarkItemProps) => (
  <li
    className={cn(
      'group relative flex gap-3 rounded-lg transition-colors hover:bg-muted',
      isGrid ? 'flex-col bg-muted p-5' : '-mx-3 items-center px-3 py-2',
    )}
  >
    <SiteIcon url={link.url} name={link.title} askGoogle={askGoogleForIcon} />
    <div className="min-w-0 flex-1">
      <a
        href={isWebUrl(link.url) ? link.url : undefined}
        title={`${link.title}\n${link.url}`}
        className="block truncate font-medium after:absolute after:inset-0"
      >
        {link.title}
      </a>
      <p className="truncate text-sm text-muted-foreground">
        {[hostOf(link.url), ...formatTags(link.tags)].join('  ')}
      </p>
    </div>
    <div className={cn('relative z-10 flex', isGrid && '-mb-2 -ml-2')}>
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
      <IconButton
        className="tip-end"
        label="Delete"
        onClick={() => void removeWithUndo('link', link, link.title)}
      >
        <Trash2 size={16} />
      </IconButton>
    </div>
  </li>
);
