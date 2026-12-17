import React from 'react';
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
} from 'lucide-react';
import { BookCoverArt } from './BookCoverArt';
import {
  BOOK_ITEM_ID,
  DEFAULT_SITE_CONTENT,
  formatSupportContact,
  FREE_SAMPLE_END_PAGE,
  SOFTWARE_BOOK_ITEM_ID,
  SOFTWARE_TOTAL_BOOK_PAGES,
  TOTAL_BOOK_PAGES,
  type BookId,
  type SiteContent,
  type StoreSettings,
} from '../types/bookStore';

interface StorefrontHeroProps {
  selectedBookId: BookId;
  onSelectBook: (bookId: BookId) => void;
  hardwareSettings: StoreSettings;
  softwareSettings: StoreSettings;
  siteContent?: SiteContent;
  onBuyClick: (bookId: BookId) => void;
  onOpenSample: (bookId: BookId) => void;
  onOpenTokenReader: (bookId: BookId) => void;
  onOpenTraining?: () => void;
  onOpenRemote?: () => void;
}

export const StorefrontHero: React.FC<StorefrontHeroProps> = ({
  selectedBookId,
  onSelectBook,
  hardwareSettings,
  softwareSettings,
  siteContent = DEFAULT_SITE_CONTENT,
  onBuyClick,
  onOpenSample,
  onOpenTokenReader,
  onOpenTraining,
  onOpenRemote,
}) => {
  const isSoftware = selectedBookId === SOFTWARE_BOOK_ITEM_ID;
  const activeSettings = isSoftware ? softwareSettings : hardwareSettings;

  const discountPercent =
    activeSettings.regularPriceBdt > activeSettings.priceBdt
      ? Math.round(
          ((activeSettings.regularPriceBdt - activeSettings.priceBdt) /
            activeSettings.regularPriceBdt) *
            100
        )
      : 0;

  const totalPages = isSoftware ? SOFTWARE_TOTAL_BOOK_PAGES : TOTAL_BOOK_PAGES;

  const features = isSoftware
    ? [
        'All 12 Chapters · Start-to-Finish Any-CPU IMEI & Locks',
        'MTK, Qualcomm, Unisoc, Exynos, Kirin & Tensor Step-by-Step',
        'FRP, Mi Account, Samsung KG, MDM, Demo & iCloud Unlock',
        'Dead Boot, UFS/eMMC RPMB, Network NV/QCN & iPhone iOS Fix',
      ]
    : [
        'DC Power Supply & 6-Port Ampere Charts',
        'PMIC, Charging, Display, RF & CPU Repair',
        'BGA Reballing & Water Damage Recovery',
        'Interactive Chapter-Indexed PDF Reader',
      ];

  return (
    <section id="hero" className="bg-white border-b border-slate-200">
      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-8 lg:py-12">
        {/* Clean Dual-Book Selector Bar */}
        <div className="mb-8 lg:mb-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onSelectBook(BOOK_ITEM_ID)}
            className={`text-left p-4 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
              !isSoftware
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Cpu
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  !isSoftware ? 'text-blue-300' : 'text-blue-700'
                }`}
              />
              <div className="min-w-0">
                <span
                  className={`block text-[10px] font-mono uppercase tracking-wider font-semibold ${
                    !isSoftware ? 'text-blue-200' : 'text-blue-700'
                  }`}
                >
                  Book 01 · Hardware & Schematic
                </span>
                <span className="block text-sm font-bold truncate mt-0.5">
                  {hardwareSettings.bookTitle}
                </span>
                <span
                  className={`block text-xs mt-0.5 tabular-nums ${
                    !isSoftware ? 'text-blue-100/80' : 'text-slate-500'
                  }`}
                >
                  18 Chapters · {TOTAL_BOOK_PAGES} Pages
                </span>
              </div>
            </div>
            <span
              className={`font-mono text-base font-extrabold tabular-nums shrink-0 ${
                !isSoftware ? 'text-white' : 'text-slate-900'
              }`}
            >
              ৳{hardwareSettings.priceBdt}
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
                  Book 02 · New · Software & iPhone iOS
                </span>
                <span className="block text-sm font-bold truncate mt-0.5">
                  {softwareSettings.bookTitle}
                </span>
                <span
                  className={`block text-xs mt-0.5 tabular-nums ${
                    isSoftware ? 'text-emerald-100/80' : 'text-slate-500'
                  }`}
                >
                  12 Chapters · {SOFTWARE_TOTAL_BOOK_PAGES} Pages
                </span>
              </div>
            </div>
            <span
              className={`font-mono text-base font-extrabold tabular-nums shrink-0 ${
                isSoftware ? 'text-white' : 'text-slate-900'
              }`}
            >
              ৳{softwareSettings.priceBdt}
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
                  1-Month Live Practical Shop Training · Max 6 Seats
                </p>
                <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                  দোকানে বসে সরাসরি লাইভ কাস্টমার ফোন রিপেয়ারিং শিখুন (সিট বুকিং ৳২,০০০ · PDF বই ফ্রি)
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
                  <span>Live Training (৳2,000 Seat Book)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {onOpenRemote && (
                <button
                  type="button"
                  onClick={onOpenRemote}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <MonitorSmartphone className="w-3.5 h-3.5 text-blue-700" />
                  <span>Remote Unlock</span>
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
              variant={isSoftware ? 'software' : 'hardware'}
            />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-mono text-slate-600 text-center">
              <button
                type="button"
                onClick={() => onOpenSample(selectedBookId)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 font-medium underline underline-offset-4 cursor-pointer ${
                  isSoftware
                    ? 'text-emerald-700 hover:text-emerald-800'
                    : 'text-blue-700 hover:text-blue-800'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Read Free Sample (Pages 1–{FREE_SAMPLE_END_PAGE})
              </button>
              <span className="hidden sm:inline text-slate-300">|</span>
              <span className="tabular-nums">{totalPages} Pages · Instant Token</span>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-7">
            <p
              className={`text-xs font-mono uppercase tracking-[0.14em] font-semibold mb-3 ${
                isSoftware ? 'text-emerald-700' : 'text-blue-700'
              }`}
            >
              {isSoftware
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
                  Author
                </span>
                <span className="font-semibold text-slate-900 block">
                  {siteContent.founderName}
                </span>
                <span
                  className={`block text-[11px] font-medium ${
                    isSoftware ? 'text-emerald-700' : 'text-blue-700'
                  }`}
                >
                  {siteContent.heroAuthorTagline}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Curriculum
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {isSoftware ? '12 Chapters · Master' : '18 Chapters'}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Length
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {totalPages} Pages
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Delivery
                </span>
                <span className="font-semibold text-slate-900">
                  Access Token PDF
                </span>
              </div>
            </div>

            {/* Pricing & Payment Channels */}
            <div className="bg-slate-50 border border-slate-200 rounded-md p-5 sm:p-6 mb-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
                <div>
                  <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
                    Digital License Price
                  </span>
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-mono tabular-nums">
                      ৳{activeSettings.priceBdt}
                    </span>
                    {activeSettings.regularPriceBdt > activeSettings.priceBdt && (
                      <span className="text-base text-slate-400 line-through font-mono tabular-nums">
                        ৳{activeSettings.regularPriceBdt}
                      </span>
                    )}
                    {discountPercent > 0 && (
                      <span className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                        Save {discountPercent}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-left sm:text-right text-xs text-slate-600">
                  <span className="block font-medium text-slate-900">
                    bKash · Nagad · Rocket · Bank · Wallet
                  </span>
                  <span>Instant wallet or fast manual verification</span>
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

              {hardwareSettings.comboFreeBookEnabled && (
                <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 text-xs text-emerald-950 flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">
                      1+1 Combo Offer Active — ১টি বই কিনলে অপর বইটি সম্পূর্ণ ফ্রি!
                    </span>
                    <span className="text-emerald-800">
                      যেকোনো ১টি বই অর্ডার করলেই একই অ্যাক্সেস টোকেনে Hardware (308 P) এবং Software &amp; iPhone (26 P) — ২টি বই একসাথে আনলক হবে।
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={!activeSettings.isAvailable}
                  onClick={() => onBuyClick(selectedBookId)}
                  className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 disabled:bg-slate-400 text-white font-semibold rounded-md transition-colors cursor-pointer ${
                    isSoftware
                      ? 'bg-[#062E2B] hover:bg-[#0A4742]'
                      : 'bg-[#0B1F4D] hover:bg-[#132F73]'
                  }`}
                >
                  <span>
                    {activeSettings.isAvailable
                      ? hardwareSettings.comboFreeBookEnabled
                        ? `Buy ${isSoftware ? 'Software' : 'Hardware'} + Get Both Books — ৳${activeSettings.priceBdt}`
                        : `Buy ${isSoftware ? 'Software Book' : 'Hardware Book'} — ৳${activeSettings.priceBdt}`
                      : 'Sales Temporarily Paused'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenTokenReader(selectedBookId)}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-100 text-slate-800 font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <KeyRound
                    className={`w-4 h-4 ${
                      isSoftware ? 'text-emerald-700' : 'text-blue-700'
                    }`}
                  />
                  <span>I Have a Token</span>
                </button>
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
                      <span>Token-protected online reader</span>
                    </span>
                    <span className="text-slate-300">·</span>
                    <a
                      href={contact.telHref}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-blue-700 hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call: {contact.displayNumber}</span>
                    </a>
                    <span className="text-slate-300">·</span>
                    <a
                      href={contact.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp: {contact.displayNumber}</span>
                    </a>
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() =>
                  onSelectBook(isSoftware ? BOOK_ITEM_ID : SOFTWARE_BOOK_ITEM_ID)
                }
                className="font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {isSoftware
                  ? `Switch to Book 01: Hardware (৳${hardwareSettings.priceBdt})`
                  : `View Book 02: Software & iPhone PDF (৳${softwareSettings.priceBdt})`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
