import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Play,
  ShieldCheck,
  Video,
} from 'lucide-react';
import {
  claimCourseQuizCertificate,
  fetchAllMyCourseProgress,
  fetchAllPublishedReviewsSummary,
  fetchCourseLessons,
  fetchCourseQuiz,
  fetchMyCourseProgress,
  fetchMyEnrollments,
  fetchPublishedCourses,
  parseEmbedVideoUrl,
  redeemCourseToken,
  submitCourseQuizAttempt,
  toggleLessonProgress,
} from '../services/storeService';
import type {
  CheckoutItem,
  CourseLessonRecord,
  CourseProgressRecord,
  CourseQuizRecord,
  CourseRecord,
  EnrollmentRecord,
  ReviewRecord,
} from '../types/bookStore';
import {
  computeRatingSummary,
  RatingSummaryInline,
  ReviewsSection,
} from './ReviewsSection';

interface VideoCoursesViewProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onBuyCourse: (item: CheckoutItem) => void;
  onOpenAdminCourses: () => void;
  onOpenCertificates?: () => void;
  initialCourseId?: string;
}

export const VideoCoursesView: React.FC<VideoCoursesViewProps> = ({
  user,
  isAdmin,
  onSignIn,
  onBuyCourse,
  onOpenAdminCourses,
  onOpenCertificates,
  initialCourseId,
}) => {
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [allProgressMap, setAllProgressMap] = useState<
    Record<string, CourseProgressRecord>
  >({});
  const [allReviews, setAllReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Active course player state
  const [activeCourse, setActiveCourse] = useState<CourseRecord | null>(null);
  const [lessons, setLessons] = useState<CourseLessonRecord[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [activeLesson, setActiveLesson] = useState<CourseLessonRecord | null>(
    null
  );
  const [playingPromoOnly, setPlayingPromoOnly] = useState(false);

  // Course progress & quiz state
  const [courseQuiz, setCourseQuiz] = useState<CourseQuizRecord | null>(null);
  const [courseProgress, setCourseProgress] =
    useState<CourseProgressRecord | null>(null);
  const [togglingLessonId, setTogglingLessonId] = useState<string | null>(null);
  const [lessonToggleError, setLessonToggleError] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<{
    scorePercent: number;
    passed: boolean;
    correctCount: number;
    totalCount: number;
  } | null>(null);
  const [quizError, setQuizError] = useState('');
  const [claimingCert, setClaimingCert] = useState(false);

  // Token redemption state
  const [tokenInput, setTokenInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [redeemMessage, setRedeemMessage] = useState('');
  const [redeemError, setRedeemError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setCatalogError('');
    void Promise.all([
      fetchPublishedCourses(),
      fetchAllPublishedReviewsSummary().catch(() => [] as ReviewRecord[]),
    ])
      .then(([data, reviews]) => {
        if (!mounted) return;
        setCourses(data);
        setAllReviews(reviews);
        if (initialCourseId) {
          const match = data.find((c) => c.id === initialCourseId);
          if (match) {
            setActiveCourse(match);
          }
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setCatalogError(
          err instanceof Error
            ? err.message
            : 'Could not load video courses right now. Please refresh.'
        );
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
      setAllProgressMap({});
      return;
    }
    let mounted = true;
    void Promise.all([
      fetchMyEnrollments(user.uid),
      fetchAllMyCourseProgress(user.uid).catch(
        () => ({} as Record<string, CourseProgressRecord>)
      ),
    ]).then(([list, progMap]) => {
      if (!mounted) return;
      setEnrollments(list);
      setAllProgressMap(progMap);
    }).catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user]);

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((e) => e.courseId)),
    [enrollments]
  );

  const isFreeActive = Boolean(activeCourse && activeCourse.priceBdt <= 0);

  const isEnrolledInActive = Boolean(
    activeCourse &&
      (isFreeActive || isAdmin || enrolledCourseIds.has(activeCourse.id))
  );

  useEffect(() => {
    if (!activeCourse) {
      setLessons([]);
      setActiveLesson(null);
      setPlayingPromoOnly(false);
      setCourseQuiz(null);
      setCourseProgress(null);
      setLessonToggleError('');
      setQuizAnswers({});
      setQuizFeedback(null);
      setQuizError('');
      return;
    }
    let mounted = true;
    setLoadingLessons(true);
    setLessonToggleError('');
    setRedeemError('');
    setRedeemMessage('');
    setQuizAnswers({});
    setQuizFeedback(null);
    setQuizError('');

    const progressPromise =
      user && user.emailVerified
        ? fetchMyCourseProgress(user.uid, activeCourse.id).catch(() => null)
        : Promise.resolve(null);

    void Promise.all([
      fetchCourseLessons(activeCourse.id, isEnrolledInActive),
      fetchCourseQuiz(activeCourse.id).catch(() => null),
      progressPromise,
    ])
      .then(([list, quiz, progress]) => {
        if (!mounted) return;
        setLessons(list);
        setCourseQuiz(quiz);
        setCourseProgress(progress);
        if (progress) {
          setAllProgressMap((prev) => ({
            ...prev,
            [activeCourse.id]: progress,
          }));
        }
        if (list.length > 0) {
          setActiveLesson(list[0]);
          setPlayingPromoOnly(false);
        } else {
          setActiveLesson(null);
          setPlayingPromoOnly(Boolean(activeCourse.previewVideoUrl));
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setLessonToggleError(
          err instanceof Error
            ? err.message
            : 'Unable to load course lessons right now.'
        );
      })
      .finally(() => {
        if (mounted) setLoadingLessons(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeCourse, isEnrolledInActive, user]);

  const categories = useMemo(() => {
    const set = new Set(courses.map((c) => c.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [courses]);

  const visibleCourses = useMemo(() => {
    if (selectedCategory === 'All') return courses;
    return courses.filter((c) => c.category === selectedCategory);
  }, [courses, selectedCategory]);

  const completedSet = useMemo(
    () => new Set(courseProgress?.completedLessonIds ?? []),
    [courseProgress]
  );

  const progressStats = useMemo(() => {
    if (!activeCourse || lessons.length === 0) {
      return { completed: 0, total: 0, percent: 0 };
    }
    const completed = lessons.filter((l) => completedSet.has(l.id)).length;
    const percent = Math.round((completed / lessons.length) * 100);
    return { completed, total: lessons.length, percent };
  }, [activeCourse, lessons, completedSet]);

  const handleToggleLessonDone = async (
    lesson: CourseLessonRecord,
    forceNextState?: boolean
  ) => {
    if (!activeCourse || !user || !user.emailVerified || !isEnrolledInActive) {
      return;
    }
    const nextDone =
      forceNextState !== undefined
        ? forceNextState
        : !completedSet.has(lesson.id);
    setTogglingLessonId(lesson.id);
    setLessonToggleError('');
    try {
      const updated = await toggleLessonProgress({
        buyerUid: user.uid,
        courseId: activeCourse.id,
        lessonId: lesson.id,
        completed: nextDone,
      });
      setCourseProgress(updated);
      setAllProgressMap((prev) => ({
        ...prev,
        [activeCourse.id]: updated,
      }));
    } catch (err) {
      setLessonToggleError(
        err instanceof Error
          ? err.message
          : 'Could not save lesson completion progress. Please try again.'
      );
    } finally {
      setTogglingLessonId(null);
    }
  };

  const handleCompleteAndNext = async () => {
    if (!activeCourse || !activeLesson) return;
    if (user && user.emailVerified && isEnrolledInActive) {
      await handleToggleLessonDone(activeLesson, true);
    }
    const idx = lessons.findIndex((l) => l.id === activeLesson.id);
    if (idx >= 0 && idx + 1 < lessons.length) {
      setPlayingPromoOnly(false);
      setActiveLesson(lessons[idx + 1]);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !courseQuiz) return;
    setQuizError('');
    setQuizFeedback(null);

    if (!user || !user.emailVerified) {
      await onSignIn();
      return;
    }

    const unanswered = courseQuiz.questions.some(
      (q) => quizAnswers[q.id] === undefined
    );
    if (unanswered) {
      setQuizError('Please select an answer for every question before submitting.');
      return;
    }

    setSubmittingQuiz(true);
    try {
      const result = await submitCourseQuizAttempt({
        buyerUid: user.uid,
        courseId: activeCourse.id,
        quiz: courseQuiz,
        selectedAnswers: quizAnswers,
      });
      setCourseProgress(result.progress);
      setAllProgressMap((prev) => ({
        ...prev,
        [activeCourse.id]: result.progress,
      }));
      setQuizFeedback({
        scorePercent: result.scorePercent,
        passed: result.passed,
        correctCount: result.correctCount,
        totalCount: result.totalCount,
      });
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : 'Failed to submit quiz.'
      );
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleClaimCertificate = async () => {
    if (!activeCourse || !user || !user.emailVerified) return;
    setClaimingCert(true);
    setQuizError('');
    try {
      const certId = await claimCourseQuizCertificate({
        buyerUid: user.uid,
        studentName: user.displayName || user.email?.split('@')[0] || 'Student',
        course: activeCourse,
      });
      const updated = await fetchMyCourseProgress(user.uid, activeCourse.id);
      if (updated) {
        setCourseProgress(updated);
        setAllProgressMap((prev) => ({
          ...prev,
          [activeCourse.id]: updated,
        }));
      } else if (courseProgress) {
        const patched = { ...courseProgress, certificateId: certId };
        setCourseProgress(patched);
        setAllProgressMap((prev) => ({
          ...prev,
          [activeCourse.id]: patched,
        }));
      }
    } catch (err) {
      setQuizError(
        err instanceof Error
          ? err.message
          : 'Could not claim certificate right now.'
      );
    } finally {
      setClaimingCert(false);
    }
  };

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
    const activeRating = computeRatingSummary(allReviews, 'course', activeCourse.id);
    const quizEnabledWithQuestions = Boolean(
      courseQuiz?.isEnabled && courseQuiz.questions.length > 0
    );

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
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-blue-700 font-semibold uppercase mb-1.5">
            <span>{activeCourse.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activeCourse.durationLabel}</span>
            {isEnrolledInActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700">
                  {isFreeActive ? 'Free Course · Full Access' : 'Full Access Active'}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <RatingSummaryInline
              avg={activeRating.avg}
              count={activeRating.count}
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {activeCourse.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            {activeCourse.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Video Player + Quiz + Reviews */}
          <div className="lg:col-span-8 space-y-6">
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
                  <div className="min-w-0">
                    <span className="font-medium text-white truncate block">
                      {playingPromoOnly
                        ? `Course Preview · ${activeCourse.title}`
                        : activeLesson?.title}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {parsedVideo.providerLabel}
                    </span>
                  </div>
                  {!playingPromoOnly &&
                    activeLesson &&
                    isEnrolledInActive &&
                    user?.emailVerified && (
                      <button
                        type="button"
                        onClick={() => void handleCompleteAndNext()}
                        disabled={togglingLessonId === activeLesson.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {completedSet.has(activeLesson.id)
                            ? 'Completed · Next Lesson'
                            : 'Mark Complete & Next'}
                        </span>
                      </button>
                    )}
                </div>
              )}
              {lessonToggleError && (
                <div className="px-4 py-2 bg-rose-950/90 border-t border-rose-800 text-xs text-rose-200">
                  {lessonToggleError}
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

            {/* Final MCQ Exam & Verified Certificate Card */}
            {quizEnabledWithQuestions && courseQuiz && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold flex items-center gap-1.5">
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Course Final MCQ Assessment</span>
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                      Pass Quiz ({courseQuiz.passPercent}%+) &amp; Claim Official Certificate
                    </h2>
                  </div>
                  <div className="text-xs font-mono text-slate-600 tabular-nums">
                    {courseQuiz.questions.length} Questions · Pass Mark {courseQuiz.passPercent}%
                  </div>
                </div>

                {courseProgress?.quizPassed && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>
                          Exam Passed ({courseProgress.quizScorePercent}% Best Score)
                        </span>
                      </p>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        {courseProgress.certificateId
                          ? `Verified Certificate Issued: ${courseProgress.certificateId}`
                          : 'আপনি পরীক্ষায় উত্তীর্ণ হয়েছেন! এখনই আপনার অফিসিয়াল সার্টিফিকেট ক্লেইম করুন।'}
                      </p>
                    </div>

                    {courseProgress.certificateId ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1.5 bg-white border border-emerald-300 rounded font-mono text-xs font-bold text-emerald-900">
                          {courseProgress.certificateId}
                        </span>
                        {onOpenCertificates && (
                          <button
                            type="button"
                            onClick={onOpenCertificates}
                            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            View &amp; Print Certificate
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleClaimCertificate}
                        disabled={claimingCert}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                      >
                        {claimingCert ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Award className="w-3.5 h-3.5" />
                        )}
                        <span>Claim Verified Certificate</span>
                      </button>
                    )}
                  </div>
                )}

                {!isEnrolledInActive ? (
                  <p className="text-xs text-slate-600">
                    এই কোর্সে এনরোল করলে বা ফ্রি কোর্স আনলক করলে ফাইনাল MCQ পরীক্ষা দিয়ে সার্টিফিকেট নিতে পারবেন।
                  </p>
                ) : !user || !user.emailVerified ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-md p-4">
                    <span className="text-xs text-slate-700">
                      MCQ পরীক্ষায় অংশ নিতে ও সার্টিফিকেট পেতে আপনার Gmail দিয়ে সাইন ইন করুন।
                    </span>
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitQuiz} className="space-y-4">
                    {courseQuiz.questions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="border border-slate-200 rounded-md p-3.5 bg-slate-50/70 space-y-2"
                      >
                        <p className="text-xs sm:text-sm font-bold text-slate-900">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const selected = quizAnswers[q.id] === optIdx;
                            return (
                              <label
                                key={`${q.id}-opt-${optIdx}`}
                                className={`flex items-center gap-2 px-3 py-2 rounded border text-xs cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-blue-50 border-blue-600 text-blue-950 font-semibold'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`quiz-${q.id}`}
                                  checked={selected}
                                  onChange={() =>
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }))
                                  }
                                  className="accent-blue-700"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {quizError && (
                      <p className="text-xs font-medium text-rose-700">
                        {quizError}
                      </p>
                    )}

                    {quizFeedback && (
                      <div
                        className={`p-3 rounded-md border text-xs font-semibold ${
                          quizFeedback.passed
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        Result: {quizFeedback.correctCount}/{quizFeedback.totalCount} correct ({quizFeedback.scorePercent}%).{' '}
                        {quizFeedback.passed
                          ? 'Congratulations! You passed — click "Claim Verified Certificate" above.'
                          : `Minimum ${courseQuiz.passPercent}% needed to pass. Review the lessons and try again.`}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-500">
                        Attempts: {courseProgress?.quizAttempts ?? 0}
                      </span>
                      <button
                        type="submit"
                        disabled={submittingQuiz}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                      >
                        {submittingQuiz && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        <span>
                          {courseProgress?.quizPassed
                            ? 'Retake MCQ Quiz'
                            : 'Submit Quiz Answers'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Verified Student Reviews for this Course */}
            <ReviewsSection
              targetType="course"
              targetId={activeCourse.id}
              targetTitle={activeCourse.title}
              user={user}
              onSignIn={onSignIn}
            />
          </div>

          {/* Right: Course Curriculum & Progress Checklist */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex items-center justify-between">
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

              {isEnrolledInActive && lessons.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-slate-600 font-semibold">
                      Progress: {progressStats.completed}/{progressStats.total} Lessons
                    </span>
                    <span className="text-blue-700 font-bold">
                      {progressStats.percent}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${progressStats.percent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 max-h-[580px] overflow-y-auto">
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
                      Course Intro &amp; Overview
                    </span>
                    <span className="block text-[11px] font-mono text-emerald-700">
                      Free Demo
                    </span>
                  </div>
                </button>
              )}

              {lessons.map((lesson) => {
                const isSelected = !playingPromoOnly && activeLesson?.id === lesson.id;
                const isDone = completedSet.has(lesson.id);
                return (
                  <div
                    key={lesson.id}
                    className={`px-4 py-3 flex items-start gap-2.5 transition-colors ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    {isEnrolledInActive && user?.emailVerified ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleLessonDone(lesson)}
                        disabled={togglingLessonId === lesson.id}
                        title={isDone ? 'Mark as unwatched' : 'Mark lesson completed'}
                        aria-label={`Mark lesson ${lesson.orderIndex} completed`}
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isDone
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300 text-transparent hover:border-blue-600'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    ) : (
                      <Play
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          isSelected ? 'text-blue-700' : 'text-slate-500'
                        }`}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setPlayingPromoOnly(false);
                        setActiveLesson(lesson);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span
                        className={`block text-xs font-semibold ${
                          isDone ? 'text-emerald-900' : 'text-slate-900'
                        }`}
                      >
                        {lesson.orderIndex}. {lesson.title}
                      </span>
                      <span className="block text-[11px] font-mono text-slate-500 mt-0.5">
                        {lesson.duration}
                        {lesson.isFreePreview ? ' · Free Preview' : ''}
                        {isDone ? ' · Completed' : ''}
                      </span>
                    </button>
                  </div>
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
            Practical Training · HD Video Lessons &amp; Certificate Quiz
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Mobile Repair Online Video Courses
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            মাদারবোর্ড ডায়াগনোসিস, ডেড বুট, DC পাওয়ার সাপ্লাই, IC রিবলিং এবং
            স্কিম্যাটিক ট্রেসিংয়ের স্টেপ-বাই-স্টেপ ভিডিও প্রশিক্ষণ। ফ্রি বা পেইড কোর্স সম্পন্ন করে MCQ পরীক্ষায় পাস করলেই ভেরিফাইড সার্টিফিকেট!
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
              Manage Courses &amp; Quizzes
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B1F4D]" />
          <span className="text-xs font-mono">Loading courses...</span>
        </div>
      ) : catalogError ? (
        <div className="my-8 bg-rose-50 border border-rose-200 rounded-lg p-6 text-center text-sm text-rose-800 max-w-2xl mx-auto">
          {catalogError}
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
            const isFree = course.priceBdt <= 0;
            const enrolled = isFree || isAdmin || enrolledCourseIds.has(course.id);
            const prog = allProgressMap[course.id];
            const ratingSummary = computeRatingSummary(
              allReviews,
              'course',
              course.id
            );
            const discount =
              !isFree && course.regularPriceBdt > course.priceBdt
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
                    <div className="mt-2">
                      <RatingSummaryInline
                        avg={ratingSummary.avg}
                        count={ratingSummary.count}
                        darkBg
                      />
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {course.subtitle}
                    </p>

                    {prog && (prog.completedLessonIds.length > 0 || prog.quizPassed) && (
                      <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded text-[11px] font-mono text-emerald-800 flex items-center justify-between gap-2">
                        <span>
                          {prog.completedLessonIds.length} Lessons Done
                        </span>
                        {prog.quizPassed && (
                          <span className="font-bold">
                            Quiz {prog.quizScorePercent}% · Passed
                          </span>
                        )}
                      </div>
                    )}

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
                      {isFree ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-sm font-extrabold font-mono uppercase">
                          FREE
                        </span>
                      ) : (
                        <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                          ৳{course.priceBdt}
                        </span>
                      )}
                      {course.regularPriceBdt > course.priceBdt && (
                        <span className="text-sm font-mono text-slate-400 line-through tabular-nums">
                          ৳{course.regularPriceBdt}
                        </span>
                      )}
                    </div>
                    {isFree ? (
                      <span className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                        Free Full Course
                      </span>
                    ) : (
                      discount > 0 && (
                        <span className="text-xs font-mono font-semibold text-emerald-700 uppercase">
                          Save {discount}%
                        </span>
                      )
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveCourse(course)}
                      className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        isFree
                          ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          : 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <Play className={`w-3.5 h-3.5 ${isFree ? 'text-white' : 'text-blue-700'}`} />
                      <span>
                        {isFree
                          ? 'Watch Free Course'
                          : enrolled
                            ? 'Watch Lessons'
                            : 'Curriculum & Demo'}
                      </span>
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

