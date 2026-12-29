import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  EyeOff,
  FileText,
  Flag,
  Loader2,
  Lock,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  adminResolvePartsReport,
  adminResolveSellerVerification,
  adminUpdatePartsListing,
  compressPartsImageToDataUrl,
  createPartsListing,
  deleteAllVerificationDocumentsAdmin,
  deletePartsListing,
  fetchVerificationDocuments,
  savePartsHubConfigAdmin,
  subscribeToAllPartsListingsAdmin,
  subscribeToAllSellerVerificationsAdmin,
  subscribeToPartsHubConfig,
  subscribeToPartsReportsAdmin,
} from '../../services/partsHubService';
import {
  adminResolveSafeDeal,
  deleteSponsorBannerAdmin,
  saveSponsorBannerAdmin,
  subscribeToAllMembershipsAdmin,
  subscribeToAllSafeDealsAdmin,
  subscribeToAllSponsorBannersAdmin,
} from '../../services/partsMarketplaceExtrasService';
import {
  BANGLADESH_DIVISIONS,
} from '../../data/bangladeshLocations';
import {
  DEFAULT_PARTS_HUB_CONFIG,
  PARTS_KYC_DOC_SLOTS,
  PARTS_REPORT_REASONS,
  type PartsBannerPlacement,
  type PartsHubConfig,
  type PartsKycDocType,
  type PartsListingRecord,
  type PartsListingStatus,
  type PartsReportRecord,
  type PartsSafeDealRecord,
  type PartsSellerMembershipRecord,
  type PartsSellerVerificationRecord,
  type PartsSponsorBannerRecord,
  type PartsVerificationDocRecord,
} from '../../types/partsHub';
import {
  downloadSafeKycFile,
  isSafeKycDataUrl,
} from '../parts/PartsKycVerificationModal';

type AdminSubTab =
  | 'listings'
  | 'verifications'
  | 'reports'
  | 'safe_deals'
  | 'banners'
  | 'plans'
  | 'pricing';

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
  const [safeDeals, setSafeDeals] = useState<PartsSafeDealRecord[]>([]);
  const [banners, setBanners] = useState<PartsSponsorBannerRecord[]>([]);
  const [memberships, setMemberships] = useState<PartsSellerMembershipRecord[]>([]);

  const [bannerDraft, setBannerDraft] = useState<{
    id?: string;
    title: string;
    subtitle: string;
    imageUrl: string;
    targetUrl: string;
    placement: PartsBannerPlacement;
    district: string;
    isActive: boolean;
  }>({
    title: '',
    subtitle: '',
    imageUrl: '',
    targetUrl: '',
    placement: 'top',
    district: '',
    isActive: true,
  });
  const [savingBanner, setSavingBanner] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'featured' | PartsListingStatus>('all');
  const [busyId, setBusyId] = useState('');
  const [savingCfg, setSavingCfg] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const [inspectingVerification, setInspectingVerification] =
    useState<PartsSellerVerificationRecord | null>(null);
  const [kycDocs, setKycDocs] = useState<
    Partial<Record<PartsKycDocType, PartsVerificationDocRecord>>
  >({});
  const [loadingKycDocs, setLoadingKycDocs] = useState(false);
  const [kycError, setKycError] = useState('');
  const [purgingDocs, setPurgingDocs] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [zoomDoc, setZoomDoc] = useState<{
    label: string;
    dataUrl: string;
    mimeType: string;
    fileName: string;
  } | null>(null);
  const [checkState, setCheckState] = useState({
    nidMatches: false,
    licenseValid: false,
    shopVerified: false,
  });

  useEffect(() => {
    const u1 = subscribeToPartsHubConfig(setConfig);
    const u2 = subscribeToAllPartsListingsAdmin(setListings);
    const u3 = subscribeToAllSellerVerificationsAdmin(setVerifications);
    const u4 = subscribeToPartsReportsAdmin(setReports);
    const u5 = subscribeToAllSafeDealsAdmin(setSafeDeals);
    const u6 = subscribeToAllSponsorBannersAdmin(setBanners);
    const u7 = subscribeToAllMembershipsAdmin(setMemberships);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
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
      openDeals: safeDeals.filter(
        (d) =>
          d.status === 'funded' ||
          d.status === 'shipped' ||
          d.status === 'buyer_confirmed' ||
          d.status === 'disputed'
      ).length,
      activeMemberships: memberships.filter((m) => m.status === 'active').length,
    };
  }, [listings, verifications, reports, safeDeals, memberships]);

  const allDistrictNames = useMemo(
    () =>
      BANGLADESH_DIVISIONS.flatMap((d) =>
        d.districts.map((dist) => dist.nameEn)
      ).sort(),
    []
  );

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
        urgentFeeBdt: config.urgentFeeBdt,
        bumpFeeBdt: config.bumpFeeBdt,
        renewFeeBdt: config.renewFeeBdt,
        listingExpiryDays: config.listingExpiryDays,
        escrowEnabled: config.escrowEnabled,
        escrowCommissionPercent: config.escrowCommissionPercent,
        starterPlanFeeBdt: config.starterPlanFeeBdt,
        proPlanFeeBdt: config.proPlanFeeBdt,
        wholesalePlanFeeBdt: config.wholesalePlanFeeBdt,
        requireAdminApproval: config.requireAdminApproval,
        promoBannerText: config.promoBannerText,
      });
      setNotice('Parts Hub pricing, escrow & membership rules saved.');
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Failed to save config.');
    } finally {
      setSavingCfg(false);
    }
  };

  const handleResolveDeal = async (
    deal: PartsSafeDealRecord,
    action: 'release_seller' | 'refund_buyer'
  ) => {
    setBusyId(deal.id);
    try {
      await adminResolveSafeDeal(deal, action, noteDrafts[deal.id] || '');
      setNotice(
        action === 'release_seller'
          ? `Released ৳${deal.sellerPayoutBdt.toLocaleString()} to seller wallet (platform fee ৳${deal.commissionBdt}).`
          : `Refunded ৳${deal.itemAmountBdt.toLocaleString()} back to buyer wallet.`
      );
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Escrow resolution failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressPartsImageToDataUrl(file, 960, 140000);
      setBannerDraft((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Banner upload failed.');
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerDraft.title.trim()) {
      onError?.('Banner title is required.');
      return;
    }
    setSavingBanner(true);
    try {
      await saveSponsorBannerAdmin(
        {
          title: bannerDraft.title,
          subtitle: bannerDraft.subtitle,
          imageUrl: bannerDraft.imageUrl,
          targetUrl: bannerDraft.targetUrl,
          placement: bannerDraft.placement,
          district: bannerDraft.district,
          isActive: bannerDraft.isActive,
        },
        bannerDraft.id
      );
      setBannerDraft({
        title: '',
        subtitle: '',
        imageUrl: '',
        targetUrl: '',
        placement: 'top',
        district: '',
        isActive: true,
      });
      setNotice('Sponsor banner saved.');
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Failed to save banner.');
    } finally {
      setSavingBanner(false);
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
      if (inspectingVerification?.uid === uid) {
        setInspectingVerification((prev) => (prev ? { ...prev, status } : null));
      }
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Verification update failed.');
    } finally {
      setBusyId('');
    }
  };

  const openKycInspector = async (v: PartsSellerVerificationRecord) => {
    setInspectingVerification(v);
    setKycDocs({});
    setKycError('');
    setConfirmPurge(false);
    setZoomDoc(null);
    setCheckState({
      nidMatches: v.status === 'verified',
      licenseValid: v.status === 'verified',
      shopVerified: v.status === 'verified',
    });
    setLoadingKycDocs(true);
    try {
      const docs = await fetchVerificationDocuments(v.uid);
      setKycDocs(docs);
    } catch (err) {
      setKycError(
        err instanceof Error
          ? err.message
          : 'Failed to load private verification documents.'
      );
    } finally {
      setLoadingKycDocs(false);
    }
  };

  const handlePurgeKycDocs = async (uid: string) => {
    setPurgingDocs(true);
    setKycError('');
    try {
      await deleteAllVerificationDocumentsAdmin(uid);
      setKycDocs({});
      setConfirmPurge(false);
      setInspectingVerification((prev) =>
        prev ? { ...prev, docCount: 0 } : null
      );
      setNotice('Uploaded KYC documents permanently purged for privacy.');
    } catch (err) {
      setKycError(
        err instanceof Error ? err.message : 'Failed to purge KYC documents.'
      );
    } finally {
      setPurgingDocs(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
            { id: 'safe_deals', label: 'Safe Deals', badge: counts.openDeals },
            { id: 'banners', label: 'Banners', badge: banners.length },
            { id: 'plans', label: 'Memberships', badge: counts.activeMemberships },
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
                  <div className="space-y-1 min-w-0">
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
                        .join(', ')}
                    </p>
                    <p className="text-xs text-slate-700 tabular-nums">
                      Phone: <span className="font-semibold">{v.phone}</span>
                      {v.backupPhone ? (
                        <>
                          {' '}
                          · Backup: <span className="font-medium">{v.backupPhone}</span>
                        </>
                      ) : null}
                      {v.nidNumber ? (
                        <>
                          {' '}
                          · NID: <span className="font-semibold">{v.nidNumber}</span>
                        </>
                      ) : null}
                      {v.tradeLicenseNumber ? (
                        <>
                          {' '}
                          · Trade Lic.:{' '}
                          <span className="font-semibold">{v.tradeLicenseNumber}</span>
                        </>
                      ) : null}
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 flex items-center gap-1.5 tabular-nums">
                      <Lock className="w-3 h-3 text-slate-400" />
                      <span>
                        Private KYC Documents: {v.docCount || 0} / {PARTS_KYC_DOC_SLOTS.length} uploaded
                      </span>
                    </p>
                    {v.note && (
                      <p className="text-xs text-slate-600">{v.note}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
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
                    <button
                      type="button"
                      onClick={() => void openKycInspector(v)}
                      className="h-8 px-3 rounded-md border border-slate-300 hover:bg-slate-50 text-[#0B1F4D] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Inspect KYC Docs</span>
                    </button>
                  </div>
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
                    className="h-8 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    Approve Verified
                  </button>
                  <button
                    type="button"
                    disabled={busyId === v.uid}
                    onClick={() => void handleResolveVerification(v.uid, 'rejected')}
                    className="h-8 px-3 rounded-md border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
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

      {/* Safe Deals Escrow Sub-Tab */}
      {subTab === 'safe_deals' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {safeDeals.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No Safe Deal escrow orders yet.
            </div>
          ) : (
            safeDeals.map((deal) => {
              const resolvable =
                deal.status !== 'delivered_released' && deal.status !== 'refunded';
              return (
                <div key={deal.id} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-bold text-slate-900">{deal.listingTitle}</p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        Buyer: <strong>{deal.buyerName}</strong> → Seller:{' '}
                        <strong>{deal.sellerName}</strong> · Hold:{' '}
                        <strong>৳{deal.itemAmountBdt.toLocaleString()}</strong> · Commission:{' '}
                        <strong>৳{deal.commissionBdt}</strong> ({deal.commissionPercent}%) · Payout:{' '}
                        <strong>৳{deal.sellerPayoutBdt.toLocaleString()}</strong>
                      </p>
                      {deal.courierName && (
                        <p className="text-xs text-slate-500">
                          Courier: {deal.courierName} · Tracking: {deal.trackingNumber}
                        </p>
                      )}
                      {deal.buyerNote && (
                        <p className="text-xs text-slate-500">Note: {deal.buyerNote}</p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded shrink-0 ${
                        deal.status === 'delivered_released'
                          ? 'bg-emerald-50 text-emerald-800'
                          : deal.status === 'disputed'
                          ? 'bg-rose-50 text-rose-800'
                          : deal.status === 'refunded'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {deal.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  {resolvable && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Admin resolution note..."
                        value={noteDrafts[deal.id] || ''}
                        onChange={(e) =>
                          setNoteDrafts((p) => ({ ...p, [deal.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[180px] h-8 px-3 text-xs border border-slate-300 rounded-md"
                      />
                      <button
                        type="button"
                        disabled={busyId === deal.id}
                        onClick={() => void handleResolveDeal(deal, 'release_seller')}
                        className="h-8 px-3 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        Release ৳{deal.sellerPayoutBdt.toLocaleString()} to Seller
                      </button>
                      <button
                        type="button"
                        disabled={busyId === deal.id}
                        onClick={() => void handleResolveDeal(deal, 'refund_buyer')}
                        className="h-8 px-3 rounded-md border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        Refund ৳{deal.itemAmountBdt.toLocaleString()} to Buyer
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Sponsor Banners Sub-Tab */}
      {subTab === 'banners' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => void handleSaveBanner(e)}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900">
              {bannerDraft.id ? 'Edit Sponsor Banner' : 'Add Paid Wholesaler / Importer Banner'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <input
                type="text"
                required
                maxLength={100}
                value={bannerDraft.title}
                onChange={(e) => setBannerDraft({ ...bannerDraft, title: e.target.value })}
                placeholder="Banner Title *"
                className="h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                maxLength={180}
                value={bannerDraft.subtitle}
                onChange={(e) => setBannerDraft({ ...bannerDraft, subtitle: e.target.value })}
                placeholder="Short offer subtitle"
                className="h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="url"
                value={bannerDraft.targetUrl}
                onChange={(e) => setBannerDraft({ ...bannerDraft, targetUrl: e.target.value })}
                placeholder="Target link (https://...)"
                className="h-9 px-3 text-xs border border-slate-300 rounded-lg"
              />
              <select
                value={bannerDraft.placement}
                onChange={(e) =>
                  setBannerDraft({
                    ...bannerDraft,
                    placement: e.target.value as PartsBannerPlacement,
                  })
                }
                className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="top">Top of Browse Feed</option>
                <option value="mid_feed">Bottom / Mid Feed</option>
                <option value="wanted">Wanted Requests Board</option>
              </select>
              <select
                value={bannerDraft.district}
                onChange={(e) => setBannerDraft({ ...bannerDraft, district: e.target.value })}
                className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">All 64 Districts (Nationwide)</option>
                {allDistrictNames.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <label className="h-9 px-3 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium inline-flex items-center cursor-pointer">
                  <span>{bannerDraft.imageUrl ? 'Replace Image' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleBannerImageUpload(e)}
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bannerDraft.isActive}
                    onChange={(e) =>
                      setBannerDraft({ ...bannerDraft, isActive: e.target.checked })
                    }
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingBanner}
                className="h-9 px-4 rounded-lg bg-[#0B1F4D] text-white text-xs font-semibold cursor-pointer"
              >
                {savingBanner ? 'Saving...' : bannerDraft.id ? 'Update Banner' : 'Publish Banner'}
              </button>
              {bannerDraft.id && (
                <button
                  type="button"
                  onClick={() =>
                    setBannerDraft({
                      title: '',
                      subtitle: '',
                      imageUrl: '',
                      targetUrl: '',
                      placement: 'top',
                      district: '',
                      isActive: true,
                    })
                  }
                  className="h-9 px-3 text-xs text-slate-600 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {banners.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No sponsor banners yet.
              </div>
            ) : (
              banners.map((b) => (
                <div
                  key={b.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {b.imageUrl && (
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="w-20 h-12 object-cover rounded border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{b.title}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {b.placement} · {b.district || 'All BD'} ·{' '}
                        {b.isActive ? 'Active' : 'Paused'} · {b.clicksCount} clicks
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setBannerDraft({
                          id: b.id,
                          title: b.title,
                          subtitle: b.subtitle,
                          imageUrl: b.imageUrl,
                          targetUrl: b.targetUrl,
                          placement: b.placement,
                          district: b.district,
                          isActive: b.isActive,
                        })
                      }
                      className="h-8 px-2.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteSponsorBannerAdmin(b.id)}
                      className="h-8 w-8 rounded border border-rose-200 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                      aria-label="Delete banner"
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

      {/* Active Shop Memberships Sub-Tab */}
      {subTab === 'plans' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {memberships.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No shop memberships purchased yet.
            </div>
          ) : (
            memberships.map((m) => (
              <div
                key={m.uid}
                className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {m.planLabel}{' '}
                    <span className="font-mono font-normal text-slate-500">({m.uid.slice(0, 10)}...)</span>
                  </p>
                  <p className="text-slate-500 tabular-nums">
                    Limit: {m.monthlyPostLimit} ads/mo · Free boosts left: {m.freeBoostsRemaining} · Paid: ৳{m.feePaidBdt}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                    m.status === 'active'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {m.status}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Pricing & Rules Sub-Tab */}
      {subTab === 'pricing' && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 max-w-3xl"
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
            <label className="flex items-center gap-2 text-xs font-semibold text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={config.escrowEnabled}
                onChange={(e) =>
                  setConfig({ ...config, escrowEnabled: e.target.checked })
                }
              />
              <span>Enable Safe Deal Escrow</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Free Posts / Month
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
                Listing Expiry (Days)
              </label>
              <input
                type="number"
                min={7}
                max={180}
                value={config.listingExpiryDays}
                onChange={(e) =>
                  setConfig({ ...config, listingExpiryDays: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                7-Day Featured Boost (৳)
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
                15-Day Featured Boost (৳)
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
                Urgent Badge 7d Fee (৳)
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                value={config.urgentFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, urgentFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bump Up Fee (৳)
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                value={config.bumpFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, bumpFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Renew Expired Ad Fee (৳)
              </label>
              <input
                type="number"
                min={0}
                max={2000}
                value={config.renewFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, renewFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Verified Shop Badge Fee (৳)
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Safe Deal Commission (%)
              </label>
              <input
                type="number"
                min={0}
                max={20}
                value={config.escrowCommissionPercent}
                onChange={(e) =>
                  setConfig({ ...config, escrowCommissionPercent: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Starter Plan (30d ৳)
              </label>
              <input
                type="number"
                min={0}
                max={50000}
                value={config.starterPlanFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, starterPlanFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pro Plan (30d ৳)
              </label>
              <input
                type="number"
                min={0}
                max={50000}
                value={config.proPlanFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, proPlanFeeBdt: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Wholesale Plan (30d ৳)
              </label>
              <input
                type="number"
                min={0}
                max={50000}
                value={config.wholesalePlanFeeBdt}
                onChange={(e) =>
                  setConfig({ ...config, wholesalePlanFeeBdt: Number(e.target.value) })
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

      {/* Private KYC Review Modal */}
      {inspectingVerification && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/70 flex items-center justify-center p-3 sm:p-5"
          onClick={() => {
            if (!zoomDoc) setInspectingVerification(null);
          }}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="truncate">{inspectingVerification.shopName}</span>
                  <span
                    className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded shrink-0 ${
                      inspectingVerification.status === 'verified'
                        ? 'bg-emerald-50 text-emerald-800'
                        : inspectingVerification.status === 'pending'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    {inspectingVerification.status}
                  </span>
                </h3>
                <p className="text-xs text-slate-600 tabular-nums">
                  Owner: {inspectingVerification.ownerName} · Phone:{' '}
                  {inspectingVerification.phone}
                  {inspectingVerification.backupPhone
                    ? ` · Backup: ${inspectingVerification.backupPhone}`
                    : ''}
                  {inspectingVerification.nidNumber
                    ? ` · NID: ${inspectingVerification.nidNumber}`
                    : ''}
                  {inspectingVerification.tradeLicenseNumber
                    ? ` · Trade Lic.: ${inspectingVerification.tradeLicenseNumber}`
                    : ''}
                </p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>
                    Private admin-only review — buyers can never see these documents.
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingVerification(null)}
                className="w-8 h-8 rounded-md hover:bg-slate-100 inline-flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Close KYC review"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-slate-50/60">
              {kycError && (
                <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
                  {kycError}
                </div>
              )}

              {loadingKycDocs ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="w-5 h-5 animate-spin text-[#0B1F4D]" />
                  <span>Loading encrypted private documents...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {PARTS_KYC_DOC_SLOTS.map((slot) => {
                    const docRecord = kycDocs[slot.type];
                    const safeUrl =
                      docRecord &&
                      isSafeKycDataUrl(docRecord.dataUrl, docRecord.mimeType)
                        ? docRecord.dataUrl
                        : '';
                    const isPdf = docRecord?.mimeType === 'application/pdf';

                    return (
                      <div
                        key={slot.type}
                        className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">
                              {slot.labelEn}
                            </p>
                            <p className="text-[11px] text-slate-500">{slot.hintEn}</p>
                          </div>
                          <span
                            className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                              docRecord && safeUrl
                                ? 'bg-emerald-50 text-emerald-800'
                                : slot.required
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {docRecord && safeUrl
                              ? 'Uploaded'
                              : slot.required
                              ? 'Missing'
                              : 'Optional'}
                          </span>
                        </div>

                        {docRecord && safeUrl ? (
                          isPdf ? (
                            <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-lg bg-[#0B1F4D]/10 text-[#0B1F4D] inline-flex items-center justify-center shrink-0">
                                  <FileText className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-slate-800 truncate">
                                    {docRecord.fileName}
                                  </p>
                                  <p className="text-[11px] text-slate-500 tabular-nums">
                                    PDF · {formatFileSize(docRecord.sizeBytes)}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadSafeKycFile(
                                    safeUrl,
                                    docRecord.mimeType,
                                    docRecord.fileName
                                  )
                                }
                                className="h-8 px-3 rounded-md bg-[#0B1F4D] hover:bg-[#132f73] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setZoomDoc({
                                    label: slot.labelEn,
                                    dataUrl: safeUrl,
                                    mimeType: docRecord.mimeType,
                                    fileName: docRecord.fileName,
                                  })
                                }
                                className="w-full h-44 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 hover:border-[#0B1F4D] transition-colors cursor-zoom-in block"
                              >
                                <img
                                  src={safeUrl}
                                  alt={slot.labelEn}
                                  className="w-full h-full object-contain"
                                />
                              </button>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                <span className="truncate tabular-nums">
                                  {docRecord.fileName} · {formatFileSize(docRecord.sizeBytes)}
                                </span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setZoomDoc({
                                        label: slot.labelEn,
                                        dataUrl: safeUrl,
                                        mimeType: docRecord.mimeType,
                                        fileName: docRecord.fileName,
                                      })
                                    }
                                    className="font-semibold text-[#0B1F4D] hover:underline cursor-pointer"
                                  >
                                    Zoom
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadSafeKycFile(
                                        safeUrl,
                                        docRecord.mimeType,
                                        docRecord.fileName
                                      )
                                    }
                                    className="font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Save</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          )
                        ) : (
                          <div className="h-28 rounded-lg border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-[11px] text-slate-400">
                            No file uploaded for this slot
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Admin Verification Checklist */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <p className="text-xs font-bold text-slate-900">
                  Admin Verification Checklist
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkState.nidMatches}
                      onChange={(e) =>
                        setCheckState((p) => ({ ...p, nidMatches: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>NID matches owner &amp; number</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkState.licenseValid}
                      onChange={(e) =>
                        setCheckState((p) => ({ ...p, licenseValid: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>Trade license valid</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkState.shopVerified}
                      onChange={(e) =>
                        setCheckState((p) => ({ ...p, shopVerified: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-emerald-700"
                    />
                    <span>Shop signboard &amp; phone OK</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                {Object.keys(kycDocs).length > 0 &&
                  (!confirmPurge ? (
                    <button
                      type="button"
                      disabled={purgingDocs}
                      onClick={() => setConfirmPurge(true)}
                      className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Purge Docs</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={purgingDocs}
                        onClick={() => void handlePurgeKycDocs(inspectingVerification.uid)}
                        className="h-9 px-3 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {purgingDocs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Confirm Permanent Purge</span>
                      </button>
                      <button
                        type="button"
                        disabled={purgingDocs}
                        onClick={() => setConfirmPurge(false)}
                        className="h-9 px-2.5 rounded-lg text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[260px]">
                <input
                  type="text"
                  value={
                    noteDrafts[inspectingVerification.uid] ??
                    inspectingVerification.adminNote ??
                    ''
                  }
                  onChange={(e) =>
                    setNoteDrafts((p) => ({
                      ...p,
                      [inspectingVerification.uid]: e.target.value,
                    }))
                  }
                  placeholder="Admin note (shown to seller)..."
                  className="flex-1 max-w-xs h-9 px-3 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  disabled={busyId === inspectingVerification.uid}
                  onClick={() =>
                    void handleResolveVerification(inspectingVerification.uid, 'rejected')
                  }
                  className="h-9 px-3.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === inspectingVerification.uid}
                  onClick={() =>
                    void handleResolveVerification(inspectingVerification.uid, 'verified')
                  }
                  className="h-9 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {busyId === inspectingVerification.uid && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Approve Verified</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-size Image Lightbox */}
      {zoomDoc && isSafeKycDataUrl(zoomDoc.dataUrl, zoomDoc.mimeType) && (
        <div
          className="fixed inset-0 z-[115] bg-slate-950/90 flex flex-col items-center justify-center p-4"
          onClick={() => setZoomDoc(null)}
        >
          <div
            className="w-full max-w-5xl flex items-center justify-between gap-3 mb-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-semibold truncate">{zoomDoc.label}</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  downloadSafeKycFile(zoomDoc.dataUrl, zoomDoc.mimeType, zoomDoc.fileName)
                }
                className="h-8 px-3 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => setZoomDoc(null)}
                className="w-8 h-8 rounded-md bg-white/15 hover:bg-white/25 inline-flex items-center justify-center cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <img
            src={zoomDoc.dataUrl}
            alt={zoomDoc.label}
            className="max-w-full max-h-[82vh] rounded-lg object-contain bg-white/5"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
