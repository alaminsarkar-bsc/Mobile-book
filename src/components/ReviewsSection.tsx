import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2, LogIn, MessageSquareReply, Star, Trash2 } from 'lucide-react';
import {
  buildReviewDocId,
  deleteReviewById,
  fetchPublishedReviews,
  submitStudentReview,
} from '../services/storeService';
import {
  SCHEMA_LIMITS,
  type ReviewRecord,
  type ReviewTargetType,
} from '../types/bookStore';

export function computeRatingSummary(
  reviews: ReviewRecord[],
  targetType: ReviewTargetType,
  targetId: string
): { avg: number; count: number } {
  const matching = reviews.filter(
    (r) => r.targetType === targetType && r.targetId === targetId
  );
  if (matching.length === 0) return { avg: 0, count: 0 };
  const sum = matching.reduce((acc, r) => acc + r.rating, 0);
  return {
    avg: Math.round((sum / matching.length) * 10) / 10,
    count: matching.length,
  };
}

export const RatingSummaryInline: React.FC<{
  avg: number;
  count: number;
  darkBg?: boolean;
}> = ({ avg, count, darkBg = false }) => {
  if (count === 0) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-mono ${
          darkBg ? 'text-slate-300' : 'text-slate-500'
        }`}
      >
        <Star className="w-3 h-3 text-amber-400" />
        <span>No reviews yet</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-mono tabular-nums ${
        darkBg ? 'text-amber-300' : 'text-slate-700'
      }`}
    >
      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
      <strong className={darkBg ? 'text-white' : 'text-slate-900'}>
        {avg.toFixed(1)}
      </strong>
      <span className={darkBg ? 'text-slate-300' : 'text-slate-500'}>
        ({count} {count === 1 ? 'review' : 'reviews'})
      </span>
    </span>
  );
};

interface ReviewsSectionProps {
  targetType: ReviewTargetType;
  targetId: string;
  targetTitle: string;
  user: User | null;
  onSignIn: () => Promise<void>;
  compact?: boolean;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  targetType,
  targetId,
  targetTitle,
  user,
  onSignIn,
  compact = false,
}) => {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    try {
      const list = await fetchPublishedReviews(targetType, targetId);
      setReviews(list);
      if (user && user.emailVerified) {
        const mine = list.find((r) => r.reviewerUid === user.uid);
        if (mine) {
          setRating(mine.rating);
          setComment(mine.comment);
        }
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, targetId, user?.uid]);

  const myReview = useMemo(
    () =>
      user && user.emailVerified
        ? reviews.find((r) => r.reviewerUid === user.uid) ?? null
        : null,
    [reviews, user]
  );

  const summary = useMemo(() => {
    if (reviews.length === 0) return { avg: 0, count: 0 };
    const total = reviews.reduce((s, r) => s + r.rating, 0);
    return {
      avg: Math.round((total / reviews.length) * 10) / 10,
      count: reviews.length,
    };
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (!user || !user.emailVerified) {
      await onSignIn();
      return;
    }

    setSubmitting(true);
    try {
      await submitStudentReview({
        targetType,
        targetId,
        targetTitle,
        reviewerUid: user.uid,
        reviewerName: user.displayName || user.email?.split('@')[0] || 'Student',
        rating,
        comment,
      });
      await loadReviews();
      setStatusMsg(
        myReview
          ? 'Your review has been updated.'
          : 'Thank you! Your verified review is now published.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to publish your review.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMine = async () => {
    if (!user || !user.emailVerified) return;
    setDeleting(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const reviewId = myReview?.id || buildReviewDocId(user.uid, targetType, targetId);
      await deleteReviewById(reviewId);
      setComment('');
      setRating(5);
      await loadReviews();
      setStatusMsg('Your review was removed.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not delete review.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className={`bg-white border border-slate-200 rounded-lg ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      } space-y-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold">
            Verified Student Ratings &amp; Reviews
          </p>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
            {targetTitle}
          </h3>
        </div>
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5">
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          <span className="text-sm font-extrabold font-mono text-slate-900 tabular-nums">
            {summary.count > 0 ? summary.avg.toFixed(1) : '—'}
          </span>
          <span className="text-xs text-slate-500 font-mono">
            ({summary.count} {summary.count === 1 ? 'review' : 'reviews'})
          </span>
        </div>
      </div>

      {/* Write / Update Review Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800">
            {myReview ? 'Edit Your Rating & Review' : 'Share Your Experience (1–5 Stars)'}
          </span>
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((starVal) => (
              <button
                key={starVal}
                type="button"
                onClick={() => setRating(starVal)}
                aria-label={`${starVal} stars`}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
              >
                <Star
                  className={`w-5 h-5 ${
                    starVal <= rating
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          maxLength={SCHEMA_LIMITS.reviewComment.max}
          placeholder="বই, কোর্স বা সার্ভিসটি আপনার কেমন লেগেছে সংক্ষেপে লিখুন..."
          className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-slate-500">
            {comment.length}/{SCHEMA_LIMITS.reviewComment.max} chars
          </span>
          <div className="flex items-center gap-2">
            {myReview && (
              <button
                type="button"
                onClick={handleDeleteMine}
                disabled={deleting}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-md cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}

            {!user || !user.emailVerified ? (
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In to Post Review</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || comment.trim().length < SCHEMA_LIMITS.reviewComment.min}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{myReview ? 'Update Review' : 'Submit Review'}</span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && <p className="text-xs text-rose-700 font-medium">{errorMsg}</p>}
        {statusMsg && <p className="text-xs text-emerald-700 font-medium">{statusMsg}</p>}
      </form>

      {/* Review Feed */}
      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500 font-mono">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading reviews...</span>
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-4">
          এখনো কোনো রিভিউ নেই — প্রথম রিভিউটি আপনিই দিন!
        </p>
      ) : (
        <div className="divide-y divide-slate-100 space-y-3">
          {reviews.map((rev) => (
            <article key={rev.id} className="pt-3 first:pt-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {rev.reviewerName}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-700">
                    · Verified Student
                  </span>
                </div>
                <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i <= rev.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {rev.comment}
              </p>
              {rev.adminReply && (
                <div className="mt-2 bg-blue-50/70 border border-blue-100 rounded-md px-3 py-2 text-xs text-blue-950 flex items-start gap-2">
                  <MessageSquareReply className="w-3.5 h-3.5 text-blue-700 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-blue-900">MD Al Amin Sarkar: </span>
                    <span>{rev.adminReply}</span>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
