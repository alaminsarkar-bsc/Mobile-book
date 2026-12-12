import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  LogIn,
  X,
} from 'lucide-react';
import { createOrder } from '../services/storeService';
import type { PaymentMethod, StoreSettings } from '../types/bookStore';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StoreSettings;
  user: User | null;
  onSignIn: () => Promise<void>;
  onOrderSubmitted: (orderId: string) => void;
}

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; sub: string }> = [
  { id: 'bkash', label: 'bKash', sub: 'Send Money' },
  { id: 'nagad', label: 'Nagad', sub: 'Send Money' },
  { id: 'rocket', label: 'Rocket', sub: 'Send Money' },
  { id: 'bank', label: 'Bank', sub: 'Bank Transfer' },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  settings,
  user,
  onSignIn,
  onOrderSubmitted,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !buyerName) {
      setBuyerName(user.displayName);
    }
  }, [user, buyerName]);

  if (!isOpen) return null;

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

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(getAccountNumber());
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Google Sign-In failed.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Please sign in with Google first so your token stays linked.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const orderId = await createOrder({
        buyerUid: user.uid,
        buyerName,
        buyerEmail: user.email || '',
        buyerPhone,
        paymentMethod,
        senderNumber,
        transactionId,
        amountBdt: settings.priceBdt,
      });
      setCreatedOrderId(orderId);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit payment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndGoToOrders = () => {
    const id = createdOrderId || '';
    setCreatedOrderId(null);
    setTransactionId('');
    setSenderNumber('');
    onClose();
    onOrderSubmitted(id);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-xl my-8 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-[#0B1F4D]" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Complete Book Purchase
              </h2>
              <p className="text-xs text-slate-500">
                Android Mobile Hardware & Schematic Repair · ৳{settings.priceBdt}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdOrderId ? (
          <div className="p-6 sm:p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4 border border-emerald-200">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              Payment Submitted Successfully
            </h3>
            <p className="text-sm text-slate-600 mb-5">
              আপনার পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন (MD Al Amin Sarkar) যাচাই
              করে অনুমোদন দিলে আপনার Access Token সরাসরি <strong>My Orders</strong>{' '}
              পেজে চলে আসবে।
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-left text-xs font-mono space-y-1.5 mb-6">
              <div className="flex justify-between">
                <span className="text-slate-500">Order Reference:</span>
                <span className="text-slate-900 font-semibold">
                  #{createdOrderId.slice(0, 10).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount:</span>
                <span className="text-slate-900 font-semibold tabular-nums">
                  ৳{settings.priceBdt}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID:</span>
                <span className="text-slate-900 font-semibold">
                  {transactionId.toUpperCase()}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetAndGoToOrders}
              className="w-full py-3 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded-md transition-colors cursor-pointer"
            >
              Track Order & Get Access Token
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Step 1: Account Verification Gate */}
            {!user ? (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Step 1: Sign in with Google
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    আপনার অর্ডার ও অ্যাক্সেস টোকেন সুরক্ষিত রাখতে Google দিয়ে সাইন ইন করুন।
                  </p>
                </div>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
                >
                  {signingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  <span>Sign in with Google</span>
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  Ordering as{' '}
                  <strong className="text-slate-900">{user.email}</strong>
                </span>
                <span className="font-mono text-emerald-700 font-semibold">
                  Verified
                </span>
              </div>
            )}

            {/* Step 2: Payment Channel Selector */}
            <div>
              <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                Select Payment Method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-sm font-bold">{opt.label}</span>
                      <span
                        className={`block text-[11px] ${
                          active ? 'text-blue-200' : 'text-slate-500'
                        }`}
                      >
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Merchant Account Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                    Send ৳{settings.priceBdt} via {paymentMethod.toUpperCase()} to:
                  </span>
                  <p className="font-mono text-base font-bold text-slate-900 break-words">
                    {getAccountNumber()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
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
              {settings.paymentInstructions && (
                <p className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                  {settings.paymentInstructions}
                </p>
              )}
            </div>

            {/* Step 3: Payment Details Form */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="e.g. Tariqul Islam"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contact / WhatsApp Phone *
                </label>
                <input
                  type="tel"
                  required
                  minLength={6}
                  maxLength={25}
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sender {paymentMethod.toUpperCase()} Number / Account *
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={40}
                  value={senderNumber}
                  onChange={(e) => setSenderNumber(e.target.value)}
                  placeholder="Number used to send money"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Transaction ID (TrxID) *
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={64}
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="e.g. BL94X72M8Q"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono uppercase"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !user}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Payment (৳{settings.priceBdt})</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
