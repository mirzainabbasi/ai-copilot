import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiLock, FiArrowRight } from 'react-icons/fi';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const register = useAuthStore((s) => s.register);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="min-h-screen flex items-center justify-center engineering-grid p-6">
      <div className="absolute top-1/4 right-1/4 w-72 h-72 bg-accent-500/5 rounded-full blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 text-2xl font-bold mb-10">
          <span className="text-primary-400">◆</span>
          <span className="gradient-text">AI Copilot</span>
        </Link>

        <div className="glass rounded-2xl p-8">
          <h2 className="text-2xl font-bold mb-2">Create account</h2>
          <p className="text-surface-400 mb-8">Start your engineering AI journey.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { key: 'name', icon: FiUser, type: 'text', placeholder: 'Full name' },
              { key: 'email', icon: FiMail, type: 'email', placeholder: 'engineer@company.com' },
              { key: 'password', icon: FiLock, type: 'password', placeholder: 'Password (min 6 chars)' },
              { key: 'confirmPassword', icon: FiLock, type: 'password', placeholder: 'Confirm password' },
            ].map(({ key, icon: Icon, type, placeholder }) => (
              <div key={key}>
                <div className="relative">
                  <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-500" />
                  <input
                    type={type} value={form[key]} onChange={update(key)}
                    className="w-full bg-surface-800 border border-surface-700 rounded-lg pl-10 pr-4 py-3 text-white focus:border-primary-500 focus:outline-none transition-colors"
                    placeholder={placeholder} required minLength={key === 'password' ? 6 : undefined}
                  />
                </div>
              </div>
            ))}

            <button
              type="submit" disabled={loading}
              className="w-full bg-primary-600 hover:bg-primary-500 disabled:opacity-50 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
            >
              {loading ? 'Creating account...' : 'Create Account'} <FiArrowRight />
            </button>
          </form>

          <p className="text-center text-surface-400 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 transition-colors">Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
