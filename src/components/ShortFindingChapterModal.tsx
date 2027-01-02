import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, BookOpen, ChevronLeft, ChevronRight, Flame, ShieldAlert, X, Zap } from 'lucide-react';
import thermalPcbImg from '../assets/images/ch19_thermal_pcb_1798834317877.jpg';
import rosinShortImg from '../assets/images/ch19_rosin_real_1798835743037.jpg';
import diodeProbeImg from '../assets/images/ch19_diode_probe_1798834318348.jpg';

type TabId = 'all' | 'methods' | 'injection';

interface GuideSection {
  id: string;
  badge: string;
  group: 'methods' | 'injection';
  titleBn: string;
  titleEn: string;
  image?: string;
  imageAlt?: string;
  summary: string;
  steps: string[];
  warning?: string;
}

const CH19_SECTIONS: GuideSection[] = [
  {
    id: 'diode-gr',
    badge: 'STEP 01',
    group: 'methods',
    titleBn: 'ডায়োড মোড / GR ভ্যালু (Cool Test) দিয়ে শর্ট শনাক্তকরণ',
    titleEn: 'Diode Mode (GR) Cold Resistance Diagnostics',
    image: diodeProbeImg,
    imageAlt: 'Multimeter fine probes performing diode mode GR reading on smartphone PCB',
    summary:
      'বোর্ডে পাওয়ার দেওয়ার আগেই লাল প্রোব গ্রাউন্ডে (GND) এবং কালো প্রোব টেস্ট পয়েন্ট বা ক্যাপাসিটরের পজিটিভ মাথায় রেখে রিডিং নিন। এতে নিরাপদে জানা যায় কোন লাইন শর্ট, হাফ-শর্ট নাকি ওপেন।',
    steps: [
      '0.000V – 0.005V (বিপ): ফুল শর্ট (Full Short) — লাইনের কোনো ক্যাপাসিটর বা আইসি সরাসরি গ্রাউন্ড হয়ে গেছে।',
      '0.010V – 0.120V (কম মান): হাফ শর্ট / লিকেজ (Half Short / Leakage) — সাধারণত CPU বা বড় পাওয়ার লাইনে সতর্কভাবে যাচাই করতে হয়।',
      '0.250V – 0.650V: স্বাভাবিক GR রিডিং (Healthy Line) — বেশিরভাগ ক্যামেরা, ডিসপ্লে, I2C ও VPH লাইনে।',
      'OL (Open Line): ট্র্যাক কাটা, কয়েল/রেজিস্টর ওপেন অথবা আইসির বল ডিসকানেক্টেড।',
    ],
  },
  {
    id: 'rosin-smoke',
    badge: 'STEP 02',
    group: 'methods',
    titleBn: 'রোজিন ধোঁয়া (Rosin Smoke) পদ্ধতি — শূন্য খরচে নিখুঁত শর্ট খোঁজা',
    titleEn: 'Low-Cost Rosin Flux Smoke Hotspot Detection',
    image: rosinShortImg,
    imageAlt: 'Smartphone PCB coated in white rosin flux smoke with one shorted brown SMD capacitor showing a melted clear spot',
    summary:
      'থার্মাল ক্যামেরা না থাকলেও সোল্ডারিং আয়রনের মাথায় সামান্য রোজিন নিয়ে সন্দেহভাজন অংশে হালকা সাদা ধোঁয়ার প্রলেপ দিন। এরপর সীমিত ভোল্টেজ ইনজেক্ট করলেই যে পার্টসটি গরম হবে, ঠিক তার ওপরের সাদা রোজিন সবার আগে গলে পরিষ্কার হয়ে যাবে।',
    steps: [
      'বোর্ডের সন্দেহভাজন এরিয়া আগে IPA দিয়ে পরিষ্কার করে শুকিয়ে নিন।',
      'রোজিন ধোঁয়ার পাতলা ও সমান সাদা স্তর দিন (খুব মোটা প্রলেপ দেবেন না)।',
      'ডিসি পাওয়ার সাপ্লাই দিয়ে ওই লাইনের নিরাপদ ভোল্টেজ দিন এবং খুব কাছ থেকে লক্ষ্য করুন।',
      'প্রথম যে ক্যাপাসিটর বা আইসি চকচক করে গলবে, সেটিই মূলত শর্ট সৃষ্টিকারী পার্টস।',
    ],
    warning:
      'সাবধান: CPU বা NAND-এর মতো সেকেন্ডারি লো-ভোল্টেজ লাইনে কখনোই ৪ ভোল্ট দেবেন না—এতে ভালো CPU মুহূর্তেই নষ্ট হয়ে যেতে পারে।',
  },
  {
    id: 'thermal-camera',
    badge: 'STEP 03',
    group: 'methods',
    titleBn: 'থার্মাল ক্যামেরা বিশ্লেষণ ও "নকল হটস্পট" চেনার কৌশল',
    titleEn: 'Infrared Thermal Imaging & False Hotspot Traps',
    image: thermalPcbImg,
    imageAlt: 'Infrared thermal camera showing PCB hotspot near PMIC SMD capacitor',
    summary:
      'থার্মাল ক্যামেরা সেকেন্ডের মধ্যেই ১০mA–২০mA-এর মতো অতি সূক্ষ্ম লিকেজও ধরে ফেলে। তবে অভিজ্ঞ না হলে আসল শর্ট ক্যাপাসিটরের বদলে ভুল আইসি তুলে ফেলার ঝুঁকি থাকে।',
    steps: [
      'প্রথমে লো-অ্যাম্পিয়ারে (0.5A–1A) বোর্ড পর্যবেক্ষণ করুন—সবচেয়ে উজ্জ্বল হলুদ-সাদা বিন্দুটি লক্ষ্য করুন।',
      'যদি চার্জিং আইসি বা PMIC হালকা গরম হয় কিন্তু পাশে থাকা ছোট ক্যাপাসিটর বেশি উজ্জ্বল হয়, তবে আগে ক্যাপাসিটর তুলুন।',
      'কপার গ্রাউন্ড প্লেন তাপ ছড়িয়ে দেয়, তাই ধাতব শিল্ডিং খুলে নিয়ে এবং বোর্ডের উভয় পিঠ (Top ও Bottom) দেখে নিশ্চিত হোন।',
    ],
  },
  {
    id: 'safe-injection',
    badge: 'SAFETY 04',
    group: 'injection',
    titleBn: 'সেফ ভোল্টেজ ইনজেকশন ও শর্ট কিলার ব্যবহারের আসল নিয়ম',
    titleEn: 'Safe Voltage Injection & Short-Killer Limits',
    summary:
      'শর্ট কিলার বা DC সাপ্লাই দিয়ে শর্ট লাইনে পাওয়ার দেওয়ার আগে সবসময় সেই লাইনের সর্বোচ্চ স্বাভাবিক ভোল্টেজের চেয়ে কম বা সমান ভোল্টেজ সেট করুন।',
    steps: [
      'সবসময় লাইনের ডায়াগ্রাম বা নেট নেম দেখে ভোল্টেজ ঠিক করুন (যেমন 0.8V/1.2V/1.8V/3.8V)।',
      'ব্ল্যাক ক্লিপ (GND) ভালো গ্রাউন্ড পয়েন্টে ও রেড প্রোব সরাসরি শর্ট লাইনের কয়েল বা ক্যাপাসিটরে ধরুন।',
      'প্রথমে কম কারেন্ট (1A) দিয়ে শুরু করুন; না গললে ধীরে ধীরে 2A–3A পর্যন্ত বাড়ান।',
      '২–৩ সেকেন্ডের বেশি একটানা শর্ট কিলার ধরে রাখবেন না—হালকা স্পর্শ করে তাপ লক্ষ্য করুন।',
    ],
    warning:
      'নিয়ম: যে লাইনের ভোল্টেজ আপনি নিশ্চিত জানেন না, সেখানে সর্বোচ্চ 1.0V (1A) দিয়ে পরীক্ষা শুরু করুন।',
  },
  {
    id: 'cooling-spray',
    badge: 'PRO 05',
    group: 'methods',
    titleBn: 'ফ্রিজ স্প্রে / IPA ও ক্যাপাসিটর-আইসি আলাদা করার কৌশল',
    titleEn: 'Micro-Leakage IPA Test & Capacitor vs IC Isolation',
    summary:
      'যেখানে রোজিন গলার মতো যথেষ্ট তাপ তৈরি হয় না (যেমন 15mA–40mA অটো-কারেন্ট), সেখানে পাতলা IPA বা ফ্রিজ স্প্রে দ্রুত কাজ করে।',
    steps: [
      'হালকা IPA ছড়িয়ে দিয়ে পাওয়ার দিন; যে পার্টসটি প্রথমে শুকিয়ে যাবে সেটিই গরম হচ্ছে।',
      'বাক কয়েল (Buck Coil) তুলে ফেললে শর্ট কয়েলের কোন পাশে আছে (PMIC সাইড নাকি CPU/লোড সাইড) তা এক সেকেন্ডে নিশ্চিত হওয়া যায়।',
      'যদি একই লাইনের কয়েকটি ক্যাপাসিটরের মধ্যে সিদ্ধান্ত নিতে অসুবিধা হয়, একটি তুলে GR মেপে আবার নিশ্চিত হোন।',
    ],
  },
];

const SAFE_INJECTION_TABLE = [
  {
    line: 'VBAT / VPH_PWR / SYS',
    normalV: '3.7V – 4.2V',
    injectV: '3.8V – 4.0V',
    maxA: '2A – 4A',
    risk: 'কম (Primary Line)',
  },
  {
    line: 'VBUS (USB Charging)',
    normalV: '5.0V (Fast 9V)',
    injectV: '4.5V – 5.0V',
    maxA: '1.5A – 2.5A',
    risk: 'মাঝারি (OVP চেক করুন)',
  },
  {
    line: 'VIO / VDD_1V8 (Logic / I2C)',
    normalV: '1.8V',
    injectV: '1.2V – 1.8V',
    maxA: '1A – 2A',
    risk: 'উচ্চ (CPU/Sensor যুক্ত)',
  },
  {
    line: 'RAM / LPDDR Supply',
    normalV: '1.1V – 1.2V',
    injectV: '0.9V – 1.1V',
    maxA: '1.5A – 2.5A',
    risk: 'অতি উচ্চ',
  },
  {
    line: 'CPU Core / Buck (MODEM/APC)',
    normalV: '0.75V – 0.95V',
    injectV: '0.7V – 0.8V',
    maxA: '1A – 2A',
    risk: 'সর্বোচ্চ সতর্কতা!',
  },
  {
    line: 'Camera / Display AVDD / VSP',
    normalV: '2.8V – 5.5V',
    injectV: '2.5V – 2.8V',
    maxA: '1A – 1.5A',
    risk: 'মাঝারি',
  },
];

const HEALTHY_GR_TABLE = [
  { line: 'VBAT / VPH_PWR', healthy: '0.280V – 0.450V', shortAlert: '< 0.050V / বিপ' },
  { line: 'VBUS (Type-C / Micro)', healthy: '0.450V – 0.650V', shortAlert: '< 0.150V' },
  { line: 'USB D+ / D− (Data)', healthy: '0.450V – 0.700V (সমান মান)', shortAlert: 'পার্থক্য > 0.100V' },
  { line: 'I2C (SDA / SCL)', healthy: '0.350V – 0.600V (সমান মান)', shortAlert: '0.000V / OL' },
  { line: 'CPU / GPU Core Buck', healthy: '0.030V – 0.150V (স্বাভাবিকভাবে কম)', shortAlert: '0.000V – 0.004V' },
  { line: 'VIO 1.8V / Display MIPI', healthy: '0.280V – 0.550V', shortAlert: '< 0.080V / OL' },
];

interface ShortFindingChapterModalProps {
  open: boolean;
  onClose: () => void;
  variant?: 'modal' | 'inline';
  zoomMultiplier?: number;
  watermarkText?: string;
  onPrevToPdf?: () => void;
  onNextToCh20?: () => void;
  onBackToToc?: () => void;
}

export const ShortFindingChapterModal: React.FC<ShortFindingChapterModalProps> = ({
  open,
  onClose,
  variant = 'modal',
  zoomMultiplier = 1,
  watermarkText,
  onPrevToPdf,
  onNextToCh20,
  onBackToToc,
}) => {
  const isInline = variant === 'inline';
  const [tab, setTab] = useState<TabId>('all');

  useEffect(() => {
    if (open) setTab('all');
  }, [open]);

  useEffect(() => {
    if (!open || isInline) return;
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
  }, [open, isInline, onClose]);

  if (!open) return null;
  if (!isInline && typeof document === 'undefined') return null;

  const visibleSections =
    tab === 'all' ? CH19_SECTIONS : CH19_SECTIONS.filter((s) => s.group === tab);
  const maxWidthPx = Math.round(Math.max(420, Math.min(1280, 920 * zoomMultiplier)));
  const fontScale = Math.max(0.9, Math.min(1.22, zoomMultiplier));

  const bodyContent = (
    <div
      className={
        isInline
          ? 'w-full bg-white border border-[#DCD9CE] rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col relative'
          : 'w-full sm:max-w-5xl bg-[#F8FAFC] sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[94dvh] flex flex-col overflow-hidden'
      }
      onClick={isInline ? undefined : (e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="bg-[#0B1F4D] text-white px-5 py-4 sm:px-7 sm:py-5 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>অধ্যায় ১৯ · নতুন সংযোজন (ডিজিটাল আপডেট)</span>
          </p>
          <h2 className="text-lg sm:text-2xl font-bold leading-snug mt-0.5">
            থার্মাল ক্যামেরা, রোজিন ও শর্ট-সার্কিট ফাইন্ডিং মাস্টারক্লাস
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5">
            ডায়োড মোড (GR ভ্যালু), রোজিন ধোঁয়া, ইনফ্রারেড থার্মাল ও নিরাপদ ভোল্টেজ ইনজেকশন গাইড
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
            aria-label="Close Chapter 19"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center gap-1.5 shrink-0">
        {(
          [
            ['all', `সব ধাপ (${CH19_SECTIONS.length})`],
            ['methods', 'শনাক্তকরণ পদ্ধতি (GR/রোজিন/থার্মাল)'],
            ['injection', 'সেফ ইনজেকশন ও সতর্কতা'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === id
                ? 'bg-[#0B1F4D] text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scrollable Content */}
      <div
        className={
          isInline
            ? 'bg-[#F8FAFC] p-4 sm:p-6 space-y-5'
            : 'flex-1 overflow-y-auto p-4 sm:p-5 space-y-5'
        }
      >
          {/* Intro Callout */}
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-[#0B1F4D] shrink-0 mt-1" />
            <p>
              মাদারবোর্ডের শর্ট-সার্কিট ও অটো-কারেন্ট লিকেজ খুঁজে বের করাই একজন দক্ষ টেকনিশিয়ানের সবচেয়ে বড় শক্তি। ভুল ভোল্টেজ ইনজেক্ট করলে ভালো CPU পুড়ে যেতে পারে—তাই নিচে ধাপে ধাপে <strong>নিরাপদ GR রিডিং, রোজিন, থার্মাল ক্যামেরা ও ভোল্টেজ ইনজেকশন চার্ট</strong> দেওয়া হলো।
            </p>
          </div>

          {/* Section Cards */}
          <div className="space-y-4">
            {visibleSections.map((sec) => (
              <article
                key={sec.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-12">
                  {sec.image && (
                    <div className="md:col-span-5 bg-slate-100 border-b md:border-b-0 md:border-r border-slate-200">
                      <img
                        src={sec.image}
                        alt={sec.imageAlt || sec.titleBn}
                        loading="lazy"
                        className="w-full h-52 md:h-full object-cover"
                      />
                    </div>
                  )}
                  <div
                    className={`p-4 sm:p-5 space-y-3 ${
                      sec.image ? 'md:col-span-7' : 'md:col-span-12'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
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

                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {sec.summary}
                    </p>

                    <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {sec.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>

                    {sec.warning && (
                      <div className="bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-xs text-rose-900 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>{sec.warning}</span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Safe Voltage Injection Chart */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-amber-50/70 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900">
                নিরাপদ ভোল্টেজ ইনজেকশন চার্ট (ওয়ার্কবেঞ্চ সেফটি টেবিল)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[560px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/60">
                    <th className="py-2.5 px-3 font-semibold">পাওয়ার লাইন</th>
                    <th className="py-2.5 px-3 font-semibold">স্বাভাবিক ভোল্টেজ</th>
                    <th className="py-2.5 px-3 font-semibold">নিরাপদ ইনজেকশন</th>
                    <th className="py-2.5 px-3 font-semibold">কারেন্ট লিমিট</th>
                    <th className="py-2.5 px-3 font-semibold">ঝুঁকির মাত্রা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {SAFE_INJECTION_TABLE.map((row) => (
                    <tr key={row.line} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {row.line}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{row.normalV}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700 whitespace-nowrap">
                        {row.injectV}
                      </td>
                      <td className="py-2.5 px-3 font-mono whitespace-nowrap">{row.maxA}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{row.risk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Healthy GR Quick Reference Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#0B1F4D] shrink-0" />
              <h3 className="text-sm font-bold text-slate-900">
                এক নজরে গুরুত্বপূর্ণ লাইনের GR ভ্যালু (Diode Mode)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs min-w-[480px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/60">
                    <th className="py-2.5 px-3 font-semibold">লাইন / সেকশন</th>
                    <th className="py-2.5 px-3 font-semibold">ভালো থাকলে GR মান</th>
                    <th className="py-2.5 px-3 font-semibold">সমস্যা / শর্ট লক্ষণ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {HEALTHY_GR_TABLE.map((row) => (
                    <tr key={row.line} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {row.line}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700 whitespace-nowrap">
                        {row.healthy}
                      </td>
                      <td className="py-2.5 px-3 text-rose-700 whitespace-nowrap">
                        {row.shortAlert}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {isInline && onPrevToPdf ? (
            <button
              type="button"
              onClick={onPrevToPdf}
              className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>অধ্যায় ১৮ (PDF)</span>
            </button>
          ) : (
            <p className="text-[11px] text-slate-500">
              Al Amin Hardware Academy · Mobile Hardware Repair Book (Chapter 19)
            </p>
          )}

          {isInline && onNextToCh20 ? (
            <button
              type="button"
              onClick={onNextToCh20}
              className="min-h-[38px] inline-flex items-center gap-1 px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
            >
              <span>পরের: অধ্যায় ২০</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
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

      {isInline && watermarkText && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-around overflow-hidden"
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
      className="fixed inset-0 z-[130] bg-slate-950/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="অধ্যায় ১৯: থার্মাল ক্যামেরা, রোজিন ও শর্ট-সার্কিট ফাইন্ডিং মাস্টারক্লাস"
      onClick={onClose}
    >
      {bodyContent}
    </div>,
    document.body
  );
};
