import { configureStore } from '@reduxjs/toolkit';
import settingsReducer from './settingsSlice';
import bookmarkReducer from './bookmarkSlice';
import taskReducer from './taskSlice';
import notesReducer from './notesSlice';
import { listenToOtherTabs, tabSyncMiddleware } from './tabSync';

export const store = configureStore({
  reducer: {
    settings: settingsReducer,
    bookmarks: bookmarkReducer,
    tasks: taskReducer,
    notes: notesReducer
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(tabSyncMiddleware)
});

listenToOtherTabs(store);
