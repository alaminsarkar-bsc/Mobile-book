import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Gift,
  Link2,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { buildPublicShareUrl } from './SharePostModal';

export function appendReferrerParam(
  pathQuery: string,
  referrerUid?: string
): string {
  const cleanRef = (referrerUid || '').trim();
  if (!cleanRef) return pathQuery;
  const normalized = pathQuery.startsWith('?')
    ? pathQuery.slice(1)
    : pathQuery.replace(/^\/?\?/, '');
  const params = new URLSearchParams(normalized);
  if (!params.has('ref')) {
    params.set('ref', cleanRef);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

interface QuickShareLinkButtonProps {
  pathQuery: string;
  title: string;
  subtitle?: string;
  badge?: string;
  shareMessage?: string;
  referrerUid?: string;
  variant?: 'light' | 'dark' | 'compact';
  label?: string;
  className?: string;
}

export const QuickShareLinkButton: React.FC<QuickShareLinkButtonProps> = ({
  pathQuery,
  title,
  subtitle = 'Al Amin Hardware Academy · UnlockA2Z',
  badge = 'SHARE PAGE LINK',
  shareMessage,
  referrerUid,
  variant = 'light',
  label = 'শেয়ার',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [includeRef, setIncludeRef] = useState(true);

  const hasRef = Boolean(referrerUid && referrerUid.trim());

  const shareUrl = useMemo(() => {
    const queryWithRef =
      hasRef && includeRef
        ? appendReferrerParam(pathQuery, referrerUid)
        : pathQuery;
    return buildPublicShareUrl(queryWithRef);
  }, [pathQuery, referrerUid, hasRef, includeRef]);

  const finalMessage = useMemo(() => {
    const head = (shareMessage || `${title} — Al Amin Hardware Academy`).trim();
    return `${head}\n${shareUrl}`;
  }, [shareMessage, title, shareUrl]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) {
      setCopied(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleCopy = async () => {
    let ok = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      } catch {
        ok = copyTextFallback(shareUrl);
      }
    } else {
      ok = copyTextFallback(shareUrl);
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title,
        text: shareMessage || `${title} — Al Amin Hardware Academy`,
        url: shareUrl,
      });
    } catch {
      // Cancelled by user
    }
  };

  const triggerClass =
    variant === 'dark'
      ? 'min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0'
      : variant === 'compact'
        ? 'min-h-[34px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0'
        : 'min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const waHref = `https://wa.me/?text=${encodeURIComponent(finalMessage)}`;
  const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(shareMessage || title)}`;
  const tgHref = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(shareMessage || title)}`;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Share ${title}`}
        title={`Share ${title}`}
        className={`${triggerClass} ${className}`}
      >
        <Share2
          className={`w-3.5 h-3.5 shrink-0 ${
            variant === 'dark' ? 'text-blue-200' : 'text-blue-700'
          }`}
        />
        <span>{label}</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`Share ${title}`}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          >
            <div
              className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden text-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold">
                    {badge}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5 leading-snug">
                    লিংক শেয়ার করুন
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                  }}
                  aria-label="Close share dialog"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                  <p className="text-sm font-bold text-slate-900 leading-snug">
                    {title}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">{subtitle}</p>
                </div>

                {hasRef && (
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={includeRef}
                      onChange={(e) => setIncludeRef(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-emerald-700 shrink-0"
                    />
                    <span className="leading-relaxed">
                      <strong className="text-emerald-900 inline-flex items-center gap-1">
                        <Gift className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>আমার রেফারেল কোড যুক্ত রাখুন</span>
                      </strong>
                      <span className="block text-[11px] text-emerald-800">
                        এই লিংক দিয়ে কেউ অর্ডার করলে আপনি ওয়ালেট বোনাস পাবেন।
                      </span>
                    </span>
                  </label>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    ডিরেক্ট শেয়ার লিংক
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-300 bg-slate-50 text-xs text-slate-700">
                      <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        readOnly
                        value={shareUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        className="w-full bg-transparent outline-none font-mono text-[11px] text-slate-800 allow-select"
                        aria-label="Direct share link"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 text-white ${
                        copied ? 'bg-emerald-700' : 'bg-[#0B1F4D] hover:bg-[#132F73]'
                      }`}
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>কপি হয়েছে</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>কপি</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={fbHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>Facebook</span>
                  </a>
                  <a
                    href={tgHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>Telegram</span>
                  </a>
                </div>

                {canNativeShare && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>অন্য অ্যাপে সরাসরি শেয়ার করুন</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
