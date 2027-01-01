import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  compressBookCmsImageToDataUrl,
  deleteBookChapterAdmin,
  deleteCustomBookAdmin,
  fetchAllBookChaptersAdmin,
  fetchAllCustomBooksAdmin,
  saveBookChapterAdmin,
  saveCustomBookAdmin,
} from '../../services/bookCmsService';
import {
  BOOK_CMS_LIMITS,
  BUILT_IN_BOOK_TARGETS,
  createEmptySection,
  slugifyBookId,
  type BookChapterRecord,
  type BookChapterSection,
  type CustomBookRecord,
} from '../../types/bookCms';
import { BOOK_ITEM_ID } from '../../types/bookStore';
import { CustomChapterReaderModal } from '../CustomChapterReaderModal';

interface BookChapterEditorPanelProps {
  onError: (msg: string) => void;
  onContentChanged?: () => void;
}

type EditorSubTab = 'chapters' | 'books';

export const BookChapterEditorPanel: React.FC<BookChapterEditorPanelProps> = ({
  onError,
  onContentChanged,
}) => {
  const [subTab, setSubTab] = useState<EditorSubTab>('chapters');
  const [loading, setLoading] = useState(true);
  const [customBooks, setCustomBooks] = useState<CustomBookRecord[]>([]);
  const [chapters, setChapters] = useState<BookChapterRecord[]>([]);
  const [selectedBookFilter, setSelectedBookFilter] = useState<string>(BOOK_ITEM_ID);
  const [successMsg, setSuccessMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewChapter, setPreviewChapter] = useState<BookChapterRecord | null>(null);

  // Chapter Form state
  const [editingChapterId, setEditingChapterId] = useState<string | undefined>(undefined);
  const [editingChapterCreatedAt, setEditingChapterCreatedAt] =
    useState<BookChapterRecord['createdAt']>(undefined);
  const [chBookId, setChBookId] = useState<string>(BOOK_ITEM_ID);
  const [chParentNumber, setChParentNumber] = useState('');
  const [chNumber, setChNumber] = useState('02.2');
  const [chCategory, setChCategory] = useState('Foundation');
  const [chTitleBn, setChTitleBn] = useState('');
  const [chTitleEn, setChTitleEn] = useState('');
  const [chSummary, setChSummary] = useState('');
  const [chIntroNote, setChIntroNote] = useState('');
  const [chIsFree, setChIsFree] = useState(true);
  const [chIsNew, setChIsNew] = useState(true);
  const [chIsPublished, setChIsPublished] = useState(true);
  const [chOrder, setChOrder] = useState('10');
  const [chSections, setChSections] = useState<BookChapterSection[]>([
    createEmptySection(1),
  ]);
  const [savingChapter, setSavingChapter] = useState(false);
  const [uploadingSectionImgIdx, setUploadingSectionImgIdx] = useState<number | null>(null);

  // Custom Book Form state
  const [editingBookSlug, setEditingBookSlug] = useState<string | undefined>(undefined);
  const [editingBookCreatedAt, setEditingBookCreatedAt] =
    useState<CustomBookRecord['createdAt']>(undefined);
  const [bkSlugInput, setBkSlugInput] = useState('');
  const [bkTitleBn, setBkTitleBn] = useState('');
  const [bkTitleEn, setBkTitleEn] = useState('');
  const [bkSubtitle, setBkSubtitle] = useState('');
  const [bkDescription, setBkDescription] = useState('');
  const [bkCategoryLabel, setBkCategoryLabel] = useState('Hardware Guide');
  const [bkBadgeText, setBkBadgeText] = useState('NEW');
  const [bkCoverUrl, setBkCoverUrl] = useState('');
  const [bkPdfUrl, setBkPdfUrl] = useState('');
  const [bkPrice, setBkPrice] = useState('499');
  const [bkRegularPrice, setBkRegularPrice] = useState('950');
  const [bkIsFree, setBkIsFree] = useState(false);
  const [bkHasNewUpdate, setBkHasNewUpdate] = useState(true);
  const [bkOrder, setBkOrder] = useState('1');
  const [bkIsPublished, setBkIsPublished] = useState(true);
  const [savingBook, setSavingBook] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bks, chs] = await Promise.all([
        fetchAllCustomBooksAdmin(),
        fetchAllBookChaptersAdmin(),
      ]);
      setCustomBooks(bks);
      setChapters(chs);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load Book CMS data.');
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const showToast = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4500);
  };

  const allBookOptions = useMemo(
    () => [
      ...BUILT_IN_BOOK_TARGETS.map((b) => ({
        id: b.id,
        label: b.label,
        shortLabel: b.shortLabel,
        accentHex: b.accentHex,
        isBuiltIn: true,
      })),
      ...customBooks.map((b) => ({
        id: b.slug,
        label: `Custom: ${b.titleBn}`,
        shortLabel: b.titleBn,
        accentHex: '#0F172A',
        isBuiltIn: false,
      })),
    ],
    [customBooks]
  );

  const visibleChapters = useMemo(() => {
    if (selectedBookFilter === 'ALL') return chapters;
    return chapters.filter((c) => c.bookId === selectedBookFilter);
  }, [chapters, selectedBookFilter]);

  const resetChapterForm = (targetBookId?: string) => {
    setEditingChapterId(undefined);
    setEditingChapterCreatedAt(undefined);
    setChBookId(targetBookId ?? (selectedBookFilter === 'ALL' ? BOOK_ITEM_ID : selectedBookFilter));
    setChParentNumber('');
    setChNumber('');
    setChCategory('Foundation');
    setChTitleBn('');
    setChTitleEn('');
    setChSummary('');
    setChIntroNote('');
    setChIsFree(true);
    setChIsNew(true);
    setChIsPublished(true);
    setChOrder(String(chapters.length + 1));
    setChSections([createEmptySection(1)]);
  };

  const handleEditChapter = (ch: BookChapterRecord) => {
    setSubTab('chapters');
    setEditingChapterId(ch.id);
    setEditingChapterCreatedAt(ch.createdAt);
    setChBookId(ch.bookId);
    setChParentNumber(ch.parentChapterNumber);
    setChNumber(ch.chapterNumber);
    setChCategory(ch.category || 'Foundation');
    setChTitleBn(ch.titleBn);
    setChTitleEn(ch.titleEn);
    setChSummary(ch.summary);
    setChIntroNote(ch.introNote);
    setChIsFree(ch.isFree);
    setChIsNew(ch.isNew);
    setChIsPublished(ch.isPublished);
    setChOrder(String(ch.order));
    setChSections(
      ch.sections.length > 0
        ? ch.sections.map((s) => ({ ...s, bullets: [...s.bullets] }))
        : [createEmptySection(1)]
    );
  };

  const updateSectionField = <K extends keyof BookChapterSection>(
    index: number,
    field: K,
    value: BookChapterSection[K]
  ) => {
    setChSections((prev) =>
      prev.map((sec, i) => (i === index ? { ...sec, [field]: value } : sec))
    );
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= chSections.length) return;
    setChSections((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleSectionPhotoUpload = async (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSectionImgIdx(index);
    onError('');
    try {
      const dataUrl = await compressBookCmsImageToDataUrl(file, 'section');
      updateSectionField(index, 'imageUrl', dataUrl);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'ছবি আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setUploadingSectionImgIdx(null);
      e.target.value = '';
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSavingChapter(true);
    try {
      const cleanedSections = chSections.filter(
        (s) => s.heading.trim() || s.body.trim() || s.imageUrl.trim()
      );
      await saveBookChapterAdmin({
        id: editingChapterId,
        bookId: chBookId,
        parentChapterNumber: chParentNumber,
        chapterNumber: chNumber,
        category: chCategory,
        titleBn: chTitleBn,
        titleEn: chTitleEn,
        summary: chSummary,
        introNote: chIntroNote,
        isFree: chIsFree,
        isNew: chIsNew,
        isPublished: chIsPublished,
        order: Number(chOrder) || 0,
        sections: cleanedSections,
        existingCreatedAt: editingChapterCreatedAt,
      });
      await loadAll();
      onContentChanged?.();
      showToast(
        editingChapterId
          ? `অধ্যায় "${chNumber}" সফলভাবে আপডেট হয়েছে!`
          : `নতুন অধ্যায় "${chNumber}" পাবলিশ হয়েছে!`
      );
      resetChapterForm(chBookId);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'অধ্যায় সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setSavingChapter(false);
    }
  };

  const handleDeleteChapter = async (chapterId: string) => {
    onError('');
    try {
      await deleteBookChapterAdmin(chapterId);
      setConfirmDeleteId(null);
      await loadAll();
      onContentChanged?.();
      showToast('অধ্যায়টি মুছে ফেলা হয়েছে।');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'অধ্যায় মুছতে সমস্যা হয়েছে।');
    }
  };

  const openLivePreviewFromDraft = () => {
    const bookMeta = allBookOptions.find((b) => b.id === chBookId);
    setPreviewChapter({
      id: editingChapterId || 'preview-draft',
      bookId: chBookId,
      parentChapterNumber: chParentNumber,
      chapterNumber: chNumber || 'NEW',
      category: chCategory,
      titleBn: chTitleBn || 'অধ্যায়ের প্রিভিউ',
      titleEn: chTitleEn,
      summary: chSummary,
      introNote: chIntroNote,
      isFree: true, // Always preview unlocked for admin
      isNew: chIsNew,
      isPublished: chIsPublished,
      order: Number(chOrder) || 0,
      sections: chSections.filter((s) => s.heading.trim() || s.body.trim() || s.imageUrl),
    });
    void bookMeta;
  };

  // ==================== CUSTOM BOOK FORM ====================
  const resetBookForm = () => {
    setEditingBookSlug(undefined);
    setEditingBookCreatedAt(undefined);
    setBkSlugInput('');
    setBkTitleBn('');
    setBkTitleEn('');
    setBkSubtitle('');
    setBkDescription('');
    setBkCategoryLabel('Hardware Guide');
    setBkBadgeText('NEW');
    setBkCoverUrl('');
    setBkPdfUrl('');
    setBkPrice('499');
    setBkRegularPrice('950');
    setBkIsFree(false);
    setBkHasNewUpdate(true);
    setBkOrder(String(customBooks.length + 1));
    setBkIsPublished(true);
  };

  const handleEditBook = (bk: CustomBookRecord) => {
    setSubTab('books');
    setEditingBookSlug(bk.slug);
    setEditingBookCreatedAt(bk.createdAt);
    setBkSlugInput(bk.slug);
    setBkTitleBn(bk.titleBn);
    setBkTitleEn(bk.titleEn);
    setBkSubtitle(bk.subtitle);
    setBkDescription(bk.description);
    setBkCategoryLabel(bk.categoryLabel);
    setBkBadgeText(bk.badgeText);
    setBkCoverUrl(bk.coverImageUrl);
    setBkPdfUrl(bk.pdfUrl);
    setBkPrice(String(bk.priceBdt));
    setBkRegularPrice(String(bk.regularPriceBdt));
    setBkIsFree(bk.isFree);
    setBkHasNewUpdate(bk.hasNewUpdate);
    setBkOrder(String(bk.order));
    setBkIsPublished(bk.isPublished);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    onError('');
    try {
      const dataUrl = await compressBookCmsImageToDataUrl(file, 'cover');
      setBkCoverUrl(dataUrl);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'কভার ছবি আপলোড ব্যর্থ হয়েছে।');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSavingBook(true);
    try {
      const savedSlug = await saveCustomBookAdmin({
        existingSlug: editingBookSlug,
        slugInput: bkSlugInput || slugifyBookId(bkTitleEn || bkTitleBn),
        titleBn: bkTitleBn,
        titleEn: bkTitleEn,
        subtitle: bkSubtitle,
        description: bkDescription,
        categoryLabel: bkCategoryLabel,
        badgeText: bkBadgeText,
        coverImageUrl: bkCoverUrl,
        pdfUrl: bkPdfUrl,
        priceBdt: Number(bkPrice) || 0,
        regularPriceBdt: Number(bkRegularPrice) || 0,
        isFree: bkIsFree,
        hasNewUpdate: bkHasNewUpdate,
        order: Number(bkOrder) || 0,
        isPublished: bkIsPublished,
        existingCreatedAt: editingBookCreatedAt,
      });
      await loadAll();
      onContentChanged?.();
      showToast(
        editingBookSlug
          ? `বই "${bkTitleBn}" আপডেট হয়েছে!`
          : `নতুন বই "${bkTitleBn}" পাবলিশ হয়েছে! (ID: ${savedSlug})`
      );
      resetBookForm();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'বই সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (slug: string) => {
    onError('');
    try {
      await deleteCustomBookAdmin(slug);
      setConfirmDeleteId(null);
      await loadAll();
      onContentChanged?.();
      showToast('বইটি মুছে ফেলা হয়েছে।');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'বই মুছতে সমস্যা হয়েছে।');
    }
  };

  const getBookShortLabel = (bookId: string) =>
    allBookOptions.find((b) => b.id === bookId)?.shortLabel || bookId;

  const getBookAccent = (bookId: string) =>
    allBookOptions.find((b) => b.id === bookId)?.accentHex || '#0B1F4D';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-bold">
            Automated Book &amp; Chapter CMS
          </p>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            বই ও অধ্যায় এডিটর (নিজেই লিখুন ও পাবলিশ করুন)
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            বিদ্যমান ৩টি বইয়ে ছবিসহ নতুন অধ্যায়/শাখা যোগ করুন (স্বয়ংক্রিয় <strong>NEW</strong> ব্যাজ সহ), অথবা সম্পূর্ণ নতুন বই তৈরি করে সরাসরি ওয়েবসাইটে পাবলিশ করুন।
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="min-h-[38px] px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* Info Notice on Storage */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-xl px-4 py-3 text-xs text-blue-950 leading-relaxed">
        <strong>গুরুত্বপূর্ণ তথ্য:</strong> পুরোনো Hardware ও Software বইয়ের মূল পাতাগুলো স্থায়ী PDF ফাইল হিসেবে অ্যাপে যুক্ত এবং iPhone বইটি JSON টেক্সট ফাইল হিসেবে আছে। সেগুলো অক্ষত রেখেই এখানে যোগ করা প্রতিটি নতুন অধ্যায়, শাখা ও ছবি সরাসরি ডাটাবেজে সেভ হয়ে সিলেবাস ও রিডারে সঙ্গে সঙ্গে দেখায়।
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-4 py-3 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('chapters')}
          className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
            subTab === 'chapters'
              ? 'bg-[#0B1F4D] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>অধ্যায় ও শাখা এডিটর ({chapters.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('books')}
          className={`min-h-[40px] px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
            subTab === 'books'
              ? 'bg-[#0B1F4D] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>নতুন বই পাবলিশ ({customBooks.length})</span>
        </button>
      </div>

      {/* ==================== CHAPTERS TAB ==================== */}
      {subTab === 'chapters' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Form */}
          <form
            onSubmit={handleSaveChapter}
            className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {editingChapterId ? 'অধ্যায় এডিট করুন' : 'নতুন অধ্যায় / শাখা যোগ করুন'}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openLivePreviewFromDraft}
                  className="min-h-[34px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>প্রিভিউ</span>
                </button>
                {editingChapterId && (
                  <button
                    type="button"
                    onClick={() => resetChapterForm()}
                    className="min-h-[34px] px-3 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    নতুন করুন
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  কোন বইয়ে যোগ করবেন *
                </label>
                <select
                  value={chBookId}
                  onChange={(e) => setChBookId(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                >
                  {allBookOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    অধ্যায় নম্বর *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BOOK_CMS_LIMITS.chapterNumber.max}
                    value={chNumber}
                    onChange={(e) => setChNumber(e.target.value)}
                    placeholder="যেমন: 02.2 / 19"
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    কোন অধ্যায়ের শাখা?
                  </label>
                  <input
                    type="text"
                    maxLength={BOOK_CMS_LIMITS.parentChapterNumber.max}
                    value={chParentNumber}
                    onChange={(e) => setChParentNumber(e.target.value)}
                    placeholder="যেমন: 02 (ঐচ্ছিক)"
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বাংলা শিরোনাম *
                </label>
                <input
                  type="text"
                  required
                  minLength={BOOK_CMS_LIMITS.titleBn.min}
                  maxLength={BOOK_CMS_LIMITS.titleBn.max}
                  value={chTitleBn}
                  onChange={(e) => setChTitleBn(e.target.value)}
                  placeholder="যেমন: চার্জিং আইসি ও OVP প্রোটেকশন গাইড"
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ইংরেজি সাবটাইটেল (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  maxLength={BOOK_CMS_LIMITS.titleEn.max}
                  value={chTitleEn}
                  onChange={(e) => setChTitleEn(e.target.value)}
                  placeholder="Charging IC & OVP Guide"
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="col-span-2 sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ক্যাটাগরি
                </label>
                <input
                  type="text"
                  maxLength={BOOK_CMS_LIMITS.chapterCategory.max}
                  value={chCategory}
                  onChange={(e) => setChCategory(e.target.value)}
                  placeholder="Foundation / SMD / Power"
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ক্রম (Order)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={chOrder}
                  onChange={(e) => setChOrder(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সংক্ষিপ্ত সারসংক্ষেপ (সিলেবাস কার্ডে দেখাবে)
              </label>
              <textarea
                rows={2}
                maxLength={BOOK_CMS_LIMITS.summary.max}
                value={chSummary}
                onChange={(e) => setChSummary(e.target.value)}
                placeholder="এই অধ্যায়ে কী কী শেখানো হয়েছে তা ১–২ লাইনে লিখুন..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ভূমিকা / পড়ার শুরুতে নোট (ঐচ্ছিক)
              </label>
              <textarea
                rows={2}
                maxLength={BOOK_CMS_LIMITS.introNote.max}
                value={chIntroNote}
                onChange={(e) => setChIntroNote(e.target.value)}
                placeholder="অধ্যায়টি খোলার পর উপরে যে পরিচিতি বক্স দেখাবে..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-emerald-800">
                <input
                  type="checkbox"
                  checked={chIsNew}
                  onChange={(e) => setChIsNew(e.target.checked)}
                />
                <span>NEW ব্যাজ দেখান</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-blue-800">
                <input
                  type="checkbox"
                  checked={chIsFree}
                  onChange={(e) => setChIsFree(e.target.checked)}
                />
                <span>সবাই ফ্রিতে পড়বে</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={chIsPublished}
                  onChange={(e) => setChIsPublished(e.target.checked)}
                />
                <span>পাবলিশ করুন</span>
              </label>
            </div>

            {/* Structured Section Cards */}
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    ভেতরের সেকশন / কম্পোনেন্ট কার্ড ({chSections.length}/{BOOK_CMS_LIMITS.maxSections})
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    প্রতিটি কার্ডে ছবি, সহজ ব্যাখ্যা, প্রকারভেদ, মিটার টেস্ট ও সতর্কতা যোগ করা যাবে।
                  </p>
                </div>
                <button
                  type="button"
                  disabled={chSections.length >= BOOK_CMS_LIMITS.maxSections}
                  onClick={() =>
                    setChSections((prev) => [...prev, createEmptySection(prev.length + 1)])
                  }
                  className="min-h-[34px] px-3 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>সেকশন যোগ</span>
                </button>
              </div>

              {chSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#0B1F4D]">
                      সেকশন #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        title="উপরে নিন"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === chSections.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        className="p-1.5 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        title="নিচে নিন"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {chSections.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setChSections((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-100 cursor-pointer"
                          title="মুছুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        maxLength={BOOK_CMS_LIMITS.sectionHeading.max}
                        value={sec.heading}
                        onChange={(e) => updateSectionField(idx, 'heading', e.target.value)}
                        placeholder="শিরোনাম (যেমন: OVP IC / রেজিস্টর)"
                        className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                      />
                    </div>
                    <input
                      type="text"
                      maxLength={BOOK_CMS_LIMITS.sectionSymbol.max}
                      value={sec.symbol}
                      onChange={(e) => updateSectionField(idx, 'symbol', e.target.value)}
                      placeholder="প্রতীক (যেমন: R, C, U)"
                      className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white font-mono text-slate-900"
                    />
                  </div>

                  {/* Image upload + URL */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 bg-white border border-slate-200 rounded-lg p-2.5">
                    {sec.imageUrl ? (
                      <img
                        src={sec.imageUrl}
                        alt={sec.heading || 'Section preview'}
                        className="w-14 h-14 rounded border border-slate-200 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="w-5 h-5" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="min-h-[30px] px-2.5 rounded bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#0B1F4D] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                          {uploadingSectionImgIdx === idx ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <ImagePlus className="w-3 h-3" />
                          )}
                          <span>ছবি আপলোড (অটো ছোট হবে)</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleSectionPhotoUpload(idx, e)}
                          />
                        </label>
                        {sec.imageUrl && (
                          <button
                            type="button"
                            onClick={() => updateSectionField(idx, 'imageUrl', '')}
                            className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                          >
                            ছবি সরান
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={sec.imageUrl.startsWith('data:') ? '' : sec.imageUrl}
                        onChange={(e) => updateSectionField(idx, 'imageUrl', e.target.value)}
                        placeholder="অথবা ছবির HTTPS লিংক পেস্ট করুন..."
                        className="w-full h-8 px-2.5 text-[11px] border border-slate-200 rounded bg-slate-50 text-slate-800"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    maxLength={BOOK_CMS_LIMITS.sectionAppearance.max}
                    value={sec.appearance}
                    onChange={(e) => updateSectionField(idx, 'appearance', e.target.value)}
                    placeholder="চেনার উপায় (ঐচ্ছিক, যেমন: কালো ৪-পিন চিপ)"
                    className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  />

                  <textarea
                    rows={2}
                    maxLength={BOOK_CMS_LIMITS.sectionBody.max}
                    value={sec.body}
                    onChange={(e) => updateSectionField(idx, 'body', e.target.value)}
                    placeholder="সহজ বাংলায় কাজ / মূল ব্যাখ্যা..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  />

                  <textarea
                    rows={2}
                    value={sec.bullets.join('\n')}
                    onChange={(e) =>
                      updateSectionField(
                        idx,
                        'bullets',
                        e.target.value.split('\n').slice(0, BOOK_CMS_LIMITS.maxBullets)
                      )
                    }
                    placeholder="প্রকারভেদ / পয়েন্ট তালিকা (প্রতি লাইনে একটি করে লিখুন)..."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <textarea
                      rows={2}
                      maxLength={BOOK_CMS_LIMITS.meterTest.max}
                      value={sec.meterTest}
                      onChange={(e) => updateSectionField(idx, 'meterTest', e.target.value)}
                      placeholder="মাল্টিমিটারে টেস্টের নিয়ম..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                    />
                    <textarea
                      rows={2}
                      maxLength={BOOK_CMS_LIMITS.faultSymptoms.max}
                      value={sec.faultSymptoms}
                      onChange={(e) => updateSectionField(idx, 'faultSymptoms', e.target.value)}
                      placeholder="নষ্ট হলে লক্ষণ..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900"
                    />
                  </div>

                  <input
                    type="text"
                    maxLength={BOOK_CMS_LIMITS.warning.max}
                    value={sec.warning}
                    onChange={(e) => updateSectionField(idx, 'warning', e.target.value)}
                    placeholder="সতর্কতা / বিশেষ টিপস (ঐচ্ছিক)"
                    className="w-full h-9 px-3 text-xs border border-amber-200 rounded-lg bg-amber-50/50 text-slate-900"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={savingChapter}
              className="w-full min-h-[44px] rounded-xl bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {savingChapter && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {editingChapterId ? 'পরিবর্তন সেভ করুন' : 'অধ্যায় পাবলিশ করুন'}
              </span>
            </button>
          </form>

          {/* Existing Chapters List */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col gap-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                সেভ করা অধ্যায়সমূহ ({visibleChapters.length})
              </h3>
              <select
                value={selectedBookFilter}
                onChange={(e) => setSelectedBookFilter(e.target.value)}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-lg bg-slate-50 text-slate-800"
              >
                <option value="ALL">সব বইয়ের অধ্যায় দেখুন</option>
                {allBookOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                লোড হচ্ছে...
              </div>
            ) : visibleChapters.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                এই বইয়ে এখনো কোনো কাস্টম অধ্যায় যোগ করা হয়নি। বাম পাশের ফর্ম থেকে যোগ করুন!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
                {visibleChapters.map((ch) => (
                  <div
                    key={ch.id}
                    className="border border-slate-200 rounded-lg p-3 space-y-2 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                            {getBookShortLabel(ch.bookId)} · CH {ch.chapterNumber}
                          </span>
                          {ch.parentChapterNumber && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                              শাখা → CH {ch.parentChapterNumber}
                            </span>
                          )}
                          {ch.isNew && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                              <Sparkles className="w-2.5 h-2.5" />
                              NEW
                            </span>
                          )}
                          {!ch.isPublished && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              DRAFT
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1">
                          {ch.titleBn}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ch.sections.length}টি সেকশন · {ch.isFree ? 'ফ্রি' : 'পেইড (টোকেন)'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setPreviewChapter({ ...ch, isFree: true })}
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        দেখুন
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditChapter(ch)}
                        className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[#0B1F4D] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        এডিট
                      </button>
                      {confirmDeleteId === ch.id ? (
                        <div className="inline-flex items-center gap-1 ml-auto">
                          <button
                            type="button"
                            onClick={() => void handleDeleteChapter(ch.id)}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            নিশ্চিত মুছুন
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[11px] cursor-pointer"
                          >
                            না
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ch.id)}
                          className="ml-auto px-2 py-1 rounded text-rose-600 hover:bg-rose-50 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== CUSTOM BOOKS TAB ==================== */}
      {subTab === 'books' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveBook}
            className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {editingBookSlug ? `বই এডিট করুন (${editingBookSlug})` : 'নতুন বই তৈরি ও পাবলিশ করুন'}
              </h3>
              {editingBookSlug && (
                <button
                  type="button"
                  onClick={resetBookForm}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 cursor-pointer"
                >
                  নতুন বই
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বইয়ের বাংলা নাম *
                </label>
                <input
                  type="text"
                  required
                  minLength={BOOK_CMS_LIMITS.titleBn.min}
                  maxLength={BOOK_CMS_LIMITS.titleBn.max}
                  value={bkTitleBn}
                  onChange={(e) => setBkTitleBn(e.target.value)}
                  placeholder="যেমন: ল্যাপটপ মাদারবোর্ড রিপেয়ার গাইড"
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ইংরেজি নাম (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  maxLength={BOOK_CMS_LIMITS.titleEn.max}
                  value={bkTitleEn}
                  onChange={(e) => setBkTitleEn(e.target.value)}
                  placeholder="Laptop Motherboard Repair Guide"
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বইয়ের ID / Slug (ইংরেজিতে)
                </label>
                <input
                  type="text"
                  disabled={Boolean(editingBookSlug)}
                  value={bkSlugInput}
                  onChange={(e) => setBkSlugInput(e.target.value)}
                  placeholder="ফাঁকা রাখলে নিজেই তৈরি হবে"
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono disabled:bg-slate-100 text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ক্যাটাগরি
                  </label>
                  <input
                    type="text"
                    maxLength={BOOK_CMS_LIMITS.categoryLabel.max}
                    value={bkCategoryLabel}
                    onChange={(e) => setBkCategoryLabel(e.target.value)}
                    placeholder="Hardware"
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ব্যাজ
                  </label>
                  <input
                    type="text"
                    maxLength={BOOK_CMS_LIMITS.badgeText.max}
                    value={bkBadgeText}
                    onChange={(e) => setBkBadgeText(e.target.value)}
                    placeholder="NEW"
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সাবটাইটেল
              </label>
              <input
                type="text"
                maxLength={BOOK_CMS_LIMITS.subtitle.max}
                value={bkSubtitle}
                onChange={(e) => setBkSubtitle(e.target.value)}
                placeholder="সংক্ষিপ্ত পরিচিতি..."
                className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বিস্তারিত বিবরণ
              </label>
              <textarea
                rows={3}
                maxLength={BOOK_CMS_LIMITS.description.max}
                value={bkDescription}
                onChange={(e) => setBkDescription(e.target.value)}
                placeholder="এই বইটি পড়ে শিক্ষার্থীরা কী কী শিখবে..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg text-slate-900"
              />
            </div>

            {/* Cover Photo */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
              {bkCoverUrl ? (
                <img
                  src={bkCoverUrl}
                  alt="Cover preview"
                  className="w-16 h-20 rounded border border-slate-200 object-cover shrink-0 bg-white"
                />
              ) : (
                <div className="w-16 h-20 rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400 shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="min-h-[32px] px-3 rounded bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    {uploadingCover ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>কভার ছবি আপলোড</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleCoverUpload(e)}
                    />
                  </label>
                  {bkCoverUrl && (
                    <button
                      type="button"
                      onClick={() => setBkCoverUrl('')}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      সরান
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={bkCoverUrl.startsWith('data:') ? '' : bkCoverUrl}
                  onChange={(e) => setBkCoverUrl(e.target.value)}
                  placeholder="অথবা কভার ছবির HTTPS লিংক দিন..."
                  className="w-full h-8 px-2.5 text-[11px] border border-slate-300 rounded bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বাইরের PDF লিংক (ঐচ্ছিক, https://)
              </label>
              <input
                type="url"
                maxLength={BOOK_CMS_LIMITS.pdfUrlMaxLen}
                value={bkPdfUrl}
                onChange={(e) => setBkPdfUrl(e.target.value)}
                placeholder="https://... (থাকলে ইউজাররা ডাউনলোড/পড়তে পারবে)"
                className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg text-slate-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  বিক্রয় মূল্য (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={bkPrice}
                  onChange={(e) => setBkPrice(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  আসল মূল্য (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={bkRegularPrice}
                  onChange={(e) => setBkRegularPrice(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ক্রম (Order)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={bkOrder}
                  onChange={(e) => setBkOrder(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-emerald-800">
                <input
                  type="checkbox"
                  checked={bkHasNewUpdate}
                  onChange={(e) => setBkHasNewUpdate(e.target.checked)}
                />
                <span>NEW UPDATE ব্যাজ</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-blue-800">
                <input
                  type="checkbox"
                  checked={bkIsFree}
                  onChange={(e) => setBkIsFree(e.target.checked)}
                />
                <span>ফ্রি বই</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={bkIsPublished}
                  onChange={(e) => setBkIsPublished(e.target.checked)}
                />
                <span>ওয়েবসাইটে পাবলিশ</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingBook}
              className="w-full min-h-[44px] rounded-xl bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {savingBook && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingBookSlug ? 'বই আপডেট করুন' : 'নতুন বই পাবলিশ করুন'}</span>
            </button>
          </form>

          {/* Published Custom Books List */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              আপনার তৈরি করা বইসমূহ ({customBooks.length})
            </h3>
            {customBooks.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                এখনো কোনো নতুন বই পাবলিশ করা হয়নি। বই তৈরি করার পর "অধ্যায় ও শাখা এডিটর" থেকে তাতে যত খুশি অধ্যায় যোগ করতে পারবেন।
              </div>
            ) : (
              <div className="space-y-3">
                {customBooks.map((bk) => {
                  const chCount = chapters.filter((c) => c.bookId === bk.slug).length;
                  return (
                    <div
                      key={bk.slug}
                      className="border border-slate-200 rounded-lg p-3 flex gap-3"
                    >
                      {bk.coverImageUrl ? (
                        <img
                          src={bk.coverImageUrl}
                          alt={bk.titleBn}
                          className="w-14 h-18 rounded border border-slate-200 object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-18 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <BookOpen className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          {bk.hasNewUpdate && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                              NEW
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {bk.isPublished ? 'LIVE' : 'DRAFT'}
                          </span>
                          <span className="text-slate-500">{chCount} CH</span>
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {bk.titleBn}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {bk.isFree ? 'ফ্রি' : `৳${bk.priceBdt}`}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBookFilter(bk.slug);
                              resetChapterForm(bk.slug);
                              setSubTab('chapters');
                            }}
                            className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            অধ্যায় যোগ
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditBook(bk)}
                            className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-[#0B1F4D] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            এডিট
                          </button>
                          {confirmDeleteId === bk.slug ? (
                            <div className="inline-flex items-center gap-1 ml-auto">
                              <button
                                type="button"
                                onClick={() => void handleDeleteBook(bk.slug)}
                                className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                              >
                                মুছুন
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded border border-slate-300 text-slate-600 text-[10px] cursor-pointer"
                              >
                                না
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(bk.slug)}
                              className="ml-auto px-2 py-1 rounded text-rose-600 hover:bg-rose-50 text-[11px] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Preview Reader Modal */}
      <CustomChapterReaderModal
        chapter={previewChapter}
        bookLabel={previewChapter ? getBookShortLabel(previewChapter.bookId) : undefined}
        accentColor={previewChapter ? getBookAccent(previewChapter.bookId) : '#0B1F4D'}
        hasUnlockedFull={true}
        onClose={() => setPreviewChapter(null)}
      />
    </div>
  );
};
