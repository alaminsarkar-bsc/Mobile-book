import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BellRing,
  Clock,
  Pin,
  Sparkles,
  X,
} from 'lucide-react';
import type { NoticeRecord, NoticeTargetView } from '../types/bookStore';

export function isNoticeExpired(
  notice: Pick<NoticeRecord, 'offerEndsAtMs'>,
  nowMs: number
): boolean {
  return Boolean(notice.offerEndsAtMs > 0 && notice.offerEndsAtMs <= nowMs);
}

export function formatOfferCountdown(
  offerEndsAtMs: number,
  nowMs: number
): string {
  if (!offerEndsAtMs || offerEndsAtMs <= nowMs) return '';
  const totalSec = Math.floor((offerEndsAtMs - nowMs) / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) {
    return `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  }
  return `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
}

export function stripInlineMarkdown(raw: string): string {
  return raw.replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/__([^_\n]+)__/g, '$1');
}

function renderFormattedNoticeText(raw: string): React.ReactNode {
  const parts = raw.split(/(\*\*[^*\n]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface NoticeBoardModalProps {
  isOpen: boolean;
  notices: NoticeRecord[];
  onClose: () => void;
  onNavigate: (target: NoticeTargetView) => void;
}

const TONE_CLASSES: Record<
  NoticeRecord['tone'],
  { card: string; accent: string; badge: string }
> = {
  info: {
    card: 'bg-blue-50/70 border-blue-200',
    accent: 'text-[#0B1F4D]',
    badge: 'bg-blue-100 text-blue-900 border-blue-200',
  },
  emerald: {
    card: 'bg-emerald-50/70 border-emerald-200',
    accent: 'text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  amber: {
    card: 'bg-amber-50/70 border-amber-200',
    accent: 'text-amber-950',
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
  },
};

export const NoticeBoardModal: React.FC<NoticeBoardModalProps> = ({
  isOpen,
  notices,
  onClose,
  onNavigate,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    const now = Date.now();
    setNowMs(now);
    const hasActiveTimer = notices.some((n) => n.offerEndsAtMs > now);
    if (!hasActiveTimer) return;
    const timer = window.setInterval(() => {
      const tick = Date.now();
      setNowMs(tick);
      if (!notices.some((n) => n.offerEndsAtMs > tick)) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, notices]);

  const visibleNotices = notices.filter((n) => !isNoticeExpired(n, nowMs));

  useEffect(() => {
    if (!isOpen) return;
    if (notices.length > 0 && visibleNotices.length === 0) {
      onClose();
    }
  }, [isOpen, notices.length, visibleNotices.length, onClose]);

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

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Academy Notice Board and Live Offers"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BellRing className="w-5 h-5 text-[#0B1F4D] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                Academy Notice Board &amp; Live Offers
              </h2>
              <p className="text-xs text-slate-500">
                Latest batch alerts, flash discounts, and academy updates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notice board"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {visibleNotices.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                No active announcements right now
              </p>
              <p className="text-xs text-slate-500">
                New batch schedules and promo alerts will appear here.
              </p>
            </div>
          ) : (
            visibleNotices.map((notice) => {
              const tone = TONE_CLASSES[notice.tone] || TONE_CLASSES.info;
              const countdown = formatOfferCountdown(notice.offerEndsAtMs, nowMs);
              const hasCta = Boolean(notice.ctaLabel && notice.ctaView);
              const dateLabel = notice.createdAt?.toDate
                ? notice.createdAt.toDate().toLocaleDateString()
                : '';

              return (
                <article
                  key={notice.id}
                  className={`border rounded-xl p-4 sm:p-5 space-y-2.5 ${tone.card}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex items-center gap-2">
                      {notice.isPinned && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold uppercase ${tone.badge}`}
                        >
                          <Pin className="w-3 h-3" />
                          <span>Pinned</span>
                        </span>
                      )}
                      {dateLabel && (
                        <span className="text-slate-500">{dateLabel}</span>
                      )}
                    </div>

                    {countdown && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-slate-900 text-white rounded font-bold tabular-nums">
                        <Clock className="w-3 h-3 text-amber-300" />
                        <span>Ends in {countdown}</span>
                      </span>
                    )}
                  </div>

                  <h3 className={`text-base font-bold ${tone.accent}`}>
                    {notice.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {renderFormattedNoticeText(notice.message)}
                  </p>

                  {hasCta && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigate(notice.ctaView);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                      >
                        <span>{notice.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
