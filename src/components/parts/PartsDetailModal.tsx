import React, { useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  Edit3,
  Flag,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  Sparkles,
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
  getCategoryLabel,
  getConditionLabel,
  getDeliveryLabel,
  PARTS_REPORT_REASONS,
  type PartsHubConfig,
  type PartsListingRecord,
  type PartsReportReason,
} from '../../types/partsHub';
import { QuickShareLinkButton } from '../QuickShareLinkButton';

interface PartsDetailModalProps {
  listing: PartsListingRecord | null;
  onClose: () => void;
  isBn: boolean;
  currentUid: string | null;
  isAdminUser: boolean;
  isSaved: boolean;
  config: PartsHubConfig;
  walletBalanceBdt: number;
  fallbackImage: string;
  onRequireAuth: () => void;
  onToggleSave: (listingId: string) => void;
  onStartChat: (listing: PartsListingRecord) => void;
  onEditListing: (listing: PartsListingRecord) => void;
  onOpenWalletTopUp: () => void;
}

export const PartsDetailModal: React.FC<PartsDetailModalProps> = ({
  listing,
  onClose,
  isBn,
  currentUid,
  isAdminUser,
  isSaved,
  config,
  walletBalanceBdt,
  fallbackImage,
  onRequireAuth,
  onToggleSave,
  onStartChat,
  onEditListing,
  onOpenWalletTopUp,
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

  if (!listing) return null;

  const isOwner = Boolean(currentUid && currentUid === listing.sellerUid);
  const photos = [listing.imageUrl, listing.extraImageUrl].filter(Boolean);
  const displayedPhoto = photos[activePhoto] || fallbackImage;

  const postedLabel = listing.createdAt
    ? listing.createdAt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Recently';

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
    if (walletBalanceBdt < fee) {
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
                {listing.isFeatured && (
                  <span className="absolute top-3 left-3 bg-[#0B1F4D] text-white text-[11px] font-semibold px-2.5 py-1 rounded">
                    Featured
                  </span>
                )}
                {listing.status === 'sold' && (
                  <span className="absolute top-3 right-3 bg-rose-700 text-white text-[11px] font-semibold px-2.5 py-1 rounded">
                    Sold Out
                  </span>
                )}
              </div>

              {photos.length > 1 && (
                <div className="flex items-center gap-2.5">
                  {photos.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhoto(idx)}
                      className={`w-20 aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                        activePhoto === idx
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
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {listing.inquiriesCount} inquiries
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3.5 space-y-1">
                  <p className="text-xs text-slate-500">Seller</p>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-900">
                      {listing.shopName || listing.sellerName}
                    </span>
                    {listing.sellerVerified && (
                      <BadgeCheck
                        className="w-4 h-4 text-emerald-600 shrink-0"
                        aria-label="Verified Seller"
                      />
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
                      Manage Your Listing
                    </p>
                    {!listing.isFeatured && listing.status === 'active' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void handleBoost(7)}
                          className="min-h-[40px] px-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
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
                          className="min-h-[40px] px-2.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          {busyAction === 'boost_15' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>Boost 15d · ৳{config.boost15DaysFeeBdt}</span>
                        </button>
                      </div>
                    )}
                    {!listing.isFeatured && walletBalanceBdt < config.boost7DaysFeeBdt && (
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
                    Verify part condition on video before courier shipment. Prefer cash-on-delivery (COD) or shop pickup for high-value motherboards and displays.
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
