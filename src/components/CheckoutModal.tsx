import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  CreditCard,
  Gift,
  Loader2,
  LogIn,
  MessageCircle,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import {
  applyManualReferrerInput,
  clearStoredReferrerUid,
  computeCouponDiscount,
  createOrder,
  getStoredReferrerUid,
  payOrderWithWallet,
  validateCouponCode,
} from '../services/storeService';
import {
  formatSupportContact,
  getMfsChannelMeta,
  getPaymentMethodMode,
  SCHEMA_LIMITS,
  type CheckoutItem,
  type CouponRecord,
  type PaymentMethod,
  type StoreSettings,
  type WalletRecord,
} from '../types/bookStore';
import { LegalComplianceNotice } from './LegalComplianceNotice';
import {
  PaymentChannelGuide,
  TrxIdPasteInput,
} from './PaymentChannelGuide';
import {
  getPaymentMethodAccentClasses,
  PaymentMethodLogo,
} from './PaymentMethodLogo';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: CheckoutItem;
  settings: StoreSettings;
  user: User | null;
  wallet: WalletRecord | null;
  onSignIn: () => Promise<void>;
  onOpenWallet: () => void;
  onOrderSubmitted: (orderId: string) => void;
  onOpenPolicy?: (mode: 'terms' | 'refund') => void;
}

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; sub: string }> =
  [
    { id: 'wallet', label: 'Wallet', sub: 'Instant Pay' },
    { id: 'bkash', label: 'bKash', sub: 'MFS' },
    { id: 'nagad', label: 'Nagad', sub: 'MFS' },
    { id: 'rocket', label: 'Rocket', sub: 'MFS' },
    { id: 'bank', label: 'Bank', sub: 'Bank Transfer' },
  ];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  item,
  settings,
  user,
  wallet,
  onSignIn,
  onOpenWallet,
  onOrderSubmitted,
  onOpenPolicy,
}) => {
  const isRemote = item.category === 'remote';
  const isCustomRemote = isRemote && item.itemId === 'custom-remote-service';
  const isCourse = item.category === 'course';
  const isProduct = item.category === 'product';
  const isBundle = item.category === 'bundle';

  const [quantity, setQuantity] = useState<number>(() =>
    isProduct
      ? Math.max(1, Math.min(SCHEMA_LIMITS.orderQuantity.max, item.quantity ?? 1))
      : 1
  );
  const baseAmount = isProduct ? item.priceBdt * quantity : item.priceBdt;

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const discountBdt =
    !isCustomRemote && appliedCoupon && baseAmount >= appliedCoupon.minOrderBdt
      ? computeCouponDiscount(baseAmount, appliedCoupon)
      : 0;
  const totalAmount = Math.max(1, baseAmount - discountBdt);

  const walletBalance = wallet?.balanceBdt ?? 0;
  const hasEnoughBalance = walletBalance >= totalAmount;

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    hasEnoughBalance ? 'wallet' : 'bkash'
  );
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [remoteId, setRemoteId] = useState('');
  const [productDeliveryInfo, setProductDeliveryInfo] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const prevOpenItemKeyRef = useRef<string>('');
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [issuedTokenCode, setIssuedTokenCode] = useState<string>('');
  const [paidViaWallet, setPaidViaWallet] = useState(false);

  const isWalletMethod = paymentMethod === 'wallet';
  const [referredByUid, setReferredByUid] = useState(() =>
    getStoredReferrerUid(user?.uid)
  );
  const [referralInput, setReferralInput] = useState('');
  const [referralError, setReferralError] = useState('');

  useEffect(() => {
    if (user?.displayName && !buyerName) {
      setBuyerName(user.displayName);
    }
  }, [user, buyerName]);

  useEffect(() => {
    setReferredByUid(getStoredReferrerUid(user?.uid));
  }, [user?.uid, isOpen]);

  useEffect(() => {
    const itemKey = `${item.category}:${item.itemId}:${item.priceBdt}:${item.quantity ?? 1}`;
    if (isOpen) {
      if (prevOpenItemKeyRef.current !== itemKey) {
        prevOpenItemKeyRef.current = itemKey;
        const nextQty = isProduct
          ? Math.max(
              1,
              Math.min(SCHEMA_LIMITS.orderQuantity.max, item.quantity ?? 1)
            )
          : 1;
        setQuantity(nextQty);
        const nextTotal = isProduct ? item.priceBdt * nextQty : item.priceBdt;
        setPaymentMethod(walletBalance >= nextTotal ? 'wallet' : 'bkash');
        if (item.prefillDeviceModel) setDeviceModel(item.prefillDeviceModel);
        if (item.prefillRemoteId) setRemoteId(item.prefillRemoteId);
        if (item.prefillBuyerPhone) setBuyerPhone(item.prefillBuyerPhone);
        setErrorMsg('');
        setReferralError('');
      }
    } else {
      prevOpenItemKeyRef.current = '';
      setCreatedOrderId(null);
      setIssuedTokenCode('');
      setPaidViaWallet(false);
      setTransactionId('');
      setSenderNumber('');
      setDeviceModel('');
      setRemoteId('');
      setProductDeliveryInfo('');
      setCouponInput('');
      setAppliedCoupon(null);
      setCouponError('');
      setReferralInput('');
      setReferralError('');
    }
  }, [
    isOpen,
    walletBalance,
    item.priceBdt,
    item.quantity,
    item.itemId,
    item.category,
    item.prefillDeviceModel,
    item.prefillRemoteId,
    item.prefillBuyerPhone,
    isProduct,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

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
      case 'wallet':
        return `৳${walletBalance.toLocaleString()}`;
    }
  };

  const activeMfsMeta = getMfsChannelMeta(
    paymentMethod,
    getPaymentMethodMode(settings, paymentMethod)
  );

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

  const isVerifiedBuyer = Boolean(user && user.emailVerified && user.email);

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!isVerifiedBuyer) {
      setCouponError('কুপন ব্যবহার করতে আগে ভেরিফাইড Gmail দিয়ে সাইন ইন করুন।');
      return;
    }
    if (!couponInput.trim()) {
      setCouponError('Please enter a promo coupon code.');
      return;
    }
    setCheckingCoupon(true);
    try {
      const res = await validateCouponCode({
        rawCode: couponInput,
        category: item.category,
        basePriceBdt: baseAmount,
      });
      if (!res.valid || !res.coupon) {
        setAppliedCoupon(null);
        setCouponError(res.reason || 'Coupon code is not valid.');
      } else {
        setAppliedCoupon(res.coupon);
        setCouponInput(res.coupon.code);
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(
        err instanceof Error ? err.message : 'Unable to verify coupon.'
      );
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || createdOrderId) return;
    if (!isVerifiedBuyer || !user) {
      setErrorMsg('অনুগ্রহ করে আগে ভেরিফাইড Gmail দিয়ে সাইন ইন করুন।');
      return;
    }

    const composedDeviceInfo = isRemote
      ? `Model/Issue: ${deviceModel.trim()} | Remote ID: ${remoteId.trim() || 'WhatsApp'}`.slice(
          0,
          SCHEMA_LIMITS.deviceInfo.max
        )
      : isProduct
      ? productDeliveryInfo.trim().slice(0, SCHEMA_LIMITS.deviceInfo.max)
      : '';

    const activeCouponCode =
      !isCustomRemote && appliedCoupon && discountBdt > 0
        ? appliedCoupon.code
        : undefined;

    setErrorMsg('');
    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (isWalletMethod) {
        const res = await payOrderWithWallet({
          buyerUid: user.uid,
          buyerName,
          buyerEmail: user.email || '',
          buyerPhone,
          orderCategory: item.category,
          itemId: item.itemId,
          itemTitle: item.title,
          ...(isProduct ? { quantity } : {}),
          ...(isProduct && item.softwareVersion
            ? { softwareVersion: item.softwareVersion }
            : {}),
          deviceInfo: composedDeviceInfo,
          amountBdt: totalAmount,
          ...(activeCouponCode ? { couponCode: activeCouponCode, discountBdt } : {}),
          ...(referredByUid ? { referredByUid } : {}),
        });
        setPaidViaWallet(true);
        setIssuedTokenCode(res.accessTokenCode);
        setCreatedOrderId(res.orderId);
      } else {
        const orderId = await createOrder({
          buyerUid: user.uid,
          buyerName,
          buyerEmail: user.email || '',
          buyerPhone,
          orderCategory: item.category,
          itemId: item.itemId,
          itemTitle: item.title,
          ...(isProduct ? { quantity } : {}),
          ...(isProduct && item.softwareVersion
            ? { softwareVersion: item.softwareVersion }
            : {}),
          deviceInfo: composedDeviceInfo,
          paymentMethod,
          paymentMode:
            paymentMethod === 'bank'
              ? 'payment'
              : getPaymentMethodMode(settings, paymentMethod),
          senderNumber,
          transactionId,
          amountBdt: totalAmount,
          ...(activeCouponCode ? { couponCode: activeCouponCode, discountBdt } : {}),
          ...(referredByUid ? { referredByUid } : {}),
        });
        setPaidViaWallet(false);
        setIssuedTokenCode('');
        setCreatedOrderId(orderId);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not submit order.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleResetAndGoToOrders = () => {
    const id = createdOrderId || '';
    setCreatedOrderId(null);
    setIssuedTokenCode('');
    setTransactionId('');
    setSenderNumber('');
    setDeviceModel('');
    setRemoteId('');
    setProductDeliveryInfo('');
    onClose();
    onOrderSubmitted(id);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Payment Checkout Popup"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <CreditCard className="w-5 h-5 text-[#0B1F4D] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {isRemote
                  ? 'Book Remote Servicing Order'
                  : isProduct
                  ? 'Complete Shop Product Order'
                  : isBundle
                  ? 'Complete Combo Bundle Purchase'
                  : isCourse
                  ? 'Complete Video Course Enrollment'
                  : 'Complete Book Purchase'}
              </h2>
              <p className="text-xs text-slate-500 truncate tabular-nums">
                {item.title}
                {isProduct && quantity > 1 ? ` × ${quantity}` : ''}
                {isProduct && item.softwareVersion
                  ? ` · ${item.softwareVersion}`
                  : ''}{' '}
                · ৳{totalAmount.toLocaleString()}
                {discountBdt > 0 && ` (Saved ৳${discountBdt})`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-slate-500 hover:text-slate-800 rounded hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-safe">
        {createdOrderId ? (
          <div className="p-6 sm:p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4 border border-emerald-200">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">
              {paidViaWallet
                ? isRemote
                  ? 'Paid with Wallet — Remote Session Queued'
                  : isProduct
                  ? 'Paid with Wallet — Order Queued'
                  : 'Paid with Wallet & Unlocked Instantly!'
                : isRemote
                ? 'Remote Service Order Submitted'
                : isProduct
                ? 'Product Order Submitted'
                : 'Payment Submitted Successfully'}
            </h3>
            <p className="text-sm text-slate-600 mb-5">
              {paidViaWallet
                ? isRemote
                  ? 'আপনার ওয়ালেট ব্যালেন্স থেকে পেমেন্ট সম্পন্ন হয়েছে। অ্যাডমিন AnyDesk/WhatsApp-এ আপনার সাথে যোগাযোগ করে কাজ শুরু করবেন।'
                  : isProduct
                  ? 'আপনার ওয়ালেট ব্যালেন্স থেকে পেমেন্ট সম্পন্ন হয়েছে। অ্যাডমিন শীঘ্রই লাইসেন্স অ্যাক্টিভেশন বা কুরিয়ার ডেলিভারি আপডেট My Orders-এ যুক্ত করবেন।'
                  : 'আপনার ওয়ালেট ব্যালেন্স থেকে পেমেন্ট কেটে অ্যাক্সেস সাথে সাথেই আনলক করা হয়েছে! My Orders থেকে এখনই চালু করতে পারবেন।'
                : 'আপনার পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন যাচাই করে অনুমোদন দিলে আপনার অর্ডার ও অ্যাক্সেস My Orders পেজে চলে আসবে।'}
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 text-left text-xs font-mono space-y-1.5 mb-6">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Order Reference:</span>
                <span className="text-slate-900 font-semibold">
                  #{createdOrderId.slice(0, 10).toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Item:</span>
                <span className="text-slate-900 font-semibold text-right truncate max-w-[260px]">
                  {item.title}
                  {isProduct && quantity > 1 ? ` (×${quantity})` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Amount:</span>
                <span className="text-slate-900 font-semibold tabular-nums">
                  ৳{totalAmount.toLocaleString()}
                </span>
              </div>
              {issuedTokenCode && (
                <div className="flex justify-between gap-2 pt-1 border-t border-slate-200">
                  <span className="text-emerald-700 font-semibold">
                    Access Token:
                  </span>
                  <span className="text-emerald-800 font-bold">
                    {issuedTokenCode}
                  </span>
                </div>
              )}
            </div>
            <div className="space-y-2.5">
              {!paidViaWallet && transactionId && (
                <a
                  href={
                    formatSupportContact(
                      settings.whatsappNumber,
                      `আসসালামু আলাইকুম স্যার, আমি #${createdOrderId
                        .slice(0, 10)
                        .toUpperCase()} অর্ডারের পেমেন্ট করেছি।\nআইটেম: ${
                        item.title
                      }\nচ্যানেল: ${paymentMethod.toUpperCase()} (${
                        activeMfsMeta.shortAction
                      })\nপরিমাণ: ৳${totalAmount}\nTrxID: ${transactionId.toUpperCase()}`
                    ).whatsappHref
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp-এ TrxID কনফার্মেশন পাঠান</span>
                </a>
              )}
              <button
                type="button"
                onClick={handleResetAndGoToOrders}
                className="w-full py-3 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded-md transition-colors cursor-pointer"
              >
                {paidViaWallet && !isRemote && !isProduct
                  ? 'Go to My Orders & Open Access'
                  : 'Track Order Status'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
            {/* Step 1: Account Verification Gate */}
            {!isVerifiedBuyer ? (
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {user
                      ? 'Step 1: Verify / Link Your Gmail'
                      : 'Step 1: Sign in with Gmail / OTP'}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    ওয়ালেট ব্যালেন্স ব্যবহার করতে ও অর্ডার সংরক্ষণ করতে ভেরিফাইড
                    Gmail দিয়ে সাইন ইন করুন।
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
                  <span>{user ? 'Verify / Link Gmail' : 'Sign in with Gmail'}</span>
                </button>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-2.5 flex items-center justify-between text-xs gap-2">
                <span className="text-slate-600 truncate">
                  Ordering as{' '}
                  <strong className="text-slate-900">{user?.email}</strong>
                </span>
                <span className="font-mono text-blue-700 font-semibold shrink-0 tabular-nums">
                  Wallet: ৳{walletBalance.toLocaleString()}
                </span>
              </div>
            )}

            {item.category === 'book' && settings.comboFreeBookEnabled && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 text-xs text-emerald-950">
                <strong className="block">
                  1+1 Combo Offer Active: এই বইটির সাথে অপর বইটিও সম্পূর্ণ ফ্রি পাবেন!
                </strong>
                <span className="text-emerald-800">
                  অর্ডার কনফার্ম হলে ১টি টোকেনেই Hardware (308 Pages) এবং Software &amp; iPhone (26 Pages) — ২টি বই-ই আনলক হবে।
                </span>
              </div>
            )}

            {referredByUid ? (
              <div className="bg-blue-50 border border-blue-200 rounded-md px-3.5 py-2.5 text-xs text-blue-900 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Gift className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>
                    Friend Referral Active — অর্ডার অনুমোদিত হলে আপনার ইনভাইটকারী বন্ধু{' '}
                    <strong>৳{(settings.referralBonusBdt ?? 50).toLocaleString()}</strong> ওয়ালেট বোনাস পাবেন।
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearStoredReferrerUid();
                    setReferredByUid('');
                  }}
                  className="text-rose-700 font-semibold hover:underline cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            ) : (
              (settings.referralBonusBdt ?? 50) > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-600 font-semibold">
                    <Gift className="w-3.5 h-3.5 text-blue-700" />
                    <span>Friend Referral Link / Code (Optional)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={referralInput}
                      onChange={(e) => setReferralInput(e.target.value)}
                      placeholder="Paste ?ref= link or friend code"
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setReferralError('');
                        const res = applyManualReferrerInput(
                          referralInput,
                          user?.uid
                        );
                        if (!res.ok || !res.uid) {
                          setReferralError(res.reason || 'Invalid referral code.');
                        } else {
                          setReferredByUid(res.uid);
                          setReferralInput('');
                        }
                      }}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                    >
                      Apply
                    </button>
                  </div>
                  {referralError && (
                    <p className="text-[11px] text-rose-700 font-medium">
                      {referralError}
                    </p>
                  )}
                </div>
              )
            )}

            {/* Promo / Coupon Code Box (disabled for custom remote quotes) */}
            {isCustomRemote ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 text-xs text-emerald-950">
                <strong className="block">কাস্টম রিমোট সার্ভিস আবেদন (প্রি-অ্যাগ্রিড চার্জ)</strong>
                <span className="text-emerald-800">
                  অর্ডারটি <strong>Pending</strong> অবস্থায় অ্যাডমিন ভেরিফাই করবেন। আল আমিন হার্ডওয়্যার একাডেমি <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতায় বিশ্বস্ততার সাথে সেবা দিয়ে আসছে—আপনার টাকা সম্পূর্ণ নিরাপদ। কোনো কারণে কাজ না হলে অবশ্যই টাকা ফেরত পাবেন (bKash Personal ডেইলি লিমিটের কারণে আবেদনের পর সর্বোচ্চ ২৪ ঘণ্টা সময় লাগতে পারে)।
                </span>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-slate-700 font-semibold">
                    <Tag className="w-3.5 h-3.5 text-[#0B1F4D]" />
                    <span>Promo / Discount Coupon</span>
                  </label>
                {discountBdt > 0 && (
                  <span className="text-xs font-mono font-bold text-emerald-700">
                    -৳{discountBdt.toLocaleString()} Applied!
                  </span>
                )}
              </div>

              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-emerald-900">
                      {appliedCoupon.code}
                    </span>
                    <span className="text-emerald-800 ml-2">
                      (৳{baseAmount.toLocaleString()} → ৳{totalAmount.toLocaleString()})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                      setCouponError('');
                    }}
                    className="text-rose-700 font-semibold hover:underline cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code (e.g. SAVE50)"
                    className="flex-1 min-w-0 px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    disabled={checkingCoupon}
                    onClick={() => void handleApplyCoupon()}
                    className="px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                  >
                    {checkingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </div>
              )}

              {couponError && (
                <p className="text-[11px] text-rose-700 font-medium">{couponError}</p>
              )}
            </div>
            )}

            {/* Step 2: Payment Channel Selector */}
            <div>
              <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                Select Payment Method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PAYMENT_OPTIONS.map((opt) => {
                  const active = paymentMethod === opt.id;
                  const dynamicSub =
                    opt.id === 'wallet'
                      ? opt.sub
                      : getMfsChannelMeta(
                          opt.id,
                          getPaymentMethodMode(settings, opt.id)
                        ).shortAction;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col items-start gap-2 ${getPaymentMethodAccentClasses(
                        opt.id,
                        active
                      )}`}
                    >
                      <PaymentMethodLogo
                        method={opt.id}
                        size="md"
                        className={active ? 'ring-white/60 ring-2' : ''}
                      />
                      <div className="min-w-0 w-full">
                        <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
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

            {/* Wallet Box OR Merchant Account Box */}
            {isWalletMethod ? (
              <div
                className={`rounded-md p-4 border ${
                  hasEnoughBalance
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Wallet
                      className={`w-5 h-5 ${
                        hasEnoughBalance ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    />
                    <div>
                      <span className="block text-xs font-mono uppercase font-semibold text-slate-700">
                        Available Wallet Balance
                      </span>
                      <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                        ৳{walletBalance.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {!hasEnoughBalance && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenWallet();
                      }}
                      className="px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      Deposit to Wallet
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-700 mt-2">
                  {hasEnoughBalance
                    ? `আপনার ওয়ালেট থেকে ৳${totalAmount} কেটে নেওয়া হবে এবং ${
                        isRemote
                          ? 'রিমোট সার্ভিস রিকোয়েস্ট সরাসরি কিউ-তে যাবে।'
                          : isProduct
                          ? 'আপনার লাইসেন্স অ্যাক্টিভেশন / ডেলিভারি অর্ডার সরাসরি প্রসেসিংয়ে যাবে।'
                          : 'অ্যাক্সেস সাথে সাথেই আনলক হবে।'
                      }`
                    : `এই সার্ভিসটি নিতে ৳${totalAmount} প্রয়োজন। Account → Wallet-এ গিয়ে ডিপোজিট করুন (অ্যাডমিন অনুমোদন দিলে ব্যালেন্স অটো যোগ হবে), অথবা সরাসরি bKash/Nagad নির্বাচন করুন।`}
                </p>
              </div>
            ) : (
              <PaymentChannelGuide
                paymentMethod={paymentMethod}
                amountBdt={totalAmount}
                accountNumber={getAccountNumber()}
                settings={settings}
              />
            )}

            {/* Product Quantity & Delivery/Activation Details */}
            {isProduct && (
              <div className="space-y-3 bg-blue-50/50 border border-blue-200 rounded-md p-4">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-medium text-slate-800">
                    Quantity (Max {SCHEMA_LIMITS.orderQuantity.max})
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 bg-white border border-slate-300 rounded font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-mono text-sm font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) =>
                          Math.min(SCHEMA_LIMITS.orderQuantity.max, q + 1)
                        )
                      }
                      className="w-8 h-8 bg-white border border-slate-300 rounded font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-800 mb-1">
                    Software Tool Username / Email OR Courier Delivery Address *
                  </label>
                  <textarea
                    rows={2}
                    required
                    minLength={3}
                    maxLength={SCHEMA_LIMITS.deviceInfo.max}
                    value={productDeliveryInfo}
                    onChange={(e) => setProductDeliveryInfo(e.target.value)}
                    placeholder="Software Account Username/Email (for UnlockTool/Borneo) OR Full Courier Address (for Hardware Tools)"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}

            {/* Remote Servicing Device Details */}
            {isRemote && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-blue-50/50 border border-blue-200 rounded-md p-4">
                <div>
                  <label className="block text-xs font-medium text-slate-800 mb-1">
                    Device Brand, Model & Issue *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={450}
                    value={deviceModel}
                    onChange={(e) => setDeviceModel(e.target.value)}
                    placeholder="e.g. Samsung A54 FRP / iPhone 11 Hello"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-800 mb-1">
                    AnyDesk / TeamViewer ID *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={80}
                    value={remoteId}
                    onChange={(e) => setRemoteId(e.target.value)}
                    placeholder="e.g. 982 410 552 or WhatsApp"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
                  />
                </div>
              </div>
            )}

            {/* Buyer & Manual Payment Details */}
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

              {!isWalletMethod && (
                <>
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

                  <TrxIdPasteInput
                    value={transactionId}
                    onChange={setTransactionId}
                    actionLabel={activeMfsMeta.shortAction}
                  />
                </>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {errorMsg}
              </p>
            )}

            {(isRemote || isProduct) && <LegalComplianceNotice variant="compact" />}

            <p className="text-[11px] text-slate-600 leading-relaxed">
              সাবমিট করার মাধ্যমে আপনি সম্মত হচ্ছেন যে পরিশোধিত/ডিপোজিট অর্থ
              একাডেমির সার্ভিসে ব্যয় হবে; সার্ভিস সফল বা টোকেন চালু হলে সাধারণ
              রিফান্ড নেই। আল আমিন হার্ডওয়্যার একাডেমি{' '}
              <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
              <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতায় বিশ্বস্ততার সাথে
              সেবা দিয়ে আসছে—আপনার টাকা নিরাপদ; সার্ভিস ব্যর্থ হলে Refund
              Application Link দেওয়া হবে এবং bKash Personal ডেইলি লিমিটের কারণে
              আবেদনের পর <strong>সর্বোচ্চ ২৪ ঘণ্টার</strong> মধ্যে রিফান্ড পেয়ে
              যাবেন।{' '}
              {onOpenPolicy && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPolicy('terms');
                    }}
                    className="text-blue-700 font-semibold hover:underline cursor-pointer"
                  >
                    Terms
                  </button>
                  {' · '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPolicy('refund');
                    }}
                    className="text-blue-700 font-semibold hover:underline cursor-pointer"
                  >
                    Refund Policy
                  </button>
                </>
              )}
            </p>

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
                disabled={
                  submitting || !isVerifiedBuyer || (isWalletMethod && !hasEnoughBalance)
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isWalletMethod
                    ? `Pay Instantly (৳${totalAmount})`
                    : `Submit Order (৳${totalAmount})`}
                </span>
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>,
    document.body
  );
};
