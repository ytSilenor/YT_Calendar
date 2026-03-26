# Desktop Calendar & Task Awareness System — Requirements Document

## Project Overview

A desktop-resident, always-on-top calendar and task management system for Windows 11. It sits on the desktop layer (not a browser tab, not a normal window), behaves like a desktop widget, and helps the user stay aware of what needs to be done and when.

**Tech Stack: Electron + SQLite + React (or Vue)**

> **IMPORTANT**: All examples in this document (artist A/B/C, bank card, shampoo, game project, etc.) are purely illustrative to explain requirements. Do NOT pre-populate any of these as real data, templates, or defaults in the application. The app should launch clean and empty, with the user creating all their own tasks, projects, templates, and workflows.

---

## 1. Desktop Behavior (Critical)

### Window Properties
- **No taskbar icon**: The app window must not appear in the Windows taskbar.
- **Desktop-layer (bottom-most)**: The window sits on the desktop surface. Clicking "Show Desktop" (Win+D or the bottom-right corner button) must NOT minimize it. It stays visible as if it's part of the wallpaper.
- **Always behind normal windows**: Regular app windows can cover it; it never steals focus or floats above other apps.
- **Semi-transparent background**: The window has a frosted/translucent backdrop. Content (text, UI) must remain clearly legible.
- **Draggable**: User can drag the widget to reposition it on the desktop.
- **Resizable**: Allow subtle resize (small/medium/large preset or free drag).
- **Auto-start on boot**: Option to launch on Windows startup (registry or startup folder).

### System Tray
- Tray icon in the notification area (bottom-right system tray).
- Right-click menu:
  - Quick Add Task
  - Toggle Visibility (show/hide the desktop widget)
  - Open Settings
  - Quit

### Global Hotkey
- `Alt+Space` (configurable) opens a floating quick-input bar to create a task.
- Spotlight-style: type task description, press Enter to create, Esc to dismiss.
- Priority: Low for MVP — implement the infrastructure but it can be basic.

---

## 2. Visual Design

### Aesthetic
- **Apple-inspired minimalism**: Clean lines, generous whitespace, subtle shadows, no emoji clutter.
- **Color palette**: Monochrome base (whites, grays, blacks at various opacities) with ONE accent color for priority highlights (e.g., a warm red/orange for urgent items). User-configurable accent color is a nice-to-have.
- **Typography**: System font (Segoe UI on Windows) or a clean sans-serif. Clear hierarchy via weight and size, not color.
- **No decorative elements**: No icons unless functional. No emoji. No rounded-everything. Flat and precise.

### Transparency
- Window background: ~70-80% opacity with a slight blur/frost effect if possible (Electron's `vibrancy` or `backgroundMaterial` on Windows 11).
- Text and interactive elements: Fully opaque for readability.

### Animations
- All transitions: 150-250ms, ease-out curve.
- Micro-interactions: hover states, task completion checkmark, priority escalation color shifts.
- No bouncing, no springy physics, no long fades. Crisp and quick.

---

## 3. Calendar View

### Month View (Default)
- Standard 7-column grid showing the current month.
- Today's date visually distinguished (subtle highlight or underline, not a loud circle).
- Days with tasks show a **density indicator**: a small dot or thin bar at the bottom of the cell. Color of the dot reflects highest-priority task on that day.
- Clicking a day opens a detail panel (slide-in from the side or expand below) showing that day's tasks.
- Navigation: Left/right arrows or swipe to change months. Subtle fade transition between months.

### Edit Mode
- On hover over the calendar widget, a small semi-transparent edit button appears in a corner (e.g., bottom-right).
- Clicking edit opens a mode where clicking any day lets you add/edit tasks for that date.
- Edit button fades in/out smoothly (200ms).

---

## 4. Task System

### Task Data Model
Every task has:
```
{
  id: UUID,
  title: string,
  description: string (optional),
  type: "anytime" | "fixed" | "range" | "milestone",
  created_at: datetime,
  completed_at: datetime | null,
  archived_at: datetime | null,
  is_overdue: boolean,

  // Time fields (usage depends on type)
  start_date: date | null,        // When to start showing/reminding
  due_date: date | null,           // Hard deadline
  due_date_end: date | null,       // For range deadlines (e.g., "between Apr 20-30")
  fuzzy_time: string | null,       // For milestones: "2027 Q2", "2026 H2", etc.

  // Organization
  project_id: UUID | null,
  role_id: UUID | null,            // Which person/role this belongs to in a project
  parent_task_id: UUID | null,     // For subtasks

  // Priority
  priority_override: "low" | "normal" | "high" | "critical" | null,
  // Auto-calculated priority based on type and dates (see Priority Engine)

  // Workflow
  trigger_tasks: [UUID],           // Task IDs to auto-create when this task completes
  recurrence_rule: object | null,  // For periodic tasks (see Recurrence section)

  // Display
  show_on_desktop: boolean,        // Whether this appears in the desktop task list
  tags: [string]
}
```

### Task Types

#### 1. Anytime Task
- No deadline. Created and displayed immediately in the desktop task list.
- Stays until manually completed.
- Sorted by creation date (oldest first, gently suggesting "maybe do this soon").
- Example: "Buy shampoo"

#### 2. Fixed-Date Task
- Bound to a specific date.
- **Display rules**:
  - 7 days before: Appears in desktop task list (normal priority).
  - 1-2 days before: Escalates to high priority (color shift).
  - On the day: Becomes highest priority, top of list.
- Example: "Submit application on April 10"

#### 3. Range Task (Deadline Range)
- Has a start_date (or created_at) and a due_date (or due_date range).
- Displayed from creation, always visible in desktop task list.
- **Priority escalation**:
  - >2 weeks to deadline: Normal.
  - 1-2 weeks: Warning (amber/yellow accent).
  - <3 days: Critical (red accent).
- Example: "Replace bank card before August 1"

#### 4. Milestone
- A marker on a long-term roadmap. Not a daily task.
- Uses `fuzzy_time` for approximate scheduling ("2027 Q2").
- Can have dependencies: "Can only start after Milestone X is done."
- Displayed in the Timeline/Roadmap view, not in the daily desktop task list (unless it has an associated concrete task).
- Example: "Begin skill design phase" → depends on "Complete player base animation"

### Priority Engine (Auto-Calculated)
```
For fixed/range tasks:
  days_remaining = due_date - today

  if days_remaining > 14:  priority = "normal"
  if days_remaining <= 14:  priority = "elevated"
  if days_remaining <= 7:   priority = "high"
  if days_remaining <= 3:   priority = "critical"
  if days_remaining <= 0:   → auto-archive as overdue
```
- `priority_override` always wins over auto-calculation.
- Visual representation: color-coded left border or background tint on the task card.

### Overdue Handling
- When a task passes its deadline without being completed:
  - Auto-archive into the archive with an `is_overdue: true` flag.
  - On the calendar day cell, leave a small gray mark (dot or dash) indicating something was overdue.
  - Archive retains overdue tasks for 12 months, then auto-deletes (or configurable retention).
- **No nagging notifications, no pop-ups, no guilt trips.** Just quiet archival.

### Task Completion & Archival
- Completed tasks move to archive with `completed_at` timestamp.
- Overdue tasks move to archive with `is_overdue` flag.
- Archive is searchable and browsable by date, project, and type.
- Archive retention: 12 months default, configurable.

---

## 5. Desktop Task List

This is the persistent list displayed below the calendar on the desktop widget.

### Layout
- Appears directly below the calendar month view.
- Shows tasks that are currently relevant (anytime tasks + tasks within their display window).
- Sorted by priority (critical → high → elevated → normal), then by due date (soonest first), then by creation date (oldest first).

### Task Card (Minimal)
- One line per task: checkbox + title + due date (if any) + priority color indicator.
- Hover: Expands slightly to show description snippet and project name.
- Click: Opens task detail/edit panel.
- Checkbox: Marks complete with a satisfying but quick animation (checkmark draw, ~200ms, then card fades out over 300ms).

### Scrolling
- If more tasks than vertical space allows, smooth scroll within the task list area.
- Max visible: ~5-8 tasks depending on widget size. The rest are scrollable.

---

## 6. Project System

### Project Data Model
```
{
  id: UUID,
  name: string,
  description: string,
  roles: [
    { id: UUID, name: string, color: string }
    // e.g., { name: "Artist A - Character Design", color: "#4A90D9" }
    // e.g., { name: "Me - Game Design", color: "#50C878" }
  ],
  created_at: datetime,
  archived_at: datetime | null
}
```

### Project View
- Accessed via a small icon/tab on the widget, or from the system tray menu.
- Opens a larger panel (or separate minimal window) showing:
  - All roles in the project as columns or rows.
  - Each role's tasks listed with their status and timeline.
  - Combined timeline view (see section 7).

### Recurring Task Templates
For cyclical collaboration patterns (e.g., monthly character design cycle):
```
{
  id: UUID,
  project_id: UUID,
  role_id: UUID,
  name: string,                    // "Monthly Character Design Cycle"
  recurrence: {
    type: "monthly" | "custom",
    interval: number,              // e.g., 1 for monthly
    anchor_day: number,            // e.g., 1 (1st of each month)
  },
  task_chain: [
    {
      title: "Write design requirements document",
      offset_days: -7,             // 7 days BEFORE anchor (so ~24th of previous month)
      type: "range",
      duration_days: 7
    },
    {
      title: "Send requirements to artist",
      offset_days: 0,              // On anchor day (1st of month)
      type: "fixed",
      triggers_next: true          // When completed, activates next task
    },
    {
      title: "Review delivered artwork",
      offset_days: null,           // Triggered by artist delivery (manual trigger)
      type: "range",
      due_date_range: [20, 30],    // Due between 20th-30th of the month
      triggers_next: true
    },
    {
      title: "Sign contract for delivered artwork",
      offset_days: null,           // Triggered when review is completed
      type: "range",
      duration_days: 5
    }
  ]
}
```

### Trigger Chains
- **All trigger chain definitions and recurring templates are user-created data, NOT hardcoded.** They are stored in the SQLite database (or as JSON files in the app's data directory) and fully editable by the user via the UI or by directly editing the data files.
- The app ships with NO pre-defined templates or chains. The user builds everything themselves.
- When a task with `triggers_next: true` or `trigger_tasks: [...]` is completed, the system automatically creates the next task(s) in the chain.
- The triggered task appears in the desktop task list with appropriate timing.
- For non-periodic chains: a simple "Trigger Next" button on a task card that the user clicks when an external event happens (e.g., someone delivers work).
- Users can create, edit, duplicate, and delete templates and chains from the UI at any time.

---

## 7. Timeline / Roadmap View

### Per-Role Timeline
- Every entity (person/role) that accumulates tasks over time automatically gets a horizontal timeline.
- Timeline shows completed tasks (grayed out, left side), current tasks (highlighted), and upcoming tasks (right side).
- Milestones appear as diamond markers on the timeline.

### Project Combined Timeline
- In the project view, all role timelines are stacked vertically, aligned to the same time axis.
- This gives the "Gantt chart" overview: who's doing what, when, and where things overlap.
- Current date is marked with a vertical "today" line.

### Personal Roadmap
- The user's own long-term milestones form a special timeline.
- Supports fuzzy time ("2027 Q2") rendered as a range block rather than a point.
- Milestones with dependencies show connecting arrows.
- When a milestone is completed, the system highlights the next milestone and optionally pushes a concrete task ("Next step: Contact art director about custom character replacements").

### Timeline Interaction
- Hover over a task/milestone block: shows details tooltip.
- Click: opens task editor.
- Drag (nice-to-have for MVP): reposition tasks on the timeline.
- Zoom: Scroll to zoom between week/month/quarter/year views.
- Export: Generate a snapshot image of the timeline (PNG) for sharing.

---

## 8. Data Management

### Storage
- **SQLite** database stored in the app's user data directory (`%APPDATA%/DesktopCalendar/` or similar).
- Single file, easy to backup.

### Export/Import
- **Export**: Full database dump to JSON file. User picks save location.
- **Import**: Load from JSON file. Options: merge with existing data or replace entirely.
- Format should be human-readable (pretty-printed JSON with clear structure).

### Backup
- Auto-backup: Create a timestamped backup of the SQLite file daily (keep last 7 days, configurable).
- Backup location: Same app data directory, in a `backups/` subfolder.

---

## 9. Settings

Accessible from system tray menu or a gear icon on the widget.

- **Appearance**: Accent color, opacity level, widget size preset, font size.
- **Position**: Remember last position. Option to reset to default.
- **Startup**: Toggle auto-start on boot.
- **Hotkey**: Configure global quick-add hotkey.
- **Archive**: Set retention period (6 months / 12 months / forever).
- **Backup**: Configure auto-backup frequency and retention.
- **Data**: Export / Import buttons. Reset all data button (with confirmation).
- **Multi-monitor** (future): Select which display to show the widget on.

---

## 10. Implementation Priority

### Phase 1 — Core (MVP)
1. Electron window with desktop-layer behavior (no taskbar, survives Show Desktop, semi-transparent).
2. Calendar month view with navigation.
3. Basic task CRUD (create, read, update, delete) for all 4 task types.
4. Priority engine with auto-escalation and color coding.
5. Desktop task list below calendar.
6. Task completion and archival.
7. Overdue auto-archival with calendar marking.
8. SQLite storage.
9. System tray with basic menu.
10. Export/Import (JSON).

### Phase 2 — Projects & Collaboration
1. Project and role data model.
2. Project view panel.
3. Recurring task templates.
4. Trigger chains (manual and auto).
5. Per-role timeline generation.
6. Project combined timeline.

### Phase 3 — Roadmap & Polish
1. Personal milestone roadmap with fuzzy time.
2. Milestone dependencies and arrows.
3. "Next step" auto-suggestion on milestone completion.
4. Timeline zoom, interaction, and export.
5. Global hotkey quick-add.
6. Auto-backup system.
7. Settings panel.
8. Multi-monitor support.

---

## 11. Technical Notes for Implementation

### Electron Desktop-Layer Window
```javascript
// Key BrowserWindow options for desktop widget behavior
const win = new BrowserWindow({
  transparent: true,
  frame: false,
  skipTaskbar: true,           // No taskbar icon
  resizable: true,
  alwaysOnTop: false,
  focusable: true,
  // For staying on desktop layer:
  // Use win.setAlwaysOnTop(true, 'screen-saver') briefly then
  // set type or use native module to pin to desktop layer.
  // Research: electron-as-wallpaper or similar approach for Win11 desktop pinning.
  webPreferences: {
    nodeIntegration: false,
    contextIsolation: true,
    preload: path.join(__dirname, 'preload.js')
  }
});

// Prevent minimization on Show Desktop
// This requires hooking into Windows messages or using a native addon.
// Approach: Use 'electron-as-wallpaper' npm package or native Win32 API
// to set the window as a child of the desktop (Progman/WorkerW).
```

### SQLite Schema (Starting Point)
```sql
CREATE TABLE tasks (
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
  project_id TEXT REFERENCES projects(id),
  role_id TEXT REFERENCES roles(id),
  parent_task_id TEXT REFERENCES tasks(id),
  priority_override TEXT CHECK(priority_override IN ('low', 'normal', 'high', 'critical')),
  show_on_desktop INTEGER DEFAULT 1,
  tags TEXT, -- JSON array
  recurrence_rule TEXT, -- JSON object
  trigger_tasks TEXT, -- JSON array of task IDs
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL,
  archived_at TEXT
);

CREATE TABLE roles (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#888888',
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE task_templates (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  role_id TEXT REFERENCES roles(id),
  name TEXT NOT NULL,
  recurrence TEXT, -- JSON: {type, interval, anchor_day}
  task_chain TEXT  -- JSON: array of task chain steps
);

CREATE TABLE archive (
  id TEXT PRIMARY KEY,
  original_task TEXT NOT NULL, -- Full JSON snapshot of the task at archive time
  archived_at TEXT NOT NULL,
  archive_reason TEXT CHECK(archive_reason IN ('completed', 'overdue', 'manual')) NOT NULL,
  project_id TEXT,
  expires_at TEXT -- For auto-cleanup
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT
);
```

### Key Dependencies (Suggested)
- `electron` — Desktop app framework
- `better-sqlite3` — SQLite driver (synchronous, fast, good for Electron)
- `electron-store` — Simple persistent settings (alternative to SQLite for settings)
- `electron-as-wallpaper` or equivalent — Desktop layer pinning on Windows
- `uuid` — ID generation
- `date-fns` — Date manipulation and formatting
- React or Vue — UI framework (React recommended for component ecosystem)
- `framer-motion` (if React) — Smooth animations
- Tailwind CSS — Utility-first styling

---

## 12. UX Interaction Summary

| Action | How |
|--------|-----|
| View calendar | Always visible on desktop |
| Add task to a day | Hover widget → click edit button → click day → type task |
| Quick add task | Alt+Space → type → Enter (or system tray → Quick Add) |
| Complete task | Click checkbox on task card |
| View project | Click project icon on widget → project panel opens |
| View timeline | Inside project view → timeline tab |
| View personal roadmap | Dedicated tab/icon on widget |
| Edit task | Click task card → edit panel |
| Trigger next task in chain | Click "Trigger Next" on task card |
| Export data | System tray → Settings → Data → Export |
| Quit app | System tray → Quit |

---

## 13. Documentation Requirements (MANDATORY)

After implementation, generate a `README.md` in the project root that includes:

### 13.1 File Tree
- A complete `tree`-style directory listing of the project (like `tree -I node_modules` output).
- Every file and folder must be listed.

### 13.2 File-by-File Description
- For every **important file** (not config boilerplate like `.gitignore`), write a 1-3 sentence description of what it does and what it's responsible for.
- Group by directory. Example format:
```
src/
  main/
    main.ts          — Electron main process. Creates the BrowserWindow, manages tray, handles IPC.
    tray.ts          — System tray icon and right-click menu setup.
    database.ts      — SQLite connection, schema initialization, migration logic.
  renderer/
    App.tsx          — Root React component. Manages top-level routing between calendar/project/settings views.
    components/
      Calendar.tsx   — Month grid view. Handles navigation, day selection, density indicators.
      TaskList.tsx   — Desktop task list below calendar. Sorting, filtering, priority rendering.
      ...
```

### 13.3 Architecture Overview
- A brief (10-20 lines) explanation of how the main process and renderer process communicate (IPC channels).
- How data flows: user action → renderer → IPC → main process → SQLite → back.
- How the priority engine works.
- How trigger chains are evaluated.

### 13.4 Development & Build Commands
- How to install dependencies.
- How to run in development mode.
- How to build the production `.exe`.
- How to run tests (if any).

### 13.5 Data Directory
- Where the SQLite database file is stored at runtime.
- Where backups are stored.
- Where exported JSON goes by default.
- How to manually edit trigger chain templates if the user wants to (file paths and format).

> **Purpose of this README**: The project owner will use this README to onboard AI assistants (like Claude) in new conversations for future modifications. The README must contain enough context that a new Claude session can understand the entire codebase structure, make targeted edits, and add features — without needing to read every file.

---

## 14. Notes for Claude Code

- Follow the phase order in Section 10. Complete Phase 1 fully before starting Phase 2.
- Commit logically (one commit per major feature or section).
- Write clean, well-commented code. Comments should explain *why*, not *what*.
- Use TypeScript for both main and renderer processes.
- Test the Electron window behavior (desktop layer, transparency, no taskbar) early — this is the hardest part and may require platform-specific workarounds on Windows 11.
- If `electron-as-wallpaper` doesn't work well, document the alternative approach you used.
- The README in Section 13 is not optional. Generate it after implementation is complete.
