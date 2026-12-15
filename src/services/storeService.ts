import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  getCurrentDeviceInfo,
  type CurrentDeviceInfo,
} from '../utils/deviceIdentity';
import {
  BOOK_ITEM_ID,
  BOTH_BOOKS_ITEM_ID,
  DEFAULT_SOFTWARE_BOOK_SETTINGS,
  DEFAULT_STORE_SETTINGS,
  SCHEMA_LIMITS,
  SOFTWARE_BOOK_ITEM_ID,
  STARTER_COURSE_TEMPLATES,
  STARTER_REMOTE_SERVICES,
  STARTER_STORE_PRODUCTS,
  TRAINING_SEAT_BOOKING_FEE_BDT,
  WALLET_DEPOSIT_ITEM_ID,
  type AccessScope,
  type AccessTokenRecord,
  type BookId,
  type ChatSenderRole,
  type CourseLessonRecord,
  type CourseRecord,
  type DeviceChangeRequestRecord,
  type DeviceChangeStatus,
  type DeviceType,
  type EnrollmentRecord,
  type OrderCategory,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type ProductCategory,
  type ProductDeliveryType,
  type ProductStockStatus,
  type RefundRequestRecord,
  type RefundStatus,
  type RefundTarget,
  type RemotePlatform,
  type RemoteServiceRecord,
  type StoreProductRecord,
  type StoreSettingId,
  type StoreSettings,
  type SupportMessageRecord,
  type SupportThreadRecord,
  type TokenStatus,
  type TrainingApplicationRecord,
  type TrainingExperienceLevel,
  type TrainingPaymentStatus,
  type TrainingShift,
  type TrainingStatus,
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

export function resolveBookIdFromToken(
  token: AccessTokenRecord | null | undefined
): BookId {
  if (token?.courseId === SOFTWARE_BOOK_ITEM_ID) {
    return SOFTWARE_BOOK_ITEM_ID;
  }
  return BOOK_ITEM_ID;
}

export function isBothBooksToken(
  token: AccessTokenRecord | null | undefined
): boolean {
  if (!token || token.status !== 'active') return false;
  return (
    token.accessScope === 'bundle' ||
    (token.accessScope === 'book' && token.courseId === BOTH_BOOKS_ITEM_ID)
  );
}

export function canTokenAccessBook(
  token: AccessTokenRecord | null | undefined,
  bookId: BookId
): boolean {
  if (!token || token.status !== 'active') return false;
  if (token.accessScope === 'bundle') return true;
  if (token.accessScope === 'book' && token.courseId === BOTH_BOOKS_ITEM_ID) {
    return true;
  }
  if (token.courseId === SOFTWARE_BOOK_ITEM_ID) {
    return bookId === SOFTWARE_BOOK_ITEM_ID;
  }
  if (token.accessScope === 'book') {
    return bookId === BOOK_ITEM_ID;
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
    senderNumber: String(data.senderNumber ?? ''),
    transactionId: String(data.transactionId ?? ''),
    amountBdt: Number(data.amountBdt ?? 0),
    status: (data.status ?? 'pending') as OrderStatus,
    accessTokenCode: String(data.accessTokenCode ?? ''),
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
    priceBdt: Number(data.priceBdt ?? 500),
    estimatedTime: String(data.estimatedTime ?? '30 Minutes'),
    isAvailable: Boolean(data.isAvailable ?? true),
    imageUrl: sanitizeServiceImageUrl(String(data.imageUrl ?? '')),
    createdAt: data.createdAt as RemoteServiceRecord['createdAt'],
    updatedAt: data.updatedAt as RemoteServiceRecord['updatedAt'],
  };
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
      : DEFAULT_STORE_SETTINGS;
  return {
    bookTitle: String(data.bookTitle ?? fallback.bookTitle),
    bookSubtitle: String(data.bookSubtitle ?? fallback.bookSubtitle),
    priceBdt: Number(data.priceBdt ?? fallback.priceBdt),
    regularPriceBdt: Number(data.regularPriceBdt ?? fallback.regularPriceBdt),
    bkashNumber: String(data.bkashNumber ?? ''),
    nagadNumber: String(data.nagadNumber ?? ''),
    rocketNumber: String(data.rocketNumber ?? ''),
    bankDetails: String(data.bankDetails ?? ''),
    whatsappNumber: String(data.whatsappNumber ?? ''),
    paymentInstructions: String(
      data.paymentInstructions ?? fallback.paymentInstructions
    ),
    isAvailable: Boolean(data.isAvailable ?? true),
    comboFreeBookEnabled: Boolean(data.comboFreeBookEnabled ?? false),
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
    nagadNumber: settings.nagadNumber
      .trim()
      .slice(0, SCHEMA_LIMITS.phoneNumber.max),
    rocketNumber: settings.rocketNumber
      .trim()
      .slice(0, SCHEMA_LIMITS.phoneNumber.max),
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
    comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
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
    const walletSnap = await getDoc(walletRef);
    const batch = writeBatch(db);
    const added = Math.max(0, Math.round(Number(order.amountBdt) || 0));

    if (!walletSnap.exists()) {
      batch.set(walletRef, {
        uid: order.buyerUid,
        email: order.buyerEmail.slice(0, SCHEMA_LIMITS.buyerEmail.max),
        displayName: order.buyerName.slice(0, SCHEMA_LIMITS.buyerName.max),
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
      batch.update(walletRef, {
        balanceBdt: nextBalance,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(orderRef, {
      status: 'approved',
      adminNote,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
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
  deviceInfo?: string;
  amountBdt: number;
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
    if (input.orderCategory === 'book') {
      try {
        const mainSnap = await getDoc(doc(db, 'storeSettings', 'main'));
        comboFreeBook = Boolean(mainSnap.data()?.comboFreeBookEnabled ?? false);
      } catch {
        comboFreeBook = false;
      }
    }

    const nextBalance = Math.round(wallet.balanceBdt - amountBdt);
    const nextSpent = Math.round(wallet.totalSpentBdt + amountBdt);
    const requiresToken = !isRemote && !isProduct;
    const tokenCode = requiresToken ? generateAccessTokenCode() : '';
    const txRef = `WALLET-${orderRef.id.slice(0, 8).toUpperCase()}`;

    const batch = writeBatch(db);

    // 1. Deduct balance atomically
    batch.update(walletRef, {
      balanceBdt: nextBalance,
      totalSpentBdt: nextSpent,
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
      deviceInfo,
      paymentMethod: 'wallet',
      senderNumber: 'Wallet Balance',
      transactionId: txRef,
      amountBdt,
      status: requiresToken ? 'approved' : 'pending',
      accessTokenCode: tokenCode,
      adminNote: isRemote
        ? 'Paid via Wallet Balance. Waiting for Admin remote AnyDesk session.'
        : isProduct
        ? 'Paid via Wallet Balance. Waiting for Admin license activation / dispatch.'
        : comboFreeBook
        ? 'Paid via Wallet Balance · Both Books (1+1 Free Offer) unlocked.'
        : 'Paid instantly via Wallet Balance & unlocked.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 3. Issue access token + enrollment if Book or Course
    if (requiresToken && tokenCode) {
      const firstWord = buyerName.split(/\s+/)[0] || 'Student';
      const label = `${firstWord} · Wallet #${orderRef.id.slice(0, 6).toUpperCase()}`.slice(
        0,
        SCHEMA_LIMITS.tokenLabel.max
      );
      const accessScope: AccessScope =
        input.orderCategory === 'course' ? 'course' : 'book';
      const courseId =
        input.orderCategory === 'course'
          ? itemId
          : input.orderCategory === 'book' && comboFreeBook
          ? BOTH_BOOKS_ITEM_ID
          : input.orderCategory === 'book' && itemId === SOFTWARE_BOOK_ITEM_ID
          ? SOFTWARE_BOOK_ITEM_ID
          : '';

      batch.set(doc(db, 'accessTokens', tokenCode), {
        tokenCode,
        label,
        orderId: orderRef.id,
        buyerUid: input.buyerUid,
        accessScope,
        courseId,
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
  deviceInfo?: string;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  amountBdt: number;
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
  const safeQty = isProduct
    ? Math.max(
        SCHEMA_LIMITS.orderQuantity.min,
        Math.min(
          SCHEMA_LIMITS.orderQuantity.max,
          Math.floor(Number(input.quantity) || 1)
        )
      )
    : 1;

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
    const docRef = await addDoc(collection(db, path), {
      buyerUid: input.buyerUid,
      buyerName,
      buyerEmail,
      buyerPhone,
      orderCategory: input.orderCategory,
      itemId,
      itemTitle,
      ...(isProduct ? { quantity: safeQty } : {}),
      deviceInfo,
      paymentMethod: input.paymentMethod,
      senderNumber,
      transactionId,
      amountBdt,
      status: 'pending',
      accessTokenCode: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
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
  const accessScope: AccessScope =
    order.orderCategory === 'course' ? 'course' : 'book';
  const unlockBothBooks =
    order.orderCategory === 'book' && Boolean(params.includeOtherBookFree);
  const courseId =
    order.orderCategory === 'course'
      ? order.itemId.slice(0, SCHEMA_LIMITS.itemId.max)
      : unlockBothBooks
      ? BOTH_BOOKS_ITEM_ID
      : order.orderCategory === 'book' &&
        order.itemId === SOFTWARE_BOOK_ITEM_ID
      ? SOFTWARE_BOOK_ITEM_ID
      : '';

  const defaultNote =
    order.orderCategory === 'course'
      ? 'Payment verified & course access unlocked.'
      : unlockBothBooks
      ? 'Payment verified & Both Books (1+1 Free Offer) unlocked.'
      : 'Payment verified & access token issued.';
  const adminNote = (params.adminNote?.trim() || defaultNote).slice(
    0,
    SCHEMA_LIMITS.adminNote.max
  );

  const tokenCode =
    order.accessTokenCode && isValidTokenFormat(order.accessTokenCode)
      ? order.accessTokenCode
      : generateAccessTokenCode();

  // Zero PII inside accessTokens
  const firstWord = order.buyerName.trim().split(/\s+/)[0] || 'Student';
  const label = `${firstWord} · Order #${order.id.slice(0, 6).toUpperCase()}`.slice(
    0,
    SCHEMA_LIMITS.tokenLabel.max
  );

  try {
    const batch = writeBatch(db);
    const tokenRef = doc(db, 'accessTokens', tokenCode);
    const orderRef = doc(db, 'orders', order.id);

    batch.set(tokenRef, {
      tokenCode,
      label,
      orderId: order.id,
      buyerUid: order.buyerUid,
      accessScope,
      courseId,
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

    batch.update(orderRef, {
      status: 'approved',
      accessTokenCode: tokenCode,
      adminNote,
      updatedAt: serverTimestamp(),
    });

    if (
      accessScope === 'course' &&
      courseId &&
      SCHEMA_LIMITS.idPattern.test(order.buyerUid) &&
      SCHEMA_LIMITS.idPattern.test(courseId)
    ) {
      const enrollmentId = `${order.buyerUid}_${courseId}`;
      batch.set(doc(db, 'enrollments', enrollmentId), {
        buyerUid: order.buyerUid,
        courseId,
        tokenCode,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return tokenCode;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `orders/${order.id} & accessTokens/${tokenCode}`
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
}): Promise<void> {
  const path = `orders/${params.orderId}`;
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
    await updateDoc(doc(db, 'orders', params.orderId), {
      status: params.status,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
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
}): Promise<void> {
  const path = `orders/${params.orderId}`;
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
    await updateDoc(doc(db, 'orders', params.orderId), {
      status: params.status,
      adminNote: cleanNote,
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
  const courseId = (params.courseId ?? '').trim().slice(0, 128);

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
  nextCourseId: '' | typeof SOFTWARE_BOOK_ITEM_ID | typeof BOTH_BOOKS_ITEM_ID
): Promise<void> {
  const path = `accessTokens/${tokenCode}`;
  try {
    await updateDoc(doc(db, 'accessTokens', tokenCode), {
      accessScope: 'book',
      courseId: nextCourseId,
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

  const priceBdt = Math.max(
    SCHEMA_LIMITS.priceBdt.min,
    Math.min(SCHEMA_LIMITS.priceBdt.max, Math.round(Number(params.priceBdt) || 500))
  );
  const regularPriceBdt = Math.max(
    SCHEMA_LIMITS.regularPriceBdt.min,
    Math.min(
      SCHEMA_LIMITS.regularPriceBdt.max,
      Math.round(Number(params.regularPriceBdt) || priceBdt)
    )
  );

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
    if (token.accessScope !== 'bundle' && token.courseId !== params.courseId) {
      return {
        ok: false,
        reason: 'This token is not issued for this specific video course.',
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
  priceBdt: number;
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
  const rawImg = (params.imageUrl ?? '').trim();
  const imageUrl = sanitizeServiceImageUrl(rawImg);
  if (rawImg && !imageUrl) {
    throw new Error(
      'Service image must be a valid https:// URL or uploaded JPG/PNG/WebP image under 150KB.'
    );
  }
  const priceBdt = Math.max(
    SCHEMA_LIMITS.priceBdt.min,
    Math.min(SCHEMA_LIMITS.priceBdt.max, Math.round(Number(params.priceBdt) || 500))
  );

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
        priceBdt,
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
        priceBdt,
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
        priceBdt: svc.priceBdt,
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
    imageUrl: sanitizeServiceImageUrl(String(data.imageUrl ?? '')),
    isPublished: Boolean(data.isPublished ?? true),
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
  imageUrl?: string;
  isPublished: boolean;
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
        imageUrl,
        isPublished: Boolean(params.isPublished),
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
        imageUrl,
        isPublished: Boolean(params.isPublished),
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
        imageUrl: '',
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
      'storeProducts (starter catalog)'
    );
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
  refundRequests?: boolean;
  trainingApplications?: boolean;
}): Promise<{
  ordersDeleted: number;
  tokensDeleted: number;
  walletsDeleted: number;
  coursesDeleted: number;
  remoteServicesDeleted: number;
  storeProductsDeleted: number;
  refundRequestsDeleted: number;
  trainingApplicationsDeleted: number;
}> {
  let ordersDeleted = 0;
  let tokensDeleted = 0;
  let walletsDeleted = 0;
  let coursesDeleted = 0;
  let remoteServicesDeleted = 0;
  let storeProductsDeleted = 0;
  let refundRequestsDeleted = 0;
  let trainingApplicationsDeleted = 0;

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
  }
  if (options.refundRequests) {
    refundRequestsDeleted = await clearTopCollectionChunks('refundRequests');
  }
  if (options.trainingApplications) {
    trainingApplicationsDeleted = await clearTopCollectionChunks(
      'trainingApplications'
    );
  }

  return {
    ordersDeleted,
    tokensDeleted,
    walletsDeleted,
    coursesDeleted,
    remoteServicesDeleted,
    storeProductsDeleted,
    refundRequestsDeleted,
    trainingApplicationsDeleted,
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
    if (params.nextStatus === 'approved' && params.creditWallet) {
      const walletRef = doc(db, 'wallets', request.buyerUid);
      const walletSnap = await getDoc(walletRef);
      const batch = writeBatch(db);
      const added = Math.max(0, Math.round(Number(request.amountBdt) || 0));

      if (!walletSnap.exists()) {
        batch.set(walletRef, {
          uid: request.buyerUid,
          email: request.buyerEmail.slice(0, SCHEMA_LIMITS.buyerEmail.max),
          displayName: request.buyerName.slice(0, SCHEMA_LIMITS.buyerName.max),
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
        batch.update(walletRef, {
          balanceBdt: nextBalance,
          updatedAt: serverTimestamp(),
        });
      }

      batch.update(reqRef, {
        status: 'approved',
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return;
    }

    await updateDoc(reqRef, {
      status: params.nextStatus,
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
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
    const walletSnap = await getDoc(walletRef);
    const batch = writeBatch(db);

    if (!walletSnap.exists()) {
      batch.set(walletRef, {
        uid: app.applicantUid,
        email: app.applicantEmail.slice(0, SCHEMA_LIMITS.buyerEmail.max),
        displayName: app.applicantName.slice(0, SCHEMA_LIMITS.buyerName.max),
        balanceBdt: refundAmount,
        totalSpentBdt: 0,
        demoClaimed: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const current = mapWalletDoc(walletSnap.id, walletSnap.data());
      const nextBalance = Math.min(
        SCHEMA_LIMITS.walletBalanceBdt.max,
        Math.round(current.balanceBdt + refundAmount)
      );
      batch.update(walletRef, {
        balanceBdt: nextBalance,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(appRef, {
      status: 'rejected',
      paymentStatus: 'refunded',
      seatConfirmationId: '',
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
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
