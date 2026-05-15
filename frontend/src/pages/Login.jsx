import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiArrowRight, FiCpu } from 'react-icons/fi';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center engineering-grid p-6">
      <div className="absolute top-1/3 left-1/3 w-72 h-72 bg-primary-500/5 rounded-full blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 text-2xl font-bold mb-10">
          <span className="text-primary-400">◆</span>
          <span className="gradient-text">AI Copilot</span>
        </Link>

        <div className="glass rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-2">Welcome back</h2>
          <p className="text-surface-400 mb-8">Sign in to your engineering workspace.</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm text-surface-400 mb-2 block">Email</label>
              <div className="relative">
                <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500" />
                <input
                  type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-800 border border-surface-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-primary-500 focus:outline-none transition-colors"
                  placeholder="engineer@company.com" required
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-surface-400 mb-2 block">Password</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500" />
                <input
                  type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-800 border border-surface-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-primary-500 focus:outline-none transition-colors"
                  placeholder="••••••••" required
                />
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full bg-primary-600 hover:bg-primary-500 disabled:opacity-50 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
            >
              {loading ? 'Signing in...' : 'Sign In'} <FiArrowRight />
            </button>
          </form>

          <p className="text-center text-surface-400 text-sm mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-400 hover:text-primary-300 transition-colors">Create one</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
