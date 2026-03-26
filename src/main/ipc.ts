import { ipcMain, dialog, BrowserWindow, app } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import * as db from './database';
import fs from 'fs';

export function registerIpcHandlers(): void {
  // --- Tasks ---
  ipcMain.handle('task:getActive', () => {
    return db.getAllActiveTasks();
  });

  ipcMain.handle('task:getByDate', (_event, date: string) => {
    return db.getTasksByDate(date);
  });

  ipcMain.handle('task:getDatesWithTasks', (_event, yearMonth: string) => {
    return db.getDatesWithTasks(yearMonth);
  });

  ipcMain.handle('task:getForCalendarDay', (_event, date: string) => {
    return db.getTasksForCalendarDay(date);
  });

  ipcMain.handle('task:create', (_event, taskData: any) => {
    const task = {
      id: uuidv4(),
      title: taskData.title,
      description: taskData.description || null,
      type: taskData.type || 'anytime',
      created_at: new Date().toISOString(),
      start_date: taskData.start_date || null,
      due_date: taskData.due_date || null,
      due_date_end: taskData.due_date_end || null,
      fuzzy_time: taskData.fuzzy_time || null,
      project_id: taskData.project_id || null,
      role_id: taskData.role_id || null,
      parent_task_id: taskData.parent_task_id || null,
      priority_override: taskData.priority_override || null,
      show_on_desktop: taskData.show_on_desktop ?? 1,
      tags: taskData.tags ? JSON.stringify(taskData.tags) : null,
      recurrence_rule: taskData.recurrence_rule ? JSON.stringify(taskData.recurrence_rule) : null,
      trigger_tasks: taskData.trigger_tasks ? JSON.stringify(taskData.trigger_tasks) : null,
      sort_order: taskData.sort_order || 0,
      notes: taskData.notes || null,
    };
    return db.createTask(task);
  });

  ipcMain.handle('task:update', (_event, id: string, updates: any) => {
    return db.updateTask(id, updates);
  });

  ipcMain.handle('task:delete', (_event, id: string) => {
    db.deleteTask(id);
    return true;
  });

  ipcMain.handle('task:complete', (_event, id: string) => {
    return db.completeTask(id);
  });

  // --- Archive ---
  ipcMain.handle('archive:getAll', () => {
    return db.getAllArchived();
  });

  ipcMain.handle('archive:getOverdueDates', (_event, yearMonth: string) => {
    return db.getOverdueDates(yearMonth);
  });

  ipcMain.handle('archive:restore', (_event, archiveId: string) => {
    return db.restoreTask(archiveId);
  });

  ipcMain.handle('archive:getOverdueForDate', (_event, date: string) => {
    return db.getOverdueForDate(date);
  });

  ipcMain.handle('archive:getCompletedOnDate', (_event, date: string) => {
    return db.getCompletedOnDate(date);
  });

  // --- Export/Import ---
  ipcMain.handle('data:export', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const data = db.exportAllData();
    const result = await dialog.showSaveDialog(win!, {
      defaultPath: `calendar-export-${new Date().toISOString().split('T')[0]}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });

    if (!result.canceled && result.filePath) {
      fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
      return { success: true, path: result.filePath };
    }
    return { success: false };
  });

  ipcMain.handle('data:import', async (event, _data: any, mode: string) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    const result = await dialog.showOpenDialog(win!, {
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile'],
    });

    if (!result.canceled && result.filePaths.length > 0) {
      const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
      const data = JSON.parse(raw);
      db.importData(data, mode as 'merge' | 'replace');
      return { success: true };
    }
    return { success: false };
  });

  // --- Projects ---
  ipcMain.handle('project:getAll', () => db.getAllProjects());
  ipcMain.handle('project:get', (_event, id: string) => db.getProject(id));
  ipcMain.handle('project:create', (_event, data: any) => {
    return db.createProject({ id: uuidv4(), name: data.name, description: data.description || null, created_at: new Date().toISOString() });
  });
  ipcMain.handle('project:update', (_event, id: string, updates: any) => db.updateProject(id, updates));
  ipcMain.handle('project:delete', (_event, id: string) => { db.deleteProject(id); return true; });

  // --- Roles ---
  ipcMain.handle('role:getByProject', (_event, projectId: string) => db.getRolesByProject(projectId));
  ipcMain.handle('role:create', (_event, data: any) => {
    return db.createRole({ id: uuidv4(), project_id: data.project_id, name: data.name, color: data.color || '#888888', sort_order: data.sort_order || 0 });
  });
  ipcMain.handle('role:update', (_event, id: string, updates: any) => db.updateRole(id, updates));
  ipcMain.handle('role:delete', (_event, id: string) => { db.deleteRole(id); return true; });

  // --- Tasks by project/role ---
  ipcMain.handle('task:getByProject', (_event, projectId: string) => db.getTasksByProject(projectId));
  ipcMain.handle('task:getByRole', (_event, roleId: string) => db.getTasksByRole(roleId));
  ipcMain.handle('task:getCompletedByProject', (_event, projectId: string) => db.getCompletedTasksByProject(projectId));

  // --- Task Templates ---
  ipcMain.handle('template:getByProject', (_event, projectId: string) => db.getTemplatesByProject(projectId));
  ipcMain.handle('template:create', (_event, data: any) => {
    return db.createTemplate({ id: uuidv4(), ...data });
  });
  ipcMain.handle('template:update', (_event, id: string, updates: any) => db.updateTemplate(id, updates));
  ipcMain.handle('template:delete', (_event, id: string) => { db.deleteTemplate(id); return true; });
  ipcMain.handle('template:execute', (_event, templateId: string) => {
    // Instantiate tasks from a template
    const template = db.getTemplatesByProject('').find((t: any) => t.id === templateId);
    if (!template) return [];
    const chain = JSON.parse(template.task_chain || '[]');
    const recurrence = JSON.parse(template.recurrence || '{}');
    const now = new Date();
    const anchorDay = recurrence.anchor_day || now.getDate();
    const anchorDate = new Date(now.getFullYear(), now.getMonth(), anchorDay);
    const createdTasks: any[] = [];

    for (const step of chain) {
      const taskDueDate = step.offset_days != null
        ? new Date(anchorDate.getTime() + step.offset_days * 86400000).toISOString().split('T')[0]
        : null;
      const startDate = step.duration_days && taskDueDate
        ? new Date(new Date(taskDueDate).getTime() - step.duration_days * 86400000).toISOString().split('T')[0]
        : null;
      const task = {
        id: uuidv4(),
        title: step.title,
        description: null,
        type: step.type || 'fixed',
        created_at: now.toISOString(),
        start_date: startDate,
        due_date: taskDueDate,
        due_date_end: step.due_date_range ? new Date(now.getFullYear(), now.getMonth(), step.due_date_range[1]).toISOString().split('T')[0] : null,
        fuzzy_time: null,
        project_id: template.project_id,
        role_id: template.role_id,
        parent_task_id: null,
        priority_override: null,
        show_on_desktop: 1,
        tags: null,
        recurrence_rule: null,
        trigger_tasks: step.triggers_next ? null : null, // Chains are handled via completion
        sort_order: createdTasks.length,
      };
      createdTasks.push(db.createTask(task));
    }
    return createdTasks;
  });

  // --- Settings ---
  ipcMain.handle('settings:get', (_event, key: string) => {
    return db.getSetting(key);
  });

  ipcMain.handle('settings:set', (_event, key: string, value: string) => {
    db.setSetting(key, value);
    return true;
  });

  // --- Milestones ---
  ipcMain.handle('milestone:getAll', () => {
    return db.getAllMilestones();
  });

  ipcMain.handle('milestone:getDependents', (_event, parentTaskId: string) => {
    return db.getDependentTasks(parentTaskId);
  });

  // --- Backup ---
  ipcMain.handle('backup:getCount', () => {
    return db.getBackupCount();
  });

  ipcMain.handle('backup:create', () => {
    return db.createBackup();
  });

  // --- Auto-start ---
  ipcMain.handle('autostart:get', () => {
    const settings = app.getLoginItemSettings();
    return settings.openAtLogin;
  });

  ipcMain.handle('autostart:set', (_event, enabled: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enabled });
    return true;
  });

  // --- Reset all data ---
  ipcMain.handle('data:reset', () => {
    db.resetAllData();
    return true;
  });

  // --- Trackers ---
  ipcMain.handle('tracker:getAll', () => db.getAllTrackers());
  ipcMain.handle('tracker:get', (_event, id: string) => db.getTracker(id));
  ipcMain.handle('tracker:create', (_event, data: any) => {
    return db.createTracker({ id: uuidv4(), name: data.name, type: data.type, description: data.description || null, reminder_days_before: data.reminder_days_before ?? 3, created_at: new Date().toISOString() });
  });
  ipcMain.handle('tracker:update', (_event, id: string, updates: any) => db.updateTracker(id, updates));
  ipcMain.handle('tracker:delete', (_event, id: string) => { db.deleteTracker(id); return true; });

  // --- Tracker Events ---
  ipcMain.handle('trackerEvent:getByTracker', (_event, trackerId: string) => db.getTrackerEvents(trackerId));
  ipcMain.handle('trackerEvent:create', (_event, data: any) => {
    const event = db.createTrackerEvent({ id: uuidv4(), tracker_id: data.tracker_id, event_type: data.event_type, event_date: data.event_date, notes: data.notes || null, brand: data.brand || null, quantity: data.quantity || null, created_at: new Date().toISOString() });

    // After logging a cycle start, sync reminders (creates next prediction task)
    if (data.event_type === 'start') {
      const tracker = db.getTracker(data.tracker_id);
      if (tracker && tracker.type === 'cycle') {
        db.syncCycleReminders();
      }
    }

    return event;
  });
  ipcMain.handle('trackerEvent:delete', (_event, id: string) => { db.deleteTrackerEvent(id); return true; });

  // --- Tracker Stats ---
  ipcMain.handle('tracker:getStats', (_event, trackerId: string) => db.getTrackerStats(trackerId));
}
