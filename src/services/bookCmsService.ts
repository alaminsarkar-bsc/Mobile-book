import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BOOK_CMS_LIMITS,
  slugifyBookId,
  type BookChapterRecord,
  type BookChapterSection,
  type CustomBookRecord,
} from '../types/bookCms';

const CUSTOM_BOOKS_COL = 'customBooks';
const BOOK_CHAPTERS_COL = 'bookChapters';

function clip(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function isSafeImageUrl(url: string, maxLen: number): boolean {
  if (!url) return true;
  if (url.length > maxLen) return false;
  return (
    url.startsWith('https://') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/jpg;base64,') ||
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/webp;base64,')
  );
}

function isSafeHttpsOrEmpty(url: string, maxLen: number): boolean {
  if (!url) return true;
  return url.length <= maxLen && url.startsWith('https://');
}

function sanitizeSection(
  raw: BookChapterSection,
  idx: number
): BookChapterSection {
  const heading = clip(raw.heading, BOOK_CMS_LIMITS.sectionHeading.max);
  if (!heading) {
    throw new Error(`সেকশন #${idx + 1}-এর শিরোনাম (Heading) লিখুন।`);
  }
  const imageUrl = (raw.imageUrl ?? '').trim();
  if (!isSafeImageUrl(imageUrl, BOOK_CMS_LIMITS.sectionImageMaxLen)) {
    throw new Error(
      `সেকশন "${heading}"-এর ছবিটি খুব বড় বা অবৈধ। HTTPS লিংক অথবা ছোট ছবি আপলোড করুন।`
    );
  }
  const bullets = (Array.isArray(raw.bullets) ? raw.bullets : [])
    .map((b) => clip(b, BOOK_CMS_LIMITS.bulletText.max))
    .filter(Boolean)
    .slice(0, BOOK_CMS_LIMITS.maxBullets);

  const safeId =
    clip(raw.id, BOOK_CMS_LIMITS.sectionId.max).replace(/[^a-zA-Z0-9_-]/g, '') ||
    `sec-${idx + 1}`;

  return {
    id: safeId,
    heading,
    symbol: clip(raw.symbol, BOOK_CMS_LIMITS.sectionSymbol.max),
    appearance: clip(raw.appearance, BOOK_CMS_LIMITS.sectionAppearance.max),
    body: clip(raw.body, BOOK_CMS_LIMITS.sectionBody.max),
    bullets,
    meterTest: clip(raw.meterTest, BOOK_CMS_LIMITS.meterTest.max),
    faultSymptoms: clip(raw.faultSymptoms, BOOK_CMS_LIMITS.faultSymptoms.max),
    imageUrl,
    imageAlt: clip(raw.imageAlt, BOOK_CMS_LIMITS.imageAlt.max),
    warning: clip(raw.warning, BOOK_CMS_LIMITS.warning.max),
  };
}

function mapCustomBookDoc(id: string, data: Record<string, unknown>): CustomBookRecord {
  return {
    slug: typeof data.slug === 'string' && data.slug ? data.slug : id,
    titleBn: typeof data.titleBn === 'string' ? data.titleBn : '',
    titleEn: typeof data.titleEn === 'string' ? data.titleEn : '',
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    description: typeof data.description === 'string' ? data.description : '',
    categoryLabel: typeof data.categoryLabel === 'string' ? data.categoryLabel : '',
    badgeText: typeof data.badgeText === 'string' ? data.badgeText : '',
    coverImageUrl: typeof data.coverImageUrl === 'string' ? data.coverImageUrl : '',
    pdfUrl: typeof data.pdfUrl === 'string' ? data.pdfUrl : '',
    priceBdt: Number(data.priceBdt ?? 0),
    regularPriceBdt: Number(data.regularPriceBdt ?? 0),
    isFree: Boolean(data.isFree),
    hasNewUpdate: Boolean(data.hasNewUpdate),
    order: Number(data.order ?? 0),
    isPublished: Boolean(data.isPublished),
    createdAt: data.createdAt as CustomBookRecord['createdAt'],
    updatedAt: data.updatedAt as CustomBookRecord['updatedAt'],
  };
}

function mapBookChapterDoc(
  id: string,
  data: Record<string, unknown>
): BookChapterRecord {
  const rawSections = Array.isArray(data.sections) ? data.sections : [];
  const sections: BookChapterSection[] = rawSections
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((s, idx) => ({
      id: typeof s.id === 'string' && s.id ? s.id : `sec-${idx + 1}`,
      heading: typeof s.heading === 'string' ? s.heading : '',
      symbol: typeof s.symbol === 'string' ? s.symbol : '',
      appearance: typeof s.appearance === 'string' ? s.appearance : '',
      body: typeof s.body === 'string' ? s.body : '',
      bullets: Array.isArray(s.bullets)
        ? s.bullets.filter((b): b is string => typeof b === 'string')
        : [],
      meterTest: typeof s.meterTest === 'string' ? s.meterTest : '',
      faultSymptoms: typeof s.faultSymptoms === 'string' ? s.faultSymptoms : '',
      imageUrl: typeof s.imageUrl === 'string' ? s.imageUrl : '',
      imageAlt: typeof s.imageAlt === 'string' ? s.imageAlt : '',
      warning: typeof s.warning === 'string' ? s.warning : '',
    }));

  return {
    id,
    bookId: typeof data.bookId === 'string' ? data.bookId : '',
    parentChapterNumber:
      typeof data.parentChapterNumber === 'string' ? data.parentChapterNumber : '',
    chapterNumber: typeof data.chapterNumber === 'string' ? data.chapterNumber : '',
    category: typeof data.category === 'string' ? data.category : '',
    titleBn: typeof data.titleBn === 'string' ? data.titleBn : '',
    titleEn: typeof data.titleEn === 'string' ? data.titleEn : '',
    summary: typeof data.summary === 'string' ? data.summary : '',
    introNote: typeof data.introNote === 'string' ? data.introNote : '',
    isFree: Boolean(data.isFree),
    isNew: Boolean(data.isNew),
    isPublished: Boolean(data.isPublished),
    order: Number(data.order ?? 0),
    sections,
    createdAt: data.createdAt as BookChapterRecord['createdAt'],
    updatedAt: data.updatedAt as BookChapterRecord['updatedAt'],
  };
}

/**
 * Compresses an uploaded image file to a small, crisp JPEG data URL
 * so multiple component/chapter photos stay safely under Firestore's 1 MiB cap.
 */
export async function compressBookCmsImageToDataUrl(
  file: File,
  kind: 'cover' | 'section' = 'section'
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('শুধু JPG, PNG অথবা WebP ছবি সিলেক্ট করুন।');
  }
  const maxEdge = kind === 'cover' ? 720 : 420;
  const maxLen =
    kind === 'cover'
      ? BOOK_CMS_LIMITS.coverImageMaxLen - 4000
      : BOOK_CMS_LIMITS.sectionImageMaxLen - 4000;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ছবিটি পড়া যায়নি। অন্য একটি ছবি দিন।'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
    let w = Math.max(1, Math.round(img.width * scale));
    let h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('ব্রাউজারে Canvas সাপোর্ট করছে না।');

    for (const quality of [0.78, 0.64, 0.5, 0.38]) {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= maxLen) return dataUrl;
      w = Math.max(200, Math.round(w * 0.78));
      h = Math.max(160, Math.round(h * 0.78));
    }
    throw new Error('ছবিটি কমপ্রেস করার পরও বড় থাকছে। ছোট ছবি বেছে নিন বা HTTPS লিংক ব্যবহার করুন।');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// ==================== CUSTOM BOOKS ====================

export async function fetchPublishedCustomBooks(): Promise<CustomBookRecord[]> {
  try {
    const q = query(
      collection(db, CUSTOM_BOOKS_COL),
      where('isPublished', '==', true),
      orderBy('order', 'asc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCustomBookDoc(d.id, d.data()));
  } catch (err) {
    // Fallback without orderBy index if composite index isn't created yet
    try {
      const q = query(
        collection(db, CUSTOM_BOOKS_COL),
        where('isPublished', '==', true),
        limit(40)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => mapCustomBookDoc(d.id, d.data()))
        .sort((a, b) => a.order - b.order);
    } catch {
      handleFirestoreError(err, OperationType.LIST, CUSTOM_BOOKS_COL);
      return [];
    }
  }
}

export async function fetchAllCustomBooksAdmin(): Promise<CustomBookRecord[]> {
  try {
    const q = query(collection(db, CUSTOM_BOOKS_COL), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCustomBookDoc(d.id, d.data()))
      .sort((a, b) => a.order - b.order || a.titleBn.localeCompare(b.titleBn));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, CUSTOM_BOOKS_COL);
    return [];
  }
}

export interface SaveCustomBookInput {
  existingSlug?: string;
  slugInput: string;
  titleBn: string;
  titleEn: string;
  subtitle: string;
  description: string;
  categoryLabel: string;
  badgeText: string;
  coverImageUrl: string;
  pdfUrl: string;
  priceBdt: number;
  regularPriceBdt: number;
  isFree: boolean;
  hasNewUpdate: boolean;
  order: number;
  isPublished: boolean;
  existingCreatedAt?: CustomBookRecord['createdAt'];
}

export async function saveCustomBookAdmin(
  input: SaveCustomBookInput
): Promise<string> {
  const isUpdate = Boolean(input.existingSlug);
  const slug = isUpdate
    ? input.existingSlug!.trim()
    : slugifyBookId(input.slugInput || input.titleEn || input.titleBn);

  if (!BOOK_CMS_LIMITS.slugPattern.test(slug) || slug.length > BOOK_CMS_LIMITS.slug.max) {
    throw new Error('বইয়ের Slug/ID শুধু ইংরেজি অক্ষর, সংখ্যা, - বা _ দিয়ে লিখুন।');
  }
  const titleBn = clip(input.titleBn, BOOK_CMS_LIMITS.titleBn.max);
  if (titleBn.length < BOOK_CMS_LIMITS.titleBn.min) {
    throw new Error('বইয়ের বাংলা নাম কমপক্ষে ২ অক্ষরের হতে হবে।');
  }
  const coverImageUrl = (input.coverImageUrl ?? '').trim();
  if (!isSafeImageUrl(coverImageUrl, BOOK_CMS_LIMITS.coverImageMaxLen)) {
    throw new Error('কভার ছবিটি অবৈধ বা খুব বড়। ছোট ছবি আপলোড করুন অথবা HTTPS লিংক দিন।');
  }
  const pdfUrl = (input.pdfUrl ?? '').trim();
  if (!isSafeHttpsOrEmpty(pdfUrl, BOOK_CMS_LIMITS.pdfUrlMaxLen)) {
    throw new Error('PDF লিংকটি অবশ্যই https:// দিয়ে শুরু হতে হবে।');
  }
  const priceBdt = Math.max(
    BOOK_CMS_LIMITS.priceBdt.min,
    Math.min(BOOK_CMS_LIMITS.priceBdt.max, Math.round(Number(input.priceBdt) || 0))
  );
  const regularPriceBdt = Math.max(
    BOOK_CMS_LIMITS.regularPriceBdt.min,
    Math.min(
      BOOK_CMS_LIMITS.regularPriceBdt.max,
      Math.round(Number(input.regularPriceBdt) || 0)
    )
  );
  const order = Math.max(
    BOOK_CMS_LIMITS.order.min,
    Math.min(BOOK_CMS_LIMITS.order.max, Math.round(Number(input.order) || 0))
  );

  const ref = doc(db, CUSTOM_BOOKS_COL, slug);
  try {
    await setDoc(ref, {
      slug,
      titleBn,
      titleEn: clip(input.titleEn, BOOK_CMS_LIMITS.titleEn.max),
      subtitle: clip(input.subtitle, BOOK_CMS_LIMITS.subtitle.max),
      description: clip(input.description, BOOK_CMS_LIMITS.description.max),
      categoryLabel: clip(input.categoryLabel, BOOK_CMS_LIMITS.categoryLabel.max),
      badgeText: clip(input.badgeText, BOOK_CMS_LIMITS.badgeText.max),
      coverImageUrl,
      pdfUrl,
      priceBdt,
      regularPriceBdt,
      isFree: Boolean(input.isFree),
      hasNewUpdate: Boolean(input.hasNewUpdate),
      order,
      isPublished: Boolean(input.isPublished),
      createdAt: isUpdate && input.existingCreatedAt ? input.existingCreatedAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return slug;
  } catch (err) {
    handleFirestoreError(
      err,
      isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      `${CUSTOM_BOOKS_COL}/${slug}`
    );
    throw err;
  }
}

export async function deleteCustomBookAdmin(slug: string): Promise<void> {
  try {
    await deleteDoc(doc(db, CUSTOM_BOOKS_COL, slug));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${CUSTOM_BOOKS_COL}/${slug}`);
    throw err;
  }
}

// ==================== BOOK CHAPTERS ====================

export async function fetchPublishedChaptersForBook(
  bookId: string
): Promise<BookChapterRecord[]> {
  try {
    const q = query(
      collection(db, BOOK_CHAPTERS_COL),
      where('isPublished', '==', true),
      where('bookId', '==', bookId),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapBookChapterDoc(d.id, d.data()))
      .sort((a, b) => a.order - b.order || a.chapterNumber.localeCompare(b.chapterNumber));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, BOOK_CHAPTERS_COL);
    return [];
  }
}

export async function fetchAllPublishedBookChapters(): Promise<BookChapterRecord[]> {
  try {
    const q = query(
      collection(db, BOOK_CHAPTERS_COL),
      where('isPublished', '==', true),
      limit(120)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapBookChapterDoc(d.id, d.data()))
      .sort((a, b) => a.order - b.order || a.chapterNumber.localeCompare(b.chapterNumber));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, BOOK_CHAPTERS_COL);
    return [];
  }
}

export async function fetchAllBookChaptersAdmin(): Promise<BookChapterRecord[]> {
  try {
    const q = query(collection(db, BOOK_CHAPTERS_COL), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapBookChapterDoc(d.id, d.data()))
      .sort(
        (a, b) =>
          a.bookId.localeCompare(b.bookId) ||
          a.order - b.order ||
          a.chapterNumber.localeCompare(b.chapterNumber)
      );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, BOOK_CHAPTERS_COL);
    return [];
  }
}

export interface SaveBookChapterInput {
  id?: string;
  bookId: string;
  parentChapterNumber: string;
  chapterNumber: string;
  category: string;
  titleBn: string;
  titleEn: string;
  summary: string;
  introNote: string;
  isFree: boolean;
  isNew: boolean;
  isPublished: boolean;
  order: number;
  sections: BookChapterSection[];
  existingCreatedAt?: BookChapterRecord['createdAt'];
}

export async function saveBookChapterAdmin(
  input: SaveBookChapterInput
): Promise<string> {
  const isUpdate = Boolean(input.id);
  const bookId = clip(input.bookId, BOOK_CMS_LIMITS.bookId.max);
  if (!BOOK_CMS_LIMITS.slugPattern.test(bookId)) {
    throw new Error('সঠিক বই নির্বাচন করুন।');
  }
  const chapterNumber = clip(input.chapterNumber, BOOK_CMS_LIMITS.chapterNumber.max);
  if (!chapterNumber) {
    throw new Error('অধ্যায় নম্বর লিখুন (যেমন: 02.2 বা 19)।');
  }
  const titleBn = clip(input.titleBn, BOOK_CMS_LIMITS.titleBn.max);
  if (titleBn.length < BOOK_CMS_LIMITS.titleBn.min) {
    throw new Error('অধ্যায়ের বাংলা শিরোনাম কমপক্ষে ২ অক্ষরের হতে হবে।');
  }
  if (input.sections.length > BOOK_CMS_LIMITS.maxSections) {
    throw new Error(`একটি অধ্যায়ে সর্বোচ্চ ${BOOK_CMS_LIMITS.maxSections}টি সেকশন/কার্ড রাখা যাবে।`);
  }
  const sections = input.sections.map((sec, idx) => sanitizeSection(sec, idx));

  const payload = {
    bookId,
    parentChapterNumber: clip(
      input.parentChapterNumber,
      BOOK_CMS_LIMITS.parentChapterNumber.max
    ),
    chapterNumber,
    category: clip(input.category, BOOK_CMS_LIMITS.chapterCategory.max),
    titleBn,
    titleEn: clip(input.titleEn, BOOK_CMS_LIMITS.titleEn.max),
    summary: clip(input.summary, BOOK_CMS_LIMITS.summary.max),
    introNote: clip(input.introNote, BOOK_CMS_LIMITS.introNote.max),
    isFree: Boolean(input.isFree),
    isNew: Boolean(input.isNew),
    isPublished: Boolean(input.isPublished),
    order: Math.max(
      BOOK_CMS_LIMITS.order.min,
      Math.min(BOOK_CMS_LIMITS.order.max, Math.round(Number(input.order) || 0))
    ),
    sections,
    createdAt: isUpdate && input.existingCreatedAt ? input.existingCreatedAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Client-side approximate byte check so Firestore never rejects > 1 MiB
  const approxBytes = new TextEncoder().encode(
    JSON.stringify({ ...payload, createdAt: 0, updatedAt: 0 })
  ).length;
  if (approxBytes > 920_000) {
    throw new Error(
      'এই অধ্যায়ের মোট ডাটা ও ছবি ১ MB লিমিটের কাছাকাছি হয়ে গেছে। কিছু ছবির সাইজ কমান বা অন্য একটি অধ্যায়ে ভাগ করে লিখুন।'
    );
  }

  const chapterId = isUpdate
    ? input.id!
    : `${bookId.slice(0, 40)}-ch-${chapterNumber
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`.slice(0, 120);

  try {
    await setDoc(doc(db, BOOK_CHAPTERS_COL, chapterId), payload);
    return chapterId;
  } catch (err) {
    handleFirestoreError(
      err,
      isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      `${BOOK_CHAPTERS_COL}/${chapterId}`
    );
    throw err;
  }
}

export async function deleteBookChapterAdmin(chapterId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, BOOK_CHAPTERS_COL, chapterId));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `${BOOK_CHAPTERS_COL}/${chapterId}`
    );
    throw err;
  }
}
