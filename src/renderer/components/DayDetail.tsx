import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { Task, TaskWithPriority } from '../../shared/types';
import { calculatePriority, getPriorityColor, sortTasks } from '../../shared/priority';

interface DayDetailProps {
  date: string;
  onBack: () => void;
  onTaskClick: (task: Task) => void;
  onAddTask?: () => void;
  onTaskComplete: (id: string) => void;
  editMode?: boolean;
}

export default function DayDetail({ date, onBack, onTaskClick, onAddTask, onTaskComplete, editMode }: DayDetailProps) {
  const [tasks, setTasks] = useState<TaskWithPriority[]>([]);
  const [completedTasks, setCompletedTasks] = useState<any[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [undoInfo, setUndoInfo] = useState<{ taskTitle: string; archiveId: string } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rawTasks, completed, overdue] = await Promise.all([
        window.api.getTasksByDate(date),
        window.api.getCompletedOnDate(date),
        window.api.getOverdueForDate(date),
      ]);

      const withPriority = rawTasks.map((t: Task) => ({
        ...t,
        calculated_priority: calculatePriority(t),
      }));
      setTasks(sortTasks(withPriority));
      setCompletedTasks(completed);
      setOverdueTasks(overdue);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [date]);

  const handleComplete = async (id: string) => {
    // Prevent duplicate completions
    if (completingId === id) return;
    setCompletingId(id);

    // Complete directly (bypass parent handler to avoid duplicate undo)
    const task = tasks.find(t => t.id === id);
    await window.api.completeTask(id);

    // Find the archive entry for undo
    const todayLocal = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const recentCompleted = await window.api.getCompletedOnDate(todayLocal);
    const archiveEntry = recentCompleted.find((a: any) => {
      try { return JSON.parse(a.original_task).id === id; } catch { return false; }
    });

    if (archiveEntry) {
      if (undoTimer.current) clearTimeout(undoTimer.current);
      setUndoInfo({ taskTitle: task?.title || '?', archiveId: archiveEntry.id });
      undoTimer.current = setTimeout(() => setUndoInfo(null), 5000);
    }

    await loadData();
    setCompletingId(null);
  };

  const handleUndo = async () => {
    if (!undoInfo) return;
    await window.api.restoreTask(undoInfo.archiveId);
    setUndoInfo(null);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    await loadData();
  };

  const dateObj = new Date(date + 'T00:00:00');

  // In non-edit mode, clicking anywhere on a task card completes it
  const handleTaskCardClick = (task: Task) => {
    if (editMode) {
      onTaskClick(task);
    } else {
      handleComplete(task.id);
    }
  };

  const allArchived = [...completedTasks, ...overdueTasks];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-4 py-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="text-white/40 hover:text-white/70 text-xs transition-colors">
          &larr; Back
        </button>
        <span className="text-white/60 text-xs font-medium">
          {format(dateObj, 'EEEE, MMMM d')}
        </span>
        {onAddTask ? (
          <button onClick={onAddTask}
            className="text-white/40 hover:text-white/70 text-xs transition-colors">+ Add</button>
        ) : (
          <div className="w-8" />
        )}
      </div>

      {/* Undo bar */}
      {undoInfo && (
        <div className="mb-2 flex items-center justify-between bg-white/5 rounded-lg px-3 py-1.5">
          <span className="text-white/40 text-[10px] truncate">Completed: {undoInfo.taskTitle}</span>
          <button onClick={handleUndo}
            className="text-white/60 hover:text-white text-[10px] font-medium ml-2 flex-shrink-0 transition-colors">
            Undo
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-white/20 text-xs text-center mt-8">Loading...</p>
      ) : (
        <>
          {tasks.length === 0 && allArchived.length === 0 ? (
            <p className="text-white/20 text-xs text-center mt-8">No tasks for this day</p>
          ) : (
            <div className="space-y-1">
              <AnimatePresence>
                {tasks.map(task => (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                    onClick={() => handleTaskCardClick(task)}
                    className="flex items-center gap-2.5 px-2 py-2 rounded-lg
                               hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <span
                      className="flex-shrink-0 w-4 h-4 rounded-full border-[1.5px]
                                 transition-colors hover:bg-white/10"
                      style={{ borderColor: getPriorityColor(task.calculated_priority) }}
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-white/85 text-xs truncate block">{task.title}</span>
                      {task.description && (
                        <span className="text-white/30 text-[10px] truncate block">{task.description}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-white/20 capitalize flex-shrink-0">
                      {task.type}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Completed on this day */}
          {completedTasks.length > 0 && (
            <div className="mt-4">
              <span className="text-white/25 text-[10px] uppercase tracking-wider px-1">
                Completed on this day
              </span>
              <div className="mt-1 space-y-0.5">
                {completedTasks.map(item => {
                  let taskData: any = {};
                  try { taskData = JSON.parse(item.original_task); } catch {}
                  return (
                    <div key={item.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg">
                      <span className="flex-shrink-0 w-4 h-4 flex items-center justify-center">
                        <svg className="w-3 h-3 text-white/20" viewBox="0 0 12 12" fill="none"
                          stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 6l3 3 5-6" />
                        </svg>
                      </span>
                      <span className="text-white/30 text-xs truncate line-through flex-1">{taskData.title || '?'}</span>
                      <button
                        onClick={async () => { await window.api.restoreTask(item.id); loadData(); }}
                        className="text-white/20 hover:text-white/50 text-[9px] flex-shrink-0 transition-colors">
                        Restore
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Overdue tasks (archived because they passed their deadline) */}
          {overdueTasks.length > 0 && (
            <div className="mt-4">
              <span className="text-white/25 text-[10px] uppercase tracking-wider px-1">
                Overdue
              </span>
              <div className="mt-1 space-y-0.5">
                {overdueTasks.map(item => {
                  let taskData: any = {};
                  try { taskData = JSON.parse(item.original_task); } catch {}
                  return (
                    <div key={item.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg">
                      <span className="flex-shrink-0 w-4 h-4 flex items-center justify-center">
                        <span className="text-red-400/40 text-[10px]">!</span>
                      </span>
                      <span className="text-white/25 text-xs truncate flex-1">{taskData.title || '?'}</span>
                      <button
                        onClick={async () => { await window.api.restoreTask(item.id); loadData(); }}
                        className="text-white/20 hover:text-white/50 text-[9px] flex-shrink-0 transition-colors">
                        Restore
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
