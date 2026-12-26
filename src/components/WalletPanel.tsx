import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  CreditCard,
  Gift,
  Loader2,
  LogIn,
  MessageCircle,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  applyManualReferrerInput,
  clearStoredReferrerUid,
  getStoredReferrerUid,
  submitWalletDepositOrder,
} from '../services/storeService';
import {
  formatSupportContact,
  getMfsChannelMeta,
  getPaymentMethodMode,
  type MfsChannelMode,
  type OrderRecord,
  type PaymentMethod,
  type StoreSettings,
  type WalletRecord,
} from '../types/bookStore';
import {
  PaymentChannelGuide,
  TrxIdPasteInput,
} from './PaymentChannelGuide';
import {
  getPaymentMethodAccentClasses,
  PaymentMethodLogo,
} from './PaymentMethodLogo';

interface WalletPanelProps {
  user: User | null;
  wallet: WalletRecord | null;
  orders: OrderRecord[];
  settings: StoreSettings;
  onSignIn: () => Promise<void>;
  onNavigateServices: (target: 'storefront' | 'shop' | 'courses' | 'remote') => void;
  onOpenPolicy?: (mode: 'terms' | 'refund') => void;
  embedded?: boolean;
}

const DEPOSIT_METHODS: Array<{
  id: Exclude<PaymentMethod, 'wallet'>;
  label: string;
}> = [
  { id: 'bkash', label: 'bKash' },
  { id: 'nagad', label: 'Nagad' },
  { id: 'rocket', label: 'Rocket' },
  { id: 'bank', label: 'Bank' },
];

const QUICK_AMOUNTS = [500, 1000, 2000, 5000];

export const WalletPanel: React.FC<WalletPanelProps> = ({
  user,
  wallet,
  orders,
  settings,
  onSignIn,
  onNavigateServices,
  onOpenPolicy,
  embedded = false,
}) => {
  const [depositAmount, setDepositAmount] = useState('1000');
  const [paymentMethod, setPaymentMethod] =
    useState<Exclude<PaymentMethod, 'wallet'>>('bkash');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');

  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [copiedReferral, setCopiedReferral] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [friendRefInput, setFriendRefInput] = useState('');
  const [savedReferrerUid, setSavedReferrerUid] = useState(() =>
    getStoredReferrerUid(user?.uid)
  );
  const [friendRefMsg, setFriendRefMsg] = useState('');
  const [friendRefErr, setFriendRefErr] = useState('');
  const [balanceChannelFilter, setBalanceChannelFilter] = useState<
    'all' | 'payment' | 'send_money'
  >('all');
  const [trxCheckInput, setTrxCheckInput] = useState('');
  const [trxPasteHint, setTrxPasteHint] = useState('');
  const [lastSubmittedDeposit, setLastSubmittedDeposit] = useState<{
    orderId: string;
    amountBdt: number;
    methodLabel: string;
    actionLabel: string;
    trxId: string;
  } | null>(null);

  useEffect(() => {
    setSavedReferrerUid(getStoredReferrerUid(user?.uid));
  }, [user?.uid]);

  useEffect(() => {
    if (!depositModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDepositModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [depositModalOpen]);

  const referralLink =
    typeof window !== 'undefined' && user
      ? `${window.location.origin}/?ref=${user.uid}`
      : '';
  const referralReward = settings.referralBonusBdt ?? 50;

  const handleCopyReferral = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopiedReferral(true);
      setTimeout(() => setCopiedReferral(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  useEffect(() => {
    if (user?.displayName && !buyerName) {
      setBuyerName(user.displayName);
    }
  }, [user, buyerName]);

  const walletHistory = useMemo(
    () =>
      orders.filter(
        (o) => o.orderCategory === 'wallet' || o.paymentMethod === 'wallet'
      ),
    [orders]
  );

  const getOrderRawMode = (order: OrderRecord): MfsChannelMode => {
    if (order.paymentMethod === 'wallet' || order.paymentMethod === 'bank') {
      return 'payment';
    }
    if (order.paymentMode) {
      return order.paymentMode;
    }
    return getPaymentMethodMode(settings, order.paymentMethod);
  };

  const classifyOrderChannel = (
    order: OrderRecord
  ): 'payment' | 'send_money' => {
    return getOrderRawMode(order) === 'payment' ? 'payment' : 'send_money';
  };

  const balanceStats = useMemo(() => {
    let paymentApproved = 0;
    let paymentPending = 0;
    let sendMoneyApproved = 0;
    let sendMoneyPending = 0;
    for (const o of orders) {
      if (o.orderCategory !== 'wallet') continue;
      const ch = classifyOrderChannel(o);
      if (o.status === 'approved' || o.status === 'completed') {
        if (ch === 'payment') paymentApproved += o.amountBdt;
        else sendMoneyApproved += o.amountBdt;
      } else if (o.status === 'pending' || o.status === 'in_progress') {
        if (ch === 'payment') paymentPending += o.amountBdt;
        else sendMoneyPending += o.amountBdt;
      }
    }
    return {
      paymentApproved,
      paymentPending,
      sendMoneyApproved,
      sendMoneyPending,
      totalPending: paymentPending + sendMoneyPending,
    };
  }, [orders, settings.bkashMode, settings.nagadMode, settings.rocketMode]);

  const filteredWalletHistory = useMemo(() => {
    const query = trxCheckInput.trim().toLowerCase();
    return walletHistory.filter((item) => {
      if (
        balanceChannelFilter !== 'all' &&
        classifyOrderChannel(item) !== balanceChannelFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        item.transactionId.toLowerCase().includes(query) ||
        item.senderNumber.toLowerCase().includes(query) ||
        item.paymentMethod.toLowerCase().includes(query)
      );
    });
  }, [
    walletHistory,
    balanceChannelFilter,
    trxCheckInput,
    settings.bkashMode,
    settings.nagadMode,
    settings.rocketMode,
  ]);

  const matchedTrxOrder = useMemo(() => {
    const query = trxCheckInput.trim().toLowerCase();
    if (!query) return null;
    return (
      orders.find(
        (o) =>
          o.transactionId.toLowerCase() === query ||
          o.transactionId.toLowerCase().includes(query)
      ) ?? null
    );
  }, [orders, trxCheckInput]);

  const getAccountNumber = (): string => {
    switch (paymentMethod) {
      case 'bkash':
        return settings.bkashNumber || 'Not configured yet';
      case 'nagad':
        return settings.nagadNumber || 'Not configured yet';
      case 'rocket':
        return settings.rocketNumber || 'Not configured yet';
      case 'bank':
        return settings.bankDetails || 'Not configured yet';
    }
  };

  const activeMfsMeta = getMfsChannelMeta(
    paymentMethod,
    getPaymentMethodMode(settings, paymentMethod)
  );

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!user || !user.emailVerified) {
      await onSignIn();
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    submittingRef.current = true;
    setSubmitting(true);
    const amount = depositAmount.trim() === '' ? 0 : Number(depositAmount);
    if (!Number.isFinite(amount) || amount < 50 || amount > 100000) {
      submittingRef.current = false;
      setSubmitting(false);
      setErrorMsg('ডিপোজিট পরিমাণ অবশ্যই ৳50 থেকে ৳100,000 এর মধ্যে হতে হবে।');
      return;
    }
    try {
      const modeForOrder: MfsChannelMode =
        paymentMethod === 'bank'
          ? 'payment'
          : getPaymentMethodMode(settings, paymentMethod);
      const cleanTrx = transactionId.trim().toUpperCase();
      const orderId = await submitWalletDepositOrder({
        buyerUid: user.uid,
        buyerName,
        buyerEmail: user.email || '',
        buyerPhone,
        paymentMethod,
        paymentMode: modeForOrder,
        senderNumber,
        transactionId: cleanTrx,
        amountBdt: amount,
      });
      setLastSubmittedDeposit({
        orderId,
        amountBdt: amount,
        methodLabel: paymentMethod.toUpperCase(),
        actionLabel: activeMfsMeta.shortAction,
        trxId: cleanTrx,
      });
      setTransactionId('');
      setSenderNumber('');
      setSuccessMsg(
        `৳${amount} ডিপোজিট রিকোয়েস্ট জমা হয়েছে। অ্যাডমিন Approve করলেই ব্যালেন্স অটোমেটিক আপনার ওয়ালেটে যোগ হয়ে যাবে।`
      );
      setDepositModalOpen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit deposit request.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!user || !user.emailVerified) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10">
          <Wallet className="w-10 h-10 text-[#0B1F4D] mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            {user ? 'Verify Your Gmail to Open Wallet' : 'Sign In to Open Your Academy Wallet'}
          </h1>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            আগে ওয়ালেটে ডিপোজিট করুন—অ্যাডমিন অনুমোদন দিলেই ব্যালেন্স অটো যোগ
            হবে এবং সেই ব্যালেন্স দিয়ে বই, ভিডিও কোর্স ও রিমোট সার্ভিস নিতে
            পারবেন।
          </p>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Gmail / OTP</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className={
        embedded
          ? 'space-y-8'
          : 'max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-8'
      }
    >
      {/* Header & Live Balance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#0B1F4D] text-white rounded-lg p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold mb-2">
                  Account Wallet Balance
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight">
                  ৳{(wallet?.balanceBdt ?? 0).toLocaleString()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setDepositModalOpen(true);
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#0B1F4D] hover:bg-blue-50 text-xs sm:text-sm font-bold rounded-md transition-colors cursor-pointer shrink-0"
              >
                <CreditCard className="w-4 h-4" />
                <span>Add Balance / Deposit</span>
              </button>
            </div>
            <p className="text-sm text-blue-100 mt-2 max-w-lg">
              এই ব্যালেন্স দিয়ে আপনি Repair Book, Online Video Courses এবং Android /
              iPhone Remote Bypass সার্ভিস সরাসরি অর্ডার করতে পারবেন।
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-blue-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <span className="text-blue-200 block font-mono uppercase text-[10px]">
                Total Spent
              </span>
              <span className="font-mono font-bold text-base tabular-nums">
                ৳{(wallet?.totalSpentBdt ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigateServices('storefront')}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-medium rounded transition-colors cursor-pointer"
              >
                Buy Book
              </button>
              <button
                type="button"
                onClick={() => onNavigateServices('shop')}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-medium rounded transition-colors cursor-pointer"
              >
                Software & Tools
              </button>
              <button
                type="button"
                onClick={() => onNavigateServices('courses')}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-medium rounded transition-colors cursor-pointer"
              >
                Video Courses
              </button>
              <button
                type="button"
                onClick={() => onNavigateServices('remote')}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-medium rounded transition-colors cursor-pointer"
              >
                Remote Service
              </button>
            </div>
          </div>
        </div>

        {/* Deposit-First Auto Credit Workflow */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.12em] text-blue-700 font-semibold mb-1.5">
              Deposit & Auto Credit
            </p>
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              কীভাবে ব্যালেন্স যোগ হবে?
            </h3>
            <ol className="space-y-2.5 text-xs sm:text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-blue-700">01.</span>
                <span>
                  নিচের ফর্ম থেকে bKash, Nagad, Rocket বা Bank-এ টাকা পাঠিয়ে
                  TrxID সাবমিট করুন।
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-blue-700">02.</span>
                <span>
                  অ্যাডমিন পেমেন্ট যাচাই করে Approve করলেই ব্যালেন্স অটোমেটিক
                  আপনার অ্যাকাউন্টে যোগ হবে।
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-blue-700">03.</span>
                <span>
                  এরপর কোনো অপেক্ষা ছাড়াই বই, কোর্স বা রিমোট সার্ভিস ইনস্ট্যান্ট
                  নিতে পারবেন।
                </span>
              </li>
            </ol>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Verified deposits credit automatically on approval</span>
          </div>
        </div>
      </div>

      {/* Refer Friends & Earn Wallet Bonus */}
      {referralReward > 0 && referralLink && (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-mono uppercase font-bold text-emerald-800">
                <Gift className="w-4 h-4" />
                <span>Refer Technicians &amp; Earn ৳{referralReward} Wallet Bonus</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                আপনার ইনভাইট লিংক থেকে কেউ জয়েন করে বই, কোর্স, কম্বো প্যাক, সফটওয়্যার বা রিমোট সার্ভিস অর্ডার করলেই অ্যাডমিন অনুমোদনের পর আপনার ওয়ালেটে{' '}
                <strong>৳{referralReward}</strong> বোনাস যোগ হবে!
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono text-emerald-900">
                <span>
                  Referrals: <strong>{wallet?.referralCount ?? 0}</strong>
                </span>
                <span>
                  Bonus Earned:{' '}
                  <strong>৳{(wallet?.referralBonusBdt ?? 0).toLocaleString()}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 md:w-[380px]">
              <input
                type="text"
                readOnly
                value={referralLink}
                aria-label="Your referral invite URL"
                className="flex-1 min-w-0 px-3 py-2 bg-white border border-emerald-300 rounded-md font-mono text-xs text-slate-700"
              />
              <button
                type="button"
                onClick={() => void handleCopyReferral()}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#062E2B] hover:bg-[#0A4742] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
              >
                {copiedReferral ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied Link</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Optional: Enter Friend's Referral Link or Code */}
          <div className="pt-3.5 border-t border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-700">
              <strong className="text-emerald-950">
                কারো রেফারেল লিংক বা কোড থাকলে এখানে বসান:
              </strong>
              {savedReferrerUid ? (
                <span className="ml-2 font-mono text-emerald-800">
                  Active Referrer ({savedReferrerUid.slice(0, 8)}…)
                </span>
              ) : (
                <span className="ml-1.5 text-slate-600">
                  (অর্ডারের আগে একবার যুক্ত করলেই হবে)
                </span>
              )}
              {friendRefMsg && (
                <p className="text-emerald-800 font-medium mt-1">{friendRefMsg}</p>
              )}
              {friendRefErr && (
                <p className="text-rose-700 font-medium mt-1">{friendRefErr}</p>
              )}
            </div>

            {savedReferrerUid ? (
              <button
                type="button"
                onClick={() => {
                  clearStoredReferrerUid();
                  setSavedReferrerUid('');
                  setFriendRefMsg('');
                  setFriendRefErr('');
                }}
                className="self-start sm:self-auto px-3 py-1.5 bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-md cursor-pointer shrink-0"
              >
                Clear Referral
              </button>
            ) : (
              <div className="flex gap-2 shrink-0 sm:w-[340px]">
                <input
                  type="text"
                  value={friendRefInput}
                  onChange={(e) => setFriendRefInput(e.target.value)}
                  placeholder="Paste ?ref= link or friend code"
                  aria-label="Friend referral link or code"
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-white border border-emerald-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFriendRefErr('');
                    setFriendRefMsg('');
                    const res = applyManualReferrerInput(
                      friendRefInput,
                      user?.uid
                    );
                    if (!res.ok || !res.uid) {
                      setFriendRefErr(res.reason || 'Invalid referral code.');
                    } else {
                      setSavedReferrerUid(res.uid);
                      setFriendRefInput('');
                      setFriendRefMsg(
                        'Friend referral saved! Your next approved order will reward them.'
                      );
                    }
                  }}
                  className="px-3.5 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-md px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
          {lastSubmittedDeposit && (
            <a
              href={
                formatSupportContact(
                  settings.whatsappNumber,
                  `আসসালামু আলাইকুম স্যার, আমি ওয়ালেট ডিপোজিট #${lastSubmittedDeposit.orderId
                    .slice(0, 8)
                    .toUpperCase()} সাবমিট করেছি।\nচ্যানেল: ${
                    lastSubmittedDeposit.methodLabel
                  } (${lastSubmittedDeposit.actionLabel})\nপরিমাণ: ৳${
                    lastSubmittedDeposit.amountBdt
                  }\nTrxID: ${lastSubmittedDeposit.trxId}`
                ).whatsappHref
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp TrxID Confirm</span>
            </a>
          )}
        </div>
      )}

      {errorMsg && !depositModalOpen && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-md px-4 py-3 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Quick Deposit Launcher Card (Opens Standalone Payment Popup) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono uppercase text-blue-700 font-semibold">
                Instant Payment Popup · bKash / Nagad / Rocket / Bank
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                Deposit Balance to Wallet
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                টাকার পরিমাণ বেছে নিয়ে পেমেন্ট পপআপ খুলুন—bKash, Nagad, Rocket বা
                Bank-এ টাকা পাঠিয়ে TrxID সাবমিট করলেই অ্যাডমিন যাচাই করে ব্যালেন্স যোগ করে দেবেন।
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
              Choose Quick Deposit Amount (BDT ৳)
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setDepositAmount(String(amt))}
                  className={`min-h-[42px] px-4 py-2 text-xs font-mono font-semibold rounded-md border cursor-pointer tabular-nums ${
                    Number(depositAmount) === amt
                      ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  ৳{amt.toLocaleString()}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="0"
                value={depositAmount}
                onChange={(e) =>
                  setDepositAmount(e.target.value.replace(/[^0-9]/g, ''))
                }
                aria-label="Deposit amount in BDT"
                className="sm:w-44 px-3.5 py-2.5 text-sm font-mono font-bold border border-slate-300 rounded-md tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setDepositModalOpen(true);
                }}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  Open Payment Popup (৳{(Number(depositAmount) || 0).toLocaleString()})
                </span>
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 leading-relaxed">
            <strong>Policy Note:</strong> ডিপোজিট করা ব্যালেন্স কেবল একাডেমির
            সার্ভিসের (বই, কোর্স বা রিমোট সার্ভিস) মাধ্যমেই খরচ করতে হবে—ক্যাশ
            আউট বা সাধারণ রিফান্ড নেই। আল আমিন হার্ডওয়্যার একাডেমি{' '}
            <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
            <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতায় বিশ্বস্ততার সাথে সেবা
            দিয়ে আসছে; আপনার টাকা সম্পূর্ণ নিরাপদ। সার্ভিস দিতে ব্যর্থ হলে Refund
            Application Link দেওয়া হবে এবং bKash Personal ডেইলি লিমিটের কারণে
            আবেদনের পর <strong>সর্বোচ্চ ২৪ ঘণ্টার</strong> মধ্যেই আপনি আপনার টাকা
            ফেরত পাবেন।{' '}
            {onOpenPolicy && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPolicy('terms')}
                  className="text-blue-700 font-semibold hover:underline cursor-pointer"
                >
                  Terms & Conditions
                </button>
                {' · '}
                <button
                  type="button"
                  onClick={() => onOpenPolicy('refund')}
                  className="text-blue-700 font-semibold hover:underline cursor-pointer"
                >
                  Refund Policy
                </button>
              </>
            )}
          </p>
        </div>

        {/* Right: Payment / Send Money Balance Checker & Ledger */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Payment &amp; Send Money Balance Check
                </h2>
                <p className="text-xs text-slate-500">
                  Payment এবং Send Money এই দুটো অপশন দিয়ে ব্যালেন্স ও TrxID স্ট্যাটাস চেক করুন
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded tabular-nums shrink-0">
                ৳{(wallet?.balanceBdt ?? 0).toLocaleString()}
              </span>
            </div>

            {/* Channel Filter Tabs: All / Payment / Send Money */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setBalanceChannelFilter('all')}
                className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  balanceChannelFilter === 'all'
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                All (৳{(wallet?.balanceBdt ?? 0).toLocaleString()})
              </button>
              <button
                type="button"
                onClick={() => setBalanceChannelFilter('payment')}
                className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  balanceChannelFilter === 'payment'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Payment (৳{balanceStats.paymentApproved.toLocaleString()})
              </button>
              <button
                type="button"
                onClick={() => setBalanceChannelFilter('send_money')}
                className={`px-2.5 py-1.5 rounded text-[11px] font-semibold border cursor-pointer ${
                  balanceChannelFilter === 'send_money'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Send Money (৳{balanceStats.sendMoneyApproved.toLocaleString()})
              </button>
            </div>

            {/* Pending summary + TrxID Lookup */}
            {balanceStats.totalPending > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded px-3 py-2 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                <span>Pending Verification Balance:</span>
                <strong className="font-mono tabular-nums">
                  ৳{balanceStats.totalPending.toLocaleString()}
                </strong>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={trxCheckInput}
                  onChange={(e) => setTrxCheckInput(e.target.value)}
                  placeholder="TrxID বা Sender নম্বর দিয়ে ব্যালেন্স চেক..."
                  aria-label="Check balance by TrxID or sender number"
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setTrxPasteHint('');
                  if (!navigator.clipboard?.readText) {
                    setTrxPasteHint(
                      'ব্রাউজার পেস্ট পারমিশন না দিলে বক্সে চেপে ধরে Paste করুন।'
                    );
                    return;
                  }
                  void navigator.clipboard
                    .readText()
                    .then((txt) => {
                      const clean = txt.trim().toUpperCase();
                      if (clean) {
                        setTrxCheckInput(clean);
                      } else {
                        setTrxPasteHint('ক্লিপবোর্ডে কোনো TrxID পাওয়া যায়নি।');
                      }
                    })
                    .catch(() => {
                      setTrxPasteHint(
                        'ব্রাউজার পেস্ট পারমিশন না দিলে বক্সে চেপে ধরে Paste করুন।'
                      );
                    });
                }}
                className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                title="Paste TrxID to check"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste</span>
              </button>
            </div>

            {trxPasteHint && (
              <p className="text-[10px] text-amber-700 font-medium">
                {trxPasteHint}
              </p>
            )}

            {matchedTrxOrder && (
              <div className="bg-blue-50 border border-blue-200 rounded p-2.5 text-[11px] space-y-1">
                <div className="flex items-center justify-between gap-2 font-mono">
                  <span className="font-bold text-[#0B1F4D]">
                    TrxID: {matchedTrxOrder.transactionId}
                  </span>
                  <span
                    className={`font-bold uppercase ${
                      matchedTrxOrder.status === 'approved' ||
                      matchedTrxOrder.status === 'completed'
                        ? 'text-emerald-700'
                        : matchedTrxOrder.status === 'rejected'
                        ? 'text-rose-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {matchedTrxOrder.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-700">
                  {getOrderRawMode(matchedTrxOrder) === 'payment'
                    ? 'Payment (Merchant)'
                    : getOrderRawMode(matchedTrxOrder) === 'agent'
                    ? 'Agent / Cash Out'
                    : 'Send Money (Personal)'}{' '}
                  · <strong>৳{matchedTrxOrder.amountBdt.toLocaleString()}</strong>{' '}
                  ·{' '}
                  {matchedTrxOrder.status === 'approved' ||
                  matchedTrxOrder.status === 'completed'
                    ? 'ব্যালেন্স / অর্ডার অনুমোদিত হয়েছে।'
                    : matchedTrxOrder.status === 'rejected'
                    ? 'বাতিল হয়েছে — সঠিক TrxID দিন।'
                    : 'যাচাই চলমান — অনুমোদনের পর ব্যালেন্স যুক্ত হবে।'}
                </p>
              </div>
            )}
          </div>

          {filteredWalletHistory.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {walletHistory.length === 0
                ? 'No wallet deposits or balance transactions yet.'
                : 'No matching Payment / Send Money transactions found.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {filteredWalletHistory.map((item) => {
                const isDeposit = item.orderCategory === 'wallet';
                const rawMode = getOrderRawMode(item);
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {isDeposit ? (
                        <ArrowDownLeft className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-slate-900 truncate">
                            {item.itemTitle}
                          </p>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase font-bold ${
                              rawMode === 'payment'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : rawMode === 'agent'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-blue-50 text-blue-800 border border-blue-200'
                            }`}
                          >
                            {rawMode === 'payment'
                              ? 'Payment'
                              : rawMode === 'agent'
                              ? 'Agent'
                              : 'Send Money'}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {item.transactionId} ·{' '}
                          <span
                            className={
                              item.status === 'approved' ||
                              item.status === 'completed'
                                ? 'text-emerald-700 font-semibold'
                                : item.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }
                          >
                            {item.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        isDeposit ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {isDeposit ? '+' : '-'}৳{item.amountBdt}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Standalone Wallet Deposit Payment Popup */}
      {depositModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Wallet Deposit Payment Popup"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDepositModalOpen(false);
            }}
            className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Wallet className="w-5 h-5 text-[#0B1F4D] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      Wallet Deposit Payment
                    </h2>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Amount: ৳{(Number(depositAmount) || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(false)}
                  aria-label="Close deposit popup"
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={handleDepositSubmit}
                className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5"
              >
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                    1. Deposit Amount (BDT ৳)
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2.5">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDepositAmount(String(amt))}
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold rounded border cursor-pointer tabular-nums ${
                          Number(depositAmount) === amt
                            ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        ৳{amt.toLocaleString()}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={depositAmount}
                    onChange={(e) =>
                      setDepositAmount(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-slate-300 rounded-md tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                    2. Select Payment Method
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DEPOSIT_METHODS.map((opt) => {
                      const active = paymentMethod === opt.id;
                      const dynamicSub = getMfsChannelMeta(
                        opt.id,
                        getPaymentMethodMode(settings, opt.id)
                      ).shortAction;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2.5 ${getPaymentMethodAccentClasses(
                            opt.id,
                            active
                          )}`}
                        >
                          <PaymentMethodLogo
                            method={opt.id}
                            size="md"
                            className={active ? 'ring-white/60 ring-2' : ''}
                          />
                          <div className="min-w-0">
                            <span className="block text-sm font-bold leading-tight truncate">
                              {opt.label}
                            </span>
                            <span
                              className={`block text-[10px] leading-tight mt-0.5 truncate ${
                                active ? 'text-white/85' : 'text-slate-500'
                              }`}
                            >
                              {dynamicSub}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <PaymentChannelGuide
                  paymentMethod={paymentMethod}
                  amountBdt={Number(depositAmount) || 0}
                  accountNumber={getAccountNumber()}
                  settings={settings}
                  compact
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      WhatsApp / Contact Number *
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={6}
                      maxLength={25}
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Sender {paymentMethod.toUpperCase()} Number *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      maxLength={40}
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="Number used to send money"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                    />
                  </div>
                  <TrxIdPasteInput
                    value={transactionId}
                    onChange={setTransactionId}
                    actionLabel={activeMfsMeta.shortAction}
                  />
                </div>

                {errorMsg && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-md px-3.5 py-2.5 text-xs">
                    {errorMsg}
                  </div>
                )}

                <p className="text-[11px] text-slate-700 bg-amber-50/70 border border-amber-200 rounded-md px-3 py-2 leading-relaxed">
                  <strong>আপনার টাকা সম্পূর্ণ নিরাপদ:</strong> আল আমিন হার্ডওয়্যার
                  একাডেমি <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
                  <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতায় বিশ্বস্ততার সাথে
                  সেবা দিয়ে আসছে। সার্ভিস দিতে ব্যর্থ হলে আপনি অবশ্যই আপনার টাকা
                  ফেরত পাবেন—তবে bKash Personal ডেইলি লিমিটের কারণে রিফান্ড আবেদনের
                  পর <strong>সর্বোচ্চ ২৪ ঘণ্টা পর্যন্ত</strong> সময় লাগতে পারে।
                </p>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setDepositModalOpen(false)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Submit Deposit (৳{Number(depositAmount) || 0})</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
