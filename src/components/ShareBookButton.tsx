import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Link2,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import {
  BOOK_ITEM_ID,
  IPHONE_BOOK_ITEM_ID,
  SOFTWARE_BOOK_ITEM_ID,
  type BookId,
} from '../types/bookStore';
import { buildPublicShareUrl } from './SharePostModal';

interface ShareBookButtonProps {
  bookId: BookId;
  bookTitle: string;
  isFree?: boolean;
  priceBdt?: number;
  pageNumber?: number;
  includePageOption?: boolean;
  referrerUid?: string;
  variant?: 'store' | 'reader-light' | 'reader-dark';
  label?: string;
  className?: string;
}

const BOOK_META_LABEL: Record<BookId, string> = {
  [BOOK_ITEM_ID]: 'বই ০১ · হার্ডওয়্যার ও স্কিমেটিক',
  [SOFTWARE_BOOK_ITEM_ID]: 'বই ০২ · সফটওয়্যার ও iOS',
  [IPHONE_BOOK_ITEM_ID]: 'বই ০৩ · আইফোন প্রো এডিশন',
};

const BOOK_ACCENT: Record<BookId, string> = {
  [BOOK_ITEM_ID]: '#0B1F4D',
  [SOFTWARE_BOOK_ITEM_ID]: '#062E2B',
  [IPHONE_BOOK_ITEM_ID]: '#1E3A5F',
};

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

export const ShareBookButton: React.FC<ShareBookButtonProps> = ({
  bookId,
  bookTitle,
  isFree = false,
  priceBdt,
  pageNumber,
  includePageOption = false,
  referrerUid,
  variant = 'store',
  label = 'শেয়ার',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareTarget, setShareTarget] = useState<'book' | 'preview' | 'reviews'>(
    includePageOption ? 'preview' : 'book'
  );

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
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const shareUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set('book', bookId);
    if (shareTarget === 'preview') {
      params.set('read', '1');
      if (includePageOption && pageNumber && pageNumber >= 1) {
        params.set('page', String(pageNumber));
      }
    } else if (shareTarget === 'reviews') {
      params.set('section', 'reviews');
    }
    if (referrerUid && referrerUid.trim()) {
      params.set('ref', referrerUid.trim());
    }
    return buildPublicShareUrl(`?${params.toString()}`);
  }, [bookId, shareTarget, includePageOption, pageNumber, referrerUid]);

  const shareMessage = useMemo(() => {
    const pricePart = isFree
      ? 'সম্পূর্ণ ফ্রি (FREE)!'
      : priceBdt && priceBdt > 0
      ? `মূল্য: ৳${priceBdt}`
      : '';
    const targetNote =
      shareTarget === 'preview'
        ? includePageOption && pageNumber && pageNumber >= 1
          ? ` (ফ্রি প্রিভিউ · পৃষ্ঠা ${pageNumber})`
          : ' (ফ্রি প্রিভিউ পড়ুন)'
        : shareTarget === 'reviews'
        ? ' (ক্রেতাদের রিভিউ দেখুন)'
        : '';
    return `${bookTitle}${targetNote}${pricePart ? ` — ${pricePart}` : ''}\nAl Amin Hardware Academy (UnlockA2Z)\n${shareUrl}`;
  }, [bookTitle, isFree, priceBdt, shareTarget, includePageOption, pageNumber, shareUrl]);

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
    `${bookTitle}${isFree ? ' — সম্পূর্ণ ফ্রি!' : ''}`
  )}`;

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
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: bookTitle,
        text: `${bookTitle} — Al Amin Hardware Academy${isFree ? ' (ফ্রি)' : ''}`,
        url: shareUrl,
      });
    } catch {
      // User cancelled native share sheet
    }
  };

  const triggerClass =
    variant === 'reader-dark'
      ? 'min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors'
      : variant === 'reader-light'
      ? 'min-h-[36px] inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 rounded cursor-pointer whitespace-nowrap shrink-0 transition-colors'
      : 'min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors';

  const accent = BOOK_ACCENT[bookId] || '#0B1F4D';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="বইয়ের লিংক শেয়ার করুন"
        aria-label="Share book"
        className={`${triggerClass} ${className}`}
      >
        <Share2 className="w-4 h-4 shrink-0" />
        <span className={variant === 'store' ? 'inline' : 'hidden xl:inline'}>
          {label}
        </span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Share book"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {BOOK_META_LABEL[bookId]}
                </p>
                <h3 className="text-base font-bold text-slate-900 mt-0.5 leading-snug">
                  বইটি শেয়ার করুন
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close share dialog"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-sm font-bold text-slate-900 leading-snug">
                  {bookTitle}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {isFree
                    ? 'ফ্রি এডিশন · সরাসরি সম্পূর্ণ বই পড়া যাবে'
                    : priceBdt
                    ? `মূল্য: ৳${priceBdt} · ফ্রি স্যাম্পলসহ`
                    : 'Al Amin Hardware Academy · UnlockA2Z'}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  কোন অংশটি শেয়ার করতে চান?
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'book' as const, label: 'বইয়ের পেজ' },
                      {
                        id: 'preview' as const,
                        label:
                          includePageOption && pageNumber
                            ? `প্রিভিউ (পৃ. ${pageNumber})`
                            : 'ফ্রি প্রিভিউ',
                      },
                      { id: 'reviews' as const, label: 'রিভিউ সেকশন' },
                    ]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setShareTarget(opt.id)}
                      className={`min-h-[38px] px-2 py-1.5 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                        shareTarget === opt.id
                          ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  শেয়ার লিংক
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
                      aria-label="Book share link"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 text-white ${
                      copied ? 'bg-emerald-700' : 'hover:opacity-92'
                    }`}
                    style={!copied ? { backgroundColor: accent } : undefined}
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>কপি হয়েছে</span>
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

              <div className="grid grid-cols-3 gap-2 pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Facebook</span>
                </a>
                <a
                  href={telegramHref}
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
                  <span>অন্য অ্যাপে শেয়ার করুন</span>
                </button>
              )}

              {referrerUid && (
                <p className="text-[11px] text-slate-500 text-center">
                  লিংকটিতে আপনার রেফারেল কোড যুক্ত আছে।
                </p>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
