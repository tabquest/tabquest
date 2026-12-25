import { isArchived } from '../utils/taskFolders';

// A tab nobody is looking at waits, so the reminder shows in the visible tab if there is one.
const HIDDEN_TAB_DELAY = 20_000;

export const checkDueReminders = ({ tasks, folders }) => {
    const now = Date.now() - (document.hidden ? HIDDEN_TAB_DELAY : 0);
    return tasks.filter(task => {
        if (!task.reminderDateTime || task.reminderSent || isArchived(task, folders)) return false;
        const reminderTime = new Date(task.reminderDateTime);
        return now >= reminderTime;
    });
};

export const describeReminders = ([first, ...more]) =>
    more.length ? `${first.title} and ${more.length} more. Open Pro Tools to see them.` : first.title;
