import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ApkAuthHandoff} from './components/ApkAuthHandoff.tsx';
import {HANDOFF_APK_AUTH_NONCE_KEY} from './firebase.ts';
import type {BeforeInstallPromptEvent} from './hooks/usePWAInstall.ts';
import {LanguageProvider} from './i18n/LanguageContext.tsx';
import {StaticUiTranslator} from './i18n/StaticUiTranslator.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    window.__deferredPWAInstallPrompt = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event('pwa-prompt-ready'));
  });

  // Lock page/tab zoom on mobile & installed PWA (iOS Safari ignores user-scalable=no)
  const isInsidePdfPinchZone = (target: EventTarget | null) =>
    target instanceof Element && Boolean(target.closest('[data-pdf-pinch-zone="true"]'));

  const blockGesture = (e: Event) => {
    if (isInsidePdfPinchZone(e.target)) return;
    e.preventDefault();
  };
  document.addEventListener('gesturestart', blockGesture, { passive: false });
  document.addEventListener('gesturechange', blockGesture, { passive: false });
  document.addEventListener('gestureend', blockGesture, { passive: false });

  document.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (e.touches.length > 1 && !isInsidePdfPinchZone(e.target)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  let lastTouchEndAt = 0;
  let lastTouchX = 0;
  let lastTouchY = 0;
  document.addEventListener(
    'touchend',
    (e: TouchEvent) => {
      if (e.touches.length > 0 || e.changedTouches.length !== 1) return;
      const target = e.target;
      if (
        !(target instanceof Element) ||
        target.closest('button, a, input, textarea, select, label, [role="button"], [data-pdf-pinch-zone="true"]')
      ) {
        return;
      }
      const now = Date.now();
      const touch = e.changedTouches[0];
      const movedDist = Math.hypot(touch.clientX - lastTouchX, touch.clientY - lastTouchY);
      if (now - lastTouchEndAt > 0 && now - lastTouchEndAt < 280 && movedDist < 36) {
        e.preventDefault();
      }
      lastTouchEndAt = now;
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;
    },
    { passive: false }
  );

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

function getApkAuthHandoffNonce(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const urlNonce = params.get('nonce')?.trim() ?? '';
  if (params.get('apk_auth') === '1' && /^[A-Za-z0-9_-]{16,128}$/.test(urlNonce)) {
    try {
      sessionStorage.setItem(HANDOFF_APK_AUTH_NONCE_KEY, urlNonce);
    } catch {
      // Ignore storage error
    }
    return urlNonce;
  }
  try {
    const stored = sessionStorage.getItem(HANDOFF_APK_AUTH_NONCE_KEY)?.trim() ?? '';
    if (/^[A-Za-z0-9_-]{16,128}$/.test(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage error
  }
  return '';
}

const apkAuthHandoffNonce = getApkAuthHandoffNonce();

createRoot(document.getElementById('root')!).render(
  apkAuthHandoffNonce ? (
    <ApkAuthHandoff nonce={apkAuthHandoffNonce} />
  ) : (
    <LanguageProvider>
      <StaticUiTranslator />
      <App />
    </LanguageProvider>
  )
);
