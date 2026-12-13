import React from 'react';
import { ArrowRight, BookOpen, Check, KeyRound, ShieldCheck } from 'lucide-react';
import { BookCoverArt } from './BookCoverArt';
import type { StoreSettings } from '../types/bookStore';

interface StorefrontHeroProps {
  settings: StoreSettings;
  onBuyClick: () => void;
  onOpenSample: () => void;
  onOpenTokenReader: () => void;
}

export const StorefrontHero: React.FC<StorefrontHeroProps> = ({
  settings,
  onBuyClick,
  onOpenSample,
  onOpenTokenReader,
}) => {
  const discountPercent =
    settings.regularPriceBdt > settings.priceBdt
      ? Math.round(
          ((settings.regularPriceBdt - settings.priceBdt) /
            settings.regularPriceBdt) *
            100
        )
      : 0;

  return (
    <section id="hero" className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Authentic Manual Cover & Sample Trigger */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <BookCoverArt title={settings.bookTitle} />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-mono text-slate-600 text-center">
              <button
                type="button"
                onClick={onOpenSample}
                className="min-h-[40px] inline-flex items-center gap-1.5 font-medium text-blue-700 hover:text-blue-800 underline underline-offset-4 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Read Free Sample (Pages 1–6)
              </button>
              <span className="hidden sm:inline text-slate-300">|</span>
              <span>308 Pages · Instant Token</span>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase Module */}
          <div className="lg:col-span-7">
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-3">
              Technical Training Edition · 2026 · বাংলা ও English
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.14] mb-4">
              {settings.bookTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">
              {settings.bookSubtitle}
            </p>

            {/* Author & Edition Specifications */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-200 mb-6 text-sm">
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Author
                </span>
                <span className="font-semibold text-slate-900 block">
                  MD Al Amin Sarkar
                </span>
                <span className="block text-[11px] text-blue-700 font-medium">
                  Senior Trainer · 15+ Yrs Exp.
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Curriculum
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  18 Chapters
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Length
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  308 Pages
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
                      ৳{settings.priceBdt}
                    </span>
                    {settings.regularPriceBdt > settings.priceBdt && (
                      <span className="text-base text-slate-400 line-through font-mono tabular-nums">
                        ৳{settings.regularPriceBdt}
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
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>DC Power Supply & 6-Port Ampere Charts</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>PMIC, Charging, Display, RF & CPU Repair</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>BGA Reballing & Water Damage Recovery</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Interactive Chapter-Indexed PDF Reader</span>
                </li>
              </ul>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={!settings.isAvailable}
                  onClick={onBuyClick}
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <span>
                    {settings.isAvailable
                      ? `Buy Full Book — ৳${settings.priceBdt}`
                      : 'Sales Temporarily Paused'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenTokenReader}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-100 text-slate-800 font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-blue-700" />
                  <span>I Have a Token</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Token-protected online reader with 18-chapter instant jump
                navigation. Need support? WhatsApp{' '}
                <span className="font-mono font-medium text-slate-700">
                  {settings.whatsappNumber || 'configured in store'}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
