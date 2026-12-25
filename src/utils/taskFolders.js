export const DEFAULT_FOLDERS = [
    { id: 'today', title: 'Today', isDefault: true, count: 0 },
    { id: 'archive', title: 'Archive', isDefault: true, count: 0 },
];

const endOfToday = () => new Date().setHours(23, 59, 59, 999);

// Archive also holds unfinished tasks whose list was deleted.
export const isArchived = (task, folders) =>
    task.completed || task.folder === 'archive' || !folders.some(f => f.id === task.folder);

// Every task belongs to at least one folder, so none can disappear.
export const isInFolder = (task, folderId, folders) => {
    if (folderId === 'archive') return isArchived(task, folders);
    if (isArchived(task, folders)) return false;
    if (task.folder === folderId) return true;
    // Today also shows what is due or overdue in the other lists.
    return folderId === 'today' && !!task.reminderDateTime && new Date(task.reminderDateTime).getTime() <= endOfToday();
};
