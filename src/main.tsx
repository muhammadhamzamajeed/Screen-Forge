import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { DesktopOverlayWindow, type OverlayWindowMode } from './components/DesktopOverlayWindow.tsx';
import './index.css';

function resolveOverlayMode(): OverlayWindowMode | null {
  const hash = window.location.hash;
  if (hash === '#overlay-orb') return 'orb';
  if (hash === '#overlay-clocks') return 'clocks';
  if (hash === '#overlay-widgets') return 'widgets';
  return null;
}

const overlayMode = resolveOverlayMode();

createRoot(document.getElementById('root')!).render(
  overlayMode ? <DesktopOverlayWindow mode={overlayMode} /> : <App />
);
