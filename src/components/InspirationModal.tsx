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
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-emerald-200/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-br from-[#0B1F4D] via-[#0F2F5E] to-[#065F46] text-white px-5 py-5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3 pr-8">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                {config.eyebrow && (
                  <p className="text-[11px] font-semibold tracking-wide text-emerald-200">
                    {config.eyebrow}
                  </p>
                )}
                {previewBadge && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-400/25 text-amber-100 border border-amber-300/40">
                    Admin Preview
                  </span>
                )}
              </div>
              <h2
                id="inspiration-modal-title"
                className="text-lg sm:text-xl font-bold leading-snug text-white"
              >
                {config.heading}
              </h2>
              {config.subtitle && (
                <p className="text-xs sm:text-[13px] text-blue-100/90 mt-1.5 leading-relaxed">
                  {config.subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Hadith & Quote List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 space-y-3 bg-slate-50/70">
          {config.items.map((item, idx) => (
            <div
              key={`${idx}-${item.title}`}
              className="bg-white border border-slate-200 border-l-4 border-l-emerald-600 rounded-xl p-3.5 sm:p-4 shadow-sm"
            >
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  {item.title && (
                    <p className="text-xs font-bold text-[#0B1F4D]">
                      {item.title}
                    </p>
                  )}
                  <p className="text-sm sm:text-[15px] text-slate-800 font-medium leading-relaxed">
                    “{item.text}”
                  </p>
                  {item.source && (
                    <p className="text-[11px] font-semibold text-emerald-700 pt-0.5">
                      — {item.source}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}

          {config.closingQuote && (
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-[13px] font-semibold text-emerald-950 leading-relaxed">
                {config.closingQuote}
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 sm:px-6 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {config.skipLabel || 'Skip করুন'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            <span>{config.closeLabel || 'পড়েছি, বন্ধ করুন'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
