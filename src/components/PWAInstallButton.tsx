import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  Download,
  ExternalLink,
  Laptop,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  fetchLatestAppRelease,
  isManagedGitHubReleaseUrl,
} from '../services/appReleaseService';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner' | 'menuItem';
  apkDownloadUrl?: string;
  exeDownloadUrl?: string;
  mobileDark?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  apkDownloadUrl = '',
  exeDownloadUrl = '',
  mobileDark = false,
}) => {
  const {
    canNativeInstall,
    isInstalled,
    isIOS,
    isAndroid,
    isDesktop,
    isEmbeddedFrame,
    promptInstall,
  } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [resolvedApkUrl, setResolvedApkUrl] = useState('');
  const [resolvedApkFileName, setResolvedApkFileName] = useState(
    'Al-Amin-Hardware-Academy-v5.0.21.apk'
  );
  const [resolvedExeUrl, setResolvedExeUrl] = useState('');
  const [resolvedExeFileName, setResolvedExeFileName] = useState(
    'Al-Amin-Hardware-Academy-Setup.exe'
  );

  const isRunningDesktopExe =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { alAminDesktop?: { isDesktopExe?: boolean } })
        .alAminDesktop?.isDesktopExe
    );

  useEffect(() => {
    let cancelled = false;
    const rawApk = apkDownloadUrl.trim();
    const rawExe = exeDownloadUrl.trim();

    if (isManagedGitHubReleaseUrl(rawApk)) {
      void fetchLatestAppRelease('android').then((release) => {
        if (!cancelled && release?.downloadUrl) {
          setResolvedApkUrl(release.downloadUrl);
          setResolvedApkFileName(release.fileName);
        }
      });
    } else {
      setResolvedApkUrl('');
      setResolvedApkFileName('Al-Amin-Hardware-Academy.apk');
    }

    if (isManagedGitHubReleaseUrl(rawExe)) {
      void fetchLatestAppRelease('windows').then((release) => {
        if (!cancelled && release?.downloadUrl) {
          setResolvedExeUrl(release.downloadUrl);
          setResolvedExeFileName(release.fileName);
        }
      });
    } else {
      setResolvedExeUrl('');
      setResolvedExeFileName('Al-Amin-Hardware-Academy-Setup.exe');
    }

    return () => {
      cancelled = true;
    };
  }, [apkDownloadUrl, exeDownloadUrl]);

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

  const cleanApkUrl = (resolvedApkUrl || apkDownloadUrl).trim();
  const hasDirectApk = /^https:\/\//i.test(cleanApkUrl);
  const preferDirectApk = hasDirectApk && isAndroid;

  const cleanExeUrl = (resolvedExeUrl || exeDownloadUrl).trim();
  const hasDirectExe = /^https:\/\//i.test(cleanExeUrl);
  const preferDirectExe = hasDirectExe && isDesktop;

  const currentHref =
    typeof window !== 'undefined' ? window.location.href : '';

  const triggerDirectFileDownload = (url: string, filename: string) => {
    if (!url || typeof document === 'undefined') return;
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleAction = async () => {
    // 1. On Windows/Desktop, if a hosted PC .exe installer is configured by Admin, download it directly
    if (preferDirectExe) {
      let targetUrl = cleanExeUrl;
      let targetFile = resolvedExeFileName;
      if (!resolvedExeUrl && isManagedGitHubReleaseUrl(exeDownloadUrl)) {
        const latest = await fetchLatestAppRelease('windows');
        if (latest?.downloadUrl) {
          targetUrl = latest.downloadUrl;
          targetFile = latest.fileName;
          setResolvedExeUrl(latest.downloadUrl);
          setResolvedExeFileName(latest.fileName);
        }
      }
      triggerDirectFileDownload(targetUrl, targetFile);
      return;
    }
    // 2. On Android phones, if a hosted .apk is configured by Admin, offer direct .apk download
    if (preferDirectApk) {
      let targetUrl = cleanApkUrl;
      let targetFile = resolvedApkFileName;
      if (!resolvedApkUrl && isManagedGitHubReleaseUrl(apkDownloadUrl)) {
        const latest = await fetchLatestAppRelease('android');
        if (latest?.downloadUrl) {
          targetUrl = latest.downloadUrl;
          targetFile = latest.fileName;
          setResolvedApkUrl(latest.downloadUrl);
          setResolvedApkFileName(latest.fileName);
        }
      }
      triggerDirectFileDownload(targetUrl, targetFile);
      return;
    }
    // 3. Trigger Chrome/Edge native 1-click PWA install prompt (Desktop & Android)
    if (canNativeInstall) {
      const result = await promptInstall();
      if (result !== 'unavailable') return;
    }
    // 4. Fallback guide modal when browser suppresses auto-prompt (e.g. iframe preview, iOS Safari, or manual Desktop menu)
    setShowGuideModal(true);
  };

  if (isRunningDesktopExe) {
    return null;
  }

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
                  {isDesktop ? (
                    <Laptop className="w-5 h-5 text-blue-200 shrink-0" />
                  ) : (
                    <Smartphone className="w-5 h-5 text-blue-200 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold truncate">
                      Install Al Amin Academy App
                    </h3>
                    <p className="text-[11px] text-blue-200 truncate">
                      {isDesktop
                        ? 'কম্পিউটার / ল্যাপটপে Desktop App ইনস্টল করুন'
                        : 'ফোনের হোম স্ক্রিনে অ্যাপ ইনস্টল করুন'}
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
                {isInstalled && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <p className="font-bold text-emerald-950">
                      অ্যাপ ইতিমধ্যেই ইনস্টল করা আছে
                    </p>
                    <p className="text-xs text-emerald-800 mt-1">
                      আপনি এখন Al Amin Hardware Academy অ্যাপ মুডেই ব্যবহার করছেন।
                    </p>
                  </div>
                )}

                {hasDirectExe && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#0B1F4D]">
                        Windows PC Setup (.EXE) Ready
                      </p>
                      <p className="text-xs text-slate-700">
                        সরাসরি Windows পিসির জন্য আসল .EXE সফটওয়্যার ডাউনলোড করুন।
                      </p>
                    </div>
                    <a
                      href={cleanExeUrl}
                      download={resolvedExeFileName}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-bold rounded-md shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .EXE</span>
                    </a>
                  </div>
                )}

                {canNativeInstall && !isInstalled && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-emerald-950">
                        Instant App Install Ready
                      </p>
                      <p className="text-xs text-emerald-800">
                        নিচের বাটনে ক্লিক করলেই ১ ক্লিকে অ্যাপ ইনস্টল হবে।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await promptInstall();
                        if (res === 'accepted') setShowGuideModal(false);
                      }}
                      className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-md cursor-pointer shrink-0"
                    >
                      Install Now
                    </button>
                  </div>
                )}

                {isEmbeddedFrame && !canNativeInstall && !isInstalled && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2.5">
                    <p className="font-bold text-amber-950">
                      নতুন Chrome / Edge ট্যাবে খুললে ১ ক্লিকেই ইনস্টল হবে
                    </p>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      AI Studio প্রিভিউ ফ্রেমের ভেতর ব্রাউজার নিরাপত্তার কারণে সরাসরি
                      Desktop/Mobile অ্যাপ ইনস্টল পপআপ আটকে রাখে। নিচের বাটনে
                      ক্লিক করে সরাসরি ব্রাউজার ট্যাবে খুলুন।
                    </p>
                    {currentHref && (
                      <a
                        href={currentHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-bold rounded-md"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Open in Browser to Install App</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Desktop Chrome / Edge Instructions */}
                <div
                  className={`border rounded-lg p-4 space-y-2 ${
                    isDesktop
                      ? 'border-blue-200 bg-blue-50/60'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <p className="font-mono text-[11px] uppercase font-bold text-[#0B1F4D]">
                    Desktop / Laptop (Windows &amp; Mac — Chrome / Edge)
                  </p>
                  <ol className="list-decimal pl-4 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    <li>
                      <strong>Google Chrome</strong> বা{' '}
                      <strong>Microsoft Edge</strong> ব্রাউজারে ওয়েবসাইটটি
                      সরাসরি নতুন ট্যাবে খুলুন।
                    </li>
                    <li>
                      &ldquo;Create shortcut&rdquo; না দিয়ে অ্যাড্রেস বারের
                      ডানদিকে থাকা <strong>Install App (⊕ / মনিটর আইকন)</strong>{' '}
                      অথবা <strong>⋮ → Cast, save, and share → Install page as app...</strong>{' '}
                      ক্লিক করুন — তাহলে লিংক না হয়ে আলাদা উইন্ডোতে অ্যাপ হিসেবে
                      ওপেন হবে।
                    </li>
                  </ol>
                </div>

                {/* Android Instructions */}
                <div className="border border-slate-200 rounded-lg p-4 space-y-2 bg-slate-50">
                  <p className="font-mono text-[11px] uppercase font-bold text-[#0B1F4D]">
                    Android Phone (Chrome 1-Tap Install)
                  </p>
                  <ol className="list-decimal pl-4 space-y-1 text-xs leading-relaxed text-slate-700">
                    <li>
                      ফোনের <strong>Google Chrome</strong> ব্রাউজারে এই সাইটটি
                      খুলুন।
                    </li>
                    <li>
                      উপরে ডানদিকের <strong>⋮ (Three Dots)</strong> মেনু থেকে{' '}
                      <strong>&ldquo;Install app&rdquo;</strong> চাপুন।
                    </li>
                    <li>
                      কয়েক সেকেন্ডের মধ্যেই ফোনে পূর্ণাঙ্গ অ্যাপ হিসেবে ইনস্টল
                      হয়ে যাবে।
                    </li>
                  </ol>
                  {hasDirectApk && (
                    <div className="pt-2 border-t border-slate-200">
                      <a
                        href={cleanApkUrl}
                        download={resolvedApkFileName}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Android .APK File</span>
                      </a>
                    </div>
                  )}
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
        isInstalled && !preferDirectApk && !preferDirectExe ? null : (
          <div className="bg-[#0B1F4D] text-white rounded-lg p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-900">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                {isDesktop ? (
                  <Laptop className="w-5 h-5 text-blue-200" />
                ) : (
                  <Smartphone className="w-5 h-5 text-blue-200" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold">
                  Official PC (.EXE) &amp; Mobile App
                </p>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  মোবাইল এবং Windows PC-তে Al Amin Academy অ্যাপ ইনস্টল করুন
                </h3>
                <p className="text-xs sm:text-sm text-blue-100/85 mt-1 leading-relaxed">
                  ১ ক্লিকেই Windows PC (.EXE), Android এবং iPhone-এ অ্যাপ ইনস্টল
                  করে বই, সফটওয়্যার শপ, লাইভ ট্রেনিং ও ভিডিও কোর্স সরাসরি অ্যাপের
                  মতো ব্যবহার করুন।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {preferDirectExe && (
                <a
                  href={cleanExeUrl}
                  download={resolvedExeFileName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold rounded-md transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PC App (.EXE)</span>
                </a>
              )}
              {preferDirectApk && (
                <a
                  href={cleanApkUrl}
                  download={resolvedApkFileName}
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
                    {canNativeInstall
                      ? isDesktop
                        ? 'Install Desktop App'
                        : 'Auto Install App'
                      : 'Install App'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )
      ) : variant === 'menuItem' ? (
        isInstalled && !preferDirectApk && !preferDirectExe ? null : (
          <button
            type="button"
            onClick={() => void handleAction()}
            className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-[#0B1F4D] bg-emerald-50 hover:bg-emerald-100 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Download className="w-4 h-4 text-emerald-700" />
              <span>
                {preferDirectExe
                  ? 'Download PC App (.EXE)'
                  : preferDirectApk
                  ? 'Download Android .APK'
                  : canNativeInstall
                  ? isDesktop
                    ? 'Install Desktop App'
                    : 'Install Android App'
                  : 'Install App'}
              </span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-emerald-700" />
          </button>
        )
      ) : mobileDark ? (
        isInstalled && !preferDirectApk ? null : (
          <button
            type="button"
            onClick={() => void handleAction()}
            aria-label={preferDirectApk ? 'Download Android APK' : 'Install App'}
            title={preferDirectApk ? 'Download Android .APK' : 'Install App'}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
          >
            <Download className="w-[18px] h-[18px]" />
          </button>
        )
      ) : isInstalled && !preferDirectExe ? null : (
        <button
          type="button"
          onClick={() => void handleAction()}
          aria-label={
            preferDirectExe
              ? 'Download PC App (.EXE)'
              : preferDirectApk
              ? 'Download Android APK'
              : isDesktop
              ? 'Install Desktop App'
              : 'Install App'
          }
          title={
            preferDirectExe
              ? 'Download PC App (.EXE)'
              : preferDirectApk
              ? 'Download Android .APK'
              : isDesktop
              ? 'Install Desktop App'
              : 'Install App'
          }
          className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-emerald-600/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-emerald-700" />
          <span className="hidden lg:inline">
            {preferDirectExe
              ? 'PC App (.EXE)'
              : preferDirectApk
              ? 'Download APK'
              : 'Install App'}
          </span>
        </button>
      )}

      {modalContent}
    </>
  );
};
