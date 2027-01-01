import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Cpu, Search, X } from 'lucide-react';
import smdResistorImg from '../assets/images/smd_resistor_single_1798831848807.jpg';
import smdCapacitorImg from '../assets/images/smd_capacitor_single_1798831848371.jpg';
import smdCoilImg from '../assets/images/smd_coil_single_1798831848655.jpg';
import smdDiodeImg from '../assets/images/smd_diode_single_1798831849245.jpg';
import smdTransistorImg from '../assets/images/smd_transistor_single_1798831864800.jpg';
import smdMosfetImg from '../assets/images/smd_mosfet_single_1798831864516.jpg';
import smdLdoImg from '../assets/images/smd_ldo_dfn4_macro_1798833893769.jpg';
import smdFuseImg from '../assets/images/smd_fuse_single_1798831864867.jpg';
import smdCrystalImg from '../assets/images/smd_crystal_single_1798831865042.jpg';

type ComponentGroup = 'all' | 'passive' | 'semiconductor' | 'power_protection';

interface SmdComponentItem {
  id: string;
  symbol: string;
  nameBn: string;
  nameEn: string;
  group: Exclude<ComponentGroup, 'all'>;
  image: string;
  imageAlt: string;
  appearance: string;
  role: string;
  types: string[];
  meterTest: string;
  faultSymptoms: string;
  shortReading: string;
}

const SMD_COMPONENTS: SmdComponentItem[] = [
  {
    id: 'resistor',
    symbol: 'R',
    nameBn: 'রেজিস্টর',
    nameEn: 'SMD Chip Resistor',
    group: 'passive',
    image: smdResistorImg,
    imageAlt: 'Single black rectangular SMD chip resistor',
    appearance: 'সাধারণত কালো রঙের, দুই পাশে রুপালি প্রান্ত।',
    role: 'বিদ্যুৎ প্রবাহের (Current) গতি কমানো ও নিয়ন্ত্রণ করা, এবং ভোল্টেজ ভাগ (Voltage Divider) করা—যাতে সেন্সিটিভ আইসি অতিরিক্ত কারেন্টে পুড়ে না যায়।',
    types: [
      'ফিক্সড / চিপ রেজিস্টর (যেমন 1kΩ, 10kΩ)',
      'জিরো-ওহম / জাম্পার রেজিস্টর (0Ω — ব্রিজ বা ফিউজের মতো কাজ করে)',
      'কারেন্ট সেন্স / শান্ট রেজিস্টর (R010, R020 — চার্জিং/ব্যাটারি লাইনে)',
      'পুল-আপ ও পুল-ডাউন রেজিস্টর (I2C, SDA, SCL ও Reset লাইনে)',
      'থার্মিস্টর (NTC / PTC — তাপমাত্রা সেন্সিং ও চার্জিং টেম্পারেচার এরর)',
    ],
    meterTest: 'ওহম (Ω) মোডে দুই পাশে মাপলে নির্দিষ্ট মান দেখাবে; ০Ω হলে বিপ দেবে। OL দেখালে ওপেন/নষ্ট।',
    faultSymptoms: 'লাইন ওপেন, চার্জিং টেম্পারেচার এরর, সেন্সর বা I2C লাইন কাজ না করা।',
    shortReading: 'নির্দিষ্ট মান (Ω)',
  },
  {
    id: 'capacitor',
    symbol: 'C',
    nameBn: 'ক্যাপাসিটর',
    nameEn: 'SMD Capacitor (MLCC)',
    group: 'passive',
    image: smdCapacitorImg,
    imageAlt: 'Single brown ceramic MLCC SMD capacitor',
    appearance: 'বাদামি, হলদে বা খয়েরি রঙের ছোট চকচকে ব্লক।',
    role: 'পানির ট্যাংকের মতো অল্প চার্জ জমা রাখা, ভোল্টেজের ঝাঁকুনি/নয়েজ ফিল্টার করা এবং DC ব্লক করে AC সিগন্যাল পার করা।',
    types: [
      'MLCC সিরামিক ক্যাপাসিটর (Non-Polar — কোনো প্লাস-মাইনাস দিক নেই)',
      'ট্যান্টালাম / ইলেকট্রোলাইটিক ক্যাপাসিটর (Polar — + ও − দাগ দেওয়া থাকে)',
      'বাইপাস ও ডিকাপলিং ক্যাপাসিটর (আইসি-এর পাশে নয়েজ গ্রাউন্ডে পাঠায়)',
      'কাপলিং ক্যাপাসিটর (অডিও ও RF সিগন্যাল এক ধাপ থেকে পরের ধাপে নেয়)',
    ],
    meterTest: 'বিপ/ডায়োড মোডে ভালো ক্যাপাসিটর বিপ দেবে না। দুই পাশে গ্রাউন্ডের সাথে বিপ দিলে শর্ট।',
    faultSymptoms: 'ফোন ডেড, ব্যাটারি দ্রুত শেষ হওয়া, বোর্ড গরম হওয়া বা লাইন শর্ট।',
    shortReading: 'বিপ দেবে না',
  },
  {
    id: 'coil',
    symbol: 'L',
    nameBn: 'কয়েল / ইনডাক্টর',
    nameEn: 'Power / Buck / Boost Coil',
    group: 'power_protection',
    image: smdCoilImg,
    imageAlt: 'Single dark gray square SMD power buck inductor coil',
    appearance: 'ধূসর বা কালো রঙের একটু মোটা ও চারকোণা/গোলাকার কোণার ব্লক।',
    role: 'বিদ্যুৎ শক্তিকে চৌম্বক শক্তিতে রূপান্তর করে কারেন্টের ওঠানামা নিয়ন্ত্রণ করা, ভোল্টেজ বাড়ানো-কমানো (Buck/Boost) এবং নয়েজ ছাঁকা।',
    types: [
      'বাক কয়েল (Buck Coil — PMIC/CPU-এর পাশে ভোল্টেজ কমায়)',
      'বুস্ট কয়েল (Boost Coil — ব্যাকলাইট ও ফ্ল্যাশে ভোল্টেজ বাড়ায়, যেমন 20V+)',
      'ফেরাইট বিড / ফিল্টার কয়েল (অডিও, ক্যামেরা ও পাওয়ার লাইনে নয়েজ আটকায়)',
      'কমন মোড চোক / কাপলড কয়েল (USB ডেটা ও ডিসপ্লে MIPI লাইনে জোড়া থাকে)',
    ],
    meterTest: 'ভালো কয়েল দুই পাশে বিপ (Beep) দেবে। বিপ না দিলে কয়েল ওপেন/নষ্ট।',
    faultSymptoms: 'পাওয়ার, ডিসপ্লে ব্যাকলাইট, চার্জিং বা অডিও লাইন বন্ধ হয়ে যাওয়া।',
    shortReading: 'দুই পাশে বিপ',
  },
  {
    id: 'diode',
    symbol: 'D',
    nameBn: 'ডায়োড',
    nameEn: 'SMD / Schottky Diode',
    group: 'semiconductor',
    image: smdDiodeImg,
    imageAlt: 'Single black SMD Schottky diode with silver cathode stripe',
    appearance: 'কালো বডি, এক পাশে সাদা/রুপালি দাগ (ক্যাথোড −)।',
    role: 'একমুখী দরজার মতো—কারেন্টকে শুধু একদিকে যেতে দেয়, উল্টো দিকে ফিরে আসতে দেয় না।',
    types: [
      'রেক্টিফায়ার ডায়োড (সাধারণ একমুখী প্রবাহের জন্য)',
      'শটকি ডায়োড (দ্রুত সুইচ ও কম ড্রপ — ব্যাকলাইট ও চার্জিংয়ে সবচেয়ে বেশি)',
      'জেনার ডায়োড (নির্দিষ্ট ভোল্টেজ ধরে রাখে ও ওভার-ভোল্টেজ সুরক্ষা দেয়)',
      'TVS / ESD প্রোটেকশন ডায়োড (স্ট্যাটিক শক ও হাই-ভোল্টেজ থেকে আইসি বাঁচায়)',
      'LED ডায়োড (ফ্ল্যাশ বা ইন্ডিকেটর আলো দেয়)',
    ],
    meterTest: 'ডায়োড মোডে একদিকে মান দেখাবে (0.150–0.700V), উল্টো দিকে OL। দুদিকেই বিপ হলে শর্ট।',
    faultSymptoms: 'ব্যাকলাইট বন্ধ, চার্জ না হওয়া, ফোন শর্ট বা পোর্ট ডেড।',
    shortReading: 'একদিকে মান / OL',
  },
  {
    id: 'transistor',
    symbol: 'Q',
    nameBn: 'ট্রানজিস্টর',
    nameEn: 'SOT-23 SMD Transistor',
    group: 'semiconductor',
    image: smdTransistorImg,
    imageAlt: 'Single black 3-pin SOT-23 SMD transistor',
    appearance: 'কালো বডি, ৩টি রুপালি পিন (SOT-23 প্যাকেজ)।',
    role: 'ইলেকট্রনিক সুইচ ও অ্যামপ্লিফায়ার হিসেবে কাজ করে—ছোট সিগন্যাল দিয়ে বড় কারেন্ট চালু/বন্ধ করে।',
    types: [
      'BJT ট্রানজিস্টর: NPN ও PNP (৩ পিন — Base, Collector, Emitter)',
      'ডিজিটাল ট্রানজিস্টর (ভেতরেই রেজিস্টর যুক্ত থাকে)',
      'FET / MOSFET (ভোল্টেজ দিয়ে নিয়ন্ত্রিত হাই-স্পিড সুইচ)',
    ],
    meterTest: 'Base-এর সাথে Collector ও Emitter একদিকে মান দেখাবে; সব পিনে বিপ দিলে শর্ট।',
    faultSymptoms: 'চার্জিং কন্ট্রোল, ভাইব্রেটর, ব্যাকলাইট বা সেন্সর সুইচিং ফেল।',
    shortReading: 'সব পিন শর্ট হবে না',
  },
  {
    id: 'mosfet',
    symbol: 'Q / PQ',
    nameBn: 'মসফেট',
    nameEn: 'Power MOSFET (8-Pin)',
    group: 'semiconductor',
    image: smdMosfetImg,
    imageAlt: 'Single black 8-pin SMD power MOSFET chip',
    appearance: 'চ্যাপ্টা কালো ৪/৬/৮ পিনের চিপ (পিন ১-এ ছোট ডট চিহ্ন থাকে)।',
    role: 'সাধারণ ট্রানজিস্টরের চেয়ে অনেক দ্রুত ও কম তাপে বেশি কারেন্ট সুইচ করে—চার্জিং পাথ ও পাওয়ার গেটিংয়ে ব্যবহৃত।',
    types: [
      'N-Channel MOSFET (Gate-এ পজিটিভ + ভোল্টেজ দিলে চালু হয়)',
      'P-Channel MOSFET (Gate-এ লো/মাইনাস ভোল্টেজ দিলে চালু হয় — ব্যাটারি পাথে বেশি)',
    ],
    meterTest: 'পিন: Gate (G), Drain (D), Source (S)। Drain–Source সরাসরি শর্ট হলে মসফেট নষ্ট।',
    faultSymptoms: 'ফোন চার্জ না হওয়া, চার্জিং আইসি গরম হওয়া বা মাদারবোর্ড শর্ট।',
    shortReading: 'D–S শর্ট হবে না',
  },
  {
    id: 'ldo',
    symbol: 'U / LDO',
    nameBn: 'এলডিও রেগুলেটর',
    nameEn: 'Mobile LDO Voltage Regulator (DFN4)',
    group: 'power_protection',
    image: smdLdoImg,
    imageAlt: 'Top and bottom macro view of square 4-pin DFN4 leadless mobile LDO voltage regulator IC with gold contact pads',
    appearance: 'খুবই ছোট চারকোণা চ্যাপ্টা কালো DFN4 প্যাকেজ—বাইরে পা থাকে না, নিচের দিকে ৪ কোণে সোনালি প্যাড ও মাঝে বড় থার্মাল প্যাড থাকে (ক্যামেরা, টাচ ও ফিঙ্গারপ্রিন্টের পাশে)।',
    role: 'ইনপুট ভোল্টেজ থেকে খুবই পরিষ্কার ও স্থির কম ভোল্টেজ তৈরি করে (যেমন 3.8V → নিখুঁত 1.8V, 2.8V বা 1.2V)।',
    types: [
      'মডার্ন DFN4 / XDFN4 ফ্ল্যাট প্যাকেজ (৪টি গোল্ড প্যাড + মাঝের GND থার্মাল প্যাড: VIN, GND, EN, VOUT)',
      'পুরোনো / বিকল্প SOT-23-5 / ৬-পিন LDO (পাশে বের হওয়া পা থাকে)',
      'PMIC ইন্টারনাল LDO (মূল পাওয়ার আইসি-এর ভেতরের বহু ভোল্টেজ লাইন)',
    ],
    meterTest: 'VIN-এ ভোল্টেজ ও EN পিনে সিগন্যাল (সাধারণত 1.8V) থাকলে VOUT বের হবে; না হলে LDO নষ্ট বা আউটপুট শর্ট।',
    faultSymptoms: 'ক্যামেরা এরর, টাচ কাজ না করা, ফিঙ্গারপ্রিন্ট বা সেন্সর বন্ধ।',
    shortReading: 'VIN+EN → VOUT',
  },
  {
    id: 'fuse',
    symbol: 'F',
    nameBn: 'ফিউজ',
    nameEn: 'SMD Ceramic Fuse',
    group: 'power_protection',
    image: smdFuseImg,
    imageAlt: 'Single white ceramic rectangular SMD fuse',
    appearance: 'ছোট সাদা সিরামিক বা কালো বডি, দুই পাশে রুপালি/সোনালি ক্যাপ।',
    role: 'অতিরিক্ত কারেন্ট বা শর্ট হলে নিজে পুড়ে গিয়ে বড় আইসি ও ডিসপ্লে-বোর্ডকে রক্ষা করে।',
    types: [
      'ফাস্ট-অ্যাক্টিং SMD ফিউজ (ব্যাটারি ও চার্জিং পাথে)',
      'ব্যাকলাইট / ডিসপ্লে লাইন ফিউজ (F1/F2 চিহ্নিত থাকে)',
      'পলিসুইচ / রিসেটেবল ফিউজ (PPTC)',
    ],
    meterTest: 'বিপ মোডে দুই পাশে একটানা বিপ (Beep) দেবে। বিপ না দিলে ফিউজ কেটে গেছে।',
    faultSymptoms: 'পাওয়ার, চার্জিং বা ডিসপ্লে ব্যাকলাইট একেবারে বন্ধ।',
    shortReading: 'দুই পাশে বিপ',
  },
  {
    id: 'crystal',
    symbol: 'Y / X',
    nameBn: 'ক্রিস্টাল অসিলেটর',
    nameEn: 'SMD Quartz Crystal (XTAL)',
    group: 'power_protection',
    image: smdCrystalImg,
    imageAlt: 'Single shiny silver-gold 4-pin SMD quartz crystal oscillator',
    appearance: 'রুপালি বা সোনালি ধাতব ক্যাপ, ২ বা ৪টি পিন।',
    role: 'ঘড়ির কাটার মতো CPU, PMIC ও নেটওয়ার্ক সেকশনের জন্য একদম নিখুঁত ক্লক ফ্রিকোয়েন্সি তৈরি করে।',
    types: [
      'RTC ক্রিস্টাল (32.768 kHz — ঘড়ি ও পাওয়ার বুট টাইমিংয়ের জন্য)',
      'RF / বেসব্যান্ড ক্রিস্টাল (19.2 / 26 / 38.4 MHz — নেটওয়ার্ক ও সিগন্যালের জন্য)',
      'TCXO ক্রিস্টাল (তাপমাত্রায় স্থির ফ্রিকোয়েন্সি রাখে)',
    ],
    meterTest: 'সাধারণ মাল্টিমিটারে পুরোপুরি মাপা যায় না—শর্ট চেক করার পর সন্দেহ হলে ভালো বোর্ড থেকে বদলে পরীক্ষা করতে হয়।',
    faultSymptoms: 'ফোন ডেড, নো সার্ভিস, বেসব্যান্ড আননোন বা Wi-Fi/Bluetooth বন্ধ।',
    shortReading: 'শর্ট হবে না',
  },
];

interface SmdComponentsGuideModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}

export const SmdComponentsGuideModal: React.FC<SmdComponentsGuideModalProps> = ({
  open,
  initialQuery = '',
  onClose,
}) => {
  const [group, setGroup] = useState<ComponentGroup>('all');
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    if (open) {
      setGroup('all');
      setQuery(initialQuery);
    }
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SMD_COMPONENTS.filter((item) => {
      if (group !== 'all' && item.group !== group) return false;
      if (!q) return true;
      return (
        item.nameBn.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.symbol.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.types.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [group, query]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[130] bg-slate-950/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="অধ্যায় ০২ (শাখা): মোবাইলের ছোট SMD কম্পোনেন্ট গাইড"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-5xl bg-[#F8FAFC] sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B1F4D] text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-200 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              <span>অধ্যায় ০২ · শাখা ০২.১ (বাস্তব ছবিসহ)</span>
            </p>
            <h2 className="text-lg sm:text-xl font-bold leading-snug mt-0.5">
              মোবাইলের ছোট SMD কম্পোনেন্টের পূর্ণাঙ্গ গাইড
            </h2>
            <p className="text-xs text-blue-100/90 mt-0.5">
              রেজিস্টর, ক্যাপাসিটর, কয়েল, ডায়োড, ট্রানজিস্টর, মসফেট, LDO, ফিউজ ও ক্রিস্টাল — প্রকারভেদ, কাজ ও টেস্টিং
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SMD guide"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `সবগুলো (${SMD_COMPONENTS.length})`],
                ['passive', 'Passive (R/C)'],
                ['semiconductor', 'Semiconductor (D/Q)'],
                ['power_protection', 'Power & Clock'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setGroup(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  group === id
                    ? 'bg-[#0B1F4D] text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="খুঁজুন (যেমন: MOSFET, LDO, R)..."
              className="w-full h-9 pl-9 pr-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900 bg-white"
            />
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Quick Intro */}
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-[#0B1F4D] shrink-0 mt-1" />
            <p>
              মোবাইল মাদারবোর্ড হলো হাজারো ছোট SMD কম্পোনেন্টের একটি শহর। প্রতিটি কম্পোনেন্টের আলাদা প্রতীক (Code) ও কাজ আছে। নিচে প্রতিটি কম্পোনেন্টের <strong>একক বাস্তব ছবি</strong>, প্রকারভেদ ও মাল্টিমিটারে পরীক্ষা করার সহজ নিয়ম দেওয়া হলো।
            </p>
          </div>

          {/* Component Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0">
                    <img
                      src={item.image}
                      alt={item.imageAlt}
                      loading="lazy"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0B1F4D] text-white">
                        {item.symbol}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {item.nameEn}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      {item.nameBn}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      <strong className="text-slate-700">চেনার উপায়:</strong> {item.appearance}
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed space-y-2.5 border-t border-slate-100 pt-3">
                  <p>
                    <strong className="text-slate-900">সহজ কাজ:</strong> {item.role}
                  </p>
                  <div>
                    <strong className="text-slate-900 block mb-1">কত প্রকার:</strong>
                    <ul className="space-y-1 pl-4 list-disc text-slate-600">
                      {item.types.map((type) => (
                        <li key={type}>{type}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 space-y-1">
                    <p>
                      <strong className="text-[#0B1F4D]">মাল্টিমিটার টেস্ট:</strong>{' '}
                      {item.meterTest}
                    </p>
                    <p>
                      <strong className="text-rose-700">নষ্ট হলে লক্ষণ:</strong>{' '}
                      {item.faultSymptoms}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-xl py-10 text-center text-xs text-slate-500">
              কোনো কম্পোনেন্ট পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজে দেখুন।
            </div>
          )}

          {/* Quick Reference Summary Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                এক নজরে মনে রাখার টেবিল (Quick Reference)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[560px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/50">
                    <th className="py-2.5 px-3 font-semibold">ছবি</th>
                    <th className="py-2.5 px-3 font-semibold">কম্পোনেন্ট</th>
                    <th className="py-2.5 px-3 font-semibold">প্রতীক</th>
                    <th className="py-2.5 px-3 font-semibold">ভালো থাকলে রিডিং</th>
                    <th className="py-2.5 px-3 font-semibold">নষ্ট হলে মূল লক্ষণ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {SMD_COMPONENTS.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3">
                        <img
                          src={item.image}
                          alt={item.nameBn}
                          className="w-9 h-9 rounded border border-slate-200 object-contain bg-white"
                        />
                      </td>
                      <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {item.nameBn}
                      </td>
                      <td className="py-2 px-3 font-mono font-bold text-[#0B1F4D] whitespace-nowrap">
                        {item.symbol}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">{item.shortReading}</td>
                      <td className="py-2 px-3">{item.faultSymptoms}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-5 py-3 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500">
            Al Amin Hardware Academy · Mobile Hardware Repair Book (Chapter 02.1)
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
