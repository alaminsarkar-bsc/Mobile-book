import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Gift,
  ImagePlus,
  KeyRound,
  ListVideo,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  compressImageFileToDataUrl,
  fetchCourseQuiz,
  saveCourseQuizAdmin,
} from '../../services/storeService';
import { BookCoverArt } from '../BookCoverArt';
import {
  SCHEMA_LIMITS,
  SOFTWARE_PDF_ASSET_URL,
  type CourseLessonRecord,
  type CourseQuizQuestion,
  type CourseRecord,
  type ProductCategory,
  type ProductDeliveryType,
  type ProductLicenseRecord,
  type ProductServerLinkRecord,
  type ProductStockStatus,
  DEFAULT_REMOTE_PRICE_LABEL,
  type RemotePlatform,
  type RemoteServiceRecord,
  type StoreProductRecord,
  type StoreSettings,
} from '../../types/bookStore';
import { AdminSearchBar, AdminSubjectHeader } from './AdminShared';

// ==================== 1. BOOKS & 1+1 COMBO OFFER SETTINGS ====================

interface SubBookFormState {
  bookTitle: string;
  bookSubtitle: string;
  isAvailable: boolean;
  isFree: boolean;
  coverImageUrl: string;
}

interface BooksSettingsViewProps {
  settings: StoreSettings;
  softwareSettings: StoreSettings;
  formSettings: Omit<StoreSettings, 'updatedAt'>;
  onChangeFormSettings: (next: Omit<StoreSettings, 'updatedAt'>) => void;
  priceBdtInput: string;
  onChangePriceBdtInput: (val: string) => void;
  regularPriceBdtInput: string;
  onChangeRegularPriceBdtInput: (val: string) => void;
  savingSettings: boolean;
  settingsSavedMsg: string;
  onSaveMainBook: (e: React.FormEvent) => void;
  swFormSettings: SubBookFormState;
  onChangeSwFormSettings: (next: SubBookFormState) => void;
  swPriceInput: string;
  onChangeSwPriceInput: (val: string) => void;
  swRegularPriceInput: string;
  onChangeSwRegularPriceInput: (val: string) => void;
  savingSwSettings: boolean;
  swSettingsSavedMsg: string;
  onSaveSoftwareBook: (e: React.FormEvent) => void;
  iphoneSettings: StoreSettings;
  ipFormSettings: SubBookFormState;
  onChangeIpFormSettings: (next: SubBookFormState) => void;
  ipPriceInput: string;
  onChangeIpPriceInput: (val: string) => void;
  ipRegularPriceInput: string;
  onChangeIpRegularPriceInput: (val: string) => void;
  savingIpSettings: boolean;
  ipSettingsSavedMsg: string;
  onSaveIphoneBook: (e: React.FormEvent) => void;
}

export const BooksSettingsView: React.FC<BooksSettingsViewProps> = ({
  settings,
  softwareSettings,
  formSettings,
  onChangeFormSettings,
  priceBdtInput,
  onChangePriceBdtInput,
  regularPriceBdtInput,
  onChangeRegularPriceBdtInput,
  savingSettings,
  settingsSavedMsg,
  onSaveMainBook,
  swFormSettings,
  onChangeSwFormSettings,
  swPriceInput,
  onChangeSwPriceInput,
  swRegularPriceInput,
  onChangeSwRegularPriceInput,
  savingSwSettings,
  swSettingsSavedMsg,
  onSaveSoftwareBook,
  iphoneSettings,
  ipFormSettings,
  onChangeIpFormSettings,
  ipPriceInput,
  onChangeIpPriceInput,
  ipRegularPriceInput,
  onChangeIpRegularPriceInput,
  savingIpSettings,
  ipSettingsSavedMsg,
  onSaveIphoneBook,
}) => {
  const [activeBookKey, setActiveBookKey] = useState<
    'hardware' | 'software' | 'iphone'
  >('hardware');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');

  const booksMeta = [
    {
      key: 'hardware' as const,
      variant: 'hardware' as const,
      code: 'Book 01',
      label: 'Hardware & Schematics',
      spec: '18 Chapters · 308 Pages',
      accentClass: 'text-blue-700',
      activeBorderClass: 'border-[#0B1F4D] bg-blue-50/40',
      btnClass: 'bg-[#0B1F4D] hover:bg-[#132F73]',
      checkboxAccent: 'accent-[#0B1F4D]',
      liveSettings: settings,
      title: formSettings.bookTitle,
      subtitle: formSettings.bookSubtitle,
      isAvailable: formSettings.isAvailable,
      isFree: Boolean(formSettings.isFree),
      coverImageUrl: formSettings.coverImageUrl ?? '',
      priceInput: priceBdtInput,
      regularPriceInput: regularPriceBdtInput,
      saving: savingSettings,
      savedMsg: settingsSavedMsg,
      onSubmit: onSaveMainBook,
      onChangePrice: onChangePriceBdtInput,
      onChangeRegularPrice: onChangeRegularPriceBdtInput,
      updateFields: (patch: Partial<SubBookFormState>) =>
        onChangeFormSettings({ ...formSettings, ...patch }),
    },
    {
      key: 'software' as const,
      variant: 'software' as const,
      code: 'Book 02',
      label: 'Software, IMEI & iOS',
      spec: '12 Chapters · 26 Pages',
      accentClass: 'text-emerald-700',
      activeBorderClass: 'border-[#062E2B] bg-emerald-50/40',
      btnClass: 'bg-[#062E2B] hover:bg-[#0A4742]',
      checkboxAccent: 'accent-[#062E2B]',
      liveSettings: softwareSettings,
      title: swFormSettings.bookTitle,
      subtitle: swFormSettings.bookSubtitle,
      isAvailable: swFormSettings.isAvailable,
      isFree: Boolean(swFormSettings.isFree),
      coverImageUrl: swFormSettings.coverImageUrl ?? '',
      priceInput: swPriceInput,
      regularPriceInput: swRegularPriceInput,
      saving: savingSwSettings,
      savedMsg: swSettingsSavedMsg,
      onSubmit: onSaveSoftwareBook,
      onChangePrice: onChangeSwPriceInput,
      onChangeRegularPrice: onChangeSwRegularPriceInput,
      updateFields: (patch: Partial<SubBookFormState>) =>
        onChangeSwFormSettings({ ...swFormSettings, ...patch }),
    },
    {
      key: 'iphone' as const,
      variant: 'iphone' as const,
      code: 'Book 03',
      label: 'iPhone Pro Edition',
      spec: '17 Chapters · ~82 Pages',
      accentClass: 'text-[#9A4A10]',
      activeBorderClass: 'border-[#1E3A5F] bg-amber-50/40',
      btnClass: 'bg-[#1E3A5F] hover:bg-[#162C49]',
      checkboxAccent: 'accent-[#1E3A5F]',
      liveSettings: iphoneSettings,
      title: ipFormSettings.bookTitle,
      subtitle: ipFormSettings.bookSubtitle,
      isAvailable: ipFormSettings.isAvailable,
      isFree: Boolean(ipFormSettings.isFree),
      coverImageUrl: ipFormSettings.coverImageUrl ?? '',
      priceInput: ipPriceInput,
      regularPriceInput: ipRegularPriceInput,
      saving: savingIpSettings,
      savedMsg: ipSettingsSavedMsg,
      onSubmit: onSaveIphoneBook,
      onChangePrice: onChangeIpPriceInput,
      onChangeRegularPrice: onChangeIpRegularPriceInput,
      updateFields: (patch: Partial<SubBookFormState>) =>
        onChangeIpFormSettings({ ...ipFormSettings, ...patch }),
    },
  ];

  const active = booksMeta.find((b) => b.key === activeBookKey) ?? booksMeta[0];
  const parsedSell = Number(active.priceInput);
  const parsedReg = Number(active.regularPriceInput);
  const discountPct =
    !active.isFree &&
    Number.isFinite(parsedSell) &&
    Number.isFinite(parsedReg) &&
    parsedSell > 0 &&
    parsedReg > parsedSell
      ? Math.round(((parsedReg - parsedSell) / parsedReg) * 100)
      : 0;

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverError('');
    setUploadingCover(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      active.updateFields({ coverImageUrl: dataUrl });
    } catch (err) {
      setCoverError(
        err instanceof Error ? err.message : 'কভার ইমেজ আপলোড করা যায়নি।'
      );
    } finally {
      setUploadingCover(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminSubjectHeader
        subjectGroup="Catalog · Repair Books"
        title="Books Studio · নাম, কভার থাম্বনেইল ও ফ্রি/পেইড কন্ট্রোল"
        description="যেকোনো বই সিলেক্ট করে শিরোনাম, বিবরণ, কভার থাম্বনেইল আপলোড, মূল্য এবং এক ক্লিকে সম্পূর্ণ ফ্রি (FREE) বা পেইড মোড চালু করুন।"
      />

      {/* 3-Book Overview Selector Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {booksMeta.map((item) => {
          const isSelected = item.key === activeBookKey;
          const liveFree = Boolean(item.liveSettings.isFree);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setCoverError('');
                setActiveBookKey(item.key);
              }}
              className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer flex items-center gap-3.5 ${
                isSelected
                  ? item.activeBorderClass
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
              }`}
            >
              <div className="w-16 shrink-0">
                <BookCoverArt
                  title={item.title}
                  variant={item.variant}
                  coverImageUrl={item.coverImageUrl}
                  isFree={item.isFree}
                  compact
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                  <span className={`font-semibold ${item.accentClass}`}>
                    {item.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{item.label}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                  {item.title || item.label}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs pt-0.5 tabular-nums">
                  {liveFree ? (
                    <span className="font-semibold text-emerald-700">
                      ফ্রি বই (FREE)
                    </span>
                  ) : (
                    <span className="font-mono font-bold text-slate-900">
                      ৳{item.liveSettings.priceBdt.toLocaleString()}
                    </span>
                  )}
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className={
                      liveFree || item.liveSettings.isAvailable
                        ? 'text-slate-600'
                        : 'text-rose-700 font-medium'
                    }
                  >
                    {liveFree
                      ? 'সবাই পড়তে পারবে'
                      : item.liveSettings.isAvailable
                      ? 'অর্ডার চালু'
                      : 'অর্ডার বন্ধ'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{item.spec}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Split Studio Editor */}
      <form
        onSubmit={active.onSubmit}
        className="bg-white border border-slate-200 rounded-lg overflow-hidden"
      >
        {/* Editor Header Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
              <span className={`font-semibold uppercase ${active.accentClass}`}>
                {active.code} · {active.label}
              </span>
              <span aria-hidden="true">·</span>
              <span>{active.spec}</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              {active.title || active.label}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {active.key === 'software' && (
              <a
                href={SOFTWARE_PDF_ASSET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>Open PDF</span>
              </a>
            )}
            <span className="text-xs font-mono text-slate-600">
              লাইভ স্ট্যাটাস:{' '}
              <strong
                className={
                  active.liveSettings.isFree
                    ? 'text-emerald-700'
                    : active.liveSettings.isAvailable
                    ? 'text-slate-900'
                    : 'text-rose-700'
                }
              >
                {active.liveSettings.isFree
                  ? 'FREE'
                  : active.liveSettings.isAvailable
                  ? `৳${active.liveSettings.priceBdt.toLocaleString()}`
                  : 'Paused'}
              </strong>
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Live Cover Preview & Thumbnail Controls */}
          <div className="lg:col-span-4 space-y-4">
            <div className="text-xs font-semibold text-slate-700 flex items-center justify-between">
              <span>লাইভ কভার প্রিভিউ (Live Cover)</span>
              {active.coverImageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCoverError('');
                    active.updateFields({ coverImageUrl: '' });
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-rose-700 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  ডিফল্ট কভার
                </button>
              )}
            </div>

            <div className="max-w-[230px] mx-auto lg:mx-0">
              <BookCoverArt
                title={active.title}
                variant={active.variant}
                coverImageUrl={active.coverImageUrl}
                isFree={active.isFree}
                compact
              />
            </div>

            <div className="space-y-3 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-md cursor-pointer transition-colors">
                  {uploadingCover ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {uploadingCover ? 'আপলোড হচ্ছে...' : 'কভার ছবি আপলোড'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingCover}
                    onChange={handleCoverUpload}
                    className="sr-only"
                  />
                </label>
                <span className="text-[11px] text-slate-500">
                  JPG, PNG, WebP (3:4)
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  অথবা কভার ছবির লিংক (HTTPS URL)
                </label>
                <input
                  type="url"
                  value={
                    active.coverImageUrl.startsWith('data:')
                      ? ''
                      : active.coverImageUrl
                  }
                  onChange={(e) => {
                    setCoverError('');
                    active.updateFields({ coverImageUrl: e.target.value });
                  }}
                  placeholder={
                    active.coverImageUrl.startsWith('data:')
                      ? 'আপলোড করা ছবি সেট করা আছে'
                      : 'https://example.com/book-cover.jpg'
                  }
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-500"
                />
              </div>

              {coverError && (
                <p className="text-xs text-rose-700 font-medium">{coverError}</p>
              )}
              <p className="text-[11px] text-slate-500 leading-relaxed">
                কভার ছবি খালি রাখলে স্বয়ংক্রিয়ভাবে ব্লুপ্রিন্ট কভার দেখাবে।
              </p>
            </div>
          </div>

          {/* Right Column: Title, Pricing / Free Toggle & Storefront Options */}
          <div className="lg:col-span-8 space-y-6">
            {/* Section 1: Book Title & Subtitle */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-800">
                    বইয়ের নাম (Book Title) *
                  </label>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {active.title.length}/{SCHEMA_LIMITS.bookTitle.max}
                  </span>
                </div>
                <input
                  type="text"
                  required
                  minLength={SCHEMA_LIMITS.bookTitle.min}
                  maxLength={SCHEMA_LIMITS.bookTitle.max}
                  value={active.title}
                  onChange={(e) =>
                    active.updateFields({ bookTitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-800">
                    বইয়ের বিবরণ / সাবটাইটেল (Subtitle) *
                  </label>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {active.subtitle.length}/{SCHEMA_LIMITS.bookSubtitle.max}
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  minLength={SCHEMA_LIMITS.bookSubtitle.min}
                  maxLength={SCHEMA_LIMITS.bookSubtitle.max}
                  value={active.subtitle}
                  onChange={(e) =>
                    active.updateFields({ bookSubtitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-500"
                />
              </div>
            </div>

            {/* Section 2: Pricing Mode (Paid vs FREE) */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    বইয়ের অ্যাক্সেস ও মূল্য (Free / Paid)
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ফ্রি চালু করলে যে কেউ কোনো পেমেন্ট বা টোকেন ছাড়াই সম্পূর্ণ বই পড়তে পারবে।
                  </p>
                </div>

                {/* Clean Segmented Toggle: Paid vs Free */}
                <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-1 shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => active.updateFields({ isFree: false })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      !active.isFree
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>পেইড (Paid)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => active.updateFields({ isFree: true })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active.isFree
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-emerald-800'
                    }`}
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>সম্পূর্ণ ফ্রি (FREE)</span>
                  </button>
                </div>
              </div>

              {active.isFree && (
                <div className="rounded-md bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-950 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <span className="font-bold">
                      ফ্রি মোড চালু আছে — নিচের Save বাটনে ক্লিক করলেই লাইভ হবে।
                    </span>{' '}
                    আপনার আগের বিক্রয়মূল্য (৳{active.priceInput || active.liveSettings.priceBdt}) সংরক্ষিত থাকবে; ভবিষ্যতে পেইডে ফিরলেই সেটি আবার চালু হবে।
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {active.isFree
                      ? 'সংরক্ষিত বিক্রয়মূল্য (৳)'
                      : 'বিক্রয়মূল্য / Selling Price (৳) *'}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={active.priceInput}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                      active.onChangePrice(digitsOnly);
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm font-mono border rounded-md tabular-nums ${
                      active.isFree
                        ? 'bg-slate-50 text-slate-500 border-slate-200'
                        : 'bg-white text-slate-900 border-slate-300'
                    }`}
                  />
                  <span className="block text-[11px] text-slate-500 mt-1 tabular-nums">
                    {active.priceInput.trim() === '' ||
                    active.priceInput.trim() === '0'
                      ? '0 বা ফাঁকা রেখে Save করলে বইটি FREE হিসেবে সেভ হবে।'
                      : `বর্তমান লাইভ: ${
                          active.liveSettings.isFree
                            ? 'FREE (৳0)'
                            : `৳${active.liveSettings.priceBdt.toLocaleString()}`
                        }`}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    রেগুলার মূল্য / Regular Price (৳)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={active.regularPriceInput}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                      active.onChangeRegularPrice(digitsOnly);
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm font-mono border rounded-md tabular-nums ${
                      active.isFree
                        ? 'bg-slate-50 text-slate-500 border-slate-200'
                        : 'bg-white text-slate-900 border-slate-300'
                    }`}
                  />
                  <span className="block text-[11px] text-slate-500 mt-1 tabular-nums">
                    {discountPct > 0
                      ? `স্টোরফ্রন্টে ছাড় দেখাবে: ${discountPct}%`
                      : active.isFree
                      ? 'ফ্রি মোডে 100% Free দেখাবে'
                      : 'কাটা মূল্য দেখাতে বিক্রয়মূল্যের চেয়ে বেশি দিন (0 বা ফাঁকা রাখা যাবে)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Section 3: Order Availability & Combo Offer */}
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active.isAvailable}
                  onChange={(e) =>
                    active.updateFields({ isAvailable: e.target.checked })
                  }
                  className={`w-4 h-4 mt-0.5 ${active.checkboxAccent}`}
                />
                <span className="text-xs sm:text-sm text-slate-800 leading-snug">
                  <strong className="block">
                    অনলাইন অর্ডার গ্রহণ করুন ({active.code})
                  </strong>
                  <span className="text-xs text-slate-500">
                    {active.isFree
                      ? 'বইটি ফ্রি থাকলে এই অপশন বন্ধ থাকলেও সবাই বিনামূল্যে পড়তে পারবে।'
                      : 'বন্ধ করলে কাস্টমারদের কাছে "বিক্রি সাময়িক বন্ধ" দেখাবে।'}
                  </span>
                </span>
              </label>

              {active.key === 'hardware' && (
                <label className="flex items-start gap-3 cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    checked={Boolean(formSettings.comboFreeBookEnabled)}
                    onChange={(e) =>
                      onChangeFormSettings({
                        ...formSettings,
                        comboFreeBookEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 mt-0.5 accent-emerald-700"
                  />
                  <span className="text-xs sm:text-sm text-slate-800 leading-snug">
                    <strong className="block text-emerald-900">
                      ১+১ কম্বো অফার চালু করুন (১টি বই কিনলে অপরটি ফ্রি)
                    </strong>
                    <span className="text-xs text-slate-500">
                      কাস্টমার Hardware বা Software যেকোনো ১টি বই কিনলেই অটোমেটিক ২টি বই-ই আনলক হবে।
                    </span>
                  </span>
                </label>
              )}
            </div>
          </div>
        </div>

        {/* Save Action Bar */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          {active.savedMsg ? (
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {active.savedMsg}
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              সেভ করার সাথে সাথে স্টোরফ্রন্ট ও পিডিএফ রিডারে আপডেট হবে।
            </span>
          )}
          <button
            type="submit"
            disabled={active.saving || uploadingCover}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer disabled:opacity-60 transition-colors ${active.btnClass}`}
          >
            {active.saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save {active.code} Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};

// ==================== 2. MERCHANT PAYMENT ACCOUNTS SETTINGS ====================

interface PaymentSettingsViewProps {
  formSettings: Omit<StoreSettings, 'updatedAt'>;
  onChangeFormSettings: (next: Omit<StoreSettings, 'updatedAt'>) => void;
  savingSettings: boolean;
  settingsSavedMsg: string;
  onSave: (e: React.FormEvent) => void;
}

export const PaymentSettingsView: React.FC<PaymentSettingsViewProps> = ({
  formSettings,
  onChangeFormSettings,
  savingSettings,
  settingsSavedMsg,
  onSave,
}) => {
  const [referralBonusInput, setReferralBonusInput] = useState(
    String(formSettings.referralBonusBdt ?? 50)
  );

  useEffect(() => {
    const incoming = formSettings.referralBonusBdt ?? 50;
    const currentParsed =
      referralBonusInput.trim() === '' ? 0 : Number(referralBonusInput);
    if (currentParsed !== incoming) {
      setReferralBonusInput(String(incoming));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formSettings.referralBonusBdt]);

  return (
    <div className="space-y-6 max-w-4xl">
      <AdminSubjectHeader
        subjectGroup="Overview & Merchant"
        title="Merchant Payment Accounts & Checkout Guide"
        description="এখানে সেভ করা bKash, Nagad, Rocket, Bank ও WhatsApp নম্বর একযোগে Books, Shop & Software, Courses, Wallet Deposits ও Remote Service চেকআউটে ব্যবহৃত হবে।"
      />

      <form
        onSubmit={onSave}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                bKash Number
              </label>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-pink-50 text-pink-800 border border-pink-200 font-semibold">
                {(formSettings.bkashMode ?? 'send_money') === 'payment'
                  ? 'Merchant · Payment'
                  : (formSettings.bkashMode ?? 'send_money') === 'agent'
                  ? 'Agent · Cash Out'
                  : 'Personal · Send Money'}
              </span>
            </div>
            <input
              type="text"
              maxLength={30}
              value={formSettings.bkashNumber}
              onChange={(e) =>
                onChangeFormSettings({
                  ...formSettings,
                  bkashNumber: e.target.value,
                })
              }
              placeholder="01XXXXXXXXX"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Account Mode (কাস্টমার কোন অপশনে টাকা পাঠাবে?)
              </label>
              <select
                value={formSettings.bkashMode ?? 'send_money'}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    bkashMode: e.target.value as 'send_money' | 'payment' | 'agent',
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md"
              >
                <option value="send_money">
                  Send Money (Personal · পার্সোনাল সেন্ড মানি)
                </option>
                <option value="payment">
                  Payment (Merchant · মার্চেন্ট পেমেন্ট)
                </option>
                <option value="agent">
                  Agent (Cash Out · পার্সোনাল এজেন্ট)
                </option>
              </select>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                Nagad Number
              </label>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-orange-50 text-orange-800 border border-orange-200 font-semibold">
                {(formSettings.nagadMode ?? 'send_money') === 'payment'
                  ? 'Merchant · Payment'
                  : (formSettings.nagadMode ?? 'send_money') === 'agent'
                  ? 'Agent · Cash Out'
                  : 'Personal · Send Money'}
              </span>
            </div>
            <input
              type="text"
              maxLength={30}
              value={formSettings.nagadNumber}
              onChange={(e) =>
                onChangeFormSettings({
                  ...formSettings,
                  nagadNumber: e.target.value,
                })
              }
              placeholder="01XXXXXXXXX"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Account Mode (কাস্টমার কোন অপশনে টাকা পাঠাবে?)
              </label>
              <select
                value={formSettings.nagadMode ?? 'send_money'}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    nagadMode: e.target.value as 'send_money' | 'payment' | 'agent',
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md"
              >
                <option value="send_money">
                  Send Money (Personal · পার্সোনাল সেন্ড মানি)
                </option>
                <option value="payment">
                  Payment (Merchant · মার্চেন্ট পেমেন্ট)
                </option>
                <option value="agent">
                  Agent (Cash Out · পার্সোনাল এজেন্ট)
                </option>
              </select>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">
                Rocket Number
              </label>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 font-semibold">
                {(formSettings.rocketMode ?? 'send_money') === 'payment'
                  ? 'Merchant · Payment'
                  : (formSettings.rocketMode ?? 'send_money') === 'agent'
                  ? 'Agent · Cash Out'
                  : 'Personal · Send Money'}
              </span>
            </div>
            <input
              type="text"
              maxLength={30}
              value={formSettings.rocketNumber}
              onChange={(e) =>
                onChangeFormSettings({
                  ...formSettings,
                  rocketNumber: e.target.value,
                })
              }
              placeholder="01XXXXXXXXX"
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
            />
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Account Mode (কাস্টমার কোন অপশনে টাকা পাঠাবে?)
              </label>
              <select
                value={formSettings.rocketMode ?? 'send_money'}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    rocketMode: e.target.value as 'send_money' | 'payment' | 'agent',
                  })
                }
                className="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-md"
              >
                <option value="send_money">
                  Send Money (Personal · পার্সোনাল সেন্ড মানি)
                </option>
                <option value="payment">
                  Payment (Merchant · মার্চেন্ট পেমেন্ট)
                </option>
                <option value="agent">
                  Agent (Cash Out · পার্সোনাল এজেন্ট)
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Support Call &amp; WhatsApp Number
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={30}
                placeholder="01411170955"
                value={formSettings.whatsappNumber}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    whatsappNumber: e.target.value,
                  })
                }
                className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeFormSettings({
                    ...formSettings,
                    whatsappNumber: '01411170955',
                  })
                }
                className="px-3 py-2 text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-md cursor-pointer shrink-0"
                title="ডিফল্ট 01411170955 বসান"
              >
                01411170955
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              শিক্ষার্থীরা এই নম্বরে সরাসরি ফোন কল এবং WhatsApp মেসেজ করতে পারবে।
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bank Transfer Details
            </label>
            <input
              type="text"
              maxLength={400}
              value={formSettings.bankDetails}
              onChange={(e) =>
                onChangeFormSettings({
                  ...formSettings,
                  bankDetails: e.target.value,
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Checkout Payment Instructions
            </label>
            <textarea
              rows={4}
              maxLength={800}
              value={formSettings.paymentInstructions}
              onChange={(e) =>
                onChangeFormSettings({
                  ...formSettings,
                  paymentInstructions: e.target.value,
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {/* Storefront Announcement Bar, Android APK Link & Referral Bonus */}
        <div className="pt-5 border-t border-slate-200 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Storefront Announcement Bar, Android APK &amp; Referral Bonus
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              হোমপেজের একদম উপরে লাইভ নোটিশ বার, সরাসরি Android .APK ডাউনলোড লিংক এবং ফ্রেন্ড রেফারেল ওয়ালেট বোনাস নির্ধারণ করুন।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formSettings.announcementEnabled)}
                  onChange={(e) =>
                    onChangeFormSettings({
                      ...formSettings,
                      announcementEnabled: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#0B1F4D]"
                />
                <span>Enable Homepage Announcement Banner</span>
              </label>

              <select
                value={formSettings.announcementTone ?? 'info'}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    announcementTone: e.target.value as
                      | 'info'
                      | 'emerald'
                      | 'amber',
                  })
                }
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded bg-white"
              >
                <option value="info">Navy Blue Banner</option>
                <option value="emerald">Emerald Offer Banner</option>
                <option value="amber">Amber Urgent Notice</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Announcement Notice Text (Max 240 chars)
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.announcementText.max}
                value={formSettings.announcementText ?? ''}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    announcementText: e.target.value,
                  })
                }
                placeholder="e.g. ঈদ স্পেশাল অফার! ১টি বই কিনলে আরেকটি বই ফ্রি + ALAMIN50 কুপনে ৳৫০ ছাড়।"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Direct Android .APK Download URL (Optional)
              </label>
              <input
                type="url"
                maxLength={SCHEMA_LIMITS.apkDownloadUrl.max}
                value={formSettings.apkDownloadUrl ?? ''}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    apkDownloadUrl: e.target.value,
                  })
                }
                placeholder="https://your-host.com/Al-Amin-Academy.apk"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Direct Windows PC (.EXE) Download URL (Optional)
              </label>
              <input
                type="url"
                maxLength={SCHEMA_LIMITS.exeDownloadUrl.max}
                value={formSettings.exeDownloadUrl ?? ''}
                onChange={(e) =>
                  onChangeFormSettings({
                    ...formSettings,
                    exeDownloadUrl: e.target.value,
                  })
                }
                placeholder="https://your-host.com/Al-Amin-Hardware-Academy-Setup-v5.0.0.exe"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
              />
              <a
                href="./Al-Amin-Academy-PC-EXE-Builder.zip?v=5.0.0"
                download="Al-Amin-Academy-PC-EXE-Builder-v5.0.0.zip"
                className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-[11px] font-semibold rounded"
              >
                <Download className="w-3 h-3" />
                <span>Download PC .EXE Builder v5.0.0 (.ZIP)</span>
              </a>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Friend Referral Bonus per Order (৳ BDT)
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0"
                value={referralBonusInput}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                  setReferralBonusInput(digitsOnly);
                  const nextVal = digitsOnly === '' ? 0 : Number(digitsOnly);
                  onChangeFormSettings({
                    ...formSettings,
                    referralBonusBdt: Math.min(
                      SCHEMA_LIMITS.referralBonusBdt.max,
                      Math.max(SCHEMA_LIMITS.referralBonusBdt.min, nextVal)
                    ),
                  });
                }}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
          {settingsSavedMsg ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              {settingsSavedMsg}
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              Applies across all checkout modals, banner &amp; referral wallet credits.
            </span>
          )}
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Merchant &amp; Platform Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};

// ==================== 3. SHOP PRODUCTS CATALOG ====================

interface ShopProductsViewProps {
  storeProducts: StoreProductRecord[];
  productLicenses: ProductLicenseRecord[];
  productServerLinks: Record<string, ProductServerLinkRecord>;
  seeding: boolean;
  onSeedStarterProducts: () => void;
  editingProductId?: string;
  productCategory: ProductCategory;
  onChangeProductCategory: (c: ProductCategory) => void;
  productBrand: string;
  onChangeProductBrand: (v: string) => void;
  productDeliveryType: ProductDeliveryType;
  onChangeProductDeliveryType: (v: ProductDeliveryType) => void;
  productTitle: string;
  onChangeProductTitle: (v: string) => void;
  productStockStatus: ProductStockStatus;
  onChangeProductStockStatus: (v: ProductStockStatus) => void;
  productSoftwareVersion: string;
  onChangeProductSoftwareVersion: (v: string) => void;
  productServerDownloadUrl: string;
  onChangeProductServerDownloadUrl: (v: string) => void;
  productDownloadNote: string;
  onChangeProductDownloadNote: (v: string) => void;
  productSubtitle: string;
  onChangeProductSubtitle: (v: string) => void;
  productPrice: string;
  onChangeProductPrice: (v: string) => void;
  productRegularPrice: string;
  onChangeProductRegularPrice: (v: string) => void;
  productPublished: boolean;
  onChangeProductPublished: (v: boolean) => void;
  productAutoDeliver: boolean;
  onChangeProductAutoDeliver: (v: boolean) => void;
  productImageUrl: string;
  onChangeProductImageUrl: (v: string) => void;
  uploadingProductImage: boolean;
  onProductImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  savingProduct: boolean;
  productSavedMsg?: string;
  productFormError?: string;
  onSaveStoreProduct: (e: React.FormEvent) => void;
  onResetProductForm: () => void;
  onEditStoreProduct: (p: StoreProductRecord) => void;
  onDeleteStoreProduct: (id: string) => void;
  onOpenLicenseVault: () => void;
}

export const ShopProductsView: React.FC<ShopProductsViewProps> = ({
  storeProducts,
  productLicenses,
  productServerLinks,
  seeding,
  onSeedStarterProducts,
  editingProductId,
  productCategory,
  onChangeProductCategory,
  productBrand,
  onChangeProductBrand,
  productDeliveryType,
  onChangeProductDeliveryType,
  productTitle,
  onChangeProductTitle,
  productStockStatus,
  onChangeProductStockStatus,
  productSoftwareVersion,
  onChangeProductSoftwareVersion,
  productServerDownloadUrl,
  onChangeProductServerDownloadUrl,
  productDownloadNote,
  onChangeProductDownloadNote,
  productSubtitle,
  onChangeProductSubtitle,
  productPrice,
  onChangeProductPrice,
  productRegularPrice,
  onChangeProductRegularPrice,
  productPublished,
  onChangeProductPublished,
  productAutoDeliver,
  onChangeProductAutoDeliver,
  productImageUrl,
  onChangeProductImageUrl,
  uploadingProductImage,
  onProductImageUpload,
  savingProduct,
  productSavedMsg,
  productFormError,
  onSaveStoreProduct,
  onResetProductForm,
  onEditStoreProduct,
  onDeleteStoreProduct,
  onOpenLicenseVault,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const formRef = React.useRef<HTMLFormElement | null>(null);

  const availableLicenseCountByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const lic of productLicenses) {
      if (lic.status === 'available') {
        map.set(lic.productId, (map.get(lic.productId) ?? 0) + 1);
      }
    }
    return map;
  }, [productLicenses]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return storeProducts;
    return storeProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.productCategory.toLowerCase().includes(q) ||
        p.deliveryType.toLowerCase().includes(q)
    );
  }, [storeProducts, searchQuery]);

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="E-Commerce · Storefront Catalog"
        title="Software Licenses & Repair Hardware Products"
        description="UnlockTool, Borneo Schematics, Chimera, Pandora ও BGA/SMD হার্ডওয়্যার টুলস যোগ/এডিট করুন। ডিজিটাল লাইসেন্স কী স্টকে রাখতে License Vault খুলুন।"
        actions={
          <>
            <button
              type="button"
              onClick={onOpenLicenseVault}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Manage License Vault</span>
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedStarterProducts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Load Starter Software &amp; Tools</span>
            </button>
          </>
        }
      />

      {/* Add / Edit Product Form */}
      <form
        ref={formRef}
        onSubmit={onSaveStoreProduct}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingProductId
              ? 'Edit Shop Product'
              : 'Add New Software License / Hardware Tool'}
          </h3>
          {editingProductId && (
            <button
              type="button"
              onClick={onResetProductForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Category *
            </label>
            <select
              value={productCategory}
              onChange={(e) => {
                const nextCat = e.target.value as ProductCategory;
                onChangeProductCategory(nextCat);
                onChangeProductDeliveryType(
                  nextCat === 'hardware_tool' ? 'courier' : 'instant_license'
                );
              }}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="software_license">
                Software License / Activation
              </option>
              <option value="hardware_tool">Hardware &amp; Repair Tool</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Brand / Software Name *
            </label>
            <input
              type="text"
              required
              minLength={1}
              maxLength={SCHEMA_LIMITS.productBrand.max}
              value={productBrand}
              onChange={(e) => onChangeProductBrand(e.target.value)}
              placeholder="e.g. UnlockTool / Borneo / Amaoe"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Delivery Method *
            </label>
            <select
              value={productDeliveryType}
              onChange={(e) =>
                onChangeProductDeliveryType(
                  e.target.value as ProductDeliveryType
                )
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="instant_license">Instant Digital License</option>
              <option value="remote_activation">
                Remote Account Activation
              </option>
              <option value="courier">Nationwide Courier Delivery</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Product Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={SCHEMA_LIMITS.productTitle.max}
              value={productTitle}
              onChange={(e) => onChangeProductTitle(e.target.value)}
              placeholder="e.g. UnlockTool Digital License (12 Months)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Stock Status *
            </label>
            <select
              value={productStockStatus}
              onChange={(e) =>
                onChangeProductStockStatus(e.target.value as ProductStockStatus)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="in_stock">In Stock</option>
              <option value="pre_order">Pre-Order</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          <div className="sm:col-span-3 bg-blue-50/75 border border-blue-300 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#0B1F4D] flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    Specific Software Version &amp; Own Server Download Link
                    (Optional · Private to Paid Buyers)
                  </span>
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  নতুন সফটওয়্যার পোস্ট করার সময়ই (অথবা পরে Edit করে) এখানে
                  নির্দিষ্ট ভার্সন ও আপনার নিজস্ব সার্ভারের ডাউনলোড লিংক দিন। শুধু
                  অ্যাডমিন ও পেমেন্ট ভেরিফায়েড ক্রেতার My Orders-এ দেখাবে।
                </p>
              </div>
              <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 bg-white border border-blue-200 text-[#0B1F4D] rounded">
                Own Server HTTPS Link
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Specific Software Version
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.softwareVersion.max}
                  value={productSoftwareVersion}
                  onChange={(e) =>
                    onChangeProductSoftwareVersion(e.target.value)
                  }
                  placeholder="e.g. v2026.04.12 (Win 10/11 x64)"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Own Server HTTPS Download Link (Private · Attached on Auto/Manual Delivery)
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.deliveredDownloadUrl.max}
                  value={productServerDownloadUrl}
                  onChange={(e) =>
                    onChangeProductServerDownloadUrl(e.target.value)
                  }
                  placeholder="https://files.yourdomain.com/software/Setup-v2026.zip"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Extract / Password / Version Instructions (Optional)
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.downloadNote.max}
                  value={productDownloadNote}
                  onChange={(e) => onChangeProductDownloadNote(e.target.value)}
                  placeholder="e.g. ZIP Password: alamin2026 · Run as Administrator after disabling Defender"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description / Specs *
            </label>
            <textarea
              rows={2}
              required
              minLength={3}
              maxLength={SCHEMA_LIMITS.productSubtitle.max}
              value={productSubtitle}
              onChange={(e) => onChangeProductSubtitle(e.target.value)}
              placeholder="সাপোর্টেড মডেল, ওয়ারেন্টি বা অ্যাক্টিভেশন বিস্তারিত লিখুন..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Selling Price (৳) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={productPrice}
              onChange={(e) =>
                onChangeProductPrice(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Regular Price (৳ · optional)
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={productRegularPrice}
              onChange={(e) =>
                onChangeProductRegularPrice(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={productPublished}
                onChange={(e) => onChangeProductPublished(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <span>Published on Storefront</span>
            </label>
            {productDeliveryType === 'instant_license' && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productAutoDeliver}
                  onChange={(e) => onChangeProductAutoDeliver(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>Auto-deliver matching Vault Key on paid Wallet orders</span>
              </label>
            )}
          </div>

          <div className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-800">
                  Product Image (Optional)
                </label>
                <p className="text-[11px] text-slate-500">
                  ছবি আপলোড করুন অথবা HTTPS URL পেস্ট করুন।
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded cursor-pointer">
                  {uploadingProductImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5 text-blue-700" />
                  )}
                  <span>
                    {uploadingProductImage ? 'Compressing...' : 'Upload Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    onChange={onProductImageUpload}
                    className="hidden"
                  />
                </label>
                {productImageUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeProductImageUrl('')}
                    className="px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 bg-white hover:bg-rose-50 rounded cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <input
              type="text"
              maxLength={150000}
              value={
                productImageUrl.startsWith('data:image/')
                  ? '[Uploaded Image Ready]'
                  : productImageUrl
              }
              onChange={(e) => {
                if (!e.target.value.startsWith('[Uploaded Image')) {
                  onChangeProductImageUrl(e.target.value);
                }
              }}
              readOnly={productImageUrl.startsWith('data:image/')}
              placeholder="Or paste HTTPS image URL (https://...)"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>

          {productFormError && (
            <div className="sm:col-span-3 bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium rounded px-3.5 py-2.5 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{productFormError}</span>
            </div>
          )}

          {productSavedMsg && (
            <div className="sm:col-span-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded px-3.5 py-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{productSavedMsg}</span>
            </div>
          )}

          <div className="sm:col-span-3 flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingProduct || uploadingProductImage}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              {savingProduct ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>
                {editingProductId ? 'Update Product' : 'Save Shop Product'}
              </span>
            </button>
          </div>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search shop products by title, brand, category, or delivery method..."
        totalCount={storeProducts.length}
        filteredCount={filteredProducts.length}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredProducts.map((item) => {
          const vaultCount = availableLicenseCountByProduct.get(item.id) ?? 0;
          return (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
            >
              <div className="p-5 pb-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-blue-700 font-semibold uppercase">
                    {item.brand} ·{' '}
                    {item.productCategory === 'software_license'
                      ? 'Software'
                      : 'Hardware'}
                  </span>
                  <span
                    className={
                      item.isPublished ? 'text-emerald-700' : 'text-slate-400'
                    }
                  >
                    {item.isPublished ? item.stockStatus.replace('_', ' ') : 'Draft'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {item.subtitle}
                </p>
                {(item.productCategory === 'software_license' ||
                  item.softwareVersion ||
                  productServerLinks[item.id]?.softwareVersion ||
                  productServerLinks[item.id]?.serverDownloadUrl) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {item.productCategory === 'software_license' && (
                      <>
                        <span className="text-[11px] font-mono text-emerald-700 font-semibold tabular-nums">
                          Vault Keys Ready: {vaultCount}
                        </span>
                        {item.deliveryType === 'instant_license' &&
                          item.autoDeliverEnabled !== false && (
                            <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded">
                              Auto-Deliver
                            </span>
                          )}
                      </>
                    )}
                    {(item.softwareVersion ||
                      productServerLinks[item.id]?.softwareVersion) && (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-800 rounded">
                        {item.softwareVersion ||
                          productServerLinks[item.id]?.softwareVersion}
                      </span>
                    )}
                    {productServerLinks[item.id]?.serverDownloadUrl && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded">
                        <Download className="w-2.5 h-2.5" />
                        Own Server Link
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="px-5 pb-5 flex items-center justify-between pt-3 border-t border-slate-100">
                <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                  ৳{item.priceBdt.toLocaleString()}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onEditStoreProduct(item);
                      formRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteStoreProduct(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==================== 4. VIDEO COURSES & PLAYLIST BUILDER ====================

interface VideoCoursesViewProps {
  courses: CourseRecord[];
  seeding: boolean;
  onSeedStarterCourses: () => void;
  editingCourseId?: string;
  courseTitle: string;
  onChangeCourseTitle: (v: string) => void;
  courseCategory: string;
  onChangeCourseCategory: (v: string) => void;
  courseSubtitle: string;
  onChangeCourseSubtitle: (v: string) => void;
  coursePrice: string;
  onChangeCoursePrice: (v: string) => void;
  courseRegularPrice: string;
  onChangeCourseRegularPrice: (v: string) => void;
  courseDuration: string;
  onChangeCourseDuration: (v: string) => void;
  coursePreviewUrl: string;
  onChangeCoursePreviewUrl: (v: string) => void;
  courseSummariesText: string;
  onChangeCourseSummariesText: (v: string) => void;
  coursePublished: boolean;
  onChangeCoursePublished: (v: boolean) => void;
  savingCourse: boolean;
  onSaveCourse: (e: React.FormEvent) => void;
  onResetCourseForm: () => void;
  onEditCourse: (c: CourseRecord) => void;
  onDeleteCourse: (id: string) => void;
  selectedCourseForLessons: CourseRecord | null;
  onCloseCourseLessons: () => void;
  onOpenCourseLessons: (c: CourseRecord) => void;
  courseLessons: CourseLessonRecord[];
  loadingLessons: boolean;
  playlistMode: 'single' | 'bulk';
  onChangePlaylistMode: (m: 'single' | 'bulk') => void;
  lessonOrder: string;
  onChangeLessonOrder: (v: string) => void;
  lessonTitle: string;
  onChangeLessonTitle: (v: string) => void;
  lessonDuration: string;
  onChangeLessonDuration: (v: string) => void;
  lessonVideoUrl: string;
  onChangeLessonVideoUrl: (v: string) => void;
  lessonFreePreview: boolean;
  onChangeLessonFreePreview: (v: boolean) => void;
  bulkPlaylistLines: string;
  onChangeBulkPlaylistLines: (v: string) => void;
  savingLesson: boolean;
  onSaveLesson: (e: React.FormEvent) => void;
  onBulkImportPlaylist: (e: React.FormEvent) => void;
  onDeleteLesson: (lessonId: string) => void;
  onError?: (msg: string) => void;
}

export const VideoCoursesView: React.FC<VideoCoursesViewProps> = ({
  courses,
  seeding,
  onSeedStarterCourses,
  editingCourseId,
  courseTitle,
  onChangeCourseTitle,
  courseCategory,
  onChangeCourseCategory,
  courseSubtitle,
  onChangeCourseSubtitle,
  coursePrice,
  onChangeCoursePrice,
  courseRegularPrice,
  onChangeCourseRegularPrice,
  courseDuration,
  onChangeCourseDuration,
  coursePreviewUrl,
  onChangeCoursePreviewUrl,
  courseSummariesText,
  onChangeCourseSummariesText,
  coursePublished,
  onChangeCoursePublished,
  savingCourse,
  onSaveCourse,
  onResetCourseForm,
  onEditCourse,
  onDeleteCourse,
  selectedCourseForLessons,
  onCloseCourseLessons,
  onOpenCourseLessons,
  courseLessons,
  loadingLessons,
  playlistMode,
  onChangePlaylistMode,
  lessonOrder,
  onChangeLessonOrder,
  lessonTitle,
  onChangeLessonTitle,
  lessonDuration,
  onChangeLessonDuration,
  lessonVideoUrl,
  onChangeLessonVideoUrl,
  lessonFreePreview,
  onChangeLessonFreePreview,
  bulkPlaylistLines,
  onChangeBulkPlaylistLines,
  savingLesson,
  onSaveLesson,
  onBulkImportPlaylist,
  onDeleteLesson,
  onError,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [quizCourse, setQuizCourse] = useState<CourseRecord | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizEnabled, setQuizEnabled] = useState(true);
  const [quizPassPercent, setQuizPassPercent] = useState('70');
  const [quizQuestions, setQuizQuestions] = useState<CourseQuizQuestion[]>([]);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [quizMsg, setQuizMsg] = useState('');

  const handleOpenCourseQuiz = async (course: CourseRecord) => {
    setQuizCourse(course);
    setQuizMsg('');
    setQuizLoading(true);
    try {
      const existing = await fetchCourseQuiz(course.id);
      if (existing) {
        setQuizEnabled(existing.isEnabled);
        setQuizPassPercent(String(existing.passPercent));
        setQuizQuestions(existing.questions);
      } else {
        setQuizEnabled(true);
        setQuizPassPercent('70');
        setQuizQuestions([
          {
            id: `q-${Date.now().toString(36)}`,
            question: '',
            options: ['', '', '', ''],
            correctIndex: 0,
          },
        ]);
      }
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : 'Failed to load course quiz.'
      );
    } finally {
      setQuizLoading(false);
    }
  };

  const handleAddQuizQuestion = () => {
    if (quizQuestions.length >= SCHEMA_LIMITS.quizQuestionsMax) return;
    setQuizQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now().toString(36)}-${prev.length + 1}`,
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
      },
    ]);
  };

  const handleLoadSampleQuestions = () => {
    setQuizQuestions([
      {
        id: 'q-sample-1',
        question:
          'Before injecting voltage on VBAT or VPH_PWR line, what is the first safety check on DC Power Supply?',
        options: [
          'Set voltage to 12V immediately',
          'Check for short/leakage current at low voltage with ampere limit',
          'Remove the CPU before testing',
          'Heat the board to 400°C first',
        ],
        correctIndex: 1,
      },
      {
        id: 'q-sample-2',
        question:
          'A phone takes 0.08A on power press and drops to 0A immediately on release. Which area should you diagnose first?',
        options: [
          'Speaker coil only',
          'Display backlight glass',
          'PMIC secondary buck/LDO rails or crystal/oscillator',
          'SIM tray pin',
        ],
        correctIndex: 2,
      },
      {
        id: 'q-sample-3',
        question:
          'When checking diode mode (GR) on a board connector, red probe is normally placed on:',
        options: [
          'Ground (GND) shield',
          'Any data line',
          'Battery positive pin',
          'Ringer pad',
        ],
        correctIndex: 0,
      },
    ]);
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizCourse) return;
    onError?.('');
    setQuizMsg('');
    setSavingQuiz(true);
    try {
      await saveCourseQuizAdmin({
        courseId: quizCourse.id,
        isEnabled: quizEnabled,
        passPercent: Number(quizPassPercent) || 70,
        questions: quizQuestions,
      });
      setQuizMsg('MCQ Final Exam & Auto-Certificate saved for this course!');
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : 'Failed to save course quiz.'
      );
    } finally {
      setSavingQuiz(false);
    }
  };

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.durationLabel.toLowerCase().includes(q)
    );
  }, [courses, searchQuery]);

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Courses & Media"
        title="Video Courses & Playlist Builder"
        description="প্র্যাকটিক্যাল মোবাইল রিপেয়ার ভিডিও কোর্স তৈরি করুন এবং প্রতিটি কোর্সের ভেতরে YouTube Unlisted বা Google Drive ভিডিও প্লেলিস্ট যোগ করুন।"
        actions={
          courses.length === 0 ? (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedStarterCourses}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Load Starter Courses</span>
            </button>
          ) : undefined
        }
      />

      <form
        onSubmit={onSaveCourse}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingCourseId ? 'Edit Video Course' : 'Add New Video Course'}
          </h3>
          {editingCourseId && (
            <button
              type="button"
              onClick={onResetCourseForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Course Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={courseTitle}
              onChange={(e) => onChangeCourseTitle(e.target.value)}
              placeholder="e.g. Dead Boot & PMIC Repair Video Course"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Category *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={courseCategory}
              onChange={(e) => onChangeCourseCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Course Description *
            </label>
            <textarea
              rows={2}
              required
              minLength={3}
              maxLength={320}
              value={courseSubtitle}
              onChange={(e) => onChangeCourseSubtitle(e.target.value)}
              placeholder="কোর্সটির বিষয়বস্তু সংক্ষেপে লিখুন..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Course Pricing Type *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if ((Number(coursePrice) || 0) <= 0) {
                    onChangeCoursePrice('1200');
                  }
                  if ((Number(courseRegularPrice) || 0) <= 0) {
                    onChangeCourseRegularPrice('2500');
                  }
                }}
                className={`px-3.5 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  (Number(coursePrice) || 0) > 0
                    ? 'border-[#0B1F4D] bg-blue-50/70 text-[#0B1F4D]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="block text-xs font-bold">
                  Paid Course (৳)
                </span>
                <span className="block text-[11px] opacity-80">
                  পেমেন্ট ভেরিফাই ও টোকেন দিয়ে আনলক হবে
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onChangeCoursePrice('0');
                  if (!courseRegularPrice.trim()) {
                    onChangeCourseRegularPrice('0');
                  }
                }}
                className={`px-3.5 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                  (Number(coursePrice) || 0) === 0
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="block text-xs font-bold">
                  Free Course (৳0 · Free for Everyone)
                </span>
                <span className="block text-[11px] opacity-80">
                  সব শিক্ষার্থী কোনো পেমেন্ট ছাড়াই সব লেসন দেখতে পারবে
                </span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Selling Price (৳) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={coursePrice}
              onChange={(e) =>
                onChangeCoursePrice(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
            {(Number(coursePrice) || 0) === 0 && (
              <p className="text-[11px] font-medium text-emerald-700 mt-1">
                Free Course (৳0) — শিক্ষার্থীরা সরাসরি সব ভিডিও প্লে করতে পারবে
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Regular Price (৳) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={courseRegularPrice}
              onChange={(e) =>
                onChangeCourseRegularPrice(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Duration Label *
            </label>
            <input
              type="text"
              required
              minLength={1}
              maxLength={60}
              value={courseDuration}
              onChange={(e) => onChangeCourseDuration(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Free Demo / Intro Video URL (Optional HTTPS)
            </label>
            <input
              type="url"
              maxLength={400}
              value={coursePreviewUrl}
              onChange={(e) => onChangeCoursePreviewUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or Google Drive link"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Public Syllabus Highlights (one topic per line)
            </label>
            <textarea
              rows={3}
              value={courseSummariesText}
              onChange={(e) => onChangeCourseSummariesText(e.target.value)}
              placeholder={'01. DC Power Supply Reading\n02. Short Killer & Leakage Detection'}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={coursePublished}
                onChange={(e) => onChangeCoursePublished(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <span>Publish course publicly on storefront</span>
            </label>

            <button
              type="submit"
              disabled={savingCourse}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              {savingCourse ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{editingCourseId ? 'Update Course' : 'Save Video Course'}</span>
            </button>
          </div>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search video courses by title, category, or syllabus..."
        totalCount={courses.length}
        filteredCount={filteredCourses.length}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredCourses.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-mono mb-1">
                <span className="text-blue-700 font-semibold uppercase">
                  {c.category} · {c.durationLabel}
                </span>
                <span
                  className={
                    c.isPublished
                      ? 'text-emerald-700 font-semibold'
                      : 'text-slate-500'
                  }
                >
                  {c.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{c.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{c.subtitle}</p>
              <div className="mt-2 flex items-center gap-2">
                {c.priceBdt <= 0 ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-mono font-bold text-emerald-700 uppercase">
                    FREE COURSE (৳0)
                  </span>
                ) : (
                  <p className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                    ৳{c.priceBdt}
                  </p>
                )}
                {c.regularPriceBdt > c.priceBdt && (
                  <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                    ৳{c.regularPriceBdt}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onOpenCourseLessons(c)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded cursor-pointer"
              >
                <ListVideo className="w-3.5 h-3.5" />
                <span>Playlist / Lessons</span>
              </button>
              <button
                type="button"
                onClick={() => void handleOpenCourseQuiz(c)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>MCQ Quiz &amp; Cert</span>
              </button>
              <button
                type="button"
                onClick={() => onEditCourse(c)}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteCourse(c.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedCourseForLessons && (
        <div className="bg-white border border-slate-300 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <span className="text-xs font-mono uppercase text-blue-700 font-semibold">
                Course Playlist Builder
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                {selectedCourseForLessons.title}
              </h3>
              {selectedCourseForLessons.priceBdt <= 0 && (
                <p className="text-xs text-emerald-700 font-medium mt-0.5">
                  এই কোর্সটি Free (৳0) হিসেবে সেট করা আছে — এখানে যোগ করা সব ভিডিও লেসন সবার জন্য সরাসরি ওপেন থাকবে।
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => onChangePlaylistMode('single')}
                  className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                    playlistMode === 'single'
                      ? 'bg-white text-slate-900'
                      : 'text-slate-600'
                  }`}
                >
                  Single Lesson
                </button>
                <button
                  type="button"
                  onClick={() => onChangePlaylistMode('bulk')}
                  className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                    playlistMode === 'bulk'
                      ? 'bg-white text-slate-900'
                      : 'text-slate-600'
                  }`}
                >
                  Bulk Import
                </button>
              </div>
              <button
                type="button"
                onClick={onCloseCourseLessons}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          {playlistMode === 'single' ? (
            <form
              onSubmit={onSaveLesson}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50 border border-slate-200 rounded-md p-4"
            >
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lesson #
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="0"
                  value={lessonOrder}
                  onChange={(e) =>
                    onChangeLessonOrder(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md tabular-nums"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lesson Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={lessonTitle}
                  onChange={(e) => onChangeLessonTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Duration *
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={lessonDuration}
                  onChange={(e) => onChangeLessonDuration(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  HTTPS Video Link *
                </label>
                <input
                  type="url"
                  required
                  maxLength={500}
                  value={lessonVideoUrl}
                  onChange={(e) => onChangeLessonVideoUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lessonFreePreview}
                    onChange={(e) => onChangeLessonFreePreview(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F4D]"
                  />
                  <span>Allow as Free Demo lesson</span>
                </label>

                <button
                  type="submit"
                  disabled={savingLesson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  {savingLesson ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Add to Playlist</span>
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={onBulkImportPlaylist}
              className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Paste Multiple Playlist Videos (One per line: Title | 18 min | https://...)
                </label>
                <textarea
                  rows={5}
                  required
                  value={bulkPlaylistLines}
                  onChange={(e) => onChangeBulkPlaylistLines(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingLesson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  {savingLesson ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ListVideo className="w-3.5 h-3.5" />
                  )}
                  <span>Import Playlist Lessons</span>
                </button>
              </div>
            </form>
          )}

          {loadingLessons ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Loading playlist...
            </div>
          ) : courseLessons.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              No video lessons in this playlist yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
              {courseLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">
                      {lesson.orderIndex}. {lesson.title}{' '}
                      <span className="font-mono text-slate-500 font-normal">
                        ({lesson.duration})
                      </span>
                      {lesson.isFreePreview && (
                        <span className="ml-2 font-mono text-emerald-700 uppercase">
                          · Free Demo
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 truncate">
                      {lesson.videoUrl}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteLesson(lesson.id)}
                    className="px-2.5 py-1 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Course MCQ Final Quiz & Auto-Certificate Builder */}
      {quizCourse && (
        <form
          onSubmit={handleSaveQuiz}
          className="bg-white border border-emerald-300 rounded-lg p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <span className="text-xs font-mono uppercase text-emerald-700 font-semibold">
                Final MCQ Exam &amp; Auto-Certificate Builder
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                {quizCourse.title}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSampleQuestions}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-800 rounded cursor-pointer"
              >
                Load 3 Sample Questions
              </button>
              <button
                type="button"
                onClick={() => setQuizCourse(null)}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          {quizLoading ? (
            <div className="py-6 text-center text-xs text-slate-500">
              Loading quiz settings...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-md p-4">
                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quizEnabled}
                    onChange={(e) => setQuizEnabled(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>Enable MCQ Final Exam &amp; Instant Certificate</span>
                </label>

                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-slate-700 shrink-0">
                    Pass Score (%) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={quizPassPercent}
                    onChange={(e) =>
                      setQuizPassPercent(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    className="w-24 px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-4">
                {quizQuestions.map((q, qIdx) => (
                  <div
                    key={q.id || qIdx}
                    className="border border-slate-200 rounded-md p-4 space-y-3 bg-slate-50/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-[#0B1F4D]">
                        Question #{qIdx + 1}
                      </span>
                      {quizQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQuizQuestions((prev) =>
                              prev.filter((_, i) => i !== qIdx)
                            )
                          }
                          className="text-xs text-rose-700 hover:underline cursor-pointer"
                        >
                          Remove Question
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.quizQuestionText.max}
                      value={q.question}
                      onChange={(e) =>
                        setQuizQuestions((prev) =>
                          prev.map((item, i) =>
                            i === qIdx
                              ? { ...item, question: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Write technical exam question..."
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {([0, 1, 2, 3] as const).map((optIdx) => (
                        <div
                          key={optIdx}
                          className={`flex items-center gap-2 p-2 rounded border bg-white ${
                            q.correctIndex === optIdx
                              ? 'border-emerald-400 ring-1 ring-emerald-200'
                              : 'border-slate-200'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`correct-${qIdx}`}
                            checked={q.correctIndex === optIdx}
                            onChange={() =>
                              setQuizQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === qIdx
                                    ? { ...item, correctIndex: optIdx }
                                    : item
                                )
                              )
                            }
                            aria-label={`Mark option ${optIdx + 1} as correct`}
                            className="w-4 h-4 accent-emerald-700 shrink-0"
                          />
                          <input
                            type="text"
                            required
                            maxLength={SCHEMA_LIMITS.quizOptionText.max}
                            value={q.options[optIdx]}
                            onChange={(e) =>
                              setQuizQuestions((prev) =>
                                prev.map((item, i) => {
                                  if (i !== qIdx) return item;
                                  const nextOpts: [
                                    string,
                                    string,
                                    string,
                                    string
                                  ] = [...item.options] as [
                                    string,
                                    string,
                                    string,
                                    string
                                  ];
                                  nextOpts[optIdx] = e.target.value;
                                  return { ...item, options: nextOpts };
                                })
                              )
                            }
                            placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                            className="flex-1 min-w-0 text-xs focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {quizMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded px-3.5 py-2 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{quizMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={
                    quizQuestions.length >= SCHEMA_LIMITS.quizQuestionsMax
                  }
                  onClick={handleAddQuizQuestion}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    Add Question ({quizQuestions.length}/
                    {SCHEMA_LIMITS.quizQuestionsMax})
                  </span>
                </button>

                <button
                  type="submit"
                  disabled={savingQuiz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  {savingQuiz ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Award className="w-4 h-4" />
                  )}
                  <span>Save Quiz Settings</span>
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  );
};

// ==================== 5. REMOTE SERVICES CATALOG ====================

interface RemoteServicesViewProps {
  remoteServices: RemoteServiceRecord[];
  seeding: boolean;
  onSeedStarterServices: () => void;
  editingServiceId?: string;
  servicePlatform: RemotePlatform;
  onChangeServicePlatform: (p: RemotePlatform) => void;
  serviceTitle: string;
  onChangeServiceTitle: (v: string) => void;
  serviceDesc: string;
  onChangeServiceDesc: (v: string) => void;
  serviceModels: string;
  onChangeServiceModels: (v: string) => void;
  servicePrice: string;
  onChangeServicePrice: (v: string) => void;
  serviceTime: string;
  onChangeServiceTime: (v: string) => void;
  serviceImageUrl: string;
  onChangeServiceImageUrl: (v: string) => void;
  uploadingServiceImage: boolean;
  onRemoteImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  serviceAvailable: boolean;
  onChangeServiceAvailable: (v: boolean) => void;
  savingService: boolean;
  onSaveRemoteService: (e: React.FormEvent) => void;
  onResetServiceForm: () => void;
  onEditRemoteService: (svc: RemoteServiceRecord) => void;
  onDeleteRemoteService: (id: string) => void;
  cleaningLegacyRemote?: boolean;
  onCleanupLegacyRemotePrices?: () => void;
}

export const RemoteServicesView: React.FC<RemoteServicesViewProps> = ({
  remoteServices,
  seeding,
  onSeedStarterServices,
  editingServiceId,
  servicePlatform,
  onChangeServicePlatform,
  serviceTitle,
  onChangeServiceTitle,
  serviceDesc,
  onChangeServiceDesc,
  serviceModels,
  onChangeServiceModels,
  servicePrice,
  onChangeServicePrice,
  serviceTime,
  onChangeServiceTime,
  serviceImageUrl,
  onChangeServiceImageUrl,
  uploadingServiceImage,
  onRemoteImageUpload,
  serviceAvailable,
  onChangeServiceAvailable,
  savingService,
  onSaveRemoteService,
  onResetServiceForm,
  onEditRemoteService,
  onDeleteRemoteService,
  cleaningLegacyRemote,
  onCleanupLegacyRemotePrices,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const legacyCount = useMemo(
    () => remoteServices.filter((svc) => svc.hasLegacyPriceBdt).length,
    [remoteServices]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return remoteServices;
    return remoteServices.filter(
      (svc) =>
        svc.title.toLowerCase().includes(q) ||
        svc.platform.toLowerCase().includes(q) ||
        svc.supportedModels.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        (svc.priceLabel || '').toLowerCase().includes(q)
    );
  }, [remoteServices, searchQuery]);

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Courses, Remote & Live Training"
        title="Android & iPhone Remote Servicing Catalog"
        description="AnyDesk / TeamViewer রিমোট আনলক ও ফ্ল্যাশিং সার্ভিস প্যাকেজগুলো যোগ বা কাস্টমাইজ করুন।"
        actions={
          remoteServices.length === 0 ? (
            <button
              type="button"
              disabled={seeding}
              onClick={onSeedStarterServices}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Load Starter Remote Services</span>
            </button>
          ) : undefined
        }
      />

      {legacyCount > 0 && onCleanupLegacyRemotePrices && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-amber-950">
            <strong className="block">
              ডাটাবেস ক্লিনআপ প্রয়োজন: {legacyCount}টি পুরোনো রিমোট সার্ভিস পোস্টে
              অপ্রয়োজনীয় পুরোনো numeric Price ফিল্ড রয়ে গেছে
            </strong>
            <span className="text-amber-800">
              নিচের বাটনে ক্লিক করলে ওই সব পোস্ট থেকে পুরোনো integer সংখ্যা স্থায়ীভাবে
              মুছে ফেলা হবে (অন্যান্য তথ্য অক্ষত থাকবে)।
            </span>
          </div>
          <button
            type="button"
            disabled={cleaningLegacyRemote}
            onClick={onCleanupLegacyRemotePrices}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 text-white text-xs font-bold rounded-md cursor-pointer shrink-0 whitespace-nowrap"
          >
            {cleaningLegacyRemote ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>পুরোনো Price ডাটা মুছুন ({legacyCount})</span>
          </button>
        </div>
      )}

      <form
        onSubmit={onSaveRemoteService}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingServiceId
              ? 'Edit Remote Service Package'
              : 'Add Android / iPhone Remote Service'}
          </h3>
          {editingServiceId && (
            <button
              type="button"
              onClick={onResetServiceForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Platform *
            </label>
            <select
              value={servicePlatform}
              onChange={(e) =>
                onChangeServicePlatform(e.target.value as RemotePlatform)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="android">Android</option>
              <option value="iphone">iPhone / iOS</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Service Title *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={serviceTitle}
              onChange={(e) => onChangeServiceTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Service Description *
            </label>
            <textarea
              rows={2}
              required
              minLength={3}
              maxLength={360}
              value={serviceDesc}
              onChange={(e) => onChangeServiceDesc(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Supported Models *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={180}
              value={serviceModels}
              onChange={(e) => onChangeServiceModels(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                সার্ভিস চার্জ / যোগাযোগের তথ্য (টেক্সট) *
              </label>
              <input
                type="text"
                maxLength={120}
                placeholder={`যেমন: ${DEFAULT_REMOTE_PRICE_LABEL} (কল / WhatsApp-এ জানুন)`}
                value={servicePrice}
                onChange={(e) => onChangeServicePrice(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                নির্দিষ্ট টাকা বসানোর বদলে এখানে যেকোনো তথ্য লিখুন—যেমন: আলোচনা সাপেক্ষে,
                মডেল অনুযায়ী চার্জ, অথবা কল করে জানুন।
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Est. Time *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={serviceTime}
                onChange={(e) => onChangeServiceTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-800">
                Service Banner Image (Optional)
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded cursor-pointer">
                  {uploadingServiceImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5 text-blue-700" />
                  )}
                  <span>
                    {uploadingServiceImage ? 'Compressing...' : 'Upload Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    onChange={onRemoteImageUpload}
                    className="hidden"
                  />
                </label>
                {serviceImageUrl && (
                  <button
                    type="button"
                    onClick={() => onChangeServiceImageUrl('')}
                    className="px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 bg-white hover:bg-rose-50 rounded cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <input
              type="text"
              maxLength={150000}
              value={
                serviceImageUrl.startsWith('data:image/')
                  ? '[Uploaded Image Ready]'
                  : serviceImageUrl
              }
              onChange={(e) => {
                if (!e.target.value.startsWith('[Uploaded Image')) {
                  onChangeServiceImageUrl(e.target.value);
                }
              }}
              readOnly={serviceImageUrl.startsWith('data:image/')}
              placeholder="Or paste HTTPS image URL (https://...)"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={serviceAvailable}
                onChange={(e) => onChangeServiceAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <span>Service currently accepting remote orders</span>
            </label>

            <button
              type="submit"
              disabled={savingService || uploadingServiceImage}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              {savingService ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>
                {editingServiceId ? 'Update Service' : 'Save Remote Service'}
              </span>
            </button>
          </div>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search remote services by title, Android/iPhone platform, or supported models..."
        totalCount={remoteServices.length}
        filteredCount={filteredServices.length}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredServices.map((svc) => (
          <div
            key={svc.id}
            className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
          >
            <div>
              {svc.imageUrl && (
                <div className="aspect-[16/9] w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                  <img
                    src={svc.imageUrl}
                    alt={svc.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="p-5 pb-3">
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-blue-700 font-semibold uppercase">
                    {svc.platform === 'iphone' ? 'iPhone / iOS' : 'Android'} ·{' '}
                    {svc.estimatedTime}
                  </span>
                  <span
                    className={
                      svc.isAvailable ? 'text-emerald-700' : 'text-slate-400'
                    }
                  >
                    {svc.isAvailable ? 'Active' : 'Paused'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {svc.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1">{svc.description}</p>
                <p className="text-xs text-slate-500 mt-2">
                  <strong>Models:</strong> {svc.supportedModels}
                </p>
              </div>
            </div>

            <div className="px-5 pb-5 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="min-w-0">
                <span className="block text-[10px] font-mono uppercase text-slate-500">
                  Charge / Contact Note
                  {svc.hasLegacyPriceBdt && (
                    <span className="ml-1.5 text-amber-700 font-bold">
                      · পুরোনো Price আছে
                    </span>
                  )}
                </span>
                <span className="text-sm font-bold text-[#0B1F4D]">
                  {svc.priceLabel?.trim() || DEFAULT_REMOTE_PRICE_LABEL}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditRemoteService(svc)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRemoteService(svc.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
