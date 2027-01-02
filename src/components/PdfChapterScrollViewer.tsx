import React, { useEffect, useRef, useState } from 'react';
import type * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { Loader2 } from 'lucide-react';

// Cap total backing canvas pixels (~10MP) per sheet in scroll mode for safe mobile RAM usage
const MAX_SCROLL_CANVAS_PIXELS = 10_000_000;

interface PdfSheetItemProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoomMultiplier: number;
  isFullscreen: boolean;
  watermarkText: string;
  scrollRoot: HTMLElement | null;
  onBecomeVisible: (pageNumber: number) => void;
}

const PdfSheetItem: React.FC<PdfSheetItemProps> = ({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoomMultiplier,
  isFullscreen,
  watermarkText,
  scrollRoot,
  onBecomeVisible,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inView, setInView] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [hasRendered, setHasRendered] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(595 / 842);

  // Lazy-render canvas when near viewport and release backing buffer when far away
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
      },
      {
        root: scrollRoot,
        rootMargin: '700px 0px 700px 0px',
        threshold: 0.01,
      }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) {
          onBecomeVisible(pageNumber);
        }
      },
      {
        root: scrollRoot,
        rootMargin: '-25% 0px -55% 0px',
        threshold: 0.01,
      }
    );

    loadObserver.observe(el);
    activeObserver.observe(el);
    return () => {
      loadObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [scrollRoot, pageNumber, onBecomeVisible]);

  useEffect(() => {
    if (!inView) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;
    setRendering(true);

    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (cancelled || !canvasRef.current) return;
        const naturalVp = page.getViewport({ scale: 1 });
        if (naturalVp.width > 0 && naturalVp.height > 0) {
          setAspectRatio(naturalVp.width / naturalVp.height);
        }

        const horizontalPadding =
          containerWidth < 640 ? (isFullscreen ? 8 : 16) : isFullscreen ? 32 : 48;
        const availableWidth = Math.max(240, containerWidth - horizontalPadding);
        const baseTargetWidth = Math.min(availableWidth, isFullscreen ? 1120 : 880);
        const cssWidth = Math.max(
          240,
          Math.round(
            zoomMultiplier <= 1
              ? Math.min(availableWidth, baseTargetWidth * zoomMultiplier)
              : baseTargetWidth * zoomMultiplier
          )
        );
        const scale = cssWidth / Math.max(1, naturalVp.width);
        const viewport = page.getViewport({ scale });
        const cssHeight = Math.max(1, Math.round(viewport.height));

        const nativeDpr = window.devicePixelRatio || 1;
        const minSharpDpr = 1400 / Math.max(1, viewport.width);
        let renderDpr = Math.min(Math.max(nativeDpr, minSharpDpr, 1.8), 3.25);
        const rawPixels = viewport.width * renderDpr * (viewport.height * renderDpr);
        if (rawPixels > MAX_SCROLL_CANVAS_PIXELS) {
          renderDpr = Math.max(
            1,
            Math.sqrt(MAX_SCROLL_CANVAS_PIXELS / (viewport.width * viewport.height))
          );
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * renderDpr);
        canvas.height = Math.floor(viewport.height * renderDpr);
        canvas.style.width = `${Math.round(viewport.width)}px`;
        canvas.style.height = `${cssHeight}px`;

        ctx.setTransform(renderDpr, 0, 0, renderDpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        renderTask = page.render({ canvasContext: ctx, viewport });
        return renderTask.promise.then(() => {
          if (!cancelled) {
            setHasRendered(true);
          }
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
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [inView, pdfDoc, pageNumber, containerWidth, zoomMultiplier, isFullscreen]);

  const maxSheetWidth = Math.round(Math.max(320, Math.min(1800, (isFullscreen ? 1120 : 880) * zoomMultiplier)));

  return (
    <article
      ref={hostRef}
      data-pdf-page={pageNumber}
      className="mx-auto w-full bg-white border border-[#DCD9CE] rounded-lg shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden relative"
      style={{ maxWidth: `${maxSheetWidth}px` }}
    >
      {/* Subtle running page label mirroring Book 03 editorial sheets */}
      <div className="px-3.5 sm:px-5 py-1.5 bg-[#FAF9F5] border-b border-[#EFECE4] flex items-center justify-between text-[11px] text-[#6B6B74]">
        <span className="font-mono tabular-nums font-medium">পৃষ্ঠা {pageNumber}</span>
        {rendering && !hasRendered ? (
          <span className="inline-flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            লোড হচ্ছে...
          </span>
        ) : (
          <span className="text-[10px] tracking-wide uppercase">Al Amin Academy</span>
        )}
      </div>

      <div
        className="relative block bg-white overflow-x-auto"
        style={!hasRendered ? { aspectRatio: String(aspectRatio) } : undefined}
      >
        <canvas ref={canvasRef} className="block mx-auto shrink-0" />

        {!hasRendered && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[#71717A] bg-[#FAF9F5]/60">
            <Loader2 className="w-5 h-5 animate-spin text-[#52525B]" />
            <span className="text-xs font-mono tabular-nums">Page {pageNumber}</span>
          </div>
        )}

        {/* Subtle Security License Watermark Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <div className="-rotate-24 text-slate-900/[0.05] font-mono text-xs sm:text-base font-bold tracking-widest uppercase whitespace-nowrap select-none">
            {watermarkText}
          </div>
        </div>
      </div>
    </article>
  );
};

interface PdfChapterScrollViewerProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  startPage: number;
  endPage: number;
  chapterLabel: string;
  chapterTitleBn: string;
  chapterTitleEn: string;
  chapterCategory?: string;
  accentColor: string;
  containerWidth: number;
  zoomMultiplier: number;
  isFullscreen: boolean;
  watermarkText: string;
  scrollRoot: HTMLElement | null;
  onActivePageChange: (pageNumber: number) => void;
}

export const PdfChapterScrollViewer: React.FC<PdfChapterScrollViewerProps> = ({
  pdfDoc,
  startPage,
  endPage,
  chapterLabel,
  chapterTitleBn,
  chapterTitleEn,
  chapterCategory,
  accentColor,
  containerWidth,
  zoomMultiplier,
  isFullscreen,
  watermarkText,
  scrollRoot,
  onActivePageChange,
}) => {
  const safeStart = Math.max(1, startPage);
  const safeEnd = Math.max(safeStart, endPage);
  const pageNumbers: number[] = [];
  for (let p = safeStart; p <= safeEnd; p++) {
    pageNumbers.push(p);
  }
  const totalInRange = pageNumbers.length;
  const maxWidthPx = Math.round(Math.max(320, Math.min(1280, (isFullscreen ? 1120 : 880) * zoomMultiplier)));

  return (
    <div className="w-full space-y-5">
      {/* Editorial Chapter Intro Header Card matching Book 03 */}
      <header
        className="mx-auto w-full bg-white border border-[#DCD9CE] rounded-lg px-5 py-5 sm:px-8 sm:py-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
        style={{ maxWidth: `${maxWidthPx}px` }}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6B74] font-medium mb-2">
          <span style={{ color: accentColor }} className="font-semibold">
            {chapterLabel}
          </span>
          {chapterCategory && (
            <>
              <span aria-hidden="true">·</span>
              <span>{chapterCategory}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            পৃষ্ঠা {safeStart}–{safeEnd} ({totalInRange} পৃষ্ঠা)
          </span>
        </div>
        <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#18181B] leading-snug">
          {chapterTitleBn}
        </h2>
        {chapterTitleEn && (
          <p className="text-xs sm:text-[13px] text-[#52525B] mt-1">{chapterTitleEn}</p>
        )}
      </header>

      {/* Stacked Continuous Chapter Sheets */}
      {pageNumbers.map((pageNum) => (
        <PdfSheetItem
          key={`${pdfDoc.fingerprints[0] || 'doc'}-${pageNum}`}
          pdfDoc={pdfDoc}
          pageNumber={pageNum}
          containerWidth={containerWidth}
          zoomMultiplier={zoomMultiplier}
          isFullscreen={isFullscreen}
          watermarkText={watermarkText}
          scrollRoot={scrollRoot}
          onBecomeVisible={onActivePageChange}
        />
      ))}
    </div>
  );
};
