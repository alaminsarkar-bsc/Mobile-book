import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  MessageSquareReply,
  Pencil,
  Pin,
  Plus,
  Send,
  Star,
  Trash2,
  Video,
} from 'lucide-react';
import {
  deleteComboBundleAdmin,
  deleteNoticeAdmin,
  deleteReviewById,
  fetchAllComboBundlesAdmin,
  fetchAllNoticesAdmin,
  fetchAllReviewsAdmin,
  replyReviewAdmin,
  resolveBundleBookIds,
  saveComboBundleAdmin,
  saveNoticeAdmin,
} from '../../services/storeService';
import {
  BOOK_CATALOG,
  SCHEMA_LIMITS,
  type AnnouncementTone,
  type ComboBundleRecord,
  type CourseRecord,
  type NoticeRecord,
  type NoticeTargetView,
  type ReviewRecord,
  type ReviewTargetType,
  type SiteRemindersConfig,
} from '../../types/bookStore';
import { formatOfferCountdown, isNoticeExpired } from '../NoticeBoardModal';
import { AdminSearchBar, AdminSubjectHeader } from './AdminShared';
import { RemindersManagerView } from './RemindersManagerView';

// ==================== 1. COMBO BUNDLES MANAGER ====================

const BOOK_LABEL_MAP = new Map<string, string>(
  BOOK_CATALOG.map((b) => [b.id, `${b.code}: ${b.label}`])
);

export const ComboBundlesManagerView: React.FC<{
  courses: CourseRecord[];
  onError: (msg: string) => void;
}> = ({ courses, onError }) => {
  const [bundles, setBundles] = useState<ComboBundleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeLabel, setBadgeLabel] = useState('COMBO PACK');
  const [includedBookIds, setIncludedBookIds] = useState<string[]>([]);
  const [includedCourseIds, setIncludedCourseIds] = useState<string[]>([]);
  const [includedBonusNote, setIncludedBonusNote] = useState('');
  const [priceBdt, setPriceBdt] = useState('1490');
  const [regularPriceBdt, setRegularPriceBdt] = useState('3200');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBundles = async () => {
    setLoading(true);
    try {
      setBundles(await fetchAllComboBundlesAdmin());
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to load combo bundles.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBundles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setSubtitle('');
    setBadgeLabel('COMBO PACK');
    setIncludedBookIds([]);
    setIncludedCourseIds([]);
    setIncludedBonusNote('');
    setPriceBdt('1490');
    setRegularPriceBdt('3200');
    setIsPublished(true);
  };

  const handleToggleBook = (bookId: string) => {
    setIncludedBookIds((prev) =>
      prev.includes(bookId)
        ? prev.filter((id) => id !== bookId)
        : prev.length < SCHEMA_LIMITS.bundleBooksMax
        ? [...prev, bookId]
        : prev
    );
  };

  const handleToggleCourse = (courseId: string) => {
    setIncludedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : prev.length < SCHEMA_LIMITS.bundleCoursesMax
        ? [...prev, courseId]
        : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSaving(true);
    try {
      await saveComboBundleAdmin({
        id: editingId,
        title,
        subtitle,
        badgeLabel,
        includedBookIds,
        includedCourseIds,
        includedBonusNote,
        priceBdt: priceBdt.trim() === '' ? 0 : Number(priceBdt),
        regularPriceBdt:
          regularPriceBdt.trim() === '' ? 0 : Number(regularPriceBdt),
        isPublished,
      });
      resetForm();
      await loadBundles();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to save combo bundle.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (b: ComboBundleRecord) => {
    setEditingId(b.id);
    setTitle(b.title);
    setSubtitle(b.subtitle);
    setBadgeLabel(b.badgeLabel || 'COMBO PACK');
    setIncludedBookIds(resolveBundleBookIds(b));
    setIncludedCourseIds(b.includedCourseIds);
    setIncludedBonusNote(b.includedBonusNote);
    setPriceBdt(String(b.priceBdt));
    setRegularPriceBdt(String(b.regularPriceBdt));
    setIsPublished(b.isPublished);
  };

  const handleDelete = async (bundleId: string) => {
    onError('');
    setBusyId(bundleId);
    try {
      await deleteComboBundleAdmin(bundleId);
      await loadBundles();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to delete combo bundle.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Growth, Tools & Certificates"
        title="Combo Bundle Packs (Books + Video Courses)"
        description="PDF বই এবং এক বা একাধিক পেইড ভিডিও কোর্স একসাথে ডিসকাউন্ট দামে বিক্রি করুন। কাস্টমার ওয়ালেট দিয়ে বা অ্যাপ্রুভালে সাথে সাথেই সব অ্যাক্সেস পাবে।"
      />

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            {editingId ? 'Edit Combo Bundle Pack' : 'Create New Combo Bundle Pack'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bundle Pack Title *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.bundleTitle.min}
              maxLength={SCHEMA_LIMITS.bundleTitle.max}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Complete Master Hardware & Dead Boot Combo Pack"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Top Eyebrow Label
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.bundleBadge.max}
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              placeholder="e.g. BEST VALUE COMBO"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Short Summary / Subtitle *
            </label>
            <textarea
              rows={2}
              required
              minLength={SCHEMA_LIMITS.bundleSubtitle.min}
              maxLength={SCHEMA_LIMITS.bundleSubtitle.max}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="হার্ডওয়্যার + সফটওয়্যার ২টি বই এবং সাথে প্র্যাকটিক্যাল ডেড বুট ভিডিও কোর্স..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Included PDF Books (Select exact books for this combo)
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {includedBookIds.length === 0
                    ? '0 selected (Courses only)'
                    : `${includedBookIds.length} book${includedBookIds.length === 1 ? '' : 's'} selected`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BOOK_CATALOG.map((book) => {
                  const checked = includedBookIds.includes(book.id);
                  return (
                    <label
                      key={book.id}
                      className={`flex items-start gap-2 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-blue-50 border-blue-300 text-[#0B1F4D]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleBook(book.id)}
                        className="w-4 h-4 mt-0.5 accent-[#0B1F4D]"
                      />
                      <span className="leading-snug">
                        <strong className="font-mono text-[10px] uppercase block text-slate-500">
                          {book.code}
                        </strong>
                        <span className="font-medium">{book.label}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                ক্রেতা শুধু টিক দেওয়া বইগুলোর অ্যাক্সেসই পাবে — ভবিষ্যতে নতুন বই যোগ করলেও এই কম্বোতে অটোমেটিক আনলক হবে না।
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Extra Bonus Line (Optional)
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.bundleBonusNote.max}
              value={includedBonusNote}
              onChange={(e) => setIncludedBonusNote(e.target.value)}
              placeholder="e.g. + Free ISP Pinout Pack & WhatsApp Group"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Combo Price (৳ BDT) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={priceBdt}
              onChange={(e) =>
                setPriceBdt(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Regular Total Price (৳ · optional)
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={regularPriceBdt}
              onChange={(e) =>
                setRegularPriceBdt(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <span>Publish Combo on Storefront</span>
            </label>
          </div>
        </div>

        {/* Multi-select courses */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2.5">
          <label className="block text-xs font-semibold text-slate-800">
            Select Included Video Courses (Max {SCHEMA_LIMITS.bundleCoursesMax})
          </label>
          {courses.length === 0 ? (
            <p className="text-xs text-slate-500">
              No video courses found yet. Add courses in Video Courses tab first.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {courses.map((c) => {
                const checked = includedCourseIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex items-start gap-2 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-blue-50 border-blue-300 text-[#0B1F4D]'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleCourse(c.id)}
                      className="w-4 h-4 mt-0.5 accent-[#0B1F4D]"
                    />
                    <span className="font-medium leading-snug">
                      {c.title} (৳{c.priceBdt})
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{editingId ? 'Update Combo Pack' : 'Save Combo Pack'}</span>
          </button>
        </div>
      </form>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Loading combo bundles...
        </div>
      ) : bundles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">
            No combo bundles created yet
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bundles.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-blue-700 font-bold uppercase">
                    {b.badgeLabel || 'COMBO PACK'}
                  </span>
                  <span
                    className={
                      b.isPublished
                        ? 'text-emerald-700 font-semibold'
                        : 'text-slate-400'
                    }
                  >
                    {b.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <h4 className="text-base font-bold text-slate-900">{b.title}</h4>
                <p className="text-xs text-slate-600">{b.subtitle}</p>
                <div className="text-xs text-slate-700 space-y-1 pt-1">
                  {resolveBundleBookIds(b).map((bid) => (
                    <p key={`${b.id}_${bid}`} className="flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#0B1F4D] shrink-0" />
                      <span>{BOOK_LABEL_MAP.get(bid) || bid}</span>
                    </p>
                  ))}
                  <p className="flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-blue-700" />
                    <span>
                      {b.includedCourseIds.length} Video Course
                      {b.includedCourseIds.length === 1 ? '' : 's'} Included
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                    ৳{b.priceBdt.toLocaleString()}
                  </span>
                  {b.regularPriceBdt > b.priceBdt && (
                    <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                      ৳{b.regularPriceBdt.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(b)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => void handleDelete(b.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== 2. SMART NOTICE BOARD & LIVE OFFERS MANAGER ====================

function toDateTimeLocalString(ms: number): string {
  if (!ms || ms <= 0) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export const NoticesManagerView: React.FC<{
  onError: (msg: string) => void;
  onNoticesChanged?: () => void;
  remindersConfig?: Omit<SiteRemindersConfig, 'updatedAt'>;
  onRemindersSaved?: (next: Omit<SiteRemindersConfig, 'updatedAt'>) => void;
}> = ({ onError, onNoticesChanged, remindersConfig, onRemindersSaved }) => {
  const [subTab, setSubTab] = useState<'notices' | 'reminders'>('notices');
  const [notices, setNotices] = useState<NoticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [tone, setTone] = useState<AnnouncementTone>('info');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaView, setCtaView] = useState<NoticeTargetView>('');
  const [offerEndsLocal, setOfferEndsLocal] = useState('');
  const [isPinned, setIsPinned] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadNotices = async () => {
    setLoading(true);
    try {
      setNotices(await fetchAllNoticesAdmin());
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load notices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setMessage('');
    setTone('info');
    setCtaLabel('');
    setCtaView('');
    setOfferEndsLocal('');
    setIsPinned(true);
    setIsPublished(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSaving(true);
    try {
      const offerEndsAtMs = offerEndsLocal
        ? new Date(offerEndsLocal).getTime() || 0
        : 0;
      await saveNoticeAdmin({
        id: editingId,
        title,
        message,
        tone,
        ctaLabel,
        ctaView,
        offerEndsAtMs,
        isPinned,
        isPublished,
      });
      resetForm();
      await loadNotices();
      onNoticesChanged?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save notice.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (n: NoticeRecord) => {
    setEditingId(n.id);
    setTitle(n.title);
    setMessage(n.message);
    setTone(n.tone);
    setCtaLabel(n.ctaLabel);
    setCtaView(n.ctaView);
    setOfferEndsLocal(toDateTimeLocalString(n.offerEndsAtMs));
    setIsPinned(n.isPinned);
    setIsPublished(n.isPublished);
  };

  const handleDelete = async (id: string) => {
    onError('');
    setBusyId(id);
    try {
      await deleteNoticeAdmin(id);
      await loadNotices();
      onNoticesChanged?.();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete notice.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Growth, Tools & Certificates"
        title="Notice Board, Offers & Daily Reminders"
        description="ব্যাচ আপডেট, ফ্ল্যাশ অফার কাউন্টডাউন টাইমার এবং Duolingo-স্টাইল অটোমেটেড দৈনিক রিমাইন্ডার নোটিফিকেশন নিয়ন্ত্রণ করুন।"
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('notices')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            subTab === 'notices'
              ? 'bg-[#0B1F4D] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Notice Board &amp; Offers
        </button>
        <button
          type="button"
          onClick={() => setSubTab('reminders')}
          className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            subTab === 'reminders'
              ? 'bg-[#0B1F4D] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Daily Reminders (Auto)
        </button>
      </div>

      {subTab === 'reminders' ? (
        <RemindersManagerView
          config={remindersConfig}
          onSaved={onRemindersSaved}
          onError={onError}
        />
      ) : (
        <>
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            {editingId ? 'Edit Notice Alert' : 'Publish New Notice / Live Offer'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notice Title *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.noticeTitle.min}
              maxLength={SCHEMA_LIMITS.noticeTitle.max}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. ঈদ মেগা অফার! কম্বো বান্ডেল ও কোর্সে বিশেষ ছাড়"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banner Color Tone
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as AnnouncementTone)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="info">Navy Blue (Standard)</option>
              <option value="emerald">Emerald Green (Promo Offer)</option>
              <option value="amber">Amber Gold (Urgent Alert)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Notice Message Details *
            </label>
            <textarea
              rows={3}
              required
              minLength={SCHEMA_LIMITS.noticeMessage.min}
              maxLength={SCHEMA_LIMITS.noticeMessage.max}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="বিস্তারিত নোটিশ লিখুন (ব্যাচের তারিখ, কুপন কোড বা ডিসকাউন্ট তথ্য)..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Live Countdown Ends At (Optional)
            </label>
            <input
              type="datetime-local"
              value={offerEndsLocal}
              onChange={(e) => setOfferEndsLocal(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Action Button Text (Optional)
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.noticeCtaLabel.max}
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="e.g. View Courses"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Action Button Destination
            </label>
            <select
              value={ctaView}
              onChange={(e) => setCtaView(e.target.value as NoticeTargetView)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="">No Link Button</option>
              <option value="storefront">Books &amp; Combo Bundles</option>
              <option value="courses">Video Courses</option>
              <option value="shop">Software &amp; Tools Shop</option>
              <option value="training">1-Month Live Training</option>
              <option value="remote">Remote Service</option>
              <option value="tools">Drivers &amp; Pinouts Hub</option>
              <option value="certificates">Certificate Portal</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <span>Pin to Top Announcement Ribbon</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 accent-[#0B1F4D]"
              />
              <span>Published</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <BellRing className="w-4 h-4" />
            )}
            <span>{editingId ? 'Update Notice' : 'Publish Notice'}</span>
          </button>
        </div>
      </form>

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Loading notices...
        </div>
      ) : notices.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
          No notices published yet.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg overflow-hidden">
          {notices.map((n) => {
            const nowMs = Date.now();
            const countdown = formatOfferCountdown(n.offerEndsAtMs, nowMs);
            const expired = isNoticeExpired(n, nowMs);
            return (
              <div
                key={n.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    {n.isPinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 border border-blue-200 text-blue-800 rounded font-bold uppercase">
                        <Pin className="w-3 h-3" />
                        Pinned
                      </span>
                    )}
                    <span
                      className={
                        expired
                          ? 'text-rose-700 font-bold uppercase'
                          : n.isPublished
                          ? 'text-emerald-700 font-bold uppercase'
                          : 'text-slate-400 uppercase'
                      }
                    >
                      {expired
                        ? 'Expired (Hidden)'
                        : n.isPublished
                        ? 'Published'
                        : 'Draft'}
                    </span>
                    <span className="text-slate-400 uppercase">· {n.tone}</span>
                    {countdown && (
                      <span className="inline-flex items-center gap-1 text-amber-800 font-bold">
                        <Clock className="w-3 h-3" />
                        {countdown} left
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(n)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === n.id}
                    onClick={() => void handleDelete(n.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
};

// ==================== 3. STUDENT REVIEWS MODERATION ====================

export const ReviewsModerationView: React.FC<{
  onError: (msg: string) => void;
}> = ({ onError }) => {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | ReviewTargetType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const list = await fetchAllReviewsAdmin();
      setReviews(list);
      const drafts: Record<string, string> = {};
      for (const r of list) {
        drafts[r.id] = r.adminReply || '';
      }
      setReplyDrafts(drafts);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filterType !== 'all' && r.targetType !== filterType) return false;
      if (!q) return true;
      return (
        r.reviewerName.toLowerCase().includes(q) ||
        r.targetTitle.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q)
      );
    });
  }, [reviews, filterType, searchQuery]);

  const handleSaveReply = async (r: ReviewRecord, nextPublished = r.isPublished) => {
    onError('');
    setBusyId(r.id);
    try {
      await replyReviewAdmin({
        reviewId: r.id,
        adminReply: replyDrafts[r.id] ?? '',
        isPublished: nextPublished,
      });
      await loadReviews();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update review.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reviewId: string) => {
    onError('');
    setBusyId(reviewId);
    try {
      await deleteReviewById(reviewId);
      await loadReviews();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to delete review.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <AdminSubjectHeader
        subjectGroup="Growth, Tools & Certificates"
        title="Verified Student Reviews & 5-Star Moderation"
        description="বই, ভিডিও কোর্স, শপ প্রোডাক্ট ও কম্বো বান্ডেলে শিক্ষার্থীদের ৫-স্টার রিভিউ দেখুন, উত্তর লিখুন অথবা প্রয়োজন হলে হাইড/ডিলিট করুন।"
      />

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search reviews by student name, book/course title, or comment..."
        totalCount={reviews.length}
        filteredCount={filteredReviews.length}
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'book', 'course', 'product', 'bundle'] as const).map(
              (tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setFilterType(tp)}
                  className={`px-2.5 py-1.5 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                    filterType === tp
                      ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tp}
                </button>
              )
            )}
          </div>
        }
      />

      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Loading student reviews...
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
          No student reviews found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReviews.map((r) => {
            const busy = busyId === r.id;
            return (
              <div
                key={r.id}
                className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span className="uppercase font-bold text-blue-700">
                        {r.targetType}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-900">
                        {r.targetTitle}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span
                        className={
                          r.isPublished
                            ? 'text-emerald-700 font-bold'
                            : 'text-rose-700 font-bold'
                        }
                      >
                        {r.isPublished ? 'Published' : 'Hidden'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <Star
                            key={st}
                            className={`w-3.5 h-3.5 ${
                              st <= r.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-slate-900">
                        {r.reviewerName}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">
                      {r.comment ? (
                        r.comment
                      ) : (
                        <span className="italic text-slate-400">
                          Star rating only (no written comment)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSaveReply(r, !r.isPublished)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                    >
                      {r.isPublished ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Publish</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(r.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                  <div className="relative flex-1 min-w-0">
                    <MessageSquareReply className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.reviewAdminReply.max}
                      value={replyDrafts[r.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [r.id]: e.target.value,
                        }))
                      }
                      placeholder="Write official academy reply (MD Al Amin Sarkar)..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSaveReply(r, r.isPublished)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Save Reply</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
