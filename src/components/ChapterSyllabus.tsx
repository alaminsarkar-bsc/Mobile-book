import React, { useState } from 'react';
import { BookOpen, Cpu, Lock, Smartphone } from 'lucide-react';
import {
  BOOK_CHAPTERS,
  BOOK_ITEM_ID,
  FREE_SAMPLE_END_PAGE,
  IPHONE_BOOK_CHAPTERS,
  IPHONE_BOOK_ITEM_ID,
  IPHONE_FREE_SAMPLE_END_PAGE,
  SOFTWARE_BOOK_CHAPTERS,
  SOFTWARE_BOOK_ITEM_ID,
  type BookId,
  type ChapterItem,
  type IphoneChapterItem,
  type SoftwareChapterItem,
} from '../types/bookStore';
import { QuickShareLinkButton } from './QuickShareLinkButton';

interface ChapterSyllabusProps {
  selectedBookId: BookId;
  onSelectBook: (bookId: BookId) => void;
  onOpenSampleAtPage: (page: number, bookId: BookId) => void;
  onOpenTokenReader: (bookId: BookId) => void;
  freeBooks?: Partial<Record<BookId, boolean>>;
  referrerUid?: string;
}

const HARDWARE_CATEGORIES: Array<'All' | ChapterItem['category']> = [
  'All',
  'Foundation',
  'Power & Diagnostics',
  'Subsystems',
  'Advanced IC',
  'Motherboard & Recovery',
  'Schematic Reference',
];

const SOFTWARE_CATEGORIES: Array<'All' | SoftwareChapterItem['category']> = [
  'All',
  'Basic',
  'Intermediate',
  'Advanced',
  'Professional',
  'Master CPU & Locks',
];

const IPHONE_CATEGORIES: Array<'All' | IphoneChapterItem['category']> = [
  'All',
  'Basic',
  'Intermediate',
  'Advanced',
  'Professional',
];

export const ChapterSyllabus: React.FC<ChapterSyllabusProps> = ({
  selectedBookId,
  onSelectBook,
  onOpenSampleAtPage,
  onOpenTokenReader,
  freeBooks,
  referrerUid,
}) => {
  const [hwCategory, setHwCategory] = useState<'All' | ChapterItem['category']>(
    'All'
  );
  const [swCategory, setSwCategory] = useState<
    'All' | SoftwareChapterItem['category']
  >('All');
  const [ipCategory, setIpCategory] = useState<
    'All' | IphoneChapterItem['category']
  >('All');

  const isSoftware = selectedBookId === SOFTWARE_BOOK_ITEM_ID;
  const isIphone = selectedBookId === IPHONE_BOOK_ITEM_ID;
  const isCurrentBookFree = Boolean(freeBooks?.[selectedBookId]);

  const filteredHardware =
    hwCategory === 'All'
      ? BOOK_CHAPTERS
      : BOOK_CHAPTERS.filter((ch) => ch.category === hwCategory);

  const filteredSoftware =
    swCategory === 'All'
      ? SOFTWARE_BOOK_CHAPTERS
      : SOFTWARE_BOOK_CHAPTERS.filter((ch) => ch.category === swCategory);

  const filteredIphone =
    ipCategory === 'All'
      ? IPHONE_BOOK_CHAPTERS
      : IPHONE_BOOK_CHAPTERS.filter((ch) => ch.category === ipCategory);

  return (
    <section
      id="syllabus"
      className="bg-slate-50 py-12 lg:py-16 border-b border-slate-200"
    >
      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
          <div>
            <p
              className={`text-xs font-mono uppercase tracking-[0.14em] font-semibold mb-2 ${
                isIphone
                  ? 'text-[#9A4A10]'
                  : isSoftware
                  ? 'text-emerald-700'
                  : 'text-blue-700'
              }`}
            >
              Complete Curriculum
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {isIphone
                ? 'All 17 Chapters Included in iPhone Diagnosis & Micro-Soldering Pro Edition'
                : isSoftware
                ? 'All 12 Chapters Included in the Software Book'
                : 'All 18 Chapters Included in the Hardware Book'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5">
              {isIphone
                ? 'iPhone 6 থেকে 16 পর্যন্ত ডিসঅ্যাসেম্বলি, ৮টি ভেক্টর সার্কিট ডায়াগ্রাম, Panic Full, eSIM, USB-C (CD3217/Ace3), NAND Purple Mode, iOS 18 ও সম্পূর্ণ Board Swap A2Z।'
                : isSoftware
                ? 'Basic থেকে Master—ADB, Flashing, সকল CPU IMEI/Baseband রিপেয়ার, FRP/Mi/KG/MDM/iCloud Lock ও জটিল সফটওয়্যার সমাধান।'
                : 'বইয়ের প্রতিটি অধ্যায়ে প্র্যাকটিক্যাল সার্কিট বিশ্লেষণ, ডায়াগনোসিস ধাপ ও সমাধান।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <div className="inline-flex flex-wrap rounded-md border border-slate-200 bg-white p-1 gap-0.5">
              <button
                type="button"
                onClick={() => onSelectBook(BOOK_ITEM_ID)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  !isSoftware && !isIphone
                    ? 'bg-[#0B1F4D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Hardware (18 CH)</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectBook(SOFTWARE_BOOK_ITEM_ID)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  isSoftware
                    ? 'bg-[#062E2B] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Software (12 CH)</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectBook(IPHONE_BOOK_ITEM_ID)}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  isIphone
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>iPhone Pro (17 CH)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenSampleAtPage(isIphone ? 3 : 3, selectedBookId)}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
            >
              <BookOpen
                className={`w-4 h-4 ${
                  isIphone
                    ? 'text-[#9A4A10]'
                    : isSoftware
                    ? 'text-emerald-700'
                    : 'text-blue-700'
                }`}
              />
              <span>
                {isIphone
                  ? 'Preview TOC & Ch 1 Free'
                  : `Preview Book Index (Page 3–${FREE_SAMPLE_END_PAGE})`}
              </span>
            </button>

            <QuickShareLinkButton
              variant="compact"
              pathQuery={`?book=${encodeURIComponent(selectedBookId)}&section=syllabus`}
              title={
                isIphone
                  ? 'iPhone Diagnosis & Micro-Soldering — সম্পূর্ণ সূচিপত্র'
                  : isSoftware
                    ? 'Software Book — সম্পূর্ণ সূচিপত্র (12 Chapters)'
                    : 'Hardware Book — সম্পূর্ণ সূচিপত্র (18 Chapters)'
              }
              subtitle="Al Amin Hardware Academy · অধ্যায়ভিত্তিক সিলেবাস"
              badge="SHARE SYLLABUS"
              referrerUid={referrerUid}
              className="min-h-[44px]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        {isIphone ? (
          <div className="flex md:flex-wrap gap-2 mb-7 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0">
            {IPHONE_CATEGORIES.map((category) => {
              const active = ipCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setIpCategory(category)}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50/50'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        ) : isSoftware ? (
          <div className="flex md:flex-wrap gap-2 mb-7 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0">
            {SOFTWARE_CATEGORIES.map((category) => {
              const active = swCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSwCategory(category)}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#062E2B] text-white border-[#062E2B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex md:flex-wrap gap-2 mb-7 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0">
            {HARDWARE_CATEGORIES.map((category) => {
              const active = hwCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setHwCategory(category)}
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
        )}

        {/* Syllabus Cards Grid */}
        {isIphone ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredIphone.map((chapter) => {
              const isFreePreview =
                isCurrentBookFree || chapter.startPage <= IPHONE_FREE_SAMPLE_END_PAGE;
              return (
                <div
                  key={chapter.number}
                  className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between hover:border-amber-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-2.5">
                      <span className="font-semibold text-[#9A4A10] uppercase">
                        {chapter.category} Level
                      </span>
                      <span className="tabular-nums">
                        ~{chapter.estimatedPages} Pages
                      </span>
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
                        onClick={() =>
                          onOpenSampleAtPage(
                            chapter.startPage,
                            IPHONE_BOOK_ITEM_ID
                          )
                        }
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {isCurrentBookFree ? 'Read Free' : 'Read Free Chapter 1'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenTokenReader(IPHONE_BOOK_ITEM_ID)}
                        className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#1E3A5F] cursor-pointer"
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
        ) : isSoftware ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredSoftware.map((chapter) => {
              const isFreePreview = isCurrentBookFree || chapter.startPage <= FREE_SAMPLE_END_PAGE;
              return (
                <div
                  key={chapter.number}
                  className="bg-white border border-slate-200 rounded-md p-5 sm:p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-2.5">
                      <span className="font-semibold text-emerald-700 uppercase">
                        {chapter.category} Level · {chapter.lessonsList.length}{' '}
                        Lessons
                      </span>
                      <span className="tabular-nums">Page {chapter.startPage}</span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug mb-1">
                      {chapter.titleBn}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      {chapter.titleEn}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">
                      {chapter.topics}
                    </p>

                    <div className="bg-slate-50 border border-slate-200 rounded p-3">
                      <span className="block text-[10px] font-mono uppercase text-slate-500 font-semibold mb-2">
                        Covered Topics in Level {chapter.number}
                      </span>
                      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-700">
                        {chapter.lessonsList.map((topic, idx) => (
                          <li key={topic} className="truncate">
                            <span className="font-mono text-slate-400 mr-1 tabular-nums">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            {topic}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500 tabular-nums">
                      {Number(chapter.number) >= 9
                        ? `CHAPTER ${chapter.number}`
                        : `LEVEL ${chapter.number}`}
                    </span>
                    {isFreePreview ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenSampleAtPage(chapter.startPage, SOFTWARE_BOOK_ITEM_ID)
                        }
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {isCurrentBookFree
                          ? 'Read Free'
                          : `Free Sample Start (Page ${chapter.startPage}–${FREE_SAMPLE_END_PAGE})`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenTokenReader(SOFTWARE_BOOK_ITEM_ID)}
                        className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-emerald-700 cursor-pointer"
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredHardware.map((chapter) => {
              const isFreePreview = isCurrentBookFree || chapter.startPage <= FREE_SAMPLE_END_PAGE;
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
                        onClick={() =>
                          onOpenSampleAtPage(chapter.startPage, BOOK_ITEM_ID)
                        }
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {isCurrentBookFree ? 'Read Free' : 'Free Sample Start'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenTokenReader(BOOK_ITEM_ID)}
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
        )}
      </div>
    </section>
  );
};
