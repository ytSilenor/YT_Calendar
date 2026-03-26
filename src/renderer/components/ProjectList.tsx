import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ProjectListProps {
  onSelectProject: (id: string) => void;
  onBack: () => void;
}

export default function ProjectList({ onSelectProject, onBack }: ProjectListProps) {
  const [projects, setProjects] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const loadProjects = () => {
    window.api.getProjects().then(setProjects);
  };

  useEffect(() => { loadProjects(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await window.api.createProject({ name: newName.trim(), description: newDesc.trim() || null });
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
    loadProjects();
  };

  const handleDelete = async (id: string) => {
    await window.api.deleteProject(id);
    loadProjects();
  };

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
        <span className="text-white/60 text-xs font-medium">Projects</span>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-white/40 hover:text-white/70 text-xs transition-colors"
        >
          + New
        </button>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-3 overflow-hidden"
          >
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Project name"
              autoFocus
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2
                         text-white text-sm placeholder-white/20 mb-2
                         focus:outline-none focus:border-white/20 transition-colors"
            />
            <input
              type="text"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              placeholder="Description (optional)"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                         text-white text-xs placeholder-white/20 mb-2
                         focus:outline-none focus:border-white/20 transition-colors"
            />
            <button
              onClick={handleCreate}
              disabled={!newName.trim()}
              className="w-full bg-white/10 hover:bg-white/15 text-white text-xs py-1.5 rounded-lg
                         transition-colors disabled:opacity-30"
            >
              Create Project
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Project list */}
      {projects.length === 0 && !showCreate ? (
        <p className="text-white/20 text-xs text-center mt-8">No projects yet</p>
      ) : (
        <div className="space-y-1">
          {projects.map(project => (
            <div
              key={project.id}
              onClick={() => onSelectProject(project.id)}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg
                         hover:bg-white/5 cursor-pointer transition-colors group"
            >
              <div className="min-w-0">
                <div className="text-white/85 text-xs truncate">{project.name}</div>
                {project.description && (
                  <div className="text-white/30 text-[10px] truncate">{project.description}</div>
                )}
              </div>
              <button
                onClick={e => { e.stopPropagation(); handleDelete(project.id); }}
                className="text-white/0 group-hover:text-white/20 hover:!text-red-400/60
                           text-[10px] transition-colors ml-2 flex-shrink-0"
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
