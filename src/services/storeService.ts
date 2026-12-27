import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Transaction,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  getCurrentDeviceInfo,
  type CurrentDeviceInfo,
} from '../utils/deviceIdentity';
import {
  BOOK_ITEM_ID,
  BOTH_BOOKS_ITEM_ID,
  DEFAULT_IPHONE_BOOK_SETTINGS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_SITE_INSPIRATION,
  DEFAULT_SITE_REMINDERS,
  DEFAULT_SOFTWARE_BOOK_SETTINGS,
  DEFAULT_STORE_SETTINGS,
  formatCustomerId,
  formatSupportContact,
  INSPIRATION_LIMITS,
  IPHONE_BOOK_ITEM_ID,
  normalizeMfsMode,
  REMINDER_LIMITS,
  SCHEMA_LIMITS,
  SITE_CONTENT_LIMITS,
  SOFTWARE_BOOK_ITEM_ID,
  STARTER_COURSE_TEMPLATES,
  STARTER_REMOTE_SERVICES,
  STARTER_STORE_PRODUCTS,
  STARTER_TECH_RESOURCES,
  TRAINING_SEAT_BOOKING_FEE_BDT,
  TRAINING_TOTAL_FEE_BDT,
  WALLET_DEPOSIT_ITEM_ID,
  type AccessScope,
  type AccessTokenRecord,
  type ActiveVisitorRecord,
  type AnnouncementTone,
  type BookId,
  type CertificateProgramType,
  type InspirationItem,
  type ReminderAudience,
  type ReminderSlot,
  type ReminderTargetView,
  type SiteInspirationConfig,
  type SiteRemindersConfig,
  type CertificateRecord,
  type CertificateStatus,
  type ChatSenderRole,
  type ComboBookTarget,
  type ComboBundleRecord,
  type CouponDiscountType,
  type CouponRecord,
  type CouponScope,
  type CourseLessonRecord,
  type CourseProgressRecord,
  type CourseQuizQuestion,
  type CourseQuizRecord,
  type CourseRecord,
  type DeviceChangeRequestRecord,
  type DeviceChangeStatus,
  type DeviceType,
  type EnrollmentRecord,
  type MfsChannelMode,
  type NoticeRecord,
  type NoticeTargetView,
  type OrderCategory,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type ProductCategory,
  type ProductDeliveryType,
  type ProductLicenseRecord,
  type ProductLicenseStatus,
  type ProductStockStatus,
  type RefundRequestRecord,
  type RefundStatus,
  type RefundTarget,
  type RemotePlatform,
  type RemoteServiceRecord,
  DEFAULT_REMOTE_PRICE_LABEL,
  type ReviewRecord,
  type ReviewTargetType,
  type SiteContent,
  type StoreProductRecord,
  type StoreSettingId,
  type StoreSettings,
  type SupportMessageRecord,
  type SupportThreadRecord,
  type TechResourceAccessLevel,
  type TechResourceCategory,
  type UserProfileExperience,
  type UserProfileRecord,
  type TechResourceRecord,
  type TokenStatus,
  type TrainingApplicationRecord,
  type TrainingExperienceLevel,
  type TrainingInstallmentMethod,
  type TrainingInstallmentRecord,
  type TrainingPaymentStatus,
  type TrainingShift,
  type TrainingStatus,
  type VisitorUserType,
  type WalletRecord,
} from '../types/bookStore';

const TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateAccessTokenCode(): string {
  const randomBytes = new Uint8Array(12);
  crypto.getRandomValues(randomBytes);
  const chars = Array.from(
    randomBytes,
    (byte) => TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length]
  );
  return `AMHS-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export function generateSeatConfirmationId(): string {
  const randomBytes = new Uint8Array(8);
  crypto.getRandomValues(randomBytes);
  const chars = Array.from(
    randomBytes,
    (byte) => TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length]
  );
  return `SEAT-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}`;
}

export function generateCertificateId(): string {
  const randomBytes = new Uint8Array(8);
  crypto.getRandomValues(randomBytes);
  const chars = Array.from(
    randomBytes,
    (byte) => TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length]
  );
  return `CERT-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}`;
}

const REFERRER_STORAGE_KEY = 'alamin_referrer_uid';

export function saveReferrerUid(uid: string): void {
  const clean = uid.trim();
  if (!clean || !SCHEMA_LIMITS.idPattern.test(clean)) return;
  try {
    window.localStorage.setItem(REFERRER_STORAGE_KEY, clean);
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredReferrerUid(currentUserUid?: string): string {
  try {
    const raw = (window.localStorage.getItem(REFERRER_STORAGE_KEY) ?? '').trim();
    if (!raw || !SCHEMA_LIMITS.idPattern.test(raw)) return '';
    if (currentUserUid && raw === currentUserUid) return '';
    return raw;
  } catch {
    return '';
  }
}

export function clearStoredReferrerUid(): void {
  try {
    window.localStorage.removeItem(REFERRER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function applyManualReferrerInput(
  rawInput: string,
  currentUserUid?: string
): { ok: boolean; uid?: string; reason?: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, reason: 'Please paste a referral link or friend code (UID).' };
  }
  let candidate = trimmed;
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed);
      candidate = (parsed.searchParams.get('ref') ?? '').trim();
    } else if (trimmed.includes('ref=')) {
      const match = trimmed.match(/ref=([a-zA-Z0-9_-]+)/);
      if (match?.[1]) candidate = match[1];
    }
  } catch {
    // Treat as raw UID
  }
  if (!candidate || !SCHEMA_LIMITS.idPattern.test(candidate) || candidate.length < 6) {
    return {
      ok: false,
      reason: 'Invalid referral code or link. Please paste the ?ref= link from your friend.',
    };
  }
  if (currentUserUid && candidate === currentUserUid) {
    return { ok: false, reason: 'You cannot apply your own referral code.' };
  }
  saveReferrerUid(candidate);
  return { ok: true, uid: candidate };
}

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, SCHEMA_LIMITS.couponCode.max);
}

export function computeCouponDiscount(
  basePriceBdt: number,
  coupon: Pick<CouponRecord, 'discountType' | 'discountValue'>
): number {
  const cleanBase = Math.max(1, Math.round(Number(basePriceBdt) || 0));
  const raw =
    coupon.discountType === 'fixed'
      ? Math.round(Number(coupon.discountValue) || 0)
      : Math.floor((cleanBase * (Number(coupon.discountValue) || 0)) / 100);
  if (raw <= 0) return 0;
  return raw >= cleanBase ? cleanBase - 1 : raw;
}

export function normalizeTokenCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidTokenFormat(code: string): boolean {
  return (
    code.length >= SCHEMA_LIMITS.tokenCode.min &&
    code.length <= SCHEMA_LIMITS.tokenCode.max &&
    SCHEMA_LIMITS.tokenPattern.test(code)
  );
}

export function sanitizeBookIdList(
  ids: unknown,
  maxCount: number = SCHEMA_LIMITS.bundleBooksMax
): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of ids) {
    const id = String(raw ?? '').trim().slice(0, 80);
    if (!id || !SCHEMA_LIMITS.idPattern.test(id) || seen.has(id)) continue;
    seen.add(id);
    clean.push(id);
    if (clean.length >= maxCount) break;
  }
  return clean;
}

export function deriveLegacyBookTarget(bookIds: string[]): ComboBookTarget {
  const unique = sanitizeBookIdList(bookIds);
  if (unique.length === 1) {
    const only = unique[0];
    if (
      only === BOOK_ITEM_ID ||
      only === SOFTWARE_BOOK_ITEM_ID ||
      only === IPHONE_BOOK_ITEM_ID
    ) {
      return only;
    }
    return '';
  }
  if (
    unique.length === 2 &&
    unique.includes(BOOK_ITEM_ID) &&
    unique.includes(SOFTWARE_BOOK_ITEM_ID)
  ) {
    return BOTH_BOOKS_ITEM_ID;
  }
  return '';
}

export function resolveBundleBookIds(
  bundle: Pick<ComboBundleRecord, 'includedBookTarget' | 'includedBookIds'>
): string[] {
  if (Array.isArray(bundle.includedBookIds)) {
    return sanitizeBookIdList(
      bundle.includedBookIds,
      SCHEMA_LIMITS.bundleBooksMax
    );
  }
  if (bundle.includedBookTarget === BOTH_BOOKS_ITEM_ID) {
    return [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID];
  }
  if (
    bundle.includedBookTarget === BOOK_ITEM_ID ||
    bundle.includedBookTarget === SOFTWARE_BOOK_ITEM_ID ||
    bundle.includedBookTarget === IPHONE_BOOK_ITEM_ID
  ) {
    return [bundle.includedBookTarget];
  }
  return [];
}

/**
 * Returns the exact list of book IDs this token unlocks.
 * When `token.allowedBookIds` is present, it is the sole source of truth so
 * unselected or future books are NEVER granted automatically.
 */
export function resolveTokenAllowedBookIds(
  token: AccessTokenRecord | null | undefined
): string[] {
  if (!token || token.status !== 'active') return [];
  if (Array.isArray(token.allowedBookIds)) {
    return sanitizeBookIdList(
      token.allowedBookIds,
      SCHEMA_LIMITS.tokenAllowedBooksMax
    );
  }
  // Legacy tokens created before explicit allowedBookIds existed
  if (token.accessScope === 'bundle') {
    if (token.courseId === BOTH_BOOKS_ITEM_ID || token.courseId === '') {
      // Legacy 1+1 / both-books bundles cover Hardware + Software only — never iPhone Pro or future books
      return [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID];
    }
    if (token.courseId === SOFTWARE_BOOK_ITEM_ID) {
      return [SOFTWARE_BOOK_ITEM_ID];
    }
    if (token.courseId === IPHONE_BOOK_ITEM_ID) {
      return [IPHONE_BOOK_ITEM_ID];
    }
    if (token.courseId === BOOK_ITEM_ID) {
      return [BOOK_ITEM_ID];
    }
    return [];
  }
  if (token.accessScope === 'book' && token.courseId === BOTH_BOOKS_ITEM_ID) {
    return [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID];
  }
  if (token.courseId === SOFTWARE_BOOK_ITEM_ID) {
    return [SOFTWARE_BOOK_ITEM_ID];
  }
  if (token.courseId === IPHONE_BOOK_ITEM_ID) {
    return [IPHONE_BOOK_ITEM_ID];
  }
  if (token.accessScope === 'book') {
    return [BOOK_ITEM_ID];
  }
  return [];
}

export function resolveBookIdFromToken(
  token: AccessTokenRecord | null | undefined
): BookId {
  const allowed = resolveTokenAllowedBookIds(token);
  if (allowed.length > 0) {
    const first = allowed[0];
    if (
      first === BOOK_ITEM_ID ||
      first === SOFTWARE_BOOK_ITEM_ID ||
      first === IPHONE_BOOK_ITEM_ID
    ) {
      return first;
    }
  }
  if (token?.courseId === SOFTWARE_BOOK_ITEM_ID) {
    return SOFTWARE_BOOK_ITEM_ID;
  }
  if (token?.courseId === IPHONE_BOOK_ITEM_ID) {
    return IPHONE_BOOK_ITEM_ID;
  }
  return BOOK_ITEM_ID;
}

export function isBothBooksToken(
  token: AccessTokenRecord | null | undefined
): boolean {
  if (!token || token.status !== 'active') return false;
  return resolveTokenAllowedBookIds(token).length > 1;
}

export function canTokenAccessBook(
  token: AccessTokenRecord | null | undefined,
  bookId: string
): boolean {
  if (!token || token.status !== 'active') return false;
  return resolveTokenAllowedBookIds(token).includes(bookId);
}

/**
 * Checks whether an active access token grants access to a specific video course.
 * When `token.allowedCourseIds` is present, it is the sole source of truth for bundles
 * so books-only or partial combos can never unlock unrelated paid courses.
 */
export function canTokenAccessCourse(
  token: AccessTokenRecord | null | undefined,
  courseId: string
): boolean {
  if (!token || token.status !== 'active' || !courseId) return false;
  if (token.accessScope === 'course') {
    return token.courseId === courseId;
  }
  if (token.accessScope === 'bundle') {
    if (Array.isArray(token.allowedCourseIds)) {
      return token.allowedCourseIds.includes(courseId);
    }
    return false;
  }
  return false;
}

export interface ParsedVideoSource {
  type: 'iframe' | 'video' | 'invalid';
  embedUrl: string;
  providerLabel: string;
  isGoogleDrive: boolean;
}

/**
 * Safely parses YouTube videos & playlists, Vimeo, Google Drive, Bunny Stream,
 * or direct HTTPS MP4 links. Rejects non-HTTPS URLs.
 */
export function parseEmbedVideoUrl(rawUrl: string): ParsedVideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      type: 'invalid',
      embedUrl: '',
      providerLabel: 'Missing URL',
      isGoogleDrive: false,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      type: 'invalid',
      embedUrl: '',
      providerLabel: 'Invalid URL',
      isGoogleDrive: false,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      type: 'invalid',
      embedUrl: '',
      providerLabel: 'HTTPS required',
      isGoogleDrive: false,
    };
  }

  const host = parsed.hostname.toLowerCase();

  // YouTube (videos, shorts, live, playlists)
  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtu.be' ||
    host === 'www.youtube-nocookie.com'
  ) {
    const listId = parsed.searchParams.get('list') ?? '';
    if (
      parsed.pathname === '/playlist' &&
      listId &&
      /^[a-zA-Z0-9_-]{8,64}$/.test(listId)
    ) {
      return {
        type: 'iframe',
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listId)}&rel=0`,
        providerLabel: 'YouTube Playlist',
        isGoogleDrive: false,
      };
    }

    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else if (parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else if (parsed.pathname.startsWith('/live/')) {
      videoId = parsed.pathname.split('/')[2] ?? '';
    } else {
      videoId = parsed.searchParams.get('v') ?? '';
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      const playlistParam =
        listId && /^[a-zA-Z0-9_-]{8,64}$/.test(listId)
          ? `&list=${encodeURIComponent(listId)}`
          : '';
      return {
        type: 'iframe',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1${playlistParam}`,
        providerLabel: listId ? 'YouTube Playlist Video' : 'YouTube Video',
        isGoogleDrive: false,
      };
    }
  }

  // Vimeo
  if (
    host === 'vimeo.com' ||
    host === 'www.vimeo.com' ||
    host === 'player.vimeo.com'
  ) {
    const segments = parsed.pathname.split('/').filter(Boolean);
    const id = segments[segments.length - 1] ?? '';
    if (/^\d{5,15}$/.test(id)) {
      return {
        type: 'iframe',
        embedUrl: `https://player.vimeo.com/video/${id}`,
        providerLabel: 'Vimeo Video',
        isGoogleDrive: false,
      };
    }
  }

  // Google Drive shared video (/file/d/<ID>/view -> /preview)
  if (host === 'drive.google.com') {
    const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (match?.[1]) {
      return {
        type: 'iframe',
        embedUrl: `https://drive.google.com/file/d/${match[1]}/preview`,
        providerLabel: 'Google Drive Video',
        isGoogleDrive: true,
      };
    }
  }

  // Bunny Stream / generic HTTPS embed URL
  if (host.includes('mediadelivery.net') || parsed.pathname.includes('/embed/')) {
    return {
      type: 'iframe',
      embedUrl: parsed.toString(),
      providerLabel: 'Embedded Stream',
      isGoogleDrive: false,
    };
  }

  // Direct MP4 / WebM / OGG video file
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      type: 'video',
      embedUrl: parsed.toString(),
      providerLabel: 'Direct HD Video',
      isGoogleDrive: false,
    };
  }

  return {
    type: 'iframe',
    embedUrl: parsed.toString(),
    providerLabel: 'External HTTPS Video',
    isGoogleDrive: false,
  };
}

function mapOrderDoc(id: string, data: Record<string, unknown>): OrderRecord {
  const rawQty = Number(data.quantity);
  const quantity =
    Number.isFinite(rawQty) && rawQty >= 1
      ? Math.min(SCHEMA_LIMITS.orderQuantity.max, Math.floor(rawQty))
      : undefined;
  return {
    id,
    buyerUid: String(data.buyerUid ?? ''),
    buyerName: String(data.buyerName ?? ''),
    buyerEmail: String(data.buyerEmail ?? ''),
    buyerPhone: String(data.buyerPhone ?? ''),
    orderCategory: (data.orderCategory ?? 'book') as OrderCategory,
    itemId: String(data.itemId ?? BOOK_ITEM_ID),
    itemTitle: String(
      data.itemTitle ?? 'Android Mobile Hardware & Schematic Repair (PDF)'
    ),
    ...(quantity !== undefined ? { quantity } : {}),
    deviceInfo: String(data.deviceInfo ?? ''),
    paymentMethod: (data.paymentMethod ?? 'bkash') as PaymentMethod,
    ...(data.paymentMode === 'payment' ||
    data.paymentMode === 'agent' ||
    data.paymentMode === 'send_money'
      ? { paymentMode: data.paymentMode as MfsChannelMode }
      : {}),
    senderNumber: String(data.senderNumber ?? ''),
    transactionId: String(data.transactionId ?? ''),
    amountBdt: Number(data.amountBdt ?? 0),
    status: (data.status ?? 'pending') as OrderStatus,
    accessTokenCode: String(data.accessTokenCode ?? ''),
    deliveredLicense: String(data.deliveredLicense ?? ''),
    softwareVersion: String(data.softwareVersion ?? ''),
    deliveredDownloadUrl: sanitizeHttpsUrl(
      String(data.deliveredDownloadUrl ?? '')
    ),
    downloadNote: String(data.downloadNote ?? ''),
    courierName: String(data.courierName ?? ''),
    trackingNumber: String(data.trackingNumber ?? ''),
    couponCode: String(data.couponCode ?? ''),
    discountBdt: Number(data.discountBdt ?? 0),
    referredByUid: String(data.referredByUid ?? ''),
    referralCredited: Boolean(data.referralCredited ?? false),
    adminNote: String(data.adminNote ?? ''),
    createdAt: data.createdAt as OrderRecord['createdAt'],
    updatedAt: data.updatedAt as OrderRecord['updatedAt'],
  };
}

function mapWalletDoc(id: string, data: Record<string, unknown>): WalletRecord {
  return {
    uid: String(data.uid ?? id),
    email: String(data.email ?? ''),
    displayName: String(data.displayName ?? ''),
    balanceBdt: Number(data.balanceBdt ?? 0),
    totalSpentBdt: Number(data.totalSpentBdt ?? 0),
    demoClaimed: Boolean(data.demoClaimed ?? false),
    referralCount: Number(data.referralCount ?? 0),
    referralBonusBdt: Number(data.referralBonusBdt ?? 0),
    createdAt: data.createdAt as WalletRecord['createdAt'],
    updatedAt: data.updatedAt as WalletRecord['updatedAt'],
  };
}

function mapAccessTokenDoc(
  id: string,
  data: Record<string, unknown>
): AccessTokenRecord {
  return {
    id,
    tokenCode: String(data.tokenCode ?? id),
    label: String(data.label ?? 'Licensed Reader'),
    orderId: String(data.orderId ?? 'manual'),
    buyerUid: String(data.buyerUid ?? ''),
    accessScope: (data.accessScope ?? 'book') as AccessScope,
    courseId: String(data.courseId ?? ''),
    ...(Array.isArray(data.allowedBookIds)
      ? {
          allowedBookIds: sanitizeBookIdList(
            data.allowedBookIds,
            SCHEMA_LIMITS.tokenAllowedBooksMax
          ),
        }
      : {}),
    ...(Array.isArray(data.allowedCourseIds)
      ? {
          allowedCourseIds: sanitizeBookIdList(
            data.allowedCourseIds,
            SCHEMA_LIMITS.tokenAllowedCoursesMax
          ),
        }
      : {}),
    status: (data.status ?? 'active') as TokenStatus,
    viewCount: Number(data.viewCount ?? 0),
    maxViews: Number(data.maxViews ?? 100),
    mobileDeviceId: String(data.mobileDeviceId ?? ''),
    mobileDeviceName: String(data.mobileDeviceName ?? ''),
    desktopDeviceId: String(data.desktopDeviceId ?? ''),
    desktopDeviceName: String(data.desktopDeviceName ?? ''),
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: data.createdAt as AccessTokenRecord['createdAt'],
    updatedAt: data.updatedAt as AccessTokenRecord['updatedAt'],
  };
}

function mapCourseDoc(id: string, data: Record<string, unknown>): CourseRecord {
  const summaries = Array.isArray(data.lessonSummaries)
    ? data.lessonSummaries
        .map((s) => String(s))
        .slice(0, SCHEMA_LIMITS.lessonSummariesMax)
    : [];
  return {
    id,
    title: String(data.title ?? ''),
    subtitle: String(data.subtitle ?? ''),
    category: String(data.category ?? 'Hardware'),
    priceBdt: Number(data.priceBdt ?? 500),
    regularPriceBdt: Number(data.regularPriceBdt ?? 1000),
    durationLabel: String(data.durationLabel ?? ''),
    previewVideoUrl: String(data.previewVideoUrl ?? ''),
    lessonSummaries: summaries,
    isPublished: Boolean(data.isPublished ?? false),
    createdAt: data.createdAt as CourseRecord['createdAt'],
    updatedAt: data.updatedAt as CourseRecord['updatedAt'],
  };
}

function mapLessonDoc(
  id: string,
  data: Record<string, unknown>
): CourseLessonRecord {
  return {
    id,
    courseId: String(data.courseId ?? ''),
    orderIndex: Number(data.orderIndex ?? 1),
    title: String(data.title ?? ''),
    duration: String(data.duration ?? ''),
    videoUrl: String(data.videoUrl ?? ''),
    isFreePreview: Boolean(data.isFreePreview ?? false),
    createdAt: data.createdAt as CourseLessonRecord['createdAt'],
    updatedAt: data.updatedAt as CourseLessonRecord['updatedAt'],
  };
}

function mapRemoteServiceDoc(
  id: string,
  data: Record<string, unknown>
): RemoteServiceRecord {
  return {
    id,
    platform: (data.platform === 'iphone' ? 'iphone' : 'android') as RemotePlatform,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    supportedModels: String(data.supportedModels ?? ''),
    priceLabel:
      String(data.priceLabel ?? '').trim() || DEFAULT_REMOTE_PRICE_LABEL,
    hasLegacyPriceBdt: Object.prototype.hasOwnProperty.call(data, 'priceBdt'),
    estimatedTime: String(data.estimatedTime ?? '30 Minutes'),
    isAvailable: Boolean(data.isAvailable ?? true),
    imageUrl: sanitizeServiceImageUrl(String(data.imageUrl ?? '')),
    createdAt: data.createdAt as RemoteServiceRecord['createdAt'],
    updatedAt: data.updatedAt as RemoteServiceRecord['updatedAt'],
  };
}

export function sanitizeHttpsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function sanitizeServiceImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > SCHEMA_LIMITS.serviceImageUrl.max) return '';
  if (trimmed.startsWith('https://')) return trimmed;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export async function compressImageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const maxDim = 800;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is not supported in this browser.');
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/webp', 0.78);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    }
    if (dataUrl.length > SCHEMA_LIMITS.serviceImageUrl.max) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.55);
    }
    if (dataUrl.length > SCHEMA_LIMITS.serviceImageUrl.max) {
      throw new Error('Image is still too large after compression. Choose a smaller image.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function mapStoreSettingsDoc(
  data: Record<string, unknown>,
  settingId: StoreSettingId = 'main'
): StoreSettings {
  const fallback =
    settingId === 'software_book'
      ? DEFAULT_SOFTWARE_BOOK_SETTINGS
      : settingId === 'iphone_book'
      ? DEFAULT_IPHONE_BOOK_SETTINGS
      : DEFAULT_STORE_SETTINGS;
  const rawTone = String(data.announcementTone ?? 'info');
  const announcementTone: AnnouncementTone =
    rawTone === 'emerald' || rawTone === 'amber' ? rawTone : 'info';
  const rawApkUrl = String(data.apkDownloadUrl ?? '').trim();
  const apkDownloadUrl = rawApkUrl.startsWith('https://')
    ? rawApkUrl
    : fallback.apkDownloadUrl ?? '';
  const rawExeUrl = String(data.exeDownloadUrl ?? '').trim();
  const exeDownloadUrl = rawExeUrl.startsWith('https://')
    ? rawExeUrl
    : fallback.exeDownloadUrl ?? '';
  return {
    bookTitle: String(data.bookTitle ?? fallback.bookTitle),
    bookSubtitle: String(data.bookSubtitle ?? fallback.bookSubtitle),
    priceBdt: Number(data.priceBdt ?? fallback.priceBdt),
    regularPriceBdt: Number(data.regularPriceBdt ?? fallback.regularPriceBdt),
    bkashNumber: String(data.bkashNumber ?? ''),
    bkashMode: normalizeMfsMode(String(data.bkashMode ?? '')),
    nagadNumber: String(data.nagadNumber ?? ''),
    nagadMode: normalizeMfsMode(String(data.nagadMode ?? '')),
    rocketNumber: String(data.rocketNumber ?? ''),
    rocketMode: normalizeMfsMode(String(data.rocketMode ?? '')),
    bankDetails: String(data.bankDetails ?? ''),
    whatsappNumber: formatSupportContact(String(data.whatsappNumber ?? '')).displayNumber,
    paymentInstructions: String(
      data.paymentInstructions ?? fallback.paymentInstructions
    ),
    isAvailable: Boolean(data.isAvailable ?? true),
    isFree: Boolean(data.isFree ?? false),
    coverImageUrl: sanitizeServiceImageUrl(String(data.coverImageUrl ?? '')),
    comboFreeBookEnabled: Boolean(data.comboFreeBookEnabled ?? false),
    announcementEnabled: Boolean(data.announcementEnabled ?? false),
    announcementText: String(data.announcementText ?? ''),
    announcementTone,
    apkDownloadUrl,
    exeDownloadUrl,
    referralBonusBdt: Number(data.referralBonusBdt ?? 50),
    videoAdEnabled: Boolean(data.videoAdEnabled ?? false),
    videoAdFreeOnly:
      data.videoAdFreeOnly === undefined ? true : Boolean(data.videoAdFreeOnly),
    videoAdUrl: String(data.videoAdUrl ?? '').trim().startsWith('https://')
      ? String(data.videoAdUrl ?? '').trim()
      : '',
    videoAdTitle: String(data.videoAdTitle ?? 'Sponsored Video'),
    videoAdSkipSeconds: Number.isFinite(Number(data.videoAdSkipSeconds))
      ? Math.max(0, Math.min(60, Math.round(Number(data.videoAdSkipSeconds))))
      : 5,
    videoAdCtaUrl: String(data.videoAdCtaUrl ?? '').trim().startsWith('https://')
      ? String(data.videoAdCtaUrl ?? '').trim()
      : '',
    videoAdCtaLabel: String(data.videoAdCtaLabel ?? 'বিস্তারিত দেখুন'),
    updatedAt: data.updatedAt as StoreSettings['updatedAt'],
  };
}

export function subscribeToStoreSettings(
  onData: (settings: StoreSettings) => void,
  settingId: StoreSettingId = 'main'
): Unsubscribe {
  const path = `storeSettings/${settingId}`;
  const fallback =
    settingId === 'software_book'
      ? DEFAULT_SOFTWARE_BOOK_SETTINGS
      : settingId === 'iphone_book'
      ? DEFAULT_IPHONE_BOOK_SETTINGS
      : DEFAULT_STORE_SETTINGS;
  return onSnapshot(
    doc(db, 'storeSettings', settingId),
    (snap) => {
      if (!snap.exists()) {
        onData(fallback);
        return;
      }
      onData(mapStoreSettingsDoc(snap.data(), settingId));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function fetchStoreSettings(
  settingId: StoreSettingId = 'main'
): Promise<StoreSettings> {
  const path = `storeSettings/${settingId}`;
  const fallback =
    settingId === 'software_book'
      ? DEFAULT_SOFTWARE_BOOK_SETTINGS
      : settingId === 'iphone_book'
      ? DEFAULT_IPHONE_BOOK_SETTINGS
      : DEFAULT_STORE_SETTINGS;
  try {
    const snap = await getDoc(doc(db, 'storeSettings', settingId));
    if (!snap.exists()) {
      return fallback;
    }
    return mapStoreSettingsDoc(snap.data(), settingId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(
  settings: Omit<StoreSettings, 'updatedAt'>,
  settingId: StoreSettingId = 'main'
): Promise<Omit<StoreSettings, 'updatedAt'>> {
  const path = `storeSettings/${settingId}`;
  const rawPrice = Number(settings.priceBdt);
  if (
    !Number.isFinite(rawPrice) ||
    rawPrice < SCHEMA_LIMITS.priceBdt.min ||
    rawPrice > SCHEMA_LIMITS.priceBdt.max
  ) {
    throw new Error(
      `Book selling price must be between ৳${SCHEMA_LIMITS.priceBdt.min} and ৳${SCHEMA_LIMITS.priceBdt.max.toLocaleString()}.`
    );
  }

  const rawRegular = Number(settings.regularPriceBdt);
  if (
    !Number.isFinite(rawRegular) ||
    rawRegular < SCHEMA_LIMITS.regularPriceBdt.min ||
    rawRegular > SCHEMA_LIMITS.regularPriceBdt.max
  ) {
    throw new Error(
      `Book regular price must be between ৳${SCHEMA_LIMITS.regularPriceBdt.min} and ৳${SCHEMA_LIMITS.regularPriceBdt.max.toLocaleString()}.`
    );
  }

  const rawApk = (settings.apkDownloadUrl ?? '').trim().slice(0, SCHEMA_LIMITS.apkDownloadUrl.max);
  if (rawApk && !rawApk.startsWith('https://')) {
    throw new Error('Android APK download URL must start with https://');
  }
  const rawExe = (settings.exeDownloadUrl ?? '').trim().slice(0, SCHEMA_LIMITS.exeDownloadUrl.max);
  if (rawExe && !rawExe.startsWith('https://')) {
    throw new Error('Windows PC .EXE download URL must start with https://');
  }
  const rawRefBonus = Number(settings.referralBonusBdt ?? 50);
  const referralBonusBdt = Number.isFinite(rawRefBonus)
    ? Math.max(
        SCHEMA_LIMITS.referralBonusBdt.min,
        Math.min(SCHEMA_LIMITS.referralBonusBdt.max, Math.round(rawRefBonus))
      )
    : 50;
  const rawVideoAdUrl = (settings.videoAdUrl ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.videoAdUrl.max);
  if (rawVideoAdUrl && !rawVideoAdUrl.startsWith('https://')) {
    throw new Error('Video Ad URL must start with https://');
  }
  const rawVideoAdCtaUrl = (settings.videoAdCtaUrl ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.videoAdCtaUrl.max);
  if (rawVideoAdCtaUrl && !rawVideoAdCtaUrl.startsWith('https://')) {
    throw new Error('Video Ad CTA button link must start with https://');
  }
  const rawSkipSeconds = Number(settings.videoAdSkipSeconds ?? 5);
  const videoAdSkipSeconds = Number.isFinite(rawSkipSeconds)
    ? Math.max(
        SCHEMA_LIMITS.videoAdSkipSeconds.min,
        Math.min(SCHEMA_LIMITS.videoAdSkipSeconds.max, Math.round(rawSkipSeconds))
      )
    : 5;
  const videoAdEnabled = Boolean(settings.videoAdEnabled ?? false);
  const videoAdFreeOnly =
    settings.videoAdFreeOnly === undefined
      ? true
      : Boolean(settings.videoAdFreeOnly);
  const videoAdTitle = (settings.videoAdTitle ?? 'Sponsored Video')
    .trim()
    .slice(0, SCHEMA_LIMITS.videoAdTitle.max);
  const videoAdCtaLabel = (settings.videoAdCtaLabel ?? 'বিস্তারিত দেখুন')
    .trim()
    .slice(0, SCHEMA_LIMITS.videoAdCtaLabel.max);
  const rawTone = settings.announcementTone ?? 'info';
  const announcementTone: AnnouncementTone =
    rawTone === 'emerald' || rawTone === 'amber' ? rawTone : 'info';

  const cleanSettings: Omit<StoreSettings, 'updatedAt'> = {
    bookTitle: settings.bookTitle.trim().slice(0, SCHEMA_LIMITS.bookTitle.max),
    bookSubtitle: settings.bookSubtitle
      .trim()
      .slice(0, SCHEMA_LIMITS.bookSubtitle.max),
    priceBdt: Math.round(rawPrice),
    regularPriceBdt: Math.round(rawRegular),
    bkashNumber: settings.bkashNumber
      .trim()
      .slice(0, SCHEMA_LIMITS.phoneNumber.max),
    bkashMode: normalizeMfsMode(settings.bkashMode),
    nagadNumber: settings.nagadNumber
      .trim()
      .slice(0, SCHEMA_LIMITS.phoneNumber.max),
    nagadMode: normalizeMfsMode(settings.nagadMode),
    rocketNumber: settings.rocketNumber
      .trim()
      .slice(0, SCHEMA_LIMITS.phoneNumber.max),
    rocketMode: normalizeMfsMode(settings.rocketMode),
    bankDetails: settings.bankDetails
      .trim()
      .slice(0, SCHEMA_LIMITS.bankDetails.max),
    whatsappNumber: settings.whatsappNumber
      .trim()
      .slice(0, SCHEMA_LIMITS.phoneNumber.max),
    paymentInstructions: settings.paymentInstructions
      .trim()
      .slice(0, SCHEMA_LIMITS.paymentInstructions.max),
    isAvailable: Boolean(settings.isAvailable),
    isFree: Boolean(settings.isFree ?? false),
    coverImageUrl: sanitizeServiceImageUrl(settings.coverImageUrl ?? ''),
    comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
    ...(settingId === 'main'
      ? {
          announcementEnabled: Boolean(settings.announcementEnabled ?? false),
          announcementText: (settings.announcementText ?? '')
            .trim()
            .slice(0, SCHEMA_LIMITS.announcementText.max),
          announcementTone,
          apkDownloadUrl: rawApk,
          exeDownloadUrl: rawExe,
          referralBonusBdt,
          videoAdEnabled,
          videoAdFreeOnly,
          videoAdUrl: rawVideoAdUrl,
          videoAdTitle,
          videoAdSkipSeconds,
          videoAdCtaUrl: rawVideoAdCtaUrl,
          videoAdCtaLabel,
        }
      : {}),
  };

  if (cleanSettings.bookTitle.length < SCHEMA_LIMITS.bookTitle.min) {
    throw new Error('Book title must be at least 3 characters.');
  }
  if (cleanSettings.bookSubtitle.length < SCHEMA_LIMITS.bookSubtitle.min) {
    throw new Error('Book subtitle must be at least 3 characters.');
  }

  try {
    await setDoc(doc(db, 'storeSettings', settingId), {
      ...cleanSettings,
      updatedAt: serverTimestamp(),
    });
    return cleanSettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ======================= WALLET SYSTEM =======================

export function subscribeToMyWallet(
  uid: string,
  onData: (wallet: WalletRecord | null) => void
): Unsubscribe {
  const path = `wallets/${uid}`;
  return onSnapshot(
    doc(db, 'wallets', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapWalletDoc(snap.id, snap.data()));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToAdminWallets(
  onData: (wallets: WalletRecord[]) => void
): Unsubscribe {
  const path = 'wallets';
  const q = query(
    collection(db, path),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapWalletDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// Deposit-only wallet: created automatically on first Admin deposit approval or Admin adjustment.

export async function submitWalletDepositOrder(params: {
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethod: Exclude<PaymentMethod, 'wallet'>;
  paymentMode?: MfsChannelMode;
  senderNumber: string;
  transactionId: string;
  amountBdt: number;
}): Promise<string> {
  const amountBdt = Math.max(
    SCHEMA_LIMITS.orderAmountBdt.min,
    Math.min(SCHEMA_LIMITS.orderAmountBdt.max, Math.round(Number(params.amountBdt) || 500))
  );
  return createOrder({
    buyerUid: params.buyerUid,
    buyerName: params.buyerName,
    buyerEmail: params.buyerEmail,
    buyerPhone: params.buyerPhone,
    orderCategory: 'wallet',
    itemId: WALLET_DEPOSIT_ITEM_ID,
    itemTitle: `Wallet Balance Deposit (৳${amountBdt})`,
    deviceInfo: '',
    paymentMethod: params.paymentMethod,
    ...(params.paymentMode ? { paymentMode: params.paymentMode } : {}),
    senderNumber: params.senderNumber,
    transactionId: params.transactionId,
    amountBdt,
  });
}

export async function approveWalletDepositOrder(params: {
  order: OrderRecord;
  adminNote?: string;
}): Promise<void> {
  const { order } = params;
  const walletRef = doc(db, 'wallets', order.buyerUid);
  const orderRef = doc(db, 'orders', order.id);
  const adminNote = (
    params.adminNote?.trim() ||
    `Deposit of ৳${order.amountBdt} verified & added to Wallet Balance.`
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    await runTransaction(db, async (tx) => {
      const [orderSnap, walletSnap] = await Promise.all([
        tx.get(orderRef),
        tx.get(walletRef),
      ]);
      if (!orderSnap.exists()) {
        throw new Error('This deposit order no longer exists.');
      }
      const freshOrder = orderSnap.data();
      if (freshOrder.status !== 'pending') {
        throw new Error(
          `This deposit has already been processed (status: ${String(freshOrder.status)}).`
        );
      }

      const added = Math.max(
        0,
        Math.round(Number(freshOrder.amountBdt ?? order.amountBdt) || 0)
      );

      if (!walletSnap.exists()) {
        tx.set(walletRef, {
          uid: order.buyerUid,
          email: String(freshOrder.buyerEmail ?? order.buyerEmail).slice(
            0,
            SCHEMA_LIMITS.buyerEmail.max
          ),
          displayName: String(freshOrder.buyerName ?? order.buyerName).slice(
            0,
            SCHEMA_LIMITS.buyerName.max
          ),
          balanceBdt: added,
          totalSpentBdt: 0,
          demoClaimed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const current = mapWalletDoc(walletSnap.id, walletSnap.data());
        const nextBalance = Math.min(
          SCHEMA_LIMITS.walletBalanceBdt.max,
          Math.round(current.balanceBdt + added)
        );
        tx.update(walletRef, {
          balanceBdt: nextBalance,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(orderRef, {
        status: 'approved',
        adminNote,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `orders/${order.id} & wallets/${order.buyerUid}`
    );
  }
}

export async function adminAdjustWalletBalance(params: {
  uid: string;
  email: string;
  displayName: string;
  nextBalanceBdt: number;
}): Promise<void> {
  const path = `wallets/${params.uid}`;
  const clamped = Math.max(
    0,
    Math.min(SCHEMA_LIMITS.walletBalanceBdt.max, Math.round(params.nextBalanceBdt))
  );
  try {
    const snap = await getDoc(doc(db, 'wallets', params.uid));
    if (!snap.exists()) {
      await setDoc(doc(db, 'wallets', params.uid), {
        uid: params.uid,
        email: params.email.trim().slice(0, SCHEMA_LIMITS.buyerEmail.max),
        displayName: params.displayName
          .trim()
          .slice(0, SCHEMA_LIMITS.buyerName.max),
        balanceBdt: clamped,
        totalSpentBdt: 0,
        demoClaimed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'wallets', params.uid), {
        balanceBdt: clamped,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface PayWithWalletInput {
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  orderCategory: Exclude<OrderCategory, 'wallet'>;
  itemId: string;
  itemTitle: string;
  quantity?: number;
  softwareVersion?: string;
  deviceInfo?: string;
  amountBdt: number;
  couponCode?: string;
  discountBdt?: number;
  referredByUid?: string;
}

export async function payOrderWithWallet(
  input: PayWithWalletInput
): Promise<{ orderId: string; accessTokenCode: string }> {
  const buyerName = input.buyerName.trim().slice(0, SCHEMA_LIMITS.buyerName.max);
  const buyerEmail = input.buyerEmail
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerEmail.max);
  const buyerPhone = input.buyerPhone
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerPhone.max);
  const itemId = input.itemId.trim().slice(0, SCHEMA_LIMITS.itemId.max);
  const itemTitle = input.itemTitle.trim().slice(0, SCHEMA_LIMITS.itemTitle.max);
  const deviceInfo = (input.deviceInfo ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.deviceInfo.max);
  const isRemote = input.orderCategory === 'remote';
  const isProduct = input.orderCategory === 'product';
  const cleanSoftwareVersion = (input.softwareVersion ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.softwareVersion.max);
  const safeQty = isProduct
    ? Math.max(
        SCHEMA_LIMITS.orderQuantity.min,
        Math.min(
          SCHEMA_LIMITS.orderQuantity.max,
          Math.floor(Number(input.quantity) || 1)
        )
      )
    : 1;
  const amountBdt = Math.round(Number(input.amountBdt) || 0);
  const cleanCouponCode = normalizeCouponCode(input.couponCode ?? '');
  const cleanDiscountBdt = cleanCouponCode
    ? Math.max(0, Math.round(Number(input.discountBdt) || 0))
    : 0;
  const rawReferrer = (input.referredByUid ?? getStoredReferrerUid(input.buyerUid)).trim();
  const cleanReferrer =
    rawReferrer &&
    SCHEMA_LIMITS.idPattern.test(rawReferrer) &&
    rawReferrer !== input.buyerUid
      ? rawReferrer
      : '';

  if (buyerName.length < SCHEMA_LIMITS.buyerName.min) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (buyerPhone.length < SCHEMA_LIMITS.buyerPhone.min) {
    throw new Error('Please enter a valid WhatsApp/contact phone number.');
  }
  if (isRemote && deviceInfo.length < 3) {
    throw new Error(
      'Please enter your device model and AnyDesk/TeamViewer ID for remote servicing.'
    );
  }
  if (isProduct && deviceInfo.length < 3) {
    throw new Error(
      'Please enter your Software Account Email/Username or Courier Delivery Address.'
    );
  }

  const walletRef = doc(db, 'wallets', input.buyerUid);
  const orderRef = doc(collection(db, 'orders'));

  try {
    const walletSnap = await getDoc(walletRef);
    if (!walletSnap.exists()) {
      throw new Error(
        'Your wallet balance is ৳0. Please deposit funds in Account → Wallet and wait for admin approval.'
      );
    }

    const wallet = mapWalletDoc(walletSnap.id, walletSnap.data());
    if (wallet.balanceBdt < amountBdt) {
      throw new Error(
        `Insufficient wallet balance (৳${wallet.balanceBdt}). Need ৳${amountBdt} — please deposit funds first.`
      );
    }

    let comboFreeBook = false;
    let bundleBookTarget: ComboBookTarget = '';
    let bundleBookIds: string[] = [];
    let bundleCourseIds: string[] = [];
    if (
      input.orderCategory === 'book' &&
      (itemId === BOOK_ITEM_ID || itemId === SOFTWARE_BOOK_ITEM_ID)
    ) {
      const mainSnap = await getDoc(doc(db, 'storeSettings', 'main'));
      comboFreeBook = mainSnap.exists()
        ? Boolean(mainSnap.data()?.comboFreeBookEnabled ?? false)
        : false;
    } else if (input.orderCategory === 'bundle') {
      const bundleSnap = await getDoc(doc(db, 'comboBundles', itemId));
      if (!bundleSnap.exists()) {
        throw new Error('This combo bundle is no longer available.');
      }
      const b = mapComboBundleDoc(bundleSnap.id, bundleSnap.data());
      if (!b.isPublished) {
        throw new Error('This combo bundle is currently paused by Admin.');
      }
      bundleBookIds = resolveBundleBookIds(b);
      bundleBookTarget = deriveLegacyBookTarget(bundleBookIds);
      bundleCourseIds = b.includedCourseIds;
    }

    const nextBalance = Math.round(wallet.balanceBdt - amountBdt);
    const nextSpent = Math.round(wallet.totalSpentBdt + amountBdt);
    const requiresToken = !isRemote && !isProduct;
    const tokenCode = requiresToken ? generateAccessTokenCode() : '';
    const txRef = `WALLET-${orderRef.id.slice(0, 8).toUpperCase()}`;

    const batch = writeBatch(db);

    if (cleanCouponCode) {
      batch.update(doc(db, 'coupons', cleanCouponCode), {
        usedCount: increment(1),
        lastOrderId: orderRef.id,
        updatedAt: serverTimestamp(),
      });
    }

    // 1. Deduct balance atomically (bound to this single order ID to prevent batch double-spend)
    batch.update(walletRef, {
      balanceBdt: nextBalance,
      totalSpentBdt: nextSpent,
      lastSpendRef: orderRef.id,
      updatedAt: serverTimestamp(),
    });

    // 2. Create order record
    batch.set(orderRef, {
      buyerUid: input.buyerUid,
      buyerName,
      buyerEmail,
      buyerPhone,
      orderCategory: input.orderCategory,
      itemId,
      itemTitle,
      ...(isProduct ? { quantity: safeQty } : {}),
      ...(cleanSoftwareVersion ? { softwareVersion: cleanSoftwareVersion } : {}),
      deviceInfo,
      paymentMethod: 'wallet',
      senderNumber: 'Wallet Balance',
      transactionId: txRef,
      amountBdt,
      ...(cleanCouponCode ? { couponCode: cleanCouponCode, discountBdt: cleanDiscountBdt } : {}),
      ...(cleanReferrer ? { referredByUid: cleanReferrer, referralCredited: false } : {}),
      status: requiresToken ? 'approved' : 'pending',
      accessTokenCode: tokenCode,
      adminNote: isRemote
        ? 'Paid via Wallet Balance. Waiting for Admin remote AnyDesk session.'
        : isProduct
        ? 'Paid via Wallet Balance. Waiting for Admin license activation / dispatch.'
        : input.orderCategory === 'bundle'
        ? 'Paid via Wallet Balance · Combo Bundle unlocked.'
        : comboFreeBook
        ? 'Paid via Wallet Balance · Both Books (1+1 Free Offer) unlocked.'
        : 'Paid instantly via Wallet Balance & unlocked.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 3. Issue access token + enrollment if Book, Course, or Bundle
    if (requiresToken && tokenCode) {
      const firstWord = buyerName.split(/\s+/)[0] || 'Student';
      const label = `${firstWord} · Wallet #${orderRef.id.slice(0, 6).toUpperCase()}`.slice(
        0,
        SCHEMA_LIMITS.tokenLabel.max
      );
      const accessScope: AccessScope =
        input.orderCategory === 'bundle'
          ? 'bundle'
          : input.orderCategory === 'course'
          ? 'course'
          : 'book';
      const allowedBookIds: string[] =
        input.orderCategory === 'bundle'
          ? bundleBookIds
          : input.orderCategory === 'course'
          ? []
          : comboFreeBook
          ? [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID]
          : sanitizeBookIdList([itemId]);
      const courseId =
        input.orderCategory === 'bundle'
          ? bundleBookTarget ||
            (bundleBookIds.length > 0
              ? `bundle-${bundleBookIds.length}-books`
              : 'bundle-courses-only')
          : input.orderCategory === 'course'
          ? itemId
          : comboFreeBook
          ? BOTH_BOOKS_ITEM_ID
          : itemId === BOOK_ITEM_ID
          ? ''
          : itemId;

      const allowedCourseIds: string[] =
        input.orderCategory === 'bundle'
          ? bundleCourseIds
              .filter((cid) => SCHEMA_LIMITS.idPattern.test(cid))
              .slice(0, SCHEMA_LIMITS.tokenAllowedCoursesMax)
          : input.orderCategory === 'course' && itemId
          ? [itemId]
          : [];

      batch.set(doc(db, 'accessTokens', tokenCode), {
        tokenCode,
        label,
        orderId: orderRef.id,
        buyerUid: input.buyerUid,
        accessScope,
        courseId,
        allowedBookIds,
        allowedCourseIds,
        status: 'active',
        viewCount: 0,
        maxViews: 100,
        mobileDeviceId: '',
        mobileDeviceName: '',
        desktopDeviceId: '',
        desktopDeviceName: '',
        createdByUid: input.buyerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (accessScope === 'course' && courseId) {
        batch.set(doc(db, 'enrollments', `${input.buyerUid}_${courseId}`), {
          buyerUid: input.buyerUid,
          courseId,
          tokenCode,
          createdAt: serverTimestamp(),
        });
      } else if (accessScope === 'bundle' && bundleCourseIds.length > 0) {
        for (const cid of bundleCourseIds) {
          if (SCHEMA_LIMITS.idPattern.test(cid)) {
            batch.set(doc(db, 'enrollments', `${input.buyerUid}_${cid}`), {
              buyerUid: input.buyerUid,
              courseId: cid,
              tokenCode,
              createdAt: serverTimestamp(),
            });
          }
        }
      }
    }

    await batch.commit();
    return { orderId: orderRef.id, accessTokenCode: tokenCode };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `wallets/${input.buyerUid} & orders/${orderRef.id}`
    );
  }
}

// ======================= STANDARD ORDERS =======================

export interface CreateOrderInput {
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  orderCategory: OrderCategory;
  itemId: string;
  itemTitle: string;
  quantity?: number;
  softwareVersion?: string;
  deviceInfo?: string;
  paymentMethod: PaymentMethod;
  paymentMode?: MfsChannelMode;
  senderNumber: string;
  transactionId: string;
  amountBdt: number;
  couponCode?: string;
  discountBdt?: number;
  referredByUid?: string;
}

export async function createOrder(input: CreateOrderInput): Promise<string> {
  const path = 'orders';
  const buyerName = input.buyerName
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerName.max);
  const buyerEmail = input.buyerEmail
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerEmail.max);
  const buyerPhone = input.buyerPhone
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerPhone.max);
  const itemId = input.itemId.trim().slice(0, SCHEMA_LIMITS.itemId.max);
  const itemTitle = input.itemTitle.trim().slice(0, SCHEMA_LIMITS.itemTitle.max);
  const deviceInfo = (input.deviceInfo ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.deviceInfo.max);
  const senderNumber = input.senderNumber
    .trim()
    .slice(0, SCHEMA_LIMITS.senderNumber.max);
  const transactionId = input.transactionId
    .trim()
    .toUpperCase()
    .slice(0, SCHEMA_LIMITS.transactionId.max);
  const isProduct = input.orderCategory === 'product';
  const cleanSoftwareVersion = (input.softwareVersion ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.softwareVersion.max);
  const safeQty = isProduct
    ? Math.max(
        SCHEMA_LIMITS.orderQuantity.min,
        Math.min(
          SCHEMA_LIMITS.orderQuantity.max,
          Math.floor(Number(input.quantity) || 1)
        )
      )
    : 1;
  const cleanCouponCode =
    input.orderCategory !== 'wallet'
      ? normalizeCouponCode(input.couponCode ?? '')
      : '';
  const cleanDiscountBdt = cleanCouponCode
    ? Math.max(0, Math.round(Number(input.discountBdt) || 0))
    : 0;
  const rawReferrer =
    input.orderCategory !== 'wallet'
      ? (input.referredByUid ?? getStoredReferrerUid(input.buyerUid)).trim()
      : '';
  const cleanReferrer =
    rawReferrer &&
    SCHEMA_LIMITS.idPattern.test(rawReferrer) &&
    rawReferrer !== input.buyerUid
      ? rawReferrer
      : '';

  if (buyerName.length < SCHEMA_LIMITS.buyerName.min) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (buyerEmail.length < SCHEMA_LIMITS.buyerEmail.min) {
    throw new Error('A valid email address is required.');
  }
  if (buyerPhone.length < SCHEMA_LIMITS.buyerPhone.min) {
    throw new Error('Please enter a valid WhatsApp/contact phone number.');
  }
  if (input.orderCategory === 'remote' && deviceInfo.length < 3) {
    throw new Error(
      'Please enter your device model and AnyDesk/TeamViewer info for remote servicing.'
    );
  }
  if (isProduct && deviceInfo.length < 3) {
    throw new Error(
      'Please enter your Software Account Email/Username or Courier Delivery Address.'
    );
  }
  if (senderNumber.length < SCHEMA_LIMITS.senderNumber.min) {
    throw new Error('Please enter the sender wallet or account number.');
  }
  if (transactionId.length < SCHEMA_LIMITS.transactionId.min) {
    throw new Error('Please enter a valid Transaction ID (TrxID).');
  }

  const amountBdt = Math.max(
    SCHEMA_LIMITS.orderAmountBdt.min,
    Math.min(SCHEMA_LIMITS.orderAmountBdt.max, Math.round(Number(input.amountBdt) || 50))
  );

  try {
    const orderRef = doc(collection(db, path));
    const batch = writeBatch(db);
    if (cleanCouponCode) {
      batch.update(doc(db, 'coupons', cleanCouponCode), {
        usedCount: increment(1),
        lastOrderId: orderRef.id,
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(orderRef, {
      buyerUid: input.buyerUid,
      buyerName,
      buyerEmail,
      buyerPhone,
      orderCategory: input.orderCategory,
      itemId,
      itemTitle,
      ...(isProduct ? { quantity: safeQty } : {}),
      ...(cleanSoftwareVersion ? { softwareVersion: cleanSoftwareVersion } : {}),
      deviceInfo,
      paymentMethod: input.paymentMethod,
      ...(input.paymentMethod !== 'wallet' && input.paymentMode
        ? { paymentMode: normalizeMfsMode(input.paymentMode) }
        : {}),
      senderNumber,
      transactionId,
      amountBdt,
      ...(cleanCouponCode ? { couponCode: cleanCouponCode, discountBdt: cleanDiscountBdt } : {}),
      ...(cleanReferrer ? { referredByUid: cleanReferrer, referralCredited: false } : {}),
      status: 'pending',
      accessTokenCode: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return orderRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToMyOrders(
  buyerUid: string,
  onData: (orders: OrderRecord[]) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(
    collection(db, path),
    where('buyerUid', '==', buyerUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: OrderRecord[] = snapshot.docs.map((d) =>
        mapOrderDoc(d.id, d.data())
      );
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAdminOrders(
  onData: (orders: OrderRecord[]) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapOrderDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

interface PreparedReferralCredit {
  refUid: string;
  bonusBdt: number;
  walletExists: boolean;
  currentBalance: number;
  currentCount: number;
  currentBonusTotal: number;
}

async function readReferralCreditInTx(
  tx: Transaction,
  freshOrderData: Record<string, unknown>
): Promise<PreparedReferralCredit | null> {
  const refUid = String(freshOrderData.referredByUid ?? '').trim();
  const buyerUid = String(freshOrderData.buyerUid ?? '').trim();
  const orderCategory = String(freshOrderData.orderCategory ?? '');
  const alreadyCredited = Boolean(freshOrderData.referralCredited);

  if (
    !refUid ||
    alreadyCredited ||
    refUid === buyerUid ||
    orderCategory === 'wallet' ||
    !SCHEMA_LIMITS.idPattern.test(refUid)
  ) {
    return null;
  }

  const [mainSnap, refWalletSnap] = await Promise.all([
    tx.get(doc(db, 'storeSettings', 'main')),
    tx.get(doc(db, 'wallets', refUid)),
  ]);

  let bonusBdt = 50;
  if (mainSnap.exists()) {
    const configured = Number(mainSnap.data()?.referralBonusBdt ?? 50);
    if (Number.isFinite(configured)) {
      bonusBdt = Math.max(
        SCHEMA_LIMITS.referralBonusBdt.min,
        Math.min(SCHEMA_LIMITS.referralBonusBdt.max, Math.round(configured))
      );
    }
  }
  if (bonusBdt <= 0) return null;

  if (!refWalletSnap.exists()) {
    return {
      refUid,
      bonusBdt,
      walletExists: false,
      currentBalance: 0,
      currentCount: 0,
      currentBonusTotal: 0,
    };
  }
  const current = mapWalletDoc(refWalletSnap.id, refWalletSnap.data());
  return {
    refUid,
    bonusBdt,
    walletExists: true,
    currentBalance: current.balanceBdt,
    currentCount: current.referralCount ?? 0,
    currentBonusTotal: current.referralBonusBdt ?? 0,
  };
}

function writeReferralCreditInTx(
  tx: Transaction,
  credit: PreparedReferralCredit | null
): boolean {
  if (!credit || credit.bonusBdt <= 0) return false;
  const refWalletRef = doc(db, 'wallets', credit.refUid);
  if (!credit.walletExists) {
    tx.set(refWalletRef, {
      uid: credit.refUid,
      email: 'partner@alaminacademy.local',
      displayName: 'Academy Referrer',
      balanceBdt: credit.bonusBdt,
      totalSpentBdt: 0,
      demoClaimed: false,
      referralCount: 1,
      referralBonusBdt: credit.bonusBdt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const nextBalance = Math.min(
      SCHEMA_LIMITS.walletBalanceBdt.max,
      Math.round(credit.currentBalance + credit.bonusBdt)
    );
    tx.update(refWalletRef, {
      balanceBdt: nextBalance,
      referralCount: Math.round(credit.currentCount + 1),
      referralBonusBdt: Math.round(credit.currentBonusTotal + credit.bonusBdt),
      updatedAt: serverTimestamp(),
    });
  }
  return true;
}

export async function creditOrderReferralBonusAdmin(
  order: OrderRecord
): Promise<boolean> {
  const path = `orders/${order.id}`;
  const orderRef = doc(db, 'orders', order.id);
  try {
    return await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) return false;
      const credit = await readReferralCreditInTx(tx, orderSnap.data());
      if (!credit) return false;
      writeReferralCreditInTx(tx, credit);
      tx.update(orderRef, {
        referralCredited: true,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function approveOrderAndIssueToken(params: {
  order: OrderRecord;
  adminUid: string;
  maxViews?: number;
  adminNote?: string;
  includeOtherBookFree?: boolean;
}): Promise<string> {
  const { order, adminUid } = params;
  if (order.orderCategory === 'wallet') {
    await approveWalletDepositOrder({ order, adminNote: params.adminNote });
    return '';
  }

  const maxViews = Math.max(
    SCHEMA_LIMITS.maxViews.min,
    Math.min(SCHEMA_LIMITS.maxViews.max, Math.floor(params.maxViews ?? 100))
  );
  const orderRef = doc(db, 'orders', order.id);

  let issuedTokenCode = '';
  try {
    issuedTokenCode = await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('This order no longer exists.');
      }
      const freshOrder = orderSnap.data();
      const freshStatus = String(freshOrder.status ?? 'pending');
      if (freshStatus === 'approved' || freshStatus === 'completed') {
        throw new Error(
          `This order is already ${freshStatus}. Token and referral bonus were not duplicated.`
        );
      }

      const freshCategory = String(freshOrder.orderCategory ?? order.orderCategory);
      const freshItemId = String(freshOrder.itemId ?? order.itemId ?? '');
      const freshBuyerUid = String(freshOrder.buyerUid ?? order.buyerUid);
      const freshBuyerName = String(freshOrder.buyerName ?? order.buyerName);

      let bundleBookTarget: ComboBookTarget = '';
      let bundleBookIds: string[] = [];
      let bundleCourseIds: string[] = [];
      if (freshCategory === 'bundle' && freshItemId) {
        const bundleSnap = await tx.get(doc(db, 'comboBundles', freshItemId));
        if (!bundleSnap.exists()) {
          throw new Error('Associated combo bundle was not found.');
        }
        const b = mapComboBundleDoc(bundleSnap.id, bundleSnap.data());
        bundleBookIds = resolveBundleBookIds(b);
        bundleBookTarget = deriveLegacyBookTarget(bundleBookIds);
        bundleCourseIds = b.includedCourseIds;
      }

      const refCredit = await readReferralCreditInTx(tx, freshOrder);

      const accessScope: AccessScope =
        freshCategory === 'bundle'
          ? 'bundle'
          : freshCategory === 'course'
          ? 'course'
          : 'book';
      const unlockBothBooks =
        freshCategory === 'book' &&
        Boolean(params.includeOtherBookFree) &&
        (freshItemId === BOOK_ITEM_ID || freshItemId === SOFTWARE_BOOK_ITEM_ID);
      const allowedBookIds: string[] =
        freshCategory === 'bundle'
          ? bundleBookIds
          : freshCategory === 'course'
          ? []
          : unlockBothBooks
          ? [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID]
          : sanitizeBookIdList([freshItemId || BOOK_ITEM_ID]);
      const courseId =
        freshCategory === 'bundle'
          ? bundleBookTarget ||
            (bundleBookIds.length > 0
              ? `bundle-${bundleBookIds.length}-books`
              : 'bundle-courses-only')
          : freshCategory === 'course'
          ? freshItemId.slice(0, SCHEMA_LIMITS.itemId.max)
          : unlockBothBooks
          ? BOTH_BOOKS_ITEM_ID
          : freshItemId === BOOK_ITEM_ID
          ? ''
          : freshItemId.slice(0, SCHEMA_LIMITS.itemId.max);

      const defaultNote =
        freshCategory === 'bundle'
          ? 'Payment verified & Combo Bundle unlocked.'
          : freshCategory === 'course'
          ? 'Payment verified & course access unlocked.'
          : unlockBothBooks
          ? 'Payment verified & Both Books (1+1 Free Offer) unlocked.'
          : 'Payment verified & access token issued.';
      const adminNote = (params.adminNote?.trim() || defaultNote).slice(
        0,
        SCHEMA_LIMITS.adminNote.max
      );

      const existingToken = String(freshOrder.accessTokenCode ?? '').trim();
      const tokenCode =
        existingToken && isValidTokenFormat(existingToken)
          ? existingToken
          : generateAccessTokenCode();

      const firstWord = freshBuyerName.trim().split(/\s+/)[0] || 'Student';
      const label = `${firstWord} · Order #${order.id.slice(0, 6).toUpperCase()}`.slice(
        0,
        SCHEMA_LIMITS.tokenLabel.max
      );
      const allowedCourseIds: string[] =
        accessScope === 'bundle'
          ? bundleCourseIds
              .filter((cid) => SCHEMA_LIMITS.idPattern.test(cid))
              .slice(0, SCHEMA_LIMITS.tokenAllowedCoursesMax)
          : accessScope === 'course' && courseId
          ? [courseId]
          : [];

      tx.set(doc(db, 'accessTokens', tokenCode), {
        tokenCode,
        label,
        orderId: order.id,
        buyerUid: freshBuyerUid,
        accessScope,
        courseId,
        allowedBookIds,
        allowedCourseIds,
        status: 'active',
        viewCount: 0,
        maxViews,
        mobileDeviceId: '',
        mobileDeviceName: '',
        desktopDeviceId: '',
        desktopDeviceName: '',
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const creditedReferral = writeReferralCreditInTx(tx, refCredit);

      tx.update(orderRef, {
        status: 'approved',
        accessTokenCode: tokenCode,
        ...(creditedReferral ? { referralCredited: true } : {}),
        adminNote,
        updatedAt: serverTimestamp(),
      });

      if (
        accessScope === 'course' &&
        courseId &&
        SCHEMA_LIMITS.idPattern.test(freshBuyerUid) &&
        SCHEMA_LIMITS.idPattern.test(courseId)
      ) {
        tx.set(doc(db, 'enrollments', `${freshBuyerUid}_${courseId}`), {
          buyerUid: freshBuyerUid,
          courseId,
          tokenCode,
          createdAt: serverTimestamp(),
        });
      } else if (
        accessScope === 'bundle' &&
        bundleCourseIds.length > 0 &&
        SCHEMA_LIMITS.idPattern.test(freshBuyerUid)
      ) {
        for (const cid of bundleCourseIds) {
          if (SCHEMA_LIMITS.idPattern.test(cid)) {
            tx.set(doc(db, 'enrollments', `${freshBuyerUid}_${cid}`), {
              buyerUid: freshBuyerUid,
              courseId: cid,
              tokenCode,
              createdAt: serverTimestamp(),
            });
          }
        }
      }

      return tokenCode;
    });
    return issuedTokenCode;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `orders/${order.id}`
    );
  }
}

export async function updateRemoteOrderStatus(params: {
  orderId: string;
  status: Extract<
    OrderStatus,
    'in_progress' | 'completed' | 'rejected' | 'service_failed'
  >;
  adminNote: string;
  order?: OrderRecord;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  const orderRef = doc(db, 'orders', params.orderId);
  const defaultMsg =
    params.status === 'in_progress'
      ? 'Payment verified. Remote session started — please stay ready on AnyDesk / WhatsApp.'
      : params.status === 'completed'
      ? 'Remote Android/iPhone servicing completed successfully.'
      : params.status === 'service_failed'
      ? 'Service could not be completed. Use the Refund Application Link in My Orders to request a refund or wallet credit.'
      : 'Transaction ID could not be verified. Please contact support on WhatsApp.';
  const cleanNote = (params.adminNote.trim() || defaultMsg).slice(
    0,
    SCHEMA_LIMITS.adminNote.max
  );

  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('This remote order no longer exists.');
      }
      const freshOrder = orderSnap.data();
      const refCredit =
        params.status === 'in_progress' || params.status === 'completed'
          ? await readReferralCreditInTx(tx, freshOrder)
          : null;
      const creditedReferral = writeReferralCreditInTx(tx, refCredit);
      tx.update(orderRef, {
        status: params.status,
        ...(creditedReferral ? { referralCredited: true } : {}),
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProductOrderStatusAdmin(params: {
  orderId: string;
  status: Extract<
    OrderStatus,
    'approved' | 'in_progress' | 'completed' | 'rejected' | 'service_failed'
  >;
  adminNote: string;
  order?: OrderRecord;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  const orderRef = doc(db, 'orders', params.orderId);
  const defaultMsg =
    params.status === 'approved'
      ? 'Payment verified. Preparing software license activation / hardware dispatch.'
      : params.status === 'in_progress'
      ? 'Software activation queued / hardware courier dispatched. Check your WhatsApp or email.'
      : params.status === 'completed'
      ? 'Software license activated / order delivered successfully.'
      : params.status === 'service_failed'
      ? 'Order could not be fulfilled. Apply for refund or wallet credit via Refund Application Link in My Orders.'
      : 'Transaction ID could not be verified. Please contact support on WhatsApp.';
  const cleanNote = (params.adminNote.trim() || defaultMsg).slice(
    0,
    SCHEMA_LIMITS.adminNote.max
  );

  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('This product order no longer exists.');
      }
      const freshOrder = orderSnap.data();
      const refCredit =
        params.status === 'approved' ||
        params.status === 'in_progress' ||
        params.status === 'completed'
          ? await readReferralCreditInTx(tx, freshOrder)
          : null;
      const creditedReferral = writeReferralCreditInTx(tx, refCredit);
      tx.update(orderRef, {
        status: params.status,
        ...(creditedReferral ? { referralCredited: true } : {}),
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderTrackingAdmin(params: {
  orderId: string;
  courierName: string;
  trackingNumber: string;
  markInProgress?: boolean;
  adminNote?: string;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  const courierName = params.courierName
    .trim()
    .slice(0, SCHEMA_LIMITS.courierName.max);
  const trackingNumber = params.trackingNumber
    .trim()
    .slice(0, SCHEMA_LIMITS.trackingNumber.max);
  const adminNote = (
    params.adminNote?.trim() ||
    (trackingNumber
      ? `Shipped via ${courierName || 'Courier'} — Tracking: ${trackingNumber}`
      : 'Courier details updated.')
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    await updateDoc(doc(db, 'orders', params.orderId), {
      courierName,
      trackingNumber,
      ...(params.markInProgress ? { status: 'in_progress' } : {}),
      adminNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markOrderServiceFailed(
  orderId: string,
  adminNote: string
): Promise<void> {
  return updateRemoteOrderStatus({
    orderId,
    status: 'service_failed',
    adminNote,
  });
}

export async function rejectOrder(
  orderId: string,
  adminNote: string
): Promise<void> {
  return updateRemoteOrderStatus({
    orderId,
    status: 'rejected',
    adminNote,
  });
}

export async function deleteOrderAdmin(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteWalletAdmin(uid: string): Promise<void> {
  const path = `wallets/${uid}`;
  try {
    await deleteDoc(doc(db, 'wallets', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function mintManualToken(params: {
  label: string;
  maxViews: number;
  adminUid: string;
  buyerUid?: string;
  accessScope?: AccessScope;
  courseId?: string;
  allowedBookIds?: string[];
}): Promise<string> {
  const tokenCode = generateAccessTokenCode();
  const path = `accessTokens/${tokenCode}`;
  const cleanLabel = params.label
    .trim()
    .slice(0, SCHEMA_LIMITS.tokenLabel.max);

  if (cleanLabel.length < SCHEMA_LIMITS.tokenLabel.min) {
    throw new Error('Please enter a label for this access token.');
  }

  const maxViews = Math.max(
    SCHEMA_LIMITS.maxViews.min,
    Math.min(SCHEMA_LIMITS.maxViews.max, Math.floor(params.maxViews || 100))
  );
  const accessScope: AccessScope = params.accessScope ?? 'book';
  const allowedBookIds =
    accessScope === 'course'
      ? []
      : Array.isArray(params.allowedBookIds)
      ? sanitizeBookIdList(
          params.allowedBookIds,
          SCHEMA_LIMITS.tokenAllowedBooksMax
        )
      : params.courseId === BOTH_BOOKS_ITEM_ID
      ? [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID]
      : params.courseId === SOFTWARE_BOOK_ITEM_ID
      ? [SOFTWARE_BOOK_ITEM_ID]
      : params.courseId === IPHONE_BOOK_ITEM_ID
      ? [IPHONE_BOOK_ITEM_ID]
      : accessScope === 'book'
      ? [BOOK_ITEM_ID]
      : [];

  if (accessScope === 'book' && allowedBookIds.length === 0) {
    throw new Error('Please select at least one book for this token.');
  }

  const legacyTarget = deriveLegacyBookTarget(allowedBookIds);
  const courseId =
    accessScope === 'course'
      ? (params.courseId ?? '').trim().slice(0, 128)
      : accessScope === 'bundle'
      ? legacyTarget ||
        (allowedBookIds.length > 0
          ? `bundle-${allowedBookIds.length}-books`
          : 'bundle-courses-only')
      : allowedBookIds.length === 1 && allowedBookIds[0] === BOOK_ITEM_ID
      ? ''
      : legacyTarget || (allowedBookIds[0] ?? '').slice(0, 128);

  if (accessScope === 'course' && !courseId) {
    throw new Error('Please select a target video course for course tokens.');
  }

  try {
    await setDoc(doc(db, 'accessTokens', tokenCode), {
      tokenCode,
      label: cleanLabel,
      orderId: 'manual',
      buyerUid: (params.buyerUid ?? '').trim().slice(0, 128),
      accessScope,
      courseId,
      allowedBookIds,
      allowedCourseIds: accessScope === 'course' && courseId ? [courseId] : [],
      status: 'active',
      viewCount: 0,
      maxViews,
      mobileDeviceId: '',
      mobileDeviceName: '',
      desktopDeviceId: '',
      desktopDeviceName: '',
      createdByUid: params.adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return tokenCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToAdminTokens(
  onData: (tokens: AccessTokenRecord[]) => void
): Unsubscribe {
  const path = 'accessTokens';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapAccessTokenDoc(d.id, d.data()));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function toggleAccessTokenStatus(
  tokenCode: string,
  nextStatus: TokenStatus
): Promise<void> {
  const path = `accessTokens/${tokenCode}`;
  try {
    await updateDoc(doc(db, 'accessTokens', tokenCode), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTokenBookAccessAdmin(
  tokenCode: string,
  nextCourseId:
    | ''
    | typeof SOFTWARE_BOOK_ITEM_ID
    | typeof IPHONE_BOOK_ITEM_ID
    | typeof BOTH_BOOKS_ITEM_ID
): Promise<void> {
  const nextAllowed =
    nextCourseId === BOTH_BOOKS_ITEM_ID
      ? [BOOK_ITEM_ID, SOFTWARE_BOOK_ITEM_ID]
      : nextCourseId === SOFTWARE_BOOK_ITEM_ID
      ? [SOFTWARE_BOOK_ITEM_ID]
      : nextCourseId === IPHONE_BOOK_ITEM_ID
      ? [IPHONE_BOOK_ITEM_ID]
      : [BOOK_ITEM_ID];
  await updateTokenAllowedBooksAdmin(tokenCode, nextAllowed, 'book');
}

export async function updateTokenAllowedBooksAdmin(
  tokenCode: string,
  nextAllowedBookIds: string[],
  nextScope?: AccessScope
): Promise<void> {
  const path = `accessTokens/${tokenCode}`;
  const allowedBookIds = sanitizeBookIdList(
    nextAllowedBookIds,
    SCHEMA_LIMITS.tokenAllowedBooksMax
  );
  const legacyTarget = deriveLegacyBookTarget(allowedBookIds);
  const courseId =
    nextScope === 'bundle'
      ? legacyTarget ||
        (allowedBookIds.length > 0
          ? `bundle-${allowedBookIds.length}-books`
          : 'bundle-courses-only')
      : allowedBookIds.length === 1 && allowedBookIds[0] === BOOK_ITEM_ID
      ? ''
      : legacyTarget || (allowedBookIds[0] ?? '').slice(0, 128);
  try {
    await updateDoc(doc(db, 'accessTokens', tokenCode), {
      ...(nextScope ? { accessScope: nextScope } : {}),
      courseId,
      allowedBookIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccessTokenAdmin(tokenCode: string): Promise<void> {
  const path = `accessTokens/${tokenCode}`;
  try {
    await deleteDoc(doc(db, 'accessTokens', tokenCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface TokenVerifyResult {
  valid: boolean;
  reason?: string;
  requiresSignIn?: boolean;
  deviceBlocked?: boolean;
  blockedDeviceType?: DeviceType;
  registeredDeviceName?: string;
  currentDevice?: CurrentDeviceInfo;
  token?: AccessTokenRecord;
}

export async function verifyAndConsumeToken(
  rawCode: string
): Promise<TokenVerifyResult> {
  const code = normalizeTokenCode(rawCode);
  if (!isValidTokenFormat(code)) {
    return {
      valid: false,
      reason: 'Invalid token format. Check your code (e.g. AMHS-XXXX-XXXX-XXXX).',
    };
  }

  const currentDevice = getCurrentDeviceInfo();
  const path = `accessTokens/${code}`;
  try {
    const snap = await getDoc(doc(db, 'accessTokens', code));
    if (!snap.exists()) {
      return {
        valid: false,
        reason: 'Access token not found. Please double-check your token code.',
      };
    }

    const record = mapAccessTokenDoc(snap.id, snap.data());

    if (record.status !== 'active') {
      return {
        valid: false,
        reason: 'This access token has been revoked by the publisher.',
      };
    }

    if (record.viewCount >= record.maxViews) {
      return {
        valid: false,
        reason: `Maximum view limit (${record.maxViews} sessions) reached for this token.`,
      };
    }

    const isMobileSlot = currentDevice.deviceType === 'mobile';
    const existingSlotId = isMobileSlot
      ? record.mobileDeviceId || ''
      : record.desktopDeviceId || '';
    const existingSlotName = isMobileSlot
      ? record.mobileDeviceName || 'Another Mobile Device'
      : record.desktopDeviceName || 'Another Laptop / PC';

    // Case 1: Different device already registered in this slot (1 Mobile + 1 Laptop/PC limit)
    if (existingSlotId && existingSlotId !== currentDevice.deviceId) {
      return {
        valid: false,
        deviceBlocked: true,
        blockedDeviceType: currentDevice.deviceType,
        registeredDeviceName: existingSlotName,
        currentDevice,
        token: record,
        reason: `এই টোকেনটি ইতিমধ্যে আরেকটি ${
          isMobileSlot ? 'Mobile' : 'Laptop/PC'
        } (${existingSlotName})-এ লক করা আছে। ১টি টোকেন দিয়ে সর্বোচ্চ ১টি Mobile এবং ১টি Laptop/PC চালানো যাবে। নতুন ডিভাইস সেট করতে নিচ থেকে Device Change Request পাঠান — এডমিন আগের ডিভাইস Detach করে এটি যুক্ত করে দেবেন।`,
      };
    }

    const currentUser = auth.currentUser;
    const isVerifiedUserSignedIn = Boolean(
      currentUser && currentUser.emailVerified
    );

    // Case 2: Slot is currently empty — requires verified Gmail sign-in to bind this device
    if (!existingSlotId) {
      if (!isVerifiedUserSignedIn || !currentUser) {
        return {
          valid: false,
          requiresSignIn: true,
          currentDevice,
          token: record,
          reason: `এই টোকেনটি আপনার বর্তমান ${
            isMobileSlot ? 'Mobile' : 'Laptop/PC'
          }-তে লক ও চালু করতে আগে ভেরিফাইড Gmail দিয়ে সাইন ইন করুন।`,
        };
      }

      if (record.buyerUid && record.buyerUid !== currentUser.uid) {
        return {
          valid: false,
          currentDevice,
          token: record,
          reason:
            'এই টোকেনটি অন্য একটি Gmail অ্যাকাউন্টের সাথে যুক্ত। অনুগ্রহ করে যে Gmail দিয়ে বইটি কিনেছেন সেটি দিয়ে সাইন ইন করুন।',
        };
      }

      const deviceUpdate = isMobileSlot
        ? {
            mobileDeviceId: currentDevice.deviceId,
            mobileDeviceName: currentDevice.deviceName,
          }
        : {
            desktopDeviceId: currentDevice.deviceId,
            desktopDeviceName: currentDevice.deviceName,
          };

      await updateDoc(doc(db, 'accessTokens', code), {
        ...deviceUpdate,
        viewCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      record.viewCount += 1;
      if (isMobileSlot) {
        record.mobileDeviceId = currentDevice.deviceId;
        record.mobileDeviceName = currentDevice.deviceName;
      } else {
        record.desktopDeviceId = currentDevice.deviceId;
        record.desktopDeviceName = currentDevice.deviceName;
      }
      return { valid: true, currentDevice, token: record };
    }

    // Case 3: Slot already matches current device
    if (
      isVerifiedUserSignedIn &&
      currentUser &&
      (record.buyerUid === currentUser.uid || record.buyerUid === '')
    ) {
      try {
        await updateDoc(doc(db, 'accessTokens', code), {
          viewCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        record.viewCount += 1;
      } catch {
        // Ignore view count increment failure on read-only fallback
      }
    }

    return { valid: true, currentDevice, token: record };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// ======================= VIDEO COURSES & PLAYLISTS =======================

export async function fetchPublishedCourses(): Promise<CourseRecord[]> {
  const path = 'courses';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapCourseDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesAdmin(): Promise<CourseRecord[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapCourseDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourse(params: {
  id?: string;
  title: string;
  subtitle: string;
  category: string;
  priceBdt: number;
  regularPriceBdt: number;
  durationLabel: string;
  previewVideoUrl: string;
  lessonSummaries: string[];
  isPublished: boolean;
}): Promise<string> {
  const courseId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `course-${Date.now().toString(36)}`;
  const path = `courses/${courseId}`;

  const title = params.title.trim().slice(0, SCHEMA_LIMITS.courseTitle.max);
  const subtitle = params.subtitle
    .trim()
    .slice(0, SCHEMA_LIMITS.courseSubtitle.max);
  const category = params.category
    .trim()
    .slice(0, SCHEMA_LIMITS.courseCategory.max);
  const durationLabel = params.durationLabel
    .trim()
    .slice(0, SCHEMA_LIMITS.durationLabel.max);
  const previewVideoUrl = params.previewVideoUrl
    .trim()
    .slice(0, SCHEMA_LIMITS.previewVideoUrl.max);
  const lessonSummaries = params.lessonSummaries
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, SCHEMA_LIMITS.lessonSummariesMax);

  if (title.length < SCHEMA_LIMITS.courseTitle.min) {
    throw new Error('Course title must be at least 3 characters.');
  }
  if (subtitle.length < SCHEMA_LIMITS.courseSubtitle.min) {
    throw new Error('Course subtitle must be at least 3 characters.');
  }
  if (category.length < SCHEMA_LIMITS.courseCategory.min) {
    throw new Error('Course category must be at least 2 characters.');
  }
  if (durationLabel.length < SCHEMA_LIMITS.durationLabel.min) {
    throw new Error('Course duration label is required.');
  }

  const parsedPrice = Number(params.priceBdt);
  const priceBdt = Number.isFinite(parsedPrice)
    ? Math.max(
        SCHEMA_LIMITS.coursePriceBdt.min,
        Math.min(SCHEMA_LIMITS.coursePriceBdt.max, Math.round(parsedPrice))
      )
    : 500;
  const parsedRegular = Number(params.regularPriceBdt);
  const regularPriceBdt = Number.isFinite(parsedRegular)
    ? Math.max(
        SCHEMA_LIMITS.regularPriceBdt.min,
        Math.min(SCHEMA_LIMITS.regularPriceBdt.max, Math.round(parsedRegular))
      )
    : priceBdt;

  try {
    const existingSnap = await getDoc(doc(db, 'courses', courseId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'courses', courseId), {
        title,
        subtitle,
        category,
        priceBdt,
        regularPriceBdt,
        durationLabel,
        previewVideoUrl,
        lessonSummaries,
        isPublished: Boolean(params.isPublished),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'courses', courseId), {
        title,
        subtitle,
        category,
        priceBdt,
        regularPriceBdt,
        durationLabel,
        previewVideoUrl,
        lessonSummaries,
        isPublished: Boolean(params.isPublished),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return courseId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    const lessonsSnap = await getDocs(
      query(collection(db, 'courses', courseId, 'lessons'), limit(200))
    );
    const batch = writeBatch(db);
    lessonsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'courses', courseId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCourseLessons(
  courseId: string,
  canAccessFullCurriculum: boolean
): Promise<CourseLessonRecord[]> {
  const path = `courses/${courseId}/lessons`;
  try {
    const q = canAccessFullCurriculum
      ? query(collection(db, 'courses', courseId, 'lessons'), limit(100))
      : query(
          collection(db, 'courses', courseId, 'lessons'),
          where('isFreePreview', '==', true),
          limit(50)
        );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapLessonDoc(d.id, d.data()));
    list.sort((a, b) => a.orderIndex - b.orderIndex);
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourseLesson(params: {
  id?: string;
  courseId: string;
  orderIndex: number;
  title: string;
  duration: string;
  videoUrl: string;
  isFreePreview: boolean;
}): Promise<string> {
  const lessonId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `lesson-${Date.now().toString(36)}`;
  const path = `courses/${params.courseId}/lessons/${lessonId}`;

  const title = params.title.trim().slice(0, SCHEMA_LIMITS.lessonTitle.max);
  const duration = params.duration
    .trim()
    .slice(0, SCHEMA_LIMITS.lessonDuration.max);
  const videoUrl = params.videoUrl
    .trim()
    .slice(0, SCHEMA_LIMITS.lessonVideoUrl.max);
  const orderIndex = Math.max(
    1,
    Math.min(200, Math.floor(params.orderIndex || 1))
  );

  if (title.length < SCHEMA_LIMITS.lessonTitle.min) {
    throw new Error('Lesson title must be at least 2 characters.');
  }
  if (duration.length < SCHEMA_LIMITS.lessonDuration.min) {
    throw new Error('Lesson duration is required.');
  }
  if (
    !videoUrl.startsWith('https://') ||
    videoUrl.length < SCHEMA_LIMITS.lessonVideoUrl.min
  ) {
    throw new Error(
      'Video URL must start with https:// (YouTube, YouTube Playlist, Vimeo, or Google Drive).'
    );
  }

  try {
    const existingSnap = await getDoc(
      doc(db, 'courses', params.courseId, 'lessons', lessonId)
    );
    if (existingSnap.exists()) {
      await updateDoc(
        doc(db, 'courses', params.courseId, 'lessons', lessonId),
        {
          courseId: params.courseId,
          orderIndex,
          title,
          duration,
          videoUrl,
          isFreePreview: Boolean(params.isFreePreview),
          updatedAt: serverTimestamp(),
        }
      );
    } else {
      await setDoc(doc(db, 'courses', params.courseId, 'lessons', lessonId), {
        courseId: params.courseId,
        orderIndex,
        title,
        duration,
        videoUrl,
        isFreePreview: Boolean(params.isFreePreview),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return lessonId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchImportCoursePlaylist(params: {
  courseId: string;
  rawLines: string;
  startingIndex: number;
}): Promise<number> {
  const lines = params.rawLines
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    throw new Error('Please paste at least one playlist video line.');
  }

  const parsedItems: Array<{
    orderIndex: number;
    title: string;
    duration: string;
    videoUrl: string;
  }> = [];

  lines.forEach((line, idx) => {
    const parts = line.split('|').map((p) => p.trim());
    let title = '';
    let duration = '15 min';
    let videoUrl = '';

    if (parts.length >= 3) {
      title = parts[0];
      duration = parts[1] || '15 min';
      videoUrl = parts[2];
    } else if (parts.length === 2) {
      title = parts[0];
      videoUrl = parts[1];
    } else {
      title = `Part ${params.startingIndex + idx}`;
      videoUrl = parts[0];
    }

    if (videoUrl.startsWith('https://')) {
      parsedItems.push({
        orderIndex: Math.min(200, params.startingIndex + idx),
        title: title.slice(0, SCHEMA_LIMITS.lessonTitle.max),
        duration: duration.slice(0, SCHEMA_LIMITS.lessonDuration.max),
        videoUrl: videoUrl.slice(0, SCHEMA_LIMITS.lessonVideoUrl.max),
      });
    }
  });

  if (parsedItems.length === 0) {
    throw new Error(
      'No valid https:// video links found. Use format: Title | 15 min | https://...'
    );
  }

  try {
    const batch = writeBatch(db);
    parsedItems.forEach((item, idx) => {
      const lessonId = `lesson-${Date.now().toString(36)}-${idx}`;
      batch.set(doc(db, 'courses', params.courseId, 'lessons', lessonId), {
        courseId: params.courseId,
        orderIndex: item.orderIndex,
        title: item.title,
        duration: item.duration,
        videoUrl: item.videoUrl,
        isFreePreview: item.orderIndex === 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return parsedItems.length;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `courses/${params.courseId}/lessons`
    );
  }
}

export async function deleteCourseLesson(
  courseId: string,
  lessonId: string
): Promise<void> {
  const path = `courses/${courseId}/lessons/${lessonId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId, 'lessons', lessonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMyEnrollments(
  buyerUid: string
): Promise<EnrollmentRecord[]> {
  const path = 'enrollments';
  try {
    const q = query(
      collection(db, path),
      where('buyerUid', '==', buyerUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        buyerUid: String(data.buyerUid ?? ''),
        courseId: String(data.courseId ?? ''),
        tokenCode: String(data.tokenCode ?? ''),
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function redeemCourseToken(params: {
  rawToken: string;
  courseId: string;
  buyerUid: string;
}): Promise<{ ok: boolean; reason?: string }> {
  const code = normalizeTokenCode(params.rawToken);
  if (!isValidTokenFormat(code)) {
    return {
      ok: false,
      reason: 'Invalid token format (e.g. AMHS-XXXX-XXXX-XXXX).',
    };
  }

  const enrollmentId = `${params.buyerUid}_${params.courseId}`;
  try {
    const tokenSnap = await getDoc(doc(db, 'accessTokens', code));
    if (!tokenSnap.exists()) {
      return { ok: false, reason: 'Access token not found.' };
    }
    const token = mapAccessTokenDoc(tokenSnap.id, tokenSnap.data());
    if (token.status !== 'active') {
      return { ok: false, reason: 'This token has been revoked.' };
    }
    if (!canTokenAccessCourse(token, params.courseId)) {
      return {
        ok: false,
        reason: 'This token does not include access to this specific video course.',
      };
    }
    if (token.buyerUid && token.buyerUid !== params.buyerUid) {
      return {
        ok: false,
        reason: 'This token belongs to another Google account.',
      };
    }

    await setDoc(doc(db, 'enrollments', enrollmentId), {
      buyerUid: params.buyerUid,
      courseId: params.courseId,
      tokenCode: code,
      createdAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `enrollments/${enrollmentId}`
    );
  }
}

// ======================= REMOTE ANDROID & IPHONE SERVICES =======================

export async function fetchAvailableRemoteServices(): Promise<
  RemoteServiceRecord[]
> {
  const path = 'remoteServices';
  try {
    const q = query(
      collection(db, path),
      where('isAvailable', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapRemoteServiceDoc(d.id, d.data()));
    list.sort((a, b) => a.platform.localeCompare(b.platform));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRemoteServicesAdmin(): Promise<
  RemoteServiceRecord[]
> {
  const path = 'remoteServices';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapRemoteServiceDoc(d.id, d.data()));
    list.sort((a, b) => a.platform.localeCompare(b.platform));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRemoteService(params: {
  id?: string;
  platform: RemotePlatform;
  title: string;
  description: string;
  supportedModels: string;
  priceLabel?: string;
  estimatedTime: string;
  isAvailable: boolean;
  imageUrl?: string;
}): Promise<string> {
  const serviceId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `remote-${params.platform}-${Date.now().toString(36)}`;
  const path = `remoteServices/${serviceId}`;

  const title = params.title.trim().slice(0, SCHEMA_LIMITS.serviceTitle.max);
  const description = params.description
    .trim()
    .slice(0, SCHEMA_LIMITS.serviceDescription.max);
  const supportedModels = params.supportedModels
    .trim()
    .slice(0, SCHEMA_LIMITS.supportedModels.max);
  const estimatedTime = params.estimatedTime
    .trim()
    .slice(0, SCHEMA_LIMITS.estimatedTime.max);
  const priceLabel =
    (params.priceLabel ?? '').trim().slice(0, 120) || DEFAULT_REMOTE_PRICE_LABEL;
  const rawImg = (params.imageUrl ?? '').trim();
  const imageUrl = sanitizeServiceImageUrl(rawImg);
  if (rawImg && !imageUrl) {
    throw new Error(
      'Service image must be a valid https:// URL or uploaded JPG/PNG/WebP image under 150KB.'
    );
  }

  if (title.length < SCHEMA_LIMITS.serviceTitle.min) {
    throw new Error('Service title must be at least 3 characters.');
  }
  if (description.length < SCHEMA_LIMITS.serviceDescription.min) {
    throw new Error('Service description must be at least 3 characters.');
  }
  if (supportedModels.length < SCHEMA_LIMITS.supportedModels.min) {
    throw new Error('Supported models summary is required.');
  }

  try {
    const existingSnap = await getDoc(doc(db, 'remoteServices', serviceId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'remoteServices', serviceId), {
        platform: params.platform,
        title,
        description,
        supportedModels,
        priceLabel,
        priceBdt: deleteField(),
        estimatedTime,
        isAvailable: Boolean(params.isAvailable),
        imageUrl,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'remoteServices', serviceId), {
        platform: params.platform,
        title,
        description,
        supportedModels,
        priceLabel,
        estimatedTime,
        isAvailable: Boolean(params.isAvailable),
        imageUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return serviceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cleanupLegacyRemoteServicePricesAdmin(): Promise<number> {
  const path = 'remoteServices (cleanup legacy priceBdt)';
  try {
    const snap = await getDocs(query(collection(db, 'remoteServices'), limit(100)));
    const batch = writeBatch(db);
    let cleaned = 0;
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      const hasLegacyPrice = Object.prototype.hasOwnProperty.call(data, 'priceBdt');
      const existingLabel = String(data.priceLabel ?? '').trim();
      if (hasLegacyPrice || !existingLabel) {
        batch.update(d.ref, {
          priceBdt: deleteField(),
          priceLabel: existingLabel || DEFAULT_REMOTE_PRICE_LABEL,
          updatedAt: serverTimestamp(),
        });
        cleaned += 1;
      }
    }
    if (cleaned > 0) {
      await batch.commit();
    }
    return cleaned;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRemoteService(serviceId: string): Promise<void> {
  const path = `remoteServices/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'remoteServices', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterCoursesAdmin(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const tpl of STARTER_COURSE_TEMPLATES) {
      batch.set(doc(db, 'courses', tpl.id), {
        title: tpl.title,
        subtitle: tpl.subtitle,
        category: tpl.category,
        priceBdt: tpl.priceBdt,
        regularPriceBdt: tpl.regularPriceBdt,
        durationLabel: tpl.durationLabel,
        previewVideoUrl: '',
        lessonSummaries: tpl.lessonSummaries,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      'courses (starter templates)'
    );
  }
}

export async function seedStarterRemoteServicesAdmin(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const svc of STARTER_REMOTE_SERVICES) {
      batch.set(doc(db, 'remoteServices', svc.id), {
        platform: svc.platform,
        title: svc.title,
        description: svc.description,
        supportedModels: svc.supportedModels,
        priceLabel: svc.priceLabel,
        estimatedTime: svc.estimatedTime,
        isAvailable: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      'remoteServices (starter templates)'
    );
  }
}

// ======================= E-COMMERCE SOFTWARE & HARDWARE SHOP =======================

function mapStoreProductDoc(
  id: string,
  data: Record<string, unknown>
): StoreProductRecord {
  const rawCategory = String(data.productCategory ?? 'software_license');
  const productCategory: ProductCategory =
    rawCategory === 'hardware_tool' ? 'hardware_tool' : 'software_license';
  const rawDelivery = String(data.deliveryType ?? 'instant_license');
  const deliveryType: ProductDeliveryType =
    rawDelivery === 'remote_activation' || rawDelivery === 'courier'
      ? rawDelivery
      : 'instant_license';
  const rawStock = String(data.stockStatus ?? 'in_stock');
  const stockStatus: ProductStockStatus =
    rawStock === 'pre_order' || rawStock === 'out_of_stock'
      ? rawStock
      : 'in_stock';
  return {
    id,
    productCategory,
    title: String(data.title ?? ''),
    subtitle: String(data.subtitle ?? ''),
    brand: String(data.brand ?? ''),
    deliveryType,
    priceBdt: Number(data.priceBdt ?? 500),
    regularPriceBdt: Number(data.regularPriceBdt ?? 0),
    stockStatus,
    softwareVersion: String(data.softwareVersion ?? '').trim(),
    imageUrl: sanitizeServiceImageUrl(String(data.imageUrl ?? '')),
    isPublished: Boolean(data.isPublished ?? true),
    autoDeliverEnabled: Boolean(
      data.autoDeliverEnabled ?? deliveryType === 'instant_license'
    ),
    createdAt: data.createdAt as StoreProductRecord['createdAt'],
    updatedAt: data.updatedAt as StoreProductRecord['updatedAt'],
  };
}

export async function fetchPublishedStoreProducts(): Promise<
  StoreProductRecord[]
> {
  const path = 'storeProducts';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapStoreProductDoc(d.id, d.data()));
    list.sort((a, b) => {
      if (a.productCategory !== b.productCategory) {
        return a.productCategory.localeCompare(b.productCategory);
      }
      return a.priceBdt - b.priceBdt;
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllStoreProductsAdmin(): Promise<
  StoreProductRecord[]
> {
  const path = 'storeProducts';
  try {
    const q = query(collection(db, path), limit(80));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapStoreProductDoc(d.id, d.data()));
    list.sort((a, b) => {
      if (a.productCategory !== b.productCategory) {
        return a.productCategory.localeCompare(b.productCategory);
      }
      return (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStoreProduct(params: {
  id?: string;
  productCategory: ProductCategory;
  title: string;
  subtitle: string;
  brand: string;
  deliveryType: ProductDeliveryType;
  priceBdt: number;
  regularPriceBdt: number;
  stockStatus: ProductStockStatus;
  softwareVersion?: string;
  imageUrl?: string;
  isPublished: boolean;
  autoDeliverEnabled?: boolean;
}): Promise<string> {
  const productId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `prod-${params.productCategory === 'hardware_tool' ? 'hw' : 'sw'}-${Date.now().toString(36)}`;
  const path = `storeProducts/${productId}`;

  const title = params.title.trim().slice(0, SCHEMA_LIMITS.productTitle.max);
  const subtitle = params.subtitle
    .trim()
    .slice(0, SCHEMA_LIMITS.productSubtitle.max);
  const brand = params.brand.trim().slice(0, SCHEMA_LIMITS.productBrand.max);
  const softwareVersion = (params.softwareVersion ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.softwareVersion.max);
  const rawImg = (params.imageUrl ?? '').trim();
  const imageUrl = sanitizeServiceImageUrl(rawImg);
  if (rawImg && !imageUrl) {
    throw new Error(
      'Product image must be a valid https:// URL or uploaded JPG/PNG/WebP image under 150KB.'
    );
  }

  const priceBdt = Math.max(
    SCHEMA_LIMITS.productPriceBdt.min,
    Math.min(
      SCHEMA_LIMITS.productPriceBdt.max,
      Math.round(Number(params.priceBdt) || 100)
    )
  );
  const regularPriceBdt = Math.max(
    SCHEMA_LIMITS.productRegularPriceBdt.min,
    Math.min(
      SCHEMA_LIMITS.productRegularPriceBdt.max,
      Math.round(Number(params.regularPriceBdt) || 0)
    )
  );
  const autoDeliverEnabled = Boolean(
    params.autoDeliverEnabled ?? params.deliveryType === 'instant_license'
  );

  if (title.length < SCHEMA_LIMITS.productTitle.min) {
    throw new Error('Product title must be at least 3 characters.');
  }
  if (subtitle.length < SCHEMA_LIMITS.productSubtitle.min) {
    throw new Error('Product description must be at least 3 characters.');
  }
  if (brand.length < SCHEMA_LIMITS.productBrand.min) {
    throw new Error('Brand or Software name is required.');
  }

  try {
    const existingSnap = await getDoc(doc(db, 'storeProducts', productId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'storeProducts', productId), {
        productCategory: params.productCategory,
        title,
        subtitle,
        brand,
        deliveryType: params.deliveryType,
        priceBdt,
        regularPriceBdt,
        stockStatus: params.stockStatus,
        softwareVersion,
        imageUrl,
        isPublished: Boolean(params.isPublished),
        autoDeliverEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'storeProducts', productId), {
        productCategory: params.productCategory,
        title,
        subtitle,
        brand,
        deliveryType: params.deliveryType,
        priceBdt,
        regularPriceBdt,
        stockStatus: params.stockStatus,
        softwareVersion,
        imageUrl,
        isPublished: Boolean(params.isPublished),
        autoDeliverEnabled,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStoreProduct(productId: string): Promise<void> {
  const path = `storeProducts/${productId}`;
  try {
    await deleteDoc(doc(db, 'storeProducts', productId));
    await deleteDoc(doc(db, 'productServerLinks', productId)).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterStoreProductsAdmin(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of STARTER_STORE_PRODUCTS) {
      batch.set(doc(db, 'storeProducts', item.id), {
        productCategory: item.productCategory,
        title: item.title,
        subtitle: item.subtitle,
        brand: item.brand,
        deliveryType: item.deliveryType,
        priceBdt: item.priceBdt,
        regularPriceBdt: item.regularPriceBdt,
        stockStatus: item.stockStatus,
        softwareVersion: '',
        imageUrl: '',
        isPublished: true,
        autoDeliverEnabled: item.deliveryType === 'instant_license',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      'storeProducts (starter catalog)'
    );
  }
}

// ======================= ADMIN PRIVATE OWN-SERVER SOFTWARE LINKS =======================

function mapProductServerLinkDoc(
  id: string,
  data: Record<string, unknown>
): import('../types/bookStore').ProductServerLinkRecord {
  const serverDownloadUrl = sanitizeHttpsUrl(
    String(data.serverDownloadUrl ?? '')
  );
  return {
    productId: String(data.productId ?? id),
    softwareVersion: String(data.softwareVersion ?? '').trim(),
    serverDownloadUrl,
    downloadNote: String(data.downloadNote ?? '').trim(),
    updatedAt: data.updatedAt as import('../types/bookStore').ProductServerLinkRecord['updatedAt'],
  };
}

export function subscribeToAdminProductServerLinks(
  onData: (
    linksMap: Record<string, import('../types/bookStore').ProductServerLinkRecord>
  ) => void
): Unsubscribe {
  const path = 'productServerLinks';
  const q = query(collection(db, path), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const next: Record<
        string,
        import('../types/bookStore').ProductServerLinkRecord
      > = {};
      snapshot.docs.forEach((d) => {
        const mapped = mapProductServerLinkDoc(d.id, d.data());
        next[mapped.productId] = mapped;
      });
      onData(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveProductServerLinkAdmin(params: {
  productId: string;
  softwareVersion?: string;
  serverDownloadUrl?: string;
  downloadNote?: string;
}): Promise<void> {
  if (!SCHEMA_LIMITS.idPattern.test(params.productId)) {
    throw new Error('Invalid product ID for server download link.');
  }
  const softwareVersion = (params.softwareVersion ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.softwareVersion.max);
  const serverDownloadUrl = (params.serverDownloadUrl ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.deliveredDownloadUrl.max);
  const downloadNote = (params.downloadNote ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.downloadNote.max);

  if (serverDownloadUrl && !serverDownloadUrl.startsWith('https://')) {
    throw new Error(
      'Own-server software download URL must start with https:// (secure server link).'
    );
  }

  const path = `productServerLinks/${params.productId}`;
  try {
    if (!serverDownloadUrl && !downloadNote && !softwareVersion) {
      await deleteDoc(doc(db, 'productServerLinks', params.productId));
      return;
    }
    await setDoc(doc(db, 'productServerLinks', params.productId), {
      productId: params.productId,
      softwareVersion,
      serverDownloadUrl,
      downloadNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductServerLinkAdmin(
  productId: string
): Promise<void> {
  if (!SCHEMA_LIMITS.idPattern.test(productId)) return;
  const path = `productServerLinks/${productId}`;
  try {
    await deleteDoc(doc(db, 'productServerLinks', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= DIGITAL LICENSE KEY VAULT =======================

function mapProductLicenseDoc(
  id: string,
  data: Record<string, unknown>
): ProductLicenseRecord {
  const rawStatus = String(data.status ?? 'available');
  const status: ProductLicenseStatus =
    rawStatus === 'assigned' || rawStatus === 'revoked'
      ? rawStatus
      : 'available';
  return {
    id,
    productId: String(data.productId ?? ''),
    productTitle: String(data.productTitle ?? ''),
    licenseKey: String(data.licenseKey ?? ''),
    note: String(data.note ?? ''),
    status,
    assignedOrderId: String(data.assignedOrderId ?? ''),
    assignedBuyerUid: String(data.assignedBuyerUid ?? ''),
    assignedBuyerEmail: String(data.assignedBuyerEmail ?? ''),
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: data.createdAt as ProductLicenseRecord['createdAt'],
    updatedAt: data.updatedAt as ProductLicenseRecord['updatedAt'],
    assignedAt: (data.assignedAt ?? null) as ProductLicenseRecord['assignedAt'],
  };
}

export function subscribeToAdminProductLicenses(
  onData: (licenses: ProductLicenseRecord[]) => void
): Unsubscribe {
  const path = 'productLicenses';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapProductLicenseDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addProductLicensesBulkAdmin(params: {
  productId: string;
  productTitle: string;
  rawLines: string;
  note?: string;
  adminUid: string;
}): Promise<number> {
  if (!SCHEMA_LIMITS.idPattern.test(params.productId)) {
    throw new Error('Please choose a valid shop product for these licenses.');
  }
  if (!SCHEMA_LIMITS.idPattern.test(params.adminUid)) {
    throw new Error('Admin identity missing. Please re-sign in.');
  }
  const productTitle = params.productTitle
    .trim()
    .slice(0, SCHEMA_LIMITS.itemTitle.max);
  if (productTitle.length < 2) {
    throw new Error('Product title is required.');
  }

  const lines = params.rawLines
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= SCHEMA_LIMITS.licenseKey.min)
    .map((line) => line.slice(0, SCHEMA_LIMITS.licenseKey.max));

  const uniqueKeys = Array.from(new Set(lines));
  if (uniqueKeys.length === 0) {
    throw new Error(
      'Paste at least one valid license key or credential line (minimum 3 characters).'
    );
  }

  const cleanNote = (params.note ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.licenseNote.max);
  const path = 'productLicenses';

  try {
    for (let i = 0; i < uniqueKeys.length; i += 100) {
      const chunk = uniqueKeys.slice(i, i + 100);
      const batch = writeBatch(db);
      chunk.forEach((licenseKey) => {
        const ref = doc(collection(db, path));
        batch.set(ref, {
          productId: params.productId,
          productTitle,
          licenseKey,
          note: cleanNote,
          status: 'available',
          assignedOrderId: '',
          assignedBuyerUid: '',
          assignedBuyerEmail: '',
          createdByUid: params.adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          assignedAt: null,
        });
      });
      await batch.commit();
    }
    return uniqueKeys.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateProductLicenseStatusAdmin(
  licenseId: string,
  nextStatus: ProductLicenseStatus
): Promise<void> {
  const path = `productLicenses/${licenseId}`;
  try {
    await updateDoc(doc(db, 'productLicenses', licenseId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductLicenseAdmin(licenseId: string): Promise<void> {
  const path = `productLicenses/${licenseId}`;
  try {
    await deleteDoc(doc(db, 'productLicenses', licenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deliverProductOrderWithLicenseAdmin(params: {
  order: OrderRecord;
  deliveredLicense: string;
  vaultLicenseId?: string;
  softwareVersion?: string;
  deliveredDownloadUrl?: string;
  downloadNote?: string;
  nextStatus?: Extract<OrderStatus, 'approved' | 'completed'>;
  adminNote?: string;
}): Promise<void> {
  const { order } = params;
  const cleanLicense = params.deliveredLicense
    .trim()
    .slice(0, SCHEMA_LIMITS.deliveredLicense.max);
  if (cleanLicense.length < SCHEMA_LIMITS.licenseKey.min) {
    throw new Error(
      'Please paste a valid digital license key or login credentials (at least 3 characters).'
    );
  }

  const cleanVersion = (params.softwareVersion ?? order.softwareVersion ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.softwareVersion.max);
  const cleanDownloadUrl = (
    params.deliveredDownloadUrl ??
    order.deliveredDownloadUrl ??
    ''
  )
    .trim()
    .slice(0, SCHEMA_LIMITS.deliveredDownloadUrl.max);
  if (cleanDownloadUrl && !cleanDownloadUrl.startsWith('https://')) {
    throw new Error('Own-server software download URL must start with https://.');
  }
  const cleanDownloadNote = (params.downloadNote ?? order.downloadNote ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.downloadNote.max);

  const nextStatus = params.nextStatus ?? 'completed';
  const cleanNote = (
    params.adminNote?.trim() ||
    (cleanDownloadUrl
      ? 'Payment verified · Digital license key & own-server specific-version download link delivered to Account → My Orders.'
      : 'Payment verified & digital license key delivered to your Account → My Orders.')
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  const path = params.vaultLicenseId
    ? `orders/${order.id} & productLicenses/${params.vaultLicenseId}`
    : `orders/${order.id}`;

  try {
    const orderRef = doc(db, 'orders', order.id);
    const licRef = params.vaultLicenseId
      ? doc(db, 'productLicenses', params.vaultLicenseId)
      : null;

    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('This product order no longer exists.');
      }
      const freshOrder = orderSnap.data();
      if (String(freshOrder.deliveredLicense ?? '').trim()) {
        throw new Error(
          'A license key has already been delivered for this order.'
        );
      }

      if (licRef) {
        const licSnap = await tx.get(licRef);
        if (!licSnap.exists()) {
          throw new Error('Selected vault license key no longer exists.');
        }
        if (String(licSnap.data().status ?? '') !== 'available') {
          throw new Error(
            'This license key was already assigned to another order.'
          );
        }
      }

      const refCredit = await readReferralCreditInTx(tx, freshOrder);
      const creditedReferral = writeReferralCreditInTx(tx, refCredit);

      tx.update(orderRef, {
        deliveredLicense: cleanLicense,
        ...(cleanVersion ? { softwareVersion: cleanVersion } : {}),
        ...(cleanDownloadUrl ? { deliveredDownloadUrl: cleanDownloadUrl } : {}),
        ...(cleanDownloadNote ? { downloadNote: cleanDownloadNote } : {}),
        status: nextStatus,
        ...(creditedReferral ? { referralCredited: true } : {}),
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });

      if (licRef) {
        tx.update(licRef, {
          status: 'assigned',
          assignedOrderId: order.id,
          assignedBuyerUid: String(freshOrder.buyerUid ?? order.buyerUid),
          assignedBuyerEmail: String(
            freshOrder.buyerEmail ?? order.buyerEmail
          ).slice(0, SCHEMA_LIMITS.buyerEmail.max),
          assignedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOrderSoftwareDownloadAdmin(params: {
  order: OrderRecord;
  softwareVersion: string;
  deliveredDownloadUrl: string;
  downloadNote: string;
  adminNote?: string;
}): Promise<void> {
  const { order } = params;
  const cleanVersion = params.softwareVersion
    .trim()
    .slice(0, SCHEMA_LIMITS.softwareVersion.max);
  const cleanUrl = params.deliveredDownloadUrl
    .trim()
    .slice(0, SCHEMA_LIMITS.deliveredDownloadUrl.max);
  const cleanNote = params.downloadNote
    .trim()
    .slice(0, SCHEMA_LIMITS.downloadNote.max);

  if (cleanUrl && !cleanUrl.startsWith('https://')) {
    throw new Error(
      'Own-server software download URL must start with https://.'
    );
  }

  const fallbackAdminNote = cleanUrl
    ? `Specific version (${cleanVersion || 'Standard Build'}) own-server download link shared in My Orders.`
    : order.adminNote || 'Specific software version details updated by Admin.';

  const path = `orders/${order.id}`;
  const orderRef = doc(db, 'orders', order.id);
  try {
    await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('This product order no longer exists.');
      }
      const freshOrder = orderSnap.data();
      const freshStatus = String(freshOrder.status ?? order.status) as OrderStatus;
      const computedNextStatus: OrderStatus =
        freshStatus === 'pending'
          ? String(freshOrder.deliveredLicense ?? '').trim()
            ? 'completed'
            : 'approved'
          : freshStatus;
      const refCredit =
        computedNextStatus === 'completed' || computedNextStatus === 'approved'
          ? await readReferralCreditInTx(tx, freshOrder)
          : null;
      const creditedReferral = writeReferralCreditInTx(tx, refCredit);
      tx.update(orderRef, {
        softwareVersion: cleanVersion,
        deliveredDownloadUrl: cleanUrl,
        downloadNote: cleanNote,
        status: computedNextStatus,
        ...(creditedReferral ? { referralCredited: true } : {}),
        adminNote: (params.adminNote?.trim() || fallbackAdminNote).slice(
          0,
          SCHEMA_LIMITS.adminNote.max
        ),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function clearTopCollectionChunks(collectionName: string): Promise<number> {
  let deleted = 0;
  try {
    while (true) {
      const snap = await getDocs(query(collection(db, collectionName), limit(200)));
      if (snap.empty) break;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      deleted += snap.size;
      if (snap.size < 200) break;
    }
    return deleted;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, collectionName);
  }
}

export async function clearAdminDatabaseSections(options: {
  orders?: boolean;
  tokens?: boolean;
  wallets?: boolean;
  courses?: boolean;
  remoteServices?: boolean;
  storeProducts?: boolean;
  productLicenses?: boolean;
  refundRequests?: boolean;
  trainingApplications?: boolean;
  certificates?: boolean;
  coupons?: boolean;
  techResources?: boolean;
}): Promise<{
  ordersDeleted: number;
  tokensDeleted: number;
  walletsDeleted: number;
  coursesDeleted: number;
  remoteServicesDeleted: number;
  storeProductsDeleted: number;
  productLicensesDeleted: number;
  refundRequestsDeleted: number;
  trainingApplicationsDeleted: number;
  certificatesDeleted: number;
  couponsDeleted: number;
  techResourcesDeleted: number;
}> {
  let ordersDeleted = 0;
  let tokensDeleted = 0;
  let walletsDeleted = 0;
  let coursesDeleted = 0;
  let remoteServicesDeleted = 0;
  let storeProductsDeleted = 0;
  let productLicensesDeleted = 0;
  let refundRequestsDeleted = 0;
  let trainingApplicationsDeleted = 0;
  let certificatesDeleted = 0;
  let couponsDeleted = 0;
  let techResourcesDeleted = 0;

  if (options.orders) {
    ordersDeleted = await clearTopCollectionChunks('orders');
  }
  if (options.tokens) {
    tokensDeleted = await clearTopCollectionChunks('accessTokens');
  }
  if (options.wallets) {
    walletsDeleted = await clearTopCollectionChunks('wallets');
  }
  if (options.courses) {
    try {
      while (true) {
        const courseSnap = await getDocs(query(collection(db, 'courses'), limit(50)));
        if (courseSnap.empty) break;
        for (const courseDoc of courseSnap.docs) {
          const lessonsSnap = await getDocs(
            query(collection(db, 'courses', courseDoc.id, 'lessons'), limit(200))
          );
          const batch = writeBatch(db);
          lessonsSnap.docs.forEach((ld) => batch.delete(ld.ref));
          batch.delete(courseDoc.ref);
          await batch.commit();
          coursesDeleted += 1;
        }
        if (courseSnap.size < 50) break;
      }
      await clearTopCollectionChunks('enrollments');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'courses & enrollments');
    }
  }
  if (options.remoteServices) {
    remoteServicesDeleted = await clearTopCollectionChunks('remoteServices');
  }
  if (options.storeProducts) {
    storeProductsDeleted = await clearTopCollectionChunks('storeProducts');
    await clearTopCollectionChunks('productServerLinks');
  }
  if (options.productLicenses) {
    productLicensesDeleted = await clearTopCollectionChunks('productLicenses');
  }
  if (options.refundRequests) {
    refundRequestsDeleted = await clearTopCollectionChunks('refundRequests');
  }
  if (options.trainingApplications) {
    trainingApplicationsDeleted = await clearTopCollectionChunks(
      'trainingApplications'
    );
  }
  if (options.certificates) {
    certificatesDeleted = await clearTopCollectionChunks('certificates');
  }
  if (options.coupons) {
    couponsDeleted = await clearTopCollectionChunks('coupons');
  }
  if (options.techResources) {
    techResourcesDeleted = await clearTopCollectionChunks('techResources');
  }

  return {
    ordersDeleted,
    tokensDeleted,
    walletsDeleted,
    coursesDeleted,
    remoteServicesDeleted,
    storeProductsDeleted,
    productLicensesDeleted,
    refundRequestsDeleted,
    trainingApplicationsDeleted,
    certificatesDeleted,
    couponsDeleted,
    techResourcesDeleted,
  };
}

// ======================= REFUND APPLICATIONS (SERVICE FAILURE) =======================

export function buildRefundApplicationUrl(orderId: string): string {
  return `${window.location.origin}${window.location.pathname}?refundOrder=${encodeURIComponent(orderId)}`;
}

function mapRefundRequestDoc(
  id: string,
  data: Record<string, unknown>
): RefundRequestRecord {
  return {
    id,
    orderId: String(data.orderId ?? id),
    buyerUid: String(data.buyerUid ?? ''),
    buyerName: String(data.buyerName ?? ''),
    buyerEmail: String(data.buyerEmail ?? ''),
    itemTitle: String(data.itemTitle ?? ''),
    amountBdt: Number(data.amountBdt ?? 0),
    refundTarget: (data.refundTarget ?? 'wallet') as RefundTarget,
    accountDetails: String(data.accountDetails ?? ''),
    reason: String(data.reason ?? ''),
    status: (data.status ?? 'pending') as RefundStatus,
    adminNote: String(data.adminNote ?? ''),
    createdAt: data.createdAt as RefundRequestRecord['createdAt'],
    updatedAt: data.updatedAt as RefundRequestRecord['updatedAt'],
  };
}

export async function submitRefundApplication(params: {
  order: OrderRecord;
  refundTarget: RefundTarget;
  accountDetails: string;
  reason: string;
}): Promise<string> {
  const { order } = params;
  if (!SCHEMA_LIMITS.idPattern.test(order.id)) {
    throw new Error('Invalid order reference ID.');
  }
  if (order.orderCategory === 'wallet') {
    throw new Error(
      'Wallet deposits must be spent on Academy services and are not eligible for direct cashout.'
    );
  }
  if (order.status !== 'service_failed') {
    throw new Error(
      'Refund applications can only be submitted for orders marked as Service Failed.'
    );
  }

  const accountDetails = (
    params.refundTarget === 'wallet' && !params.accountDetails.trim()
      ? 'Academy Wallet Balance Credit'
      : params.accountDetails.trim()
  ).slice(0, SCHEMA_LIMITS.refundAccountDetails.max);
  const reason = params.reason
    .trim()
    .slice(0, SCHEMA_LIMITS.refundReason.max);

  if (accountDetails.length < SCHEMA_LIMITS.refundAccountDetails.min) {
    throw new Error(
      'Please enter your payout account number/details (at least 4 characters).'
    );
  }
  if (reason.length < SCHEMA_LIMITS.refundReason.min) {
    throw new Error('Please briefly explain the service failure issue.');
  }

  const path = `refundRequests/${order.id}`;
  try {
    await setDoc(doc(db, 'refundRequests', order.id), {
      orderId: order.id,
      buyerUid: order.buyerUid,
      buyerName: order.buyerName.trim().slice(0, SCHEMA_LIMITS.buyerName.max),
      buyerEmail: order.buyerEmail.trim().slice(0, SCHEMA_LIMITS.buyerEmail.max),
      itemTitle: order.itemTitle.trim().slice(0, SCHEMA_LIMITS.itemTitle.max),
      amountBdt: Math.round(Number(order.amountBdt) || 0),
      refundTarget: params.refundTarget,
      accountDetails,
      reason,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return order.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToMyRefundRequests(
  buyerUid: string,
  onData: (requests: RefundRequestRecord[]) => void
): Unsubscribe {
  const path = 'refundRequests';
  const q = query(
    collection(db, path),
    where('buyerUid', '==', buyerUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapRefundRequestDoc(d.id, d.data()));
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAdminRefundRequests(
  onData: (requests: RefundRequestRecord[]) => void
): Unsubscribe {
  const path = 'refundRequests';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapRefundRequestDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function resolveRefundRequestAdmin(params: {
  request: RefundRequestRecord;
  nextStatus: Extract<RefundStatus, 'approved' | 'rejected'>;
  creditWallet?: boolean;
  adminNote?: string;
}): Promise<void> {
  const { request } = params;
  const reqRef = doc(db, 'refundRequests', request.orderId);
  const cleanNote = (
    params.adminNote?.trim() ||
    (params.nextStatus === 'approved'
      ? params.creditWallet
        ? `Refund approved: ৳${request.amountBdt} credited back to your Wallet Balance.`
        : `Refund of ৳${request.amountBdt} sent via ${request.refundTarget.toUpperCase()}.`
      : 'Refund request could not be approved under academy policy.')
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) {
        throw new Error('This refund request no longer exists.');
      }
      const freshReq = reqSnap.data();
      if (String(freshReq.status ?? 'pending') !== 'pending') {
        throw new Error(
          `This refund request has already been ${String(freshReq.status)}.`
        );
      }

      if (params.nextStatus === 'approved' && params.creditWallet) {
        const buyerUid = String(freshReq.buyerUid ?? request.buyerUid);
        const walletRef = doc(db, 'wallets', buyerUid);
        const walletSnap = await tx.get(walletRef);
        const added = Math.max(
          0,
          Math.round(Number(freshReq.amountBdt ?? request.amountBdt) || 0)
        );

        if (!walletSnap.exists()) {
          tx.set(walletRef, {
            uid: buyerUid,
            email: String(freshReq.buyerEmail ?? request.buyerEmail).slice(
              0,
              SCHEMA_LIMITS.buyerEmail.max
            ),
            displayName: String(freshReq.buyerName ?? request.buyerName).slice(
              0,
              SCHEMA_LIMITS.buyerName.max
            ),
            balanceBdt: added,
            totalSpentBdt: 0,
            demoClaimed: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const current = mapWalletDoc(walletSnap.id, walletSnap.data());
          const nextBalance = Math.min(
            SCHEMA_LIMITS.walletBalanceBdt.max,
            Math.round(current.balanceBdt + added)
          );
          tx.update(walletRef, {
            balanceBdt: nextBalance,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(reqRef, {
        status: params.nextStatus,
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `refundRequests/${request.orderId}`
    );
  }
}

export async function deleteRefundRequestAdmin(orderId: string): Promise<void> {
  const path = `refundRequests/${orderId}`;
  try {
    await deleteDoc(doc(db, 'refundRequests', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= 1-MONTH LIVE SHOP TRAINING APPLICATIONS =======================

function mapTrainingApplicationDoc(
  id: string,
  data: Record<string, unknown>
): TrainingApplicationRecord {
  const exp = String(data.experienceLevel ?? 'beginner');
  const shift = String(data.preferredShift ?? 'full_day');
  const status = String(data.status ?? 'pending');
  const rawPaymentStatus = String(data.paymentStatus ?? 'pending_verification');
  const rawMethod = String(data.paymentMethod ?? 'bkash');
  const paymentMethod: PaymentMethod =
    rawMethod === 'nagad' ||
    rawMethod === 'rocket' ||
    rawMethod === 'bank' ||
    rawMethod === 'wallet'
      ? rawMethod
      : 'bkash';
  const paymentStatus: TrainingPaymentStatus =
    rawPaymentStatus === 'verified' || rawPaymentStatus === 'refunded'
      ? rawPaymentStatus
      : 'pending_verification';

  const rawTotalFee = Number(data.totalFeeBdt);
  const totalFeeBdt =
    Number.isFinite(rawTotalFee) && rawTotalFee >= 0
      ? Math.min(SCHEMA_LIMITS.trainingFeeBdt.max, Math.round(rawTotalFee))
      : TRAINING_TOTAL_FEE_BDT;
  const rawDiscount = Number(data.discountBdt);
  const discountBdt = Number.isFinite(rawDiscount)
    ? Math.max(
        0,
        Math.min(
          Math.min(totalFeeBdt, SCHEMA_LIMITS.trainingDiscountBdt.max),
          Math.round(rawDiscount)
        )
      )
    : 0;
  const feeNote = String(data.feeNote ?? '').slice(
    0,
    SCHEMA_LIMITS.trainingFeeNote.max
  );
  const rawInstallments = Array.isArray(data.installments)
    ? data.installments
    : [];
  const installments: TrainingInstallmentRecord[] = rawInstallments
    .slice(0, SCHEMA_LIMITS.trainingMaxInstallments)
    .map((entry, idx) => {
      const obj = (entry ?? {}) as Record<string, unknown>;
      const m = String(obj.method ?? 'cash');
      const method: TrainingInstallmentMethod =
        m === 'bkash' ||
        m === 'nagad' ||
        m === 'rocket' ||
        m === 'bank' ||
        m === 'wallet'
          ? m
          : 'cash';
      const amt = Math.round(Number(obj.amountBdt) || 0);
      return {
        id: String(obj.id ?? `inst-${idx + 1}`).slice(0, 64),
        amountBdt: Math.max(0, Math.min(SCHEMA_LIMITS.trainingInstallmentAmountBdt.max, amt)),
        method,
        reference: String(obj.reference ?? '').slice(
          0,
          SCHEMA_LIMITS.trainingInstallmentRef.max
        ),
        note: String(obj.note ?? '').slice(
          0,
          SCHEMA_LIMITS.trainingInstallmentNote.max
        ),
        paidDate: String(obj.paidDate ?? '').slice(0, 20),
      };
    })
    .filter((item) => item.amountBdt > 0 && item.id.length > 0);

  return {
    id,
    applicantUid: String(data.applicantUid ?? ''),
    applicantName: String(data.applicantName ?? ''),
    applicantEmail: String(data.applicantEmail ?? ''),
    applicantPhone: String(data.applicantPhone ?? ''),
    districtAddress: String(data.districtAddress ?? ''),
    experienceLevel: (exp === 'basic_software' || exp === 'working_technician'
      ? exp
      : 'beginner') as TrainingExperienceLevel,
    preferredShift: (shift === 'morning' || shift === 'afternoon'
      ? shift
      : 'full_day') as TrainingShift,
    motivationNote: String(data.motivationNote ?? ''),
    bookingFeeBdt: Number(data.bookingFeeBdt ?? TRAINING_SEAT_BOOKING_FEE_BDT),
    paymentMethod,
    senderNumber: String(data.senderNumber ?? ''),
    transactionId: String(data.transactionId ?? ''),
    paymentStatus,
    status: (status === 'approved' ||
    status === 'completed' ||
    status === 'rejected'
      ? status
      : 'pending') as TrainingStatus,
    seatConfirmationId: String(data.seatConfirmationId ?? ''),
    adminNote: String(data.adminNote ?? ''),
    totalFeeBdt,
    discountBdt,
    feeNote,
    installments,
    createdAt: data.createdAt as TrainingApplicationRecord['createdAt'],
    updatedAt: data.updatedAt as TrainingApplicationRecord['updatedAt'],
  };
}

export interface SubmitTrainingApplicationBase {
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  districtAddress: string;
  experienceLevel: TrainingExperienceLevel;
  preferredShift: TrainingShift;
  motivationNote?: string;
}

function validateTrainingApplicantFields(input: SubmitTrainingApplicationBase) {
  const applicantName = input.applicantName
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerName.max);
  const applicantEmail = input.applicantEmail
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerEmail.max);
  const applicantPhone = input.applicantPhone
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerPhone.max);
  const districtAddress = input.districtAddress
    .trim()
    .slice(0, SCHEMA_LIMITS.districtAddress.max);
  const motivationNote = (input.motivationNote ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.trainingMotivation.max);

  if (!SCHEMA_LIMITS.idPattern.test(input.applicantUid)) {
    throw new Error('Please sign in with Google before submitting.');
  }
  if (applicantName.length < SCHEMA_LIMITS.buyerName.min) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (applicantEmail.length < SCHEMA_LIMITS.buyerEmail.min) {
    throw new Error('A verified Google email address is required.');
  }
  if (applicantPhone.length < SCHEMA_LIMITS.buyerPhone.min) {
    throw new Error('Please enter a valid mobile / WhatsApp number.');
  }
  if (districtAddress.length < SCHEMA_LIMITS.districtAddress.min) {
    throw new Error('Please enter your district and full address.');
  }

  return {
    applicantName,
    applicantEmail,
    applicantPhone,
    districtAddress,
    motivationNote,
  };
}

export async function submitTrainingApplication(
  params: SubmitTrainingApplicationBase & {
    paymentMethod: Exclude<PaymentMethod, 'wallet'>;
    senderNumber: string;
    transactionId: string;
  }
): Promise<string> {
  const clean = validateTrainingApplicantFields(params);
  const senderNumber = params.senderNumber
    .trim()
    .slice(0, SCHEMA_LIMITS.senderNumber.max);
  const transactionId = params.transactionId
    .trim()
    .toUpperCase()
    .slice(0, SCHEMA_LIMITS.transactionId.max);

  if (senderNumber.length < SCHEMA_LIMITS.senderNumber.min) {
    throw new Error(
      `Please enter the sender ${params.paymentMethod.toUpperCase()} number or account.`
    );
  }
  if (transactionId.length < SCHEMA_LIMITS.transactionId.min) {
    throw new Error(
      'Please enter the valid Transaction ID (TrxID) for your ৳2,000 seat booking fee.'
    );
  }

  const path = 'trainingApplications';
  try {
    const docRef = await addDoc(collection(db, path), {
      applicantUid: params.applicantUid,
      applicantName: clean.applicantName,
      applicantEmail: clean.applicantEmail,
      applicantPhone: clean.applicantPhone,
      districtAddress: clean.districtAddress,
      experienceLevel: params.experienceLevel,
      preferredShift: params.preferredShift,
      motivationNote: clean.motivationNote,
      bookingFeeBdt: TRAINING_SEAT_BOOKING_FEE_BDT,
      paymentMethod: params.paymentMethod,
      senderNumber,
      transactionId,
      paymentStatus: 'pending_verification',
      status: 'pending',
      seatConfirmationId: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitTrainingApplicationWithWallet(
  params: SubmitTrainingApplicationBase
): Promise<string> {
  const clean = validateTrainingApplicantFields(params);
  const walletRef = doc(db, 'wallets', params.applicantUid);
  const appRef = doc(collection(db, 'trainingApplications'));

  try {
    const walletSnap = await getDoc(walletRef);
    if (!walletSnap.exists()) {
      throw new Error(
        `Your Wallet Balance is ৳0. Seat booking requires ৳${TRAINING_SEAT_BOOKING_FEE_BDT}. Please deposit to Wallet first or pay via bKash / Nagad / Rocket / Bank.`
      );
    }

    const wallet = mapWalletDoc(walletSnap.id, walletSnap.data());
    if (wallet.balanceBdt < TRAINING_SEAT_BOOKING_FEE_BDT) {
      throw new Error(
        `Insufficient wallet balance (৳${wallet.balanceBdt}). Seat booking requires ৳${TRAINING_SEAT_BOOKING_FEE_BDT} — please deposit funds or pay via bKash / Nagad.`
      );
    }

    const nextBalance = Math.round(
      wallet.balanceBdt - TRAINING_SEAT_BOOKING_FEE_BDT
    );
    const nextSpent = Math.round(
      wallet.totalSpentBdt + TRAINING_SEAT_BOOKING_FEE_BDT
    );
    const txRef = `WALLET-${appRef.id.slice(0, 8).toUpperCase()}`;

    const batch = writeBatch(db);
    batch.update(walletRef, {
      balanceBdt: nextBalance,
      totalSpentBdt: nextSpent,
      lastSpendRef: `training_${appRef.id}`,
      updatedAt: serverTimestamp(),
    });

    batch.set(appRef, {
      applicantUid: params.applicantUid,
      applicantName: clean.applicantName,
      applicantEmail: clean.applicantEmail,
      applicantPhone: clean.applicantPhone,
      districtAddress: clean.districtAddress,
      experienceLevel: params.experienceLevel,
      preferredShift: params.preferredShift,
      motivationNote: clean.motivationNote,
      bookingFeeBdt: TRAINING_SEAT_BOOKING_FEE_BDT,
      paymentMethod: 'wallet',
      senderNumber: 'Wallet Balance',
      transactionId: txRef,
      paymentStatus: 'verified',
      status: 'pending',
      seatConfirmationId: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return appRef.id;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `wallets/${params.applicantUid} & trainingApplications/${appRef.id}`
    );
  }
}

export function subscribeToMyTrainingApplications(
  applicantUid: string,
  onData: (applications: TrainingApplicationRecord[]) => void
): Unsubscribe {
  const path = 'trainingApplications';
  const q = query(
    collection(db, path),
    where('applicantUid', '==', applicantUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapTrainingApplicationDoc(d.id, d.data())
      );
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAdminTrainingApplications(
  onData: (applications: TrainingApplicationRecord[]) => void
): Unsubscribe {
  const path = 'trainingApplications';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => mapTrainingApplicationDoc(d.id, d.data()))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateTrainingApplicationStatus(params: {
  applicationId: string;
  status: TrainingStatus;
  paymentStatus: TrainingPaymentStatus;
  existingSeatConfirmationId?: string;
  adminNote?: string;
}): Promise<string> {
  const path = `trainingApplications/${params.applicationId}`;
  const shouldHaveSeatId =
    params.status === 'approved' || params.status === 'completed';
  const seatConfirmationId = shouldHaveSeatId
    ? (params.existingSeatConfirmationId?.trim() || generateSeatConfirmationId()).slice(
        0,
        SCHEMA_LIMITS.seatConfirmationId.max
      )
    : '';

  const defaultNote =
    params.status === 'approved'
      ? `৳2,000 payment verified & Seat Confirmed (ID: ${seatConfirmationId}). Bring your Admit Pass ID when joining the 1-Month Live Practical Batch.`
      : params.status === 'completed'
      ? '1-Month Live Practical Shop Training completed successfully.'
      : params.status === 'rejected'
      ? 'Transaction ID could not be verified or batch application closed. Please contact WhatsApp or Live Chat support.'
      : 'Application pending review.';

  const cleanNote = (params.adminNote?.trim() || defaultNote).slice(
    0,
    SCHEMA_LIMITS.adminNote.max
  );

  try {
    await updateDoc(doc(db, 'trainingApplications', params.applicationId), {
      status: params.status,
      paymentStatus: params.paymentStatus,
      seatConfirmationId,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
    return seatConfirmationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rejectAndRefundTrainingAppAdmin(params: {
  app: TrainingApplicationRecord;
  adminNote?: string;
}): Promise<void> {
  const { app } = params;
  if (app.paymentStatus === 'refunded') {
    throw new Error('Booking fee has already been refunded to Wallet.');
  }

  const refundAmount = Math.max(
    0,
    Math.round(Number(app.bookingFeeBdt) || TRAINING_SEAT_BOOKING_FEE_BDT)
  );
  const walletRef = doc(db, 'wallets', app.applicantUid);
  const appRef = doc(db, 'trainingApplications', app.id);
  const cleanNote = (
    params.adminNote?.trim() ||
    `Batch full / seat unavailable — ৳${refundAmount} booking fee refunded to your Academy Wallet Balance.`
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    await runTransaction(db, async (tx) => {
      const [appSnap, walletSnap] = await Promise.all([
        tx.get(appRef),
        tx.get(walletRef),
      ]);
      if (!appSnap.exists()) {
        throw new Error('This training application no longer exists.');
      }
      const freshApp = appSnap.data();
      if (freshApp.paymentStatus === 'refunded') {
        throw new Error('Booking fee has already been refunded to Wallet.');
      }

      const safeRefundAmount = Math.max(
        0,
        Math.round(Number(freshApp.bookingFeeBdt ?? refundAmount) || 0)
      );

      if (!walletSnap.exists()) {
        tx.set(walletRef, {
          uid: app.applicantUid,
          email: String(freshApp.applicantEmail ?? app.applicantEmail).slice(
            0,
            SCHEMA_LIMITS.buyerEmail.max
          ),
          displayName: String(
            freshApp.applicantName ?? app.applicantName
          ).slice(0, SCHEMA_LIMITS.buyerName.max),
          balanceBdt: safeRefundAmount,
          totalSpentBdt: 0,
          demoClaimed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const current = mapWalletDoc(walletSnap.id, walletSnap.data());
        const nextBalance = Math.min(
          SCHEMA_LIMITS.walletBalanceBdt.max,
          Math.round(current.balanceBdt + safeRefundAmount)
        );
        tx.update(walletRef, {
          balanceBdt: nextBalance,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(appRef, {
        status: 'rejected',
        paymentStatus: 'refunded',
        seatConfirmationId: '',
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `trainingApplications/${app.id} & wallets/${app.applicantUid}`
    );
  }
}

export async function deleteTrainingApplicationAdmin(
  applicationId: string
): Promise<void> {
  const path = `trainingApplications/${applicationId}`;
  try {
    await deleteDoc(doc(db, 'trainingApplications', applicationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateTrainingFeeAdmin(params: {
  applicationId: string;
  totalFeeBdt: number;
  discountBdt: number;
  feeNote?: string;
}): Promise<void> {
  const path = `trainingApplications/${params.applicationId}`;
  const rawTotal = Number(params.totalFeeBdt);
  if (
    !Number.isFinite(rawTotal) ||
    rawTotal < SCHEMA_LIMITS.trainingFeeBdt.min ||
    rawTotal > SCHEMA_LIMITS.trainingFeeBdt.max
  ) {
    throw new Error(
      `Total course fee must be between ৳${SCHEMA_LIMITS.trainingFeeBdt.min} and ৳${SCHEMA_LIMITS.trainingFeeBdt.max.toLocaleString()}.`
    );
  }
  const totalFeeBdt = Math.round(rawTotal);

  const rawDiscount = Number(params.discountBdt);
  if (!Number.isFinite(rawDiscount) || rawDiscount < 0) {
    throw new Error('Discount amount cannot be negative.');
  }
  const discountBdt = Math.min(totalFeeBdt, Math.round(rawDiscount));
  const feeNote = (params.feeNote ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.trainingFeeNote.max);

  try {
    await updateDoc(doc(db, 'trainingApplications', params.applicationId), {
      totalFeeBdt,
      discountBdt,
      feeNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addTrainingInstallmentAdmin(params: {
  applicationId: string;
  existingInstallments: TrainingInstallmentRecord[];
  amountBdt: number;
  method: TrainingInstallmentMethod;
  reference?: string;
  note?: string;
  paidDate?: string;
}): Promise<TrainingInstallmentRecord> {
  const path = `trainingApplications/${params.applicationId}`;
  const existing = params.existingInstallments ?? [];
  if (existing.length >= SCHEMA_LIMITS.trainingMaxInstallments) {
    throw new Error(
      `Maximum ${SCHEMA_LIMITS.trainingMaxInstallments} installment entries allowed per application.`
    );
  }

  const rawAmount = Number(params.amountBdt);
  if (
    !Number.isFinite(rawAmount) ||
    rawAmount < SCHEMA_LIMITS.trainingInstallmentAmountBdt.min ||
    rawAmount > SCHEMA_LIMITS.trainingInstallmentAmountBdt.max
  ) {
    throw new Error('Please enter a valid installment amount (at least ৳1).');
  }
  const amountBdt = Math.round(rawAmount);
  const reference = (params.reference ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.trainingInstallmentRef.max);
  const note = (params.note ?? '')
    .trim()
    .slice(0, SCHEMA_LIMITS.trainingInstallmentNote.max);
  const todayIso = new Date().toISOString().slice(0, 10);
  const paidDate = (params.paidDate?.trim() || todayIso).slice(0, 20);
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const suffix = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const newEntry: TrainingInstallmentRecord = {
    id: `inst-${Date.now()}-${suffix}`,
    amountBdt,
    method: params.method,
    reference,
    note,
    paidDate,
  };

  const appRef = doc(db, 'trainingApplications', params.applicationId);
  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('This training application no longer exists.');
      }
      const rawExisting = appSnap.data().installments;
      const freshExisting = Array.isArray(rawExisting)
        ? (rawExisting as TrainingInstallmentRecord[])
        : [];
      if (freshExisting.length >= SCHEMA_LIMITS.trainingMaxInstallments) {
        throw new Error(
          `Maximum ${SCHEMA_LIMITS.trainingMaxInstallments} installment entries allowed per application.`
        );
      }
      tx.update(appRef, {
        installments: [...freshExisting, newEntry],
        updatedAt: serverTimestamp(),
      });
    });
    return newEntry;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTrainingInstallmentAdmin(params: {
  applicationId: string;
  existingInstallments: TrainingInstallmentRecord[];
  installmentId: string;
}): Promise<void> {
  const path = `trainingApplications/${params.applicationId}`;
  const appRef = doc(db, 'trainingApplications', params.applicationId);
  try {
    await runTransaction(db, async (tx) => {
      const appSnap = await tx.get(appRef);
      if (!appSnap.exists()) {
        throw new Error('This training application no longer exists.');
      }
      const rawExisting = appSnap.data().installments;
      const freshExisting = Array.isArray(rawExisting)
        ? (rawExisting as TrainingInstallmentRecord[])
        : [];
      const nextList = freshExisting.filter(
        (entry) => entry.id !== params.installmentId
      );
      tx.update(appRef, {
        installments: nextList,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ======================= REAL-TIME LIVE SUPPORT CHAT =======================

function sanitizeChatPhotoUrl(raw?: string): string {
  const clean = (raw || '').trim();
  if (
    clean.startsWith('https://') &&
    clean.length <= SCHEMA_LIMITS.chatUserPhotoUrl.max
  ) {
    return clean;
  }
  return '';
}

function mapSupportThreadDoc(
  id: string,
  data: Record<string, unknown>
): SupportThreadRecord {
  const role: ChatSenderRole =
    data.lastSenderRole === 'admin' ? 'admin' : 'student';
  return {
    id,
    userUid: String(data.userUid ?? id),
    userName: String(data.userName ?? 'Student'),
    userEmail: String(data.userEmail ?? ''),
    userPhotoUrl: sanitizeChatPhotoUrl(
      typeof data.userPhotoUrl === 'string' ? data.userPhotoUrl : ''
    ),
    topic: String(data.topic ?? 'General Support'),
    lastMessage: String(data.lastMessage ?? ''),
    lastSenderRole: role,
    unreadByAdmin: Boolean(data.unreadByAdmin ?? false),
    unreadByUser: Boolean(data.unreadByUser ?? false),
    createdAt: data.createdAt as SupportThreadRecord['createdAt'],
    updatedAt: data.updatedAt as SupportThreadRecord['updatedAt'],
  };
}

function mapSupportMessageDoc(
  id: string,
  data: Record<string, unknown>
): SupportMessageRecord {
  const role: ChatSenderRole =
    data.senderRole === 'admin' ? 'admin' : 'student';
  return {
    id,
    threadUid: String(data.threadUid ?? ''),
    senderUid: String(data.senderUid ?? ''),
    senderName: String(data.senderName ?? ''),
    senderRole: role,
    text: String(data.text ?? ''),
    createdAt: data.createdAt as SupportMessageRecord['createdAt'],
  };
}

export function subscribeToMySupportThread(
  userUid: string,
  onData: (thread: SupportThreadRecord | null) => void
): Unsubscribe {
  const path = `supportThreads/${userUid}`;
  return onSnapshot(
    doc(db, 'supportThreads', userUid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapSupportThreadDoc(snap.id, snap.data()));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeToAdminSupportThreads(
  onData: (threads: SupportThreadRecord[]) => void
): Unsubscribe {
  const path = 'supportThreads';
  const q = query(
    collection(db, path),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapSupportThreadDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToThreadMessages(
  threadUid: string,
  onData: (messages: SupportMessageRecord[]) => void
): Unsubscribe {
  const path = `supportThreads/${threadUid}/messages`;
  const q = query(
    collection(db, 'supportThreads', threadUid, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapSupportMessageDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendSupportMessage(params: {
  threadUid: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhotoUrl?: string;
  senderRole: ChatSenderRole;
  topic?: string;
  text: string;
}): Promise<void> {
  if (
    !SCHEMA_LIMITS.idPattern.test(params.threadUid) ||
    !SCHEMA_LIMITS.idPattern.test(params.senderUid)
  ) {
    throw new Error('Please sign in with Google before sending messages.');
  }

  const cleanText = params.text
    .trim()
    .slice(0, SCHEMA_LIMITS.chatMessageText.max);
  if (cleanText.length < SCHEMA_LIMITS.chatMessageText.min) {
    throw new Error('Please enter a message before sending.');
  }

  const rawName = (params.senderName || 'Student').trim();
  const cleanName = (rawName.length >= 2 ? rawName : 'Student').slice(
    0,
    SCHEMA_LIMITS.buyerName.max
  );
  const cleanEmail = (params.senderEmail || 'student@academy.local')
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerEmail.max);
  const cleanPhotoUrl = sanitizeChatPhotoUrl(params.senderPhotoUrl);
  const cleanTopic = (params.topic ?? 'Live Training & General Support')
    .trim()
    .slice(0, SCHEMA_LIMITS.chatTopic.max);
  const preview = cleanText.slice(0, SCHEMA_LIMITS.chatLastMessage.max);

  const threadRef = doc(db, 'supportThreads', params.threadUid);
  const msgRef = doc(collection(db, 'supportThreads', params.threadUid, 'messages'));

  try {
    const threadSnap = await getDoc(threadRef);
    const batch = writeBatch(db);

    if (!threadSnap.exists()) {
      batch.set(threadRef, {
        userUid: params.threadUid,
        userName: cleanName,
        userEmail: cleanEmail,
        userPhotoUrl: params.senderRole === 'student' ? cleanPhotoUrl : '',
        topic: cleanTopic,
        lastMessage: preview,
        lastSenderRole: params.senderRole,
        unreadByAdmin: params.senderRole === 'student',
        unreadByUser: params.senderRole === 'admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const updatePayload: Record<string, unknown> = {
        lastMessage: preview,
        lastSenderRole: params.senderRole,
        unreadByAdmin: params.senderRole === 'student',
        unreadByUser: params.senderRole === 'admin',
        updatedAt: serverTimestamp(),
      };
      if (params.senderRole === 'student') {
        updatePayload.userName = cleanName;
        if (cleanPhotoUrl) {
          updatePayload.userPhotoUrl = cleanPhotoUrl;
        }
        if (cleanTopic) {
          updatePayload.topic = cleanTopic;
        }
      }
      batch.update(threadRef, updatePayload);
    }

    batch.set(msgRef, {
      threadUid: params.threadUid,
      senderUid: params.senderUid,
      senderName: cleanName,
      senderRole: params.senderRole,
      text: cleanText,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `supportThreads/${params.threadUid}/messages`
    );
  }
}

export async function syncSupportThreadPhoto(
  threadUid: string,
  photoUrl: string
): Promise<void> {
  const cleanPhotoUrl = sanitizeChatPhotoUrl(photoUrl);
  if (!cleanPhotoUrl || !SCHEMA_LIMITS.idPattern.test(threadUid)) return;
  const path = `supportThreads/${threadUid}`;
  try {
    await updateDoc(doc(db, 'supportThreads', threadUid), {
      userPhotoUrl: cleanPhotoUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markSupportThreadRead(params: {
  threadUid: string;
  readerRole: ChatSenderRole;
}): Promise<void> {
  const path = `supportThreads/${params.threadUid}`;
  try {
    await updateDoc(doc(db, 'supportThreads', params.threadUid), {
      ...(params.readerRole === 'admin'
        ? { unreadByAdmin: false }
        : { unreadByUser: false }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupportThreadAdmin(
  threadUid: string
): Promise<void> {
  const path = `supportThreads/${threadUid}`;
  try {
    const msgsSnap = await getDocs(
      query(collection(db, 'supportThreads', threadUid, 'messages'), limit(200))
    );
    const batch = writeBatch(db);
    msgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'supportThreads', threadUid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= DEVICE LOCK & DEVICE CHANGE REQUESTS =======================

function mapDeviceChangeRequestDoc(
  id: string,
  data: Record<string, unknown>
): DeviceChangeRequestRecord {
  const rawType = String(data.deviceType ?? 'mobile');
  const rawStatus = String(data.status ?? 'pending');
  return {
    id,
    tokenCode: String(data.tokenCode ?? ''),
    requesterUid: String(data.requesterUid ?? ''),
    requesterEmail: String(data.requesterEmail ?? ''),
    requesterName: String(data.requesterName ?? ''),
    deviceType: (rawType === 'desktop' ? 'desktop' : 'mobile') as DeviceType,
    newDeviceId: String(data.newDeviceId ?? ''),
    newDeviceName: String(data.newDeviceName ?? ''),
    previousDeviceName: String(data.previousDeviceName ?? ''),
    reason: String(data.reason ?? ''),
    status: (rawStatus === 'approved' || rawStatus === 'rejected'
      ? rawStatus
      : 'pending') as DeviceChangeStatus,
    adminNote: String(data.adminNote ?? ''),
    createdAt: data.createdAt as DeviceChangeRequestRecord['createdAt'],
    updatedAt: data.updatedAt as DeviceChangeRequestRecord['updatedAt'],
  };
}

export async function detachTokenDeviceAdmin(
  tokenCode: string,
  slot: DeviceType
): Promise<void> {
  const path = `accessTokens/${tokenCode}`;
  const payload =
    slot === 'mobile'
      ? { mobileDeviceId: '', mobileDeviceName: '', updatedAt: serverTimestamp() }
      : { desktopDeviceId: '', desktopDeviceName: '', updatedAt: serverTimestamp() };
  try {
    await updateDoc(doc(db, 'accessTokens', tokenCode), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitDeviceChangeRequest(params: {
  tokenCode: string;
  requesterUid: string;
  requesterEmail: string;
  requesterName: string;
  deviceType: DeviceType;
  newDeviceId: string;
  newDeviceName: string;
  previousDeviceName: string;
  reason: string;
}): Promise<string> {
  const tokenCode = normalizeTokenCode(params.tokenCode);
  if (!isValidTokenFormat(tokenCode)) {
    throw new Error('Invalid access token format.');
  }
  if (!SCHEMA_LIMITS.idPattern.test(params.requesterUid)) {
    throw new Error('Please sign in with verified Gmail before requesting a device change.');
  }

  const requesterEmail = (params.requesterEmail || 'student@academy.local')
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerEmail.max);
  const requesterName = (params.requesterName || 'Student')
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerName.max);
  const newDeviceId = params.newDeviceId.trim().slice(0, SCHEMA_LIMITS.deviceId.max);
  const newDeviceName = params.newDeviceName.trim().slice(0, SCHEMA_LIMITS.deviceName.max);
  const previousDeviceName = params.previousDeviceName
    .trim()
    .slice(0, SCHEMA_LIMITS.deviceName.max);
  const reason = params.reason.trim().slice(0, SCHEMA_LIMITS.deviceChangeReason.max);

  if (reason.length < SCHEMA_LIMITS.deviceChangeReason.min) {
    throw new Error(
      'অনুগ্রহ করে ডিভাইস পরিবর্তনের কারণ বিস্তারিত লিখুন (কমপক্ষে ৫ অক্ষর)।'
    );
  }
  if (newDeviceId.length < SCHEMA_LIMITS.deviceId.min) {
    throw new Error('Device ID missing. Please refresh the page and try again.');
  }

  const path = 'deviceChangeRequests';
  try {
    const docRef = await addDoc(collection(db, path), {
      tokenCode,
      requesterUid: params.requesterUid,
      requesterEmail,
      requesterName: requesterName.length >= 1 ? requesterName : 'Student',
      deviceType: params.deviceType,
      newDeviceId,
      newDeviceName: newDeviceName.length >= 1 ? newDeviceName : 'New Device',
      previousDeviceName,
      reason,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeToMyDeviceChangeRequests(
  requesterUid: string,
  onData: (requests: DeviceChangeRequestRecord[]) => void
): Unsubscribe {
  const path = 'deviceChangeRequests';
  const q = query(
    collection(db, path),
    where('requesterUid', '==', requesterUid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapDeviceChangeRequestDoc(d.id, d.data())
      );
      items.sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAdminDeviceChangeRequests(
  onData: (requests: DeviceChangeRequestRecord[]) => void
): Unsubscribe {
  const path = 'deviceChangeRequests';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => mapDeviceChangeRequestDoc(d.id, d.data()))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function approveDeviceChangeRequestAdmin(params: {
  request: DeviceChangeRequestRecord;
  adminNote?: string;
}): Promise<void> {
  const { request } = params;
  const tokenRef = doc(db, 'accessTokens', request.tokenCode);
  const reqRef = doc(db, 'deviceChangeRequests', request.id);
  const cleanNote = (
    params.adminNote?.trim() ||
    `Previous ${request.deviceType === 'mobile' ? 'Mobile' : 'Laptop/PC'} detached and switched to ${request.newDeviceName}.`
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    const batch = writeBatch(db);
    if (request.deviceType === 'mobile') {
      batch.update(tokenRef, {
        mobileDeviceId: request.newDeviceId,
        mobileDeviceName: request.newDeviceName,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(tokenRef, {
        desktopDeviceId: request.newDeviceId,
        desktopDeviceName: request.newDeviceName,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(reqRef, {
      status: 'approved',
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `deviceChangeRequests/${request.id} & accessTokens/${request.tokenCode}`
    );
  }
}

export async function rejectDeviceChangeRequestAdmin(params: {
  requestId: string;
  adminNote?: string;
}): Promise<void> {
  const path = `deviceChangeRequests/${params.requestId}`;
  const cleanNote = (
    params.adminNote?.trim() ||
    'Device change request declined. Please contact support on WhatsApp or Live Chat.'
  ).slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    await updateDoc(doc(db, 'deviceChangeRequests', params.requestId), {
      status: 'rejected',
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDeviceChangeRequestAdmin(
  requestId: string
): Promise<void> {
  const path = `deviceChangeRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'deviceChangeRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= DISCOUNT COUPON CODES =======================

function mapCouponDoc(id: string, data: Record<string, unknown>): CouponRecord {
  const rawType = String(data.discountType ?? 'fixed');
  const discountType: CouponDiscountType =
    rawType === 'percent' ? 'percent' : 'fixed';
  const rawScope = String(data.appliesTo ?? 'all');
  const appliesTo: CouponScope =
    rawScope === 'book' ||
    rawScope === 'course' ||
    rawScope === 'remote' ||
    rawScope === 'product' ||
    rawScope === 'bundle'
      ? rawScope
      : 'all';
  return {
    id,
    code: String(data.code ?? id),
    discountType,
    discountValue: Number(data.discountValue ?? 0),
    minOrderBdt: Number(data.minOrderBdt ?? 0),
    maxUses: Number(data.maxUses ?? 100),
    usedCount: Number(data.usedCount ?? 0),
    appliesTo,
    description: String(data.description ?? ''),
    isActive: Boolean(data.isActive ?? true),
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: data.createdAt as CouponRecord['createdAt'],
    updatedAt: data.updatedAt as CouponRecord['updatedAt'],
  };
}

export interface CouponValidationResult {
  valid: boolean;
  reason?: string;
  coupon?: CouponRecord;
  discountBdt?: number;
  finalPriceBdt?: number;
}

export async function validateCouponCode(params: {
  rawCode: string;
  category: Exclude<OrderCategory, 'wallet'>;
  basePriceBdt: number;
}): Promise<CouponValidationResult> {
  const code = normalizeCouponCode(params.rawCode);
  if (!SCHEMA_LIMITS.couponCodePattern.test(code)) {
    return {
      valid: false,
      reason: 'Coupon code must be 3–32 letters/numbers (A-Z, 0-9, _ or -).',
    };
  }
  const path = `coupons/${code}`;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) {
      return { valid: false, reason: 'Coupon code not found or inactive.' };
    }
    const coupon = mapCouponDoc(snap.id, snap.data());
    if (!coupon.isActive) {
      return { valid: false, reason: 'This coupon code is currently paused.' };
    }
    if (coupon.usedCount >= coupon.maxUses) {
      return {
        valid: false,
        reason: 'This coupon has reached its maximum usage limit.',
      };
    }
    if (coupon.appliesTo !== 'all' && coupon.appliesTo !== params.category) {
      return {
        valid: false,
        reason: `This coupon is valid only for "${coupon.appliesTo}" orders.`,
      };
    }
    if (params.basePriceBdt < coupon.minOrderBdt) {
      return {
        valid: false,
        reason: `Minimum order of ৳${coupon.minOrderBdt.toLocaleString()} required for this coupon.`,
      };
    }
    const discountBdt = computeCouponDiscount(params.basePriceBdt, coupon);
    if (discountBdt <= 0) {
      return { valid: false, reason: 'Coupon discount is zero for this item.' };
    }
    return {
      valid: true,
      coupon,
      discountBdt,
      finalPriceBdt: Math.max(1, params.basePriceBdt - discountBdt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToAdminCoupons(
  onData: (coupons: CouponRecord[]) => void
): Unsubscribe {
  const path = 'coupons';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapCouponDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveCouponAdmin(params: {
  rawCode: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderBdt: number;
  maxUses: number;
  appliesTo: CouponScope;
  description: string;
  isActive: boolean;
  adminUid: string;
}): Promise<string> {
  const code = normalizeCouponCode(params.rawCode);
  if (!SCHEMA_LIMITS.couponCodePattern.test(code)) {
    throw new Error(
      'Coupon code must be 3–32 characters using A-Z, 0-9, underscore (_) or hyphen (-).'
    );
  }
  const discountType: CouponDiscountType =
    params.discountType === 'percent' ? 'percent' : 'fixed';
  const discountValue = Math.max(
    1,
    Math.min(
      discountType === 'percent' ? 90 : 50000,
      Math.round(Number(params.discountValue) || 0)
    )
  );
  const minOrderBdt = Math.max(
    0,
    Math.min(100000, Math.round(Number(params.minOrderBdt) || 0))
  );
  const maxUses = Math.max(
    1,
    Math.min(100000, Math.floor(Number(params.maxUses) || 50))
  );
  const description = params.description
    .trim()
    .slice(0, SCHEMA_LIMITS.couponDescription.max);

  const path = `coupons/${code}`;
  try {
    const existingSnap = await getDoc(doc(db, 'coupons', code));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'coupons', code), {
        discountType,
        discountValue,
        minOrderBdt,
        maxUses,
        appliesTo: params.appliesTo,
        description,
        isActive: Boolean(params.isActive),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'coupons', code), {
        code,
        discountType,
        discountValue,
        minOrderBdt,
        maxUses,
        usedCount: 0,
        appliesTo: params.appliesTo,
        description,
        isActive: Boolean(params.isActive),
        createdByUid: params.adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleCouponStatusAdmin(
  code: string,
  nextActive: boolean
): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await updateDoc(doc(db, 'coupons', code), {
      isActive: nextActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCouponAdmin(code: string): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= STUDENT CERTIFICATES & PUBLIC VERIFY =======================

function mapCertificateDoc(
  id: string,
  data: Record<string, unknown>
): CertificateRecord {
  const rawType = String(data.programType ?? 'live_training');
  const programType: CertificateProgramType =
    rawType === 'video_course' || rawType === 'hardware_diploma'
      ? rawType
      : 'live_training';
  const status: CertificateStatus =
    data.status === 'revoked' ? 'revoked' : 'valid';
  return {
    id,
    certificateId: String(data.certificateId ?? id),
    studentUid: String(data.studentUid ?? ''),
    studentName: String(data.studentName ?? ''),
    programTitle: String(data.programTitle ?? ''),
    programType,
    batchOrRef: String(data.batchOrRef ?? ''),
    gradeOrRemarks: String(data.gradeOrRemarks ?? ''),
    issuedDateLabel: String(data.issuedDateLabel ?? ''),
    issuedByName: String(data.issuedByName ?? 'MD Al Amin Sarkar'),
    status,
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: data.createdAt as CertificateRecord['createdAt'],
    updatedAt: data.updatedAt as CertificateRecord['updatedAt'],
  };
}

export async function lookupCertificateById(
  rawCertId: string
): Promise<{ found: boolean; certificate?: CertificateRecord; reason?: string }> {
  const certId = rawCertId.trim().toUpperCase();
  if (
    certId.length < SCHEMA_LIMITS.certId.min ||
    certId.length > SCHEMA_LIMITS.certId.max ||
    !SCHEMA_LIMITS.certIdPattern.test(certId)
  ) {
    return {
      found: false,
      reason: 'Invalid Certificate ID format (e.g. CERT-XXXX-XXXX).',
    };
  }
  const path = `certificates/${certId}`;
  try {
    const snap = await getDoc(doc(db, 'certificates', certId));
    if (!snap.exists()) {
      return {
        found: false,
        reason: 'No verified Academy certificate matches this ID.',
      };
    }
    return {
      found: true,
      certificate: mapCertificateDoc(snap.id, snap.data()),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToMyCertificates(
  studentUid: string,
  onData: (certs: CertificateRecord[]) => void
): Unsubscribe {
  const path = 'certificates';
  const q = query(
    collection(db, path),
    where('studentUid', '==', studentUid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapCertificateDoc(d.id, d.data()));
      items.sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeToAdminCertificates(
  onData: (certs: CertificateRecord[]) => void
): Unsubscribe {
  const path = 'certificates';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapCertificateDoc(d.id, d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function issueCertificateAdmin(params: {
  certificateId?: string;
  studentUid?: string;
  studentName: string;
  programTitle: string;
  programType: CertificateProgramType;
  batchOrRef: string;
  gradeOrRemarks: string;
  issuedDateLabel: string;
  issuedByName?: string;
  adminUid: string;
}): Promise<string> {
  const certificateId = (
    params.certificateId?.trim().toUpperCase() || generateCertificateId()
  ).slice(0, SCHEMA_LIMITS.certId.max);
  if (!SCHEMA_LIMITS.certIdPattern.test(certificateId)) {
    throw new Error('Certificate ID must start with CERT- (e.g. CERT-XXXX-XXXX).');
  }
  const studentName = params.studentName
    .trim()
    .slice(0, SCHEMA_LIMITS.buyerName.max);
  const programTitle = params.programTitle
    .trim()
    .slice(0, SCHEMA_LIMITS.certProgramTitle.max);
  const batchOrRef = params.batchOrRef
    .trim()
    .slice(0, SCHEMA_LIMITS.certBatchOrRef.max);
  const gradeOrRemarks = params.gradeOrRemarks
    .trim()
    .slice(0, SCHEMA_LIMITS.certRemarks.max);
  const issuedDateLabel = params.issuedDateLabel
    .trim()
    .slice(0, SCHEMA_LIMITS.certDateLabel.max);
  const issuedByName = (params.issuedByName?.trim() || 'MD Al Amin Sarkar').slice(
    0,
    SCHEMA_LIMITS.buyerName.max
  );
  const studentUid = (params.studentUid ?? '').trim().slice(0, 128);

  if (studentName.length < SCHEMA_LIMITS.buyerName.min) {
    throw new Error('Student name must be at least 2 characters.');
  }
  if (programTitle.length < SCHEMA_LIMITS.certProgramTitle.min) {
    throw new Error('Program or course title must be at least 3 characters.');
  }
  if (issuedDateLabel.length < SCHEMA_LIMITS.certDateLabel.min) {
    throw new Error('Issue date label is required (e.g. 16 Dec 2025).');
  }

  const path = `certificates/${certificateId}`;
  try {
    await setDoc(doc(db, 'certificates', certificateId), {
      certificateId,
      studentUid,
      studentName,
      programTitle,
      programType: params.programType,
      batchOrRef,
      gradeOrRemarks,
      issuedDateLabel,
      issuedByName,
      status: 'valid',
      createdByUid: params.adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return certificateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleCertificateStatusAdmin(
  certificateId: string,
  nextStatus: CertificateStatus
): Promise<void> {
  const path = `certificates/${certificateId}`;
  try {
    await updateDoc(doc(db, 'certificates', certificateId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCertificateAdmin(certificateId: string): Promise<void> {
  const path = `certificates/${certificateId}`;
  try {
    await deleteDoc(doc(db, 'certificates', certificateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= DRIVERS, FLASH TOOLS & ISP PINOUTS =======================

function mapTechResourceDoc(
  id: string,
  data: Record<string, unknown>
): TechResourceRecord {
  const rawCat = String(data.category ?? 'driver');
  const category: TechResourceCategory =
    rawCat === 'flash_tool' || rawCat === 'pinout' || rawCat === 'firmware'
      ? rawCat
      : 'driver';
  const accessLevel: TechResourceAccessLevel =
    data.accessLevel === 'verified_user' ? 'verified_user' : 'free';
  return {
    id,
    title: String(data.title ?? ''),
    category,
    brandOrCpu: String(data.brandOrCpu ?? ''),
    versionLabel: String(data.versionLabel ?? ''),
    description: String(data.description ?? ''),
    downloadUrl: sanitizeHttpsUrl(String(data.downloadUrl ?? '')),
    accessLevel,
    isPublished: Boolean(data.isPublished ?? true),
    createdAt: data.createdAt as TechResourceRecord['createdAt'],
    updatedAt: data.updatedAt as TechResourceRecord['updatedAt'],
  };
}

export async function fetchPublishedTechResources(
  isVerifiedMember: boolean
): Promise<TechResourceRecord[]> {
  const path = 'techResources';
  try {
    const q = isVerifiedMember
      ? query(
          collection(db, path),
          where('isPublished', '==', true),
          limit(80)
        )
      : query(
          collection(db, path),
          where('isPublished', '==', true),
          where('accessLevel', '==', 'free'),
          limit(80)
        );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapTechResourceDoc(d.id, d.data()));
    list.sort((a, b) => {
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      return a.title.localeCompare(b.title);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllTechResourcesAdmin(): Promise<TechResourceRecord[]> {
  const path = 'techResources';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const list = snap.docs.map((d) => mapTechResourceDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTechResourceAdmin(params: {
  id?: string;
  title: string;
  category: TechResourceCategory;
  brandOrCpu: string;
  versionLabel: string;
  description: string;
  downloadUrl: string;
  accessLevel: TechResourceAccessLevel;
  isPublished: boolean;
}): Promise<string> {
  const resourceId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `res-${params.category}-${Date.now().toString(36)}`;
  const title = params.title.trim().slice(0, SCHEMA_LIMITS.techTitle.max);
  const brandOrCpu = params.brandOrCpu
    .trim()
    .slice(0, SCHEMA_LIMITS.techBrandOrCpu.max);
  const versionLabel = params.versionLabel
    .trim()
    .slice(0, SCHEMA_LIMITS.techVersionLabel.max);
  const description = params.description
    .trim()
    .slice(0, SCHEMA_LIMITS.techDescription.max);
  const downloadUrl = params.downloadUrl
    .trim()
    .slice(0, SCHEMA_LIMITS.techDownloadUrl.max);

  if (title.length < SCHEMA_LIMITS.techTitle.min) {
    throw new Error('Resource title must be at least 3 characters.');
  }
  if (brandOrCpu.length < SCHEMA_LIMITS.techBrandOrCpu.min) {
    throw new Error('Brand or CPU / Chipset label is required.');
  }
  if (description.length < SCHEMA_LIMITS.techDescription.min) {
    throw new Error('Resource description must be at least 3 characters.');
  }
  if (!downloadUrl.startsWith('https://')) {
    throw new Error('Download / Pinout URL must start with https://');
  }

  const path = `techResources/${resourceId}`;
  try {
    const existingSnap = await getDoc(doc(db, 'techResources', resourceId));
    if (existingSnap.exists()) {
      await updateDoc(doc(db, 'techResources', resourceId), {
        title,
        category: params.category,
        brandOrCpu,
        versionLabel,
        description,
        downloadUrl,
        accessLevel: params.accessLevel,
        isPublished: Boolean(params.isPublished),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'techResources', resourceId), {
        title,
        category: params.category,
        brandOrCpu,
        versionLabel,
        description,
        downloadUrl,
        accessLevel: params.accessLevel,
        isPublished: Boolean(params.isPublished),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return resourceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTechResourceAdmin(resourceId: string): Promise<void> {
  const path = `techResources/${resourceId}`;
  try {
    await deleteDoc(doc(db, 'techResources', resourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterTechResourcesAdmin(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const res of STARTER_TECH_RESOURCES) {
      batch.set(doc(db, 'techResources', res.id), {
        title: res.title,
        category: res.category,
        brandOrCpu: res.brandOrCpu,
        versionLabel: res.versionLabel,
        description: res.description,
        downloadUrl: res.downloadUrl,
        accessLevel: res.accessLevel,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      'techResources (starter pack)'
    );
  }
}

function cleanCmsImageUrl(raw: string, label: string): string {
  const trimmed = (raw ?? '').trim().slice(0, SITE_CONTENT_LIMITS.imageUrl);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    /^data:image\/(jpeg|jpg|png|webp);base64,/.test(trimmed)
  ) {
    return trimmed;
  }
  throw new Error(
    `${label} must be an https:// URL or an uploaded JPEG/PNG/WebP image.`
  );
}

export function subscribeToSiteContent(
  onData: (content: SiteContent) => void
): Unsubscribe {
  let coreState: Partial<SiteContent> = {};
  let showcaseState: Partial<SiteContent> = {};

  const emitMerged = () => {
    onData({
      ...DEFAULT_SITE_CONTENT,
      ...coreState,
      ...showcaseState,
    });
  };

  const unsubCore = onSnapshot(
    doc(db, 'siteContent', 'core'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        coreState = {
          brandShortName: String(d.brandShortName ?? DEFAULT_SITE_CONTENT.brandShortName),
          brandFullName: String(d.brandFullName ?? DEFAULT_SITE_CONTENT.brandFullName),
          founderName: String(d.founderName ?? DEFAULT_SITE_CONTENT.founderName),
          founderTitleBadge: String(d.founderTitleBadge ?? DEFAULT_SITE_CONTENT.founderTitleBadge),
          founderCredentials: String(d.founderCredentials ?? DEFAULT_SITE_CONTENT.founderCredentials),
          founderPortraitUrl: String(d.founderPortraitUrl ?? ''),
          labBannerUrl: String(d.labBannerUrl ?? ''),
          labBannerCaption: String(d.labBannerCaption ?? DEFAULT_SITE_CONTENT.labBannerCaption),
          founderEyebrow: String(d.founderEyebrow ?? DEFAULT_SITE_CONTENT.founderEyebrow),
          founderHeading: String(d.founderHeading ?? DEFAULT_SITE_CONTENT.founderHeading),
          founderBio: String(d.founderBio ?? DEFAULT_SITE_CONTENT.founderBio),
          founderCallPrompt: String(d.founderCallPrompt ?? DEFAULT_SITE_CONTENT.founderCallPrompt),
          highlight1: String(d.highlight1 ?? DEFAULT_SITE_CONTENT.highlight1),
          highlight2: String(d.highlight2 ?? DEFAULT_SITE_CONTENT.highlight2),
          highlight3: String(d.highlight3 ?? DEFAULT_SITE_CONTENT.highlight3),
          highlight4: String(d.highlight4 ?? DEFAULT_SITE_CONTENT.highlight4),
          heroEyebrowHardware: String(d.heroEyebrowHardware ?? DEFAULT_SITE_CONTENT.heroEyebrowHardware),
          heroEyebrowSoftware: String(d.heroEyebrowSoftware ?? DEFAULT_SITE_CONTENT.heroEyebrowSoftware),
          heroAuthorTagline: String(d.heroAuthorTagline ?? DEFAULT_SITE_CONTENT.heroAuthorTagline),
          legalNoticeHeading: String(d.legalNoticeHeading ?? DEFAULT_SITE_CONTENT.legalNoticeHeading),
          legalNoticeSummary: String(d.legalNoticeSummary ?? DEFAULT_SITE_CONTENT.legalNoticeSummary),
          footerTitle: String(d.footerTitle ?? DEFAULT_SITE_CONTENT.footerTitle),
          footerTagline: String(d.footerTagline ?? DEFAULT_SITE_CONTENT.footerTagline),
          footerCopyrightLine: String(d.footerCopyrightLine ?? DEFAULT_SITE_CONTENT.footerCopyrightLine),
        };
      } else {
        coreState = {};
      }
      emitMerged();
    },
    (error) => {
      console.warn('siteContent/core read fallback:', error);
      coreState = {};
      emitMerged();
    }
  );

  const unsubShowcase = onSnapshot(
    doc(db, 'siteContent', 'showcase'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        showcaseState = {
          shopSectionEyebrow: String(d.shopSectionEyebrow ?? DEFAULT_SITE_CONTENT.shopSectionEyebrow),
          shopSectionHeading: String(d.shopSectionHeading ?? DEFAULT_SITE_CONTENT.shopSectionHeading),
          shopSectionSubtitle: String(d.shopSectionSubtitle ?? DEFAULT_SITE_CONTENT.shopSectionSubtitle),
          shopSoftwareBadge: String(d.shopSoftwareBadge ?? DEFAULT_SITE_CONTENT.shopSoftwareBadge),
          shopSoftwareTitle: String(d.shopSoftwareTitle ?? DEFAULT_SITE_CONTENT.shopSoftwareTitle),
          shopSoftwareDesc: String(d.shopSoftwareDesc ?? DEFAULT_SITE_CONTENT.shopSoftwareDesc),
          shopSoftwareImageUrl: String(d.shopSoftwareImageUrl ?? ''),
          shopHardwareBadge: String(d.shopHardwareBadge ?? DEFAULT_SITE_CONTENT.shopHardwareBadge),
          shopHardwareTitle: String(d.shopHardwareTitle ?? DEFAULT_SITE_CONTENT.shopHardwareTitle),
          shopHardwareDesc: String(d.shopHardwareDesc ?? DEFAULT_SITE_CONTENT.shopHardwareDesc),
          shopHardwareImageUrl: String(d.shopHardwareImageUrl ?? ''),
          trainingEyebrow: String(d.trainingEyebrow ?? DEFAULT_SITE_CONTENT.trainingEyebrow),
          trainingHeading: String(d.trainingHeading ?? DEFAULT_SITE_CONTENT.trainingHeading),
          trainingSubtitle: String(d.trainingSubtitle ?? DEFAULT_SITE_CONTENT.trainingSubtitle),
          trainingBannerUrl: String(d.trainingBannerUrl ?? ''),
          trainingImageCaption: String(d.trainingImageCaption ?? DEFAULT_SITE_CONTENT.trainingImageCaption),
          trainingShopAddressNote: String(d.trainingShopAddressNote ?? DEFAULT_SITE_CONTENT.trainingShopAddressNote),
        };
      } else {
        showcaseState = {};
      }
      emitMerged();
    },
    (error) => {
      console.warn('siteContent/showcase read fallback:', error);
      showcaseState = {};
      emitMerged();
    }
  );

  return () => {
    unsubCore();
    unsubShowcase();
  };
}

export async function saveSiteContent(
  input: Omit<SiteContent, 'updatedAt'>
): Promise<Omit<SiteContent, 'updatedAt'>> {
  const s = (v: string | undefined, max: number, fb: string) => {
    const t = (v ?? '').trim().slice(0, max);
    return t || fb.slice(0, max);
  };
  const sOpt = (v: string | undefined, max: number) =>
    (v ?? '').trim().slice(0, max);

  const clean: Omit<SiteContent, 'updatedAt'> = {
    brandShortName: s(input.brandShortName, SITE_CONTENT_LIMITS.brandShortName, DEFAULT_SITE_CONTENT.brandShortName),
    brandFullName: s(input.brandFullName, SITE_CONTENT_LIMITS.brandFullName, DEFAULT_SITE_CONTENT.brandFullName),
    founderName: s(input.founderName, SITE_CONTENT_LIMITS.founderName, DEFAULT_SITE_CONTENT.founderName),
    founderTitleBadge: s(input.founderTitleBadge, SITE_CONTENT_LIMITS.founderTitleBadge, DEFAULT_SITE_CONTENT.founderTitleBadge),
    founderCredentials: s(input.founderCredentials, SITE_CONTENT_LIMITS.founderCredentials, DEFAULT_SITE_CONTENT.founderCredentials),
    founderPortraitUrl: cleanCmsImageUrl(input.founderPortraitUrl, 'Founder Portrait Image'),
    labBannerUrl: cleanCmsImageUrl(input.labBannerUrl, 'Academy Lab Banner Image'),
    labBannerCaption: sOpt(input.labBannerCaption, SITE_CONTENT_LIMITS.labBannerCaption),
    founderEyebrow: s(input.founderEyebrow, SITE_CONTENT_LIMITS.founderEyebrow, DEFAULT_SITE_CONTENT.founderEyebrow),
    founderHeading: s(input.founderHeading, SITE_CONTENT_LIMITS.founderHeading, DEFAULT_SITE_CONTENT.founderHeading),
    founderBio: s(input.founderBio, SITE_CONTENT_LIMITS.founderBio, DEFAULT_SITE_CONTENT.founderBio),
    founderCallPrompt: s(input.founderCallPrompt, SITE_CONTENT_LIMITS.founderCallPrompt, DEFAULT_SITE_CONTENT.founderCallPrompt),
    highlight1: sOpt(input.highlight1, SITE_CONTENT_LIMITS.highlight),
    highlight2: sOpt(input.highlight2, SITE_CONTENT_LIMITS.highlight),
    highlight3: sOpt(input.highlight3, SITE_CONTENT_LIMITS.highlight),
    highlight4: sOpt(input.highlight4, SITE_CONTENT_LIMITS.highlight),
    heroEyebrowHardware: s(input.heroEyebrowHardware, SITE_CONTENT_LIMITS.heroEyebrow, DEFAULT_SITE_CONTENT.heroEyebrowHardware),
    heroEyebrowSoftware: s(input.heroEyebrowSoftware, SITE_CONTENT_LIMITS.heroEyebrow, DEFAULT_SITE_CONTENT.heroEyebrowSoftware),
    heroAuthorTagline: s(input.heroAuthorTagline, SITE_CONTENT_LIMITS.heroAuthorTagline, DEFAULT_SITE_CONTENT.heroAuthorTagline),
    legalNoticeHeading: s(input.legalNoticeHeading, SITE_CONTENT_LIMITS.legalNoticeHeading, DEFAULT_SITE_CONTENT.legalNoticeHeading),
    legalNoticeSummary: s(input.legalNoticeSummary, SITE_CONTENT_LIMITS.legalNoticeSummary, DEFAULT_SITE_CONTENT.legalNoticeSummary),
    footerTitle: s(input.footerTitle, SITE_CONTENT_LIMITS.footerTitle, DEFAULT_SITE_CONTENT.footerTitle),
    footerTagline: s(input.footerTagline, SITE_CONTENT_LIMITS.footerTagline, DEFAULT_SITE_CONTENT.footerTagline),
    footerCopyrightLine: s(input.footerCopyrightLine, SITE_CONTENT_LIMITS.footerCopyrightLine, DEFAULT_SITE_CONTENT.footerCopyrightLine),
    shopSectionEyebrow: s(input.shopSectionEyebrow, SITE_CONTENT_LIMITS.shopSectionEyebrow, DEFAULT_SITE_CONTENT.shopSectionEyebrow),
    shopSectionHeading: s(input.shopSectionHeading, SITE_CONTENT_LIMITS.shopSectionHeading, DEFAULT_SITE_CONTENT.shopSectionHeading),
    shopSectionSubtitle: s(input.shopSectionSubtitle, SITE_CONTENT_LIMITS.shopSectionSubtitle, DEFAULT_SITE_CONTENT.shopSectionSubtitle),
    shopSoftwareBadge: s(input.shopSoftwareBadge, SITE_CONTENT_LIMITS.shopCardBadge, DEFAULT_SITE_CONTENT.shopSoftwareBadge),
    shopSoftwareTitle: s(input.shopSoftwareTitle, SITE_CONTENT_LIMITS.shopCardTitle, DEFAULT_SITE_CONTENT.shopSoftwareTitle),
    shopSoftwareDesc: s(input.shopSoftwareDesc, SITE_CONTENT_LIMITS.shopCardDesc, DEFAULT_SITE_CONTENT.shopSoftwareDesc),
    shopSoftwareImageUrl: cleanCmsImageUrl(input.shopSoftwareImageUrl, 'Software Showcase Image'),
    shopHardwareBadge: s(input.shopHardwareBadge, SITE_CONTENT_LIMITS.shopCardBadge, DEFAULT_SITE_CONTENT.shopHardwareBadge),
    shopHardwareTitle: s(input.shopHardwareTitle, SITE_CONTENT_LIMITS.shopCardTitle, DEFAULT_SITE_CONTENT.shopHardwareTitle),
    shopHardwareDesc: s(input.shopHardwareDesc, SITE_CONTENT_LIMITS.shopCardDesc, DEFAULT_SITE_CONTENT.shopHardwareDesc),
    shopHardwareImageUrl: cleanCmsImageUrl(input.shopHardwareImageUrl, 'Hardware Showcase Image'),
    trainingEyebrow: s(input.trainingEyebrow, SITE_CONTENT_LIMITS.trainingEyebrow, DEFAULT_SITE_CONTENT.trainingEyebrow),
    trainingHeading: s(input.trainingHeading, SITE_CONTENT_LIMITS.trainingHeading, DEFAULT_SITE_CONTENT.trainingHeading),
    trainingSubtitle: s(input.trainingSubtitle, SITE_CONTENT_LIMITS.trainingSubtitle, DEFAULT_SITE_CONTENT.trainingSubtitle),
    trainingBannerUrl: cleanCmsImageUrl(input.trainingBannerUrl, 'Training Lab Image'),
    trainingImageCaption: sOpt(input.trainingImageCaption, SITE_CONTENT_LIMITS.trainingImageCaption),
    trainingShopAddressNote: sOpt(input.trainingShopAddressNote, SITE_CONTENT_LIMITS.trainingShopAddressNote),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'siteContent', 'core'), {
      brandShortName: clean.brandShortName,
      brandFullName: clean.brandFullName,
      founderName: clean.founderName,
      founderTitleBadge: clean.founderTitleBadge,
      founderCredentials: clean.founderCredentials,
      founderPortraitUrl: clean.founderPortraitUrl,
      labBannerUrl: clean.labBannerUrl,
      labBannerCaption: clean.labBannerCaption,
      founderEyebrow: clean.founderEyebrow,
      founderHeading: clean.founderHeading,
      founderBio: clean.founderBio,
      founderCallPrompt: clean.founderCallPrompt,
      highlight1: clean.highlight1,
      highlight2: clean.highlight2,
      highlight3: clean.highlight3,
      highlight4: clean.highlight4,
      heroEyebrowHardware: clean.heroEyebrowHardware,
      heroEyebrowSoftware: clean.heroEyebrowSoftware,
      heroAuthorTagline: clean.heroAuthorTagline,
      legalNoticeHeading: clean.legalNoticeHeading,
      legalNoticeSummary: clean.legalNoticeSummary,
      footerTitle: clean.footerTitle,
      footerTagline: clean.footerTagline,
      footerCopyrightLine: clean.footerCopyrightLine,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'siteContent', 'showcase'), {
      shopSectionEyebrow: clean.shopSectionEyebrow,
      shopSectionHeading: clean.shopSectionHeading,
      shopSectionSubtitle: clean.shopSectionSubtitle,
      shopSoftwareBadge: clean.shopSoftwareBadge,
      shopSoftwareTitle: clean.shopSoftwareTitle,
      shopSoftwareDesc: clean.shopSoftwareDesc,
      shopSoftwareImageUrl: clean.shopSoftwareImageUrl,
      shopHardwareBadge: clean.shopHardwareBadge,
      shopHardwareTitle: clean.shopHardwareTitle,
      shopHardwareDesc: clean.shopHardwareDesc,
      shopHardwareImageUrl: clean.shopHardwareImageUrl,
      trainingEyebrow: clean.trainingEyebrow,
      trainingHeading: clean.trainingHeading,
      trainingSubtitle: clean.trainingSubtitle,
      trainingBannerUrl: clean.trainingBannerUrl,
      trainingImageCaption: clean.trainingImageCaption,
      trainingShopAddressNote: clean.trainingShopAddressNote,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteContent (core + showcase)');
  }
}

export function normalizeSiteInspiration(
  raw?: Record<string, unknown> | null
): Omit<SiteInspirationConfig, 'updatedAt'> {
  if (!raw) return { ...DEFAULT_SITE_INSPIRATION, items: [...DEFAULT_SITE_INSPIRATION.items] };
  const rawItems = Array.isArray(raw.items) ? raw.items : null;
  const items: InspirationItem[] = rawItems
    ? rawItems
        .slice(0, INSPIRATION_LIMITS.maxItems)
        .map((entry) => {
          const rec = (entry ?? {}) as Record<string, unknown>;
          return {
            title: String(rec.title ?? '').trim().slice(0, INSPIRATION_LIMITS.itemTitle),
            text: String(rec.text ?? '').trim().slice(0, INSPIRATION_LIMITS.itemText),
            source: String(rec.source ?? '').trim().slice(0, INSPIRATION_LIMITS.itemSource),
          };
        })
        .filter((it) => it.text.length > 0)
    : [...DEFAULT_SITE_INSPIRATION.items];

  const revNum = Math.floor(Number(raw.revision ?? DEFAULT_SITE_INSPIRATION.revision));
  const revision = Number.isFinite(revNum) && revNum >= 1 && revNum <= 100000 ? revNum : 1;

  return {
    enabled: Boolean(raw.enabled ?? DEFAULT_SITE_INSPIRATION.enabled),
    revision,
    eyebrow: String(raw.eyebrow ?? DEFAULT_SITE_INSPIRATION.eyebrow).slice(0, INSPIRATION_LIMITS.eyebrow),
    heading: String(raw.heading ?? DEFAULT_SITE_INSPIRATION.heading).slice(0, INSPIRATION_LIMITS.heading) || DEFAULT_SITE_INSPIRATION.heading,
    subtitle: String(raw.subtitle ?? DEFAULT_SITE_INSPIRATION.subtitle).slice(0, INSPIRATION_LIMITS.subtitle),
    closingQuote: String(raw.closingQuote ?? DEFAULT_SITE_INSPIRATION.closingQuote).slice(0, INSPIRATION_LIMITS.closingQuote),
    skipLabel: String(raw.skipLabel ?? DEFAULT_SITE_INSPIRATION.skipLabel).slice(0, INSPIRATION_LIMITS.skipLabel) || DEFAULT_SITE_INSPIRATION.skipLabel,
    closeLabel: String(raw.closeLabel ?? DEFAULT_SITE_INSPIRATION.closeLabel).slice(0, INSPIRATION_LIMITS.closeLabel) || DEFAULT_SITE_INSPIRATION.closeLabel,
    items,
  };
}

export function subscribeToSiteInspiration(
  onData: (config: Omit<SiteInspirationConfig, 'updatedAt'>, loaded: boolean) => void
): () => void {
  return onSnapshot(
    doc(db, 'siteContent', 'inspiration'),
    (snap) => {
      if (snap.exists()) {
        onData(normalizeSiteInspiration(snap.data() as Record<string, unknown>), true);
      } else {
        onData(normalizeSiteInspiration(null), true);
      }
    },
    (error) => {
      console.warn('siteContent/inspiration read fallback:', error);
      onData(normalizeSiteInspiration(null), true);
    }
  );
}

export async function saveSiteInspiration(
  input: Omit<SiteInspirationConfig, 'updatedAt'>
): Promise<Omit<SiteInspirationConfig, 'updatedAt'>> {
  const s = (v: string | undefined, max: number, fb: string) => {
    const t = (v ?? '').trim().slice(0, max);
    return t || fb.slice(0, max);
  };
  const sOpt = (v: string | undefined, max: number) => (v ?? '').trim().slice(0, max);

  const cleanItems: InspirationItem[] = (input.items ?? [])
    .map((it) => ({
      title: sOpt(it.title, INSPIRATION_LIMITS.itemTitle),
      text: sOpt(it.text, INSPIRATION_LIMITS.itemText),
      source: sOpt(it.source, INSPIRATION_LIMITS.itemSource),
    }))
    .filter((it) => it.text.length > 0)
    .slice(0, INSPIRATION_LIMITS.maxItems);

  const rawRev = Math.floor(Number(input.revision ?? 1));
  const cleanRev = Number.isFinite(rawRev) && rawRev >= 1 && rawRev <= 100000 ? rawRev : 1;

  const clean: Omit<SiteInspirationConfig, 'updatedAt'> = {
    enabled: Boolean(input.enabled),
    revision: cleanRev,
    eyebrow: sOpt(input.eyebrow, INSPIRATION_LIMITS.eyebrow),
    heading: s(input.heading, INSPIRATION_LIMITS.heading, DEFAULT_SITE_INSPIRATION.heading),
    subtitle: sOpt(input.subtitle, INSPIRATION_LIMITS.subtitle),
    closingQuote: sOpt(input.closingQuote, INSPIRATION_LIMITS.closingQuote),
    skipLabel: s(input.skipLabel, INSPIRATION_LIMITS.skipLabel, DEFAULT_SITE_INSPIRATION.skipLabel),
    closeLabel: s(input.closeLabel, INSPIRATION_LIMITS.closeLabel, DEFAULT_SITE_INSPIRATION.closeLabel),
    items: cleanItems,
  };

  try {
    await setDoc(doc(db, 'siteContent', 'inspiration'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteContent/inspiration');
  }
}

const VALID_REMINDER_AUDIENCES: ReminderAudience[] = ['all', 'buyers', 'visitors'];
const VALID_REMINDER_TARGETS: ReminderTargetView[] = [
  'storefront',
  'reader',
  'courses',
  'account',
  'shop',
  'training',
];
const REMINDER_TIME_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const REMINDER_ID_RE = /^[a-zA-Z0-9_-]{1,32}$/;

export function normalizeSiteReminders(
  raw?: Record<string, unknown> | null
): Omit<SiteRemindersConfig, 'updatedAt'> {
  if (!raw) {
    return {
      ...DEFAULT_SITE_REMINDERS,
      slots: DEFAULT_SITE_REMINDERS.slots.map((slot) => ({ ...slot })),
    };
  }
  const rawSlots = Array.isArray(raw.slots) ? raw.slots : null;
  const slots: ReminderSlot[] = rawSlots
    ? rawSlots
        .slice(0, REMINDER_LIMITS.maxSlots)
        .map((entry, idx) => {
          const rec = (entry ?? {}) as Record<string, unknown>;
          const rawId = String(rec.id ?? `slot-${idx + 1}`).trim();
          const id = REMINDER_ID_RE.test(rawId) ? rawId : `slot-${idx + 1}`;
          const rawTime = String(rec.time ?? '09:30').trim();
          const time = REMINDER_TIME_RE.test(rawTime) ? rawTime : '09:30';
          const rawAud = String(rec.audience ?? 'all') as ReminderAudience;
          const audience = VALID_REMINDER_AUDIENCES.includes(rawAud) ? rawAud : 'all';
          const rawTarget = String(rec.targetView ?? 'storefront') as ReminderTargetView;
          const targetView = VALID_REMINDER_TARGETS.includes(rawTarget)
            ? rawTarget
            : 'storefront';
          return {
            id,
            enabled: Boolean(rec.enabled ?? true),
            time,
            audience,
            targetView,
            title: String(rec.title ?? '').trim().slice(0, REMINDER_LIMITS.title),
            body: String(rec.body ?? '').trim().slice(0, REMINDER_LIMITS.body),
          };
        })
        .filter((slot) => slot.title.length > 0 && slot.body.length > 0)
    : DEFAULT_SITE_REMINDERS.slots.map((slot) => ({ ...slot }));

  const rawCatchUp = Math.round(
    Number(raw.catchUpMinutes ?? DEFAULT_SITE_REMINDERS.catchUpMinutes)
  );
  const catchUpMinutes =
    Number.isFinite(rawCatchUp) && rawCatchUp >= 0 && rawCatchUp <= REMINDER_LIMITS.catchUpMax
      ? rawCatchUp
      : DEFAULT_SITE_REMINDERS.catchUpMinutes;

  return {
    enabled: Boolean(raw.enabled ?? DEFAULT_SITE_REMINDERS.enabled),
    catchUpMinutes,
    slots,
  };
}

export function subscribeToSiteReminders(
  onData: (config: Omit<SiteRemindersConfig, 'updatedAt'>, loaded: boolean) => void
): () => void {
  return onSnapshot(
    doc(db, 'siteContent', 'reminders'),
    (snap) => {
      if (snap.exists()) {
        onData(normalizeSiteReminders(snap.data() as Record<string, unknown>), true);
      } else {
        onData(normalizeSiteReminders(null), true);
      }
    },
    (error) => {
      console.warn('siteContent/reminders read fallback:', error);
      onData(normalizeSiteReminders(null), true);
    }
  );
}

export async function saveSiteReminders(
  input: Omit<SiteRemindersConfig, 'updatedAt'>
): Promise<Omit<SiteRemindersConfig, 'updatedAt'>> {
  const seenIds = new Set<string>();
  const cleanSlots: ReminderSlot[] = (input.slots ?? [])
    .slice(0, REMINDER_LIMITS.maxSlots)
    .map((slot, idx) => {
      let id = (slot.id ?? '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
      if (!id || !REMINDER_ID_RE.test(id) || seenIds.has(id)) {
        id = `slot-${idx + 1}-${Date.now().toString(36).slice(-4)}`;
      }
      seenIds.add(id);
      const rawTime = (slot.time ?? '09:30').trim();
      const time = REMINDER_TIME_RE.test(rawTime) ? rawTime : '09:30';
      const audience = VALID_REMINDER_AUDIENCES.includes(slot.audience)
        ? slot.audience
        : 'all';
      const targetView = VALID_REMINDER_TARGETS.includes(slot.targetView)
        ? slot.targetView
        : 'storefront';
      return {
        id,
        enabled: Boolean(slot.enabled),
        time,
        audience,
        targetView,
        title: (slot.title ?? '').trim().slice(0, REMINDER_LIMITS.title),
        body: (slot.body ?? '').trim().slice(0, REMINDER_LIMITS.body),
      };
    })
    .filter((slot) => slot.title.length > 0 && slot.body.length > 0);

  const rawCatchUp = Math.round(Number(input.catchUpMinutes ?? 0));
  const catchUpMinutes = Number.isFinite(rawCatchUp)
    ? Math.max(0, Math.min(REMINDER_LIMITS.catchUpMax, rawCatchUp))
    : DEFAULT_SITE_REMINDERS.catchUpMinutes;

  const clean: Omit<SiteRemindersConfig, 'updatedAt'> = {
    enabled: Boolean(input.enabled),
    catchUpMinutes,
    slots: cleanSlots,
  };

  try {
    await setDoc(doc(db, 'siteContent', 'reminders'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteContent/reminders');
  }
}

// ======================= COURSE PROGRESS & MCQ QUIZ (#1) =======================

function mapCourseQuizDoc(
  courseId: string,
  data: Record<string, unknown>
): CourseQuizRecord {
  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  const questions: CourseQuizQuestion[] = rawQuestions
    .slice(0, SCHEMA_LIMITS.quizQuestionsMax)
    .map((q, idx) => {
      const rec = (q ?? {}) as Record<string, unknown>;
      const rawOpts = Array.isArray(rec.options) ? rec.options : [];
      const options: [string, string, string, string] = [
        String(rawOpts[0] ?? 'Option A').slice(0, SCHEMA_LIMITS.quizOptionText.max),
        String(rawOpts[1] ?? 'Option B').slice(0, SCHEMA_LIMITS.quizOptionText.max),
        String(rawOpts[2] ?? 'Option C').slice(0, SCHEMA_LIMITS.quizOptionText.max),
        String(rawOpts[3] ?? 'Option D').slice(0, SCHEMA_LIMITS.quizOptionText.max),
      ];
      const rawIdx = Math.floor(Number(rec.correctIndex ?? 0));
      const correctIndex = rawIdx >= 0 && rawIdx <= 3 ? rawIdx : 0;
      return {
        id: String(rec.id ?? `q-${idx + 1}`).slice(0, 64),
        question: String(rec.question ?? '').slice(0, SCHEMA_LIMITS.quizQuestionText.max),
        options,
        correctIndex,
      };
    })
    .filter((q) => q.question.trim().length > 0);

  return {
    courseId: String(data.courseId ?? courseId),
    isEnabled: Boolean(data.isEnabled ?? false),
    passPercent: Math.max(
      SCHEMA_LIMITS.quizPassPercent.min,
      Math.min(
        SCHEMA_LIMITS.quizPassPercent.max,
        Math.round(Number(data.passPercent ?? 70))
      )
    ),
    questions,
    updatedAt: data.updatedAt as CourseQuizRecord['updatedAt'],
  };
}

function mapCourseProgressDoc(
  id: string,
  data: Record<string, unknown>
): CourseProgressRecord {
  return {
    id,
    buyerUid: String(data.buyerUid ?? ''),
    courseId: String(data.courseId ?? ''),
    completedLessonIds: Array.isArray(data.completedLessonIds)
      ? data.completedLessonIds.map((v) => String(v)).slice(0, SCHEMA_LIMITS.progressLessonsMax)
      : [],
    quizPassed: Boolean(data.quizPassed ?? false),
    quizScorePercent: Number(data.quizScorePercent ?? 0),
    quizAttempts: Number(data.quizAttempts ?? 0),
    certificateId: String(data.certificateId ?? ''),
    updatedAt: data.updatedAt as CourseProgressRecord['updatedAt'],
  };
}

export async function fetchCourseQuiz(
  courseId: string
): Promise<CourseQuizRecord | null> {
  if (!courseId || !SCHEMA_LIMITS.idPattern.test(courseId)) return null;
  const path = `courseQuizzes/${courseId}`;
  try {
    const snap = await getDoc(doc(db, 'courseQuizzes', courseId));
    if (!snap.exists()) return null;
    return mapCourseQuizDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCourseQuizAdmin(params: {
  courseId: string;
  isEnabled: boolean;
  passPercent: number;
  questions: CourseQuizQuestion[];
}): Promise<void> {
  const path = `courseQuizzes/${params.courseId}`;
  const passPercent = Math.max(
    SCHEMA_LIMITS.quizPassPercent.min,
    Math.min(SCHEMA_LIMITS.quizPassPercent.max, Math.round(Number(params.passPercent) || 70))
  );
  const questions = params.questions
    .slice(0, SCHEMA_LIMITS.quizQuestionsMax)
    .map((q, idx) => ({
      id: (q.id || `q-${idx + 1}`).trim().slice(0, 40),
      question: q.question.trim().slice(0, SCHEMA_LIMITS.quizQuestionText.max),
      options: [
        (q.options[0] ?? '').trim().slice(0, SCHEMA_LIMITS.quizOptionText.max) || 'Option A',
        (q.options[1] ?? '').trim().slice(0, SCHEMA_LIMITS.quizOptionText.max) || 'Option B',
        (q.options[2] ?? '').trim().slice(0, SCHEMA_LIMITS.quizOptionText.max) || 'Option C',
        (q.options[3] ?? '').trim().slice(0, SCHEMA_LIMITS.quizOptionText.max) || 'Option D',
      ] as [string, string, string, string],
      correctIndex: Math.max(0, Math.min(3, Math.floor(Number(q.correctIndex) || 0))),
    }))
    .filter((q) => q.question.length >= SCHEMA_LIMITS.quizQuestionText.min);

  try {
    await setDoc(doc(db, 'courseQuizzes', params.courseId), {
      courseId: params.courseId,
      isEnabled: Boolean(params.isEnabled),
      passPercent,
      questions,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyCourseProgress(
  buyerUid: string,
  courseId: string
): Promise<CourseProgressRecord | null> {
  if (!buyerUid || !courseId) return null;
  const progressId = `${buyerUid}_${courseId}`;
  const path = `courseProgress/${progressId}`;
  try {
    const snap = await getDoc(doc(db, 'courseProgress', progressId));
    if (!snap.exists()) return null;
    return mapCourseProgressDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllMyCourseProgress(
  buyerUid: string
): Promise<Record<string, CourseProgressRecord>> {
  if (!buyerUid) return {};
  const path = 'courseProgress';
  try {
    const q = query(
      collection(db, path),
      where('buyerUid', '==', buyerUid),
      limit(60)
    );
    const snap = await getDocs(q);
    const map: Record<string, CourseProgressRecord> = {};
    snap.docs.forEach((d) => {
      const rec = mapCourseProgressDoc(d.id, d.data());
      if (rec.courseId) map[rec.courseId] = rec;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleLessonProgress(params: {
  buyerUid: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
}): Promise<CourseProgressRecord> {
  const progressId = `${params.buyerUid}_${params.courseId}`;
  const path = `courseProgress/${progressId}`;
  try {
    const ref = doc(db, 'courseProgress', progressId);
    const snap = await getDoc(ref);
    const existingData = snap.exists()
      ? mapCourseProgressDoc(snap.id, snap.data())
      : null;

    const currentSet = new Set(existingData?.completedLessonIds ?? []);
    if (params.completed) {
      currentSet.add(params.lessonId);
    } else {
      currentSet.delete(params.lessonId);
    }
    const nextLessons = Array.from(currentSet).slice(
      0,
      SCHEMA_LIMITS.progressLessonsMax
    );

    const payload = {
      buyerUid: params.buyerUid,
      courseId: params.courseId,
      completedLessonIds: nextLessons,
      quizPassed: existingData?.quizPassed ?? false,
      quizScorePercent: existingData?.quizScorePercent ?? 0,
      quizAttempts: existingData?.quizAttempts ?? 0,
      certificateId: existingData?.certificateId ?? '',
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }

    return {
      id: progressId,
      buyerUid: params.buyerUid,
      courseId: params.courseId,
      completedLessonIds: nextLessons,
      quizPassed: payload.quizPassed,
      quizScorePercent: payload.quizScorePercent,
      quizAttempts: payload.quizAttempts,
      certificateId: payload.certificateId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitCourseQuizAttempt(params: {
  buyerUid: string;
  courseId: string;
  quiz: CourseQuizRecord;
  selectedAnswers: Record<string, number>;
}): Promise<{
  scorePercent: number;
  passed: boolean;
  correctCount: number;
  totalCount: number;
  progress: CourseProgressRecord;
}> {
  const totalCount = params.quiz.questions.length;
  if (totalCount === 0) {
    throw new Error('This course quiz does not have any questions yet.');
  }
  let correctCount = 0;
  for (const q of params.quiz.questions) {
    if (params.selectedAnswers[q.id] === q.correctIndex) {
      correctCount += 1;
    }
  }
  const scorePercent = Math.round((correctCount / totalCount) * 100);
  const passedThisTry = scorePercent >= params.quiz.passPercent;

  const progressId = `${params.buyerUid}_${params.courseId}`;
  const path = `courseProgress/${progressId}`;
  try {
    const ref = doc(db, 'courseProgress', progressId);
    const snap = await getDoc(ref);
    const existingData = snap.exists()
      ? mapCourseProgressDoc(snap.id, snap.data())
      : null;

    const nextQuizPassed = Boolean(existingData?.quizPassed || passedThisTry);
    const nextBestScore = Math.max(existingData?.quizScorePercent ?? 0, scorePercent);
    const nextAttempts = Math.min(1000, (existingData?.quizAttempts ?? 0) + 1);

    const payload = {
      buyerUid: params.buyerUid,
      courseId: params.courseId,
      completedLessonIds: existingData?.completedLessonIds ?? [],
      quizPassed: nextQuizPassed,
      quizScorePercent: nextBestScore,
      quizAttempts: nextAttempts,
      certificateId: existingData?.certificateId ?? '',
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }

    return {
      scorePercent,
      passed: passedThisTry,
      correctCount,
      totalCount,
      progress: {
        id: progressId,
        buyerUid: params.buyerUid,
        courseId: params.courseId,
        completedLessonIds: payload.completedLessonIds,
        quizPassed: payload.quizPassed,
        quizScorePercent: payload.quizScorePercent,
        quizAttempts: payload.quizAttempts,
        certificateId: payload.certificateId,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function claimCourseQuizCertificate(params: {
  buyerUid: string;
  studentName: string;
  course: CourseRecord;
}): Promise<string> {
  const progressId = `${params.buyerUid}_${params.course.id}`;
  const progressRef = doc(db, 'courseProgress', progressId);
  try {
    const snap = await getDoc(progressRef);
    if (!snap.exists()) {
      throw new Error('Please pass the Course Final MCQ Quiz first.');
    }
    const progress = mapCourseProgressDoc(snap.id, snap.data());
    if (!progress.quizPassed) {
      throw new Error('You must pass the Course MCQ Quiz before claiming a certificate.');
    }
    if (progress.certificateId) {
      return progress.certificateId;
    }

    const certificateId = generateCertificateId();
    const studentName = (params.studentName.trim() || 'Academy Student').slice(
      0,
      SCHEMA_LIMITS.buyerName.max
    );
    const issuedDateLabel = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const batch = writeBatch(db);
    batch.set(doc(db, 'certificates', certificateId), {
      certificateId,
      studentUid: params.buyerUid,
      studentName:
        studentName.length >= SCHEMA_LIMITS.buyerName.min
          ? studentName
          : 'Academy Student',
      programTitle: params.course.title.slice(0, SCHEMA_LIMITS.certProgramTitle.max),
      programType: 'video_course',
      batchOrRef: params.course.id.slice(0, SCHEMA_LIMITS.certBatchOrRef.max),
      gradeOrRemarks: `MCQ Exam Passed · ${progress.quizScorePercent}% Score`,
      issuedDateLabel,
      issuedByName: 'MD Al Amin Sarkar',
      status: 'valid',
      createdByUid: params.buyerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(progressRef, {
      certificateId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return certificateId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `courseProgress/${progressId} & certificates`
    );
  }
}

// ======================= VERIFIED STUDENT REVIEWS (#4) =======================

export function buildReviewDocId(
  reviewerUid: string,
  targetType: ReviewTargetType,
  targetId: string
): string {
  const safeTarget = targetId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${reviewerUid}_${targetType}_${safeTarget}`.slice(0, 128);
}

function mapReviewDoc(id: string, data: Record<string, unknown>): ReviewRecord {
  const rawType = String(data.targetType ?? 'book');
  const targetType: ReviewTargetType =
    rawType === 'course' || rawType === 'product' || rawType === 'bundle'
      ? rawType
      : 'book';
  return {
    id,
    targetType,
    targetId: String(data.targetId ?? ''),
    targetTitle: String(data.targetTitle ?? ''),
    reviewerUid: String(data.reviewerUid ?? ''),
    reviewerName: String(data.reviewerName ?? 'Student'),
    rating: Math.max(1, Math.min(5, Math.round(Number(data.rating ?? 5)))),
    comment: String(data.comment ?? ''),
    adminReply: String(data.adminReply ?? ''),
    isPublished: Boolean(data.isPublished ?? true),
    createdAt: data.createdAt as ReviewRecord['createdAt'],
    updatedAt: data.updatedAt as ReviewRecord['updatedAt'],
  };
}

export async function fetchPublishedReviews(
  targetType: ReviewTargetType,
  targetId: string
): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      where('targetType', '==', targetType),
      where('targetId', '==', targetId),
      limit(60)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapReviewDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPublishedReviewsSummary(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapReviewDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReviewsAdmin(): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), limit(120));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapReviewDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitStudentReview(params: {
  targetType: ReviewTargetType;
  targetId: string;
  targetTitle: string;
  reviewerUid: string;
  reviewerName: string;
  rating: number;
  comment: string;
}): Promise<ReviewRecord> {
  const reviewId = buildReviewDocId(
    params.reviewerUid,
    params.targetType,
    params.targetId
  );
  const path = `reviews/${reviewId}`;
  const reviewerName = (params.reviewerName.trim() || 'Student').slice(
    0,
    SCHEMA_LIMITS.buyerName.max
  );
  const targetTitle = params.targetTitle
    .trim()
    .slice(0, SCHEMA_LIMITS.itemTitle.max);
  const comment = params.comment.trim().slice(0, SCHEMA_LIMITS.reviewComment.max);
  const rating = Math.max(1, Math.min(5, Math.round(Number(params.rating) || 5)));

  try {
    const ref = doc(db, 'reviews', reviewId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        rating,
        comment,
        reviewerName:
          reviewerName.length >= SCHEMA_LIMITS.buyerName.min
            ? reviewerName
            : 'Student',
        targetTitle:
          targetTitle.length >= SCHEMA_LIMITS.itemTitle.min
            ? targetTitle
            : 'Academy Item',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        targetType: params.targetType,
        targetId: params.targetId.slice(0, SCHEMA_LIMITS.itemId.max),
        targetTitle:
          targetTitle.length >= SCHEMA_LIMITS.itemTitle.min
            ? targetTitle
            : 'Academy Item',
        reviewerUid: params.reviewerUid,
        reviewerName:
          reviewerName.length >= SCHEMA_LIMITS.buyerName.min
            ? reviewerName
            : 'Student',
        rating,
        comment,
        adminReply: '',
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const updatedSnap = await getDoc(ref);
    return updatedSnap.exists()
      ? mapReviewDoc(updatedSnap.id, updatedSnap.data())
      : {
          id: reviewId,
          targetType: params.targetType,
          targetId: params.targetId,
          targetTitle,
          reviewerUid: params.reviewerUid,
          reviewerName,
          rating,
          comment,
          adminReply: '',
          isPublished: true,
        };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function replyReviewAdmin(params: {
  reviewId: string;
  adminReply: string;
  isPublished: boolean;
}): Promise<void> {
  const path = `reviews/${params.reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', params.reviewId), {
      adminReply: params.adminReply
        .trim()
        .slice(0, SCHEMA_LIMITS.reviewAdminReply.max),
      isPublished: Boolean(params.isPublished),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewById(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= COMBO BUNDLE PACKS (#5) =======================

function mapComboBundleDoc(
  id: string,
  data: Record<string, unknown>
): ComboBundleRecord {
  const rawBook = String(data.includedBookTarget ?? '');
  const includedBookTarget: ComboBookTarget =
    rawBook === BOOK_ITEM_ID ||
    rawBook === SOFTWARE_BOOK_ITEM_ID ||
    rawBook === IPHONE_BOOK_ITEM_ID ||
    rawBook === BOTH_BOOKS_ITEM_ID
      ? rawBook
      : '';
  const hasExplicitBookIds = Array.isArray(data.includedBookIds);
  const includedBookIds = hasExplicitBookIds
    ? sanitizeBookIdList(data.includedBookIds, SCHEMA_LIMITS.bundleBooksMax)
    : undefined;
  return {
    id,
    title: String(data.title ?? ''),
    subtitle: String(data.subtitle ?? ''),
    badgeLabel: String(data.badgeLabel ?? ''),
    includedBookTarget,
    ...(includedBookIds !== undefined ? { includedBookIds } : {}),
    includedCourseIds: Array.isArray(data.includedCourseIds)
      ? data.includedCourseIds.map((c) => String(c)).slice(0, SCHEMA_LIMITS.bundleCoursesMax)
      : [],
    includedBonusNote: String(data.includedBonusNote ?? ''),
    priceBdt: Number(data.priceBdt ?? 0),
    regularPriceBdt: Number(data.regularPriceBdt ?? 0),
    isPublished: Boolean(data.isPublished ?? true),
    createdAt: data.createdAt as ComboBundleRecord['createdAt'],
    updatedAt: data.updatedAt as ComboBundleRecord['updatedAt'],
  };
}

export async function fetchPublishedComboBundles(): Promise<ComboBundleRecord[]> {
  const path = 'comboBundles';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapComboBundleDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllComboBundlesAdmin(): Promise<ComboBundleRecord[]> {
  const path = 'comboBundles';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    const list = snap.docs.map((d) => mapComboBundleDoc(d.id, d.data()));
    list.sort(
      (a, b) =>
        (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0)
    );
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveComboBundleAdmin(params: {
  id?: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  includedBookTarget?: ComboBookTarget;
  includedBookIds?: string[];
  includedCourseIds: string[];
  includedBonusNote: string;
  priceBdt: number;
  regularPriceBdt: number;
  isPublished: boolean;
}): Promise<string> {
  const bundleId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `bundle-${Date.now().toString(36)}`;
  const path = `comboBundles/${bundleId}`;
  const title = params.title.trim().slice(0, SCHEMA_LIMITS.bundleTitle.max);
  const subtitle = params.subtitle.trim().slice(0, SCHEMA_LIMITS.bundleSubtitle.max);
  const badgeLabel = params.badgeLabel.trim().slice(0, SCHEMA_LIMITS.bundleBadge.max);
  const includedBonusNote = params.includedBonusNote
    .trim()
    .slice(0, SCHEMA_LIMITS.bundleBonusNote.max);
  const includedBookIds = Array.isArray(params.includedBookIds)
    ? sanitizeBookIdList(params.includedBookIds, SCHEMA_LIMITS.bundleBooksMax)
    : resolveBundleBookIds({
        includedBookTarget: params.includedBookTarget ?? '',
      });
  const includedBookTarget = deriveLegacyBookTarget(includedBookIds);
  const includedCourseIds = params.includedCourseIds
    .filter((cid) => SCHEMA_LIMITS.idPattern.test(cid))
    .slice(0, SCHEMA_LIMITS.bundleCoursesMax);
  const priceBdt = Math.max(
    SCHEMA_LIMITS.bundlePriceBdt.min,
    Math.min(SCHEMA_LIMITS.bundlePriceBdt.max, Math.round(Number(params.priceBdt) || 1))
  );
  const regularPriceBdt = Math.max(
    SCHEMA_LIMITS.bundleRegularPriceBdt.min,
    Math.min(
      SCHEMA_LIMITS.bundleRegularPriceBdt.max,
      Math.round(Number(params.regularPriceBdt) || 0)
    )
  );

  if (title.length < SCHEMA_LIMITS.bundleTitle.min) {
    throw new Error('Bundle title must be at least 3 characters.');
  }
  if (subtitle.length < SCHEMA_LIMITS.bundleSubtitle.min) {
    throw new Error('Bundle subtitle must be at least 3 characters.');
  }
  if (includedBookIds.length === 0 && includedCourseIds.length === 0) {
    throw new Error('Include at least one Book or Video Course inside the bundle.');
  }

  try {
    const ref = doc(db, 'comboBundles', bundleId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        title,
        subtitle,
        badgeLabel,
        includedBookTarget,
        includedBookIds,
        includedCourseIds,
        includedBonusNote,
        priceBdt,
        regularPriceBdt,
        isPublished: Boolean(params.isPublished),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title,
        subtitle,
        badgeLabel,
        includedBookTarget,
        includedBookIds,
        includedCourseIds,
        includedBonusNote,
        priceBdt,
        regularPriceBdt,
        isPublished: Boolean(params.isPublished),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return bundleId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteComboBundleAdmin(bundleId: string): Promise<void> {
  const path = `comboBundles/${bundleId}`;
  try {
    await deleteDoc(doc(db, 'comboBundles', bundleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ======================= SMART NOTICE BOARD & LIVE OFFERS (#6) =======================

function mapNoticeDoc(id: string, data: Record<string, unknown>): NoticeRecord {
  const rawTone = String(data.tone ?? 'info');
  const tone: AnnouncementTone =
    rawTone === 'emerald' || rawTone === 'amber' ? rawTone : 'info';
  const rawView = String(data.ctaView ?? '');
  const validViews: NoticeTargetView[] = [
    '',
    'storefront',
    'shop',
    'training',
    'courses',
    'remote',
    'tools',
    'certificates',
    'account',
  ];
  const ctaView = validViews.includes(rawView as NoticeTargetView)
    ? (rawView as NoticeTargetView)
    : '';
  return {
    id,
    title: String(data.title ?? ''),
    message: String(data.message ?? ''),
    tone,
    ctaLabel: String(data.ctaLabel ?? ''),
    ctaView,
    offerEndsAtMs: Math.max(0, Number(data.offerEndsAtMs ?? 0)),
    isPinned: Boolean(data.isPinned ?? false),
    isPublished: Boolean(data.isPublished ?? true),
    createdAt: data.createdAt as NoticeRecord['createdAt'],
    updatedAt: data.updatedAt as NoticeRecord['updatedAt'],
  };
}

export async function fetchPublishedNotices(): Promise<NoticeRecord[]> {
  const path = 'notices';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    const now = Date.now();
    const list = snap.docs
      .map((d) => mapNoticeDoc(d.id, d.data()))
      .filter((n) => !(n.offerEndsAtMs > 0 && n.offerEndsAtMs <= now));
    list.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllNoticesAdmin(): Promise<NoticeRecord[]> {
  const path = 'notices';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    const list = snap.docs.map((d) => mapNoticeDoc(d.id, d.data()));
    list.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveNoticeAdmin(params: {
  id?: string;
  title: string;
  message: string;
  tone: AnnouncementTone;
  ctaLabel: string;
  ctaView: NoticeTargetView;
  offerEndsAtMs: number;
  isPinned: boolean;
  isPublished: boolean;
}): Promise<string> {
  const noticeId =
    params.id && SCHEMA_LIMITS.idPattern.test(params.id)
      ? params.id
      : `notice-${Date.now().toString(36)}`;
  const path = `notices/${noticeId}`;
  const title = params.title.trim().slice(0, SCHEMA_LIMITS.noticeTitle.max);
  const message = params.message.trim().slice(0, SCHEMA_LIMITS.noticeMessage.max);
  const ctaLabel = params.ctaLabel.trim().slice(0, SCHEMA_LIMITS.noticeCtaLabel.max);
  const offerEndsAtMs = Math.max(0, Math.round(Number(params.offerEndsAtMs) || 0));

  if (title.length < SCHEMA_LIMITS.noticeTitle.min) {
    throw new Error('Notice title must be at least 3 characters.');
  }
  if (message.length < SCHEMA_LIMITS.noticeMessage.min) {
    throw new Error('Notice message must be at least 3 characters.');
  }

  try {
    const ref = doc(db, 'notices', noticeId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        title,
        message,
        tone: params.tone,
        ctaLabel,
        ctaView: params.ctaView,
        offerEndsAtMs,
        isPinned: Boolean(params.isPinned),
        isPublished: Boolean(params.isPublished),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title,
        message,
        tone: params.tone,
        ctaLabel,
        ctaView: params.ctaView,
        offerEndsAtMs,
        isPinned: Boolean(params.isPinned),
        isPublished: Boolean(params.isPublished),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return noticeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNoticeAdmin(noticeId: string): Promise<void> {
  const path = `notices/${noticeId}`;
  try {
    await deleteDoc(doc(db, 'notices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== USER PROFILES & FRIENDLY SUPPORT IDs ====================

function mapUserProfileDoc(
  uid: string,
  data: Record<string, unknown>
): UserProfileRecord {
  const rawExp = String(data.experienceLevel ?? '');
  const experienceLevel: UserProfileExperience =
    rawExp === 'beginner' ||
    rawExp === 'intermediate' ||
    rawExp === 'professional'
      ? rawExp
      : '';
  const rawCustomerId = String(data.customerId ?? '').trim();
  const customerId = SCHEMA_LIMITS.customerIdPattern.test(rawCustomerId)
    ? rawCustomerId
    : formatCustomerId(uid);
  return {
    uid,
    customerId,
    email: String(data.email ?? ''),
    displayName: String(data.displayName ?? ''),
    phone: String(data.phone ?? ''),
    whatsapp: String(data.whatsapp ?? ''),
    shopName: String(data.shopName ?? ''),
    district: String(data.district ?? ''),
    address: String(data.address ?? ''),
    experienceLevel,
    bio: String(data.bio ?? ''),
    createdAt: data.createdAt as UserProfileRecord['createdAt'],
    updatedAt: data.updatedAt as UserProfileRecord['updatedAt'],
  };
}

export async function fetchUserProfile(
  uid: string
): Promise<UserProfileRecord | null> {
  if (!uid || !SCHEMA_LIMITS.idPattern.test(uid)) return null;
  const path = `userProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'userProfiles', uid));
    if (!snap.exists()) return null;
    return mapUserProfileDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  whatsapp: string;
  shopName: string;
  district: string;
  address: string;
  experienceLevel: UserProfileExperience;
  bio: string;
}): Promise<UserProfileRecord> {
  const uid = params.uid.trim();
  if (!uid || !SCHEMA_LIMITS.idPattern.test(uid)) {
    throw new Error('Invalid user account ID.');
  }
  const displayName = params.displayName
    .trim()
    .slice(0, SCHEMA_LIMITS.profileName.max);
  if (displayName.length < SCHEMA_LIMITS.profileName.min) {
    throw new Error('অনুগ্রহ করে আপনার পুরো নাম লিখুন।');
  }
  const email = params.email.trim().slice(0, SCHEMA_LIMITS.profileEmail.max);
  const phone = params.phone.trim().slice(0, SCHEMA_LIMITS.profilePhone.max);
  const whatsapp = params.whatsapp
    .trim()
    .slice(0, SCHEMA_LIMITS.profilePhone.max);
  const shopName = params.shopName
    .trim()
    .slice(0, SCHEMA_LIMITS.profileShopName.max);
  const district = params.district
    .trim()
    .slice(0, SCHEMA_LIMITS.profileDistrict.max);
  const address = params.address
    .trim()
    .slice(0, SCHEMA_LIMITS.profileAddress.max);
  const bio = params.bio.trim().slice(0, SCHEMA_LIMITS.profileBio.max);
  const experienceLevel: UserProfileExperience =
    params.experienceLevel === 'beginner' ||
    params.experienceLevel === 'intermediate' ||
    params.experienceLevel === 'professional'
      ? params.experienceLevel
      : '';

  const path = `userProfiles/${uid}`;
  const ref = doc(db, 'userProfiles', uid);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Record<string, unknown>;
      const existingCustomerId = String(existingData.customerId ?? '').trim();
      const customerId = SCHEMA_LIMITS.customerIdPattern.test(
        existingCustomerId
      )
        ? existingCustomerId
        : formatCustomerId(uid);
      await updateDoc(ref, {
        email,
        displayName,
        phone,
        whatsapp,
        shopName,
        district,
        address,
        experienceLevel,
        bio,
        updatedAt: serverTimestamp(),
      });
      return {
        uid,
        customerId,
        email,
        displayName,
        phone,
        whatsapp,
        shopName,
        district,
        address,
        experienceLevel,
        bio,
        createdAt: existingData.createdAt as UserProfileRecord['createdAt'],
      };
    }

    const customerId = formatCustomerId(uid);
    await setDoc(ref, {
      uid,
      customerId,
      email,
      displayName,
      phone,
      whatsapp,
      shopName,
      district,
      address,
      experienceLevel,
      bio,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      customerId,
      email,
      displayName,
      phone,
      whatsapp,
      shopName,
      district,
      address,
      experienceLevel,
      bio,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToAdminUserProfiles(
  onData: (profiles: UserProfileRecord[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = 'userProfiles';
  const q = query(
    collection(db, path),
    orderBy('updatedAt', 'desc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) =>
          mapUserProfileDoc(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      if (onError) {
        console.error('Firestore Error on userProfiles:', error);
        onError(error);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ==================== LIVE VISITORS & ACTIVE USERS PRESENCE ====================

const VISITOR_SESSION_KEY = 'alamin_visitor_session_id_v1';
const VISITOR_SESSION_CREATED_KEY = 'alamin_visitor_session_created_v1';
const VISITOR_SESSION_OWNER_KEY = 'alamin_visitor_session_owner_v1';
const VISITOR_SESSION_ID_REGEX = /^VIS-[A-Z0-9]{8,24}$/;

let fallbackMemorySessionId = '';
const createdVisitorSessions = new Set<string>();
const visitorSessionOwners = new Map<string, string>();

function generateVisitorSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `VIS-${crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase()}`;
  }
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `VIS-${hex || Date.now().toString(36).toUpperCase().padStart(12, '0')}`;
}

export function getOrCreateVisitorSessionId(forceNew = false): string {
  if (!forceNew) {
    try {
      const existing = sessionStorage.getItem(VISITOR_SESSION_KEY)?.trim() ?? '';
      if (VISITOR_SESSION_ID_REGEX.test(existing)) {
        if (sessionStorage.getItem(VISITOR_SESSION_CREATED_KEY) === existing) {
          createdVisitorSessions.add(existing);
        }
        const storedOwner = sessionStorage.getItem(VISITOR_SESSION_OWNER_KEY);
        if (storedOwner !== null) {
          visitorSessionOwners.set(existing, storedOwner);
        }
        return existing;
      }
    } catch {
      if (fallbackMemorySessionId && VISITOR_SESSION_ID_REGEX.test(fallbackMemorySessionId)) {
        return fallbackMemorySessionId;
      }
    }
  }

  const nextId = generateVisitorSessionId();
  fallbackMemorySessionId = nextId;
  try {
    sessionStorage.setItem(VISITOR_SESSION_KEY, nextId);
    sessionStorage.removeItem(VISITOR_SESSION_CREATED_KEY);
    sessionStorage.removeItem(VISITOR_SESSION_OWNER_KEY);
  } catch {
    // Ignore storage unavailability
  }
  return nextId;
}

export function getStoredVisitorSessionOwner(sessionId: string): string {
  if (visitorSessionOwners.has(sessionId)) {
    return visitorSessionOwners.get(sessionId) ?? '';
  }
  try {
    const currentId = sessionStorage.getItem(VISITOR_SESSION_KEY)?.trim() ?? '';
    if (currentId === sessionId) {
      return sessionStorage.getItem(VISITOR_SESSION_OWNER_KEY) ?? '';
    }
  } catch {
    // Ignore storage errors
  }
  return '';
}

function markVisitorSessionPersisted(sessionId: string, ownerUid: string): void {
  createdVisitorSessions.add(sessionId);
  visitorSessionOwners.set(sessionId, ownerUid);
  try {
    sessionStorage.setItem(VISITOR_SESSION_CREATED_KEY, sessionId);
    sessionStorage.setItem(VISITOR_SESSION_OWNER_KEY, ownerUid);
  } catch {
    // Ignore storage errors
  }
}

export interface VisitorHeartbeatParams {
  sessionId: string;
  user: User | null;
  isAdmin: boolean;
  currentView: string;
  pageLabel: string;
  deviceType: DeviceType;
  deviceName: string;
}

export async function reportActiveVisitorHeartbeat(
  params: VisitorHeartbeatParams
): Promise<string> {
  const nextUid = params.user?.uid ?? '';
  let sessionId = VISITOR_SESSION_ID_REGEX.test(params.sessionId)
    ? params.sessionId
    : getOrCreateVisitorSessionId();

  // Rotate session ID if a previously signed-in user switched accounts or logged out
  const previousOwnerUid = getStoredVisitorSessionOwner(sessionId);
  if (previousOwnerUid && previousOwnerUid !== nextUid) {
    sessionId = getOrCreateVisitorSessionId(true);
  }

  const isSignedIn = Boolean(params.user);
  const userType: VisitorUserType = isSignedIn
    ? params.isAdmin
      ? 'admin'
      : 'member'
    : 'guest';
  const userEmail = isSignedIn ? (params.user?.email ?? '').trim().slice(0, 150) : '';
  const rawDisplayName = isSignedIn
    ? (params.user?.displayName || userEmail.split('@')[0] || 'Member').trim()
    : 'Guest Visitor';
  const displayName = (rawDisplayName || (isSignedIn ? 'Member' : 'Guest Visitor')).slice(0, 80);
  const currentView = (params.currentView || 'storefront').trim().slice(0, 40) || 'storefront';
  const pageLabel = (params.pageLabel || 'Home / Books').trim().slice(0, 100) || 'Home / Books';
  const deviceType: DeviceType = params.deviceType === 'mobile' ? 'mobile' : 'desktop';
  const fallbackDevice = deviceType === 'mobile' ? 'Mobile Device' : 'Laptop / Desktop PC';
  const deviceName = (params.deviceName || fallbackDevice).trim().slice(0, 120) || fallbackDevice;

  const basePayload = {
    uid: nextUid,
    displayName,
    userEmail,
    userType,
    currentView,
    pageLabel,
    deviceType,
    deviceName,
    lastSeenAt: serverTimestamp(),
  };

  const ref = doc(db, 'activeVisitors', sessionId);

  try {
    if (createdVisitorSessions.has(sessionId)) {
      try {
        await updateDoc(ref, basePayload);
        markVisitorSessionPersisted(sessionId, nextUid);
        return sessionId;
      } catch (err) {
        const code = (err as { code?: string } | null)?.code;
        if (code !== 'not-found') {
          return sessionId;
        }
        // Admin may have pruned this stale session while the tab remained open
      }
    }

    await setDoc(ref, {
      sessionId,
      ...basePayload,
      startedAt: serverTimestamp(),
    });
    markVisitorSessionPersisted(sessionId, nextUid);
  } catch {
    // Non-critical presence ping — never interrupt the user experience
  }
  return sessionId;
}

function mapActiveVisitorDoc(
  id: string,
  data: Record<string, unknown>
): ActiveVisitorRecord {
  const rawType = String(data.userType ?? 'guest');
  const userType: VisitorUserType =
    rawType === 'admin' || rawType === 'member' ? rawType : 'guest';
  const rawDevice = String(data.deviceType ?? 'desktop');
  const deviceType: DeviceType = rawDevice === 'mobile' ? 'mobile' : 'desktop';
  return {
    id,
    sessionId: String(data.sessionId ?? id),
    uid: String(data.uid ?? ''),
    displayName: String(data.displayName ?? 'Guest Visitor'),
    userEmail: String(data.userEmail ?? ''),
    userType,
    currentView: String(data.currentView ?? 'storefront'),
    pageLabel: String(data.pageLabel ?? 'Home / Books'),
    deviceType,
    deviceName: String(data.deviceName ?? ''),
    startedAt: data.startedAt as ActiveVisitorRecord['startedAt'],
    lastSeenAt: data.lastSeenAt as ActiveVisitorRecord['lastSeenAt'],
  };
}

export function subscribeToAdminActiveVisitors(
  onData: (visitors: ActiveVisitorRecord[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = 'activeVisitors';
  const q = query(
    collection(db, path),
    orderBy('lastSeenAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) =>
          mapActiveVisitorDoc(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      if (onError) {
        console.error('Firestore Error on activeVisitors:', error);
        onError(error);
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function cleanupStaleActiveVisitorsAdmin(
  sessionIds: string[]
): Promise<number> {
  const validIds = Array.from(
    new Set(
      sessionIds
        .map((id) => id.trim())
        .filter((id) => id.length >= 8 && id.length <= 64 && SCHEMA_LIMITS.idPattern.test(id))
    )
  ).slice(0, 400);

  if (validIds.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const id of validIds) {
      batch.delete(doc(db, 'activeVisitors', id));
    }
    await batch.commit();
    return validIds.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'activeVisitors');
    return 0;
  }
}



