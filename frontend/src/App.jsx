import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Calendar, CheckSquare, BarChart2, Plus, 
  Trash2, RefreshCw, Flame, Award, Clock, AlertTriangle, 
  Settings, CheckCircle2, ChevronRight, User, Play, Sparkles
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell 
} from 'recharts';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [analytics, setAnalytics] = useState({
    completionRate: 0,
    completedTasks: 0,
    totalTasks: 0,
    workloadChartData: [],
    recommendationTip: "Plan your week using the scheduler to get personalized study tips."
  });

  const [preferences, setPreferences] = useState({
    dailyAvailableHours: 4,
    studyStartHour: 9,
    preferredStudyStyle: 'balanced'
  });

  // Modal / Form states
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [serverOnline, setServerOnline] = useState(true);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // New Subject Form
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState('#3b82f6');
  const [newSubDiff, setNewSubDiff] = useState(3);
  const [newSubTarget, setNewSubTarget] = useState(5);

  // New Task Form
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSub, setNewTaskSub] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');
  const [newTaskEst, setNewTaskEst] = useState(2);
  const [newTaskPriority, setNewTaskPriority] = useState('medium');
  const [newTaskDiff, setNewTaskDiff] = useState(3);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const healthRes = await fetch(`${API_BASE}/health`);
      if (!healthRes.ok) throw new Error('Offline');
      
      setServerOnline(true);

      const [subRes, taskRes, schedRes, polyRes, prefRes] = await Promise.all([
        fetch(`${API_BASE}/subjects`),
        fetch(`${API_BASE}/tasks`),
        fetch(`${API_BASE}/schedule`),
        fetch(`${API_BASE}/analytics`),
        fetch(`${API_BASE}/auth/profile`)
      ]);

      const subsData = await subRes.json();
      const tasksData = await taskRes.json();
      const schedData = await schedRes.json();
      const analyticsData = await polyRes.json();
      const profileData = await prefRes.json();

      setSubjects(subsData);
      setTasks(tasksData);
      setSchedule(schedData);
      setAnalytics(analyticsData);
      if (profileData && profileData.preferences) {
        setPreferences(profileData.preferences);
      }
    } catch (err) {
      console.warn('Server offline, loading mock database sandbox mode.', err);
      setServerOnline(false);
      loadMockSandbox();
    } finally {
      setLoading(false);
    }
  };

  const loadMockSandbox = () => {
    const mockSubs = [
      { _id: 's1', name: 'Advanced Mathematics', color: '#3b82f6', difficulty: 5, targetHoursPerWeek: 6 },
      { _id: 's2', name: 'Database Management', color: '#10b981', difficulty: 3, targetHoursPerWeek: 4 },
      { _id: 's3', name: 'AI & Neural Networks', color: '#8b5cf6', difficulty: 4, targetHoursPerWeek: 5 },
    ];
    const mockTasks = [
      { _id: 't1', subject: 's1', title: 'Calculus Assignment 3', description: 'Solve chapters 4-6 exercises', deadline: new Date(Date.now() + 86400000 * 2).toISOString(), estimatedHours: 3, actualHours: 0, completed: false, priority: 'high', difficulty: 5 },
      { _id: 't2', subject: 's3', title: 'Train CNN Model', description: 'Complete training and write results', deadline: new Date(Date.now() + 86400000 * 4).toISOString(), estimatedHours: 4, actualHours: 2, completed: false, priority: 'medium', difficulty: 4 },
      { _id: 't3', subject: 's2', title: 'SQL Lab Report', description: 'Database query optimizations', deadline: new Date(Date.now() + 86400000 * 6).toISOString(), estimatedHours: 2, actualHours: 2, completed: true, priority: 'low', difficulty: 2 },
    ];
    const mockSched = [
      { _id: 'sc1', task: 't1', subject: 's1', date: new Date().toISOString(), startHour: 9, duration: 1, completed: false },
      { _id: 'sc2', task: 't2', subject: 's3', date: new Date().toISOString(), startHour: 14, duration: 1, completed: false },
    ];
    setSubjects(mockSubs);
    setTasks(mockTasks);
    setSchedule(mockSched);
    setAnalytics({
      completionRate: 33,
      completedTasks: 1,
      totalTasks: 3,
      workloadChartData: [
        { name: 'Advanced Mathematics', hours: 3, color: '#3b82f6' },
        { name: 'Database Management', hours: 2, color: '#10b981' },
        { name: 'AI & Neural Networks', hours: 4, color: '#8b5cf6' }
      ],
      recommendationTip: "Mock sandbox mode active. Generate schedule to simulate priority planner!"
    });
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!newSubName.trim()) return;

    const payload = { name: newSubName, color: newSubColor, difficulty: Number(newSubDiff), targetHoursPerWeek: Number(newSubTarget) };

    if (serverOnline) {
      try {
        const res = await fetch(`${API_BASE}/subjects`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          fetchData();
          setShowSubjectModal(false);
          setNewSubName('');
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      const mockNew = { _id: Math.random().toString(), ...payload };
      setSubjects([...subjects, mockNew]);
      setShowSubjectModal(false);
      setNewSubName('');
    }
  };

  const handleDeleteSubject = async (id) => {
    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/subjects/${id}`, { method: 'DELETE' });
        fetchData();
      } catch (err) {
        console.error(err);
      }
    } else {
      setSubjects(subjects.filter(s => s._id !== id));
    }
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskSub) return;

    const payload = {
      title: newTaskTitle,
      subject: newTaskSub,
      description: newTaskDesc,
      deadline: newTaskDeadline || new Date(Date.now() + 86400000 * 3).toISOString(),
      estimatedHours: Number(newTaskEst),
      priority: newTaskPriority,
      difficulty: Number(newTaskDiff)
    };

    if (serverOnline) {
      try {
        const res = await fetch(`${API_BASE}/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          fetchData();
          setShowTaskModal(false);
          setNewTaskTitle('');
          setNewTaskDesc('');
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      const mockNew = { _id: Math.random().toString(), completed: false, actualHours: 0, ...payload };
      setTasks([...tasks, mockNew]);
      setShowTaskModal(false);
      setNewTaskTitle('');
      setNewTaskDesc('');
    }
  };

  const handleDeleteTask = async (id) => {
    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
        fetchData();
      } catch (err) {
        console.error(err);
      }
    } else {
      setTasks(tasks.filter(t => t._id !== id));
    }
  };

  const handleToggleTaskComplete = async (task) => {
    const updatedStatus = !task.completed;
    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/tasks/${task._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: updatedStatus })
        });
        fetchData();
      } catch (err) {
        console.error(err);
      }
    } else {
      setTasks(tasks.map(t => t._id === task._id ? { ...t, completed: updatedStatus } : t));
    }
  };

  const handleGenerateSchedule = async () => {
    setLoading(true);
    if (serverOnline) {
      try {
        const res = await fetch(`${API_BASE}/schedule/generate`, { method: 'POST' });
        if (res.ok) {
          fetchData();
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    } else {
      // Heuristic fallback simulator with spaced repetition
      const getMockTimeSlots = (totalHours) => {
        const times = [];
        let count = 0;
        while(count < totalHours) {
          if (count % 3 === 0) times.push(9 + Math.floor(count/3));
          else if (count % 3 === 1) times.push(14 + Math.floor(count/3));
          else times.push(19 + Math.floor(count/3));
          count++;
        }
        return times.sort((a,b) => a - b);
      };

      const availableSlots = getMockTimeSlots(preferences.dailyAvailableHours);
      
      const mockSched = [];
      const scheduledSubjectHours = {};
      const activeTasks = tasks.filter(t => !t.completed);
      let taskIdx = 0;

      for (let i = 0; i < preferences.dailyAvailableHours; i++) {
        const startHour = availableSlots[i] || (9 + i);
        if (taskIdx < activeTasks.length) {
          const t = activeTasks[taskIdx];
          mockSched.push({
            _id: `sc-${i}`,
            task: t._id,
            subject: t.subject,
            date: new Date().toISOString(),
            startHour,
            duration: 1,
            completed: false
          });
          scheduledSubjectHours[t.subject] = (scheduledSubjectHours[t.subject] || 0) + 1;
          taskIdx++;
        } else {
           let bestSubject = subjects[0];
           let highestDeficit = -Infinity;
           subjects.forEach(sub => {
             const deficit = (sub.targetHoursPerWeek || 0) - (scheduledSubjectHours[sub._id] || 0);
             if (deficit > highestDeficit) { highestDeficit = deficit; bestSubject = sub; }
           });
           if (bestSubject) {
             mockSched.push({
               _id: `sc-${i}`,
               task: undefined,
               subject: bestSubject._id,
               date: new Date().toISOString(),
               startHour,
               duration: 1,
               completed: false
             });
             scheduledSubjectHours[bestSubject._id] = (scheduledSubjectHours[bestSubject._id] || 0) + 1;
           }
        }
      }
      setSchedule(mockSched);
      setAnalytics(prev => ({
        ...prev,
        recommendationTip: "Schedule generated! Focus on Calculus to ensure assignment success."
      }));
      setLoading(false);
    }
  };

  const handleToggleSlotComplete = async (slot) => {
    const updatedStatus = !slot.completed;
    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/schedule/${slot._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: updatedStatus })
        });
        fetchData();
      } catch (err) {
        console.error(err);
      }
    } else {
      setSchedule(schedule.map(s => s._id === slot._id ? { ...s, completed: updatedStatus } : s));
      if (updatedStatus) {
        setTasks(tasks.map(t => {
          if (t._id === slot.task) {
            const actual = t.actualHours + 1;
            return { ...t, actualHours: actual, completed: actual >= t.estimatedHours };
          }
          return t;
        }));
      }
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    if (serverOnline) {
      try {
        await fetch(`${API_BASE}/auth/preferences`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(preferences)
        });
        fetchData();
        setShowSettingsModal(false);
      } catch (err) {
        console.error(err);
      }
    } else {
      setShowSettingsModal(false);
    }
  };

  const getSubjectInfo = (subData) => {
    if (typeof subData === 'object' && subData !== null && subData.name) return subData;
    const subId = typeof subData === 'object' && subData !== null ? subData._id : subData;
    return subjects.find(s => s._id === subId) || { name: 'General', color: '#6b7280' };
  };

  const getTaskInfo = (taskData) => {
    if (!taskData) return { title: 'General Subject Study', priority: 'medium' };
    if (typeof taskData === 'object' && taskData !== null && taskData.title) return taskData;
    const taskId = typeof taskData === 'object' && taskData !== null ? taskData._id : taskData;
    return tasks.find(t => t._id === taskId) || { title: 'General Subject Study', priority: 'medium' };
  };

  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);

  const renderExpandedCalendar = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // First day of the month
    const firstDay = new Date(currentYear, currentMonth, 1);
    const startingDayOfWeek = firstDay.getDay(); // 0 is Sunday
    
    // Days in month
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    const calendarCells = [];
    
    // Pad empty cells before the 1st
    for (let i = 0; i < startingDayOfWeek; i++) {
      calendarCells.push(<div key={`empty-${i}`} style={{ background: 'transparent', minHeight: 120 }}></div>);
    }
    
    // Fill days
    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(currentYear, currentMonth, day);
      const dateStr = cellDate.toDateString();
      const isToday = cellDate.toDateString() === today.toDateString();
      const daySessions = schedule.filter(s => new Date(s.date).toDateString() === dateStr);
      
      calendarCells.push(
        <div 
          key={day} 
          onClick={() => setSelectedCalendarDate(dateStr)}
          style={{
            background: isToday ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${isToday ? 'rgba(59,130,246,0.3)' : 'var(--border-color)'}`,
            borderRadius: 'var(--radius-md)',
            padding: 16,
            cursor: 'pointer',
            transition: 'var(--transition-smooth)',
            minHeight: 120,
            display: 'flex',
            flexDirection: 'column'
          }}
          className="hover:border-blue-500/50 hover:bg-white/10"
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: isToday ? '#60a5fa' : '#fff' }}>
            {cellDate.toLocaleDateString('en-US', { weekday: 'short' })}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>
            {day}
          </div>
          
          <div style={{ marginTop: 'auto', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {daySessions.length === 0 ? (
              <span style={{ fontSize: 10, color: '#6b7280' }}>Free</span>
            ) : (
              <span style={{ fontSize: 10, color: '#10b981', fontWeight: 600 }}>
                {daySessions.length} Blocks
              </span>
            )}
          </div>
        </div>
      );
    }
    
    return (
      <div>
        <h4 style={{ color: '#fff', marginBottom: 12, fontSize: 18, fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar style={{ width: 18, height: 18, color: '#60a5fa' }} />
          {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 12 }}>
          {calendarCells}
        </div>
      </div>
    );
  };


  return (
    <div className="app-container">
      
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="brand-section">
            <div className="brand-logo">
              <Sparkles style={{ width: 22, height: 22, color: '#60a5fa' }} />
            </div>
            <div>
              <h1 className="brand-title">StudyAI</h1>
              <span className="brand-subtitle">Smart Planner</span>
            </div>
          </div>

          <nav className="nav-menu">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            >
              <BarChart2 style={{ width: 18, height: 18 }} />
              <span>Dashboard</span>
            </button>
            <button 
              onClick={() => setActiveTab('calendar')}
              className={`nav-item ${activeTab === 'calendar' ? 'active' : ''}`}
            >
              <Calendar style={{ width: 18, height: 18 }} />
              <span>AI Calendar</span>
            </button>
            <button 
              onClick={() => setActiveTab('tasks')}
              className={`nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
            >
              <CheckSquare style={{ width: 18, height: 18 }} />
              <span>Subjects & Tasks</span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          {serverOnline ? (
            <div className="connection-status online">
              <CheckCircle2 style={{ width: 15, height: 15 }} />
              <span>Cloud DB Connected</span>
            </div>
          ) : (
            <div className="connection-status sandbox">
              <AlertTriangle style={{ width: 15, height: 15 }} />
              <span>Local Sandbox Active</span>
            </div>
          )}

          <button 
            onClick={() => setShowSettingsModal(true)}
            className="settings-btn"
          >
            <Settings style={{ width: 14, height: 14 }} />
            <span>Preferences</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-area">
        
        {/* Header */}
        <header className="main-header">
          <div>
            <h2 className="welcome-title">Welcome back, Student</h2>
            <p className="welcome-subtitle">Let's check your learning roadmap for today.</p>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div className="glass-panel" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8, margin: 0, minHeight: 'auto' }}>
              <Clock style={{ width: 18, height: 18, color: '#60a5fa' }} />
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', letterSpacing: 1 }}>
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
            </div>
            <div className="streak-badge">
              <Flame style={{ width: 22, height: 22, color: '#f59e0b', fill: '#f59e0b' }} />
              <div>
                <div className="streak-text">4 Day Streak</div>
                <div className="streak-sub">Keep it up!</div>
              </div>
            </div>
          </div>
        </header>

        {/* Loading Spinner */}
        {loading && (
          <div className="modal-overlay">
            <div style={{ textAlign: 'center', color: '#9ca3af' }}>
              <RefreshCw style={{ width: 40, height: 40, color: '#3b82f6', animation: 'spin 1.5s linear infinite', marginBottom: 12 }} />
              <p style={{ fontSize: 14 }}>AI Scheduler computing optimal pathways...</p>
            </div>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            
            {/* AI Advisor Banner */}
            <div className="glass-panel ai-advisor-banner">
              <div style={{ flex: 1 }}>
                <div className="ai-advisor-label">
                  <Sparkles style={{ width: 14, height: 14 }} />
                  <span>AI Productivity Advisor</span>
                </div>
                <p className="ai-advisor-text">
                  "{analytics.recommendationTip}"
                </p>
              </div>
              <button 
                onClick={handleGenerateSchedule}
                className="btn-primary"
              >
                <RefreshCw style={{ width: 15, height: 15 }} />
                Optimize Schedule
              </button>
            </div>

            {/* Quick Stats Grid */}
            <div className="stats-grid">
              <div className="glass-panel stat-card">
                <div>
                  <span className="stat-label">Completion Rate</span>
                  <h3 className="stat-value">{analytics.completionRate}%</h3>
                </div>
                <div className="stat-icon blue">
                  <Award style={{ width: 28, height: 28 }} />
                </div>
              </div>
              <div className="glass-panel stat-card">
                <div>
                  <span className="stat-label">Slots Completed</span>
                  <h3 className="stat-value">
                    {schedule.filter(s => s.completed).length} / {schedule.length}
                  </h3>
                </div>
                <div className="stat-icon green">
                  <Clock style={{ width: 28, height: 28 }} />
                </div>
              </div>
              <div className="glass-panel stat-card">
                <div>
                  <span className="stat-label">Active Tasks</span>
                  <h3 className="stat-value">
                    {tasks.filter(t => !t.completed).length}
                  </h3>
                </div>
                <div className="stat-icon purple">
                  <BookOpen style={{ width: 28, height: 28 }} />
                </div>
              </div>
            </div>

            {/* Main Dashboard Layout */}
            <div className="dashboard-split">
              
              {/* Daily Schedule Plan */}
              <div className="glass-panel">
                <div>
                  <h3 className="section-title">Today's Focus Slots</h3>
                  <p className="section-desc">AI generated chronological study blocks</p>
                </div>

                <div className="slot-list">
                  {schedule.length === 0 ? (
                    <div className="empty-state">
                      <Calendar style={{ width: 36, height: 36, color: '#4b5563', marginBottom: 12 }} />
                      <p className="empty-state-text">No study sessions planned for today</p>
                      <button 
                        onClick={handleGenerateSchedule}
                        className="btn-action"
                      >
                        Generate Daily Roadmap
                      </button>
                    </div>
                  ) : (
                    schedule.map(slot => {
                      const sub = getSubjectInfo(slot.subject);
                      const task = getTaskInfo(slot.task);
                      return (
                        <div 
                          key={slot._id}
                          className={`slot-item ${slot.completed ? 'completed' : ''}`}
                        >
                          <div className="slot-details">
                            <button 
                              onClick={() => handleToggleSlotComplete(slot)}
                              className={`checkbox-btn ${slot.completed ? 'checked' : ''}`}
                            >
                              {slot.completed && <CheckCircle2 style={{ width: 14, height: 14 }} />}
                            </button>
                            <div>
                              <span className="badge" style={{ backgroundColor: `${sub.color}20`, color: sub.color }}>
                                {sub.name}
                              </span>
                              <h4 className={`slot-title ${slot.completed ? 'completed' : ''}`}>{task.title}</h4>
                              <p className="slot-time">Time: {slot.startHour}:00 - {slot.startHour + 1}:00</p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Workload Insights Side Panel */}
              <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 24 }}>
                <div>
                  <h3 className="section-title">Workload Distribution</h3>
                  <p className="section-desc" style={{ marginBottom: 20 }}>Subject focus breakdown in total hours</p>

                  <div style={{ height: 200, width: '100%' }}>
                    {analytics.workloadChartData.length === 0 ? (
                      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#6b7280' }}>
                        Add subjects and tasks to view charts
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.workloadChartData}>
                          <XAxis dataKey="name" stroke="#6b7280" fontSize={10} tickLine={false} />
                          <YAxis stroke="#6b7280" fontSize={10} tickLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#161e31', borderColor: 'rgba(255,255,255,0.08)', borderRadius: 12 }} 
                            labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                          />
                          <Bar dataKey="hours" radius={[8, 8, 0, 0]}>
                            {analytics.workloadChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color || '#3b82f6'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, background: 'rgba(31,42,69,0.3)', border: '1px solid rgba(255,255,255,0.05)', padding: 16, borderRadius: 12 }}>
                  <Play style={{ width: 18, height: 18, color: '#3b82f6', flexShrink: 0 }} />
                  <div>
                    <h5 style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>Dynamic Rescheduling</h5>
                    <p style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>Completing slots dynamically updates remaining tasks workload metrics instantly.</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* AI Calendar Tab */}
        {activeTab === 'calendar' && (
          <div className="glass-panel animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 className="section-title">Smart Calendar Grid</h3>
                <p className="section-desc">Click on any day to see detailed schedule blocks</p>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button 
                  onClick={() => setIsCalendarExpanded(!isCalendarExpanded)}
                  className="btn-action"
                  style={{ background: 'rgba(255,255,255,0.05)' }}
                >
                  <Calendar style={{ width: 12, height: 12 }} />
                  {isCalendarExpanded ? 'Show 7 Days' : 'Expand Month'}
                </button>
                <button 
                  onClick={handleGenerateSchedule}
                  className="btn-action"
                >
                  <RefreshCw style={{ width: 12, height: 12 }} />
                  Recalculate Spaced Schedule
                </button>
              </div>
            </div>

            {isCalendarExpanded ? renderExpandedCalendar() : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 12, marginTop: 12 }}>
                {Array.from({ length: 7 }).map((_, dIdx) => {
                  const date = new Date();
                  date.setDate(date.getDate() + dIdx);
                  const dateStr = date.toDateString();
                
                // Get all sessions for this date
                const daySessions = schedule.filter(s => new Date(s.date).toDateString() === dateStr);
                const isToday = dIdx === 0;

                return (
                  <div 
                    key={dIdx} 
                    onClick={() => setSelectedCalendarDate(dateStr)}
                    style={{
                      background: isToday ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${isToday ? 'rgba(59,130,246,0.3)' : 'var(--border-color)'}`,
                      borderRadius: 'var(--radius-md)',
                      padding: 16,
                      cursor: 'pointer',
                      transition: 'var(--transition-smooth)',
                      minHeight: 120,
                      display: 'flex',
                      flexDirection: 'column'
                    }}
                    className="hover:border-blue-500/50 hover:bg-white/10"
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: isToday ? '#60a5fa' : '#fff' }}>
                      {date.toLocaleDateString('en-US', { weekday: 'short' })}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginTop: 4 }}>
                      {date.getDate()}
                    </div>
                    
                    <div style={{ marginTop: 'auto', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {daySessions.length === 0 ? (
                        <span style={{ fontSize: 10, color: '#6b7280' }}>Free Day</span>
                      ) : (
                        <span style={{ fontSize: 10, color: '#10b981', fontWeight: 600 }}>
                          {daySessions.length} Study Blocks
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* Subjects & Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="subjects-tasks-grid animate-fade-in">
            
            {/* Subjects List */}
            <div className="glass-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 className="section-title">Your Subjects</h3>
                  <p className="section-desc">Class roadmap & intensity indicators</p>
                </div>
                <button 
                  onClick={() => setShowSubjectModal(true)}
                  className="btn-icon"
                >
                  <Plus style={{ width: 16, height: 16 }} />
                </button>
              </div>

              <div className="item-list">
                {subjects.length === 0 ? (
                  <p style={{ textAlign: 'center', padding: 20, fontSize: 12, color: '#6b7280' }}>No subjects added yet.</p>
                ) : (
                  subjects.map(sub => (
                    <div 
                      key={sub._id}
                      className="subject-card"
                    >
                      <div className="subject-info">
                        <div className="color-dot" style={{ backgroundColor: sub.color }} />
                        <div>
                          <h4 className="subject-name">{sub.name}</h4>
                          <span className="subject-meta">Difficulty: {sub.difficulty}/5 • Target: {sub.targetHoursPerWeek}h/wk</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteSubject(sub._id)}
                        className="trash-btn"
                      >
                        <Trash2 style={{ width: 15, height: 15 }} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Task Manager List */}
            <div className="glass-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <h3 className="section-title">Study Tasks Roadmap</h3>
                  <p className="section-desc">Detailed priorities list</p>
                </div>
                <button 
                  onClick={() => setShowTaskModal(true)}
                  className="btn-action"
                >
                  <Plus style={{ width: 14, height: 14 }} />
                  Add Study Task
                </button>
              </div>

              <div className="item-list">
                {tasks.length === 0 ? (
                  <p style={{ textAlign: 'center', padding: 40, fontSize: 14, color: '#6b7280' }}>No tasks added yet. Start planning!</p>
                ) : (
                  tasks.map(task => {
                    const sub = getSubjectInfo(task.subject);
                    return (
                      <div 
                        key={task._id}
                        className={`task-card ${task.completed ? 'completed' : ''}`}
                      >
                        <div className="task-main">
                          <button 
                            onClick={() => handleToggleTaskComplete(task)}
                            className={`checkbox-btn ${task.completed ? 'checked' : ''}`}
                          >
                            {task.completed && <CheckCircle2 style={{ width: 12, height: 12 }} />}
                          </button>
                          <div>
                            <div className="task-badges">
                              <span className="badge" style={{ backgroundColor: `${sub.color}20`, color: sub.color }}>
                                {sub.name}
                              </span>
                              <span className={`badge priority-badge ${task.priority}`}>
                                {task.priority}
                              </span>
                            </div>
                            <h4 className={`task-title ${task.completed ? 'completed' : ''}`}>{task.title}</h4>
                            {task.description && <p className="task-desc">{task.description}</p>}
                          </div>
                        </div>

                        <div className="task-right">
                          <div className="task-meta-box">
                            <div className="meta-label">Deadline</div>
                            <div className="meta-val">
                              {new Date(task.deadline).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="task-meta-box">
                            <div className="meta-label">Duration</div>
                            <div className="meta-val">
                              {task.actualHours}/{task.estimatedHours} hrs
                            </div>
                          </div>
                          <button 
                            onClick={() => handleDeleteTask(task._id)}
                            className="trash-btn"
                          >
                            <Trash2 style={{ width: 15, height: 15 }} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Preferences Settings Modal */}
      {showSettingsModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Study Preferences</h3>
              <button onClick={() => setShowSettingsModal(false)} className="modal-close">✕</button>
            </div>

            <form onSubmit={handleSavePreferences}>
              <div className="form-group">
                <label className="form-label">Daily Available Hours</label>
                <input 
                  type="number" 
                  min="1" 
                  max="12"
                  value={preferences.dailyAvailableHours}
                  onChange={(e) => setPreferences({ ...preferences, dailyAvailableHours: Number(e.target.value) })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Start Hour (24-hour format)</label>
                <input 
                  type="number" 
                  min="0" 
                  max="23"
                  value={preferences.studyStartHour}
                  onChange={(e) => setPreferences({ ...preferences, studyStartHour: Number(e.target.value) })}
                  className="form-input"
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="btn-cancel"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-submit"
                >
                  Save settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {showSubjectModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add New Subject</h3>
              <button onClick={() => setShowSubjectModal(false)} className="modal-close">✕</button>
            </div>

            <form onSubmit={handleAddSubject}>
              <div className="form-group">
                <label className="form-label">Subject Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Physics II, Web Dev"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Difficulty (1-5)</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="5"
                    value={newSubDiff}
                    onChange={(e) => setNewSubDiff(Number(e.target.value))}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Hours/Week</label>
                  <input 
                    type="number" 
                    min="1" 
                    value={newSubTarget}
                    onChange={(e) => setNewSubTarget(Number(e.target.value))}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Subject Theme Color</label>
                <div className="color-selector">
                  {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899'].map(c => (
                    <button 
                      key={c}
                      type="button"
                      onClick={() => setNewSubColor(c)}
                      className={`color-btn ${newSubColor === c ? 'active' : ''}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="btn-cancel"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-submit"
                >
                  Add Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add Study Task</h3>
              <button onClick={() => setShowTaskModal(false)} className="modal-close">✕</button>
            </div>

            <form onSubmit={handleAddTask}>
              <div className="form-group">
                <label className="form-label">Task Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Read Chapter 2, Complete Quiz"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Associated Subject</label>
                <select 
                  value={newTaskSub}
                  onChange={(e) => setNewTaskSub(e.target.value)}
                  className="form-select"
                  required
                >
                  <option value="">Select subject...</option>
                  {subjects.map(s => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Task Description</label>
                <textarea 
                  placeholder="Additional context/notes..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="form-textarea"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Est. Hours</label>
                  <input 
                    type="number" 
                    min="1"
                    value={newTaskEst}
                    onChange={(e) => setNewTaskEst(Number(e.target.value))}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select 
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value)}
                    className="form-select"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input 
                  type="date"
                  value={newTaskDeadline}
                  onChange={(e) => setNewTaskDeadline(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              <div className="modal-actions">
                <button 
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="btn-cancel"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn-submit"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Daily Agenda Modal */}
      {selectedCalendarDate && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="modal-title">Agenda for {new Date(selectedCalendarDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h3>
              <button onClick={() => setSelectedCalendarDate(null)} className="modal-close">✕</button>
            </div>

            <div className="slot-list" style={{ marginTop: 0, maxHeight: 400, overflowY: 'auto', paddingRight: 8 }}>
              {schedule.filter(s => new Date(s.date).toDateString() === selectedCalendarDate).length === 0 ? (
                <div className="empty-state">
                  <Calendar style={{ width: 36, height: 36, color: '#4b5563', marginBottom: 12 }} />
                  <p className="empty-state-text">You have no tasks scheduled for this day.</p>
                </div>
              ) : (
                schedule
                  .filter(s => new Date(s.date).toDateString() === selectedCalendarDate)
                  .sort((a,b) => a.startHour - b.startHour)
                  .map(slot => {
                    const sub = getSubjectInfo(slot.subject);
                    const task = getTaskInfo(slot.task);
                    
                    let blockLabel = "Morning Block";
                    if (slot.startHour >= 12 && slot.startHour < 17) blockLabel = "Afternoon Block";
                    else if (slot.startHour >= 17) blockLabel = "Evening Block";

                    return (
                      <div 
                        key={slot._id}
                        className={`slot-item ${slot.completed ? 'completed' : ''}`}
                        style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                            {blockLabel}
                          </span>
                          <span style={{ fontSize: 12, fontWeight: 800, color: '#fff' }}>
                            {slot.startHour}:00 - {slot.startHour + slot.duration}:00
                          </span>
                        </div>
                        <div className="slot-details" style={{ width: '100%' }}>
                          <button 
                            onClick={() => handleToggleSlotComplete(slot)}
                            className={`checkbox-btn ${slot.completed ? 'checked' : ''}`}
                          >
                            {slot.completed && <CheckCircle2 style={{ width: 14, height: 14 }} />}
                          </button>
                          <div>
                            <span className="badge" style={{ backgroundColor: `${sub.color}20`, color: sub.color, display: 'inline-block', marginBottom: 4 }}>
                              {sub.name}
                            </span>
                            <h4 className={`slot-title ${slot.completed ? 'completed' : ''}`} style={{ marginTop: 0 }}>{task.title}</h4>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
