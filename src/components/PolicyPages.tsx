import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  LogIn,
  MessageCircle,
  Phone,
  RefreshCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { submitRefundApplication } from '../services/storeService';
import {
  formatSupportContact,
  type OrderRecord,
  type RefundRequestRecord,
  type RefundTarget,
  type StoreSettings,
} from '../types/bookStore';

interface PolicyPagesProps {
  mode: 'terms' | 'refund';
  user: User | null;
  orders: OrderRecord[];
  refundRequests: RefundRequestRecord[];
  settings: StoreSettings;
  initialOrderId?: string;
  onSwitchMode: (mode: 'terms' | 'refund') => void;
  onBackHome: () => void;
  onOpenMyOrders: () => void;
  onSignIn: () => Promise<void>;
}

const REFUND_TARGETS: Array<{
  id: RefundTarget;
  label: string;
  sub: string;
}> = [
  { id: 'wallet', label: 'Wallet Credit', sub: 'Use on next service' },
  { id: 'bkash', label: 'bKash', sub: 'Mobile cashout' },
  { id: 'nagad', label: 'Nagad', sub: 'Mobile cashout' },
  { id: 'rocket', label: 'Rocket', sub: 'Mobile cashout' },
  { id: 'bank', label: 'Bank', sub: 'Bank transfer' },
];

export const PolicyPages: React.FC<PolicyPagesProps> = ({
  mode,
  user,
  orders,
  refundRequests,
  settings,
  initialOrderId = '',
  onSwitchMode,
  onBackHome,
  onOpenMyOrders,
  onSignIn,
}) => {
  const failedOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'service_failed' && o.orderCategory !== 'wallet'
      ),
    [orders]
  );

  const requestedOrderMap = useMemo(() => {
    const map = new Map<string, RefundRequestRecord>();
    refundRequests.forEach((r) => map.set(r.orderId, r));
    return map;
  }, [refundRequests]);

  const unsubmittedFailedOrders = useMemo(
    () => failedOrders.filter((o) => !requestedOrderMap.has(o.id)),
    [failedOrders, requestedOrderMap]
  );

  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [refundTarget, setRefundTarget] = useState<RefundTarget>('bkash');
  const [accountDetails, setAccountDetails] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (initialOrderId) {
      setSelectedOrderId(initialOrderId);
    } else if (
      unsubmittedFailedOrders.length > 0 &&
      !selectedOrderId
    ) {
      setSelectedOrderId(unsubmittedFailedOrders[0].id);
    }
  }, [initialOrderId, unsubmittedFailedOrders, selectedOrderId]);

  const matchedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const existingRequestForSelected = selectedOrderId
    ? requestedOrderMap.get(selectedOrderId) || null
    : null;

  const canSubmitForSelected = Boolean(
    matchedOrder &&
      matchedOrder.status === 'service_failed' &&
      matchedOrder.orderCategory !== 'wallet' &&
      !existingRequestForSelected
  );

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedOrder) return;
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await submitRefundApplication({
        order: matchedOrder,
        refundTarget,
        accountDetails:
          refundTarget === 'wallet'
            ? 'Academy Wallet Balance Credit'
            : accountDetails,
        reason,
      });
      setAccountDetails('');
      setReason('');
      setSuccessMsg(
        `অর্ডার #${matchedOrder.id.slice(0, 8).toUpperCase()}-এর রিফান্ড আবেদন সফলভাবে জমা হয়েছে। আপনার টাকা সম্পূর্ণ নিরাপদ — আল আমিন হার্ডওয়্যার একাডেমি ১৫+ বছরের মোবাইল সার্ভিসিং ও ৮ বছরের অনলাইন সেবার অভিজ্ঞতায় বিশ্বস্ততার সাথে কাজ করে আসছে। bKash Personal ডেইলি লিমিটের কারণে সর্বোচ্চ ২৪ ঘণ্টার মধ্যেই আপনার রিফান্ড পেয়ে যাবেন।`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit refund application.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-12 space-y-8">
      {/* Top Back & Policy Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Academy</span>
          </button>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold">
            Academy Legal & Service Guarantee
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {mode === 'refund'
              ? 'Refund Policy & Service Failure Application'
              : 'Terms & Conditions'}
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSwitchMode('refund')}
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              mode === 'refund'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <RefreshCcw className="w-4 h-4" />
            <span>Refund Policy</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('terms')}
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              mode === 'terms'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Terms & Conditions</span>
          </button>
        </div>
      </div>

      {mode === 'terms' ? (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="p-5 sm:p-8 space-y-2">
            <p className="text-xs font-mono uppercase text-blue-700 font-semibold">
              01 · Wallet Deposit, Seat Booking Fee & Mandatory Service Spend Policy
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              ওয়ালেট ডিপোজিট টাকা অবশ্যই সার্ভিসের মাধ্যমে খরচ করতে হবে
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Al Amin Hardware Academy ওয়ালেটে জমাকৃত যেকোনো টাকা শুধুমাত্র
              আমাদের ডিজিটাল, লাইভ ট্রেনিং ও রিমোট সার্ভিসের (যেমন{' '}
              <strong>PDF Hardware Book</strong>,{' '}
              <strong>Online Video Courses</strong>,{' '}
              <strong>
                1-Month Live Shop Training Seat Booking (৳2,000 advance of
                ৳20,000 total fee)
              </strong>
              , এবং <strong>Android / iPhone Remote Servicing</strong>) পেমেন্ট
              করার জন্যই ব্যবহার করা যাবে। ১ মাসের লাইভ প্র্যাকটিক্যাল
              ট্রেনিংয়ের মোট কোর্স ফি ৳২০,০০০—এর মধ্যে ৳২,০০০ সিট বুকিং ফি
              হিসেবে বাদ দিয়ে বাকি ৳১৮,০০০ দোকানে পরিশোধ করতে হবে। ওয়ালেটে
              ডিপোজিট করা অব্যবহৃত ব্যালেন্স ক্যাশ আউট, ট্রান্সফার বা
              সাধারণভাবে ফেরত (Refund) নেওয়া যাবে না।
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-2">
            <p className="text-xs font-mono uppercase text-blue-700 font-semibold">
              02 · Single-User License & Content Protection
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              বইয়ের টোকেন ও ভিডিও কোর্স শেয়ারিং নিষিদ্ধ
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              প্রতিটি Access Token এবং Course Enrollment শুধুমাত্র একজন বৈধ
              গ্রাহকের ব্যক্তিগত ওয়ার্কশপ ও শেখার উদ্দেশ্যে প্রদান করা হয়।
              অ্যাকাউন্ট, অ্যাক্সেস টোকেন বা ভিডিও লেসন অনলাইনে কপি, ডাউনলোড,
              বিক্রি বা পাবলিকলি শেয়ার করলে কোনো রিফান্ড ছাড়াই টোকেন স্থায়ীভাবে
              Revoke করা হবে।
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-2">
            <p className="text-xs font-mono uppercase text-blue-700 font-semibold">
              03 · Remote Servicing Requirements
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              Android ও iPhone রিমোট সার্ভিসিংয়ের শর্তাবলি
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              রিমোট সাপোর্টের জন্য গ্রাহকের কাছে সচল Windows PC/Laptop, ভালো মানের
              USB ডাটা কেবল, স্থিতিশীল ইন্টারনেট এবং AnyDesk / TeamViewer ইনস্টল
              থাকতে হবে। ডিভাইসের প্রি-এক্সিস্টিং হার্ডওয়্যার ত্রুটি (যেমন নষ্ট
              eMMC/UFS বা Baseband IC) সফটওয়্যার/রিমোট সার্ভিসের আওতায় পড়বে না।
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-2">
            <p className="text-xs font-mono uppercase text-blue-700 font-semibold">
              04 · Payment Verification & Fair Use
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              সঠিক TrxID ও অ্যাকাউন্ট নিরাপত্তা
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              bKash, Nagad, Rocket বা Bank-এ টাকা পাঠানোর পর সঠিক Transaction ID
              (TrxID) সাবমিট করতে হবে। ভুয়া বা অসঙ্গত TrxID দিয়ে একাধিকবার
              রিকোয়েস্ট পাঠালে অর্ডার বাতিল (Rejected) হবে এবং অ্যাকাউন্ট সীমিত করা
              হতে পারে।
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-2">
            <p className="text-xs font-mono uppercase text-blue-700 font-semibold">
              05 · Verified Seat Confirmation ID, Admit Pass & Support Chat
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              সিট কনফার্মেশন আইডি (Admit Pass) ও লাইভ চ্যাট নীতিমালা
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              ১ মাসের লাইভ শপ প্র্যাকটিক্যাল ট্রেনিংয়ের (মোট ফি ৳২০,০০০)
              অগ্রিম ৳২,০০০ বুকিং ফি যাচাই ও অনুমোদিত হলে শিক্ষার্থীকে একটি
              ইউনিক <strong>Seat Confirmation ID (SEAT-XXXX-XXXX)</strong> ও
              ডাউনলোডযোগ্য অফিশিয়াল Admit Pass প্রদান করা হবে এবং বাকি
              ৳১৮,০০০ দোকানে পরিশোধযোগ্য থাকবে। এই Seat ID একান্তই নির্ধারিত
              শিক্ষার্থীর জন্য প্রযোজ্য (Non-transferable); ক্লাস শুরুর দিন
              দোকানে প্রবেশের সময় এই Seat Confirmation ID এবং মূল NID/ফটো আইডি
              সাথে আনতে হবে। এছাড়া ওয়েবসাইটের রিয়েল-টাইম{' '}
              <strong>Live Chat</strong> সাপোর্ট শুধুমাত্র একাডেমির কোর্স,
              সিট বুকিং, বই ও সার্ভিস সংক্রান্ত বৈধ প্রশ্ন ও সহায়তার জন্য
              ব্যবহার করতে হবে; স্প্যাম বা অশালীন বার্তা পাঠালে চ্যাট ও
              অ্যাকাউন্ট সুবিধা সীমিত করা হবে।
            </p>
          </div>

          <div className="p-5 sm:p-8 bg-amber-50/70 space-y-2">
            <p className="text-xs font-mono uppercase text-amber-800 font-semibold">
              06 · Ownership Verification &amp; Anti-Illegal Activity Policy (Lock Remove Warning)
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              বৈধ মালিকানা ছাড়া কোনো লক রিমুভ ও অবৈধ IMEI কাজ সম্পূর্ণ নিষিদ্ধ
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Al Amin Hardware Academy-তে প্রদত্ত সকল রিমোট সার্ভিস (FRP Lock,
              Screen Lock, Mi Account, Samsung KG/Knox Guard, MDM ও iPhone
              iCloud/Passcode Support) এবং সফটওয়্যার অ্যাক্টিভেশন কেবল{' '}
              <strong>বৈধ মালিকানা প্রমাণের</strong> (ডিভাইস কেনার মূল ক্যাশ
              মেমো / ইনভয়েস এবং মালিকের NID যাচাই) ভিত্তিতেই সম্পাদন করা হয়।
              চোরাই ফোন, হারানো ডিভাইস আনলক কিংবা কোনো প্রকার{' '}
              <strong>অবৈধ IMEI টেম্পারিং/ক্লোনিং (Illegal IMEI Modification)</strong>{' '}
              আমাদের প্ল্যাটফর্মে কঠোরভাবে নিষিদ্ধ। আইন-শৃঙ্খলা বাহিনীর প্রয়োজনে
              অবৈধ কর্মকাণ্ডে জড়িত ইউজারের অর্ডার লগ সরবরাহ এবং অ্যাকাউন্ট
              স্থায়ীভাবে বাতিল করার পূর্ণ অধিকার একাডেমি সংরক্ষণ করে।
            </p>
          </div>

          <div className="p-5 sm:p-8 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-slate-600 space-y-1.5">
              <strong className="text-slate-900 block text-sm">
                Need Policy Clarification or Support?
              </strong>
              {(() => {
                const contact = formatSupportContact(
                  settings.whatsappNumber,
                  'আসসালামু আলাইকুম স্যার, একাডেমির নীতিমালা ও সাপোর্ট সম্পর্কে জানতে চাচ্ছি।'
                );
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={contact.telHref}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 font-mono font-semibold rounded"
                    >
                      <Phone className="w-3 h-3 text-blue-700" />
                      <span>Call: {contact.displayNumber}</span>
                    </a>
                    <a
                      href={contact.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-semibold rounded"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp: {contact.displayNumber}</span>
                    </a>
                  </div>
                );
              })()}
            </div>
            <button
              type="button"
              onClick={() => onSwitchMode('refund')}
              className="min-h-[42px] px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
            >
              Read Refund Policy & Application
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Core Refund Policy Rules */}
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="p-5 sm:p-8 bg-amber-50/60 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-base sm:text-lg">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
                <h2>
                  মূল নীতিমালা: টাকা সার্ভিসের মাধ্যমে খরচ করতে হবে — সাধারণ রিফান্ড প্রযোজ্য নয়
                </h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                আমাদের ওয়ালেটে ডিপোজিট করা ব্যালেন্স বা যেকোনো সার্ভিসের জন্য
                পরিশোধিত টাকা অবশ্যই একাডেমির{' '}
                <strong>
                  PDF Repair Book, Video Courses অথবা Remote Servicing
                </strong>
                -এর মাধ্যমেই খরচ করতে হবে। গ্রাহকের ব্যক্তিগত মত পরিবর্তনের
                কারণে জমাকৃত টাকা ক্যাশ আউট বা সাধারণ রিফান্ড হিসেবে ফেরত দেওয়া
                হয় না।
              </p>
            </div>

            <div className="p-5 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase text-rose-700 font-semibold">
                  Non-Refundable Cases
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  কখন রিফান্ড পাওয়া যাবে না?
                </h3>
                <ul className="text-xs sm:text-sm text-slate-600 space-y-1.5 list-disc pl-4">
                  <li>
                    Wallet-এ ডিপোজিট করা টাকা সার্ভিসে খরচ না করে সরাসরি ক্যাশ
                    ফেরত চাইলে।
                  </li>
                  <li>
                    PDF Book-এর Access Token বা Video Course আনলক ও চালু হয়ে গেলে।
                  </li>
                  <li>
                    রিমোট সার্ভিসিং সফলভাবে সম্পন্ন (Completed) হয়ে গেলে।
                  </li>
                  <li>
                    লাইভ ট্রেনিংয়ের সিট কনফার্ম হওয়ার পর শিক্ষার্থী নিজে ক্লাসে
                    যোগ না দিলে ৳২,০০০ সিট বুকিং ফি সাধারণ রিফান্ডযোগ্য নয়।
                  </li>
                  <li>
                    ভুল বা অসম্পূর্ণ Transaction ID-এর কারণে পেমেন্ট Rejected হলে।
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-mono uppercase text-emerald-700 font-semibold">
                  Service Failure Guarantee
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  কখন Refund Application Link দেওয়া হবে?
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  আপনি পেমেন্ট করার পর (Wallet বা bKash/Nagad-এর মাধ্যমে) যদি
                  আমাদের টিম নির্ধারিত <strong>সার্ভিসটি দিতে ব্যর্থ হয়</strong>{' '}
                  (যেমন রিমোট আনলক/বাইপাস সম্ভব না হলে বা টেকনিক্যাল কারণে অর্ডার{' '}
                  <strong>Service Failed</strong> হিসেবে চিহ্নিত হলে), তখন আপনাকে
                  সরাসরি <strong>Refund Application Link</strong> দেওয়া হবে।
                  এছাড়া লাইভ ট্রেনিংয়ের ব্যাচের ৬টি সিট পূর্ণ হয়ে গেলে বুকিং ফি
                  ৳২,০০০ আপনার Academy Wallet-এ ফেরত দেওয়া হবে।
                </p>
              </div>
            </div>

            <div className="p-5 sm:px-8 sm:py-5 bg-blue-50/70 flex items-start gap-3">
              <Clock className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
              <div className="space-y-1.5 text-xs sm:text-sm text-slate-800 leading-relaxed">
                <p className="font-bold text-[#0B1F4D]">
                  আপনার টাকা সম্পূর্ণ নিরাপদ · রিফান্ড সময়সীমা সর্বোচ্চ ২৪ ঘণ্টা
                </p>
                <p className="text-slate-700">
                  <strong>আল আমিন হার্ডওয়্যার একাডেমি</strong> দীর্ঘ{' '}
                  <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
                  <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতা নিয়ে সততা ও
                  বিশ্বস্ততার সাথে কাজ করে আসছে—তাই আপনার ডিপোজিট করা প্রতিটি টাকা{' '}
                  <strong>সম্পূর্ণ নিরাপদ</strong> এবং সার্ভিস দিতে ব্যর্থ হলে
                  আপনি তা অবশ্যই ফেরত পাবেন। তবে{' '}
                  <strong>bKash Personal</strong> অ্যাকাউন্টে দৈনিক লেনদেনের (Daily
                  Limit) সীমা থাকায় কোনো দিন লিমিট পূর্ণ হয়ে গেলে পরবর্তী লিমিট
                  রিসেটের পর টাকা পাঠানো হয়। তাই রিফান্ড আবেদনের পর সর্বোচ্চ{' '}
                  <strong>২৪ ঘণ্টা পর্যন্ত</strong> সময় লাগতে পারে—অনুগ্রহ করে
                  নিশ্চিন্তে অপেক্ষা করুন।
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Refund Application Portal */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 sm:px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-blue-700 font-semibold">
                  Service Failure Refund Application
                </p>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Submit a Service Failure Refund Request
                </h2>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={onOpenMyOrders}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Check My Orders
                </button>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {!user || !user.emailVerified ? (
                <div className="text-center py-6 space-y-4">
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    আপনার যে অর্ডারটি <strong>Service Failed</strong> হয়েছে তার
                    রিফান্ড আবেদন জমা দিতে বা স্ট্যাটাস দেখতে ভেরিফাইড Gmail দিয়ে সাইন ইন
                    করুন।
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{user ? 'Verify / Link Gmail' : 'Sign in with Gmail'}</span>
                  </button>
                </div>
              ) : (
                <>
                  {successMsg && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md px-4 py-3 text-sm flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  {errorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-md px-4 py-3 text-sm">
                      {errorMsg}
                    </div>
                  )}

                  {/* Select Failed Order (if URL param or failed orders exist) */}
                  {failedOrders.length > 0 && (
                    <div>
                      <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                        Eligible Service-Failed Orders ({failedOrders.length})
                      </label>
                      <select
                        value={selectedOrderId}
                        onChange={(e) => setSelectedOrderId(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md bg-white"
                      >
                        {failedOrders.map((o) => (
                          <option key={o.id} value={o.id}>
                            #{o.id.slice(0, 8).toUpperCase()} · {o.itemTitle} (৳
                            {o.amountBdt})
                            {requestedOrderMap.has(o.id)
                              ? ' — Application Submitted'
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedOrderId && !matchedOrder && (
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-xs sm:text-sm text-slate-700">
                      Order reference{' '}
                      <code className="font-mono font-bold">
                        #{selectedOrderId.slice(0, 10).toUpperCase()}
                      </code>{' '}
                      আপনার বর্তমান অ্যাকাউন্টের অর্ডার লিস্টে পাওয়া যায়নি। যে
                      Google অ্যাকাউন্ট দিয়ে অর্ডার করেছিলেন সেই অ্যাকাউন্ট দিয়ে সাইন
                      ইন আছেন কি না যাচাই করুন।
                    </div>
                  )}

                  {matchedOrder &&
                    matchedOrder.status !== 'service_failed' && (
                      <div className="bg-amber-50 border border-amber-200 rounded-md p-4 text-xs sm:text-sm text-amber-900">
                        অর্ডার{' '}
                        <strong className="font-mono">
                          #{matchedOrder.id.slice(0, 8).toUpperCase()}
                        </strong>{' '}
                        বর্তমানে{' '}
                        <strong className="uppercase">
                          {matchedOrder.status.replace('_', ' ')}
                        </strong>{' '}
                        অবস্থায় আছে। কেবলমাত্র অ্যাডমিন কোনো সার্ভিস{' '}
                        <strong>Service Failed</strong> হিসেবে চিহ্নিত করলেই
                        রিফান্ড আবেদন করা যাবে।
                      </div>
                    )}

                  {existingRequestForSelected && (
                    <div className="bg-blue-50 border border-blue-200 rounded-md p-4 text-xs sm:text-sm text-slate-800 space-y-1">
                      <p className="font-semibold text-blue-900">
                        Refund Application Already Submitted for #
                        {existingRequestForSelected.orderId
                          .slice(0, 8)
                          .toUpperCase()}
                      </p>
                      <p>
                        Status:{' '}
                        <strong className="uppercase font-mono">
                          {existingRequestForSelected.status}
                        </strong>{' '}
                        · Amount: ৳{existingRequestForSelected.amountBdt} via{' '}
                        {existingRequestForSelected.refundTarget.toUpperCase()}
                      </p>
                      {existingRequestForSelected.adminNote && (
                        <p className="text-slate-700">
                          <strong>Admin Note:</strong>{' '}
                          {existingRequestForSelected.adminNote}
                        </p>
                      )}
                      {existingRequestForSelected.status === 'pending' && (
                        <p className="text-xs text-blue-900 pt-1 leading-relaxed">
                          নিশ্চিন্ত থাকুন—আল আমিন হার্ডওয়্যার একাডেমি ১৫+ বছরের
                          মোবাইল সার্ভিসিং ও ৮ বছরের অনলাইন সেবার অভিজ্ঞতায়
                          বিশ্বস্ততার সাথে সেবা দিয়ে আসছে, আপনার টাকা সম্পূর্ণ
                          নিরাপদ। bKash Personal ডেইলি লিমিটের কারণে সর্বোচ্চ{' '}
                          <strong>২৪ ঘণ্টার</strong> মধ্যেই আপনি আপনার রিফান্ড পেয়ে
                          যাবেন।
                        </p>
                      )}
                    </div>
                  )}

                  {canSubmitForSelected && matchedOrder && (
                    <form
                      onSubmit={handleSubmitRefund}
                      className="space-y-4 bg-slate-50 border border-slate-200 rounded-md p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 text-xs">
                        <div>
                          <span className="font-mono text-slate-500 block">
                            FAILED ORDER REFERENCE
                          </span>
                          <strong className="text-sm text-slate-900">
                            {matchedOrder.itemTitle} (#
                            {matchedOrder.id.slice(0, 8).toUpperCase()})
                          </strong>
                        </div>
                        <span className="font-mono font-extrabold text-base text-[#0B1F4D] tabular-nums">
                          Refund Amount: ৳{matchedOrder.amountBdt}
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                          1. Choose Preferred Refund Destination
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {REFUND_TARGETS.map((t) => {
                            const active = refundTarget === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setRefundTarget(t.id)}
                                className={`min-h-[48px] p-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                                    : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <span className="block text-xs font-bold">
                                  {t.label}
                                </span>
                                <span
                                  className={`block text-[10px] ${
                                    active ? 'text-blue-200' : 'text-slate-500'
                                  }`}
                                >
                                  {t.sub}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {refundTarget !== 'wallet' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Your {refundTarget.toUpperCase()} Number / Bank
                            Account Details *
                          </label>
                          <input
                            type="text"
                            required
                            minLength={4}
                            maxLength={160}
                            value={accountDetails}
                            onChange={(e) => setAccountDetails(e.target.value)}
                            placeholder={
                              refundTarget === 'bank'
                                ? 'Bank Name, Account Name & Account Number'
                                : `Personal ${refundTarget.toUpperCase()} Number (e.g. 01XXXXXXXXX)`
                            }
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Issue / Failure Details *
                        </label>
                        <textarea
                          rows={3}
                          required
                          minLength={5}
                          maxLength={400}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="সার্ভিসটি কেন সম্পন্ন হয়নি বা ডিভাইসের কী সমস্যা হয়েছিল সংক্ষেপে লিখুন..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                        />
                      </div>

                      <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <p>
                          <strong>নিশ্চিন্ত থাকুন, আপনার টাকা নিরাপদ:</strong> আল
                          আমিন হার্ডওয়্যার একাডেমি{' '}
                          <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
                          <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতায় বিশ্বস্ততার
                          সাথে সেবা দিয়ে আসছে। সার্ভিস ব্যর্থ হলে আপনার টাকা অবশ্যই
                          ফেরত পাবেন—bKash Personal অ্যাকাউন্টের দৈনিক লিমিটের
                          কারণে আবেদনের পর{' '}
                          <strong>সর্বোচ্চ ২৪ ঘণ্টা পর্যন্ত</strong> সময় লাগতে পারে।
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        {submitting && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        <span>
                          Submit Refund Application (৳{matchedOrder.amountBdt})
                        </span>
                      </button>
                    </form>
                  )}

                  {failedOrders.length === 0 && !selectedOrderId && (
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-5 text-xs sm:text-sm text-slate-600 flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-slate-900 mb-0.5">
                          No Failed Service Orders on This Account
                        </p>
                        <p>
                          আপনার অ্যাকাউন্টে বর্তমানে কোনো{' '}
                          <strong>Service Failed</strong> অর্ডার নেই। যদি কোনো
                          সার্ভিস দিতে একাডেমি ব্যর্থ হয়, তবে{' '}
                          <strong>My Orders</strong> পেজে সরাসরি{' '}
                          <strong>Refund Application Link</strong> চালু হয়ে যাবে।
                        </p>
                      </div>
                    </div>
                  )}

                  {/* User's Refund Application History */}
                  {refundRequests.length > 0 && (
                    <div className="pt-2 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        Your Submitted Refund Applications (
                        {refundRequests.length})
                      </h3>
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                        {refundRequests.map((req) => (
                          <div
                            key={req.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1 min-w-0">
                              <p className="font-semibold text-slate-900">
                                {req.itemTitle}{' '}
                                <span className="font-mono text-slate-500">
                                  (#{req.orderId.slice(0, 8).toUpperCase()})
                                </span>
                              </p>
                              <p className="text-slate-600">
                                Target:{' '}
                                <strong className="uppercase">
                                  {req.refundTarget}
                                </strong>{' '}
                                · {req.accountDetails}
                              </p>
                              {req.adminNote && (
                                <p className="text-slate-700">
                                  <strong>Admin Note:</strong> {req.adminNote}
                                </p>
                              )}
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                              <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                                ৳{req.amountBdt}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-mono uppercase font-semibold ${
                                  req.status === 'approved'
                                    ? 'text-emerald-700'
                                    : req.status === 'rejected'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {req.status === 'approved' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : req.status === 'rejected' ? (
                                  <XCircle className="w-3.5 h-3.5" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5" />
                                )}
                                {req.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
