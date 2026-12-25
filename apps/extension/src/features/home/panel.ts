import type { OpenTab } from '@/actions/tabActions';
import type { TourPlace } from '@/domain/tour';
import type { LibraryTab } from '@/features/library/LibraryDialog';
import type { CustomiseTab } from '@/features/settings/CustomisePanel';
import type { SettingsTab } from '@/features/settings/SettingsDialog';

/** The one dialog that is open over the page. */
export type Panel =
  | { kind: 'library'; tab: LibraryTab; focusId: string }
  | { kind: 'customise'; tab?: CustomiseTab }
  | { kind: 'settings'; tab?: SettingsTab }
  | { kind: 'favourites' }
  | { kind: 'newQuest' }
  | { kind: 'editQuest'; questId: string }
  | { kind: 'saveTabs'; tabs: OpenTab[] }
  | { kind: 'askForTabs' };

const PLACES: Record<TourPlace, Panel> = {
  'library:bookmarks': { kind: 'library', tab: 'bookmarks', focusId: '' },
  'library:notes': { kind: 'library', tab: 'notes', focusId: '' },
  'library:lists': { kind: 'library', tab: 'lists', focusId: '' },
  'customise:theme': { kind: 'customise', tab: 'theme' },
  'customise:style': { kind: 'customise', tab: 'style' },
  'customise:page': { kind: 'customise', tab: 'page' },
  'settings:data': { kind: 'settings', tab: 'data' },
};

export const panelForTour = (place: TourPlace | undefined): Panel | null => (place ? PLACES[place] : null);
