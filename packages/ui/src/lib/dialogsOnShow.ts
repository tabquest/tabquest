import { createContext } from 'react';

/**
 * While true, dialogs are only on show: nothing in them can be used or closed. For a guided tour over the page.
 * Apart from the dialog itself, so a page can set it without loading any dialog code.
 */
export const DialogsOnShow = createContext(false);
