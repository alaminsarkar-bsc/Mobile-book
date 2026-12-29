import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Loader2,
  MapPin,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { formatPartsError } from '../../services/partsHubService';
import {
  deleteSellerReview,
  fetchSellerReviews,
  submitSellerReview,
} from '../../services/partsMarketplaceExtrasService';
import {
  getConditionLabel,
  type PartsListingRecord,
  type PartsSellerReviewRecord,
} from '../../types/partsHub';
import { QuickShareLinkButton } from '../QuickShareLinkButton';

interface PartsMiniShopModalProps {
  open: boolean;
  sellerUid: string;
  sellerNameHint?: string;
  listings: PartsListingRecord[];
  currentUid: string | null;
  currentUserName: string;
  isBn: boolean;
  getFallbackImage: (listing: PartsListingRecord) => string;
  onClose: () => void;
  onSelectListing: (listing: PartsListingRecord) => void;
  onRequireAuth: () => void;
}

export const PartsMiniShopModal: React.FC<PartsMiniShopModalProps> = ({
  open,
  sellerUid,
  sellerNameHint = 'Shop',
  listings,
  currentUid,
  currentUserName,
  isBn,
  getFallbackImage,
  onClose,
  onSelectListing,
  onRequireAuth,
}) => {
  const [reviews, setReviews] = useState<PartsSellerReviewRecord[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const shopListings = useMemo(
    () => listings.filter((l) => l.sellerUid === sellerUid && l.status === 'active'),
    [listings, sellerUid]
  );

  const primary = shopListings[0] || null;
  const shopDisplayName = primary?.shopName || primary?.sellerName || sellerNameHint;
  const isVerified = shopListings.some((l) => l.sellerVerified);
  const isOwnShop = Boolean(currentUid && currentUid === sellerUid);

  const loadReviews = async () => {
    if (!sellerUid) return;
    setLoadingReviews(true);
    const items = await fetchSellerReviews(sellerUid);
    setReviews(items);
    if (currentUid) {
      const mine = items.find((r) => r.reviewerUid === currentUid);
      if (mine) {
        setRating(mine.rating);
        setComment(mine.comment);
      }
    }
    setLoadingReviews(false);
  };

  useEffect(() => {
    if (!open || !sellerUid) return;
    setStatusMsg('');
    setErrorMsg('');
    void loadReviews();
  }, [open, sellerUid, currentUid]);

  // Dynamic title & OG meta for shareable storefront
  useEffect(() => {
    if (!open || !sellerUid) return;
    const prevTitle = document.title;
    document.title = `${shopDisplayName} — Parts Hub Store | UnlockA2Z`;
    const metaDesc = document.querySelector('meta[name="description"]');
    const prevDesc = metaDesc?.getAttribute('content') || '';
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        `Browse ${shopListings.length} active mobile parts & tools from ${shopDisplayName} on UnlockA2Z Parts Hub.`
      );
    }
    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) metaDesc.setAttribute('content', prevDesc);
    };
  }, [open, sellerUid, shopDisplayName, shopListings.length]);

  if (!open || !sellerUid) return null;

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
      : 0;

  const myReview = currentUid
    ? reviews.find((r) => r.reviewerUid === currentUid) || null
    : null;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireAuth();
      return;
    }
    if (isOwnShop) return;
    setSubmitting(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await submitSellerReview({
        sellerUid,
        reviewerUid: currentUid,
        reviewerName: currentUserName || 'Technician',
        listingId: primary?.id || '',
        rating,
        comment,
      });
      await loadReviews();
      setStatusMsg(isBn ? 'আপনার রিভিউ সংরক্ষিত হয়েছে!' : 'Your review has been saved!');
    } catch (err) {
      setErrorMsg(
        formatPartsError(
          err,
          isBn,
          'Could not save review. Please try again.',
          'রিভিউ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!myReview) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      await deleteSellerReview(myReview.id);
      setComment('');
      setRating(5);
      await loadReviews();
      setStatusMsg(isBn ? 'রিভিউ মুছে ফেলা হয়েছে।' : 'Review deleted.');
    } catch (err) {
      setErrorMsg(
        formatPartsError(
          err,
          isBn,
          'Could not delete review. Please try again.',
          'রিভিউ মুছে ফেলা যায়নি। আবার চেষ্টা করুন।'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[94] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl bg-white sm:rounded-xl rounded-t-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#0B1F4D] text-white inline-flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 truncate">
                  {shopDisplayName}
                </h2>
                {isVerified && (
                  <BadgeCheck
                    className="w-4 h-4 text-emerald-600 shrink-0"
                    aria-label="Verified Shop"
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 mt-0.5 tabular-nums">
                {primary && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    {[primary.area, primary.upazila, primary.district]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                )}
                <span>·</span>
                <span>
                  {shopListings.length} {isBn ? 'টি সক্রিয় পণ্য' : 'active items'}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {reviews.length > 0 ? `${avgRating.toFixed(1)} (${reviews.length})` : isBn ? 'নতুন দোকান' : 'New shop'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <QuickShareLinkButton
              variant="light"
              pathQuery={`?view=parts&shop=${sellerUid}`}
              title={shopDisplayName}
              subtitle={`${shopListings.length} active mobile parts on UnlockA2Z`}
              badge="SHARE SHOP"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mini shop"
              className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50/40">
          {/* Listings grid */}
          <section className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              {isBn
                ? `দোকানের সকল সক্রিয় বিজ্ঞাপন (${shopListings.length})`
                : `Active Listings from This Shop (${shopListings.length})`}
            </h3>
            {shopListings.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl py-10 text-center text-xs text-slate-500">
                {isBn
                  ? 'এই মুহূর্তে এই দোকানের কোনো সক্রিয় বিজ্ঞাপন নেই।'
                  : 'No active listings from this shop right now.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {shopListings.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => {
                      onClose();
                      onSelectListing(item);
                    }}
                    className="bg-white border border-slate-200 hover:border-[#0B1F4D] rounded-xl overflow-hidden cursor-pointer transition-colors"
                  >
                    <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                      <img
                        src={item.imageUrl || getFallbackImage(item)}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {item.isUrgent && (
                        <span className="absolute top-2 left-2 bg-rose-700 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                          Urgent
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="text-[11px] text-slate-500 truncate">
                        {getConditionLabel(item.condition, isBn)} · {item.model}
                      </p>
                      <h4 className="text-xs font-semibold text-slate-900 line-clamp-2 min-h-[2rem]">
                        {item.title}
                      </h4>
                      <p className="text-sm font-bold text-[#0B1F4D] tabular-nums">
                        ৳ {item.priceBdt.toLocaleString('en-US')}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Ratings & Reviews */}
          <section className="space-y-4 border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {isBn
                  ? `ক্রেতাদের রেটিং ও রিভিউ (${reviews.length})`
                  : `Buyer Ratings & Reviews (${reviews.length})`}
              </h3>
            </div>

            {!isOwnShop && (
              <form
                onSubmit={(e) => void handleReviewSubmit(e)}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {myReview
                      ? isBn
                        ? 'আপনার রেটিং আপডেট করুন'
                        : 'Update your rating'
                      : isBn
                      ? 'এই দোকানটিকে রেটিং দিন'
                      : 'Rate this shop'}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setRating(starVal)}
                        className="p-0.5 cursor-pointer"
                        aria-label={`${starVal} stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            starVal <= rating
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    isBn
                      ? 'পণ্যের মান, ডেলিভারি বা ব্যবহারের অভিজ্ঞতা লিখুন...'
                      : 'Share your experience with part quality, testing & delivery...'
                  }
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D]"
                />
                {statusMsg && (
                  <p className="text-xs font-medium text-emerald-700">{statusMsg}</p>
                )}
                {errorMsg && (
                  <p className="text-xs font-medium text-rose-700">{errorMsg}</p>
                )}
                <div className="flex items-center justify-between gap-2">
                  {myReview ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleDeleteMyReview()}
                      className="text-xs text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isBn ? 'রিভিউ মুছুন' : 'Delete Review'}</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-9 px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{currentUid ? (isBn ? 'রিভিউ সেভ করুন' : 'Save Review') : isBn ? 'লগইন করে রিভিউ দিন' : 'Sign in to Review'}</span>
                  </button>
                </div>
              </form>
            )}

            {loadingReviews ? (
              <div className="py-6 flex items-center justify-center text-xs text-slate-500 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading reviews...</span>
              </div>
            ) : reviews.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center bg-white border border-slate-200 rounded-xl">
                {isBn
                  ? 'এখনও কোনো রিভিউ দেওয়া হয়নি।'
                  : 'No buyer reviews yet. Be the first to rate this shop.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {r.reviewerName}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= r.rating
                                ? 'fill-amber-500 text-amber-500'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {r.comment && (
                      <p className="text-xs text-slate-600 leading-relaxed">{r.comment}</p>
                    )}
                    {r.updatedAt && (
                      <p className="text-[10px] text-slate-400">
                        {r.updatedAt.toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
