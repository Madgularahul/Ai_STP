import { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  LayoutDashboard,
  Calendar,
  FolderOpen,
  Settings,
  Zap,
  AlertTriangle,
} from 'lucide-react';
import DashboardPage from './pages/DashboardPage';
import CalendarPage from './pages/CalendarPage';
import ManagementPage from './pages/ManagementPage';
import PreferencesPage from './pages/PreferencesPage';

const API_BASE = 'http://localhost:5000/api';

/* ====== Mock Sandbox Data ====== */
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);

const in2Days = new Date();
in2Days.setDate(in2Days.getDate() + 2);

const in3Days = new Date();
in3Days.setDate(in3Days.getDate() + 3);

const in5Days = new Date();
in5Days.setDate(in5Days.getDate() + 5);

const MOCK_SUBJECTS = [
  { _id: 's1', name: 'Advanced Mathematics', color: '#3b82f6', difficulty: 5 },
  { _id: 's2', name: 'Database Management', color: '#10b981', difficulty: 3 },
  { _id: 's3', name: 'AI & Neural Networks', color: '#8b5cf6', difficulty: 4 },
  { _id: 's4', name: 'Web Development', color: '#f59e0b', difficulty: 3 },
];

const MOCK_TASKS = [
  {
    _id: 't1',
    subject: 's1',
    title: 'Calculus Assignment 3',
    description: 'Solve chapters 4-6',
    estimatedMinutes: 90,
    priority: 5,
    completed: false,
    deadline: tomorrow.toISOString(),
  },
  {
    _id: 't2',
    subject: 's3',
    title: 'Train CNN Model',
    description: 'Complete training',
    estimatedMinutes: 120,
    priority: 4,
    completed: false,
    deadline: in3Days.toISOString(),
  },
  {
    _id: 't3',
    subject: 's2',
    title: 'SQL Lab Report',
    description: 'Query optimizations',
    estimatedMinutes: 60,
    priority: 3,
    completed: true,
    deadline: in5Days.toISOString(),
  },
  {
    _id: 't4',
    subject: 's4',
    title: 'Build REST API',
    description: 'Express routes',
    estimatedMinutes: 90,
    priority: 4,
    completed: false,
    deadline: in2Days.toISOString(),
  },
];

export const MOCK_SCHEDULE = {
  blocks: [
    {
      _id: 'b1',
      type: 'study',
      startTime: '09:00',
      endTime: '10:30',
      task: 't1',
      subject: 's1',
      label: 'Calculus Assignment 3',
      completed: false,
    },
    {
      _id: 'b2',
      type: 'break',
      startTime: '10:30',
      endTime: '10:45',
      label: 'Break',
      completed: false,
    },
    {
      _id: 'b3',
      type: 'study',
      startTime: '10:45',
      endTime: '12:00',
      task: 't4',
      subject: 's4',
      label: 'Build REST API',
      completed: false,
    },
    {
      _id: 'b4',
      type: 'break',
      startTime: '13:00',
      endTime: '13:15',
      label: 'Break',
      completed: false,
    },
    {
      _id: 'b5',
      type: 'study',
      startTime: '13:15',
      endTime: '15:15',
      task: 't2',
      subject: 's3',
      label: 'Train CNN Model',
      completed: false,
    },
    {
      _id: 'b6',
      type: 'study',
      startTime: '15:15',
      endTime: '17:00',
      task: 't3',
      subject: 's2',
      label: 'SQL Lab Report',
      completed: true,
    },
  ],
  warnings: [],
};

/* ====== Navigation Items ====== */
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'management', label: 'Management', icon: FolderOpen },
  { id: 'preferences', label: 'Preferences', icon: Settings },
];

/* ====== App Component ====== */
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [serverOnline, setServerOnline] = useState(false);
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const data = await res.json();
        if (data.db === 'connected') {
          setServerOnline(true);
          return true;
        }
      }
    } catch {
      /* offline */
    }
    setServerOnline(false);
    return false;
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const [subjRes, taskRes] = await Promise.all([
        fetch(`${API_BASE}/subjects`),
        fetch(`${API_BASE}/tasks`),
      ]);
      if (subjRes.ok) {
        const data = await subjRes.json();
        setSubjects(Array.isArray(data) ? data : data.subjects || data.data || []);
      }
      if (taskRes.ok) {
        const data = await taskRes.json();
        setTasks(Array.isArray(data) ? data : data.tasks || data.data || []);
      }
    } catch {
      /* use whatever we have */
    }
  }, []);

  const loadMockData = useCallback(() => {
    setSubjects(MOCK_SUBJECTS);
    setTasks(MOCK_TASKS);
  }, []);

  const initialize = useCallback(async () => {
    setLoading(true);
    const online = await checkHealth();
    if (online) {
      await fetchData();
    } else {
      loadMockData();
    }
    setLoading(false);
  }, [checkHealth, fetchData, loadMockData]);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const onRefresh = useCallback(async () => {
    const online = await checkHealth();
    if (online) {
      await fetchData();
    }
  }, [checkHealth, fetchData]);

  /* ---- Render active page ---- */
  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardPage
            subjects={subjects}
            tasks={tasks}
            serverOnline={serverOnline}
            onRefresh={onRefresh}
          />
        );
      case 'calendar':
        return (
          <CalendarPage
            subjects={subjects}
            tasks={tasks}
            serverOnline={serverOnline}
          />
        );
      case 'management':
        return (
          <ManagementPage
            subjects={subjects}
            tasks={tasks}
            onRefresh={onRefresh}
            serverOnline={serverOnline}
          />
        );
      case 'preferences':
        return <PreferencesPage serverOnline={serverOnline} />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="app-container" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <Zap size={40} style={{ color: 'var(--accent-blue)', marginBottom: 16, animation: 'pulse 1.5s ease infinite' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Initializing StudyAI…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* ====== Sidebar ====== */}
      <aside className="sidebar">
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <Sparkles size={22} />
          </div>
          <div className="sidebar-brand-text">
            <h1>StudyAI</h1>
            <span>Smart Planner</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={20} className="nav-icon" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="connection-status">
            <div className={`connection-dot ${serverOnline ? 'online' : 'offline'}`} />
            <span>{serverOnline ? 'Backend Connected' : 'Sandbox Mode'}</span>
          </div>
          {!serverOnline && (
            <div style={{ padding: '0 var(--space-md)', fontSize: '0.68rem', color: 'var(--text-disabled)' }}>
              Using mock data
            </div>
          )}
          <button className="nav-item" onClick={() => setActiveTab('preferences')}>
            <Settings size={16} className="nav-icon" />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* ====== Main Content ====== */}
      <main className="main-area">
        {!serverOnline && (
          <div className="sandbox-banner animate-fade-in">
            <AlertTriangle size={16} />
            <span>Sandbox Mode — Backend unreachable. Displaying mock data.</span>
          </div>
        )}
        {renderPage()}
      </main>
    </div>
  );
}
