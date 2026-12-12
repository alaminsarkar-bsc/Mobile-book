import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  const [scale, setScale] = useState(1.25);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);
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

  // Load PDF document once access (sample or verified token) is granted
  useEffect(() => {
    if (!canReadCurrent || pdfDoc) return;
    let cancelled = false;
    setLoadingPdf(true);
    setPdfError('');

    const loadingTask = pdfjsLib.getDocument({ url: PDF_ASSET_URL });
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

  // Clamp current page in sample mode
  const maxAllowedPage = hasUnlockedFull ? numPages : FREE_SAMPLE_END_PAGE;

  // Render active page on canvas at high DPI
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
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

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
  }, [pdfDoc, currentPage, scale, canReadCurrent, maxAllowedPage]);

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
        setCurrentPage((p) => Math.min(maxAllowedPage, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canReadCurrent, maxAllowedPage]);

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
      setCurrentPage(Math.max(1, Math.min(maxAllowedPage, parsed)));
    }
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
      className="flex flex-col h-[calc(100vh-4rem)] bg-slate-100"
    >
      {/* Top Reader Toolbar */}
      <div className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle 18 Chapters Index"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-200 cursor-pointer"
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Chapters</span>
          </button>

          {hasUnlockedFull && activeToken ? (
            <div className="flex items-center gap-2 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-mono font-semibold text-slate-900">
                {activeToken.tokenCode}
              </span>
              <span className="hidden md:inline text-slate-500">
                · {activeToken.label}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-amber-700">
                Free Sample Preview (Pages 1–{FREE_SAMPLE_END_PAGE})
              </span>
              <button
                type="button"
                onClick={() => setIsSampleMode(false)}
                className="text-blue-700 font-semibold hover:underline cursor-pointer"
              >
                Enter Token
              </button>
            </div>
          )}
        </div>

        {/* Center Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5 text-xs font-mono">
            <input
              type="text"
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
            onClick={() =>
              setCurrentPage((p) => Math.min(maxAllowedPage, p + 1))
            }
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Zoom & Exit Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.65, Number((s - 0.15).toFixed(2))))}
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-600 w-11 text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            className="p-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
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
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Main Reader Split Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Chapter Quick-Jump Sidebar */}
        {sidebarOpen && (
          <aside className="w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-0">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-600">
                18 Chapters Index
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="sm:hidden p-1 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto reader-scroll divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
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
                    onClick={() => setCurrentPage(ch.startPage)}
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

        {/* PDF Canvas Viewport */}
        <div
          className="flex-1 overflow-auto reader-scroll p-4 sm:p-8 flex flex-col items-center relative select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          {loadingPdf && (
            <div className="my-auto flex flex-col items-center gap-3 text-slate-600">
              <Loader2 className="w-7 h-7 animate-spin text-[#0B1F4D]" />
              <span className="text-sm font-medium">
                Loading Training Manual ({numPages} Pages)...
              </span>
            </div>
          )}

          {pdfError && (
            <div className="my-auto max-w-md bg-white border border-rose-200 rounded-md p-5 text-center">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto mb-2" />
              <p className="text-sm text-rose-800">{pdfError}</p>
            </div>
          )}

          {!loadingPdf && !pdfError && (
            <div className="relative bg-white border border-slate-300 shadow-sm">
              <canvas ref={canvasRef} className="block max-w-full h-auto" />

              {/* Subtle Security License Watermark Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
              >
                <div className="-rotate-24 text-slate-900/[0.06] font-mono text-sm sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
                  {hasUnlockedFull && activeToken
                    ? `LICENSED · ${activeToken.tokenCode} · ${activeToken.label}`
                    : 'FREE SAMPLE PREVIEW · AL AMIN HARDWARE ACADEMY'}
                </div>
              </div>

              {renderingPage && (
                <div className="absolute top-3 right-3 bg-white/90 border border-slate-200 rounded px-2 py-1 text-[11px] font-mono text-slate-600 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Rendering
                </div>
              )}
            </div>
          )}

          {/* Free Sample Upgrade Banner on Last Sample Page */}
          {!hasUnlockedFull && currentPage >= FREE_SAMPLE_END_PAGE && (
            <div className="mt-6 max-w-xl w-full bg-[#0B1F4D] text-white rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
    </div>
  );
};
