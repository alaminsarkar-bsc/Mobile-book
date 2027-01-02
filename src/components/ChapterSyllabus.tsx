import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Cpu, ExternalLink, Flame, Lock, Smartphone, Sparkles } from 'lucide-react';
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
import type { BookChapterRecord, CustomBookRecord } from '../types/bookCms';
import {
  fetchAllPublishedBookChapters,
  fetchPublishedCustomBooks,
} from '../services/bookCmsService';
import { QuickShareLinkButton } from './QuickShareLinkButton';
import { SmdComponentsGuideModal } from './SmdComponentsGuideModal';
import { ShortFindingChapterModal } from './ShortFindingChapterModal';
import { HardwareBonusChapterModal } from './HardwareBonusChapterModal';
import { SoftwareBonusChapterModal } from './SoftwareBonusChapterModal';
import { CustomChapterReaderModal } from './CustomChapterReaderModal';
import { HARDWARE_BONUS_CHAPTERS } from '../data/hardwareBonusChapters';
import { SOFTWARE_BONUS_CHAPTERS } from '../data/softwareBonusChapters';
import {
  BUILT_IN_HARDWARE_UPDATE_KEYS,
  BUILT_IN_SHORT_HUNTING_CHAPTER_KEY,
  BUILT_IN_SMD_CHAPTER_KEY,
  BUILT_IN_SOFTWARE_UPDATE_KEYS,
  getReadChapterIds,
  markChapterAsRead,
  subscribeReadChapters,
} from '../utils/readChaptersTracker';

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
  const [smdGuideOpen, setSmdGuideOpen] = useState(false);
  const [shortChapterOpen, setShortChapterOpen] = useState(false);
  const [activeBonusChapterId, setActiveBonusChapterId] = useState<string | null>(null);
  const [activeSwBonusChapterId, setActiveSwBonusChapterId] = useState<string | null>(null);
  const [cmsChapters, setCmsChapters] = useState<BookChapterRecord[]>([]);
  const [customBooks, setCustomBooks] = useState<CustomBookRecord[]>([]);
  const [activeCmsChapter, setActiveCmsChapter] = useState<BookChapterRecord | null>(null);
  const [readChapterIds, setReadChapterIds] = useState<Set<string>>(() =>
    getReadChapterIds()
  );

  useEffect(() => subscribeReadChapters(setReadChapterIds), []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchAllPublishedBookChapters(),
      fetchPublishedCustomBooks(),
    ]).then(([chs, bks]) => {
      if (!active) return;
      setCmsChapters(chs);
      setCustomBooks(bks);
    });
    return () => {
      active = false;
    };
  }, []);

  const isSoftware = selectedBookId === SOFTWARE_BOOK_ITEM_ID;
  const isIphone = selectedBookId === IPHONE_BOOK_ITEM_ID;
  const isCurrentBookFree = Boolean(freeBooks?.[selectedBookId]);

  const activeBookAccent = isIphone ? '#1E3A5F' : isSoftware ? '#062E2B' : '#0B1F4D';

  const currentBookCmsChapters = useMemo(
    () => cmsChapters.filter((ch) => ch.bookId === selectedBookId),
    [cmsChapters, selectedBookId]
  );

  const extraChaptersCount = useMemo(
    () =>
      (selectedBookId === BOOK_ITEM_ID
        ? BUILT_IN_HARDWARE_UPDATE_KEYS.length
        : selectedBookId === SOFTWARE_BOOK_ITEM_ID
          ? BUILT_IN_SOFTWARE_UPDATE_KEYS.length
          : 0) + currentBookCmsChapters.length,
    [selectedBookId, currentBookCmsChapters]
  );

  const builtInNumbers = useMemo(() => {
    if (isIphone) return new Set(IPHONE_BOOK_CHAPTERS.map((c) => c.number));
    if (isSoftware) return new Set(SOFTWARE_BOOK_CHAPTERS.map((c) => c.number));
    return new Set(BOOK_CHAPTERS.map((c) => c.number));
  }, [isIphone, isSoftware]);

  const standaloneCmsChapters = useMemo(
    () =>
      currentBookCmsChapters.filter(
        (ch) => !ch.parentChapterNumber || !builtInNumbers.has(ch.parentChapterNumber)
      ),
    [currentBookCmsChapters, builtInNumbers]
  );

  const getSubChapters = (parentNum: string) =>
    currentBookCmsChapters.filter((ch) => ch.parentChapterNumber === parentNum);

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
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight flex flex-wrap items-center gap-2.5">
              <span>
                {isIphone
                  ? 'All 17 Chapters Included in iPhone Diagnosis & Micro-Soldering Pro Edition'
                  : isSoftware
                  ? 'All 12 Chapters Included in the Software Book'
                  : 'All 18 Chapters Included in the Hardware Book'}
              </span>
              {extraChaptersCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold align-middle">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  + {extraChaptersCount}টি নতুন আপডেট অধ্যায়
                </span>
              )}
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
                <span>Software (20 CH)</span>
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
                    ? 'Software Book — সম্পূর্ণ সূচিপত্র (20 Chapters)'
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
                    {getSubChapters(chapter.number).map((sub) => {
                      const subUnread = Boolean(sub.isNew) && !readChapterIds.has(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setReadChapterIds(markChapterAsRead(sub.id));
                            setActiveCmsChapter(sub);
                          }}
                          className={`mt-2.5 w-full min-h-[36px] px-3 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            subUnread
                              ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 border-l-4 border-l-amber-500 text-amber-950 font-semibold'
                              : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium'
                          }`}
                        >
                          <span className="truncate">
                            শাখা {sub.chapterNumber}: {sub.titleBn}
                          </span>
                          {subUnread && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" />
                              NEW
                            </span>
                          )}
                        </button>
                      );
                    })}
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
                    {getSubChapters(chapter.number).map((sub) => {
                      const subUnread = Boolean(sub.isNew) && !readChapterIds.has(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setReadChapterIds(markChapterAsRead(sub.id));
                            setActiveCmsChapter(sub);
                          }}
                          className={`mt-2.5 w-full min-h-[36px] px-3 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            subUnread
                              ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 border-l-4 border-l-amber-500 text-amber-950 font-semibold'
                              : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium'
                          }`}
                        >
                          <span className="truncate">
                            শাখা {sub.chapterNumber}: {sub.titleBn}
                          </span>
                          {subUnread && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" />
                              NEW
                            </span>
                          )}
                        </button>
                      );
                    })}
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
            {SOFTWARE_BONUS_CHAPTERS.filter(
              (sch) => swCategory === 'All' || sch.category === swCategory
            ).map((sch) => {
              const sUnread = !readChapterIds.has(sch.trackerKey);
              return (
                <div
                  key={sch.id}
                  className={`rounded-md p-5 flex flex-col justify-between transition-colors border ${
                    sUnread
                      ? 'bg-amber-50/70 border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500 mb-2.5">
                      <span
                        className={`font-semibold uppercase inline-flex items-center gap-1.5 ${
                          sUnread ? 'text-amber-800' : 'text-emerald-700'
                        }`}
                      >
                        {sUnread && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                            <Sparkles className="w-2.5 h-2.5" />
                            NEW
                          </span>
                        )}
                        {sch.category}
                      </span>
                      <span className="tabular-nums">
                        {sch.imageCount > 0 ? `${sch.imageCount} PIC · ` : ''}~{sch.equivalentPages} P
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug mb-1">
                      {sch.titleBn}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      {sch.titleEn}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">
                      {sch.topicsSummary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-200/80 flex items-center justify-between text-xs gap-2">
                    <span className="font-mono text-slate-500 tabular-nums">
                      CHAPTER {sch.number} · {sch.sections.length} Sections
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReadChapterIds(markChapterAsRead(sch.trackerKey));
                        setActiveSwBonusChapterId(sch.id);
                      }}
                      className={`inline-flex items-center gap-1.5 font-semibold cursor-pointer ${
                        sUnread
                          ? 'text-amber-900 hover:text-amber-950'
                          : 'text-[#062E2B] hover:text-emerald-700'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>অধ্যায় পড়ুন</span>
                    </button>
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
                    {chapter.number === '02' && (() => {
                      const smdUnread = !readChapterIds.has(BUILT_IN_SMD_CHAPTER_KEY);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setReadChapterIds(markChapterAsRead(BUILT_IN_SMD_CHAPTER_KEY));
                            setSmdGuideOpen(true);
                          }}
                          className={`mt-3 w-full min-h-[38px] px-3 py-2 rounded-lg text-xs inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            smdUnread
                              ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 border-l-4 border-l-amber-500 text-amber-950 font-semibold'
                              : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Cpu
                              className={`w-3.5 h-3.5 shrink-0 ${
                                smdUnread ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">
                              শাখা ০২.১: ছবিসহ SMD গাইড (৯টি কম্পোনেন্ট)
                            </span>
                          </span>
                          {smdUnread && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" />
                              NEW
                            </span>
                          )}
                        </button>
                      );
                    })()}
                    {getSubChapters(chapter.number).map((sub) => {
                      const subUnread = Boolean(sub.isNew) && !readChapterIds.has(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setReadChapterIds(markChapterAsRead(sub.id));
                            setActiveCmsChapter(sub);
                          }}
                          className={`mt-2 w-full min-h-[36px] px-3 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            subUnread
                              ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 border-l-4 border-l-amber-500 text-amber-950 font-semibold'
                              : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium'
                          }`}
                        >
                          <span className="truncate">
                            শাখা {sub.chapterNumber}: {sub.titleBn}
                          </span>
                          {subUnread && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                              <Sparkles className="w-2.5 h-2.5" />
                              NEW
                            </span>
                          )}
                        </button>
                      );
                    })}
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
            {(hwCategory === 'All' || hwCategory === 'Power & Diagnostics') && (() => {
              const ch19Unread = !readChapterIds.has(BUILT_IN_SHORT_HUNTING_CHAPTER_KEY);
              return (
                <div
                  className={`rounded-md p-5 flex flex-col justify-between transition-colors ${
                    ch19Unread
                      ? 'bg-amber-50/70 border border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400'
                      : 'bg-white border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-2.5">
                      <span
                        className={`font-semibold uppercase flex items-center gap-1 ${
                          ch19Unread ? 'text-amber-700' : 'text-blue-700'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        Power &amp; Diagnostics
                      </span>
                      {ch19Unread ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                          <Sparkles className="w-2.5 h-2.5" />
                          NEW
                        </span>
                      ) : (
                        <span className="text-slate-500">3 বাস্তব ছবি</span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug mb-1">
                      অধ্যায় ১৯: থার্মাল ক্যামেরা, রোজিন ও শর্ট-সার্কিট ফাইন্ডিং
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      Thermal Camera, Rosin Smoke, Diode GR &amp; Safe Injection
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      ডায়োড মোড (GR ভ্যালু), রোজিন ধোঁয়া, ইনফ্রারেড থার্মাল ক্যামেরা, নিরাপদ ভোল্টেজ ইনজেকশন চার্ট ও মাইক্রো-লিকেজ টেস্ট।
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500 tabular-nums">CH 19</span>
                    <button
                      type="button"
                      onClick={() => {
                        setReadChapterIds(
                          markChapterAsRead(BUILT_IN_SHORT_HUNTING_CHAPTER_KEY)
                        );
                        setShortChapterOpen(true);
                      }}
                      className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                        ch19Unread
                          ? 'text-amber-800 hover:text-amber-950'
                          : 'text-emerald-700 hover:text-emerald-800'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>এখনই পড়ুন (ফ্রি)</span>
                    </button>
                  </div>
                </div>
              );
            })()}
            {HARDWARE_BONUS_CHAPTERS.filter(
              (bch) => hwCategory === 'All' || hwCategory === bch.category
            ).map((bch) => {
              const bUnread = !readChapterIds.has(bch.trackerKey);
              return (
                <div
                  key={bch.id}
                  className={`rounded-md p-5 flex flex-col justify-between transition-colors ${
                    bUnread
                      ? 'bg-amber-50/70 border border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400'
                      : 'bg-white border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-2.5 gap-2">
                      <span
                        className={`font-semibold uppercase truncate ${
                          bUnread ? 'text-amber-700' : 'text-blue-700'
                        }`}
                      >
                        {bch.category}
                      </span>
                      {bUnread ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold shrink-0">
                          <Sparkles className="w-2.5 h-2.5" />
                          NEW
                        </span>
                      ) : (
                        <span className="text-slate-500 shrink-0">
                          {bch.imageCount} বাস্তব ছবি
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug mb-1">
                      {bch.titleBn}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mb-3">
                      {bch.titleEn}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {bch.topicsSummary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500 tabular-nums">
                      CH {bch.number} · {bch.equivalentPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setReadChapterIds(markChapterAsRead(bch.trackerKey));
                        setActiveBonusChapterId(bch.id);
                      }}
                      className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                        bUnread
                          ? 'text-amber-800 hover:text-amber-950'
                          : 'text-emerald-700 hover:text-emerald-800'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>এখনই পড়ুন</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {/* Newly Added Custom Chapters from Admin Dashboard */}
        {standaloneCmsChapters.length > 0 && (
          <div className="mt-8 pt-7 border-t border-slate-200">
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-mono font-bold uppercase">
                <Sparkles className="w-3 h-3" />
                Updated
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                নতুন যুক্ত করা অধ্যায়সমূহ ({standaloneCmsChapters.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {standaloneCmsChapters.map((ch) => {
                const chUnread = Boolean(ch.isNew) && !readChapterIds.has(ch.id);
                return (
                  <div
                    key={ch.id}
                    className={`rounded-md p-5 flex flex-col justify-between transition-colors ${
                      chUnread
                        ? 'bg-amber-50/70 border border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400'
                        : 'bg-white border border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono mb-2">
                        <span
                          className={`font-semibold uppercase ${
                            chUnread ? 'text-amber-700' : 'text-blue-700'
                          }`}
                        >
                          {ch.category || 'Bonus Update'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {chUnread && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold">
                              NEW
                            </span>
                          )}
                          <span className="text-slate-500">
                            {ch.sections.length} সেকশন
                          </span>
                        </div>
                      </div>
                      <h4 className="text-base font-bold text-slate-900 leading-snug mb-1">
                        {ch.titleBn}
                      </h4>
                      {ch.titleEn && (
                        <p className="text-xs font-medium text-slate-500 mb-2">
                          {ch.titleEn}
                        </p>
                      )}
                      {ch.summary && (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          {ch.summary}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-500">
                        CH {ch.chapterNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setReadChapterIds(markChapterAsRead(ch.id));
                          setActiveCmsChapter(ch);
                        }}
                        className={`inline-flex items-center gap-1 font-semibold cursor-pointer ${
                          chUnread
                            ? 'text-amber-800 hover:text-amber-950'
                            : 'text-emerald-700 hover:text-emerald-800'
                        }`}
                      >
                        {ch.isFree || isCurrentBookFree ? (
                          <BookOpen className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {ch.isFree || isCurrentBookFree
                            ? 'এখনই পড়ুন'
                            : 'বিস্তারিত দেখুন'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Admin-Published Custom Books */}
        {customBooks.length > 0 && (
          <div className="mt-10 pt-8 border-t border-slate-200">
            <div className="mb-5">
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-emerald-700 font-semibold mb-1">
                Newly Published Books
              </p>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                নতুন প্রকাশিত বই ও গাইডবুক
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {customBooks.map((bk) => {
                const bkChapters = cmsChapters.filter((c) => c.bookId === bk.slug);
                return (
                  <div
                    key={bk.slug}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex gap-3.5">
                      {bk.coverImageUrl ? (
                        <img
                          src={bk.coverImageUrl}
                          alt={bk.titleBn}
                          className="w-20 h-28 rounded-lg border border-slate-200 object-cover shrink-0 bg-slate-50"
                        />
                      ) : (
                        <div className="w-20 h-28 rounded-lg bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
                          <BookOpen className="w-7 h-7" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          {bk.hasNewUpdate && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                              {bk.badgeText || 'NEW'}
                            </span>
                          )}
                          {bk.categoryLabel && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                              {bk.categoryLabel}
                            </span>
                          )}
                        </div>
                        <h4 className="text-base font-bold text-slate-900 leading-snug">
                          {bk.titleBn}
                        </h4>
                        {bk.subtitle && (
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {bk.subtitle}
                          </p>
                        )}
                        <div className="flex items-baseline gap-2 pt-1">
                          <span className="text-base font-bold text-[#0B1F4D]">
                            {bk.isFree ? 'ফ্রি' : `৳${bk.priceBdt}`}
                          </span>
                          {!bk.isFree && bk.regularPriceBdt > bk.priceBdt && (
                            <span className="text-xs text-slate-400 line-through">
                              ৳{bk.regularPriceBdt}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {bk.description && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {bk.description}
                      </p>
                    )}

                    {bkChapters.length > 0 && (
                      <div className="space-y-1.5 border-t border-slate-100 pt-3">
                        <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">
                          অধ্যায়সমূহ ({bkChapters.length})
                        </p>
                        {bkChapters.slice(0, 5).map((ch) => {
                          const chUnread = Boolean(ch.isNew) && !readChapterIds.has(ch.id);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => {
                                setReadChapterIds(markChapterAsRead(ch.id));
                                setActiveCmsChapter(ch);
                              }}
                              className={`w-full px-2.5 py-1.5 rounded text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                chUnread
                                  ? 'bg-amber-50 hover:bg-amber-100 border border-amber-300 border-l-4 border-l-amber-500 text-amber-950 font-semibold'
                                  : 'bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-800 font-medium'
                              }`}
                            >
                              <span className="truncate">
                                {ch.chapterNumber}. {ch.titleBn}
                              </span>
                              {chUnread && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-white text-[9px] font-bold shrink-0">
                                  NEW
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {bk.pdfUrl && (
                      <a
                        href={bk.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-auto min-h-[38px] px-3 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>PDF খুলুন</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <SmdComponentsGuideModal
        open={smdGuideOpen}
        onClose={() => setSmdGuideOpen(false)}
      />
      <ShortFindingChapterModal
        open={shortChapterOpen}
        onClose={() => setShortChapterOpen(false)}
      />
      <HardwareBonusChapterModal
        chapter={
          activeBonusChapterId
            ? HARDWARE_BONUS_CHAPTERS.find((c) => c.id === activeBonusChapterId) ?? null
            : null
        }
        allChapters={HARDWARE_BONUS_CHAPTERS}
        onNavigate={(nextId) => {
          const target = HARDWARE_BONUS_CHAPTERS.find((c) => c.id === nextId);
          if (target) {
            setReadChapterIds(markChapterAsRead(target.trackerKey));
            setActiveBonusChapterId(target.id);
          }
        }}
        onClose={() => setActiveBonusChapterId(null)}
      />
      <SoftwareBonusChapterModal
        chapter={
          activeSwBonusChapterId
            ? SOFTWARE_BONUS_CHAPTERS.find((c) => c.id === activeSwBonusChapterId) ?? null
            : null
        }
        allChapters={SOFTWARE_BONUS_CHAPTERS}
        onNavigate={(nextId) => {
          const target = SOFTWARE_BONUS_CHAPTERS.find((c) => c.id === nextId);
          if (target) {
            setReadChapterIds(markChapterAsRead(target.trackerKey));
            setActiveSwBonusChapterId(target.id);
          }
        }}
        onClose={() => setActiveSwBonusChapterId(null)}
      />
      <CustomChapterReaderModal
        chapter={activeCmsChapter}
        bookLabel={
          activeCmsChapter
            ? customBooks.find((b) => b.slug === activeCmsChapter.bookId)?.titleBn ||
              (isIphone ? 'iPhone Pro' : isSoftware ? 'Software Book' : 'Hardware Book')
            : undefined
        }
        accentColor={activeBookAccent}
        hasUnlockedFull={isCurrentBookFree || Boolean(activeCmsChapter?.isFree)}
        onUnlockClick={() => onOpenTokenReader(selectedBookId)}
        onClose={() => setActiveCmsChapter(null)}
      />
    </section>
  );
};
