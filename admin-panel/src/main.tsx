import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import App from './App';
import { AuthProvider } from './context/Auth';
import { ToastProvider } from './context/Toast';
import './index.css';

// Scrolling the page over a focused number box must not change its value (rates, limits)
document.addEventListener('wheel', () => {
  const el = document.activeElement;
  if (el instanceof HTMLInputElement && el.type === 'number') el.blur();
}, { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode><ToastProvider><AuthProvider><App /></AuthProvider></ToastProvider></StrictMode>,
);
