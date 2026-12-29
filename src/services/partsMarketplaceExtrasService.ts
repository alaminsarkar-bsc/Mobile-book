import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  PARTS_MEMBERSHIP_PLANS,
  type PartsBannerPlacement,
  type PartsCategory,
  type PartsPlanId,
  type PartsSafeDealRecord,
  type PartsSafeDealStatus,
  type PartsSavedAlertRecord,
  type PartsSellerMembershipRecord,
  type PartsSellerReviewRecord,
  type PartsSponsorBannerRecord,
  type PartsWantedRequestRecord,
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

// ------------------------------------------------------------------
// Listing Upgrades: Urgent Badge, Bump Up, Renew, Free Boost Credit, Views
// ------------------------------------------------------------------

export async function boostListingWithMembershipCredit(
  listingId: string,
  uid: string
): Promise<void> {
  const listingRef = doc(db, 'partsListings', listingId);
  const memberRef = doc(db, 'partsSellerMemberships', uid);
  const expiresAt = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
  try {
    await runTransaction(db, async (tx) => {
      const mSnap = await tx.get(memberRef);
      if (!mSnap.exists()) {
        throw new Error('No active shop membership plan found.');
      }
      const md = mSnap.data();
      const remaining = Number(md.freeBoostsRemaining ?? 0);
      if (md.status !== 'active' || remaining < 1) {
        throw new Error('No free boost credits remaining on your membership.');
      }
      tx.update(memberRef, {
        freeBoostsRemaining: remaining - 1,
        updatedAt: serverTimestamp(),
      });
      tx.update(listingRef, {
        isFeatured: true,
        boostDays: 7,
        boostExpiresAt: expiresAt,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('boost')) throw err;
    handleFirestoreError(err, OperationType.UPDATE, `partsListings/${listingId}`);
  }
}

export async function markPartsListingUrgentWithWallet(
  listingId: string,
  uid: string,
  feeBdt: number
): Promise<void> {
  const listingRef = doc(db, 'partsListings', listingId);
  const urgentExpiresAt = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const fee = Math.max(0, Number(feeBdt) || 0);
  try {
    if (fee === 0) {
      await updateDoc(listingRef, {
        isUrgent: true,
        urgentExpiresAt,
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const walletRef = doc(db, 'wallets', uid);
    await runTransaction(db, async (tx) => {
      const wSnap = await tx.get(walletRef);
      if (!wSnap.exists()) throw new Error('Wallet balance not found.');
      const bal = Number(wSnap.data().balanceBdt ?? 0);
      const spent = Number(wSnap.data().totalSpentBdt ?? 0);
      if (bal < fee) {
        throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${bal}).`);
      }
      tx.update(walletRef, {
        balanceBdt: bal - fee,
        totalSpentBdt: spent + fee,
        lastSpendRef: `${listingId}_urgent`,
        updatedAt: serverTimestamp(),
      });
      tx.update(listingRef, {
        isUrgent: true,
        urgentExpiresAt,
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

export async function bumpPartsListingWithWallet(
  listingId: string,
  uid: string,
  feeBdt: number
): Promise<void> {
  const listingRef = doc(db, 'partsListings', listingId);
  const fee = Math.max(0, Number(feeBdt) || 0);
  try {
    if (fee === 0) {
      await updateDoc(listingRef, {
        bumpedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const walletRef = doc(db, 'wallets', uid);
    await runTransaction(db, async (tx) => {
      const wSnap = await tx.get(walletRef);
      if (!wSnap.exists()) throw new Error('Wallet balance not found.');
      const bal = Number(wSnap.data().balanceBdt ?? 0);
      const spent = Number(wSnap.data().totalSpentBdt ?? 0);
      if (bal < fee) {
        throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${bal}).`);
      }
      tx.update(walletRef, {
        balanceBdt: bal - fee,
        totalSpentBdt: spent + fee,
        lastSpendRef: `${listingId}_bump`,
        updatedAt: serverTimestamp(),
      });
      tx.update(listingRef, {
        bumpedAt: serverTimestamp(),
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

export async function renewPartsListingWithWallet(
  listingId: string,
  uid: string,
  expiryDays: number,
  feeBdt: number
): Promise<void> {
  const listingRef = doc(db, 'partsListings', listingId);
  const fee = Math.max(0, Number(feeBdt) || 0);
  const days = Math.min(180, Math.max(7, Math.floor(Number(expiryDays) || 30)));
  const expiresAt = Timestamp.fromMillis(Date.now() + days * 24 * 60 * 60 * 1000);
  try {
    if (fee === 0) {
      await updateDoc(listingRef, {
        status: 'active',
        expiresAt,
        bumpedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const walletRef = doc(db, 'wallets', uid);
    await runTransaction(db, async (tx) => {
      const wSnap = await tx.get(walletRef);
      if (!wSnap.exists()) throw new Error('Wallet balance not found.');
      const bal = Number(wSnap.data().balanceBdt ?? 0);
      const spent = Number(wSnap.data().totalSpentBdt ?? 0);
      if (bal < fee) {
        throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${bal}).`);
      }
      tx.update(walletRef, {
        balanceBdt: bal - fee,
        totalSpentBdt: spent + fee,
        lastSpendRef: `${listingId}_renew`,
        updatedAt: serverTimestamp(),
      });
      tx.update(listingRef, {
        status: 'active',
        expiresAt,
        bumpedAt: serverTimestamp(),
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

export async function recordPartsListingView(
  listingId: string,
  viewerUid: string | null,
  sellerUid: string
): Promise<void> {
  if (!listingId || !viewerUid || viewerUid === sellerUid) return;
  const key = `parts_viewed_${listingId}`;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage.getItem(key)) {
      return;
    }
    await updateDoc(doc(db, 'partsListings', listingId), {
      viewsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(key, '1');
    }
  } catch {
    // Non-fatal counter error ignored
  }
}

// ------------------------------------------------------------------
// Monthly Recurring Shop Memberships
// ------------------------------------------------------------------

function mapMembership(uid: string, d: Record<string, unknown>): PartsSellerMembershipRecord {
  const exp = toDateOrNull(d.expiresAt);
  const active = d.status === 'active' && (!exp || exp.getTime() > Date.now());
  return {
    uid,
    planId: (d.planId as PartsPlanId) || 'starter',
    planLabel: String(d.planLabel ?? 'Starter Shop'),
    monthlyPostLimit: Number(d.monthlyPostLimit ?? 20),
    freeBoostsRemaining: Number(d.freeBoostsRemaining ?? 0),
    feePaidBdt: Number(d.feePaidBdt ?? 0),
    status: active ? 'active' : 'expired',
    startedAt: toDateOrNull(d.startedAt),
    expiresAt: exp,
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function subscribeToMySellerMembership(
  uid: string,
  onData: (m: PartsSellerMembershipRecord | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'partsSellerMemberships', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapMembership(uid, snap.data()));
    },
    () => onData(null)
  );
}

export function subscribeToAllMembershipsAdmin(
  onData: (list: PartsSellerMembershipRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'partsSellerMemberships'), limit(100)),
    (snap) => {
      const items = snap.docs.map((d) => mapMembership(d.id, d.data()));
      items.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
      onData(items);
    },
    () => onData([])
  );
}

export async function purchaseSellerMembershipWithWallet(
  uid: string,
  planId: PartsPlanId,
  feeBdt: number
): Promise<void> {
  const spec = PARTS_MEMBERSHIP_PLANS.find((p) => p.id === planId);
  if (!spec) throw new Error('Invalid membership plan.');
  const fee = Math.max(0, Number(feeBdt) || 0);
  const memberRef = doc(db, 'partsSellerMemberships', uid);
  const expiresAt = Timestamp.fromMillis(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const payload = {
    uid,
    planId: spec.id,
    planLabel: spec.labelEn,
    monthlyPostLimit: spec.monthlyPostLimit,
    freeBoostsRemaining: spec.includedFreeBoosts,
    feePaidBdt: fee,
    status: 'active' as const,
    startedAt: serverTimestamp(),
    expiresAt,
    updatedAt: serverTimestamp(),
  };

  try {
    if (fee === 0) {
      await setDoc(memberRef, payload);
      return;
    }
    const walletRef = doc(db, 'wallets', uid);
    await runTransaction(db, async (tx) => {
      const wSnap = await tx.get(walletRef);
      if (!wSnap.exists()) throw new Error('Wallet balance not found.');
      const bal = Number(wSnap.data().balanceBdt ?? 0);
      const spent = Number(wSnap.data().totalSpentBdt ?? 0);
      if (bal < fee) {
        throw new Error(`Insufficient wallet balance (need ৳${fee}, have ৳${bal}).`);
      }
      tx.update(walletRef, {
        balanceBdt: bal - fee,
        totalSpentBdt: spent + fee,
        lastSpendRef: `plan_${uid}_${planId}`,
        updatedAt: serverTimestamp(),
      });
      tx.set(memberRef, payload);
    });
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Wallet') || err.message.includes('Insufficient'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `partsSellerMemberships/${uid}`);
  }
}

// ------------------------------------------------------------------
// Wanted / Looking-for-Part Buyer Requests
// ------------------------------------------------------------------

function mapWantedRequest(id: string, d: Record<string, unknown>): PartsWantedRequestRecord {
  return {
    id,
    buyerUid: String(d.buyerUid ?? ''),
    buyerName: String(d.buyerName ?? 'Technician'),
    title: String(d.title ?? ''),
    category: (d.category as PartsCategory) || 'display',
    brand: String(d.brand ?? ''),
    model: String(d.model ?? ''),
    budgetMaxBdt: Number(d.budgetMaxBdt ?? 0),
    division: String(d.division ?? 'Dhaka'),
    district: String(d.district ?? 'Dhaka'),
    upazila: String(d.upazila ?? ''),
    unionName: String(d.unionName ?? ''),
    details: String(d.details ?? ''),
    status: (d.status as 'open' | 'fulfilled' | 'closed') || 'open',
    responsesCount: Number(d.responsesCount ?? 0),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function subscribeToOpenWantedRequests(
  onData: (items: PartsWantedRequestRecord[]) => void,
  maxItems = 80
): Unsubscribe {
  const q = query(
    collection(db, 'partsWantedRequests'),
    where('status', '==', 'open'),
    limit(maxItems)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapWantedRequest(d.id, d.data()));
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onData(list);
    },
    () => onData([])
  );
}

export function subscribeToMyWantedRequests(
  uid: string,
  onData: (items: PartsWantedRequestRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'partsWantedRequests'),
    where('buyerUid', '==', uid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapWantedRequest(d.id, d.data()));
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onData(list);
    },
    () => onData([])
  );
}

export async function createWantedRequest(input: {
  buyerUid: string;
  buyerName: string;
  title: string;
  category: PartsCategory;
  brand: string;
  model: string;
  budgetMaxBdt: number;
  division: string;
  district: string;
  upazila: string;
  unionName: string;
  details: string;
}): Promise<string> {
  const id = makeSafeId('want');
  try {
    await setDoc(doc(db, 'partsWantedRequests', id), {
      buyerUid: input.buyerUid,
      buyerName: input.buyerName.trim().slice(0, 80) || 'Technician',
      title: input.title.trim().slice(0, 140),
      category: input.category,
      brand: input.brand.trim().slice(0, 60),
      model: input.model.trim().slice(0, 80),
      budgetMaxBdt: Math.max(0, Math.min(500000, Math.round(Number(input.budgetMaxBdt) || 0))),
      division: input.division.trim().slice(0, 40),
      district: input.district.trim().slice(0, 40),
      upazila: input.upazila.trim().slice(0, 60),
      unionName: input.unionName.trim().slice(0, 60),
      details: input.details.trim().slice(0, 600),
      status: 'open',
      responsesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `partsWantedRequests/${id}`);
  }
}

export async function updateWantedRequestStatus(
  id: string,
  status: 'open' | 'fulfilled' | 'closed'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsWantedRequests', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsWantedRequests/${id}`);
  }
}

export async function deleteWantedRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'partsWantedRequests', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `partsWantedRequests/${id}`);
  }
}

export async function incrementWantedResponseCount(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsWantedRequests', id), {
      responsesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

// ------------------------------------------------------------------
// Verified Seller Star Ratings & Reviews
// ------------------------------------------------------------------

export async function fetchSellerReviews(
  sellerUid: string
): Promise<PartsSellerReviewRecord[]> {
  if (!sellerUid) return [];
  try {
    const snap = await getDocs(
      query(
        collection(db, 'partsSellerReviews'),
        where('sellerUid', '==', sellerUid),
        limit(50)
      )
    );
    const items = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        sellerUid: String(data.sellerUid ?? ''),
        reviewerUid: String(data.reviewerUid ?? ''),
        reviewerName: String(data.reviewerName ?? 'Technician'),
        listingId: String(data.listingId ?? ''),
        rating: Math.min(5, Math.max(1, Number(data.rating ?? 5))),
        comment: String(data.comment ?? ''),
        createdAt: toDateOrNull(data.createdAt),
        updatedAt: toDateOrNull(data.updatedAt),
      };
    });
    items.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
    return items;
  } catch {
    return [];
  }
}

export async function submitSellerReview(input: {
  sellerUid: string;
  reviewerUid: string;
  reviewerName: string;
  listingId?: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const id = `${input.sellerUid}_${input.reviewerUid}`;
  const reviewRef = doc(db, 'partsSellerReviews', id);
  const rawName = input.reviewerName.trim().slice(0, 80);
  const cleanName = rawName.length >= 2 ? rawName : 'Technician';
  try {
    const existing = await getDoc(reviewRef);
    const shared = {
      sellerUid: input.sellerUid,
      reviewerUid: input.reviewerUid,
      reviewerName: cleanName,
      listingId: (input.listingId || '').trim().slice(0, 128),
      rating: Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5))),
      comment: input.comment.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(reviewRef, shared);
    } else {
      await setDoc(reviewRef, {
        ...shared,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `partsSellerReviews/${id}`);
  }
}

export async function deleteSellerReview(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'partsSellerReviews', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `partsSellerReviews/${id}`);
  }
}

// ------------------------------------------------------------------
// UnlockA2Z Safe Deal (Escrow Commission Orders)
// ------------------------------------------------------------------

function mapSafeDeal(id: string, d: Record<string, unknown>): PartsSafeDealRecord {
  return {
    id,
    listingId: String(d.listingId ?? ''),
    listingTitle: String(d.listingTitle ?? ''),
    buyerUid: String(d.buyerUid ?? ''),
    buyerName: String(d.buyerName ?? 'Buyer'),
    sellerUid: String(d.sellerUid ?? ''),
    sellerName: String(d.sellerName ?? 'Seller'),
    itemAmountBdt: Number(d.itemAmountBdt ?? 0),
    commissionPercent: Number(d.commissionPercent ?? 3),
    commissionBdt: Number(d.commissionBdt ?? 0),
    sellerPayoutBdt: Number(d.sellerPayoutBdt ?? 0),
    courierName: String(d.courierName ?? ''),
    trackingNumber: String(d.trackingNumber ?? ''),
    status: (d.status as PartsSafeDealStatus) || 'funded',
    buyerNote: String(d.buyerNote ?? ''),
    adminNote: String(d.adminNote ?? ''),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function subscribeToMySafeDeals(
  uid: string,
  onData: (deals: PartsSafeDealRecord[]) => void
): Unsubscribe {
  let buyerDeals: PartsSafeDealRecord[] = [];
  let sellerDeals: PartsSafeDealRecord[] = [];
  const emit = () => {
    const map = new Map<string, PartsSafeDealRecord>();
    [...buyerDeals, ...sellerDeals].forEach((d) => map.set(d.id, d));
    const list = Array.from(map.values());
    list.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
    onData(list);
  };
  const u1 = onSnapshot(
    query(collection(db, 'partsSafeDeals'), where('buyerUid', '==', uid), limit(50)),
    (snap) => {
      buyerDeals = snap.docs.map((d) => mapSafeDeal(d.id, d.data()));
      emit();
    },
    () => {
      buyerDeals = [];
      emit();
    }
  );
  const u2 = onSnapshot(
    query(collection(db, 'partsSafeDeals'), where('sellerUid', '==', uid), limit(50)),
    (snap) => {
      sellerDeals = snap.docs.map((d) => mapSafeDeal(d.id, d.data()));
      emit();
    },
    () => {
      sellerDeals = [];
      emit();
    }
  );
  return () => {
    u1();
    u2();
  };
}

export function subscribeToAllSafeDealsAdmin(
  onData: (deals: PartsSafeDealRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'partsSafeDeals'), limit(120)),
    (snap) => {
      const list = snap.docs.map((d) => mapSafeDeal(d.id, d.data()));
      list.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
      onData(list);
    },
    () => onData([])
  );
}

export async function createSafeDealOrder(input: {
  listingId: string;
  listingTitle: string;
  buyerUid: string;
  buyerName: string;
  sellerUid: string;
  sellerName: string;
  itemAmountBdt: number;
  commissionPercent: number;
  buyerNote?: string;
}): Promise<string> {
  const dealId = makeSafeId('deal');
  const amount = Math.round(Number(input.itemAmountBdt) || 0);
  if (amount < 50) throw new Error('Minimum Safe Deal amount is ৳50.');
  const pct = Math.min(20, Math.max(0, Number(input.commissionPercent) || 0));
  const commissionBdt = Math.floor((amount * pct) / 100);
  const sellerPayoutBdt = amount - commissionBdt;

  const dealRef = doc(db, 'partsSafeDeals', dealId);
  const walletRef = doc(db, 'wallets', input.buyerUid);

  try {
    await runTransaction(db, async (tx) => {
      const wSnap = await tx.get(walletRef);
      if (!wSnap.exists()) throw new Error('Wallet balance not found. Please top up first.');
      const bal = Number(wSnap.data().balanceBdt ?? 0);
      const spent = Number(wSnap.data().totalSpentBdt ?? 0);
      if (bal < amount) {
        throw new Error(`Insufficient wallet balance (need ৳${amount}, have ৳${bal}).`);
      }
      tx.update(walletRef, {
        balanceBdt: bal - amount,
        totalSpentBdt: spent + amount,
        lastSpendRef: `deal_${dealId}`,
        updatedAt: serverTimestamp(),
      });
      tx.set(dealRef, {
        listingId: input.listingId,
        listingTitle: input.listingTitle.trim().slice(0, 140),
        buyerUid: input.buyerUid,
        buyerName: input.buyerName.trim().slice(0, 80) || 'Buyer',
        sellerUid: input.sellerUid,
        sellerName: input.sellerName.trim().slice(0, 80) || 'Seller',
        itemAmountBdt: amount,
        commissionPercent: pct,
        commissionBdt,
        sellerPayoutBdt,
        courierName: '',
        trackingNumber: '',
        status: 'funded',
        buyerNote: (input.buyerNote || '').trim().slice(0, 300),
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    return dealId;
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Wallet') || err.message.includes('Insufficient') || err.message.includes('Minimum'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, `partsSafeDeals/${dealId}`);
  }
}

export async function markSafeDealShipped(
  dealId: string,
  courierName: string,
  trackingNumber: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsSafeDeals', dealId), {
      courierName: courierName.trim().slice(0, 80),
      trackingNumber: trackingNumber.trim().slice(0, 80),
      status: 'shipped',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsSafeDeals/${dealId}`);
  }
}

export async function buyerUpdateSafeDealStatus(
  dealId: string,
  status: 'buyer_confirmed' | 'disputed',
  buyerNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsSafeDeals', dealId), {
      status,
      buyerNote: buyerNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsSafeDeals/${dealId}`);
  }
}

export async function adminResolveSafeDeal(
  deal: PartsSafeDealRecord,
  action: 'release_seller' | 'refund_buyer',
  adminNote: string
): Promise<void> {
  const dealRef = doc(db, 'partsSafeDeals', deal.id);
  const targetUid = action === 'release_seller' ? deal.sellerUid : deal.buyerUid;
  const creditAmount = action === 'release_seller' ? deal.sellerPayoutBdt : deal.itemAmountBdt;
  const nextStatus: PartsSafeDealStatus =
    action === 'release_seller' ? 'delivered_released' : 'refunded';
  const walletRef = doc(db, 'wallets', targetUid);

  try {
    await runTransaction(db, async (tx) => {
      const wSnap = await tx.get(walletRef);
      if (wSnap.exists()) {
        const curBal = Number(wSnap.data().balanceBdt ?? 0);
        tx.update(walletRef, {
          balanceBdt: curBal + creditAmount,
          updatedAt: serverTimestamp(),
        });
      }
      tx.update(dealRef, {
        status: nextStatus,
        adminNote: adminNote.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsSafeDeals/${deal.id}`);
  }
}

// ------------------------------------------------------------------
// Saved Search / Model Alerts
// ------------------------------------------------------------------

export function subscribeToMySavedAlerts(
  uid: string,
  onData: (alerts: PartsSavedAlertRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'partsSavedAlerts'), where('uid', '==', uid), limit(30)),
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid ?? ''),
          keyword: String(data.keyword ?? ''),
          category: String(data.category ?? ''),
          district: String(data.district ?? ''),
          maxPriceBdt: Number(data.maxPriceBdt ?? 0),
          active: data.active !== false,
          createdAt: toDateOrNull(data.createdAt),
        };
      });
      list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onData(list);
    },
    () => onData([])
  );
}

export async function createSavedAlert(input: {
  uid: string;
  keyword: string;
  category: string;
  district: string;
  maxPriceBdt: number;
}): Promise<void> {
  const id = makeSafeId('alert');
  try {
    await setDoc(doc(db, 'partsSavedAlerts', id), {
      uid: input.uid,
      keyword: input.keyword.trim().slice(0, 80),
      category: input.category.trim().slice(0, 32),
      district: input.district.trim().slice(0, 40),
      maxPriceBdt: Math.max(0, Math.min(500000, Math.round(Number(input.maxPriceBdt) || 0))),
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `partsSavedAlerts/${id}`);
  }
}

export async function toggleSavedAlert(id: string, active: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsSavedAlerts', id), { active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `partsSavedAlerts/${id}`);
  }
}

export async function deleteSavedAlert(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'partsSavedAlerts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `partsSavedAlerts/${id}`);
  }
}

// ------------------------------------------------------------------
// Paid Sponsor Banners (Wholesalers & Importers)
// ------------------------------------------------------------------

function mapBanner(id: string, d: Record<string, unknown>): PartsSponsorBannerRecord {
  return {
    id,
    title: String(d.title ?? ''),
    subtitle: String(d.subtitle ?? ''),
    imageUrl: String(d.imageUrl ?? ''),
    targetUrl: String(d.targetUrl ?? ''),
    placement: (d.placement as PartsBannerPlacement) || 'top',
    district: String(d.district ?? ''),
    isActive: Boolean(d.isActive),
    clicksCount: Number(d.clicksCount ?? 0),
    createdAt: toDateOrNull(d.createdAt),
    updatedAt: toDateOrNull(d.updatedAt),
  };
}

export function subscribeToActiveSponsorBanners(
  onData: (banners: PartsSponsorBannerRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'partsSponsorBanners'), where('isActive', '==', true), limit(20)),
    (snap) => {
      onData(snap.docs.map((d) => mapBanner(d.id, d.data())));
    },
    () => onData([])
  );
}

export function subscribeToAllSponsorBannersAdmin(
  onData: (banners: PartsSponsorBannerRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'partsSponsorBanners'), limit(50)),
    (snap) => {
      const list = snap.docs.map((d) => mapBanner(d.id, d.data()));
      list.sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
      onData(list);
    },
    () => onData([])
  );
}

export async function saveSponsorBannerAdmin(
  input: Omit<PartsSponsorBannerRecord, 'id' | 'clicksCount' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  const id = existingId || makeSafeId('bnr');
  try {
    const base = {
      title: input.title.trim().slice(0, 100),
      subtitle: input.subtitle.trim().slice(0, 180),
      imageUrl: input.imageUrl.trim().slice(0, 150000),
      targetUrl: input.targetUrl.trim().slice(0, 400),
      placement: input.placement,
      district: input.district.trim().slice(0, 40),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(doc(db, 'partsSponsorBanners', id), base);
    } else {
      await setDoc(doc(db, 'partsSponsorBanners', id), {
        ...base,
        clicksCount: 0,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `partsSponsorBanners/${id}`);
  }
}

export async function deleteSponsorBannerAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'partsSponsorBanners', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `partsSponsorBanners/${id}`);
  }
}

export async function incrementSponsorBannerClick(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'partsSponsorBanners', id), {
      clicksCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}
