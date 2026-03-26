interface CalendarAPI {
  // Tasks
  getActiveTasks(): Promise<any[]>;
  getTasksByDate(date: string): Promise<any[]>;
  getDatesWithTasks(yearMonth: string): Promise<any[]>;
  getTasksForCalendarDay(date: string): Promise<any[]>;
  createTask(task: any): Promise<any>;
  updateTask(id: string, updates: any): Promise<any>;
  deleteTask(id: string): Promise<boolean>;
  completeTask(id: string): Promise<any>;

  // Archive
  getArchived(): Promise<any[]>;
  getOverdueDates(yearMonth: string): Promise<string[]>;
  getCompletedOnDate(date: string): Promise<any[]>;
  getOverdueForDate(date: string): Promise<any[]>;
  restoreTask(archiveId: string): Promise<any>;

  // Data
  exportData(): Promise<{ success: boolean; path?: string }>;
  importData(data: any, mode: string): Promise<{ success: boolean }>;

  // Projects
  getProjects(): Promise<any[]>;
  getProject(id: string): Promise<any>;
  createProject(data: any): Promise<any>;
  updateProject(id: string, updates: any): Promise<any>;
  deleteProject(id: string): Promise<boolean>;

  // Roles
  getRolesByProject(projectId: string): Promise<any[]>;
  createRole(data: any): Promise<any>;
  updateRole(id: string, updates: any): Promise<any>;
  deleteRole(id: string): Promise<boolean>;

  // Tasks by project/role
  getTasksByProject(projectId: string): Promise<any[]>;
  getTasksByRole(roleId: string): Promise<any[]>;
  getCompletedTasksByProject(projectId: string): Promise<any[]>;

  // Templates
  getTemplatesByProject(projectId: string): Promise<any[]>;
  createTemplate(data: any): Promise<any>;
  updateTemplate(id: string, updates: any): Promise<any>;
  deleteTemplate(id: string): Promise<boolean>;
  executeTemplate(templateId: string): Promise<any[]>;

  // Settings
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<boolean>;

  // Milestones
  getAllMilestones(): Promise<any[]>;
  getDependentTasks(parentTaskId: string): Promise<any[]>;

  // Backup
  getBackupCount(): Promise<number>;
  createManualBackup(): Promise<{ created: boolean; backupCount: number }>;

  // Auto-start
  getAutoStart(): Promise<boolean>;
  setAutoStart(enabled: boolean): Promise<boolean>;

  // Reset all data
  resetAllData(): Promise<boolean>;

  // Trackers
  getTrackers(): Promise<any[]>;
  getTracker(id: string): Promise<any>;
  createTracker(data: any): Promise<any>;
  updateTracker(id: string, updates: any): Promise<any>;
  deleteTracker(id: string): Promise<boolean>;

  // Tracker Events
  getTrackerEvents(trackerId: string): Promise<any[]>;
  createTrackerEvent(data: any): Promise<any>;
  deleteTrackerEvent(id: string): Promise<boolean>;

  // Tracker Stats
  getTrackerStats(trackerId: string): Promise<any>;

  // Edit mode
  enterEditMode(): void;
  exitEditMode(): void;

  // Events
  onQuickAddTask(callback: () => void): void;
  onOpenSettings(callback: () => void): void;
}

interface Window {
  api: CalendarAPI;
}
