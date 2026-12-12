import React, { useState } from 'react';
import { BookOpen, Lock } from 'lucide-react';
import { BOOK_CHAPTERS, type ChapterItem } from '../types/bookStore';

interface ChapterSyllabusProps {
  onOpenSampleAtPage: (page: number) => void;
  onOpenTokenReader: () => void;
}

const CATEGORIES: Array<'All' | ChapterItem['category']> = [
  'All',
  'Foundation',
  'Power & Diagnostics',
  'Subsystems',
  'Advanced IC',
  'Motherboard & Recovery',
  'Schematic Reference',
];

export const ChapterSyllabus: React.FC<ChapterSyllabusProps> = ({
  onOpenSampleAtPage,
  onOpenTokenReader,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | ChapterItem['category']
  >('All');

  const filteredChapters =
    selectedCategory === 'All'
      ? BOOK_CHAPTERS
      : BOOK_CHAPTERS.filter((ch) => ch.category === selectedCategory);

  return (
    <section id="syllabus" className="bg-slate-50 py-14 lg:py-16 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
              Complete Curriculum
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              All 18 Chapters Included in the Book
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5">
              বইয়ের প্রতিটি অধ্যায়ে প্র্যাকটিক্যাল সার্কিট বিশ্লেষণ, ডায়াগনোসিস ধাপ ও সমাধান।
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenSampleAtPage(3)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0 self-start md:self-auto"
          >
            <BookOpen className="w-4 h-4 text-blue-700" />
            Preview Book Index (Page 3–6)
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex md:flex-wrap gap-2 mb-7 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Clean 3-Column Chapter Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredChapters.map((chapter) => {
            const isFreePreview = chapter.startPage <= 6;
            return (
              <div
                key={chapter.number}
                className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-2.5">
                    <span className="font-semibold text-blue-700 uppercase">
                      {chapter.category}
                    </span>
                    <span className="tabular-nums">Page {chapter.startPage}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug mb-1">
                    {chapter.titleBn}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mb-3">
                    {chapter.titleEn}
                  </p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {chapter.topics}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 tabular-nums">
                    CH {chapter.number}
                  </span>
                  {isFreePreview ? (
                    <button
                      type="button"
                      onClick={() => onOpenSampleAtPage(chapter.startPage)}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Free Sample Start
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenTokenReader}
                      className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-blue-700 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Unlock with Token
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
