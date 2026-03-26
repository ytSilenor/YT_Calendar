import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Task, TaskType } from '../../shared/types';
import CustomSelect from './CustomSelect';

interface TaskEditorProps {
  task: Task | null;
  defaultDate: string | null;
  onSave: (data: any) => void;
  onDelete?: () => void;
  onCancel: () => void;
  allowedTypes?: TaskType[];
}

const ALL_TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: 'anytime', label: 'Anytime' },
  { value: 'fixed', label: 'Fixed Date' },
  { value: 'range', label: 'Date Range' },
  { value: 'milestone', label: 'Milestone' },
];

export default function TaskEditor({ task, defaultDate, onSave, onDelete, onCancel, allowedTypes }: TaskEditorProps) {
  const TASK_TYPES = allowedTypes
    ? ALL_TASK_TYPES.filter(t => allowedTypes.includes(t.value))
    : ALL_TASK_TYPES;

  const defaultType = allowedTypes?.length === 1 ? allowedTypes[0]
    : (task?.type || (defaultDate ? 'fixed' : 'anytime'));

  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [notes, setNotes] = useState((task as any)?.notes || '');
  const [type, setType] = useState<TaskType>(defaultType);
  const [dueDate, setDueDate] = useState(task?.due_date || defaultDate || '');
  const [dueDateEnd, setDueDateEnd] = useState(task?.due_date_end || '');
  const [startDate, setStartDate] = useState(task?.start_date || '');
  const [fuzzyTime, setFuzzyTime] = useState(task?.fuzzy_time || '');
  const [priorityOverride, setPriorityOverride] = useState(task?.priority_override || '');

  const isMilestoneOnly = allowedTypes?.length === 1 && allowedTypes[0] === 'milestone';
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const insertAtCursor = (prefix: string, suffix: string = '') => {
    const ta = notesRef.current;
    if (!ta) return;
    const scrollTop = ta.scrollTop;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = notes.slice(start, end);
    const insert = selected ? `${prefix}${selected}${suffix}` : `${prefix}${suffix}`;
    const newVal = notes.slice(0, start) + insert + notes.slice(end);
    setNotes(newVal);
    setTimeout(() => {
      ta.focus();
      ta.scrollTop = scrollTop;
      const cursorPos = selected ? start + insert.length : start + prefix.length;
      ta.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const data: any = {
      title: title.trim(),
      description: description.trim() || null,
      type,
      priority_override: priorityOverride || null,
    };

    if (type === 'fixed' || type === 'range') {
      data.due_date = dueDate || null;
    }
    if (type === 'range') {
      data.start_date = startDate || null;
      data.due_date_end = dueDateEnd || null;
    }
    if (type === 'milestone') {
      data.fuzzy_time = fuzzyTime || null;
      data.show_on_desktop = 0;
      data.notes = notes.trim() || null;
    }

    onSave(data);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-4 py-3"
    >
      <div className="flex items-center justify-between mb-4">
        <button onClick={onCancel} className="text-white/40 hover:text-white/70 text-xs transition-colors">
          &larr; Back
        </button>
        <span className="text-white/60 text-xs font-medium">
          {task ? (isMilestoneOnly ? 'Edit Milestone' : 'Edit Task') : (isMilestoneOnly ? 'New Milestone' : 'New Task')}
        </span>
        <div className="w-10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder={isMilestoneOnly ? 'Milestone title' : 'Task title'}
          autoFocus
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2
                     text-white text-sm placeholder-white/20
                     focus:outline-none focus:border-white/20 transition-colors"
        />

        {/* Description (short, for all types) */}
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Description (optional)"
          rows={2}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2
                     text-white text-xs placeholder-white/20 resize-none
                     focus:outline-none focus:border-white/20 transition-colors"
        />

        {/* Type selector — hidden for milestone-only mode */}
        {!isMilestoneOnly && TASK_TYPES.length > 1 && (
          <div className="flex gap-1">
            {TASK_TYPES.map(t => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`text-[10px] px-2 py-1 rounded-md transition-colors ${
                  type === t.value
                    ? 'bg-white/15 text-white'
                    : 'text-white/30 hover:text-white/50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Fixed / Range date fields */}
        {(type === 'fixed' || type === 'range') && (
          <div className="space-y-2">
            {type === 'range' && (
              <Field label="Earliest Completion">
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                  className="date-input" />
              </Field>
            )}
            <Field label={type === 'range' ? 'Deadline' : 'Due Date'}>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                className="date-input" />
            </Field>
            {type === 'range' && (
              <Field label="Flexible End" hint="Latest acceptable completion date">
                <input type="date" value={dueDateEnd} onChange={e => setDueDateEnd(e.target.value)}
                  className="date-input" />
              </Field>
            )}
          </div>
        )}

        {/* Milestone fields */}
        {type === 'milestone' && (
          <>
            <Field label="Approximate Time">
              <input
                type="text"
                value={fuzzyTime}
                onChange={e => setFuzzyTime(e.target.value)}
                placeholder="e.g., 2027 Q2, 2026 H2"
                className="date-input"
              />
            </Field>

            {/* Notes with formatting toolbar */}
            <Field label="Notes">
              <div className="border border-white/10 rounded-lg overflow-hidden">
                {/* Toolbar */}
                <div className="flex gap-0.5 px-1.5 py-1 bg-white/[0.03] border-b border-white/5">
                  <button type="button" onClick={() => insertAtCursor('1. ')}
                    title="Numbered list"
                    className="text-white/30 hover:text-white/60 text-[10px] px-1.5 py-0.5 rounded hover:bg-white/5 transition-colors font-mono">
                    1.
                  </button>
                  <button type="button" onClick={() => insertAtCursor('- ')}
                    title="Bullet list"
                    className="text-white/30 hover:text-white/60 text-[10px] px-1.5 py-0.5 rounded hover:bg-white/5 transition-colors">
                    &bull;
                  </button>
                  <button type="button" onClick={() => insertAtCursor('**', '**')}
                    title="Bold"
                    className="text-white/30 hover:text-white/60 text-[10px] px-1.5 py-0.5 rounded hover:bg-white/5 transition-colors font-bold">
                    B
                  </button>
                  <button type="button" onClick={() => insertAtCursor('> ')}
                    title="Quote"
                    className="text-white/30 hover:text-white/60 text-[10px] px-1.5 py-0.5 rounded hover:bg-white/5 transition-colors italic">
                    &ldquo;
                  </button>
                </div>
                <textarea
                  ref={notesRef}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Detailed notes, plans, references..."
                  rows={6}
                  className="w-full bg-transparent px-3 py-2
                             text-white text-xs placeholder-white/20 resize-y min-h-[80px]
                             focus:outline-none"
                />
              </div>
            </Field>
          </>
        )}

        {/* Priority override */}
        <Field label="Priority Override">
          <CustomSelect
            value={priorityOverride}
            onChange={setPriorityOverride}
            options={[
              { value: '', label: 'Auto' },
              { value: 'low', label: 'Low' },
              { value: 'normal', label: 'Normal' },
              { value: 'high', label: 'High' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </Field>

        {/* Action buttons */}
        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={!title.trim()}
            className="flex-1 bg-white/10 hover:bg-white/15 text-white text-xs py-2 rounded-lg
                       transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {task ? 'Update' : 'Create'}
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="px-3 py-2 text-red-400/60 hover:text-red-400 text-xs rounded-lg
                         hover:bg-red-500/10 transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      </form>

      <style>{`
        .date-input {
          width: 100%;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 0.5rem;
          padding: 0.375rem 0.75rem;
          color: white;
          font-size: 0.75rem;
          outline: none;
          transition: border-color 0.2s;
          color-scheme: dark;
        }
        .date-input:focus {
          border-color: rgba(255,255,255,0.2);
        }
        .date-input::-webkit-calendar-picker-indicator {
          filter: invert(0.7);
          cursor: pointer;
        }
      `}</style>
    </motion.div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-white/30 text-[10px] mb-1 uppercase tracking-wider">
        {label}
      </label>
      {children}
      {hint && (
        <p className="text-white/20 text-[9px] mt-0.5 leading-tight">{hint}</p>
      )}
    </div>
  );
}
