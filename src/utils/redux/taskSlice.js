import { createSlice } from '@reduxjs/toolkit';
import { loadFromLocalStorage, saveToLocalStorage } from '../storage';
import { DEFAULT_FOLDERS, isArchived } from '../taskFolders';

const load = () => {
  const { folders, tasks } = loadFromLocalStorage();
  return {
    folders: [...DEFAULT_FOLDERS, ...folders.filter(f => !DEFAULT_FOLDERS.some(df => df.id === f.id))],
    tasks,
  };
};

const save = (state) => saveToLocalStorage(state.folders.filter(f => !f.isDefault), state.tasks);

const taskSlice = createSlice({
  name: 'tasks',
  // Loaded at start, not when the Tasks panel opens: reminders need the tasks right away.
  initialState: load,
  reducers: {
    reload: () => load(),
    addFolder: (state, action) => {
      state.folders.push(action.payload);
      save(state);
    },
    updateFolder: (state, action) => {
      const { id, title } = action.payload;
      const folder = state.folders.find(f => f.id === id);
      if (folder) {
        folder.title = title;
      }
      save(state);
    },
    deleteFolder: (state, action) => {
      const id = action.payload;
      state.folders = state.folders.filter(f => f.id !== id);
      state.tasks.forEach(task => {
        if (task.folder === id) {
          task.folder = 'archive';
          task.previousFolder = id;
        }
      });
      save(state);
    },
    addTask: (state, action) => {
      state.tasks.push(action.payload);
      save(state);
    },
    updateTask: (state, action) => {
      const { id, updates } = action.payload;
      const task = state.tasks.find(t => t.id === id);
      if (task) {
        Object.assign(task, updates);
      }
      save(state);
    },
    toggleTask: (state, action) => {
      const task = state.tasks.find(t => t.id === action.payload);
      if (!task) return;
      if (task.completed) {
        // Back to its list, or to Today when that list is gone.
        const home = [task.previousFolder, task.originalFolder].find(id => id !== 'archive' && state.folders.some(f => f.id === id));
        task.folder = home || 'today';
        task.previousFolder = null;
        task.completedDate = null;
      } else {
        task.previousFolder = task.folder;
        task.folder = 'archive';
        task.completedDate = Date.now();
      }
      task.completed = !task.completed;
      save(state);
    },
    deleteTask: (state, action) => {
      state.tasks = state.tasks.filter(t => t.id !== action.payload);
      save(state);
    },
    clearArchive: (state) => {
      state.tasks = state.tasks.filter(t => !isArchived(t, state.folders));
      save(state);
    },
    markReminded: (state, action) => {
      state.tasks.forEach(task => {
        if (action.payload.includes(task.id)) task.reminderSent = true;
      });
      save(state);
    },
  },
});

export const {
  addFolder,
  updateFolder,
  deleteFolder,
  addTask,
  updateTask,
  toggleTask,
  deleteTask,
  clearArchive,
  markReminded,
} = taskSlice.actions;

export default taskSlice.reducer;
