import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Loader2,
  LogIn,
  Minus,
  Plus,
  ShoppingCart,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  computeCouponDiscount,
  createOrder,
  getStoredReferrerUid,
  payOrderWithWallet,
  validateCouponCode,
} from '../services/storeService';
import {
  getMfsChannelMeta,
  getPaymentMethodMode,
  SCHEMA_LIMITS,
  type CartItem,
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

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  user: User | null;
  wallet: WalletRecord | null;
  settings: StoreSettings;
  onClose: () => void;
  onUpdateQuantity: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onSignIn: () => Promise<void>;
  onGoToWallet: () => void;
  onSuccessOrder: () => void;
}

const PAYMENT_OPTIONS: Array<{
  id: Exclude<PaymentMethod, 'wallet'>;
  label: string;
}> = [
  { id: 'bkash', label: 'bKash' },
  { id: 'nagad', label: 'Nagad' },
  { id: 'rocket', label: 'Rocket' },
  { id: 'bank', label: 'Bank' },
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  user,
  wallet,
  settings,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onSignIn,
  onGoToWallet,
  onSuccessOrder,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [deliveryDetails, setDeliveryDetails] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  useEffect(() => {
    if (user?.displayName && !buyerName) {
      setBuyerName(user.displayName);
    }
  }, [user, buyerName]);

  useEffect(() => {
    if (!open) {
      setErrorMsg('');
      setSuccessMsg('');
      setCouponError('');
    }
  }, [open]);

  const totalUnits = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );
  const subtotalAmountBdt = useMemo(
    () => items.reduce((sum, i) => sum + i.priceBdt * i.quantity, 0),
    [items]
  );
  const discountedItem = useMemo(() => {
    if (!appliedCoupon || items.length === 0) return null;
    const eligible = items
      .filter((i) => i.priceBdt * i.quantity >= appliedCoupon.minOrderBdt)
      .sort((a, b) => b.priceBdt * b.quantity - a.priceBdt * a.quantity);
    return eligible[0] ?? null;
  }, [appliedCoupon, items]);

  const discountBdt = useMemo(() => {
    if (!appliedCoupon || !discountedItem) return 0;
    return computeCouponDiscount(
      discountedItem.priceBdt * discountedItem.quantity,
      appliedCoupon
    );
  }, [appliedCoupon, discountedItem]);

  const totalAmountBdt = useMemo(() => {
    if (items.length === 0) return 0;
    return items.reduce((sum, item) => {
      const rawTotal = item.priceBdt * item.quantity;
      const applyHere = Boolean(
        appliedCoupon &&
          discountedItem?.productId === item.productId &&
          discountBdt > 0
      );
      return sum + (applyHere ? Math.max(1, rawTotal - discountBdt) : rawTotal);
    }, 0);
  }, [items, appliedCoupon, discountedItem, discountBdt]);

  const hasHardwareCourierItem = useMemo(
    () => items.some((i) => i.deliveryType === 'courier'),
    [items]
  );
  const hasSoftwareItem = useMemo(
    () => items.some((i) => i.productCategory === 'software_license'),
    [items]
  );

  const prevOpenRef = useRef(false);
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = open;
    if (open && !wasOpen) {
      const currentBalance = wallet?.balanceBdt ?? 0;
      setPaymentMethod(currentBalance >= totalAmountBdt ? 'wallet' : 'bkash');
    }
  }, [open, wallet?.balanceBdt, totalAmountBdt]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const isWalletPayment = paymentMethod === 'wallet';
  const walletBalance = wallet?.balanceBdt ?? 0;
  const hasEnoughWallet = walletBalance >= totalAmountBdt;
  const referredByUid = getStoredReferrerUid(user?.uid);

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
      default:
        return '';
    }
  };

  const activeMfsMeta = getMfsChannelMeta(
    paymentMethod,
    getPaymentMethodMode(settings, paymentMethod)
  );

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!user || !user.emailVerified) {
      setCouponError('Please sign in with verified Gmail first to apply a coupon.');
      return;
    }
    if (!couponInput.trim()) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    const maxItemTotal = items.reduce(
      (maxVal, it) => Math.max(maxVal, it.priceBdt * it.quantity),
      0
    );
    setCheckingCoupon(true);
    try {
      const res = await validateCouponCode({
        rawCode: couponInput,
        category: 'product',
        basePriceBdt: maxItemTotal,
      });
      if (!res.valid || !res.coupon) {
        setAppliedCoupon(null);
        setCouponError(res.reason || 'Coupon is not valid for these cart items.');
      } else {
        setAppliedCoupon(res.coupon);
        setCouponInput(res.coupon.code);
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(
        err instanceof Error ? err.message : 'Unable to validate coupon.'
      );
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || items.length === 0) return;

    if (!user || !user.emailVerified) {
      await onSignIn();
      return;
    }

    const cleanDelivery = deliveryDetails
      .trim()
      .slice(0, SCHEMA_LIMITS.deviceInfo.max);
    if (cleanDelivery.length < 3) {
      setErrorMsg(
        hasHardwareCourierItem
          ? 'Please enter your Courier Delivery Address (and Software Account ID if applicable).'
          : 'Please enter your Software Account Email / Username for license activation.'
      );
      return;
    }

    const snapshotItems = [...items];
    const targetCoupon = appliedCoupon;
    const targetDiscountItemId = discountedItem?.productId ?? null;
    const targetDiscountBdt = discountBdt;
    let completedCount = 0;

    setErrorMsg('');
    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (isWalletPayment) {
        if (!hasEnoughWallet) {
          throw new Error(
            `Insufficient wallet balance (৳${walletBalance}). Need ৳${totalAmountBdt}.`
          );
        }
        // 1 atomic batch per cart item to satisfy firestore.rules wallet-order price invariants
        for (let idx = 0; idx < snapshotItems.length; idx++) {
          const item = snapshotItems[idx];
          const rawTotal = item.priceBdt * item.quantity;
          const applyCouponHere = Boolean(
            targetCoupon &&
              targetDiscountItemId === item.productId &&
              targetDiscountBdt > 0
          );
          await payOrderWithWallet({
            buyerUid: user.uid,
            buyerName,
            buyerEmail: user.email || '',
            buyerPhone,
            orderCategory: 'product',
            itemId: item.productId,
            itemTitle: item.title,
            quantity: item.quantity,
            ...(item.softwareVersion ? { softwareVersion: item.softwareVersion } : {}),
            deviceInfo: cleanDelivery,
            amountBdt: applyCouponHere
              ? Math.max(1, rawTotal - targetDiscountBdt)
              : rawTotal,
            ...(applyCouponHere && targetCoupon
              ? { couponCode: targetCoupon.code, discountBdt: targetDiscountBdt }
              : {}),
            ...(idx === 0 && referredByUid ? { referredByUid } : {}),
          });
          completedCount += 1;
          onRemoveItem(item.productId);
          if (applyCouponHere) {
            setAppliedCoupon(null);
            setCouponInput('');
          }
        }
        setSuccessMsg(
          `${snapshotItems.length}টি আইটেম Wallet ব্যালেন্স দিয়ে অর্ডার সম্পন্ন হয়েছে! লাইসেন্স অ্যাক্টিভেশন ও সার্ভার ডাউনলোড লিংক My Orders-এ দেখা যাবে।`
        );
      } else {
        for (let idx = 0; idx < snapshotItems.length; idx++) {
          const item = snapshotItems[idx];
          const rawTotal = item.priceBdt * item.quantity;
          const applyCouponHere = Boolean(
            targetCoupon &&
              targetDiscountItemId === item.productId &&
              targetDiscountBdt > 0
          );
          await createOrder({
            buyerUid: user.uid,
            buyerName,
            buyerEmail: user.email || '',
            buyerPhone,
            orderCategory: 'product',
            itemId: item.productId,
            itemTitle: item.title,
            quantity: item.quantity,
            ...(item.softwareVersion ? { softwareVersion: item.softwareVersion } : {}),
            deviceInfo: cleanDelivery,
            paymentMethod,
            paymentMode:
              paymentMethod === 'bank'
                ? 'payment'
                : getPaymentMethodMode(settings, paymentMethod),
            senderNumber,
            transactionId,
            amountBdt: applyCouponHere
              ? Math.max(1, rawTotal - targetDiscountBdt)
              : rawTotal,
            ...(applyCouponHere && targetCoupon
              ? { couponCode: targetCoupon.code, discountBdt: targetDiscountBdt }
              : {}),
            ...(idx === 0 && referredByUid ? { referredByUid } : {}),
          });
          completedCount += 1;
          onRemoveItem(item.productId);
          if (applyCouponHere) {
            setAppliedCoupon(null);
            setCouponInput('');
          }
        }
        setSuccessMsg(
          `আপনার ${snapshotItems.length}টি আইটেমের অর্ডার (TrxID: ${transactionId.toUpperCase()}) জমা হয়েছে। অ্যাডমিন যাচাই করে শীঘ্রই লাইসেন্স অ্যাক্টিভেট / কুরিয়ার পাঠিয়ে দেবেন।`
        );
      }
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setTransactionId('');
      setSenderNumber('');
    } catch (err) {
      const baseErr =
        err instanceof Error ? err.message : 'Could not complete cart checkout.';
      setErrorMsg(
        completedCount > 0
          ? `${completedCount}টি আইটেম ইতিমধ্যেই সফলভাবে অর্ডার হয়েছে ও কার্ট থেকে সরানো হয়েছে। বাকি আইটেমে সমস্যা হয়েছে: ${baseErr}`
          : baseErr
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[115] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart & Payment Popup"
    >
      <div className="w-full max-w-xl bg-white max-h-[90dvh] rounded-2xl flex flex-col border border-slate-200 overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#0B1F4D] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-5 h-5 text-blue-200" />
            <div>
              <h2 className="text-base font-bold leading-none">
                Shop Cart ({totalUnits})
              </h2>
              <p className="text-[11px] font-mono text-blue-200 mt-1">
                Software Licenses &amp; Hardware Tools
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-blue-100 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {successMsg ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <p className="text-sm text-emerald-950 font-medium leading-relaxed">
                  {successMsg}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSuccessOrder();
                  }}
                  className="min-h-[44px] px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  Open My Orders
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-md cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                আপনার কার্ট এখন খালি
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                সফটওয়্যার লাইসেন্স অথবা রিপেয়ার টুলস কার্টে যুক্ত করে একসাথে অর্ডার করুন।
              </p>
            </div>
          ) : (
            <>
              {/* Cart Items List */}
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="p-3.5 bg-white flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="block text-[10px] font-mono uppercase text-blue-700 font-bold">
                        {item.brand} ·{' '}
                        {item.productCategory === 'software_license'
                          ? 'Software'
                          : 'Hardware'}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {item.title}
                      </p>
                      {item.softwareVersion && (
                        <span className="inline-block px-1.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-800 rounded font-mono text-[10px] font-semibold">
                          Build: {item.softwareVersion}
                        </span>
                      )}
                      <p className="text-xs font-mono text-slate-600 tabular-nums">
                        ৳{item.priceBdt.toLocaleString()} × {item.quantity} ={' '}
                        <strong className="text-slate-900">
                          ৳{(item.priceBdt * item.quantity).toLocaleString()}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.productId, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="w-8 h-8 inline-flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-mono font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.productId,
                              Math.min(
                                SCHEMA_LIMITS.orderQuantity.max,
                                item.quantity + 1
                              )
                            )
                          }
                          aria-label="Increase quantity"
                          className="w-8 h-8 inline-flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        className="inline-flex items-center gap-1 text-[11px] text-rose-700 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Coupon Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-mono uppercase font-semibold text-slate-700">
                    <Tag className="w-3.5 h-3.5 text-[#0B1F4D]" />
                    <span>Promo Coupon</span>
                  </span>
                  {discountBdt > 0 && (
                    <span className="font-mono font-bold text-emerald-700">
                      -৳{discountBdt.toLocaleString()}
                    </span>
                  )}
                </div>
                {appliedCoupon && discountedItem ? (
                  <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded px-3 py-2 text-xs">
                    <span className="text-emerald-900 truncate">
                      <strong className="font-mono">{appliedCoupon.code}</strong> applied to{' '}
                      {discountedItem.title}
                    </span>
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
                      placeholder="Promo code (e.g. SAVE50)"
                      className="flex-1 min-w-0 px-3 py-2 text-xs font-mono uppercase bg-white border border-slate-300 rounded-md"
                    />
                    <button
                      type="button"
                      disabled={checkingCoupon}
                      onClick={() => void handleApplyCoupon()}
                      className="px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                    >
                      {checkingCoupon ? '...' : 'Apply'}
                    </button>
                  </div>
                )}
                {couponError && (
                  <p className="text-[11px] text-rose-700">{couponError}</p>
                )}
              </div>

              {/* Order Total */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-slate-600 font-semibold">
                  Cart Total ({totalUnits} items)
                </span>
                <div className="text-right">
                  {discountBdt > 0 && (
                    <span className="block text-[11px] font-mono text-slate-400 line-through">
                      ৳{subtotalAmountBdt.toLocaleString()}
                    </span>
                  )}
                  <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                    ৳{totalAmountBdt.toLocaleString()}
                  </span>
                </div>
              </div>

              {!user || !user.emailVerified ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center space-y-3">
                  <p className="text-xs text-slate-700">
                    কার্ট অর্ডার কনফার্ম করতে আগে ভেরিফাইড অ্যাকাউন্টে সাইন ইন করুন।
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Sign In to Checkout</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCheckout} className="space-y-4">
                  {/* Payment Method */}
                  <div>
                    <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-2">
                      Payment Method
                    </label>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('wallet')}
                      className={`w-full mb-2 p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${getPaymentMethodAccentClasses(
                        'wallet',
                        isWalletPayment
                      )}`}
                    >
                      <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold">
                        <PaymentMethodLogo
                          method="wallet"
                          size="sm"
                          className={isWalletPayment ? 'ring-white/60 ring-2' : ''}
                        />
                        <span>Academy Wallet Balance</span>
                      </span>
                      <span className="font-mono text-xs font-bold tabular-nums">
                        ৳{walletBalance.toLocaleString()}
                      </span>
                    </button>

                    <div className="grid grid-cols-4 gap-1.5">
                      {PAYMENT_OPTIONS.map((opt) => {
                        const active = paymentMethod === opt.id;
                        const modeLabel = getMfsChannelMeta(
                          opt.id,
                          getPaymentMethodMode(settings, opt.id)
                        ).shortAction;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPaymentMethod(opt.id)}
                            className={`min-h-[68px] px-1.5 py-2 rounded-lg border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${getPaymentMethodAccentClasses(
                              opt.id,
                              active
                            )}`}
                          >
                            <PaymentMethodLogo
                              method={opt.id}
                              size="sm"
                              className={active ? 'ring-white/60 ring-2' : ''}
                            />
                            <span className="block text-[11px] font-bold leading-tight">
                              {opt.label}
                            </span>
                            <span
                              className={`block text-[9px] truncate w-full leading-tight ${
                                active ? 'text-white/85' : 'text-slate-500'
                              }`}
                            >
                              {modeLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isWalletPayment ? (
                    !hasEnoughWallet && (
                      <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-900 space-y-2">
                        <p>
                          Need <strong>৳{totalAmountBdt}</strong> in Wallet
                          (Current: <strong>৳{walletBalance}</strong>).
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onGoToWallet();
                          }}
                          className="px-3 py-1.5 bg-amber-700 text-white font-semibold rounded cursor-pointer"
                        >
                          Deposit Funds to Wallet
                        </button>
                      </div>
                    )
                  ) : (
                    <PaymentChannelGuide
                      paymentMethod={paymentMethod as Exclude<PaymentMethod, 'wallet'>}
                      amountBdt={totalAmountBdt}
                      accountNumber={getAccountNumber()}
                      settings={settings}
                      compact
                    />
                  )}

                  {/* Buyer + Delivery Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name *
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
                        WhatsApp / Phone *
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
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {hasHardwareCourierItem && hasSoftwareItem
                        ? 'Software Account ID & Courier Delivery Address *'
                        : hasHardwareCourierItem
                        ? 'Courier Delivery Address (District / Thana / Full Address) *'
                        : 'Software Tool Username / Registered Email (or PC Info) *'}
                    </label>
                    <textarea
                      rows={2}
                      required
                      minLength={3}
                      maxLength={SCHEMA_LIMITS.deviceInfo.max}
                      value={deliveryDetails}
                      onChange={(e) => setDeliveryDetails(e.target.value)}
                      placeholder={
                        hasHardwareCourierItem
                          ? 'Full courier address + registered software tool email/username if ordering software'
                          : 'e.g. UnlockTool/Borneo Username or Email for instant activation'
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>

                  {!isWalletPayment && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Sender {paymentMethod.toUpperCase()} *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={4}
                          maxLength={40}
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                        />
                      </div>
                      <TrxIdPasteInput
                        value={transactionId}
                        onChange={setTransactionId}
                        actionLabel={activeMfsMeta.shortAction}
                      />
                    </div>
                  )}

                  <LegalComplianceNotice variant="compact" />

                  {errorMsg && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-md px-3.5 py-2.5 text-xs">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || (isWalletPayment && !hasEnoughWallet)}
                    className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-sm font-bold rounded-md transition-colors cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isWalletPayment
                        ? `Pay ৳${totalAmountBdt.toLocaleString()} from Wallet`
                        : `Submit Order · ৳${totalAmountBdt.toLocaleString()}`}
                    </span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
