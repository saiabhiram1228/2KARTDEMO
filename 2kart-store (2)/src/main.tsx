import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Prevent native long-press / right-click context menu on all images to hide URLs & copy options
document.addEventListener('contextmenu', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && (target instanceof HTMLImageElement || target.closest('img') || target.tagName === 'IMG')) {
    e.preventDefault();
  }
}, { capture: true });

// Prevent image dragging, which can also trigger browser download/share/URL callouts
document.addEventListener('dragstart', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && (target instanceof HTMLImageElement || target.closest('img') || target.tagName === 'IMG')) {
    e.preventDefault();
  }
}, { capture: true });

createRoot(document.getElementById('root')!).render(
  <App />
);

