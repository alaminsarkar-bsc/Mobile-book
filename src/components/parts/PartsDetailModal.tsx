import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  BadgeCheck,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Cpu,
  Edit3,
  Eye,
  Flag,
  Flame,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  boostPartsListingWithWallet,
  deletePartsListing,
  submitPartsReport,
  updatePartsListingOwner,
} from '../../services/partsHubService';
import {
  boostListingWithMembershipCredit,
  bumpPartsListingWithWallet,
  createSafeDealOrder,
  markPartsListingUrgentWithWallet,
  recordPartsListingView,
  renewPartsListingWithWallet,
} from '../../services/partsMarketplaceExtrasService';
import {
  getCategoryLabel,
  getConditionLabel,
  getDeliveryLabel,
  PARTS_REPORT_REASONS,
  type PartsHubConfig,
  type PartsListingRecord,
  type PartsReportReason,
  type PartsSellerMembershipRecord,
} from '../../types/partsHub';
import { QuickShareLinkButton } from '../QuickShareLinkButton';

interface PartsDetailModalProps {
  listing: PartsListingRecord | null;
  onClose: () => void;
  isBn: boolean;
  currentUid: string | null;
  currentUserName?: string;
  isAdminUser: boolean;
  isSaved: boolean;
  config: PartsHubConfig;
  myMembership?: PartsSellerMembershipRecord | null;
  walletBalanceBdt: number;
  fallbackImage: string;
  onRequireAuth: () => void;
  onToggleSave: (listingId: string) => void;
  onStartChat: (listing: PartsListingRecord) => void;
  onEditListing: (listing: PartsListingRecord) => void;
  onOpenWalletTopUp: () => void;
  onOpenShop?: (sellerUid: string, sellerName: string) => void;
  onSafeDealCreated?: () => void;
}

export const PartsDetailModal: React.FC<PartsDetailModalProps> = ({
  listing,
  onClose,
  isBn,
  currentUid,
  currentUserName = 'Buyer',
  isAdminUser,
  isSaved,
  config,
  myMembership = null,
  walletBalanceBdt,
  fallbackImage,
  onRequireAuth,
  onToggleSave,
  onStartChat,
  onEditListing,
  onOpenWalletTopUp,
  onOpenShop,
  onSafeDealCreated,
}) => {
  const [activePhoto, setActivePhoto] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] =
    useState<PartsReportReason>('scam_fraud');
  const [reportDetails, setReportDetails] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [escrowOpen, setEscrowOpen] = useState(false);
  const [escrowNote, setEscrowNote] = useState('');

  // Reset gallery & messages when opening a different listing
  useEffect(() => {
    setActivePhoto(0);
    setActionMsg('');
    setActionErr('');
    setReportStatus('');
    setReportOpen(false);
    setEscrowOpen(false);
    setEscrowNote('');
  }, [listing?.id]);

  // Increment view counter once per session when another user views this ad
  useEffect(() => {
    if (!listing?.id) return;
    void recordPartsListingView(listing.id, currentUid, listing.sellerUid);
  }, [listing?.id, currentUid, listing?.sellerUid]);

  // Update browser title & OG meta tags while viewing a listing
  useEffect(() => {
    if (!listing) return;
    const prevTitle = document.title;
    const descEl = document.querySelector('meta[name="description"]');
    const ogTitleEl = document.querySelector('meta[property="og:title"]');
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    const prevDesc = descEl?.getAttribute('content') || '';
    const prevOgTitle = ogTitleEl?.getAttribute('content') || '';
    const prevOgDesc = ogDescEl?.getAttribute('content') || '';

    const titleText = `${listing.title} — ৳${listing.priceBdt.toLocaleString()} | UnlockA2Z Parts Hub`;
    const descText = `${listing.district}${listing.area ? `, ${listing.area}` : ''} · ${listing.brand} ${listing.model} · ${listing.description.slice(0, 120)}`;
    document.title = titleText;
    if (descEl) descEl.setAttribute('content', descText);
    if (ogTitleEl) ogTitleEl.setAttribute('content', titleText);
    if (ogDescEl) ogDescEl.setAttribute('content', descText);

    return () => {
      document.title = prevTitle;
      if (descEl && prevDesc) descEl.setAttribute('content', prevDesc);
      if (ogTitleEl && prevOgTitle) ogTitleEl.setAttribute('content', prevOgTitle);
      if (ogDescEl && prevOgDesc) ogDescEl.setAttribute('content', prevOgDesc);
    };
  }, [listing]);

  if (!listing) return null;

  const isOwner = Boolean(currentUid && currentUid === listing.sellerUid);
  const rawGallery =
    listing.galleryUrls && listing.galleryUrls.length > 0
      ? listing.galleryUrls
      : [listing.imageUrl, listing.extraImageUrl];
  const photos = rawGallery.filter(Boolean).slice(0, 5);
  const safePhotoIndex = activePhoto >= photos.length ? 0 : activePhoto;
  const displayedPhoto = photos[safePhotoIndex] || fallbackImage;

  const postedLabel = listing.createdAt
    ? listing.createdAt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Recently';

  const expiryLabel = listing.expiresAt
    ? listing.expiresAt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      })
    : '';
  const isExpired = Boolean(
    listing.expiresAt && listing.expiresAt.getTime() < Date.now()
  );

  const commissionPct = config.escrowCommissionPercent;
  const commissionBdt = Math.floor((listing.priceBdt * commissionPct) / 100);
  const sellerPayoutBdt = listing.priceBdt - commissionBdt;
  const freeBoostsLeft =
    myMembership?.status === 'active' ? myMembership.freeBoostsRemaining : 0;

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireAuth();
      return;
    }
    if (reportDetails.trim().length < 5) {
      setActionErr('Please describe the issue briefly (at least 5 characters).');
      return;
    }
    setBusyAction('report');
    setActionErr('');
    try {
      await submitPartsReport({
        listingId: listing.id,
        listingTitle: listing.title,
        reporterUid: currentUid,
        reason: reportReason,
        details: reportDetails,
      });
      setReportStatus('Report submitted to admin for review.');
      setReportDetails('');
      setReportOpen(false);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Report failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBoost = async (days: 7 | 15) => {
    if (!currentUid) {
      onRequireAuth();
      return;
    }
    const fee = days === 15 ? config.boost15DaysFeeBdt : config.boost7DaysFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setActionErr(`Need ৳${fee} in wallet (available ৳${walletBalanceBdt}).`);
      return;
    }
    setBusyAction(`boost_${days}`);
    setActionErr('');
    setActionMsg('');
    try {
      await boostPartsListingWithWallet(listing.id, currentUid, days, fee);
      setActionMsg(`Listing boosted to Featured for ${days} days!`);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Boost failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleFreeCreditBoost = async () => {
    if (!currentUid) return;
    setBusyAction('boost_credit');
    setActionErr('');
    setActionMsg('');
    try {
      await boostListingWithMembershipCredit(listing.id, currentUid);
      setActionMsg('Listing boosted for 7 days using 1 free membership credit!');
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Boost failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleUrgent = async () => {
    if (!currentUid) return;
    const fee = config.urgentFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setActionErr(`Need ৳${fee} in wallet (available ৳${walletBalanceBdt}).`);
      return;
    }
    setBusyAction('urgent');
    setActionErr('');
    setActionMsg('');
    try {
      await markPartsListingUrgentWithWallet(listing.id, currentUid, fee);
      setActionMsg('Urgent badge activated for 7 days!');
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleBump = async () => {
    if (!currentUid) return;
    const fee = config.bumpFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setActionErr(`Need ৳${fee} in wallet (available ৳${walletBalanceBdt}).`);
      return;
    }
    setBusyAction('bump');
    setActionErr('');
    setActionMsg('');
    try {
      await bumpPartsListingWithWallet(listing.id, currentUid, fee);
      setActionMsg('Listing bumped to the top of the marketplace!');
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Bump failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRenew = async () => {
    if (!currentUid) return;
    const fee = config.renewFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setActionErr(`Need ৳${fee} in wallet (available ৳${walletBalanceBdt}).`);
      return;
    }
    setBusyAction('renew');
    setActionErr('');
    setActionMsg('');
    try {
      await renewPartsListingWithWallet(
        listing.id,
        currentUid,
        config.listingExpiryDays || 30,
        fee
      );
      setActionMsg(`Listing renewed for ${config.listingExpiryDays || 30} days!`);
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Renew failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handlePlaceSafeDeal = async () => {
    if (!currentUid) {
      onRequireAuth();
      return;
    }
    if (walletBalanceBdt < listing.priceBdt) {
      setActionErr(
        `Insufficient wallet balance for Safe Deal (need ৳${listing.priceBdt.toLocaleString()}, available ৳${walletBalanceBdt.toLocaleString()}).`
      );
      return;
    }
    setBusyAction('safedeal');
    setActionErr('');
    setActionMsg('');
    try {
      await createSafeDealOrder({
        listingId: listing.id,
        listingTitle: listing.title,
        buyerUid: currentUid,
        buyerName: currentUserName,
        sellerUid: listing.sellerUid,
        sellerName: listing.shopName || listing.sellerName,
        itemAmountBdt: listing.priceBdt,
        commissionPercent: commissionPct,
        buyerNote: escrowNote,
      });
      setEscrowOpen(false);
      setEscrowNote('');
      setActionMsg(
        isBn
          ? 'সেফ ডিল অর্ডার চালু হয়েছে! টাকা নিরাপদে হোল্ডে আছে।'
          : 'Safe Deal escrow order placed! Track it in My Posts → Safe Deals.'
      );
      onSafeDealCreated?.();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Safe Deal order failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleToggleSold = async () => {
    setBusyAction('sold');
    setActionErr('');
    try {
      await updatePartsListingOwner(listing.id, {
        status: listing.status === 'sold' ? 'active' : 'sold',
      });
      setActionMsg(
        listing.status === 'sold' ? 'Marked back as Active.' : 'Marked as Sold.'
      );
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDelete = async () => {
    setBusyAction('delete');
    setActionErr('');
    try {
      await deletePartsListing(listing.id);
      onClose();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Delete failed.');
      setBusyAction('');
    }
  };

  const cleanWaDigits = listing.contactWhatsapp.replace(/[^\d]/g, '');
  const waNumber = cleanWaDigits.startsWith('01')
    ? `88${cleanWaDigits}`
    : cleanWaDigits;
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
        `Assalamu Alaikum, I saw your listing on UnlockA2Z Parts Hub: ${listing.title} (৳${listing.priceBdt}). Is it available?`
      )}`
    : '';

  return (
    <div
      className="fixed inset-0 z-[92] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl bg-white sm:rounded-xl rounded-t-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0 truncate">
            <span>{getCategoryLabel(listing.category, isBn)}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.district}</span>
            {listing.area && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{listing.area}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <QuickShareLinkButton
              variant="light"
              pathQuery={`?view=parts&listing=${listing.id}`}
              title={listing.title}
              subtitle={`${listing.district} · ৳${listing.priceBdt.toLocaleString()}`}
              badge="SHARE PART"
              shareMessage={`${listing.title}${listing.brand || listing.model ? ` (${[listing.brand, listing.model].filter(Boolean).join(' ')})` : ''} — ৳${listing.priceBdt.toLocaleString()}${listing.district ? ` · ${listing.district}` : ''} | UnlockA2Z Parts Hub`}
            />
            <button
              type="button"
              onClick={() => {
                if (!currentUid) onRequireAuth();
                else onToggleSave(listing.id);
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Save listing'}
              className={`w-9 h-9 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
                isSaved
                  ? 'border-amber-300 bg-amber-50 text-amber-700'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-600' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail view"
              className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Gallery & Description */}
            <div className="lg:col-span-7 space-y-5">
              <div className="aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden relative border border-slate-200">
                <img
                  src={displayedPhoto}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  {listing.isFeatured && (
                    <span className="bg-[#0B1F4D] text-white text-[11px] font-semibold px-2.5 py-1 rounded">
                      Featured
                    </span>
                  )}
                  {listing.isUrgent && (
                    <span className="bg-rose-700 text-white text-[11px] font-semibold px-2.5 py-1 rounded inline-flex items-center gap-1">
                      <Flame className="w-3 h-3" />
                      Urgent
                    </span>
                  )}
                </div>
                {listing.status === 'sold' && (
                  <span className="absolute top-3 right-3 bg-rose-700 text-white text-[11px] font-semibold px-2.5 py-1 rounded">
                    Sold Out
                  </span>
                )}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActivePhoto((prev) => (prev - 1 + photos.length) % photos.length)
                      }
                      aria-label="Previous photo"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-900/65 text-white inline-flex items-center justify-center hover:bg-slate-900 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePhoto((prev) => (prev + 1) % photos.length)}
                      aria-label="Next photo"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-900/65 text-white inline-flex items-center justify-center hover:bg-slate-900 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <span className="absolute bottom-2.5 right-2.5 bg-slate-900/70 text-white text-[11px] font-mono px-2 py-0.5 rounded tabular-nums">
                      {safePhotoIndex + 1}/{photos.length}
                    </span>
                  </>
                )}
              </div>

              {photos.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhoto(idx)}
                      className={`w-20 shrink-0 aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                        safePhotoIndex === idx
                          ? 'border-[#0B1F4D]'
                          : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={p} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Description</h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </div>

              {/* Structured Specs Table */}
              <div className="border-t border-slate-200 pt-4">
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  Specifications
                </h3>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Brand</dt>
                    <dd className="font-medium text-slate-900">{listing.brand}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Model / IC</dt>
                    <dd className="font-medium text-slate-900 font-mono text-xs pt-0.5">
                      {listing.model}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Condition</dt>
                    <dd className="font-medium text-slate-900">
                      {getConditionLabel(listing.condition, isBn)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Quantity</dt>
                    <dd className="font-medium text-slate-900 tabular-nums">
                      {listing.quantity} pcs
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Delivery</dt>
                    <dd className="font-medium text-slate-900">
                      {getDeliveryLabel(listing.deliveryOption, isBn)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Testing / Warranty</dt>
                    <dd className="font-medium text-slate-900">
                      {listing.warrantyNote || 'Confirm with seller'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Right Sticky Action Module */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-xl border border-slate-200 p-5 space-y-4">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {listing.title}
                  </h2>
                  <div className="mt-2.5 flex items-baseline gap-2.5">
                    <span className="text-2xl font-bold text-[#0B1F4D] tabular-nums">
                      ৳ {listing.priceBdt.toLocaleString('en-US')}
                    </span>
                    {listing.negotiable && (
                      <span className="text-xs font-medium text-slate-500">
                        Negotiable
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {[listing.area, listing.unionName, listing.upazila, listing.district, listing.division]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{postedLabel}</span>
                    {expiryLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={isExpired ? 'text-rose-700 font-semibold' : ''}>
                          {isExpired ? 'Expired' : `Exp. ${expiryLabel}`}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-slate-400" />
                      {listing.viewsCount ?? 0} {isBn ? 'ভিউ' : 'views'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{listing.inquiriesCount} inquiries</span>
                    {config.escrowEnabled && listing.safeDealEnabled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Safe Deal
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Seller Block + Mini-Shop Link */}
                <div className="border-t border-slate-100 pt-3.5 space-y-1">
                  <p className="text-xs text-slate-500">Seller</p>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {listing.shopName || listing.sellerName}
                      </span>
                      {listing.sellerVerified && (
                        <BadgeCheck
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          aria-label="Verified Seller"
                        />
                      )}
                    </div>
                    {onOpenShop && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenShop(
                            listing.sellerUid,
                            listing.shopName || listing.sellerName
                          );
                        }}
                        className="text-xs font-semibold text-[#0B1F4D] hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>{isBn ? 'মিনি-শপ' : 'Visit Shop'}</span>
                      </button>
                    )}
                  </div>
                  {listing.shopName && (
                    <p className="text-xs text-slate-500">{listing.sellerName}</p>
                  )}
                  <p className="text-xs text-slate-500 flex items-center gap-1 pt-0.5">
                    <Truck className="w-3.5 h-3.5" />
                    <span>{getDeliveryLabel(listing.deliveryOption, isBn)}</span>
                  </p>
                  {!listing.hidePhone && listing.callHours && (
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Call hours: {listing.callHours}</span>
                    </p>
                  )}
                </div>

                {actionMsg && (
                  <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{actionMsg}</span>
                  </p>
                )}
                {actionErr && (
                  <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {actionErr}
                  </p>
                )}
                {reportStatus && (
                  <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                    {reportStatus}
                  </p>
                )}

                {/* Primary Actions */}
                {!isOwner ? (
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid) onRequireAuth();
                        else onStartChat(listing);
                      }}
                      className="w-full min-h-[44px] px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Chat In App</span>
                    </button>

                    {/* Safe Deal Escrow Checkout */}
                    {config.escrowEnabled &&
                      listing.safeDealEnabled &&
                      listing.status === 'active' &&
                      listing.priceBdt >= 50 && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                                <span>
                                  {isBn ? 'UnlockA2Z সেফ ডিল (Escrow)' : 'Buy with Safe Deal Escrow'}
                                </span>
                              </p>
                              <p className="text-[11px] text-emerald-900/80 mt-0.5 tabular-nums">
                                {isBn
                                  ? `কুরিয়ারে পণ্য পেয়ে কনফার্ম না করা পর্যন্ত টাকা নিরাপদে থাকবে (${commissionPct}% ফি = ৳${commissionBdt})।`
                                  : `Funds held safely until you confirm delivery (${commissionPct}% fee = ৳${commissionBdt}; seller receives ৳${sellerPayoutBdt.toLocaleString()}).`}
                              </p>
                            </div>
                          </div>
                          {!escrowOpen ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (!currentUid) onRequireAuth();
                                else setEscrowOpen(true);
                              }}
                              className="w-full min-h-[38px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                            >
                              {isBn
                                ? `সেফ ডিল অর্ডার করুন · ৳${listing.priceBdt.toLocaleString()}`
                                : `Order via Safe Deal · ৳${listing.priceBdt.toLocaleString()}`}
                            </button>
                          ) : (
                            <div className="space-y-2">
                              <input
                                type="text"
                                maxLength={250}
                                value={escrowNote}
                                onChange={(e) => setEscrowNote(e.target.value)}
                                placeholder={
                                  isBn
                                    ? 'কুরিয়ার ঠিকানা / নির্দেশনা লিখুন...'
                                    : 'Courier address or note for seller...'
                                }
                                className="w-full h-9 px-3 text-xs bg-white border border-emerald-300 rounded-md"
                              />
                              <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-900 tabular-nums">
                                <span>Wallet Balance: ৳{walletBalanceBdt.toLocaleString()}</span>
                                {walletBalanceBdt < listing.priceBdt && (
                                  <button
                                    type="button"
                                    onClick={onOpenWalletTopUp}
                                    className="font-semibold underline cursor-pointer"
                                  >
                                    Top up Wallet
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEscrowOpen(false)}
                                  className="h-8 px-2.5 text-xs text-slate-600 cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction === 'safedeal'}
                                  onClick={() => void handlePlaceSafeDeal()}
                                  className="h-8 px-3.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  {busyAction === 'safedeal' && (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  )}
                                  <span>Confirm Hold · ৳{listing.priceBdt.toLocaleString()}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                    {!listing.hidePhone && (
                      <div className="grid grid-cols-2 gap-2">
                        {listing.contactPhone && (
                          <a
                            href={`tel:${listing.contactPhone.replace(/[^\d+]/g, '')}`}
                            className="min-h-[40px] px-3 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call Seller</span>
                          </a>
                        )}
                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    )}

                    {listing.hidePhone && (
                      <p className="text-[11px] text-slate-500 text-center">
                        Seller prefers private in-app chat to protect contact privacy.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    <p className="text-xs font-semibold text-slate-700">
                      Manage &amp; Promote Listing
                    </p>
                    {!listing.isFeatured && listing.status === 'active' && (
                      <div className="space-y-2">
                        {freeBoostsLeft > 0 && (
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void handleFreeCreditBoost()}
                            className="w-full min-h-[38px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {busyAction === 'boost_credit' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>
                              Use Free Plan Boost 7d ({freeBoostsLeft} left)
                            </span>
                          </button>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void handleBoost(7)}
                            className="min-h-[38px] px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            {busyAction === 'boost_7' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>Boost 7d · ৳{config.boost7DaysFeeBdt}</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(busyAction)}
                            onClick={() => void handleBoost(15)}
                            className="min-h-[38px] px-2.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            {busyAction === 'boost_15' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>Boost 15d · ৳{config.boost15DaysFeeBdt}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Urgent / Bump Up / Renew Quick Upgrades */}
                    <div className="grid grid-cols-3 gap-2">
                      {!listing.isUrgent && listing.status === 'active' && (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void handleUrgent()}
                          className="min-h-[36px] px-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          <Flame className="w-3 h-3" />
                          <span>Urgent ৳{config.urgentFeeBdt}</span>
                        </button>
                      )}
                      {listing.status === 'active' && (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void handleBump()}
                          className="min-h-[36px] px-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          <ArrowUpCircle className="w-3 h-3 text-[#0B1F4D]" />
                          <span>Bump ৳{config.bumpFeeBdt}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => void handleRenew()}
                        className="min-h-[36px] px-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className="w-3 h-3 text-emerald-700" />
                        <span>Renew ৳{config.renewFeeBdt}</span>
                      </button>
                    </div>

                    {walletBalanceBdt < config.boost7DaysFeeBdt && (
                      <button
                        type="button"
                        onClick={onOpenWalletTopUp}
                        className="text-xs font-semibold text-[#0B1F4D] underline cursor-pointer"
                      >
                        Top up Wallet (Balance: ৳{walletBalanceBdt})
                      </button>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onEditListing(listing);
                        }}
                        className="min-h-[38px] px-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => void handleToggleSold()}
                        className="min-h-[38px] px-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        <span>{listing.status === 'sold' ? 'Relist' : 'Sold'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => void handleDelete()}
                        className="min-h-[38px] px-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Safety Notice */}
                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Verify part condition on video before courier shipment. Prefer Safe Deal escrow, COD, or shop pickup for high-value motherboards and displays.
                  </span>
                </div>

                {/* Report Button */}
                {!isOwner && !isAdminUser && (
                  <div className="pt-1">
                    {!reportOpen ? (
                      <button
                        type="button"
                        onClick={() => setReportOpen(true)}
                        className="text-xs text-slate-500 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report this ad</span>
                      </button>
                    ) : (
                      <form onSubmit={handleReportSubmit} className="space-y-2 pt-2 border-t border-slate-100">
                        <select
                          value={reportReason}
                          onChange={(e) =>
                            setReportReason(e.target.value as PartsReportReason)
                          }
                          className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md bg-white"
                        >
                          {PARTS_REPORT_REASONS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <textarea
                          rows={2}
                          value={reportDetails}
                          onChange={(e) => setReportDetails(e.target.value)}
                          placeholder="Briefly describe why you're reporting this listing..."
                          className="w-full p-2.5 text-xs border border-slate-300 rounded-md"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReportOpen(false)}
                            className="text-xs text-slate-500 px-2 py-1 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={busyAction === 'report'}
                            className="text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 px-3 py-1.5 rounded-md cursor-pointer"
                          >
                            Submit Report
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
