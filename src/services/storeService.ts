import {
  addDoc,
  collection,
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
  DEFAULT_STORE_SETTINGS,
  SCHEMA_LIMITS,
  type AccessTokenRecord,
  type OrderRecord,
  type PaymentMethod,
  type StoreSettings,
  type TokenStatus,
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

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'storeSettings/main';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'main'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    const data = snap.data();
    return {
      bookTitle: String(data.bookTitle ?? DEFAULT_STORE_SETTINGS.bookTitle),
      bookSubtitle: String(data.bookSubtitle ?? DEFAULT_STORE_SETTINGS.bookSubtitle),
      priceBdt: Number(data.priceBdt ?? DEFAULT_STORE_SETTINGS.priceBdt),
      regularPriceBdt: Number(
        data.regularPriceBdt ?? DEFAULT_STORE_SETTINGS.regularPriceBdt
      ),
      bkashNumber: String(data.bkashNumber ?? ''),
      nagadNumber: String(data.nagadNumber ?? ''),
      rocketNumber: String(data.rocketNumber ?? ''),
      bankDetails: String(data.bankDetails ?? ''),
      whatsappNumber: String(data.whatsappNumber ?? ''),
      paymentInstructions: String(
        data.paymentInstructions ?? DEFAULT_STORE_SETTINGS.paymentInstructions
      ),
      isAvailable: Boolean(data.isAvailable ?? true),
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(
  settings: Omit<StoreSettings, 'updatedAt'>
): Promise<void> {
  const path = 'storeSettings/main';
  const payload = {
    bookTitle: settings.bookTitle.trim().slice(0, SCHEMA_LIMITS.bookTitle.max),
    bookSubtitle: settings.bookSubtitle
      .trim()
      .slice(0, SCHEMA_LIMITS.bookSubtitle.max),
    priceBdt: Math.max(
      SCHEMA_LIMITS.priceBdt.min,
      Math.min(SCHEMA_LIMITS.priceBdt.max, Number(settings.priceBdt) || 490)
    ),
    regularPriceBdt: Math.max(
      SCHEMA_LIMITS.regularPriceBdt.min,
      Math.min(
        SCHEMA_LIMITS.regularPriceBdt.max,
        Number(settings.regularPriceBdt) || 950
      )
    ),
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
    updatedAt: serverTimestamp(),
  };

  if (payload.bookTitle.length < SCHEMA_LIMITS.bookTitle.min) {
    throw new Error('Book title must be at least 3 characters.');
  }
  if (payload.bookSubtitle.length < SCHEMA_LIMITS.bookSubtitle.min) {
    throw new Error('Book subtitle must be at least 3 characters.');
  }

  try {
    await setDoc(doc(db, 'storeSettings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CreateOrderInput {
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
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
  const senderNumber = input.senderNumber
    .trim()
    .slice(0, SCHEMA_LIMITS.senderNumber.max);
  const transactionId = input.transactionId
    .trim()
    .toUpperCase()
    .slice(0, SCHEMA_LIMITS.transactionId.max);

  if (buyerName.length < SCHEMA_LIMITS.buyerName.min) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }
  if (buyerEmail.length < SCHEMA_LIMITS.buyerEmail.min) {
    throw new Error('A valid email address is required.');
  }
  if (buyerPhone.length < SCHEMA_LIMITS.buyerPhone.min) {
    throw new Error('Please enter a valid phone number.');
  }
  if (senderNumber.length < SCHEMA_LIMITS.senderNumber.min) {
    throw new Error('Please enter the sender wallet or account number.');
  }
  if (transactionId.length < SCHEMA_LIMITS.transactionId.min) {
    throw new Error('Please enter a valid Transaction ID (TrxID).');
  }

  try {
    const docRef = await addDoc(collection(db, path), {
      buyerUid: input.buyerUid,
      buyerName,
      buyerEmail,
      buyerPhone,
      paymentMethod: input.paymentMethod,
      senderNumber,
      transactionId,
      amountBdt: Number(input.amountBdt),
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
      const items: OrderRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          buyerUid: String(data.buyerUid ?? ''),
          buyerName: String(data.buyerName ?? ''),
          buyerEmail: String(data.buyerEmail ?? ''),
          buyerPhone: String(data.buyerPhone ?? ''),
          paymentMethod: (data.paymentMethod ?? 'bkash') as PaymentMethod,
          senderNumber: String(data.senderNumber ?? ''),
          transactionId: String(data.transactionId ?? ''),
          amountBdt: Number(data.amountBdt ?? 0),
          status: (data.status ?? 'pending') as OrderRecord['status'],
          accessTokenCode: String(data.accessTokenCode ?? ''),
          adminNote: String(data.adminNote ?? ''),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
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
      const items: OrderRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          buyerUid: String(data.buyerUid ?? ''),
          buyerName: String(data.buyerName ?? ''),
          buyerEmail: String(data.buyerEmail ?? ''),
          buyerPhone: String(data.buyerPhone ?? ''),
          paymentMethod: (data.paymentMethod ?? 'bkash') as PaymentMethod,
          senderNumber: String(data.senderNumber ?? ''),
          transactionId: String(data.transactionId ?? ''),
          amountBdt: Number(data.amountBdt ?? 0),
          status: (data.status ?? 'pending') as OrderRecord['status'],
          accessTokenCode: String(data.accessTokenCode ?? ''),
          adminNote: String(data.adminNote ?? ''),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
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
}): Promise<string> {
  const { order, adminUid } = params;
  const maxViews = Math.max(
    SCHEMA_LIMITS.maxViews.min,
    Math.min(SCHEMA_LIMITS.maxViews.max, Math.floor(params.maxViews ?? 100))
  );
  const adminNote = (params.adminNote ?? 'Payment verified & access token issued.')
    .trim()
    .slice(0, SCHEMA_LIMITS.adminNote.max);
  const tokenCode =
    order.accessTokenCode && isValidTokenFormat(order.accessTokenCode)
      ? order.accessTokenCode
      : generateAccessTokenCode();

  // Zero PII inside accessTokens: label holds buyer first name / short order ref only
  const firstWord = order.buyerName.trim().split(/\s+/)[0] || 'Reader';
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
      status: 'active',
      viewCount: 0,
      maxViews,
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

export async function rejectOrder(
  orderId: string,
  adminNote: string
): Promise<void> {
  const path = `orders/${orderId}`;
  const cleanNote = (adminNote.trim() || 'Transaction ID could not be verified.')
    .slice(0, SCHEMA_LIMITS.adminNote.max);

  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'rejected',
      adminNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function mintManualToken(params: {
  label: string;
  maxViews: number;
  adminUid: string;
  buyerUid?: string;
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

  try {
    await setDoc(doc(db, 'accessTokens', tokenCode), {
      tokenCode,
      label: cleanLabel,
      orderId: 'manual',
      buyerUid: (params.buyerUid ?? '').trim().slice(0, 128),
      status: 'active',
      viewCount: 0,
      maxViews,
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
      const items: AccessTokenRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          tokenCode: String(data.tokenCode ?? d.id),
          label: String(data.label ?? 'Licensed Reader'),
          orderId: String(data.orderId ?? 'manual'),
          buyerUid: String(data.buyerUid ?? ''),
          status: (data.status ?? 'active') as TokenStatus,
          viewCount: Number(data.viewCount ?? 0),
          maxViews: Number(data.maxViews ?? 100),
          createdByUid: String(data.createdByUid ?? ''),
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function fetchMyAccessTokens(
  buyerUid: string
): Promise<AccessTokenRecord[]> {
  const path = 'accessTokens';
  try {
    const q = query(
      collection(db, path),
      where('buyerUid', '==', buyerUid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        tokenCode: String(data.tokenCode ?? d.id),
        label: String(data.label ?? 'Licensed Reader'),
        orderId: String(data.orderId ?? 'manual'),
        buyerUid: String(data.buyerUid ?? ''),
        status: (data.status ?? 'active') as TokenStatus,
        viewCount: Number(data.viewCount ?? 0),
        maxViews: Number(data.maxViews ?? 100),
        createdByUid: String(data.createdByUid ?? ''),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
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

export async function verifyAndConsumeToken(
  rawCode: string
): Promise<{
  valid: boolean;
  reason?: string;
  token?: AccessTokenRecord;
}> {
  const code = normalizeTokenCode(rawCode);
  if (!isValidTokenFormat(code)) {
    return {
      valid: false,
      reason: 'Invalid token format. Check your code (e.g. AMHS-XXXX-XXXX-XXXX).',
    };
  }

  const path = `accessTokens/${code}`;
  try {
    const snap = await getDoc(doc(db, 'accessTokens', code));
    if (!snap.exists()) {
      return {
        valid: false,
        reason: 'Access token not found. Please double-check your token code.',
      };
    }

    const data = snap.data();
    const record: AccessTokenRecord = {
      id: snap.id,
      tokenCode: String(data.tokenCode ?? snap.id),
      label: String(data.label ?? 'Licensed Reader'),
      orderId: String(data.orderId ?? 'manual'),
      buyerUid: String(data.buyerUid ?? ''),
      status: (data.status ?? 'revoked') as TokenStatus,
      viewCount: Number(data.viewCount ?? 0),
      maxViews: Number(data.maxViews ?? 100),
      createdByUid: String(data.createdByUid ?? ''),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };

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

    // Increment session counter if signed-in verified user matches token scope
    const currentUser = auth.currentUser;
    if (
      currentUser &&
      currentUser.emailVerified &&
      (record.buyerUid === currentUser.uid || record.buyerUid === '')
    ) {
      try {
        await updateDoc(doc(db, 'accessTokens', code), {
          viewCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        record.viewCount += 1;
      } catch {
        // Ignore view count increment failure if e.g. admin previews someone else's token
      }
    }

    return { valid: true, token: record };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
