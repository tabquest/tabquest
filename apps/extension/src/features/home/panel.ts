import type { OpenTab } from '@/actions/tabActions';
import type { LibraryTab } from '@/features/library/LibraryDialog';

/** The one dialog that is open over the page. */
export type Panel =
  | { kind: 'library'; tab: LibraryTab; focusId: string }
  | { kind: 'settings' }
  | { kind: 'favourites' }
  | { kind: 'newQuest' }
  | { kind: 'editQuest'; questId: string }
  | { kind: 'saveTabs'; tabs: OpenTab[] }
  | { kind: 'askForTabs' };
