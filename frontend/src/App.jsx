import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import useAuthStore from './store/authStore';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ChatInterface from './pages/ChatInterface';
import ProjectView from './pages/ProjectView';
import ThreeViewer from './pages/ThreeViewer';
import AdminPanel from './pages/AdminPanel';
import ReverseEngineering from './pages/ReverseEngineering';

function PrivateRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  return token ? children : <Navigate to="/login" />;
}

function AdminRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  return user?.role === 'admin' ? children : <Navigate to="/dashboard" />;
}

export default function App() {
  const loadUser = useAuthStore((s) => s.loadUser);

  useEffect(() => { loadUser(); }, []);

  return (
    <div className="min-h-screen bg-surface-950 text-white">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/chat" element={<PrivateRoute><ChatInterface /></PrivateRoute>} />
        <Route path="/chat/:sessionId" element={<PrivateRoute><ChatInterface /></PrivateRoute>} />
        <Route path="/project/:id" element={<PrivateRoute><ProjectView /></PrivateRoute>} />
        <Route path="/viewer/:modelId" element={<PrivateRoute><ThreeViewer /></PrivateRoute>} />
        <Route path="/reverse-engineering" element={<PrivateRoute><ReverseEngineering /></PrivateRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
      </Routes>
    </div>
  );
}
