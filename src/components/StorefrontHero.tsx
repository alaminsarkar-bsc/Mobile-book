import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Cpu,
  GraduationCap,
  KeyRound,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { BookCoverArt } from './BookCoverArt';
import { ShareBookButton } from './ShareBookButton';
import {
  BOOK_ITEM_ID,
  DEFAULT_IPHONE_BOOK_SETTINGS,
  DEFAULT_SITE_CONTENT,
  formatSupportContact,
  FREE_SAMPLE_END_PAGE,
  IPHONE_BOOK_ITEM_ID,
  IPHONE_FREE_SAMPLE_END_PAGE,
  IPHONE_TOTAL_BOOK_PAGES,
  SOFTWARE_BOOK_ITEM_ID,
  SOFTWARE_TOTAL_BOOK_PAGES,
  TOTAL_BOOK_PAGES,
  type BookId,
  type SiteContent,
  type StoreSettings,
} from '../types/bookStore';
import { useLanguage } from '../i18n/LanguageContext';
import { fetchAllPublishedBookChapters } from '../services/bookCmsService';
import type { BookChapterRecord } from '../types/bookCms';
import {
  BUILT_IN_HARDWARE_UPDATE_KEYS,
  BUILT_IN_SOFTWARE_UPDATE_KEYS,
} from '../utils/readChaptersTracker';

interface StorefrontHeroProps {
  selectedBookId: BookId;
  onSelectBook: (bookId: BookId) => void;
  hardwareSettings: StoreSettings;
  softwareSettings: StoreSettings;
  iphoneSettings?: StoreSettings;
  siteContent?: SiteContent;
  onBuyClick: (bookId: BookId) => void;
  onOpenSample: (bookId: BookId) => void;
  onOpenTokenReader: (bookId: BookId) => void;
  onOpenTraining?: () => void;
  onOpenRemote?: () => void;
  referrerUid?: string;
}

export const StorefrontHero: React.FC<StorefrontHeroProps> = ({
  selectedBookId,
  onSelectBook,
  hardwareSettings,
  softwareSettings,
  iphoneSettings = DEFAULT_IPHONE_BOOK_SETTINGS,
  siteContent = DEFAULT_SITE_CONTENT,
  onBuyClick,
  onOpenSample,
  onOpenTokenReader,
  onOpenTraining,
  onOpenRemote,
  referrerUid,
}) => {
  const { t } = useLanguage();
  const isSoftware = selectedBookId === SOFTWARE_BOOK_ITEM_ID;
  const isIphone = selectedBookId === IPHONE_BOOK_ITEM_ID;
  const activeSettings = isIphone
    ? iphoneSettings
    : isSoftware
    ? softwareSettings
    : hardwareSettings;

  const isCurrentBookFree = Boolean(activeSettings.isFree);
  const discountPercent =
    !isCurrentBookFree && activeSettings.regularPriceBdt > activeSettings.priceBdt
      ? Math.round(
          ((activeSettings.regularPriceBdt - activeSettings.priceBdt) /
            activeSettings.regularPriceBdt) *
            100
        )
      : 0;

  const [cmsChapters, setCmsChapters] = useState<BookChapterRecord[]>([]);

  useEffect(() => {
    let active = true;
    void fetchAllPublishedBookChapters().then((chs) => {
      if (active) setCmsChapters(chs);
    });
    return () => {
      active = false;
    };
  }, []);

  const totalPages = isIphone
    ? IPHONE_TOTAL_BOOK_PAGES
    : isSoftware
    ? SOFTWARE_TOTAL_BOOK_PAGES
    : TOTAL_BOOK_PAGES;

  const extraChaptersCount = useMemo(() => {
    const builtInExtra =
      selectedBookId === BOOK_ITEM_ID
        ? BUILT_IN_HARDWARE_UPDATE_KEYS.length
        : selectedBookId === SOFTWARE_BOOK_ITEM_ID
          ? BUILT_IN_SOFTWARE_UPDATE_KEYS.length
          : 0;
    const cmsExtra = cmsChapters.filter((ch) => ch.bookId === selectedBookId).length;
    return builtInExtra + cmsExtra;
  }, [cmsChapters, selectedBookId]);

  const sampleLabel = isCurrentBookFree
    ? 'সম্পূর্ণ বই পড়ুন (ফ্রি)'
    : isIphone
    ? `${t.hero.readFreeSampleBtn} (Ch 1)`
    : `${t.hero.readFreeSampleBtn} (1–${FREE_SAMPLE_END_PAGE})`;

  const features = isIphone
    ? [t.hero.ipFeat1, t.hero.ipFeat2, t.hero.ipFeat3, t.hero.ipFeat4]
    : isSoftware
    ? [t.hero.swFeat1, t.hero.swFeat2, t.hero.swFeat3, t.hero.swFeat4]
    : [t.hero.hwFeat1, t.hero.hwFeat2, t.hero.hwFeat3, t.hero.hwFeat4];

  const accentText = isIphone
    ? 'text-[#9A4A10]'
    : isSoftware
    ? 'text-emerald-700'
    : 'text-blue-700';

  const buyBtnClass = isCurrentBookFree
    ? 'bg-emerald-700 hover:bg-emerald-800'
    : isIphone
    ? 'bg-[#1E3A5F] hover:bg-[#162C49]'
    : isSoftware
    ? 'bg-[#062E2B] hover:bg-[#0A4742]'
    : 'bg-[#0B1F4D] hover:bg-[#132F73]';

  const nextBookId: BookId = isIphone
    ? BOOK_ITEM_ID
    : isSoftware
    ? IPHONE_BOOK_ITEM_ID
    : SOFTWARE_BOOK_ITEM_ID;

  const nextBookLabel = isIphone
    ? `${t.hero.switchToHardware} (${hardwareSettings.isFree ? 'FREE' : `৳${hardwareSettings.priceBdt}`})`
    : isSoftware
    ? `${t.hero.switchToIphone} (${iphoneSettings.isFree ? 'FREE' : `৳${iphoneSettings.priceBdt}`})`
    : `${t.hero.switchToSoftware} (${softwareSettings.isFree ? 'FREE' : `৳${softwareSettings.priceBdt}`})`;

  return (
    <section id="hero" className="bg-white border-b border-slate-200">
      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-12">
        {/* Clean 3-Book Selector Bar */}
        <div className="mb-8 lg:mb-10 grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onSelectBook(BOOK_ITEM_ID)}
            className={`text-left p-4 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
              !isSoftware && !isIphone
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Cpu
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  !isSoftware && !isIphone ? 'text-blue-300' : 'text-blue-700'
                }`}
              />
              <div className="min-w-0">
                <span
                  className={`block text-[10px] font-mono uppercase tracking-wider font-semibold ${
                    !isSoftware && !isIphone ? 'text-blue-200' : 'text-blue-700'
                  }`}
                >
                  {t.hero.book01Badge}
                </span>
                <span className="block text-sm font-bold truncate mt-0.5">
                  {hardwareSettings.bookTitle}
                </span>
                <span
                  className={`block text-xs mt-0.5 tabular-nums ${
                    !isSoftware && !isIphone ? 'text-blue-100/80' : 'text-slate-500'
                  }`}
                >
                  {t.hero.chapters18} · {TOTAL_BOOK_PAGES} {t.hero.pagesLabel}
                </span>
              </div>
            </div>
            <span
              className={`font-mono text-base font-extrabold tabular-nums shrink-0 ${
                hardwareSettings.isFree
                  ? !isSoftware && !isIphone
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
                  : !isSoftware && !isIphone
                  ? 'text-white'
                  : 'text-slate-900'
              }`}
            >
              {hardwareSettings.isFree ? 'FREE' : `৳${hardwareSettings.priceBdt}`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectBook(SOFTWARE_BOOK_ITEM_ID)}
            className={`text-left p-4 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
              isSoftware
                ? 'bg-[#062E2B] text-white border-[#062E2B]'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Smartphone
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  isSoftware ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              />
              <div className="min-w-0">
                <span
                  className={`block text-[10px] font-mono uppercase tracking-wider font-semibold ${
                    isSoftware ? 'text-emerald-200' : 'text-emerald-700'
                  }`}
                >
                  {t.hero.book02Badge}
                </span>
                <span className="block text-sm font-bold truncate mt-0.5">
                  {softwareSettings.bookTitle}
                </span>
                <span
                  className={`block text-xs mt-0.5 tabular-nums ${
                    isSoftware ? 'text-emerald-100/80' : 'text-slate-500'
                  }`}
                >
                  {t.hero.chapters12} · {SOFTWARE_TOTAL_BOOK_PAGES} {t.hero.pagesLabel}
                </span>
              </div>
            </div>
            <span
              className={`font-mono text-base font-extrabold tabular-nums shrink-0 ${
                softwareSettings.isFree
                  ? isSoftware
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
                  : isSoftware
                  ? 'text-white'
                  : 'text-slate-900'
              }`}
            >
              {softwareSettings.isFree ? 'FREE' : `৳${softwareSettings.priceBdt}`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectBook(IPHONE_BOOK_ITEM_ID)}
            className={`text-left p-4 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
              isIphone
                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-amber-300 hover:bg-amber-50/40'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <BookOpen
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  isIphone ? 'text-amber-300' : 'text-[#9A4A10]'
                }`}
              />
              <div className="min-w-0">
                <span
                  className={`block text-[10px] font-mono uppercase tracking-wider font-semibold ${
                    isIphone ? 'text-amber-200' : 'text-[#9A4A10]'
                  }`}
                >
                  {t.hero.book03Badge} · NEW
                </span>
                <span className="block text-sm font-bold truncate mt-0.5">
                  {iphoneSettings.bookTitle}
                </span>
                <span
                  className={`block text-xs mt-0.5 tabular-nums ${
                    isIphone ? 'text-amber-100/85' : 'text-slate-500'
                  }`}
                >
                  {t.hero.chapters15} · ~{IPHONE_TOTAL_BOOK_PAGES} {t.hero.pagesLabel}
                </span>
              </div>
            </div>
            <span
              className={`font-mono text-base font-extrabold tabular-nums shrink-0 ${
                iphoneSettings.isFree
                  ? isIphone
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
                  : isIphone
                  ? 'text-white'
                  : 'text-slate-900'
              }`}
            >
              {iphoneSettings.isFree ? 'FREE' : `৳${iphoneSettings.priceBdt}`}
            </span>
          </button>
        </div>

        {/* High-Visibility Live Shop Repair Training & Remote Service Strip */}
        {(onOpenTraining || onOpenRemote) && (
          <div className="mb-8 lg:mb-10 bg-emerald-50/80 border border-emerald-200 rounded-md p-3.5 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-md bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-wider font-bold text-emerald-800">
                  {t.hero.trainingStripEyebrow}
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                  {t.hero.trainingStripTitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onOpenTraining && (
                <button
                  type="button"
                  onClick={onOpenTraining}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{t.hero.liveTrainingBtn} (৳2,000)</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
              )}
              {onOpenRemote && (
                <button
                  type="button"
                  onClick={onOpenRemote}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <MonitorSmartphone className="w-3.5 h-3.5 text-blue-700" />
                  <span>{t.hero.remoteUnlockBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Authentic Manual Cover & Sample Trigger */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <BookCoverArt
              title={activeSettings.bookTitle}
              variant={isIphone ? 'iphone' : isSoftware ? 'software' : 'hardware'}
              coverImageUrl={activeSettings.coverImageUrl}
              isFree={isCurrentBookFree}
            />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-mono text-slate-600 text-center">
              <button
                type="button"
                onClick={() => onOpenSample(selectedBookId)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 font-medium underline underline-offset-4 cursor-pointer ${accentText}`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {sampleLabel}
              </button>
              <span className="hidden sm:inline text-slate-300">|</span>
              <span className="tabular-nums">
                {isIphone ? `~${totalPages}` : totalPages} {t.hero.pagesLabel}
                {extraChaptersCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center gap-0.5 font-semibold text-amber-700">
                    <Sparkles className="w-3 h-3" />+ {extraChaptersCount} আপডেট অধ্যায়
                  </span>
                )}{' '}
                · {t.hero.instantTokenLabel}
              </span>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-7">
            <p
              className={`text-xs font-mono uppercase tracking-[0.14em] font-semibold mb-3 ${accentText}`}
            >
              {isIphone
                ? '2nd Edition 2026 · iPhone Chip-Level & Panic Log Guide'
                : isSoftware
                ? siteContent.heroEyebrowSoftware
                : siteContent.heroEyebrowHardware}
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.14] mb-4">
              {activeSettings.bookTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">
              {activeSettings.bookSubtitle}
            </p>

            {/* Author & Edition Specifications */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 mb-6 text-sm">
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  {t.hero.author}
                </span>
                <span className="font-semibold text-slate-900 block">
                  {siteContent.founderName}
                </span>
                <span className={`block text-[11px] font-medium ${accentText}`}>
                  {siteContent.heroAuthorTagline}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  {t.hero.curriculum}
                </span>
                <span className="font-semibold text-slate-900 tabular-nums block">
                  {isIphone
                    ? t.hero.chapters15
                    : isSoftware
                    ? t.hero.chapters12
                    : t.hero.chapters18}
                </span>
                {extraChaptersCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-700 mt-0.5">
                    <Sparkles className="w-3 h-3 shrink-0" />+ {extraChaptersCount}টি আপডেট অধ্যায়
                  </span>
                )}
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  {t.hero.length}
                </span>
                <span className="font-semibold text-slate-900 tabular-nums block">
                  {isIphone ? `~${totalPages}` : totalPages} {t.hero.pagesLabel}
                </span>
                {extraChaptersCount > 0 && (
                  <span className="block text-[11px] font-semibold text-amber-700 mt-0.5">
                    + ডিজিটাল আপডেটসহ
                  </span>
                )}
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  {t.hero.delivery}
                </span>
                <span className="font-semibold text-slate-900">
                  {t.hero.accessTokenPdf}
                </span>
              </div>
            </div>

            {/* Pricing & Payment Channels */}
            <div className="bg-slate-50 border border-slate-200 rounded-md p-5 sm:p-6 mb-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                <div>
                  <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
                    {isCurrentBookFree ? 'ফ্রি এক্সেস · Open Access' : t.hero.digitalLicensePrice}
                  </span>
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`text-3xl sm:text-4xl font-extrabold font-mono tabular-nums ${
                        isCurrentBookFree ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {isCurrentBookFree ? 'ফ্রি (FREE)' : `৳${activeSettings.priceBdt}`}
                    </span>
                    {!isCurrentBookFree && activeSettings.regularPriceBdt > activeSettings.priceBdt && (
                      <span className="text-base text-slate-400 line-through font-mono tabular-nums">
                        ৳{activeSettings.regularPriceBdt}
                      </span>
                    )}
                    {isCurrentBookFree && activeSettings.priceBdt > 0 && (
                      <span className="text-base text-slate-400 line-through font-mono tabular-nums">
                        ৳{activeSettings.priceBdt}
                      </span>
                    )}
                    {isCurrentBookFree ? (
                      <span className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                        100% Free
                      </span>
                    ) : discountPercent > 0 ? (
                      <span className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                        {t.hero.save} {discountPercent}%
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="text-start sm:text-end text-xs text-slate-600">
                  <span className="block font-medium text-slate-900">
                    {isCurrentBookFree
                      ? 'কোনো পেমেন্ট বা টোকেন লাগবে না'
                      : 'bKash · Nagad · Rocket · Bank · Wallet'}
                  </span>
                  <span>
                    {isCurrentBookFree
                      ? 'সরাসরি সব অধ্যায় আনলক করা আছে'
                      : t.hero.paymentMethodsNote}
                  </span>
                </div>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700 mb-6">
                {features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {hardwareSettings.comboFreeBookEnabled && !isIphone && !isCurrentBookFree && (
                <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 text-xs text-emerald-950 flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">
                      {t.hero.comboTitle}
                    </span>
                    <span className="text-emerald-800">
                      {t.hero.comboDesc}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                {isCurrentBookFree ? (
                  <button
                    type="button"
                    onClick={() => onOpenSample(selectedBookId)}
                    className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 text-white font-semibold rounded-md transition-colors cursor-pointer ${buyBtnClass}`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>বিনামূল্যে সম্পূর্ণ বই পড়ুন</span>
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!activeSettings.isAvailable}
                      onClick={() => onBuyClick(selectedBookId)}
                      className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 disabled:bg-slate-400 text-white font-semibold rounded-md transition-colors cursor-pointer ${buyBtnClass}`}
                    >
                      <span>
                        {activeSettings.isAvailable
                          ? isIphone
                            ? `${t.hero.buyIphone} — ৳${activeSettings.priceBdt}`
                            : hardwareSettings.comboFreeBookEnabled
                            ? `${t.hero.buyBothPrefix} — ৳${activeSettings.priceBdt}`
                            : `${isSoftware ? t.hero.buySoftware : t.hero.buyHardware} — ৳${activeSettings.priceBdt}`
                          : t.hero.salesPaused}
                      </span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenTokenReader(selectedBookId)}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-100 text-slate-800 font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      <KeyRound className={`w-4 h-4 ${accentText}`} />
                      <span>{t.hero.haveToken}</span>
                    </button>
                  </>
                )}

                <ShareBookButton
                  bookId={selectedBookId}
                  bookTitle={activeSettings.bookTitle}
                  isFree={isCurrentBookFree}
                  priceBdt={activeSettings.priceBdt}
                  referrerUid={referrerUid}
                  variant="store"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              {(() => {
                const contact = formatSupportContact(
                  hardwareSettings.whatsappNumber,
                  'আসসালামু আলাইকুম স্যার, বই বা ট্রেনিং সম্পর্কে জানতে চাচ্ছি।'
                );
                return (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        {t.hero.tokenProtectedReader}
                        {isIphone
                          ? ` · Free Ch 1 (1–${IPHONE_FREE_SAMPLE_END_PAGE})`
                          : ''}
                      </span>
                    </span>
                    <span className="text-slate-300">·</span>
                    <a
                      href={contact.telHref}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-blue-700 hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t.nav.call}: {contact.displayNumber}</span>
                    </a>
                    <span className="text-slate-300">·</span>
                    <a
                      href={contact.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t.nav.whatsapp}: {contact.displayNumber}</span>
                    </a>
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() => onSelectBook(nextBookId)}
                className="font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {nextBookLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
