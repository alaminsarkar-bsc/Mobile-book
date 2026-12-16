import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    try {
      registerSW({immediate: true});
    } catch {
      // Ignore service worker registration failures in restricted previews
    }
  } else {
    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      })
      .catch(() => {
        // Ignore cleanup errors
      });
    if ('caches' in window) {
      void caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            if (key.includes('workbox') || key.includes('precache') || key.includes('academy-')) {
              void caches.delete(key);
            }
          }
        })
        .catch(() => {
          // Ignore cache cleanup errors
        });
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
