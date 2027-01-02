import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  List,
  Loader2,
  Lock,
  LogIn,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  X,
  ZoomIn,
  ZoomOut,
  Cpu,
  Search,
  Sparkles,
  Flame,
} from 'lucide-react';
import { SmdComponentsGuideModal } from './SmdComponentsGuideModal';
import { ShortFindingChapterModal } from './ShortFindingChapterModal';
import { HardwareBonusChapterModal } from './HardwareBonusChapterModal';
import { SoftwareBonusChapterModal } from './SoftwareBonusChapterModal';
import { CustomChapterReaderModal } from './CustomChapterReaderModal';
import { UniversalBookSearchModal } from './UniversalBookSearchModal';
import { fetchAllPublishedBookChapters } from '../services/bookCmsService';
import type { BookChapterRecord } from '../types/bookCms';
import { HARDWARE_BONUS_CHAPTERS } from '../data/hardwareBonusChapters';
import { SOFTWARE_BONUS_CHAPTERS } from '../data/softwareBonusChapters';
import {
  BUILT_IN_HARDWARE_UPDATE_KEYS,
  BUILT_IN_SHORT_HUNTING_CHAPTER_KEY,
  BUILT_IN_SMD_CHAPTER_KEY,
  BUILT_IN_SOFTWARE_UPDATE_KEYS,
  getReadChapterIds,
  markChapterAsRead,
  subscribeReadChapters,
} from '../utils/readChaptersTracker';
import {
  canTokenAccessBook,
  isBothBooksToken,
  normalizeTokenCode,
  resolveBookIdFromToken,
  resolveTokenAllowedBookIds,
  submitDeviceChangeRequest,
  verifyAndConsumeToken,
  type TokenVerifyResult,
} from '../services/storeService';
import {
  BOOK_CATALOG,
  BOOK_CHAPTERS,
  BOOK_ITEM_ID,
  FREE_SAMPLE_END_PAGE,
  IPHONE_BOOK_CHAPTERS,
  IPHONE_BOOK_ITEM_ID,
  IPHONE_FREE_SAMPLE_END_PAGE,
  IPHONE_READER_SECTIONS,
  IPHONE_TOTAL_BOOK_PAGES,
  PDF_ASSET_URL,
  SOFTWARE_BOOK_CHAPTERS,
  SOFTWARE_BOOK_ITEM_ID,
  SOFTWARE_PDF_ASSET_URL,
  SOFTWARE_TOTAL_BOOK_PAGES,
  TOTAL_BOOK_PAGES,
  type AccessTokenRecord,
  type BookId,
  type DeviceChangeRequestRecord,
} from '../types/bookStore';
import { EditorialBookFrontMatter } from './EditorialBookFrontMatter';
import { IphoneBookViewer } from './IphoneBookViewer';
import { PdfChapterScrollViewer } from './PdfChapterScrollViewer';
import { ShareBookButton } from './ShareBookButton';
import { getCurrentDeviceInfo } from '../utils/deviceIdentity';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const BASE_PREFIX = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const PDFJS_ASSET_BASE = `${BASE_PREFIX}pdfjs/`;

// Cap total backing canvas pixels (~12MP) to stay safe on iOS/Android GPU memory limits
const MAX_CANVAS_PIXELS = 12_000_000;

interface PdfReaderProps {
  user: User | null;
  myDeviceChangeRequests?: DeviceChangeRequestRecord[];
  initialToken: string;
  initialSampleMode: boolean;
  initialPage?: number;
  initialBookId?: BookId;
  freeBooks?: Partial<Record<BookId, boolean>>;
  onSignIn: () => void;
  onBuyBook: (bookId: BookId) => void;
  onBackToStore: () => void;
}

export const PdfReader: React.FC<PdfReaderProps> = ({
  user,
  myDeviceChangeRequests = [],
  initialToken,
  initialSampleMode,
  initialPage = 1,
  initialBookId = BOOK_ITEM_ID,
  freeBooks,
  onSignIn,
  onBuyBook,
  onBackToStore,
}) => {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [activeToken, setActiveToken] = useState<AccessTokenRecord | null>(null);
  const [activeBookId, setActiveBookId] = useState<BookId>(initialBookId);
  const [isSampleMode, setIsSampleMode] = useState(initialSampleMode);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifyMeta, setVerifyMeta] = useState<TokenVerifyResult | null>(null);
  const [deviceChangeReason, setDeviceChangeReason] = useState('');
  const [submittingDeviceReq, setSubmittingDeviceReq] = useState(false);
  const [deviceReqMessage, setDeviceReqMessage] = useState('');
  const [deviceReqError, setDeviceReqError] = useState('');

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [loadedBookId, setLoadedBookId] = useState<BookId | null>(null);
  const [numPages, setNumPages] = useState(
    initialBookId === IPHONE_BOOK_ITEM_ID
      ? IPHONE_READER_SECTIONS
      : initialBookId === SOFTWARE_BOOK_ITEM_ID
      ? SOFTWARE_TOTAL_BOOK_PAGES
      : TOTAL_BOOK_PAGES
  );
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageJumpInput, setPageJumpInput] = useState(String(initialPage));
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [pinchPreviewZoom, setPinchPreviewZoom] = useState<number | null>(null);
  const [magnifierEnabled, setMagnifierEnabled] = useState(false);
  const [magnifierPower, setMagnifierPower] = useState<2 | 3 | 4>(2);
  const [magnifierPos, setMagnifierPos] = useState<{
    x: number;
    y: number;
    lensX: number;
    lensY: number;
    lensSize: number;
    isTouch: boolean;
  } | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 900
  );
  const [pageBaseWidth, setPageBaseWidth] = useState(595);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [immersiveChromeHidden, setImmersiveChromeHidden] = useState(false);
  const [pdfViewMode, setPdfViewMode] = useState<'chapter' | 'page'>('chapter');
  const [showOriginalFrontMatter, setShowOriginalFrontMatter] = useState(false);
  const [smdGuideOpen, setSmdGuideOpen] = useState(false);
  const [shortChapterOpen, setShortChapterOpen] = useState(false);
  const [activeBonusChapterId, setActiveBonusChapterId] = useState<string | null>(null);
  const [activeSwBonusChapterId, setActiveSwBonusChapterId] = useState<string | null>(null);
  const [smdInitialQuery, setSmdInitialQuery] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [allCustomChapters, setAllCustomChapters] = useState<BookChapterRecord[]>([]);
  const [activeCustomChapter, setActiveCustomChapter] =
    useState<BookChapterRecord | null>(null);
  const [readChapterIds, setReadChapterIds] = useState<Set<string>>(() =>
    getReadChapterIds()
  );

  useEffect(() => subscribeReadChapters(setReadChapterIds), []);

  useEffect(() => {
    let active = true;
    void fetchAllPublishedBookChapters().then((chs) => {
      if (active) setAllCustomChapters(chs);
    });
    return () => {
      active = false;
    };
  }, []);

  const customChapters = useMemo(
    () => allCustomChapters.filter((ch) => ch.bookId === activeBookId),
    [allCustomChapters, activeBookId]
  );

  const unreadNewChapterCount = useMemo(() => {
    const builtInUnread =
      activeBookId === BOOK_ITEM_ID
        ? BUILT_IN_HARDWARE_UPDATE_KEYS.filter((k) => !readChapterIds.has(k)).length
        : activeBookId === SOFTWARE_BOOK_ITEM_ID
          ? BUILT_IN_SOFTWARE_UPDATE_KEYS.filter((k) => !readChapterIds.has(k)).length
          : 0;
    const customUnread = customChapters.filter(
      (ch) => ch.isNew && !readChapterIds.has(ch.id)
    ).length;
    return builtInUnread + customUnread;
  }, [activeBookId, customChapters, readChapterIds]);

  // Ctrl+K / Cmd+K opens Universal Book Search inside the reader
  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  const pendingScrollToPageRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageWrapperRef = useRef<HTMLDivElement | null>(null);
  const magnifierCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);
  const viewportScrollRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const zoomMultiplierRef = useRef(1);
  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    currentZoom: number;
    originX: number;
    originY: number;
    midClientX: number;
    midClientY: number;
    anchorRatioX: number;
    anchorRatioY: number;
  } | null>(null);
  const pendingScrollAnchorRef = useRef<{
    ratioX: number;
    ratioY: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const isSoftwareBook = activeBookId === SOFTWARE_BOOK_ITEM_ID;
  const isIphoneBook = activeBookId === IPHONE_BOOK_ITEM_ID;
  const isInlineDigitalChapter = Boolean(
    (isSoftwareBook && activeSwBonusChapterId) ||
      (!isSoftwareBook && !isIphoneBook && (shortChapterOpen || activeBonusChapterId))
  );
  const activeSampleEndPage = isIphoneBook
    ? IPHONE_FREE_SAMPLE_END_PAGE
    : FREE_SAMPLE_END_PAGE;
  const isCurrentBookFree = Boolean(freeBooks?.[activeBookId]);
  const hasUnlockedFull =
    isCurrentBookFree || canTokenAccessBook(activeToken, activeBookId);
  const canReadCurrent = hasUnlockedFull || isSampleMode;
  const isComboBothToken = isBothBooksToken(activeToken);
  const canSwitchBooksInReader =
    !activeToken || isComboBothToken || isSampleMode || isCurrentBookFree;

  const bookMeta = useMemo(() => {
    if (isIphoneBook) {
      return {
        title: 'iPhone Diagnosis & Micro-Soldering Pro Edition',
        shortTitle: 'iPhone Pro (17 CH)',
        assetUrl: '',
        defaultPages: IPHONE_READER_SECTIONS,
        chapters: IPHONE_BOOK_CHAPTERS.map((ch) => ({
          number: ch.number,
          category: ch.category,
          titleBn: ch.titleBn,
          titleEn: ch.titleEn,
          startPage: ch.startPage,
        })),
        chaptersLabel: '17 Chapters Index',
        accentColor: '#1E3A5F',
        sampleEndHint:
          'বাকি ১৬টি অধ্যায় (ডিসঅ্যাসেম্বলি, পাওয়ার সিকোয়েন্স, Panic Full, eSIM, USB-C CD3217/Ace3, NAND Purple Mode, iOS 18, স্যান্ডউইচ বোর্ড ও সম্পূর্ণ Board Swap A2Z) পড়তে বইটি কিনে Access Token নিন।',
      };
    }
    if (isSoftwareBook) {
      return {
        title: 'Mobile Software, CPU IMEI & Locks Repair Solution',
        shortTitle: 'Software & Locks (20 CH)',
        assetUrl: SOFTWARE_PDF_ASSET_URL,
        defaultPages: SOFTWARE_TOTAL_BOOK_PAGES,
        chapters: SOFTWARE_BOOK_CHAPTERS.map((ch) => ({
          number: ch.number,
          category: ch.category,
          titleBn: ch.titleBn,
          titleEn: ch.titleEn,
          startPage: ch.startPage,
        })),
        chaptersLabel: '20 Chapters Index',
        accentColor: '#062E2B',
        sampleEndHint:
          'বাকি ২০ PDF পৃষ্ঠা ও নতুন ৮টি প্রো অধ্যায় (ড্রাইভার, A/B Root, ISP/eMMC/UFS, Carrier/iOS Ramdisk, Remote Auth, Data Recovery, SOP/Pricing ও Android 14–16 FRP) পড়তে বইটি কিনে Access Token নিন।',
      };
    }
    return {
      title: 'Android Mobile Hardware & Schematic Repair',
      shortTitle: 'Hardware Repair (24 CH)',
      assetUrl: PDF_ASSET_URL,
      defaultPages: TOTAL_BOOK_PAGES,
      chapters: BOOK_CHAPTERS.map((ch) => ({
        number: ch.number,
        category: ch.category,
        titleBn: ch.titleBn,
        titleEn: ch.titleEn,
        startPage: ch.startPage,
      })),
      chaptersLabel: '24+1 Chapters Index',
      accentColor: '#0B1F4D',
      sampleEndHint:
        'বাকি ৩০২ পৃষ্ঠা (PMIC, BGA Reballing, Network, CPU ও Schematic Net Name) পড়তে বইটি কিনে Access Token নিন।',
    };
  }, [isIphoneBook, isSoftwareBook]);

  const handleVerifyToken = useCallback(async (rawCode: string) => {
    const cleaned = normalizeTokenCode(rawCode);
    if (!cleaned) {
      setVerifyError('Please enter your Access Token.');
      return;
    }
    setVerifying(true);
    setVerifyError('');
    setVerifyMeta(null);
    setDeviceReqMessage('');
    setDeviceReqError('');
    try {
      const result = await verifyAndConsumeToken(cleaned);
      if (!result.valid || !result.token) {
        setVerifyMeta(result);
        setVerifyError(result.reason || 'Token verification failed.');
        return;
      }
      setActiveToken(result.token);
      if (!canTokenAccessBook(result.token, activeBookId)) {
        const allowedIds = resolveTokenAllowedBookIds(result.token);
        if (allowedIds.length > 0) {
          const allowedNames = allowedIds
            .map((bid) => {
              const entry = BOOK_CATALOG.find((b) => b.id === bid);
              return entry ? `${entry.code} (${entry.shortLabel})` : bid;
            })
            .join(' + ');
          const activeEntry = BOOK_CATALOG.find((b) => b.id === activeBookId);
          setVerifyError(
            `এই Access Token টি শুধু ${allowedNames}-এর জন্য প্রযোজ্য। ${
              activeEntry ? activeEntry.code : 'এই বইটি'
            } পড়তে আলাদা টোকেন বা উপযুক্ত কম্বো প্রয়োজন।`
          );
          setIsSampleMode(false);
          return;
        }
        if (result.token.accessScope === 'bundle' || result.token.accessScope === 'course') {
          setVerifyError(
            'এই Access Token টি শুধু ভিডিও কোর্সের জন্য — এই PDF বইটির জন্য আলাদা টোকেন প্রয়োজন।'
          );
          setIsSampleMode(false);
          return;
        }
      }
      if (!isBothBooksToken(result.token)) {
        const targetBookId = resolveBookIdFromToken(result.token);
        setActiveBookId(targetBookId);
        setCurrentPage(1);
      }
      setIsSampleMode(false);
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'Unable to verify access token.'
      );
    } finally {
      setVerifying(false);
    }
  }, [activeBookId]);

  const currentDevice = useMemo(() => getCurrentDeviceInfo(), []);
  const matchingDeviceRequests = useMemo(() => {
    const clean = normalizeTokenCode(tokenInput);
    if (!clean) return [];
    return myDeviceChangeRequests.filter((r) => r.tokenCode === clean);
  }, [myDeviceChangeRequests, tokenInput]);

  const handleSubmitDeviceChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    const clean = normalizeTokenCode(tokenInput);
    setSubmittingDeviceReq(true);
    setDeviceReqError('');
    setDeviceReqMessage('');
    try {
      await submitDeviceChangeRequest({
        tokenCode: clean,
        requesterUid: user.uid,
        requesterEmail: user.email || '',
        requesterName: user.displayName || user.email || 'Student',
        deviceType: currentDevice.deviceType,
        newDeviceId: currentDevice.deviceId,
        newDeviceName: currentDevice.deviceName,
        previousDeviceName: verifyMeta?.registeredDeviceName || '',
        reason: deviceChangeReason,
      });
      setDeviceChangeReason('');
      setDeviceReqMessage(
        'ডিভাইস পরিবর্তনের আবেদন সফলভাবে এডমিনের কাছে পাঠানো হয়েছে! এডমিন আগের ডিভাইসটি Detach করে Approve করলে "Retry Token" বাটনে ক্লিক করে পড়তে পারবেন।'
      );
    } catch (err) {
      setDeviceReqError(
        err instanceof Error ? err.message : 'Failed to submit device change request.'
      );
    } finally {
      setSubmittingDeviceReq(false);
    }
  };

  // Automatically verify if initialToken was supplied via URL or My Orders
  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      void handleVerifyToken(initialToken);
    }
  }, [initialToken, handleVerifyToken]);

  useEffect(() => {
    if (initialBookId && !activeToken) {
      setActiveBookId(initialBookId);
    }
  }, [initialBookId, activeToken]);

  const initialBookIsFree = Boolean(freeBooks?.[initialBookId]);
  const lastSampleInitKeyRef = useRef<string>('');

  useEffect(() => {
    if (initialSampleMode && !activeToken) {
      setIsSampleMode(true);
      const initKey = `${initialBookId}:${initialPage}:${initialBookIsFree ? 1 : 0}`;
      if (lastSampleInitKeyRef.current !== initKey) {
        lastSampleInitKeyRef.current = initKey;
        if (initialBookIsFree) {
          setCurrentPage(Math.max(1, initialPage));
        } else {
          const limit =
            initialBookId === IPHONE_BOOK_ITEM_ID
              ? IPHONE_FREE_SAMPLE_END_PAGE
              : FREE_SAMPLE_END_PAGE;
          setCurrentPage(Math.min(limit, Math.max(1, initialPage)));
        }
      }
    }
  }, [initialSampleMode, initialPage, initialBookId, activeToken, initialBookIsFree]);

  // Sync Escape key & native browser fullscreen exit
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => {
          if (prev) setImmersiveChromeHidden(false);
          return false;
        });
      }
    };
    const onKeyDownEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
        setImmersiveChromeHidden(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDownEsc);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDownEsc);
    };
  }, [isFullscreen]);

  // Lock body scroll when CSS full-screen overlay is active
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  // Track available viewport width via ResizeObserver for proportional fit-width scaling
  useEffect(() => {
    const el = viewportScrollRef.current;
    if (!el) return;

    const updateWidth = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setContainerWidth(width);
      }
    };

    updateWidth();
    const observer = new ResizeObserver(() => {
      updateWidth();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [canReadCurrent, sidebarOpen, isFullscreen, immersiveChromeHidden]);

  // Load (or reload) PDF document whenever activeBookId or access changes
  useEffect(() => {
    if (!canReadCurrent) return;
    if (isIphoneBook) {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
      if (pdfDoc) {
        void pdfDoc.cleanup(false);
        setPdfDoc(null);
        setLoadedBookId(null);
      }
      setLoadingPdf(false);
      setPdfError('');
      setNumPages(IPHONE_READER_SECTIONS);
      setPageJumpInput(String(currentPage));
      return;
    }
    if (pdfDoc && loadedBookId === activeBookId) return;

    let cancelled = false;
    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }
    if (loadingTaskRef.current) {
      void loadingTaskRef.current.destroy();
      loadingTaskRef.current = null;
    }
    if (pdfDoc) {
      void pdfDoc.cleanup(false);
      setPdfDoc(null);
      setLoadedBookId(null);
    }

    setLoadingPdf(true);
    setPdfError('');
    setNumPages(bookMeta.defaultPages);

    const loadingTask = pdfjsLib.getDocument({
      url: bookMeta.assetUrl,
      cMapUrl: `${PDFJS_ASSET_BASE}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${PDFJS_ASSET_BASE}standard_fonts/`,
      // Render embedded font glyphs directly as crisp canvas vector paths so
      // Android/iOS browser font sanitizers never mangle Bengali conjuncts.
      disableFontFace: true,
    });
    loadingTaskRef.current = loadingTask;

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          void doc.cleanup(false);
          return;
        }
        setPdfDoc(doc);
        setLoadedBookId(activeBookId);
        setNumPages(doc.numPages);
      })
      .catch((err) => {
        if (cancelled) return;
        setPdfError(
          err instanceof Error
            ? `Failed to load PDF: ${err.message}`
            : 'Failed to load PDF document.'
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingPdf(false);
      });

    return () => {
      cancelled = true;
      void loadingTask.destroy();
      if (loadingTaskRef.current === loadingTask) {
        loadingTaskRef.current = null;
      }
    };
    // Intentionally keyed on activeBookId & canReadCurrent so switching books reloads cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canReadCurrent, activeBookId, isIphoneBook, bookMeta.assetUrl, bookMeta.defaultPages]);

  const handleSwitchReaderBook = (nextBookId: BookId) => {
    if (nextBookId === activeBookId) return;
    setActiveBookId(nextBookId);
    setCurrentPage(1);
    setPageJumpInput('1');
    setZoomMultiplier(1);
    setShowOriginalFrontMatter(false);
    setMagnifierEnabled(false);
    setShortChapterOpen(false);
    setActiveBonusChapterId(null);
    setActiveSwBonusChapterId(null);
    viewportScrollRef.current?.scrollTo({ top: 0, left: 0 });
  };

  // Compute exact fit-to-width PDF scale (expands nicely in Full Screen mode)
  const fitScale = useMemo(() => {
    const horizontalPadding =
      containerWidth < 640 ? (isFullscreen ? 8 : 16) : isFullscreen ? 32 : 48;
    const availableWidth = Math.max(240, containerWidth - horizontalPadding);
    const rawFit = availableWidth / Math.max(1, pageBaseWidth);
    if (containerWidth >= 900 && !isFullscreen) {
      return Math.min(rawFit, 1.35);
    }
    if (containerWidth >= 1100 && isFullscreen) {
      return Math.min(rawFit, 1.85);
    }
    return rawFit;
  }, [containerWidth, pageBaseWidth, isFullscreen]);

  const effectiveScale = useMemo(() => {
    return Math.max(0.25, Math.min(5.2, fitScale * zoomMultiplier));
  }, [fitScale, zoomMultiplier]);

  useEffect(() => {
    zoomMultiplierRef.current = zoomMultiplier;
  }, [zoomMultiplier]);

  // Clamp current page in sample mode
  const maxAllowedPage = hasUnlockedFull ? numPages : activeSampleEndPage;
  const showEditorialFrontMatter =
    !isIphoneBook && !showOriginalFrontMatter && currentPage >= 1 && currentPage <= 3;

  // Determine active chapter range for continuous chapter scroll mode (Books 01 & 02)
  const activeChapterInfo = useMemo(() => {
    const idx = bookMeta.chapters.findIndex((ch, i) => {
      const nextStart = bookMeta.chapters[i + 1]?.startPage ?? numPages + 1;
      return currentPage >= ch.startPage && currentPage < nextStart;
    });
    if (idx === -1) return null;
    const current = bookMeta.chapters[idx];
    const nextChapter = bookMeta.chapters[idx + 1] ?? null;
    const prevChapter = idx > 0 ? bookMeta.chapters[idx - 1] : null;
    const endPage = Math.min(
      maxAllowedPage,
      nextChapter ? nextChapter.startPage - 1 : numPages
    );
    return {
      index: idx,
      chapter: current,
      prevChapter,
      nextChapter,
      startPage: current.startPage,
      endPage: Math.max(current.startPage, endPage),
    };
  }, [bookMeta.chapters, currentPage, numPages, maxAllowedPage]);

  const useChapterScroll =
    !isIphoneBook &&
    !showEditorialFrontMatter &&
    pdfViewMode === 'chapter' &&
    activeChapterInfo !== null &&
    !magnifierEnabled;

  // Keep page jump input synced when navigating interactive iPhone manual or editorial front matter / chapter scroll
  useEffect(() => {
    if (isIphoneBook || showEditorialFrontMatter || useChapterScroll) {
      const clamped = Math.max(1, Math.min(maxAllowedPage, currentPage));
      if (clamped !== currentPage) {
        setCurrentPage(clamped);
      }
      setPageJumpInput(String(clamped));
    }
  }, [isIphoneBook, showEditorialFrontMatter, useChapterScroll, currentPage, maxAllowedPage]);

  // Smoothly scroll to a specific page inside active chapter when jumping via page input
  useEffect(() => {
    if (!useChapterScroll || !pendingScrollToPageRef.current) return;
    const target = pendingScrollToPageRef.current;
    pendingScrollToPageRef.current = null;
    requestAnimationFrame(() => {
      const root = viewportScrollRef.current;
      const el = root?.querySelector<HTMLElement>(`[data-pdf-page="${target}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }, [useChapterScroll, currentPage, activeChapterInfo?.startPage]);

  // Render active page on canvas at high DPI with exact proportional width/height
  useEffect(() => {
    if (
      isIphoneBook ||
      isInlineDigitalChapter ||
      showEditorialFrontMatter ||
      useChapterScroll ||
      !pdfDoc ||
      loadedBookId !== activeBookId ||
      !canvasRef.current ||
      !canReadCurrent
    ) {
      return;
    }
    const safePage = Math.max(1, Math.min(maxAllowedPage, currentPage));
    if (safePage !== currentPage) {
      setCurrentPage(safePage);
      return;
    }

    setPageJumpInput(String(safePage));
    let cancelled = false;
    setRenderingPage(true);

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
    }

    pdfDoc
      .getPage(safePage)
      .then((page) => {
        if (cancelled || !canvasRef.current) return;

        const naturalVp = page.getViewport({ scale: 1 });
        if (Math.abs(naturalVp.width - pageBaseWidth) > 2) {
          setPageBaseWidth(naturalVp.width);
        }

        const viewport = page.getViewport({ scale: effectiveScale });
        const cssWidth = Math.max(1, Math.round(viewport.width));
        const cssHeight = Math.max(1, Math.round(viewport.height));

        // Supersample small/mobile screens to >= 1500px wide for crisp Bengali vowel marks & conjuncts
        const nativeDpr = window.devicePixelRatio || 1;
        const minSharpDpr = 1500 / cssWidth;
        let renderDpr = Math.min(Math.max(nativeDpr, minSharpDpr, 2), 3.75);
        const rawPixels = cssWidth * renderDpr * (cssHeight * renderDpr);
        if (rawPixels > MAX_CANVAS_PIXELS) {
          renderDpr = Math.max(1, Math.sqrt(MAX_CANVAS_PIXELS / (cssWidth * cssHeight)));
        }

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * renderDpr);
        canvas.height = Math.floor(viewport.height * renderDpr);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        ctx.setTransform(renderDpr, 0, 0, renderDpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const task = page.render({
          canvasContext: ctx,
          viewport,
        });
        renderTaskRef.current = task;
        return task.promise.then(() => {
          if (cancelled || !pendingScrollAnchorRef.current) return;
          const anchor = pendingScrollAnchorRef.current;
          pendingScrollAnchorRef.current = null;
          const scroller = viewportScrollRef.current;
          const wrapper = pageWrapperRef.current;
          if (!scroller || !wrapper) return;
          const wrapperRect = wrapper.getBoundingClientRect();
          const newTargetX = wrapperRect.left + anchor.ratioX * wrapperRect.width;
          const newTargetY = wrapperRect.top + anchor.ratioY * wrapperRect.height;
          scroller.scrollLeft += newTargetX - anchor.clientX;
          scroller.scrollTop += newTargetY - anchor.clientY;
        });
      })
      .catch((err: unknown) => {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
        if (!cancelled) {
          console.error('PDF render error:', err);
        }
      })
      .finally(() => {
        if (!cancelled) setRenderingPage(false);
      });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [
    isIphoneBook,
    isInlineDigitalChapter,
    showEditorialFrontMatter,
    useChapterScroll,
    pdfDoc,
    loadedBookId,
    activeBookId,
    currentPage,
    effectiveScale,
    canReadCurrent,
    maxAllowedPage,
    pageBaseWidth,
  ]);

  // Clear magnifier lens position when switching page or book or turning off
  useEffect(() => {
    setMagnifierPos(null);
  }, [currentPage, activeBookId, magnifierEnabled, loadingPdf]);

  // Draw crisp zoomed crop into the circular magnifier loupe canvas
  useEffect(() => {
    if (!magnifierEnabled || !magnifierPos) return;
    const srcCanvas = canvasRef.current;
    const lensCanvas = magnifierCanvasRef.current;
    if (!srcCanvas || !lensCanvas || srcCanvas.width === 0 || srcCanvas.height === 0) {
      return;
    }
    const ctx = lensCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const lensSize = magnifierPos.lensSize;
    if (lensCanvas.width !== Math.round(lensSize * dpr) || lensCanvas.height !== Math.round(lensSize * dpr)) {
      lensCanvas.width = Math.round(lensSize * dpr);
      lensCanvas.height = Math.round(lensSize * dpr);
    }

    const rect = srcCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const scaleX = srcCanvas.width / rect.width;
    const scaleY = srcCanvas.height / rect.height;
    const centerSrcX = magnifierPos.x * scaleX;
    const centerSrcY = magnifierPos.y * scaleY;

    const sampleWidth = (lensSize / magnifierPower) * scaleX;
    const sampleHeight = (lensSize / magnifierPower) * scaleY;
    const sx = centerSrcX - sampleWidth / 2;
    const sy = centerSrcY - sampleHeight / 2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lensSize, lensSize);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, lensSize, lensSize);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
      srcCanvas,
      sx,
      sy,
      sampleWidth,
      sampleHeight,
      0,
      0,
      lensSize,
      lensSize
    );
  }, [magnifierEnabled, magnifierPos, magnifierPower, renderingPage]);

  // 2-finger pinch zoom (touchscreens) + Ctrl/Cmd+Wheel pinch zoom (laptop trackpads)
  useEffect(() => {
    const scroller = viewportScrollRef.current;
    if (!scroller || !canReadCurrent || loadingPdf || pdfError || isInlineDigitalChapter) return;

    const clampZoom = (z: number) => Math.max(0.5, Math.min(4, Number(z.toFixed(2))));

    const getTouchDistance = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const applyLiveTransform = (ratio: number, originX: number, originY: number) => {
      const wrapper = pageWrapperRef.current;
      if (!wrapper) return;
      wrapper.style.transformOrigin = `${originX}px ${originY}px`;
      wrapper.style.transform = `scale(${ratio})`;
      wrapper.style.willChange = 'transform';
    };

    const clearLiveTransform = () => {
      const wrapper = pageWrapperRef.current;
      if (!wrapper) return;
      wrapper.style.transform = '';
      wrapper.style.transformOrigin = '';
      wrapper.style.willChange = '';
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const wrapper = pageWrapperRef.current;
        if (!wrapper) return;
        const [t1, t2] = [e.touches[0], e.touches[1]];
        const dist = getTouchDistance(t1, t2);
        if (dist < 10) return;

        // Hide magnifier lens automatically during 2-finger pinch
        setMagnifierPos(null);

        const midClientX = (t1.clientX + t2.clientX) / 2;
        const midClientY = (t1.clientY + t2.clientY) / 2;
        const rect = wrapper.getBoundingClientRect();
        const originX = Math.max(0, Math.min(rect.width, midClientX - rect.left));
        const originY = Math.max(0, Math.min(rect.height, midClientY - rect.top));
        const startZoom = zoomMultiplierRef.current;

        pinchStateRef.current = {
          active: true,
          startDist: dist,
          startZoom,
          currentZoom: startZoom,
          originX,
          originY,
          midClientX,
          midClientY,
          anchorRatioX: rect.width > 0 ? (midClientX - rect.left) / rect.width : 0.5,
          anchorRatioY: rect.height > 0 ? (midClientY - rect.top) / rect.height : 0.5,
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const st = pinchStateRef.current;
      if (!st || !st.active || e.touches.length !== 2) return;
      e.preventDefault();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = getTouchDistance(t1, t2);
      if (dist < 10) return;

      const rawZoom = st.startZoom * (dist / st.startDist);
      const nextZoom = clampZoom(rawZoom);
      st.currentZoom = nextZoom;
      st.midClientX = (t1.clientX + t2.clientX) / 2;
      st.midClientY = (t1.clientY + t2.clientY) / 2;

      const ratio = nextZoom / st.startZoom;
      applyLiveTransform(ratio, st.originX, st.originY);
      setPinchPreviewZoom(nextZoom);
    };

    const finishPinch = () => {
      const st = pinchStateRef.current;
      if (!st || !st.active) return;
      pinchStateRef.current = null;
      const finalZoom = clampZoom(st.currentZoom);
      clearLiveTransform();
      setPinchPreviewZoom(null);

      if (Math.abs(finalZoom - st.startZoom) >= 0.02) {
        pendingScrollAnchorRef.current = {
          ratioX: st.anchorRatioX,
          ratioY: st.anchorRatioY,
          clientX: st.midClientX,
          clientY: st.midClientY,
        };
        setZoomMultiplier(finalZoom);
      }
    };

    const onWheel = (e: WheelEvent) => {
      // Laptop trackpad pinch or Ctrl/Cmd + mouse wheel zoom
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const wrapper = pageWrapperRef.current;
      const deltaFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = clampZoom(zoomMultiplierRef.current * deltaFactor);
      if (Math.abs(nextZoom - zoomMultiplierRef.current) < 0.01) return;

      if (wrapper) {
        const rect = wrapper.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pendingScrollAnchorRef.current = {
            ratioX: (e.clientX - rect.left) / rect.width,
            ratioY: (e.clientY - rect.top) / rect.height,
            clientX: e.clientX,
            clientY: e.clientY,
          };
        }
      }
      zoomMultiplierRef.current = nextZoom;
      setZoomMultiplier(nextZoom);
    };

    scroller.addEventListener('touchstart', onTouchStart, { passive: true });
    scroller.addEventListener('touchmove', onTouchMove, { passive: false });
    scroller.addEventListener('touchend', finishPinch, { passive: true });
    scroller.addEventListener('touchcancel', finishPinch, { passive: true });
    scroller.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      clearLiveTransform();
      scroller.removeEventListener('touchstart', onTouchStart);
      scroller.removeEventListener('touchmove', onTouchMove);
      scroller.removeEventListener('touchend', finishPinch);
      scroller.removeEventListener('touchcancel', finishPinch);
      scroller.removeEventListener('wheel', onWheel);
    };
  }, [canReadCurrent, loadingPdf, pdfError, isInlineDigitalChapter]);

  const openCh19Inline = useCallback(() => {
    setReadChapterIds(markChapterAsRead(BUILT_IN_SHORT_HUNTING_CHAPTER_KEY));
    if (activeBookId !== BOOK_ITEM_ID) {
      setActiveBookId(BOOK_ITEM_ID);
      setShowOriginalFrontMatter(false);
    }
    setActiveBonusChapterId(null);
    setActiveSwBonusChapterId(null);
    setShortChapterOpen(true);
    viewportScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [activeBookId]);

  const openHardwareBonusInline = useCallback(
    (chapterId: string) => {
      const target = HARDWARE_BONUS_CHAPTERS.find((c) => c.id === chapterId);
      if (!target) return;
      setReadChapterIds(markChapterAsRead(target.trackerKey));
      if (activeBookId !== BOOK_ITEM_ID) {
        setActiveBookId(BOOK_ITEM_ID);
        setShowOriginalFrontMatter(false);
      }
      setShortChapterOpen(false);
      setActiveSwBonusChapterId(null);
      setActiveBonusChapterId(target.id);
      viewportScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    },
    [activeBookId]
  );

  const openSoftwareBonusInline = useCallback(
    (chapterId: string) => {
      const target = SOFTWARE_BONUS_CHAPTERS.find((c) => c.id === chapterId);
      if (!target) return;
      setReadChapterIds(markChapterAsRead(target.trackerKey));
      if (activeBookId !== SOFTWARE_BOOK_ITEM_ID) {
        setActiveBookId(SOFTWARE_BOOK_ITEM_ID);
        setShowOriginalFrontMatter(false);
      }
      setShortChapterOpen(false);
      setActiveBonusChapterId(null);
      setActiveSwBonusChapterId(target.id);
      viewportScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    },
    [activeBookId]
  );

  // Scroll page back to top smoothly when turning pages
  const goToPage = useCallback(
    (targetPage: number, opts?: { scrollToSheet?: boolean }) => {
      setShortChapterOpen(false);
      setActiveBonusChapterId(null);
      setActiveSwBonusChapterId(null);
      const clamped = Math.max(1, Math.min(maxAllowedPage, targetPage));
      if (opts?.scrollToSheet) {
        pendingScrollToPageRef.current = clamped;
      } else {
        pendingScrollToPageRef.current = null;
      }
      setCurrentPage(clamped);
      if (!opts?.scrollToSheet) {
        viewportScrollRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    },
    [maxAllowedPage]
  );

  const swBonusIndex = useMemo(
    () =>
      isSoftwareBook && activeSwBonusChapterId
        ? SOFTWARE_BONUS_CHAPTERS.findIndex((c) => c.id === activeSwBonusChapterId)
        : -1,
    [isSoftwareBook, activeSwBonusChapterId]
  );

  const hwBonusIndex = useMemo(
    () =>
      !isSoftwareBook && !isIphoneBook && activeBonusChapterId
        ? HARDWARE_BONUS_CHAPTERS.findIndex((c) => c.id === activeBonusChapterId)
        : -1,
    [isSoftwareBook, isIphoneBook, activeBonusChapterId]
  );

  const canGoPrevNav = isInlineDigitalChapter || currentPage > 1;

  const canGoNextNav = useMemo(() => {
    if (isSoftwareBook && swBonusIndex >= 0) {
      return swBonusIndex < SOFTWARE_BONUS_CHAPTERS.length - 1;
    }
    if (!isSoftwareBook && !isIphoneBook && shortChapterOpen) {
      return HARDWARE_BONUS_CHAPTERS.length > 0;
    }
    if (!isSoftwareBook && !isIphoneBook && hwBonusIndex >= 0) {
      return hwBonusIndex < HARDWARE_BONUS_CHAPTERS.length - 1;
    }
    if (currentPage < maxAllowedPage) return true;
    if (hasUnlockedFull && currentPage >= numPages) {
      if (isSoftwareBook) return SOFTWARE_BONUS_CHAPTERS.length > 0;
      if (!isIphoneBook) return true;
    }
    return false;
  }, [
    isSoftwareBook,
    isIphoneBook,
    swBonusIndex,
    hwBonusIndex,
    shortChapterOpen,
    currentPage,
    maxAllowedPage,
    hasUnlockedFull,
    numPages,
  ]);

  const inlineNavStatusLabel = useMemo(() => {
    if (isSoftwareBook && swBonusIndex >= 0) {
      return `CH ${SOFTWARE_BONUS_CHAPTERS[swBonusIndex].number} / 20`;
    }
    if (!isSoftwareBook && !isIphoneBook && shortChapterOpen) {
      return 'CH 19 / 24';
    }
    if (!isSoftwareBook && !isIphoneBook && hwBonusIndex >= 0) {
      return `CH ${HARDWARE_BONUS_CHAPTERS[hwBonusIndex].number} / 24`;
    }
    return null;
  }, [isSoftwareBook, isIphoneBook, swBonusIndex, hwBonusIndex, shortChapterOpen]);

  const handlePrevNav = useCallback(() => {
    if (isSoftwareBook && swBonusIndex >= 0) {
      if (swBonusIndex > 0) {
        openSoftwareBonusInline(SOFTWARE_BONUS_CHAPTERS[swBonusIndex - 1].id);
      } else {
        const lastSw = SOFTWARE_BOOK_CHAPTERS[SOFTWARE_BOOK_CHAPTERS.length - 1];
        goToPage(useChapterScroll ? (lastSw?.startPage ?? numPages) : numPages);
      }
      return;
    }
    if (!isSoftwareBook && !isIphoneBook && shortChapterOpen) {
      const lastHw = BOOK_CHAPTERS[BOOK_CHAPTERS.length - 1];
      goToPage(useChapterScroll ? (lastHw?.startPage ?? numPages) : numPages);
      return;
    }
    if (!isSoftwareBook && !isIphoneBook && hwBonusIndex >= 0) {
      if (hwBonusIndex > 0) {
        openHardwareBonusInline(HARDWARE_BONUS_CHAPTERS[hwBonusIndex - 1].id);
      } else {
        openCh19Inline();
      }
      return;
    }
    setShowOriginalFrontMatter(false);
    goToPage(currentPage - 1);
  }, [
    isSoftwareBook,
    isIphoneBook,
    swBonusIndex,
    hwBonusIndex,
    shortChapterOpen,
    useChapterScroll,
    numPages,
    currentPage,
    openSoftwareBonusInline,
    openHardwareBonusInline,
    openCh19Inline,
    goToPage,
  ]);

  const handleNextNav = useCallback(() => {
    if (isSoftwareBook && swBonusIndex >= 0) {
      if (swBonusIndex < SOFTWARE_BONUS_CHAPTERS.length - 1) {
        openSoftwareBonusInline(SOFTWARE_BONUS_CHAPTERS[swBonusIndex + 1].id);
      }
      return;
    }
    if (!isSoftwareBook && !isIphoneBook && shortChapterOpen) {
      if (HARDWARE_BONUS_CHAPTERS.length > 0) {
        openHardwareBonusInline(HARDWARE_BONUS_CHAPTERS[0].id);
      }
      return;
    }
    if (!isSoftwareBook && !isIphoneBook && hwBonusIndex >= 0) {
      if (hwBonusIndex < HARDWARE_BONUS_CHAPTERS.length - 1) {
        openHardwareBonusInline(HARDWARE_BONUS_CHAPTERS[hwBonusIndex + 1].id);
      }
      return;
    }
    if (isSoftwareBook && hasUnlockedFull && currentPage >= numPages && SOFTWARE_BONUS_CHAPTERS.length > 0) {
      openSoftwareBonusInline(SOFTWARE_BONUS_CHAPTERS[0].id);
      return;
    }
    if (!isSoftwareBook && !isIphoneBook && hasUnlockedFull && currentPage >= numPages) {
      openCh19Inline();
      return;
    }
    setShowOriginalFrontMatter(false);
    goToPage(currentPage + 1);
  }, [
    isSoftwareBook,
    isIphoneBook,
    swBonusIndex,
    hwBonusIndex,
    shortChapterOpen,
    hasUnlockedFull,
    currentPage,
    numPages,
    openSoftwareBonusInline,
    openHardwareBonusInline,
    openCh19Inline,
    goToPage,
  ]);

  const handleVisibleScrollPage = useCallback((pageNum: number) => {
    setCurrentPage((prev) => (prev === pageNum ? prev : pageNum));
    setPageJumpInput(String(pageNum));
  }, []);

  // Keyboard arrow navigation
  useEffect(() => {
    if (!canReadCurrent) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        handleNextNav();
      } else if (e.key === 'ArrowLeft') {
        handlePrevNav();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canReadCurrent, handleNextNav, handlePrevNav]);

  // Works reliably across Android Chrome, iOS Safari (CSS fixed full-viewport fallback), and Desktop
  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (!next) {
      setImmersiveChromeHidden(false);
    }

    if (typeof window !== 'undefined' && window.innerWidth < 768 && next) {
      setSidebarOpen(false);
    }

    try {
      if (
        next &&
        readerContainerRef.current?.requestFullscreen &&
        !document.fullscreenElement
      ) {
        await readerContainerRef.current.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // iOS Safari / iframe fallback already handled via fixed inset-0 overlay
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageJumpInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed, { scrollToSheet: useChapterScroll });
    }
  };

  const handleSelectChapter = (startPage: number) => {
    goToPage(startPage);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleResetFit = () => {
    setZoomMultiplier(1);
    viewportScrollRef.current?.scrollTo({ left: 0 });
  };

  // Token Gate Screen (when neither unlocked nor sample mode)
  if (!canReadCurrent) {
    return (
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div
              className={`w-10 h-10 rounded-md text-white flex items-center justify-center shrink-0 ${
                isIphoneBook
                  ? 'bg-[#1E3A5F]'
                  : isSoftwareBook
                  ? 'bg-[#062E2B]'
                  : 'bg-[#0B1F4D]'
              }`}
            >
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                Access Token PDF Reader
              </h2>
              <p className="text-xs text-slate-500">
                {bookMeta.title} (
                {isIphoneBook ? `~${IPHONE_TOTAL_BOOK_PAGES}` : bookMeta.defaultPages}{' '}
                Pages)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5">
            <button
              type="button"
              onClick={() => handleSwitchReaderBook(BOOK_ITEM_ID)}
              className={`px-3 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                !isSoftwareBook && !isIphoneBook
                  ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Book 01: Hardware (308+87 P)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchReaderBook(SOFTWARE_BOOK_ITEM_ID)}
              className={`px-3 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                isSoftwareBook
                  ? 'bg-[#062E2B] text-white border-[#062E2B]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Book 02: Software (26+70 P)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchReaderBook(IPHONE_BOOK_ITEM_ID)}
              className={`px-3 py-2 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                isIphoneBook
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
              }`}
            >
              Book 03: iPhone Pro (17 CH)
            </button>
          </div>

          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
            বইটি সম্পূর্ণ পড়তে আপনার ইস্যুকৃত Access Token কোডটি নিচে লিখুন
            (১টি টোকেনে সর্বোচ্চ <strong>১টি Mobile + ১টি Laptop/PC</strong> চালানো যাবে)। এখনো টোকেন না থাকলে আগে
            ফ্রি স্যাম্পল (পৃষ্ঠা ১–{activeSampleEndPage}) পড়ে দেখতে পারেন।
          </p>

          <div className="mb-4 px-3 py-2 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-600 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium truncate">
              {currentDevice.deviceType === 'mobile' ? (
                <Smartphone className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              ) : (
                <Laptop className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              )}
              <span className="truncate">This Device: {currentDevice.deviceName}</span>
            </span>
            <span className="font-mono text-[10px] text-slate-500 shrink-0">
              Max 1 Mobile + 1 PC
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleVerifyToken(tokenInput);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-mono uppercase text-slate-600 font-semibold mb-1.5">
                Access Token Code
              </label>
              <input
                type="text"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="AMHS-XXXX-XXXX-XXXX"
                className="w-full px-3.5 py-2.5 text-base font-mono uppercase tracking-wider border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {verifyError && (
              <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md p-3 space-y-2.5">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="leading-relaxed">{verifyError}</span>
                </div>

                {verifyMeta?.requiresSignIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign in with Verified Gmail / OTP</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-3 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white font-semibold rounded-md transition-colors cursor-pointer"
            >
              {verifying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>Verify Token & Open Full Book</span>
            </button>
          </form>

          {/* Device Limit Exceeded -> Inline Device Change Application */}
          {verifyMeta?.deviceBlocked && (
            <div className="mt-5 border border-amber-200 bg-amber-50 rounded-md p-4 space-y-3 text-xs">
              <div>
                <h3 className="font-bold text-amber-950 text-sm">
                  Device Change Request (আগের {verifyMeta.blockedDeviceType === 'mobile' ? 'Mobile' : 'Laptop/PC'} Detach করে নতুন ডিভাইস সেট করুন)
                </h3>
                <p className="text-amber-900 mt-1 leading-relaxed">
                  Registered Slot: <strong>{verifyMeta.registeredDeviceName}</strong>
                  <br />
                  New Device: <strong>{currentDevice.deviceName}</strong>
                </p>
              </div>

              {!user || !user.emailVerified ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign in with Gmail to Request Device Change</span>
                </button>
              ) : (
                <form onSubmit={handleSubmitDeviceChange} className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                      কেন ডিভাইস পরিবর্তন করতে চান? *
                    </label>
                    <textarea
                      rows={2}
                      required
                      minLength={5}
                      maxLength={400}
                      value={deviceChangeReason}
                      onChange={(e) => setDeviceChangeReason(e.target.value)}
                      placeholder="যেমন: আমার আগের ফোন নষ্ট/বদলে নতুন মোবাইল নিয়েছি, অনুগ্রহ করে আগেরটি Detach করে নতুন ডিভাইস চালু করে দিন।"
                      className="w-full px-3 py-2 text-xs bg-white border border-amber-300 rounded-md text-slate-900"
                    />
                  </div>
                  {deviceReqError && (
                    <p className="text-rose-700 font-medium">{deviceReqError}</p>
                  )}
                  {deviceReqMessage && (
                    <p className="text-emerald-800 font-medium flex items-start gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{deviceReqMessage}</span>
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submittingDeviceReq}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#062E2B] hover:bg-[#0A4742] disabled:bg-slate-400 text-white font-semibold rounded cursor-pointer"
                  >
                    {submittingDeviceReq && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Apply for Admin Device Detach & Switch</span>
                  </button>
                </form>
              )}

              {matchingDeviceRequests.length > 0 && (
                <div className="pt-2 border-t border-amber-200 space-y-2">
                  <p className="font-mono text-[10px] uppercase font-bold text-amber-900">
                    Your Device Change Requests for This Token
                  </p>
                  {matchingDeviceRequests.map((req) => (
                    <div
                      key={req.id}
                      className="bg-white border border-amber-200 rounded p-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block truncate">
                          {req.deviceType.toUpperCase()} · {req.newDeviceName}
                        </span>
                        <span className="text-[11px] text-slate-600 block">
                          Status:{' '}
                          <strong
                            className={
                              req.status === 'approved'
                                ? 'text-emerald-700'
                                : req.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }
                          >
                            {req.status.toUpperCase()}
                          </strong>
                          {req.adminNote ? ` — ${req.adminNote}` : ''}
                        </span>
                      </div>
                      {req.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => void handleVerifyToken(tokenInput)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Retry Token</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsSampleMode(true);
                setCurrentPage(1);
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>
                {isIphoneBook
                  ? 'Try iPhone Pro Sample (Cover–Ch 1)'
                  : `Try ${isSoftwareBook ? 'Software' : 'Hardware'} Sample (Pages 1–${FREE_SAMPLE_END_PAGE})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onBuyBook(activeBookId)}
              className="min-h-[40px] inline-flex items-center font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              Need an Access Token? Buy Now
            </button>
          </div>
        </div>
      </section>
    );
  }

  const showToolbars = !(isFullscreen && immersiveChromeHidden);
  const progressPercent = isSoftwareBook && swBonusIndex >= 0
    ? Math.min(100, Math.round(((13 + swBonusIndex) / 20) * 100))
    : !isSoftwareBook && !isIphoneBook && shortChapterOpen
      ? Math.round((19 / 24) * 100)
      : !isSoftwareBook && !isIphoneBook && hwBonusIndex >= 0
        ? Math.min(100, Math.round(((20 + hwBonusIndex) / 24) * 100))
        : isSoftwareBook && SOFTWARE_BONUS_CHAPTERS.length > 0 && numPages > 0
          ? Math.min(60, Math.round((currentPage / numPages) * 60))
          : !isSoftwareBook && !isIphoneBook && numPages > 0
            ? Math.min(75, Math.round((currentPage / numPages) * 75))
            : numPages > 0
              ? Math.min(100, Math.round((currentPage / numPages) * 100))
              : 0;
  const currentWatermarkText =
    activeToken && canTokenAccessBook(activeToken, activeBookId)
      ? `LICENSED · ${activeToken.tokenCode} · ${activeToken.label}`
      : isCurrentBookFree
      ? 'FREE EDITION · AL AMIN HARDWARE ACADEMY'
      : 'FREE SAMPLE PREVIEW · AL AMIN HARDWARE ACADEMY';

  return (
    <div
      ref={readerContainerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col w-screen h-[100dvh] bg-[#14171D]'
          : 'flex flex-col h-[calc(100dvh-3.5rem)] md:h-[calc(100dvh-4rem)] bg-[#F4F2EC] relative'
      }
    >
      {/* Top Reader Toolbar — Clean Dedicated Desktop & Mobile Layouts */}
      {showToolbars && (
        <div
          className={`border-b shrink-0 ${
            isFullscreen
              ? 'bg-slate-900/95 border-slate-800 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {/* DESKTOP SINGLE-ROW TOOLBAR (md+) */}
          <div className="hidden md:flex items-center justify-between gap-3 h-14 px-4 lg:px-5">
            {/* Left Group: Chapters + Compact Access Status */}
            <div className="flex items-center gap-2.5 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                title={`Toggle ${bookMeta.chaptersLabel}`}
                className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold rounded-md border cursor-pointer shrink-0 transition-colors ${
                  isFullscreen
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                }`}
              >
                <List className="w-4 h-4 shrink-0" />
                <span>Chapters</span>
                {unreadNewChapterCount > 0 && (
                  <span
                    title={`${unreadNewChapterCount}টি নতুন অধ্যায় যোগ হয়েছে`}
                    className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white leading-none"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>{unreadNewChapterCount}</span>
                  </span>
                )}
              </button>

              {hasUnlockedFull && activeToken ? (
                <div className="flex items-center gap-1.5 text-xs min-w-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span
                    className={`font-mono font-semibold truncate max-w-[140px] lg:max-w-none ${
                      isFullscreen ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {activeToken.tokenCode}
                  </span>
                  <span
                    className={`hidden xl:inline truncate max-w-[170px] ${
                      isFullscreen ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    · {bookMeta.shortTitle}
                  </span>
                </div>
              ) : isCurrentBookFree ? (
                <div className="flex items-center gap-1.5 text-xs min-w-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span
                    className={`font-semibold truncate ${
                      isFullscreen ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    FREE · {bookMeta.shortTitle}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs min-w-0">
                  <span
                    className={`font-semibold truncate ${
                      isFullscreen ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    {isIphoneBook
                      ? 'iPhone Sample'
                      : `${isSoftwareBook ? 'Software' : 'Hardware'} Sample (1–${FREE_SAMPLE_END_PAGE})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSampleMode(false)}
                    className={`font-semibold hover:underline cursor-pointer shrink-0 ${
                      isFullscreen ? 'text-blue-300' : 'text-blue-700'
                    }`}
                  >
                    Token
                  </button>
                </div>
              )}
            </div>

            {/* Center Group: Page Navigation + Reading Mode Toggle */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!canGoPrevNav}
                  onClick={handlePrevNav}
                  className={`h-9 w-9 inline-flex items-center justify-center border rounded-md disabled:opacity-40 cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                  title={isInlineDigitalChapter ? 'Previous Chapter' : 'Previous Page'}
                  aria-label={isInlineDigitalChapter ? 'Previous Chapter' : 'Previous Page'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {inlineNavStatusLabel ? (
                  <span
                    className={`h-9 px-2.5 inline-flex items-center rounded-md border text-xs font-mono font-semibold tabular-nums whitespace-nowrap ${
                      isFullscreen
                        ? 'border-slate-700 bg-slate-800 text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    {inlineNavStatusLabel}
                  </span>
                ) : (
                  <form
                    onSubmit={handleJumpSubmit}
                    className="flex items-center gap-1.5 text-xs font-mono"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      value={pageJumpInput}
                      onChange={(e) => setPageJumpInput(e.target.value)}
                      className={`h-9 w-12 text-center border rounded-md text-xs font-mono tabular-nums ${
                        isFullscreen
                          ? 'border-slate-700 bg-slate-800 text-white'
                          : 'border-slate-300 bg-white text-slate-900'
                      }`}
                      aria-label="Page number"
                    />
                    <span
                      className={`tabular-nums ${
                        isFullscreen ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      / {numPages}
                    </span>
                  </form>
                )}
                <button
                  type="button"
                  disabled={!canGoNextNav}
                  onClick={handleNextNav}
                  className={`h-9 w-9 inline-flex items-center justify-center border rounded-md disabled:opacity-40 cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                  title={isInlineDigitalChapter ? 'Next Chapter' : 'Next Page'}
                  aria-label={isInlineDigitalChapter ? 'Next Chapter' : 'Next Page'}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {!isIphoneBook && !showEditorialFrontMatter && (
                <>
                  <span
                    className={`w-px h-5 ${
                      isFullscreen ? 'bg-slate-700' : 'bg-slate-200'
                    }`}
                    aria-hidden="true"
                  />
                  <div
                    className={`h-9 inline-flex items-center rounded-md border p-0.5 text-[11px] font-semibold ${
                      isFullscreen
                        ? 'border-slate-700 bg-slate-800'
                        : 'border-slate-200 bg-slate-100'
                    }`}
                    role="group"
                    aria-label="Reading layout mode"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMagnifierEnabled(false);
                        setPdfViewMode('chapter');
                      }}
                      title="Read chapter continuously"
                      className={`h-full px-2.5 rounded cursor-pointer transition-colors whitespace-nowrap ${
                        pdfViewMode === 'chapter' && !magnifierEnabled
                          ? 'text-white'
                          : isFullscreen
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      style={
                        pdfViewMode === 'chapter' && !magnifierEnabled
                          ? { backgroundColor: bookMeta.accentColor }
                          : undefined
                      }
                    >
                      Scroll
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfViewMode('page')}
                      title="Single page view"
                      className={`h-full px-2.5 rounded cursor-pointer transition-colors whitespace-nowrap ${
                        pdfViewMode === 'page' || magnifierEnabled
                          ? 'text-white'
                          : isFullscreen
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      style={
                        pdfViewMode === 'page' || magnifierEnabled
                          ? { backgroundColor: bookMeta.accentColor }
                          : undefined
                      }
                    >
                      Page
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Right Group: Search, Zoom & Utilities */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSearchModalOpen(true)}
                title="Universal Search (Ctrl+K)"
                aria-label="Universal Search"
                className={`h-9 inline-flex items-center gap-1.5 px-2.5 text-xs font-semibold border rounded-md cursor-pointer transition-colors ${
                  isFullscreen
                    ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                    : 'border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#0B1F4D]'
                }`}
              >
                <Search className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">খুঁজুন</span>
              </button>

              <div className="inline-flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setZoomMultiplier((z) =>
                      Math.max(0.5, Number((z - 0.25).toFixed(2)))
                    )
                  }
                  className={`h-9 w-8 inline-flex items-center justify-center border rounded-l-md cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                  title="Zoom Out"
                  aria-label="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span
                  className={`h-9 min-w-[44px] px-1 inline-flex items-center justify-center border-y text-[11px] font-mono tabular-nums ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800/70 text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {Math.round((pinchPreviewZoom ?? zoomMultiplier) * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoomMultiplier((z) =>
                      Math.min(4, Number((z + 0.25).toFixed(2)))
                    )
                  }
                  className={`h-9 w-8 inline-flex items-center justify-center border rounded-r-md cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                  title="Zoom In"
                  aria-label="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {zoomMultiplier !== 1 && (
                <button
                  type="button"
                  onClick={handleResetFit}
                  title="Reset Zoom"
                  className="h-9 inline-flex items-center gap-1 px-2 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Fit</span>
                </button>
              )}

              {!isIphoneBook && !showEditorialFrontMatter && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !magnifierEnabled;
                    setMagnifierEnabled(next);
                    if (next) setPdfViewMode('page');
                  }}
                  title={
                    magnifierEnabled
                      ? 'Turn Off Magnifier'
                      : 'Turn On Magnifier Glass'
                  }
                  aria-label="Toggle Magnifier"
                  aria-pressed={magnifierEnabled}
                  className={`h-9 inline-flex items-center gap-1 px-2.5 text-xs font-semibold border rounded-md cursor-pointer transition-colors ${
                    magnifierEnabled
                      ? 'border-amber-500 bg-amber-500 text-slate-950 hover:bg-amber-400'
                      : isFullscreen
                      ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <ScanSearch className="w-4 h-4" />
                  <span className="hidden xl:inline">Lens</span>
                </button>
              )}

              {!isIphoneBook && !showEditorialFrontMatter && magnifierEnabled && (
                <button
                  type="button"
                  onClick={() =>
                    setMagnifierPower((p) => (p === 2 ? 3 : p === 3 ? 4 : 2))
                  }
                  title="Change Magnification Level (2x / 3x / 4x)"
                  className={`h-9 px-2 text-[11px] font-mono font-bold border rounded-md cursor-pointer tabular-nums ${
                    isFullscreen
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : 'border-amber-300 bg-amber-50 text-amber-900'
                  }`}
                >
                  {magnifierPower}x
                </button>
              )}

              <ShareBookButton
                bookId={activeBookId}
                bookTitle={bookMeta.title}
                isFree={isCurrentBookFree}
                pageNumber={currentPage}
                includePageOption={true}
                referrerUid={user?.uid}
                variant={isFullscreen ? 'reader-dark' : 'reader-light'}
              />

              {isFullscreen && (
                <button
                  type="button"
                  onClick={() => setImmersiveChromeHidden(true)}
                  title="Hide Toolbars"
                  className="h-9 inline-flex items-center gap-1 px-2.5 text-xs font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-md cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold border rounded-md cursor-pointer ${
                  isFullscreen
                    ? 'border-blue-500 bg-blue-600 hover:bg-blue-500 text-white'
                    : 'border-[#0B1F4D] bg-[#0B1F4D] hover:bg-[#132F73] text-white'
                }`}
                title={isFullscreen ? 'Exit Full Screen' : 'Full Screen Mode'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span>{isFullscreen ? 'Exit' : 'Full'}</span>
              </button>

              {!isFullscreen && (
                <button
                  type="button"
                  onClick={onBackToStore}
                  className="h-9 inline-flex items-center gap-1 px-2.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                  title="Close Reader"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              )}
            </div>
          </div>

          {/* MOBILE CLEAN 2-ROW TOOLBAR (< md) */}
          <div className="md:hidden flex flex-col">
            {/* Row 1: Chapters | Current Book/Status | Search | Close */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-2">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label="Toggle chapters"
                className={`h-9 inline-flex items-center gap-1.5 px-2.5 text-xs font-semibold rounded-md border cursor-pointer shrink-0 ${
                  isFullscreen
                    ? 'bg-slate-800 text-slate-100 border-slate-700'
                    : 'bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                <List className="w-4 h-4 shrink-0" />
                <span>অধ্যায়</span>
                {unreadNewChapterCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white leading-none">
                    {unreadNewChapterCount}
                  </span>
                )}
              </button>

              <div className="min-w-0 flex-1 text-center px-1">
                {hasUnlockedFull && activeToken ? (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold max-w-full ${
                      isFullscreen ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate">{bookMeta.shortTitle}</span>
                  </span>
                ) : isCurrentBookFree ? (
                  <span
                    className={`text-xs font-semibold truncate block ${
                      isFullscreen ? 'text-emerald-300' : 'text-emerald-700'
                    }`}
                  >
                    FREE · {bookMeta.shortTitle}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsSampleMode(false)}
                    className={`text-xs font-semibold truncate max-w-full cursor-pointer ${
                      isFullscreen ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    {bookMeta.shortTitle} · Token
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSearchModalOpen(true)}
                  aria-label="Universal Search"
                  className={`h-9 w-9 inline-flex items-center justify-center rounded-md border cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 text-white'
                      : 'border-blue-200 bg-blue-50 text-[#0B1F4D]'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </button>
                {!isFullscreen && (
                  <button
                    type="button"
                    onClick={onBackToStore}
                    aria-label="Close Reader"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-slate-200 text-slate-700 bg-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Compact Uniform Control Strip */}
            <div
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 border-t ${
                isFullscreen
                  ? 'border-slate-800 bg-slate-900/60'
                  : 'border-slate-100 bg-slate-50/80'
              }`}
            >
              {/* Zoom Cluster */}
              <div className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setZoomMultiplier((z) =>
                      Math.max(0.5, Number((z - 0.25).toFixed(2)))
                    )
                  }
                  aria-label="Zoom Out"
                  className={`h-8 w-8 inline-flex items-center justify-center border rounded-l-md cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 text-white'
                      : 'border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span
                  className={`h-8 min-w-[40px] px-1 inline-flex items-center justify-center border-y text-[11px] font-mono tabular-nums ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800/70 text-slate-300'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {Math.round((pinchPreviewZoom ?? zoomMultiplier) * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoomMultiplier((z) =>
                      Math.min(4, Number((z + 0.25).toFixed(2)))
                    )
                  }
                  aria-label="Zoom In"
                  className={`h-8 w-8 inline-flex items-center justify-center border rounded-r-md cursor-pointer ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800 text-white'
                      : 'border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Scroll / Page Mode Toggle */}
              {!isIphoneBook && !showEditorialFrontMatter && (
                <div
                  className={`h-8 inline-flex items-center rounded-md border p-0.5 text-[11px] font-semibold shrink-0 ${
                    isFullscreen
                      ? 'border-slate-700 bg-slate-800'
                      : 'border-slate-200 bg-white'
                  }`}
                  role="group"
                  aria-label="Reading layout mode"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMagnifierEnabled(false);
                      setPdfViewMode('chapter');
                    }}
                    className={`h-full px-2 rounded cursor-pointer whitespace-nowrap ${
                      pdfViewMode === 'chapter' && !magnifierEnabled
                        ? 'text-white'
                        : isFullscreen
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                    style={
                      pdfViewMode === 'chapter' && !magnifierEnabled
                        ? { backgroundColor: bookMeta.accentColor }
                        : undefined
                    }
                  >
                    Scroll
                  </button>
                  <button
                    type="button"
                    onClick={() => setPdfViewMode('page')}
                    className={`h-full px-2 rounded cursor-pointer whitespace-nowrap ${
                      pdfViewMode === 'page' || magnifierEnabled
                        ? 'text-white'
                        : isFullscreen
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                    style={
                      pdfViewMode === 'page' || magnifierEnabled
                        ? { backgroundColor: bookMeta.accentColor }
                        : undefined
                    }
                  >
                    Page
                  </button>
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex items-center gap-1 shrink-0">
                {!isIphoneBook && !showEditorialFrontMatter && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !magnifierEnabled;
                      setMagnifierEnabled(next);
                      if (next) setPdfViewMode('page');
                    }}
                    aria-label="Toggle Magnifier"
                    className={`h-8 w-8 inline-flex items-center justify-center border rounded-md cursor-pointer ${
                      magnifierEnabled
                        ? 'border-amber-500 bg-amber-500 text-slate-950'
                        : isFullscreen
                        ? 'border-slate-700 bg-slate-800 text-slate-100'
                        : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <ScanSearch className="w-3.5 h-3.5" />
                  </button>
                )}

                <ShareBookButton
                  bookId={activeBookId}
                  bookTitle={bookMeta.title}
                  isFree={isCurrentBookFree}
                  pageNumber={currentPage}
                  includePageOption={true}
                  referrerUid={user?.uid}
                  variant={isFullscreen ? 'reader-dark' : 'reader-light'}
                />

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                  className={`h-8 px-2 inline-flex items-center gap-1 text-[11px] font-semibold border rounded-md cursor-pointer ${
                    isFullscreen
                      ? 'border-blue-500 bg-blue-600 text-white'
                      : 'border-[#0B1F4D] bg-[#0B1F4D] text-white'
                  }`}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Editorial Reading Progress Bar (All 3 Books) */}
      <div
        className={`h-[2px] w-full shrink-0 ${
          isFullscreen ? 'bg-slate-800' : 'bg-[#E5E2D9]'
        }`}
        aria-hidden="true"
      >
        <div
          className="h-full transition-[width] duration-200"
          style={{
            width: `${progressPercent}%`,
            backgroundColor: bookMeta.accentColor,
          }}
        />
      </div>

      {/* Main Reader Split Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Mobile Backdrop for Chapter Drawer */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="md:hidden fixed inset-0 z-20 bg-slate-900/50"
            aria-hidden="true"
          />
        )}

        {/* Chapter Quick-Jump Sidebar (Overlay Drawer on Mobile, Split Column on Desktop) */}
        {sidebarOpen && (
          <aside className="fixed md:static inset-y-0 left-0 z-30 w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-0 shadow-2xl md:shadow-none">
            <div className="px-4 py-3 border-b border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-600">
                  {bookMeta.chaptersLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="md:hidden min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label="Close chapters"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined' && window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                  setSearchModalOpen(true);
                }}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-slate-600 hover:text-[#0B1F4D] text-xs flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">সব বইয়ে খুঁজুন (রেজিস্টর, ফ্ল্যাশ...)</span>
              </button>
              {canSwitchBooksInReader && (
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSwitchReaderBook(BOOK_ITEM_ID)}
                    title="Book 01: Hardware (308 PDF + 87 Digital Update P)"
                    className={`h-8 inline-flex items-center justify-center gap-1 rounded cursor-pointer transition-colors ${
                      !isSoftwareBook && !isIphoneBook
                        ? 'bg-[#0B1F4D] text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {activeToken &&
                      !freeBooks?.[BOOK_ITEM_ID] &&
                      !canTokenAccessBook(activeToken, BOOK_ITEM_ID) && (
                        <Lock className="w-3 h-3 opacity-75 shrink-0" />
                      )}
                    <span>Hardware</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchReaderBook(SOFTWARE_BOOK_ITEM_ID)}
                    title="Book 02: Software (26 PDF + 70 Digital Update P)"
                    className={`h-8 inline-flex items-center justify-center gap-1 rounded cursor-pointer transition-colors ${
                      isSoftwareBook
                        ? 'bg-[#062E2B] text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {activeToken &&
                      !freeBooks?.[SOFTWARE_BOOK_ITEM_ID] &&
                      !canTokenAccessBook(activeToken, SOFTWARE_BOOK_ITEM_ID) && (
                        <Lock className="w-3 h-3 opacity-75 shrink-0" />
                      )}
                    <span>Software</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchReaderBook(IPHONE_BOOK_ITEM_ID)}
                    title="Book 03: iPhone Pro (17 CH)"
                    className={`h-8 inline-flex items-center justify-center gap-1 rounded cursor-pointer transition-colors ${
                      isIphoneBook
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {activeToken &&
                      !freeBooks?.[IPHONE_BOOK_ITEM_ID] &&
                      !canTokenAccessBook(activeToken, IPHONE_BOOK_ITEM_ID) && (
                        <Lock className="w-3 h-3 opacity-75 shrink-0" />
                      )}
                    <span>iPhone</span>
                  </button>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto reader-scroll divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowOriginalFrontMatter(false);
                  handleSelectChapter(1);
                }}
                className={`w-full text-left px-4 py-3 text-xs hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between ${
                  !isInlineDigitalChapter && currentPage === 1
                    ? isIphoneBook
                      ? 'bg-amber-50 text-[#1E3A5F] font-semibold'
                      : isSoftwareBook
                      ? 'bg-emerald-50 text-emerald-900 font-semibold'
                      : 'bg-blue-50 text-blue-900 font-semibold'
                    : 'text-slate-700'
                }`}
              >
                <span>বইয়ের কভার (Book Cover)</span>
                <span className="font-mono text-[11px] text-slate-400">P.1</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOriginalFrontMatter(false);
                  handleSelectChapter(2);
                }}
                className={`w-full text-left px-4 py-3 text-xs hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between ${
                  !isInlineDigitalChapter && currentPage === 2
                    ? isIphoneBook
                      ? 'bg-amber-50 text-[#1E3A5F] font-semibold'
                      : isSoftwareBook
                      ? 'bg-emerald-50 text-emerald-900 font-semibold'
                      : 'bg-blue-50 text-blue-900 font-semibold'
                    : 'text-slate-700'
                }`}
              >
                <span>
                  {isIphoneBook
                    ? 'ভূমিকা ও প্রশিক্ষকের বার্তা (Preface)'
                    : 'ভূমিকা ও পড়ার নির্দেশিকা (Preface)'}
                </span>
                <span className="font-mono text-[11px] text-slate-400">P.2</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowOriginalFrontMatter(false);
                  handleSelectChapter(3);
                }}
                className={`w-full text-left px-4 py-3 text-xs hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between ${
                  !isInlineDigitalChapter && currentPage === 3
                    ? isIphoneBook
                      ? 'bg-amber-50 text-[#1E3A5F] font-semibold'
                      : isSoftwareBook
                      ? 'bg-emerald-50 text-emerald-900 font-semibold'
                      : 'bg-blue-50 text-blue-900 font-semibold'
                    : 'text-slate-700'
                }`}
              >
                <span>সূচিপত্র (Table of Contents)</span>
                <span className="font-mono text-[11px] text-slate-400">P.3</span>
              </button>
              {bookMeta.chapters.map((ch) => {
                const locked = !hasUnlockedFull && ch.startPage > activeSampleEndPage;
                const isActive =
                  !isInlineDigitalChapter &&
                  currentPage >= ch.startPage &&
                  (bookMeta.chapters.find((next) => next.startPage > ch.startPage)
                    ?.startPage ?? numPages + 1) > currentPage;

                return (
                  <React.Fragment key={ch.number}>
                    <button
                      type="button"
                      disabled={locked}
                      onClick={() => handleSelectChapter(ch.startPage)}
                      className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-start justify-between gap-2 ${
                        locked
                          ? 'opacity-50 cursor-not-allowed bg-slate-50/60'
                          : 'hover:bg-slate-50 cursor-pointer'
                      } ${
                        isActive
                          ? isIphoneBook
                            ? 'bg-amber-50 text-[#1E3A5F] font-semibold'
                            : isSoftwareBook
                            ? 'bg-emerald-50 text-emerald-900 font-semibold'
                            : 'bg-blue-50 text-blue-900 font-semibold'
                          : 'text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block truncate">{ch.titleBn}</span>
                        <span className="block text-[11px] text-slate-500 truncate mt-0.5">
                          {ch.titleEn}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums flex items-center gap-1">
                        {locked && <Lock className="w-3 h-3" />}
                        P.{ch.startPage}
                      </span>
                    </button>
                    {!isIphoneBook && !isSoftwareBook && ch.number === '02' && (() => {
                      const smdUnread = !readChapterIds.has(BUILT_IN_SMD_CHAPTER_KEY);
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setReadChapterIds(markChapterAsRead(BUILT_IN_SMD_CHAPTER_KEY));
                            if (typeof window !== 'undefined' && window.innerWidth < 768) {
                              setSidebarOpen(false);
                            }
                            setSmdGuideOpen(true);
                          }}
                          className={`w-full text-left pl-6 pr-4 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            smdUnread
                              ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-l-4 border-l-amber-500 border-y border-y-amber-200/80'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-b border-slate-100'
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <Cpu
                              className={`w-3.5 h-3.5 shrink-0 ${
                                smdUnread ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            />
                            <span
                              className={`truncate ${
                                smdUnread ? 'font-bold' : 'font-normal'
                              }`}
                            >
                              শাখা ০২.১: ছবিসহ SMD কম্পোনেন্ট গাইড
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            {smdUnread && (
                              <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                                <Sparkles className="w-2.5 h-2.5" />
                                NEW
                              </span>
                            )}
                            <span
                              className={`font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                                smdUnread
                                  ? 'font-bold bg-amber-200/80 text-amber-900'
                                  : 'font-medium bg-slate-100 text-slate-500'
                              }`}
                            >
                              9 PIC
                            </span>
                          </span>
                        </button>
                      );
                    })()}
                    {customChapters
                      .filter((sub) => sub.parentChapterNumber === ch.number)
                      .map((sub) => {
                        const subUnread = Boolean(sub.isNew) && !readChapterIds.has(sub.id);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setReadChapterIds(markChapterAsRead(sub.id));
                              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                setSidebarOpen(false);
                              }
                              setActiveCustomChapter(sub);
                            }}
                            className={`w-full text-left pl-6 pr-4 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              subUnread
                                ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-l-4 border-l-amber-500 border-y border-y-amber-200/80'
                                : 'bg-white hover:bg-slate-50 text-slate-800 border-b border-slate-100'
                            }`}
                          >
                            <div className="min-w-0 flex items-center gap-1.5">
                              <BookOpen
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  subUnread ? 'text-amber-600' : 'text-slate-400'
                                }`}
                              />
                              <span
                                className={`truncate ${
                                  subUnread ? 'font-bold' : 'font-normal'
                                }`}
                              >
                                শাখা {sub.chapterNumber}: {sub.titleBn}
                              </span>
                            </div>
                            {subUnread && (
                              <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white shrink-0">
                                <Sparkles className="w-2.5 h-2.5" />
                                NEW
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </React.Fragment>
                );
              })}
              {!isIphoneBook && !isSoftwareBook && (() => {
                const ch19Unread = !readChapterIds.has(BUILT_IN_SHORT_HUNTING_CHAPTER_KEY);
                const ch19Active = shortChapterOpen;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      openCh19Inline();
                      if (typeof window !== 'undefined' && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                    className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                      ch19Active
                        ? 'bg-blue-50 text-blue-900 font-semibold border-l-4 border-l-[#0B1F4D]'
                        : ch19Unread
                          ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-l-4 border-l-amber-500 border-y border-y-amber-200/80'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-t border-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className={`flex items-center gap-1.5 truncate ${
                          ch19Unread || ch19Active ? 'font-bold' : 'font-normal'
                        }`}
                      >
                        <Flame
                          className={`w-3.5 h-3.5 shrink-0 ${
                            ch19Active
                              ? 'text-[#0B1F4D]'
                              : ch19Unread
                                ? 'text-amber-600'
                                : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">
                          অধ্যায় ১৯: থার্মাল, রোজিন ও শর্ট ফাইন্ডিং
                        </span>
                      </span>
                      <span
                        className={`block text-[11px] truncate mt-0.5 pl-5 ${
                          ch19Unread && !ch19Active ? 'text-amber-800/80' : 'text-slate-500'
                        }`}
                      >
                        Diode GR, Rosin Smoke, Thermal &amp; Safe Injection
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {ch19Unread && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                          <Sparkles className="w-2.5 h-2.5" />
                          NEW
                        </span>
                      )}
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                          ch19Unread && !ch19Active
                            ? 'font-bold bg-amber-200/80 text-amber-900'
                            : 'font-medium bg-slate-100 text-slate-500'
                        }`}
                      >
                        3 PIC
                      </span>
                    </span>
                  </button>
                );
              })()}
              {!isIphoneBook &&
                !isSoftwareBook &&
                HARDWARE_BONUS_CHAPTERS.map((bch) => {
                  const bUnread = !readChapterIds.has(bch.trackerKey);
                  const bActive = activeBonusChapterId === bch.id;
                  return (
                    <button
                      key={bch.id}
                      type="button"
                      onClick={() => {
                        openHardwareBonusInline(bch.id);
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setSidebarOpen(false);
                        }
                      }}
                      className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                        bActive
                          ? 'bg-blue-50 text-blue-900 font-semibold border-l-4 border-l-[#0B1F4D]'
                          : bUnread
                            ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-l-4 border-l-amber-500 border-y border-y-amber-200/80'
                            : 'bg-white hover:bg-slate-50 text-slate-800 border-t border-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`flex items-center gap-1.5 truncate ${
                            bUnread || bActive ? 'font-bold' : 'font-normal'
                          }`}
                        >
                          <BookOpen
                            className={`w-3.5 h-3.5 shrink-0 ${
                              bActive
                                ? 'text-[#0B1F4D]'
                                : bUnread
                                  ? 'text-amber-600'
                                  : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{bch.shortTitleBn}</span>
                        </span>
                        <span
                          className={`block text-[11px] truncate mt-0.5 pl-5 ${
                            bUnread && !bActive ? 'text-amber-800/80' : 'text-slate-500'
                          }`}
                        >
                          {bch.titleEn}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {bUnread && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                            <Sparkles className="w-2.5 h-2.5" />
                            NEW
                          </span>
                        )}
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                            bUnread && !bActive
                              ? 'font-bold bg-amber-200/80 text-amber-900'
                              : 'font-medium bg-slate-100 text-slate-500'
                          }`}
                        >
                          {bch.imageCount} PIC
                        </span>
                      </span>
                    </button>
                  );
                })}
              {isSoftwareBook &&
                SOFTWARE_BONUS_CHAPTERS.map((sch) => {
                  const sUnread = !readChapterIds.has(sch.trackerKey);
                  const sActive = activeSwBonusChapterId === sch.id;
                  return (
                    <button
                      key={sch.id}
                      type="button"
                      onClick={() => {
                        openSoftwareBonusInline(sch.id);
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setSidebarOpen(false);
                        }
                      }}
                      className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                        sActive
                          ? 'bg-emerald-50 text-emerald-950 font-semibold border-l-4 border-l-[#062E2B]'
                          : sUnread
                            ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-l-4 border-l-amber-500 border-y border-y-amber-200/80'
                            : 'bg-white hover:bg-slate-50 text-slate-800 border-t border-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`flex items-center gap-1.5 truncate ${
                            sUnread || sActive ? 'font-bold' : 'font-normal'
                          }`}
                        >
                          <BookOpen
                            className={`w-3.5 h-3.5 shrink-0 ${
                              sActive
                                ? 'text-[#062E2B]'
                                : sUnread
                                  ? 'text-amber-600'
                                  : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{sch.shortTitleBn}</span>
                        </span>
                        <span
                          className={`block text-[11px] truncate mt-0.5 pl-5 ${
                            sUnread && !sActive ? 'text-amber-800/80' : 'text-slate-500'
                          }`}
                        >
                          {sch.titleEn}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {sUnread && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                            <Sparkles className="w-2.5 h-2.5" />
                            NEW
                          </span>
                        )}
                        <span
                          className={`font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                            sUnread && !sActive
                              ? 'font-bold bg-amber-200/80 text-amber-900'
                              : 'font-medium bg-slate-100 text-slate-500'
                          }`}
                        >
                          {sch.imageCount > 0 ? `${sch.imageCount} PIC` : `~${sch.equivalentPages} P`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              {customChapters
                .filter(
                  (sub) =>
                    !sub.parentChapterNumber ||
                    !bookMeta.chapters.some((c) => c.number === sub.parentChapterNumber)
                )
                .map((sub) => {
                  const subUnread = Boolean(sub.isNew) && !readChapterIds.has(sub.id);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setReadChapterIds(markChapterAsRead(sub.id));
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setSidebarOpen(false);
                        }
                        setActiveCustomChapter(sub);
                      }}
                      className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                        subUnread
                          ? 'bg-amber-50 hover:bg-amber-100/90 text-amber-950 border-l-4 border-l-amber-500 border-y border-y-amber-200/80'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-t border-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`block truncate ${
                            subUnread ? 'font-bold' : 'font-normal'
                          }`}
                        >
                          CH {sub.chapterNumber}: {sub.titleBn}
                        </span>
                        {sub.titleEn && (
                          <span
                            className={`block text-[11px] truncate mt-0.5 ${
                              subUnread ? 'text-amber-800/80' : 'text-slate-500'
                            }`}
                          >
                            {sub.titleEn}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {subUnread && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white">
                            <Sparkles className="w-2.5 h-2.5" />
                            NEW
                          </span>
                        )}
                        {!hasUnlockedFull && !sub.isFree && (
                          <Lock className="w-3 h-3 text-slate-500" />
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
            {hasUnlockedFull && activeToken && (
              <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-600 space-y-1 shrink-0">
                <div className="font-mono uppercase text-[10px] font-semibold text-slate-500">
                  Device Lock (1 Mobile + 1 PC)
                </div>
                <div className="truncate">
                  Mobile:{' '}
                  <span className="font-medium text-slate-800">
                    {activeToken.mobileDeviceName || 'Empty slot'}
                  </span>
                </div>
                <div className="truncate">
                  Laptop/PC:{' '}
                  <span className="font-medium text-slate-800">
                    {activeToken.desktopDeviceName || 'Empty slot'}
                  </span>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* PDF Canvas Viewport */}
        <div
          ref={viewportScrollRef}
          data-pdf-pinch-zone="true"
          className={`flex-1 min-w-0 overflow-auto touch-pan-x touch-pan-y reader-scroll select-none ${
            isFullscreen ? 'px-1 py-2 sm:p-4' : 'px-2 py-3 sm:p-6'
          }`}
          onContextMenu={(e) => e.preventDefault()}
        >
          {loadingPdf && !showEditorialFrontMatter && !isInlineDigitalChapter && (
            <div
              className={`min-h-[60vh] flex flex-col items-center justify-center gap-3 ${
                isFullscreen ? 'text-slate-200' : 'text-slate-600'
              }`}
            >
              <Loader2 className="w-7 h-7 animate-spin" style={{ color: bookMeta.accentColor }} />
              <span className="text-sm font-medium">
                Loading {bookMeta.shortTitle} ({numPages} Pages)...
              </span>
            </div>
          )}

          {pdfError && !showEditorialFrontMatter && !isInlineDigitalChapter && (
            <div className="my-10 mx-auto max-w-md bg-white border border-rose-200 rounded-md p-5 text-center">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto mb-2" />
              <p className="text-sm text-rose-800">{pdfError}</p>
            </div>
          )}

          {isIphoneBook ? (
            <IphoneBookViewer
              pageNumber={currentPage}
              zoomMultiplier={zoomMultiplier}
              onJumpToChapter={goToPage}
              hasUnlockedFull={hasUnlockedFull}
              watermarkText={currentWatermarkText}
            />
          ) : isSoftwareBook && activeSwBonusChapterId ? (
            <SoftwareBonusChapterModal
              variant="inline"
              chapter={
                SOFTWARE_BONUS_CHAPTERS.find((c) => c.id === activeSwBonusChapterId) ?? null
              }
              allChapters={SOFTWARE_BONUS_CHAPTERS}
              zoomMultiplier={zoomMultiplier}
              watermarkText={currentWatermarkText}
              prevPdfChapterLabel="পূর্ববর্তী: অধ্যায় ১২ (PDF)"
              onPrevToPdf={() => {
                const lastSw = SOFTWARE_BOOK_CHAPTERS[SOFTWARE_BOOK_CHAPTERS.length - 1];
                goToPage(
                  pdfViewMode === 'chapter'
                    ? (lastSw?.startPage ?? SOFTWARE_TOTAL_BOOK_PAGES)
                    : numPages
                );
              }}
              onBackToToc={() => goToPage(3)}
              onNavigate={(nextId) => openSoftwareBonusInline(nextId)}
              onClose={() => goToPage(3)}
            />
          ) : !isSoftwareBook && shortChapterOpen ? (
            <ShortFindingChapterModal
              variant="inline"
              open={shortChapterOpen}
              zoomMultiplier={zoomMultiplier}
              watermarkText={currentWatermarkText}
              onPrevToPdf={() => {
                const lastHw = BOOK_CHAPTERS[BOOK_CHAPTERS.length - 1];
                goToPage(
                  pdfViewMode === 'chapter'
                    ? (lastHw?.startPage ?? TOTAL_BOOK_PAGES)
                    : numPages
                );
              }}
              onNextToCh20={() => openHardwareBonusInline('ch20')}
              onBackToToc={() => goToPage(3)}
              onClose={() => goToPage(3)}
            />
          ) : !isSoftwareBook && activeBonusChapterId ? (
            <HardwareBonusChapterModal
              variant="inline"
              chapter={
                HARDWARE_BONUS_CHAPTERS.find((c) => c.id === activeBonusChapterId) ?? null
              }
              allChapters={HARDWARE_BONUS_CHAPTERS}
              zoomMultiplier={zoomMultiplier}
              watermarkText={currentWatermarkText}
              onPrevToCh19={() => openCh19Inline()}
              onBackToToc={() => goToPage(3)}
              onNavigate={(nextId) => openHardwareBonusInline(nextId)}
              onClose={() => goToPage(3)}
            />
          ) : showEditorialFrontMatter ? (
            <EditorialBookFrontMatter
              bookId={activeBookId}
              pageNumber={currentPage as 1 | 2 | 3}
              hasUnlockedFull={hasUnlockedFull}
              isFreeBook={isCurrentBookFree}
              maxAllowedPage={maxAllowedPage}
              zoomMultiplier={zoomMultiplier}
              watermarkText={currentWatermarkText}
              onJumpToPage={(target) => {
                setShowOriginalFrontMatter(false);
                goToPage(target);
              }}
              onToggleOriginalPdf={() => setShowOriginalFrontMatter(true)}
              onOpenSmdGuide={() => {
                setReadChapterIds(markChapterAsRead(BUILT_IN_SMD_CHAPTER_KEY));
                setSmdGuideOpen(true);
              }}
              onOpenCh19={openCh19Inline}
              onOpenBonusChapter={openHardwareBonusInline}
              onOpenSoftwareBonusChapter={openSoftwareBonusInline}
            />
          ) : useChapterScroll && pdfDoc && activeChapterInfo && !loadingPdf && !pdfError ? (
            <PdfChapterScrollViewer
              pdfDoc={pdfDoc}
              startPage={activeChapterInfo.startPage}
              endPage={activeChapterInfo.endPage}
              chapterLabel={`অধ্যায় ${activeChapterInfo.chapter.number}`}
              chapterTitleBn={activeChapterInfo.chapter.titleBn}
              chapterTitleEn={activeChapterInfo.chapter.titleEn}
              chapterCategory={activeChapterInfo.chapter.category}
              accentColor={bookMeta.accentColor}
              containerWidth={containerWidth}
              zoomMultiplier={zoomMultiplier}
              isFullscreen={isFullscreen}
              watermarkText={currentWatermarkText}
              scrollRoot={viewportScrollRef.current}
              onActivePageChange={handleVisibleScrollPage}
            />
          ) : (
            !loadingPdf && !pdfError && (
              <div className="w-full space-y-3">
                {/* Back to Editorial Cover / TOC toggle when inspecting original front-matter PDF pages */}
                {showOriginalFrontMatter && currentPage >= 1 && currentPage <= 3 && (
                  <div
                    className="mx-auto w-full flex items-center justify-between gap-2 px-1 text-xs"
                    style={{
                      maxWidth: `${Math.round(Math.max(420, Math.min(1280, 880 * zoomMultiplier)))}px`,
                    }}
                  >
                    <span className="text-[#6B6B74]">
                      মূল PDF পৃষ্ঠা {currentPage}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowOriginalFrontMatter(false)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#DCD9CE] bg-white hover:bg-[#FAF9F5] text-[#18181B] font-semibold cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>এডিটোরিয়াল ভিউতে ফিরুন</span>
                    </button>
                  </div>
                )}

                <div
                  ref={pageWrapperRef}
                  onClick={() => {
                    if (isFullscreen && immersiveChromeHidden) {
                      setImmersiveChromeHidden(false);
                    }
                  }}
                  onPointerMove={(e) => {
                    if (!magnifierEnabled || pinchStateRef.current?.active) return;
                    if (e.pointerType === 'touch' && e.buttons === 0 && !e.isPrimary) return;
                    const canvasEl = canvasRef.current;
                    if (!canvasEl) return;
                    const rect = canvasEl.getBoundingClientRect();
                    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
                    const isTouch = e.pointerType === 'touch';
                    const lensSize = isTouch ? 164 : 196;
                    const lensY = isTouch ? Math.max(lensSize * 0.45, y - lensSize * 0.65) : y;
                    setMagnifierPos({ x, y, lensX: x, lensY, lensSize, isTouch });
                  }}
                  onPointerDown={(e) => {
                    if (!magnifierEnabled || !e.isPrimary || pinchStateRef.current?.active) return;
                    const canvasEl = canvasRef.current;
                    if (!canvasEl) return;
                    const rect = canvasEl.getBoundingClientRect();
                    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
                    const isTouch = e.pointerType === 'touch';
                    const lensSize = isTouch ? 164 : 196;
                    const lensY = isTouch ? Math.max(lensSize * 0.45, y - lensSize * 0.65) : y;
                    setMagnifierPos({ x, y, lensX: x, lensY, lensSize, isTouch });
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== 'touch') {
                      setMagnifierPos(null);
                    }
                  }}
                  onPointerUp={(e) => {
                    if (e.pointerType === 'touch') {
                      setMagnifierPos(null);
                    }
                  }}
                  onPointerCancel={() => setMagnifierPos(null)}
                  className={`w-fit mx-auto relative bg-white border border-[#DCD9CE] rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden ${
                    magnifierEnabled ? 'cursor-crosshair touch-none' : ''
                  }`}
                >
                  <div className="px-3.5 sm:px-5 py-1.5 bg-[#FAF9F5] border-b border-[#EFECE4] flex items-center justify-between text-[11px] text-[#6B6B74]">
                    <span className="font-mono tabular-nums font-medium">
                      পৃষ্ঠা {currentPage} / {numPages}
                    </span>
                    <span className="truncate max-w-[60%] text-[10px] tracking-wide uppercase">
                      {activeChapterInfo
                        ? activeChapterInfo.chapter.titleBn
                        : bookMeta.shortTitle}
                    </span>
                  </div>

                  <div className="relative">
                    <canvas ref={canvasRef} className="block" />

                    {/* Subtle Security License Watermark Overlay */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                    >
                      <div className="-rotate-24 text-slate-900/[0.055] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
                        {currentWatermarkText}
                      </div>
                    </div>

                    {/* High-Resolution Magnifying Glass Loupe */}
                    {magnifierEnabled && magnifierPos && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute z-20 rounded-full border-[3px] border-[#0B1F4D] shadow-2xl overflow-hidden bg-white ring-2 ring-amber-400"
                        style={{
                          width: `${magnifierPos.lensSize}px`,
                          height: `${magnifierPos.lensSize}px`,
                          left: `${magnifierPos.lensX - magnifierPos.lensSize / 2}px`,
                          top: `${magnifierPos.lensY - magnifierPos.lensSize / 2}px`,
                        }}
                      >
                        <canvas
                          ref={magnifierCanvasRef}
                          className="block w-full h-full"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-2.5 h-2.5 rounded-full border border-amber-500 bg-amber-400/30" />
                        </div>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#0B1F4D]/90 text-amber-300 font-mono text-[10px] font-bold tracking-wide">
                          {magnifierPower}x
                        </div>
                      </div>
                    )}

                    {renderingPage && (
                      <div className="absolute top-2.5 right-2.5 bg-white/90 border border-slate-200 rounded px-2 py-1 text-[11px] font-mono text-slate-600 flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Rendering
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          )}

          {/* Unified Inline Editorial Prev / Next Chapter-or-Page Footer (All 3 Books) */}
          {!isInlineDigitalChapter &&
            (isIphoneBook || showEditorialFrontMatter || (!loadingPdf && !pdfError)) && (
            <nav
              aria-label="Reading navigation"
              className="mt-6 mx-auto w-full flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#DCD9CE]"
              style={{
                maxWidth: `${Math.round(Math.max(420, Math.min(1280, (isFullscreen ? 1120 : 880) * zoomMultiplier)))}px`,
              }}
            >
              {useChapterScroll && activeChapterInfo ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      goToPage(
                        activeChapterInfo.prevChapter
                          ? activeChapterInfo.prevChapter.startPage
                          : 3
                      )
                    }
                    className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded border cursor-pointer transition-colors ${
                      isFullscreen
                        ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
                        : 'bg-white hover:bg-[#FAF9F5] border-[#DCD9CE] text-[#18181B]'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="truncate max-w-[160px] sm:max-w-[220px]">
                      {activeChapterInfo.prevChapter
                        ? `পূর্ববর্তী: অধ্যায় ${activeChapterInfo.prevChapter.number}`
                        : 'সূচিপত্রে ফিরুন'}
                    </span>
                  </button>

                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isFullscreen ? 'text-slate-400' : 'text-[#6B6B74]'
                    }`}
                  >
                    {currentPage} / {numPages}
                  </span>

                  {activeChapterInfo.nextChapter &&
                  (hasUnlockedFull ||
                    activeChapterInfo.nextChapter.startPage <= maxAllowedPage) ? (
                    <button
                      type="button"
                      onClick={() => goToPage(activeChapterInfo.nextChapter!.startPage)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white cursor-pointer transition-opacity hover:opacity-92"
                      style={{ backgroundColor: bookMeta.accentColor }}
                    >
                      <span className="truncate max-w-[160px] sm:max-w-[220px]">
                        পরবর্তী: অধ্যায় {activeChapterInfo.nextChapter.number}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : activeChapterInfo.nextChapter ? (
                    <span
                      className={`text-xs inline-flex items-center gap-1 ${
                        isFullscreen ? 'text-slate-400' : 'text-[#6B6B74]'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>পরবর্তী অধ্যায় লক করা</span>
                    </span>
                  ) : isSoftwareBook ? (
                    <button
                      type="button"
                      onClick={() => openSoftwareBonusInline('sw13')}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white cursor-pointer"
                      style={{ backgroundColor: bookMeta.accentColor }}
                    >
                      <span>পরবর্তী: অধ্যায় ১৩</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : !isIphoneBook ? (
                    <button
                      type="button"
                      onClick={openCh19Inline}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white cursor-pointer"
                      style={{ backgroundColor: bookMeta.accentColor }}
                    >
                      <span>পরবর্তী: অধ্যায় ১৯</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => goToPage(3)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white cursor-pointer"
                      style={{ backgroundColor: bookMeta.accentColor }}
                    >
                      <span>সূচিপত্র দেখুন</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => {
                      setShowOriginalFrontMatter(false);
                      goToPage(currentPage - 1);
                    }}
                    className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded border disabled:opacity-40 cursor-pointer transition-colors ${
                      isFullscreen
                        ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
                        : 'bg-white hover:bg-[#FAF9F5] border-[#DCD9CE] text-[#18181B]'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>পূর্ববর্তী</span>
                  </button>

                  <span
                    className={`text-xs font-mono tabular-nums ${
                      isFullscreen ? 'text-slate-400' : 'text-[#6B6B74]'
                    }`}
                  >
                    {currentPage} / {numPages}
                  </span>

                  <button
                    type="button"
                    disabled={!canGoNextNav}
                    onClick={handleNextNav}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded text-white disabled:opacity-40 cursor-pointer transition-opacity hover:opacity-92"
                    style={{ backgroundColor: bookMeta.accentColor }}
                  >
                    <span>
                      {isIphoneBook && currentPage === 1
                        ? 'ভূমিকা পড়ুন'
                        : currentPage === 2
                        ? 'সূচিপত্র দেখুন'
                        : isSoftwareBook && hasUnlockedFull && currentPage >= numPages
                        ? 'পরবর্তী: অধ্যায় ১৩'
                        : !isSoftwareBook && !isIphoneBook && hasUnlockedFull && currentPage >= numPages
                        ? 'পরবর্তী: অধ্যায় ১৯'
                        : 'পরবর্তী'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Floating Zoom Badge during active 2-finger pinch */}
          {pinchPreviewZoom !== null && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-3.5 py-1.5 rounded-full bg-slate-900/90 text-white font-mono text-xs font-bold shadow-lg border border-slate-700 tabular-nums">
              {Math.round(pinchPreviewZoom * 100)}%
            </div>
          )}

          {/* Floating Hint when Magnifier Mode is active & waiting for hover/drag */}
          {!isIphoneBook && !showEditorialFrontMatter && magnifierEnabled && !magnifierPos && !loadingPdf && !pdfError && (
            <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 py-1.5 rounded-full bg-[#0B1F4D]/90 text-white text-[11px] font-medium shadow-lg flex items-center gap-1.5 whitespace-nowrap">
              <ScanSearch className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                Magnifier {magnifierPower}x ON — Move mouse or drag finger on page
              </span>
            </div>
          )}

          {/* Free Sample Upgrade Banner on Last Sample Page */}
          {!hasUnlockedFull && currentPage >= activeSampleEndPage && (
            <div
              className={`mt-5 mx-auto max-w-xl w-full text-white rounded-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isIphoneBook
                  ? 'bg-[#1E3A5F]'
                  : isSoftwareBook
                  ? 'bg-[#062E2B]'
                  : 'bg-[#0B1F4D]'
              }`}
            >
              <div>
                <h4 className="text-sm font-bold">
                  {isIphoneBook
                    ? 'Free Sample Ends After Chapter 1'
                    : `Free Sample Ends at Page ${FREE_SAMPLE_END_PAGE}`}
                </h4>
                <p
                  className={`text-xs mt-0.5 ${
                    isIphoneBook
                      ? 'text-amber-100'
                      : isSoftwareBook
                      ? 'text-emerald-100'
                      : 'text-blue-100'
                  }`}
                >
                  {bookMeta.sampleEndHint}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSampleMode(false)}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-semibold border border-white/30 rounded hover:bg-white/10 cursor-pointer"
                >
                  Have Token
                </button>
                <button
                  type="button"
                  onClick={() => onBuyBook(activeBookId)}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold bg-white text-slate-900 rounded hover:bg-slate-100 cursor-pointer"
                >
                  Buy Full Book
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Compact Controls when Toolbars are Hidden in Pure Full-Screen */}
      {isFullscreen && immersiveChromeHidden && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur-md border border-slate-700 text-white rounded-full px-3 py-1.5 flex items-center gap-2 shadow-xl pb-safe">
          <button
            type="button"
            disabled={!canGoPrevNav}
            onClick={handlePrevNav}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            aria-label={isInlineDigitalChapter ? 'Previous chapter' : 'Previous page'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums px-1.5 whitespace-nowrap">
            {inlineNavStatusLabel || `${currentPage} / ${numPages}`}
          </span>
          <button
            type="button"
            disabled={!canGoNextNav}
            onClick={handleNextNav}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-full hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
            aria-label={isInlineDigitalChapter ? 'Next chapter' : 'Next page'}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-slate-700" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setImmersiveChromeHidden(false)}
            className="min-h-[36px] inline-flex items-center gap-1 px-2 text-xs font-medium hover:bg-slate-800 rounded-full cursor-pointer"
            title="Show Controls"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Bars</span>
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="min-h-[36px] inline-flex items-center gap-1 px-2 text-xs font-medium text-blue-300 hover:bg-slate-800 rounded-full cursor-pointer"
            title="Exit Full Screen"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Bottom Page Navigation Bar */}
      {showToolbars && (
        <div
          className={`md:hidden border-t px-3 py-2 pb-safe flex items-center justify-between gap-2 shrink-0 ${
            isFullscreen
              ? 'bg-slate-900/95 border-slate-800 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <button
            type="button"
            disabled={!canGoPrevNav}
            onClick={handlePrevNav}
            className={`min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold border rounded disabled:opacity-40 cursor-pointer ${
              isFullscreen
                ? 'border-slate-700 bg-slate-800 active:bg-slate-700 text-white'
                : 'border-slate-200 bg-slate-50 active:bg-slate-100 text-slate-900'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>

          {inlineNavStatusLabel ? (
            <span
              className={`px-2.5 py-1.5 text-xs font-mono font-semibold tabular-nums whitespace-nowrap rounded border ${
                isFullscreen
                  ? 'border-slate-700 bg-slate-800 text-amber-300'
                  : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              {inlineNavStatusLabel}
            </span>
          ) : (
            <form
              onSubmit={handleJumpSubmit}
              className="flex items-center gap-1.5 text-xs font-mono"
            >
              <input
                type="text"
                inputMode="numeric"
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                className={`w-12 text-center py-1.5 border rounded text-xs font-mono tabular-nums ${
                  isFullscreen
                    ? 'border-slate-700 bg-slate-800 text-white'
                    : 'border-slate-300 bg-white text-slate-900'
                }`}
                aria-label="Mobile page number"
              />
              <span
                className={`tabular-nums ${
                  isFullscreen ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                / {numPages}
              </span>
            </form>
          )}

          <button
            type="button"
            disabled={!canGoNextNav}
            onClick={handleNextNav}
            className={`min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold border rounded disabled:opacity-40 cursor-pointer ${
              isFullscreen
                ? 'border-slate-700 bg-slate-800 active:bg-slate-700 text-white'
                : 'border-slate-200 bg-slate-50 active:bg-slate-100 text-slate-900'
            }`}
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
      <SmdComponentsGuideModal
        open={smdGuideOpen}
        initialQuery={smdInitialQuery}
        onClose={() => {
          setSmdGuideOpen(false);
          setSmdInitialQuery('');
        }}
      />
      <CustomChapterReaderModal
        chapter={activeCustomChapter}
        bookLabel={bookMeta.shortTitle}
        accentColor={bookMeta.accentColor}
        hasUnlockedFull={hasUnlockedFull}
        onUnlockClick={() => setIsSampleMode(false)}
        onClose={() => setActiveCustomChapter(null)}
      />
      <UniversalBookSearchModal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        allCustomChapters={allCustomChapters}
        canAccessBook={(bid) => canTokenAccessBook(activeToken, bid)}
        isBookFree={(bid) => Boolean(freeBooks?.[bid])}
        onJumpBuiltIn={(targetBookId, page) => {
          const targetUnlocked =
            Boolean(freeBooks?.[targetBookId]) ||
            canTokenAccessBook(activeToken, targetBookId);
          const sampleEnd =
            targetBookId === IPHONE_BOOK_ITEM_ID
              ? IPHONE_FREE_SAMPLE_END_PAGE
              : FREE_SAMPLE_END_PAGE;
          setShortChapterOpen(false);
          setActiveBonusChapterId(null);
          setActiveSwBonusChapterId(null);
          if (targetBookId !== activeBookId) {
            setActiveBookId(targetBookId);
            setZoomMultiplier(1);
            setShowOriginalFrontMatter(false);
            setMagnifierEnabled(false);
          }
          if (!targetUnlocked && page > sampleEnd) {
            setIsSampleMode(false);
            setCurrentPage(page);
            setPageJumpInput(String(page));
            return;
          }
          setCurrentPage(page);
          setPageJumpInput(String(page));
          viewportScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSmdGuide={(filterQuery) => {
          setReadChapterIds(markChapterAsRead(BUILT_IN_SMD_CHAPTER_KEY));
          setSmdInitialQuery(filterQuery);
          setSmdGuideOpen(true);
        }}
        onOpenShortChapter={openCh19Inline}
        onOpenBonusChapter={openHardwareBonusInline}
        onOpenSoftwareBonusChapter={openSoftwareBonusInline}
        onOpenCustomChapter={(ch) => {
          setReadChapterIds(markChapterAsRead(ch.id));
          setActiveCustomChapter(ch);
        }}
      />
    </div>
  );
};
