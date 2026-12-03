import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initAutoEventLabelReplacer } from './hooks/useEventLabel';

// Suppress unhandled Firestore quota errors and console logs so app never crashes or shows console flood
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = String(event.reason?.message || event.reason || '');
    if (reason.includes('resource-exhausted') || reason.includes('Quota limit exceeded') || reason.includes('quota')) {
      event.preventDefault();
    }
  });

  const originalConsoleError = console.error;
  console.error = (...args: any[]) => {
    const str = args.map(arg => String(arg)).join(' ');
    if (str.includes('resource-exhausted') || str.includes('Quota limit exceeded') || str.includes('maximum backoff delay')) {
      return;
    }
    originalConsoleError(...args);
  };

  const originalConsoleWarn = console.warn;
  console.warn = (...args: any[]) => {
    const str = args.map(arg => String(arg)).join(' ');
    if (str.includes('resource-exhausted') || str.includes('Quota limit exceeded') || str.includes('maximum backoff delay')) {
      return;
    }
    originalConsoleWarn(...args);
  };
}

// Auto Replace All Courses -> All Events
initAutoEventLabelReplacer();

createRoot(document.getElementById('root')!).render(<App />);

