import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Cpu,
  Flame,
  Lock,
  Search,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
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
} from '../types/bookStore';
import type { BookChapterRecord } from '../types/bookCms';
import { HARDWARE_BONUS_CHAPTERS } from '../data/hardwareBonusChapters';
import { SOFTWARE_BONUS_CHAPTERS } from '../data/softwareBonusChapters';

interface SmdSearchEntry {
  id: string;
  symbol: string;
  nameBn: string;
  nameEn: string;
  keywords: string;
  filterToken: string;
}

const SMD_SEARCH_ENTRIES: SmdSearchEntry[] = [
  {
    id: 'resistor',
    symbol: 'R',
    nameBn: 'রেজিস্টর (SMD Resistor)',
    nameEn: 'Fixed, 0Ω Jumper, Current Sense, Pull-up/down, NTC/PTC Thermistor',
    keywords: 'রেজিস্টর রেজিস্টার register resistor r ohm ওহম থার্মিস্টর thermistor jumper জাম্পার শান্ট',
    filterToken: 'রেজিস্টর',
  },
  {
    id: 'capacitor',
    symbol: 'C',
    nameBn: 'ক্যাপাসিটর (SMD MLCC Capacitor)',
    nameEn: 'Ceramic MLCC, Tantalum, Bypass, Decoupling, Coupling',
    keywords: 'ক্যাপাসিটর ক্যাপাসিটির capacitor mlcc short শর্ট নয়েজ ফিল্টার tantalum',
    filterToken: 'ক্যাপাসিটর',
  },
  {
    id: 'coil',
    symbol: 'L',
    nameBn: 'কয়েল / ইনডাক্টর (Buck / Boost Coil)',
    nameEn: 'Buck Coil, Boost Coil, Ferrite Bead, Common Mode Choke',
    keywords: 'কয়েল কয়েল coil inductor ইনডাক্টর buck boost বাক বুস্ট ফেরাইট',
    filterToken: 'কয়েল',
  },
  {
    id: 'diode',
    symbol: 'D',
    nameBn: 'ডায়োড (Schottky / Zener / TVS)',
    nameEn: 'Rectifier, Schottky, Zener, TVS/ESD Protection, LED',
    keywords: 'ডায়োড ডায়োড diode schottky শটকি zener জেনার tvs esd led',
    filterToken: 'ডায়োড',
  },
  {
    id: 'transistor',
    symbol: 'Q',
    nameBn: 'ট্রানজিস্টর (SOT-23 BJT)',
    nameEn: 'NPN, PNP, Digital Transistor, Switch & Amplifier',
    keywords: 'ট্রানজিস্টর transistor npn pnp bjt sot-23 switch সুইচ',
    filterToken: 'ট্রানজিস্টর',
  },
  {
    id: 'mosfet',
    symbol: 'Q / PQ',
    nameBn: 'মসফেট (Power MOSFET)',
    nameEn: 'N-Channel, P-Channel, Gate, Drain, Source High-Speed Switch',
    keywords: 'মসফেট মস্পেট mosfet mos pet n-channel p-channel gate drain source',
    filterToken: 'মসফেট',
  },
  {
    id: 'ldo',
    symbol: 'U / LDO',
    nameBn: 'এলডিও রেগুলেটর (LDO Voltage Regulator)',
    nameEn: 'External & PMIC Internal LDO (VIN, EN, VOUT)',
    keywords: 'এলডিও ldo regulator রেগুলেটর vin vout en voltage ভোল্টেজ ক্যামেরা টাচ',
    filterToken: 'এলডিও',
  },
  {
    id: 'fuse',
    symbol: 'F',
    nameBn: 'ফিউজ (SMD Fuse / PPTC)',
    nameEn: 'Fast-Acting Fuse, Backlight Fuse, Resettable PolySwitch',
    keywords: 'ফিউজ fuse pptc polyswitch backlight ব্যাকলাইট protection প্রোটেকশন',
    filterToken: 'ফিউজ',
  },
  {
    id: 'crystal',
    symbol: 'Y / X',
    nameBn: 'ক্রিস্টাল অসিলেটর (RTC / RF XTAL)',
    nameEn: '32.768 kHz RTC Crystal, 19.2/26/38.4 MHz RF Crystal, TCXO',
    keywords: 'ক্রিস্টাল crystal xtal oscillator অসিলেটর rtc clock ক্লক frequency ফ্রিকোয়েন্সি',
    filterToken: 'ক্রিস্টাল',
  },
];

// Bilingual keyword synonym expansion so Bengali or English searches find matching chapters
const SYNONYM_GROUPS: string[][] = [
  ['রেজিস্টর', 'রেজিস্টার', 'resistor', 'register', 'ohm', 'থার্মিস্টর', 'thermistor'],
  ['ক্যাপাসিটর', 'ক্যাপাসিটির', 'capacitor', 'mlcc', 'short', 'শর্ট'],
  ['কয়েল', 'কয়েল', 'coil', 'inductor', 'buck', 'boost', 'বাক', 'বুস্ট'],
  ['ডায়োড', 'ডায়োড', 'diode', 'schottky', 'tvs', 'esd', 'zener'],
  ['মসফেট', 'mosfet', 'transistor', 'ট্রানজিস্টর', 'ldo', 'এলডিও'],
  ['ফ্ল্যাশ', 'ফ্লাশ', 'flash', 'flashing', 'firmware', 'ফার্মওয়্যার', 'rom', 'stock'],
  ['চার্জিং', 'চার্জ', 'charging', 'charge', 'usb', 'type-c', 'tristar', 'hydra', 'cd3217'],
  ['পাওয়ার', 'পাওয়ার', 'power', 'pmic', 'dead', 'ডেড', 'boot', 'বুট', 'dc'],
  ['ডিসপ্লে', 'display', 'backlight', 'ব্যাকলাইট', 'touch', 'টাচ', 'screen', 'গ্রাফিক্স', 'oled'],
  ['নেটওয়ার্ক', 'নেটওয়ার্ক', 'network', 'baseband', 'বেসব্যান্ড', 'imei', 'sim', 'সিম', 'rf', 'esim'],
  ['অডিও', 'audio', 'mic', 'মাইক', 'speaker', 'স্পিকার', 'sound', 'সাউন্ড'],
  ['ক্যামেরা', 'camera', 'face id', 'ফেস আইডি', 'sensor', 'সেন্সর'],
  ['লক', 'lock', 'frp', 'mi account', 'icloud', 'kg', 'mdm', 'unlock', 'বাইপাস'],
  ['প্যানিক', 'panic', 'panic full', 'restart', 'রিস্টার্ট', 'log'],
  ['স্কিমেটিক', 'স্কিমেটিক্স', 'schematic', 'boardview', 'বোর্ডভিউ', 'track', 'ট্র্যাক', 'net name'],
  ['আইসি', 'ic', 'bga', 'reball', 'রিবল', 'cpu', 'emmc', 'ufs', 'nand'],
  ['পানি', 'water', 'damage', 'ওয়াটার', 'liquid'],
  ['সফটওয়্যার', 'সফটওয়্যার', 'software', 'adb', 'fastboot', 'driver', 'ড্রাইভার'],
  ['বোর্ড', 'board', 'swap', 'সোয়াপ', 'sandwich', 'স্যান্ডউইচ'],
  ['থার্মাল', 'thermal', 'রোজিন', 'rosin', 'শর্ট', 'short', 'short killer', 'গ্রাউন্ড', 'gr', 'diode mode', 'লিকেজ', 'leakage', 'ইনজেকশন', 'injection', 'ফ্রিজ', 'ipa'],
  ['type-c', 'usb-c', 'cc1', 'cc2', 'sbu', 'pd', 'pps', 'vooc', 'supervooc', 'bms', 'fuel gauge', 'ডুয়াল সেল', 'ফাস্ট চার্জ', 'moisture'],
  ['amoled', 'oled', 'elvdd', 'elvss', 'avdd', 'green line', 'গ্রিন লাইন', 'pink line', 'fpc', 'cof'],
  ['underfill', 'black glue', 'ব্ল্যাক গ্লু', 'আন্ডারফিল', 'pop', 'double decker', 'ডাবল লেয়ার', 'cpu swap', '9008'],
  ['wireless', 'ওয়্যারলেস', 'qi', 'nfc', 'sub-board', 'সাব বোর্ড', 'coaxial', 'কো-অ্যাক্সিয়াল'],
  ['sop', 'qc', 'checklist', 'চেকলিস্ট', 'pricing', 'প্রাইসিং', 'dead risk', 'ডেড রিস্ক', 'warranty'],
];

function expandQueryTerms(raw: string): string[] {
  const base = raw.trim().toLowerCase();
  if (!base) return [];
  const terms = new Set<string>([base]);
  for (const token of base.split(/\s+/)) {
    if (token.length >= 2) terms.add(token);
  }
  for (const group of SYNONYM_GROUPS) {
    if (group.some((word) => base.includes(word) || word.includes(base))) {
      for (const word of group) {
        terms.add(word);
      }
    }
  }
  return Array.from(terms);
}

type SearchResultItem =
  | {
      key: string;
      kind: 'smd';
      title: string;
      subtitle: string;
      badge: string;
      bookLabel: string;
      accent: string;
      filterToken: string;
      score: number;
    }
  | {
      key: string;
      kind: 'ch19';
      title: string;
      subtitle: string;
      badge: string;
      bookLabel: string;
      accent: string;
      score: number;
    }
  | {
      key: string;
      kind: 'bonus';
      chapterId: string;
      title: string;
      subtitle: string;
      badge: string;
      bookLabel: string;
      score: number;
    }
  | {
      key: string;
      kind: 'sw_bonus';
      chapterId: string;
      title: string;
      subtitle: string;
      badge: string;
      bookLabel: string;
      score: number;
    }
  | {
      key: string;
      kind: 'builtin';
      bookId: BookId;
      bookLabel: string;
      chapterNumber: string;
      title: string;
      subtitle: string;
      startPage: number;
      accent: string;
      locked: boolean;
      score: number;
    }
  | {
      key: string;
      kind: 'custom';
      chapter: BookChapterRecord;
      bookLabel: string;
      title: string;
      subtitle: string;
      accent: string;
      locked: boolean;
      score: number;
    };

const QUICK_CHIPS = [
  'রেজিস্টর',
  'ক্যাপাসিটর',
  'ফ্ল্যাশ',
  'IMEI',
  'চার্জিং',
  'PMIC',
  'ডিসপ্লে',
  'Panic Full',
  'MOSFET',
  'FRP',
  'থার্মাল',
  'AMOLED',
  'Underfill',
];

interface UniversalBookSearchModalProps {
  open: boolean;
  onClose: () => void;
  allCustomChapters: BookChapterRecord[];
  canAccessBook: (bookId: BookId) => boolean;
  isBookFree: (bookId: BookId) => boolean;
  onJumpBuiltIn: (bookId: BookId, page: number) => void;
  onOpenSmdGuide: (filterQuery: string) => void;
  onOpenShortChapter?: () => void;
  onOpenBonusChapter?: (chapterId: string) => void;
  onOpenSoftwareBonusChapter?: (chapterId: string) => void;
  onOpenCustomChapter: (chapter: BookChapterRecord) => void;
}

export const UniversalBookSearchModal: React.FC<UniversalBookSearchModalProps> = ({
  open,
  onClose,
  allCustomChapters,
  canAccessBook,
  isBookFree,
  onJumpBuiltIn,
  onOpenSmdGuide,
  onOpenShortChapter,
  onOpenBonusChapter,
  onOpenSoftwareBonusChapter,
  onOpenCustomChapter,
}) => {
  const [query, setQuery] = useState('');
  const [bookFilter, setBookFilter] = useState<'all' | BookId | 'smd' | 'custom'>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const results = useMemo<SearchResultItem[]>(() => {
    const clean = query.trim().toLowerCase();
    const terms = clean ? expandQueryTerms(clean) : [];

    const scoreText = (haystack: string, titleText: string): number => {
      if (!clean) return 1;
      const hay = haystack.toLowerCase();
      const ttl = titleText.toLowerCase();
      if (ttl.includes(clean)) return 100;
      if (hay.includes(clean)) return 65;
      let s = 0;
      for (const t of terms) {
        if (ttl.includes(t)) s += 30;
        else if (hay.includes(t)) s += 12;
      }
      return s;
    };

    const list: SearchResultItem[] = [];

    // 1. SMD 02.1 Illustrated Component Cards
    if (bookFilter === 'all' || bookFilter === 'smd' || bookFilter === BOOK_ITEM_ID) {
      for (const entry of SMD_SEARCH_ENTRIES) {
        const hay = `${entry.symbol} ${entry.nameBn} ${entry.nameEn} ${entry.keywords}`;
        const score = scoreText(hay, entry.nameBn) + (clean ? 15 : 0);
        if (score > 0 && (clean || bookFilter === 'smd')) {
          list.push({
            key: `smd-${entry.id}`,
            kind: 'smd',
            title: entry.nameBn,
            subtitle: entry.nameEn,
            badge: `CH 02.1 · ${entry.symbol}`,
            bookLabel: 'Hardware · ছবিসহ গাইড',
            accent: '#0B1F4D',
            filterToken: entry.filterToken,
            score,
          });
        }
      }
    }

    // 1.5 Built-in Hardware Chapter 19 (Thermal, Rosin & Short-Circuit Finding)
    if (
      onOpenShortChapter &&
      (bookFilter === 'all' || bookFilter === 'custom' || bookFilter === BOOK_ITEM_ID)
    ) {
      const ch19Title = 'অধ্যায় ১৯: থার্মাল ক্যামেরা, রোজিন ও শর্ট-সার্কিট ফাইন্ডিং';
      const ch19Hay =
        '19 ১৯ থার্মাল ক্যামেরা thermal camera রোজিন rosin smoke ধোঁয়া শর্ট short circuit short killer gr diode mode ডায়োড মোড leakage লিকেজ অটো কারেন্ট safe voltage injection ইনজেকশন ফ্রিজ স্প্রে ipa cooling spray vph vbat vbus buck';
      const ch19Score = scoreText(ch19Hay, ch19Title);
      if (ch19Score > 0) {
        list.push({
          key: 'builtin-ch19-short',
          kind: 'ch19',
          title: ch19Title,
          subtitle: 'Diode GR, Rosin Smoke, Thermal Camera & Safe Voltage Injection',
          badge: 'CH 19 · NEW',
          bookLabel: 'Hardware · ডিজিটাল আপডেট',
          accent: '#D97706',
          score: ch19Score + 10,
        });
      }
    }

    // 1.75 Built-in Hardware Bonus Chapters 20 to 24
    if (
      onOpenBonusChapter &&
      (bookFilter === 'all' || bookFilter === 'custom' || bookFilter === BOOK_ITEM_ID)
    ) {
      for (const bch of HARDWARE_BONUS_CHAPTERS) {
        const hay = `${bch.number} ${bch.category} ${bch.titleBn} ${bch.titleEn} ${bch.topicsSummary} ${bch.searchKeywords}`;
        const bScore = scoreText(hay, `${bch.titleBn} ${bch.titleEn}`);
        if (bScore > 0) {
          list.push({
            key: `bonus-${bch.id}`,
            kind: 'bonus',
            chapterId: bch.id,
            title: bch.titleBn,
            subtitle: bch.topicsSummary,
            badge: `CH ${bch.number} · NEW`,
            bookLabel: 'Hardware · ডিজিটাল আপডেট',
            score: bScore + 10,
          });
        }
      }
    }

    // 2. Built-in Hardware Book (18 CH)
    if (bookFilter === 'all' || bookFilter === BOOK_ITEM_ID) {
      const unlocked = canAccessBook(BOOK_ITEM_ID) || isBookFree(BOOK_ITEM_ID);
      for (const ch of BOOK_CHAPTERS) {
        const hay = `${ch.number} ${ch.category} ${ch.titleBn} ${ch.titleEn} ${ch.topics}`;
        const score = scoreText(hay, `${ch.titleBn} ${ch.titleEn}`);
        if (score > 0) {
          list.push({
            key: `hw-${ch.number}`,
            kind: 'builtin',
            bookId: BOOK_ITEM_ID,
            bookLabel: 'Hardware Book',
            chapterNumber: ch.number,
            title: ch.titleBn,
            subtitle: `${ch.titleEn} · ${ch.topics}`,
            startPage: ch.startPage,
            accent: '#0B1F4D',
            locked: !unlocked && ch.startPage > FREE_SAMPLE_END_PAGE,
            score,
          });
        }
      }
    }

    // 3. Built-in Software Book (12 CH + lessons)
    if (bookFilter === 'all' || bookFilter === SOFTWARE_BOOK_ITEM_ID) {
      const unlocked =
        canAccessBook(SOFTWARE_BOOK_ITEM_ID) || isBookFree(SOFTWARE_BOOK_ITEM_ID);
      for (const ch of SOFTWARE_BOOK_CHAPTERS) {
        const lessonsText = ch.lessonsList.join(' ');
        const hay = `${ch.number} ${ch.category} ${ch.titleBn} ${ch.titleEn} ${ch.topics} ${lessonsText}`;
        const score = scoreText(hay, `${ch.titleBn} ${ch.titleEn} ${lessonsText}`);
        if (score > 0) {
          list.push({
            key: `sw-${ch.number}`,
            kind: 'builtin',
            bookId: SOFTWARE_BOOK_ITEM_ID,
            bookLabel: 'Software Book',
            chapterNumber: ch.number,
            title: ch.titleBn,
            subtitle: `${ch.titleEn} · ${ch.lessonsList.slice(0, 4).join(', ')}`,
            startPage: ch.startPage,
            accent: '#062E2B',
            locked: !unlocked && ch.startPage > FREE_SAMPLE_END_PAGE,
            score,
          });
        }
      }
      for (const sch of SOFTWARE_BONUS_CHAPTERS) {
        const secText = sch.sections
          .map(
            (s) =>
              `${s.titleBn} ${s.titleEn} ${s.body} ${s.points.join(' ')} ${(s.commands ?? [])
                .map((c) => `${c.label} ${c.command} ${c.note}`)
                .join(' ')}`
          )
          .join(' ');
        const tblText = sch.tables
          .map((t) => `${t.title} ${t.headers.join(' ')} ${t.rows.flat().join(' ')}`)
          .join(' ');
        const hay = `${sch.number} ${sch.category} ${sch.titleBn} ${sch.titleEn} ${sch.topicsSummary} ${sch.searchKeywords} ${secText} ${tblText}`;
        const score = scoreText(
          hay,
          `${sch.titleBn} ${sch.titleEn} ${sch.searchKeywords}`
        );
        if (score > 0) {
          list.push({
            key: `sw-bonus-${sch.id}`,
            kind: 'sw_bonus',
            chapterId: sch.id,
            title: sch.titleBn,
            subtitle: `${sch.titleEn} · ${sch.topicsSummary}`,
            badge: `CH ${sch.number} · NEW`,
            bookLabel: 'Software Book',
            score: score + 2,
          });
        }
      }
    }

    // 4. Built-in iPhone Pro Book (17 CH)
    if (bookFilter === 'all' || bookFilter === IPHONE_BOOK_ITEM_ID) {
      const unlocked =
        canAccessBook(IPHONE_BOOK_ITEM_ID) || isBookFree(IPHONE_BOOK_ITEM_ID);
      for (const ch of IPHONE_BOOK_CHAPTERS) {
        const hay = `${ch.number} ${ch.category} ${ch.titleBn} ${ch.titleEn} ${ch.topics}`;
        const score = scoreText(hay, `${ch.titleBn} ${ch.titleEn}`);
        if (score > 0) {
          list.push({
            key: `ip-${ch.number}`,
            kind: 'builtin',
            bookId: IPHONE_BOOK_ITEM_ID,
            bookLabel: 'iPhone Pro',
            chapterNumber: ch.number,
            title: ch.titleBn,
            subtitle: `${ch.titleEn} · ${ch.topics}`,
            startPage: ch.startPage,
            accent: '#1E3A5F',
            locked: !unlocked && ch.startPage > IPHONE_FREE_SAMPLE_END_PAGE,
            score,
          });
        }
      }
    }

    // 5. All Published Custom Chapters from Admin CMS
    if (bookFilter === 'all' || bookFilter === 'custom' || bookFilter === BOOK_ITEM_ID || bookFilter === SOFTWARE_BOOK_ITEM_ID || bookFilter === IPHONE_BOOK_ITEM_ID) {
      for (const ch of allCustomChapters) {
        if (
          bookFilter !== 'all' &&
          bookFilter !== 'custom' &&
          ch.bookId !== bookFilter
        ) {
          continue;
        }
        const sectionsText = ch.sections
          .map(
            (s) =>
              `${s.heading} ${s.symbol} ${s.appearance} ${s.body} ${s.bullets.join(' ')} ${s.meterTest} ${s.faultSymptoms}`
          )
          .join(' ');
        const hay = `${ch.chapterNumber} ${ch.category} ${ch.titleBn} ${ch.titleEn} ${ch.summary} ${ch.introNote} ${sectionsText}`;
        const score = scoreText(hay, `${ch.titleBn} ${ch.titleEn}`);
        if (score > 0) {
          const isBuiltIn =
            ch.bookId === BOOK_ITEM_ID ||
            ch.bookId === SOFTWARE_BOOK_ITEM_ID ||
            ch.bookId === IPHONE_BOOK_ITEM_ID;
          const unlocked =
            ch.isFree ||
            (isBuiltIn &&
              (canAccessBook(ch.bookId as BookId) ||
                isBookFree(ch.bookId as BookId)));
          const bookLabel =
            ch.bookId === IPHONE_BOOK_ITEM_ID
              ? 'iPhone Pro · নতুন অধ্যায়'
              : ch.bookId === SOFTWARE_BOOK_ITEM_ID
              ? 'Software · নতুন অধ্যায়'
              : ch.bookId === BOOK_ITEM_ID
              ? 'Hardware · নতুন অধ্যায়'
              : 'নতুন প্রকাশিত বই';
          list.push({
            key: `cms-${ch.id}`,
            kind: 'custom',
            chapter: ch,
            bookLabel,
            title: ch.titleBn,
            subtitle: ch.summary || ch.titleEn || `${ch.sections.length}টি সেকশন`,
            accent:
              ch.bookId === IPHONE_BOOK_ITEM_ID
                ? '#1E3A5F'
                : ch.bookId === SOFTWARE_BOOK_ITEM_ID
                ? '#062E2B'
                : '#0B1F4D',
            locked: !unlocked,
            score: score + (ch.isNew ? 8 : 0),
          });
        }
      }
    }

    return list.sort((a, b) => b.score - a.score).slice(0, 40);
  }, [query, bookFilter, allCustomChapters, canAccessBook, isBookFree, onOpenShortChapter, onOpenBonusChapter]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[140] bg-slate-950/65 backdrop-blur-[2px] flex items-start justify-center p-2 sm:p-6 pt-6 sm:pt-14"
      role="dialog"
      aria-modal="true"
      aria-label="Universal Book Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[86dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 flex items-center gap-2.5 shrink-0">
          <Search className="w-5 h-5 text-[#0B1F4D] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="সব বইয়ে খুঁজুন (যেমন: রেজিস্টর, ফ্ল্যাশ, IMEI, Panic, LDO)..."
            className="flex-1 min-w-0 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer shrink-0"
          >
            বন্ধ
          </button>
        </div>

        {/* Book Filter Tabs */}
        <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {(
            [
              ['all', 'সব বই'],
              ['smd', 'SMD গাইড (ছবিসহ)'],
              [BOOK_ITEM_ID, 'Hardware'],
              [SOFTWARE_BOOK_ITEM_ID, 'Software'],
              [IPHONE_BOOK_ITEM_ID, 'iPhone Pro'],
              ['custom', 'নতুন অধ্যায়'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setBookFilter(id)}
              className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                bookFilter === id
                  ? 'bg-[#0B1F4D] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Quick Chips when empty */}
        {!query.trim() && (
          <div className="px-4 py-3 border-b border-slate-100 bg-white shrink-0">
            <p className="text-[11px] font-semibold text-slate-500 mb-2">
              দ্রুত খুঁজতে ট্যাপ করুন:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-100 hover:text-[#0B1F4D] text-slate-700 text-xs font-medium cursor-pointer transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-slate-500">
              “{query}” দিয়ে কোনো অধ্যায় পাওয়া যায়নি। অন্য শব্দ (বাংলা বা ইংরেজি) লিখে চেষ্টা করুন।
            </div>
          ) : (
            results.map((item) => {
              if (item.kind === 'smd') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSmdGuide(item.filterToken);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-blue-50/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-[#0B1F4D] flex items-center justify-center shrink-0 mt-0.5">
                        <Cpu className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-[#0B1F4D]">{item.badge}</span>
                          <span className="text-slate-500">· {item.bookLabel}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold shrink-0">
                      খুলুন
                    </span>
                  </button>
                );
              }

              if (item.kind === 'ch19') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenShortChapter?.();
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-amber-50/80 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Flame className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-amber-700">{item.badge}</span>
                          <span className="text-slate-500">· {item.bookLabel}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold shrink-0">
                      খুলুন
                    </span>
                  </button>
                );
              }

              if (item.kind === 'bonus') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenBonusChapter?.(item.chapterId);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-amber-50/80 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <BookOpen className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-amber-700">{item.badge}</span>
                          <span className="text-slate-500">· {item.bookLabel}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-bold shrink-0">
                      খুলুন
                    </span>
                  </button>
                );
              }

              if (item.kind === 'sw_bonus') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSoftwareBonusChapter?.(item.chapterId);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-teal-50/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#EDF6F5] border border-[#BCD9D6] text-[#062E2B] flex items-center justify-center shrink-0 mt-0.5">
                        <Smartphone className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-amber-700">{item.badge}</span>
                          <span className="text-slate-500">· {item.bookLabel}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#062E2B] text-white text-[10px] font-bold shrink-0">
                      খুলুন
                    </span>
                  </button>
                );
              }

              if (item.kind === 'custom') {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCustomChapter(item.chapter);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-emerald-50/70 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-emerald-800">
                            CH {item.chapter.chapterNumber}
                          </span>
                          <span className="text-slate-500">· {item.bookLabel}</span>
                          {item.chapter.isNew && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-bold">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                      </div>
                    </div>
                    <span className="shrink-0 flex items-center gap-1 text-[10px] font-semibold text-slate-500 mt-1">
                      {item.locked ? <Lock className="w-3.5 h-3.5" /> : 'পড়ুন →'}
                    </span>
                  </button>
                );
              }

              const Icon =
                item.bookId === SOFTWARE_BOOK_ITEM_ID ? Smartphone : BookOpen;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpBuiltIn(item.bookId, item.startPage);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex items-start gap-2.5">
                    <span
                      className="w-8 h-8 rounded-lg text-white flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: item.accent }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        <span className="font-bold" style={{ color: item.accent }}>
                          {item.bookLabel}
                        </span>
                        <span className="text-slate-500">
                          · CH {item.chapterNumber} · P.{item.startPage}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="shrink-0 flex items-center gap-1 text-[10px] font-mono font-semibold text-slate-500 mt-1">
                    {item.locked ? <Lock className="w-3.5 h-3.5" /> : `P.${item.startPage}`}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint */}
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span>
            {results.length}টি ফলাফল পাওয়া গেছে (বাংলা ও ইংরেজি উভয়ে খুঁজতে পারবেন)
          </span>
          <span className="hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200">
            Ctrl + K
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};
