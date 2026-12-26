import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  LogIn,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  Play,
  Printer,
  ReceiptText,
  RefreshCcw,
  Search,
  Tag,
  Truck,
  Wallet,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { buildRefundApplicationUrl } from '../services/storeService';
import {
  formatSupportContact,
  IPHONE_BOOK_ITEM_ID,
  IPHONE_TOTAL_BOOK_PAGES,
  SOFTWARE_BOOK_ITEM_ID,
  SOFTWARE_TOTAL_BOOK_PAGES,
  TOTAL_BOOK_PAGES,
  type OrderRecord,
  type RefundRequestRecord,
} from '../types/bookStore';
import { PrintableInvoiceModal } from './PrintableInvoiceModal';

interface MyOrdersPanelProps {
  user: User | null;
  orders: OrderRecord[];
  refundRequests?: RefundRequestRecord[];
  whatsappNumber: string;
  onSignIn: () => void;
  onOpenCheckout: () => void;
  onOpenWallet: () => void;
  onOpenReaderWithToken: (tokenCode: string) => void;
  onOpenCourse: (courseId: string) => void;
  onOpenRefundForOrder?: (orderId: string) => void;
  embedded?: boolean;
}

export const MyOrdersPanel: React.FC<MyOrdersPanelProps> = ({
  user,
  orders,
  refundRequests = [],
  whatsappNumber,
  onSignIn,
  onOpenCheckout,
  onOpenWallet,
  onOpenReaderWithToken,
  onOpenCourse,
  onOpenRefundForOrder,
  embedded = false,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'issues'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'book' | 'product' | 'course' | 'remote' | 'wallet'
  >('all');
  const refundByOrderId = new Map(refundRequests.map((r) => [r.orderId, r]));

  const statusCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let issues = 0;
    for (const o of orders) {
      if (o.status === 'pending' || o.status === 'in_progress') pending++;
      else if (o.status === 'approved' || o.status === 'completed') approved++;
      else if (o.status === 'rejected' || o.status === 'service_failed')
        issues++;
    }
    return { all: orders.length, pending, approved, issues };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        statusFilter === 'pending' &&
        o.status !== 'pending' &&
        o.status !== 'in_progress'
      ) {
        return false;
      }
      if (
        statusFilter === 'approved' &&
        o.status !== 'approved' &&
        o.status !== 'completed'
      ) {
        return false;
      }
      if (
        statusFilter === 'issues' &&
        o.status !== 'rejected' &&
        o.status !== 'service_failed'
      ) {
        return false;
      }
      if (categoryFilter !== 'all') {
        const cat = o.orderCategory || 'book';
        if (categoryFilter === 'book') {
          if (cat !== 'book' && cat !== 'bundle') return false;
        } else if (cat !== categoryFilter) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          o.id,
          o.itemTitle,
          o.transactionId,
          o.accessTokenCode,
          o.deliveredLicense,
          o.softwareVersion,
          o.orderCategory,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [orders, searchQuery, statusFilter, categoryFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  const handleCopyToken = async (tokenCode: string) => {
    try {
      await navigator.clipboard.writeText(tokenCode);
      setCopiedId(tokenCode);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10">
          <ReceiptText className="w-10 h-10 text-slate-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Sign In to View Your Orders & Access Tokens
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            আপনার ওয়ালেট ডিপোজিট, বই, ভিডিও কোর্স বা রিমোট সার্ভিসের অর্ডার
            স্ট্যাটাস ও টোকেন দেখতে ভেরিফাইড Gmail (OTP লিংক বা পাসওয়ার্ড) দিয়ে
            সাইন ইন করুন।
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Gmail / OTP</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenReaderWithToken('')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-blue-700" />
              <span>Enter Token Directly</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={
        embedded
          ? 'space-y-6'
          : 'max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10'
      }
    >
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1">
              Customer Portal
            </p>
            <h2 className="text-2xl font-bold text-slate-900">
              My Orders, Deposits & Access Tokens
            </h2>
            <p className="text-sm text-slate-600">
              Signed in as{' '}
              <span className="font-medium text-slate-900">{user.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={onOpenWallet}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Wallet className="w-4 h-4 text-blue-700" />
              <span>My Wallet</span>
            </button>
            <button
              type="button"
              onClick={onOpenCheckout}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <span>Buy Hardware Book</span>
            </button>
          </div>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <BookOpen className="w-9 h-9 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            No Orders Found Yet
          </h3>
          <p className="text-sm text-slate-600 mb-5">
            আগে Wallet-এ ডিপোজিট করুন (অ্যাডমিন অনুমোদন দিলে ব্যালেন্স অটো যোগ
            হবে), তারপর বই, অনলাইন ভিডিও কোর্স বা রিমোট সার্ভিস অর্ডার করুন।
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Open Wallet & Deposit
            </button>
            <button
              type="button"
              onClick={() => onOpenReaderWithToken('')}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Open Token Reader
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Compact Search & Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by order ID, product, TrxID, token or license..."
                  className="w-full min-h-[40px] pl-9 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(
                    e.target.value as
                      | 'all'
                      | 'book'
                      | 'product'
                      | 'course'
                      | 'remote'
                      | 'wallet'
                  )
                }
                aria-label="Filter by category"
                className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer shrink-0"
              >
                <option value="all">All Categories</option>
                <option value="book">Books &amp; Bundles</option>
                <option value="product">Shop &amp; Software</option>
                <option value="course">Video Courses</option>
                <option value="remote">Remote Services</option>
                <option value="wallet">Wallet Deposits</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
                {(
                  [
                    { id: 'all', label: `All (${statusCounts.all})` },
                    { id: 'pending', label: `Pending (${statusCounts.pending})` },
                    {
                      id: 'approved',
                      label: `Approved (${statusCounts.approved})`,
                    },
                    { id: 'issues', label: `Issues (${statusCounts.issues})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`min-h-[32px] px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <Search className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-semibold text-slate-900">
                No matching orders found
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                আপনার সার্চ বা ফিল্টারের সাথে কোনো অর্ডার মেলেনি।
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[38px] px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Show All Orders
              </button>
            </div>
          ) : (
            filteredOrders.map((order) => {
            const isApprovedToken =
              order.status === 'approved' && Boolean(order.accessTokenCode);
            const hasDeliveredLicense =
              order.orderCategory === 'product' &&
              Boolean(order.deliveredLicense?.trim()) &&
              (order.status === 'approved' || order.status === 'completed');
            const hasDeliveredDownload =
              order.orderCategory === 'product' &&
              Boolean(order.deliveredDownloadUrl?.trim()) &&
              (order.status === 'approved' ||
                order.status === 'in_progress' ||
                order.status === 'completed');
            const isApprovedProduct =
              order.orderCategory === 'product' && order.status === 'approved';
            const isApprovedWalletDeposit =
              order.orderCategory === 'wallet' && order.status === 'approved';
            const isInProgress = order.status === 'in_progress';
            const isCompleted = order.status === 'completed';
            const isRejected = order.status === 'rejected';
            const isServiceFailed = order.status === 'service_failed';
            const existingRefund = refundByOrderId.get(order.id);
            const refundUrl = buildRefundApplicationUrl(order.id);
            const createdLabel = order.createdAt?.toDate
              ? order.createdAt.toDate().toLocaleString()
              : 'Just now';

            const categoryLabel =
              order.orderCategory === 'wallet'
                ? 'Wallet Deposit'
                : order.orderCategory === 'course'
                ? 'Video Course'
                : order.orderCategory === 'bundle'
                ? 'Combo Bundle Pack'
                : order.orderCategory === 'remote'
                ? 'Remote Service'
                : order.orderCategory === 'product'
                ? 'Shop / Software'
                : 'PDF Book';

            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-1">
                      <span>Order #{order.id.slice(0, 8).toUpperCase()}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-blue-700 font-semibold uppercase">
                        {categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{createdLabel}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {order.itemTitle}
                      {order.quantity && order.quantity > 1 && (
                        <span className="ml-2 font-mono text-xs font-bold text-blue-700 tabular-nums">
                          × {order.quantity} pcs
                        </span>
                      )}
                      {order.softwareVersion && (
                        <span className="ml-2 inline-block px-2 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded font-mono text-[11px] font-semibold align-middle">
                          {order.softwareVersion}
                        </span>
                      )}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono font-semibold uppercase">
                    {isApprovedToken ||
                    isApprovedWalletDeposit ||
                    isApprovedProduct ||
                    isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <Check className="w-4 h-4" />
                        {isCompleted
                          ? 'Completed'
                          : isApprovedProduct
                          ? 'Verified · Preparing'
                          : 'Approved'}
                      </span>
                    ) : isInProgress ? (
                      <span className="inline-flex items-center gap-1.5 text-blue-700">
                        <Wrench className="w-4 h-4" />
                        {order.orderCategory === 'product'
                          ? 'Dispatched / Activating'
                          : 'Remote Work In Progress'}
                      </span>
                    ) : isServiceFailed ? (
                      <span className="inline-flex items-center gap-1.5 text-rose-700">
                        <RefreshCcw className="w-4 h-4" />
                        Service Failed · Refund Eligible
                      </span>
                    ) : isRejected ? (
                      <span className="inline-flex items-center gap-1.5 text-rose-700">
                        <XCircle className="w-4 h-4" />
                        Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-700">
                        <Clock className="w-4 h-4" />
                        Pending Verification
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-700 rounded normal-case font-sans font-semibold text-xs cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#0B1F4D]" />
                      <span>Print Receipt</span>
                    </button>
                  </div>
                </div>

                {order.deviceInfo && (
                  <div className="mt-4 bg-blue-50/70 border border-blue-200 rounded px-3.5 py-2.5 text-xs text-slate-800 flex items-start gap-2">
                    <MonitorSmartphone className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-mono uppercase text-[10px] text-blue-800 font-semibold block">
                        {order.orderCategory === 'product'
                          ? 'Shipping / Activation Details'
                          : 'Remote Device & Session Info'}
                      </span>
                      <span>{order.deviceInfo}</span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Method
                    </span>
                    <span className="font-semibold text-slate-900 uppercase">
                      {order.paymentMethod}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Sender / Source
                    </span>
                    <span className="font-mono font-semibold text-slate-900 break-all">
                      {order.senderNumber}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Transaction ID
                    </span>
                    <span className="font-mono font-semibold text-slate-900 break-all">
                      {order.transactionId}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Amount
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        ৳{order.amountBdt}
                      </span>
                      {order.couponCode && (order.discountBdt ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-mono text-[10px] font-semibold">
                          <Tag className="w-2.5 h-2.5" />
                          {order.couponCode} (-৳{order.discountBdt})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {(order.courierName || order.trackingNumber) && (
                  <div className="mb-3 bg-blue-50 border border-blue-200 rounded-md px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Truck className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-mono uppercase text-[10px] text-blue-800 font-bold block">
                          Courier Dispatch &amp; Live Tracking
                        </span>
                        <p className="text-slate-800 font-medium break-words">
                          Courier:{' '}
                          <strong className="text-slate-900">
                            {order.courierName || 'Standard Courier'}
                          </strong>
                          {order.trackingNumber && (
                            <>
                              {' '}
                              · Tracking ID:{' '}
                              <code className="font-mono font-bold text-[#0B1F4D]">
                                {order.trackingNumber}
                              </code>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    {order.trackingNumber && (
                      <button
                        type="button"
                        onClick={() => handleCopyToken(order.trackingNumber!)}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-white border border-blue-300 rounded text-blue-800 hover:bg-blue-100 cursor-pointer shrink-0"
                      >
                        {copiedId === order.trackingNumber ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Tracking</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                )}

                {isApprovedToken && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="block text-[11px] font-mono uppercase text-emerald-800 font-semibold">
                        Your Active Access Token
                      </span>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <code className="font-mono text-sm sm:text-lg font-bold text-slate-900 tracking-wide break-all">
                          {order.accessTokenCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyToken(order.accessTokenCode)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-white border border-emerald-300 rounded text-emerald-800 hover:bg-emerald-100 cursor-pointer shrink-0"
                        >
                          {copiedId === order.accessTokenCode ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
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
                    </div>

                    {order.orderCategory === 'course' ? (
                      <button
                        type="button"
                        onClick={() => onOpenCourse(order.itemId)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
                      >
                        <Play className="w-4 h-4" />
                        <span>Watch Video Course</span>
                      </button>
                    ) : order.orderCategory === 'bundle' ? (
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenCourse('')}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          <Play className="w-4 h-4" />
                          <span>Watch Video Courses</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReaderWithToken(order.accessTokenCode)
                          }
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#062E2B] hover:bg-[#0A4742] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Open Token Reader</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenReaderWithToken(order.accessTokenCode)
                        }
                        className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0 ${
                          order.itemId === IPHONE_BOOK_ITEM_ID
                            ? 'bg-[#1E3A5F] hover:bg-[#162C49]'
                            : order.itemId === SOFTWARE_BOOK_ITEM_ID
                            ? 'bg-[#062E2B] hover:bg-[#0A4742]'
                            : 'bg-[#0B1F4D] hover:bg-[#132F73]'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>
                          {order.itemId === IPHONE_BOOK_ITEM_ID
                            ? `Open iPhone Pro Manual (~${IPHONE_TOTAL_BOOK_PAGES} Pages)`
                            : order.itemId === SOFTWARE_BOOK_ITEM_ID
                            ? `Open Software Book (${SOFTWARE_TOTAL_BOOK_PAGES} Pages)`
                            : `Open Full Book (${TOTAL_BOOK_PAGES} Pages)`}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {hasDeliveredLicense && order.deliveredLicense && (
                  <div className="mb-3 bg-emerald-50 border border-emerald-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-emerald-800 font-bold">
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Delivered Digital License / Credentials</span>
                      </span>
                      <div className="mt-2 bg-white border border-emerald-200 rounded px-3.5 py-2.5">
                        <pre className="font-mono text-xs sm:text-sm font-bold text-slate-900 whitespace-pre-wrap break-all">
                          {order.deliveredLicense}
                        </pre>
                      </div>
                      <p className="text-[11px] text-emerald-900 mt-1.5">
                        পেমেন্ট ভেরিফিকেশন সম্পন্ন! উপরের লাইসেন্স কী / লগইন তথ্য কপি করে সরাসরি ব্যবহার করুন।
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyToken(order.deliveredLicense!)}
                      className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#062E2B] hover:bg-[#0A4742] text-white rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      {copiedId === order.deliveredLicense ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>License Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copy License</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {hasDeliveredDownload && order.deliveredDownloadUrl && (
                  <div className="mb-3 bg-indigo-50 border border-indigo-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-indigo-900 font-bold">
                          <Download className="w-3.5 h-3.5" />
                          <span>Specific Version · Own Server Software Download</span>
                        </span>
                        {order.softwareVersion && (
                          <span className="px-2 py-0.5 bg-white border border-indigo-300 text-indigo-900 rounded font-mono text-[11px] font-bold">
                            {order.softwareVersion}
                          </span>
                        )}
                      </div>
                      {order.downloadNote && (
                        <p className="text-xs text-indigo-950 font-medium break-words">
                          {order.downloadNote}
                        </p>
                      )}
                      <p className="text-[11px] text-indigo-900">
                        আমাদের নিজস্ব সার্ভার থেকে নির্দিষ্ট ভার্সনের সেটআপ ফাইলটি ডাউনলোড করে ব্যবহার করুন।
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={order.deliveredDownloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#0B1F4D] hover:bg-[#132F73] text-white rounded-md transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Download Software</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyToken(order.deliveredDownloadUrl!)}
                        className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-indigo-300 text-indigo-900 hover:bg-indigo-100 rounded-md cursor-pointer"
                      >
                        {copiedId === order.deliveredDownloadUrl ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {order.orderCategory === 'wallet' && (
                  <div className="bg-slate-50 border border-slate-200 rounded px-4 py-3 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-3">
                    <span>
                      {isApprovedWalletDeposit
                        ? `৳${order.amountBdt} আপনার ওয়ালেট ব্যালেন্সে যোগ করা হয়েছে।`
                        : isRejected
                        ? order.adminNote || 'Deposit verification failed.'
                        : 'ডিপোজিট ভেরিফিকেশনের জন্য অপেক্ষমাণ...'}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenWallet}
                      className="font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Go to Wallet
                    </button>
                  </div>
                )}

                {(order.orderCategory === 'remote' ||
                  order.orderCategory === 'product') && (
                  <div className="mt-2 bg-slate-50 border border-slate-200 rounded px-4 py-3 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <strong className="text-slate-900">
                        {isCompleted
                          ? order.orderCategory === 'product'
                            ? 'Delivered / Activated:'
                            : 'Service Completed:'
                          : isInProgress
                          ? order.orderCategory === 'product'
                            ? 'Dispatch / Activation Update:'
                            : 'Active Remote Session:'
                          : isApprovedProduct
                          ? 'Verified Order:'
                          : isRejected
                          ? 'Notice:'
                          : 'Queue Status:'}
                      </strong>{' '}
                      {order.adminNote ||
                        (order.orderCategory === 'product'
                          ? 'Waiting for admin license activation or courier dispatch update.'
                          : 'Waiting for admin verification. Keep AnyDesk & USB cable ready.')}
                    </div>
                    {(() => {
                      const contact = formatSupportContact(
                        whatsappNumber,
                        `আসসালামু আলাইকুম, আমার অর্ডার (${order.itemTitle}) নিয়ে সাহায্য চাই।`
                      );
                      return (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <a
                            href={contact.telHref}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded font-mono text-slate-800"
                          >
                            <Phone className="w-3 h-3 text-blue-700" />
                            <span>Call: {contact.displayNumber}</span>
                          </a>
                          <a
                            href={contact.whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 rounded font-mono text-emerald-800"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {order.orderCategory !== 'remote' &&
                  order.orderCategory !== 'product' &&
                  order.orderCategory !== 'wallet' &&
                  !isApprovedToken &&
                  order.adminNote && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                      <strong className="text-slate-800">Note:</strong>{' '}
                      {order.adminNote}
                    </p>
                  )}

                {isServiceFailed && order.orderCategory !== 'wallet' && (
                  <div className="mt-3 bg-rose-50 border border-rose-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <span className="block font-mono uppercase text-[11px] text-rose-800 font-bold">
                        {existingRefund
                          ? `Refund Application: ${existingRefund.status.toUpperCase()}`
                          : 'Service Failed — Refund Application Link'}
                      </span>
                      <p className="text-slate-700">
                        {existingRefund
                          ? existingRefund.adminNote ||
                            `আপনার ৳${existingRefund.amountBdt} রিফান্ড আবেদন (${existingRefund.refundTarget.toUpperCase()}) রিভিউ করা হচ্ছে।`
                          : 'সার্ভিসটি সম্পন্ন না হওয়ায় আপনি নিচের লিংক থেকে Wallet Credit অথবা bKash/Nagad/Rocket/Bank-এ রিফান্ড আবেদন করতে পারবেন।'}
                      </p>
                      <p className="text-[11px] text-rose-900 font-medium leading-relaxed">
                        নিশ্চিন্ত থাকুন—আল আমিন হার্ডওয়্যার একাডেমি{' '}
                        <strong>১৫+ বছরের মোবাইল সার্ভিসিং</strong> ও{' '}
                        <strong>৮ বছরের অনলাইন সেবার</strong> অভিজ্ঞতায় বিশ্বস্ততার
                        সাথে সেবা দিয়ে আসছে; আপনার টাকা সম্পূর্ণ নিরাপদ এবং অবশ্যই
                        ফেরত পাবেন। bKash Personal ডেইলি লিমিটের কারণে আবেদনের পর
                        সর্বোচ্চ <strong>২৪ ঘণ্টা পর্যন্ত</strong> সময় লাগতে পারে।
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyToken(refundUrl)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-rose-300 hover:bg-rose-100 text-rose-800 text-xs font-semibold rounded-md cursor-pointer"
                      >
                        {copiedId === refundUrl ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Link Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Refund Link</span>
                          </>
                        )}
                      </button>
                      {onOpenRefundForOrder && (
                        <button
                          type="button"
                          onClick={() => onOpenRefundForOrder(order.id)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <RefreshCcw className="w-3.5 h-3.5" />
                          <span>
                            {existingRefund
                              ? 'View Refund Status'
                              : 'Open Refund Application'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
          )}
        </div>
      )}

      <PrintableInvoiceModal
        order={invoiceOrder}
        whatsappNumber={whatsappNumber}
        onClose={() => setInvoiceOrder(null)}
      />
    </section>
  );
};
