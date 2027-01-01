import type { Timestamp } from 'firebase/firestore';
import {
  BOOK_ITEM_ID,
  IPHONE_BOOK_ITEM_ID,
  SOFTWARE_BOOK_ITEM_ID,
} from './bookStore';

export interface CustomBookRecord {
  slug: string;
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
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface BookChapterSection {
  id: string;
  heading: string;
  symbol: string;
  appearance: string;
  body: string;
  bullets: string[];
  meterTest: string;
  faultSymptoms: string;
  imageUrl: string;
  imageAlt: string;
  warning: string;
}

export interface BookChapterRecord {
  id: string;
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
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/** Synchronized verbatim with firebase-blueprint.json & firestore.rules */
export const BOOK_CMS_LIMITS = {
  slugPattern: /^[a-zA-Z0-9_-]+$/,
  slug: { min: 1, max: 80 },
  bookId: { min: 1, max: 128 },
  titleBn: { min: 2, max: 160 },
  titleEn: { max: 160 },
  subtitle: { max: 320 },
  description: { max: 1500 },
  categoryLabel: { max: 60 },
  badgeText: { max: 30 },
  coverImageMaxLen: 150000,
  sectionImageMaxLen: 90000, // Slightly below rule's 100k cap for multi-photo safety
  pdfUrlMaxLen: 500,
  priceBdt: { min: 0, max: 50000 },
  regularPriceBdt: { min: 0, max: 100000 },
  order: { min: 0, max: 1000 },
  parentChapterNumber: { max: 12 },
  chapterNumber: { min: 1, max: 12 },
  chapterCategory: { max: 40 },
  summary: { max: 500 },
  introNote: { max: 1000 },
  maxSections: 10,
  sectionId: { min: 1, max: 40 },
  sectionHeading: { min: 1, max: 120 },
  sectionSymbol: { max: 20 },
  sectionAppearance: { max: 240 },
  sectionBody: { max: 2000 },
  maxBullets: 10,
  bulletText: { max: 240 },
  meterTest: { max: 600 },
  faultSymptoms: { max: 400 },
  imageAlt: { max: 140 },
  warning: { max: 400 },
} as const;

export const BUILT_IN_BOOK_TARGETS: ReadonlyArray<{
  id: string;
  label: string;
  shortLabel: string;
  accentHex: string;
}> = [
  {
    id: BOOK_ITEM_ID,
    label: 'Book 01: Android Hardware Repair (308p)',
    shortLabel: 'Hardware Book',
    accentHex: '#0B1F4D',
  },
  {
    id: SOFTWARE_BOOK_ITEM_ID,
    label: 'Book 02: Mobile Software & Locks (26p)',
    shortLabel: 'Software Book',
    accentHex: '#062E2B',
  },
  {
    id: IPHONE_BOOK_ITEM_ID,
    label: 'Book 03: iPhone Pro Edition (17 CH)',
    shortLabel: 'iPhone Pro',
    accentHex: '#1E3A5F',
  },
];

export function slugifyBookId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');
  if (cleaned.length >= 1) return cleaned.slice(0, BOOK_CMS_LIMITS.slug.max);
  return `book-${Date.now().toString(36)}`;
}

export function createEmptySection(index = 1): BookChapterSection {
  return {
    id: `sec-${Date.now().toString(36)}-${index}`,
    heading: '',
    symbol: '',
    appearance: '',
    body: '',
    bullets: [],
    meterTest: '',
    faultSymptoms: '',
    imageUrl: '',
    imageAlt: '',
    warning: '',
  };
}
