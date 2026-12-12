import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  List,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  verifyAndConsumeToken,
  normalizeTokenCode,
} from '../services/storeService';
import {
  BOOK_CHAPTERS,
  FREE_SAMPLE_END_PAGE,
  PDF_ASSET_URL,
  TOTAL_BOOK_PAGES,
  type AccessTokenRecord,
} from '../types/bookStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const BASE_PREFIX = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
const PDFJS_ASSET_BASE = `${BASE_PREFIX}pdfjs/`;

// Cap total backing canvas pixels (~12MP) to stay safe on iOS/Android GPU memory limits
const MAX_CANVAS_PIXELS = 12_000_000;

interface PdfReaderProps {
  initialToken: string;
  initialSampleMode: boolean;
  initialPage?: number;
  onBuyBook: () => void;
  onBackToStore: () => void;
}

export const PdfReader: React.FC<PdfReaderProps> = ({
  initialToken,
  initialSampleMode,
  initialPage = 1,
  onBuyBook,
  onBackToStore,
}) => {
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [activeToken, setActiveToken] = useState<AccessTokenRecord | null>(null);
  const [isSampleMode, setIsSampleMode] = useState(initialSampleMode);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(TOTAL_BOOK_PAGES);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageJumpInput, setPageJumpInput] = useState(String(initialPage));
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);
  const viewportScrollRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const hasUnlockedFull = Boolean(activeToken);
  const canReadCurrent = hasUnlockedFull || isSampleMode;

  const handleVerifyToken = useCallback(async (rawCode: string) => {
    const cleaned = normalizeTokenCode(rawCode);
    if (!cleaned) {
      setVerifyError('Please enter your Access Token.');
      return;
    }
    setVerifying(true);
    setVerifyError('');
    try {
      const result = await verifyAndConsumeToken(cleaned);
      if (!result.valid || !result.token) {
        setVerifyError(result.reason || 'Token verification failed.');
        return;
      }
      setActiveToken(result.token);
      setIsSampleMode(false);
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'Unable to verify access token.'
      );
    } finally {
      setVerifying(false);
    }
  }, []);

  // Automatically verify if initialToken was supplied via URL or My Orders
  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      void handleVerifyToken(initialToken);
    }
  }, [initialToken, handleVerifyToken]);

  useEffect(() => {
    if (initialSampleMode && !activeToken) {
      setIsSampleMode(true);
      setCurrentPage(Math.min(FREE_SAMPLE_END_PAGE, Math.max(1, initialPage)));
    }
  }, [initialSampleMode, initialPage, activeToken]);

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
  }, [canReadCurrent, sidebarOpen]);

  // Load PDF document once access (sample or verified token) is granted
  useEffect(() => {
    if (!canReadCurrent || pdfDoc) return;
    let cancelled = false;
    setLoadingPdf(true);
    setPdfError('');

    const loadingTask = pdfjsLib.getDocument({
      url: PDF_ASSET_URL,
      cMapUrl: `${PDFJS_ASSET_BASE}cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${PDFJS_ASSET_BASE}standard_fonts/`,
      wasmUrl: `${PDFJS_ASSET_BASE}wasm/`,
      // Render embedded font glyphs directly as crisp canvas vector paths so
      // Android/iOS browser font sanitizers never mangle Bengali conjuncts.
      disableFontFace: true,
    });
    loadingTask.promise
      .then((doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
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
    };
  }, [canReadCurrent, pdfDoc]);

  // Compute exact fit-to-width PDF scale (capped sensibly on wide desktop monitors)
  const fitScale = useMemo(() => {
    const horizontalPadding = containerWidth < 640 ? 16 : 48;
    const availableWidth = Math.max(240, containerWidth - horizontalPadding);
    const rawFit = availableWidth / Math.max(1, pageBaseWidth);
    if (containerWidth >= 900) {
      return Math.min(rawFit, 1.35);
    }
    return rawFit;
  }, [containerWidth, pageBaseWidth]);

  const effectiveScale = useMemo(() => {
    return Math.max(0.35, Math.min(4, fitScale * zoomMultiplier));
  }, [fitScale, zoomMultiplier]);

  // Clamp current page in sample mode
  const maxAllowedPage = hasUnlockedFull ? numPages : FREE_SAMPLE_END_PAGE;

  // Render active page on canvas at high DPI with exact proportional width/height
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || !canReadCurrent) return;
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
          canvas,
        });
        renderTaskRef.current = task;
        return task.promise;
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
  }, [pdfDoc, currentPage, effectiveScale, canReadCurrent, maxAllowedPage, pageBaseWidth]);

  // Scroll page back to top smoothly when turning pages
  const goToPage = useCallback(
    (targetPage: number) => {
      const clamped = Math.max(1, Math.min(maxAllowedPage, targetPage));
      setCurrentPage(clamped);
      viewportScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [maxAllowedPage]
  );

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
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowLeft') {
        goToPage(currentPage - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canReadCurrent, currentPage, goToPage]);

  const toggleFullscreen = async () => {
    if (!readerContainerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await readerContainerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageJumpInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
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
      <section className="max-w-xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-md bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Access Token PDF Reader
              </h2>
              <p className="text-xs text-slate-500">
                Android Mobile Hardware & Schematic Repair (308 Pages)
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            বইটি সম্পূর্ণ পড়তে আপনার ইস্যুকৃত Access Token কোডটি নিচে লিখুন। এখনো
            টোকেন না থাকলে আগে ফ্রি স্যাম্পল (পৃষ্ঠা ১–৬) পড়ে দেখতে পারেন।
          </p>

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
              <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{verifyError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="w-full inline-flex items-center justify-center gap-2 py-3 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white font-semibold rounded-md transition-colors cursor-pointer"
            >
              {verifying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>Verify Token & Open Full Book</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsSampleMode(true);
                setCurrentPage(1);
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Try Free Sample (Pages 1–6)</span>
            </button>

            <button
              type="button"
              onClick={onBuyBook}
              className="font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              Need an Access Token? Buy Now
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div
      ref={readerContainerRef}
      className="flex flex-col h-[calc(100dvh-4rem)] bg-slate-100 relative"
    >
      {/* Top Reader Toolbar */}
      <div className="bg-white border-b border-slate-200 px-2.5 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle 18 Chapters Index"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 cursor-pointer shrink-0"
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Chapters</span>
          </button>

          {hasUnlockedFull && activeToken ? (
            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-mono font-semibold text-slate-900 truncate max-w-[125px] sm:max-w-none">
                {activeToken.tokenCode}
              </span>
              <span className="hidden md:inline text-slate-500">
                · {activeToken.label}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <span className="font-semibold text-amber-700 truncate">
                Sample (1–{FREE_SAMPLE_END_PAGE})
              </span>
              <button
                type="button"
                onClick={() => setIsSampleMode(false)}
                className="text-blue-700 font-semibold hover:underline cursor-pointer shrink-0"
              >
                Token
              </button>
            </div>
          )}
        </div>

        {/* Center Page Navigation (Desktop/Tablet) */}
        <div className="hidden md:flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form
            onSubmit={handleJumpSubmit}
            className="flex items-center gap-1.5 text-xs font-mono"
          >
            <input
              type="text"
              inputMode="numeric"
              value={pageJumpInput}
              onChange={(e) => setPageJumpInput(e.target.value)}
              className="w-12 text-center py-1 border border-slate-300 rounded text-xs font-mono tabular-nums"
              aria-label="Page number"
            />
            <span className="text-slate-500 tabular-nums">/ {numPages}</span>
          </form>

          <button
            type="button"
            disabled={currentPage >= maxAllowedPage}
            onClick={() => goToPage(currentPage + 1)}
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Zoom & Exit Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setZoomMultiplier((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
            }
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-600 w-10 text-center tabular-nums">
            {Math.round(zoomMultiplier * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoomMultiplier((z) => Math.min(3, Number((z + 0.25).toFixed(2))))
            }
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {zoomMultiplier !== 1 && (
            <button
              type="button"
              onClick={handleResetFit}
              title="Reset to Fit Screen Width"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Fit</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:inline-flex p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Main Reader Split Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Mobile Backdrop for Chapter Drawer */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="md:hidden fixed inset-0 z-20 bg-slate-900/40"
            aria-hidden="true"
          />
        )}

        {/* Chapter Quick-Jump Sidebar (Overlay Drawer on Mobile, Split Column on Desktop) */}
        {sidebarOpen && (
          <aside className="fixed md:static inset-y-0 left-0 z-30 w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-0 shadow-2xl md:shadow-none">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-600">
                18 Chapters Index
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="md:hidden p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Close chapters"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto reader-scroll divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => handleSelectChapter(1)}
                className={`w-full text-left px-4 py-2.5 text-xs hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between ${
                  currentPage <= 4 ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700'
                }`}
              >
                <span>Cover & Table of Contents</span>
                <span className="font-mono text-[11px] text-slate-400">P.1</span>
              </button>
              {BOOK_CHAPTERS.map((ch) => {
                const locked = !hasUnlockedFull && ch.startPage > FREE_SAMPLE_END_PAGE;
                const isActive =
                  currentPage >= ch.startPage &&
                  (BOOK_CHAPTERS.find((next) => next.startPage > ch.startPage)
                    ?.startPage ?? numPages + 1) > currentPage;

                return (
                  <button
                    key={ch.number}
                    type="button"
                    disabled={locked}
                    onClick={() => handleSelectChapter(ch.startPage)}
                    className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-start justify-between gap-2 ${
                      locked
                        ? 'opacity-50 cursor-not-allowed bg-slate-50/60'
                        : 'hover:bg-slate-50 cursor-pointer'
                    } ${isActive ? 'bg-blue-50 text-blue-900 font-semibold' : 'text-slate-800'}`}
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
                );
              })}
            </div>
          </aside>
        )}

        {/* PDF Canvas Viewport: block overflow-auto allows true 2D panning when zoomed */}
        <div
          ref={viewportScrollRef}
          className="flex-1 overflow-auto touch-pan-x touch-pan-y reader-scroll px-2 py-3 sm:p-6 select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          {loadingPdf && (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-7 h-7 animate-spin text-[#0B1F4D]" />
              <span className="text-sm font-medium">
                Loading Training Manual ({numPages} Pages)...
              </span>
            </div>
          )}

          {pdfError && (
            <div className="my-10 mx-auto max-w-md bg-white border border-rose-200 rounded-md p-5 text-center">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto mb-2" />
              <p className="text-sm text-rose-800">{pdfError}</p>
            </div>
          )}

          {!loadingPdf && !pdfError && (
            <div className="w-fit mx-auto relative bg-white border border-slate-300 shadow-sm">
              <canvas ref={canvasRef} className="block" />

              {/* Subtle Security License Watermark Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
              >
                <div className="-rotate-24 text-slate-900/[0.06] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
                  {hasUnlockedFull && activeToken
                    ? `LICENSED · ${activeToken.tokenCode} · ${activeToken.label}`
                    : 'FREE SAMPLE PREVIEW · AL AMIN HARDWARE ACADEMY'}
                </div>
              </div>

              {renderingPage && (
                <div className="absolute top-2.5 right-2.5 bg-white/90 border border-slate-200 rounded px-2 py-1 text-[11px] font-mono text-slate-600 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Rendering
                </div>
              )}
            </div>
          )}

          {/* Free Sample Upgrade Banner on Last Sample Page */}
          {!hasUnlockedFull && currentPage >= FREE_SAMPLE_END_PAGE && (
            <div className="mt-5 mx-auto max-w-xl w-full bg-[#0B1F4D] text-white rounded-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold">
                  Free Sample Ends at Page {FREE_SAMPLE_END_PAGE}
                </h4>
                <p className="text-xs text-blue-100 mt-0.5">
                  বাকি ৩০২ পৃষ্ঠা (PMIC, BGA Reballing, Network, CPU ও Schematic
                  Net Name) পড়তে বইটি কিনে Access Token নিন।
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSampleMode(false)}
                  className="px-3.5 py-2 text-xs font-semibold border border-blue-300/40 rounded hover:bg-white/10 cursor-pointer"
                >
                  Have Token
                </button>
                <button
                  type="button"
                  onClick={onBuyBook}
                  className="px-4 py-2 text-xs font-semibold bg-white text-[#0B1F4D] rounded hover:bg-blue-50 cursor-pointer"
                >
                  Buy Full Book
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom Page Navigation Bar */}
      <div className="md:hidden bg-white border-t border-slate-200 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => goToPage(currentPage - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded bg-slate-50 active:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Prev</span>
        </button>

        <form
          onSubmit={handleJumpSubmit}
          className="flex items-center gap-1.5 text-xs font-mono"
        >
          <input
            type="text"
            inputMode="numeric"
            value={pageJumpInput}
            onChange={(e) => setPageJumpInput(e.target.value)}
            className="w-12 text-center py-1 border border-slate-300 rounded text-xs font-mono tabular-nums"
            aria-label="Mobile page number"
          />
          <span className="text-slate-500 tabular-nums">/ {numPages}</span>
        </form>

        <button
          type="button"
          disabled={currentPage >= maxAllowedPage}
          onClick={() => goToPage(currentPage + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded bg-slate-50 active:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
