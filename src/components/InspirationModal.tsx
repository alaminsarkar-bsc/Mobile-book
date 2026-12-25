import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, CheckCircle2, Sparkles, X } from 'lucide-react';
import type { SiteInspirationConfig } from '../types/bookStore';

interface InspirationModalProps {
  isOpen: boolean;
  config: Omit<SiteInspirationConfig, 'updatedAt'>;
  onClose: () => void;
  onSkip: () => void;
  previewBadge?: boolean;
}

export const InspirationModal: React.FC<InspirationModalProps> = ({
  isOpen,
  config,
  onClose,
  onSkip,
  previewBadge = false,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspiration-modal-title"
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg sm:max-w-[560px] max-h-[90vh] flex flex-col rounded-[26px] bg-gradient-to-b from-[#FFFEFA] via-[#FFFDF6] to-[#F8F6EE] shadow-[0_28px_80px_-20px_rgba(2,18,44,0.6)] border border-amber-300/70 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top ornamental emerald-navy accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0B1F4D] via-[#0F766E] to-[#B45309] shrink-0" />

        {/* Subtle inner framed edge */}
        <div className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-emerald-900/10" />

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-emerald-50 text-slate-500 hover:text-emerald-900 border border-slate-200/80 shadow-xs flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Scrollable unified card canvas */}
        <div className="relative flex-1 overflow-y-auto px-6 pt-7 pb-5 sm:px-9 sm:pt-8 sm:pb-6 text-center">
          {/* Emblem & Header inside the single card */}
          <div className="mx-auto mb-3.5 w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0B1F4D] to-[#065F46] text-amber-200 shadow-md ring-4 ring-emerald-700/10 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mb-1.5">
            {config.eyebrow && (
              <p className="text-[11px] font-bold tracking-[0.06em] text-emerald-800">
                {config.eyebrow}
              </p>
            )}
            {previewBadge && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                Admin Preview
              </span>
            )}
          </div>

          <h2
            id="inspiration-modal-title"
            className="text-xl sm:text-[22px] font-bold leading-snug text-[#0B1F4D] px-4"
          >
            {config.heading}
          </h2>

          {config.subtitle && (
            <p className="text-xs sm:text-[13px] text-slate-600 mt-1.5 leading-relaxed max-w-md mx-auto">
              {config.subtitle}
            </p>
          )}

          {/* Delicate top ornament divider */}
          <div className="flex items-center justify-center gap-3 my-5">
            <span className="h-px flex-1 max-w-[96px] bg-gradient-to-r from-transparent to-amber-400/70" />
            <span className="w-1.5 h-1.5 rotate-45 bg-emerald-700" />
            <span className="h-px flex-1 max-w-[96px] bg-gradient-to-l from-transparent to-amber-400/70" />
          </div>

          {/* All Hadiths & verses flowing together inside one card */}
          <div className="max-w-md mx-auto">
            {config.items.map((item, idx) => (
              <React.Fragment key={`${idx}-${item.title}`}>
                {idx > 0 && (
                  <div className="flex items-center justify-center gap-2.5 my-4">
                    <span className="h-px w-12 bg-emerald-900/12" />
                    <span className="w-1 h-1 rotate-45 bg-amber-600/60" />
                    <span className="h-px w-12 bg-emerald-900/12" />
                  </div>
                )}
                <div className="px-1">
                  {item.title && (
                    <p className="text-[11px] font-bold tracking-wide text-amber-800 mb-1">
                      {item.title}
                    </p>
                  )}
                  <p className="text-[14.5px] sm:text-[15.5px] font-medium text-slate-800 leading-[1.7]">
                    “{item.text}”
                  </p>
                  {item.source && (
                    <p className="text-[11.5px] font-semibold text-emerald-800/90 mt-1">
                      — {item.source}
                    </p>
                  )}
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* Closing motivational note woven into the bottom of the card */}
          {config.closingQuote && (
            <div className="mt-6 pt-4 border-t border-emerald-800/15 max-w-md mx-auto">
              <div className="inline-flex items-center gap-1.5 text-emerald-800 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[11px] font-bold tracking-wide">
                  আমাদের প্রত্যাশা
                </span>
              </div>
              <p className="text-[13px] sm:text-[13.5px] font-semibold text-[#0B1F4D] leading-relaxed">
                {config.closingQuote}
              </p>
            </div>
          )}
        </div>

        {/* Clean card footer actions */}
        <div className="relative z-10 px-5 py-3.5 sm:px-7 bg-white/80 backdrop-blur-xs border-t border-emerald-900/10 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100/90 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {config.skipLabel || 'Skip করুন'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B1F4D] to-[#065F46] hover:opacity-95 text-white text-xs sm:text-sm font-semibold shadow-sm transition-opacity cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{config.closeLabel || 'পড়েছি, বন্ধ করুন'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
