import React, { useEffect, useState } from 'react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import { useLanguage } from '../i18n/LanguageContext';

interface AppLoadingScreenProps {
  /** Signal when initial app auth/session state is ready */
  isReady: boolean;
  /** Minimum time in ms to keep the splash visible for smooth entrance */
  minDisplayMs?: number;
  /** Safety cap in ms so slow networks never trap users on the loader */
  maxDisplayMs?: number;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({
  isReady,
  minDisplayMs = 1150,
  maxDisplayMs = 2800,
}) => {
  const { t } = useLanguage();
  const [minElapsed, setMinElapsed] = useState(false);
  const [forceDismiss, setForceDismiss] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), minDisplayMs);
    const maxTimer = window.setTimeout(() => setForceDismiss(true), maxDisplayMs);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [minDisplayMs, maxDisplayMs]);

  useEffect(() => {
    if (!mounted || exiting) return;
    if ((isReady && minElapsed) || forceDismiss) {
      setExiting(true);
    }
  }, [isReady, minElapsed, forceDismiss, mounted, exiting]);

  useEffect(() => {
    if (!exiting) return;
    const hideTimer = window.setTimeout(() => setMounted(false), 500);
    return () => window.clearTimeout(hideTimer);
  }, [exiting]);

  if (!mounted) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t.common.loadingAcademy}
      data-testid="app-loading-screen"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#06112C] text-white select-none transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Navy Radial Backdrop & Schematic Blueprint Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#132F73_0%,#0B1F4D_42%,#050E24_100%)]" />
      <div className="absolute inset-0 academy-loader-grid opacity-80" />

      {/* Center Emblem & Precision Circuit Ring */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center max-w-md w-full">
        <div className="relative w-28 h-28 flex items-center justify-center mb-7">
          {/* Soft Ambient Glow */}
          <div className="absolute inset-0 rounded-full bg-emerald-400/20 blur-2xl academy-glow-pulse" />

          {/* Outer Dashed Schematic Ring */}
          <div className="absolute inset-0 rounded-full border border-dashed border-blue-300/30 academy-ring-spin-reverse" />

          {/* Precision Tracer Ring */}
          <div className="absolute inset-1.5 rounded-full border-2 border-white/10 border-t-emerald-400 border-r-sky-400/80 academy-ring-spin" />

          {/* Crisp Logo Container */}
          <div className="relative w-18 h-18 rounded-2xl bg-[#0B1F4D] border border-white/20 shadow-2xl overflow-hidden flex items-center justify-center p-1">
            <img
              src={brandLogoImg}
              alt="Al Amin Hardware Academy"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-xl object-cover"
            />
          </div>
        </div>

        {/* Academy Wordmark */}
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
          Al Amin Hardware Academy
        </h2>
        <p className="mt-1.5 text-[11px] font-mono uppercase tracking-[0.22em] text-emerald-300/95 font-semibold">
          UnlockA2Z · Mobile Repair Lab
        </p>

        {/* Sleek PCB-Trace Progress Bar */}
        <div className="mt-7 w-full max-w-[240px] h-1 rounded-full bg-white/10 overflow-hidden relative">
          <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-sky-300 academy-trace-sweep" />
        </div>

        {/* Localized Status Line */}
        <p className="mt-4 text-xs sm:text-sm text-blue-100/90 font-medium">
          {t.common.loadingAcademy}
        </p>
      </div>

      {/* Quiet Bottom Capabilities Strip */}
      <div className="absolute bottom-7 inset-x-0 px-6 text-center z-10">
        <p className="text-[11px] font-mono text-blue-200/60 tracking-wide">
          {t.common.loadingTagline}
        </p>
      </div>
    </div>
  );
};
