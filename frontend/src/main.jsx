import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

window.addEventListener('error', (e) => {
  if (e.message && (e.message.includes('image.png') || e.message.includes('image input') || e.message.includes('does not support'))) {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }
});
window.addEventListener('unhandledrejection', (e) => {
  if (e.reason && (String(e.reason).includes('image.png') || String(e.reason).includes('does not support'))) {
    e.preventDefault();
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#1e293b',
            color: '#f1f5f9',
            border: '1px solid #334155',
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
