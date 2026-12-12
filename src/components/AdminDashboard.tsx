import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  approveOrderAndIssueToken,
  mintManualToken,
  rejectOrder,
  saveStoreSettings,
  subscribeToAdminOrders,
  subscribeToAdminTokens,
  toggleAccessTokenStatus,
} from '../services/storeService';
import type {
  AccessTokenRecord,
  OrderRecord,
  OrderStatus,
  StoreSettings,
} from '../types/bookStore';

interface AdminDashboardProps {
  user: User;
  settings: StoreSettings;
  onSettingsSaved: (next: StoreSettings) => void;
  onPreviewReaderWithToken: (tokenCode: string) => void;
}

type AdminTab = 'orders' | 'tokens' | 'settings';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  settings,
  onSettingsSaved,
  onPreviewReaderWithToken,
}) => {
  const [tab, setTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [tokens, setTokens] = useState<AccessTokenRecord[]>([]);

  // Orders filter & actions
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Manual Token Minting
  const [mintLabel, setMintLabel] = useState('');
  const [mintMaxViews, setMintMaxViews] = useState('100');
  const [minting, setMinting] = useState(false);
  const [mintedCode, setMintedCode] = useState('');
  const [tokenActionCode, setTokenActionCode] = useState<string | null>(null);

  // Settings Editor
  const [formSettings, setFormSettings] = useState<Omit<StoreSettings, 'updatedAt'>>({
    bookTitle: settings.bookTitle,
    bookSubtitle: settings.bookSubtitle,
    priceBdt: settings.priceBdt,
    regularPriceBdt: settings.regularPriceBdt,
    bkashNumber: settings.bkashNumber,
    nagadNumber: settings.nagadNumber,
    rocketNumber: settings.rocketNumber,
    bankDetails: settings.bankDetails,
    whatsappNumber: settings.whatsappNumber,
    paymentInstructions: settings.paymentInstructions,
    isAvailable: settings.isAvailable,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setFormSettings({
      bookTitle: settings.bookTitle,
      bookSubtitle: settings.bookSubtitle,
      priceBdt: settings.priceBdt,
      regularPriceBdt: settings.regularPriceBdt,
      bkashNumber: settings.bkashNumber,
      nagadNumber: settings.nagadNumber,
      rocketNumber: settings.rocketNumber,
      bankDetails: settings.bankDetails,
      whatsappNumber: settings.whatsappNumber,
      paymentInstructions: settings.paymentInstructions,
      isAvailable: settings.isAvailable,
    });
  }, [settings]);

  useEffect(() => {
    const unsubOrders = subscribeToAdminOrders(setOrders);
    const unsubTokens = subscribeToAdminTokens(setTokens);
    return () => {
      unsubOrders();
      unsubTokens();
    };
  }, []);

  const kpis = useMemo(() => {
    const approvedOrders = orders.filter((o) => o.status === 'approved');
    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const totalRevenue = approvedOrders.reduce(
      (sum, o) => sum + (Number(o.amountBdt) || 0),
      0
    );
    const activeTokens = tokens.filter((t) => t.status === 'active').length;
    return {
      totalRevenue,
      pendingCount: pendingOrders.length,
      approvedCount: approvedOrders.length,
      activeTokens,
    };
  }, [orders, tokens]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q) ||
        o.buyerPhone.toLowerCase().includes(q) ||
        o.transactionId.toLowerCase().includes(q) ||
        o.senderNumber.toLowerCase().includes(q) ||
        o.accessTokenCode.toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, searchTerm]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleApproveOrder = async (order: OrderRecord) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      await approveOrderAndIssueToken({
        order,
        adminUid: user.uid,
        maxViews: 100,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to approve order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleRejectOrder = async (order: OrderRecord) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      await rejectOrder(
        order.id,
        'Transaction ID could not be matched. Please contact support on WhatsApp.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reject order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleMintManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setMinting(true);
    setMintedCode('');
    try {
      const code = await mintManualToken({
        label: mintLabel,
        maxViews: parseInt(mintMaxViews, 10) || 100,
        adminUid: user.uid,
      });
      setMintedCode(code);
      setMintLabel('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to create token.'
      );
    } finally {
      setMinting(false);
    }
  };

  const handleToggleToken = async (token: AccessTokenRecord) => {
    setActionError('');
    setTokenActionCode(token.tokenCode);
    try {
      await toggleAccessTokenStatus(
        token.tokenCode,
        token.status === 'active' ? 'revoked' : 'active'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update token status.'
      );
    } finally {
      setTokenActionCode(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSettingsSavedMsg('');
    setSavingSettings(true);
    try {
      await saveStoreSettings(formSettings);
      onSettingsSaved({ ...formSettings });
      setSettingsSavedMsg('Store settings saved and published.');
      setTimeout(() => setSettingsSavedMsg(''), 3000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const buildDirectTokenUrl = (tokenCode: string) =>
    `${window.location.origin}/?token=${encodeURIComponent(tokenCode)}`;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1">
            Seller Control Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Sales, Payments & Access Tokens
          </h1>
          <p className="text-sm text-slate-600">
            Verify bKash/Nagad/Rocket TrxIDs, issue PDF access tokens, and manage
            store pricing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              tab === 'orders'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Orders ({kpis.pendingCount} Pending)
          </button>
          <button
            type="button"
            onClick={() => setTab('tokens')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              tab === 'tokens'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Access Tokens ({tokens.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer ${
              tab === 'settings'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Store Settings</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Approved Revenue
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            ৳{kpis.totalRevenue.toLocaleString()}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Pending Review
          </span>
          <span className="text-2xl font-bold font-mono text-amber-700 tabular-nums">
            {kpis.pendingCount}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Approved Sales
          </span>
          <span className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {kpis.approvedCount}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Active Tokens
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {kpis.activeTokens}
          </span>
        </div>
      </div>

      {actionError && (
        <div className="mb-6 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-md px-4 py-3 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* TAB 1: ORDERS & PAYMENT VERIFICATION */}
      {tab === 'orders' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`px-3 py-1.5 text-xs font-mono uppercase font-semibold rounded border cursor-pointer ${
                      orderFilter === status
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {status}
                  </button>
                )
              )}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search TrxID, phone, name..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No matching orders found.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredOrders.map((order) => {
                const isPending = order.status === 'pending';
                const isApproved = order.status === 'approved';
                const busy = processingOrderId === order.id;

                return (
                  <div key={order.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-mono font-bold text-slate-900">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span
                          className={`font-mono uppercase font-semibold ${
                            isApproved
                              ? 'text-emerald-700'
                              : isPending
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {order.status}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">
                          {order.createdAt?.toDate
                            ? order.createdAt.toDate().toLocaleString()
                            : 'Just now'}
                        </span>
                      </div>

                      <div className="text-sm">
                        <span className="font-bold text-slate-900">
                          {order.buyerName}
                        </span>{' '}
                        <span className="text-slate-500">
                          ({order.buyerEmail} · {order.buyerPhone})
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                        <span>
                          METHOD:{' '}
                          <strong className="uppercase">{order.paymentMethod}</strong>
                        </span>
                        <span>
                          SENDER: <strong>{order.senderNumber}</strong>
                        </span>
                        <span>
                          TRXID: <strong className="text-blue-700">{order.transactionId}</strong>
                        </span>
                        <span className="tabular-nums">
                          AMOUNT: <strong>৳{order.amountBdt}</strong>
                        </span>
                      </div>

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
                            onClick={() => handleCopy(order.accessTokenCode)}
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            {copiedText === order.accessTokenCode ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copy Code</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(buildDirectTokenUrl(order.accessTokenCode))
                            }
                            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>
                              {copiedText ===
                              buildDirectTokenUrl(order.accessTokenCode)
                                ? 'Link Copied'
                                : 'Copy Direct Link'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {!isApproved && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApproveOrder(order)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          {busy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          <span>Approve & Issue Token</span>
                        </button>
                      )}

                      {isPending && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRejectOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      )}

                      {isApproved && order.accessTokenCode && (
                        <button
                          type="button"
                          onClick={() =>
                            onPreviewReaderWithToken(order.accessTokenCode)
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-blue-700" />
                          <span>Test Token</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACCESS TOKENS & DIRECT MINTING */}
      {tab === 'tokens' && (
        <div className="space-y-6">
          {/* Manual Token Generator */}
          <form
            onSubmit={handleMintManual}
            className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
          >
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Mint Direct Access Token (Offline / WhatsApp Sale)
            </h2>
            <p className="text-xs text-slate-600 mb-4">
              হোয়াটসঅ্যাপ, ফেসবুক বা সরাসরি ক্যাশে বই বিক্রি করলে এখান থেকে নতুন
              অ্যাক্সেস টোকেন তৈরি করে দিন।
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-6">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Buyer / Batch Reference Label *
                </label>
                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={80}
                  value={mintLabel}
                  onChange={(e) => setMintLabel(e.target.value)}
                  placeholder="e.g. Rahim Hardware · Dhaka"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Max View Sessions
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={mintMaxViews}
                  onChange={(e) => setMintMaxViews(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={minting}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {minting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Generate Token</span>
                </button>
              </div>
            </div>

            {mintedCode && (
              <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-emerald-800 font-semibold block">
                    New Token Ready:
                  </span>
                  <code className="font-mono text-base font-bold text-slate-900">
                    {mintedCode}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(mintedCode)}
                    className="px-3 py-1.5 bg-white border border-emerald-300 rounded font-medium text-emerald-900 cursor-pointer"
                  >
                    {copiedText === mintedCode ? 'Copied' : 'Copy Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(buildDirectTokenUrl(mintedCode))}
                    className="px-3 py-1.5 bg-white border border-emerald-300 rounded font-medium text-emerald-900 cursor-pointer"
                  >
                    {copiedText === buildDirectTokenUrl(mintedCode)
                      ? 'Link Copied'
                      : 'Copy Direct URL'}
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Issued Tokens Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-3 px-4">Access Token</th>
                    <th className="py-3 px-4">Reference Label</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Views</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {tokens.map((token) => {
                    const active = token.status === 'active';
                    const busy = tokenActionCode === token.tokenCode;
                    return (
                      <tr key={token.tokenCode} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {token.tokenCode}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {token.label}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                          {token.orderId === 'manual'
                            ? 'Direct Mint'
                            : `Order #${token.orderId.slice(0, 6).toUpperCase()}`}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700">
                          {token.viewCount} / {token.maxViews}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs uppercase font-semibold">
                          <span
                            className={
                              active ? 'text-emerald-700' : 'text-rose-700'
                            }
                          >
                            {token.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(buildDirectTokenUrl(token.tokenCode))}
                              className="px-2.5 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 cursor-pointer"
                            >
                              {copiedText === buildDirectTokenUrl(token.tokenCode)
                                ? 'Copied URL'
                                : 'Copy Link'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleToken(token)}
                              className={`px-2.5 py-1 text-xs rounded border font-medium cursor-pointer ${
                                active
                                  ? 'border-rose-300 text-rose-700 hover:bg-rose-50'
                                  : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {active ? 'Revoke' : 'Reactivate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {tokens.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-slate-500 text-sm"
                      >
                        No access tokens issued yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STORE & PAYMENT SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-6 max-w-4xl"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Storefront & Merchant Payment Settings
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Update your book price and bKash / Nagad / Rocket / Bank account
              numbers shown to buyers at checkout.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Book Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={formSettings.bookTitle}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, bookTitle: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Book Subtitle / Description
              </label>
              <textarea
                rows={2}
                required
                minLength={3}
                maxLength={320}
                value={formSettings.bookSubtitle}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    bookSubtitle: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Selling Price (BDT ৳)
              </label>
              <input
                type="number"
                required
                min={50}
                max={50000}
                value={formSettings.priceBdt}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    priceBdt: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Regular Price (BDT ৳)
              </label>
              <input
                type="number"
                required
                min={50}
                max={100000}
                value={formSettings.regularPriceBdt}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    regularPriceBdt: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                bKash Number
              </label>
              <input
                type="text"
                maxLength={30}
                value={formSettings.bkashNumber}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    bkashNumber: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nagad Number
              </label>
              <input
                type="text"
                maxLength={30}
                value={formSettings.nagadNumber}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    nagadNumber: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Rocket Number
              </label>
              <input
                type="text"
                maxLength={30}
                value={formSettings.rocketNumber}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    rocketNumber: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Support WhatsApp Number
              </label>
              <input
                type="text"
                maxLength={30}
                value={formSettings.whatsappNumber}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    whatsappNumber: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Bank Transfer Details
              </label>
              <input
                type="text"
                maxLength={400}
                value={formSettings.bankDetails}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    bankDetails: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Checkout Payment Instructions
              </label>
              <textarea
                rows={4}
                maxLength={800}
                value={formSettings.paymentInstructions}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    paymentInstructions: e.target.value,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
              <input
                id="store-available"
                type="checkbox"
                checked={formSettings.isAvailable}
                onChange={(e) =>
                  setFormSettings({
                    ...formSettings,
                    isAvailable: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <label
                htmlFor="store-available"
                className="text-sm font-medium text-slate-800"
              >
                Accept new book orders online
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
            {settingsSavedMsg ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <ShieldCheck className="w-4 h-4" />
                {settingsSavedMsg}
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                Changes reflect immediately for all visitors.
              </span>
            )}

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save & Publish Settings</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
