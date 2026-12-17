import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import './hooks/usePWAInstall';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        window.dispatchEvent(new CustomEvent('radaa:sw-ready'));
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration?.active) {
          window.dispatchEvent(new CustomEvent('radaa:sw-ready'));
        }
      },
    });
  } catch {
    // Service worker registration skipped if blocked by environment
  }
}

createRoot(document.getElementById('root')!).render(<App />);

