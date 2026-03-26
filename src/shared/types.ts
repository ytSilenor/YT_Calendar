export type TaskType = 'anytime' | 'fixed' | 'range' | 'milestone';
export type Priority = 'low' | 'normal' | 'elevated' | 'high' | 'critical';
export type PriorityOverride = 'low' | 'normal' | 'high' | 'critical' | null;
export type ArchiveReason = 'completed' | 'overdue' | 'manual';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  type: TaskType;
  created_at: string;
  completed_at: string | null;
  archived_at: string | null;
  is_overdue: number; // 0 or 1 for SQLite
  start_date: string | null;
  due_date: string | null;
  due_date_end: string | null;
  fuzzy_time: string | null;
  project_id: string | null;
  role_id: string | null;
  parent_task_id: string | null;
  priority_override: PriorityOverride;
  show_on_desktop: number; // 0 or 1
  tags: string | null; // JSON array
  recurrence_rule: string | null; // JSON
  trigger_tasks: string | null; // JSON array
  sort_order: number;
}

export interface ArchivedTask {
  id: string;
  original_task: string; // JSON snapshot
  archived_at: string;
  archive_reason: ArchiveReason;
  project_id: string | null;
  expires_at: string | null;
}

export interface TaskWithPriority extends Task {
  calculated_priority: Priority;
}

// IPC channel names
export const IPC = {
  // Tasks
  TASK_GET_ALL: 'task:getAll',
  TASK_GET_ACTIVE: 'task:getActive',
  TASK_GET_BY_DATE: 'task:getByDate',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_DELETE: 'task:delete',
  TASK_COMPLETE: 'task:complete',
  TASK_GET_DATES_WITH_TASKS: 'task:getDatesWithTasks',

  // Archive
  ARCHIVE_GET_ALL: 'archive:getAll',
  ARCHIVE_GET_OVERDUE_DATES: 'archive:getOverdueDates',

  // Export/Import
  DATA_EXPORT: 'data:export',
  DATA_IMPORT: 'data:import',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
} as const;
