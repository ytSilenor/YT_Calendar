import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

type TrackerView = 'list' | 'create' | 'detail' | 'log-event';

interface TrackerProps {
  onBack: () => void;
}

export default function Tracker({ onBack }: TrackerProps) {
  const [trackerView, setTrackerView] = useState<TrackerView>('list');
  const [trackers, setTrackers] = useState<any[]>([]);
  const [selectedTracker, setSelectedTracker] = useState<any | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [stats, setStats] = useState<any | null>(null);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'cycle' | 'consumption'>('cycle');
  const [newDescription, setNewDescription] = useState('');
  const [newReminderDays, setNewReminderDays] = useState(3);

  // Log event form state
  const [eventType, setEventType] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventNotes, setEventNotes] = useState('');
  const [eventBrand, setEventBrand] = useState('');
  const [eventQuantity, setEventQuantity] = useState('');

  const loadTrackers = async () => {
    const data = await window.api.getTrackers();
    // For each tracker, load a quick stat summary
    const withStats = await Promise.all(data.map(async (t: any) => {
      const s = await window.api.getTrackerStats(t.id);
      return { ...t, stats: s };
    }));
    setTrackers(withStats);
  };

  const loadTrackerDetail = async (tracker: any) => {
    const [evts, st] = await Promise.all([
      window.api.getTrackerEvents(tracker.id),
      window.api.getTrackerStats(tracker.id),
    ]);
    setEvents(evts);
    setStats(st);
  };

  useEffect(() => { loadTrackers(); }, []);

  const handleSelectTracker = async (tracker: any) => {
    setSelectedTracker(tracker);
    await loadTrackerDetail(tracker);
    setTrackerView('detail');
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    await window.api.createTracker({
      name: newName.trim(),
      type: newType,
      description: newDescription.trim() || null,
      reminder_days_before: newType === 'cycle' ? newReminderDays : null,
    });
    setNewName('');
    setNewType('cycle');
    setNewDescription('');
    setNewReminderDays(3);
    setTrackerView('list');
    loadTrackers();
  };

  const handleDelete = async (id: string) => {
    await window.api.deleteTracker(id);
    loadTrackers();
  };

  const handleLogEvent = async () => {
    if (!eventType || !eventDate || !selectedTracker) return;
    await window.api.createTrackerEvent({
      tracker_id: selectedTracker.id,
      event_type: eventType,
      event_date: eventDate,
      notes: eventNotes.trim() || null,
      brand: eventBrand.trim() || null,
      quantity: eventQuantity.trim() || null,
    });
    setEventType('');
    setEventDate('');
    setEventNotes('');
    setEventBrand('');
    setEventQuantity('');
    await loadTrackerDetail(selectedTracker);
    setTrackerView('detail');
  };

  const handleDeleteEvent = async (eventId: string) => {
    await window.api.deleteTrackerEvent(eventId);
    if (selectedTracker) await loadTrackerDetail(selectedTracker);
  };

  const openLogEvent = () => {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setEventDate(dateStr);
    setEventType(selectedTracker?.type === 'cycle' ? 'start' : 'opened');
    setEventNotes('');
    setEventBrand('');
    setEventQuantity('');
    setTrackerView('log-event');
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr + 'T00:00:00'), 'MMM d, yyyy');
    } catch {
      return dateStr;
    }
  };

  const getEventTypes = () => {
    if (!selectedTracker) return [];
    return selectedTracker.type === 'cycle'
      ? ['start', 'end']
      : ['opened', 'finished'];
  };

  // --- Render ---

  if (trackerView === 'create') {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 overflow-y-auto px-4 py-3"
      >
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setTrackerView('list')} className="text-white/40 hover:text-white/70 text-xs transition-colors">
            &larr; Back
          </button>
          <span className="text-white/60 text-xs font-medium">New Tracker</span>
          <div className="w-10" />
        </div>

        <input
          type="text"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          placeholder="Tracker name"
          autoFocus
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2
                     text-white text-sm placeholder-white/20 mb-3
                     focus:outline-none focus:border-white/20 transition-colors"
        />

        <div className="mb-3">
          <label className="text-white/40 text-[10px] block mb-1.5">Type</label>
          <div className="flex gap-2">
            <button
              onClick={() => setNewType('cycle')}
              className={`flex-1 text-xs py-1.5 rounded-lg transition-colors ${
                newType === 'cycle' ? 'bg-white/15 text-white' : 'bg-white/5 text-white/40 hover:text-white/60'
              }`}
            >
              Cycle
            </button>
            <button
              onClick={() => setNewType('consumption')}
              className={`flex-1 text-xs py-1.5 rounded-lg transition-colors ${
                newType === 'consumption' ? 'bg-white/15 text-white' : 'bg-white/5 text-white/40 hover:text-white/60'
              }`}
            >
              Consumption
            </button>
          </div>
        </div>

        <input
          type="text"
          value={newDescription}
          onChange={e => setNewDescription(e.target.value)}
          placeholder="Description (optional)"
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                     text-white text-xs placeholder-white/20 mb-3
                     focus:outline-none focus:border-white/20 transition-colors"
        />

        {newType === 'cycle' && (
          <div className="mb-3">
            <label className="text-white/40 text-[10px] block mb-1.5">Reminder days before</label>
            <input
              type="number"
              value={newReminderDays}
              onChange={e => setNewReminderDays(parseInt(e.target.value) || 0)}
              min={0}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                         text-white text-xs placeholder-white/20
                         focus:outline-none focus:border-white/20 transition-colors"
            />
          </div>
        )}

        <button
          onClick={handleCreate}
          disabled={!newName.trim()}
          className="w-full bg-white/10 hover:bg-white/15 text-white text-xs py-2 rounded-lg
                     transition-colors disabled:opacity-30 mt-2"
        >
          Create Tracker
        </button>
      </motion.div>
    );
  }

  if (trackerView === 'log-event' && selectedTracker) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 overflow-y-auto px-4 py-3"
      >
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setTrackerView('detail')} className="text-white/40 hover:text-white/70 text-xs transition-colors">
            &larr; Back
          </button>
          <span className="text-white/60 text-xs font-medium">Log Event</span>
          <div className="w-10" />
        </div>

        <div className="mb-3">
          <label className="text-white/40 text-[10px] block mb-1.5">Event Type</label>
          <div className="flex gap-2">
            {getEventTypes().map(t => (
              <button
                key={t}
                onClick={() => setEventType(t)}
                className={`flex-1 text-xs py-1.5 rounded-lg transition-colors capitalize ${
                  eventType === t ? 'bg-white/15 text-white' : 'bg-white/5 text-white/40 hover:text-white/60'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <label className="text-white/40 text-[10px] block mb-1.5">Date</label>
          <input
            type="date"
            value={eventDate}
            onChange={e => setEventDate(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                       text-white text-xs
                       focus:outline-none focus:border-white/20 transition-colors
                       [color-scheme:dark]"
          />
        </div>

        <input
          type="text"
          value={eventNotes}
          onChange={e => setEventNotes(e.target.value)}
          placeholder="Notes (optional)"
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                     text-white text-xs placeholder-white/20 mb-3
                     focus:outline-none focus:border-white/20 transition-colors"
        />

        {selectedTracker.type === 'consumption' && (
          <>
            <input
              type="text"
              value={eventBrand}
              onChange={e => setEventBrand(e.target.value)}
              placeholder="Brand (optional)"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                         text-white text-xs placeholder-white/20 mb-3
                         focus:outline-none focus:border-white/20 transition-colors"
            />
            <input
              type="text"
              value={eventQuantity}
              onChange={e => setEventQuantity(e.target.value)}
              placeholder="Quantity (optional, e.g. 500ml)"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5
                         text-white text-xs placeholder-white/20 mb-3
                         focus:outline-none focus:border-white/20 transition-colors"
            />
          </>
        )}

        <button
          onClick={handleLogEvent}
          disabled={!eventType || !eventDate}
          className="w-full bg-white/10 hover:bg-white/15 text-white text-xs py-2 rounded-lg
                     transition-colors disabled:opacity-30 mt-2"
        >
          Log Event
        </button>
      </motion.div>
    );
  }

  if (trackerView === 'detail' && selectedTracker) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1 overflow-y-auto px-4 py-3"
      >
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => { setSelectedTracker(null); setTrackerView('list'); loadTrackers(); }}
            className="text-white/40 hover:text-white/70 text-xs transition-colors">
            &larr; Back
          </button>
          <span className="text-white/60 text-xs font-medium truncate mx-2">{selectedTracker.name}</span>
          <button onClick={openLogEvent}
            className="text-white/40 hover:text-white/70 text-xs transition-colors flex-shrink-0">
            + Log Event
          </button>
        </div>

        {/* Stats card */}
        {stats && (
          <div className="bg-white/5 rounded-lg px-3 py-2.5 mb-3">
            <div className="text-white/40 text-[10px] uppercase tracking-wide mb-1.5">Statistics</div>
            {selectedTracker.type === 'cycle' ? (
              <div className="space-y-1">
                <div className="text-white/70 text-xs">
                  Average cycle: {stats.averageCycleDays != null ? `${stats.averageCycleDays} days` : '--'}
                </div>
                <div className="text-white/70 text-xs">
                  Last start: {stats.lastStartDate ? formatDate(stats.lastStartDate) : '--'}
                </div>
                <div className="text-white/70 text-xs">
                  Predicted next: {stats.predictedNextDate ? formatDate(stats.predictedNextDate) : '--'}
                </div>
                <div className="text-white/70 text-xs">
                  Total cycles: {stats.totalCycles}
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="text-white/70 text-xs">
                  Average duration: {stats.averageDurationDays != null ? `${stats.averageDurationDays} days` : '--'}
                </div>
                <div className="text-white/70 text-xs">
                  Current item: {stats.currentItemDays != null ? `${stats.currentItemDays} days old` : '--'}
                </div>
                <div className="text-white/70 text-xs">
                  Total items: {stats.totalItems}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Event history */}
        <div className="text-white/40 text-[10px] uppercase tracking-wide mb-2">Event History</div>
        {events.length === 0 ? (
          <p className="text-white/20 text-xs text-center mt-4">No events logged yet</p>
        ) : (
          <div className="space-y-1">
            {events.map(evt => (
              <div key={evt.id} className="flex items-start justify-between px-2.5 py-2 rounded-lg hover:bg-white/5 transition-colors group">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium uppercase ${
                      evt.event_type === 'start' || evt.event_type === 'opened'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-orange-500/20 text-orange-400'
                    }`}>
                      {evt.event_type}
                    </span>
                    <span className="text-white/50 text-[10px]">{formatDate(evt.event_date)}</span>
                  </div>
                  {evt.notes && <div className="text-white/30 text-[10px] mt-0.5 truncate">{evt.notes}</div>}
                  {selectedTracker.type === 'consumption' && (evt.brand || evt.quantity) && (
                    <div className="text-white/25 text-[10px] mt-0.5">
                      {[evt.brand, evt.quantity].filter(Boolean).join(' - ')}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteEvent(evt.id)}
                  className="text-white/0 group-hover:text-white/20 hover:!text-red-400/60
                             text-[10px] transition-colors ml-2 flex-shrink-0 mt-0.5"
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

  // Default: list view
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
        <span className="text-white/60 text-xs font-medium">Life Tracker</span>
        <button
          onClick={() => setTrackerView('create')}
          className="text-white/40 hover:text-white/70 text-xs transition-colors"
        >
          + New
        </button>
      </div>

      {trackers.length === 0 ? (
        <p className="text-white/20 text-xs text-center mt-8">No trackers yet</p>
      ) : (
        <div className="space-y-1">
          {trackers.map(tracker => (
            <div
              key={tracker.id}
              onClick={() => handleSelectTracker(tracker)}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg
                         hover:bg-white/5 cursor-pointer transition-colors group"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-white/85 text-xs truncate">{tracker.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                    tracker.type === 'cycle'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'bg-purple-500/20 text-purple-400'
                  }`}>
                    {tracker.type}
                  </span>
                </div>
                <div className="text-white/30 text-[10px] mt-0.5">
                  {tracker.type === 'cycle'
                    ? (tracker.stats?.averageCycleDays != null
                        ? `Avg: ${tracker.stats.averageCycleDays} days`
                        : tracker.stats?.lastStartDate
                          ? `Last: ${formatDate(tracker.stats.lastStartDate)}`
                          : 'No data yet')
                    : (tracker.stats?.averageDurationDays != null
                        ? `Avg: ${tracker.stats.averageDurationDays} days`
                        : tracker.stats?.lastOpenedDate
                          ? `Last: ${formatDate(tracker.stats.lastOpenedDate)}`
                          : 'No data yet')
                  }
                </div>
              </div>
              <button
                onClick={e => { e.stopPropagation(); handleDelete(tracker.id); }}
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
