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
      // Test server connection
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
      { _id: 'sc2', task: 't2', subject: 's3', date: new Date().toISOString(), startHour: 10, duration: 1, completed: false },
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
      // Heuristic fallback simulator
      const mockSched = tasks
        .filter(t => !t.completed)
        .slice(0, preferences.dailyAvailableHours)
        .map((t, idx) => ({
          _id: `sc-${idx}`,
          task: t._id,
          subject: t.subject,
          date: new Date().toISOString(),
          startHour: preferences.studyStartHour + idx,
          duration: 1,
          completed: false
        }));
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
      // Update actual hours on mock task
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

  // Get subject info for quick rendering
  const getSubjectInfo = (subId) => {
    return subjects.find(s => s._id === subId) || { name: 'General', color: '#6b7280' };
  };

  const getTaskInfo = (taskId) => {
    return tasks.find(t => t._id === taskId) || { title: 'Study Session' };
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0b0f19]">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#161e31] border-r border-white/5 flex flex-col justify-between p-6">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 bg-blue-600/20 rounded-xl border border-blue-500/30">
              <Sparkles className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg leading-none gradient-text">StudyAI</h1>
              <span className="text-xs text-gray-500 font-medium">Smart Planner</span>
            </div>
          </div>

          <nav className="space-y-1">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <BarChart2 className="w-5 h-5" />
              <span className="font-medium text-sm">Dashboard</span>
            </button>
            <button 
              onClick={() => setActiveTab('calendar')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'calendar' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <Calendar className="w-5 h-5" />
              <span className="font-medium text-sm">AI Calendar</span>
            </button>
            <button 
              onClick={() => setActiveTab('tasks')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'tasks' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <CheckSquare className="w-5 h-5" />
              <span className="font-medium text-sm">Subjects & Tasks</span>
            </button>
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-white/5">
          {serverOnline ? (
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-lg border border-emerald-500/20">
              <CheckCircle2 className="w-4 h-4" />
              <span>Cloud DB Connected</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/20">
              <AlertTriangle className="w-4 h-4" />
              <span>Local Sandbox Active</span>
            </div>
          )}

          <button 
            onClick={() => setShowSettingsModal(true)}
            className="w-full mt-4 flex items-center gap-2 justify-center px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 text-sm font-medium rounded-xl transition-all border border-white/5"
          >
            <Settings className="w-4 h-4" />
            <span>Preferences</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto max-w-7xl">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">Welcome back, Student</h2>
            <p className="text-sm text-gray-400">Let's check your learning roadmap for today.</p>
          </div>
          <div className="flex items-center gap-4 bg-white/5 border border-white/5 p-3 rounded-2xl">
            <div className="flex items-center gap-2">
              <Flame className="w-6 h-6 text-amber-500 fill-amber-500" />
              <div>
                <div className="text-sm font-bold text-white">4 Day Streak</div>
                <div className="text-[10px] text-gray-500">Keep it up!</div>
              </div>
            </div>
          </div>
        </header>

        {/* Loading Spinner */}
        {loading && (
          <div className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <RefreshCw className="w-10 h-10 text-blue-500 animate-spin" />
              <p className="text-sm font-medium text-gray-400">AI Scheduler computing optimal pathways...</p>
            </div>
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
            
            {/* AI Advisor Banner */}
            <div className="glass-panel p-6 bg-gradient-to-r from-blue-900/40 to-indigo-900/40 relative overflow-hidden">
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                    <Sparkles className="w-4 h-4 text-blue-400" />
                    <span>AI PRODUCTIVITY ADVISOR</span>
                  </div>
                  <p className="text-white text-base font-medium max-w-2xl">
                    "{analytics.recommendationTip}"
                  </p>
                </div>
                <button 
                  onClick={handleGenerateSchedule}
                  className="px-5 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-xl text-sm shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2 shrink-0 border border-white/10"
                >
                  <RefreshCw className="w-4 h-4" />
                  Optimize Schedule
                </button>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-panel p-6 flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">Completion Rate</span>
                  <h3 className="text-3xl font-extrabold text-white mt-1">{analytics.completionRate}%</h3>
                </div>
                <div className="p-3 bg-blue-500/10 text-blue-400 rounded-2xl border border-blue-500/20">
                  <Award className="w-8 h-8" />
                </div>
              </div>
              <div className="glass-panel p-6 flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">Study Slots Completed</span>
                  <h3 className="text-3xl font-extrabold text-white mt-1">
                    {schedule.filter(s => s.completed).length} / {schedule.length}
                  </h3>
                </div>
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20">
                  <Clock className="w-8 h-8" />
                </div>
              </div>
              <div className="glass-panel p-6 flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-500 font-medium uppercase tracking-wider">Active Tasks</span>
                  <h3 className="text-3xl font-extrabold text-white mt-1">
                    {tasks.filter(t => !t.completed).length}
                  </h3>
                </div>
                <div className="p-3 bg-purple-500/10 text-purple-400 rounded-2xl border border-purple-500/20">
                  <BookOpen className="w-8 h-8" />
                </div>
              </div>
            </div>

            {/* Main Dashboard Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Daily Schedule Plan */}
              <div className="lg:col-span-2 glass-panel p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white">Today's Focus Slots</h3>
                    <p className="text-xs text-gray-400">AI generated chronological study blocks</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {schedule.length === 0 ? (
                    <div className="text-center py-10 border border-dashed border-white/5 rounded-2xl">
                      <Calendar className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400 text-sm font-medium">No study sessions planned for today</p>
                      <button 
                        onClick={handleGenerateSchedule}
                        className="mt-3 text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-xl transition-all"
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
                          className={`flex items-center justify-between p-4 rounded-2xl transition-all border ${slot.completed ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-white/5 border-white/5'}`}
                        >
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => handleToggleSlotComplete(slot)}
                              className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${slot.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-white/20 hover:border-white/40'}`}
                            >
                              {slot.completed && <CheckCircle2 className="w-4 h-4" />}
                            </button>
                            <div>
                              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full" style={{ backgroundColor: `${sub.color}20`, color: sub.color }}>
                                {sub.name}
                              </span>
                              <h4 className={`text-sm font-bold text-white mt-1 ${slot.completed ? 'line-through text-gray-500' : ''}`}>{task.title}</h4>
                              <p className="text-xs text-gray-400 mt-0.5">Time: {slot.startHour}:00 - {slot.startHour + 1}:00</p>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Workload Insights Side Panel */}
              <div className="glass-panel p-6 flex flex-col justify-between gap-6">
                <div>
                  <h3 className="text-lg font-bold text-white">Workload Distribution</h3>
                  <p className="text-xs text-gray-400 mb-6">Subject focus breakdown in total hours</p>

                  <div className="h-48 w-full">
                    {analytics.workloadChartData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-gray-500">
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

                <div className="bg-[#1f2a45]/40 border border-white/5 p-4 rounded-2xl flex items-center gap-3">
                  <Play className="w-5 h-5 text-blue-400 shrink-0" />
                  <div>
                    <h5 className="text-xs font-bold text-white">Dynamic Rescheduling</h5>
                    <p className="text-[10px] text-gray-400 mt-0.5">Completing slots dynamically updates remaining tasks workload metrics instantly.</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* AI Calendar Tab */}
        {activeTab === 'calendar' && (
          <div className="glass-panel p-6 space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Weekly Calendar Matrix</h3>
                <p className="text-xs text-gray-400">Personalized study sessions mapped out</p>
              </div>
              <button 
                onClick={handleGenerateSchedule}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-xl transition-all flex items-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Recalculate Path
              </button>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[800px] grid grid-cols-8 border border-white/5 rounded-2xl overflow-hidden">
                {/* Hours column header */}
                <div className="bg-[#161e31] p-3 text-center text-xs font-bold text-gray-400 border-r border-b border-white/5">Time Slot</div>
                
                {/* 7 Days headers */}
                {Array.from({ length: 7 }).map((_, dIdx) => {
                  const date = new Date();
                  date.setDate(date.getDate() + dIdx);
                  return (
                    <div key={dIdx} className="bg-[#161e31] p-3 text-center border-b border-r last:border-r-0 border-white/5">
                      <div className="text-xs font-bold text-white">
                        {date.toLocaleDateString('en-US', { weekday: 'short' })}
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  );
                })}

                {/* Day hourly rows */}
                {Array.from({ length: 6 }).map((_, hIdx) => {
                  const hour = preferences.studyStartHour + hIdx;
                  return (
                    <React.Fragment key={hIdx}>
                      <div className="bg-[#161e31]/50 p-4 text-center text-xs font-bold text-gray-400 border-r border-b border-white/5 flex items-center justify-center">
                        {hour}:00
                      </div>

                      {Array.from({ length: 7 }).map((_, dIdx) => {
                        const cellDate = new Date();
                        cellDate.setDate(cellDate.getDate() + dIdx);
                        const cellDateStr = cellDate.toDateString();

                        // Find matching session
                        const session = schedule.find(s => {
                          const sDate = new Date(s.date).toDateString();
                          return sDate === cellDateStr && s.startHour === hour;
                        });

                        const sub = session ? getSubjectInfo(session.subject) : null;
                        const task = session ? getTaskInfo(session.task) : null;

                        return (
                          <div 
                            key={dIdx} 
                            className={`p-2 border-r last:border-r-0 border-b border-white/5 min-h-[70px] transition-all flex flex-col justify-between ${session ? 'bg-white/5 hover:bg-white/10' : 'bg-transparent'}`}
                          >
                            {session ? (
                              <>
                                <span className="text-[8px] uppercase font-extrabold tracking-wider px-1.5 py-0.5 rounded" style={{ backgroundColor: `${sub.color}20`, color: sub.color }}>
                                  {sub.name.slice(0, 10)}...
                                </span>
                                <span className="text-[10px] font-bold text-white mt-1 line-clamp-2">
                                  {task.title}
                                </span>
                                <button 
                                  onClick={() => handleToggleSlotComplete(session)}
                                  className={`mt-1.5 text-[8px] font-bold py-0.5 rounded transition-all text-center border ${session.completed ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-white/5 text-gray-400 hover:bg-white/10 border-white/10'}`}
                                >
                                  {session.completed ? 'Completed' : 'Mark Done'}
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] text-gray-700 italic">Free slot</span>
                            )}
                          </div>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Subjects & Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
            
            {/* Subjects List */}
            <div className="glass-panel p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">Your Subjects</h3>
                  <p className="text-xs text-gray-400">Class roadmap & intensity indicators</p>
                </div>
                <button 
                  onClick={() => setShowSubjectModal(true)}
                  className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {subjects.length === 0 ? (
                  <p className="text-center py-6 text-xs text-gray-500">No subjects added yet.</p>
                ) : (
                  subjects.map(sub => (
                    <div 
                      key={sub._id}
                      className="flex items-center justify-between p-4 bg-white/5 border border-white/5 rounded-2xl"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: sub.color }} />
                        <div>
                          <h4 className="text-sm font-bold text-white">{sub.name}</h4>
                          <span className="text-[10px] text-gray-400">Difficulty: {sub.difficulty}/5 • Target: {sub.targetHoursPerWeek}h/wk</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteSubject(sub._id)}
                        className="text-gray-500 hover:text-red-400 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Task Manager List */}
            <div className="lg:col-span-2 glass-panel p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white">Study Tasks Roadmap</h3>
                  <p className="text-xs text-gray-400">Detailed priorities list</p>
                </div>
                <button 
                  onClick={() => setShowTaskModal(true)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Add Study Task
                </button>
              </div>

              <div className="space-y-4">
                {tasks.length === 0 ? (
                  <p className="text-center py-12 text-sm text-gray-500">No tasks added yet. Start planning!</p>
                ) : (
                  tasks.map(task => {
                    const sub = getSubjectInfo(task.subject);
                    return (
                      <div 
                        key={task._id}
                        className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${task.completed ? 'bg-[#161e31]/40 border-white/5 opacity-60' : 'bg-white/5 border-white/5'}`}
                      >
                        <div className="flex items-start gap-4">
                          <button 
                            onClick={() => handleToggleTaskComplete(task)}
                            className={`w-5.5 h-5.5 rounded-lg border flex items-center justify-center shrink-0 transition-all ${task.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-white/20 hover:border-white/40'}`}
                          >
                            {task.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </button>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[9px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full" style={{ backgroundColor: `${sub.color}20`, color: sub.color }}>
                                {sub.name}
                              </span>
                              <span className={`text-[9px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full ${task.priority === 'high' ? 'bg-red-500/10 text-red-400' : task.priority === 'medium' ? 'bg-amber-500/10 text-amber-400' : 'bg-blue-500/10 text-blue-400'}`}>
                                {task.priority}
                              </span>
                            </div>
                            <h4 className={`text-sm font-bold text-white mt-1.5 ${task.completed ? 'line-through text-gray-500' : ''}`}>{task.title}</h4>
                            {task.description && <p className="text-xs text-gray-400 mt-0.5">{task.description}</p>}
                          </div>
                        </div>

                        <div className="flex items-center justify-between md:justify-end gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-white/5">
                          <div className="text-right">
                            <div className="text-[10px] text-gray-500">Deadline</div>
                            <div className="text-xs font-semibold text-white mt-0.5">
                              {new Date(task.deadline).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] text-gray-500">Duration</div>
                            <div className="text-xs font-semibold text-white mt-0.5">
                              {task.actualHours}/{task.estimatedHours} hrs
                            </div>
                          </div>
                          <button 
                            onClick={() => handleDeleteTask(task._id)}
                            className="text-gray-500 hover:text-red-400 transition-colors p-1"
                          >
                            <Trash2 className="w-4 h-4" />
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
        <div className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Study Preferences</h3>
              <button onClick={() => setShowSettingsModal(false)} className="text-gray-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Daily Available Hours</label>
                <input 
                  type="number" 
                  min="1" 
                  max="12"
                  value={preferences.dailyAvailableHours}
                  onChange={(e) => setPreferences({ ...preferences, dailyAvailableHours: Number(e.target.value) })}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Start Hour (24-hour format)</label>
                <input 
                  type="number" 
                  min="0" 
                  max="23"
                  value={preferences.studyStartHour}
                  onChange={(e) => setPreferences({ ...preferences, studyStartHour: Number(e.target.value) })}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-medium py-3 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg transition-all"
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
        <div className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Add New Subject</h3>
              <button onClick={() => setShowSubjectModal(false)} className="text-gray-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddSubject} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Subject Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Physics II, Web Dev"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Difficulty (1-5)</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="5"
                    value={newSubDiff}
                    onChange={(e) => setNewSubDiff(Number(e.target.value))}
                    className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Target Hours/Week</label>
                  <input 
                    type="number" 
                    min="1" 
                    value={newSubTarget}
                    onChange={(e) => setNewSubTarget(Number(e.target.value))}
                    className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Subject Theme Color</label>
                <div className="flex gap-2">
                  {['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899'].map(c => (
                    <button 
                      key={c}
                      type="button"
                      onClick={() => setNewSubColor(c)}
                      className={`w-8 h-8 rounded-full border-2 transition-all ${newSubColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-medium py-3 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg transition-all"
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
        <div className="fixed inset-0 bg-[#0b0f19]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Add Study Task</h3>
              <button onClick={() => setShowTaskModal(false)} className="text-gray-500 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddTask} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Task Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Read Chapter 2, Complete Quiz"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Associated Subject</label>
                <select 
                  value={newTaskSub}
                  onChange={(e) => setNewTaskSub(e.target.value)}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  required
                >
                  <option value="">Select subject...</option>
                  {subjects.map(s => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Task Description</label>
                <textarea 
                  placeholder="Additional context/notes..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 h-20 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Est. Hours</label>
                  <input 
                    type="number" 
                    min="1"
                    value={newTaskEst}
                    onChange={(e) => setNewTaskEst(Number(e.target.value))}
                    className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Priority</label>
                  <select 
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value)}
                    className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Deadline</label>
                <input 
                  type="date"
                  value={newTaskDeadline}
                  onChange={(e) => setNewTaskDeadline(e.target.value)}
                  className="w-full bg-[#161e31] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-white font-medium py-3 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg transition-all"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
