import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
} from 'date-fns';

interface CalendarProps {
  onDayClick: (date: string) => void;
  editMode: boolean;
  refreshKey: number;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

// Cache for day task names (fetched on hover)
const taskNameCache = new Map<string, string[] | null>();

interface DayInfo {
  types: Set<string>;
  priority: string;
  labels: Map<string, string>; // type -> task title for tooltip
}

export default function Calendar({ onDayClick, editMode, refreshKey }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [taskDates, setTaskDates] = useState<Map<string, DayInfo>>(new Map());
  const [overdueDates, setOverdueDates] = useState<Set<string>>(new Set());
  const [direction, setDirection] = useState(0);

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const yearMonth = format(currentMonth, 'yyyy-MM');
  const todayYearMonth = format(new Date(), 'yyyy-MM');
  const viewingCurrentMonth = yearMonth === todayYearMonth;

  useEffect(() => {
    taskNameCache.clear();

    // Fetch current month + adjacent months for grid edge days
    const prevMonth = format(subMonths(currentMonth, 1), 'yyyy-MM');
    const nextMonth = format(addMonths(currentMonth, 1), 'yyyy-MM');
    Promise.all([
      window.api.getDatesWithTasks(prevMonth),
      window.api.getDatesWithTasks(yearMonth),
      window.api.getDatesWithTasks(nextMonth),
    ]).then(([prevEntries, entries, nextEntries]) => {
      const allEntries = [...prevEntries, ...entries, ...nextEntries];
      const map = new Map<string, DayInfo>();
      allEntries.forEach(d => {
        if (!d.task_date) return;
        const existing = map.get(d.task_date);
        if (existing) {
          existing.types.add(d.type);
          if (d.title) existing.labels.set(d.type, d.title);
          const order = ['critical', 'high', 'elevated', 'normal', 'low'];
          if (order.indexOf(d.priority) < order.indexOf(existing.priority)) {
            existing.priority = d.priority;
          }
        } else {
          const labels = new Map<string, string>();
          if (d.title) labels.set(d.type, d.title);
          map.set(d.task_date, { types: new Set([d.type]), priority: d.priority, labels });
        }
      });
      setTaskDates(map);
    });

    window.api.getOverdueDates(yearMonth).then((dates: string[]) => {
      setOverdueDates(new Set(dates));
    });
  }, [yearMonth, refreshKey]);

  const handlePrev = () => {
    setDirection(-1);
    setCurrentMonth(prev => subMonths(prev, 1));
  };

  const handleNext = () => {
    setDirection(1);
    setCurrentMonth(prev => addMonths(prev, 1));
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getDayInfo = (dateStr: string): { color: string; types: Set<string>; labels: Map<string, string> } | null => {
    if (overdueDates.has(dateStr)) return { color: '#6B7280', types: new Set(['overdue']), labels: new Map() };
    const info = taskDates.get(dateStr);
    if (!info) return null;
    let color: string;
    switch (info.priority) {
      case 'critical': color = '#DC2626'; break;
      case 'high': color = '#EA580C'; break;
      case 'elevated': color = '#D97706'; break;
      default: color = '#9CA3AF';
    }
    return { color, types: info.types, labels: info.labels };
  };

  return (
    <div className="px-3 pb-2">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-3 px-1">
        <button
          onClick={handlePrev}
          className="text-white/40 hover:text-white/80 transition-colors text-sm p-1"
        >
          &larr;
        </button>
        <span className="text-white/80 text-sm font-medium">
          {format(currentMonth, 'MMMM yyyy')}
        </span>
        <button
          onClick={handleNext}
          className="text-white/40 hover:text-white/80 transition-colors text-sm p-1"
        >
          &rarr;
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map(day => (
          <div key={day} className="text-center text-[10px] text-white/30 font-medium py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={yearMonth}
          initial={{ opacity: 0, x: direction * 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: direction * -30 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-7"
        >
          {days.map(day => {
            const dateStr = format(day, 'yyyy-MM-dd');
            // Only highlight today if viewing the current month AND this day matches
            const isToday = viewingCurrentMonth && dateStr === todayStr;
            const isPast = dateStr < todayStr;
            const inMonth = isSameMonth(day, currentMonth);
            const dayInfo = getDayInfo(dateStr);
            const hasTasks = dayInfo !== null;

            return (
              <DayCell
                key={dateStr}
                dateStr={dateStr}
                day={day}
                isToday={isToday}
                isPast={isPast}
                inMonth={inMonth}
                dayInfo={dayInfo}
                hasTasks={hasTasks}
                editMode={editMode}
                onClick={() => onDayClick(dateStr)}
              />
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function DayCell({
  dateStr, day, isToday, isPast, inMonth, dayInfo, hasTasks, editMode, onClick,
}: {
  dateStr: string;
  day: Date;
  isToday: boolean;
  isPast: boolean;
  inMonth: boolean;
  dayInfo: { color: string; types: Set<string>; labels: Map<string, string> } | null;
  hasTasks: boolean;
  editMode: boolean;
  onClick: () => void;
}) {
  const [tooltip, setTooltip] = useState<string[] | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Generate contextual label for a task on this date
  function getTaskLabel(t: any): string | null {
    if (t.type === 'anytime') return null;
    if (t.type === 'fixed') return t.title;
    if (t.type === 'range') {
      const a = t.start_date;
      const b = t.due_date;
      const c = t.due_date_end || b;
      if (dateStr === a) return `Starts: ${t.title}`;
      if (dateStr === c && c !== b) return `${t.title} - final deadline`;
      if (dateStr === b) return `${t.title} - deadline${c !== b ? ' window starts' : ''}`;
      if (b && c && dateStr > b && dateStr < c) return `${t.title} - deadline window`;
      if (a && b && dateStr > a && dateStr < b) return `${t.title} - in progress`;
      return t.title;
    }
    return t.title;
  }

  const handleMouseEnter = () => {
    hoverTimer.current = setTimeout(async () => {
      if (taskNameCache.has(dateStr)) {
        const cached = taskNameCache.get(dateStr)!;
        if (cached.length > 0) {
          setTooltip(cached);
          setShowTooltip(true);
        }
        return;
      }
      try {
        const tasks = await window.api.getTasksByDate(dateStr);
        const names = tasks.map((t: any) => getTaskLabel(t)).filter(Boolean).slice(0, 5) as string[];
        taskNameCache.set(dateStr, names);
        if (names.length > 0) {
          setTooltip(names);
          setShowTooltip(true);
        }
      } catch {
        // Ignore
      }
    }, 400);
  };

  const handleMouseLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setShowTooltip(false);
  };

  return (
    <button
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`
        relative flex flex-col items-center justify-center py-1.5
        transition-colors rounded-md text-xs
        ${inMonth ? 'text-white/80' : 'text-white/20'}
        ${editMode ? 'hover:bg-white/10 cursor-pointer' : 'hover:bg-white/5 cursor-pointer'}
      `}
    >
      <span
        className={`w-6 h-6 flex items-center justify-center rounded-full text-[11px]
          ${isToday ? 'text-white font-semibold' : ''}`}
        style={isToday ? { backgroundColor: 'var(--accent-color)', opacity: 0.85 } : undefined}
      >
        {format(day, 'd')}
      </span>
      {/* Type-specific indicators — absolute positioned at bottom */}
      {dayInfo && (
        <div className="absolute bottom-[2px] left-1/2 -translate-x-1/2 flex gap-[3px] items-center"
          style={{ opacity: !inMonth ? 0.35 : isPast ? 0.35 : 1 }}>
          {dayInfo.types.has('fixed') && (
            <span className="w-[5px] h-[5px] rounded-full"
              style={{ backgroundColor: dayInfo.color }} />
          )}
          {dayInfo.types.has('range_start') && (
            <span className="w-[5px] h-[5px] rotate-45"
              style={{ border: `1.5px solid ${dayInfo.color}`, backgroundColor: 'transparent' }} />
          )}
          {dayInfo.types.has('range_end') && (
            <span className="w-[5px] h-[5px] rotate-45"
              style={{ backgroundColor: dayInfo.color }} />
          )}
          {dayInfo.types.has('overdue') && !dayInfo.types.has('fixed') && (
            <span className="w-[5px] h-[5px] rounded-full"
              style={{ backgroundColor: dayInfo.color }} />
          )}
        </div>
      )}
      {/* Tooltip with task names */}
      {showTooltip && tooltip && tooltip.length > 0 && (
        <div className="absolute z-50 bottom-full mb-1 left-1/2 -translate-x-1/2
                        bg-black/90 rounded-md px-2 py-1.5 whitespace-nowrap
                        pointer-events-none shadow-lg min-w-[80px]">
          {tooltip.map((name, i) => (
            <div key={i} className="text-[10px] text-white/80 leading-tight">
              {name}
            </div>
          ))}
        </div>
      )}
    </button>
  );
}
