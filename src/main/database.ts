import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import { v4 as uuidv4 } from 'uuid';

let db: any;
let dbPath: string;

// Get local date string (yyyy-MM-dd) for the current timezone
function getLocalDateStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getDbPath(): string {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'calendar.db');
}

// Persist database to disk
function saveDb(): void {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

export async function initDatabase(): Promise<void> {
  dbPath = getDbPath();
  console.log('[DB] Database path:', dbPath);

  // Ensure directory exists
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Use the asm.js build (no WASM needed, works reliably in Electron main process)
  const sqlJsPath = path.join(__dirname, '../../node_modules/sql.js/dist/sql-asm.js');
  const initSqlJs = require(sqlJsPath);

  let SQL: any;
  try {
    SQL = await initSqlJs();
    console.log('[DB] sql.js initialized');
  } catch (err) {
    console.error('[DB] Failed to init sql.js:', err);
    throw err;
  }

  // Load existing database if it exists
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(new Uint8Array(fileBuffer));
    console.log('[DB] Loaded existing database');
  } else {
    db = new SQL.Database();
    console.log('[DB] Created new database');
  }

  createTables();
  saveDb();
  console.log('[DB] Tables created and saved');
}

function createTables(): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT CHECK(type IN ('anytime', 'fixed', 'range', 'milestone')) NOT NULL,
      created_at TEXT NOT NULL,
      completed_at TEXT,
      archived_at TEXT,
      is_overdue INTEGER DEFAULT 0,
      start_date TEXT,
      due_date TEXT,
      due_date_end TEXT,
      fuzzy_time TEXT,
      project_id TEXT,
      role_id TEXT,
      parent_task_id TEXT,
      priority_override TEXT CHECK(priority_override IN ('low', 'normal', 'high', 'critical')),
      show_on_desktop INTEGER DEFAULT 1,
      tags TEXT,
      recurrence_rule TEXT,
      trigger_tasks TEXT,
      sort_order INTEGER DEFAULT 0,
      notes TEXT
    )
  `);

  // Migration: add notes column
  try { db.run('ALTER TABLE tasks ADD COLUMN notes TEXT'); } catch {}

  db.run(`
    CREATE TABLE IF NOT EXISTS archive (
      id TEXT PRIMARY KEY,
      original_task TEXT NOT NULL,
      archived_at TEXT NOT NULL,
      archive_reason TEXT CHECK(archive_reason IN ('completed', 'overdue', 'manual')) NOT NULL,
      project_id TEXT,
      expires_at TEXT,
      local_date TEXT
    )
  `);

  // Migration: add local_date column if it doesn't exist
  try {
    db.run('ALTER TABLE archive ADD COLUMN local_date TEXT');
  } catch {
    // Column already exists
  }

  // Backfill/fix local_date for all archive entries using JS local time conversion.
  // Previous backfill incorrectly used UTC date; this uses the actual local timezone.
  const allArchive = queryAll('SELECT id, archived_at FROM archive');
  let fixed = 0;
  for (const entry of allArchive) {
    const d = new Date(entry.archived_at);
    const correctLocalDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    db.run('UPDATE archive SET local_date = ?1 WHERE id = ?2', [correctLocalDate, entry.id]);
    fixed++;
  }
  if (fixed > 0) {
    saveDb();
    console.log(`[DB] Fixed local_date for ${fixed} archive entries`);
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  // Phase 2 tables
  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL,
      archived_at TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#888888',
      sort_order INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS task_templates (
      id TEXT PRIMARY KEY,
      project_id TEXT,
      role_id TEXT,
      name TEXT NOT NULL,
      recurrence TEXT,
      task_chain TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS trackers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT CHECK(type IN ('cycle', 'consumption')) NOT NULL,
      description TEXT,
      reminder_days_before INTEGER DEFAULT 3,
      created_at TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tracker_events (
      id TEXT PRIMARY KEY,
      tracker_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      event_date TEXT NOT NULL,
      notes TEXT,
      brand TEXT,
      quantity TEXT,
      created_at TEXT NOT NULL
    )
  `);
}

// Helper: run a SELECT and return array of row objects
function queryAll(sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);

  const results: any[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// Helper: run a SELECT and return first row
function queryOne(sql: string, params: any[] = []): any | null {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

// --- Task operations ---

export function getAllActiveTasks(): any[] {
  return queryAll(
    `SELECT * FROM tasks WHERE archived_at IS NULL AND completed_at IS NULL ORDER BY sort_order, created_at`
  );
}

export function getTasksByDate(date: string): any[] {
  return queryAll(`
    SELECT * FROM tasks
    WHERE archived_at IS NULL AND completed_at IS NULL
    AND (
      (type = 'fixed' AND due_date = ?1)
      OR (type = 'range' AND (
        (start_date IS NOT NULL AND due_date IS NOT NULL AND ?1 >= start_date AND ?1 <= COALESCE(due_date_end, due_date))
        OR (start_date IS NULL AND due_date IS NOT NULL AND ?1 <= COALESCE(due_date_end, due_date))
      ))
      OR (type = 'anytime')
    )
    ORDER BY sort_order, created_at
  `, [date]);
}

// For calendar day tooltips: only tasks with this exact due_date (no anytime, no broad ranges)
export function getTasksForCalendarDay(date: string): any[] {
  return queryAll(`
    SELECT * FROM tasks
    WHERE archived_at IS NULL AND completed_at IS NULL
    AND (
      (type = 'fixed' AND due_date = ?1)
      OR (type = 'range' AND due_date = ?1)
    )
    ORDER BY sort_order, created_at
  `, [date]);
}

export function getDatesWithTasks(yearMonth: string): any[] {
  const startDate = `${yearMonth}-01`;
  const endDate = `${yearMonth}-31`;

  const tasks = queryAll(`
    SELECT title, type, due_date, start_date, due_date_end,
      COALESCE(priority_override, 'normal') as priority
    FROM tasks
    WHERE archived_at IS NULL AND completed_at IS NULL
    AND type IN ('fixed', 'range')
    AND (
      (type = 'fixed' AND due_date >= ?1 AND due_date <= ?2)
      OR (type = 'range' AND COALESCE(due_date_end, due_date) >= ?1 AND COALESCE(start_date, due_date) <= ?2)
    )
    AND due_date IS NOT NULL
  `, [startDate, endDate]);

  // Fixed: single entry on due_date
  // Range: two entries — range_start on start_date, range_end on due_date (or due_date_end)
  const results: any[] = [];
  for (const t of tasks) {
    if (t.type === 'range') {
      // A = start_date, B = due_date, C = due_date_end
      const dateA = t.start_date || t.due_date;
      const dateB = t.due_date;
      const dateC = t.due_date_end;

      // Start diamond (hollow)
      results.push({ task_date: dateA, type: 'range_start', priority: t.priority, title: t.title });
      // Deadline diamond(s) (filled)
      if (dateB && dateB !== dateA) {
        results.push({ task_date: dateB, type: 'range_end', priority: t.priority, title: t.title });
      }
      if (dateC && dateC !== dateB && dateC !== dateA) {
        results.push({ task_date: dateC, type: 'range_end', priority: t.priority, title: t.title });
      }
    } else {
      results.push({ task_date: t.due_date, type: t.type, priority: t.priority, title: t.title });
    }
  }
  return results;
}

export function createTask(task: any): any {
  db.run(`
    INSERT INTO tasks (id, title, description, type, created_at, start_date, due_date, due_date_end,
      fuzzy_time, project_id, role_id, parent_task_id, priority_override, show_on_desktop, tags,
      recurrence_rule, trigger_tasks, sort_order, notes)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)
  `, [
    task.id, task.title, task.description, task.type, task.created_at,
    task.start_date, task.due_date, task.due_date_end, task.fuzzy_time,
    task.project_id, task.role_id, task.parent_task_id, task.priority_override,
    task.show_on_desktop, task.tags, task.recurrence_rule, task.trigger_tasks, task.sort_order,
    task.notes
  ]);
  saveDb();
  return queryOne('SELECT * FROM tasks WHERE id = ?1', [task.id]);
}

export function updateTask(id: string, updates: any): any {
  const keys = Object.keys(updates).filter(k => k !== 'id');
  if (keys.length === 0) return queryOne('SELECT * FROM tasks WHERE id = ?1', [id]);

  const setClauses = keys.map((k, i) => `${k} = ?${i + 2}`).join(', ');
  const params = [id, ...keys.map(k => updates[k])];

  db.run(`UPDATE tasks SET ${setClauses} WHERE id = ?1`, params);
  saveDb();
  return queryOne('SELECT * FROM tasks WHERE id = ?1', [id]);
}

export function deleteTask(id: string): void {
  db.run('DELETE FROM tasks WHERE id = ?1', [id]);
  saveDb();
}

export function completeTask(id: string): any {
  const now = new Date().toISOString();
  const localDate = getLocalDateStr();
  const task = queryOne('SELECT * FROM tasks WHERE id = ?1', [id]);
  if (!task) {
    console.log('[DB] completeTask: task not found for id:', id);
    return null;
  }

  const archiveId = uuidv4();
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + 12);

  console.log('[DB] completeTask:', {
    taskId: id,
    taskTitle: task.title,
    archiveId,
    archived_at: now,
    local_date: localDate,
  });

  db.run(`
    INSERT INTO archive (id, original_task, archived_at, archive_reason, project_id, expires_at, local_date)
    VALUES (?1, ?2, ?3, 'completed', ?4, ?5, ?6)
  `, [archiveId, JSON.stringify(task), now, task.project_id, expiresAt.toISOString(), localDate]);

  db.run('UPDATE tasks SET completed_at = ?1, archived_at = ?1 WHERE id = ?2', [now, id]);
  saveDb();
  return task;
}

// --- Overdue handling ---

export function archiveOverdueTasks(): string[] {
  const today = new Date().toISOString().split('T')[0];
  // For range tasks, use due_date_end (C) as the overdue threshold; for fixed, use due_date
  const overdueTasks = queryAll(`
    SELECT * FROM tasks
    WHERE archived_at IS NULL AND completed_at IS NULL
    AND type IN ('fixed', 'range')
    AND due_date IS NOT NULL
    AND COALESCE(due_date_end, due_date) < ?1
  `, [today]);

  const archivedIds: string[] = [];

  const localDate = getLocalDateStr();
  for (const task of overdueTasks) {
    const now = new Date().toISOString();
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12);

    db.run(`
      INSERT INTO archive (id, original_task, archived_at, archive_reason, project_id, expires_at, local_date)
      VALUES (?1, ?2, ?3, 'overdue', ?4, ?5, ?6)
    `, [uuidv4(), JSON.stringify(task), now, task.project_id, expiresAt.toISOString(), localDate]);

    db.run('UPDATE tasks SET archived_at = ?1, is_overdue = 1 WHERE id = ?2', [now, task.id]);
    archivedIds.push(task.id);
  }

  if (archivedIds.length > 0) saveDb();
  return archivedIds;
}

// Restore a completed/archived task back to active
export function restoreTask(archiveId: string): any {
  const archived = queryOne('SELECT * FROM archive WHERE id = ?1', [archiveId]);
  if (!archived) return null;

  const taskData = JSON.parse(archived.original_task);

  // Restore the task to active state
  db.run('UPDATE tasks SET completed_at = NULL, archived_at = NULL, is_overdue = 0 WHERE id = ?1', [taskData.id]);

  // If the task doesn't exist anymore (was deleted), re-create it
  const existing = queryOne('SELECT id FROM tasks WHERE id = ?1', [taskData.id]);
  if (!existing) {
    db.run(`
      INSERT INTO tasks (id, title, description, type, created_at, start_date, due_date, due_date_end,
        fuzzy_time, project_id, role_id, parent_task_id, priority_override, show_on_desktop, tags,
        recurrence_rule, trigger_tasks, sort_order, notes)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)
    `, [
      taskData.id, taskData.title, taskData.description, taskData.type, taskData.created_at,
      taskData.start_date, taskData.due_date, taskData.due_date_end, taskData.fuzzy_time,
      taskData.project_id, taskData.role_id, taskData.parent_task_id, taskData.priority_override,
      taskData.show_on_desktop ?? 1, taskData.tags, taskData.recurrence_rule, taskData.trigger_tasks,
      taskData.sort_order ?? 0, taskData.notes
    ]);
  }

  // Remove from archive
  db.run('DELETE FROM archive WHERE id = ?1', [archiveId]);
  saveDb();
  return taskData;
}

export function getOverdueDates(yearMonth: string): string[] {
  const startDate = `${yearMonth}-01`;
  const endDate = `${yearMonth}-31`;

  const rows = queryAll(`
    SELECT DISTINCT json_extract(original_task, '$.due_date') as due_date
    FROM archive
    WHERE archive_reason = 'overdue'
    AND json_extract(original_task, '$.due_date') >= ?1
    AND json_extract(original_task, '$.due_date') <= ?2
  `, [startDate, endDate]);

  return rows.map(r => r.due_date).filter(Boolean);
}

// Get overdue tasks whose due_date matches the given date
export function getOverdueForDate(date: string): any[] {
  return queryAll(`
    SELECT * FROM archive
    WHERE archive_reason = 'overdue'
    AND json_extract(original_task, '$.due_date') = ?1
    ORDER BY archived_at DESC
  `, [date]);
}

// --- Archive ---

export function getAllArchived(): any[] {
  return queryAll('SELECT * FROM archive ORDER BY archived_at DESC');
}

// Get tasks completed on a specific date (by local completion date)
export function getCompletedOnDate(date: string): any[] {
  const results = queryAll(`
    SELECT * FROM archive
    WHERE archive_reason = 'completed'
    AND local_date = ?1
    ORDER BY archived_at DESC
  `, [date]);

  console.log('[DB] getCompletedOnDate:', date, '->', results.length, 'found');
  return results;
}

// --- Export/Import ---

export function exportAllData(): any {
  const tasks = queryAll('SELECT * FROM tasks');
  const archived = queryAll('SELECT * FROM archive');
  const settings = queryAll('SELECT * FROM settings');
  const projects = queryAll('SELECT * FROM projects');
  const roles = queryAll('SELECT * FROM roles');
  const templates = queryAll('SELECT * FROM task_templates');
  const trackers = queryAll('SELECT * FROM trackers');
  const tracker_events = queryAll('SELECT * FROM tracker_events');
  return { tasks, archive: archived, settings, projects, roles, task_templates: templates, trackers, tracker_events, exported_at: new Date().toISOString() };
}

export function importData(data: any, mode: 'merge' | 'replace'): void {
  if (mode === 'replace') {
    db.run('DELETE FROM tracker_events');
    db.run('DELETE FROM trackers');
    db.run('DELETE FROM task_templates');
    db.run('DELETE FROM roles');
    db.run('DELETE FROM projects');
    db.run('DELETE FROM archive');
    db.run('DELETE FROM tasks');
    db.run('DELETE FROM settings');
  }

  if (data.tasks) {
    for (const task of data.tasks) {
      db.run(`
        INSERT OR REPLACE INTO tasks (id, title, description, type, created_at, completed_at, archived_at,
          is_overdue, start_date, due_date, due_date_end, fuzzy_time, project_id, role_id, parent_task_id,
          priority_override, show_on_desktop, tags, recurrence_rule, trigger_tasks, sort_order)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21)
      `, [
        task.id, task.title, task.description, task.type, task.created_at, task.completed_at,
        task.archived_at, task.is_overdue, task.start_date, task.due_date, task.due_date_end,
        task.fuzzy_time, task.project_id, task.role_id, task.parent_task_id, task.priority_override,
        task.show_on_desktop, task.tags, task.recurrence_rule, task.trigger_tasks, task.sort_order
      ]);
    }
  }

  if (data.archive) {
    for (const item of data.archive) {
      db.run(`
        INSERT OR REPLACE INTO archive (id, original_task, archived_at, archive_reason, project_id, expires_at, local_date)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
      `, [item.id, item.original_task, item.archived_at, item.archive_reason, item.project_id, item.expires_at, item.local_date || null]);
    }
  }

  if (data.settings) {
    for (const setting of data.settings) {
      db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)', [setting.key, setting.value]);
    }
  }

  if (data.projects) {
    for (const p of data.projects) {
      db.run('INSERT OR REPLACE INTO projects (id, name, description, created_at, archived_at) VALUES (?1, ?2, ?3, ?4, ?5)',
        [p.id, p.name, p.description, p.created_at, p.archived_at]);
    }
  }

  if (data.roles) {
    for (const r of data.roles) {
      db.run('INSERT OR REPLACE INTO roles (id, project_id, name, color, sort_order) VALUES (?1, ?2, ?3, ?4, ?5)',
        [r.id, r.project_id, r.name, r.color, r.sort_order]);
    }
  }

  if (data.task_templates) {
    for (const t of data.task_templates) {
      db.run('INSERT OR REPLACE INTO task_templates (id, project_id, role_id, name, recurrence, task_chain) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
        [t.id, t.project_id, t.role_id, t.name, t.recurrence, t.task_chain]);
    }
  }

  if (data.trackers) {
    for (const t of data.trackers) {
      db.run('INSERT OR REPLACE INTO trackers (id, name, type, description, reminder_days_before, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
        [t.id, t.name, t.type, t.description, t.reminder_days_before, t.created_at]);
    }
  }

  if (data.tracker_events) {
    for (const e of data.tracker_events) {
      db.run('INSERT OR REPLACE INTO tracker_events (id, tracker_id, event_type, event_date, notes, brand, quantity, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)',
        [e.id, e.tracker_id, e.event_type, e.event_date, e.notes, e.brand, e.quantity, e.created_at]);
    }
  }

  saveDb();
}

// --- Settings ---

export function getSetting(key: string): string | null {
  const row = queryOne('SELECT value FROM settings WHERE key = ?1', [key]);
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)', [key, value]);
  saveDb();
}

// --- Projects ---

export function getAllProjects(): any[] {
  return queryAll('SELECT * FROM projects WHERE archived_at IS NULL ORDER BY created_at');
}

export function getProject(id: string): any | null {
  return queryOne('SELECT * FROM projects WHERE id = ?1', [id]);
}

export function createProject(project: any): any {
  db.run(`INSERT INTO projects (id, name, description, created_at) VALUES (?1, ?2, ?3, ?4)`,
    [project.id, project.name, project.description, project.created_at]);
  saveDb();
  return queryOne('SELECT * FROM projects WHERE id = ?1', [project.id]);
}

export function updateProject(id: string, updates: any): any {
  const keys = Object.keys(updates).filter(k => k !== 'id');
  if (keys.length === 0) return getProject(id);
  const setClauses = keys.map((k, i) => `${k} = ?${i + 2}`).join(', ');
  db.run(`UPDATE projects SET ${setClauses} WHERE id = ?1`, [id, ...keys.map(k => updates[k])]);
  saveDb();
  return getProject(id);
}

export function deleteProject(id: string): void {
  // Delete roles, templates, and unlink tasks
  db.run('DELETE FROM roles WHERE project_id = ?1', [id]);
  db.run('DELETE FROM task_templates WHERE project_id = ?1', [id]);
  db.run('UPDATE tasks SET project_id = NULL, role_id = NULL WHERE project_id = ?1', [id]);
  db.run('DELETE FROM projects WHERE id = ?1', [id]);
  saveDb();
}

// --- Roles ---

export function getRolesByProject(projectId: string): any[] {
  return queryAll('SELECT * FROM roles WHERE project_id = ?1 ORDER BY sort_order, name', [projectId]);
}

export function createRole(role: any): any {
  db.run(`INSERT INTO roles (id, project_id, name, color, sort_order) VALUES (?1, ?2, ?3, ?4, ?5)`,
    [role.id, role.project_id, role.name, role.color, role.sort_order || 0]);
  saveDb();
  return queryOne('SELECT * FROM roles WHERE id = ?1', [role.id]);
}

export function updateRole(id: string, updates: any): any {
  const keys = Object.keys(updates).filter(k => k !== 'id');
  if (keys.length === 0) return queryOne('SELECT * FROM roles WHERE id = ?1', [id]);
  const setClauses = keys.map((k, i) => `${k} = ?${i + 2}`).join(', ');
  db.run(`UPDATE roles SET ${setClauses} WHERE id = ?1`, [id, ...keys.map(k => updates[k])]);
  saveDb();
  return queryOne('SELECT * FROM roles WHERE id = ?1', [id]);
}

export function deleteRole(id: string): void {
  db.run('UPDATE tasks SET role_id = NULL WHERE role_id = ?1', [id]);
  db.run('DELETE FROM roles WHERE id = ?1', [id]);
  saveDb();
}

// --- Tasks by project/role ---

export function getTasksByProject(projectId: string): any[] {
  return queryAll(
    'SELECT * FROM tasks WHERE project_id = ?1 AND archived_at IS NULL ORDER BY sort_order, created_at',
    [projectId]
  );
}

export function getTasksByRole(roleId: string): any[] {
  return queryAll(
    'SELECT * FROM tasks WHERE role_id = ?1 AND archived_at IS NULL ORDER BY sort_order, created_at',
    [roleId]
  );
}

export function getCompletedTasksByProject(projectId: string): any[] {
  return queryAll(`
    SELECT json_extract(original_task, '$.id') as id,
           json_extract(original_task, '$.title') as title,
           json_extract(original_task, '$.role_id') as role_id,
           json_extract(original_task, '$.due_date') as due_date,
           json_extract(original_task, '$.start_date') as start_date,
           json_extract(original_task, '$.type') as type,
           archived_at, archive_reason
    FROM archive
    WHERE project_id = ?1 AND archive_reason = 'completed'
    ORDER BY archived_at DESC
  `, [projectId]);
}

// --- Task Templates ---

export function getTemplatesByProject(projectId: string): any[] {
  return queryAll('SELECT * FROM task_templates WHERE project_id = ?1', [projectId]);
}

export function createTemplate(template: any): any {
  db.run(`INSERT INTO task_templates (id, project_id, role_id, name, recurrence, task_chain)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    [template.id, template.project_id, template.role_id, template.name,
     JSON.stringify(template.recurrence), JSON.stringify(template.task_chain)]);
  saveDb();
  return queryOne('SELECT * FROM task_templates WHERE id = ?1', [template.id]);
}

export function updateTemplate(id: string, updates: any): any {
  const data: any = { ...updates };
  if (data.recurrence && typeof data.recurrence !== 'string') data.recurrence = JSON.stringify(data.recurrence);
  if (data.task_chain && typeof data.task_chain !== 'string') data.task_chain = JSON.stringify(data.task_chain);
  const keys = Object.keys(data).filter(k => k !== 'id');
  if (keys.length === 0) return queryOne('SELECT * FROM task_templates WHERE id = ?1', [id]);
  const setClauses = keys.map((k, i) => `${k} = ?${i + 2}`).join(', ');
  db.run(`UPDATE task_templates SET ${setClauses} WHERE id = ?1`, [id, ...keys.map(k => data[k])]);
  saveDb();
  return queryOne('SELECT * FROM task_templates WHERE id = ?1', [id]);
}

export function deleteTemplate(id: string): void {
  db.run('DELETE FROM task_templates WHERE id = ?1', [id]);
  saveDb();
}

// --- Trigger chain execution ---

export function executeTriggerChain(completedTaskId: string): any[] {
  const task = queryOne('SELECT * FROM tasks WHERE id = ?1', [completedTaskId]);
  if (!task || !task.trigger_tasks) return [];

  let triggerIds: string[];
  try {
    triggerIds = JSON.parse(task.trigger_tasks);
  } catch {
    return [];
  }

  // trigger_tasks can contain either task IDs to activate or template chain step indices
  // For now, we support creating tasks from inline trigger definitions
  return triggerIds;
}

// --- Cleanup expired archives ---

export function cleanupExpiredArchives(): void {
  const now = new Date().toISOString();
  db.run('DELETE FROM archive WHERE expires_at IS NOT NULL AND expires_at < ?1', [now]);
  saveDb();
}

// --- Auto-Backup System ---

export function createBackup(): { created: boolean; backupCount: number } {
  const userDataPath = app.getPath('userData');
  const backupDir = path.join(userDataPath, 'backups');

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const today = getLocalDateStr();
  const backupPath = path.join(backupDir, `calendar-${today}.db`);

  // Check if backup already exists for today
  if (fs.existsSync(backupPath)) {
    const backups = getBackupFiles(backupDir);
    return { created: false, backupCount: backups.length };
  }

  // Copy current database to backup
  if (fs.existsSync(dbPath)) {
    fs.copyFileSync(dbPath, backupPath);
    console.log('[DB] Backup created:', backupPath);
  }

  // Cleanup: keep only last 7 backups
  const backups = getBackupFiles(backupDir);
  if (backups.length > 7) {
    const toDelete = backups.slice(0, backups.length - 7);
    for (const file of toDelete) {
      fs.unlinkSync(path.join(backupDir, file));
      console.log('[DB] Deleted old backup:', file);
    }
  }

  const remaining = getBackupFiles(backupDir);
  return { created: true, backupCount: remaining.length };
}

function getBackupFiles(backupDir: string): string[] {
  return fs.readdirSync(backupDir)
    .filter(f => f.startsWith('calendar-') && f.endsWith('.db'))
    .sort(); // sorted by date string ascending
}

export function getBackupCount(): number {
  const userDataPath = app.getPath('userData');
  const backupDir = path.join(userDataPath, 'backups');
  if (!fs.existsSync(backupDir)) return 0;
  return getBackupFiles(backupDir).length;
}

// --- Milestone dependencies ---

export function getDependentTasks(parentTaskId: string): any[] {
  return queryAll(
    'SELECT * FROM tasks WHERE parent_task_id = ?1 AND archived_at IS NULL',
    [parentTaskId]
  );
}

export function getAllMilestones(): any[] {
  return queryAll(
    `SELECT * FROM tasks WHERE type = 'milestone' AND archived_at IS NULL ORDER BY fuzzy_time, created_at`
  );
}

// --- Reset all data ---

export function resetAllData(): void {
  db.run('DELETE FROM tracker_events');
  db.run('DELETE FROM trackers');
  db.run('DELETE FROM task_templates');
  db.run('DELETE FROM roles');
  db.run('DELETE FROM projects');
  db.run('DELETE FROM archive');
  db.run('DELETE FROM tasks');
  db.run('DELETE FROM settings');
  saveDb();
}

// --- Trackers ---

export function getAllTrackers(): any[] {
  return queryAll('SELECT * FROM trackers ORDER BY created_at DESC');
}

export function getTracker(id: string): any | null {
  return queryOne('SELECT * FROM trackers WHERE id = ?1', [id]);
}

export function createTracker(data: any): any {
  db.run(`INSERT INTO trackers (id, name, type, description, reminder_days_before, created_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    [data.id, data.name, data.type, data.description, data.reminder_days_before, data.created_at]);
  saveDb();
  return queryOne('SELECT * FROM trackers WHERE id = ?1', [data.id]);
}

export function updateTracker(id: string, updates: any): any {
  const keys = Object.keys(updates).filter(k => k !== 'id');
  if (keys.length === 0) return getTracker(id);
  const setClauses = keys.map((k, i) => `${k} = ?${i + 2}`).join(', ');
  db.run(`UPDATE trackers SET ${setClauses} WHERE id = ?1`, [id, ...keys.map((k: string) => updates[k])]);
  saveDb();
  return getTracker(id);
}

export function deleteTracker(id: string): void {
  db.run('DELETE FROM tracker_events WHERE tracker_id = ?1', [id]);
  db.run('DELETE FROM trackers WHERE id = ?1', [id]);
  saveDb();
}

export function getTrackerEvents(trackerId: string): any[] {
  return queryAll('SELECT * FROM tracker_events WHERE tracker_id = ?1 ORDER BY event_date DESC', [trackerId]);
}

export function createTrackerEvent(data: any): any {
  db.run(`INSERT INTO tracker_events (id, tracker_id, event_type, event_date, notes, brand, quantity, created_at)
    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
    [data.id, data.tracker_id, data.event_type, data.event_date, data.notes, data.brand, data.quantity, data.created_at]);
  saveDb();
  return queryOne('SELECT * FROM tracker_events WHERE id = ?1', [data.id]);
}

export function deleteTrackerEvent(id: string): void {
  db.run('DELETE FROM tracker_events WHERE id = ?1', [id]);
  saveDb();
}

export function getTrackerStats(trackerId: string): any {
  const tracker = getTracker(trackerId);
  if (!tracker) return null;

  const events = queryAll('SELECT * FROM tracker_events WHERE tracker_id = ?1 ORDER BY event_date ASC', [trackerId]);

  if (tracker.type === 'cycle') {
    const starts = events.filter((e: any) => e.event_type === 'start');
    const intervals: number[] = [];
    for (let i = 1; i < starts.length; i++) {
      const prev = new Date(starts[i - 1].event_date).getTime();
      const curr = new Date(starts[i].event_date).getTime();
      intervals.push(Math.round((curr - prev) / (1000 * 60 * 60 * 24)));
    }
    const averageCycleDays = intervals.length > 0
      ? Math.round(intervals.reduce((a: number, b: number) => a + b, 0) / intervals.length)
      : null;
    const lastStartDate = starts.length > 0 ? starts[starts.length - 1].event_date : null;
    let predictedNextDate: string | null = null;
    if (lastStartDate && averageCycleDays) {
      const d = new Date(lastStartDate);
      d.setDate(d.getDate() + averageCycleDays);
      predictedNextDate = d.toISOString().split('T')[0];
    }
    return { averageCycleDays, lastStartDate, predictedNextDate, totalCycles: starts.length };
  } else {
    // consumption
    const opened = events.filter((e: any) => e.event_type === 'opened');
    const finished = events.filter((e: any) => e.event_type === 'finished');

    // Method 1: opened→finished pairs
    const pairedDurations: number[] = [];
    for (const o of opened) {
      const f = finished.find((fe: any) => new Date(fe.event_date) >= new Date(o.event_date));
      if (f) {
        const days = Math.round((new Date(f.event_date).getTime() - new Date(o.event_date).getTime()) / (1000 * 60 * 60 * 24));
        pairedDurations.push(days);
      }
    }

    // Method 2: intervals between consecutive "opened" dates (same as cycle logic)
    const openedIntervals: number[] = [];
    for (let i = 1; i < opened.length; i++) {
      const prev = new Date(opened[i - 1].event_date).getTime();
      const curr = new Date(opened[i].event_date).getTime();
      openedIntervals.push(Math.round((curr - prev) / (1000 * 60 * 60 * 24)));
    }

    // Use paired durations if available, otherwise use opened intervals
    const durations = pairedDurations.length > 0 ? pairedDurations : openedIntervals;
    const averageDurationDays = durations.length > 0
      ? Math.round(durations.reduce((a: number, b: number) => a + b, 0) / durations.length)
      : null;
    const lastOpenedDate = opened.length > 0 ? opened[opened.length - 1].event_date : null;
    let currentItemDays: number | null = null;
    if (lastOpenedDate) {
      const lastOpened = new Date(lastOpenedDate).getTime();
      const now = new Date().getTime();
      currentItemDays = Math.round((now - lastOpened) / (1000 * 60 * 60 * 24));
    }
    return { averageDurationDays, lastOpenedDate, currentItemDays, totalItems: opened.length };
  }
}

// --- Cycle Reminder Integration ---

// Sync cycle tracker reminders: create/update prediction tasks on the main calendar
export function syncCycleReminders(): { created: number; updated: number } {
  const trackers = queryAll("SELECT * FROM trackers WHERE type = 'cycle'");
  let created = 0, updated = 0;

  for (const tracker of trackers) {
    const events = queryAll('SELECT * FROM tracker_events WHERE tracker_id = ?1 ORDER BY event_date ASC', [tracker.id]);
    const starts = events.filter((e: any) => e.event_type === 'start');
    if (starts.length < 2) continue; // Need at least 2 starts for prediction

    // Calculate average from confirmed cycles only
    const intervals: number[] = [];
    for (let i = 1; i < starts.length; i++) {
      const prev = new Date(starts[i - 1].event_date).getTime();
      const curr = new Date(starts[i].event_date).getTime();
      intervals.push(Math.round((curr - prev) / (1000 * 60 * 60 * 24)));
    }
    const avgDays = Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length);
    if (avgDays <= 0) continue;

    const lastStart = starts[starts.length - 1].event_date;
    const reminderDaysBefore = tracker.reminder_days_before || 3;

    // Predict next date(s) — if prediction has passed and no Start logged, predict the one after too
    const today = getLocalDateStr();
    const predictions: string[] = [];
    let nextDate = new Date(lastStart);
    nextDate.setDate(nextDate.getDate() + avgDays);

    // Generate predictions until we have one in the future
    for (let attempt = 0; attempt < 5; attempt++) {
      const predictStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`;
      predictions.push(predictStr);
      if (predictStr >= today) break;
      // This prediction has passed without confirmation, add another
      nextDate = new Date(nextDate);
      nextDate.setDate(nextDate.getDate() + avgDays);
    }

    // For each prediction, ensure a reminder task exists
    for (const predictedDate of predictions) {
      // Calculate reminder date (X days before predicted)
      const reminderDate = new Date(predictedDate);
      reminderDate.setDate(reminderDate.getDate() - reminderDaysBefore);
      const reminderStr = `${reminderDate.getFullYear()}-${String(reminderDate.getMonth() + 1).padStart(2, '0')}-${String(reminderDate.getDate()).padStart(2, '0')}`;

      // Check if task already exists for this prediction
      const tag = `cycle_reminder:${tracker.id}:${predictedDate}`;
      const existing = queryOne("SELECT * FROM tasks WHERE tags = ?1 AND archived_at IS NULL AND completed_at IS NULL", [tag]);

      if (!existing) {
        // Check if it was already completed/archived (user confirmed this cycle)
        const archived = queryOne("SELECT * FROM archive WHERE json_extract(original_task, '$.tags') = ?1", [tag]);
        if (archived) continue; // Already handled

        // Create the reminder task
        db.run(`
          INSERT INTO tasks (id, title, description, type, created_at, due_date, start_date,
            priority_override, show_on_desktop, tags, sort_order)
          VALUES (?1, ?2, ?3, 'fixed', ?4, ?5, ?6, NULL, 1, ?7, 0)
        `, [
          uuidv4(),
          `${tracker.name} - predicted`,
          `Cycle prediction based on ${avgDays}-day average. Log "Start" in Tracker to confirm.`,
          new Date().toISOString(),
          predictedDate,
          reminderStr,
          tag,
        ]);
        saveDb();
        created++;
      }
    }
  }

  return { created, updated };
}
