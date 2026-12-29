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
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_PARTS_HUB_CONFIG,
  getCurrentMonthKey,
  PARTS_LIMITS,
  type PartsCategory,
  type PartsCondition,
  type PartsDeliveryOption,
  type PartsHubConfig,
  type PartsKycDocType,
  type PartsKycMimeType,
  type PartsListingRecord,
  type PartsListingStatus,
  type PartsMessageRecord,
  type PartsReportReason,
  type PartsReportRecord,
  type PartsSellerProfileRecord,
  type PartsSellerVerificationRecord,
  type PartsThreadRecord,
  type PartsVerificationDocRecord,
} from '../types/partsHub';

function toDateOrNull(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn();
  }
  return null;
}

function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function formatPartsError(
  err: unknown,
  isBn: boolean,
  fallbackEn: string,
  fallbackBn?: string
): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission-denied') ||
    lower.includes('permission_denied')
  ) {
    return isBn
      ? 'অনুমতি সমস্যা হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করুন, যাচাইকৃত Gmail অ্যাকাউন্টে লগইন আছেন কি না দেখে আবার চেষ্টা করুন।'
      : 'Permission check failed. Please refresh the page, make sure you are signed in with a verified email account, and try again.';
  }
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return isBn
      ? 'আজকের সার্ভার লিমিট শেষ হয়েছে। অনুগ্রহ করে কিছুক্ষণ পরে বা আগামীকাল আবার চেষ্টা করুন।'
      : 'Daily database quota exceeded. Please try again later.';
  }
  if (lower.includes('network') || lower.includes('offline') || lower.includes('unavailable')) {
    return isBn
      ? 'ইন্টারনেট সংযোগে সমস্যা হয়েছে। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।'
      : 'Network connection error. Please check your internet and try again.';
  }
  if (raw.trim().startsWith('{') && raw.includes('"authInfo"')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed.error && !parsed.error.toLowerCase().includes('permission')) {
        return parsed.error;
      }
    } catch {
      // Fall through to friendly fallback
    }
    return isBn ? (fallbackBn || fallbackEn) : fallbackEn;
  }
  return raw || (isBn ? (fallbackBn || fallbackEn) : fallbackEn);
}

function mapPartsListing(id: string, d: Record<string, unknown>): PartsListingRecord {
  const boostExp = toDateOrNull(d.boostExpiresAt);
  const stillBoosted =
    Boolean(d.isFeatured) && (!boostExp || boostExp.getTime() > Date.now());
  const urgentExp = toDateOrNull(d.urgentExpiresAt);
  const stillUrgent =
    Boolean(d.isUrgent) && (!urgentExp || urgentExp.getTime() > Date.now());
  const rawGallery = Array.isArray(d.galleryUrls)
    ? d.galleryUrls.filter((u): u is string => typeof u === 'string' && u.length > 0).slice(0, 5)
    : [];
  const imageUrl = String(d.imageUrl ?? '');
  const extraImageUrl = String(d.extraImageUrl ?? '');
  const galleryUrls =
    rawGallery.length > 0
      ? rawGallery
      : [imageUrl, extraImageUrl].filter(Boolean);
  return {
    id,
    sellerUid: String(d.sellerUid ?? ''),
    sellerName: String(d.sellerName ?? 'Technician'),
    shopName: String(d.shopName ?? ''),
    sellerVerified: Boolean(d.sellerVerified),
    title: String(d.title ?? ''),
    category: (d.category as PartsCategory) || 'display',
    brand: String(d.brand ?? ''),
    model: String(d.model ?? ''),
    condition: (d.condition as PartsCondition) || 'pulled_original',
    priceBdt: Number(d.priceBdt ?? 0),
    negotiable: Boolean(d.negotiable),
    quantity: Number(d.quantity ?? 1),
    warrantyNote: String(d.warrantyNote ?? ''),
    deliveryOption: (d.deliveryOption as PartsDeliveryOption) || 'both',
    division: String(d.division ?? 'Dhaka'),
    district: String(d.district ?? 'Dhaka'),
    upazila: String(d.upazila ?? ''),
    unionName: String(d.unionName ?? ''),
    area: String(d.area ?? ''),
    description: String(d.description ?? ''),
    imageUrl,
    extraImageUrl,
    galleryUrls,
    contactPhone: String(d.contactPhone ?? ''),
    contactWhatsapp: String(d.contactWhatsapp ?? ''),
    hidePhone: Boolean(d.hidePhone),
    callHours: String(d.callHours ?? ''),
    isFeatured: stillBoosted,
    boostExpiresAt: boostExp,
    boostDays: Number(d.boostDays ?? 0),
    isUrgent: stillUrgent,
    urgentExpiresAt: urgentExp,
    bumpedAt: toDateOrNull(d.bumpedAt),
    expiresAt: toDateOrNull(d.expiresAt),
    safeDealEnabled: Boolean(d.safeDealEnabled),
    viewsCount: Number(d.viewsCount ?? 0),
    status: (d.status as PartsListingStatus) || 'active',
    isPaidPost: Boolean(d.isPaidPost),
    feePaidBdt: Number(d.feePaidBdt ?? 0),
    inquiriesCount: Number(d.inquiriesCount ?? 0),
    monthKey: String(d.monthKey ?? getCurrentMonthKey()),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export async function compressPartsImageToDataUrl(
  file: File,
  maxEdge: number = 720,
  maxLength: number = PARTS_LIMITS.imageMaxBytes
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
    let w = Math.max(1, Math.round(img.width * scale));
    let h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable in this browser.');

    for (const quality of [0.76, 0.62, 0.48, 0.36]) {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= maxLength) {
        return dataUrl;
      }
      w = Math.max(240, Math.round(w * 0.8));
      h = Math.max(180, Math.round(h * 0.8));
    }
    throw new Error('Image is still too large after compression. Please pick a smaller photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function subscribeToPartsHubConfig(
  onData: (cfg: PartsHubConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'siteContent', 'partsHubConfig'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_PARTS_HUB_CONFIG);
        return;
      }
      const d = snap.data();
      onData({
        enabled: d.enabled !== false,
        freePostsPerMonth: Math.max(0, Number(d.freePostsPerMonth ?? 5)),
        extraPostFeeBdt: Math.max(0, Number(d.extraPostFeeBdt ?? 30)),
        boost7DaysFeeBdt: Math.max(0, Number(d.boost7DaysFeeBdt ?? 100)),
        boost15DaysFeeBdt: Math.max(0, Number(d.boost15DaysFeeBdt ?? 180)),
        verifiedBadgeFeeBdt: Math.max(0, Number(d.verifiedBadgeFeeBdt ?? 500)),
        urgentFeeBdt: Math.max(0, Number(d.urgentFeeBdt ?? 50)),
        bumpFeeBdt: Math.max(0, Number(d.bumpFeeBdt ?? 20)),
        renewFeeBdt: Math.max(0, Number(d.renewFeeBdt ?? 20)),
        listingExpiryDays: Math.min(180, Math.max(7, Math.floor(Number(d.listingExpiryDays ?? 30)))),
        escrowEnabled: d.escrowEnabled !== false,
        escrowCommissionPercent: Math.min(20, Math.max(0, Number(d.escrowCommissionPercent ?? 3))),
        starterPlanFeeBdt: Math.max(0, Number(d.starterPlanFeeBdt ?? 299)),
        proPlanFeeBdt: Math.max(0, Number(d.proPlanFeeBdt ?? 599)),
        wholesalePlanFeeBdt: Math.max(0, Number(d.wholesalePlanFeeBdt ?? 999)),
        requireAdminApproval: Boolean(d.requireAdminApproval),
        promoBannerText: String(d.promoBannerText ?? ''),
        updatedAt: toDateOrNull(d.updatedAt),
      });
    },
    (err) => {
      console.error('Parts Hub config read fallback:', err);
      onData(DEFAULT_PARTS_HUB_CONFIG);
    }
  );
}

export async function savePartsHubConfigAdmin(
  cfg: Omit<PartsHubConfig, 'updatedAt'>
): Promise<void> {
  const path = 'siteContent/partsHubConfig';
  try {
    await setDoc(doc(db, 'siteContent', 'partsHubConfig'), {
      enabled: Boolean(cfg.enabled),
      freePostsPerMonth: Math.min(100, Math.max(0, Math.floor(Number(cfg.freePostsPerMonth) || 0))),
      extraPostFeeBdt: Math.min(5000, Math.max(0, Number(cfg.extraPostFeeBdt) || 0)),
      boost7DaysFeeBdt: Math.min(5000, Math.max(0, Number(cfg.boost7DaysFeeBdt) || 0)),
      boost15DaysFeeBdt: Math.min(10000, Math.max(0, Number(cfg.boost15DaysFeeBdt) || 0)),
      verifiedBadgeFeeBdt: Math.min(10000, Math.max(0, Number(cfg.verifiedBadgeFeeBdt) || 0)),
      urgentFeeBdt: Math.min(5000, Math.max(0, Number(cfg.urgentFeeBdt) || 0)),
      bumpFeeBdt: Math.min(2000, Math.max(0, Number(cfg.bumpFeeBdt) || 0)),
      renewFeeBdt: Math.min(2000, Math.max(0, Number(cfg.renewFeeBdt) || 0)),
      listingExpiryDays: Math.min(180, Math.max(7, Math.floor(Number(cfg.listingExpiryDays) || 30))),
      escrowEnabled: Boolean(cfg.escrowEnabled),
      escrowCommissionPercent: Math.min(20, Math.max(0, Number(cfg.escrowCommissionPercent) || 0)),
      starterPlanFeeBdt: Math.min(20000, Math.max(0, Number(cfg.starterPlanFeeBdt) || 0)),
      proPlanFeeBdt: Math.min(50000, Math.max(0, Number(cfg.proPlanFeeBdt) || 0)),
      wholesalePlanFeeBdt: Math.min(100000, Math.max(0, Number(cfg.wholesalePlanFeeBdt) || 0)),
      requireAdminApproval: Boolean(cfg.requireAdminApproval),
      promoBannerText: String(cfg.promoBannerText || '').trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeToActivePartsListings(
  onData: (items: PartsListingRecord[]) => void,
  maxItems = 150
): Unsubscribe {
  const q = query(
    collection(db, 'partsListings'),
    where('status', '==', 'active'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const nowMs = Date.now();
      const list = snap.docs
        .map((docSnap) => mapPartsListing(docSnap.id, docSnap.data()))
        .filter((item) => !item.expiresAt || item.expiresAt.getTime() > nowMs);
      list.sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        if (Boolean(a.isUrgent) !== Boolean(b.isUrgent)) return a.isUrgent ? -1 : 1;
        const at = (a.bumpedAt ?? a.createdAt)?.getTime() ?? 0;
        const bt = (b.bumpedAt ?? b.createdAt)?.getTime() ?? 0;
        return bt - at;
      });
      onData(list);
    },
    (err) => {
      console.error('Parts Hub active listings error:', err);
      onData([]);
    }
  );
}

export function subscribeToMyPartsListings(
  uid: string,
  onData: (items: PartsListingRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsListings'),
    where('sellerUid', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((docSnap) =>
        mapPartsListing(docSnap.id, docSnap.data())
      );
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'partsListings')
  );
}

export function subscribeToAllPartsListingsAdmin(
  onData: (items: PartsListingRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsListings'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapPartsListing(d.id, d.data())));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'partsListings')
  );
}

export interface CreatePartsListingInput {
  sellerUid: string;
  sellerName: string;
  shopName: string;
  sellerVerified: boolean;
  isAdminUser: boolean;
  title: string;
  category: PartsCategory;
  brand: string;
  model: string;
  condition: PartsCondition;
  priceBdt: number;
  negotiable: boolean;
  quantity: number;
  warrantyNote: string;
  deliveryOption: PartsDeliveryOption;
  division: string;
  district: string;
  upazila?: string;
  unionName?: string;
  area: string;
  description: string;
  imageUrl: string;
  extraImageUrl: string;
  galleryUrls?: string[];
  safeDealEnabled?: boolean;
  expiryDays?: number;
  contactPhone: string;
  contactWhatsapp: string;
  hidePhone: boolean;
  callHours: string;
  feeToPayBdt: number;
  requireAdminApproval: boolean;
}

export async function createPartsListing(
  input: CreatePartsListingInput
): Promise<string> {
  const listingId = makeSafeId('part');
  const listingRef = doc(db, 'partsListings', listingId);
  const fee = input.isAdminUser ? 0 : Math.max(0, Number(input.feeToPayBdt) || 0);

  // Sync live admin-approval setting and verification status so stale client state never triggers permission-denied
  let liveRequiresApproval = input.requireAdminApproval;
  let liveSellerVerified = Boolean(input.sellerVerified || input.isAdminUser);
  if (!input.isAdminUser) {
    try {
      const cfgSnap = await getDoc(doc(db, 'siteContent', 'partsHubConfig'));
      if (cfgSnap.exists()) {
        liveRequiresApproval = Boolean(cfgSnap.data().requireAdminApproval);
      } else {
        liveRequiresApproval = false;
      }
    } catch {
      // Keep client-provided flag if offline/read fails
    }
    if (liveSellerVerified) {
      try {
        const verSnap = await getDoc(doc(db, 'partsSellerVerifications', input.sellerUid));
        liveSellerVerified = verSnap.exists() && verSnap.data().status === 'verified';
      } catch {
        liveSellerVerified = false;
      }
    }
  }

  const status: PartsListingStatus =
    !input.isAdminUser && liveRequiresApproval ? 'pending_review' : 'active';

  const cleanPhone = input.hidePhone ? '' : input.contactPhone.trim().slice(0, PARTS_LIMITS.phoneMax);
  const cleanWa = input.hidePhone ? '' : input.contactWhatsapp.trim().slice(0, PARTS_LIMITS.phoneMax);
  const gallery = (
    input.galleryUrls && input.galleryUrls.length > 0
      ? input.galleryUrls
      : [input.imageUrl, input.extraImageUrl]
  )
    .map((u) => (u || '').trim().slice(0, 150000))
    .filter(
      (u) =>
        u.startsWith('https://') ||
        u.startsWith('data:image/jpeg;base64,') ||
        u.startsWith('data:image/jpg;base64,') ||
        u.startsWith('data:image/png;base64,') ||
        u.startsWith('data:image/webp;base64,')
    )
    .slice(0, 5);
  const expDays = Math.min(180, Math.max(7, Math.floor(Number(input.expiryDays ?? 30))));
  const expiresAt = Timestamp.fromMillis(Date.now() + expDays * 24 * 60 * 60 * 1000);

  const rawSellerName = input.sellerName.trim().slice(0, PARTS_LIMITS.sellerNameMax);
  const cleanSellerName = rawSellerName.length >= 2 ? rawSellerName : 'Technician';
  const rawDivision = input.division.trim().slice(0, 40);
  const cleanDivision = rawDivision.length >= 2 ? rawDivision : 'Dhaka';
  const rawDistrict = input.district.trim().slice(0, 40);
  const cleanDistrict = rawDistrict.length >= 2 ? rawDistrict : 'Dhaka';
  const cleanBrand = input.brand.trim().slice(0, PARTS_LIMITS.brandMax) || 'Universal';

  const payload = {
    sellerUid: input.sellerUid,
    sellerName: cleanSellerName,
    shopName: input.shopName.trim().slice(0, PARTS_LIMITS.shopNameMax),
    sellerVerified: liveSellerVerified,
    title: input.title.trim().slice(0, PARTS_LIMITS.titleMax),
    category: input.category,
    brand: cleanBrand,
    model: input.model.trim().slice(0, PARTS_LIMITS.modelMax),
    condition: input.condition,
    priceBdt: Math.max(0, Math.min(500000, Math.round(Number(input.priceBdt) || 0))),
    negotiable: Boolean(input.negotiable),
    quantity: Math.max(1, Math.min(10000, Math.floor(Number(input.quantity) || 1))),
    warrantyNote: input.warrantyNote.trim().slice(0, PARTS_LIMITS.warrantyMax),
    deliveryOption: input.deliveryOption,
    division: cleanDivision,
    district: cleanDistrict,
    upazila: (input.upazila ?? '').trim().slice(0, 60),
    unionName: (input.unionName ?? '').trim().slice(0, 60),
    area: input.area.trim().slice(0, PARTS_LIMITS.areaMax),
    description: input.description.trim().slice(0, PARTS_LIMITS.descriptionMax),
    imageUrl: gallery[0] || '',
    extraImageUrl: gallery[1] || '',
    galleryUrls: gallery,
    contactPhone: cleanPhone,
    contactWhatsapp: cleanWa,
    hidePhone: Boolean(input.hidePhone),
    callHours: input.callHours.trim().slice(0, PARTS_LIMITS.callHoursMax),
    isFeatured: false,
    boostExpiresAt: null,
    boostDays: 0,
    isUrgent: false,
    urgentExpiresAt: null,
    bumpedAt: serverTimestamp(),
    expiresAt,
    safeDealEnabled: Boolean(input.safeDealEnabled),
    viewsCount: 0,
    status,
    isPaidPost: fee > 0,
    feePaidBdt: fee,
    inquiriesCount: 0,
    monthKey: getCurrentMonthKey(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (fee > 0) {
      const walletRef = doc(db, 'wallets', input.sellerUid);
      await runTransaction(db, async (tx) => {
        const walletSnap = await tx.get(walletRef);
        if (!walletSnap.exists()) {
          throw new Error('Wallet balance not found. Please top up your wallet first.');
        }
        const currentBal = Number(walletSnap.data().balanceBdt ?? 0);
        const currentSpent = Number(walletSnap.data().totalSpentBdt ?? 0);
        if (currentBal < fee) {
          throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${currentBal}).`);
        }
        tx.update(walletRef, {
          balanceBdt: currentBal - fee,
          totalSpentBdt: currentSpent + fee,
          lastSpendRef: listingId,
          updatedAt: serverTimestamp(),
        });
        tx.set(listingRef, payload);
      });
    } else {
      await setDoc(listingRef, payload);
    }
    return listingId;
  } catch (err) {
    if (err instanceof Error && (err.message.includes('wallet') || err.message.includes('Insufficient'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, `partsListings/${listingId}`);
  }
}

export async function updatePartsListingOwner(
  listingId: string,
  updates: Partial<
    Pick<
      PartsListingRecord,
      | 'title'
      | 'category'
      | 'brand'
      | 'model'
      | 'condition'
      | 'priceBdt'
      | 'negotiable'
      | 'quantity'
      | 'warrantyNote'
      | 'deliveryOption'
      | 'division'
      | 'district'
      | 'upazila'
      | 'unionName'
      | 'area'
      | 'description'
      | 'imageUrl'
      | 'extraImageUrl'
      | 'galleryUrls'
      | 'safeDealEnabled'
      | 'contactPhone'
      | 'contactWhatsapp'
      | 'hidePhone'
      | 'callHours'
      | 'shopName'
      | 'sellerName'
      | 'status'
    >
  >
): Promise<void> {
  const path = `partsListings/${listingId}`;
  const cleanUpdates: Record<string, unknown> = { ...updates };
  if (typeof cleanUpdates.sellerName === 'string') {
    const trimmed = cleanUpdates.sellerName.trim().slice(0, PARTS_LIMITS.sellerNameMax);
    cleanUpdates.sellerName = trimmed.length >= 2 ? trimmed : 'Technician';
  }
  if (typeof cleanUpdates.brand === 'string') {
    cleanUpdates.brand = cleanUpdates.brand.trim().slice(0, PARTS_LIMITS.brandMax) || 'Universal';
  }
  if (typeof cleanUpdates.division === 'string') {
    const trimmed = cleanUpdates.division.trim().slice(0, 40);
    cleanUpdates.division = trimmed.length >= 2 ? trimmed : 'Dhaka';
  }
  if (typeof cleanUpdates.district === 'string') {
    const trimmed = cleanUpdates.district.trim().slice(0, 40);
    cleanUpdates.district = trimmed.length >= 2 ? trimmed : 'Dhaka';
  }
  if (Array.isArray(cleanUpdates.galleryUrls)) {
    const cleanGallery = cleanUpdates.galleryUrls
      .map((u) => String(u || '').trim().slice(0, 150000))
      .filter(
        (u) =>
          u.startsWith('https://') ||
          u.startsWith('data:image/jpeg;base64,') ||
          u.startsWith('data:image/jpg;base64,') ||
          u.startsWith('data:image/png;base64,') ||
          u.startsWith('data:image/webp;base64,')
      )
      .slice(0, 5);
    cleanUpdates.galleryUrls = cleanGallery;
    cleanUpdates.imageUrl = cleanGallery[0] || '';
    cleanUpdates.extraImageUrl = cleanGallery[1] || '';
  }
  try {
    await updateDoc(doc(db, 'partsListings', listingId), {
      ...cleanUpdates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function boostPartsListingWithWallet(
  listingId: string,
  uid: string,
  days: 7 | 15,
  feeBdt: number
): Promise<void> {
  const listingRef = doc(db, 'partsListings', listingId);
  const expiresAt = Timestamp.fromMillis(Date.now() + days * 24 * 60 * 60 * 1000);
  const fee = Math.max(0, Number(feeBdt) || 0);
  try {
    if (fee === 0) {
      await updateDoc(listingRef, {
        isFeatured: true,
        boostDays: days,
        boostExpiresAt: expiresAt,
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const walletRef = doc(db, 'wallets', uid);
    await runTransaction(db, async (tx) => {
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) {
        throw new Error('Wallet balance not found. Please add funds to your wallet first.');
      }
      const currentBal = Number(walletSnap.data().balanceBdt ?? 0);
      const currentSpent = Number(walletSnap.data().totalSpentBdt ?? 0);
      if (currentBal < fee) {
        throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${currentBal}).`);
      }
      tx.update(walletRef, {
        balanceBdt: currentBal - fee,
        totalSpentBdt: currentSpent + fee,
        lastSpendRef: `${listingId}_boost`,
        updatedAt: serverTimestamp(),
      });
      tx.update(listingRef, {
        isFeatured: true,
        boostDays: days,
        boostExpiresAt: expiresAt,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Wallet') || err.message.includes('Insufficient'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.UPDATE, `partsListings/${listingId}`);
  }
}

export async function deletePartsListing(listingId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'partsListings', listingId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `partsListings/${listingId}`);
  }
}

export async function adminUpdatePartsListing(
  listingId: string,
  updates: {
    status?: PartsListingStatus;
    isFeatured?: boolean;
    boostDays?: number;
    sellerVerified?: boolean;
  }
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.sellerVerified !== undefined) payload.sellerVerified = updates.sellerVerified;
    if (updates.isFeatured !== undefined) {
      payload.isFeatured = updates.isFeatured;
      if (updates.isFeatured) {
        const d = updates.boostDays ?? 7;
        payload.boostDays = d;
        payload.boostExpiresAt = Timestamp.fromMillis(Date.now() + d * 86400000);
      } else {
        payload.boostDays = 0;
        payload.boostExpiresAt = null;
      }
    }
    await updateDoc(doc(db, 'partsListings', listingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsListings/${listingId}`);
  }
}

// Seller Verification Requests
export function subscribeToMySellerVerification(
  uid: string,
  onData: (rec: PartsSellerVerificationRecord | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'partsSellerVerifications', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        id: snap.id,
        uid: String(d.uid ?? uid),
        ownerName: String(d.ownerName ?? ''),
        shopName: String(d.shopName ?? ''),
        division: String(d.division ?? ''),
        district: String(d.district ?? ''),
        upazila: String(d.upazila ?? ''),
        unionName: String(d.unionName ?? ''),
        marketArea: String(d.marketArea ?? ''),
        phone: String(d.phone ?? ''),
        backupPhone: String(d.backupPhone ?? ''),
        nidNumber: String(d.nidNumber ?? ''),
        tradeLicenseNumber: String(d.tradeLicenseNumber ?? ''),
        hasNidFront: Boolean(d.hasNidFront),
        hasNidBack: Boolean(d.hasNidBack),
        hasTradeLicense: Boolean(d.hasTradeLicense),
        hasShopPhoto: Boolean(d.hasShopPhoto),
        hasOwnerSelfie: Boolean(d.hasOwnerSelfie),
        docCount: Number(d.docCount ?? 0),
        note: String(d.note ?? ''),
        status: (d.status as 'pending' | 'verified' | 'rejected') || 'pending',
        adminNote: String(d.adminNote ?? ''),
        feePaidBdt: Number(d.feePaidBdt ?? 0),
        createdAt: toDateOrNull(d.createdAt),
        updatedAt: toDateOrNull(d.updatedAt),
      });
    },
    (err) => {
      console.error('Seller verification read error:', err);
      onData(null);
    }
  );
}

export function subscribeToAllSellerVerificationsAdmin(
  onData: (items: PartsSellerVerificationRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsSellerVerifications'),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            uid: String(d.uid ?? docSnap.id),
            ownerName: String(d.ownerName ?? ''),
            shopName: String(d.shopName ?? ''),
            division: String(d.division ?? ''),
            district: String(d.district ?? ''),
            upazila: String(d.upazila ?? ''),
            unionName: String(d.unionName ?? ''),
            marketArea: String(d.marketArea ?? ''),
            phone: String(d.phone ?? ''),
            backupPhone: String(d.backupPhone ?? ''),
            nidNumber: String(d.nidNumber ?? ''),
            tradeLicenseNumber: String(d.tradeLicenseNumber ?? ''),
            hasNidFront: Boolean(d.hasNidFront),
            hasNidBack: Boolean(d.hasNidBack),
            hasTradeLicense: Boolean(d.hasTradeLicense),
            hasShopPhoto: Boolean(d.hasShopPhoto),
            hasOwnerSelfie: Boolean(d.hasOwnerSelfie),
            docCount: Number(d.docCount ?? 0),
            note: String(d.note ?? ''),
            status: (d.status as 'pending' | 'verified' | 'rejected') || 'pending',
            adminNote: String(d.adminNote ?? ''),
            feePaidBdt: Number(d.feePaidBdt ?? 0),
            createdAt: toDateOrNull(d.createdAt),
            updatedAt: toDateOrNull(d.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'partsSellerVerifications')
  );
}

export interface KycFilePayload {
  fileName: string;
  mimeType: PartsKycMimeType;
  dataUrl: string;
  sizeBytes: number;
}

export async function processKycFileToPayload(file: File): Promise<KycFilePayload> {
  const safeName = (file.name || 'document').replace(/[^a-zA-Z0-9._\- ]/g, '_').slice(0, 120);

  if (file.type === 'application/pdf') {
    if (file.size > PARTS_LIMITS.kycPdfMaxBytes) {
      throw new Error(
        'PDF file must be under 500 KB. Please compress the PDF or upload a clear mobile photo (JPG/PNG).'
      );
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read the selected PDF file.'));
      reader.readAsDataURL(file);
    });
    if (!dataUrl.startsWith('data:application/pdf;base64,')) {
      throw new Error('Invalid PDF format. Please upload a valid PDF or clear photo.');
    }
    if (dataUrl.length > PARTS_LIMITS.kycDataUrlMaxBytes) {
      throw new Error('Encoded PDF is too large. Please upload a smaller PDF or a clear photo.');
    }
    return {
      fileName: safeName,
      mimeType: 'application/pdf',
      dataUrl,
      sizeBytes: dataUrl.length,
    };
  }

  if (
    file.type === 'image/jpeg' ||
    file.type === 'image/jpg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp'
  ) {
    // High-legibility compression so NID text & Trade License numbers remain crisp and readable
    const dataUrl = await compressPartsImageToDataUrl(
      file,
      1400,
      PARTS_LIMITS.kycDataUrlMaxBytes
    );
    return {
      fileName: safeName.replace(/\.[^.]+$/, '') + '.jpg',
      mimeType: 'image/jpeg',
      dataUrl,
      sizeBytes: dataUrl.length,
    };
  }

  throw new Error('Please upload a clear photo (JPG, PNG, WebP) or a PDF under 500 KB.');
}

export async function fetchVerificationDocuments(
  uid: string
): Promise<Partial<Record<PartsKycDocType, PartsVerificationDocRecord>>> {
  const path = `partsSellerVerifications/${uid}/documents`;
  try {
    const snap = await getDocs(collection(db, 'partsSellerVerifications', uid, 'documents'));
    const out: Partial<Record<PartsKycDocType, PartsVerificationDocRecord>> = {};
    snap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      const docType = docSnap.id as PartsKycDocType;
      out[docType] = {
        id: docType,
        uid: String(d.uid ?? uid),
        docType,
        fileName: String(d.fileName ?? docType),
        mimeType: (d.mimeType as PartsKycMimeType) || 'image/jpeg',
        dataUrl: String(d.dataUrl ?? ''),
        sizeBytes: Number(d.sizeBytes ?? 0),
        uploadedAt: toDateOrNull(d.uploadedAt),
      };
    });
    return out;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function uploadVerificationDocument(
  uid: string,
  docType: PartsKycDocType,
  payload: KycFilePayload
): Promise<void> {
  const path = `partsSellerVerifications/${uid}/documents/${docType}`;
  try {
    await setDoc(doc(db, 'partsSellerVerifications', uid, 'documents', docType), {
      uid,
      docType,
      fileName: payload.fileName.slice(0, 120),
      mimeType: payload.mimeType,
      dataUrl: payload.dataUrl,
      sizeBytes: payload.dataUrl.length,
      uploadedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteAllVerificationDocumentsAdmin(uid: string): Promise<void> {
  const path = `partsSellerVerifications/${uid}/documents`;
  try {
    const snap = await getDocs(collection(db, 'partsSellerVerifications', uid, 'documents'));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    await updateDoc(doc(db, 'partsSellerVerifications', uid), {
      hasNidFront: false,
      hasNidBack: false,
      hasTradeLicense: false,
      hasShopPhoto: false,
      hasOwnerSelfie: false,
      docCount: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function submitSellerVerificationRequest(input: {
  uid: string;
  ownerName: string;
  shopName: string;
  division: string;
  district: string;
  upazila?: string;
  unionName?: string;
  marketArea: string;
  phone: string;
  backupPhone?: string;
  nidNumber?: string;
  tradeLicenseNumber?: string;
  hasNidFront?: boolean;
  hasNidBack?: boolean;
  hasTradeLicense?: boolean;
  hasShopPhoto?: boolean;
  hasOwnerSelfie?: boolean;
  docCount?: number;
  note: string;
  feeBdt: number;
  pendingFiles?: Partial<Record<PartsKycDocType, KycFilePayload>>;
}): Promise<void> {
  const verifRef = doc(db, 'partsSellerVerifications', input.uid);
  const fee = Math.max(0, Number(input.feeBdt) || 0);
  try {
    const metaFields = {
      ownerName: input.ownerName.trim().slice(0, 80),
      shopName: input.shopName.trim().slice(0, 100),
      division: input.division.trim().slice(0, 40),
      district: input.district.trim().slice(0, 40),
      upazila: (input.upazila ?? '').trim().slice(0, 60),
      unionName: (input.unionName ?? '').trim().slice(0, 60),
      marketArea: input.marketArea.trim().slice(0, 120),
      phone: input.phone.trim().slice(0, 25),
      backupPhone: (input.backupPhone ?? '').trim().slice(0, 25),
      nidNumber: (input.nidNumber ?? '').trim().slice(0, 40),
      tradeLicenseNumber: (input.tradeLicenseNumber ?? '').trim().slice(0, 60),
      hasNidFront: Boolean(input.hasNidFront),
      hasNidBack: Boolean(input.hasNidBack),
      hasTradeLicense: Boolean(input.hasTradeLicense),
      hasShopPhoto: Boolean(input.hasShopPhoto),
      hasOwnerSelfie: Boolean(input.hasOwnerSelfie),
      docCount: Math.max(0, Math.min(5, Math.floor(Number(input.docCount ?? 0)))),
      note: input.note.trim().slice(0, 300),
    };

    const existing = await getDoc(verifRef);
    if (existing.exists()) {
      await updateDoc(verifRef, {
        ...metaFields,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = {
        uid: input.uid,
        ...metaFields,
        status: 'pending',
        adminNote: '',
        feePaidBdt: fee,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (fee > 0) {
        const walletRef = doc(db, 'wallets', input.uid);
        await runTransaction(db, async (tx) => {
          const walletSnap = await tx.get(walletRef);
          if (!walletSnap.exists()) {
            throw new Error('Wallet balance not found. Please top up first.');
          }
          const curBal = Number(walletSnap.data().balanceBdt ?? 0);
          const curSpent = Number(walletSnap.data().totalSpentBdt ?? 0);
          if (curBal < fee) {
            throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${curBal}).`);
          }
          tx.update(walletRef, {
            balanceBdt: curBal - fee,
            totalSpentBdt: curSpent + fee,
            lastSpendRef: `verify_${input.uid}`,
            updatedAt: serverTimestamp(),
          });
          tx.set(verifRef, data);
        });
      } else {
        await setDoc(verifRef, data);
      }
    }

    // Upload newly selected KYC files into private owner/admin-only subcollection
    if (input.pendingFiles) {
      const entries = Object.entries(input.pendingFiles) as Array<
        [PartsKycDocType, KycFilePayload | undefined]
      >;
      for (const [docType, payload] of entries) {
        if (payload) {
          await uploadVerificationDocument(input.uid, docType, payload);
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Wallet') || err.message.includes('Insufficient'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `partsSellerVerifications/${input.uid}`);
  }
}

export async function adminResolveSellerVerification(
  uid: string,
  status: 'verified' | 'rejected',
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsSellerVerifications', uid), {
      status,
      adminNote: adminNote.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
    // Sync sellerVerified flag onto existing listings for this seller
    const snap = await getDocs(
      query(collection(db, 'partsListings'), where('sellerUid', '==', uid), limit(50))
    );
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.docs.forEach((docSnap) => {
        batch.update(docSnap.ref, {
          sellerVerified: status === 'verified',
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsSellerVerifications/${uid}`);
  }
}

// Reports
export async function submitPartsReport(input: {
  listingId: string;
  listingTitle: string;
  reporterUid: string;
  reason: PartsReportReason;
  details: string;
}): Promise<void> {
  const reportId = makeSafeId('rep');
  try {
    await setDoc(doc(db, 'partsReports', reportId), {
      listingId: input.listingId,
      listingTitle: input.listingTitle.trim().slice(0, 140),
      reporterUid: input.reporterUid,
      reason: input.reason,
      details: input.details.trim().slice(0, PARTS_LIMITS.reportDetailsMax),
      status: 'open',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `partsReports/${reportId}`);
  }
}

export function subscribeToPartsReportsAdmin(
  onData: (items: PartsReportRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsReports'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            listingId: String(d.listingId ?? ''),
            listingTitle: String(d.listingTitle ?? ''),
            reporterUid: String(d.reporterUid ?? ''),
            reason: (d.reason as PartsReportReason) || 'other',
            details: String(d.details ?? ''),
            status: (d.status as 'open' | 'resolved' | 'dismissed') || 'open',
            adminNote: String(d.adminNote ?? ''),
            createdAt: toDateOrNull(d.createdAt),
            updatedAt: toDateOrNull(d.updatedAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'partsReports')
  );
}

export async function adminResolvePartsReport(
  reportId: string,
  status: 'resolved' | 'dismissed',
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsReports', reportId), {
      status,
      adminNote: adminNote.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsReports/${reportId}`);
  }
}

// Favorites
export function subscribeToMyPartsFavorites(
  uid: string,
  onData: (ids: Set<string>) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsFavorites'),
    where('uid', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const s = new Set<string>();
      snap.docs.forEach((d) => s.add(String(d.data().listingId ?? '')));
      onData(s);
    },
    (err) => {
      console.error('Favorites read error:', err);
      onData(new Set());
    }
  );
}

export async function togglePartsFavorite(
  uid: string,
  listingId: string,
  currentlySaved: boolean
): Promise<void> {
  const favId = `${uid}_${listingId}`;
  const ref = doc(db, 'partsFavorites', favId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        uid,
        listingId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `partsFavorites/${favId}`);
  }
}

// In-App Buyer <-> Seller Chat Threads
export function subscribeToMyPartsThreads(
  uid: string,
  onData: (threads: PartsThreadRecord[]) => void
): Unsubscribe {
  const buyerQ = query(
    collection(db, 'partsThreads'),
    where('buyerUid', '==', uid),
    limit(50)
  );
  const sellerQ = query(
    collection(db, 'partsThreads'),
    where('sellerUid', '==', uid),
    limit(50)
  );

  let buyerList: PartsThreadRecord[] = [];
  let sellerList: PartsThreadRecord[] = [];

  const emit = () => {
    const map = new Map<string, PartsThreadRecord>();
    [...buyerList, ...sellerList].forEach((t) => map.set(t.id, t));
    const merged = Array.from(map.values()).sort(
      (a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0)
    );
    onData(merged);
  };

  const mapThread = (id: string, d: Record<string, unknown>): PartsThreadRecord => ({
    id,
    listingId: String(d.listingId ?? ''),
    listingTitle: String(d.listingTitle ?? ''),
    listingPriceBdt: Number(d.listingPriceBdt ?? 0),
    listingDistrict: String(d.listingDistrict ?? ''),
    buyerUid: String(d.buyerUid ?? ''),
    buyerName: String(d.buyerName ?? 'Buyer'),
    sellerUid: String(d.sellerUid ?? ''),
    sellerName: String(d.sellerName ?? 'Seller'),
    lastMessage: String(d.lastMessage ?? ''),
    lastSenderUid: String(d.lastSenderUid ?? ''),
    unreadByBuyer: Boolean(d.unreadByBuyer),
    unreadBySeller: Boolean(d.unreadBySeller),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  });

  const u1 = onSnapshot(
    buyerQ,
    (snap) => {
      buyerList = snap.docs.map((d) => mapThread(d.id, d.data()));
      emit();
    },
    (err) => console.error('Buyer threads error:', err)
  );

  const u2 = onSnapshot(
    sellerQ,
    (snap) => {
      sellerList = snap.docs.map((d) => mapThread(d.id, d.data()));
      emit();
    },
    (err) => console.error('Seller threads error:', err)
  );

  return () => {
    u1();
    u2();
  };
}

export async function openOrCreatePartsThread(input: {
  listing: PartsListingRecord;
  buyerUid: string;
  buyerName: string;
}): Promise<string> {
  const threadId = `${input.listing.id}_${input.buyerUid}`;
  const ref = doc(db, 'partsThreads', threadId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        listingId: input.listing.id,
        listingTitle: input.listing.title.slice(0, 140),
        listingPriceBdt: input.listing.priceBdt,
        listingDistrict: input.listing.district.slice(0, 40),
        buyerUid: input.buyerUid,
        buyerName: input.buyerName.trim().slice(0, 80) || 'Buyer',
        sellerUid: input.listing.sellerUid,
        sellerName: (input.listing.shopName || input.listing.sellerName || 'Seller').trim().slice(0, 80),
        lastMessage: '',
        lastSenderUid: '',
        unreadByBuyer: false,
        unreadBySeller: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // Increment inquiry counter best-effort
      updateDoc(doc(db, 'partsListings', input.listing.id), {
        inquiriesCount: increment(1),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }
    return threadId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `partsThreads/${threadId}`);
  }
}

export function subscribeToPartsMessages(
  threadId: string,
  onData: (messages: PartsMessageRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsThreads', threadId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            threadId: String(d.threadId ?? threadId),
            senderUid: String(d.senderUid ?? ''),
            senderName: String(d.senderName ?? 'User'),
            text: String(d.text ?? ''),
            createdAt: toDateOrNull(d.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `partsThreads/${threadId}/messages`)
  );
}

export async function sendPartsMessage(input: {
  thread: PartsThreadRecord;
  senderUid: string;
  senderName: string;
  text: string;
}): Promise<void> {
  const cleanText = input.text.trim().slice(0, PARTS_LIMITS.messageMax);
  if (!cleanText) return;
  const isBuyer = input.senderUid === input.thread.buyerUid;
  try {
    await addDoc(collection(db, 'partsThreads', input.thread.id, 'messages'), {
      threadId: input.thread.id,
      senderUid: input.senderUid,
      senderName: input.senderName.trim().slice(0, 80) || 'User',
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'partsThreads', input.thread.id), {
      lastMessage: cleanText.slice(0, 300),
      lastSenderUid: input.senderUid,
      unreadByBuyer: !isBuyer,
      unreadBySeller: isBuyer,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `partsThreads/${input.thread.id}/messages`);
  }
}

export async function markPartsThreadRead(
  thread: PartsThreadRecord,
  uid: string
): Promise<void> {
  const isBuyer = uid === thread.buyerUid;
  if (isBuyer && !thread.unreadByBuyer) return;
  if (!isBuyer && !thread.unreadBySeller) return;
  try {
    await updateDoc(doc(db, 'partsThreads', thread.id), {
      unreadByBuyer: isBuyer ? false : thread.unreadByBuyer,
      unreadBySeller: isBuyer ? thread.unreadBySeller : false,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

function getSellerProfileStorageKey(uid: string): string {
  return `unlocka2z_parts_seller_profile_${uid}`;
}

function sanitizeSellerProfilePayload(
  input: Omit<PartsSellerProfileRecord, 'updatedAt'>
): Omit<PartsSellerProfileRecord, 'updatedAt'> {
  const validDelivery: PartsDeliveryOption =
    input.deliveryOption === 'pickup_only' ||
    input.deliveryOption === 'courier_cod' ||
    input.deliveryOption === 'both'
      ? input.deliveryOption
      : 'both';
  const division = (input.division || 'Dhaka').trim().slice(0, 40) || 'Dhaka';
  const district = (input.district || 'Dhaka').trim().slice(0, 40) || 'Dhaka';
  return {
    uid: input.uid,
    sellerName: (input.sellerName || '').trim().slice(0, PARTS_LIMITS.sellerNameMax),
    shopName: (input.shopName || '').trim().slice(0, PARTS_LIMITS.shopNameMax),
    division,
    district,
    upazila: (input.upazila || '').trim().slice(0, 60),
    unionName: (input.unionName || '').trim().slice(0, 60),
    area: (input.area || '').trim().slice(0, PARTS_LIMITS.areaMax),
    contactPhone: (input.contactPhone || '').trim().slice(0, PARTS_LIMITS.phoneMax),
    contactWhatsapp: (input.contactWhatsapp || '').trim().slice(0, PARTS_LIMITS.phoneMax),
    hidePhone: Boolean(input.hidePhone),
    callHours: (input.callHours || '').trim().slice(0, PARTS_LIMITS.callHoursMax),
    deliveryOption: validDelivery,
  };
}

export function readSavedPartsSellerProfileCache(
  uid: string
): PartsSellerProfileRecord | null {
  if (!uid || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getSellerProfileStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PartsSellerProfileRecord>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.district !== 'string' || parsed.district.trim().length < 2) {
      return null;
    }
    return {
      ...sanitizeSellerProfilePayload({
        uid,
        sellerName: String(parsed.sellerName || ''),
        shopName: String(parsed.shopName || ''),
        division: String(parsed.division || 'Dhaka'),
        district: String(parsed.district || 'Dhaka'),
        upazila: String(parsed.upazila || ''),
        unionName: String(parsed.unionName || ''),
        area: String(parsed.area || ''),
        contactPhone: String(parsed.contactPhone || ''),
        contactWhatsapp: String(parsed.contactWhatsapp || ''),
        hidePhone: parsed.hidePhone !== false,
        callHours: String(parsed.callHours || '10 AM - 9 PM'),
        deliveryOption:
          parsed.deliveryOption === 'pickup_only' ||
          parsed.deliveryOption === 'courier_cod' ||
          parsed.deliveryOption === 'both'
            ? parsed.deliveryOption
            : 'both',
      }),
      updatedAt: null,
    };
  } catch {
    return null;
  }
}

export async function fetchPartsSellerProfile(
  uid: string
): Promise<PartsSellerProfileRecord | null> {
  if (!uid) return null;
  try {
    const snap = await getDoc(doc(db, 'partsSellerProfiles', uid));
    if (!snap.exists()) return readSavedPartsSellerProfileCache(uid);
    const d = snap.data() as Record<string, unknown>;
    const normalized = sanitizeSellerProfilePayload({
      uid,
      sellerName: String(d.sellerName || ''),
      shopName: String(d.shopName || ''),
      division: String(d.division || 'Dhaka'),
      district: String(d.district || 'Dhaka'),
      upazila: String(d.upazila || ''),
      unionName: String(d.unionName || ''),
      area: String(d.area || ''),
      contactPhone: String(d.contactPhone || ''),
      contactWhatsapp: String(d.contactWhatsapp || ''),
      hidePhone: d.hidePhone !== false,
      callHours: String(d.callHours || '10 AM - 9 PM'),
      deliveryOption:
        d.deliveryOption === 'pickup_only' ||
        d.deliveryOption === 'courier_cod' ||
        d.deliveryOption === 'both'
          ? d.deliveryOption
          : 'both',
    });
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          getSellerProfileStorageKey(uid),
          JSON.stringify(normalized)
        );
      } catch {
        // Ignore storage quota errors
      }
    }
    return {
      ...normalized,
      updatedAt: toDateOrNull(d.updatedAt),
    };
  } catch {
    return readSavedPartsSellerProfileCache(uid);
  }
}

export async function savePartsSellerProfile(
  input: Omit<PartsSellerProfileRecord, 'updatedAt'>
): Promise<PartsSellerProfileRecord> {
  const clean = sanitizeSellerProfilePayload(input);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        getSellerProfileStorageKey(clean.uid),
        JSON.stringify(clean)
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  try {
    await setDoc(doc(db, 'partsSellerProfiles', clean.uid), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `partsSellerProfiles/${clean.uid}`);
  }
  return {
    ...clean,
    updatedAt: new Date(),
  };
}

