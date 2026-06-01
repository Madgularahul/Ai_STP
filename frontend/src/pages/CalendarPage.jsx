import { useState, useEffect, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Coffee,
  CheckCircle2,
  Circle,
  RefreshCw,
} from 'lucide-react';
import { MOCK_SCHEDULE } from '../App';

const API_BASE = 'http://localhost:5000/api';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function dateStr(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatTime12(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function getCalendarDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells = [];

  // Previous month trailing days
  for (let i = firstDay - 1; i >= 0; i--) {
    cells.push({
      day: prevMonthDays - i,
      month: month - 1,
      year: month === 0 ? year - 1 : year,
      otherMonth: true,
    });
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, month, year, otherMonth: false });
  }

  // Next month leading days
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    cells.push({
      day: d,
      month: month + 1,
      year: month === 11 ? year + 1 : year,
      otherMonth: true,
    });
  }

  return cells;
}

export default function CalendarPage({ subjects, tasks, serverOnline }) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDate, setSelectedDate] = useState(null);
  const [daySchedule, setDaySchedule] = useState(null);
  const [dayLoading, setDayLoading] = useState(false);
  const [scheduledDates, setScheduledDates] = useState(new Set());

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  /* Check which days have schedules (check all days in view — simplified) */
  useEffect(() => {
    if (!serverOnline) {
      // In sandbox mode, mark today as having a schedule
      const todayKey = dateStr(today.getFullYear(), today.getMonth(), today.getDate());
      setScheduledDates(new Set([todayKey]));
      return;
    }

    // For real mode, we'd ideally have a batch endpoint. For now, mark none — the user will click to check.
    setScheduledDates(new Set());
  }, [currentMonth, currentYear, serverOnline]);

  /* Fetch schedule for selected date */
  const fetchDaySchedule = useCallback(async (ds) => {
    setDayLoading(true);
    if (!serverOnline) {
      const todayKey = dateStr(today.getFullYear(), today.getMonth(), today.getDate());
      if (ds === todayKey) {
        setDaySchedule(MOCK_SCHEDULE);
      } else {
        setDaySchedule(null);
      }
      setDayLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/schedule/${ds}`);
      if (res.ok) {
        const data = await res.json();
        setDaySchedule(data);
      } else {
        setDaySchedule(null);
      }
    } catch {
      setDaySchedule(null);
    }
    setDayLoading(false);
  }, [serverOnline]);

  useEffect(() => {
    if (selectedDate) {
      fetchDaySchedule(selectedDate);
    }
  }, [selectedDate, fetchDaySchedule]);

  /* Toggle block completion */
  const toggleBlock = async (blockId) => {
    if (!daySchedule || !selectedDate) return;
    const block = daySchedule.blocks?.find((b) => b._id === blockId);
    if (!block) return;

    const newCompleted = !block.completed;
    setDaySchedule((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b._id === blockId ? { ...b, completed: newCompleted } : b)),
    }));

    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/schedule/${selectedDate}/blocks/${blockId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: newCompleted }),
        });
      } catch {
        setDaySchedule((prev) => ({
          ...prev,
          blocks: prev.blocks.map((b) => (b._id === blockId ? { ...b, completed: !newCompleted } : b)),
        }));
      }
    }
  };

  const getSubjectColor = (subjectId) => {
    const s = subjects.find((sub) => sub._id === subjectId);
    return s ? s.color : 'var(--accent-blue)';
  };

  const getSubjectName = (subjectId) => {
    const s = subjects.find((sub) => sub._id === subjectId);
    return s ? s.name : 'Unknown';
  };

  const cells = getCalendarDays(currentYear, currentMonth);
  const blocks = daySchedule?.blocks || [];

  const selectedDateObj = selectedDate ? (() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d);
  })() : null;

  return (
    <div className="animate-fade-in">
      <div className="main-header">
        <div className="main-header-left">
          <h2>Calendar</h2>
          <p>View and manage your study schedules</p>
        </div>
      </div>

      <div className="two-column" style={{ gridTemplateColumns: '1.2fr 0.8fr' }}>
        {/* Calendar Grid */}
        <div className="glass-panel">
          <div className="calendar-header">
            <button className="btn-icon" onClick={prevMonth}>
              <ChevronLeft size={20} />
            </button>
            <h3>{MONTH_NAMES[currentMonth]} {currentYear}</h3>
            <button className="btn-icon" onClick={nextMonth}>
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="calendar-grid">
            {DAY_NAMES.map((d) => (
              <div key={d} className="calendar-day-header">{d}</div>
            ))}
            {cells.map((cell, idx) => {
              const cellDate = dateStr(cell.year, cell.month, cell.day);
              const cellDateObj = new Date(cell.year, cell.month, cell.day);
              const isToday = isSameDay(cellDateObj, today);
              const isSelected = cellDate === selectedDate;
              const hasSchedule = scheduledDates.has(cellDate);

              return (
                <div
                  key={idx}
                  className={`calendar-cell ${cell.otherMonth ? 'other-month' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
                  onClick={() => !cell.otherMonth && setSelectedDate(cellDate)}
                >
                  {cell.day}
                  {hasSchedule && !cell.otherMonth && <div className="schedule-dot" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Day Detail Panel */}
        <div className="glass-panel day-detail-panel" style={{ marginTop: 0 }}>
          <div className="glass-panel-header">
            <h3>
              <Calendar size={18} />
              {selectedDateObj
                ? selectedDateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                : 'Select a Date'
              }
            </h3>
          </div>

          {!selectedDate ? (
            <div className="empty-state">
              <Calendar size={48} className="empty-state-icon" />
              <h4>No date selected</h4>
              <p>Click a day on the calendar to view its schedule.</p>
            </div>
          ) : dayLoading ? (
            <div className="loading-spinner">
              <RefreshCw size={24} />
            </div>
          ) : blocks.length === 0 ? (
            <div className="empty-state">
              <Clock size={48} className="empty-state-icon" />
              <h4>No schedule</h4>
              <p>No schedule exists for this day.</p>
            </div>
          ) : (
            <div className="timeline-container" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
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
                      {block.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
