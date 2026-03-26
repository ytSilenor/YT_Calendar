import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TaskWithPriority, Task } from '../../shared/types';
import { getPriorityColor } from '../../shared/priority';
import { format } from 'date-fns';

interface TaskListProps {
  tasks: TaskWithPriority[];
  onTaskClick: (task: Task) => void;
  onTaskComplete: (id: string) => void;
  onNewTask?: () => void;
  editMode?: boolean;
}

export default function TaskList({ tasks, onTaskClick, onTaskComplete, onNewTask, editMode }: TaskListProps) {
  return (
    <div className="px-3 pt-2 overflow-y-auto h-full">
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-white/40 text-[10px] font-medium uppercase tracking-wider">
          Tasks
        </span>
        <div className="flex items-center gap-2">
          <span className="text-white/20 text-[10px]">{tasks.length}</span>
          {editMode && onNewTask && (
            <button
              onClick={onNewTask}
              className="text-white/40 hover:text-white/70 text-[10px] transition-colors"
            >
              + New
            </button>
          )}
        </div>
      </div>
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8">
          <p className="text-white/20 text-xs text-center">No active tasks</p>
          {editMode && onNewTask && (
            <button
              onClick={onNewTask}
              className="mt-2 text-white/30 hover:text-white/60 text-xs transition-colors"
            >
              + Create a task
            </button>
          )}
        </div>
      ) : (
        <AnimatePresence>
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick(task)}
              onComplete={() => onTaskComplete(task.id)}
            />
          ))}
        </AnimatePresence>
      )}
    </div>
  );
}

function TaskCard({
  task,
  onClick,
  onComplete,
}: {
  task: TaskWithPriority;
  onClick: () => void;
  onComplete: () => void;
}) {
  const [completing, setCompleting] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const priorityColor = getPriorityColor(task.calculated_priority);

  const handleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCompleting(true);
    setTimeout(() => onComplete(), 400);
  };

  const handleMouseEnter = () => {
    if (!task.description) return;
    hoverTimer.current = setTimeout(() => setShowTooltip(true), 500);
  };

  const handleMouseLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setShowTooltip(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: completing ? 0 : 1, y: 0, scale: completing ? 0.95 : 1 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group relative flex items-start gap-2.5 px-2 py-2 mb-1 rounded-lg
                 hover:bg-white/5 cursor-pointer transition-colors"
    >
      {/* Priority indicator + checkbox */}
      <button
        onClick={handleComplete}
        className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center
                   transition-colors hover:bg-white/10"
        style={{ borderColor: priorityColor }}
      >
        {completing && (
          <motion.svg
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="w-2.5 h-2.5"
            viewBox="0 0 12 12"
            fill="none"
            stroke={priorityColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <motion.path d="M2 6l3 3 5-6" />
          </motion.svg>
        )}
      </button>

      {/* Task info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-white/85 text-xs leading-tight truncate">
            {task.title}
          </span>
        </div>
        {task.due_date && (
          <span className="text-white/30 text-[10px]">
            {task.type === 'range' && task.start_date ? (
              <>
                {format(new Date(task.start_date), 'MMM d')}
                <span className="text-white/20"> → </span>
                {task.due_date_end && task.due_date_end !== task.due_date ? (
                  <span className="bg-white/5 rounded px-0.5">
                    {format(new Date(task.due_date), 'MMM d')}
                    -{new Date(task.due_date).getMonth() !== new Date(task.due_date_end).getMonth()
                      ? format(new Date(task.due_date_end), 'MMM d')
                      : format(new Date(task.due_date_end), 'd')}
                  </span>
                ) : (
                  format(new Date(task.due_date), 'MMM d')
                )}
              </>
            ) : (
              format(new Date(task.due_date), 'MMM d')
            )}
          </span>
        )}
      </div>

      {/* Priority bar */}
      <div
        className="w-0.5 h-4 rounded-full mt-0.5 flex-shrink-0"
        style={{ backgroundColor: priorityColor }}
      />

      {/* Description tooltip on hover */}
      {showTooltip && task.description && (
        <div className="absolute z-50 left-6 top-full mt-0.5
                        bg-black/90 rounded-md px-2.5 py-1.5 shadow-lg
                        pointer-events-none max-w-[240px]">
          <p className="text-[10px] text-white/70 leading-relaxed whitespace-pre-wrap">
            {task.description}
          </p>
        </div>
      )}
    </motion.div>
  );
}
