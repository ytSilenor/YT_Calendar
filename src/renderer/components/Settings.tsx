import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

interface SettingsProps {
  onBack: () => void;
  onSettingsChanged: () => void;
}

// Desaturated, muted accent colors that work well on dark UI
const ACCENT_COLORS = [
  { label: 'Rose', value: '#b45a5a' },
  { label: 'Coral', value: '#b57656' },
  { label: 'Amber', value: '#a8924a' },
  { label: 'Sage', value: '#6a9a6a' },
  { label: 'Teal', value: '#5a9a9a' },
  { label: 'Sky', value: '#5a7ab0' },
  { label: 'Lavender', value: '#8a6aaa' },
  { label: 'Mauve', value: '#a06a8a' },
];

const ARCHIVE_OPTIONS = [
  { label: '6 months', value: '6' },
  { label: '12 months', value: '12' },
  { label: 'Forever', value: 'forever' },
];

export default function Settings({ onBack, onSettingsChanged }: SettingsProps) {
  const [accentColor, setAccentColor] = useState('#DC2626');
  const [bgOpacity, setBgOpacity] = useState(0.42);
  const [archiveRetention, setArchiveRetention] = useState('12');
  const [autoStart, setAutoStart] = useState(false);
  const [backupCount, setBackupCount] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    const [accent, opacity, retention, autoStartVal, bkCount] = await Promise.all([
      window.api.getSetting('accent_color'),
      window.api.getSetting('bg_opacity'),
      window.api.getSetting('archive_retention'),
      window.api.getAutoStart(),
      window.api.getBackupCount(),
    ]);
    if (accent) setAccentColor(accent);
    if (opacity) setBgOpacity(parseFloat(opacity));
    if (retention) setArchiveRetention(retention);
    setAutoStart(autoStartVal);
    setBackupCount(bkCount);
  }, []);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const handleAccentChange = async (color: string) => {
    setAccentColor(color);
    await window.api.setSetting('accent_color', color);
    document.documentElement.style.setProperty('--accent-color', color);
    onSettingsChanged();
  };

  const handleOpacityChange = async (val: number) => {
    setBgOpacity(val);
    await window.api.setSetting('bg_opacity', val.toString());
    document.documentElement.style.setProperty('--bg-opacity', val.toString());
    onSettingsChanged();
  };

  const handleArchiveRetention = async (val: string) => {
    setArchiveRetention(val);
    await window.api.setSetting('archive_retention', val);
  };

  const handleAutoStartToggle = async () => {
    const next = !autoStart;
    setAutoStart(next);
    await window.api.setAutoStart(next);
  };

  const handleExport = async () => {
    const result = await window.api.exportData();
    if (result.success) {
      showToast('Data exported successfully');
    }
  };

  const handleImport = async () => {
    const result = await window.api.importData(null, 'merge');
    if (result.success) {
      showToast('Data imported successfully');
      onSettingsChanged();
    }
  };

  const handleResetAll = async () => {
    await window.api.resetAllData();
    setShowResetConfirm(false);
    showToast('All data has been reset');
    onSettingsChanged();
  };

  const handleManualBackup = async () => {
    const result = await window.api.createManualBackup();
    setBackupCount(result.backupCount);
    showToast(result.created ? 'Backup created' : 'Backup already exists for today');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 overflow-y-auto px-4 py-3"
    >
      {/* Toast */}
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="fixed top-2 left-1/2 -translate-x-1/2 z-50
                     bg-white/15 backdrop-blur-md text-white text-[11px] px-3 py-1.5 rounded-lg shadow-lg"
        >
          {toast}
        </motion.div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="text-white/40 hover:text-white/70 text-xs transition-colors">
          &larr; Back
        </button>
        <span className="text-white/60 text-xs font-medium">Settings</span>
        <div className="w-10" />
      </div>

      <div className="space-y-4">
        {/* Accent Color */}
        <Section title="Accent Color">
          <div className="flex flex-wrap gap-2">
            {ACCENT_COLORS.map(c => (
              <button
                key={c.value}
                onClick={() => handleAccentChange(c.value)}
                className="w-6 h-6 rounded-full transition-transform hover:scale-110 relative"
                style={{
                  backgroundColor: c.value,
                  boxShadow: accentColor === c.value ? `0 0 0 2px rgba(255,255,255,0.6)` : 'none',
                }}
                title={c.label}
              />
            ))}
          </div>
        </Section>

        {/* Background Opacity */}
        <Section title="Background Opacity">
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0.2}
              max={0.9}
              step={0.05}
              value={bgOpacity}
              onChange={e => handleOpacityChange(parseFloat(e.target.value))}
              className="flex-1 h-1 appearance-none rounded-full bg-white/10 accent-white"
            />
            <span className="text-white/40 text-[10px] w-8 text-right">
              {Math.round(bgOpacity * 100)}%
            </span>
          </div>
        </Section>

        {/* Archive Retention */}
        <Section title="Archive Retention">
          <div className="flex gap-1">
            {ARCHIVE_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => handleArchiveRetention(opt.value)}
                className={`text-[10px] px-2 py-1 rounded-md transition-colors ${
                  archiveRetention === opt.value
                    ? 'bg-white/15 text-white'
                    : 'text-white/30 hover:text-white/50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </Section>

        {/* Auto-start */}
        <Section title="Auto-start on Boot">
          <button
            onClick={handleAutoStartToggle}
            className={`relative w-9 h-5 rounded-full transition-colors ${
              autoStart ? 'bg-green-500/60' : 'bg-white/10'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                autoStart ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </Section>

        {/* Backup */}
        <Section title="Auto-Backup">
          <div className="flex items-center justify-between">
            <span className="text-white/40 text-[10px]">
              {backupCount} backup{backupCount !== 1 ? 's' : ''} stored (max 7)
            </span>
            <button
              onClick={handleManualBackup}
              className="text-white/30 hover:text-white/60 text-[10px] transition-colors"
            >
              Backup Now
            </button>
          </div>
        </Section>

        {/* Multi-monitor */}
        <Section title="Multi-monitor">
          <p className="text-white/25 text-[10px]">Coming soon</p>
        </Section>

        {/* Export / Import */}
        <Section title="Data Management">
          <div className="flex gap-2">
            <button
              onClick={handleExport}
              className="flex-1 bg-white/5 hover:bg-white/10 text-white/60 text-[10px] py-1.5 rounded-md transition-colors"
            >
              Export Data
            </button>
            <button
              onClick={handleImport}
              className="flex-1 bg-white/5 hover:bg-white/10 text-white/60 text-[10px] py-1.5 rounded-md transition-colors"
            >
              Import Data
            </button>
          </div>
        </Section>

        {/* Reset */}
        <Section title="Danger Zone">
          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="bg-red-500/10 hover:bg-red-500/20 text-red-400/60 hover:text-red-400
                         text-[10px] px-3 py-1.5 rounded-md transition-colors"
            >
              Reset All Data
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-red-400/70 text-[10px]">
                This will permanently delete all tasks, projects, and settings. Are you sure?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleResetAll}
                  className="flex-1 bg-red-500/30 hover:bg-red-500/50 text-white text-[10px] py-1.5 rounded-md transition-colors"
                >
                  Yes, Reset Everything
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white/60 text-[10px] py-1.5 rounded-md transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </Section>

        <div className="h-4" />
      </div>
    </motion.div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-white/30 text-[10px] mb-1.5 uppercase tracking-wider">
        {title}
      </label>
      {children}
    </div>
  );
}
