import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import type {BeforeInstallPromptEvent} from './hooks/usePWAInstall.ts';
import {LanguageProvider} from './i18n/LanguageContext.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    window.__deferredPWAInstallPrompt = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event('pwa-prompt-ready'));
  });

  if ('serviceWorker' in navigator) {
    if (import.meta.env.PROD) {
      try {
        registerSW({immediate: true});
      } catch {
        // Ignore service worker registration failures in restricted previews
      }
    } else {
      // Remove any broken dev-sw/workbox SWs and register a safe pass-through SW so PWA install works cleanly in dev without intercepting Vite modules
      void navigator.serviceWorker
        .getRegistrations()
        .then(async (registrations) => {
          for (const registration of registrations) {
            const scriptUrl = registration.active?.scriptURL || '';
            if (!scriptUrl.endsWith('/dev-pwa-sw.js')) {
              await registration.unregister();
            }
          }
          try {
            await navigator.serviceWorker.register('./dev-pwa-sw.js', {
              scope: './',
            });
          } catch {
            // Ignore SW registration failure in sandboxed iframes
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
              if (
                key.includes('workbox') ||
                key.includes('precache') ||
                key.includes('academy-')
              ) {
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
}

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>
);
