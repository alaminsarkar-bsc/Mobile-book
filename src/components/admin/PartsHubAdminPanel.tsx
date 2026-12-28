import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  EyeOff,
  Flag,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Store,
  Trash2,
} from 'lucide-react';
import {
  adminResolvePartsReport,
  adminResolveSellerVerification,
  adminUpdatePartsListing,
  createPartsListing,
  deletePartsListing,
  savePartsHubConfigAdmin,
  subscribeToAllPartsListingsAdmin,
  subscribeToAllSellerVerificationsAdmin,
  subscribeToPartsHubConfig,
  subscribeToPartsReportsAdmin,
} from '../../services/partsHubService';
import {
  DEFAULT_PARTS_HUB_CONFIG,
  PARTS_REPORT_REASONS,
  type PartsHubConfig,
  type PartsListingRecord,
  type PartsListingStatus,
  type PartsReportRecord,
  type PartsSellerVerificationRecord,
} from '../../types/partsHub';

type AdminSubTab = 'listings' | 'verifications' | 'reports' | 'pricing';

interface PartsHubAdminPanelProps {
  adminUid: string;
  adminName: string;
  onError?: (msg: string) => void;
}

const SAMPLE_SHOWCASE_ADS = [
  {
    title: 'Samsung Galaxy A52 / A52s Original Pulled Super AMOLED Display',
    category: 'display' as const,
    brand: 'Samsung',
    model: 'A525F / A528B',
    condition: 'pulled_original' as const,
    priceBdt: 3850,
    quantity: 4,
    warrantyNote: '24-hour frame check warranty',
    deliveryOption: 'both' as const,
    division: 'Dhaka',
    district: 'Dhaka',
    area: 'Motaleb Plaza',
    description:
      'Fresh pulled original Super AMOLED display with clean glass and tested touch/fingerprint. Available for wholesale pickup or courier COD nationwide.',
  },
  {
    title: 'iPhone 13 Pro Max Logic Board (Clean / Pulled Tested Parts)',
    category: 'motherboard' as const,
    brand: 'iPhone / Apple',
    model: 'A2643',
    condition: 'pulled_original' as const,
    priceBdt: 14500,
    quantity: 2,
    warrantyNote: 'Video test provided before shipping',
    deliveryOption: 'courier_cod' as const,
    division: 'Chattogram',
    district: 'Chattogram',
    area: 'Reazuddin Bazar',
    description:
      'Original pulled motherboard tray stock. Suitable for board-level technicians and certified shop repairs across Bangladesh.',
  },
  {
    title: 'Qualcomm PMI632 & MediaTek MT6357 Power IC Wholesale Lot (10 pcs)',
    category: 'ic_pmic_cpu' as const,
    brand: 'Universal / IC',
    model: 'PMI632 / MT6357CRV',
    condition: 'brand_new' as const,
    priceBdt: 1650,
    quantity: 12,
    warrantyNote: 'Factory sealed anti-static tape',
    deliveryOption: 'both' as const,
    division: 'Dhaka',
    district: 'Dhaka',
    area: 'Gulistan Underground',
    description:
      'Fresh factory-sealed PMIC and charging IC combo pack for daily dead boot and no-charging motherboard repairs.',
  },
  {
    title: 'Redmi Note 10 / 11 Dead Scrap Motherboards (5 pcs Technician Lot)',
    category: 'dead_board' as const,
    brand: 'Xiaomi / Redmi',
    model: 'M2101K7AG / 2201117TG',
    condition: 'dead_scrap' as const,
    priceBdt: 2100,
    quantity: 5,
    warrantyNote: 'Sold as scrap for IC pulling',
    deliveryOption: 'both' as const,
    division: 'Rajshahi',
    district: 'Rajshahi',
    area: 'Shaheb Bazar',
    description:
      'Untouched dead boards collected from local shops. Great for pulling audio IC, WTR, RF, charging connectors, and small SMD passives.',
  },
  {
    title: 'Precision Hot Air Rework Nozzle & BGA Stencil Complete Kit',
    category: 'tools_machine' as const,
    brand: 'Universal / IC',
    model: 'PRO-BGA-24',
    condition: 'brand_new' as const,
    priceBdt: 2800,
    quantity: 6,
    warrantyNote: '7-day replacement on transit damage',
    deliveryOption: 'both' as const,
    division: 'Khulna',
    district: 'Khulna',
    area: 'Shibbari',
    description:
      'Heavy-duty steel BGA stencils, curved tweezers, and precision screwdriver kit tailored for daily Android & iPhone micro-soldering benches.',
  },
  {
    title: 'Original Type-C Sub-Board Charging Flex Bundle (Mixed 15 pcs)',
    category: 'charging_flex' as const,
    brand: 'Vivo',
    model: 'Y20 / Y21 / A16 / Note 12',
    condition: 'brand_new' as const,
    priceBdt: 1950,
    quantity: 8,
    warrantyNote: 'Tested mic & fast charging lines',
    deliveryOption: 'both' as const,
    division: 'Sylhet',
    district: 'Sylhet',
    area: 'Zindabazar',
    description:
      'Fast-moving wholesale charging sub-board combo ready for same-day courier dispatch from Zindabazar.',
  },
];

export const PartsHubAdminPanel: React.FC<PartsHubAdminPanelProps> = ({
  adminUid,
  adminName,
  onError,
}) => {
  const [subTab, setSubTab] = useState<AdminSubTab>('listings');
  const [config, setConfig] = useState<PartsHubConfig>(DEFAULT_PARTS_HUB_CONFIG);
  const [listings, setListings] = useState<PartsListingRecord[]>([]);
  const [verifications, setVerifications] = useState<PartsSellerVerificationRecord[]>([]);
  const [reports, setReports] = useState<PartsReportRecord[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'featured' | PartsListingStatus>('all');
  const [busyId, setBusyId] = useState('');
  const [savingCfg, setSavingCfg] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const u1 = subscribeToPartsHubConfig(setConfig);
    const u2 = subscribeToAllPartsListingsAdmin(setListings);
    const u3 = subscribeToAllSellerVerificationsAdmin(setVerifications);
    const u4 = subscribeToPartsReportsAdmin(setReports);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), 3500);
    return () => window.clearTimeout(t);
  }, [notice]);

  const counts = useMemo(() => {
    return {
      active: listings.filter((l) => l.status === 'active').length,
      pending: listings.filter((l) => l.status === 'pending_review').length,
      featured: listings.filter((l) => l.isFeatured).length,
      pendingVerify: verifications.filter((v) => v.status === 'pending').length,
      openReports: reports.filter((r) => r.status === 'open').length,
    };
  }, [listings, verifications, reports]);

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      if (statusFilter === 'featured' && !l.isFeatured) return false;
      if (statusFilter !== 'all' && statusFilter !== 'featured' && l.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return [l.title, l.district, l.area, l.sellerName, l.shopName, l.model]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [listings, search, statusFilter]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await savePartsHubConfigAdmin({
        enabled: config.enabled,
        freePostsPerMonth: config.freePostsPerMonth,
        extraPostFeeBdt: config.extraPostFeeBdt,
        boost7DaysFeeBdt: config.boost7DaysFeeBdt,
        boost15DaysFeeBdt: config.boost15DaysFeeBdt,
        verifiedBadgeFeeBdt: config.verifiedBadgeFeeBdt,
        requireAdminApproval: config.requireAdminApproval,
        promoBannerText: config.promoBannerText,
      });
      setNotice('Parts Hub pricing & rules saved.');
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Failed to save config.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleSeedShowcase = async () => {
    setSeeding(true);
    try {
      for (const item of SAMPLE_SHOWCASE_ADS) {
        await createPartsListing({
          sellerUid: adminUid,
          sellerName: adminName || 'Al Amin Hardware Academy',
          shopName: 'Al Amin Verified Partner',
          sellerVerified: true,
          isAdminUser: true,
          title: item.title,
          category: item.category,
          brand: item.brand,
          model: item.model,
          condition: item.condition,
          priceBdt: item.priceBdt,
          negotiable: true,
          quantity: item.quantity,
          warrantyNote: item.warrantyNote,
          deliveryOption: item.deliveryOption,
          division: item.division,
          district: item.district,
          area: item.area,
          description: item.description,
          imageUrl: '',
          extraImageUrl: '',
          contactPhone: '',
          contactWhatsapp: '',
          hidePhone: true,
          callHours: '',
          feeToPayBdt: 0,
          requireAdminApproval: false,
        });
      }
      setNotice('Added 6 showcase listings across Dhaka, Chattogram, Rajshahi, Khulna & Sylhet.');
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Seed failed.');
    } finally {
      setSeeding(false);
    }
  };

  const handleListingAction = async (
    id: string,
    updates: Parameters<typeof adminUpdatePartsListing>[1],
    msg: string
  ) => {
    setBusyId(id);
    try {
      await adminUpdatePartsListing(id, updates);
      setNotice(msg);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteListing = async (id: string) => {
    setBusyId(id);
    try {
      await deletePartsListing(id);
      setNotice('Listing deleted permanently.');
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleResolveVerification = async (
    uid: string,
    status: 'verified' | 'rejected'
  ) => {
    setBusyId(uid);
    try {
      await adminResolveSellerVerification(uid, status, noteDrafts[uid] || '');
      setNotice(
        status === 'verified'
          ? 'Shop marked as Verified across all their ads.'
          : 'Verification request rejected.'
      );
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Verification update failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleResolveReport = async (
    report: PartsReportRecord,
    action: 'hide_resolve' | 'resolve' | 'dismiss'
  ) => {
    setBusyId(report.id);
    try {
      if (action === 'hide_resolve' && report.listingId) {
        await adminUpdatePartsListing(report.listingId, { status: 'hidden' });
      }
      await adminResolvePartsReport(
        report.id,
        action === 'dismiss' ? 'dismissed' : 'resolved',
        noteDrafts[report.id] || ''
      );
      setNotice(
        action === 'hide_resolve'
          ? 'Listing hidden and report marked resolved.'
          : action === 'dismiss'
          ? 'Report dismissed.'
          : 'Report marked resolved.'
      );
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Report update failed.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-[#0B1F4D]" />
            <span>Parts Hub B2B Marketplace</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Moderate 64-district listings, verify shops, review reports, and set wallet monetization fees.
          </p>
        </div>

        <button
          type="button"
          disabled={seeding}
          onClick={() => void handleSeedShowcase()}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {seeding ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Plus className="w-3.5 h-3.5" />
          )}
          <span>Add 6 Sample Showcase Ads</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Active Ads', value: counts.active },
          { label: 'Pending Review', value: counts.pending },
          { label: 'Pending Shops', value: counts.pendingVerify },
          { label: 'Open Reports', value: counts.openReports },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-xl px-4 py-3.5"
          >
            <p className="text-xs text-slate-500">{kpi.label}</p>
            <p className="text-2xl font-bold text-[#0B1F4D] tabular-nums mt-0.5">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto">
        {(
          [
            { id: 'listings', label: 'Listings', badge: counts.pending },
            { id: 'verifications', label: 'Shop Verifications', badge: counts.pendingVerify },
            { id: 'reports', label: 'Reports', badge: counts.openReports },
            { id: 'pricing', label: 'Pricing & Rules', badge: 0 },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              subTab === t.id
                ? 'bg-[#0B1F4D] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>{t.label}</span>
            {t.badge > 0 && (
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums ${
                  subTab === t.id
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Listings Sub-Tab */}
      {subTab === 'listings' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, model, district, seller..."
                className="w-full h-9 pl-9 pr-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All ({listings.length})</option>
              <option value="pending_review">Pending ({counts.pending})</option>
              <option value="active">Active ({counts.active})</option>
              <option value="featured">Featured ({counts.featured})</option>
              <option value="sold">Sold</option>
              <option value="hidden">Hidden</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredListings.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No listings match this filter.
              </div>
            ) : (
              filteredListings.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase">
                      <span
                        className={`px-2 py-0.5 rounded ${
                          item.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800'
                            : item.status === 'pending_review'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                      {item.isFeatured && (
                        <span className="bg-[#0B1F4D] text-white px-2 py-0.5 rounded">
                          Featured
                        </span>
                      )}
                      {item.isPaidPost && (
                        <span className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded">
                          Paid ৳{item.feePaidBdt}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      ৳{item.priceBdt.toLocaleString()} · {item.district}
                      {item.area ? `, ${item.area}` : ''} · Seller:{' '}
                      {item.shopName || item.sellerName}
                      {item.sellerVerified ? ' (Verified)' : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {item.status !== 'active' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void handleListingAction(
                            item.id,
                            { status: 'active' },
                            'Listing approved and live.'
                          )
                        }
                        className="h-8 px-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        void handleListingAction(
                          item.id,
                          { isFeatured: !item.isFeatured, boostDays: 7 },
                          item.isFeatured ? 'Removed Featured boost.' : 'Featured for 7 days.'
                        )
                      }
                      className="h-8 px-2.5 rounded-md border border-slate-300 hover:bg-white text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      <span>{item.isFeatured ? 'Unfeature' : 'Feature 7d'}</span>
                    </button>
                    {item.status !== 'hidden' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void handleListingAction(
                            item.id,
                            { status: 'hidden' },
                            'Listing hidden from public browse.'
                          )
                        }
                        className="h-8 px-2.5 rounded-md border border-slate-300 hover:bg-white text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <EyeOff className="w-3 h-3" />
                        <span>Hide</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDeleteListing(item.id)}
                      aria-label="Delete listing"
                      className="h-8 w-8 rounded-md border border-rose-200 hover:bg-rose-50 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Verifications Sub-Tab */}
      {subTab === 'verifications' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {verifications.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No shop verification requests yet.
            </div>
          ) : (
            verifications.map((v) => (
              <div key={v.uid} className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{v.shopName}</span>
                      {v.status === 'verified' && (
                        <BadgeCheck className="w-4 h-4 text-emerald-600" />
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      Owner: {v.ownerName} ·{' '}
                      {[v.marketArea, v.unionName, v.upazila, v.district, v.division]
                        .filter(Boolean)
                        .join(', ')}{' '}
                      · Phone: {v.phone}
                    </p>
                    {v.note && (
                      <p className="text-xs text-slate-600 mt-1">{v.note}</p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                      v.status === 'verified'
                        ? 'bg-emerald-50 text-emerald-800'
                        : v.status === 'pending'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={noteDrafts[v.uid] ?? v.adminNote ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((p) => ({ ...p, [v.uid]: e.target.value }))
                    }
                    placeholder="Admin note (optional)..."
                    className="flex-1 min-w-[180px] h-8 px-3 text-xs border border-slate-300 rounded-md"
                  />
                  <button
                    type="button"
                    disabled={busyId === v.uid}
                    onClick={() => void handleResolveVerification(v.uid, 'verified')}
                    className="h-8 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Approve Verified
                  </button>
                  <button
                    type="button"
                    disabled={busyId === v.uid}
                    onClick={() => void handleResolveVerification(v.uid, 'rejected')}
                    className="h-8 px-3 rounded-md border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Reports Sub-Tab */}
      {subTab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {reports.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No reports submitted yet.
            </div>
          ) : (
            reports.map((r) => {
              const reasonLabel =
                PARTS_REPORT_REASONS.find((x) => x.id === r.reason)?.label ||
                r.reason;
              return (
                <div key={r.id} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Flag className="w-3.5 h-3.5 text-rose-600" />
                        <span>{r.listingTitle || r.listingId}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Reason: <strong>{reasonLabel}</strong> — {r.details}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                        r.status === 'open'
                          ? 'bg-rose-50 text-rose-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  {r.status === 'open' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={noteDrafts[r.id] || ''}
                        onChange={(e) =>
                          setNoteDrafts((p) => ({ ...p, [r.id]: e.target.value }))
                        }
                        placeholder="Resolution note..."
                        className="flex-1 min-w-[180px] h-8 px-3 text-xs border border-slate-300 rounded-md"
                      />
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void handleResolveReport(r, 'hide_resolve')}
                        className="h-8 px-3 rounded-md bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Hide Ad &amp; Resolve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void handleResolveReport(r, 'resolve')}
                        className="h-8 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void handleResolveReport(r, 'dismiss')}
                        className="h-8 px-3 rounded-md border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pricing & Rules Sub-Tab */}
      {subTab === 'pricing' && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 max-w-2xl"
        >
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
              />
              <span>Marketplace Enabled</span>
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={config.requireAdminApproval}
                onChange={(e) =>
                  setConfig({ ...config, requireAdminApproval: e.target.checked })
                }
              />
              <span>Require Admin Approval Before Publish</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Free Posts / Month (per seller)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={config.freePostsPerMonth}
                onChange={(e) =>
                  setConfig({ ...config, freePostsPerMonth: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Extra Post Fee (BDT ৳)
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                value={config.extraPostFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, extraPostFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                7-Day Featured Boost Fee (BDT ৳)
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                value={config.boost7DaysFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, boost7DaysFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                15-Day Featured Boost Fee (BDT ৳)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                value={config.boost15DaysFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, boost15DaysFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Verified Shop Badge Fee (BDT ৳)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                value={config.verifiedBadgeFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, verifiedBadgeFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Promo Banner Text (top strip)
            </label>
            <input
              type="text"
              maxLength={200}
              value={config.promoBannerText}
              onChange={(e) =>
                setConfig({ ...config, promoBannerText: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={savingCfg}
            className="h-10 px-5 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {savingCfg ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Pricing &amp; Rules</span>
          </button>
        </form>
      )}
    </div>
  );
};
