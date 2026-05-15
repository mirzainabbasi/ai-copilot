import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUsers, FiBox, FiDownload, FiMessageSquare, FiActivity, FiServer, FiBarChart2, FiArrowLeft, FiRefreshCw, FiCpu } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { admin } from '../services/api';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, analyticsRes] = await Promise.all([admin.getStats(), admin.getAnalytics()]);
        setStats(statsRes.data);
        setAnalytics(analyticsRes.data);
      } catch {} finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="flex items-center gap-3 text-surface-400"><FiRefreshCw className="w-5 h-5 animate-spin" /> Loading admin...</div></div>;
  }

  return (
    <div className="min-h-screen bg-surface-950">
      <nav className="glass border-b border-surface-700/50 h-14 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-surface-400 hover:text-white"><FiArrowLeft className="w-5 h-5" /></Link>
          <span className="font-semibold">Admin Panel</span>
        </div>
        <div className="flex gap-1">
          {['overview', 'analytics', 'users'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-1.5 rounded-lg text-sm capitalize ${tab === t ? 'bg-primary-500/20 text-primary-400' : 'text-surface-400 hover:text-white'}`}>{t}</button>
          ))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {tab === 'overview' && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { icon: FiUsers, label: 'Users', value: stats?.stats?.totalUsers || 0, color: 'text-blue-400 bg-blue-500/10' },
                { icon: FiBox, label: 'Projects', value: stats?.stats?.totalProjects || 0, color: 'text-purple-400 bg-purple-500/10' },
                { icon: FiMessageSquare, label: 'Chat Sessions', value: stats?.stats?.totalChats || 0, color: 'text-primary-400 bg-primary-500/10' },
                { icon: FiDownload, label: 'Exports', value: stats?.stats?.totalExports || 0, color: 'text-accent-400 bg-accent-500/10' },
              ].map((s) => (
                <div key={s.label} className="glass rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-surface-400 text-sm">{s.label}</span>
                    <div className={`w-10 h-10 rounded-lg ${s.color} flex items-center justify-center`}><s.icon className="w-5 h-5" /></div>
                  </div>
                  <div className="text-2xl font-bold">{s.value}</div>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass rounded-xl p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2"><FiBarChart2 className="w-4 h-4 text-primary-400" /> API Usage</h3>
                {stats?.stats?.usageStats && (
                  <div className="space-y-4">
                    {[
                      { label: 'Chat Requests', value: stats.stats.usageStats.totalChatRequests || 0 },
                      { label: 'CAD Generations', value: stats.stats.usageStats.totalCADGenerations || 0 },
                      { label: 'Exports', value: stats.stats.usageStats.totalExports || 0 },
                    ].map((u) => (
                      <div key={u.label}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-surface-400">{u.label}</span>
                          <span className="font-medium">{u.value.toLocaleString()}</span>
                        </div>
                        <div className="h-2 bg-surface-800 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-500 rounded-full" style={{ width: Math.min(100, (u.value / 1000) * 100) + '%' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass rounded-xl p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2"><FiActivity className="w-4 h-4 text-accent-400" /> Projects by Status</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={stats?.stats?.projectsByStatus || []} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={80} label>
                      {(stats?.stats?.projectsByStatus || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass rounded-xl p-6 mt-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><FiServer className="w-4 h-4 text-primary-400" /> Recent Users</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-surface-500 border-b border-surface-800">
                    <th className="text-left py-3 px-2">Name</th>
                    <th className="text-left py-3 px-2">Email</th>
                    <th className="text-left py-3 px-2">Role</th>
                    <th className="text-left py-3 px-2">Joined</th>
                  </tr></thead>
                  <tbody>
                    {stats?.recentUsers?.map((u) => (
                      <tr key={u._id} className="border-b border-surface-800/50 text-surface-300">
                        <td className="py-3 px-2">{u.name}</td>
                        <td className="py-3 px-2">{u.email}</td>
                        <td className="py-3 px-2"><span className={`px-2 py-0.5 rounded-full text-xs ${u.role === 'admin' ? 'bg-primary-500/20 text-primary-400' : 'bg-surface-800 text-surface-400'}`}>{u.role}</span></td>
                        <td className="py-3 px-2 text-surface-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === 'analytics' && (
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><FiBarChart2 className="w-4 h-4 text-primary-400" /> Daily Activity (Last 30 Days)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics?.dailyStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="_id" tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }} />
                <Bar dataKey="chats" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="messages" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {tab === 'users' && (
          <div className="glass rounded-xl p-6">
            <h3 className="font-semibold mb-4">All Users</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-surface-500 border-b border-surface-800">
                  <th className="text-left py-3 px-2">Name</th>
                  <th className="text-left py-3 px-2">Email</th>
                  <th className="text-left py-3 px-2">Role</th>
                  <th className="text-left py-3 px-2">Chats</th>
                  <th className="text-left py-3 px-2">CAD</th>
                  <th className="text-left py-3 px-2">Exports</th>
                  <th className="text-left py-3 px-2">Status</th>
                </tr></thead>
                <tbody>
                  {stats?.recentUsers?.map((u) => (
                    <tr key={u._id} className="border-b border-surface-800/50 text-surface-300">
                      <td className="py-3 px-2">{u.name}</td>
                      <td className="py-3 px-2">{u.email}</td>
                      <td className="py-3 px-2">{u.role}</td>
                      <td className="py-3 px-2">{u.apiUsage?.chatRequests || 0}</td>
                      <td className="py-3 px-2">{u.apiUsage?.cadGenerations || 0}</td>
                      <td className="py-3 px-2">{u.apiUsage?.exports || 0}</td>
                      <td className="py-3 px-2"><span className={`w-2 h-2 rounded-full inline-block ${u.isActive ? 'bg-accent-400' : 'bg-red-400'}`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
