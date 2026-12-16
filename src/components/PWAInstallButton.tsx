import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner' | 'menuItem';
  apkDownloadUrl?: string;
  mobileDark?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  apkDownloadUrl = '',
  mobileDark = false,
}) => {
  const {
    canNativeInstall,
    isInstalled,
    isIOS,
    isEmbeddedFrame,
    promptInstall,
  } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowGuideModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal]);

  const cleanApkUrl = apkDownloadUrl.trim();
  const hasDirectApk = /^https?:\/\//i.test(cleanApkUrl);

  const currentHref =
    typeof window !== 'undefined' ? window.location.href : '';

  const triggerDirectApkDownload = () => {
    if (!hasDirectApk || typeof document === 'undefined') return;
    const anchor = document.createElement('a');
    anchor.href = cleanApkUrl;
    anchor.download = 'Al-Amin-Academy.apk';
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleAction = async () => {
    // 1. If a hosted .apk file is configured by Admin, trigger instant .apk download
    if (hasDirectApk) {
      triggerDirectApkDownload();
      return;
    }
    // 2. Otherwise trigger Chrome's native 1-click Android WebAPK auto-install prompt
    if (canNativeInstall) {
      const result = await promptInstall();
      if (result !== 'unavailable') return;
    }
    // 3. Fallback when browser suppresses auto-prompt (e.g. iframe preview or iOS Safari)
    setShowGuideModal(true);
  };

  const modalContent =
    showGuideModal && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install Al Amin Academy App"
            onClick={() => setShowGuideModal(false)}
            className="fixed inset-0 z-[100] bg-slate-900/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-md max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-4 bg-[#0B1F4D] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Smartphone className="w-5 h-5 text-blue-200 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold truncate">
                      Install Al Amin Academy App
                    </h3>
                    <p className="text-[11px] text-blue-200 truncate">
                      ফোনের হোম স্ক্রিনে অ্যাপ ইনস্টল করুন
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-full hover:bg-white/15 text-white cursor-pointer shrink-0"
                  aria-label="Close install popup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto text-xs sm:text-sm text-slate-700 pb-safe">
                {canNativeInstall && !isInstalled && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-emerald-950">
                        Instant App Install Ready
                      </p>
                      <p className="text-xs text-emerald-800">
                        নিচের বাটনে চাপলেই অটোমেটিক ফোনে অ্যাপ ইনস্টল হবে।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void promptInstall()}
                      className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-md cursor-pointer shrink-0"
                    >
                      Install Now
                    </button>
                  </div>
                )}

                {isEmbeddedFrame && !canNativeInstall && !isInstalled && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2.5">
                    <p className="font-bold text-amber-950">
                      নতুন Chrome ট্যাবে খুললে অটো-ইনস্টল কাজ করবে
                    </p>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      প্রিভিউ ফ্রেমের ভেতর ব্রাউজার সরাসরি অ্যাপ ইনস্টল আটকে রাখে।
                      নিচের বাটনে ট্যাপ করে ফুল ব্রাউজার ট্যাবে খুললে ১ ক্লিকেই
                      অ্যাপ ইনস্টল হবে।
                    </p>
                    {currentHref && (
                      <a
                        href={currentHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-bold rounded-md"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open in Browser to Auto-Install</span>
                      </a>
                    )}
                  </div>
                )}

                <div className="border border-slate-200 rounded-lg p-4 space-y-2 bg-slate-50">
                  <p className="font-mono text-[11px] uppercase font-bold text-[#0B1F4D]">
                    Android Chrome (1-Tap Install)
                  </p>
                  <ol className="list-decimal pl-4 space-y-1 text-xs leading-relaxed text-slate-700">
                    <li>
                      ফোনের <strong>Google Chrome</strong> ব্রাউজারে এই অ্যাপটি
                      খুলুন।
                    </li>
                    <li>
                      উপরে ডানদিকের <strong>⋮ (Three Dots)</strong> মেনু থেকে{' '}
                      <strong>&ldquo;Install app&rdquo;</strong> চাপুন।
                    </li>
                    <li>
                      কয়েক সেকেন্ডের মধ্যেই ফোনে পূর্ণাঙ্গ Android অ্যাপ হিসেবে
                      ইনস্টল হয়ে যাবে।
                    </li>
                  </ol>
                </div>

                {isIOS && (
                  <div className="border border-slate-200 rounded-lg p-4 space-y-2 bg-slate-50">
                    <p className="font-mono text-[11px] uppercase font-bold text-slate-800">
                      iPhone / iPad (Safari)
                    </p>
                    <p className="text-xs flex flex-wrap items-center gap-1 leading-relaxed">
                      Safari-র নিচে{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                        <Share className="w-3.5 h-3.5" /> Share
                      </span>{' '}
                      বাটনে চাপুন এবং <strong>Add to Home Screen</strong> সিলেক্ট
                      করুন।
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {variant === 'banner' ? (
        isInstalled && !hasDirectApk ? null : (
          <div className="bg-[#0B1F4D] text-white rounded-lg p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-900">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-blue-200" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold">
                  Official Mobile App
                </p>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  মোবাইলে Al Amin Academy অ্যাপ ইনস্টল করুন
                </h3>
                <p className="text-xs sm:text-sm text-blue-100/85 mt-1 leading-relaxed">
                  ১ ক্লিকেই ফোনে ইনস্টল করে বই, সফটওয়্যার শপ, লাইভ ট্রেনিং ও
                  ভিডিও কোর্স সরাসরি Android অ্যাপের মতো ব্যবহার করুন।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {hasDirectApk && (
                <a
                  href={cleanApkUrl}
                  download="Al-Amin-Academy.apk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Android .APK</span>
                </a>
              )}
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    if (canNativeInstall) {
                      void promptInstall();
                    } else {
                      setShowGuideModal(true);
                    }
                  }}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-blue-50 text-[#0B1F4D] text-xs sm:text-sm font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {canNativeInstall ? 'Auto Install App' : 'Install App'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )
      ) : variant === 'menuItem' ? (
        <button
          type="button"
          onClick={() => void handleAction()}
          className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-[#0B1F4D] bg-emerald-50 hover:bg-emerald-100 cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Download className="w-4 h-4 text-emerald-700" />
            <span>
              {hasDirectApk
                ? 'Download Android .APK'
                : canNativeInstall
                ? 'Install Android App'
                : 'Install App'}
            </span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-emerald-700" />
        </button>
      ) : mobileDark ? (
        isInstalled && !hasDirectApk ? null : (
          <button
            type="button"
            onClick={() => void handleAction()}
            aria-label={hasDirectApk ? 'Download Android APK' : 'Install App'}
            title={hasDirectApk ? 'Download Android .APK' : 'Install App'}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
          >
            <Download className="w-[18px] h-[18px]" />
          </button>
        )
      ) : (
        <button
          type="button"
          onClick={() => void handleAction()}
          aria-label={hasDirectApk ? 'Download Android APK' : 'Install Android App'}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-emerald-600/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-emerald-700" />
          <span className="hidden lg:inline">
            {hasDirectApk
              ? 'Download APK'
              : canNativeInstall
              ? 'Install App'
              : 'Get App'}
          </span>
        </button>
      )}

      {modalContent}
    </>
  );
};
