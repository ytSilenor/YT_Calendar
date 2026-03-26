import React, { useState, useEffect, useCallback } from 'react';
import Calendar from './components/Calendar';
import TaskList from './components/TaskList';
import TaskEditor from './components/TaskEditor';
import DayDetail from './components/DayDetail';
import TitleBar from './components/TitleBar';
import ProjectList from './components/ProjectList';
import ProjectView from './components/ProjectView';
import Roadmap from './components/Roadmap';
import MilestoneDetail from './components/MilestoneDetail';
import Settings from './components/Settings';
import Tracker from './components/Tracker';
import { TaskWithPriority, Task } from '../shared/types';
import { calculatePriority, sortTasks } from '../shared/priority';

type View = 'main' | 'day-detail' | 'task-editor' | 'projects' | 'project-detail' | 'roadmap' | 'milestone-detail' | 'settings' | 'tracker';

export default function App() {
  const [tasks, setTasks] = useState<TaskWithPriority[]>([]);
  const [view, setView] = useState<View>('main');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [editorSource, setEditorSource] = useState<'calendar' | 'roadmap' | 'project' | 'quick'>('calendar');
  const [undoInfo, setUndoInfo] = useState<{ taskTitle: string; archiveId: string } | null>(null);
  const undoTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [bgOpacity, setBgOpacity] = useState(0.42);

  const refresh = useCallback(() => {
    setRefreshKey(k => k + 1);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      const [accent, opacity] = await Promise.all([
        window.api.getSetting('accent_color'),
        window.api.getSetting('bg_opacity'),
      ]);
      if (accent) {
        document.documentElement.style.setProperty('--accent-color', accent);
      }
      if (opacity) {
        const val = parseFloat(opacity);
        setBgOpacity(val);
        document.documentElement.style.setProperty('--bg-opacity', opacity);
      }
    };
    loadSettings();
  }, []);

  // Listen for Quick Add Task from system tray
  useEffect(() => {
    window.api.onQuickAddTask(() => {
      setSelectedDate(null);
      setEditingTask(null);
      setEditorSource('calendar');
      setView('task-editor');
    });
    window.api.onOpenSettings(() => {
      setView('settings');
    });
  }, []);

  // Load active tasks
  useEffect(() => {
    window.api.getActiveTasks().then((rawTasks: Task[]) => {
      const today = new Date().toISOString().split('T')[0];
      const withPriority = rawTasks
        .filter(t => t.type !== 'milestone')
        // Hide overdue tasks from main list (they show in calendar day view via archive)
        .filter(t => {
          if (t.type === 'fixed' && t.due_date && t.due_date < today) return false;
          if (t.type === 'range') {
            const finalDate = t.due_date_end || t.due_date;
            if (finalDate && finalDate < today) return false;
          }
          return true;
        })
        .map(t => ({
          ...t,
          calculated_priority: calculatePriority(t),
        }));
      setTasks(sortTasks(withPriority));
    });
  }, [refreshKey]);

  const handleDayClick = (date: string) => {
    if (editMode) {
      setSelectedDate(date);
      setEditingTask(null);
      setView('task-editor');
    } else {
      setSelectedDate(date);
      setView('day-detail');
    }
  };

  const handleTaskClick = (task: Task) => {
    if (editMode) {
      // Edit mode: open editor
      setEditingTask(task);
      setView('task-editor');
    } else {
      // View mode: clicking a task completes it
      handleTaskComplete(task.id);
    }
  };

  const handleTaskComplete = async (id: string) => {
    const completedTask = await window.api.completeTask(id);
    if (!completedTask) return;

    // Feature 3: "Next Step" auto-suggestion on milestone completion
    if (completedTask.type === 'milestone') {
      const dependents = await window.api.getDependentTasks(id);
      if (dependents.length > 0) {
        showToast(`Next: ${dependents[0].title}`);
      }
    }

    refresh();

    // Get the archive ID for undo (most recent completed entry for this task)
    const localDate = new Date().toISOString().split('T')[0];
    const recentCompleted = await window.api.getCompletedOnDate(
      `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`
    );
    const archiveEntry = recentCompleted.find((a: any) => {
      try { return JSON.parse(a.original_task).id === id; } catch { return false; }
    });

    if (archiveEntry) {
      if (undoTimer.current) clearTimeout(undoTimer.current);
      setUndoInfo({ taskTitle: completedTask.title, archiveId: archiveEntry.id });
      undoTimer.current = setTimeout(() => setUndoInfo(null), 5000);
    }
  };

  const handleUndo = async () => {
    if (!undoInfo) return;
    await window.api.restoreTask(undoInfo.archiveId);
    setUndoInfo(null);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    refresh();
  };

  const handleBack = () => {
    setView('main');
    setEditingTask(null);
    setSelectedDate(null);
    setSelectedProjectId(null);
    setEditorSource('calendar');
    refresh();
  };

  const handleBackToProjects = () => {
    setSelectedProjectId(null);
    setView('projects');
  };

  const handleSaveTask = async (taskData: any) => {
    if (editingTask) {
      await window.api.updateTask(editingTask.id, taskData);
    } else {
      await window.api.createTask(taskData);
    }
    if (editorSource === 'roadmap') {
      setEditingTask(null);
      setEditorSource('calendar');
      setView('roadmap');
    } else if (selectedProjectId && !selectedDate) {
      setEditingTask(null);
      setView('project-detail');
    } else {
      handleBack();
    }
  };

  const handleDeleteTask = async (id: string) => {
    await window.api.deleteTask(id);
    if (selectedProjectId) {
      setEditingTask(null);
      setView('project-detail');
    } else {
      handleBack();
    }
  };

  const handleRoadmapTaskClick = (task: Task) => {
    setEditingTask(task);
    if (editMode) {
      setEditorSource('roadmap');
      setView('task-editor');
    } else {
      setView('milestone-detail');
    }
  };

  const handleSettingsChanged = () => {
    // Reload settings that affect rendering
    window.api.getSetting('bg_opacity').then(val => {
      if (val) setBgOpacity(parseFloat(val));
    });
    refresh();
  };

  return (
    <div className="w-full h-full p-[2px]"
         style={{ filter: 'drop-shadow(0 12px 32px rgba(0,0,0,0.55))' }}>
    <div className="w-full h-full flex flex-col rounded-xl overflow-hidden"
         style={{
           background: `linear-gradient(145deg, rgba(38, 38, 44, ${bgOpacity + 0.05}), rgba(20, 20, 24, ${bgOpacity}))`,
           border: '0.5px solid rgba(255,255,255,0.06)',
         }}>

      {/* Toast notification */}
      {toast && (
        <div className="absolute top-10 left-1/2 -translate-x-1/2 z-50
                        bg-white/15 backdrop-blur-md text-white text-[11px] px-3 py-1.5 rounded-lg shadow-lg
                        animate-pulse pointer-events-none">
          {toast}
        </div>
      )}

      <TitleBar
        editMode={editMode}
        onToggleEdit={() => {
          const next = !editMode;
          setEditMode(next);
          if (next) {
            window.api.enterEditMode();
          } else {
            window.api.exitEditMode();
          }
        }}
        onOpenProjects={() => setView('projects')}
        onOpenRoadmap={() => {
          if (editMode) {
            // Edit mode: go straight to new milestone editor
            setSelectedDate(null);
            setEditingTask(null);
            setEditorSource('roadmap');
            setView('task-editor');
          } else {
            setView('roadmap');
          }
        }}
        onOpenSettings={() => setView('settings')}
        onOpenTracker={() => setView('tracker')}
        showProjectsButton={view === 'main'}
        showEditButton={view === 'main'}
        showRoadmapButton={view === 'main'}
        showTrackerButton={view === 'main'}
      />

      {view === 'main' && (
        <>
          <Calendar
            onDayClick={handleDayClick}
            editMode={editMode}
            refreshKey={refreshKey}
          />
          {/* Undo bar */}
          {undoInfo && (
            <div className="mx-3 mb-1 flex items-center justify-between bg-white/5 rounded-lg px-3 py-1.5">
              <span className="text-white/40 text-[10px] truncate">
                Completed: {undoInfo.taskTitle}
              </span>
              <button onClick={handleUndo}
                className="text-white/60 hover:text-white text-[10px] font-medium ml-2 flex-shrink-0 transition-colors">
                Undo
              </button>
            </div>
          )}
          <div className="flex-1 min-h-0 overflow-hidden">
            <TaskList
              tasks={tasks}
              onTaskClick={handleTaskClick}
              onTaskComplete={handleTaskComplete}
              editMode={editMode}
              onNewTask={() => {
                setSelectedDate(null);
                setEditingTask(null);
                setView('task-editor');
              }}
            />
          </div>
        </>
      )}

      {view === 'day-detail' && selectedDate && (
        <DayDetail
          date={selectedDate}
          onBack={handleBack}
          onTaskClick={handleTaskClick}
          onAddTask={editMode ? () => {
            setEditingTask(null);
            setView('task-editor');
          } : undefined}
          onTaskComplete={handleTaskComplete}
          editMode={editMode}
        />
      )}

      {view === 'task-editor' && (
        <TaskEditor
          task={editingTask}
          defaultDate={selectedDate}
          onSave={handleSaveTask}
          onDelete={editingTask ? () => handleDeleteTask(editingTask.id) : undefined}
          allowedTypes={
            editorSource === 'roadmap'
              ? ['milestone']
              : editorSource === 'project'
                ? ['anytime', 'fixed', 'range']
                : selectedDate && !editingTask
                  ? ['anytime', 'fixed', 'range']
                  : undefined
          }
          onCancel={() => {
            if (editorSource === 'roadmap') {
              setEditingTask(null);
              setEditorSource('calendar');
              setView('roadmap');
            } else if (selectedProjectId) {
              setEditingTask(null);
              setView('project-detail');
            } else {
              handleBack();
            }
          }}
        />
      )}

      {view === 'projects' && (
        <ProjectList
          onSelectProject={(id) => {
            setSelectedProjectId(id);
            setView('project-detail');
          }}
          onBack={handleBack}
        />
      )}

      {view === 'project-detail' && selectedProjectId && (
        <ProjectView
          projectId={selectedProjectId}
          onBack={handleBackToProjects}
          onEditTask={(task) => {
            setEditingTask(task);
            setEditorSource('project');
            setView('task-editor');
          }}
        />
      )}

      {view === 'milestone-detail' && editingTask && (
        <MilestoneDetail
          milestone={editingTask}
          onBack={() => {
            setEditingTask(null);
            setView('roadmap');
          }}
          onEdit={() => {
            setEditorSource('roadmap');
            setView('task-editor');
          }}
        />
      )}

      {view === 'roadmap' && (
        <Roadmap
          onBack={handleBack}
          onEditTask={handleRoadmapTaskClick}
          editMode={editMode}
          onAddMilestone={() => {
            setSelectedDate(null);
            setEditingTask(null);
            setEditorSource('roadmap');
            setView('task-editor');
          }}
        />
      )}

      {view === 'settings' && (
        <Settings
          onBack={handleBack}
          onSettingsChanged={handleSettingsChanged}
        />
      )}

      {view === 'tracker' && (
        <Tracker onBack={handleBack} />
      )}
    </div>
    </div>
  );
}
