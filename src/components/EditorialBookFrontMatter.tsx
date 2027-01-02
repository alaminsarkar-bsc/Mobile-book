import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  FileText,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  BOOK_CHAPTERS,
  BOOK_ITEM_ID,
  FREE_SAMPLE_END_PAGE,
  SOFTWARE_BOOK_CHAPTERS,
  SOFTWARE_BOOK_ITEM_ID,
  SOFTWARE_TOTAL_BOOK_PAGES,
  TOTAL_BOOK_PAGES,
  type BookId,
} from '../types/bookStore';
import { HARDWARE_BONUS_CHAPTERS } from '../data/hardwareBonusChapters';
import { SOFTWARE_BONUS_CHAPTERS } from '../data/softwareBonusChapters';

// Exact digital bonus equivalent pages added on top of the 308-page original Hardware PDF:
// Ch 02.1 SMD Guide (10p) + Ch 19 Short Finding (12p) + Ch 20 (14p) + Ch 21 (13p) + Ch 22 (15p) + Ch 23 (11p) + Ch 24 (12p) = 87p
const HARDWARE_BONUS_EQUIV_PAGES = 87;
const HARDWARE_COMBINED_EQUIV_PAGES = TOTAL_BOOK_PAGES + HARDWARE_BONUS_EQUIV_PAGES;

// Exact digital bonus equivalent pages added on top of the 26-page original Software PDF (Ch 13–20):
const SOFTWARE_BONUS_EQUIV_PAGES = SOFTWARE_BONUS_CHAPTERS.reduce(
  (sum, ch) => sum + ch.equivalentPages,
  0
);
const SOFTWARE_COMBINED_EQUIV_PAGES =
  SOFTWARE_TOTAL_BOOK_PAGES + SOFTWARE_BONUS_EQUIV_PAGES;

interface EditorialBookFrontMatterProps {
  bookId: BookId;
  pageNumber: 1 | 2 | 3;
  hasUnlockedFull: boolean;
  isFreeBook: boolean;
  maxAllowedPage: number;
  zoomMultiplier: number;
  watermarkText: string;
  onJumpToPage: (page: number) => void;
  onToggleOriginalPdf: () => void;
  onOpenSmdGuide?: () => void;
  onOpenCh19?: () => void;
  onOpenBonusChapter?: (chapterId: string) => void;
  onOpenSoftwareBonusChapter?: (chapterId: string) => void;
}

const BOOK_COPY = {
  [BOOK_ITEM_ID]: {
    accent: '#0B1F4D',
    accentSoft: '#EFF3FB',
    accentBorder: '#C7D3EA',
    academyLabel: 'আল আমিন হার্ডওয়্যার একাডেমি',
    editionLabel: 'টেকনিক্যাল ট্রেনিং এডিশন · ২০২৬',
    seriesTag: 'মাস্টার এডিশন · অ্যান্ড্রয়েড হার্ডওয়্যার ও স্কিমেটিক স্পেশালিস্ট',
    titleEn: 'Android Mobile Hardware & Schematic Repair',
    titleBn: 'অ্যান্ড্রয়েড মোবাইল হার্ডওয়্যার ও স্কিমেটিক রিপেয়ার',
    subtitleBn:
      'মোবাইল ইলেকট্রনিক্স বেসিক ও কম্পোনেন্ট আইডেন্টিফিকেশন থেকে DC পাওয়ার অ্যাম্পিয়ার রিডিং, PMIC, চার্জিং, ডিসপ্লে, নেটওয়ার্ক, ওয়াটার ড্যামেজ, BGA রিবলিং এবং স্কিমেটিক নেট নেম-এর পূর্ণাঙ্গ বাংলা গাইডবুক।',
    stats: [
      { value: '২৪টি', label: 'অধ্যায় (+০২.১ SMD)' },
      { value: `~${HARDWARE_COMBINED_EQUIV_PAGES}`, label: `পৃষ্ঠা (${TOTAL_BOOK_PAGES}+${HARDWARE_BONUS_EQUIV_PAGES})` },
      { value: '৬টি', label: 'লার্নিং সেকশন' },
    ],
    authorName: 'MD Al Amin Sarkar',
    authorRole: 'Diploma Engineer (Computer) · Senior Trainer · ১৫+ বছরের অভিজ্ঞতা',
    prefaceTitle: 'মোবাইল হার্ডওয়্যার ও স্কিমেটিক শেখার সঠিক পথনির্দেশিকা',
    prefaceParagraphs: [
      'একজন সফল মোবাইল টেকনিশিয়ান হওয়ার জন্য কেবল পার্টস বদলানো যথেষ্ট নয়—প্রয়োজন সার্কিট বোঝার দক্ষতা, সঠিক মাল্টিমিটার ও DC পাওয়ার সাপ্লাই রিডিং এবং ধাপে ধাপে ফল্ট ফাইন্ডিং করার শৃঙ্খলা।',
      'এই সম্পূর্ণ প্রশিক্ষণ বইটিতে মূল ৩০৮ পৃষ্ঠার PDF ম্যানুয়াল (অধ্যায় ০১–১৮)-এর পাশাপাশি ৭টি নতুন ডিজিটাল আপডেট মডিউল (~৮৭ পৃষ্ঠা সমমান: অধ্যায় ০২.১ ছবিসহ SMD গাইড এবং অধ্যায় ১৯–২৪) যুক্ত করা হয়েছে—মোট ২৪টি মূল অধ্যায় (+ ০২.১ গাইড) ও প্রায় ৩৯৫ পৃষ্ঠা সমমান।',
      'মূল PDF অধ্যায়গুলো নিরবচ্ছিন্ন স্ক্রলিং অথবা সিঙ্গেল-পেজ মোডে (ম্যাগনিফায়ার লেন্সসহ) পড়তে পারবেন এবং নতুন ডিজিটাল আপডেট অধ্যায়গুলো সূচিপত্র বা বাম পাশের তালিকা থেকে সরাসরি ইন্টারঅ্যাক্টিভভাবে খোলা যাবে।',
    ],
    prefacePoints: [
      'অধ্যায় ০১–০২ (+০২.১ গাইড): ইলেকট্রনিক্স বেসিক ও ছবিসহ ৯টি SMD কম্পোনেন্ট টেস্টিং।',
      'অধ্যায় ০৩–০৫: DC পাওয়ার সাপ্লাই, 6-Port চার্জার ও PMIC পাওয়ার সিকোয়েন্স।',
      'অধ্যায় ০৬–১৩: চার্জিং, ডিসপ্লে, অডিও, ক্যামেরা, নেটওয়ার্ক, Wi-Fi, সেন্সর ও বাটন।',
      'অধ্যায় ১৪–১৮: CPU/eMMC/UFS, মাদারবোর্ড ট্র্যাক, ওয়াটার ড্যামেজ, BGA রিবলিং ও স্কিমেটিক নেট নেম।',
      'অধ্যায় ১৯–২৪ (নতুন আপডেট · ~৭৭ পৃষ্ঠা): শর্ট ফাইন্ডিং, Type-C PD/BMS, AMOLED গ্রিন লাইন, Underfill/PoP/বোর্ড সোয়াপ, ওয়্যারলেস/NFC ও SOP/QC প্রাইসিং।',
    ],
    tocTitle: 'Table of Contents (অধ্যায় ০১ – ২৪ + ০২.১)',
    tocCountLabel: `২৪টি অধ্যায় (+০২.১) · ${TOTAL_BOOK_PAGES} PDF + ${HARDWARE_BONUS_EQUIV_PAGES} আপডেট (~${HARDWARE_COMBINED_EQUIV_PAGES} পৃষ্ঠা)`,
  },
  [SOFTWARE_BOOK_ITEM_ID]: {
    accent: '#062E2B',
    accentSoft: '#EDF6F5',
    accentBorder: '#BCD9D6',
    academyLabel: 'আল আমিন হার্ডওয়্যার একাডেমি',
    editionLabel: 'সফটওয়্যার ও iOS এডিশন · ২০২৬',
    seriesTag: 'মাস্টার এডিশন · ফ্ল্যাশিং, CPU IMEI, সকল লক ও iPhone iOS',
    titleEn: 'Mobile Software, CPU IMEI & Locks Repair Solution',
    titleBn: 'মোবাইল সফটওয়্যার, ফ্ল্যাশিং ও iPhone iOS রিপেয়ার সলিউশন',
    subtitleBn:
      'বেসিক ফান্ডামেন্টাল থেকে ADB, Fastboot, ফ্ল্যাশিং, ১০টি ব্র্যান্ডের টেকনিক, ১১টি প্রফেশনাল টুল, সব CPU-এর ধাপে ধাপে IMEI/Baseband রিপেয়ার, সব লক (FRP, Mi, KG, MDM, iCloud) এবং ডেড বুট সমাধান।',
    stats: [
      { value: '২০টি', label: 'সম্পূর্ণ অধ্যায় (১২+৮)' },
      {
        value: `~${SOFTWARE_COMBINED_EQUIV_PAGES}`,
        label: `পৃষ্ঠা (${SOFTWARE_TOTAL_BOOK_PAGES}+${SOFTWARE_BONUS_EQUIV_PAGES})`,
      },
      { value: '১০+', label: 'ব্র্যান্ড ও CPU' },
    ],
    authorName: 'MD Al Amin Sarkar',
    authorRole: 'Diploma Engineer (Computer) · Senior Trainer · ১৫+ বছরের অভিজ্ঞতা',
    prefaceTitle: 'সফটওয়্যার সার্ভিসিং, ফ্ল্যাশিং ও ডেড বুট সমাধানের রোডম্যাপ',
    prefaceParagraphs: [
      'আধুনিক মোবাইল সার্ভিসিংয়ে সফটওয়্যার সমস্যা মানেই শুধু ফ্ল্যাশ করে দেওয়া নয়। ভুল ফাইল বা ভুল মোড নির্বাচন করলে একটি ভালো ফোনও ডেড বুট বা Unknown Baseband হয়ে যেতে পারে।',
      'এই সম্পূর্ণ ২০ অধ্যায়ের প্রফেশনাল বইটিতে মূল ২৬ পৃষ্ঠার PDF ম্যানুয়াল (অধ্যায় ০১–১২)-এর পাশাপাশি ৮টি নতুন ডিজিটাল আপডেট অধ্যায় (~৭০ পৃষ্ঠা সমমান: অধ্যায় ১৩–২০) যুক্ত করা হয়েছে—মোট প্রায় ৯৬ পৃষ্ঠা সমমান।',
      'গুরুত্বপূর্ণ সতর্কতা: যেকোনো FRP, Screen Lock, Mi Account, KG/MDM, Carrier Lock বা iCloud সার্ভিস কেবল বৈধ মালিকানা যাচাই সাপেক্ষেই সম্পন্ন করুন।',
    ],
    prefacePoints: [
      'অধ্যায় ০১–০৩: সফটওয়্যার ফান্ডামেন্টাল, ডায়াগনোসিস, ADB ও Fastboot কমান্ড।',
      'অধ্যায় ০৪–০৮: ফার্মওয়্যার ফ্ল্যাশিং, ১০টি ব্র্যান্ড, প্রো টুল, ডেড বুট ও iPhone iOS এরর ফিক্স।',
      'অধ্যায় ০৯–১২: সব CPU-এর IMEI/Baseband, লক সার্ভিসিং ও শুরু-থেকে-শেষ মাস্টার সিকোয়েন্স।',
      'অধ্যায় ১৩–১৬ (নতুন · ~৩৭ পৃষ্ঠা): ড্রাইভার/UsbDk, A/B Slot ও Root, ISP/eMMC/UFS/RPMB এবং Carrier/SIM ও iOS Ramdisk।',
      'অধ্যায় ১৭–২০ (নতুন · ~৩৩ পৃষ্ঠা): রিমোট সার্ভিসিং/সার্ভার অথ, ডেটা রিকভারি ও Logcat, SOP/লিগ্যাল/প্রাইসিং ও Samsung CSC/HyperOS/Android 14–16 FRP।',
    ],
    tocTitle: 'Table of Contents (অধ্যায় ০১ – ২০)',
    tocCountLabel: `২০টি অধ্যায় · ${SOFTWARE_TOTAL_BOOK_PAGES} PDF + ${SOFTWARE_BONUS_EQUIV_PAGES} আপডেট (~${SOFTWARE_COMBINED_EQUIV_PAGES} পৃষ্ঠা)`,
  },
} as const;

export const EditorialBookFrontMatter: React.FC<EditorialBookFrontMatterProps> = ({
  bookId,
  pageNumber,
  hasUnlockedFull,
  isFreeBook,
  maxAllowedPage,
  zoomMultiplier,
  watermarkText,
  onJumpToPage,
  onToggleOriginalPdf,
  onOpenSmdGuide,
  onOpenCh19,
  onOpenBonusChapter,
  onOpenSoftwareBonusChapter,
}) => {
  const isSoftware = bookId === SOFTWARE_BOOK_ITEM_ID;
  const copy = isSoftware ? BOOK_COPY[SOFTWARE_BOOK_ITEM_ID] : BOOK_COPY[BOOK_ITEM_ID];
  const chapters = isSoftware ? SOFTWARE_BOOK_CHAPTERS : BOOK_CHAPTERS;

  const maxWidthPx = Math.round(Math.max(420, Math.min(1280, 880 * zoomMultiplier)));
  const fontScale = Math.max(0.88, Math.min(1.25, zoomMultiplier));

  return (
    <div
      className="mx-auto w-full relative select-none"
      style={{
        maxWidth: `${maxWidthPx}px`,
        fontSize: `${Math.round(fontScale * 100)}%`,
      }}
    >
      <div className="iphone-manual-surface space-y-4">
        {/* Compact Front-Matter Switch Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <div className="flex items-center gap-1.5 text-[#52525B]">
            <button
              type="button"
              onClick={() => onJumpToPage(1)}
              className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                pageNumber === 1
                  ? 'bg-white border-[#DCD9CE] font-semibold text-[#18181B]'
                  : 'border-transparent hover:bg-white/70'
              }`}
            >
              কভার
            </button>
            <button
              type="button"
              onClick={() => onJumpToPage(2)}
              className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                pageNumber === 2
                  ? 'bg-white border-[#DCD9CE] font-semibold text-[#18181B]'
                  : 'border-transparent hover:bg-white/70'
              }`}
            >
              ভূমিকা
            </button>
            <button
              type="button"
              onClick={() => onJumpToPage(3)}
              className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                pageNumber === 3
                  ? 'bg-white border-[#DCD9CE] font-semibold text-[#18181B]'
                  : 'border-transparent hover:bg-white/70'
              }`}
            >
              সূচিপত্র
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleOriginalPdf}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCD9CE] bg-white hover:bg-[#FAF9F5] text-[#3F3F46] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>মূল PDF পৃষ্ঠা {pageNumber} দেখুন</span>
          </button>
        </div>

        {/* PAGE 1: EDITORIAL COVER */}
        {pageNumber === 1 && (
          <section className="bg-white border border-[#DCD9CE] rounded-lg px-6 py-8 sm:px-12 sm:py-14 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <div className="flex flex-col justify-between border border-[#E5E3DC] p-6 sm:p-10 md:p-12 rounded">
              <header className="space-y-4">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold"
                  style={{ color: copy.accent }}
                >
                  <span>{copy.academyLabel}</span>
                  <span className="text-[#6B6B74] font-normal">{copy.editionLabel}</span>
                </div>
                <div className="h-[2px] w-full" style={{ backgroundColor: copy.accent }} />
                <p className="text-xs text-[#52525B]">{copy.seriesTag}</p>
              </header>

              <div className="my-10 sm:my-14 space-y-5">
                <p
                  className="text-xs font-semibold tracking-wide"
                  style={{ color: copy.accent }}
                >
                  {isFreeBook ? 'ফ্রি এডিশন · সম্পূর্ণ বই উন্মুক্ত' : 'প্রশিক্ষণ ম্যানুয়াল · বেসিক থেকে প্রফেশনাল'}
                </p>
                <h1 className="font-editorial text-3xl sm:text-4xl md:text-[42px] font-bold text-[#18181B] leading-[1.18] tracking-tight">
                  {copy.titleEn}
                </h1>
                <p className="font-editorial text-lg sm:text-xl font-semibold text-[#3F3F46] leading-snug">
                  {copy.titleBn}
                </p>
                <p className="text-sm sm:text-[15px] text-[#52525B] leading-relaxed max-w-2xl">
                  {copy.subtitleBn}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4 py-5 border-y border-[#E5E3DC]">
                {copy.stats.map((st) => (
                  <div key={st.label}>
                    <div
                      className="text-2xl sm:text-3xl font-bold tabular-nums"
                      style={{ color: copy.accent }}
                    >
                      {st.value}
                    </div>
                    <div className="text-xs text-[#6B6B74] mt-0.5">{st.label}</div>
                  </div>
                ))}
              </div>

              <footer className="mt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                <div>
                  <div className="text-xs text-[#6B6B74]">রচনা ও তত্ত্বাবধানে</div>
                  <div className="text-base sm:text-lg font-bold text-[#18181B] mt-0.5">
                    {copy.authorName}
                  </div>
                  <div className="text-xs text-[#52525B] mt-0.5">{copy.authorRole}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToPage(3)}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded border border-[#DCD9CE] bg-[#FAF9F5] hover:bg-[#F0EDE5] text-[#18181B] cursor-pointer transition-colors"
                  >
                    সূচিপত্র দেখুন
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToPage(chapters[0].startPage)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white cursor-pointer transition-opacity hover:opacity-92"
                    style={{ backgroundColor: copy.accent }}
                  >
                    <span>অধ্যায় ০১ শুরু করুন</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </footer>
            </div>
          </section>
        )}

        {/* PAGE 2: EDITORIAL PREFACE & READING GUIDE */}
        {pageNumber === 2 && (
          <section className="bg-white border border-[#E5E3DC] rounded-lg px-6 py-8 sm:px-12 sm:py-12 space-y-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <div
              className="flex items-center gap-2 text-xs font-semibold"
              style={{ color: copy.accent }}
            >
              <BookOpen className="w-4 h-4" />
              <span>ভূমিকা ও পড়ার নির্দেশিকা</span>
            </div>

            <header className="space-y-2 border-b border-[#E5E3DC] pb-5">
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#18181B] leading-snug">
                {copy.prefaceTitle}
              </h2>
              <p className="text-xs text-[#6B6B74]">
                {copy.titleEn} · {copy.authorName}
              </p>
            </header>

            <div className="space-y-4 text-sm sm:text-[15px] text-[#27272A] leading-[1.85]">
              {copy.prefaceParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            <div
              className="rounded-lg border p-5 sm:p-6 space-y-3"
              style={{
                backgroundColor: copy.accentSoft,
                borderColor: copy.accentBorder,
              }}
            >
              <div
                className="flex items-center gap-2 text-xs font-semibold"
                style={{ color: copy.accent }}
              >
                <Layers className="w-4 h-4" />
                <span>এই বইয়ে যা থাকছে (Structure Overview)</span>
              </div>
              <ul className="space-y-2.5 text-sm text-[#18181B]">
                {copy.prefacePoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 shrink-0 mt-1"
                      style={{ color: copy.accent }}
                    />
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-[#E5E3DC] flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs text-[#52525B]">
                <ShieldCheck className="w-4 h-4" style={{ color: copy.accent }} />
                <span>
                  {hasUnlockedFull
                    ? 'সম্পূর্ণ বই ও সকল অধ্যায় আপনার জন্য আনলক করা আছে।'
                    : `ফ্রি স্যাম্পল মোডে পৃষ্ঠা ১–${FREE_SAMPLE_END_PAGE} পর্যন্ত পড়তে পারবেন।`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onJumpToPage(3)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white cursor-pointer"
                style={{ backgroundColor: copy.accent }}
              >
                <span>সম্পূর্ণ সূচিপত্র দেখুন</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        )}

        {/* PAGE 3: INTERACTIVE CLICKABLE TABLE OF CONTENTS */}
        {pageNumber === 3 && (
          <section className="bg-white border border-[#E5E3DC] rounded-lg px-6 py-8 sm:px-12 sm:py-12 space-y-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <header className="border-b border-[#E5E3DC] pb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold" style={{ color: copy.accent }}>
                  সম্পূর্ণ সূচিপত্র
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#18181B] mt-1">
                  {copy.tocTitle}
                </h2>
              </div>
              <p className="text-xs text-[#6B6B74] tabular-nums">{copy.tocCountLabel}</p>
            </header>

            <div className="divide-y divide-[#EFECE4]">
              {chapters.map((ch) => {
                const locked = !hasUnlockedFull && ch.startPage > maxAllowedPage;
                return (
                  <React.Fragment key={ch.number}>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (!locked) onJumpToPage(ch.startPage);
                      }}
                      className={`w-full py-3.5 flex items-start justify-between gap-4 text-left transition-colors px-2 -mx-2 rounded ${
                        locked
                          ? 'opacity-55 cursor-not-allowed'
                          : 'hover:bg-[#FAF9F5] cursor-pointer'
                      }`}
                      title={
                        locked
                          ? 'Unlock full book with Access Token'
                          : `Open Chapter ${ch.number}`
                      }
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="font-mono text-xs font-bold tabular-nums mt-0.5 shrink-0"
                          style={{ color: copy.accent }}
                        >
                          {ch.number}.
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm sm:text-[15px] font-semibold text-[#18181B] leading-snug">
                            {ch.titleBn}
                          </span>
                          <span className="block text-xs text-[#6B6B74] mt-0.5 leading-relaxed">
                            {ch.category} · {ch.titleEn}
                          </span>
                          <span className="block text-xs text-[#52525B] mt-1 leading-relaxed">
                            {ch.topics}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#6B6B74] shrink-0 tabular-nums inline-flex items-center gap-1 mt-0.5">
                        {locked && <Lock className="w-3 h-3" />}
                        P.{ch.startPage}
                      </span>
                    </button>

                    {!isSoftware && ch.number === '02' && onOpenSmdGuide && (
                      <button
                        type="button"
                        onClick={onOpenSmdGuide}
                        className="w-full py-3.5 flex items-start justify-between gap-4 text-left transition-colors px-2 -mx-2 rounded hover:bg-[#FAF9F5] cursor-pointer"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="font-mono text-xs font-bold tabular-nums mt-0.5 shrink-0 text-[#0B1F4D]">
                            02.1
                          </span>
                          <div className="min-w-0">
                            <span className="block text-sm sm:text-[15px] font-semibold text-[#18181B] leading-snug">
                              অধ্যায় ০২.১: ছবিসহ SMD কম্পোনেন্ট গাইড (৯টি রিয়েল ম্যাক্রো ছবি)
                            </span>
                            <span className="block text-xs text-[#6B6B74] mt-0.5 leading-relaxed">
                              Foundation · Visual SMD Identification & Meter Test
                            </span>
                            <span className="block text-xs text-[#52525B] mt-1 leading-relaxed">
                              রেজিস্টর, ক্যাপাসিটর, কয়েল, ডায়োড, ট্রানজিস্টর, মসফেট, LDO (DFN4), ফিউজ ও ক্রিস্টাল।
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-xs text-[#6B6B74] shrink-0 tabular-nums mt-0.5 whitespace-nowrap">
                          ~10 P
                        </span>
                      </button>
                    )}
                  </React.Fragment>
                );
              })}

              {!isSoftware && onOpenCh19 && (
                <button
                  type="button"
                  onClick={onOpenCh19}
                  className="w-full py-3.5 flex items-start justify-between gap-4 text-left transition-colors px-2 -mx-2 rounded hover:bg-[#FAF9F5] cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold tabular-nums mt-0.5 shrink-0 text-[#0B1F4D]">
                      19.
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm sm:text-[15px] font-semibold text-[#18181B] leading-snug">
                        অধ্যায় ১৯: থার্মাল ক্যামেরা, রোজিন ও শর্ট-সার্কিট ফাইন্ডিং
                      </span>
                      <span className="block text-xs text-[#6B6B74] mt-0.5 leading-relaxed">
                        Power & Diagnostics · Thermal, Rosin, Diode GR & Safe Injection
                      </span>
                      <span className="block text-xs text-[#52525B] mt-1 leading-relaxed">
                        লো-ভোল্টেজ ও প্রাইমারি শর্ট শনাক্তকরণ, রোজিন ধোঁয়া, নকল হটস্পট ও সেফ ইনজেকশন টেবিল।
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#6B6B74] shrink-0 tabular-nums mt-0.5 whitespace-nowrap">
                    ~12 P
                  </span>
                </button>
              )}

              {!isSoftware &&
                onOpenBonusChapter &&
                HARDWARE_BONUS_CHAPTERS.map((bch) => {
                  const approxPages =
                    bch.id === 'ch20'
                      ? '~14 P'
                      : bch.id === 'ch21'
                        ? '~13 P'
                        : bch.id === 'ch22'
                          ? '~15 P'
                          : bch.id === 'ch23'
                            ? '~11 P'
                            : '~12 P';
                  return (
                    <button
                      key={bch.id}
                      type="button"
                      onClick={() => onOpenBonusChapter(bch.id)}
                      className="w-full py-3.5 flex items-start justify-between gap-4 text-left transition-colors px-2 -mx-2 rounded hover:bg-[#FAF9F5] cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="font-mono text-xs font-bold tabular-nums mt-0.5 shrink-0 text-[#0B1F4D]">
                          {bch.number}.
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm sm:text-[15px] font-semibold text-[#18181B] leading-snug">
                            {bch.titleBn}
                          </span>
                          <span className="block text-xs text-[#6B6B74] mt-0.5 leading-relaxed">
                            {bch.category} · {bch.titleEn}
                          </span>
                          <span className="block text-xs text-[#52525B] mt-1 leading-relaxed">
                            {bch.topicsSummary}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#6B6B74] shrink-0 tabular-nums mt-0.5 whitespace-nowrap">
                        {approxPages}
                      </span>
                    </button>
                  );
                })}

              {isSoftware &&
                onOpenSoftwareBonusChapter &&
                SOFTWARE_BONUS_CHAPTERS.map((sch) => (
                  <button
                    key={sch.id}
                    type="button"
                    onClick={() => onOpenSoftwareBonusChapter(sch.id)}
                    className="w-full py-3.5 flex items-start justify-between gap-4 text-left transition-colors px-2 -mx-2 rounded hover:bg-[#EDF6F5]/70 cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold tabular-nums mt-0.5 shrink-0 text-[#062E2B]">
                        {sch.number}.
                      </span>
                      <div className="min-w-0">
                        <span className="block text-sm sm:text-[15px] font-semibold text-[#18181B] leading-snug">
                          {sch.titleBn}
                        </span>
                        <span className="block text-xs text-[#6B6B74] mt-0.5 leading-relaxed">
                          {sch.category} · {sch.titleEn}
                        </span>
                        <span className="block text-xs text-[#52525B] mt-1 leading-relaxed">
                          {sch.topicsSummary}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#062E2B] font-semibold shrink-0 tabular-nums mt-0.5 whitespace-nowrap">
                      ~{sch.equivalentPages} P
                    </span>
                  </button>
                ))}
            </div>
          </section>
        )}
      </div>

      {/* Subtle Security License Watermark Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around overflow-hidden"
      >
        <div className="-rotate-24 text-slate-900/[0.045] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
          {watermarkText}
        </div>
        <div className="-rotate-24 text-slate-900/[0.045] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
          {watermarkText}
        </div>
      </div>
    </div>
  );
};
