import { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  Clock,
  Key,
  Save,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Calendar,
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

const DEFAULT_ROUTINE = {};
DAYS_OF_WEEK.forEach((day) => {
  DEFAULT_ROUTINE[day] = { timeWindows: [{ start: '09:00', end: '17:00' }], numberOfBreaks: 3 };
});

export default function PreferencesPage({ serverOnline }) {
  const [routine, setRoutine] = useState(DEFAULT_ROUTINE);
  const [routineLoading, setRoutineLoading] = useState(false);
  const [routineSaving, setRoutineSaving] = useState(false);

  /* Override */
  const [overrideDate, setOverrideDate] = useState(todayStr());
  const [overrideWindows, setOverrideWindows] = useState([{ start: '09:00', end: '17:00' }]);
  const [overrideBreaks, setOverrideBreaks] = useState(3);
  const [overrideSaving, setOverrideSaving] = useState(false);

  /* API Key */
  const [apiKey, setApiKey] = useState('');
  const [keySaving, setKeySaving] = useState(false);

  /* Toast */
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* Fetch preferences */
  const fetchPreferences = useCallback(async () => {
    if (!serverOnline) return;
    setRoutineLoading(true);
    try {
      const res = await fetch(`${API_BASE}/preferences`);
      if (res.ok) {
        const data = await res.json();
        if (data.generalRoutine) {
          const merged = { ...DEFAULT_ROUTINE };
          for (const day of DAYS_OF_WEEK) {
            if (data.generalRoutine[day]) {
              merged[day] = {
                timeWindows: data.generalRoutine[day].timeWindows || [{ start: '09:00', end: '17:00' }],
                numberOfBreaks: data.generalRoutine[day].numberOfBreaks ?? 3,
              };
            }
          }
          setRoutine(merged);
        }
      }
    } catch {
      /* keep defaults */
    }
    setRoutineLoading(false);
  }, [serverOnline]);

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  /* Routine: update window */
  const updateWindow = (day, idx, field, value) => {
    setRoutine((prev) => {
      const dayData = { ...prev[day] };
      const windows = [...dayData.timeWindows];
      windows[idx] = { ...windows[idx], [field]: value };
      return { ...prev, [day]: { ...dayData, timeWindows: windows } };
    });
  };

  /* Routine: add window */
  const addWindow = (day) => {
    setRoutine((prev) => {
      const dayData = { ...prev[day] };
      const windows = [...dayData.timeWindows, { start: '09:00', end: '17:00' }];
      return { ...prev, [day]: { ...dayData, timeWindows: windows } };
    });
  };

  /* Routine: remove window */
  const removeWindow = (day, idx) => {
    setRoutine((prev) => {
      const dayData = { ...prev[day] };
      const windows = dayData.timeWindows.filter((_, i) => i !== idx);
      return { ...prev, [day]: { ...dayData, timeWindows: windows.length > 0 ? windows : [{ start: '09:00', end: '17:00' }] } };
    });
  };

  /* Routine: update breaks */
  const updateBreaks = (day, value) => {
    setRoutine((prev) => {
      const dayData = { ...prev[day] };
      return { ...prev, [day]: { ...dayData, numberOfBreaks: Number(value) } };
    });
  };

  /* Save Routine */
  const handleSaveRoutine = async () => {
    if (!serverOnline) {
      showToast('Cannot save in sandbox mode', 'error');
      return;
    }
    setRoutineSaving(true);
    try {
      const res = await fetch(`${API_BASE}/preferences/routine`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generalRoutine: routine }),
      });
      if (res.ok) {
        showToast('Routine saved!');
      } else {
        showToast('Failed to save routine', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setRoutineSaving(false);
  };

  /* Override: update window */
  const updateOverrideWindow = (idx, field, value) => {
    setOverrideWindows((prev) => {
      const windows = [...prev];
      windows[idx] = { ...windows[idx], [field]: value };
      return windows;
    });
  };

  /* Override: add window */
  const addOverrideWindow = () => {
    setOverrideWindows((prev) => [...prev, { start: '09:00', end: '17:00' }]);
  };

  /* Override: remove window */
  const removeOverrideWindow = (idx) => {
    setOverrideWindows((prev) => {
      const windows = prev.filter((_, i) => i !== idx);
      return windows.length > 0 ? windows : [{ start: '09:00', end: '17:00' }];
    });
  };

  /* Save Override */
  const handleSaveOverride = async () => {
    if (!serverOnline) {
      showToast('Cannot save in sandbox mode', 'error');
      return;
    }
    setOverrideSaving(true);
    try {
      const res = await fetch(`${API_BASE}/preferences/override`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: overrideDate,
          timeWindows: overrideWindows,
          numberOfBreaks: overrideBreaks,
        }),
      });
      if (res.ok) {
        showToast('Override applied!');
      } else {
        showToast('Failed to apply override', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setOverrideSaving(false);
  };

  /* Save API Key */
  const handleSaveKey = async () => {
    if (!serverOnline) {
      showToast('Cannot save in sandbox mode', 'error');
      return;
    }
    if (!apiKey.trim()) return;
    setKeySaving(true);
    try {
      const res = await fetch(`${API_BASE}/preferences/apikey`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geminiApiKey: apiKey.trim() }),
      });
      if (res.ok) {
        showToast('API key saved!');
        setApiKey('');
      } else {
        showToast('Failed to save key', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setKeySaving(false);
  };

  return (
    <div className="animate-fade-in">
      <div className="main-header">
        <div className="main-header-left">
          <h2>Preferences</h2>
          <p>Configure your study routine, overrides, and API settings</p>
        </div>
      </div>

      {/* ===== General Routine ===== */}
      <div className="glass-panel section-gap">
        <div className="glass-panel-header">
          <h3><Clock size={18} /> General Routine</h3>
          <button
            className="btn-primary"
            onClick={handleSaveRoutine}
            disabled={routineSaving}
          >
            {routineSaving ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
            Save Routine
          </button>
        </div>

        {routineLoading ? (
          <div className="loading-spinner">
            <RefreshCw size={24} />
          </div>
        ) : (
          <div>
            {DAYS_OF_WEEK.map((day) => {
              const dayData = routine[day] || { timeWindows: [], numberOfBreaks: 3 };
              return (
                <div key={day} className="day-routine-row animate-slide-up">
                  <div className="day-label">{day}</div>
                  <div className="windows-list">
                    {dayData.timeWindows.map((w, idx) => (
                      <div key={idx} className="window-row">
                        <input
                          type="time"
                          value={w.start}
                          onChange={(e) => updateWindow(day, idx, 'start', e.target.value)}
                        />
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>to</span>
                        <input
                          type="time"
                          value={w.end}
                          onChange={(e) => updateWindow(day, idx, 'end', e.target.value)}
                        />
                        <button className="btn-icon danger" onClick={() => removeWindow(day, idx)} title="Remove window">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      className="btn-icon"
                      onClick={() => addWindow(day)}
                      title="Add window"
                      style={{ width: 'auto', padding: '2px 8px', fontSize: '0.72rem', color: 'var(--accent-blue-light)' }}
                    >
                      <Plus size={14} /> Add
                    </button>
                  </div>
                  <div className="breaks-input">
                    <label>Breaks:</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={dayData.numberOfBreaks}
                      onChange={(e) => updateBreaks(day, e.target.value)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===== Current Override ===== */}
      <div className="glass-panel section-gap">
        <div className="glass-panel-header">
          <h3><Calendar size={18} /> Schedule Override</h3>
          <button
            className="btn-primary"
            onClick={handleSaveOverride}
            disabled={overrideSaving}
          >
            {overrideSaving ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
            Apply Override
          </button>
        </div>

        <div className="form-group">
          <label>Date</label>
          <input
            type="date"
            className="form-input"
            value={overrideDate}
            onChange={(e) => setOverrideDate(e.target.value)}
            style={{ maxWidth: 220 }}
          />
        </div>

        <div style={{ marginBottom: 'var(--space-md)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Time Windows
          </div>
          {overrideWindows.map((w, idx) => (
            <div key={idx} className="window-row" style={{ marginBottom: 'var(--space-sm)' }}>
              <input
                type="time"
                value={w.start}
                onChange={(e) => updateOverrideWindow(idx, 'start', e.target.value)}
              />
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>to</span>
              <input
                type="time"
                value={w.end}
                onChange={(e) => updateOverrideWindow(idx, 'end', e.target.value)}
              />
              <button className="btn-icon danger" onClick={() => removeOverrideWindow(idx)} title="Remove">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            className="btn-icon"
            onClick={addOverrideWindow}
            style={{ width: 'auto', padding: '2px 8px', fontSize: '0.72rem', color: 'var(--accent-blue-light)' }}
          >
            <Plus size={14} /> Add Window
          </button>
        </div>

        <div className="form-group" style={{ maxWidth: 200 }}>
          <label>Number of Breaks</label>
          <input
            type="number"
            className="form-input"
            min={0}
            max={10}
            value={overrideBreaks}
            onChange={(e) => setOverrideBreaks(Number(e.target.value))}
          />
        </div>
      </div>

      {/* ===== API Key ===== */}
      <div className="glass-panel">
        <div className="glass-panel-header">
          <h3><Key size={18} /> API Key</h3>
        </div>

        <div className="form-group">
          <label>Gemini API Key</label>
          <input
            type="password"
            className="form-input"
            placeholder="Enter your Gemini API key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            style={{ maxWidth: 420 }}
          />
        </div>

        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 'var(--space-md)' }}>
          Your API key is stored securely and used only for AI task generation.
        </p>

        <button
          className="btn-primary"
          onClick={handleSaveKey}
          disabled={keySaving || !apiKey.trim()}
        >
          {keySaving ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={16} />}
          Save Key
        </button>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
