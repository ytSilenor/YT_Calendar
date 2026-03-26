import { Task, Priority, TaskWithPriority } from './types';

export function calculatePriority(task: Task, today: Date = new Date()): Priority {
  if (task.priority_override) {
    return task.priority_override as Priority;
  }

  if (task.type === 'anytime') return 'normal';
  if (task.type === 'milestone') return 'normal';

  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  // Range tasks: two-stage escalation using due_date (B) and due_date_end (C)
  if (task.type === 'range') {
    const dateB = task.due_date ? new Date(task.due_date) : null;
    const dateC = task.due_date_end ? new Date(task.due_date_end) : dateB;
    if (!dateB) return 'normal';

    const dateBStart = new Date(dateB.getFullYear(), dateB.getMonth(), dateB.getDate());
    const dateCStart = dateC ? new Date(dateC.getFullYear(), dateC.getMonth(), dateC.getDate()) : dateBStart;

    const daysToB = Math.ceil((dateBStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
    const daysToC = Math.ceil((dateCStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));

    // Past C: overdue
    if (daysToC <= 0) return 'critical';
    // Approaching C (within 3 days): critical
    if (daysToC <= 3) return 'critical';
    // Past B, inside deadline window: high (more urgent than approaching B)
    if (daysToB <= 0) return 'high';
    // Approaching B (within 3 days): elevated
    if (daysToB <= 3) return 'elevated';
    // Before B: normal
    return 'normal';
  }

  // Fixed tasks: single deadline escalation
  const dueDate = task.due_date ? new Date(task.due_date) : null;
  if (!dueDate) return 'normal';

  const dueStart = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
  const daysRemaining = Math.ceil((dueStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));

  if (daysRemaining <= 0) return 'critical';
  if (daysRemaining <= 3) return 'critical';
  if (daysRemaining <= 7) return 'high';
  if (daysRemaining <= 14) return 'elevated';
  return 'normal';
}

const PRIORITY_ORDER: Record<Priority, number> = {
  critical: 0,
  high: 1,
  elevated: 2,
  normal: 3,
  low: 4,
};

export function sortTasks(tasks: TaskWithPriority[]): TaskWithPriority[] {
  return [...tasks].sort((a, b) => {
    const pa = PRIORITY_ORDER[a.calculated_priority] ?? 3;
    const pb = PRIORITY_ORDER[b.calculated_priority] ?? 3;
    if (pa !== pb) return pa - pb;

    if (a.due_date && b.due_date) {
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    }
    if (a.due_date) return -1;
    if (b.due_date) return 1;

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}

export function getPriorityColor(priority: Priority): string {
  switch (priority) {
    case 'critical': return '#DC2626';
    case 'high': return '#EA580C';
    case 'elevated': return '#D97706';
    case 'normal': return '#6B7280';
    case 'low': return '#9CA3AF';
  }
}
