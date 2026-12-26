import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Laptop,
  MessageCircle,
  MessageSquare,
  Phone,
  ShieldCheck,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import {
  formatSupportContact,
  SCHEMA_LIMITS,
  type CheckoutItem,
  type RemotePlatform,
} from '../types/bookStore';

export const CUSTOM_REMOTE_ITEM_ID = 'custom-remote-service';

type RemoteToolOption = 'AnyDesk' | 'TeamViewer' | 'পরে জানাব';

interface CustomRemoteRequestModalProps {
  isOpen: boolean;
  whatsappNumber: string;
  initialPlatform?: RemotePlatform;
  initialModel?: string;
  initialIssue?: string;
  onClose: () => void;
  onOpenChat?: () => void;
  onSubmitToCheckout: (item: CheckoutItem) => void;
}

export const CustomRemoteRequestModal: React.FC<
  CustomRemoteRequestModalProps
> = ({
  isOpen,
  whatsappNumber,
  initialPlatform,
  initialModel,
  initialIssue,
  onClose,
  onOpenChat,
  onSubmitToCheckout,
}) => {
  const [platform, setPlatform] = useState<RemotePlatform>('android');
  const [brandModel, setBrandModel] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [remoteTool, setRemoteTool] = useState<RemoteToolOption>('AnyDesk');
  const [remoteId, setRemoteId] = useState('');
  const [chargeInput, setChargeInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialPlatform) setPlatform(initialPlatform);
    if (typeof initialModel === 'string') setBrandModel(initialModel);
    if (typeof initialIssue === 'string') setIssueDetails(initialIssue);
    setErrorMsg('');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, initialPlatform, initialModel, initialIssue]);

  if (!isOpen || typeof document === 'undefined') return null;

  const contact = formatSupportContact(
    whatsappNumber,
    'আসসালামু আলাইকুম, আমার ফোনের কাস্টম রিমোট সার্ভিসের চার্জ জানতে চাই।'
  );

  const handleChargeChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '').slice(0, 5);
    setChargeInput(cleaned);
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const modelTrim = brandModel.trim();
    const issueTrim = issueDetails.trim();
    const phoneTrim = contactPhone.trim();
    const toolIdTrim = remoteId.trim();
    const parsedCharge = chargeInput === '' ? 0 : Number.parseInt(chargeInput, 10);

    if (modelTrim.length < 2) {
      setErrorMsg('আপনার ফোনের ব্র্যান্ড ও মডেল লিখুন (যেমন: Samsung A54 বা iPhone 11)।');
      return;
    }
    if (issueTrim.length < 4) {
      setErrorMsg('ফোনের সমস্যাটি সংক্ষেপে লিখুন যাতে অ্যাডমিন দ্রুত বুঝতে পারেন।');
      return;
    }
    if (phoneTrim.length < 6) {
      setErrorMsg('সঠিক মোবাইল বা WhatsApp নম্বর দিন।');
      return;
    }
    if (
      !Number.isFinite(parsedCharge) ||
      parsedCharge < 1 ||
      parsedCharge > 50000
    ) {
      setErrorMsg(
        'কল বা WhatsApp-এ কনফার্ম করা চার্জটি লিখুন (৳1 থেকে ৳50,000 এর মধ্যে)।'
      );
      return;
    }

    const platformLabel = platform === 'iphone' ? 'iPhone' : 'Android';
    const remoteDisplay =
      remoteTool === 'পরে জানাব'
        ? 'পরে জানাব'
        : toolIdTrim
          ? `${remoteTool}: ${toolIdTrim}`
          : remoteTool;

    const fullTitle = `Custom Remote Service · ${platformLabel} (${modelTrim})`.slice(
      0,
      150
    );

    const combinedDeviceModel = `${platformLabel} | ${modelTrim} | ${issueTrim}`.slice(
      0,
      SCHEMA_LIMITS.deviceInfo.max - 120
    );

    onSubmitToCheckout({
      category: 'remote',
      itemId: CUSTOM_REMOTE_ITEM_ID,
      title: fullTitle,
      priceBdt: parsedCharge,
      subtitle: `${platformLabel} · ${remoteDisplay}`,
      prefillDeviceModel: combinedDeviceModel,
      prefillRemoteId: remoteDisplay.slice(0, 80),
      prefillBuyerPhone: phoneTrim.slice(0, 25),
    });

    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-remote-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B1F4D] text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5" />
              <span>Custom Remote Desk</span>
            </p>
            <h2
              id="custom-remote-modal-title"
              className="text-lg sm:text-xl font-bold mt-0.5"
            >
              কাস্টম রিমোট সার্ভিস আবেদন
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-5 space-y-5"
        >
          {/* Step 1: Confirm price first shortcuts */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <div>
              <p className="text-xs font-bold text-slate-900">
                ধাপ ১: আবেদনের আগে চার্জটি কনফার্ম করে নিন
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                আপনার ফোনের সমস্যা জানিয়ে সরাসরি কল, WhatsApp বা লাইভ চ্যাটে
                সার্ভিস চার্জ জেনে নিন—তারপর নিচে চার্জটি বসিয়ে আবেদন করুন।
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a
                href={contact.telHref}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md transition-colors"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>কল করুন</span>
              </a>
              <a
                href={contact.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp চ্যাট</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenChat?.();
                }}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span>লাইভ চ্যাট</span>
              </button>
            </div>
          </div>

          {/* Wallet safety assurance */}
          <div className="flex items-start gap-2.5 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>১০০% নিরাপদ ও বিশ্বস্ত রিফান্ড সুরক্ষা:</strong> আল আমিন
              হার্ডওয়্যার একাডেমি <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
              <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতা নিয়ে সততা ও
              বিশ্বস্ততার সাথে সেবা দিয়ে আসছে—তাই আপনার প্রতিটি টাকা সম্পূর্ণ
              নিরাপদ। কোনো কারণে সার্ভিস দেওয়া সম্ভব না হলে আপনি অবশ্যই টাকা ফেরত
              পাবেন (রিফান্ড লিংকে আবেদন করলে bKash Personal ডেইলি লিমিটের কারণে{' '}
              <strong>সর্বোচ্চ ২৪ ঘণ্টা পর্যন্ত</strong> সময় লাগতে পারে)।
            </p>
          </div>

          {/* Platform selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-800">
              ডিভাইসের ধরন *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'android', label: 'Android Phone' },
                  { id: 'iphone', label: 'iPhone / iOS' },
                ] as const
              ).map((opt) => {
                const active = platform === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlatform(opt.id)}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brand & Model + Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                ফোনের ব্র্যান্ড ও মডেল *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={brandModel}
                onChange={(e) => {
                  setBrandModel(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="যেমন: Samsung A54 / iPhone 11"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                যোগাযোগ / WhatsApp নম্বর *
              </label>
              <input
                type="tel"
                required
                maxLength={25}
                value={contactPhone}
                onChange={(e) => {
                  setContactPhone(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="01XXXXXXXXX"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Problem Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              ফোনের সমস্যা ও প্রয়োজনীয় নোট *
            </label>
            <textarea
              rows={3}
              required
              maxLength={320}
              value={issueDetails}
              onChange={(e) => {
                setIssueDetails(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="যেমন: FRP বাইপাস / Flash / Bootloop / Network Unlock / iOS Hello Screen ইত্যাদি লিখুন..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Remote Tool + Optional ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                রিমোট টুল নির্বাচন করুন
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['AnyDesk', 'TeamViewer', 'পরে জানাব'] as const).map((tool) => {
                  const active = remoteTool === tool;
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => setRemoteTool(tool)}
                      className={`min-h-[42px] px-2 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50 text-[#0B1F4D] border-blue-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5 text-slate-500" />
                <span>{remoteTool === 'পরে জানাব' ? 'রিমোট নোট (ঐচ্ছিক)' : `${remoteTool} ID (ঐচ্ছিক)`}</span>
              </label>
              <input
                type="text"
                maxLength={50}
                value={remoteId}
                onChange={(e) => setRemoteId(e.target.value)}
                placeholder={
                  remoteTool === 'পরে জানাব'
                    ? 'পরে WhatsApp-এ শেয়ার করব'
                    : 'যেমন: 982 410 552'
                }
                className="w-full min-h-[42px] px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Confirmed Charge */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 space-y-1.5">
            <label
              htmlFor="custom-remote-charge"
              className="block text-xs font-bold text-slate-900"
            >
              কনফার্ম করা সার্ভিস চার্জ (৳) *
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold font-mono text-slate-600">
                ৳
              </span>
              <input
                id="custom-remote-charge"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                value={chargeInput}
                onChange={(e) => handleChargeChange(e.target.value)}
                placeholder="যেমন: 500 বা 1200"
                className="w-full min-h-[48px] pl-9 pr-4 py-2 text-lg font-extrabold font-mono tabular-nums bg-white border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F4D] text-slate-900"
              />
            </div>
            <p className="text-[11px] text-slate-600">
              আগে কল বা WhatsApp-এ কনফার্ম করা চার্জটিই বসান। এই টাকা ওয়ালেট
              ব্যালেন্স বা bKash/Nagad/Rocket/Bank দিয়ে পেমেন্ট করা যাবে।
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium px-3.5 py-2.5 rounded-md">
              {errorMsg}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-sm font-semibold rounded-md cursor-pointer"
            >
              বাতিল করুন
            </button>
            <button
              type="submit"
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-bold rounded-md shadow-sm transition-colors cursor-pointer"
            >
              <span>পেমেন্ট ও আবেদন করতে এগিয়ে যান</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
