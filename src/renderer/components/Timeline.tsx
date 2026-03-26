import React, { useMemo, useRef, useState } from 'react';
import { format, differenceInDays, addDays, subDays, startOfDay } from 'date-fns';

interface TimelineProps {
  roles: any[];
  tasksByRole: Map<string, any[]>;
  onEditTask?: (task: any) => void;
}

export default function Timeline({ roles, tasksByRole, onEditTask }: TimelineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoomLevel, setZoomLevel] = useState(2.5);
  const [tooltip, setTooltip] = useState<{ task: any; x: number; y: number } | null>(null);

  const today = startOfDay(new Date());

  const roleData = useMemo(() => {
    return roles.map(role => {
      const allTasks = tasksByRole.get(role.id) || [];
      const dated = allTasks.filter(t => t.due_date || t.start_date);
      const anytime = allTasks.filter(t => !t.due_date && !t.start_date && t.type === 'anytime');
      return { role, dated, anytime };
    });
  }, [roles, tasksByRole]);

  const { minDate, maxDate, totalDays } = useMemo(() => {
    let earliest = today;
    let latest = addDays(today, 30);
    for (const { dated } of roleData) {
      for (const task of dated) {
        const s = task.start_date ? new Date(task.start_date) : task.due_date ? new Date(task.due_date) : null;
        const e = task.due_date ? new Date(task.due_date) : null;
        if (s && s < earliest) earliest = s;
        if (e && e > latest) latest = e;
      }
    }
    earliest = subDays(earliest, 7);
    latest = addDays(latest, 14);
    return { minDate: earliest, maxDate: latest, totalDays: differenceInDays(latest, earliest) + 1 };
  }, [roleData]);

  const dayWidth = zoomLevel;
  const totalWidth = totalDays * dayWidth;
  const todayOffset = differenceInDays(today, minDate) * dayWidth;

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setZoomLevel(prev => Math.max(1, Math.min(8, prev + (e.deltaY < 0 ? 0.5 : -0.5))));
  };

  const monthLabels = useMemo(() => {
    const labels: { label: string; x: number }[] = [];
    let d = new Date(minDate);
    d.setDate(1);
    while (d <= maxDate) {
      const offset = differenceInDays(d, minDate) * dayWidth;
      if (offset >= 0) labels.push({ label: format(d, 'MMM yyyy'), x: offset });
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    return labels;
  }, [minDate, maxDate, dayWidth]);

  const handleBarMouseEnter = (task: any, role: any, e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      setTooltip({
        task: { ...task, _roleName: role.name },
        x: e.clientX - rect.left,
        y: e.clientY - rect.top - 50,
      });
    }
  };

  if (roles.length === 0) {
    return <p className="text-white/20 text-xs text-center mt-4">Add roles to see the timeline</p>;
  }

  const LINE_HEIGHT = 2;
  const ROW_HEIGHT = 22; // line + text + gap

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-white/30 text-[10px] uppercase tracking-wider">Project Timeline</span>
        <div className="flex items-center gap-1">
          <button onClick={() => setZoomLevel(prev => Math.max(1, prev - 0.5))}
            className="text-white/30 hover:text-white/60 text-xs px-1">-</button>
          <span className="text-white/25 text-[10px]">{zoomLevel}x</span>
          <button onClick={() => setZoomLevel(prev => Math.min(8, prev + 0.5))}
            className="text-white/30 hover:text-white/60 text-xs px-1">+</button>
        </div>
      </div>

      <div ref={containerRef} onWheel={handleWheel} className="overflow-x-auto overflow-y-visible relative">
        <div className="relative" style={{ width: totalWidth, minWidth: '100%' }}>
          {/* Month labels */}
          <div className="h-5 relative mb-1">
            {monthLabels.map((m, i) => (
              <span key={i} className="absolute text-[9px] text-white/30 font-medium" style={{ left: m.x }}>
                {m.label}
              </span>
            ))}
          </div>

          {/* Role rows */}
          {roleData.map(({ role, dated, anytime }) => {
            const trackHeight = Math.max(1, dated.length) * ROW_HEIGHT + 8;

            return (
              <div key={role.id} className="mb-3">
                {/* Role label */}
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: role.color }} />
                  <span className="text-[10px] text-white/60 font-medium">{role.name}</span>
                </div>

                {/* Timeline track */}
                <div className="relative rounded" style={{ minHeight: trackHeight, background: 'rgba(255,255,255,0.015)' }}>
                  {/* Today line */}
                  <div className="absolute top-0 bottom-0 w-px z-10"
                    style={{ left: todayOffset, backgroundColor: 'rgba(255,255,255,0.2)' }} />

                  {dated.map((task, i) => {
                    const isFixed = task.type === 'fixed' && !task.start_date;
                    const start = task.start_date ? new Date(task.start_date)
                      : task.due_date ? new Date(task.due_date) : today;
                    const end = task.due_date ? new Date(task.due_date) : addDays(today, 7);
                    const x = differenceInDays(start, minDate) * dayWidth;
                    const width = isFixed ? 0 : Math.max(dayWidth * 2, differenceInDays(end, start) * dayWidth);
                    const top = i * ROW_HEIGHT + 4;

                    return (
                      <div key={task.id} className="absolute group cursor-pointer"
                        style={{ left: Math.max(0, x), top }}
                        onClick={() => onEditTask?.(task)}
                        onMouseEnter={(e) => handleBarMouseEnter(task, role, e)}
                        onMouseLeave={() => setTooltip(null)}
                      >
                        {/* Diamond marker at start */}
                        <div className="absolute -left-[2px] -top-[1px] w-[4px] h-[4px] rotate-45
                                        group-hover:brightness-150 transition-all"
                          style={{ backgroundColor: role.color }} />
                        {/* Thin line for duration (range tasks only) */}
                        {!isFixed && (
                          <div className="group-hover:brightness-150 transition-all"
                            style={{
                              width,
                              height: LINE_HEIGHT,
                              backgroundColor: role.color,
                              borderRadius: 1,
                            }} />
                        )}
                        {/* Task name below */}
                        <div className="text-[10px] text-white/50 group-hover:text-white/70
                                        truncate mt-[2px] leading-tight transition-colors"
                          style={{ maxWidth: Math.max(width || 4, 60) }}>
                          {task.title}
                        </div>
                      </div>
                    );
                  })}

                  {dated.length === 0 && (
                    <div className="text-white/10 text-[9px] px-2 py-1">No dated tasks</div>
                  )}
                </div>

                {/* Anytime tasks */}
                {anytime.length > 0 && (
                  <div className="mt-1 ml-3.5">
                    {anytime.map((task: any) => (
                      <div key={task.id} className="text-[10px] text-white/45 leading-relaxed truncate">
                        &bull; {task.title}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Tooltip */}
          {tooltip && (
            <div className="absolute z-50 bg-black/90 rounded-md px-2.5 py-1.5 shadow-lg pointer-events-none max-w-[220px]"
              style={{ left: Math.max(0, tooltip.x - 50), top: Math.max(0, tooltip.y) }}>
              <p className="text-[10px] text-white/90 font-medium mb-0.5">{tooltip.task.title}</p>
              {tooltip.task.start_date && (
                <p className="text-[9px] text-white/50">Start: {format(new Date(tooltip.task.start_date), 'MMM d, yyyy')}</p>
              )}
              {tooltip.task.due_date && (
                <p className="text-[9px] text-white/50">Due: {format(new Date(tooltip.task.due_date), 'MMM d, yyyy')}</p>
              )}
              {tooltip.task.description && (
                <p className="text-[9px] text-white/40 mt-0.5">{tooltip.task.description}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
