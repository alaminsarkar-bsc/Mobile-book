import React, { useState } from 'react';
import { Check, ClipboardPaste, Copy, Info } from 'lucide-react';
import {
  getMfsChannelMeta,
  getPaymentMethodMode,
  SCHEMA_LIMITS,
  type PaymentMethod,
  type StoreSettings,
} from '../types/bookStore';
import { PaymentMethodLogo } from './PaymentMethodLogo';

interface PaymentChannelGuideProps {
  paymentMethod: Exclude<PaymentMethod, 'wallet'>;
  amountBdt: number;
  accountNumber: string;
  settings: StoreSettings;
  compact?: boolean;
}

const METHOD_DISPLAY: Record<Exclude<PaymentMethod, 'wallet'>, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  bank: 'Bank',
};

export const PaymentChannelGuide: React.FC<PaymentChannelGuideProps> = ({
  paymentMethod,
  amountBdt,
  accountNumber,
  settings,
  compact = false,
}) => {
  const [copiedAccount, setCopiedAccount] = useState(false);
  const mode = getPaymentMethodMode(settings, paymentMethod);
  const meta = getMfsChannelMeta(paymentMethod, mode);
  const methodLabel = METHOD_DISPLAY[paymentMethod];

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 sm:p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 flex items-start gap-3">
          <PaymentMethodLogo method={paymentMethod} size="lg" className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[11px] font-mono uppercase text-slate-500">
                {methodLabel} · ৳{amountBdt.toLocaleString()}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                  mode === 'payment'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : mode === 'agent'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
                }`}
              >
                {meta.accountTypeBadge}
              </span>
            </div>
            <p className="font-mono text-sm sm:text-base font-bold text-slate-900 break-words">
              {accountNumber}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCopyAccount()}
          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
        >
          {copiedAccount ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Explicit Step-by-Step Bengali Guide for Send Money / Payment & TrxID Paste */}
      <div className="bg-blue-50/80 border border-blue-200 rounded-md p-3 space-y-2 text-xs text-slate-800">
        <div className="flex items-start gap-2">
          <Info className="w-4 h-4 text-[#0B1F4D] mt-0.5 shrink-0" />
          <p className="font-bold text-[#0B1F4D] leading-snug">
            {paymentMethod === 'bank'
              ? `ব্যাংক ট্রান্সফার করে ট্রানজেকশন আইডি এখানে পেস্ট করে সাবমিট করুন:`
              : mode === 'payment'
              ? `${methodLabel} অ্যাপ থেকে Payment (মার্চেন্ট পেমেন্ট) করুন করে ট্রানজেকশন আইডি এখানে পেস্ট করে সাবমিট করুন:`
              : mode === 'agent'
              ? `${methodLabel} অ্যাপ থেকে Cash Out / Agent করুন করে ট্রানজেকশন আইডি এখানে পেস্ট করে সাবমিট করুন:`
              : `${methodLabel} অ্যাপ থেকে সেন্ড মানি করুন করে ট্রানজেকশন আইডি এখানে পেস্ট করে সাবমিট করুন:`}
          </p>
        </div>

        <ol
          className={`grid grid-cols-1 ${
            compact ? '' : 'sm:grid-cols-2'
          } gap-1.5 text-[11px] text-slate-700 pl-1`}
        >
          <li>
            <strong className="font-mono text-[#0B1F4D]">১.</strong> উপরের{' '}
            <span className="font-semibold">{methodLabel}</span> নম্বরটি{' '}
            <strong>Copy</strong> করুন।
          </li>
          <li>
            <strong className="font-mono text-[#0B1F4D]">২.</strong> অ্যাপের{' '}
            <strong>{meta.shortAction}</strong> অপশনে{' '}
            <strong className="tabular-nums">৳{amountBdt.toLocaleString()}</strong>{' '}
            {mode === 'payment'
              ? 'পেমেন্ট করুন।'
              : mode === 'agent'
              ? 'ক্যাশ আউট করুন।'
              : 'সেন্ড মানি করুন।'}
          </li>
          <li>
            <strong className="font-mono text-[#0B1F4D]">৩.</strong> পেমেন্ট মেসেজ
            বা অ্যাপ থেকে <strong>Transaction ID (TrxID)</strong> কপি করুন।
          </li>
          <li>
            <strong className="font-mono text-[#0B1F4D]">৪.</strong> নিচের{' '}
            <strong>TrxID</strong> ঘরে <strong>Paste</strong> বাটন চেপে পেস্ট করে
            সাবমিট করুন।
          </li>
        </ol>
      </div>

      {!compact && settings.paymentInstructions && (
        <p className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 whitespace-pre-line leading-relaxed">
          {settings.paymentInstructions}
        </p>
      )}
    </div>
  );
};

interface TrxIdPasteInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  actionLabel?: string;
}

export const TrxIdPasteInput: React.FC<TrxIdPasteInputProps> = ({
  value,
  onChange,
  actionLabel = 'সেন্ড মানি / পেমেন্ট',
}) => {
  const [pasteStatus, setPasteStatus] = useState<
    'idle' | 'pasted' | 'empty' | 'denied'
  >('idle');

  const handlePaste = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        setPasteStatus('denied');
        setTimeout(() => setPasteStatus('idle'), 2200);
        return;
      }
      const clip = (await navigator.clipboard.readText()).trim().toUpperCase();
      if (clip) {
        onChange(clip.slice(0, SCHEMA_LIMITS.transactionId.max));
        setPasteStatus('pasted');
        setTimeout(() => setPasteStatus('idle'), 1800);
      } else {
        setPasteStatus('empty');
        setTimeout(() => setPasteStatus('idle'), 2000);
      }
    } catch {
      setPasteStatus('denied');
      setTimeout(() => setPasteStatus('idle'), 2200);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">
        Transaction ID (TrxID) *
      </label>
      <div className="flex items-stretch gap-1.5">
        <input
          type="text"
          required
          minLength={SCHEMA_LIMITS.transactionId.min}
          maxLength={SCHEMA_LIMITS.transactionId.max}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="TrxID এখানে পেস্ট করুন (e.g. BL94X72M8Q)"
          className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono uppercase"
        />
        <button
          type="button"
          onClick={() => void handlePaste()}
          className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer shrink-0"
          title="Clipboard থেকে TrxID পেস্ট করুন"
        >
          <ClipboardPaste className="w-3.5 h-3.5 text-[#0B1F4D]" />
          <span>{pasteStatus === 'pasted' ? 'Pasted' : 'Paste'}</span>
        </button>
      </div>
      <p
        className={`text-[10px] mt-1 ${
          pasteStatus === 'empty' || pasteStatus === 'denied'
            ? 'text-amber-700 font-medium'
            : 'text-slate-500'
        }`}
      >
        {pasteStatus === 'denied'
          ? 'ব্রাউজারে পেস্ট পারমিশন না থাকলে বক্সে চাপ দিয়ে ধরে Paste করুন।'
          : pasteStatus === 'empty'
          ? 'ক্লিপবোর্ডে কোনো TrxID পাওয়া যায়নি — মেসেজ থেকে TrxID কপি করে আবার Paste চাপুন।'
          : `${actionLabel} করে প্রাপ্ত ট্রানজেকশন আইডি এখানে পেস্ট করে সাবমিট করুন।`}
      </p>
    </div>
  );
};
