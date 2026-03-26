import React from 'react';
import { motion } from 'framer-motion';

interface MilestoneDetailProps {
  milestone: any;
  onBack: () => void;
  onEdit: () => void;
}

// Render inline formatting: **bold**
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, j) => {
    const boldMatch = part.match(/^\*\*(.+)\*\*$/);
    if (boldMatch) {
      return <strong key={j} className="font-semibold text-white/90">{boldMatch[1]}</strong>;
    }
    return <span key={j}>{part}</span>;
  });
}

function renderNotes(text: string): React.ReactNode {
  if (!text) return null;
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();

    // Quote: "> text"
    const quoteMatch = trimmed.match(/^>\s+(.+)/);
    if (quoteMatch) {
      return (
        <div key={i} className="border-l-2 border-white/20 pl-2 ml-1 my-0.5 text-white/50 italic leading-relaxed">
          {renderInline(quoteMatch[1])}
        </div>
      );
    }

    // Numbered list: "1. text"
    const numMatch = trimmed.match(/^(\d+)\.\s+(.+)/);
    if (numMatch) {
      return (
        <div key={i} className="flex gap-2 ml-1 leading-relaxed">
          <span className="text-white/30 flex-shrink-0 w-4 text-right">{numMatch[1]}.</span>
          <span>{renderInline(numMatch[2])}</span>
        </div>
      );
    }

    // Bullet: "- text" or "* text" or "· text"
    const bulletMatch = trimmed.match(/^[-*·]\s+(.+)/);
    if (bulletMatch) {
      return (
        <div key={i} className="flex gap-2 ml-1 leading-relaxed">
          <span className="text-white/30 flex-shrink-0">&bull;</span>
          <span>{renderInline(bulletMatch[1])}</span>
        </div>
      );
    }

    if (!trimmed) return <div key={i} className="h-2" />;
    return <div key={i} className="leading-relaxed">{renderInline(trimmed)}</div>;
  });
}

export default function MilestoneDetail({ milestone, onBack, onEdit }: MilestoneDetailProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-4 py-3"
    >
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="text-white/40 hover:text-white/70 text-xs transition-colors">
          &larr; Back
        </button>
        <span className="text-white/60 text-xs font-medium">Milestone</span>
        <button onClick={onEdit} className="text-white/40 hover:text-white/70 text-xs transition-colors">
          Edit
        </button>
      </div>

      <h2 className="text-white/90 text-sm font-semibold mb-3 leading-tight">
        {milestone.title}
      </h2>

      {/* Description */}
      {milestone.description && (
        <p className="text-white/50 text-xs mb-3 leading-relaxed">
          {milestone.description}
        </p>
      )}

      {/* Meta */}
      <div className="space-y-1.5 mb-4">
        {milestone.fuzzy_time && (
          <div className="flex items-center gap-2">
            <span className="text-white/25 text-[10px] uppercase w-16">Time</span>
            <span className="text-white/60 text-xs">{milestone.fuzzy_time}</span>
          </div>
        )}
        {milestone.completed_at && (
          <div className="flex items-center gap-2">
            <span className="text-white/25 text-[10px] uppercase w-16">Done</span>
            <span className="text-white/60 text-xs">{new Date(milestone.completed_at).toLocaleDateString()}</span>
          </div>
        )}
        {milestone.priority_override && (
          <div className="flex items-center gap-2">
            <span className="text-white/25 text-[10px] uppercase w-16">Priority</span>
            <span className="text-white/60 text-xs capitalize">{milestone.priority_override}</span>
          </div>
        )}
      </div>

      {/* Notes */}
      {milestone.notes ? (
        <div>
          <span className="text-white/25 text-[10px] uppercase tracking-wider block mb-1.5">Notes</span>
          <div className="text-white/70 text-xs bg-white/[0.03] rounded-lg px-3 py-2.5">
            {renderNotes(milestone.notes)}
          </div>
        </div>
      ) : (
        !milestone.description && <p className="text-white/15 text-xs mt-4">No details</p>
      )}
    </motion.div>
  );
}
