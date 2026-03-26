# YT_Calendar - User Guide

Welcome to YT_Calendar! This guide walks you through every feature of the app.

> **Note:** YT_Calendar is a Windows desktop application. It works best on Windows 11 and is also compatible with Windows 10.

---

## Quick Start

1. Open the `dist/win-unpacked/` folder
2. Double-click **Desktop Calendar.exe**
3. The app appears as a dark semi-transparent panel on your screen
4. Look for the app icon in your **system tray** (bottom-right of screen, near the clock) — you may need to click the **^** arrow to see it

No installation is needed. You can copy the entire `win-unpacked` folder to any location on your computer.

> **First launch note:** Windows may show a SmartScreen warning. Click "More info" → "Run anyway" to proceed.

---

## Getting Started

When you first launch YT_Calendar, you'll see a semi-transparent dark panel on your screen showing a calendar and an empty task list. The app has no taskbar icon — it lives in your **system tray** (the small icons area at the bottom-right of your screen, near the clock).

The app has two modes:

- **Done mode** (default): For viewing your calendar and completing tasks. The window cannot be moved.
- **Edit mode**: For adding, editing, and managing tasks. The window can be dragged to reposition. Click **Edit** to enter, click **Done** to exit.

---

## Main Calendar View

This is the home screen. You'll see:

### Top Bar
- **Calendar** — the app title (left side)
- **Gear icon** — opens Settings
- **Tracker** — opens the Life Tracker
- **Roadmap** — opens the Milestone Roadmap (in Done mode) or creates a new milestone (in Edit mode)
- **Projects** — opens the Projects list
- **Edit / Done** — toggles between Edit and Done mode

### Calendar Grid
- Shows the current month with navigation arrows to go to previous/next months
- **Today's date** is highlighted with your chosen accent color
- **Task indicators** appear below dates:
  - **Solid dot** = a fixed-date task is due on this day
  - **Hollow diamond** = a date range task starts on this day
  - **Filled diamond** = a date range task's deadline falls on this day
- Indicators on **past dates** appear faded (35% opacity)
- **Hover** over any date to see a tooltip with task names and status

### Task List
Below the calendar, you'll see your active tasks sorted by urgency:
- Most urgent tasks (red) appear at the top
- Each task shows its title, due date, and a colored priority bar on the right
- Date range tasks show their full range: "Mar 21 → Mar 25-28"

---

## Done Mode (Viewing & Completing)

In Done mode (the default):

### Completing a Task
- **Click anywhere on a task** in the main list to complete it
- A brief **"Undo" bar** appears for 5 seconds — click **Undo** to restore the task
- Completed tasks move to the archive and appear in the day detail view

### Viewing a Day's Tasks
- **Click any date** on the calendar to see all tasks for that day
- You'll see:
  - **Active tasks** — click anywhere on a task to complete it
  - **"Completed on this day"** — tasks you completed on this date, with a **Restore** button to bring them back
  - **"Overdue"** — tasks that were past their deadline on this date, with a **Restore** button
- Click **Back** (arrow) to return to the main calendar

---

## Edit Mode (Adding & Managing)

Click the **Edit** button in the top bar to enter Edit mode. The button changes to **Done**.

### Creating a Task from Calendar
1. Click any **date** on the calendar
2. The task editor opens with that date pre-filled
3. Choose a task type (see below)
4. Fill in the details
5. Click **Create**

### Creating a Task from the List
1. Click **+ New** at the top of the task list
2. The task editor opens with no date pre-filled
3. Fill in details and click **Create**

### Editing an Existing Task
1. In Edit mode, click on any task in the list
2. The task editor opens with the current values
3. Make changes and click **Update**
4. To delete, click the red **Delete** button

### Moving the Window
In Edit mode, **drag the title bar** to reposition the window on your screen.

---

## Task Types

### Anytime
- No deadline — just something you want to remember to do
- Stays in your task list until you complete it
- Good for: shopping lists, things to look up, ideas

### Fixed Date
- Has a specific due date
- Priority automatically increases as the date approaches:
  - More than 14 days away: gray (normal)
  - 14 days or less: amber (elevated)
  - 7 days or less: orange (high)
  - 3 days or less: red (critical)
- Past the due date: automatically archived as overdue

### Date Range
- Has three dates:
  - **Earliest Completion**: when you can start working on it
  - **Deadline**: when the deadline window opens
  - **Flexible End**: the absolute final deadline
- Priority escalates in two stages:
  - Before Deadline: normal → elevated as it approaches
  - Inside the deadline window (between Deadline and Flexible End): high
  - Approaching Flexible End: critical
- Good for: tasks with flexible deadlines, bills due within a date range

### Milestone
- A long-term goal marker, not a daily task
- Uses approximate time like "2027 Q2" or "2026 H2"
- Does not appear in the main task list — only in the Roadmap view
- Has a separate Notes field for detailed planning
- Can have dependencies on other milestones

---

## Day Detail View

Click a date in Done mode to open the day detail:

- **Active tasks** for this day (click to complete them)
- **Completed on this day** section showing what you finished, with Restore buttons
- **Overdue** section showing tasks that missed their deadline on this date, with Restore buttons
- In Edit mode, a **+ Add** button appears to create a task for this day
- Click **Back** to return to the calendar

---

## Projects

Access via the **Projects** button in the top bar.

### Creating a Project
1. Click **+ New** at the top
2. Enter a project name and optional description
3. Click **Create Project**

### Inside a Project
Each project has three tabs:

#### Roles Tab
- Create roles (e.g., "Designer", "Developer", "Me")
- Each role gets an auto-assigned color
- Add tasks under each role with the **+** button
- Tasks created here open the editor automatically
- Click the **x** to delete a role

#### Timeline Tab
- Shows all dated tasks as thin colored lines on a horizontal timeline
- **Diamond markers** at the start of each task
- Fixed-date tasks appear as diamonds only (single point in time)
- Range tasks show a line spanning their duration
- **Zoom** with the +/- buttons
- **Hover** over any task line or name to see details
- **Click** to edit a task
- A vertical line marks today's date

#### Templates Tab
- Create recurring task chains for repeated workflows
- Set an anchor day (e.g., 1st of each month)
- Define steps with offset days from the anchor
- Check "chain" to make steps trigger in sequence
- Click **Run** to create all tasks from a template

---

## Roadmap

Access via the **Roadmap** button in the top bar.

### Viewing Milestones
- In Done mode, click **Roadmap** to see all your milestones on a horizontal timeline
- Each milestone shows as a **thin colored line** with a **diamond marker** at the start
- Milestones with approximate times (like "2027 Q2") span the appropriate range
- **Hover** over a milestone to see its details
- **Click** a milestone to view its detail page (title, description, time, notes)
- **Dependency arrows** (dashed lines) connect milestones that depend on each other
- **Zoom** with the +/- buttons

### Adding a Milestone
- In Done mode: click **+ Add** in the Roadmap view
- In Edit mode: clicking **Roadmap** goes directly to the milestone editor

### Milestone Editor
- **Title**: the milestone name
- **Description**: a short summary
- **Approximate Time**: enter "2027 Q2", "2026 H2", "Jun 2027", "2027", etc.
- **Notes**: a large text area for detailed planning with a formatting toolbar:
  - **1.** — insert a numbered list item
  - **bullet** — insert a bullet point
  - **B** — make selected text bold
  - **quote** — insert a blockquote
- **Priority Override**: manually set urgency level

### Milestone Detail View
- Click a milestone in Done mode to see a read-only view
- Shows title, description, time, and formatted notes
- Notes render with: numbered lists, bullet points, **bold text**, and blockquotes
- Click **Edit** to switch to the editor

---

## Life Tracker

Access via the **Tracker** button in the top bar.

### Two Types of Trackers

#### Cycle Tracker
For recurring life events (e.g., health cycles, recurring appointments):
- Log **Start** and **End** events with dates
- The app calculates your **average cycle length**
- Predicts when the next cycle will start
- Automatically creates a **reminder task** on the main calendar a few days before the predicted date
- Stats shown: average cycle days, last start date, predicted next date, total cycles

#### Consumption Tracker
For tracking how long products last (e.g., shampoo, toothpaste, face cream):
- Log **Opened** and **Finished** events with dates, brand, and quantity
- The app calculates **average duration** (how long each item lasts)
- If you only log "Opened" events, it calculates from the intervals between openings
- Stats shown: average duration, current item age, total items

### Using the Tracker
1. Click **+ New** to create a tracker
2. Choose **Cycle** or **Consumption**
3. Enter a name and optional description
4. For cycle trackers, set how many days before the prediction to create a reminder
5. Click **Create**
6. Click the tracker to see its detail page
7. Click **+ Log Event** to record events
8. View your statistics and event history

---

## Settings

Access via the **gear icon** in the top bar or **Settings** in the tray menu.

### Accent Color
Click a color swatch to change the app's accent color. Used for today's calendar highlight and focus indicators. Eight muted colors available: Rose, Coral, Amber, Sage, Teal, Sky, Lavender, Mauve.

### Background Opacity
Drag the slider to adjust how transparent the app window is. Lower values = more transparent.

### Archive Retention
Choose how long completed and overdue tasks are kept: 6 months, 12 months, or forever.

### Auto-start on Boot
Toggle whether the app launches automatically when you start Windows.

### Auto-Backup
Shows how many backups are stored (up to 7). Click **Backup Now** to create a manual backup. Backups happen automatically once per day.

### Data Management
- **Export Data**: save all your data as a JSON file
- **Import Data**: load data from a previously exported file

### Reset All Data
Permanently deletes everything. Requires confirmation. Use with caution.

### Multi-monitor
Coming in a future update.

---

## System Tray

The app icon lives in the system tray (bottom-right of your screen, near the clock). You may need to click the **^** arrow to expand the tray area.

### Left-click the tray icon
Shows the calendar window and brings it to the front.

### Right-click the tray icon
Opens a menu with:
- **Show Calendar** — shows and focuses the window
- **Quick Add Task** — shows the window and opens the task editor
- **Settings** — opens the settings panel
- **Hide** — hides the window completely
- **Quit** — closes the app entirely

---

## Quick Add Hotkey

Press **Ctrl + Shift + Space** from anywhere (even when using another app) to instantly open the task editor. This is the fastest way to capture a quick thought or task.

---

## Tips

- **Completing tasks quickly**: In Done mode, just click on any task to complete it — no need to find a checkbox
- **Undo mistakes**: If you accidentally complete a task, the 5-second Undo bar lets you reverse it immediately
- **Restore old tasks**: Open any day in the calendar to see and restore completed or overdue tasks
- **Window stays visible**: After clicking inside the calendar, it stays visible even when you click the desktop. If it disappears (e.g., after Win+D), click the tray icon to bring it back
- **Quick milestone access**: In Edit mode, clicking Roadmap jumps straight to the milestone creation form
- **Range task dates on calendar**: Look for hollow diamonds (start) and filled diamonds (deadline) to spot range task boundaries at a glance
