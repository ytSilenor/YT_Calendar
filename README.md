# YT_Calendar v1.0

A desktop-resident calendar, task management, project tracking, and life cycle monitoring system for Windows 11. Built with Electron + React + TypeScript + SQLite.

---

## Quick Start

**No installation required.** Double-click `dist/win-unpacked/Desktop Calendar.exe` to launch. The app appears as a semi-transparent panel on your screen and a tray icon near the clock.

To build from source:
```bash
npm install
npm run pack
```
The packaged app will be in `dist/win-unpacked/`. See [Packaging](#packaging) for details.

---

## Feature Overview

### Calendar & Task Management
- **Month view calendar** with animated transitions, today highlight, and type-specific task indicators
- **Four task types**: Anytime (no deadline), Fixed Date (single deadline), Date Range (start/deadline/flexible end), Milestone (fuzzy time like "2027 Q2")
- **Priority engine** with automatic escalation based on proximity to deadlines — color-coded from gray (normal) to red (critical)
- **Two-stage priority for range tasks**: escalates differently as you approach the deadline start vs. the final deadline end
- **Task completion with undo**: 5-second undo bar after completing any task; restore completed tasks from day detail view
- **Overdue auto-archival**: tasks past their deadline are automatically archived hourly and on startup
- **Calendar day indicators**: solid dots for fixed-date tasks, hollow/filled diamonds for range start/end dates; past dates shown at reduced opacity

### Projects & Collaboration
- **Projects with roles**: create projects, assign colored roles, organize tasks by role
- **Project timeline**: horizontal Gantt-style visualization with thin lines per task, diamond markers, zoom controls
- **Recurring task templates**: define multi-step task chains with anchor days and offset scheduling; "Run" to instantiate all tasks
- **Trigger chains**: template steps can chain to the next step on completion

### Milestone Roadmap
- **Personal milestone timeline**: fuzzy time rendering ("2027 Q2" becomes a range block), zoom, dependency arrows between milestones
- **Milestone dependencies**: SVG bezier curves connecting dependent milestones
- **Next-step auto-suggestion**: toast notification when completing a milestone that has dependents
- **Dedicated milestone editor**: separate form with notes textarea and formatting toolbar (numbered lists, bullets, bold, quotes)
- **Milestone detail view**: read-only view with rendered markdown notes

### Life Cycle Tracker
- **Cycle trackers**: track recurring life events (e.g., menstrual cycles) with start/end logging, average calculation, and next-date prediction
- **Consumption trackers**: track product usage (e.g., shampoo, toothpaste) with opened/finished logging, brand/quantity, duration statistics
- **Cycle reminder integration**: predicted next dates auto-create calendar tasks; multiple predictions if cycles are skipped

### Settings & System
- **Accent color**: 8 desaturated color presets (Rose, Coral, Amber, Sage, Teal, Sky, Lavender, Mauve)
- **Background opacity**: adjustable slider (20%-90%)
- **Archive retention**: 6 months, 12 months, or forever
- **Auto-start on boot**: Windows startup integration
- **Auto-backup**: daily SQLite backup with 7-day retention
- **Export/Import**: full JSON export of all data; merge or replace import modes
- **Reset all data**: with confirmation dialog
- **System tray**: Show Calendar, Quick Add Task, Settings, Hide, Quit
- **Global hotkey**: Ctrl+Shift+Space opens quick-add from anywhere
- **Custom app icon**: from yt.jpg for window, tray, and packaged exe

### Window Behavior
- **Frameless transparent window**: dark gradient background with glass panel styling
- **Two interaction modes**: View mode (not draggable, click task to complete) and Edit mode (draggable, click task to edit)
- **Stay-visible mechanism**: re-applies alwaysOnTop after every user interaction to resist Windows show-desktop
- **No taskbar icon**: accessible only via system tray

---

## Detailed Usage Guide

### Creating Tasks

#### View Mode vs Edit Mode
- **View mode** (default): click the **Edit** button in the title bar to enter edit mode. In view mode, clicking a task completes it; clicking a date shows a read-only day view.
- **Edit mode**: the title bar becomes draggable. Clicking a task opens its editor. Clicking a date opens the "add task" form. Click **Done** to exit edit mode.

#### Anytime Task
1. Click **Edit** to enter edit mode
2. Click **+ New** in the task list, or click any date
3. Select **Anytime** type
4. Enter title and optional description
5. Click **Create**

#### Fixed Date Task
1. Enter edit mode, click a date on the calendar
2. Type defaults to **Fixed Date** with the clicked date as due date
3. Enter title, adjust due date if needed
4. Click **Create**

#### Date Range Task
1. Enter edit mode, click a date
2. Select **Date Range** type
3. Fill in **Earliest Completion** (start date), **Deadline** (due date), and optional **Flexible End** (latest acceptable completion)
4. The task appears in the list with format: "Mar 21 → Mar 25-28"

#### Milestone
1. Click **Roadmap** in the title bar (or click Roadmap in edit mode to go directly to the editor)
2. Click **+ Add** in the Roadmap view
3. Enter title, description, **Approximate Time** (e.g., "2027 Q2", "2026 H2", "Jun 2027")
4. Add **Notes** using the formatting toolbar (numbered lists, bullets, bold, quotes)
5. Click **Create**

### Completing Tasks
- **View mode**: click anywhere on a task card to complete it
- **Edit mode**: click the circle checkbox on the left side of a task
- **Undo**: a 5-second undo bar appears after completion
- **Restore**: in day detail view, completed tasks show a "Restore" button

### Calendar Navigation
- Use **left/right arrows** to change months
- **Today** is highlighted with the accent color
- **Hover** over any date to see task tooltips with contextual status
- Indicators: **solid dot** = fixed task, **hollow diamond** = range start, **filled diamond** = range deadline

### Projects
1. Click **Projects** in the title bar
2. Click **+ New** to create a project
3. Inside a project, use the **Roles** tab to create roles and assign tasks
4. Use the **Timeline** tab to see a Gantt-style visualization
5. Use the **Templates** tab to create recurring task chains

### Roadmap
1. Click **Roadmap** in the title bar
2. View milestones on a horizontal timeline with zoom controls
3. Click a milestone to see its detail view (non-edit mode) or edit it (edit mode)
4. Set **parent_task_id** to create dependency chains (shown as arrows)

### Life Tracker
1. Click **Tracker** in the title bar
2. Click **+ New** to create a tracker
3. Choose **Cycle** (recurring events) or **Consumption** (product usage)
4. Log events with the **+ Log Event** button
5. View statistics: average durations, predictions, item counts

### Settings
- Click the **gear icon** in the title bar, or use tray menu **Settings**
- **Accent Color**: click a color swatch to change the app's accent
- **Background Opacity**: drag the slider to adjust transparency
- **Archive Retention**: choose how long completed/overdue tasks are kept
- **Auto-start**: toggle Windows startup
- **Backup Now**: create a manual backup
- **Export/Import**: save or load all data as JSON
- **Reset All Data**: delete everything (with confirmation)

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| Ctrl+Shift+Space | Quick-add task (global, works from any app) |

### System Tray
Right-click the tray icon for: Show Calendar, Quick Add Task, Settings, Hide, Quit. Left-click to show the window.

---

## Project Structure

```
YT_Calendar/
├── package.json                 # npm config, scripts, electron-builder settings
├── tsconfig.json                # TypeScript config for renderer (noEmit, used by IDE/Vite)
├── tsconfig.main.json           # TypeScript config for main process (compiles to dist/main/)
├── vite.config.ts               # Vite bundler config for React renderer
├── tailwind.config.js           # Tailwind CSS configuration
├── postcss.config.js            # PostCSS plugins (Tailwind + Autoprefixer)
├── requirements.md              # Original project requirements document
├── yt.jpg                       # Source image for app icon
├── .gitignore                   # Git ignore rules
│
├── assets/                      # Generated app icons
│   ├── icon.ico                 # Multi-resolution ICO for Windows exe
│   ├── icon.png                 # 256x256 PNG for window icon
│   ├── icon-16.png              # 16x16 PNG for system tray
│   ├── icon-32.png              # 32x32 PNG
│   ├── icon-48.png              # 48x48 PNG
│   └── icon-256.png             # 256x256 PNG (same as icon.png)
│
├── src/
│   ├── main/                    # Electron main process (Node.js)
│   │   ├── main.ts              # App entry point. Creates BrowserWindow, manages single-instance
│   │   │                          lock, global hotkey (Ctrl+Shift+Space), auto-backup on startup,
│   │   │                          cycle reminder sync, stay-visible logic (alwaysOnTop on every
│   │   │                          user interaction), edit mode IPC (resizing).
│   │   ├── preload.ts           # Context bridge exposing window.api with ~45 IPC methods.
│   │   │                          Also registers mousedown listener that sends user-interaction
│   │   │                          IPC for the stay-visible mechanism.
│   │   ├── database.ts          # All SQLite operations via sql.js (asm.js build). 9 tables.
│   │   │                          Task CRUD, completion with local timezone date, archive/restore,
│   │   │                          overdue archival, project/role/template CRUD, milestone queries,
│   │   │                          tracker CRUD and stats calculation, cycle reminder sync,
│   │   │                          backup with 7-day retention, export/import, settings.
│   │   ├── ipc.ts               # Registers all ipcMain.handle() listeners. Maps renderer API
│   │   │                          calls to database functions. Handles file dialogs for
│   │   │                          export/import, template execution, auto-start toggle.
│   │   ├── tray.ts              # System tray icon and right-click context menu. Uses custom
│   │   │                          icon from assets/icon-16.png. Menu: Show, Quick Add, Settings,
│   │   │                          Hide, Quit. Left-click brings window to front.
│   │   └── sql.js.d.ts          # Ambient TypeScript declarations for the sql.js module.
│   │
│   ├── renderer/                # React frontend (bundled by Vite)
│   │   ├── index.html           # HTML entry point with transparent background
│   │   ├── index.tsx            # React root mount (StrictMode)
│   │   ├── App.tsx              # Root component. 9 views (main, day-detail, task-editor,
│   │   │                          projects, project-detail, roadmap, milestone-detail, tracker,
│   │   │                          settings). Manages edit/view modes, undo state, toast
│   │   │                          notifications, background opacity, editor source tracking.
│   │   ├── api.d.ts             # TypeScript declarations for window.api (CalendarAPI interface)
│   │   │
│   │   ├── styles/
│   │   │   └── index.css        # Global styles: Tailwind directives, CSS variables (--accent-color,
│   │   │                          --bg-opacity), scrollbar styling, range slider styling,
│   │   │                          focus-visible outline with accent color.
│   │   │
│   │   └── components/
│   │       ├── TitleBar.tsx      # Title bar with conditional drag (edit mode only). Shows
│   │       │                      Edit/Done button, Projects, Roadmap, Tracker links, Settings
│   │       │                      gear icon. Buttons only visible on main view.
│   │       ├── Calendar.tsx      # Month grid calendar. Type-specific indicators (dots for fixed,
│   │       │                      diamonds for range). Fetches prev/next month data for edge days.
│   │       │                      Contextual hover tooltips with range status labels. Today
│   │       │                      highlighted with accent color. Past-date indicators at 35% opacity.
│   │       ├── TaskList.tsx      # Priority-sorted task list below calendar. Completion animation.
│   │       │                      Description hover tooltip. Range date display with cross-month
│   │       │                      support ("Mar 27 → Apr 3"). Edit-mode "+ New" button.
│   │       ├── TaskEditor.tsx    # Dynamic form per task type. Milestone-only mode hides type tabs,
│   │       │                      shows notes textarea with formatting toolbar (1. bullet **B** > quote).
│   │       │                      Range mode shows "Earliest Completion"/"Deadline"/"Flexible End".
│   │       │                      CustomSelect for priority override.
│   │       ├── DayDetail.tsx     # Day panel showing active tasks + "Completed on this day" (from
│   │       │                      archive via local_date) + "Overdue" (archived tasks by due_date).
│   │       │                      Self-contained 5-second undo. Restore buttons. Non-edit click
│   │       │                      completes task; prevents duplicate completions.
│   │       ├── CustomSelect.tsx  # Dark-themed div-based dropdown replacing all native <select>
│   │       │                      elements. Semi-transparent trigger, click-outside-to-close.
│   │       ├── MilestoneDetail.tsx  # Read-only milestone view with rendered markdown: numbered
│   │       │                         lists, bullet points, **bold**, > blockquotes. Edit button.
│   │       ├── ProjectList.tsx   # Project list with inline create form and delete.
│   │       ├── ProjectView.tsx   # Project detail with 3 tabs: Roles (role CRUD, per-role tasks
│   │       │                      with tooltips, inline add → auto-edit), Timeline, Templates
│   │       │                      (create/run/delete with CustomSelect).
│   │       ├── Timeline.tsx      # Horizontal project timeline. 2px thin lines for range tasks,
│   │       │                      diamond markers at start, fixed-date tasks as diamonds only.
│   │       │                      Text below on dark background. Zoom, today line, hover tooltips.
│   │       ├── Roadmap.tsx       # Milestone roadmap with fuzzy time parsing. Thin lines with
│   │       │                      diamond markers. SVG dependency arrows. Zoom. "+ Add" button.
│   │       │                      Non-edit click → MilestoneDetail.
│   │       ├── Settings.tsx      # Settings panel: accent color (8 presets), opacity slider,
│   │       │                      archive retention, auto-start toggle, backup, export/import,
│   │       │                      reset all, multi-monitor placeholder.
│   │       └── Tracker.tsx       # Life cycle tracker. Cycle trackers (start/end events, average,
│   │                              prediction) and consumption trackers (opened/finished, brand,
│   │                              quantity, duration stats). List/detail/create/log views.
│   │
│   └── shared/                  # Code shared between main and renderer
│       ├── types.ts             # TypeScript interfaces: Task, ArchivedTask, TaskWithPriority.
│       │                          Type aliases for TaskType, Priority, PriorityOverride,
│       │                          ArchiveReason. IPC channel name constants.
│       └── priority.ts          # Priority calculation engine. Fixed tasks: single-deadline
│                                  escalation (>14d normal → ≤3d critical). Range tasks: two-stage
│                                  using due_date (B) and due_date_end (C). Sorting by priority
│                                  then due date. Color mapping per priority level.
│
└── dist/                        # Build output (gitignored)
    ├── main/                    # Compiled main process JavaScript
    └── renderer/                # Bundled renderer (HTML + JS + CSS)
```

---

## IPC API Reference

All methods are available via `window.api` in the renderer process.

### Tasks

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getActiveTasks()` | — | `Task[]` | All non-archived, non-completed tasks |
| `getTasksByDate(date)` | `date: string` (yyyy-MM-dd) | `Task[]` | Tasks relevant to a date (fixed on that date, ranges overlapping, anytime) |
| `getDatesWithTasks(yearMonth)` | `yearMonth: string` (yyyy-MM) | `{task_date, type, priority, title}[]` | Calendar indicator data; range tasks expanded to start/end entries |
| `getTasksForCalendarDay(date)` | `date: string` | `Task[]` | Only tasks with exact due_date match (no anytime, for tooltips) |
| `createTask(task)` | `task: object` (title, type, dates, etc.) | `Task` | Creates task with auto-generated UUID and timestamp |
| `updateTask(id, updates)` | `id: string`, `updates: object` | `Task` | Partial update of any task fields |
| `deleteTask(id)` | `id: string` | `boolean` | Permanently deletes a task |
| `completeTask(id)` | `id: string` | `Task` | Archives task as completed with local_date; returns original task data |

### Archive

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getArchived()` | — | `Archive[]` | All archive entries, newest first |
| `getOverdueDates(yearMonth)` | `yearMonth: string` | `string[]` | Dates with overdue tasks in a given month |
| `getCompletedOnDate(date)` | `date: string` | `Archive[]` | Tasks completed on a specific local date |
| `getOverdueForDate(date)` | `date: string` | `Archive[]` | Tasks that were overdue on a specific due_date |
| `restoreTask(archiveId)` | `archiveId: string` | `Task` | Moves archived task back to active; re-creates if deleted |

### Data Management

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `exportData()` | — | `{success, path?}` | Opens save dialog, exports all 9 tables as JSON |
| `importData(data, mode)` | `data: any`, `mode: 'merge'\|'replace'` | `{success}` | Opens file dialog, imports JSON data |
| `resetAllData()` | — | `boolean` | Deletes all data from all tables |

### Projects

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getProjects()` | — | `Project[]` | All non-archived projects |
| `getProject(id)` | `id: string` | `Project` | Single project by ID |
| `createProject(data)` | `{name, description?}` | `Project` | Creates project with UUID |
| `updateProject(id, updates)` | `id: string`, `updates: object` | `Project` | Partial update |
| `deleteProject(id)` | `id: string` | `boolean` | Deletes project, its roles, templates; unlinks tasks |

### Roles

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getRolesByProject(projectId)` | `projectId: string` | `Role[]` | All roles in a project |
| `createRole(data)` | `{project_id, name, color?}` | `Role` | Creates role with UUID |
| `updateRole(id, updates)` | `id: string`, `updates: object` | `Role` | Partial update |
| `deleteRole(id)` | `id: string` | `boolean` | Deletes role; unlinks tasks |

### Tasks by Project/Role

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getTasksByProject(projectId)` | `projectId: string` | `Task[]` | Active tasks in a project |
| `getTasksByRole(roleId)` | `roleId: string` | `Task[]` | Active tasks assigned to a role |
| `getCompletedTasksByProject(projectId)` | `projectId: string` | `Archive[]` | Completed task data for a project |

### Templates

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getTemplatesByProject(projectId)` | `projectId: string` | `Template[]` | All templates in a project |
| `createTemplate(data)` | `{project_id, role_id?, name, recurrence, task_chain}` | `Template` | Creates template with UUID |
| `updateTemplate(id, updates)` | `id: string`, `updates: object` | `Template` | Partial update |
| `deleteTemplate(id)` | `id: string` | `boolean` | Deletes template |
| `executeTemplate(templateId)` | `templateId: string` | `Task[]` | Instantiates all chain tasks with calculated dates |

### Milestones

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getAllMilestones()` | — | `Task[]` | All milestone-type tasks (active) |
| `getDependentTasks(parentTaskId)` | `parentTaskId: string` | `Task[]` | Tasks whose parent_task_id matches |

### Settings

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getSetting(key)` | `key: string` | `string \| null` | Get a setting value |
| `setSetting(key, value)` | `key: string`, `value: string` | `boolean` | Set a setting value |

### Backup

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getBackupCount()` | — | `number` | Number of backup files |
| `createManualBackup()` | — | `{created, backupCount}` | Creates backup if none exists for today |

### Auto-start

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getAutoStart()` | — | `boolean` | Whether app starts on Windows boot |
| `setAutoStart(enabled)` | `enabled: boolean` | `boolean` | Toggle auto-start |

### Trackers

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getTrackers()` | — | `Tracker[]` | All trackers |
| `getTracker(id)` | `id: string` | `Tracker` | Single tracker |
| `createTracker(data)` | `{name, type, description?, reminder_days_before?}` | `Tracker` | Creates tracker |
| `updateTracker(id, updates)` | `id: string`, `updates: object` | `Tracker` | Partial update |
| `deleteTracker(id)` | `id: string` | `boolean` | Deletes tracker and all its events |

### Tracker Events

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getTrackerEvents(trackerId)` | `trackerId: string` | `TrackerEvent[]` | All events for a tracker, newest first |
| `createTrackerEvent(data)` | `{tracker_id, event_type, event_date, notes?, brand?, quantity?}` | `TrackerEvent` | Creates event; triggers cycle reminder sync if cycle start |
| `deleteTrackerEvent(id)` | `id: string` | `boolean` | Deletes an event |

### Tracker Stats

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `getTrackerStats(trackerId)` | `trackerId: string` | `CycleStats \| ConsumptionStats` | Calculated statistics. Cycle: {averageCycleDays, lastStartDate, predictedNextDate, totalCycles}. Consumption: {averageDurationDays, lastOpenedDate, currentItemDays, totalItems} |

### Edit Mode & Events

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `enterEditMode()` | — | `void` | Enables window resizing |
| `exitEditMode()` | — | `void` | Disables window resizing |
| `onQuickAddTask(callback)` | `callback: () => void` | `void` | Listens for quick-add event from tray/hotkey |
| `onOpenSettings(callback)` | `callback: () => void` | `void` | Listens for open-settings event from tray |

---

## Database Schema

### tasks
Main task storage. All 4 task types stored in the same table.

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT CHECK(type IN ('anytime', 'fixed', 'range', 'milestone')) NOT NULL,
  created_at TEXT NOT NULL,         -- ISO 8601 timestamp
  completed_at TEXT,                -- set when completed (before archival)
  archived_at TEXT,                 -- set when archived
  is_overdue INTEGER DEFAULT 0,    -- 1 if archived as overdue
  start_date TEXT,                  -- range: earliest completion date
  due_date TEXT,                    -- fixed: deadline; range: deadline start
  due_date_end TEXT,                -- range: flexible end / final deadline
  fuzzy_time TEXT,                  -- milestone: "2027 Q2", "2026 H2", etc.
  project_id TEXT,                  -- FK to projects.id
  role_id TEXT,                     -- FK to roles.id
  parent_task_id TEXT,              -- FK to tasks.id (milestone dependencies)
  priority_override TEXT CHECK(priority_override IN ('low', 'normal', 'high', 'critical')),
  show_on_desktop INTEGER DEFAULT 1,
  tags TEXT,                        -- JSON array or cycle_reminder tag
  recurrence_rule TEXT,             -- JSON object
  trigger_tasks TEXT,               -- JSON array of task IDs
  sort_order INTEGER DEFAULT 0,
  notes TEXT                        -- milestone: long-form notes with markdown
);
```

### archive
Completed and overdue task snapshots.

```sql
CREATE TABLE IF NOT EXISTS archive (
  id TEXT PRIMARY KEY,
  original_task TEXT NOT NULL,      -- full JSON snapshot of the task at archive time
  archived_at TEXT NOT NULL,        -- ISO 8601 timestamp (UTC)
  archive_reason TEXT CHECK(archive_reason IN ('completed', 'overdue', 'manual')) NOT NULL,
  project_id TEXT,
  expires_at TEXT,                  -- auto-cleanup date (12 months default)
  local_date TEXT                   -- local timezone date (yyyy-MM-dd) for correct day queries
);
```

### settings
Key-value configuration pairs.

```sql
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
```
Known keys: `accent_color`, `bg_opacity`, `archive_retention`.

### projects

```sql
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL,
  archived_at TEXT
);
```

### roles

```sql
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,         -- FK to projects.id
  name TEXT NOT NULL,
  color TEXT DEFAULT '#888888',
  sort_order INTEGER DEFAULT 0
);
```

### task_templates

```sql
CREATE TABLE IF NOT EXISTS task_templates (
  id TEXT PRIMARY KEY,
  project_id TEXT,                  -- FK to projects.id
  role_id TEXT,                     -- FK to roles.id
  name TEXT NOT NULL,
  recurrence TEXT,                  -- JSON: {type, interval, anchor_day}
  task_chain TEXT                   -- JSON: [{title, offset_days, type, duration_days, triggers_next}]
);
```

### trackers

```sql
CREATE TABLE IF NOT EXISTS trackers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT CHECK(type IN ('cycle', 'consumption')) NOT NULL,
  description TEXT,
  reminder_days_before INTEGER DEFAULT 3,  -- cycle only: days before prediction to create reminder
  created_at TEXT NOT NULL
);
```

### tracker_events

```sql
CREATE TABLE IF NOT EXISTS tracker_events (
  id TEXT PRIMARY KEY,
  tracker_id TEXT NOT NULL,         -- FK to trackers.id
  event_type TEXT NOT NULL,         -- cycle: 'start'/'end'; consumption: 'opened'/'finished'
  event_date TEXT NOT NULL,         -- yyyy-MM-dd
  notes TEXT,
  brand TEXT,                       -- consumption only
  quantity TEXT,                    -- consumption only (e.g., "500ml")
  created_at TEXT NOT NULL
);
```

---

## Architecture Overview

### Process Model
- **Main process** (src/main/): Node.js environment. Window management, system tray, SQLite database, file system, global hotkey, backup, cycle reminders.
- **Renderer process** (src/renderer/): Chromium-based. React UI. No direct Node.js/filesystem access.

### IPC Communication Flow
```
User action (click, type)
  → React component calls window.api.someMethod()
  → preload.ts forwards via ipcRenderer.invoke('channel', args)
  → ipc.ts handler receives, calls database.ts function
  → database.ts executes SQL via sql.js, persists to disk via saveDb()
  → Result flows back through IPC to the React component
  → Component updates state → React re-renders
```

### Priority Engine (src/shared/priority.ts)

**Fixed tasks** — single deadline escalation:
| Days to due_date | Priority | Color |
|-----------------|----------|-------|
| > 14 | normal | gray |
| ≤ 14 | elevated | amber |
| ≤ 7 | high | orange |
| ≤ 3 | critical | red |
| ≤ 0 | critical → auto-archived | red |

**Range tasks** — two-stage escalation (A=start, B=due_date, C=due_date_end):
| Condition | Priority | Meaning |
|-----------|----------|---------|
| Before B, > 3 days | normal | Not yet urgent |
| ≤ 3 days to B | elevated | Approaching deadline window |
| Past B, before C | high | Inside deadline window |
| ≤ 3 days to C | critical | Final deadline approaching |
| Past C | critical → auto-archived | Overdue |

`priority_override` on any task always takes precedence over auto-calculation.

### Cycle Reminder Sync (database.ts → syncCycleReminders)
1. Runs on startup, hourly, and after every cycle "start" event
2. For each cycle tracker with ≥ 2 start events, calculates average interval
3. Predicts next occurrence: `lastStartDate + averageDays`
4. If predicted date has passed without a new start, generates additional predictions (up to 5)
5. Creates a fixed task on the calendar with `tags = "cycle_reminder:{trackerId}:{date}"`
6. Skips if prediction task already exists or was already archived (confirmed)
7. Reminder task appears `reminder_days_before` days before predicted date

### Stay-Visible Mechanism (main.ts)
1. Every `mousedown` in the renderer sends `user-interaction` IPC via preload
2. Every keyboard input is caught via `webContents.on('before-input-event')`
3. Both trigger `refreshStayVisible()`: sets `alwaysOnTop(true, 'screen-saver')` for 2 seconds
4. This resets Windows' show-desktop tracking, preventing the window from being hidden when clicking the desktop shortly after interacting with it

### SQLite Storage
- Uses `sql.js` (asm.js build) — pure JavaScript SQLite compiled from C via Emscripten
- No native Node.js addon compilation required
- Database loaded into memory on startup, flushed to disk after every write via `saveDb()`
- Stored at `%APPDATA%/desktop-calendar/calendar.db`

---

## Development & Build Commands

### Prerequisites
- Node.js ≥ 18
- npm
- Windows 11 (for acrylic/transparency features)

### Install dependencies
```bash
npm install
```

### Run production build locally
```bash
npm run start
```
Compiles TypeScript (main), bundles React (renderer via Vite), then launches Electron loading from built files.

### Run in development (with hot-reload)
```bash
npm run dev
```
Starts Vite dev server (port 5173) + Electron with `--dev-server` flag. Renderer loads from localhost with hot module replacement.

### Build only (no launch)
```bash
npm run build
```

### Package as Windows .exe
```bash
npm run pack
```

See [Packaging](#packaging) for details.

### Data locations
| What | Path |
|------|------|
| SQLite database | `%APPDATA%/desktop-calendar/calendar.db` |
| Auto-backups | `%APPDATA%/desktop-calendar/backups/calendar-YYYY-MM-DD.db` |
| Exported JSON | User-chosen via save dialog |

---

## Packaging

### Building the portable exe
```bash
npm run pack
```

This runs `npm run build` (TypeScript + Vite) then `electron-builder --win`, producing a portable directory at:

```
dist/win-unpacked/
├── Desktop Calendar.exe    (~169 MB)
├── resources/              (app code + node_modules)
├── locales/                (Chromium language packs)
├── ffmpeg.dll, libEGL.dll, ...  (Chromium runtime)
└── ...
Total folder size: ~618 MB
```

**No installation needed.** Copy the entire `win-unpacked` folder anywhere and run `Desktop Calendar.exe`.

### Platform notes
- **Windows 11**: fully supported (acrylic effects, frameless window, tray icon)
- **Windows 10**: should work, some visual effects may differ
- **macOS / Linux**: not supported. Cross-compilation is not available — macOS builds require building on a Mac machine with Xcode.

### Code signing
The current build skips code signing (`signAndEditExecutable: false`). Windows SmartScreen may show a warning on first launch — click "More info" → "Run anyway". To sign the exe, configure electron-builder with a code signing certificate.

---

## Known Limitations

| Limitation | Details |
|-----------|---------|
| Win+D hides window | Windows Show Desktop minimizes all windows. The tray icon brings it back. |
| Desktop click after ~2s | If no interaction for ~2s, clicking desktop may hide the window. Interact with the calendar to refresh the stay-visible state. |
| No backdrop-filter blur | CSS backdrop-filter doesn't work in Electron transparent windows. Using gradient background instead. |
| Date picker native popup | The `<input type="date">` dropdown uses Windows system styling (light theme). Cannot be styled via CSS. |
| Timeline PNG export | Not implemented. Would require html2canvas dependency. |
| Multi-monitor | Not yet implemented. Placeholder in settings. |
| electron-as-wallpaper | Tested but abandoned — wallpaper-layer windows are non-interactive on Windows 11. |
