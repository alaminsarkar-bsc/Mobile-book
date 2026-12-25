import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  GraduationCap,
  IdCard,
  KeyRound,
  Laptop,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  MonitorSmartphone,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  RefreshCcw,
  Send,
  Settings,
  Share2,
  ShieldAlert,
  Smartphone,
  Store,
  Trash2,
  Unlink,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  BOOK_CATALOG,
  computeTrainingFeeSummary,
  formatCustomerId,
  formatSupportContact,
  SCHEMA_LIMITS,
  TRAINING_TOTAL_FEE_BDT,
  type AccessScope,
  type AccessTokenRecord,
  type CourseRecord,
  type DeviceChangeRequestRecord,
  type DeviceChangeStatus,
  type DeviceType,
  type OrderRecord,
  type ProductLicenseRecord,
  type RefundRequestRecord,
  type RefundStatus,
  type SupportMessageRecord,
  type SupportThreadRecord,
  type TokenStatus,
  type TrainingApplicationRecord,
  type TrainingInstallmentMethod,
  type TrainingPaymentStatus,
  type TrainingStatus,
  type UserProfileExperience,
  type UserProfileRecord,
  type WalletRecord,
} from '../../types/bookStore';
import { resolveTokenAllowedBookIds } from '../../services/storeService';
import {
  AdminSearchBar,
  AdminSubjectHeader,
  ChatUserAvatar,
} from './AdminShared';
import {
  StudentIdCardModal,
  type StudentIdCardData,
} from '../StudentIdCardModal';
import { buildPublicShareUrl } from '../SharePostModal';

export interface SearchSeed {
  text: string;
  seq: number;
}

// ==================== 1. OVERVIEW WORKSPACE VIEW ====================

interface OverviewWorkspaceViewProps {
  totalRevenue: number;
  paidOrdersCount: number;
  pendingOrdersCount: number;
  inProgressRemoteCount: number;
  pendingTrainingCount: number;
  pendingRefundCount: number;
  unreadChatCount: number;
  pendingDeviceChangeCount: number;
  activeTokensCount: number;
  availableLicensesCount: number;
  assignedLicensesCount: number;
  wallets: WalletRecord[];
  orders: OrderRecord[];
  productLicenses: ProductLicenseRecord[];
  onNavigateTab: (tab: string, searchText?: string) => void;
}

export const OverviewWorkspaceView: React.FC<OverviewWorkspaceViewProps> = ({
  totalRevenue,
  paidOrdersCount,
  pendingOrdersCount,
  inProgressRemoteCount,
  pendingTrainingCount,
  pendingRefundCount,
  unreadChatCount,
  pendingDeviceChangeCount,
  activeTokensCount,
  availableLicensesCount,
  assignedLicensesCount,
  wallets,
  orders,
  productLicenses,
  onNavigateTab,
}) => {
  const totalWalletBalance = useMemo(
    () => wallets.reduce((sum, w) => sum + (Number(w.balanceBdt) || 0), 0),
    [wallets]
  );

  const recentPendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'pending').slice(0, 6),
    [orders]
  );

  const stockByProduct = useMemo(() => {
    const map = new Map<
      string,
      { title: string; available: number; assigned: number }
    >();
    for (const lic of productLicenses) {
      const curr = map.get(lic.productId) ?? {
        title: lic.productTitle,
        available: 0,
        assigned: 0,
      };
      if (lic.status === 'available') curr.available += 1;
      if (lic.status === 'assigned') curr.assigned += 1;
      map.set(lic.productId, curr);
    }
    return Array.from(map.entries());
  }, [productLicenses]);

  const queueCards = [
    {
      label: 'Pending Orders & Deposits',
      count: pendingOrdersCount,
      hint: 'Verify TrxID & issue tokens/licenses',
      tab: 'orders',
      urgent: pendingOrdersCount > 0,
    },
    {
      label: 'Digital License Stock',
      count: availableLicensesCount,
      hint: `${assignedLicensesCount} keys delivered to buyers`,
      tab: 'licenses',
      urgent: false,
    },
    {
      label: 'Live Training Pending',
      count: pendingTrainingCount,
      hint: 'Confirm ৳2,000 booking seat IDs',
      tab: 'training',
      urgent: pendingTrainingCount > 0,
    },
    {
      label: 'Unread Support Chats',
      count: unreadChatCount,
      hint: 'Students waiting for reply',
      tab: 'chat',
      urgent: unreadChatCount > 0,
    },
    {
      label: 'Device Change Requests',
      count: pendingDeviceChangeCount,
      hint: 'Approve bound PC/Mobile switches',
      tab: 'devices',
      urgent: pendingDeviceChangeCount > 0,
    },
    {
      label: 'Pending Refund Requests',
      count: pendingRefundCount,
      hint: 'Credit wallet or process payout',
      tab: 'refunds',
      urgent: pendingRefundCount > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminSubjectHeader
        subjectGroup="Executive Control Center"
        title="Operations Overview & Live Queues"
        description="এক নজরে মোট আয়, পেন্ডিং অর্ডার, ডিজিটাল লাইসেন্স ভল্ট স্টক, ট্রেইনিং অ্যাডমিশন ও কাস্টমার সাপোর্ট স্ট্যাটাস দেখুন। উপরের Global Search বারে যেকোনো ইউজারের নাম, ইমেইল, ফোন বা TrxID লিখে সরাসরি খুঁজে বের করতে পারবেন।"
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigateTab('site_content')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#0B1F4D]" />
              <span>Edit Site &amp; Contact</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('licenses')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Add Digital Licenses</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <span>Review Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        }
      />

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Cash &amp; Mobile Banking Revenue
          </span>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            ৳{totalRevenue.toLocaleString()}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">
            {paidOrdersCount} approved/completed orders
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Active Reader &amp; Course Tokens
          </span>
          <p className="text-2xl font-bold font-mono text-[#0B1F4D] mt-1 tabular-nums">
            {activeTokensCount}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">
            {inProgressRemoteCount} remote/shop jobs in progress
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Digital License Vault
          </span>
          <p className="text-2xl font-bold font-mono text-emerald-700 mt-1 tabular-nums">
            {availableLicensesCount} Ready
          </p>
          <span className="text-xs text-slate-500 mt-1 block">
            {assignedLicensesCount} licenses delivered to accounts
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Customer Wallets ({wallets.length})
          </span>
          <p className="text-2xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            ৳{totalWalletBalance.toLocaleString()}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">
            Combined customer wallet credit
          </span>
        </div>
      </div>

      {/* Separated Subject Action Queues */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {queueCards.map((item) => (
          <button
            key={item.tab}
            type="button"
            onClick={() => onNavigateTab(item.tab)}
            className="text-left bg-white border border-slate-200 hover:border-[#0B1F4D] rounded-lg p-4 transition-colors cursor-pointer flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <span className="block text-xs font-bold text-slate-900">
                {item.label}
              </span>
              <span className="block text-xs text-slate-500 mt-1">
                {item.hint}
              </span>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              <span
                className={`font-mono text-lg font-bold tabular-nums px-2.5 py-1 rounded border ${
                  item.urgent
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-50 text-slate-800 border-slate-200'
                }`}
              >
                {item.count}
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* Pending Orders Snapshot */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Latest Pending Verification Queue
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              Open All Orders
            </button>
          </div>
          {recentPendingOrders.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No pending orders right now. All queues are clear.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {recentPendingOrders.map((o) => (
                <div
                  key={o.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {o.buyerName} ·{' '}
                      <span className="font-normal text-slate-600">
                        {o.itemTitle}
                      </span>
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                      {o.paymentMethod.toUpperCase()} · TrxID: {o.transactionId}
                    </p>
                  </div>
                  <div className="shrink-0 flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      ৳{o.amountBdt.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('orders', o.transactionId)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Vault Summary */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Digital License Vault Stock by Software
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('licenses')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
            >
              Paste Licenses
            </button>
          </div>
          {stockByProduct.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No license keys added to Vault yet. Click &quot;Paste Licenses&quot; to add keys for UnlockTool, Borneo, Chimera, etc.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {stockByProduct.map(([pid, info]) => (
                <div
                  key={pid}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="font-semibold text-slate-900 truncate">
                    {info.title}
                  </span>
                  <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                    <span className="text-emerald-700 font-bold">
                      {info.available} Available
                    </span>
                    <span className="text-slate-500">
                      {info.assigned} Issued
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 2. LIVE SHOP TRAINING ADMISSIONS ====================

interface TrainingAdmissionsViewProps {
  trainingApps: TrainingApplicationRecord[];
  trainingFilter: 'all' | TrainingStatus;
  onChangeTrainingFilter: (next: 'all' | TrainingStatus) => void;
  trainingNotes: Record<string, string>;
  onChangeTrainingNote: (id: string, val: string) => void;
  processingTrainingId: string | null;
  lastIssuedSeatBanner: string;
  copiedText: string | null;
  onCopy: (text: string) => void;
  onUpdateTrainingStatus: (
    app: TrainingApplicationRecord,
    status: TrainingStatus,
    paymentStatus: TrainingPaymentStatus
  ) => void;
  onRejectAndRefundTraining: (app: TrainingApplicationRecord) => void;
  onDeleteTrainingApp: (id: string) => void;
  onUpdateTrainingFee?: (
    app: TrainingApplicationRecord,
    totalFeeBdt: number,
    discountBdt: number,
    feeNote: string
  ) => Promise<void>;
  onAddTrainingInstallment?: (
    app: TrainingApplicationRecord,
    payload: {
      amountBdt: number;
      method: TrainingInstallmentMethod;
      reference: string;
      note: string;
      paidDate: string;
    }
  ) => Promise<void>;
  onRemoveTrainingInstallment?: (
    app: TrainingApplicationRecord,
    installmentId: string
  ) => Promise<void>;
  onIssueCertificate?: (app: TrainingApplicationRecord) => void;
  searchSeed?: SearchSeed;
}

const INSTALLMENT_METHOD_LABELS: Record<TrainingInstallmentMethod, string> = {
  cash: 'Cash (Shop)',
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  bank: 'Bank',
  wallet: 'Wallet',
};

export const TrainingAdmissionsView: React.FC<TrainingAdmissionsViewProps> = ({
  trainingApps,
  trainingFilter,
  onChangeTrainingFilter,
  trainingNotes,
  onChangeTrainingNote,
  processingTrainingId,
  lastIssuedSeatBanner,
  copiedText,
  onCopy,
  onUpdateTrainingStatus,
  onRejectAndRefundTraining,
  onDeleteTrainingApp,
  onUpdateTrainingFee,
  onAddTrainingInstallment,
  onRemoveTrainingInstallment,
  onIssueCertificate,
  searchSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFeeAppId, setExpandedFeeAppId] = useState<string | null>(null);
  const [feeTotalDraft, setFeeTotalDraft] = useState<string>('');
  const [feeDiscountDraft, setFeeDiscountDraft] = useState<string>('0');
  const [feeNoteDraft, setFeeNoteDraft] = useState<string>('');
  const [instAmountDraft, setInstAmountDraft] = useState<string>('');
  const [instMethodDraft, setInstMethodDraft] =
    useState<TrainingInstallmentMethod>('cash');
  const [instDateDraft, setInstDateDraft] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [instRefDraft, setInstRefDraft] = useState<string>('');
  const [instNoteDraft, setInstNoteDraft] = useState<string>('');
  const [localFeeMessage, setLocalFeeMessage] = useState<string>('');
  const [localFeeError, setLocalFeeError] = useState<string>('');

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  const toggleFeePanel = (app: TrainingApplicationRecord) => {
    setLocalFeeMessage('');
    setLocalFeeError('');
    if (expandedFeeAppId === app.id) {
      setExpandedFeeAppId(null);
      return;
    }
    const summary = computeTrainingFeeSummary(app);
    setExpandedFeeAppId(app.id);
    setFeeTotalDraft(String(summary.baseTotalBdt));
    setFeeDiscountDraft(String(summary.discountBdt));
    setFeeNoteDraft(app.feeNote ?? '');
    setInstAmountDraft(summary.dueBdt > 0 ? String(summary.dueBdt) : '');
    setInstMethodDraft('cash');
    setInstDateDraft(new Date().toISOString().slice(0, 10));
    setInstRefDraft('');
    setInstNoteDraft('');
  };

  const pendingTrainingCount = useMemo(
    () => trainingApps.filter((a) => a.status === 'pending').length,
    [trainingApps]
  );

  const feeKpis = useMemo(() => {
    const active = trainingApps.filter((a) => a.status !== 'rejected');
    let totalNet = 0;
    let totalCollected = 0;
    let totalDue = 0;
    let fullyPaidCount = 0;
    for (const app of active) {
      const s = computeTrainingFeeSummary(app);
      totalNet += s.netTotalBdt;
      totalCollected += s.totalPaidBdt;
      totalDue += s.dueBdt;
      if (s.isFullyPaid) fullyPaidCount += 1;
    }
    return {
      activeCount: active.length,
      totalNet,
      totalCollected,
      totalDue,
      fullyPaidCount,
    };
  }, [trainingApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trainingApps.filter((app) => {
      if (trainingFilter !== 'all' && app.status !== trainingFilter) {
        return false;
      }
      if (!q) return true;
      return (
        app.id.toLowerCase().includes(q) ||
        app.applicantUid.toLowerCase().includes(q) ||
        app.applicantName.toLowerCase().includes(q) ||
        app.applicantEmail.toLowerCase().includes(q) ||
        app.applicantPhone.toLowerCase().includes(q) ||
        app.districtAddress.toLowerCase().includes(q) ||
        app.transactionId.toLowerCase().includes(q) ||
        app.senderNumber.toLowerCase().includes(q) ||
        app.seatConfirmationId.toLowerCase().includes(q) ||
        app.experienceLevel.toLowerCase().includes(q) ||
        app.preferredShift.toLowerCase().includes(q)
      );
    });
  }, [trainingApps, trainingFilter, searchQuery]);

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Courses, Remote & Live Training"
        title="1-Month Live Shop Training Admissions"
        description="আবেদনকারীর ৳২,০০০ সিট বুকিং পেমেন্ট TrxID যাচাই করে কনফার্মড সিট আইডি (SEAT-XXXX) ইস্যু করুন, প্রতিটি শিক্ষার্থীর কোর্স ফি ডিসকাউন্ট/বাড়ানো ও কিস্তি (EMI / Installment) পেমেন্ট আপডেট করুন।"
      />

      {/* Course Fee & Installment Summary Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
            Total Net Fees ({feeKpis.activeCount})
          </span>
          <p className="text-xl font-bold font-mono text-slate-900 mt-0.5 tabular-nums">
            ৳{feeKpis.totalNet.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-emerald-200 rounded-lg p-3.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700">
            Total Collected
          </span>
          <p className="text-xl font-bold font-mono text-emerald-700 mt-0.5 tabular-nums">
            ৳{feeKpis.totalCollected.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-amber-200 rounded-lg p-3.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800">
            Total Remaining Due
          </span>
          <p className="text-xl font-bold font-mono text-amber-700 mt-0.5 tabular-nums">
            ৳{feeKpis.totalDue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
            Fully Paid Students
          </span>
          <p className="text-xl font-bold font-mono text-[#0B1F4D] mt-0.5 tabular-nums">
            {feeKpis.fullyPaidCount} / {feeKpis.activeCount}
          </p>
        </div>
      </div>

      {lastIssuedSeatBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-900">
            <GraduationCap className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{lastIssuedSeatBanner}</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onCopy(
                lastIssuedSeatBanner.split('Seat Confirmation ID: ')[1] ??
                  lastIssuedSeatBanner
              )
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-emerald-300 rounded text-xs font-semibold text-emerald-800 cursor-pointer shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Seat ID</span>
          </button>
        </div>
      )}

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search applicants by name, email, phone, UID, district, TrxID, or Seat ID..."
        totalCount={trainingApps.length}
        filteredCount={filteredApps.length}
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'approved', 'completed', 'rejected'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeTrainingFilter(st)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                    trainingFilter === st
                      ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{st}</span>
                  {st === 'pending' && pendingTrainingCount > 0 && (
                    <span className="bg-rose-600 text-white px-1 py-0.5 rounded text-[10px] leading-none tabular-nums">
                      +{pendingTrainingCount}
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredApps.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No training applications match this filter or search query.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredApps.map((app) => {
              const busy = processingTrainingId === app.id;
              const fee = computeTrainingFeeSummary(app);
              const isFeeOpen = expandedFeeAppId === app.id;
              const installments = app.installments ?? [];
              const draftTotalNum = Math.max(
                0,
                Math.round(Number(feeTotalDraft) || 0)
              );
              const draftDiscountNum = Math.max(
                0,
                Math.min(draftTotalNum, Math.round(Number(feeDiscountDraft) || 0))
              );
              const draftNetPreview = Math.max(
                0,
                draftTotalNum - draftDiscountNum
              );
              return (
                <div key={app.id} className="p-5 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                    <div className="space-y-2.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900">
                          APP #{app.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span
                          className={`font-mono uppercase font-bold ${
                            app.status === 'approved' || app.status === 'completed'
                              ? 'text-emerald-700'
                              : app.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {app.status}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono uppercase text-blue-700 font-semibold">
                          PAYMENT: {app.paymentStatus.replace('_', ' ')}
                        </span>
                        {app.seatConfirmationId && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <code className="font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                              {app.seatConfirmationId}
                            </code>
                            <button
                              type="button"
                              onClick={() => onCopy(app.seatConfirmationId)}
                              className="inline-flex items-center gap-1 text-emerald-700 cursor-pointer"
                            >
                              {copiedText === app.seatConfirmationId ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </>
                        )}
                      </div>

                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {app.applicantName}
                        </p>
                        <p className="text-xs text-slate-600 break-words">
                          <span className="break-all">{app.applicantEmail}</span> ·{' '}
                          {app.applicantPhone} · {app.districtAddress}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                        <span>
                          BOOKING: <strong>৳{app.bookingFeeBdt.toLocaleString()}</strong>
                        </span>
                        <span>
                          METHOD:{' '}
                          <strong className="uppercase">{app.paymentMethod}</strong>
                        </span>
                        <span>
                          SENDER: <strong>{app.senderNumber}</strong>
                        </span>
                        <span>
                          TRXID:{' '}
                          <strong className="text-blue-700">{app.transactionId}</strong>
                        </span>
                        <span>
                          LEVEL: <strong>{app.experienceLevel}</strong>
                        </span>
                        <span>
                          SHIFT: <strong>{app.preferredShift}</strong>
                        </span>
                      </div>

                      {/* Compact EMI / Installment Summary Bar */}
                      <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
                            <span className="text-slate-700">
                              Fee:{' '}
                              {fee.discountBdt > 0 ? (
                                <>
                                  <span className="line-through text-slate-400 mr-1">
                                    ৳{fee.baseTotalBdt.toLocaleString()}
                                  </span>
                                  <strong className="text-slate-900">
                                    ৳{fee.netTotalBdt.toLocaleString()}
                                  </strong>
                                  <span className="text-emerald-700 ml-1">
                                    (-৳{fee.discountBdt.toLocaleString()})
                                  </span>
                                </>
                              ) : (
                                <strong className="text-slate-900">
                                  ৳{fee.netTotalBdt.toLocaleString()}
                                </strong>
                              )}
                              {fee.baseTotalBdt > TRAINING_TOTAL_FEE_BDT && (
                                <span className="text-blue-700 ml-1">
                                  (+৳{(fee.baseTotalBdt - TRAINING_TOTAL_FEE_BDT).toLocaleString()} adjusted)
                                </span>
                              )}
                            </span>
                            <span className="text-emerald-700">
                              Paid: <strong>৳{fee.totalPaidBdt.toLocaleString()}</strong>
                            </span>
                            {fee.dueBdt > 0 ? (
                              <span className="text-amber-700">
                                Due: <strong>৳{fee.dueBdt.toLocaleString()}</strong>
                              </span>
                            ) : (
                              <span className="font-bold text-emerald-700">
                                PAID IN FULL
                              </span>
                            )}
                            <span className="text-slate-500">
                              ({installments.length}{' '}
                              {installments.length === 1 ? 'installment' : 'installments'})
                            </span>
                          </div>
                          {onUpdateTrainingFee && onAddTrainingInstallment && (
                            <button
                              type="button"
                              onClick={() => toggleFeePanel(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 hover:border-[#0B1F4D] text-[#0B1F4D] text-[11px] font-semibold rounded cursor-pointer"
                            >
                              <ReceiptText className="w-3.5 h-3.5" />
                              <span>Manage Fee &amp; Installments</span>
                              {isFeeOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              fee.isFullyPaid ? 'bg-emerald-600' : 'bg-[#0B1F4D]'
                            }`}
                            style={{ width: `${fee.progressPercent}%` }}
                          />
                        </div>
                        {app.feeNote && (
                          <p className="text-[11px] text-slate-600">
                            <strong className="text-slate-800">Fee Note:</strong>{' '}
                            {app.feeNote}
                          </p>
                        )}
                      </div>

                      {app.motivationNote && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                          <strong className="text-slate-800">Note:</strong>{' '}
                          {app.motivationNote}
                        </p>
                      )}

                      <input
                        type="text"
                        maxLength={300}
                        value={trainingNotes[app.id] ?? ''}
                        onChange={(e) =>
                          onChangeTrainingNote(app.id, e.target.value)
                        }
                        placeholder="Optional note to student (batch date, reporting instructions)..."
                        className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 lg:max-w-xs lg:justify-end">
                      {app.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateTrainingStatus(app, 'approved', 'verified')
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Verify Payment &amp; Approve Seat</span>
                        </button>
                      )}

                      {app.status === 'approved' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateTrainingStatus(app, 'completed', 'verified')
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Mark Training Completed</span>
                        </button>
                      )}

                      {app.status === 'pending' &&
                        app.paymentStatus !== 'refunded' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onRejectAndRefundTraining(app)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <RefreshCcw className="w-3.5 h-3.5" />
                            <span>Reject &amp; Refund ৳2,000 to Wallet</span>
                          </button>
                        )}

                      {(app.status === 'approved' ||
                        app.status === 'completed') &&
                        onIssueCertificate && (
                          <button
                            type="button"
                            onClick={() => onIssueCertificate(app)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5 text-amber-300" />
                            <span>Issue Certificate</span>
                          </button>
                        )}

                      {app.status === 'pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateTrainingStatus(
                              app,
                              'rejected',
                              app.paymentStatus
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onDeleteTrainingApp(app.id)}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Expanded Course Fee Adjustment & Installment Ledger Panel */}
                  {isFeeOpen && onUpdateTrainingFee && onAddTrainingInstallment && (
                    <div className="border border-blue-200 bg-blue-50/40 rounded-lg p-4 space-y-5">
                      {localFeeError && (
                        <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded px-3 py-2 text-xs font-semibold flex items-center gap-2">
                          <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                          <span>{localFeeError}</span>
                        </div>
                      )}
                      {localFeeMessage && (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded px-3 py-2 text-xs font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span>{localFeeMessage}</span>
                        </div>
                      )}

                      {/* 1. Course Fee Discount / Increase Form */}
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#0B1F4D] uppercase tracking-wide">
                            Course Fee &amp; Discount Adjustment (কমান বা বাড়ান)
                          </h4>
                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setFeeDiscountDraft('2000')}
                              className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded font-mono text-slate-700 cursor-pointer"
                            >
                              -৳2,000 Disc.
                            </button>
                            <button
                              type="button"
                              onClick={() => setFeeDiscountDraft('5000')}
                              className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded font-mono text-slate-700 cursor-pointer"
                            >
                              -৳5,000 Disc.
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFeeTotalDraft(String(TRAINING_TOTAL_FEE_BDT));
                                setFeeDiscountDraft('0');
                                setFeeNoteDraft('');
                              }}
                              className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 rounded font-mono text-slate-700 cursor-pointer"
                            >
                              Reset ৳20,000
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Total Course Fee (৳)
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              placeholder="0"
                              value={feeTotalDraft}
                              onChange={(e) =>
                                setFeeTotalDraft(
                                  e.target.value.replace(/[^0-9]/g, '')
                                )
                              }
                              className="mt-1 w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600 tabular-nums"
                            />
                          </label>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            Discount (৳)
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              placeholder="0"
                              value={feeDiscountDraft}
                              onChange={(e) =>
                                setFeeDiscountDraft(
                                  e.target.value.replace(/[^0-9]/g, '')
                                )
                              }
                              className="mt-1 w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600 tabular-nums"
                            />
                          </label>
                          <label className="block text-[11px] font-semibold text-slate-700 sm:col-span-2">
                            Fee Note (e.g., Scholarship / Extra Module)
                            <input
                              type="text"
                              maxLength={SCHEMA_LIMITS.trainingFeeNote.max}
                              value={feeNoteDraft}
                              onChange={(e) => setFeeNoteDraft(e.target.value)}
                              placeholder="স্টুডেন্ট ডিসকাউন্ট বা এক্সট্রা ফি এর কারণ লিখুন..."
                              className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                          </label>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs font-mono text-slate-700 tabular-nums">
                            Net Payable Preview:{' '}
                            <strong className="text-[#0B1F4D]">
                              ৳{draftNetPreview.toLocaleString()}
                            </strong>{' '}
                            · New Due:{' '}
                            <strong className="text-amber-700">
                              ৳{Math.max(0, draftNetPreview - fee.totalPaidBdt).toLocaleString()}
                            </strong>
                          </span>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              setLocalFeeMessage('');
                              setLocalFeeError('');
                              try {
                                await onUpdateTrainingFee(
                                  app,
                                  draftTotalNum,
                                  draftDiscountNum,
                                  feeNoteDraft
                                );
                                setLocalFeeMessage(
                                  `Course fee updated to ৳${draftNetPreview.toLocaleString()} (saved).`
                                );
                              } catch (err) {
                                setLocalFeeError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Failed to update course fee.'
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Save Course Fee</span>
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-blue-200" />

                      {/* 2. Installment Payment Ledger */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-[#0B1F4D] uppercase tracking-wide">
                          Installment Payment Ledger (কিস্তি হিসাব)
                        </h4>

                        <div className="bg-white border border-slate-200 rounded-md overflow-hidden divide-y divide-slate-200 text-xs">
                          <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-800">
                                Seat Booking Fee
                              </span>
                              <span className="font-mono uppercase text-[11px] text-slate-500">
                                ({app.paymentMethod})
                              </span>
                              {app.transactionId && (
                                <span className="font-mono text-[11px] text-blue-700">
                                  Ref: {app.transactionId}
                                </span>
                              )}
                            </div>
                            <span
                              className={`font-mono font-bold tabular-nums ${
                                app.paymentStatus === 'verified'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              ৳{app.bookingFeeBdt.toLocaleString()}{' '}
                              <span className="text-[10px] font-normal uppercase">
                                ({app.paymentStatus === 'verified' ? 'Verified' : app.paymentStatus.replace('_', ' ')})
                              </span>
                            </span>
                          </div>

                          {installments.length === 0 ? (
                            <p className="px-3 py-3 text-slate-500 text-xs">
                              No additional installments recorded yet.
                            </p>
                          ) : (
                            installments.map((inst, idx) => (
                              <div
                                key={inst.id}
                                className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div className="space-y-0.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-semibold text-slate-900">
                                      Installment #{idx + 1}
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-500">
                                      {inst.paidDate || '—'}
                                    </span>
                                    <span className="font-mono uppercase text-[11px] text-[#0B1F4D] font-semibold">
                                      {INSTALLMENT_METHOD_LABELS[inst.method]}
                                    </span>
                                    {inst.reference && (
                                      <span className="font-mono text-[11px] text-blue-700">
                                        Ref: {inst.reference}
                                      </span>
                                    )}
                                  </div>
                                  {inst.note && (
                                    <p className="text-[11px] text-slate-600">
                                      {inst.note}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                                    +৳{inst.amountBdt.toLocaleString()}
                                  </span>
                                  {onRemoveTrainingInstallment && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={async () => {
                                        setLocalFeeMessage('');
                                        setLocalFeeError('');
                                        try {
                                          await onRemoveTrainingInstallment(
                                            app,
                                            inst.id
                                          );
                                          setLocalFeeMessage(
                                            `Removed installment #${idx + 1} (৳${inst.amountBdt.toLocaleString()}).`
                                          );
                                        } catch (err) {
                                          setLocalFeeError(
                                            err instanceof Error
                                              ? err.message
                                              : 'Failed to remove installment entry.'
                                          );
                                        }
                                      }}
                                      aria-label={`Remove installment ${idx + 1}`}
                                      className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Add New Installment Form */}
                        <div className="bg-white border border-slate-200 rounded-md p-3 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wide">
                              Add New Installment Payment
                            </span>
                            {fee.dueBdt > 0 && (
                              <button
                                type="button"
                                onClick={() => setInstAmountDraft(String(fee.dueBdt))}
                                className="text-[11px] font-mono text-blue-700 hover:text-blue-900 font-semibold cursor-pointer"
                              >
                                Fill Full Due (৳{fee.dueBdt.toLocaleString()})
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                            <label className="block text-[11px] font-semibold text-slate-700">
                              Amount (৳)
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                placeholder="0"
                                value={instAmountDraft}
                                onChange={(e) =>
                                  setInstAmountDraft(
                                    e.target.value.replace(/[^0-9]/g, '')
                                  )
                                }
                                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600 tabular-nums"
                              />
                            </label>
                            <label className="block text-[11px] font-semibold text-slate-700">
                              Method
                              <select
                                value={instMethodDraft}
                                onChange={(e) =>
                                  setInstMethodDraft(
                                    e.target.value as TrainingInstallmentMethod
                                  )
                                }
                                className="mt-1 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                              >
                                <option value="cash">Cash (Shop)</option>
                                <option value="bkash">bKash</option>
                                <option value="nagad">Nagad</option>
                                <option value="rocket">Rocket</option>
                                <option value="bank">Bank</option>
                                <option value="wallet">Wallet</option>
                              </select>
                            </label>
                            <label className="block text-[11px] font-semibold text-slate-700">
                              Paid Date
                              <input
                                type="date"
                                value={instDateDraft}
                                onChange={(e) => setInstDateDraft(e.target.value)}
                                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                              />
                            </label>
                            <label className="block text-[11px] font-semibold text-slate-700">
                              TrxID / Ref (Optional)
                              <input
                                type="text"
                                maxLength={SCHEMA_LIMITS.trainingInstallmentRef.max}
                                value={instRefDraft}
                                onChange={(e) => setInstRefDraft(e.target.value)}
                                placeholder="e.g. CASH-01"
                                className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                              />
                            </label>
                            <label className="block text-[11px] font-semibold text-slate-700">
                              Note (Optional)
                              <input
                                type="text"
                                maxLength={SCHEMA_LIMITS.trainingInstallmentNote.max}
                                value={instNoteDraft}
                                onChange={(e) => setInstNoteDraft(e.target.value)}
                                placeholder="e.g. 2nd kisti"
                                className="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                              />
                            </label>
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              disabled={
                                busy ||
                                !Number(instAmountDraft) ||
                                Number(instAmountDraft) <= 0 ||
                                installments.length >=
                                  SCHEMA_LIMITS.trainingMaxInstallments
                              }
                              onClick={async () => {
                                const amt = Math.round(Number(instAmountDraft) || 0);
                                if (amt <= 0) return;
                                setLocalFeeMessage('');
                                setLocalFeeError('');
                                try {
                                  await onAddTrainingInstallment(app, {
                                    amountBdt: amt,
                                    method: instMethodDraft,
                                    reference: instRefDraft,
                                    note: instNoteDraft,
                                    paidDate: instDateDraft,
                                  });
                                  setInstAmountDraft('');
                                  setInstRefDraft('');
                                  setInstNoteDraft('');
                                  setLocalFeeMessage(
                                    `Added installment of ৳${amt.toLocaleString()} (${INSTALLMENT_METHOD_LABELS[instMethodDraft]}).`
                                  );
                                } catch (err) {
                                  setLocalFeeError(
                                    err instanceof Error
                                      ? err.message
                                      : 'Failed to add installment payment.'
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Installment</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== 3. LIVE SUPPORT CHAT VIEW ====================

interface LiveSupportChatViewProps {
  chatThreads: SupportThreadRecord[];
  selectedChatThread: SupportThreadRecord | null;
  onSelectChatUid: (uid: string) => void;
  chatMessages: SupportMessageRecord[];
  chatReplyDraft: string;
  onChangeChatReplyDraft: (val: string) => void;
  sendingChatReply: boolean;
  onSendAdminChatReply: (e: React.FormEvent) => void;
  onSendQuickGreeting: (text: string) => void;
  autoGreetingTemplate: string;
  onChangeAutoGreetingTemplate: (val: string) => void;
  editingAutoGreeting: boolean;
  onToggleEditAutoGreeting: (next: boolean) => void;
  onSaveAutoGreetingTemplate: () => void;
  formatGreetingForStudent: (template: string, name: string) => string;
  onDeleteChatThread: (uid: string) => void;
  searchSeed?: SearchSeed;
}

export const LiveSupportChatView: React.FC<LiveSupportChatViewProps> = ({
  chatThreads,
  selectedChatThread,
  onSelectChatUid,
  chatMessages,
  chatReplyDraft,
  onChangeChatReplyDraft,
  sendingChatReply,
  onSendAdminChatReply,
  onSendQuickGreeting,
  autoGreetingTemplate,
  onChangeAutoGreetingTemplate,
  editingAutoGreeting,
  onToggleEditAutoGreeting,
  onSaveAutoGreetingTemplate,
  formatGreetingForStudent,
  onDeleteChatThread,
  searchSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLinkKey, setCopiedLinkKey] = useState<'contact' | 'chat' | null>(
    null
  );

  const contactHubUrl = useMemo(() => buildPublicShareUrl('?view=contact'), []);
  const directChatUrl = useMemo(() => buildPublicShareUrl('?chat=1'), []);

  const handleCopyShareLink = async (
    key: 'contact' | 'chat',
    url: string
  ) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedLinkKey(key);
    window.setTimeout(() => {
      setCopiedLinkKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const handleNativeShareLink = async (
    key: 'contact' | 'chat',
    text: string,
    url: string
  ) => {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({
          title: 'Al Amin Hardware Academy',
          text,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopyShareLink(key, url);
  };

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return chatThreads;
    return chatThreads.filter(
      (t) =>
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        t.userUid.toLowerCase().includes(q) ||
        t.topic.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q)
    );
  }, [chatThreads, searchQuery]);

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Wallets, Support & System"
        title="Student & Customer Live Support Chat"
        description="যেকোনো কাস্টমারের নাম, ইমেইল বা টপিক দিয়ে চ্যাট খুঁজুন এবং তাৎক্ষণিক উত্তর বা অটো-গ্রিটিং পাঠান।"
      />

      {/* Shareable Direct Chat & Contact Links */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <Link2 className="w-4 h-4 text-[#0B1F4D] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
              Facebook / WhatsApp-এ শেয়ার করার ডিরেক্ট চ্যাট ও কন্টাক্ট লিংক
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              যে কেউ লিংকে ক্লিক করে সরাসরি ওয়েবসাইট লাইভ চ্যাট, WhatsApp অথবা
              ফোন কল বেছে যোগাযোগ করতে পারবেন।
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(
            [
              {
                key: 'contact' as const,
                title: 'চয়েস লিংক (Live Chat + WhatsApp + Call)',
                text: 'MD Al Amin Sarkar-এর সাথে সরাসরি লাইভ চ্যাট, WhatsApp বা ফোনে যোগাযোগ করুন:',
                url: contactHubUrl,
              },
              {
                key: 'chat' as const,
                title: 'সরাসরি লাইভ চ্যাট লিংক (Chat Auto-Open)',
                text: 'MD Al Amin Sarkar-এর সাথে ওয়েবসাইটে সরাসরি লাইভ চ্যাট করুন:',
                url: directChatUrl,
              },
            ]
          ).map((entry) => {
            const waHref = `https://wa.me/?text=${encodeURIComponent(
              `${entry.text} ${entry.url}`
            )}`;
            const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              entry.url
            )}&quote=${encodeURIComponent(entry.text)}`;

            return (
              <div
                key={entry.key}
                className="bg-white border border-slate-200 rounded-md p-3.5 space-y-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-900">
                    {entry.title}
                  </p>
                  <p className="text-[11px] font-mono text-slate-600 truncate mt-0.5">
                    {entry.url}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleNativeShareLink(
                        entry.key,
                        entry.text,
                        entry.url
                      )
                    }
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>শেয়ার করুন</span>
                  </button>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </a>

                  <a
                    href={fbHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Facebook</span>
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyShareLink(entry.key, entry.url)
                    }
                    className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border shrink-0 cursor-pointer transition-colors ${
                      copiedLinkKey === entry.key
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {copiedLinkKey === entry.key ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>কপি হয়েছে!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>কপি</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search conversations by student name, email, UID, topic, or last message..."
        totalCount={chatThreads.length}
        filteredCount={filteredThreads.length}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left Thread List */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
          {filteredThreads.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No student conversations match your search.
            </div>
          ) : (
            filteredThreads.map((t) => {
              const active = selectedChatThread?.userUid === t.userUid;
              return (
                <button
                  key={t.userUid}
                  type="button"
                  onClick={() => onSelectChatUid(t.userUid)}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer flex items-start gap-3 ${
                    active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <ChatUserAvatar photoUrl={t.userPhotoUrl} name={t.userName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {t.userName}
                      </span>
                      {t.unreadByAdmin && (
                        <span className="font-mono text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded uppercase shrink-0">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {t.userEmail}
                    </p>
                    <p className="text-xs text-slate-700 truncate mt-1">
                      {t.lastMessage || t.topic}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Active Conversation */}
        <div className="lg:col-span-8 flex flex-col justify-between">
          {!selectedChatThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-500">
              <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-sm font-medium">
                Select a student conversation on the left to view and reply.
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ChatUserAvatar
                    photoUrl={selectedChatThread.userPhotoUrl}
                    name={selectedChatThread.userName}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {selectedChatThread.userName}
                    </h3>
                    <p className="text-xs text-slate-600 truncate">
                      {selectedChatThread.userEmail} · Topic:{' '}
                      {selectedChatThread.topic}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleEditAutoGreeting(!editingAutoGreeting)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-slate-300 bg-white hover:bg-slate-100 rounded cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Auto Greeting</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDeleteChatThread(selectedChatThread.userUid)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {editingAutoGreeting && (
                <div className="p-3.5 bg-blue-50 border-b border-blue-200 space-y-2">
                  <label className="block text-xs font-semibold text-blue-950">
                    Quick Auto-Greeting Template (use {'{name}'} for student name)
                  </label>
                  <textarea
                    rows={2}
                    value={autoGreetingTemplate}
                    onChange={(e) =>
                      onChangeAutoGreetingTemplate(e.target.value)
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-blue-200 rounded"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleEditAutoGreeting(false)}
                      className="px-3 py-1 text-xs text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={onSaveAutoGreetingTemplate}
                      className="px-3 py-1 text-xs font-semibold text-white bg-[#0B1F4D] rounded cursor-pointer"
                    >
                      Save Template
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 p-4 space-y-3 max-h-[360px] overflow-y-auto bg-white">
                {chatMessages.map((m) => {
                  const isAdmin = m.senderRole === 'admin';
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start gap-2.5 ${
                        isAdmin ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isAdmin && (
                        <ChatUserAvatar
                          photoUrl={selectedChatThread.userPhotoUrl}
                          name={selectedChatThread.userName}
                          size="sm"
                        />
                      )}
                      <div
                        className={`max-w-[80%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                          isAdmin
                            ? 'bg-[#0B1F4D] text-white'
                            : 'bg-slate-100 text-slate-900 border border-slate-200'
                        }`}
                      >
                        <p className="font-semibold text-[10px] opacity-80 mb-1">
                          {m.senderName}
                        </p>
                        <p className="whitespace-pre-wrap break-words">
                          {m.text}
                        </p>
                      </div>
                      {isAdmin && (
                        <ChatUserAvatar
                          name="Admin"
                          size="sm"
                          tone="admin"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={onSendAdminChatReply}
                className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2"
              >
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={sendingChatReply}
                    onClick={() =>
                      onSendQuickGreeting(
                        formatGreetingForStudent(
                          autoGreetingTemplate,
                          selectedChatThread.userName
                        )
                      )
                    }
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                  >
                    Send Auto-Greeting
                  </button>
                  <button
                    type="button"
                    disabled={sendingChatReply}
                    onClick={() =>
                      onSendQuickGreeting(
                        'আপনার পেমেন্ট ও অর্ডারটি ভেরিফাই করা হয়েছে। অনুগ্রহ করে Account → My Orders & Licenses চেক করুন।'
                      )
                    }
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 hover:bg-slate-100 rounded text-slate-700 cursor-pointer"
                  >
                    Order Verified Notice
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={1000}
                    value={chatReplyDraft}
                    onChange={(e) => onChangeChatReplyDraft(e.target.value)}
                    placeholder="Write your reply to the student..."
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/25"
                  />
                  <button
                    type="submit"
                    disabled={sendingChatReply || !chatReplyDraft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                  >
                    {sendingChatReply ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 4. REFUND APPLICATIONS VIEW ====================

interface RefundApplicationsViewProps {
  refundRequests: RefundRequestRecord[];
  refundNotes: Record<string, string>;
  onChangeRefundNote: (orderId: string, val: string) => void;
  processingRefundId: string | null;
  onResolveRefund: (
    req: RefundRequestRecord,
    nextStatus: 'approved' | 'rejected',
    creditWallet?: boolean
  ) => void;
  onDeleteRefund: (orderId: string) => void;
  searchSeed?: SearchSeed;
}

export const RefundApplicationsView: React.FC<RefundApplicationsViewProps> = ({
  refundRequests,
  refundNotes,
  onChangeRefundNote,
  processingRefundId,
  onResolveRefund,
  onDeleteRefund,
  searchSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RefundStatus>('all');

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  const filteredRefunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return refundRequests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.orderId.toLowerCase().includes(q) ||
        r.buyerUid.toLowerCase().includes(q) ||
        r.buyerName.toLowerCase().includes(q) ||
        r.buyerEmail.toLowerCase().includes(q) ||
        r.itemTitle.toLowerCase().includes(q) ||
        r.accountDetails.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.refundTarget.toLowerCase().includes(q)
      );
    });
  }, [refundRequests, statusFilter, searchQuery]);

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Wallets, Support & System"
        title="Service-Failure Refund Applications"
        description="সার্ভিস ফেইলড অর্ডারের রিফান্ড আবেদনগুলো ক্রেতার নাম, অর্ডার আইডি বা অ্যাকাউন্ট নম্বর দিয়ে খুঁজে ওয়ালেটে ক্রেডিট বা পেআউট অনুমোদন দিন।"
      />

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search refunds by buyer name, email, UID, Order ID, account number, or reason..."
        totalCount={refundRequests.length}
        filteredCount={filteredRefunds.length}
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredRefunds.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No refund applications match this filter or search query.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredRefunds.map((req) => {
              const busy = processingRefundId === req.orderId;
              return (
                <div
                  key={req.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900">
                        ORDER #{req.orderId.slice(0, 8).toUpperCase()}
                      </span>
                      <span
                        className={`font-mono uppercase font-bold ${
                          req.status === 'approved'
                            ? 'text-emerald-700'
                            : req.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {req.status}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono uppercase text-blue-700 font-semibold">
                        TARGET: {req.refundTarget}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900">
                      {req.itemTitle} —{' '}
                      <span className="font-mono text-emerald-700 tabular-nums">
                        ৳{req.amountBdt.toLocaleString()}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      <strong>{req.buyerName}</strong> ({req.buyerEmail}) · UID:{' '}
                      <span className="font-mono">
                        {req.buyerUid.slice(0, 10)}
                      </span>
                    </p>
                    <p className="text-xs font-mono bg-slate-50 border border-slate-200 rounded px-3 py-2 text-slate-800">
                      Account: <strong>{req.accountDetails}</strong> · Reason:{' '}
                      {req.reason}
                    </p>

                    {req.status === 'pending' && (
                      <input
                        type="text"
                        maxLength={300}
                        value={refundNotes[req.orderId] ?? ''}
                        onChange={(e) =>
                          onChangeRefundNote(req.orderId, e.target.value)
                        }
                        placeholder="Optional refund transaction note..."
                        className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onResolveRefund(req, 'approved', true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Wallet className="w-3.5 h-3.5" />
                          )}
                          <span>Approve &amp; Credit Wallet</span>
                        </button>
                        {req.refundTarget !== 'wallet' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onResolveRefund(req, 'approved', false)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark {req.refundTarget.toUpperCase()} Sent</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            onResolveRefund(req, 'rejected', false)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-2 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDeleteRefund(req.orderId)}
                      className="inline-flex items-center gap-1 px-3 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-md cursor-pointer"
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
    </div>
  );
};

// ==================== 5. CUSTOMER WALLETS VIEW ====================

interface WalletsViewProps {
  wallets: WalletRecord[];
  walletDraftAmounts: Record<string, string>;
  onChangeWalletDraftAmount: (uid: string, val: string) => void;
  updatingWalletUid: string | null;
  onAdjustWallet: (w: WalletRecord) => void;
  onDeleteWallet: (uid: string) => void;
  searchSeed?: SearchSeed;
}

export const WalletsView: React.FC<WalletsViewProps> = ({
  wallets,
  walletDraftAmounts,
  onChangeWalletDraftAmount,
  updatingWalletUid,
  onAdjustWallet,
  onDeleteWallet,
  searchSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  const filteredWallets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return wallets;
    return wallets.filter(
      (w) =>
        formatCustomerId(w.uid).toLowerCase().includes(q) ||
        w.displayName.toLowerCase().includes(q) ||
        w.email.toLowerCase().includes(q) ||
        w.uid.toLowerCase().includes(q)
    );
  }, [wallets, searchQuery]);

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Wallets, Support & System"
        title="Customer Wallet Balances"
        description="যেকোনো কাস্টমারের Support ID (AAH-XXXXXX), নাম, ইমেইল বা UID দিয়ে খুঁজে সরাসরি ওয়ালেট ব্যালেন্স এডিট অথবা রিসেট করুন।"
      />

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search by Support ID (AAH-XXXXXX), name, email, or UID..."
        totalCount={wallets.length}
        filteredCount={filteredWallets.length}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Current Balance</th>
                <th className="py-3 px-4">Total Spent</th>
                <th className="py-3 px-4">Set New Balance (৳)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredWallets.map((w) => {
                const busy = updatingWalletUid === w.uid;
                const draft = walletDraftAmounts[w.uid] ?? String(w.balanceBdt);
                const customerId = formatCustomerId(w.uid);
                return (
                  <tr key={w.uid} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <p className="font-mono text-xs font-bold text-[#0B1F4D] tabular-nums">
                        ID: {customerId}
                      </p>
                      <p className="font-semibold text-slate-900 mt-0.5">
                        {w.displayName}
                      </p>
                      <p className="text-xs text-slate-500 break-all">
                        {w.email}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        UID: {w.uid}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-700 tabular-nums">
                      ৳{w.balanceBdt.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums">
                      ৳{w.totalSpentBdt.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="0"
                        value={draft}
                        onChange={(e) =>
                          onChangeWalletDraftAmount(
                            w.uid,
                            e.target.value.replace(/[^0-9]/g, '')
                          )
                        }
                        className="w-32 px-2.5 py-1.5 font-mono text-xs border border-slate-300 rounded tabular-nums"
                      />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onAdjustWallet(w)}
                          className="px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded cursor-pointer"
                        >
                          {busy ? 'Saving...' : 'Update'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteWallet(w.uid)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredWallets.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No customer wallets match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==================== 5B. CUSTOMER PROFILES DIRECTORY ====================

interface CustomerDirectoryEntry {
  uid: string;
  customerId: string;
  displayName: string;
  email: string;
  phone: string;
  whatsapp: string;
  shopName: string;
  district: string;
  address: string;
  experienceLevel: UserProfileExperience;
  bio: string;
  hasProfile: boolean;
  walletBalanceBdt: number;
  totalSpentBdt: number;
  orderCount: number;
}

const EXPERIENCE_LABEL_MAP: Record<UserProfileExperience, string> = {
  '': 'Not set',
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  professional: 'Professional',
};

type CustomerFilterMode =
  | 'all'
  | 'saved'
  | 'professional'
  | 'intermediate'
  | 'beginner'
  | 'unfilled';

interface CustomerProfilesViewProps {
  profiles: UserProfileRecord[];
  wallets: WalletRecord[];
  orders: OrderRecord[];
  whatsappNumber?: string;
  searchSeed?: SearchSeed;
  onOpenWalletForUser?: (customerId: string) => void;
  onOpenOrdersForUser?: (searchText: string) => void;
  onOpenChatForUser?: (uid: string) => void;
}

export const CustomerProfilesView: React.FC<CustomerProfilesViewProps> = ({
  profiles,
  wallets,
  orders,
  whatsappNumber,
  searchSeed,
  onOpenWalletForUser,
  onOpenOrdersForUser,
  onOpenChatForUser,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<CustomerFilterMode>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIdCard, setSelectedIdCard] =
    useState<StudentIdCardData | null>(null);

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
      setFilterMode('all');
    }
  }, [searchSeed]);

  const entries = useMemo<CustomerDirectoryEntry[]>(() => {
    const byUid = new Map<string, CustomerDirectoryEntry>();

    const ensureEntry = (uid: string): CustomerDirectoryEntry => {
      const existing = byUid.get(uid);
      if (existing) return existing;
      const created: CustomerDirectoryEntry = {
        uid,
        customerId: formatCustomerId(uid),
        displayName: '',
        email: '',
        phone: '',
        whatsapp: '',
        shopName: '',
        district: '',
        address: '',
        experienceLevel: '',
        bio: '',
        hasProfile: false,
        walletBalanceBdt: 0,
        totalSpentBdt: 0,
        orderCount: 0,
      };
      byUid.set(uid, created);
      return created;
    };

    for (const p of profiles) {
      if (!p.uid) continue;
      const item = ensureEntry(p.uid);
      item.customerId = p.customerId || formatCustomerId(p.uid);
      item.displayName = p.displayName || item.displayName;
      item.email = p.email || item.email;
      item.phone = p.phone || item.phone;
      item.whatsapp = p.whatsapp || item.whatsapp;
      item.shopName = p.shopName || item.shopName;
      item.district = p.district || item.district;
      item.address = p.address || item.address;
      item.experienceLevel = p.experienceLevel || item.experienceLevel;
      item.bio = p.bio || item.bio;
      item.hasProfile = true;
    }

    for (const w of wallets) {
      if (!w.uid) continue;
      const item = ensureEntry(w.uid);
      item.displayName = item.displayName || w.displayName || '';
      item.email = item.email || w.email || '';
      item.walletBalanceBdt = w.balanceBdt;
      item.totalSpentBdt = w.totalSpentBdt;
    }

    for (const o of orders) {
      if (!o.buyerUid) continue;
      const item = ensureEntry(o.buyerUid);
      item.displayName = item.displayName || o.buyerName || '';
      item.email = item.email || o.buyerEmail || '';
      item.phone = item.phone || o.buyerPhone || '';
      item.orderCount += 1;
    }

    return Array.from(byUid.values()).sort((a, b) => {
      if (a.hasProfile !== b.hasProfile) return a.hasProfile ? -1 : 1;
      if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
      if (b.walletBalanceBdt !== a.walletBalanceBdt) {
        return b.walletBalanceBdt - a.walletBalanceBdt;
      }
      return (a.displayName || a.email || a.customerId).localeCompare(
        b.displayName || b.email || b.customerId
      );
    });
  }, [profiles, wallets, orders]);

  const stats = useMemo(() => {
    let savedCount = 0;
    let walletCount = 0;
    let totalOrders = 0;
    for (const e of entries) {
      if (e.hasProfile) savedCount += 1;
      if (e.walletBalanceBdt > 0) walletCount += 1;
      totalOrders += e.orderCount;
    }
    return { total: entries.length, savedCount, walletCount, totalOrders };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (filterMode === 'saved' && !e.hasProfile) return false;
      if (filterMode === 'unfilled' && e.hasProfile) return false;
      if (
        (filterMode === 'professional' ||
          filterMode === 'intermediate' ||
          filterMode === 'beginner') &&
        e.experienceLevel !== filterMode
      ) {
        return false;
      }
      if (!q) return true;
      return (
        e.customerId.toLowerCase().includes(q) ||
        e.displayName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.whatsapp.toLowerCase().includes(q) ||
        e.shopName.toLowerCase().includes(q) ||
        e.district.toLowerCase().includes(q) ||
        e.address.toLowerCase().includes(q) ||
        e.bio.toLowerCase().includes(q) ||
        e.uid.toLowerCase().includes(q)
      );
    });
  }, [entries, filterMode, searchQuery]);

  const handleCopyId = async (idText: string) => {
    try {
      await navigator.clipboard.writeText(idText);
      setCopiedId(idText);
      setTimeout(() => setCopiedId((prev) => (prev === idText ? null : prev)), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const filterTabs: Array<{ id: CustomerFilterMode; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'saved', label: 'Biodata Saved' },
    { id: 'professional', label: 'Professional' },
    { id: 'intermediate', label: 'Intermediate' },
    { id: 'beginner', label: 'Beginner' },
    { id: 'unfilled', label: 'Not Filled' },
  ];

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Wallets, Support & System"
        title="Customer Profiles & Support IDs"
        description="কাস্টমারের Support ID (AAH-XXXXXX), নাম, মোবাইল, WhatsApp, দোকানের নাম, জেলা বা ইমেইল দিয়ে যেকোনো ইউজারকে সাথে সাথে খুঁজে বের করুন।"
      />

      {/* Compact single-elevation summary metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Total Customers
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[#0B1F4D] tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Biodata Saved
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-emerald-700 tabular-nums">
            {stats.savedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Active Wallet Bal
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[#0B1F4D] tabular-nums">
            {stats.walletCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg px-4 py-3">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Linked Orders
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-slate-900 tabular-nums">
            {stats.totalOrders}
          </p>
        </div>
      </div>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search by Support ID (AAH-XXXXXX), name, phone, WhatsApp, shop, district, or email..."
        totalCount={entries.length}
        filteredCount={filteredEntries.length}
      />

      {/* Filter segmented bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {filterTabs.map((t) => {
          const active = filterMode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterMode(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3 px-4">Support ID</th>
                <th className="py-3 px-4">Customer & Shop</th>
                <th className="py-3 px-4">Contact & Location</th>
                <th className="py-3 px-4">Wallet / Orders</th>
                <th className="py-3 px-4 text-right">Quick Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredEntries.map((c) => {
                const displayName = c.displayName || 'Unnamed Customer';
                const initial = displayName.charAt(0).toUpperCase();
                const hasPhone = c.phone.trim().length > 0;
                const waSource = c.whatsapp.trim() || c.phone.trim();
                const waInfo = waSource
                  ? formatSupportContact(
                      waSource,
                      `আসসালামু আলাইকুম ${displayName}, Al Amin Hardware Academy থেকে বলছি (Support ID: ${c.customerId})।`
                    )
                  : null;
                const telInfo = hasPhone ? formatSupportContact(c.phone) : null;
                const isCopied = copiedId === c.customerId;

                return (
                  <tr key={c.uid} className="hover:bg-slate-50/70 align-top">
                    {/* Support ID */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleCopyId(c.customerId)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0B1F4D] bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded px-2 py-1 tabular-nums cursor-pointer transition-colors"
                        title="Copy Support ID"
                      >
                        {c.customerId}
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-500" />
                        )}
                      </button>
                      <p className="mt-1.5 text-[10px] font-mono text-slate-400">
                        {c.hasProfile ? 'Biodata saved' : 'Auto from orders/wallet'}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400 truncate max-w-[130px]" title={c.uid}>
                        UID: {c.uid.slice(0, 10)}...
                      </p>
                    </td>

                    {/* Customer & Shop */}
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <div className="flex items-start gap-2.5">
                        <span className="w-8 h-8 rounded-md bg-[#0B1F4D]/8 text-[#0B1F4D] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {initial}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 leading-snug">
                            {displayName}
                          </p>
                          {c.shopName && (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-700">
                              <Store className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{c.shopName}</span>
                            </p>
                          )}
                          {c.email && (
                            <p className="text-xs text-slate-500 break-all mt-0.5">
                              {c.email}
                            </p>
                          )}
                          {c.bio && (
                            <p className="mt-1.5 text-[11px] text-slate-600 leading-relaxed max-w-sm border-l-2 border-slate-200 pl-2">
                              {c.bio}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Contact & Location */}
                    <td className="py-3.5 px-4 min-w-[210px]">
                      <div className="space-y-1 text-xs">
                        {hasPhone ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-slate-800 tabular-nums">
                              {c.phone}
                            </span>
                            {telInfo && (
                              <a
                                href={telInfo.telHref}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B1F4D] hover:underline"
                                title="Call customer"
                              >
                                <Phone className="w-3 h-3" />
                                Call
                              </a>
                            )}
                            {waInfo && (
                              <a
                                href={waInfo.whatsappHref}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                                title="Open WhatsApp chat"
                              >
                                <MessageCircle className="w-3 h-3" />
                                WA
                              </a>
                            )}
                          </div>
                        ) : (
                          <p className="text-slate-400">No phone added</p>
                        )}
                        {c.whatsapp && c.whatsapp !== c.phone && (
                          <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                            WA: {c.whatsapp}
                          </p>
                        )}
                        {(c.district || c.address) && (
                          <p className="inline-flex items-start gap-1 text-slate-600">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                            <span>
                              {[c.district, c.address].filter(Boolean).join(' · ')}
                            </span>
                          </p>
                        )}
                        {c.experienceLevel && (
                          <p className="text-[11px] font-medium text-slate-500">
                            Level: {EXPERIENCE_LABEL_MAP[c.experienceLevel]}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Wallet / Orders */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-mono font-bold text-emerald-700 tabular-nums">
                        ৳{c.walletBalanceBdt.toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                        Spent: ৳{c.totalSpentBdt.toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-700 tabular-nums mt-0.5">
                        Orders: {c.orderCount}
                      </p>
                    </td>

                    {/* Quick Open */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedIdCard({
                              uid: c.uid,
                              customerId: c.customerId,
                              displayName: displayName,
                              email: c.email,
                              phone: c.phone,
                              whatsapp: c.whatsapp,
                              shopName: c.shopName,
                              district: c.district,
                              address: c.address,
                              experienceLevel: c.experienceLevel,
                              isVerified: c.hasProfile || c.orderCount > 0,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-[#0B1F4D] rounded cursor-pointer"
                          title="View / Print Student ID Card"
                        >
                          <IdCard className="w-3.5 h-3.5" />
                          ID Card
                        </button>
                        {onOpenOrdersForUser && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenOrdersForUser(c.email || c.phone || c.displayName || c.uid)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded cursor-pointer"
                            title="View customer orders"
                          >
                            <ReceiptText className="w-3.5 h-3.5" />
                            Orders
                          </button>
                        )}
                        {onOpenWalletForUser && (
                          <button
                            type="button"
                            onClick={() => onOpenWalletForUser(c.customerId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded cursor-pointer"
                            title="Open customer wallet"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            Wallet
                          </button>
                        )}
                        {onOpenChatForUser && (
                          <button
                            type="button"
                            onClick={() => onOpenChatForUser(c.uid)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#0B1F4D] hover:bg-[#132F73] text-white rounded cursor-pointer"
                            title="Open live chat"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Chat
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-600">
                      No matching customer found.
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Try searching with a Support ID like AAH-482913, phone number, email, or name.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <StudentIdCardModal
        isOpen={Boolean(selectedIdCard)}
        data={selectedIdCard}
        supportPhone={whatsappNumber}
        allowPhotoUpload
        onClose={() => setSelectedIdCard(null)}
      />
    </div>
  );
};

// ==================== 6. ACCESS TOKENS & DEVICE BINDING ====================

interface TokensViewProps {
  tokens: AccessTokenRecord[];
  courses: CourseRecord[];
  mintLabel: string;
  onChangeMintLabel: (v: string) => void;
  mintScope: AccessScope;
  onChangeMintScope: (s: AccessScope) => void;
  mintBookIds: string[];
  onChangeMintBookIds: (ids: string[]) => void;
  mintCourseId: string;
  onChangeMintCourseId: (v: string) => void;
  mintMaxViews: string;
  onChangeMintMaxViews: (v: string) => void;
  minting: boolean;
  mintedCode: string;
  onMintManual: (e: React.FormEvent) => void;
  tokenActionCode: string | null;
  copiedText: string | null;
  onCopy: (text: string) => void;
  onDetachDevice: (tokenCode: string, slot: DeviceType) => void;
  onUpdateTokenBooks: (token: AccessTokenRecord, nextBookIds: string[]) => void;
  onToggleTokenStatus: (token: AccessTokenRecord) => void;
  onDeleteToken: (tokenCode: string) => void;
  searchSeed?: SearchSeed;
}

export const TokensView: React.FC<TokensViewProps> = ({
  tokens,
  courses,
  mintLabel,
  onChangeMintLabel,
  mintScope,
  onChangeMintScope,
  mintBookIds,
  onChangeMintBookIds,
  mintCourseId,
  onChangeMintCourseId,
  mintMaxViews,
  onChangeMintMaxViews,
  minting,
  mintedCode,
  onMintManual,
  tokenActionCode,
  copiedText,
  onCopy,
  onDetachDevice,
  onUpdateTokenBooks,
  onToggleTokenStatus,
  onDeleteToken,
  searchSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TokenStatus>('all');

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  const buildDirectTokenUrl = (tokenCode: string) =>
    `${window.location.origin}${window.location.pathname}?token=${encodeURIComponent(tokenCode)}`;

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tokens.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.tokenCode.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        t.buyerUid.toLowerCase().includes(q) ||
        t.orderId.toLowerCase().includes(q) ||
        t.accessScope.toLowerCase().includes(q) ||
        t.courseId.toLowerCase().includes(q) ||
        (t.mobileDeviceName ?? '').toLowerCase().includes(q) ||
        (t.desktopDeviceName ?? '').toLowerCase().includes(q)
      );
    });
  }, [tokens, statusFilter, searchQuery]);

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Books & Token Security"
        title="Reader & Course Access Tokens"
        description="যেকোনো টোকেন কোড, ইউজার, অর্ডার আইডি বা বাউন্ড ডিভাইস নাম দিয়ে খুঁজুন; ১টি বইয়ে ২য় বই ফ্রি করুন অথবা ১ ক্লিকে ডিভাইস ডিটাচ করুন।"
      />

      {/* Mint Manual Token */}
      <form
        onSubmit={onMintManual}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900">
          Create Manual Access Token (VIP / Gift / Student Replacement)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Recipient / Label *
            </label>
            <input
              type="text"
              required
              minLength={1}
              maxLength={80}
              value={mintLabel}
              onChange={(e) => onChangeMintLabel(e.target.value)}
              placeholder="e.g. Rahim Repair Shop"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Token Scope *
            </label>
            <select
              value={mintScope}
              onChange={(e) => onChangeMintScope(e.target.value as AccessScope)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="book">PDF Book Access</option>
              <option value="course">Video Course Access</option>
              <option value="bundle">Full Bundle (Books + Courses)</option>
            </select>
          </div>

          {(mintScope === 'book' || mintScope === 'bundle') && (
            <div className="sm:col-span-2 lg:col-span-4 bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-800">
                  Allowed Books for This Token (Exact Combo Access)
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {mintBookIds.length === 0
                    ? mintScope === 'bundle'
                      ? '0 books (Courses only)'
                      : 'Select at least 1 book'
                    : `${mintBookIds.length} book${mintBookIds.length === 1 ? '' : 's'} selected`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {BOOK_CATALOG.map((book) => {
                  const checked = mintBookIds.includes(book.id);
                  return (
                    <label
                      key={book.id}
                      className={`flex items-center gap-2 px-3 py-2 rounded border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-blue-50 border-blue-300 text-[#0B1F4D] font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          onChangeMintBookIds(
                            checked
                              ? mintBookIds.filter((id) => id !== book.id)
                              : [...mintBookIds, book.id]
                          );
                        }}
                        className="w-4 h-4 accent-[#0B1F4D]"
                      />
                      <span className="truncate">
                        {book.code}: {book.shortLabel}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {mintScope === 'course' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Course *
              </label>
              <select
                required
                value={mintCourseId}
                onChange={(e) => onChangeMintCourseId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="">Choose course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Max Views *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={mintMaxViews}
              onChange={(e) =>
                onChangeMintMaxViews(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {mintedCode ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-emerald-700">Minted:</span>
              <code className="font-mono font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded text-emerald-900">
                {mintedCode}
              </code>
              <button
                type="button"
                onClick={() => onCopy(mintedCode)}
                className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 rounded bg-white cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy Code</span>
              </button>
              <button
                type="button"
                onClick={() => onCopy(buildDirectTokenUrl(mintedCode))}
                className="inline-flex items-center gap-1 px-2 py-1 border border-blue-300 text-blue-700 rounded bg-white cursor-pointer"
              >
                <Link2 className="w-3 h-3" />
                <span>Copy Link</span>
              </button>
            </div>
          ) : (
            <span className="text-xs text-slate-500">
              Tokens bind automatically to 1 Mobile + 1 PC on first use.
            </span>
          )}
          <button
            type="submit"
            disabled={minting}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
          >
            {minting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>Mint Token</span>
          </button>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search tokens by code (AMHS-...), label, UID, order ID, device name, or scope..."
        totalCount={tokens.length}
        filteredCount={filteredTokens.length}
        rightSlot={
          <div className="flex items-center gap-1.5">
            {(['all', 'active', 'revoked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3 px-4">Token &amp; Label</th>
                <th className="py-3 px-4">Scope &amp; Views</th>
                <th className="py-3 px-4">Bound Devices (1 Mobile + 1 PC)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredTokens.map((t) => {
                const busy = tokenActionCode === t.tokenCode;
                const allowedBookIds = resolveTokenAllowedBookIds(t);
                const allowedLabels = allowedBookIds.map((bid) => {
                  const found = BOOK_CATALOG.find((b) => b.id === bid);
                  return found ? `${found.code} (${found.shortLabel})` : bid;
                });
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <code className="font-mono font-bold text-slate-900">
                          {t.tokenCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => onCopy(t.tokenCode)}
                          className="text-slate-400 hover:text-slate-900 cursor-pointer"
                        >
                          {copiedText === t.tokenCode ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{t.label}</p>
                      <span
                        className={`inline-block font-mono text-[10px] uppercase font-bold mt-1 ${
                          t.status === 'active'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-xs space-y-1">
                      <span className="font-mono uppercase font-semibold text-blue-700 block">
                        {t.accessScope}
                        {Array.isArray(t.allowedBookIds) && (
                          <span className="ml-1.5 text-[10px] font-normal text-emerald-700">
                            · EXACT
                          </span>
                        )}
                      </span>
                      {(t.accessScope === 'book' || t.accessScope === 'bundle') && (
                        <p className="text-[11px] text-slate-700 leading-snug">
                          {allowedLabels.length > 0
                            ? allowedLabels.join(' + ')
                            : 'No PDF books (Courses only)'}
                        </p>
                      )}
                      <span className="font-mono text-slate-500 tabular-nums block">
                        Views: {t.viewCount} / {t.maxViews}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-xs space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="text-slate-700 truncate max-w-[180px]">
                          {t.mobileDeviceName || 'Mobile Slot Open'}
                        </span>
                        {t.mobileDeviceId && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onDetachDevice(t.tokenCode, 'mobile')
                            }
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono border border-amber-300 text-amber-800 rounded hover:bg-amber-50 cursor-pointer"
                          >
                            <Unlink className="w-2.5 h-2.5" />
                            <span>Detach</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Laptop className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="text-slate-700 truncate max-w-[180px]">
                          {t.desktopDeviceName || 'PC Slot Open'}
                        </span>
                        {t.desktopDeviceId && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onDetachDevice(t.tokenCode, 'desktop')
                            }
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono border border-amber-300 text-amber-800 rounded hover:bg-amber-50 cursor-pointer"
                          >
                            <Unlink className="w-2.5 h-2.5" />
                            <span>Detach</span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5 max-w-[320px]">
                        {(t.accessScope === 'book' || t.accessScope === 'bundle') && (
                          <div className="flex flex-wrap items-center justify-end gap-1 w-full mb-1">
                            {BOOK_CATALOG.map((book) => {
                              const hasBook = allowedBookIds.includes(book.id);
                              return (
                                <button
                                  key={`${t.tokenCode}_${book.id}`}
                                  type="button"
                                  disabled={busy}
                                  title={`${hasBook ? 'Remove' : 'Grant'} ${book.label}`}
                                  onClick={() => {
                                    const next = hasBook
                                      ? allowedBookIds.filter((id) => id !== book.id)
                                      : [...allowedBookIds, book.id];
                                    onUpdateTokenBooks(t, next);
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded border cursor-pointer transition-colors ${
                                    hasBook
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                  }`}
                                >
                                  <BookOpen className="w-2.5 h-2.5" />
                                  <span>
                                    {hasBook ? '✓' : '+'} {book.code.replace('Book ', 'B')}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onToggleTokenStatus(t)}
                          className="px-2.5 py-1 text-xs border border-slate-300 text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          {t.status === 'active' ? 'Revoke' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteToken(t.tokenCode)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-rose-300 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredTokens.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No access tokens match this filter or search query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==================== 7. DEVICE CHANGE REQUESTS VIEW ====================

interface DeviceRequestsViewProps {
  deviceChangeRequests: DeviceChangeRequestRecord[];
  deviceReqNotes: Record<string, string>;
  onChangeDeviceReqNote: (id: string, val: string) => void;
  processingDeviceReqId: string | null;
  onApproveDeviceChange: (req: DeviceChangeRequestRecord) => void;
  onRejectDeviceChange: (req: DeviceChangeRequestRecord) => void;
  onDeleteDeviceChange: (id: string) => void;
  searchSeed?: SearchSeed;
}

export const DeviceRequestsView: React.FC<DeviceRequestsViewProps> = ({
  deviceChangeRequests,
  deviceReqNotes,
  onChangeDeviceReqNote,
  processingDeviceReqId,
  onApproveDeviceChange,
  onRejectDeviceChange,
  onDeleteDeviceChange,
  searchSeed,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceChangeStatus>(
    'all'
  );

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deviceChangeRequests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.tokenCode.toLowerCase().includes(q) ||
        r.requesterName.toLowerCase().includes(q) ||
        r.requesterEmail.toLowerCase().includes(q) ||
        r.requesterUid.toLowerCase().includes(q) ||
        r.newDeviceName.toLowerCase().includes(q) ||
        r.previousDeviceName.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q)
      );
    });
  }, [deviceChangeRequests, statusFilter, searchQuery]);

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Books & Token Security"
        title="Device Switch & Hardware Binding Requests"
        description="যেসব স্টুডেন্ট মোবাইল বা পিসি পরিবর্তন করে নতুন ডিভাইসে রিডার আনলক করতে চাইছে তাদের আবেদন যাচাই করে অনুমোদন দিন।"
      />

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search by student name, email, token code, device name, or reason..."
        totalCount={deviceChangeRequests.length}
        filteredCount={filteredRequests.length}
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No device change requests match this filter or search query.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredRequests.map((req) => {
              const busy = processingDeviceReqId === req.id;
              return (
                <div
                  key={req.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <MonitorSmartphone className="w-4 h-4 text-[#0B1F4D]" />
                      <code className="font-mono font-bold text-slate-900">
                        {req.tokenCode}
                      </code>
                      <span
                        className={`font-mono uppercase font-bold ${
                          req.status === 'approved'
                            ? 'text-emerald-700'
                            : req.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {req.status}
                      </span>
                      <span className="font-mono uppercase text-blue-700 font-semibold">
                        · {req.deviceType}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900">
                      {req.requesterName}{' '}
                      <span className="font-normal text-xs text-slate-600">
                        ({req.requesterEmail})
                      </span>
                    </p>

                    <div className="text-xs font-mono bg-slate-50 border border-slate-200 rounded px-3 py-2 space-y-1">
                      <p>
                        Old: <strong>{req.previousDeviceName || 'None'}</strong> →{' '}
                        New:{' '}
                        <strong className="text-blue-700">
                          {req.newDeviceName}
                        </strong>
                      </p>
                      <p className="font-sans text-slate-600">
                        Reason: {req.reason}
                      </p>
                    </div>

                    {req.status === 'pending' && (
                      <input
                        type="text"
                        maxLength={300}
                        value={deviceReqNotes[req.id] ?? ''}
                        onChange={(e) =>
                          onChangeDeviceReqNote(req.id, e.target.value)
                        }
                        placeholder="Optional admin note..."
                        className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onApproveDeviceChange(req)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          <span>Approve &amp; Switch Device</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRejectDeviceChange(req)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDeleteDeviceChange(req.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold rounded-md cursor-pointer"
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
    </div>
  );
};

// ==================== 8. SYSTEM MAINTENANCE VIEW ====================

export interface ClearDbChoices {
  orders: boolean;
  tokens: boolean;
  wallets: boolean;
  refundRequests: boolean;
  trainingApplications: boolean;
  courses: boolean;
  remoteServices: boolean;
  storeProducts: boolean;
  productLicenses: boolean;
  certificates: boolean;
  coupons: boolean;
  techResources: boolean;
}

interface SystemMaintenanceViewProps {
  clearChoices: ClearDbChoices;
  onChangeClearChoices: (next: ClearDbChoices) => void;
  clearConfirmText: string;
  onChangeClearConfirmText: (v: string) => void;
  clearingDb: boolean;
  clearResultMsg: string;
  onClearDatabase: (e: React.FormEvent) => void;
  onOpenBooksSettings: () => void;
  onOpenPaymentSettings: () => void;
}

export const SystemMaintenanceView: React.FC<SystemMaintenanceViewProps> = ({
  clearChoices,
  onChangeClearChoices,
  clearConfirmText,
  onChangeClearConfirmText,
  clearingDb,
  clearResultMsg,
  onClearDatabase,
  onOpenBooksSettings,
  onOpenPaymentSettings,
}) => {
  const clearItems: Array<{
    key: keyof ClearDbChoices;
    label: string;
    desc: string;
  }> = [
    {
      key: 'orders',
      label: 'Orders & Payment Deposits',
      desc: 'All customer order records and payment verification history',
    },
    {
      key: 'tokens',
      label: 'Access Tokens',
      desc: 'All issued reader and course access token codes',
    },
    {
      key: 'wallets',
      label: 'Customer Wallets',
      desc: 'All user wallet balance records',
    },
    {
      key: 'refundRequests',
      label: 'Refund Applications',
      desc: 'Service failure refund tickets',
    },
    {
      key: 'trainingApplications',
      label: 'Training Applications',
      desc: 'Live shop admission forms & seat IDs',
    },
    {
      key: 'courses',
      label: 'Courses & Playlists',
      desc: 'Video courses, lesson playlists, and enrollments',
    },
    {
      key: 'remoteServices',
      label: 'Remote Services',
      desc: 'Android & iPhone remote service listings',
    },
    {
      key: 'storeProducts',
      label: 'Shop Products',
      desc: 'Software licenses and hardware tools catalog',
    },
    {
      key: 'productLicenses',
      label: 'Digital License Vault',
      desc: 'All pasted software keys in the encrypted vault',
    },
    {
      key: 'certificates',
      label: 'Student Certificates',
      desc: 'Issued CERT-XXXX-XXXX academy credential records',
    },
    {
      key: 'coupons',
      label: 'Discount Coupons',
      desc: 'Promo discount coupon codes and usage counters',
    },
    {
      key: 'techResources',
      label: 'Drivers & Tools Hub',
      desc: 'Published USB drivers, flash tools, and ISP pinout links',
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <AdminSubjectHeader
        subjectGroup="Wallets, Support & System"
        title="System Maintenance & Cleanup"
        description="প্রয়োজন অনুযায়ী নির্দিষ্ট ডেটাবেস সেকশন পরিষ্কার করুন। বইয়ের মূল্য ও পেমেন্ট অ্যাকাউন্ট সেটিংস আলাদা সাবজেক্ট ট্যাবে রাখা হয়েছে।"
        actions={
          <>
            <button
              type="button"
              onClick={onOpenBooksSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0B1F4D]" />
              <span>Books &amp; 1+1 Offer</span>
            </button>
            <button
              type="button"
              onClick={onOpenPaymentSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[#0B1F4D]" />
              <span>Payment Accounts</span>
            </button>
          </>
        }
      />

      <form
        onSubmit={onClearDatabase}
        className="bg-white border border-rose-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Selective Database Cleanup (Irreversible)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              যে সেকশনগুলো মুছতে চান সেগুলোতে টিক দিন এবং নিচে{' '}
              <code className="font-mono font-bold text-rose-700">CLEAR</code>{' '}
              লিখে সাবমিট করুন।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {clearItems.map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-2.5 p-3 rounded border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100/70"
            >
              <input
                type="checkbox"
                checked={clearChoices[item.key]}
                onChange={(e) =>
                  onChangeClearChoices({
                    ...clearChoices,
                    [item.key]: e.target.checked,
                  })
                }
                className="w-4 h-4 mt-0.5 accent-rose-600"
              />
              <span className="min-w-0">
                <span className="block text-xs font-bold text-slate-900">
                  {item.label}
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">
                  {item.desc}
                </span>
              </span>
            </label>
          ))}
        </div>

        {clearResultMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded px-3.5 py-2.5">
            {clearResultMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <input
            type="text"
            value={clearConfirmText}
            onChange={(e) => onChangeClearConfirmText(e.target.value)}
            placeholder='Type "CLEAR" to confirm'
            className="w-full sm:w-56 px-3 py-2 text-sm font-mono border border-rose-300 rounded-md"
          />
          <button
            type="submit"
            disabled={clearingDb}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-700 hover:bg-rose-800 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
          >
            {clearingDb ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            <span>Clear Selected Sections</span>
          </button>
        </div>
      </form>
    </div>
  );
};
