import { useState, useCallback } from 'react';
import {
  FolderOpen,
  BookOpen,
  Target,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  RefreshCw,
  Brain,
  Send,
  Flame,
  Clock,
  AlertTriangle,
  X,
  Coffee,
} from 'lucide-react';
import { MOCK_SCHEDULE } from '../App';

const API_BASE = 'http://localhost:5000/api';

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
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

  const removeBlock = (idx) => {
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
            <div className="empty-state"><p>No blocks in this draft.</p></div>
          ) : (
            <div className="timeline-container">
              {blocks.map((block, idx) =>
                block.type === 'break' ? (
                  <div key={block._id || idx} className="break-block animate-slide-up">
                    <Coffee size={14} className="break-icon" />
                    <span className="break-label">{block.label || 'Break'}</span>
                    <span className="break-time">{formatTime12(block.startTime)} — {formatTime12(block.endTime)}</span>
                    <button className="btn-icon danger" onClick={() => removeBlock(idx)}><Trash2 size={14} /></button>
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
                    <button className="btn-icon danger" onClick={() => removeBlock(idx)}><Trash2 size={14} /></button>
                  </div>
                )
              )}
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

/* ====== ManagementPage ====== */
export default function ManagementPage({ subjects, tasks, onRefresh, serverOnline }) {
  /* Subject form */
  const [subjName, setSubjName] = useState('');
  const [subjColor, setSubjColor] = useState('#3b82f6');
  const [subjDifficulty, setSubjDifficulty] = useState(3);
  const [subjLoading, setSubjLoading] = useState(false);

  /* Task form */
  const [taskSubject, setTaskSubject] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskMinutes, setTaskMinutes] = useState(60);
  const [taskPriority, setTaskPriority] = useState(3);
  const [taskDeadline, setTaskDeadline] = useState('');
  const [taskLoading, setTaskLoading] = useState(false);

  /* AI section */
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiDate, setAiDate] = useState(todayStr());
  const [aiLoading, setAiLoading] = useState(false);
  const [draftModal, setDraftModal] = useState(null);

  /* Toast */
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* Add Subject */
  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!subjName.trim()) return;

    if (!serverOnline) {
      showToast('Cannot add subjects in sandbox mode', 'error');
      return;
    }

    setSubjLoading(true);
    try {
      const res = await fetch(`${API_BASE}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: subjName.trim(), color: subjColor, difficulty: subjDifficulty }),
      });
      if (res.ok) {
        setSubjName('');
        setSubjColor('#3b82f6');
        setSubjDifficulty(3);
        onRefresh();
        showToast('Subject added!');
      } else {
        showToast('Failed to add subject', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setSubjLoading(false);
  };

  /* Delete Subject */
  const handleDeleteSubject = async (id) => {
    if (!serverOnline) {
      showToast('Cannot delete in sandbox mode', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/subjects/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onRefresh();
        showToast('Subject deleted');
      }
    } catch {
      showToast('Network error', 'error');
    }
  };

  /* Add Task */
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskSubject) return;

    if (!serverOnline) {
      showToast('Cannot add tasks in sandbox mode', 'error');
      return;
    }

    setTaskLoading(true);
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: taskSubject,
          title: taskTitle.trim(),
          description: taskDesc.trim(),
          estimatedMinutes: taskMinutes,
          priority: taskPriority,
          deadline: taskDeadline || undefined,
        }),
      });
      if (res.ok) {
        setTaskTitle('');
        setTaskDesc('');
        setTaskMinutes(60);
        setTaskPriority(3);
        setTaskDeadline('');
        onRefresh();
        showToast('Task added!');
      } else {
        showToast('Failed to add task', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setTaskLoading(false);
  };

  /* Delete Task */
  const handleDeleteTask = async (id) => {
    if (!serverOnline) {
      showToast('Cannot delete in sandbox mode', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onRefresh();
        showToast('Task deleted');
      }
    } catch {
      showToast('Network error', 'error');
    }
  };

  /* Toggle Task Completion */
  const handleToggleTask = async (task) => {
    if (!serverOnline) {
      showToast('Cannot update in sandbox mode', 'error');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/tasks/${task._id}/complete`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !task.completed }),
      });
      if (res.ok) onRefresh();
    } catch {
      showToast('Network error', 'error');
    }
  };

  /* AI Generate */
  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    if (!serverOnline) {
      setDraftModal(MOCK_SCHEDULE);
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch(`${API_BASE}/ai/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, targetDate: aiDate }),
      });
      if (res.ok) {
        const data = await res.json();
        setDraftModal(data);
      } else {
        showToast('AI generation failed', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    }
    setAiLoading(false);
  };

  const handleFinalize = () => {
    setDraftModal(null);
    setAiPrompt('');
    onRefresh();
    showToast('Schedule finalized!');
  };

  /* Helper: get subject name */
  const getSubjectName = (subjectId) => {
    const s = subjects.find((sub) => sub._id === subjectId);
    return s ? s.name : 'Unknown';
  };

  const getSubjectColor = (subjectId) => {
    const s = subjects.find((sub) => sub._id === subjectId);
    return s ? s.color : '#3b82f6';
  };

  /* Render difficulty stars */
  const renderStars = (diff) => {
    return (
      <div className="difficulty-stars">
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`star ${i <= diff ? 'filled' : 'empty'}`}>★</span>
        ))}
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="main-header">
        <div className="main-header-left">
          <h2>Management</h2>
          <p>Manage your subjects, tasks, and AI generation</p>
        </div>
        <div className="main-header-right">
          <button className="btn-secondary" onClick={onRefresh}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
      </div>

      <div className="two-column section-gap">
        {/* ===== Left Column: Subjects ===== */}
        <div className="glass-panel">
          <div className="glass-panel-header">
            <h3><BookOpen size={18} /> Subjects ({subjects.length})</h3>
          </div>

          {subjects.length > 0 ? (
            <div className="item-list">
              {subjects.map((subj) => (
                <div key={subj._id} className="item-row animate-slide-up">
                  <div className="color-dot" style={{ backgroundColor: subj.color }} />
                  <div className="item-info">
                    <div className="item-title">{subj.name}</div>
                    <div className="item-meta">{renderStars(subj.difficulty)}</div>
                  </div>
                  <button className="btn-icon danger" onClick={() => handleDeleteSubject(subj._id)} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-lg)' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No subjects yet.</p>
            </div>
          )}

          <form onSubmit={handleAddSubject}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Add Subject
            </div>
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Subject name"
                value={subjName}
                onChange={(e) => setSubjName(e.target.value)}
                required
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Color</label>
                <div className="color-picker-wrap">
                  <input
                    type="color"
                    value={subjColor}
                    onChange={(e) => setSubjColor(e.target.value)}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{subjColor}</span>
                </div>
              </div>
              <div className="form-group">
                <label>Difficulty</label>
                <div className="range-slider">
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={subjDifficulty}
                    onChange={(e) => setSubjDifficulty(Number(e.target.value))}
                  />
                  <span className="range-value">{subjDifficulty}</span>
                </div>
              </div>
            </div>
            <button type="submit" className="btn-primary" disabled={subjLoading || !subjName.trim()}>
              {subjLoading ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Plus size={16} />}
              Add Subject
            </button>
          </form>
        </div>

        {/* ===== Right Column: Tasks ===== */}
        <div className="glass-panel">
          <div className="glass-panel-header">
            <h3><Target size={18} /> Tasks ({tasks.length})</h3>
          </div>

          {tasks.length > 0 ? (
            <div className="item-list">
              {tasks.map((task) => (
                <div key={task._id} className="item-row animate-slide-up">
                  <button
                    className={`timeline-block-check ${task.completed ? 'checked' : ''}`}
                    onClick={() => handleToggleTask(task)}
                    style={{ padding: '2px' }}
                  >
                    {task.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>
                  <div className="item-info">
                    <div className="item-title" style={{ textDecoration: task.completed ? 'line-through' : 'none', opacity: task.completed ? 0.5 : 1 }}>
                      {task.title}
                    </div>
                    <div className="item-meta">
                      <span
                        className="badge-colored"
                        style={{
                          backgroundColor: `${getSubjectColor(task.subject)}18`,
                          color: getSubjectColor(task.subject),
                          fontSize: '0.65rem',
                        }}
                      >
                        {getSubjectName(task.subject)}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Flame size={10} /> P{task.priority}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Clock size={10} /> {task.estimatedMinutes}m
                      </span>
                      {task.deadline && (
                        <span>{new Date(task.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      )}
                    </div>
                  </div>
                  <button className="btn-icon danger" onClick={() => handleDeleteTask(task._id)} title="Delete">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-lg)' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No tasks yet.</p>
            </div>
          )}

          <form onSubmit={handleAddTask}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Add Task
            </div>
            <div className="form-group">
              <label>Subject</label>
              <select
                className="form-select"
                value={taskSubject}
                onChange={(e) => setTaskSubject(e.target.value)}
                required
              >
                <option value="">Select subject...</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <input
                type="text"
                className="form-input"
                placeholder="Task title"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <textarea
                className="form-textarea"
                placeholder="Description (optional)"
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                rows={2}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Duration (min)</label>
                <input
                  type="number"
                  className="form-input"
                  value={taskMinutes}
                  onChange={(e) => setTaskMinutes(Number(e.target.value))}
                  min={5}
                  max={480}
                />
              </div>
              <div className="form-group">
                <label>Priority</label>
                <div className="range-slider">
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(Number(e.target.value))}
                  />
                  <span className="range-value">{taskPriority}</span>
                </div>
              </div>
            </div>
            <div className="form-group">
              <label>Deadline</label>
              <input
                type="date"
                className="form-input"
                value={taskDeadline}
                onChange={(e) => setTaskDeadline(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={taskLoading || !taskTitle.trim() || !taskSubject}>
              {taskLoading ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Plus size={16} />}
              Add Task
            </button>
          </form>
        </div>
      </div>

      {/* ===== AI Input Section ===== */}
      <div className="glass-panel full-width">
        <div className="glass-panel-header">
          <h3><Brain size={18} /> AI Schedule Generator</h3>
        </div>
        <div className="form-group">
          <textarea
            className="form-textarea"
            placeholder="Describe your study goal... e.g., 'I need to prepare for my calculus exam on Friday and finish my database project'"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            rows={3}
          />
        </div>
        <div className="form-row" style={{ alignItems: 'flex-end' }}>
          <div className="form-group">
            <label>Target Date</label>
            <input
              type="date"
              className="form-input"
              value={aiDate}
              onChange={(e) => setAiDate(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ flex: 0 }}>
            <button
              className="btn-primary"
              onClick={handleAIGenerate}
              disabled={aiLoading || !aiPrompt.trim()}
              style={{ whiteSpace: 'nowrap' }}
            >
              {aiLoading ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={16} />}
              Generate with AI
            </button>
          </div>
        </div>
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
