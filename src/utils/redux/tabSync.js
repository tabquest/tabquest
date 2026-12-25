// Every open tab has its own copy of the data. Without this, a tab opened earlier
// saves its old copy over whatever another tab has saved since.
const KEYS = {
    bookmarks: ['bookmarkManager'],
    notes: ['notesManager'],
    settings: ['settings'],
    tasks: ['taskFolders', 'tasks'],
};

const read = (slice) => KEYS[slice].map(key => localStorage.getItem(key));
const isReadable = (values) => {
    try {
        values.forEach(value => JSON.parse(value));
        return true;
    } catch {
        return false;
    }
};

const seen = Object.fromEntries(Object.keys(KEYS).map(slice => [slice, read(slice).join('\n')]));

const refresh = (dispatch, slice) => {
    const values = read(slice);
    if (values.join('\n') === seen[slice] || !isReadable(values)) return;
    seen[slice] = values.join('\n');
    dispatch({ type: `${slice}/reload` });
};

// Before a change, take in what other tabs saved. The change is then applied to that.
// Tabs of one extension share a thread, so no other tab can save between the two.
export const tabSyncMiddleware = () => (next) => (action) => {
    const slice = String(action.type).split('/')[0];
    if (!KEYS[slice]) return next(action);
    refresh(next, slice);
    const result = next(action);
    seen[slice] = read(slice).join('\n');
    return result;
};

// Show changes made in other tabs, also after the browser had put this one to sleep.
export const listenToOtherTabs = (store) => {
    const refreshAll = () => Object.keys(KEYS).forEach(slice => refresh(store.dispatch, slice));
    window.addEventListener('storage', refreshAll);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) refreshAll();
    });
};
