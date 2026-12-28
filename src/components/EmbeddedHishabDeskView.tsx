import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
} from 'lucide-react';

export const HISHAB_DESK_URL = 'https://alaminsarkar-bsc.github.io/AB-Combo/';

interface EmbeddedHishabDeskViewProps {
  onBack: () => void;
}

function isInsideNativeShell(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /AlAminAcademyAndroid\//i.test(ua) ||
    Boolean((window as unknown as { alAminDesktop?: { isDesktopExe?: boolean } }).alAminDesktop?.isDesktopExe)
  );
}

export const EmbeddedHishabDeskView: React.FC<EmbeddedHishabDeskViewProps> = ({
  onBack,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleReload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const handleToggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => undefined);
    } else if (el.requestFullscreen) {
      void el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => undefined);
    }
  };

  const handleOpenFullSameApp = () => {
    if (isInsideNativeShell()) {
      window.location.href = HISHAB_DESK_URL;
      return;
    }
    const link = document.createElement('a');
    link.href = HISHAB_DESK_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section
      ref={containerRef}
      className={`w-full flex flex-col bg-slate-950 ${
        isFullscreen
          ? 'h-screen'
          : 'h-[calc(100dvh-3.5rem)] md:h-[calc(100dvh-4rem)]'
      }`}
    >
      <div className="bg-[#0B1F4D] text-white border-b border-blue-900/70 px-2.5 sm:px-4 h-11 flex items-center justify-between gap-2 shrink-0 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[32px] px-2.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>Back</span>
          </button>
          <span className="text-xs sm:text-sm font-bold truncate">
            HishabDesk ERP
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            title="Reload"
            aria-label="Reload HishabDesk"
            className="min-h-[32px] min-w-[32px] px-2 rounded-md bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            aria-label="Toggle Fullscreen"
            className="hidden sm:inline-flex min-h-[32px] min-w-[32px] px-2 rounded-md bg-white/10 hover:bg-white/20 text-white items-center justify-center cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={handleOpenFullSameApp}
            className="min-h-[32px] px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Full View</span>
          </button>
        </div>
      </div>

      <div className="relative flex-1 min-h-0 bg-white">
        {loading && (
          <div className="absolute inset-0 z-10 bg-white flex flex-col items-center justify-center gap-2 text-slate-600">
            <Loader2 className="w-7 h-7 text-[#0B1F4D] animate-spin" />
            <span className="text-xs font-semibold">Loading HishabDesk...</span>
          </div>
        )}
        <iframe
          key={reloadKey}
          ref={iframeRef}
          src={HISHAB_DESK_URL}
          title="HishabDesk — Multi-Branch Wholesale, Retail POS & Import ERP"
          onLoad={() => setLoading(false)}
          allow="camera; microphone; clipboard-read; clipboard-write; fullscreen; display-capture"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full h-full border-0 bg-white"
        />
      </div>
    </section>
  );
};
