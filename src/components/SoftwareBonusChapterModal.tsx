import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Target,
  Terminal,
  X,
} from 'lucide-react';
import type { SoftwareBonusChapter } from '../data/softwareBonusChapters';

interface SoftwareBonusChapterModalProps {
  chapter: SoftwareBonusChapter | null;
  onClose: () => void;
  onNavigate?: (chapterId: string) => void;
  allChapters?: SoftwareBonusChapter[];
  variant?: 'modal' | 'inline';
  zoomMultiplier?: number;
  watermarkText?: string;
  prevPdfChapterLabel?: string;
  onPrevToPdf?: () => void;
  onBackToToc?: () => void;
}

export const SoftwareBonusChapterModal: React.FC<SoftwareBonusChapterModalProps> = ({
  chapter,
  onClose,
  onNavigate,
  allChapters = [],
  variant = 'modal',
  zoomMultiplier = 1,
  watermarkText,
  prevPdfChapterLabel,
  onPrevToPdf,
  onBackToToc,
}) => {
  const isInline = variant === 'inline';
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [checkedQc, setCheckedQc] = useState<Set<number>>(new Set());
  const [openAnswers, setOpenAnswers] = useState<Set<number>>(new Set());
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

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

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => {
        setCopiedCmd((cur) => (cur === cmd ? null : cur));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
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
      {/* Software Textbook Header (Deep Teal Theme) */}
      <div className="bg-[#062E2B] text-white px-5 py-4 sm:px-7 sm:py-5 flex items-start justify-between gap-3 shrink-0 rounded-t-lg sm:rounded-t-2xl">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>অধ্যায় {chapter.number} · {chapter.category}</span>
            <span className="text-emerald-200/70">•</span>
            <span className="text-emerald-100">{chapter.equivalentPagesLabel}</span>
          </p>
          <h2 className="text-lg sm:text-2xl font-bold leading-snug mt-1">
            {chapter.titleBn}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/85 mt-0.5">
            {chapter.titleEn}
          </p>
        </div>
        {isInline ? (
          onBackToToc && (
            <button
              type="button"
              onClick={onBackToToc}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-50 text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
            >
              সূচিপত্র
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chapter"
            className="p-2 rounded-lg text-emerald-100 hover:bg-white/15 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Reading Progress Bar */}
      {!isInline && (
        <div className="h-1 w-full bg-emerald-100 shrink-0">
          <div
            className="h-full bg-emerald-600 transition-[width] duration-150"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      )}

      {/* Textbook Content Scroll Area */}
      <div
        ref={isInline ? undefined : scrollRef}
        onScroll={isInline ? undefined : handleScroll}
        className={
          isInline
            ? 'bg-[#F9F8F4] px-3.5 sm:px-7 py-5 sm:py-6 space-y-6 rounded-b-lg'
            : 'overflow-y-auto px-4 sm:px-8 py-6 space-y-6'
        }
      >
          {/* Chapter Intro Card */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-6 space-y-4">
            <p className="text-[15px] sm:text-base text-slate-800 leading-[1.85]">
              {chapter.intro}
            </p>

            {/* Learning Objectives */}
            <div className="rounded-lg bg-[#EDF6F5] border border-[#BCD9D6] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#062E2B]">
                <Target className="w-4 h-4" />
                <span>এই অধ্যায়ে যা শিখবেন (Learning Objectives)</span>
              </div>
              <ul className="space-y-1.5 text-sm text-slate-800">
                {chapter.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Illustrated Content Sections */}
          {chapter.sections.map((sec) => (
            <section
              key={sec.id}
              className="bg-white rounded-xl border border-slate-200/90 overflow-hidden"
            >
              <div className="px-5 sm:px-6 pt-5 pb-3 border-b border-slate-100">
                <span className="text-[11px] font-mono font-bold tracking-[0.12em] text-emerald-700">
                  {sec.badge}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#062E2B] mt-0.5 leading-snug">
                  {sec.titleBn}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{sec.titleEn}</p>
              </div>

              {sec.image && (
                <figure className="bg-slate-950 border-b border-slate-200 overflow-hidden">
                  <img
                    src={sec.image}
                    alt={sec.imageAlt || sec.titleEn}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="block w-full h-auto max-h-[460px] object-contain mx-auto"
                  />
                  {sec.imageCaption && (
                    <figcaption className="bg-slate-50 text-slate-700 text-xs px-4 sm:px-5 py-2.5 border-t border-slate-200 font-medium leading-relaxed">
                      {sec.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              <div className="px-4 sm:px-6 py-5 space-y-4">
                <p className="text-[15px] sm:text-base text-slate-800 leading-[1.85]">
                  {sec.body}
                </p>

                <ul className="space-y-2.5 text-sm text-slate-800">
                  {sec.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{pt}</span>
                    </li>
                  ))}
                </ul>

                {/* Copyable Command Cheat Sheet */}
                {sec.commands && sec.commands.length > 0 && (
                  <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden mt-2">
                    <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center gap-2 text-[11px] font-mono font-bold text-emerald-300 uppercase tracking-wider">
                      <Terminal className="w-3.5 h-3.5" />
                      <span>প্রয়োজনীয় কমান্ড (Command Cheat Sheet)</span>
                    </div>
                    <div className="divide-y divide-slate-800/80">
                      {sec.commands.map((item) => {
                        const isCopied = copiedCmd === item.command;
                        return (
                          <div key={item.command} className="p-3.5 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-200">
                                {item.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyCommand(item.command)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer transition-colors shrink-0"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <code className="block text-xs sm:text-[13px] font-mono text-amber-200 bg-black/50 px-3 py-2 rounded border border-slate-800 break-all allow-select select-all">
                              {item.command}
                            </code>
                            <p className="text-[11px] text-slate-400">{item.note}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {sec.tip && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-950">
                    <Lightbulb className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>প্রো টিপ:</strong> {sec.tip}
                    </p>
                  </div>
                )}

                {sec.warning && (
                  <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-rose-950">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>গুরুত্বপূর্ণ সতর্কতা:</strong> {sec.warning}
                    </p>
                  </div>
                )}
              </div>
            </section>
          ))}

          {/* Reference Tables */}
          {chapter.tables.map((table) => (
            <section
              key={table.title}
              className="bg-white rounded-xl border border-slate-200/90 overflow-hidden"
            >
              <div className="bg-[#062E2B] text-white px-5 py-3 text-sm font-bold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{table.title}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {table.headers.map((h) => (
                        <th
                          key={h}
                          className="px-4 py-2.5 font-bold text-[#062E2B] whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3.5 sm:px-4 py-2.5 text-slate-800 align-top leading-relaxed ${
                              cIdx === 0 ? 'font-semibold text-[#062E2B] min-w-[110px]' : ''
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

          {/* Interactive 15-Point Software Delivery QC Checklist */}
          {chapter.qcChecklist && chapter.qcChecklist.length > 0 && (
            <section className="bg-white rounded-xl border border-emerald-200 overflow-hidden">
              <div className="bg-emerald-800 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <ClipboardCheck className="w-4 h-4 text-emerald-200" />
                  <span>ইন্টারঅ্যাক্টিভ ১৫-পয়েন্ট ফাইনাল সফটওয়্যার QC চেকলিস্ট</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold tabular-nums bg-white/15 px-2 py-0.5 rounded">
                    {checkedQc.size} / {chapter.qcChecklist.length}
                  </span>
                  {checkedQc.size > 0 && (
                    <button
                      type="button"
                      onClick={() => setCheckedQc(new Set())}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {chapter.qcChecklist.map((item, idx) => {
                  const done = checkedQc.has(idx);
                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors text-xs sm:text-sm ${
                        done
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-slate-50/70 border-slate-200 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleQc(idx)}
                        className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                      />
                      <span className={done ? 'line-through opacity-80' : ''}>{item}</span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* Viva / Self-Assessment Q&A */}
          {chapter.vivaQuestions.length > 0 && (
            <section className="bg-white rounded-xl border border-slate-200/90 overflow-hidden">
              <div className="bg-slate-100 border-b border-slate-200 px-5 py-3 text-sm font-bold text-[#062E2B] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-700" />
                <span>নিজেকে যাচাই করুন (Viva ও বাস্তব প্রশ্নোত্তর)</span>
              </div>
              <div className="divide-y divide-slate-100">
                {chapter.vivaQuestions.map((qa, idx) => {
                  const open = openAnswers.has(idx);
                  return (
                    <div key={idx} className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleAnswer(idx)}
                        className="w-full text-left flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <span className="text-sm font-semibold text-[#062E2B] leading-snug">
                          প্রশ্ন {idx + 1}: {qa.question}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700 shrink-0 mt-0.5">
                          {open ? 'লুকান' : 'উত্তর দেখুন'}
                        </span>
                      </button>
                      {open && (
                        <p className="mt-2.5 text-sm text-slate-700 bg-emerald-50/70 border border-emerald-200 rounded-lg px-3.5 py-2.5 leading-relaxed">
                          {qa.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Previous / Next Bonus Chapter Navigation */}
          {(onNavigate || onPrevToPdf || onBackToToc) && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DCD9CE]">
              {prevChapter && onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate(prevChapter.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs sm:text-sm font-semibold text-[#062E2B] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-[210px]">{prevChapter.shortTitleBn}</span>
                </button>
              ) : onPrevToPdf ? (
                <button
                  type="button"
                  onClick={onPrevToPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs sm:text-sm font-semibold text-[#062E2B] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 shrink-0" />
                  <span>{prevPdfChapterLabel || 'পূর্ববর্তী: অধ্যায় ১২ (PDF)'}</span>
                </button>
              ) : (
                <span />
              )}

              {nextChapter && onNavigate ? (
                <button
                  type="button"
                  onClick={() => onNavigate(nextChapter.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#062E2B] hover:bg-[#0A4641] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <span className="truncate max-w-[210px]">{nextChapter.shortTitleBn}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              ) : onBackToToc ? (
                <button
                  type="button"
                  onClick={onBackToToc}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#062E2B] hover:bg-[#0A4641] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <span>সূচিপত্রে ফিরুন</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              ) : null}
            </div>
          )}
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
