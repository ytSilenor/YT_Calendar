import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { differenceInDays, addDays, format } from 'date-fns';

interface RoadmapProps {
  onBack: () => void;
  onEditTask: (task: any) => void;
  editMode?: boolean;
  onAddMilestone?: () => void;
}

// Parse fuzzy_time strings into approximate date ranges
function parseFuzzyTime(fuzzy: string | null): { start: Date; end: Date } | null {
  if (!fuzzy) return null;
  const s = fuzzy.trim().toUpperCase();

  // "2027 Q2" or "Q2 2027"
  const qMatch = s.match(/(?:(\d{4})\s*Q(\d))|(?:Q(\d)\s*(\d{4}))/);
  if (qMatch) {
    const year = parseInt(qMatch[1] || qMatch[4]);
    const q = parseInt(qMatch[2] || qMatch[3]);
    const startMonth = (q - 1) * 3;
    return {
      start: new Date(year, startMonth, 1),
      end: new Date(year, startMonth + 3, 0), // last day of quarter
    };
  }

  // "2026 H2" or "H1 2026"
  const hMatch = s.match(/(?:(\d{4})\s*H(\d))|(?:H(\d)\s*(\d{4}))/);
  if (hMatch) {
    const year = parseInt(hMatch[1] || hMatch[4]);
    const h = parseInt(hMatch[2] || hMatch[3]);
    const startMonth = (h - 1) * 6;
    return {
      start: new Date(year, startMonth, 1),
      end: new Date(year, startMonth + 6, 0),
    };
  }

  // Just a year: "2027"
  const yMatch = s.match(/^(\d{4})$/);
  if (yMatch) {
    const year = parseInt(yMatch[1]);
    return {
      start: new Date(year, 0, 1),
      end: new Date(year, 11, 31),
    };
  }

  // "2026-06" or "Jun 2026" / "June 2026"
  const mMatch = s.match(/^(\d{4})-(\d{2})$/);
  if (mMatch) {
    const year = parseInt(mMatch[1]);
    const month = parseInt(mMatch[2]) - 1;
    return {
      start: new Date(year, month, 1),
      end: new Date(year, month + 1, 0),
    };
  }

  const monthNames = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const mNameMatch = s.match(/^([A-Z]+)\s*(\d{4})$/);
  if (mNameMatch) {
    const mi = monthNames.findIndex(m => mNameMatch[1].startsWith(m));
    if (mi >= 0) {
      const year = parseInt(mNameMatch[2]);
      return {
        start: new Date(year, mi, 1),
        end: new Date(year, mi + 1, 0),
      };
    }
  }

  return null;
}

// Get color for milestone based on index
const MILESTONE_COLORS = [
  '#4A90D9', '#50C878', '#E6A23C', '#F56C6C', '#9B59B6',
  '#1ABC9C', '#E67E22', '#3498DB', '#E74C3C', '#2ECC71',
];

export default function Roadmap({ onBack, onEditTask, editMode, onAddMilestone }: RoadmapProps) {
  const [milestones, setMilestones] = useState<any[]>([]);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ task: any; x: number; y: number } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1.5);
  const containerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const ms = await window.api.getAllMilestones();
    setMilestones(ms);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Parse milestones into renderable blocks with date ranges
  const blocks = useMemo(() => {
    return milestones.map((m, i) => {
      let range = parseFuzzyTime(m.fuzzy_time);
      // Fallback: if no fuzzy time, use due_date or created_at
      if (!range) {
        const d = m.due_date ? new Date(m.due_date) : new Date(m.created_at);
        range = { start: d, end: addDays(d, 30) };
      }
      return {
        ...m,
        range,
        color: MILESTONE_COLORS[i % MILESTONE_COLORS.length],
      };
    });
  }, [milestones]);

  // Compute timeline range
  const { minDate, maxDate, totalDays } = useMemo(() => {
    if (blocks.length === 0) {
      const now = new Date();
      return { minDate: now, maxDate: addDays(now, 365), totalDays: 365 };
    }
    let earliest = blocks[0].range.start;
    let latest = blocks[0].range.end;
    for (const b of blocks) {
      if (b.range.start < earliest) earliest = b.range.start;
      if (b.range.end > latest) latest = b.range.end;
    }
    // Add padding
    earliest = addDays(earliest, -30);
    latest = addDays(latest, 60);
    return {
      minDate: earliest,
      maxDate: latest,
      totalDays: Math.max(differenceInDays(latest, earliest), 90),
    };
  }, [blocks]);

  const dayWidth = zoomLevel;
  const totalWidth = totalDays * dayWidth;
  const LINE_HEIGHT = 2;
  const ROW_HEIGHT = 24;

  // Assign rows so overlapping blocks don't collide
  const rowAssignments = useMemo(() => {
    const assignments: number[] = [];
    const rowEnds: Date[] = [];
    for (const b of blocks) {
      let row = -1;
      for (let r = 0; r < rowEnds.length; r++) {
        if (b.range.start >= rowEnds[r]) {
          row = r;
          break;
        }
      }
      if (row === -1) {
        row = rowEnds.length;
        rowEnds.push(b.range.end);
      } else {
        rowEnds[row] = b.range.end;
      }
      assignments.push(row);
    }
    return assignments;
  }, [blocks]);

  const numRows = Math.max(1, Math.max(...rowAssignments) + 1);

  // Build dependency arrows
  const arrows = useMemo(() => {
    const result: { from: any; to: any; fromBlock: any; toBlock: any }[] = [];
    for (const b of blocks) {
      if (b.parent_task_id) {
        const parent = blocks.find(p => p.id === b.parent_task_id);
        if (parent) {
          result.push({ from: parent, to: b, fromBlock: parent, toBlock: b });
        }
      }
    }
    return result;
  }, [blocks]);

  // Month labels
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

  // Today line
  const today = new Date();
  const todayOffset = differenceInDays(today, minDate) * dayWidth;

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setZoomLevel(prev => Math.max(0.3, Math.min(5, prev + (e.deltaY < 0 ? 0.2 : -0.2))));
  };

  const handleBarMouseEnter = (task: any, e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      setTooltip({
        task,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top - 40,
      });
    }
  };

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
        <span className="text-white/60 text-xs font-medium">Milestone Roadmap</span>
        <div className="flex items-center gap-1">
          {onAddMilestone && (
            <button onClick={onAddMilestone}
              className="text-white/40 hover:text-white/70 text-[10px] transition-colors mr-2">
              + Add
            </button>
          )}
          <button onClick={() => setZoomLevel(prev => Math.max(0.3, prev - 0.2))}
            className="text-white/30 hover:text-white/60 text-xs px-1">-</button>
          <span className="text-white/25 text-[10px]">{zoomLevel.toFixed(1)}x</span>
          <button onClick={() => setZoomLevel(prev => Math.min(5, prev + 0.2))}
            className="text-white/30 hover:text-white/60 text-xs px-1">+</button>
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="text-center mt-8">
          <p className="text-white/20 text-xs">No milestones yet.</p>
          {onAddMilestone && (
            <button onClick={onAddMilestone}
              className="mt-2 text-white/30 hover:text-white/60 text-xs transition-colors">
              + Add your first milestone
            </button>
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          onWheel={handleWheel}
          className="overflow-x-auto overflow-y-visible relative"
        >
          <div className="relative" style={{ width: totalWidth, minWidth: '100%' }}>
            {/* Month labels */}
            <div className="h-5 relative mb-1">
              {monthLabels.map((m, i) => (
                <span key={i} className="absolute text-[9px] text-white/30 font-medium whitespace-nowrap"
                  style={{ left: m.x }}>
                  {m.label}
                </span>
              ))}
            </div>

            {/* Timeline area */}
            <div className="relative" style={{
              height: numRows * ROW_HEIGHT + 10,
              background: 'rgba(255,255,255,0.015)',
              borderRadius: 6,
            }}>
              {/* Today line */}
              {todayOffset >= 0 && todayOffset <= totalWidth && (
                <div className="absolute top-0 bottom-0 w-px z-10"
                  style={{ left: todayOffset, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                  <span className="absolute -top-4 left-1 text-[8px] text-white/30">Today</span>
                </div>
              )}

              {/* SVG arrows for dependencies */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none z-20"
                style={{ overflow: 'visible' }}>
                {arrows.map((arrow, i) => {
                  const fromIdx = blocks.indexOf(arrow.from);
                  const toIdx = blocks.indexOf(arrow.to);
                  const fromRow = rowAssignments[fromIdx];
                  const toRow = rowAssignments[toIdx];

                  const fromX = differenceInDays(arrow.from.range.end, minDate) * dayWidth;
                  const fromY = fromRow * ROW_HEIGHT + 5;
                  const toX = differenceInDays(arrow.to.range.start, minDate) * dayWidth;
                  const toY = toRow * ROW_HEIGHT + 5;

                  const midX = (fromX + toX) / 2;

                  return (
                    <g key={i}>
                      <path
                        d={`M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`}
                        fill="none"
                        stroke="rgba(255,255,255,0.25)"
                        strokeWidth={1.5}
                        strokeDasharray="4 3"
                      />
                      {/* Arrowhead */}
                      <polygon
                        points={`${toX},${toY} ${toX - 6},${toY - 3} ${toX - 6},${toY + 3}`}
                        fill="rgba(255,255,255,0.35)"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Milestone markers — thin lines with text below */}
              {blocks.map((b, i) => {
                const x = differenceInDays(b.range.start, minDate) * dayWidth;
                const width = Math.max(dayWidth * 5, differenceInDays(b.range.end, b.range.start) * dayWidth);
                const row = rowAssignments[i];
                const top = row * ROW_HEIGHT + 4;
                const isHighlighted = highlightedId === b.id;
                const isCompleted = !!b.completed_at;

                return (
                  <div
                    key={b.id}
                    className="absolute cursor-pointer group"
                    style={{
                      left: Math.max(0, x),
                      top,
                      opacity: isCompleted ? 0.35 : 1,
                    }}
                    onClick={() => onEditTask(b)}
                    onMouseEnter={(e) => handleBarMouseEnter(b, e)}
                    onMouseLeave={() => setTooltip(null)}
                  >
                    {/* Diamond marker at start — highlights with group hover */}
                    <div className="absolute -left-[3px] -top-[2px] w-[6px] h-[6px] rotate-45
                                    group-hover:brightness-150 transition-all"
                      style={{
                        backgroundColor: b.color,
                        boxShadow: isHighlighted ? `0 0 8px ${b.color}` : 'none',
                      }} />
                    {/* Thin line for duration — highlights with group hover */}
                    <div className="group-hover:brightness-150 transition-all"
                      style={{
                        width,
                        height: LINE_HEIGHT,
                        backgroundColor: b.color,
                        borderRadius: 1,
                      }} />
                    {/* Title below — highlights with group hover */}
                    <div className="text-[10px] text-white/55 group-hover:text-white/75
                                    truncate mt-[2px] leading-tight transition-colors"
                      style={{ maxWidth: Math.max(width, 70) }}>
                      {b.title}
                      {b.fuzzy_time && (
                        <span className="text-white/30 ml-1">{b.fuzzy_time}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tooltip */}
            {tooltip && (
              <div
                className="absolute z-50 bg-black/90 rounded-md px-2.5 py-1.5 shadow-lg pointer-events-none max-w-[220px]"
                style={{ left: tooltip.x, top: tooltip.y }}
              >
                <p className="text-[10px] text-white/90 font-medium mb-0.5">{tooltip.task.title}</p>
                {tooltip.task.fuzzy_time && (
                  <p className="text-[9px] text-white/50">Time: {tooltip.task.fuzzy_time}</p>
                )}
                {tooltip.task.description && (
                  <p className="text-[9px] text-white/40 mt-0.5">{tooltip.task.description}</p>
                )}
                {tooltip.task.due_date && (
                  <p className="text-[9px] text-white/40">Due: {tooltip.task.due_date}</p>
                )}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap gap-2">
            {blocks.map((b, i) => (
              <div key={b.id} className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: b.color }} />
                <span className="text-[9px] text-white/40 truncate max-w-[80px]">{b.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
