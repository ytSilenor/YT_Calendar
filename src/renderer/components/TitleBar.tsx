import React from 'react';
import { motion } from 'framer-motion';

interface TitleBarProps {
  editMode: boolean;
  onToggleEdit: () => void;
  onOpenProjects?: () => void;
  onOpenRoadmap?: () => void;
  onOpenSettings?: () => void;
  onOpenTracker?: () => void;
  showProjectsButton?: boolean;
  showEditButton?: boolean;
  showRoadmapButton?: boolean;
  showTrackerButton?: boolean;
}

export default function TitleBar({
  editMode, onToggleEdit, onOpenProjects, onOpenRoadmap, onOpenSettings,
  onOpenTracker, showProjectsButton, showEditButton, showRoadmapButton, showTrackerButton,
}: TitleBarProps) {
  return (
    <div
      className={`flex items-center justify-between px-4 py-2 select-none ${
        editMode ? 'cursor-move' : 'cursor-default'
      }`}
      // Only draggable in edit mode
      style={{ WebkitAppRegion: editMode ? 'drag' : 'no-drag' } as any}
    >
      <div className="flex items-center gap-2">
        <span className="text-white/60 text-xs font-medium tracking-wide uppercase">
          Calendar
        </span>
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="text-white/20 hover:text-white/50 text-[11px] transition-colors"
            style={{ WebkitAppRegion: 'no-drag' } as any}
            title="Settings"
          >
            &#9881;
          </button>
        )}
      </div>
      <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as any}>
        {showTrackerButton && onOpenTracker && (
          <button
            onClick={onOpenTracker}
            className="text-white/30 hover:text-white/60 text-[10px] transition-colors"
          >
            Tracker
          </button>
        )}
        {showRoadmapButton && onOpenRoadmap && (
          <button
            onClick={onOpenRoadmap}
            className="text-white/30 hover:text-white/60 text-[10px] transition-colors"
          >
            Roadmap
          </button>
        )}
        {showProjectsButton && onOpenProjects && (
          <button
            onClick={onOpenProjects}
            className="text-white/30 hover:text-white/60 text-[10px] transition-colors"
          >
            Projects
          </button>
        )}
        {showEditButton && (
          <motion.button
            whileHover={{ opacity: 1 }}
            onClick={onToggleEdit}
            className={`text-xs px-2 py-0.5 rounded transition-colors ${
              editMode
                ? 'bg-white/20 text-white'
                : 'text-white/40 hover:text-white/70'
            }`}
          >
            {editMode ? 'Done' : 'Edit'}
          </motion.button>
        )}
      </div>
    </div>
  );
}
