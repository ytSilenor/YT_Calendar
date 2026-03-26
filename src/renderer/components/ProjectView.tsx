import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { calculatePriority, getPriorityColor } from '../../shared/priority';
import Timeline from './Timeline';
import CustomSelect from './CustomSelect';

interface ProjectViewProps {
  projectId: string;
  onBack: () => void;
  onEditTask: (task: any) => void;
}

type Tab = 'roles' | 'timeline' | 'templates';

const ROLE_COLORS = ['#4A90D9', '#50C878', '#E6A23C', '#F56C6C', '#9B59B6', '#1ABC9C', '#E67E22', '#95A5A6'];

export default function ProjectView({ projectId, onBack, onEditTask }: ProjectViewProps) {
  const [project, setProject] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [tasksByRole, setTasksByRole] = useState<Map<string, any[]>>(new Map());
  const [templates, setTemplates] = useState<any[]>([]);
  const [tab, setTab] = useState<Tab>('roles');
  const [showAddRole, setShowAddRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [showAddTask, setShowAddTask] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const load = async () => {
    const p = await window.api.getProject(projectId);
    setProject(p);
    const r = await window.api.getRolesByProject(projectId);
    setRoles(r);
    const t = await window.api.getTemplatesByProject(projectId);
    setTemplates(t);

    const map = new Map<string, any[]>();
    for (const role of r) {
      const tasks = await window.api.getTasksByRole(role.id);
      map.set(role.id, tasks);
    }
    const allProjectTasks = await window.api.getTasksByProject(projectId);
    const unassigned = allProjectTasks.filter((t: any) => !t.role_id);
    if (unassigned.length > 0) map.set('__unassigned', unassigned);

    setTasksByRole(map);
  };

  useEffect(() => { load(); }, [projectId]);

  const handleAddRole = async () => {
    if (!newRoleName.trim()) return;
    const color = ROLE_COLORS[roles.length % ROLE_COLORS.length];
    await window.api.createRole({ project_id: projectId, name: newRoleName.trim(), color });
    setNewRoleName('');
    setShowAddRole(false);
    load();
  };

  const handleDeleteRole = async (id: string) => {
    await window.api.deleteRole(id);
    load();
  };

  // Bug fix #5: auto-open edit panel after adding task
  const handleAddTask = async (roleId: string) => {
    if (!newTaskTitle.trim()) return;
    const created = await window.api.createTask({
      title: newTaskTitle.trim(),
      type: 'anytime',
      project_id: projectId,
      role_id: roleId === '__unassigned' ? null : roleId,
    });
    setNewTaskTitle('');
    setShowAddTask(null);
    // Open edit panel for the newly created task
    if (created) {
      onEditTask(created);
    } else {
      load();
    }
  };

  const handleCompleteTask = async (id: string) => {
    await window.api.completeTask(id);
    load();
  };

  if (!project) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-4 py-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={onBack} className="text-white/40 hover:text-white/70 text-xs transition-colors">
          &larr; Back
        </button>
        <span className="text-white/70 text-xs font-medium truncate mx-2">{project.name}</span>
        <div className="w-8" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-3">
        {(['roles', 'timeline', 'templates'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`text-[10px] px-2 py-1 rounded-md transition-colors capitalize ${
              tab === t ? 'bg-white/15 text-white' : 'text-white/30 hover:text-white/50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Roles tab */}
      {tab === 'roles' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/30 text-[10px] uppercase tracking-wider">Roles & Tasks</span>
            <button
              onClick={() => setShowAddRole(!showAddRole)}
              className="text-white/30 hover:text-white/60 text-[10px] transition-colors"
            >
              + Role
            </button>
          </div>

          <AnimatePresence>
            {showAddRole && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-2 flex gap-1 overflow-hidden"
              >
                <input
                  type="text"
                  value={newRoleName}
                  onChange={e => setNewRoleName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleAddRole()}
                  placeholder="Role name"
                  autoFocus
                  className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1
                             text-white text-[11px] placeholder-white/20
                             focus:outline-none focus:border-white/20"
                />
                <button onClick={handleAddRole} className="text-white/40 hover:text-white/70 text-[10px] px-2">
                  Add
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Role sections */}
          {roles.map(role => {
            const roleTasks = tasksByRole.get(role.id) || [];
            return (
              <RoleSection
                key={role.id}
                role={role}
                tasks={roleTasks}
                showAddTask={showAddTask === role.id}
                newTaskTitle={newTaskTitle}
                onToggleAdd={() => setShowAddTask(showAddTask === role.id ? null : role.id)}
                onChangeTitle={setNewTaskTitle}
                onAddTask={() => handleAddTask(role.id)}
                onDeleteRole={() => handleDeleteRole(role.id)}
                onCompleteTask={handleCompleteTask}
                onEditTask={onEditTask}
              />
            );
          })}

          {/* Unassigned tasks */}
          {(tasksByRole.get('__unassigned') || []).length > 0 && (
            <div className="mb-3">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-2 rounded-full flex-shrink-0 bg-white/20" />
                <span className="text-white/40 text-[11px] font-medium">Unassigned</span>
              </div>
              {(tasksByRole.get('__unassigned') || []).map(task => (
                <TaskRow key={task.id} task={task} onComplete={handleCompleteTask} onEdit={onEditTask} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Timeline tab */}
      {tab === 'timeline' && (
        <Timeline roles={roles} tasksByRole={tasksByRole} onEditTask={onEditTask} />
      )}

      {/* Templates tab */}
      {tab === 'templates' && (
        <TemplatesTab projectId={projectId} roles={roles} templates={templates} onReload={load} />
      )}
    </motion.div>
  );
}

// --- Role Section with tasks ---
function RoleSection({ role, tasks, showAddTask, newTaskTitle, onToggleAdd, onChangeTitle,
  onAddTask, onDeleteRole, onCompleteTask, onEditTask }: any) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: role.color }} />
        <span className="text-white/60 text-[11px] font-medium flex-1 truncate">{role.name}</span>
        <button onClick={onToggleAdd}
          className="text-white/20 hover:text-white/50 text-[10px] transition-colors">+</button>
        <button onClick={onDeleteRole}
          className="text-white/0 hover:text-red-400/60 text-[10px] transition-colors">&times;</button>
      </div>

      {showAddTask && (
        <div className="flex gap-1 mb-1 ml-4">
          <input type="text" value={newTaskTitle} onChange={e => onChangeTitle(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent) => e.key === 'Enter' && onAddTask()}
            placeholder="Task title" autoFocus
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-0.5
                       text-white text-[10px] placeholder-white/20 focus:outline-none focus:border-white/20" />
          <button onClick={onAddTask} className="text-white/40 text-[10px] px-1">Add</button>
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="text-white/15 text-[10px] ml-4">No tasks</div>
      ) : (
        tasks.map((task: any) => (
          <TaskRow key={task.id} task={task} onComplete={onCompleteTask} onEdit={onEditTask} />
        ))
      )}
    </div>
  );
}

// --- Task row with hover tooltip (bug fix #6) ---
function TaskRow({ task, onComplete, onEdit }: { task: any; onComplete: (id: string) => void; onEdit: (t: any) => void }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const priority = calculatePriority(task);

  const handleMouseEnter = () => {
    if (!task.description) return;
    hoverTimer.current = setTimeout(() => setShowTooltip(true), 500);
  };
  const handleMouseLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setShowTooltip(false);
  };

  return (
    <div
      className="relative flex items-center gap-2 ml-4 py-1 hover:bg-white/5 rounded px-1 cursor-pointer"
      onClick={() => onEdit(task)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        onClick={e => { e.stopPropagation(); onComplete(task.id); }}
        className="w-3 h-3 rounded-full border flex-shrink-0"
        style={{ borderColor: getPriorityColor(priority) }}
      />
      <span className="text-white/70 text-[11px] truncate flex-1">{task.title}</span>
      {task.due_date && (
        <span className="text-white/25 text-[9px] flex-shrink-0">
          {format(new Date(task.due_date), 'MMM d')}
        </span>
      )}
      {/* Description tooltip */}
      {showTooltip && task.description && (
        <div className="absolute z-50 left-4 top-full mt-0.5
                        bg-black/90 rounded-md px-2.5 py-1.5 shadow-lg
                        pointer-events-none max-w-[220px]">
          <p className="text-[10px] text-white/70 leading-relaxed whitespace-pre-wrap">
            {task.description}
          </p>
        </div>
      )}
    </div>
  );
}

// --- Templates Tab ---
function TemplatesTab({ projectId, roles, templates, onReload }: {
  projectId: string; roles: any[]; templates: any[]; onReload: () => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [roleId, setRoleId] = useState('');
  const [anchorDay, setAnchorDay] = useState(1);
  const [chainSteps, setChainSteps] = useState<any[]>([
    { title: '', offset_days: 0, type: 'fixed', duration_days: 0, triggers_next: false }
  ]);

  const handleCreate = async () => {
    if (!name.trim() || chainSteps.every(s => !s.title.trim())) return;
    await window.api.createTemplate({
      project_id: projectId,
      role_id: roleId || null,
      name: name.trim(),
      recurrence: { type: 'monthly', interval: 1, anchor_day: anchorDay },
      task_chain: chainSteps.filter(s => s.title.trim()),
    });
    setName('');
    setChainSteps([{ title: '', offset_days: 0, type: 'fixed', duration_days: 0, triggers_next: false }]);
    setShowCreate(false);
    onReload();
  };

  const handleExecute = async (templateId: string) => {
    await window.api.executeTemplate(templateId);
    onReload();
  };

  const handleDelete = async (id: string) => {
    await window.api.deleteTemplate(id);
    onReload();
  };

  const addStep = () => {
    setChainSteps([...chainSteps, { title: '', offset_days: null, type: 'fixed', duration_days: 0, triggers_next: false }]);
  };

  const updateStep = (i: number, field: string, value: any) => {
    const updated = [...chainSteps];
    updated[i] = { ...updated[i], [field]: value };
    setChainSteps(updated);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-white/30 text-[10px] uppercase tracking-wider">Recurring Templates</span>
        <button onClick={() => setShowCreate(!showCreate)}
          className="text-white/30 hover:text-white/60 text-[10px] transition-colors">+ New</button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-3 space-y-2 overflow-hidden bg-white/[0.02] rounded-lg p-2"
          >
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="Template name" autoFocus
              className="w-full bg-white/5 border border-white/10 rounded px-2 py-1
                         text-white text-[11px] placeholder-white/20 focus:outline-none focus:border-white/20" />
            <div className="flex gap-2">
              <CustomSelect
                value={roleId}
                onChange={setRoleId}
                options={[
                  { value: '', label: 'No role' },
                  ...roles.map(r => ({ value: r.id, label: r.name })),
                ]}
                className="flex-1"
              />
              <div className="flex items-center gap-1">
                <span className="text-white/30 text-[9px]">Anchor:</span>
                <input type="number" min={1} max={28} value={anchorDay}
                  onChange={e => setAnchorDay(parseInt(e.target.value) || 1)}
                  className="w-10 bg-white/5 border border-white/10 rounded px-1 py-0.5
                             text-white text-[10px] text-center focus:outline-none" />
              </div>
            </div>

            <div className="text-white/30 text-[9px] uppercase tracking-wider mt-1">Task Chain Steps</div>
            {chainSteps.map((step, i) => (
              <div key={i} className="flex gap-1 items-center">
                <span className="text-white/20 text-[9px] w-3">{i + 1}.</span>
                <input type="text" value={step.title}
                  onChange={e => updateStep(i, 'title', e.target.value)}
                  placeholder="Step title"
                  className="flex-1 bg-white/5 border border-white/10 rounded px-1.5 py-0.5
                             text-white text-[10px] placeholder-white/15 focus:outline-none" />
                <input type="number" value={step.offset_days ?? ''}
                  onChange={e => updateStep(i, 'offset_days', e.target.value === '' ? null : parseInt(e.target.value))}
                  placeholder="days"
                  className="w-12 bg-white/5 border border-white/10 rounded px-1 py-0.5
                             text-white text-[9px] text-center placeholder-white/15 focus:outline-none"
                  title="Offset days from anchor (negative = before)" />
                <label className="flex items-center gap-0.5 cursor-pointer">
                  <input type="checkbox" checked={step.triggers_next}
                    onChange={e => updateStep(i, 'triggers_next', e.target.checked)}
                    className="w-2.5 h-2.5" />
                  <span className="text-white/20 text-[8px]">chain</span>
                </label>
              </div>
            ))}
            <button onClick={addStep} className="text-white/20 hover:text-white/40 text-[10px] transition-colors">
              + Add step
            </button>
            <button onClick={handleCreate} disabled={!name.trim()}
              className="w-full bg-white/10 hover:bg-white/15 text-white text-[10px] py-1 rounded
                         transition-colors disabled:opacity-30 mt-1">
              Create Template
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {templates.length === 0 && !showCreate ? (
        <p className="text-white/20 text-[10px] text-center mt-4">No templates</p>
      ) : (
        templates.map(template => {
          const chain = JSON.parse(template.task_chain || '[]');
          const recurrence = JSON.parse(template.recurrence || '{}');
          return (
            <div key={template.id} className="mb-2 bg-white/[0.02] rounded-lg px-2.5 py-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-white/70 text-[11px] font-medium">{template.name}</span>
                <div className="flex gap-2">
                  <button onClick={() => handleExecute(template.id)}
                    className="text-white/30 hover:text-white/60 text-[9px] transition-colors">Run</button>
                  <button onClick={() => handleDelete(template.id)}
                    className="text-white/20 hover:text-red-400/60 text-[9px] transition-colors">&times;</button>
                </div>
              </div>
              <div className="text-white/25 text-[9px] mb-1">
                {recurrence.type} &middot; anchor day {recurrence.anchor_day}
              </div>
              {chain.map((step: any, i: number) => (
                <div key={i} className="text-white/40 text-[9px] ml-2 leading-relaxed">
                  {i + 1}. {step.title}
                  {step.offset_days != null && <span className="text-white/20"> (day {step.offset_days >= 0 ? '+' : ''}{step.offset_days})</span>}
                  {step.triggers_next && <span className="text-white/20"> &rarr;</span>}
                </div>
              ))}
            </div>
          );
        })
      )}
    </div>
  );
}
