import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  IdCard,
  Loader2,
  Printer,
  RotateCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import {
  DEFAULT_SUPPORT_PHONE,
  formatSupportContact,
  type UserProfileExperience,
} from '../types/bookStore';

export interface StudentIdCardData {
  uid: string;
  customerId: string;
  displayName: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  shopName?: string;
  district?: string;
  address?: string;
  experienceLevel?: UserProfileExperience;
  issuedDateLabel?: string;
  isVerified?: boolean;
}

interface StudentIdCardModalProps {
  isOpen: boolean;
  data: StudentIdCardData | null;
  supportPhone?: string;
  allowPhotoUpload?: boolean;
  onClose: () => void;
}

const EXPERIENCE_ROLE_MAP: Record<UserProfileExperience, string> = {
  '': 'Student / Member',
  beginner: 'Beginner Student',
  intermediate: 'Intermediate Technician',
  professional: 'Certified Technician',
};

function getPhotoStorageKey(uid: string): string {
  return `alamin_id_card_photo_v1_${uid}`;
}

function readStoredPhoto(uid: string): string {
  if (!uid || typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(getPhotoStorageKey(uid)) || '';
  } catch {
    return '';
  }
}

function saveStoredPhoto(uid: string, dataUrl: string): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    if (dataUrl) {
      window.localStorage.setItem(getPhotoStorageKey(uid), dataUrl);
    } else {
      window.localStorage.removeItem(getPhotoStorageKey(uid));
    }
  } catch {
    // Ignore storage quota failure
  }
}

async function compressPortraitToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid JPG, PNG, or WebP photo.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const targetW = 360;
    const targetH = 420;
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported in this browser.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);

    // Center-crop cover fit for passport-style portrait
    const srcRatio = img.width / img.height;
    const dstRatio = targetW / targetH;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (srcRatio > dstRatio) {
      sw = img.height * dstRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / dstRatio;
      sy = (img.height - sh) / 3;
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function buildBarcodeBars(idText: string): Array<{ x: number; w: number }> {
  const clean = (idText || 'AAH-000000').toUpperCase();
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  for (let i = 0; i < clean.length; i++) {
    const code = clean.charCodeAt(i);
    const pattern = [
      (code % 3) + 1,
      ((code >> 1) % 2) + 1,
      ((code >> 2) % 3) + 1,
      ((code >> 3) % 2) + 1,
    ];
    for (let j = 0; j < pattern.length; j++) {
      if (j % 2 === 0) {
        bars.push({ x: cursor, w: pattern[j] * 1.6 });
      }
      cursor += pattern[j] * 1.6 + 1.2;
    }
  }
  const scale = cursor > 0 ? 180 / cursor : 1;
  return bars.map((b) => ({ x: b.x * scale, w: Math.max(1.2, b.w * scale) }));
}

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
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
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  align: CanvasTextAlign = 'left'
) {
  ctx.textAlign = align;
  let value = text.trim();
  if (!value) return;
  if (ctx.measureText(value).width <= maxWidth) {
    ctx.fillText(value, x, y);
    return;
  }
  while (value.length > 3 && ctx.measureText(`${value}...`).width > maxWidth) {
    value = value.slice(0, -1);
  }
  ctx.fillText(`${value}...`, x, y);
}

async function renderCardCanvas(
  side: 'front' | 'back',
  data: StudentIdCardData,
  photoDataUrl: string,
  supportDisplayPhone: string
): Promise<HTMLCanvasElement> {
  // CR80 high-DPI portrait canvas (54mm x 85.6mm @ ~500 DPI)
  const W = 1080;
  const H = 1712;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable.');

  const logoImg = await loadHtmlImage(brandLogoImg);
  const portraitImg = photoDataUrl ? await loadHtmlImage(photoDataUrl) : null;

  const fullName = data.displayName.trim() || 'Academy Member';
  const roleLabel = EXPERIENCE_ROLE_MAP[data.experienceLevel || ''];
  const issuedLabel =
    data.issuedDateLabel ||
    new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  // Base white card with clean border
  drawRoundedRect(ctx, 0, 0, W, H, 54);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (side === 'front') {
    // Deep navy header block
    ctx.fillStyle = '#0B1F4D';
    ctx.fillRect(0, 0, W, 430);

    // Subtle geometric PCB trace accent lines inside header
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.lineTo(180, 140);
    ctx.lineTo(240, 200);
    ctx.moveTo(W, 250);
    ctx.lineTo(860, 250);
    ctx.lineTo(800, 190);
    ctx.stroke();

    // Gold crisp bottom divider under header
    ctx.fillStyle = '#D97706';
    ctx.fillRect(0, 422, W, 14);

    // Lanyard punch hole
    drawRoundedRect(ctx, W / 2 - 74, 48, 148, 30, 15);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Logo badge
    drawRoundedRect(ctx, 76, 128, 132, 132, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, 84, 136, 116, 116, 18);
      ctx.clip();
      ctx.drawImage(logoImg, 84, 136, 116, 116);
      ctx.restore();
    }

    // Academy Name
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.font = '800 50px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText('AL AMIN', 238, 178);
    ctx.font = '700 38px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText('HARDWARE ACADEMY', 238, 224);
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FCD34D';
    ctx.fillText('OFFICIAL STUDENT ID CARD', 238, 266);

    // Passport Photo Frame (overlapping header divider cleanly)
    const photoW = 340;
    const photoH = 396;
    const photoX = (W - photoW) / 2;
    const photoY = 304;

    drawRoundedRect(ctx, photoX - 10, photoY - 10, photoW + 20, photoH + 20, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 24);
    ctx.clip();
    if (portraitImg) {
      ctx.drawImage(portraitImg, photoX, photoY, photoW, photoH);
    } else {
      ctx.fillStyle = '#EFF6FF';
      ctx.fillRect(photoX, photoY, photoW, photoH);
      ctx.fillStyle = '#0B1F4D';
      ctx.textAlign = 'center';
      ctx.font = '800 168px "Plus Jakarta Sans", sans-serif';
      ctx.fillText((fullName[0] || 'A').toUpperCase(), W / 2, photoY + 258);
    }
    ctx.restore();

    // Name & Role
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 60px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    drawTruncatedText(ctx, fullName, W / 2, 792, W - 120, 'center');

    ctx.fillStyle = '#0B1F4D';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    drawTruncatedText(ctx, roleLabel.toUpperCase(), W / 2, 842, W - 140, 'center');

    // Thin gold accent line
    ctx.fillStyle = '#D97706';
    ctx.fillRect(W / 2 - 70, 868, 140, 6);

    // Highlighted Support / Student ID box
    drawRoundedRect(ctx, 110, 916, W - 220, 146, 22);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'center';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('STUDENT / SUPPORT ID', W / 2, 962);

    ctx.fillStyle = '#0B1F4D';
    ctx.font = '800 66px "JetBrains Mono", monospace';
    ctx.fillText(data.customerId, W / 2, 1034);

    // Clean Info Rows
    const rows: Array<[string, string]> = [
      ['SHOP / ORG', data.shopName?.trim() || '—'],
      ['DISTRICT', data.district?.trim() || '—'],
      ['MOBILE', data.phone?.trim() || data.whatsapp?.trim() || '—'],
      ['ISSUED', issuedLabel],
    ];

    let rowY = 1148;
    for (let i = 0; i < rows.length; i++) {
      const [label, value] = rows[i];
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'left';
      ctx.font = '700 25px "JetBrains Mono", monospace';
      ctx.fillText(label, 96, rowY);

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 32px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
      drawTruncatedText(ctx, value, W - 96, rowY, 580, 'right');

      if (i < rows.length - 1) {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(96, rowY + 34);
        ctx.lineTo(W - 96, rowY + 34);
        ctx.stroke();
      }
      rowY += 98;
    }

    // Bottom Navy Footer Bar
    ctx.fillStyle = '#0B1F4D';
    ctx.fillRect(0, H - 156, W, 156);
    ctx.fillStyle = data.isVerified ? '#34D399' : '#FCD34D';
    ctx.textAlign = 'left';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(
      data.isVerified ? 'VERIFIED ACCOUNT MEMBER' : 'ACADEMY PORTAL MEMBER',
      76,
      H - 86
    );
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText('https://unlocka2z.pages.dev', 76, H - 46);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(supportDisplayPhone, W - 76, H - 66);
  } else {
    // BACK SIDE
    ctx.fillStyle = '#0B1F4D';
    ctx.fillRect(0, 0, W, 240);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(0, 232, W, 12);

    // Punch hole
    drawRoundedRect(ctx, W / 2 - 74, 48, 148, 30, 15);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('AL AMIN HARDWARE ACADEMY', W / 2, 152);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('VERIFICATION & RETURN DETAILS', W / 2, 198);

    // Return / Office Contact Block
    drawRoundedRect(ctx, 84, 300, W - 168, 250, 24);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0B1F4D';
    ctx.textAlign = 'left';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('IF FOUND, PLEASE RETURN TO:', 126, 360);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Al Amin Hardware Academy', 126, 412);
    ctx.font = '500 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#334155';
    ctx.fillText(`Phone / WA: ${supportDisplayPhone}`, 126, 464);
    ctx.fillText('https://unlocka2z.pages.dev', 126, 510);

    // Rules / Guidelines
    ctx.fillStyle = '#0B1F4D';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('CARD GUIDELINES', 84, 642);

    const rules = [
      '1. This card is the official identity proof of the member.',
      '2. Non-transferable. Valid for academy support & training.',
      `3. Always quote ID ${data.customerId} when requesting Admin help.`,
    ];
    ctx.fillStyle = '#334155';
    ctx.font = '500 27px "Plus Jakarta Sans", sans-serif';
    let ry = 702;
    for (const r of rules) {
      drawTruncatedText(ctx, r, 84, ry, W - 168, 'left');
      ry += 58;
    }

    // Member Address / Emergency Contact
    drawRoundedRect(ctx, 84, 900, W - 168, 198, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('MEMBER CONTACT & ADDRESS', 122, 954);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 29px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    drawTruncatedText(
      ctx,
      [data.phone || data.whatsapp, data.email].filter(Boolean).join(' · ') || '—',
      122,
      1006,
      W - 244,
      'left'
    );
    ctx.fillStyle = '#475569';
    ctx.font = '500 26px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    drawTruncatedText(
      ctx,
      [data.address, data.district].filter(Boolean).join(', ') || 'Bangladesh',
      122,
      1056,
      W - 244,
      'left'
    );

    // Authorized Signature Block
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0B1F4D';
    ctx.font = 'italic 700 50px Georgia, serif';
    ctx.fillText('MD Al Amin Sarkar', W / 2, 1246);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(260, 1270);
    ctx.lineTo(W - 260, 1270);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Authorized Signature', W / 2, 1314);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Founder & Lead Trainer · 15+ Yrs Experience', W / 2, 1352);

    // Barcode Footer Strip
    const bars = buildBarcodeBars(data.customerId);
    const barBoxW = 680;
    const barStartX = (W - barBoxW) / 2;
    ctx.fillStyle = '#0F172A';
    for (const b of bars) {
      ctx.fillRect(barStartX + (b.x / 180) * barBoxW, 1446, (b.w / 180) * barBoxW, 110);
    }
    ctx.fillStyle = '#475569';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(data.customerId, W / 2, 1602);

    ctx.fillStyle = '#0B1F4D';
    ctx.fillRect(0, H - 62, W, 62);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('alaminsarkar.bsc@gmail.com', W / 2, H - 22);
  }

  ctx.restore();

  // Outer card frame stroke
  drawRoundedRect(ctx, 2, 2, W - 4, H - 4, 52);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.stroke();

  return canvas;
}

export const StudentIdCardFace: React.FC<{
  side: 'front' | 'back';
  data: StudentIdCardData;
  photoDataUrl?: string;
  supportPhone?: string;
  compact?: boolean;
}> = ({ side, data, photoDataUrl = '', supportPhone, compact = false }) => {
  const fullName = data.displayName.trim() || 'Academy Member';
  const initial = (fullName[0] || 'A').toUpperCase();
  const roleLabel = EXPERIENCE_ROLE_MAP[data.experienceLevel || ''];
  const supportDisplay = formatSupportContact(
    supportPhone || DEFAULT_SUPPORT_PHONE
  ).displayNumber;
  const issuedLabel =
    data.issuedDateLabel ||
    new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const barcodeBars = useMemo(
    () => buildBarcodeBars(data.customerId),
    [data.customerId]
  );

  const scaleClass = compact ? 'w-[228px] h-[361px]' : 'w-[286px] h-[453px]';

  if (side === 'front') {
    return (
      <div
        className={`${scaleClass} relative bg-white border border-slate-300 rounded-[16px] overflow-hidden shadow-md flex flex-col select-none shrink-0`}
      >
        {/* Top Navy Header */}
        <div className="relative bg-[#0B1F4D] px-4 pt-3 pb-10 text-white shrink-0">
          {/* Subtle hardware trace lines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 280 110"
            className="absolute inset-0 w-full h-full opacity-[0.09] pointer-events-none"
          >
            <path
              d="M0 35 H50 L70 55 M280 70 H225 L205 50 M14 85 H44"
              stroke="white"
              strokeWidth="2"
              fill="none"
            />
            <circle cx="70" cy="55" r="3" fill="white" />
            <circle cx="205" cy="50" r="3" fill="white" />
          </svg>

          {/* Lanyard Slot Punch */}
          <div className="w-11 h-2 rounded-full bg-slate-200/90 border border-white/40 mx-auto mb-2.5" />

          {/* Brand Row */}
          <div className="relative flex items-center gap-2.5">
            <img
              src={brandLogoImg}
              alt="Al Amin Hardware Academy"
              className="w-9 h-9 rounded-lg bg-white p-0.5 object-cover shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <p className="text-[12px] font-extrabold tracking-wide text-white truncate">
                AL AMIN
              </p>
              <p className="text-[9px] font-bold tracking-[0.08em] text-blue-100 truncate">
                HARDWARE ACADEMY
              </p>
              <p className="text-[7.5px] font-mono font-semibold tracking-[0.14em] text-amber-300 mt-0.5">
                OFFICIAL STUDENT ID
              </p>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 h-1 bg-amber-500" />
        </div>

        {/* Overlapping Portrait Frame */}
        <div className="-mt-8 mx-auto w-[92px] h-[108px] rounded-xl bg-white p-1 border border-slate-300 shadow-sm shrink-0 relative z-10">
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt={fullName}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <div className="w-full h-full rounded-lg bg-blue-50 flex items-center justify-center text-[#0B1F4D] font-extrabold text-4xl">
              {initial}
            </div>
          )}
        </div>

        {/* Name & Role */}
        <div className="px-4 pt-2.5 text-center">
          <h3 className="text-[15px] font-extrabold text-slate-900 leading-tight truncate">
            {fullName}
          </h3>
          <p className="text-[9.5px] font-bold tracking-[0.08em] text-[#0B1F4D] uppercase mt-0.5 truncate">
            {roleLabel}
          </p>
          <div className="w-10 h-0.5 bg-amber-500 mx-auto mt-1.5" />
        </div>

        {/* Support / Student ID Highlight Box */}
        <div className="mx-5 mt-2.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-center">
          <p className="text-[7.5px] font-mono font-bold uppercase tracking-[0.15em] text-slate-500">
            Student / Support ID
          </p>
          <p className="font-mono text-[17px] font-extrabold text-[#0B1F4D] tracking-wide tabular-nums leading-snug">
            {data.customerId}
          </p>
        </div>

        {/* Key Metadata Table */}
        <div className="px-4 pt-2.5 flex-1 text-[10px] divide-y divide-slate-100">
          <div className="py-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[8.5px] font-bold uppercase text-slate-500 shrink-0">
              Shop
            </span>
            <span className="font-semibold text-slate-900 truncate">
              {data.shopName?.trim() || '—'}
            </span>
          </div>
          <div className="py-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[8.5px] font-bold uppercase text-slate-500 shrink-0">
              District
            </span>
            <span className="font-semibold text-slate-900 truncate">
              {data.district?.trim() || '—'}
            </span>
          </div>
          <div className="py-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[8.5px] font-bold uppercase text-slate-500 shrink-0">
              Mobile
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums truncate">
              {data.phone?.trim() || data.whatsapp?.trim() || '—'}
            </span>
          </div>
          <div className="py-1 flex items-center justify-between gap-2">
            <span className="font-mono text-[8.5px] font-bold uppercase text-slate-500 shrink-0">
              Issued
            </span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {issuedLabel}
            </span>
          </div>
        </div>

        {/* Bottom Navy Band */}
        <div className="bg-[#0B1F4D] px-4 py-2.5 flex items-center justify-between gap-2 text-white shrink-0">
          <div className="min-w-0 leading-tight">
            <p
              className={`inline-flex items-center gap-1 text-[8px] font-mono font-bold uppercase tracking-wider ${
                data.isVerified ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {data.isVerified && <ShieldCheck className="w-2.5 h-2.5 shrink-0" />}
              <span>{data.isVerified ? 'Verified Member' : 'Portal Member'}</span>
            </p>
            <p className="text-[7.5px] font-mono text-blue-200 truncate">
              https://unlocka2z.pages.dev
            </p>
          </div>
          <span className="font-mono text-[9.5px] font-bold text-white tabular-nums shrink-0">
            {supportDisplay}
          </span>
        </div>
      </div>
    );
  }

  // BACK SIDE
  return (
    <div
      className={`${scaleClass} relative bg-white border border-slate-300 rounded-[16px] overflow-hidden shadow-md flex flex-col select-none shrink-0`}
    >
      <div className="relative bg-[#0B1F4D] px-4 pt-3 pb-3.5 text-center text-white shrink-0">
        <div className="w-11 h-2 rounded-full bg-slate-200/90 border border-white/40 mx-auto mb-2" />
        <p className="text-[11px] font-extrabold tracking-wide">
          AL AMIN HARDWARE ACADEMY
        </p>
        <p className="text-[7.5px] font-mono uppercase tracking-[0.14em] text-blue-200 mt-0.5">
          Verification &amp; Return Card
        </p>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-amber-500" />
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between text-[9.5px]">
        {/* Return Contact */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-0.5">
          <p className="text-[7.5px] font-mono font-bold uppercase tracking-[0.12em] text-[#0B1F4D]">
            If found, please return to
          </p>
          <p className="font-bold text-slate-900 text-[10.5px]">
            Al Amin Hardware Academy
          </p>
          <p className="font-mono text-slate-600 tabular-nums">
            Phone / WA: {supportDisplay}
          </p>
          <p className="font-mono text-[8.5px] text-slate-600 truncate">
            https://unlocka2z.pages.dev
          </p>
        </div>

        {/* Guidelines */}
        <div className="space-y-1">
          <p className="text-[7.5px] font-mono font-bold uppercase tracking-[0.12em] text-[#0B1F4D]">
            Card Guidelines
          </p>
          <ul className="space-y-1 text-slate-600 leading-snug text-[9px]">
            <li>1. Official member identification for academy services.</li>
            <li>2. Non-transferable. Valid for training &amp; support.</li>
            <li>
              3. Quote ID{' '}
              <strong className="font-mono text-[#0B1F4D]">
                {data.customerId}
              </strong>{' '}
              when contacting Admin.
            </li>
          </ul>
        </div>

        {/* Member Address */}
        <div className="border border-slate-200 rounded-lg p-2 space-y-0.5">
          <p className="text-[7px] font-mono font-bold uppercase tracking-[0.12em] text-slate-500">
            Member Contact &amp; Address
          </p>
          <p className="font-mono text-[8.5px] font-semibold text-slate-800 truncate">
            {[data.phone || data.whatsapp, data.email]
              .filter(Boolean)
              .join(' · ') || '—'}
          </p>
          <p className="text-[8.5px] text-slate-600 truncate">
            {[data.address, data.district].filter(Boolean).join(', ') ||
              'Bangladesh'}
          </p>
        </div>

        {/* Signature */}
        <div className="text-center pt-1">
          <p className="font-serif italic font-bold text-[#0B1F4D] text-[14px] leading-none">
            MD Al Amin Sarkar
          </p>
          <div className="w-36 border-t border-slate-400 mx-auto my-1" />
          <p className="font-bold text-slate-900 text-[8.5px]">
            Authorized Signature
          </p>
          <p className="text-[7.5px] text-slate-500">
            Founder &amp; Lead Trainer
          </p>
        </div>

        {/* Deterministic Barcode */}
        <div className="text-center pt-1">
          <svg
            aria-label={`Barcode for ${data.customerId}`}
            viewBox="0 0 180 30"
            className="w-44 h-7 mx-auto"
          >
            {barcodeBars.map((bar, idx) => (
              <rect
                key={idx}
                x={bar.x}
                y={0}
                width={bar.w}
                height={30}
                fill="#0F172A"
              />
            ))}
          </svg>
          <p className="font-mono text-[8.5px] font-bold tracking-[0.18em] text-slate-700 mt-0.5 tabular-nums">
            {data.customerId}
          </p>
        </div>
      </div>

      <div className="bg-[#0B1F4D] py-1.5 text-center text-[8px] font-mono text-blue-100 shrink-0">
        alaminsarkar.bsc@gmail.com
      </div>
    </div>
  );
};

export const StudentIdCardModal: React.FC<StudentIdCardModalProps> = ({
  isOpen,
  data,
  supportPhone,
  allowPhotoUpload = false,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [activeSide, setActiveSide] = useState<'both' | 'front' | 'back'>('both');
  const [copiedId, setCopiedId] = useState(false);
  const [downloadingSide, setDownloadingSide] = useState<'front' | 'back' | null>(
    null
  );
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (isOpen && data?.uid) {
      setPhotoDataUrl(readStoredPhoto(data.uid));
      setFeedback('');
      setActiveSide('both');
    }
  }, [isOpen, data?.uid]);

  if (!isOpen || !data) return null;

  const supportDisplay = formatSupportContact(
    supportPhone || DEFAULT_SUPPORT_PHONE
  ).displayNumber;

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback('');
    try {
      const compressed = await compressPortraitToDataUrl(file);
      setPhotoDataUrl(compressed);
      saveStoredPhoto(data.uid, compressed);
      setFeedback('Photo updated on your device ID card.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to load the selected photo.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleRemovePhoto = () => {
    setPhotoDataUrl('');
    saveStoredPhoto(data.uid, '');
    setFeedback('Photo removed.');
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(data.customerId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadPng = async (side: 'front' | 'back') => {
    setDownloadingSide(side);
    setFeedback('');
    try {
      const canvas = await renderCardCanvas(
        side,
        data,
        photoDataUrl,
        supportDisplay
      );
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `Al-Amin-ID-${data.customerId}-${side === 'front' ? 'Front' : 'Back'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setFeedback(
        `${side === 'front' ? 'Front' : 'Back'} side PNG downloaded.`
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to download PNG.'
      );
    } finally {
      setDownloadingSide(null);
    }
  };

  const handlePrint = () => {
    document.body.classList.add('printing-id-card');
    const cleanup = () => {
      document.body.classList.remove('printing-id-card');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 60);
  };

  return (
    <div
      className="id-card-print-overlay fixed inset-0 z-[90] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Official Student ID Card"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden my-auto print:border-0 print:shadow-none print:rounded-none print:max-w-none">
        {/* Top Action Bar */}
        <div className="bg-[#0B1F4D] text-white px-5 py-3.5 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <IdCard className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider truncate">
              Official Student ID · {data.customerId}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ID Card"
            className="p-1.5 rounded-md text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls Strip */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['both', 'front', 'back'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setActiveSide(mode)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  activeSide === mode
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {mode === 'both'
                  ? 'Front & Back'
                  : mode === 'front'
                  ? 'Front'
                  : 'Back'}
              </button>
            ))}

            <button
              type="button"
              onClick={() => void handleCopyId()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-md cursor-pointer"
            >
              {copiedId ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>

          {allowPhotoUpload && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handlePhotoSelect(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded-md cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#0B1F4D]" />
                <span>{photoDataUrl ? 'Change Photo' : 'Add Photo'}</span>
              </button>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-md cursor-pointer"
                  title="Remove photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Card Preview Canvas */}
        <div className="p-6 sm:p-8 bg-slate-100/80 print:bg-white print:p-6">
          <div className="flex flex-wrap items-center justify-center gap-6">
            {(activeSide === 'both' || activeSide === 'front') && (
              <div className="flex flex-col items-center gap-2">
                <StudentIdCardFace
                  side="front"
                  data={data}
                  photoDataUrl={photoDataUrl}
                  supportPhone={supportPhone}
                />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 print:text-slate-600">
                  Front Side · CR80 (54×85.6mm)
                </span>
              </div>
            )}

            {(activeSide === 'both' || activeSide === 'back') && (
              <div className="flex flex-col items-center gap-2">
                <StudentIdCardFace
                  side="back"
                  data={data}
                  photoDataUrl={photoDataUrl}
                  supportPhone={supportPhone}
                />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 print:text-slate-600">
                  Back Side · Verification &amp; Barcode
                </span>
              </div>
            )}
          </div>

          {feedback && (
            <p className="mt-4 text-center text-xs font-medium text-emerald-700 flex items-center justify-center gap-1.5 print:hidden">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{feedback}</span>
            </p>
          )}
        </div>

        {/* Download & Print Footer */}
        <div className="px-5 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <p className="text-[11px] text-slate-500">
            {allowPhotoUpload
              ? 'ছবিটি শুধু আপনার ডিভাইসেই সেভ থাকে। প্রিন্ট/PVC কার্ডের জন্য Front ও Back PNG ডাউনলোড করুন।'
              : 'PVC কার্ড প্রিন্টের জন্য উচ্চ-রেজোলিউশন Front / Back PNG ডাউনলোড অথবা Print করুন।'}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloadingSide !== null}
              onClick={() => void handleDownloadPng('front')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60"
            >
              {downloadingSide === 'front' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#0B1F4D]" />
              )}
              <span>Front PNG</span>
            </button>

            <button
              type="button"
              disabled={downloadingSide !== null}
              onClick={() => void handleDownloadPng('back')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60"
            >
              {downloadingSide === 'back' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCw className="w-3.5 h-3.5 text-[#0B1F4D]" />
              )}
              <span>Back PNG</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
