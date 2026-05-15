import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlus, FiMessageSquare, FiBox, FiDownload, FiLogOut, FiUser, FiSettings, FiChevronRight, FiClock, FiCpu, FiRefreshCw, FiLayers } from 'react-icons/fi';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { user as userApi, projects as projectsApi } from '../services/api';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="glass rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-surface-400 text-sm">{label}</span>
        <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dashRes, projRes] = await Promise.all([userApi.getDashboard(), projectsApi.list({ limit: 10 })]);
        setData(dashRes.data);
        setProjects(projRes.data.projects);
      } catch (err) {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleLogout = () => { logout(); navigate('/'); };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-surface-400"><FiRefreshCw className="w-5 h-5 animate-spin" /> Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-950">
      <nav className="glass border-b border-surface-700/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 text-xl font-bold">
              <span className="text-primary-400">◆</span>
              <span className="gradient-text">AI Copilot</span>
            </Link>
            <div className="hidden md:flex items-center gap-1 text-sm">
              {[
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/chat', label: 'AI Chat' },
                { to: '/reverse-engineering', label: 'Reverse Eng' },
                { to: '/admin', label: 'Admin' },
              ].map((link) => (
                <Link key={link.to} to={link.to} className="px-4 py-2 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-all">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-surface-400">
              <FiUser className="w-4 h-4" /> {user?.name}
            </div>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-surface-400 hover:text-red-400 transition-colors">
              <FiLogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-surface-400 mt-1">Welcome back, {user?.name}</p>
          </div>
          <div className="flex gap-3">
            <Link to="/chat" className="glass glass-hover px-5 py-3 rounded-lg flex items-center gap-2 text-sm font-medium">
              <FiMessageSquare className="w-4 h-4" /> New Chat
            </Link>
            <Link to="/chat" className="bg-primary-600 hover:bg-primary-500 px-5 py-3 rounded-lg flex items-center gap-2 text-sm font-medium transition-all">
              <FiPlus className="w-4 h-4" /> New Project
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard icon={FiMessageSquare} label="AI Chats" value={data?.stats?.chatRequests || 0} color="bg-primary-500/10 text-primary-400" />
          <StatCard icon={FiBox} label="CAD Generations" value={data?.stats?.cadGenerations || 0} color="bg-accent-500/10 text-accent-400" />
          <StatCard icon={FiDownload} label="Exports" value={data?.stats?.exports || 0} color="bg-blue-500/10 text-blue-400" />
          <StatCard icon={FiLayers} label="Projects" value={projects.length || 0} color="bg-purple-500/10 text-purple-400" />
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><FiClock className="w-4 h-4 text-primary-400" /> Recent Projects</h3>
            {projects.length === 0 ? (
              <div className="text-center py-8 text-surface-500">
                <FiBox className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No projects yet</p>
                <Link to="/chat" className="text-primary-400 text-sm hover:underline mt-2 inline-block">Start your first project →</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {projects.map((p) => (
                  <Link key={p._id} to={`/project/${p._id}`} className="flex items-center justify-between p-3 rounded-lg glass-hover group transition-all">
                    <div>
                      <div className="font-medium text-sm">{p.name}</div>
                      <div className="text-surface-500 text-xs mt-0.5">{p.engineeringParams?.partType || 'General'} · {new Date(p.updatedAt).toLocaleDateString()}</div>
                    </div>
                    <FiChevronRight className="w-4 h-4 text-surface-600 group-hover:text-primary-400 transition-colors" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><FiCpu className="w-4 h-4 text-accent-400" /> Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { to: '/chat', icon: FiMessageSquare, label: 'AI Engineering Chat', desc: 'Design with prompts' },
                { to: '/chat', icon: FiBox, label: 'Generate CAD', desc: 'Create parametric models' },
                { to: '/reverse-engineering', icon: FiRefreshCw, label: 'Reverse Engineer', desc: 'Import STL/OBJ meshes' },
                { to: '/admin', icon: FiSettings, label: 'Admin Panel', desc: 'System overview' },
              ].map(({ to, icon: Icon, label, desc }) => (
                <Link key={label} to={to} className="glass rounded-lg p-4 glass-hover group">
                  <Icon className="w-5 h-5 text-primary-400 mb-2" />
                  <div className="font-medium text-sm">{label}</div>
                  <div className="text-surface-500 text-xs mt-0.5">{desc}</div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {data?.recentChats?.length > 0 && (
          <div className="glass rounded-xl p-6 mt-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><FiMessageSquare className="w-4 h-4 text-primary-400" /> Recent AI Conversations</h3>
            <div className="space-y-2">
              {data.recentChats.map((chat) => (
                <Link key={chat._id} to={`/chat?session=${chat.sessionId}`} className="flex items-center justify-between p-3 rounded-lg glass-hover">
                  <div>
                    <div className="text-sm font-medium">{chat.title}</div>
                    <div className="text-surface-500 text-xs">{chat.messageCount} messages · {chat.context?.currentStep}</div>
                  </div>
                  <span className="text-surface-500 text-xs">{new Date(chat.updatedAt).toLocaleDateString()}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
