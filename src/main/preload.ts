import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  // Tasks
  getActiveTasks: () => ipcRenderer.invoke('task:getActive'),
  getTasksByDate: (date: string) => ipcRenderer.invoke('task:getByDate', date),
  getDatesWithTasks: (yearMonth: string) => ipcRenderer.invoke('task:getDatesWithTasks', yearMonth),
  getTasksForCalendarDay: (date: string) => ipcRenderer.invoke('task:getForCalendarDay', date),
  createTask: (task: any) => ipcRenderer.invoke('task:create', task),
  updateTask: (id: string, updates: any) => ipcRenderer.invoke('task:update', id, updates),
  deleteTask: (id: string) => ipcRenderer.invoke('task:delete', id),
  completeTask: (id: string) => ipcRenderer.invoke('task:complete', id),

  // Archive
  getArchived: () => ipcRenderer.invoke('archive:getAll'),
  getOverdueDates: (yearMonth: string) => ipcRenderer.invoke('archive:getOverdueDates', yearMonth),
  getCompletedOnDate: (date: string) => ipcRenderer.invoke('archive:getCompletedOnDate', date),
  getOverdueForDate: (date: string) => ipcRenderer.invoke('archive:getOverdueForDate', date),
  restoreTask: (archiveId: string) => ipcRenderer.invoke('archive:restore', archiveId),

  // Data
  exportData: () => ipcRenderer.invoke('data:export'),
  importData: (data: any, mode: string) => ipcRenderer.invoke('data:import', data, mode),

  // Projects
  getProjects: () => ipcRenderer.invoke('project:getAll'),
  getProject: (id: string) => ipcRenderer.invoke('project:get', id),
  createProject: (data: any) => ipcRenderer.invoke('project:create', data),
  updateProject: (id: string, updates: any) => ipcRenderer.invoke('project:update', id, updates),
  deleteProject: (id: string) => ipcRenderer.invoke('project:delete', id),

  // Roles
  getRolesByProject: (projectId: string) => ipcRenderer.invoke('role:getByProject', projectId),
  createRole: (data: any) => ipcRenderer.invoke('role:create', data),
  updateRole: (id: string, updates: any) => ipcRenderer.invoke('role:update', id, updates),
  deleteRole: (id: string) => ipcRenderer.invoke('role:delete', id),

  // Tasks by project/role
  getTasksByProject: (projectId: string) => ipcRenderer.invoke('task:getByProject', projectId),
  getTasksByRole: (roleId: string) => ipcRenderer.invoke('task:getByRole', roleId),
  getCompletedTasksByProject: (projectId: string) => ipcRenderer.invoke('task:getCompletedByProject', projectId),

  // Templates
  getTemplatesByProject: (projectId: string) => ipcRenderer.invoke('template:getByProject', projectId),
  createTemplate: (data: any) => ipcRenderer.invoke('template:create', data),
  updateTemplate: (id: string, updates: any) => ipcRenderer.invoke('template:update', id, updates),
  deleteTemplate: (id: string) => ipcRenderer.invoke('template:delete', id),
  executeTemplate: (templateId: string) => ipcRenderer.invoke('template:execute', templateId),

  // Settings
  getSetting: (key: string) => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),

  // Edit mode
  enterEditMode: () => ipcRenderer.send('editMode:enter'),
  exitEditMode: () => ipcRenderer.send('editMode:exit'),

  // Milestones
  getAllMilestones: () => ipcRenderer.invoke('milestone:getAll'),
  getDependentTasks: (parentTaskId: string) => ipcRenderer.invoke('milestone:getDependents', parentTaskId),

  // Backup
  getBackupCount: () => ipcRenderer.invoke('backup:getCount'),
  createManualBackup: () => ipcRenderer.invoke('backup:create'),

  // Auto-start
  getAutoStart: () => ipcRenderer.invoke('autostart:get'),
  setAutoStart: (enabled: boolean) => ipcRenderer.invoke('autostart:set', enabled),

  // Reset all data
  resetAllData: () => ipcRenderer.invoke('data:reset'),

  // Trackers
  getTrackers: () => ipcRenderer.invoke('tracker:getAll'),
  getTracker: (id: string) => ipcRenderer.invoke('tracker:get', id),
  createTracker: (data: any) => ipcRenderer.invoke('tracker:create', data),
  updateTracker: (id: string, updates: any) => ipcRenderer.invoke('tracker:update', id, updates),
  deleteTracker: (id: string) => ipcRenderer.invoke('tracker:delete', id),

  // Tracker Events
  getTrackerEvents: (trackerId: string) => ipcRenderer.invoke('trackerEvent:getByTracker', trackerId),
  createTrackerEvent: (data: any) => ipcRenderer.invoke('trackerEvent:create', data),
  deleteTrackerEvent: (id: string) => ipcRenderer.invoke('trackerEvent:delete', id),

  // Tracker Stats
  getTrackerStats: (trackerId: string) => ipcRenderer.invoke('tracker:getStats', trackerId),

  // Events from main process
  onQuickAddTask: (callback: () => void) => {
    ipcRenderer.on('quick-add-task', () => callback());
  },
  onOpenSettings: (callback: () => void) => {
    ipcRenderer.on('open-settings', () => callback());
  },
});

// Send user-interaction IPC on every click so main process can refresh stay-visible
window.addEventListener('DOMContentLoaded', () => {
  document.addEventListener('mousedown', () => {
    ipcRenderer.send('user-interaction');
  }, true);
});
