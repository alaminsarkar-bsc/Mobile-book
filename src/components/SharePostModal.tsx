import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import { formatSupportContact } from '../types/bookStore';

export interface SharePostPayload {
  typeLabel: string;
  title: string;
  subtitle?: string;
  description?: string;
  priceBdt: number;
  priceLabel?: string;
  regularPriceBdt?: number;
  badgeText?: string;
  metaLine?: string;
  imageUrl?: string;
  pathQuery: string;
  whatsappNumber?: string;
  referrerUid?: string;
}

const PUBLIC_SITE_ORIGIN = 'https://unlocka2z.pages.dev';

export function buildPublicShareUrl(pathQuery: string): string {
  if (typeof window === 'undefined') return `${PUBLIC_SITE_ORIGIN}${pathQuery}`;
  const host = window.location.hostname.toLowerCase();
  const isNonPublicHost =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.local') ||
    host.endsWith('.run.app');
  const origin = isNonPublicHost ? PUBLIC_SITE_ORIGIN : window.location.origin;
  const normalized =
    pathQuery.startsWith('?') || pathQuery.startsWith('/')
      ? pathQuery
      : `/${pathQuery}`;
  return `${origin}${normalized}`;
}

export function buildDefaultCaption(
  payload: SharePostPayload,
  shareUrl: string
): string {
  const contact = formatSupportContact(payload.whatsappNumber);
  const customLabel = (payload.priceLabel || '').trim();
  const priceLine = customLabel
    ? `সার্ভিস চার্জ: ${customLabel} (সাপোর্ট টিমে যোগাযোগ করে চার্জ জেনে নিন)`
    : payload.priceBdt <= 0
      ? 'মূল্য: FREE (সম্পূর্ণ ফ্রি)'
      : payload.regularPriceBdt && payload.regularPriceBdt > payload.priceBdt
        ? `অফার মূল্য: ৳${payload.priceBdt.toLocaleString()} (আগের মূল্য: ৳${payload.regularPriceBdt.toLocaleString()})`
        : `মূল্য: ৳${payload.priceBdt.toLocaleString()}`;

  const detail = (payload.description || payload.subtitle || '').trim();
  const clippedDetail =
    detail.length > 240 ? `${detail.slice(0, 237).trim()}...` : detail;

  const lines = [
    `${payload.typeLabel}${payload.badgeText ? ` · ${payload.badgeText}` : ''}`,
    `${payload.title}`,
  ];
  if (payload.metaLine) {
    lines.push(payload.metaLine);
  }
  if (clippedDetail) {
    lines.push('', clippedDetail);
  }
  lines.push(
    '',
    priceLine,
    `Call / WhatsApp: ${contact.displayNumber}`,
    `বিস্তারিত / অর্ডার করুন: ${shareUrl}`,
    '',
    'Al Amin Hardware Academy · UnlockA2Z'
  );
  return lines.join('\n');
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'unlocka2z-post';
}

function loadImage(src: string, crossOrigin?: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isInlineOrSameOrigin =
      src.startsWith('data:') ||
      src.startsWith('blob:') ||
      src.startsWith('/') ||
      (typeof window !== 'undefined' && src.startsWith(window.location.origin));
    if (crossOrigin && !isInlineOrSameOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const word = words[i];
    const test = `${current} ${word}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) {
        let last = lines[maxLines - 1];
        while (last.length > 0 && ctx.measureText(`${last}...`).width > maxWidth) {
          last = last.slice(0, -1).trim();
        }
        lines[maxLines - 1] = `${last}...`;
        return lines;
      }
    }
  }
  lines.push(current);
  if (lines.length > maxLines) {
    let last = lines[maxLines - 1];
    while (last.length > 0 && ctx.measureText(`${last}...`).width > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    lines[maxLines - 1] = `${last}...`;
    return lines.slice(0, maxLines);
  }
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

export async function generateSharePostPng(
  payload: SharePostPayload
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness promise rejects
    }
  }

  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const fontStack =
    '"Inter", "Noto Sans Bengali", system-ui, -apple-system, sans-serif';
  const monoStack =
    '"Inter", "Noto Sans Bengali", system-ui, -apple-system, sans-serif';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#0B1F4D');
  bg.addColorStop(0.55, '#091A42');
  bg.addColorStop(1, '#06112C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle top-right radial glow
  const glow = ctx.createRadialGradient(920, 120, 20, 920, 120, 520);
  glow.addColorStop(0, 'rgba(59, 130, 246, 0.24)');
  glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Faint blueprint schematic grid
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Outer blueprint frame
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.2)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 28, 28, size - 56, size - 56, 26);
  ctx.stroke();

  // Top Header Row
  const padX = 64;
  drawRoundedRect(ctx, padX, 58, 66, 66, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  try {
    const logo = await loadImage(brandLogoImg);
    ctx.save();
    drawRoundedRect(ctx, padX + 4, 62, 58, 58, 12);
    ctx.clip();
    drawCoverImage(ctx, logo, padX + 4, 62, 58, 58);
    ctx.restore();
  } catch {
    ctx.fillStyle = '#0B1F4D';
    ctx.font = `700 26px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.fillText('AA', padX + 33, 100);
    ctx.textAlign = 'left';
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText('Al Amin Hardware Academy', padX + 84, 88);

  ctx.fillStyle = '#93C5FD';
  ctx.font = `600 18px ${monoStack}`;
  ctx.fillText('UNLOCKA2Z · OFFICIAL POST', padX + 84, 116);

  // Right type tag in header
  const tagText = payload.typeLabel.toUpperCase();
  ctx.font = `700 18px ${monoStack}`;
  const tagW = Math.min(300, ctx.measureText(tagText).width + 36);
  const tagX = size - padX - tagW;
  drawRoundedRect(ctx, tagX, 70, tagW, 44, 10);
  ctx.fillStyle = 'rgba(59, 130, 246, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#DBEAFE';
  ctx.textAlign = 'center';
  ctx.fillText(tagText, tagX + tagW / 2, 99);
  ctx.textAlign = 'left';

  // Main Card Container (matches the website card look inside the navy frame)
  const cardX = padX;
  const cardY = 158;
  const cardW = size - padX * 2;
  const cardH = 786;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clip inner card
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.clip();

  // Top Media / Cover Banner (height 370)
  const mediaH = 370;
  let drewRemoteImg = false;
  if (payload.imageUrl) {
    try {
      const img = await loadImage(payload.imageUrl, 'anonymous');
      drawCoverImage(ctx, img, cardX, cardY, cardW, mediaH);
      const overlay = ctx.createLinearGradient(0, cardY, 0, cardY + mediaH);
      overlay.addColorStop(0, 'rgba(11, 31, 77, 0.1)');
      overlay.addColorStop(1, 'rgba(11, 31, 77, 0.45)');
      ctx.fillStyle = overlay;
      ctx.fillRect(cardX, cardY, cardW, mediaH);
      drewRemoteImg = true;
    } catch {
      drewRemoteImg = false;
    }
  }

  if (!drewRemoteImg) {
    // Branded Deep Navy cover strip matching Video Course / Academy cards
    const coverGrad = ctx.createLinearGradient(
      cardX,
      cardY,
      cardX + cardW,
      cardY + mediaH
    );
    coverGrad.addColorStop(0, '#0B1F4D');
    coverGrad.addColorStop(1, '#16357D');
    ctx.fillStyle = coverGrad;
    ctx.fillRect(cardX, cardY, cardW, mediaH);

    // Schematic trace lines inside banner
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.12)';
    ctx.lineWidth = 2;
    for (let lx = cardX; lx < cardX + cardW; lx += 64) {
      ctx.beginPath();
      ctx.moveTo(lx, cardY);
      ctx.lineTo(lx, cardY + mediaH);
      ctx.stroke();
    }
    for (let ly = cardY; ly < cardY + mediaH; ly += 64) {
      ctx.beginPath();
      ctx.moveTo(cardX, ly);
      ctx.lineTo(cardX + cardW, ly);
      ctx.stroke();
    }

    // Accent diagonal lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cardX + 48, cardY + mediaH - 56);
    ctx.lineTo(cardX + 200, cardY + mediaH - 56);
    ctx.lineTo(cardX + 240, cardY + mediaH - 96);
    ctx.lineTo(cardX + 380, cardY + mediaH - 96);
    ctx.stroke();

    // Big clean banner text
    ctx.fillStyle = '#93C5FD';
    ctx.font = `700 22px ${monoStack}`;
    ctx.fillText(
      (payload.badgeText || payload.typeLabel).toUpperCase(),
      cardX + 48,
      cardY + 94
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 44px ${fontStack}`;
    const bannerLines = wrapTextLines(ctx, payload.title, cardW - 96, 3);
    bannerLines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 48, cardY + 162 + idx * 58);
    });
  }

  // Optional badge chip over image
  if (drewRemoteImg && payload.badgeText) {
    ctx.font = `700 18px ${monoStack}`;
    const bW = Math.min(340, ctx.measureText(payload.badgeText.toUpperCase()).width + 32);
    drawRoundedRect(ctx, cardX + 32, cardY + 28, bW, 42, 8);
    ctx.fillStyle = '#0B1F4D';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(payload.badgeText.toUpperCase(), cardX + 48, cardY + 55);
  }

  // Bottom border under banner
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(cardX, cardY + mediaH, cardW, 2);

  // Card Text Body
  const bodyX = cardX + 48;
  const bodyW = cardW - 96;
  let cursorY = cardY + mediaH + 54;

  // Meta eyebrow row
  ctx.fillStyle = '#1D4ED8';
  ctx.font = `700 20px ${monoStack}`;
  const eyebrow = payload.badgeText
    ? payload.badgeText.toUpperCase()
    : payload.typeLabel.toUpperCase();
  ctx.fillText(eyebrow, bodyX, cursorY);

  if (payload.metaLine) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748B';
    ctx.font = `600 19px ${fontStack}`;
    const clippedMeta =
      payload.metaLine.length > 36
        ? `${payload.metaLine.slice(0, 35)}...`
        : payload.metaLine;
    ctx.fillText(clippedMeta, bodyX + bodyW, cursorY);
    ctx.textAlign = 'left';
  }

  cursorY += 54;

  // Title
  ctx.fillStyle = '#0F172A';
  ctx.font = `800 36px ${fontStack}`;
  const titleLines = wrapTextLines(ctx, payload.title, bodyW, 2);
  titleLines.forEach((line) => {
    ctx.fillText(line, bodyX, cursorY);
    cursorY += 48;
  });

  cursorY += 8;

  // Description / Subtitle
  const bodyText = (payload.description || payload.subtitle || '').trim();
  if (bodyText) {
    ctx.fillStyle = '#475569';
    ctx.font = `500 24px ${fontStack}`;
    const descLines = wrapTextLines(ctx, bodyText, bodyW, 3);
    descLines.forEach((line) => {
      ctx.fillText(line, bodyX, cursorY);
      cursorY += 36;
    });
  }

  // Divider above price/CTA row
  const footerLineY = cardY + cardH - 122;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(cardX + 48, footerLineY, bodyW, 2);

  // Price Block
  const customPriceText = (payload.priceLabel || '').trim();
  const isFree = !customPriceText && payload.priceBdt <= 0;
  ctx.fillStyle = '#64748B';
  ctx.font = `600 17px ${monoStack}`;
  ctx.fillText(
    customPriceText ? 'SERVICE CHARGE' : isFree ? 'ACCESS TYPE' : 'PRICE / CHARGE',
    bodyX,
    footerLineY + 42
  );

  if (customPriceText) {
    ctx.fillStyle = '#0B1F4D';
    ctx.font = `700 28px ${fontStack}`;
    const maxLabelWidth = 540;
    const clippedLabel =
      ctx.measureText(customPriceText).width > maxLabelWidth
        ? `${customPriceText.slice(0, 28)}...`
        : customPriceText;
    ctx.fillText(clippedLabel, bodyX, footerLineY + 86);
  } else if (isFree) {
    drawRoundedRect(ctx, bodyX, footerLineY + 54, 152, 46, 8);
    ctx.fillStyle = '#D1FAE5';
    ctx.fill();
    ctx.fillStyle = '#065F46';
    ctx.font = `800 28px ${monoStack}`;
    ctx.textAlign = 'center';
    ctx.fillText('FREE', bodyX + 76, footerLineY + 87);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 42px ${monoStack}`;
    const priceStr = `৳${payload.priceBdt.toLocaleString()}`;
    ctx.fillText(priceStr, bodyX, footerLineY + 92);

    if (payload.regularPriceBdt && payload.regularPriceBdt > payload.priceBdt) {
      const pWidth = ctx.measureText(priceStr).width;
      const regStr = `৳${payload.regularPriceBdt.toLocaleString()}`;
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 24px ${monoStack}`;
      ctx.fillText(regStr, bodyX + pWidth + 18, footerLineY + 89);
      const regW = ctx.measureText(regStr).width;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bodyX + pWidth + 16, footerLineY + 81);
      ctx.lineTo(bodyX + pWidth + 20 + regW, footerLineY + 81);
      ctx.stroke();
    }
  }

  // Right CTA Box matching site buttons
  const ctaW = 290;
  const ctaH = 66;
  const ctaX = cardX + cardW - 48 - ctaW;
  const ctaY = footerLineY + 32;
  drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 12);
  ctx.fillStyle = isFree ? '#047857' : '#0B1F4D';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 24px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText(isFree ? 'Watch Free Now →' : 'Order / Details →', ctaX + ctaW / 2, ctaY + 42);
  ctx.textAlign = 'left';

  ctx.restore();

  // Bottom Contact & Domain Footer
  const contact = formatSupportContact(payload.whatsappNumber);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = `600 22px ${monoStack}`;
  ctx.fillText(`WhatsApp / Call: ${contact.displayNumber}`, padX, 1002);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7DD3FC';
  ctx.font = `700 23px ${monoStack}`;
  ctx.fillText('unlocka2z.pages.dev', size - padX, 1002);
  ctx.textAlign = 'left';

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1);
  });
}

interface SharePostModalProps {
  payload: SharePostPayload | null;
  onClose: () => void;
}

export const SharePostModal: React.FC<SharePostModalProps> = ({
  payload,
  onClose,
}) => {
  const [caption, setCaption] = useState('');
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedImage, setCopiedImage] = useState(false);
  const [cachedPngBlob, setCachedPngBlob] = useState<Blob | null>(null);
  const [cachedPngUrl, setCachedPngUrl] = useState('');
  const [preparingPng, setPreparingPng] = useState(false);
  const [generatingPng, setGeneratingPng] = useState(false);
  const [downloadedPng, setDownloadedPng] = useState(false);
  const [nativeShareBusy, setNativeShareBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const shareUrl = useMemo(() => {
    if (!payload) return '';
    const refUid = (payload.referrerUid || '').trim();
    if (!refUid) return buildPublicShareUrl(payload.pathQuery);
    const normalized = payload.pathQuery.startsWith('?')
      ? payload.pathQuery.slice(1)
      : payload.pathQuery.replace(/^\/?\?/, '');
    const params = new URLSearchParams(normalized);
    if (!params.has('ref')) {
      params.set('ref', refUid);
    }
    return buildPublicShareUrl(`?${params.toString()}`);
  }, [payload]);

  // Pre-generate the 1080x1080 PNG right when modal opens so Share Image & Copy Image keep user gesture activation
  useEffect(() => {
    if (!payload) {
      setCachedPngBlob(null);
      setCachedPngUrl('');
      setPreparingPng(false);
      return;
    }
    let cancelled = false;
    let objectUrl = '';
    setCaption(buildDefaultCaption(payload, shareUrl));
    setCopiedCaption(false);
    setCopiedLink(false);
    setCopiedImage(false);
    setDownloadedPng(false);
    setStatusMessage('');
    setCachedPngBlob(null);
    setCachedPngUrl('');
    setPreparingPng(true);

    void generateSharePostPng(payload)
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setCachedPngBlob(blob);
        setCachedPngUrl(objectUrl);
      })
      .catch(() => {
        // Keep DOM preview fallback if canvas generation fails
      })
      .finally(() => {
        if (!cancelled) setPreparingPng(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [payload, shareUrl]);

  useEffect(() => {
    if (!payload) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [payload, onClose]);

  if (!payload || typeof document === 'undefined') return null;

  const contact = formatSupportContact(payload.whatsappNumber);
  const customPriceLabel = (payload.priceLabel || '').trim();
  const isFree = !customPriceLabel && payload.priceBdt <= 0;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}&quote=${encodeURIComponent(caption)}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(caption)}`;
  const canUseNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const canCopyImage =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard !== 'undefined' &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined';

  const canShareFiles = (() => {
    if (!canUseNativeShare || !cachedPngBlob) return false;
    if (typeof navigator.canShare !== 'function') return false;
    try {
      const testFile = new File(
        [cachedPngBlob],
        `${sanitizeFileName(payload.title)}-post.png`,
        { type: 'image/png' }
      );
      return navigator.canShare({ files: [testFile] });
    } catch {
      return false;
    }
  })();

  const handleCopy = async (text: string, type: 'caption' | 'link') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
      }
      if (type === 'caption') {
        setCopiedCaption(true);
        setStatusMessage('পোস্টের লেখা ও লিংক কপি হয়েছে।');
        window.setTimeout(() => setCopiedCaption(false), 2500);
      } else {
        setCopiedLink(true);
        setStatusMessage('ডাইরেক্ট লিংক কপি হয়েছে।');
        window.setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      setStatusMessage('কপি করা যায়নি, নিচের বক্স থেকে সিলেক্ট করে কপি করুন।');
    }
  };

  const handleCopyImage = async () => {
    if (!canCopyImage) {
      setStatusMessage('এই ব্রাউজারে Copy Image সাপোর্ট করে না — Download PNG ব্যবহার করুন।');
      return;
    }
    try {
      const blob = cachedPngBlob ?? (await generateSharePostPng(payload));
      if (!blob) {
        setStatusMessage('পোস্ট কার্ড ছবি তৈরি করা যায়নি।');
        return;
      }
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      setCopiedImage(true);
      setStatusMessage('ছবি কপি হয়েছে! এখন Facebook বা WhatsApp-এ Paste (Ctrl+V) করুন।');
      window.setTimeout(() => setCopiedImage(false), 3000);
    } catch {
      setStatusMessage('ছবি কপি করা যায়নি — Download Post PNG দিয়ে আপলোড করুন।');
    }
  };

  const handleDownloadPng = async () => {
    setGeneratingPng(true);
    setStatusMessage('');
    try {
      const blob = cachedPngBlob ?? (await generateSharePostPng(payload));
      if (!blob) {
        setStatusMessage('পোস্ট কার্ড ছবি তৈরি করা যায়নি।');
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `${sanitizeFileName(payload.title)}-post.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setDownloadedPng(true);
      setStatusMessage('1080×1080 পোস্ট কার্ড ছবি ডাউনলোড হয়েছে।');
    } catch {
      setStatusMessage('ছবি ডাউনলোডে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
    } finally {
      setGeneratingPng(false);
    }
  };

  const handleNativeShare = async () => {
    if (!canUseNativeShare) return;
    setNativeShareBusy(true);
    setStatusMessage('');
    try {
      // Use pre-generated blob synchronously so mobile browsers preserve user-activation and attach the PNG file
      if (cachedPngBlob) {
        const file = new File(
          [cachedPngBlob],
          `${sanitizeFileName(payload.title)}-post.png`,
          { type: 'image/png' }
        );
        if (
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [file] })
        ) {
          // Omit separate `url` when sharing `files` — `caption` already contains the link,
          // and many apps (WhatsApp/Facebook) drop the image if both `url` and `files` are sent.
          await navigator.share({
            title: payload.title,
            text: caption,
            files: [file],
          });
          setStatusMessage('ছবি ও ক্যাপশন শেয়ার হয়েছে।');
          return;
        }
      }

      // Fallback when browser does not support file sharing
      await navigator.share({
        title: payload.title,
        text: caption,
        url: shareUrl,
      });
      setStatusMessage('এই ডিভাইসে ফাইল শেয়ার সাপোর্ট নেই—শুধু লেখা/লিংক গেছে। ছবির জন্য Download PNG বা Copy Image ব্যবহার করুন।');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setStatusMessage('সরাসরি ছবি শেয়ার হয়নি — Copy Image অথবা Download Post PNG ব্যবহার করুন।');
    } finally {
      setNativeShareBusy(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${payload.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0B1F4D] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Share2 className="w-5 h-5 text-blue-300 shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-blue-200">
                Manual Social Share · Same Post Design
              </p>
              <h2 className="text-sm sm:text-base font-bold truncate">
                {payload.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Visual Post Card Preview matching the site card & downloaded PNG */}
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <ImageIcon className="w-3.5 h-3.5 text-blue-700" />
                  <span>Post Preview (1080×1080 PNG)</span>
                </span>
                <span className="text-[10px] uppercase text-slate-500">
                  Facebook / WhatsApp
                </span>
              </div>

              {cachedPngUrl ? (
                <div className="rounded-xl overflow-hidden border border-slate-300 bg-[#0B1F4D] shadow-md aspect-square w-full">
                  <img
                    src={cachedPngUrl}
                    alt={`${payload.title} share card`}
                    className="w-full h-full object-contain block"
                  />
                </div>
              ) : (
                <div className="rounded-xl overflow-hidden border border-slate-300 bg-[#0B1F4D] academy-loader-grid p-3 sm:p-4 shadow-md">
                {/* Mini Branded Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-white p-0.5 shrink-0 overflow-hidden">
                      <img
                        src={brandLogoImg}
                        alt="Al Amin Hardware Academy"
                        className="w-full h-full object-cover rounded-[4px]"
                      />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <p className="text-[11px] font-bold text-white truncate">
                        Al Amin Hardware Academy
                      </p>
                      <p className="text-[9px] font-mono text-blue-200 uppercase">
                        UnlockA2Z · Official Post
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-500/25 border border-blue-300/40 rounded text-[9px] font-mono font-bold text-blue-100 uppercase shrink-0">
                    {payload.typeLabel}
                  </span>
                </div>

                {/* Inner Website-Style Card */}
                <div className="bg-white rounded-lg overflow-hidden border border-slate-200 shadow-sm">
                  {payload.imageUrl ? (
                    <div className="relative aspect-[16/9] w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                      <img
                        src={payload.imageUrl}
                        alt={payload.title}
                        className="w-full h-full object-cover"
                      />
                      {payload.badgeText && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#0B1F4D] text-white text-[9px] font-mono font-bold uppercase rounded">
                          {payload.badgeText}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#0B1F4D] text-white px-4 py-5 border-b border-blue-900">
                      <p className="text-[10px] font-mono uppercase text-blue-200 mb-1">
                        {payload.badgeText || payload.typeLabel}
                      </p>
                      <h3 className="text-base font-extrabold leading-snug line-clamp-2">
                        {payload.title}
                      </h3>
                    </div>
                  )}

                  <div className="p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
                      <span className="font-bold text-blue-700 uppercase">
                        {payload.badgeText || payload.typeLabel}
                      </span>
                      {payload.metaLine && (
                        <span className="text-slate-500 truncate max-w-[60%]">
                          {payload.metaLine}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                      {payload.title}
                    </h4>
                    {(payload.description || payload.subtitle) && (
                      <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                        {payload.description || payload.subtitle}
                      </p>
                    )}

                    <div className="pt-2.5 mt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="block text-[9px] font-mono uppercase text-slate-500">
                          {customPriceLabel ? 'Charge / Contact' : isFree ? 'Access' : 'Price'}
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          {customPriceLabel ? (
                            <span className="text-xs font-bold text-[#0B1F4D]">
                              {customPriceLabel}
                            </span>
                          ) : isFree ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-extrabold font-mono uppercase">
                              FREE
                            </span>
                          ) : (
                            <span className="text-base font-extrabold font-mono text-slate-900 tabular-nums">
                              ৳{payload.priceBdt.toLocaleString()}
                            </span>
                          )}
                          {!customPriceLabel &&
                            !isFree &&
                            payload.regularPriceBdt &&
                            payload.regularPriceBdt > payload.priceBdt && (
                              <span className="text-[10px] font-mono text-slate-400 line-through tabular-nums">
                                ৳{payload.regularPriceBdt.toLocaleString()}
                              </span>
                            )}
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1.5 rounded text-[11px] font-semibold text-white shrink-0 ${
                          isFree ? 'bg-emerald-700' : 'bg-[#0B1F4D]'
                        }`}
                      >
                        {isFree ? 'Watch Free →' : 'Order / Details →'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mini Branded Footer */}
                <div className="mt-2.5 flex items-center justify-between gap-2 text-[9px] font-mono">
                  <span className="text-slate-200 truncate">
                    WhatsApp: {contact.displayNumber}
                  </span>
                  <span className="text-sky-300 font-semibold shrink-0">
                    unlocka2z.pages.dev
                  </span>
                </div>
              </div>
              )}

              <p className="text-[11px] text-slate-600 leading-relaxed bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                <strong>ছবি সহ পোস্ট দিতে:</strong>{' '}
                {canShareFiles ? (
                  <>
                    নিচের <strong>Share Image + Text</strong> বাটনে চাপ দিন, অথবা{' '}
                    <strong>Copy Image</strong> / <strong>Download PNG</strong>{' '}
                    করে Facebook-এ ছবিটি দিয়ে লেখাটা Paste করুন।
                  </>
                ) : (
                  <>
                    Facebook/WhatsApp-এর লিংক বাটন থেকে ব্রাউজার অটো ছবি নিতে
                    পারে না। তাই <strong>Copy Image</strong> (Ctrl+V Paste) অথবা{' '}
                    <strong>Download PNG</strong> করে ছবিটি আপলোড করুন।
                  </>
                )}
              </p>
            </div>

            {/* Right: Caption Editor & Share Controls */}
            <div className="lg:col-span-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="share-caption-textarea"
                  className="block text-xs font-bold text-slate-800"
                >
                  Ready Post Caption (চাইলে এডিট করতে পারবেন)
                </label>
                <textarea
                  id="share-caption-textarea"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={7}
                  className="allow-select w-full rounded-md border border-slate-300 bg-slate-50 focus:bg-white focus:border-blue-600 focus:outline-none px-3 py-2.5 text-xs text-slate-800 leading-relaxed resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-mono uppercase text-slate-500">
                  Direct Post Link
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="allow-select flex-1 min-w-0 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCopy(shareUrl, 'link')}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 rounded-md text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Main Manual Post Actions: Image Share / Copy / Download */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleDownloadPng()}
                  disabled={generatingPng || preparingPng}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {generatingPng || preparingPng ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Preparing PNG...</span>
                    </>
                  ) : downloadedPng ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      <span>PNG Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Download Post PNG</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyImage()}
                  disabled={preparingPng || !canCopyImage}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 disabled:bg-slate-100 disabled:text-slate-400 border border-blue-300 text-blue-900 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {copiedImage ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Image Copied!</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4 text-blue-700" />
                      <span>Copy Image (Ctrl+V)</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopy(caption, 'caption')}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {copiedCaption ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>Caption & Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-blue-700" />
                    <span>Copy Caption & Link</span>
                  </>
                )}
              </button>

              {/* Direct Image Share via Phone Apps (best way on Android / iOS) */}
              {canUseNativeShare && (
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  disabled={nativeShareBusy || preparingPng}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-60"
                >
                  {nativeShareBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                  <span>
                    {canShareFiles
                      ? 'Share Image + Text (FB / WhatsApp)'
                      : 'Share via Apps (Text / Link)'}
                  </span>
                </button>
              )}

              {/* Platform Share Links (standard anchors, text/link only) */}
              <div className="pt-2 border-t border-slate-200 space-y-2">
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  Web Links (শুধু লেখা ও লিংক)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={facebookHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Facebook</span>
                  </a>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Open WhatsApp</span>
                  </a>
                </div>
              </div>

              {statusMessage && (
                <p
                  role="status"
                  className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2"
                >
                  {statusMessage}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
