import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  BookOpen,
  Lock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { BookChapterRecord } from '../types/bookCms';

interface CustomChapterReaderModalProps {
  chapter: BookChapterRecord | null;
  bookLabel?: string;
  accentColor?: string;
  hasUnlockedFull?: boolean;
  onUnlockClick?: () => void;
  onClose: () => void;
}

export const CustomChapterReaderModal: React.FC<
  CustomChapterReaderModalProps
> = ({
  chapter,
  bookLabel,
  accentColor = '#0B1F4D',
  hasUnlockedFull = false,
  onUnlockClick,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    setQuery('');
  }, [chapter?.id]);

  useEffect(() => {
    if (!chapter) return;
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
  }, [chapter, onClose]);

  const canRead = Boolean(chapter && (chapter.isFree || hasUnlockedFull));

  const filteredSections = useMemo(() => {
    if (!chapter) return [];
    const q = query.trim().toLowerCase();
    if (!q) return chapter.sections;
    return chapter.sections.filter(
      (sec) =>
        sec.heading.toLowerCase().includes(q) ||
        sec.symbol.toLowerCase().includes(q) ||
        sec.body.toLowerCase().includes(q) ||
        sec.appearance.toLowerCase().includes(q) ||
        sec.meterTest.toLowerCase().includes(q) ||
        sec.bullets.some((b) => b.toLowerCase().includes(q))
    );
  }, [chapter, query]);

  const hasQuickTableData = useMemo(() => {
    if (!chapter) return false;
    return (
      chapter.sections.length >= 2 &&
      chapter.sections.some((s) => s.symbol || s.meterTest || s.faultSymptoms)
    );
  }, [chapter]);

  if (!chapter || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[135] bg-slate-950/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={chapter.titleBn}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-5xl bg-[#F8FAFC] sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0"
          style={{ backgroundColor: accentColor }}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-[0.12em] text-blue-100">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                অধ্যায় {chapter.chapterNumber}
                {chapter.category ? ` · ${chapter.category}` : ''}
              </span>
              {chapter.isNew && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold tracking-wider">
                  <Sparkles className="w-2.5 h-2.5" />
                  NEW
                </span>
              )}
              {chapter.isFree ? (
                <span className="px-1.5 py-0.5 rounded bg-white/20 text-white text-[10px] font-bold">
                  FREE
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-bold">
                  PRO
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold leading-snug mt-1">
              {chapter.titleBn}
            </h2>
            {(chapter.titleEn || chapter.summary) && (
              <p className="text-xs text-blue-100/90 mt-0.5 leading-relaxed">
                {chapter.titleEn || chapter.summary}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chapter reader"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        {canRead && chapter.sections.length > 2 && (
          <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
            <span className="text-xs text-slate-500">
              মোট <strong className="text-slate-800">{chapter.sections.length}</strong>টি সেকশন/টপিক
              {bookLabel ? ` · ${bookLabel}` : ''}
            </span>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="এই অধ্যায়ে খুঁজুন..."
                className="w-full h-9 pl-9 pr-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900 bg-white"
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {!canRead ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center max-w-lg mx-auto my-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 mx-auto flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  এই অধ্যায়টি প্রিমিয়াম / লক করা আছে
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {chapter.summary ||
                    'সম্পূর্ণ অধ্যায় ও ছবিগুলো পড়তে আপনার বইয়ের Access Token দিয়ে আনলক করুন।'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {onUnlockClick && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onUnlockClick();
                    }}
                    className="min-h-[40px] px-4 rounded-lg text-white text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: accentColor }}
                  >
                    Access Token দিয়ে খুলুন
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  ফিরে যান
                </button>
              </div>
            </div>
          ) : (
            <>
              {(chapter.introNote || chapter.summary) && (
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
                  <BookOpen
                    className="w-4 h-4 shrink-0 mt-1"
                    style={{ color: accentColor }}
                  />
                  <p className="whitespace-pre-line">
                    {chapter.introNote || chapter.summary}
                  </p>
                </div>
              )}

              {filteredSections.length > 0 ? (
                <div
                  className={
                    filteredSections.length === 1
                      ? 'space-y-4'
                      : 'grid grid-cols-1 md:grid-cols-2 gap-4'
                  }
                >
                  {filteredSections.map((sec) => (
                    <article
                      key={sec.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-start gap-3.5">
                        {sec.imageUrl && (
                          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0">
                            <img
                              src={sec.imageUrl}
                              alt={sec.imageAlt || sec.heading}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          {sec.symbol && (
                            <span
                              className="inline-block font-mono text-[11px] font-bold px-2 py-0.5 rounded text-white mb-1"
                              style={{ backgroundColor: accentColor }}
                            >
                              {sec.symbol}
                            </span>
                          )}
                          <h3 className="text-base font-bold text-slate-900 leading-snug">
                            {sec.heading}
                          </h3>
                          {sec.appearance && (
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                              <strong className="text-slate-700">চেনার উপায়:</strong>{' '}
                              {sec.appearance}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 leading-relaxed space-y-2.5 border-t border-slate-100 pt-3">
                        {sec.body && (
                          <p className="whitespace-pre-line">{sec.body}</p>
                        )}
                        {sec.bullets.length > 0 && (
                          <div>
                            <strong className="text-slate-900 block mb-1">
                              বিস্তারিত / প্রকারভেদ:
                            </strong>
                            <ul className="space-y-1 pl-4 list-disc text-slate-600">
                              {sec.bullets.map((item, idx) => (
                                <li key={`${sec.id}-b-${idx}`}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {(sec.meterTest || sec.faultSymptoms) && (
                          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 space-y-1">
                            {sec.meterTest && (
                              <p>
                                <strong style={{ color: accentColor }}>
                                  মাল্টিমিটার / টেস্ট:
                                </strong>{' '}
                                {sec.meterTest}
                              </p>
                            )}
                            {sec.faultSymptoms && (
                              <p>
                                <strong className="text-rose-700">
                                  নষ্ট হলে লক্ষণ:
                                </strong>{' '}
                                {sec.faultSymptoms}
                              </p>
                            )}
                          </div>
                        )}
                        {sec.warning && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-start gap-2 text-amber-900">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                            <span>{sec.warning}</span>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl py-10 text-center text-xs text-slate-500">
                  {chapter.sections.length === 0
                    ? 'এই অধ্যায়ে এখনো কোনো সেকশন যোগ করা হয়নি।'
                    : 'খুঁজে পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।'}
                </div>
              )}

              {/* Quick Reference Table */}
              {hasQuickTableData && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
                    <h3 className="text-sm font-bold text-slate-900">
                      এক নজরে সংক্ষিপ্ত টেবিল (Quick Reference)
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs min-w-[520px]">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/50">
                          <th className="py-2.5 px-3 font-semibold">টপিক</th>
                          <th className="py-2.5 px-3 font-semibold">প্রতীক</th>
                          <th className="py-2.5 px-3 font-semibold">টেস্ট / রিডিং</th>
                          <th className="py-2.5 px-3 font-semibold">সমস্যার লক্ষণ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {chapter.sections.map((sec) => (
                          <tr key={`tbl-${sec.id}`} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              {sec.heading}
                            </td>
                            <td
                              className="py-2 px-3 font-mono font-bold whitespace-nowrap"
                              style={{ color: accentColor }}
                            >
                              {sec.symbol || '—'}
                            </td>
                            <td className="py-2 px-3">{sec.meterTest || '—'}</td>
                            <td className="py-2 px-3">{sec.faultSymptoms || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-5 py-3 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 truncate">
            Al Amin Hardware Academy{bookLabel ? ` · ${bookLabel}` : ''} · CH{' '}
            {chapter.chapterNumber}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-lg text-white text-xs font-semibold cursor-pointer shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
