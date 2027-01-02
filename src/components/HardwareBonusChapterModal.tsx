import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Target,
  X,
} from 'lucide-react';
import type { HardwareBonusChapter } from '../data/hardwareBonusChapters';

interface HardwareBonusChapterModalProps {
  chapter: HardwareBonusChapter | null;
  onClose: () => void;
  onNavigate?: (chapterId: string) => void;
  allChapters?: HardwareBonusChapter[];
  variant?: 'modal' | 'inline';
  zoomMultiplier?: number;
  watermarkText?: string;
  onPrevToCh19?: () => void;
  onBackToToc?: () => void;
}

export const HardwareBonusChapterModal: React.FC<HardwareBonusChapterModalProps> = ({
  chapter,
  onClose,
  onNavigate,
  allChapters = [],
  variant = 'modal',
  zoomMultiplier = 1,
  watermarkText,
  onPrevToCh19,
  onBackToToc,
}) => {
  const isInline = variant === 'inline';
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [checkedQc, setCheckedQc] = useState<Set<number>>(new Set());
  const [openAnswers, setOpenAnswers] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!chapter) return;
    setScrollPct(0);
    setOpenAnswers(new Set());
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [chapter?.id]);

  useEffect(() => {
    if (!chapter || isInline) return;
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
  }, [chapter, isInline, onClose]);

  if (!chapter) return null;
  if (!isInline && typeof document === 'undefined') return null;

  const currentIdx = allChapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = currentIdx > 0 ? allChapters[currentIdx - 1] : null;
  const nextChapter =
    currentIdx >= 0 && currentIdx < allChapters.length - 1
      ? allChapters[currentIdx + 1]
      : null;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) {
      setScrollPct(100);
      return;
    }
    setScrollPct(Math.min(100, Math.round((el.scrollTop / max) * 100)));
  };

  const toggleQc = (idx: number) => {
    setCheckedQc((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleAnswer = (idx: number) => {
    setOpenAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const maxWidthPx = Math.round(Math.max(420, Math.min(1280, 920 * zoomMultiplier)));
  const fontScale = Math.max(0.9, Math.min(1.22, zoomMultiplier));

  const bodyContent = (
    <div
      className={
        isInline
          ? 'w-full min-w-0 max-w-full bg-white border border-[#DCD9CE] rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-x-clip flex flex-col relative'
          : 'w-full sm:max-w-5xl bg-[#F9F8F4] sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[95dvh] flex flex-col overflow-hidden'
      }
      onClick={isInline ? undefined : (e) => e.stopPropagation()}
    >
      {/* Textbook Header */}
      <div className="bg-[#0B1F4D] text-white px-5 py-4 sm:px-7 sm:py-5 flex items-start justify-between gap-3 shrink-0 rounded-t-lg sm:rounded-t-2xl">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>অধ্যায় {chapter.number} · {chapter.category}</span>
            <span className="text-blue-200/80">•</span>
            <span className="text-blue-100">{chapter.equivalentPages}</span>
          </p>
          <h2 className="text-lg sm:text-2xl font-bold leading-snug mt-1">
            {chapter.titleBn}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5">
            {chapter.titleEn}
          </p>
        </div>
        {isInline ? (
          onBackToToc && (
            <button
              type="button"
              onClick={onBackToToc}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-blue-50 text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            >
              সূচিপত্র
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chapter"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Reading Progress Bar */}
      {!isInline && (
        <div className="h-[3px] w-full bg-slate-200 shrink-0" aria-hidden="true">
          <div
            className="h-full bg-amber-500 transition-[width] duration-150"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      )}

      {/* Scrollable Textbook Body */}
      <div
        ref={isInline ? undefined : scrollRef}
        onScroll={isInline ? undefined : handleScroll}
        className={
          isInline
            ? 'bg-[#F9F8F4] px-3.5 py-5 sm:px-7 sm:py-7 space-y-6'
            : 'flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7 space-y-6'
        }
      >
          {/* Intro + Learning Objectives */}
          <div className="bg-white border border-[#E5E2D9] rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-[#0B1F4D] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-[#0B1F4D] uppercase tracking-wide font-mono mb-1.5">
                  ১. ভূমিকা ও গুরুত্ব
                </h3>
                <p className="text-[15px] sm:text-base text-slate-700 leading-[1.85]">
                  {chapter.intro}
                </p>
              </div>
            </div>

            <div className="bg-blue-50/60 border border-blue-100 rounded-lg p-4">
              <p className="text-xs font-bold text-[#0B1F4D] flex items-center gap-1.5 mb-2">
                <Target className="w-4 h-4 shrink-0" />
                <span>এই অধ্যায় শেষে আপনি যা শিখবেন:</span>
              </p>
              <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-slate-700 leading-relaxed">
                {chapter.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Core Sections */}
          {chapter.sections.map((sec) => (
            <article
              key={sec.id}
              className="bg-white border border-[#E5E2D9] rounded-xl overflow-hidden"
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#0B1F4D] text-white">
                      {sec.badge}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {sec.titleEn}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {sec.titleBn}
                  </h3>
                </div>

                {sec.image && (
                  <figure className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
                    <img
                      src={sec.image}
                      alt={sec.imageAlt || sec.titleBn}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="block w-full h-auto max-h-[460px] object-contain mx-auto"
                    />
                    {sec.imageCaption && (
                      <figcaption className="px-3.5 py-2 text-xs text-slate-700 bg-slate-50 border-t border-slate-200 leading-relaxed">
                        {sec.imageCaption}
                      </figcaption>
                    )}
                  </figure>
                )}

                <p className="text-[15px] sm:text-base text-slate-700 leading-[1.85]">
                  {sec.body}
                </p>

                <ul className="space-y-2 pl-4 list-disc text-sm text-slate-800 leading-[1.7]">
                  {sec.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>

                {sec.tip && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-emerald-950 flex items-start gap-2.5 leading-relaxed">
                    <Lightbulb className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                    <span>
                      <strong className="font-bold">টেকনিশিয়ান টিপস:</strong> {sec.tip}
                    </span>
                  </div>
                )}

                {sec.warning && (
                  <div className="bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-rose-950 flex items-start gap-2.5 leading-relaxed">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-1" />
                    <span>
                      <strong className="font-bold">সতর্কতা:</strong> {sec.warning}
                    </span>
                  </div>
                )}
              </div>
            </article>
          ))}

          {/* Interactive 20-Point QC Checklist (Chapter 24) */}
          {chapter.qcChecklist && chapter.qcChecklist.length > 0 && (
            <section className="bg-white border border-[#E5E2D9] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-emerald-50/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <h3 className="text-sm font-bold text-slate-900">
                    ইন্টারঅ্যাক্টিভ ২০-পয়েন্ট ফাইনাল QC চেকলিস্ট
                  </h3>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                    {checkedQc.size} / {chapter.qcChecklist.length} সম্পন্ন
                  </span>
                  {checkedQc.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setCheckedQc(new Set())}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>রিসেট</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {chapter.qcChecklist.map((item, idx) => {
                  const done = checkedQc.has(idx);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleQc(idx)}
                      className={`text-left px-3 py-2.5 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 cursor-pointer transition-colors ${
                        done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950 line-through decoration-emerald-500/60'
                          : 'bg-slate-50/60 hover:bg-slate-100 border-slate-200 text-slate-800'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          done ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                      />
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Reference Tables */}
          {chapter.tables.map((tbl) => (
            <section
              key={tbl.title}
              className="bg-white border border-[#E5E2D9] rounded-xl overflow-hidden"
            >
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-900">{tbl.title}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[540px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600">
                      {tbl.headers.map((h) => (
                        <th key={h} className="py-2.5 px-3.5 font-semibold whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-2.5 px-3.5 align-top leading-relaxed ${
                              cIdx === 0
                                ? 'font-mono font-semibold text-slate-900 min-w-[110px]'
                                : ''
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          {/* Viva / Self-Check Q&A */}
          {chapter.vivaQuestions.length > 0 && (
            <section className="bg-white border border-[#E5E2D9] rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 bg-amber-50/70 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900">
                  বাস্তব ভাইভা ও নিজেকে যাচাই করার প্রশ্নোত্তর
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {chapter.vivaQuestions.map((qa, idx) => {
                  const isOpen = openAnswers.has(idx);
                  return (
                    <div key={qa.question} className="p-4 sm:px-5">
                      <button
                        type="button"
                        onClick={() => toggleAnswer(idx)}
                        className="w-full text-left flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed">
                          প্রশ্ন {idx + 1}: {qa.question}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-[#0B1F4D] bg-blue-50 px-2 py-0.5 rounded">
                          {isOpen ? 'লুকান' : 'উত্তর দেখুন'}
                        </span>
                      </button>
                      {isOpen && (
                        <p className="mt-2.5 pl-3 border-l-2 border-amber-500 text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {qa.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Textbook Footer with Prev / Next Chapter Navigation */}
        <div className="bg-white border-t border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0 rounded-b-lg sm:rounded-b-2xl">
          <div className="flex items-center gap-2 min-w-0">
            {prevChapter && onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate(prevChapter.id)}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline truncate max-w-[160px]">
                  অধ্যায় {prevChapter.number}
                </span>
                <span className="sm:hidden">আগের</span>
              </button>
            ) : onPrevToCh19 ? (
              <button
                type="button"
                onClick={onPrevToCh19}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>অধ্যায় ১৯</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                Al Amin Hardware Academy · Complete Edition
              </span>
            )}
          </div>

          {!isInline && (
            <span className="text-[11px] font-mono text-slate-500 shrink-0 tabular-nums">
              পড়া হয়েছে {scrollPct}%
            </span>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {nextChapter && onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate(nextChapter.id)}
                className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
              >
                <span className="hidden sm:inline truncate max-w-[160px]">
                  পরের: অধ্যায় {nextChapter.number}
                </span>
                <span className="sm:hidden">পরের</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            ) : isInline && onBackToToc ? (
              <button
                type="button"
                onClick={onBackToToc}
                className="min-h-[38px] px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
              >
                সূচিপত্রে ফিরুন
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
              >
                বন্ধ করুন
              </button>
            )}
          </div>
        </div>

      {isInline && watermarkText && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around overflow-hidden rounded-lg"
        >
          <div className="-rotate-24 text-slate-900/[0.04] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
            {watermarkText}
          </div>
          <div className="-rotate-24 text-slate-900/[0.04] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
            {watermarkText}
          </div>
        </div>
      )}
    </div>
  );

  if (isInline) {
    return (
      <div
        className="mx-auto w-full relative"
        style={{
          maxWidth: `${maxWidthPx}px`,
          fontSize: `${Math.round(fontScale * 100)}%`,
        }}
      >
        {bodyContent}
      </div>
    );
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[130] bg-slate-950/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={chapter.titleBn}
      onClick={onClose}
    >
      {bodyContent}
    </div>,
    document.body
  );
};
