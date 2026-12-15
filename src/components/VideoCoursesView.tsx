import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Play,
  ShieldCheck,
  Video,
} from 'lucide-react';
import {
  fetchCourseLessons,
  fetchMyEnrollments,
  fetchPublishedCourses,
  parseEmbedVideoUrl,
  redeemCourseToken,
} from '../services/storeService';
import type {
  CheckoutItem,
  CourseLessonRecord,
  CourseRecord,
  EnrollmentRecord,
} from '../types/bookStore';

interface VideoCoursesViewProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onBuyCourse: (item: CheckoutItem) => void;
  onOpenAdminCourses: () => void;
  initialCourseId?: string;
}

export const VideoCoursesView: React.FC<VideoCoursesViewProps> = ({
  user,
  isAdmin,
  onSignIn,
  onBuyCourse,
  onOpenAdminCourses,
  initialCourseId,
}) => {
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Active course player state
  const [activeCourse, setActiveCourse] = useState<CourseRecord | null>(null);
  const [lessons, setLessons] = useState<CourseLessonRecord[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [activeLesson, setActiveLesson] = useState<CourseLessonRecord | null>(
    null
  );
  const [playingPromoOnly, setPlayingPromoOnly] = useState(false);

  // Token redemption state
  const [tokenInput, setTokenInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemMessage, setRedeemMessage] = useState('');
  const [redeemError, setRedeemError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    void fetchPublishedCourses()
      .then((data) => {
        if (!mounted) return;
        setCourses(data);
        if (initialCourseId) {
          const match = data.find((c) => c.id === initialCourseId);
          if (match) {
            setActiveCourse(match);
          }
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [initialCourseId]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setEnrollments([]);
      return;
    }
    let mounted = true;
    void fetchMyEnrollments(user.uid).then((list) => {
      if (mounted) setEnrollments(list);
    });
    return () => {
      mounted = false;
    };
  }, [user]);

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((e) => e.courseId)),
    [enrollments]
  );

  const isEnrolledInActive = Boolean(
    activeCourse && (isAdmin || enrolledCourseIds.has(activeCourse.id))
  );

  useEffect(() => {
    if (!activeCourse) {
      setLessons([]);
      setActiveLesson(null);
      setPlayingPromoOnly(false);
      return;
    }
    let mounted = true;
    setLoadingLessons(true);
    setRedeemError('');
    setRedeemMessage('');
    void fetchCourseLessons(activeCourse.id, isEnrolledInActive)
      .then((list) => {
        if (!mounted) return;
        setLessons(list);
        if (list.length > 0) {
          setActiveLesson(list[0]);
          setPlayingPromoOnly(false);
        } else {
          setActiveLesson(null);
          setPlayingPromoOnly(Boolean(activeCourse.previewVideoUrl));
        }
      })
      .finally(() => {
        if (mounted) setLoadingLessons(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeCourse, isEnrolledInActive]);

  const categories = useMemo(() => {
    const set = new Set(courses.map((c) => c.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [courses]);

  const visibleCourses = useMemo(() => {
    if (selectedCategory === 'All') return courses;
    return courses.filter((c) => c.category === selectedCategory);
  }, [courses, selectedCategory]);

  const handleRedeemToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse) return;
    setRedeemError('');
    setRedeemMessage('');

    if (!user || !user.emailVerified) {
      await onSignIn();
      return;
    }

    setRedeeming(true);
    try {
      const res = await redeemCourseToken({
        rawToken: tokenInput,
        courseId: activeCourse.id,
        buyerUid: user.uid,
      });
      if (!res.ok) {
        setRedeemError(res.reason || 'Could not redeem access token.');
      } else {
        setRedeemMessage('Course unlocked! Loading all video lessons...');
        setTokenInput('');
        const updated = await fetchMyEnrollments(user.uid);
        setEnrollments(updated);
      }
    } catch (err) {
      setRedeemError(
        err instanceof Error ? err.message : 'Failed to verify course token.'
      );
    } finally {
      setRedeeming(false);
    }
  };

  // ==================== COURSE PLAYER SUB-VIEW ====================
  if (activeCourse) {
    const activeUrl = playingPromoOnly
      ? activeCourse.previewVideoUrl
      : activeLesson?.videoUrl ?? '';
    const parsedVideo = parseEmbedVideoUrl(activeUrl);

    return (
      <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveCourse(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Video Courses</span>
          </button>

          {!isEnrolledInActive && (
            <button
              type="button"
              onClick={() =>
                onBuyCourse({
                  category: 'course',
                  itemId: activeCourse.id,
                  title: activeCourse.title,
                  priceBdt: activeCourse.priceBdt,
                  subtitle: activeCourse.durationLabel,
                })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <span>Unlock Full Course — ৳{activeCourse.priceBdt}</span>
            </button>
          )}
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs font-mono text-blue-700 font-semibold uppercase mb-1.5">
            <span>{activeCourse.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activeCourse.durationLabel}</span>
            {isEnrolledInActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700">Full Access Active</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {activeCourse.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            {activeCourse.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Video Player */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
              {loadingLessons ? (
                <div className="aspect-video flex flex-col items-center justify-center text-slate-300 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs font-mono">Loading lesson video...</span>
                </div>
              ) : parsedVideo.type === 'iframe' ? (
                <div className="relative w-full aspect-video">
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={activeLesson?.title || activeCourse.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                  {parsedVideo.isGoogleDrive && (
                    <div
                      aria-hidden="true"
                      title="Protected video player"
                      className="absolute top-0 right-0 w-16 h-14 bg-slate-950/90 pointer-events-auto"
                    />
                  )}
                </div>
              ) : parsedVideo.type === 'video' ? (
                <video
                  src={parsedVideo.embedUrl}
                  controls
                  controlsList="nodownload"
                  className="w-full aspect-video bg-black"
                />
              ) : (
                <div className="aspect-video flex flex-col items-center justify-center text-center p-6 sm:p-10 text-slate-200">
                  <Lock className="w-10 h-10 text-blue-400 mb-3" />
                  <h3 className="text-lg font-bold text-white mb-1">
                    {isEnrolledInActive
                      ? 'Video Lessons Coming Soon / Empty'
                      : 'Course Video Lessons Locked'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-md mb-5">
                    {isEnrolledInActive
                      ? 'সেলার অ্যাডমিন থেকে এই কোর্সের ভিডিও লেসন লিংক যোগ করলে এখানে সরাসরি প্লে হবে।'
                      : 'এই কোর্সের সব প্র্যাকটিক্যাল ভিডিও লেসন আনলক করতে পেমেন্ট সম্পন্ন করুন অথবা আপনার কোর্স অ্যাক্সেস টোকেন দিন।'}
                  </p>
                  {!isEnrolledInActive && (
                    <button
                      type="button"
                      onClick={() =>
                        onBuyCourse({
                          category: 'course',
                          itemId: activeCourse.id,
                          title: activeCourse.title,
                          priceBdt: activeCourse.priceBdt,
                          subtitle: activeCourse.durationLabel,
                        })
                      }
                      className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      Enroll Now — ৳{activeCourse.priceBdt}
                    </button>
                  )}
                </div>
              )}

              {(activeLesson || playingPromoOnly) && (
                <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="font-medium text-white truncate">
                    {playingPromoOnly
                      ? `Course Preview · ${activeCourse.title}`
                      : activeLesson?.title}
                  </span>
                  <span className="font-mono text-slate-400 shrink-0">
                    {parsedVideo.providerLabel}
                  </span>
                </div>
              )}
            </div>

            {/* Redeem Course Token Box (shown when not yet enrolled) */}
            {!isEnrolledInActive && (
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <h2 className="text-sm font-bold text-slate-900 mb-1">
                  Already Purchased This Course? Enter Access Token
                </h2>
                <p className="text-xs text-slate-600 mb-3">
                  অ্যাডমিন পেমেন্ট অনুমোদন করলে <strong>My Orders</strong> থেকে প্রাপ্ত টোকেন কোড দিয়ে এখানে আনলক করুন।
                </p>

                <form
                  onSubmit={handleRedeemToken}
                  className="flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                    placeholder="AMHS-XXXX-XXXX-XXXX"
                    className="flex-1 px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  {!user || !user.emailVerified ? (
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer shrink-0"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{user ? 'Verify Gmail to Redeem' : 'Sign In to Redeem'}</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={redeeming || !tokenInput.trim()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer shrink-0"
                    >
                      {redeeming ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <KeyRound className="w-4 h-4" />
                      )}
                      <span>Unlock Course</span>
                    </button>
                  )}
                </form>

                {redeemError && (
                  <p className="mt-2.5 text-xs text-rose-700 font-medium">
                    {redeemError}
                  </p>
                )}
                {redeemMessage && (
                  <p className="mt-2.5 text-xs text-emerald-700 font-medium">
                    {redeemMessage}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Course Curriculum & Lessons */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Course Curriculum
                </h2>
                <p className="text-xs text-slate-500">
                  {isEnrolledInActive
                    ? `${lessons.length} Lessons Unlocked`
                    : `${lessons.length} Free Preview · Full Syllabus`}
                </p>
              </div>
              {isEnrolledInActive ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
              ) : (
                <Lock className="w-4 h-4 text-slate-400" />
              )}
            </div>

            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {activeCourse.previewVideoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPlayingPromoOnly(true);
                    setActiveLesson(null);
                  }}
                  className={`w-full px-5 py-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    playingPromoOnly
                      ? 'bg-blue-50 text-blue-900'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <Play className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-900">
                      Course Intro & Overview
                    </span>
                    <span className="block text-[11px] font-mono text-emerald-700">
                      Free Demo
                    </span>
                  </div>
                </button>
              )}

              {lessons.map((lesson) => {
                const isSelected = !playingPromoOnly && activeLesson?.id === lesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      setPlayingPromoOnly(false);
                      setActiveLesson(lesson);
                    }}
                    className={`w-full px-5 py-3.5 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <Play
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        isSelected ? 'text-blue-700' : 'text-slate-500'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-slate-900">
                        {lesson.orderIndex}. {lesson.title}
                      </span>
                      <span className="block text-[11px] font-mono text-slate-500 mt-0.5">
                        {lesson.duration}
                        {lesson.isFreePreview ? ' · Free Preview' : ''}
                      </span>
                    </div>
                  </button>
                );
              })}

              {!isEnrolledInActive &&
                activeCourse.lessonSummaries.map((summary, idx) => (
                  <div
                    key={`${summary}-${idx}`}
                    className="px-5 py-3.5 flex items-start gap-3 text-slate-500 bg-slate-50/40"
                  >
                    <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-slate-700">
                        {summary}
                      </span>
                      <span className="block text-[11px] font-mono text-slate-400 mt-0.5">
                        Enrolled students only
                      </span>
                    </div>
                  </div>
                ))}

              {lessons.length === 0 && activeCourse.lessonSummaries.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500">
                  No lesson items added yet.
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    );
  }

  // ==================== COURSES CATALOG VIEW ====================
  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
            Practical Training · HD Video Lessons
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Mobile Repair Online Video Courses
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            মাদারবোর্ড ডায়াগনোসিস, ডেড বুট, DC পাওয়ার সাপ্লাই, IC রিবলিং এবং
            স্কিম্যাটিক ট্রেসিংয়ের স্টেপ-বাই-স্টেপ ভিডিও প্রশিক্ষণ। পেমেন্ট ভেরিফাই
            হলেই আজীবন অ্যাক্সেস আনলক হবে।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {categories.length > 1 && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 overflow-x-auto no-scrollbar max-w-full">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminCourses}
              className="px-4 py-2 text-xs font-semibold bg-[#0B1F4D] hover:bg-[#132F73] text-white rounded-md cursor-pointer whitespace-nowrap"
            >
              Manage Courses in Admin
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B1F4D]" />
          <span className="text-xs font-mono">Loading courses...</span>
        </div>
      ) : visibleCourses.length === 0 ? (
        <div className="my-10 bg-white border border-slate-200 rounded-lg p-8 sm:p-12 text-center max-w-2xl mx-auto">
          <Video className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-1">
            Video Courses Catalog Ready to Publish
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            {isAdmin
              ? 'আপনি Seller Admin → Video Courses ট্যাব থেকে আপনার YouTube Unlisted, Vimeo বা Google Drive ভিডিও কোর্স যোগ ও পাবলিশ করতে পারবেন।'
              : 'নতুন মোবাইল হার্ডওয়্যার ও সফটওয়্যার ভিডিও কোর্স শীঘ্রই প্রকাশিত হচ্ছে।'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminCourses}
              className="px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              Add Your First Video Course
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-8">
          {visibleCourses.map((course) => {
            const enrolled = isAdmin || enrolledCourseIds.has(course.id);
            const discount =
              course.regularPriceBdt > course.priceBdt
                ? Math.round(
                    ((course.regularPriceBdt - course.priceBdt) /
                      course.regularPriceBdt) *
                      100
                  )
                : 0;

            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-lg flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* Editorial Video Cover Strip */}
                  <div className="bg-[#0B1F4D] text-white px-5 py-5 border-b border-blue-900">
                    <div className="flex items-center justify-between text-[11px] font-mono text-blue-200 mb-2">
                      <span className="uppercase">{course.category}</span>
                      <span>{course.durationLabel}</span>
                    </div>
                    <h2 className="text-lg font-bold leading-snug text-white">
                      {course.title}
                    </h2>
                  </div>

                  <div className="p-5 space-y-4">
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {course.subtitle}
                    </p>

                    {course.lessonSummaries.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                        {course.lessonSummaries.slice(0, 4).map((item, i) => (
                          <li key={`${course.id}-sum-${i}`} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="p-5 pt-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                        ৳{course.priceBdt}
                      </span>
                      {course.regularPriceBdt > course.priceBdt && (
                        <span className="text-sm font-mono text-slate-400 line-through tabular-nums">
                          ৳{course.regularPriceBdt}
                        </span>
                      )}
                    </div>
                    {discount > 0 && (
                      <span className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                        Save {discount}%
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveCourse(course)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 text-blue-700" />
                      <span>{enrolled ? 'Watch Lessons' : 'Curriculum & Demo'}</span>
                    </button>

                    {!enrolled && (
                      <button
                        type="button"
                        onClick={() =>
                          onBuyCourse({
                            category: 'course',
                            itemId: course.id,
                            title: course.title,
                            priceBdt: course.priceBdt,
                            subtitle: course.durationLabel,
                          })
                        }
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Enroll Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
