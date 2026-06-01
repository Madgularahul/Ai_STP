import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Clock,
  Target,
  BookOpen,
  RefreshCw,
  Brain,
  Zap,
  Play,
  CheckCircle2,
  Circle,
  Coffee,
  AlertTriangle,
  X,
  Send,
  Trash2,
} from 'lucide-react';
import { MOCK_SCHEDULE } from '../App';

const API_BASE = 'http://localhost:5000/api';

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function formatDateNice(d) {
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function formatTime12(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

/* ====== DraftReviewModal ====== */
function DraftReviewModal({ draft, onClose, onFinalize, serverOnline }) {
  const [blocks, setBlocks] = useState(draft?.blocks || []);
  const [loading, setLoading] = useState(false);

  const warnings = draft?.warnings || [];

  const toggleBlock = (idx) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFinalize = async () => {
    if (!serverOnline) {
      onFinalize(blocks);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/ai/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: todayStr(), blocks, warnings }),
      });
      if (res.ok) {
        onFinalize(blocks);
      } else {
        alert('Failed to finalize schedule');
      }
    } catch {
      alert('Network error while finalizing');
    }
    setLoading(false);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3><Brain size={20} style={{ color: 'var(--accent-purple)', marginRight: 8 }} /> Draft Schedule Review</h3>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>

        {warnings.length > 0 && (
          <div className="warning-banner">
            <AlertTriangle size={18} />
            <div className="warning-text">
              {warnings.map((w, i) => <div key={i}>{w}</div>)}
            </div>
          </div>
        )}

        <div style={{ maxHeight: '50vh', overflowY: 'auto' }}>
          {blocks.length === 0 ? (
            <div className="empty-state">
              <p>No blocks in this draft.</p>
            </div>
          ) : (
            <div className="timeline-container">
              {blocks.map((block, idx) => (
                block.type === 'break' ? (
                  <div key={block._id || idx} className="break-block animate-slide-up">
                    <Coffee size={14} className="break-icon" />
                    <span className="break-label">{block.label || 'Break'}</span>
                    <span className="break-time">{formatTime12(block.startTime)} — {formatTime12(block.endTime)}</span>
                    <button className="btn-icon danger" onClick={() => toggleBlock(idx)} title="Remove">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : (
                  <div key={block._id || idx} className="timeline-block animate-slide-up">
                    <div className="timeline-time">{formatTime12(block.startTime)}<br />{formatTime12(block.endTime)}</div>
                    <div className="timeline-block-content">
                      <div className="timeline-block-title">{block.label || block.title || 'Study Block'}</div>
                      <div className="timeline-block-meta">
                        {block.subject && <span className="badge blue">{block.subjectName || block.subject}</span>}
                      </div>
                    </div>
                    <button className="btn-icon danger" onClick={() => toggleBlock(idx)} title="Remove">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              ))}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleFinalize} disabled={loading || blocks.length === 0}>
            {loading ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <CheckCircle2 size={16} />}
            Approve & Finalize
          </button>
        </div>
      </div>
    </div>
  );
}

/* ====== DashboardPage ====== */
export default function DashboardPage({ subjects, tasks, serverOnline, onRefresh }) {
  const [clock, setClock] = useState(new Date());
  const [schedule, setSchedule] = useState(null);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [draftModal, setDraftModal] = useState(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [showPromptInput, setShowPromptInput] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState(null);
  const promptRef = useRef(null);

  /* Clock tick */
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /* Fetch today's schedule */
  const fetchSchedule = useCallback(async () => {
    setScheduleLoading(true);
    if (!serverOnline) {
      setSchedule(MOCK_SCHEDULE);
      setScheduleLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/schedule/${todayStr()}`);
      if (res.ok) {
        const data = await res.json();
        setSchedule(data);
      } else {
        setSchedule(null);
      }
    } catch {
      setSchedule(null);
    }
    setScheduleLoading(false);
  }, [serverOnline]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  /* Show toast */
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* Toggle block completion */
  const toggleBlock = async (blockId) => {
    if (!schedule) return;
    const block = schedule.blocks?.find((b) => b._id === blockId);
    if (!block) return;

    const newCompleted = !block.completed;

    // Optimistic update
    setSchedule((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b._id === blockId ? { ...b, completed: newCompleted } : b)),
    }));

    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/schedule/${todayStr()}/blocks/${blockId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: newCompleted }),
        });
      } catch {
        // Revert on failure
        setSchedule((prev) => ({
          ...prev,
          blocks: prev.blocks.map((b) => (b._id === blockId ? { ...b, completed: !newCompleted } : b)),
        }));
      }
    }
  };

  /* Generate from tasks */
  const handleGenerateFromTasks = async () => {
    if (!serverOnline) {
      setDraftModal(MOCK_SCHEDULE);
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch(`${API_BASE}/ai/generate-from-tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: todayStr() }),
      });
      if (res.ok) {
        const data = await res.json();
        setDraftModal(data);
      } else {
        showToast('Failed to generate schedule', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setGenerating(false);
  };

  /* AI Generate with prompt */
  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    if (!serverOnline) {
      setDraftModal(MOCK_SCHEDULE);
      setShowPromptInput(false);
      setAiPrompt('');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch(`${API_BASE}/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, targetDate: todayStr() }),
      });
      if (res.ok) {
        const data = await res.json();
        setDraftModal(data);
        setShowPromptInput(false);
        setAiPrompt('');
      } else {
        showToast('AI generation failed', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setGenerating(false);
  };

  /* On finalize */
  const handleFinalize = () => {
    setDraftModal(null);
    fetchSchedule();
    onRefresh();
    showToast('Schedule finalized!');
  };

  /* Focus prompt input */
  useEffect(() => {
    if (showPromptInput && promptRef.current) {
      promptRef.current.focus();
    }
  }, [showPromptInput]);

  /* Helper: find subject color */
  const getSubjectColor = (subjectId) => {
    const s = subjects.find((sub) => sub._id === subjectId);
    return s ? s.color : 'var(--accent-blue)';
  };

  const getSubjectName = (subjectId) => {
    const s = subjects.find((sub) => sub._id === subjectId);
    return s ? s.name : 'Unknown';
  };

  const todayTasks = tasks.filter((t) => !t.completed);
  const blocks = schedule?.blocks || [];
  const scheduleWarnings = schedule?.warnings || [];

  const clockStr = clock.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="main-header">
        <div className="main-header-left">
          <h2>Dashboard</h2>
          <p>{formatDateNice(new Date())}</p>
        </div>
        <div className="main-header-right">
          <div className="header-clock">{clockStr}</div>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-cards section-gap">
        <div className="stat-card animate-slide-up">
          <div className="stat-card-icon blue">
            <Target size={20} />
          </div>
          <div>
            <div className="stat-card-value">{todayTasks.length}</div>
            <div className="stat-card-label">Tasks Remaining</div>
          </div>
        </div>
        <div className="stat-card animate-slide-up">
          <div className="stat-card-icon green">
            <BookOpen size={20} />
          </div>
          <div>
            <div className="stat-card-value">{subjects.length}</div>
            <div className="stat-card-label">Active Subjects</div>
          </div>
        </div>
        <div className="stat-card animate-slide-up">
          <div className="stat-card-icon purple">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="stat-card-value">{blocks.filter((b) => b.completed && b.type === 'study').length}/{blocks.filter((b) => b.type === 'study').length}</div>
            <div className="stat-card-label">Blocks Done</div>
          </div>
        </div>
        <div className="stat-card animate-slide-up">
          <div className="stat-card-icon amber">
            <Clock size={20} />
          </div>
          <div>
            <div className="stat-card-value">
              {blocks
                .filter((b) => b.type === 'study' && !b.completed)
                .reduce((sum, b) => {
                  const [sh, sm] = (b.startTime || '0:0').split(':').map(Number);
                  const [eh, em] = (b.endTime || '0:0').split(':').map(Number);
                  return sum + (eh * 60 + em) - (sh * 60 + sm);
                }, 0)}m
            </div>
            <div className="stat-card-label">Study Left</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="glass-panel section-gap">
        <div className="glass-panel-header">
          <h3><Zap size={18} /> Quick Actions</h3>
          <button className="btn-icon" onClick={() => { fetchSchedule(); onRefresh(); }} title="Refresh">
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="quick-actions">
          <button className="btn-primary" onClick={handleGenerateFromTasks} disabled={generating}>
            {generating ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Play size={16} />}
            Generate from Tasks
          </button>
          <button className="btn-secondary" onClick={() => setShowPromptInput(!showPromptInput)}>
            <Brain size={16} />
            AI Generate
          </button>
        </div>
        {showPromptInput && (
          <div className="inline-prompt animate-slide-up" style={{ marginTop: 'var(--space-md)' }}>
            <div className="form-group">
              <input
                ref={promptRef}
                type="text"
                className="form-input"
                placeholder="Describe your study goal for today..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAIGenerate()}
              />
            </div>
            <button className="btn-primary" onClick={handleAIGenerate} disabled={generating || !aiPrompt.trim()}>
              <Send size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Today's Timeline */}
      <div className="glass-panel">
        <div className="glass-panel-header">
          <h3><Clock size={18} /> Today&apos;s Schedule</h3>
        </div>

        {scheduleWarnings.length > 0 && (
          <div className="warning-banner">
            <AlertTriangle size={18} />
            <div className="warning-text">
              {scheduleWarnings.map((w, i) => <div key={i}>{w}</div>)}
            </div>
          </div>
        )}

        {scheduleLoading ? (
          <div className="loading-spinner">
            <RefreshCw size={24} />
          </div>
        ) : blocks.length === 0 ? (
          <div className="empty-state">
            <Clock size={48} className="empty-state-icon" />
            <h4>No schedule yet</h4>
            <p>Generate a schedule from your tasks or use AI to create one.</p>
            <button className="btn-primary" onClick={handleGenerateFromTasks} disabled={generating}>
              <Play size={16} /> Generate Schedule
            </button>
          </div>
        ) : (
          <div className="timeline-container">
            {blocks.map((block, idx) =>
              block.type === 'break' ? (
                <div key={block._id || idx} className="break-block animate-slide-up">
                  <Coffee size={14} className="break-icon" />
                  <span className="break-label">{block.label || 'Break'}</span>
                  <span className="break-time">{formatTime12(block.startTime)} — {formatTime12(block.endTime)}</span>
                </div>
              ) : (
                <div
                  key={block._id || idx}
                  className={`timeline-block animate-slide-up ${block.completed ? 'completed' : ''}`}
                  style={{ borderLeftColor: getSubjectColor(block.subject) }}
                >
                  <div className="timeline-time">
                    {formatTime12(block.startTime)}<br />{formatTime12(block.endTime)}
                  </div>
                  <div className="timeline-block-content">
                    <div className="timeline-block-title">{block.label || 'Study Block'}</div>
                    <div className="timeline-block-meta">
                      <span
                        className="badge-colored"
                        style={{
                          backgroundColor: `${getSubjectColor(block.subject)}18`,
                          color: getSubjectColor(block.subject),
                        }}
                      >
                        {getSubjectName(block.subject)}
                      </span>
                    </div>
                  </div>
                  <button
                    className={`timeline-block-check ${block.completed ? 'checked' : ''}`}
                    onClick={() => toggleBlock(block._id)}
                    title={block.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {block.completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                  </button>
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Draft Modal */}
      {draftModal && (
        <DraftReviewModal
          draft={draftModal}
          onClose={() => setDraftModal(null)}
          onFinalize={handleFinalize}
          serverOnline={serverOnline}
        />
      )}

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
