import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner';
  apkDownloadUrl?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  apkDownloadUrl = '',
}) => {
  const { canNativeInstall, isInstalled, isIOS, promptInstall } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const cleanApkUrl = apkDownloadUrl.trim();
  const hasDirectApk = /^https?:\/\//i.test(cleanApkUrl);

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleAction = async () => {
    if (canNativeInstall) {
      const result = await promptInstall();
      if (result !== 'unavailable') return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    if (!currentOrigin) return;
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
      {variant === 'banner' ? (
        <div className="bg-[#0B1F4D] text-white rounded-lg p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-900">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-blue-200" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold">
                Android App &amp; APK Support
              </p>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                {isInstalled
                  ? 'Al Amin Academy App Installed'
                  : 'মোবাইলে অ্যাপ হিসেবে ইনস্টল করুন অথবা Android APK তৈরি করুন'}
              </h3>
              <p className="text-xs sm:text-sm text-blue-100/85 mt-1 leading-relaxed">
                Android Chrome থেকে সরাসরি ১ ক্লিকে <strong>App / WebAPK</strong>{' '}
                হিসেবে ফোনের হোম স্ক্রিনে ইনস্টল করতে পারবেন, অথবা প্লে-স্টোর /
                শেয়ারের জন্য live URL দিয়ে <strong>Android .APK</strong>{' '}
                প্যাকেজ তৈরি করতে পারবেন।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {hasDirectApk && (
              <a
                href={cleanApkUrl}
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
                onClick={() => void handleAction()}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-blue-50 text-[#0B1F4D] text-xs sm:text-sm font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>
                  {canNativeInstall ? 'Install Android App' : 'Install App'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-4 h-4" />
              <span>APK Export Guide</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void handleAction()}
          aria-label="Install Android App or Export APK"
          className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#0B1F4D]" />
          <span className="hidden lg:inline">
            {isInstalled ? 'APK Guide' : 'Get App'}
          </span>
        </button>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-lg w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#0B1F4D]" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Mobile App Install &amp; Android APK Guide
                  </h3>
                  <p className="text-[11px] font-mono text-slate-500">
                    PWA WebAPK · iOS Home Screen · Signed .APK Package
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded hover:bg-slate-200 text-slate-500 cursor-pointer"
                aria-label="Close app guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs sm:text-sm text-slate-700 pb-safe">
              {hasDirectApk && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-emerald-950">
                      Direct Android .APK File Available
                    </p>
                    <p className="text-xs text-emerald-800">
                      অফিসিয়াল .APK ফাইল সরাসরি ফোনে ডাউনলোড করে ইনস্টল করুন।
                    </p>
                  </div>
                  <a
                    href={cleanApkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-md shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .APK</span>
                  </a>
                </div>
              )}

              {canNativeInstall && !isInstalled && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-emerald-950">
                      Instant Install Ready
                    </p>
                    <p className="text-xs text-emerald-800">
                      আপনার ব্রাউজারে সরাসরি App ইনস্টল সমর্থিত আছে।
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

              <div className="border border-slate-200 rounded-md p-4 space-y-2">
                <p className="font-mono text-[11px] uppercase font-bold text-blue-700">
                  Method 1 · Direct Android Chrome Install (WebAPK)
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-xs leading-relaxed">
                  <li>
                    Android ফোনে <strong>Google Chrome</strong> দিয়ে এই সাইটটি
                    খুলুন (Full Screen)।
                  </li>
                  <li>
                    উপরে ডানদিকের <strong>⋮ (Three Dots)</strong> মেনুতে ক্লিক
                    করে <strong>&ldquo;Install app&rdquo;</strong> বা{' '}
                    <strong>&ldquo;Add to Home screen&rdquo;</strong> দিন।
                  </li>
                  <li>
                    Chrome সাথে সাথে নেটিভ WebAPK ইনস্টল করে দেবে এবং অ্যাপ
                    ড্রয়ারে আইকন চলে আসবে।
                  </li>
                </ol>
              </div>

              {isIOS && (
                <div className="border border-slate-200 rounded-md p-4 space-y-2 bg-slate-50">
                  <p className="font-mono text-[11px] uppercase font-bold text-slate-800">
                    iPhone / iPad (Safari) Install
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

              <div className="border border-slate-200 rounded-md p-4 space-y-2.5 bg-slate-50">
                <p className="font-mono text-[11px] uppercase font-bold text-[#0B1F4D]">
                  Method 2 · Generate Downloadable .APK File (PWABuilder)
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  এই প্রজেক্টটি সম্পূর্ণ <strong>PWA Manifest + Service Worker</strong>{' '}
                  রেডি করা হয়েছে। সরাসরি শেয়ার করার জন্য{' '}
                  <strong>.apk</strong> ফাইল বানাতে চাইলে অ্যাপটি Publish
                  করার পর লাইভ HTTPS URL দিয়ে নিচের ধাপ অনুসরণ করুন:
                </p>
                <ol className="list-decimal pl-4 space-y-1 text-xs leading-relaxed text-slate-700">
                  <li>
                    উপরের Publish বাটনে ক্লিক করে ওয়েবসাইটটি লাইভ HTTPS লিংকে
                    পাবলিশ করুন।
                  </li>
                  <li>
                    <a
                      href="https://www.pwabuilder.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 font-semibold underline inline-flex items-center gap-1"
                    >
                      <span>pwabuilder.com</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>{' '}
                    ওপেন করে আপনার লাইভ URL পেস্ট করুন এবং{' '}
                    <strong>Start</strong> দিন।
                  </li>
                  <li>
                    <strong>Package for Stores → Android</strong> সিলেক্ট করে
                    Google Play AAB ও সরাসরি ইনস্টলযোগ্য{' '}
                    <strong>signed .apk</strong> ডাউনলোড করুন।
                  </li>
                </ol>
                {currentOrigin && (
                  <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded px-3 py-2 text-[11px] font-mono">
                    <span className="truncate text-slate-700">
                      {currentOrigin}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl()}
                      className="inline-flex items-center gap-1 text-blue-700 font-semibold shrink-0 cursor-pointer"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
