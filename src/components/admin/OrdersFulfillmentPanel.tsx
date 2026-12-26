import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Gift,
  KeyRound,
  Link2,
  Loader2,
  Printer,
  RefreshCcw,
  Send,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  buildRefundApplicationUrl,
  creditOrderReferralBonusAdmin,
  deliverProductOrderWithLicenseAdmin,
  updateOrderSoftwareDownloadAdmin,
  updateOrderTrackingAdmin,
} from '../../services/storeService';
import {
  getMfsChannelMeta,
  getPaymentMethodMode,
  SCHEMA_LIMITS,
  type OrderCategory,
  type OrderRecord,
  type OrderStatus,
  type ProductLicenseRecord,
  type ProductServerLinkRecord,
  type StoreProductRecord,
  type StoreSettings,
} from '../../types/bookStore';
import { PrintableInvoiceModal } from '../PrintableInvoiceModal';
import { AdminSearchBar, AdminSubjectHeader } from './AdminShared';

interface OrdersFulfillmentPanelProps {
  orders: OrderRecord[];
  productLicenses: ProductLicenseRecord[];
  settings: StoreSettings;
  pendingByCategory: Record<'all' | OrderCategory, number>;
  pendingCount: number;
  inProgressRemoteCount: number;
  orderFilter: 'all' | OrderStatus;
  onOrderFilterChange: (next: 'all' | OrderStatus) => void;
  categoryFilter: 'all' | OrderCategory;
  onCategoryFilterChange: (next: 'all' | OrderCategory) => void;
  searchTerm: string;
  onSearchTermChange: (next: string) => void;
  processingOrderId: string | null;
  orderNotes: Record<string, string>;
  onOrderNoteChange: (orderId: string, val: string) => void;
  copiedText: string | null;
  onCopy: (text: string) => void;
  onApproveOrder: (order: OrderRecord, forceBothBooksFree?: boolean) => void;
  onRemoteStatus: (
    order: OrderRecord,
    status: 'in_progress' | 'completed' | 'rejected'
  ) => void;
  onProductOrderStatus: (
    order: OrderRecord,
    status: 'approved' | 'in_progress' | 'completed' | 'rejected'
  ) => void;
  onMarkServiceFailed: (order: OrderRecord) => void;
  onRejectOrder: (order: OrderRecord) => void;
  onDeleteOrder: (orderId: string) => void;
  onPreviewReaderWithToken: (tokenCode: string) => void;
  onOpenLicenseVault: () => void;
  onError: (msg: string) => void;
  storeProducts?: StoreProductRecord[];
  productServerLinks?: Record<string, ProductServerLinkRecord>;
  autoFulfillEnabled?: boolean;
  onToggleAutoFulfill?: (next: boolean) => void;
  onProcessAllAutoFulfill?: () => Promise<number>;
  processingAutoFulfill?: boolean;
}

export const OrdersFulfillmentPanel: React.FC<OrdersFulfillmentPanelProps> = ({
  orders,
  productLicenses,
  settings,
  pendingByCategory,
  pendingCount,
  inProgressRemoteCount,
  orderFilter,
  onOrderFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  searchTerm,
  onSearchTermChange,
  processingOrderId,
  orderNotes,
  onOrderNoteChange,
  copiedText,
  onCopy,
  onApproveOrder,
  onRemoteStatus,
  onProductOrderStatus,
  onMarkServiceFailed,
  onRejectOrder,
  onDeleteOrder,
  onPreviewReaderWithToken,
  onOpenLicenseVault,
  onError,
  productServerLinks = {},
  autoFulfillEnabled = true,
  onToggleAutoFulfill,
  onProcessAllAutoFulfill,
  processingAutoFulfill = false,
}) => {
  const [licenseDrafts, setLicenseDrafts] = useState<Record<string, string>>(
    {}
  );
  const [deliveringOrderId, setDeliveringOrderId] = useState<string | null>(
    null
  );
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { courierName: string; trackingNumber: string }>
  >({});
  const [savingTrackingId, setSavingTrackingId] = useState<string | null>(null);
  const [downloadDrafts, setDownloadDrafts] = useState<
    Record<
      string,
      { softwareVersion: string; deliveredDownloadUrl: string; downloadNote: string }
    >
  >({});
  const [savingDownloadOrderId, setSavingDownloadOrderId] = useState<string | null>(
    null
  );
  const [creditingRefOrderId, setCreditingRefOrderId] = useState<string | null>(
    null
  );
  const [autoFulfillResultMsg, setAutoFulfillResultMsg] = useState('');

  const availableByProductId = useMemo(() => {
    const map = new Map<string, ProductLicenseRecord[]>();
    for (const lic of productLicenses) {
      if (lic.status !== 'available') continue;
      const list = map.get(lic.productId) ?? [];
      list.push(lic);
      map.set(lic.productId, list);
    }
    return map;
  }, [productLicenses]);

  const trxCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      if (o.paymentMethod === 'wallet') continue;
      const cleanTrx = o.transactionId.trim().toUpperCase();
      if (!cleanTrx || cleanTrx.startsWith('WALLET-')) continue;
      map.set(cleanTrx, (map.get(cleanTrx) ?? 0) + 1);
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (categoryFilter !== 'all' && o.orderCategory !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.buyerUid.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q) ||
        o.buyerPhone.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q) ||
        o.itemId.toLowerCase().includes(q) ||
        o.deviceInfo.toLowerCase().includes(q) ||
        o.transactionId.toLowerCase().includes(q) ||
        o.senderNumber.toLowerCase().includes(q) ||
        o.accessTokenCode.toLowerCase().includes(q) ||
        (o.deliveredLicense ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, categoryFilter, searchTerm]);

  const buildDirectTokenUrl = (tokenCode: string) =>
    `${window.location.origin}${window.location.pathname}?token=${encodeURIComponent(tokenCode)}`;

  const getEffectiveDownloadDraft = (order: OrderRecord) => {
    const existingDraft = downloadDrafts[order.id];
    const template = productServerLinks[order.itemId];
    return {
      softwareVersion:
        existingDraft?.softwareVersion ??
        (order.softwareVersion || template?.softwareVersion || ''),
      deliveredDownloadUrl:
        existingDraft?.deliveredDownloadUrl ??
        (order.deliveredDownloadUrl || template?.serverDownloadUrl || ''),
      downloadNote:
        existingDraft?.downloadNote ??
        (order.downloadNote || template?.downloadNote || ''),
    };
  };

  const handleDeliverPastedLicense = async (order: OrderRecord) => {
    const draft = (licenseDrafts[order.id] ?? '').trim();
    if (draft.length < SCHEMA_LIMITS.licenseKey.min) {
      onError(
        'অনুগ্রহ করে কমপক্ষে ৩ অক্ষরের একটি Valid Digital License Key বা লগইন তথ্য পেস্ট করুন।'
      );
      return;
    }
    const dlDraft = getEffectiveDownloadDraft(order);
    onError('');
    setDeliveringOrderId(order.id);
    try {
      await deliverProductOrderWithLicenseAdmin({
        order,
        deliveredLicense: draft,
        softwareVersion: dlDraft.softwareVersion,
        deliveredDownloadUrl: dlDraft.deliveredDownloadUrl,
        downloadNote: dlDraft.downloadNote,
        nextStatus: 'completed',
        adminNote: orderNotes[order.id],
      });
      setLicenseDrafts((prev) => ({ ...prev, [order.id]: '' }));
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Failed to deliver digital license to customer account.'
      );
    } finally {
      setDeliveringOrderId(null);
    }
  };

  const handleIssueVaultLicense = async (
    order: OrderRecord,
    vaultLicense: ProductLicenseRecord
  ) => {
    const dlDraft = getEffectiveDownloadDraft(order);
    onError('');
    setDeliveringOrderId(order.id);
    try {
      await deliverProductOrderWithLicenseAdmin({
        order,
        deliveredLicense: vaultLicense.licenseKey,
        vaultLicenseId: vaultLicense.id,
        softwareVersion: dlDraft.softwareVersion,
        deliveredDownloadUrl: dlDraft.deliveredDownloadUrl,
        downloadNote: dlDraft.downloadNote,
        nextStatus: 'completed',
        adminNote:
          orderNotes[order.id]?.trim() ||
          vaultLicense.note ||
          (dlDraft.deliveredDownloadUrl
            ? 'Payment verified · Instant digital license & own-server download link delivered to Account.'
            : 'Payment verified & instant digital license delivered to your Account.'),
      });
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Failed to assign vault license to order.'
      );
    } finally {
      setDeliveringOrderId(null);
    }
  };

  const handleSaveOrderDownloadLink = async (order: OrderRecord) => {
    const dlDraft = getEffectiveDownloadDraft(order);
    const cleanUrl = dlDraft.deliveredDownloadUrl.trim();
    if (cleanUrl && !cleanUrl.startsWith('https://')) {
      onError(
        'অনুগ্রহ করে https:// দিয়ে শুরু হওয়া আপনার Own Server সফটওয়্যার ডাউনলোড লিংক দিন।'
      );
      return;
    }
    onError('');
    setSavingDownloadOrderId(order.id);
    try {
      await updateOrderSoftwareDownloadAdmin({
        order,
        softwareVersion: dlDraft.softwareVersion,
        deliveredDownloadUrl: cleanUrl,
        downloadNote: dlDraft.downloadNote,
        adminNote: orderNotes[order.id],
      });
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Failed to share own-server software link.'
      );
    } finally {
      setSavingDownloadOrderId(null);
    }
  };

  const handleSaveTracking = async (order: OrderRecord) => {
    const draft = trackingDrafts[order.id] ?? {
      courierName: order.courierName ?? '',
      trackingNumber: order.trackingNumber ?? '',
    };
    const courierName = draft.courierName.trim();
    const trackingNumber = draft.trackingNumber.trim();
    if (!courierName && !trackingNumber) {
      onError('অনুগ্রহ করে কুরিয়ারের নাম বা ট্র্যাকিং নম্বর লিখুন।');
      return;
    }
    onError('');
    setSavingTrackingId(order.id);
    try {
      await updateOrderTrackingAdmin({
        orderId: order.id,
        courierName,
        trackingNumber,
        markInProgress: order.status === 'pending' || order.status === 'approved',
        adminNote: orderNotes[order.id],
      });
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to save courier tracking.'
      );
    } finally {
      setSavingTrackingId(null);
    }
  };

  const handleCreditReferralBonus = async (order: OrderRecord) => {
    onError('');
    setCreditingRefOrderId(order.id);
    try {
      const credited = await creditOrderReferralBonusAdmin(order);
      if (!credited) {
        onError('Referral bonus already credited or ineligible.');
      }
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to credit referral bonus.'
      );
    } finally {
      setCreditingRefOrderId(null);
    }
  };

  const handleRunAutoFulfillAll = async () => {
    if (!onProcessAllAutoFulfill) return;
    onError('');
    setAutoFulfillResultMsg('');
    const count = await onProcessAllAutoFulfill();
    setAutoFulfillResultMsg(
      count > 0
        ? `Auto-delivered ${count} matching software license order(s) from Vault.`
        : 'No pending wallet software orders currently match available Vault keys.'
    );
  };

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Orders & Revenue Fulfillment"
        title="Customer Orders, Deposits & License Delivery"
        description="কাস্টমারের বই, ভিডিও কোর্স, ওয়ালেট ডিপোজিট, রিমোট সার্ভিস এবং শপ/সফটওয়্যার লাইসেন্স অর্ডার যাচাই করে অনুমোদন দিন। সফটওয়্যার অর্ডারে সরাসরি লাইসেন্স কী পেস্ট অথবা ভল্ট থেকে ১-ক্লিকে ইস্যু করলে কাস্টমারের অ্যাকাউন্টে সাথে সাথে শো করবে।"
        actions={
          <>
            {onToggleAutoFulfill && (
              <label className="inline-flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-300 rounded-md text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoFulfillEnabled}
                  onChange={(e) => onToggleAutoFulfill(e.target.checked)}
                  className="w-3.5 h-3.5 accent-emerald-700"
                />
                <Zap className="w-3.5 h-3.5 text-emerald-700" />
                <span>Auto-Deliver Wallet Keys</span>
              </label>
            )}
            {onProcessAllAutoFulfill && (
              <button
                type="button"
                disabled={processingAutoFulfill}
                onClick={() => void handleRunAutoFulfillAll()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                {processingAutoFulfill ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                <span>Process Matching Vault Orders</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenLicenseVault}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Open Digital License Vault</span>
            </button>
          </>
        }
      />

      {autoFulfillResultMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded-lg px-4 py-2.5">
          {autoFulfillResultMsg}
        </div>
      )}

      {/* Category & Status Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Orders' },
              { id: 'wallet', label: 'Wallet Deposit' },
              { id: 'book', label: 'PDF Book' },
              { id: 'course', label: 'Video Course' },
              { id: 'bundle', label: 'Combo Bundle' },
              { id: 'remote', label: 'Remote Service' },
              { id: 'product', label: 'Shop / Software' },
            ] as const
          ).map((cat) => {
            const catPending = pendingByCategory[cat.id];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryFilterChange(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{cat.label}</span>
                {catPending > 0 && (
                  <span className="font-mono text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                    +{catPending}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {(
            [
              'all',
              'pending',
              'in_progress',
              'approved',
              'completed',
              'service_failed',
              'rejected',
            ] as const
          ).map((status) => {
            const statusBadge =
              status === 'pending'
                ? pendingCount
                : status === 'in_progress'
                ? inProgressRemoteCount
                : 0;
            return (
              <button
                key={status}
                type="button"
                onClick={() => onOrderFilterChange(status)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                  orderFilter === status
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{status.replace('_', ' ')}</span>
                {statusBadge > 0 && (
                  <span
                    className={`px-1 py-0.5 rounded text-[10px] tabular-nums leading-none ${
                      status === 'pending'
                        ? 'bg-rose-600 text-white'
                        : 'bg-blue-700 text-white'
                    }`}
                  >
                    {status === 'pending' ? `+${statusBadge}` : statusBadge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar */}
      <AdminSearchBar
        value={searchTerm}
        onChange={onSearchTermChange}
        placeholder="Search orders by buyer name, email, phone, UID, Order ID, TrxID, sender, token, or license key..."
        totalCount={orders.length}
        filteredCount={filteredOrders.length}
      />

      {/* Orders List */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No matching orders found for this filter/search.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredOrders.map((order) => {
              const isPending = order.status === 'pending';
              const isInProgress = order.status === 'in_progress';
              const isApproved = order.status === 'approved';
              const isCompleted = order.status === 'completed';
              const isServiceFailed = order.status === 'service_failed';
              const isRejected = order.status === 'rejected';
              const isRemoteOrder = order.orderCategory === 'remote';
              const isProductOrder = order.orderCategory === 'product';
              const isWalletDeposit = order.orderCategory === 'wallet';
              const refundAppUrl = buildRefundApplicationUrl(order.id);
              const busy =
                processingOrderId === order.id || deliveringOrderId === order.id;
              const availableVaultList = isProductOrder
                ? availableByProductId.get(order.itemId) ?? []
                : [];
              const nextVaultLicense = availableVaultList[0];

              return (
                <div
                  key={order.id}
                  className="p-5 flex flex-col xl:flex-row xl:items-start justify-between gap-5"
                >
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="font-mono uppercase text-blue-700 font-semibold">
                        {isWalletDeposit
                          ? 'Wallet Deposit'
                          : order.orderCategory === 'course'
                          ? 'Video Course'
                          : order.orderCategory === 'bundle'
                          ? 'Combo Bundle Pack'
                          : isRemoteOrder
                          ? 'Remote Service'
                          : isProductOrder
                          ? 'Shop / Software'
                          : 'PDF Book'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span
                        className={`font-mono uppercase font-semibold ${
                          isApproved || isCompleted
                            ? 'text-emerald-700'
                            : isInProgress
                            ? 'text-blue-700'
                            : isPending
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {order.status.replace('_', ' ')}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500">
                        {order.createdAt?.toDate
                          ? order.createdAt.toDate().toLocaleString()
                          : 'Just now'}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {order.itemTitle}
                        {order.quantity && order.quantity > 1 && (
                          <span className="ml-2 font-mono text-xs text-blue-700 tabular-nums">
                            × {order.quantity} pcs
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 break-words">
                        <span className="font-semibold text-slate-800">
                          {order.buyerName}
                        </span>{' '}
                        (<span className="break-all">{order.buyerEmail}</span> ·{' '}
                        {order.buyerPhone})
                        <span className="ml-2 font-mono text-[10px] text-slate-400">
                          UID: {order.buyerUid.slice(0, 10)}
                        </span>
                      </p>
                    </div>

                    {order.deviceInfo && (
                      <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2 text-xs text-slate-800">
                        <strong className="font-mono text-[11px] uppercase text-blue-800">
                          {isProductOrder
                            ? 'Shipping / Activation Details: '
                            : 'Device & AnyDesk Info: '}
                        </strong>
                        <span className="font-medium">{order.deviceInfo}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                      <span className="inline-flex items-center gap-1.5">
                        METHOD:{' '}
                        <strong className="uppercase">
                          {order.paymentMethod}
                        </strong>
                        {order.paymentMethod !== 'wallet' &&
                          order.paymentMethod !== 'bank' && (() => {
                            const effMode =
                              order.paymentMode ??
                              getPaymentMethodMode(settings, order.paymentMethod);
                            const modeMeta = getMfsChannelMeta(
                              order.paymentMethod,
                              effMode
                            );
                            return (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                  effMode === 'payment'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : effMode === 'agent'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-blue-50 text-blue-800 border-blue-200'
                                }`}
                              >
                                {modeMeta.shortAction}
                              </span>
                            );
                          })()}
                      </span>
                      <span>
                        SENDER: <strong>{order.senderNumber}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        TRXID:{' '}
                        <strong className="text-blue-700">
                          {order.transactionId}
                        </strong>
                        {(() => {
                          const normalizedTrx = order.transactionId
                            .trim()
                            .toUpperCase();
                          const dupCount =
                            order.paymentMethod !== 'wallet' &&
                            normalizedTrx &&
                            !normalizedTrx.startsWith('WALLET-')
                              ? trxCountMap.get(normalizedTrx) ?? 0
                              : 0;
                          if (dupCount <= 1) return null;
                          return (
                            <span
                              title="এই TrxID দিয়ে একাধিক অর্ডার পাওয়া গেছে — ভালোভাবে যাচাই করুন"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-bold"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              DUPLICATE TRXID (×{dupCount})
                            </span>
                          );
                        })()}
                      </span>
                      <span className="tabular-nums">
                        AMOUNT: <strong>৳{order.amountBdt}</strong>
                      </span>
                      {order.couponCode && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <Tag className="w-3 h-3" />
                          COUPON: {order.couponCode} (-৳{order.discountBdt ?? 0})
                        </span>
                      )}
                      {order.referredByUid && (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            order.referralCredited
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          <Gift className="w-3 h-3" />
                          {order.referralCredited
                            ? 'REFERRAL CREDITED'
                            : 'HAS REFERRER'}
                        </span>
                      )}
                    </div>

                    {order.referredByUid &&
                      !order.referralCredited &&
                      (isApproved || isInProgress || isCompleted) &&
                      order.orderCategory !== 'wallet' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded px-3 py-2 text-xs">
                          <span className="text-amber-900">
                            Referrer UID:{' '}
                            <code className="font-mono font-bold">
                              {order.referredByUid.slice(0, 12)}
                            </code>{' '}
                            — eligible for wallet bonus credit.
                          </span>
                          <button
                            type="button"
                            disabled={creditingRefOrderId === order.id}
                            onClick={() => void handleCreditReferralBonus(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold rounded cursor-pointer"
                          >
                            {creditingRefOrderId === order.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Gift className="w-3 h-3" />
                            )}
                            <span>Credit Referral Bonus</span>
                          </button>
                        </div>
                      )}

                    {order.accessTokenCode && (
                      <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                        <span className="text-slate-500 font-mono">
                          ISSUED TOKEN:
                        </span>
                        <code className="font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          {order.accessTokenCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => onCopy(order.accessTokenCode)}
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          {copiedText === order.accessTokenCode ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>Copy</span>
                        </button>
                        {order.orderCategory === 'book' && (
                          <button
                            type="button"
                            onClick={() =>
                              onCopy(buildDirectTokenUrl(order.accessTokenCode))
                            }
                            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Copy Direct Link</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Show already delivered digital license */}
                    {isProductOrder && order.deliveredLicense && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase font-bold text-emerald-800">
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Delivered Digital License (Visible in Customer Account)</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => onCopy(order.deliveredLicense!)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 cursor-pointer"
                          >
                            {copiedText === order.deliveredLicense ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copy</span>
                          </button>
                        </div>
                        <pre className="font-mono text-xs font-bold text-slate-900 bg-white border border-emerald-200 rounded px-2.5 py-2 whitespace-pre-wrap break-all">
                          {order.deliveredLicense}
                        </pre>
                      </div>
                    )}

                    {/* Inline Digital License Paste & Vault Assignment for Shop/Software Orders */}
                    {isProductOrder && !isRejected && !isServiceFailed && (
                      <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <KeyRound className="w-3.5 h-3.5 text-[#0B1F4D]" />
                            <span>
                              {order.deliveredLicense
                                ? 'Update / Re-deliver Digital License Key'
                                : 'Paste Digital License Key / Credentials to Customer Account'}
                            </span>
                          </span>
                          {nextVaultLicense ? (
                            <span className="text-[11px] font-mono font-semibold text-emerald-700 tabular-nums">
                              Vault Stock Ready: {availableVaultList.length}
                            </span>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-500">
                              No stock in Vault — paste key below
                            </span>
                          )}
                        </div>

                        {nextVaultLicense && (
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
                            <div className="min-w-0 text-xs">
                              <span className="text-emerald-900 font-semibold block">
                                Next Vault Key:{' '}
                                <code className="font-mono font-bold">
                                  {nextVaultLicense.licenseKey}
                                </code>
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleIssueVaultLicense(
                                  order,
                                  nextVaultLicense
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded cursor-pointer shrink-0"
                            >
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Issue Next Vault Key &amp; Complete</span>
                            </button>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            maxLength={SCHEMA_LIMITS.deliveredLicense.max}
                            value={licenseDrafts[order.id] ?? ''}
                            onChange={(e) =>
                              setLicenseDrafts((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Paste license key or email | password | activation key..."
                            className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/25"
                          />
                          <button
                            type="button"
                            disabled={
                              busy || !(licenseDrafts[order.id] ?? '').trim()
                            }
                            onClick={() => void handleDeliverPastedLicense(order)}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded cursor-pointer shrink-0"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>Deliver Pasted License</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Specific Version & Own Server Software Download Link Sharing */}
                    {isProductOrder && !isRejected && !isServiceFailed && (() => {
                      const dlDraft = getEffectiveDownloadDraft(order);
                      const hasTemplate = Boolean(
                        productServerLinks[order.itemId]?.serverDownloadUrl
                      );
                      return (
                        <div className="bg-indigo-50/70 border border-indigo-200 rounded-md p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                              <Download className="w-3.5 h-3.5 text-indigo-700" />
                              <span>
                                Specific Version &amp; Own Server Download Link
                              </span>
                            </span>
                            {order.deliveredDownloadUrl ? (
                              <span className="text-[11px] font-mono font-bold text-emerald-700">
                                Shared in Customer My Orders
                              </span>
                            ) : hasTemplate ? (
                              <span className="text-[11px] font-mono font-semibold text-indigo-700">
                                Product Server Link Pre-filled
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono text-slate-500">
                                Optional · Specific Build URL
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <input
                              type="text"
                              maxLength={SCHEMA_LIMITS.softwareVersion.max}
                              value={dlDraft.softwareVersion}
                              onChange={(e) =>
                                setDownloadDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...dlDraft,
                                    softwareVersion: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Version (e.g. v2026.04.12 x64)"
                              className="sm:col-span-4 px-3 py-1.5 text-xs font-mono bg-white border border-indigo-200 rounded"
                            />
                            <input
                              type="url"
                              maxLength={SCHEMA_LIMITS.deliveredDownloadUrl.max}
                              value={dlDraft.deliveredDownloadUrl}
                              onChange={(e) =>
                                setDownloadDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...dlDraft,
                                    deliveredDownloadUrl: e.target.value,
                                  },
                                }))
                              }
                              placeholder="https://files.yourdomain.com/build.zip"
                              className="sm:col-span-8 px-3 py-1.5 text-xs font-mono bg-white border border-indigo-200 rounded"
                            />
                            <input
                              type="text"
                              maxLength={SCHEMA_LIMITS.downloadNote.max}
                              value={dlDraft.downloadNote}
                              onChange={(e) =>
                                setDownloadDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: {
                                    ...dlDraft,
                                    downloadNote: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Optional note / archive password / install tip"
                              className="sm:col-span-9 px-3 py-1.5 text-xs bg-white border border-indigo-200 rounded"
                            />
                            <button
                              type="button"
                              disabled={savingDownloadOrderId === order.id || busy}
                              onClick={() => void handleSaveOrderDownloadLink(order)}
                              className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded cursor-pointer"
                            >
                              {savingDownloadOrderId === order.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {order.deliveredDownloadUrl
                                  ? 'Update Link'
                                  : 'Share Link'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Courier Dispatch & Tracking Editor for Physical Hardware / Product Orders */}
                    {isProductOrder && !isRejected && !isServiceFailed && (
                      <div className="bg-blue-50/60 border border-blue-200 rounded-md p-3.5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#0B1F4D]">
                            <Truck className="w-3.5 h-3.5" />
                            <span>Courier Dispatch &amp; Tracking Reference</span>
                          </span>
                          {order.trackingNumber && (
                            <span className="font-mono text-[11px] font-semibold text-blue-800">
                              Active: {order.courierName || 'Courier'} ·{' '}
                              {order.trackingNumber}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input
                            type="text"
                            maxLength={SCHEMA_LIMITS.courierName.max}
                            value={
                              trackingDrafts[order.id]?.courierName ??
                              order.courierName ??
                              ''
                            }
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  courierName: e.target.value,
                                  trackingNumber:
                                    prev[order.id]?.trackingNumber ??
                                    order.trackingNumber ??
                                    '',
                                },
                              }))
                            }
                            placeholder="Courier (e.g. Steadfast / Pathao)"
                            className="sm:col-span-4 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded"
                          />
                          <input
                            type="text"
                            maxLength={SCHEMA_LIMITS.trackingNumber.max}
                            value={
                              trackingDrafts[order.id]?.trackingNumber ??
                              order.trackingNumber ??
                              ''
                            }
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  courierName:
                                    prev[order.id]?.courierName ??
                                    order.courierName ??
                                    '',
                                  trackingNumber: e.target.value,
                                },
                              }))
                            }
                            placeholder="Parcel Tracking ID / CN Number"
                            className="sm:col-span-5 px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                          />
                          <button
                            type="button"
                            disabled={savingTrackingId === order.id}
                            onClick={() => void handleSaveTracking(order)}
                            className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded cursor-pointer"
                          >
                            {savingTrackingId === order.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Truck className="w-3.5 h-3.5" />
                            )}
                            <span>Save Tracking &amp; Ship</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {(isPending ||
                      isInProgress ||
                      (isApproved && !isWalletDeposit)) && (
                      <input
                        type="text"
                        maxLength={280}
                        value={orderNotes[order.id] ?? ''}
                        onChange={(e) =>
                          onOrderNoteChange(order.id, e.target.value)
                        }
                        placeholder={
                          isRemoteOrder
                            ? 'Note to buyer (e.g. Ready on AnyDesk / Failure reason)'
                            : 'Optional admin note to buyer'
                        }
                        className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    )}

                    {isServiceFailed && !isWalletDeposit && (() => {
                      const refundMessage = `আসসালামু আলাইকুম, আপনার সার্ভিসটি সম্পন্ন করতে ব্যর্থ হওয়ায় আন্তরিকভাবে দুঃখিত। নিচের লিংক থেকে রিফান্ডের আবেদন করুন:\n${refundAppUrl}\n\nনিশ্চিন্ত থাকুন—আল আমিন হার্ডওয়্যার একাডেমি ১৫+ বছরের মোবাইল সার্ভিসিং ও ৮ বছরের অনলাইন সেবার অভিজ্ঞতা নিয়ে সততা ও বিশ্বস্ততার সাথে সেবা দিয়ে আসছে। আপনার টাকা সম্পূর্ণ নিরাপদ এবং অবশ্যই ফেরত পাবেন। bKash Personal অ্যাকাউন্টে দৈনিক লিমিট থাকার কারণে রিফান্ড আবেদনের পর সর্বোচ্চ ২৪ ঘণ্টা পর্যন্ত সময় লাগতে পারে (লিমিট পূর্ণ হয়ে থাকলে রিসেটের সাথে সাথেই পাঠিয়ে দেওয়া হবে)।`;
                      return (
                        <div className="bg-rose-50 border border-rose-200 rounded px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-rose-800 font-medium">
                            Service Failed — Refund Link Active (২৪ ঘণ্টা সময়সীমা)
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onCopy(refundAppUrl)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-rose-300 rounded text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer"
                            >
                              {copiedText === refundAppUrl ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Link2 className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {copiedText === refundAppUrl
                                  ? 'Link Copied'
                                  : 'Copy Refund Link'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onCopy(refundMessage)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white rounded font-semibold cursor-pointer"
                            >
                              {copiedText === refundMessage ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {copiedText === refundMessage
                                  ? 'Message Copied'
                                  : 'Copy Link + 24h Notice'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Right Action Column */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 xl:max-w-xs xl:justify-end">
                    {isRemoteOrder ? (
                      <>
                        {!isInProgress && !isCompleted && !isServiceFailed && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onRemoteStatus(order, 'in_progress')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Wrench className="w-3.5 h-3.5" />
                            )}
                            <span>Start Remote Work</span>
                          </button>
                        )}
                        {!isCompleted && !isServiceFailed && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onRemoteStatus(order, 'completed')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Completed</span>
                          </button>
                        )}
                      </>
                    ) : isProductOrder ? (
                      <>
                        {isPending && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onProductOrderStatus(order, 'approved')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verify Payment</span>
                          </button>
                        )}
                        {!isInProgress &&
                          !isCompleted &&
                          !isServiceFailed &&
                          !isRejected && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                onProductOrderStatus(order, 'in_progress')
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Dispatched / Processing</span>
                            </button>
                          )}
                        {!isCompleted && !isServiceFailed && !isRejected && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onProductOrderStatus(order, 'completed')
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Completed</span>
                          </button>
                        )}
                      </>
                    ) : (
                      !isApproved &&
                      !isServiceFailed && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onApproveOrder(order)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
                          >
                            {busy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                            <span>
                              {isWalletDeposit
                                ? `Approve & Add ৳${order.amountBdt}`
                                : order.orderCategory === 'course'
                                ? 'Approve & Unlock Course'
                                : order.orderCategory === 'bundle'
                                ? 'Approve & Unlock Bundle'
                                : settings.comboFreeBookEnabled &&
                                  (order.itemId === 'main-hardware-book' ||
                                    order.itemId === 'software-repair-book')
                                ? 'Approve (HW + SW Free)'
                                : 'Approve & Issue Token'}
                            </span>
                          </button>

                          {order.orderCategory === 'book' &&
                            (order.itemId === 'main-hardware-book' ||
                              order.itemId === 'software-repair-book') &&
                            !settings.comboFreeBookEnabled && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onApproveOrder(order, true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#062E2B] hover:bg-[#0A4742] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>+ HW/SW 2nd Book Free</span>
                              </button>
                            )}
                        </div>
                      )
                    )}

                    {!isWalletDeposit &&
                      !isCompleted &&
                      !isServiceFailed &&
                      !isRejected && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onMarkServiceFailed(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          <RefreshCcw className="w-3.5 h-3.5" />
                          <span>Service Failed</span>
                        </button>
                      )}

                    {isPending && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRejectOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}

                    {isApproved &&
                      order.orderCategory === 'book' &&
                      order.accessTokenCode && (
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewReaderWithToken(order.accessTokenCode)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-blue-700" />
                          <span>Test Token</span>
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#0B1F4D]" />
                      <span>Print Receipt</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDeleteOrder(order.id)}
                      title="Delete order / log"
                      className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <PrintableInvoiceModal
        order={invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
      />
    </div>
  );
};
