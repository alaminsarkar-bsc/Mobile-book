import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  CheckCircle2,
  Gift,
  Layers,
  MessageSquareText,
  Settings,
  ShoppingBag,
  Video,
  X,
} from 'lucide-react';
import {
  fetchAllPublishedReviewsSummary,
  fetchPublishedComboBundles,
  fetchPublishedCourses,
} from '../services/storeService';
import type {
  CheckoutItem,
  ComboBookTarget,
  ComboBundleRecord,
  CourseRecord,
  ReviewRecord,
} from '../types/bookStore';
import {
  computeRatingSummary,
  RatingSummaryInline,
  ReviewsSection,
} from './ReviewsSection';

interface ComboBundlesSectionProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  onBuyBundle: (item: CheckoutItem) => void;
  isAdmin: boolean;
  onOpenAdminBundles?: () => void;
}

const BOOK_TARGET_LABELS: Record<ComboBookTarget, string> = {
  '': 'Courses Only Pack',
  'main-hardware-book': 'Full Hardware Repair PDF Book (308 Pages)',
  'software-repair-book': 'Mobile Software & iOS PDF Book (26 Pages)',
  'iphone-repair-book': 'iPhone Diagnosis & Micro-Soldering Pro Edition (17 CH)',
  'both-books': 'All PDF Books (Hardware + Software + iPhone Pro)',
};

export const ComboBundlesSection: React.FC<ComboBundlesSectionProps> = ({
  user,
  onSignIn,
  onBuyBundle,
  isAdmin,
  onOpenAdminBundles,
}) => {
  const [bundles, setBundles] = useState<ComboBundleRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewBundle, setReviewBundle] = useState<ComboBundleRecord | null>(
    null
  );

  const refreshData = async () => {
    setLoading(true);
    try {
      const [bundleList, courseList, reviewList] = await Promise.all([
        fetchPublishedComboBundles(),
        fetchPublishedCourses().catch(() => [] as CourseRecord[]),
        fetchAllPublishedReviewsSummary().catch(() => [] as ReviewRecord[]),
      ]);
      setBundles(bundleList);
      setCourses(courseList);
      setReviews(reviewList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshData();
  }, []);

  useEffect(() => {
    if (!reviewBundle) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReviewBundle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [reviewBundle]);

  const courseTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of courses) {
      map.set(c.id, c.title);
    }
    return map;
  }, [courses]);

  if (loading) return null;

  if (bundles.length === 0) {
    if (!isAdmin) return null;
    return (
      <section className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10 py-6 border-b border-slate-200 bg-slate-50/70">
        <div className="bg-white border border-dashed border-slate-300 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Layers className="w-5 h-5 text-[#0B1F4D] shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Combo Bundle Packs (Admin Preview)
              </h3>
              <p className="text-xs text-slate-600">
                Create discounted Book + Video Course combo packs from Admin
                Dashboard to display here.
              </p>
            </div>
          </div>
          {onOpenAdminBundles && (
            <button
              type="button"
              onClick={onOpenAdminBundles}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Create Combo Bundle</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      id="combo-bundles"
      className="bg-slate-50 border-y border-slate-200 py-10 sm:py-14"
    >
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1.5">
              Value Combo Packs · Instant Access
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              কম্বো বান্ডেল প্যাক — বই + ভিডিও কোর্স একসাথে সাশ্রয়ে
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              একটি পেমেন্টেই নির্দিষ্ট PDF বই এবং একাধিক পেইড ভিডিও কোর্স সাথে
              সাথেই আনলক করুন।
            </p>
          </div>
          {isAdmin && onOpenAdminBundles && (
            <button
              type="button"
              onClick={onOpenAdminBundles}
              className="self-start sm:self-auto min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Manage Combo Bundles</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bundles.map((bundle) => {
            const savings = Math.max(0, bundle.regularPriceBdt - bundle.priceBdt);
            const savePct =
              bundle.regularPriceBdt > bundle.priceBdt
                ? Math.round((savings / bundle.regularPriceBdt) * 100)
                : 0;
            const summary = computeRatingSummary(reviews, 'bundle', bundle.id);
            const includedCourseNames = bundle.includedCourseIds.map(
              (cid) => courseTitleMap.get(cid) || 'Included Video Course'
            );

            return (
              <article
                key={bundle.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <span className="font-bold uppercase tracking-wider text-blue-700">
                      {bundle.badgeLabel || 'COMBO BUNDLE'}
                    </span>
                    {savePct > 0 && (
                      <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded tabular-nums">
                        Save ৳{savings.toLocaleString()} ({savePct}% OFF)
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-slate-900 leading-snug">
                      {bundle.title}
                    </h3>
                    {bundle.subtitle && (
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {bundle.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <RatingSummaryInline
                      avg={summary.avg}
                      count={summary.count}
                    />
                    <button
                      type="button"
                      onClick={() => setReviewBundle(bundle)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>
                        {summary.count > 0
                          ? `Reviews (${summary.count})`
                          : 'Write Review'}
                      </span>
                    </button>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs text-slate-700">
                    <p className="font-mono uppercase text-[10px] font-bold text-slate-500">
                      What&apos;s Included Inside
                    </p>

                    {bundle.includedBookTarget && (
                      <div className="flex items-start gap-2">
                        <BookOpen className="w-4 h-4 text-[#0B1F4D] shrink-0 mt-0.5" />
                        <span className="font-medium text-slate-900">
                          {BOOK_TARGET_LABELS[bundle.includedBookTarget]}
                        </span>
                      </div>
                    )}

                    {includedCourseNames.map((name, idx) => (
                      <div
                        key={`${bundle.id}_c_${idx}`}
                        className="flex items-start gap-2"
                      >
                        <Video className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                        <span className="font-medium text-slate-800">{name}</span>
                      </div>
                    ))}

                    {bundle.includedBonusNote && (
                      <div className="flex items-start gap-2 text-emerald-800 pt-1 border-t border-slate-200">
                        <Gift className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <span className="font-medium">{bundle.includedBonusNote}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-100 space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                        ৳{bundle.priceBdt.toLocaleString()}
                      </span>
                      {bundle.regularPriceBdt > bundle.priceBdt && (
                        <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                          ৳{bundle.regularPriceBdt.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Instant Token + Courses</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onBuyBundle({
                        category: 'bundle',
                        itemId: bundle.id,
                        title: bundle.title,
                        priceBdt: bundle.priceBdt,
                        subtitle:
                          bundle.subtitle ||
                          BOOK_TARGET_LABELS[bundle.includedBookTarget],
                      })
                    }
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      Buy Combo Pack — ৳{bundle.priceBdt.toLocaleString()}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Bundle Reviews Modal */}
      {reviewBundle &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${reviewBundle.title} Student Reviews`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setReviewBundle(null);
            }}
            className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono uppercase text-blue-700 font-semibold">
                    Combo Bundle Feedback
                  </p>
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {reviewBundle.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReviewBundle(null);
                    void refreshData();
                  }}
                  aria-label="Close reviews popup"
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <ReviewsSection
                  targetType="bundle"
                  targetId={reviewBundle.id}
                  targetTitle={reviewBundle.title}
                  user={user}
                  onSignIn={onSignIn}
                  compact
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
