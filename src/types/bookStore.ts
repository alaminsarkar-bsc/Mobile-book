import type { Timestamp } from 'firebase/firestore';

export const ADMIN_EMAIL = 'alaminsarkar.bsc@gmail.com';
const BASE_PREFIX = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
export const PDF_ASSET_URL = `${BASE_PREFIX}assets/aistudio/Mobile_Repair_Hardware_Solution_Book_ea225f05.pdf`;
export const TOTAL_BOOK_PAGES = 308;
export const FREE_SAMPLE_END_PAGE = 6;
export const BOOK_ITEM_ID = 'main-hardware-book';
export const SOFTWARE_PDF_ASSET_URL = `${BASE_PREFIX}assets/aistudio/Mobile_Software_Repair_Solution_Book.pdf`;
export const SOFTWARE_TOTAL_BOOK_PAGES = 26;
export const SOFTWARE_BOOK_ITEM_ID = 'software-repair-book';
export const IPHONE_BOOK_ITEM_ID = 'iphone-repair-book';
export const IPHONE_TOTAL_BOOK_PAGES = 82;
export const IPHONE_READER_SECTIONS = 20;
export const IPHONE_FREE_SAMPLE_END_PAGE = 4;
export const BOTH_BOOKS_ITEM_ID = 'both-books';
export const WALLET_DEPOSIT_ITEM_ID = 'wallet-deposit';
export const TRAINING_TOTAL_FEE_BDT = 20000;
export const TRAINING_SEAT_BOOKING_FEE_BDT = 2000;

export type BookId =
  | 'main-hardware-book'
  | 'software-repair-book'
  | 'iphone-repair-book';
export interface BookCatalogEntry {
  id: BookId;
  code: string;
  shortLabel: string;
  label: string;
}
/** Single source of truth for all books — append future books here so combos & token access stay exact. */
export const BOOK_CATALOG: readonly BookCatalogEntry[] = [
  {
    id: BOOK_ITEM_ID,
    code: 'Book 01',
    shortLabel: 'Hardware (308p)',
    label: 'Hardware Repair PDF Book (308p)',
  },
  {
    id: SOFTWARE_BOOK_ITEM_ID,
    code: 'Book 02',
    shortLabel: 'Software (26p)',
    label: 'Mobile Software & Locks PDF Book (26p)',
  },
  {
    id: IPHONE_BOOK_ITEM_ID,
    code: 'Book 03',
    shortLabel: 'iPhone Pro (17 CH)',
    label: 'iPhone Diagnosis & Micro-Soldering Pro Edition (17 CH)',
  },
] as const;
export type BookAccessTarget = BookId | 'both-books';
export type StoreSettingId = 'main' | 'software_book' | 'iphone_book';

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'bank' | 'wallet';
export type MfsChannelMode = 'send_money' | 'payment' | 'agent';
export type OrderCategory =
  | 'book'
  | 'course'
  | 'remote'
  | 'product'
  | 'wallet'
  | 'bundle';
export type ProductCategory = 'software_license' | 'hardware_tool';
export type ProductDeliveryType =
  | 'instant_license'
  | 'remote_activation'
  | 'courier';
export type ProductStockStatus = 'in_stock' | 'pre_order' | 'out_of_stock';
export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'service_failed';
export type RefundTarget = 'wallet' | 'bkash' | 'nagad' | 'rocket' | 'bank';
export type RefundStatus = 'pending' | 'approved' | 'rejected';
export type TokenStatus = 'active' | 'revoked';
export type AccessScope = 'book' | 'course' | 'bundle';
export type DeviceType = 'mobile' | 'desktop';
export type DeviceChangeStatus = 'pending' | 'approved' | 'rejected';
export type RemotePlatform = 'android' | 'iphone';
export type TrainingExperienceLevel =
  | 'beginner'
  | 'basic_software'
  | 'working_technician';
export type TrainingShift = 'morning' | 'afternoon' | 'full_day';
export type TrainingStatus = 'pending' | 'approved' | 'completed' | 'rejected';
export type TrainingPaymentStatus =
  | 'pending_verification'
  | 'verified'
  | 'refunded';
export type TrainingInstallmentMethod =
  | 'cash'
  | 'bkash'
  | 'nagad'
  | 'rocket'
  | 'bank'
  | 'wallet';
export type ChatSenderRole = 'student' | 'admin';
export type AnnouncementTone = 'info' | 'emerald' | 'amber';
export type CertificateProgramType =
  | 'live_training'
  | 'video_course'
  | 'hardware_diploma';
export type CertificateStatus = 'valid' | 'revoked';
export type CouponDiscountType = 'fixed' | 'percent';
export type CouponScope =
  | 'all'
  | 'book'
  | 'course'
  | 'remote'
  | 'product'
  | 'bundle';
export type ReviewTargetType = 'book' | 'course' | 'product' | 'bundle';
export type ComboBookTarget =
  | ''
  | 'main-hardware-book'
  | 'software-repair-book'
  | 'iphone-repair-book'
  | 'both-books';
export type NoticeTargetView =
  | ''
  | 'storefront'
  | 'shop'
  | 'training'
  | 'courses'
  | 'remote'
  | 'tools'
  | 'certificates'
  | 'account';
export type TechResourceCategory =
  | 'driver'
  | 'flash_tool'
  | 'pinout'
  | 'firmware';
export type TechResourceAccessLevel = 'free' | 'verified_user';

export interface CheckoutItem {
  category: Exclude<OrderCategory, 'wallet'>;
  itemId: string;
  title: string;
  priceBdt: number;
  subtitle?: string;
  quantity?: number;
  softwareVersion?: string;
  prefillDeviceModel?: string;
  prefillRemoteId?: string;
  prefillBuyerPhone?: string;
}

export interface StoreProductRecord {
  id: string;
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
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductServerLinkRecord {
  productId: string;
  softwareVersion: string;
  serverDownloadUrl: string;
  downloadNote: string;
  updatedAt?: Timestamp;
}

export interface CartItem {
  productId: string;
  title: string;
  brand: string;
  productCategory: ProductCategory;
  deliveryType: ProductDeliveryType;
  priceBdt: number;
  softwareVersion?: string;
  imageUrl?: string;
  quantity: number;
}

export interface StoreSettings {
  bookTitle: string;
  bookSubtitle: string;
  priceBdt: number;
  regularPriceBdt: number;
  bkashNumber: string;
  bkashMode?: MfsChannelMode;
  nagadNumber: string;
  nagadMode?: MfsChannelMode;
  rocketNumber: string;
  rocketMode?: MfsChannelMode;
  bankDetails: string;
  whatsappNumber: string;
  paymentInstructions: string;
  isAvailable: boolean;
  isFree?: boolean;
  coverImageUrl?: string;
  comboFreeBookEnabled?: boolean;
  announcementEnabled?: boolean;
  announcementText?: string;
  announcementTone?: AnnouncementTone;
  apkDownloadUrl?: string;
  exeDownloadUrl?: string;
  referralBonusBdt?: number;
  videoAdEnabled?: boolean;
  videoAdFreeOnly?: boolean;
  videoAdUrl?: string;
  videoAdTitle?: string;
  videoAdSkipSeconds?: number;
  videoAdCtaUrl?: string;
  videoAdCtaLabel?: string;
  updatedAt?: Timestamp;
}

export interface SiteContent {
  brandShortName: string;
  brandFullName: string;
  founderName: string;
  founderTitleBadge: string;
  founderCredentials: string;
  founderPortraitUrl: string;
  labBannerUrl: string;
  labBannerCaption: string;
  founderEyebrow: string;
  founderHeading: string;
  founderBio: string;
  founderCallPrompt: string;
  highlight1: string;
  highlight2: string;
  highlight3: string;
  highlight4: string;
  heroEyebrowHardware: string;
  heroEyebrowSoftware: string;
  heroAuthorTagline: string;
  legalNoticeHeading: string;
  legalNoticeSummary: string;
  footerTitle: string;
  footerTagline: string;
  footerCopyrightLine: string;
  shopSectionEyebrow: string;
  shopSectionHeading: string;
  shopSectionSubtitle: string;
  shopSoftwareBadge: string;
  shopSoftwareTitle: string;
  shopSoftwareDesc: string;
  shopSoftwareImageUrl: string;
  shopHardwareBadge: string;
  shopHardwareTitle: string;
  shopHardwareDesc: string;
  shopHardwareImageUrl: string;
  trainingEyebrow: string;
  trainingHeading: string;
  trainingSubtitle: string;
  trainingBannerUrl: string;
  trainingImageCaption: string;
  trainingShopAddressNote: string;
  updatedAt?: Timestamp;
}

export interface InspirationItem {
  title: string;
  text: string;
  source: string;
}

export interface SiteInspirationConfig {
  enabled: boolean;
  revision: number;
  eyebrow: string;
  heading: string;
  subtitle: string;
  closingQuote: string;
  skipLabel: string;
  closeLabel: string;
  items: InspirationItem[];
  updatedAt?: Timestamp;
}

export const INSPIRATION_LIMITS = {
  eyebrow: 80,
  heading: 140,
  subtitle: 240,
  closingQuote: 240,
  skipLabel: 40,
  closeLabel: 40,
  itemTitle: 100,
  itemText: 500,
  itemSource: 120,
  maxItems: 8,
} as const;

export const DEFAULT_SITE_INSPIRATION: Omit<SiteInspirationConfig, 'updatedAt'> = {
  enabled: false,
  revision: 1,
  eyebrow: 'শিক্ষা ও হালাল পেশার অনুপ্রেরণা',
  heading: 'বিসমিল্লাহির রাহমানির রাহিম — শিখুন দক্ষতা ও সততার সাথে',
  subtitle:
    'মোবাইল সার্ভিসিংয়ের প্রতিটি শিক্ষার্থী ও টেকনিশিয়ানের জন্য জ্ঞান অর্জন এবং হালাল উপার্জন সম্পর্কে মূল্যবান ইসলামিক বাণী:',
  items: [
    {
      title: 'নিজ হাতের হালাল উপার্জন',
      text: 'নিজ হাতের উপার্জিত খাদ্যের চেয়ে উত্তম খাদ্য কেউ কখনো গ্রহণ করেনি।',
      source: 'সহীহ বুখারী',
    },
    {
      title: 'জ্ঞান অর্জনের গুরুত্ব',
      text: 'প্রত্যেক মুসলিমের ওপর জ্ঞান অর্জন করা ফরজ।',
      source: 'সুনানে ইবনে মাজাহ',
    },
    {
      title: 'কাজে নিখুঁত হওয়া',
      text: 'আল্লাহ তাআলা পছন্দ করেন যে, যখন তোমাদের কেউ কোনো কাজ করে, সে যেন তা নিখুঁতভাবে করে।',
      source: 'শুআবুল ঈমান, বাইহাকি',
    },
    {
      title: 'জ্ঞান বৃদ্ধির দোয়া',
      text: 'রব্বি যিদনি ইলমা — হে আমার প্রতিপালক! আমার জ্ঞান বৃদ্ধি করে দিন।',
      source: 'সূরা ত্বাহা: ১১৪',
    },
  ],
  closingQuote:
    'হালাল রিজিকের পথে দক্ষতাই সবচেয়ে বড় শক্তি — শিখুন নিখুঁতভাবে, সেবা দিন সততার সাথে।',
  skipLabel: 'Skip করুন',
  closeLabel: 'পড়েছি, বন্ধ করুন',
};

export type ReminderAudience = 'all' | 'buyers' | 'visitors';
export type ReminderTargetView =
  | 'storefront'
  | 'reader'
  | 'courses'
  | 'account'
  | 'shop'
  | 'training';

export interface ReminderSlot {
  id: string;
  enabled: boolean;
  time: string; // HH:MM (24h local time)
  audience: ReminderAudience;
  targetView: ReminderTargetView;
  title: string;
  body: string;
}

export interface SiteRemindersConfig {
  enabled: boolean;
  catchUpMinutes: number;
  slots: ReminderSlot[];
  updatedAt?: Timestamp;
}

export const REMINDER_LIMITS = {
  maxSlots: 6,
  title: 120,
  body: 320,
  catchUpMax: 720,
} as const;

export const DEFAULT_SITE_REMINDERS: Omit<SiteRemindersConfig, 'updatedAt'> = {
  enabled: false,
  catchUpMinutes: 240,
  slots: [
    {
      id: 'morning-read',
      enabled: true,
      time: '09:30',
      audience: 'all',
      targetView: 'reader',
      title: 'সকালের শুরুতে একটু শিখে নিন, {name}!',
      body: 'আজকের মাত্র ১০ মিনিট পড়া আপনাকে আরও দক্ষ টেকনিশিয়ান করে তুলবে। আপনার {book} খুলে একটি টপিক দেখে নিন।',
    },
    {
      id: 'afternoon-practice',
      enabled: true,
      time: '14:30',
      audience: 'buyers',
      targetView: 'reader',
      title: '{name}, আপনার {book} অপেক্ষা করছে!',
      body: 'দুপুরের অবসরে একটি নতুন স্কিম্যাটিক বা রিপেয়ার টিপস পড়ে নিন — নিয়মিত প্র্যাকটিসেই সাফল্য আসে।',
    },
    {
      id: 'evening-visit',
      enabled: true,
      time: '20:30',
      audience: 'all',
      targetView: 'storefront',
      title: 'শুভ সন্ধ্যা {name}! আজকের রিভিশন হয়েছে কি?',
      body: 'নতুন টিপস, আপডেট বা আপনার কেনা বই পড়তে একবার Al Amin Hardware Academy-তে ঘুরে আসুন।',
    },
  ],
};

export interface WalletRecord {
  uid: string;
  email: string;
  displayName: string;
  balanceBdt: number;
  totalSpentBdt: number;
  demoClaimed: boolean;
  referralCount?: number;
  referralBonusBdt?: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type UserProfileExperience =
  | ''
  | 'beginner'
  | 'intermediate'
  | 'professional';

export interface UserProfileRecord {
  uid: string;
  customerId: string;
  email: string;
  displayName: string;
  phone: string;
  whatsapp: string;
  shopName: string;
  district: string;
  address: string;
  experienceLevel: UserProfileExperience;
  bio: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/**
 * Generates a clean, permanent, human-friendly Support ID (e.g. AAH-482913)
 * deterministically from any Firebase UID so users and Admin always see the
 * exact same short code even before the user saves a profile document.
 */
export function formatCustomerId(uid: string): string {
  const clean = (uid || '').trim();
  if (!clean) return 'AAH-000000';
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const num = (Math.abs(hash >>> 0) % 900000) + 100000;
  return `AAH-${num}`;
}

export interface OrderRecord {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  orderCategory: OrderCategory;
  itemId: string;
  itemTitle: string;
  quantity?: number;
  deviceInfo: string;
  paymentMethod: PaymentMethod;
  paymentMode?: MfsChannelMode;
  senderNumber: string;
  transactionId: string;
  amountBdt: number;
  status: OrderStatus;
  accessTokenCode: string;
  deliveredLicense?: string;
  softwareVersion?: string;
  deliveredDownloadUrl?: string;
  downloadNote?: string;
  courierName?: string;
  trackingNumber?: string;
  couponCode?: string;
  discountBdt?: number;
  referredByUid?: string;
  referralCredited?: boolean;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ProductLicenseStatus = 'available' | 'assigned' | 'revoked';

export interface ProductLicenseRecord {
  id: string;
  productId: string;
  productTitle: string;
  licenseKey: string;
  note: string;
  status: ProductLicenseStatus;
  assignedOrderId: string;
  assignedBuyerUid: string;
  assignedBuyerEmail: string;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  assignedAt?: Timestamp | null;
}

export interface AccessTokenRecord {
  id: string;
  tokenCode: string;
  label: string;
  orderId: string;
  buyerUid: string;
  accessScope: AccessScope;
  courseId: string;
  /** Exact list of book IDs unlocked by this token (authoritative when present; never grants future books). */
  allowedBookIds?: string[];
  /** Exact list of video course IDs unlocked by this token (authoritative when present; stops unrelated course enrollment). */
  allowedCourseIds?: string[];
  status: TokenStatus;
  viewCount: number;
  maxViews: number;
  mobileDeviceId?: string;
  mobileDeviceName?: string;
  desktopDeviceId?: string;
  desktopDeviceName?: string;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DeviceChangeRequestRecord {
  id: string;
  tokenCode: string;
  requesterUid: string;
  requesterEmail: string;
  requesterName: string;
  deviceType: DeviceType;
  newDeviceId: string;
  newDeviceName: string;
  previousDeviceName: string;
  reason: string;
  status: DeviceChangeStatus;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CourseRecord {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  priceBdt: number;
  regularPriceBdt: number;
  durationLabel: string;
  previewVideoUrl: string;
  lessonSummaries: string[];
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CourseLessonRecord {
  id: string;
  courseId: string;
  orderIndex: number;
  title: string;
  duration: string;
  videoUrl: string;
  isFreePreview: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EnrollmentRecord {
  id: string;
  buyerUid: string;
  courseId: string;
  tokenCode: string;
  createdAt?: Timestamp;
}

export const DEFAULT_REMOTE_PRICE_LABEL = 'আলোচনা সাপেক্ষে';
export const DEFAULT_REMOTE_CONTACT_NOTE =
  'সরাসরি সাপোর্ট টিমের সাথে যোগাযোগ করে আলোচনা সাপেক্ষে সার্ভিস চার্জ জেনে নিন।';

export interface RemoteServiceRecord {
  id: string;
  platform: RemotePlatform;
  title: string;
  description: string;
  supportedModels: string;
  priceLabel: string;
  hasLegacyPriceBdt?: boolean;
  estimatedTime: string;
  isAvailable: boolean;
  imageUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RefundRequestRecord {
  id: string;
  orderId: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  itemTitle: string;
  amountBdt: number;
  refundTarget: RefundTarget;
  accountDetails: string;
  reason: string;
  status: RefundStatus;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TrainingInstallmentRecord {
  id: string;
  amountBdt: number;
  method: TrainingInstallmentMethod;
  reference: string;
  note: string;
  paidDate: string;
}

export interface TrainingFeeSummary {
  baseTotalBdt: number;
  discountBdt: number;
  netTotalBdt: number;
  bookingPaidBdt: number;
  installmentsPaidBdt: number;
  totalPaidBdt: number;
  dueBdt: number;
  overpaidBdt: number;
  progressPercent: number;
  isFullyPaid: boolean;
  isCustomFee: boolean;
}

export interface TrainingApplicationRecord {
  id: string;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  districtAddress: string;
  experienceLevel: TrainingExperienceLevel;
  preferredShift: TrainingShift;
  motivationNote: string;
  bookingFeeBdt: number;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  paymentStatus: TrainingPaymentStatus;
  status: TrainingStatus;
  seatConfirmationId: string;
  adminNote: string;
  totalFeeBdt?: number;
  discountBdt?: number;
  feeNote?: string;
  installments?: TrainingInstallmentRecord[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function computeTrainingFeeSummary(
  app: Pick<
    TrainingApplicationRecord,
    'bookingFeeBdt' | 'paymentStatus' | 'totalFeeBdt' | 'discountBdt' | 'installments'
  >
): TrainingFeeSummary {
  const rawTotal = Number(app.totalFeeBdt);
  const baseTotalBdt =
    Number.isFinite(rawTotal) && rawTotal >= 0
      ? Math.round(rawTotal)
      : TRAINING_TOTAL_FEE_BDT;
  const rawDiscount = Number(app.discountBdt);
  const discountBdt = Number.isFinite(rawDiscount)
    ? Math.max(0, Math.min(baseTotalBdt, Math.round(rawDiscount)))
    : 0;
  const netTotalBdt = Math.max(0, baseTotalBdt - discountBdt);
  const bookingAmount = Math.max(
    0,
    Math.round(Number(app.bookingFeeBdt) || TRAINING_SEAT_BOOKING_FEE_BDT)
  );
  const bookingPaidBdt = app.paymentStatus === 'verified' ? bookingAmount : 0;
  const installmentsPaidBdt = (app.installments ?? []).reduce((sum, item) => {
    const val = Number(item.amountBdt);
    return Number.isFinite(val) && val > 0 ? sum + Math.round(val) : sum;
  }, 0);
  const totalPaidBdt = bookingPaidBdt + installmentsPaidBdt;
  const dueBdt = Math.max(0, netTotalBdt - totalPaidBdt);
  const overpaidBdt = Math.max(0, totalPaidBdt - netTotalBdt);
  const progressPercent =
    netTotalBdt > 0
      ? Math.min(100, Math.round((totalPaidBdt / netTotalBdt) * 100))
      : 100;
  const isFullyPaid =
    dueBdt === 0 && (app.paymentStatus === 'verified' || netTotalBdt === 0 || totalPaidBdt >= netTotalBdt);
  const isCustomFee = baseTotalBdt !== TRAINING_TOTAL_FEE_BDT || discountBdt > 0;

  return {
    baseTotalBdt,
    discountBdt,
    netTotalBdt,
    bookingPaidBdt,
    installmentsPaidBdt,
    totalPaidBdt,
    dueBdt,
    overpaidBdt,
    progressPercent,
    isFullyPaid,
    isCustomFee,
  };
}

export interface SupportThreadRecord {
  id: string;
  userUid: string;
  userName: string;
  userEmail: string;
  userPhotoUrl: string;
  topic: string;
  lastMessage: string;
  lastSenderRole: ChatSenderRole;
  unreadByAdmin: boolean;
  unreadByUser: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SupportMessageRecord {
  id: string;
  threadUid: string;
  senderUid: string;
  senderName: string;
  senderRole: ChatSenderRole;
  text: string;
  createdAt?: Timestamp;
}

export interface CertificateRecord {
  id: string;
  certificateId: string;
  studentUid: string;
  studentName: string;
  programTitle: string;
  programType: CertificateProgramType;
  batchOrRef: string;
  gradeOrRemarks: string;
  issuedDateLabel: string;
  issuedByName: string;
  status: CertificateStatus;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CouponRecord {
  id: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderBdt: number;
  maxUses: number;
  usedCount: number;
  appliesTo: CouponScope;
  description: string;
  isActive: boolean;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TechResourceRecord {
  id: string;
  title: string;
  category: TechResourceCategory;
  brandOrCpu: string;
  versionLabel: string;
  description: string;
  downloadUrl: string;
  accessLevel: TechResourceAccessLevel;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CourseQuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

export interface CourseQuizRecord {
  courseId: string;
  isEnabled: boolean;
  passPercent: number;
  questions: CourseQuizQuestion[];
  updatedAt?: Timestamp;
}

export interface CourseProgressRecord {
  id: string;
  buyerUid: string;
  courseId: string;
  completedLessonIds: string[];
  quizPassed: boolean;
  quizScorePercent: number;
  quizAttempts: number;
  certificateId: string;
  updatedAt?: Timestamp;
}

export interface ReviewRecord {
  id: string;
  targetType: ReviewTargetType;
  targetId: string;
  targetTitle: string;
  reviewerUid: string;
  reviewerName: string;
  rating: number;
  comment: string;
  adminReply: string;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ComboBundleRecord {
  id: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  includedBookTarget: ComboBookTarget;
  /** Exact list of book IDs included in this combo pack (authoritative when present; supports any combination & future books). */
  includedBookIds?: string[];
  includedCourseIds: string[];
  includedBonusNote: string;
  priceBdt: number;
  regularPriceBdt: number;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type VisitorUserType = 'guest' | 'member' | 'admin';

export interface ActiveVisitorRecord {
  id: string;
  sessionId: string;
  uid: string;
  displayName: string;
  userEmail: string;
  userType: VisitorUserType;
  currentView: string;
  pageLabel: string;
  deviceType: DeviceType;
  deviceName: string;
  startedAt?: Timestamp;
  lastSeenAt?: Timestamp;
}

export interface NoticeRecord {
  id: string;
  title: string;
  message: string;
  tone: AnnouncementTone;
  ctaLabel: string;
  ctaView: NoticeTargetView;
  offerEndsAtMs: number;
  isPinned: boolean;
  isPublished: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Synchronized verbatim with firebase-blueprint.json bounds & patterns
export const SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  tokenPattern: /^[A-Z0-9-]+$/,
  certIdPattern: /^CERT-[A-Z0-9-]+$/,
  customerIdPattern: /^AAH-[0-9]{6}$/,
  couponCodePattern: /^[A-Z0-9_-]{3,32}$/,
  profileName: { min: 1, max: 100 },
  profileEmail: { max: 150 },
  profilePhone: { max: 25 },
  profileShopName: { max: 120 },
  profileDistrict: { max: 60 },
  profileAddress: { max: 240 },
  profileBio: { max: 300 },
  bookTitle: { min: 3, max: 160 },
  bookSubtitle: { min: 3, max: 320 },
  priceBdt: { min: 1, max: 50000 },
  coursePriceBdt: { min: 0, max: 50000 },
  regularPriceBdt: { min: 0, max: 100000 },
  orderAmountBdt: { min: 1, max: 100000 },
  walletBalanceBdt: { min: 0, max: 500000 },
  phoneNumber: { max: 30 },
  bankDetails: { max: 400 },
  paymentInstructions: { max: 800 },
  buyerName: { min: 2, max: 100 },
  buyerEmail: { min: 5, max: 150 },
  buyerPhone: { min: 6, max: 25 },
  itemId: { min: 1, max: 128 },
  itemTitle: { min: 2, max: 160 },
  orderQuantity: { min: 1, max: 50 },
  deviceInfo: { max: 600 },
  senderNumber: { min: 4, max: 40 },
  transactionId: { min: 4, max: 64 },
  adminNote: { max: 300 },
  tokenCode: { min: 8, max: 40 },
  tokenLabel: { min: 1, max: 80 },
  maxViews: { min: 1, max: 100000 },
  courseTitle: { min: 3, max: 160 },
  courseSubtitle: { min: 3, max: 320 },
  courseCategory: { min: 2, max: 60 },
  durationLabel: { min: 1, max: 60 },
  previewVideoUrl: { max: 400 },
  lessonTitle: { min: 2, max: 160 },
  lessonDuration: { min: 1, max: 40 },
  lessonVideoUrl: { min: 5, max: 500 },
  lessonSummariesMax: 30,
  serviceTitle: { min: 3, max: 140 },
  serviceDescription: { min: 3, max: 360 },
  supportedModels: { min: 2, max: 180 },
  estimatedTime: { min: 2, max: 60 },
  serviceImageUrl: { max: 150000 },
  productTitle: { min: 3, max: 140 },
  productSubtitle: { min: 3, max: 320 },
  productBrand: { min: 1, max: 60 },
  productPriceBdt: { min: 1, max: 100000 },
  productRegularPriceBdt: { min: 0, max: 150000 },
  deliveredLicense: { max: 600 },
  softwareVersion: { max: 60 },
  deliveredDownloadUrl: { max: 500 },
  downloadNote: { max: 240 },
  licenseKey: { min: 3, max: 600 },
  licenseNote: { max: 200 },
  refundAccountDetails: { min: 4, max: 160 },
  refundReason: { min: 5, max: 400 },
  districtAddress: { min: 2, max: 160 },
  trainingMotivation: { max: 350 },
  seatConfirmationId: { max: 32 },
  trainingFeeBdt: { min: 0, max: 500000 },
  trainingDiscountBdt: { min: 0, max: 500000 },
  trainingFeeNote: { max: 200 },
  trainingMaxInstallments: 24,
  trainingInstallmentAmountBdt: { min: 1, max: 500000 },
  trainingInstallmentRef: { max: 64 },
  trainingInstallmentNote: { max: 160 },
  chatUserPhotoUrl: { max: 500 },
  chatTopic: { max: 80 },
  chatLastMessage: { max: 300 },
  chatMessageText: { min: 1, max: 1000 },
  deviceId: { min: 4, max: 128 },
  deviceName: { max: 120 },
  deviceChangeReason: { min: 5, max: 400 },
  announcementText: { max: 240 },
  apkDownloadUrl: { max: 400 },
  exeDownloadUrl: { max: 400 },
  referralBonusBdt: { min: 0, max: 5000 },
  videoAdUrl: { max: 400 },
  videoAdTitle: { max: 120 },
  videoAdSkipSeconds: { min: 0, max: 60 },
  videoAdCtaUrl: { max: 300 },
  videoAdCtaLabel: { max: 40 },
  courierName: { max: 80 },
  trackingNumber: { max: 80 },
  couponCode: { min: 3, max: 32 },
  couponDescription: { max: 160 },
  certId: { min: 8, max: 40 },
  certProgramTitle: { min: 3, max: 160 },
  certBatchOrRef: { max: 80 },
  certRemarks: { max: 120 },
  certDateLabel: { min: 4, max: 40 },
  techTitle: { min: 3, max: 140 },
  techBrandOrCpu: { min: 1, max: 80 },
  techVersionLabel: { max: 40 },
  techDescription: { min: 3, max: 360 },
  techDownloadUrl: { min: 5, max: 500 },
  quizPassPercent: { min: 40, max: 100 },
  quizQuestionsMax: 20,
  quizQuestionText: { min: 4, max: 240 },
  quizOptionText: { min: 1, max: 140 },
  progressLessonsMax: 200,
  reviewRating: { min: 1, max: 5 },
  reviewComment: { min: 0, max: 500 },
  reviewAdminReply: { max: 300 },
  bundleTitle: { min: 3, max: 160 },
  bundleSubtitle: { min: 3, max: 320 },
  bundleBadge: { max: 40 },
  bundleBooksMax: 20,
  tokenAllowedBooksMax: 20,
  tokenAllowedCoursesMax: 10,
  bundleCoursesMax: 10,
  bundleBonusNote: { max: 240 },
  bundlePriceBdt: { min: 1, max: 100000 },
  bundleRegularPriceBdt: { min: 0, max: 150000 },
  noticeTitle: { min: 3, max: 120 },
  noticeMessage: { min: 3, max: 400 },
  noticeCtaLabel: { max: 40 },
} as const;

export const DEFAULT_SUPPORT_PHONE = '01411170955';

const LEGACY_PLACEHOLDER_PHONES = new Set([
  '+8801700000000',
  '8801700000000',
  '01700000000',
  '01700-000000',
  '+8801700-000000',
  '01XXXXXXXXX',
]);

export interface SupportContactLinks {
  displayNumber: string;
  telHref: string;
  whatsappHref: string;
}

export function formatSupportContact(
  rawPhone?: string,
  prefilledMessage?: string
): SupportContactLinks {
  const trimmed = (rawPhone ?? '').trim();
  const normalizedInput = trimmed.replace(/[\s()-]/g, '');
  const activeRaw =
    !normalizedInput || LEGACY_PLACEHOLDER_PHONES.has(normalizedInput) || LEGACY_PLACEHOLDER_PHONES.has(trimmed)
      ? DEFAULT_SUPPORT_PHONE
      : trimmed;

  const digits = activeRaw.replace(/\D/g, '');
  let displayNumber = activeRaw;
  let telHref = `tel:${activeRaw.replace(/[^\d+]/g, '')}`;
  let waDigits = digits;

  if (/^01\d{9}$/.test(digits)) {
    displayNumber = digits;
    telHref = `tel:${digits}`;
    waDigits = `88${digits}`;
  } else if (/^8801\d{9}$/.test(digits)) {
    const localDigits = `0${digits.slice(3)}`;
    displayNumber = localDigits;
    telHref = `tel:${localDigits}`;
    waDigits = digits;
  } else if (digits) {
    telHref = activeRaw.startsWith('+') ? `tel:+${digits}` : `tel:${digits}`;
  }

  const query = prefilledMessage
    ? `?text=${encodeURIComponent(prefilledMessage)}`
    : '';
  const whatsappHref = waDigits
    ? `https://wa.me/${waDigits}${query}`
    : `https://wa.me/88${DEFAULT_SUPPORT_PHONE}${query}`;

  return {
    displayNumber,
    telHref,
    whatsappHref,
  };
}

export interface MfsChannelMeta {
  mode: MfsChannelMode;
  accountTypeBadge: string;
  shortAction: string;
  bnActionLabel: string;
  bnInstructionLine: string;
}

export function normalizeMfsMode(raw?: string): MfsChannelMode {
  if (raw === 'payment' || raw === 'agent') return raw;
  return 'send_money';
}

export function getPaymentMethodMode(
  settings: Pick<StoreSettings, 'bkashMode' | 'nagadMode' | 'rocketMode'>,
  method: PaymentMethod
): MfsChannelMode {
  if (method === 'bkash') return normalizeMfsMode(settings.bkashMode);
  if (method === 'nagad') return normalizeMfsMode(settings.nagadMode);
  if (method === 'rocket') return normalizeMfsMode(settings.rocketMode);
  return 'payment';
}

export function getMfsChannelMeta(
  method: PaymentMethod,
  mode: MfsChannelMode
): MfsChannelMeta {
  if (method === 'bank') {
    return {
      mode: 'payment',
      accountTypeBadge: 'Bank Account · Bank Transfer',
      shortAction: 'Bank Transfer',
      bnActionLabel: 'ব্যাংক ট্রান্সফার (Payment / Transfer)',
      bnInstructionLine:
        'উপরের ব্যাংক অ্যাকাউন্টে টাকা পাঠিয়ে Transaction ID / Reference এখানে পেস্ট করে সাবমিট করুন।',
    };
  }
  if (mode === 'payment') {
    return {
      mode: 'payment',
      accountTypeBadge: 'Merchant Account · Payment',
      shortAction: 'Make Payment',
      bnActionLabel: 'Payment (মার্চেন্ট পেমেন্ট)',
      bnInstructionLine:
        'অ্যাপের Payment / Make Payment অপশন থেকে পেমেন্ট করুন এবং প্রাপ্ত ট্রানজেকশন আইডি (TrxID) এখানে পেস্ট করে সাবমিট করুন।',
    };
  }
  if (mode === 'agent') {
    return {
      mode: 'agent',
      accountTypeBadge: 'Agent Account · Cash Out',
      shortAction: 'Agent / Cash Out',
      bnActionLabel: 'Agent / Cash Out (পার্সোনাল এজেন্ট)',
      bnInstructionLine:
        'অ্যাপের Cash Out / Agent অপশন থেকে টাকা পাঠান এবং প্রাপ্ত ট্রানজেকশন আইডি (TrxID) এখানে পেস্ট করে সাবমিট করুন।',
    };
  }
  return {
    mode: 'send_money',
    accountTypeBadge: 'Personal Account · Send Money',
    shortAction: 'Send Money',
    bnActionLabel: 'Send Money (পার্সোনাল সেন্ড মানি)',
    bnInstructionLine:
      'উপরের নম্বরে সেন্ড মানি করুন এবং মেসেজ/অ্যাপ থেকে ট্রানজেকশন আইডি (TrxID) কপি করে এখানে পেস্ট করে সাবমিট করুন।',
  };
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  bookTitle: 'Android Mobile Hardware & Schematic Repair',
  bookSubtitle:
    'Mobile Electronics Basic ও Component Identification থেকে Power/PMIC, Subsystems, Motherboard Track, Water Damage, BGA Reballing ও Schematic Net Name-এর সম্পূর্ণ প্রশিক্ষণ বই।',
  priceBdt: 499,
  regularPriceBdt: 950,
  bkashNumber: '01700-000000',
  bkashMode: 'send_money',
  nagadNumber: '01700-000000',
  nagadMode: 'send_money',
  rocketNumber: '01700-000000',
  rocketMode: 'send_money',
  bankDetails:
    'Dutch-Bangla Bank / Islami Bank — Seller updates account details in Admin Panel',
  whatsappNumber: DEFAULT_SUPPORT_PHONE,
  paymentInstructions:
    '১. উপরে দেখানো নম্বরে নির্ধারিত পদ্ধতিতে (Send Money / Payment) সঠিক পরিমাণ টাকা পাঠান।\n২. টাকা পাঠানো সফল হলে মেসেজ বা অ্যাপ থেকে Transaction ID (TrxID) কপি করুন।\n৩. নিচের Transaction ID ঘরে ট্রানজেকশন আইডি পেস্ট করে আপনার প্রেরক নম্বরসহ ফর্মটি সাবমিট করুন।\n৪. যাচাই সম্পন্ন হলেই আপনার ওয়ালেট ব্যালেন্স, বই, কোর্স বা রিমোট সার্ভিস অটোমেটিক চালু হবে।',
  isAvailable: true,
  isFree: false,
  coverImageUrl: '',
  comboFreeBookEnabled: false,
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'info',
  apkDownloadUrl:
    'https://github.com/alaminsarkar-bsc/Mobile-book/releases/download/android-v5.0.21/Al-Amin-Hardware-Academy-v5.0.21.apk',
  exeDownloadUrl:
    'https://github.com/alaminsarkar-bsc/Mobile-book/releases/download/windows-latest/Al-Amin-Hardware-Academy-Setup.exe',
  referralBonusBdt: 50,
  videoAdEnabled: false,
  videoAdFreeOnly: true,
  videoAdUrl: '',
  videoAdTitle: 'Sponsored Video',
  videoAdSkipSeconds: 5,
  videoAdCtaUrl: '',
  videoAdCtaLabel: 'বিস্তারিত দেখুন',
};

export const DEFAULT_SOFTWARE_BOOK_SETTINGS: StoreSettings = {
  bookTitle: 'Mobile Software, Flashing & iPhone iOS Repair Solution',
  bookSubtitle:
    'Basic থেকে Pro—ADB, Fastboot, Flashing, যেকোনো CPU-র শুরু-থেকে-শেষ Step-by-Step IMEI/Baseband রিপেয়ার (MTK, Qualcomm, Unisoc, Exynos, Kirin, Apple), সব লক (FRP, Mi Account, KG, MDM, iCloud), Dead Boot ও iPhone iOS সমাধানের ১২টি অধ্যায়ের গাইড।',
  priceBdt: 499,
  regularPriceBdt: 950,
  bkashNumber: DEFAULT_STORE_SETTINGS.bkashNumber,
  bkashMode: DEFAULT_STORE_SETTINGS.bkashMode,
  nagadNumber: DEFAULT_STORE_SETTINGS.nagadNumber,
  nagadMode: DEFAULT_STORE_SETTINGS.nagadMode,
  rocketNumber: DEFAULT_STORE_SETTINGS.rocketNumber,
  rocketMode: DEFAULT_STORE_SETTINGS.rocketMode,
  bankDetails: DEFAULT_STORE_SETTINGS.bankDetails,
  whatsappNumber: DEFAULT_STORE_SETTINGS.whatsappNumber,
  paymentInstructions: DEFAULT_STORE_SETTINGS.paymentInstructions,
  isAvailable: true,
  isFree: false,
  coverImageUrl: '',
  comboFreeBookEnabled: false,
};

export const DEFAULT_IPHONE_BOOK_SETTINGS: StoreSettings = {
  bookTitle: 'iPhone Diagnosis & Micro-Soldering Pro Edition',
  bookSubtitle:
    'আইফোন রিপেয়ারিং বেসিক থেকে প্রফেশনাল স্পেশালিস্ট গাইডবুক — ১৭টি সম্পূর্ণ বাংলা অধ্যায়, ৮টি ভেক্টর সার্কিট ডায়াগ্রাম, Panic Full লগ ডিকোডিং, eSIM/Dual-SIM, USB-C (CD3217/Ace3), NAND Purple Mode, iOS 18 Repair Assistant, গ্রিন-স্ক্রিন জাম্পার ও সম্পূর্ণ বোর্ড সোয়াপ (Board Swap) A2Z।',
  priceBdt: 499,
  regularPriceBdt: 999,
  bkashNumber: DEFAULT_STORE_SETTINGS.bkashNumber,
  bkashMode: DEFAULT_STORE_SETTINGS.bkashMode,
  nagadNumber: DEFAULT_STORE_SETTINGS.nagadNumber,
  nagadMode: DEFAULT_STORE_SETTINGS.nagadMode,
  rocketNumber: DEFAULT_STORE_SETTINGS.rocketNumber,
  rocketMode: DEFAULT_STORE_SETTINGS.rocketMode,
  bankDetails: DEFAULT_STORE_SETTINGS.bankDetails,
  whatsappNumber: DEFAULT_STORE_SETTINGS.whatsappNumber,
  paymentInstructions: DEFAULT_STORE_SETTINGS.paymentInstructions,
  isAvailable: true,
  isFree: false,
  coverImageUrl: '',
  comboFreeBookEnabled: false,
};

export interface IphoneChapterItem {
  number: string;
  sectionId: string;
  titleBn: string;
  titleEn: string;
  category: 'Basic' | 'Intermediate' | 'Advanced' | 'Professional';
  startPage: number;
  estimatedPages: number;
  topics: string;
}

export const IPHONE_BOOK_CHAPTERS: IphoneChapterItem[] = [
  {
    number: '01',
    sectionId: 'ch-1',
    titleBn: 'অধ্যায় ১: মোবাইল রিপেয়ারিং-এর ফাউন্ডেশন, টুলস ও ESD নিরাপত্তা',
    titleEn: 'Foundation, Lab Tools & ESD Safety',
    category: 'Basic',
    startPage: 4,
    estimatedPages: 4,
    topics: 'নিরাপদ ল্যাব সেটআপ, ESD সুরক্ষা, মাল্টিমিটার ও DC পাওয়ার সাপ্লাইয়ের সঠিক ব্যবহার।',
  },
  {
    number: '02',
    sectionId: 'ch-2',
    titleBn: 'অধ্যায় ২: কাস্টমার হিস্ট্রি নেওয়া ও প্রফেশনাল ডায়াগনসিস প্রোটোকল',
    titleEn: 'Customer History & Pre-Repair Intake',
    category: 'Basic',
    startPage: 5,
    estimatedPages: 4,
    topics: 'ফোন খোলার আগে সঠিক প্রশ্ন, ইনটেক চেকলিস্ট এবং ৮০% সমস্যা শনাক্ত করার প্রোটোকল।',
  },
  {
    number: '03',
    sectionId: 'ch-3',
    titleBn: 'অধ্যায় ৩: আইফোন ইন্টারনাল আর্কিটেকচার ও জেনারেশন পার্থক্য',
    titleEn: 'Internal Architecture & Parts Pairing',
    category: 'Basic',
    startPage: 6,
    estimatedPages: 3,
    topics: 'iPhone 6 থেকে iPhone 16 মাদারবোর্ডের বিবর্তন, সাব-সিস্টেম ও Apple Serial Pairing।',
  },
  {
    number: '04',
    sectionId: 'ch-4',
    titleBn: 'অধ্যায় ৪: বেসিক রিপেয়ারিং ও সেফ ডিসঅ্যাসেম্বলি',
    titleEn: 'Safe Disassembly, Screen, Battery & Back Glass',
    category: 'Basic',
    startPage: 7,
    estimatedPages: 5,
    topics: 'স্ক্রিন না ভেঙে খোলা, তাপমাত্রা প্রোফাইল, ফ্লেক্স সতর্কতা, ব্যাটারি ও ব্যাক গ্লাস রিপ্লেসমেন্ট।',
  },
  {
    number: '05',
    sectionId: 'ch-5',
    titleBn: 'অধ্যায় ৫: স্কিমেটিক, বোর্ডভিউ ও আইফোন পাওয়ার সিকোয়েন্স',
    titleEn: 'Schematics, Boardview & Boot Sequence',
    category: 'Intermediate',
    startPage: 8,
    estimatedPages: 5,
    topics: 'চিপ-লেভেল স্কিমেটিক, বোর্ডভিউ রিডিং, পাওয়ার রেল ও আইফোন বুট সিকোয়েন্স ডায়াগ্রাম।',
  },
  {
    number: '06',
    sectionId: 'ch-6',
    titleBn: 'অধ্যায় ৬: DC Power Supply ডায়াগনসিস ও ডেড ফোন রিপেয়ার',
    titleEn: 'DC Ammeter Reading & Dead iPhone Repair',
    category: 'Intermediate',
    startPage: 9,
    estimatedPages: 5,
    topics: '4.2V DC রিডিং বিশ্লেষণ, শর্ট সার্কিট, PMIC, Tristar/Hydra ও ডেড আইফোন ফ্লোচার্ট।',
  },
  {
    number: '07',
    sectionId: 'ch-7',
    titleBn: 'অধ্যায় ৭: চার্জিং সিস্টেম, নো-চার্জ ও Tristar/Hydra রিপেয়ার',
    titleEn: 'Charging System, USB Meter & Tristar/Hydra IC',
    category: 'Intermediate',
    startPage: 10,
    estimatedPages: 4,
    topics: 'নো-চার্জ, স্লো চার্জ, ফেক চার্জ, Accessory Not Supported ও চার্জিং সার্কিট ডায়াগ্রাম।',
  },
  {
    number: '08',
    sectionId: 'ch-8',
    titleBn: 'অধ্যায় ৮: ডিসপ্লে, ব্যাকলাইট, টাচ ও গ্রিন/হোয়াইট স্ক্রিন রিপেয়ার',
    titleEn: 'Display, Backlight, Touch & Graphics',
    category: 'Intermediate',
    startPage: 11,
    estimatedPages: 4,
    topics: 'No Display বনাম No Backlight, বুস্ট সার্কিট, টাচ আইসি ও OLED গ্রিন/হোয়াইট স্ক্রিন।',
  },
  {
    number: '09',
    sectionId: 'ch-9',
    titleBn: 'অধ্যায় ৯: অডিও, নেটওয়ার্ক, Wi-Fi, ক্যামেরা ও Face ID ট্রাবলশুটিং',
    titleEn: 'Audio, Baseband, Wi-Fi, Camera & Face ID',
    category: 'Advanced',
    startPage: 12,
    estimatedPages: 5,
    topics: 'Audio IC, No Service / Blank IMEI, Grayed-out Wi-Fi, ব্ল্যাক ক্যামেরা ও Face ID ফল্ট।',
  },
  {
    number: '10',
    sectionId: 'ch-10',
    titleBn: 'অধ্যায় ১০: প্যানিক রিপোর্ট (Panic Full Log) পড়া ও ডিকোড করার মাস্টারক্লাস',
    titleEn: 'Complete Panic Full Log Reading & Analysis Mastery',
    category: 'Advanced',
    startPage: 13,
    estimatedPages: 7,
    topics: 'Analytics panic-full লগ, Hex Bitmask, I2C সেন্সর ও ৩ মিনিটে নষ্ট ফ্লেক্স/আইসি শনাক্তকরণ।',
  },
  {
    number: '11',
    sectionId: 'ch-11',
    titleBn: 'অধ্যায় ১১: সফটওয়্যার, DFU মোড, iTunes/3uTools এরর কোড ও ডেটা রিকভারি',
    titleEn: 'Software, DFU Modes, Error Codes & Data Rescue',
    category: 'Intermediate',
    startPage: 14,
    estimatedPages: 4,
    topics: 'Update বনাম Restore, DFU মোড, এরর কোড ৪০০৫/৯/১৪/৪০১৩ বিশ্লেষণ ও ডেটা রিকভারি।',
  },
  {
    number: '12',
    sectionId: 'ch-12',
    titleBn: 'অধ্যায় ১২: মাইক্রো-সোল্ডারিং, BGA Reballing ও IC রিপ্লেসমেন্ট',
    titleEn: 'Micro-Soldering, Temperature Profiles & Reballing',
    category: 'Advanced',
    startPage: 15,
    estimatedPages: 5,
    topics: 'প্যাড না তুলে IC খোলা, Black Glue/আন্ডারফিল ক্লিনিং, স্টেনসিল রি-বলিং ও হট এয়ার প্রোফাইল।',
  },
  {
    number: '13',
    sectionId: 'ch-13',
    titleBn: 'অধ্যায় ১৩: ডাবল-লেয়ার স্যান্ডউইচ বোর্ড স্প্লিট ও রি-জয়নিং',
    titleEn: 'Dual-Layer Sandwich Board Split & Reballing',
    category: 'Professional',
    startPage: 16,
    estimatedPages: 4,
    topics: 'iPhone X–16 স্যান্ডউইচ বোর্ড স্প্লিট, iSocket টেস্ট ফিক্সচার ও মিডল ফ্রেম রি-বলিং।',
  },
  {
    number: '14',
    sectionId: 'ch-14',
    titleBn: 'অধ্যায় ১৪: প্রফেশনাল ওয়ার্কফ্লো, ২০-পয়েন্ট QC, প্রাইসিং ও নৈতিকতা',
    titleEn: 'Shop SOP, Final QC, Pricing & Ethics',
    category: 'Professional',
    startPage: 17,
    estimatedPages: 3,
    topics: 'ওয়ার্কবেঞ্চ SOP, ২০-পয়েন্ট ফাইনাল QC চেকলিস্ট, সার্ভিস প্রাইসিং ও ব্যবসায়িক নৈতিকতা।',
  },
  {
    number: '15',
    sectionId: 'ch-15',
    titleBn: 'অধ্যায় ১৫: ভাইভা প্রশ্নোত্তর, কুইক রেফারেন্স শিট ও সমাপনী মূল্যায়ন',
    titleEn: 'Viva Exam, Cheat Sheets & Trainer Sign-Off',
    category: 'Professional',
    startPage: 18,
    estimatedPages: 5,
    topics: '৩০টি বাস্তব ভাইভা প্রশ্নোত্তর, Diode ও Temperature চিট শিট এবং প্রশিক্ষকের স্বাক্ষর ফর্ম।',
  },
  {
    number: '16',
    sectionId: 'ch-16',
    titleBn: 'অধ্যায় ১৬: eSIM, USB-C (CD3217/Ace3), NAND Purple Mode ও iOS 18',
    titleEn: 'eSIM, USB-C PD, Purple Mode, Repair Assistant & Green Screen Jumper',
    category: 'Professional',
    startPage: 19,
    estimatedPages: 6,
    topics: 'US eSIM/Dual-SIM কনভার্শন, iPhone 15/16 USB-C CD3217/Ace3, NAND SysCfg/Wi-Fi Unbind, iOS 18 Repair Assistant ও 13/14 Pro জাম্পার।',
  },
  {
    number: '17',
    sectionId: 'ch-17',
    titleBn: 'অধ্যায় ১৭: আইফোন বোর্ড সোয়াপ (Board Swap A2Z) সম্পূর্ণ প্রসেস',
    titleEn: 'Complete iPhone Logic Board Swap Master Process',
    category: 'Professional',
    startPage: 20,
    estimatedPages: 6,
    topics: 'ভাঙা/বাঁকা বা আন-রিপেয়ারেবল বোর্ড থেকে Paired IC (CPU, NAND, Baseband, EEPROM) ট্রান্সফার, iSocket টেস্ট ও পোস্ট-সোয়াপ সমাধান।',
  },
];

export const SITE_CONTENT_LIMITS = {
  brandShortName: 60,
  brandFullName: 120,
  founderName: 100,
  founderTitleBadge: 80,
  founderCredentials: 160,
  imageUrl: 150000,
  labBannerCaption: 160,
  founderEyebrow: 160,
  founderHeading: 200,
  founderBio: 1200,
  founderCallPrompt: 120,
  highlight: 120,
  heroEyebrow: 120,
  heroAuthorTagline: 80,
  legalNoticeHeading: 180,
  legalNoticeSummary: 800,
  footerTitle: 140,
  footerTagline: 240,
  footerCopyrightLine: 300,
  shopSectionEyebrow: 120,
  shopSectionHeading: 180,
  shopSectionSubtitle: 360,
  shopCardBadge: 100,
  shopCardTitle: 140,
  shopCardDesc: 320,
  trainingEyebrow: 140,
  trainingHeading: 200,
  trainingSubtitle: 1200,
  trainingImageCaption: 160,
  trainingShopAddressNote: 300,
} as const;

export const DEFAULT_SITE_CONTENT: Omit<SiteContent, 'updatedAt'> = {
  brandShortName: 'Al Amin Academy',
  brandFullName: 'Al Amin Hardware Academy',
  founderName: 'MD Al Amin Sarkar',
  founderTitleBadge: 'Founder & Lead Instructor',
  founderCredentials: 'Diploma Engineer (Computer) · Senior Trainer · 15+ Yrs Exp.',
  founderPortraitUrl: '',
  labBannerUrl: '',
  labBannerCaption: 'Live Repair Lab · Trinocular Microscopes & BGA Station',
  founderEyebrow: 'Founder & Senior Trainer (Renowned Institute) · 15+ Years Experience',
  founderHeading: 'MD Al Amin Sarkar · দোকানে ১ মাসের লাইভ প্র্যাকটিক্যাল প্রশিক্ষণ',
  founderBio:
    'Diploma Engineer (Computer Technology), দেশের স্বনামধন্য ট্রেনিং ইনস্টিটিউটে কর্মরত সিনিয়র ট্রেইনার এবং ১৫+ বছরের বাস্তব সার্ভিসিং অভিজ্ঞতাসম্পন্ন MD Al Amin Sarkar-এর তত্ত্বাবধানে পূর্ণাঙ্গ থিওরি ক্লাস ও দোকানে প্রতিদিন আসা কাস্টমারের লাইভ ফোন দিয়ে ১ মাসের প্র্যাকটিক্যাল কাজ শিখুন (প্রতি ব্যাচে আসন সংখ্যা মাত্র ৬ জন, মোট ফি ৳২০,০০০ — সিট বুকিং ৳২,০০০ ও PDF বই ফ্রি)। পাশাপাশি ওয়ালেটে ব্যালেন্স ডিপোজিট করে বই, ভিডিও কোর্স, সফটওয়্যার লাইসেন্স, টুলস ও রিমোট সার্ভিস নিতে পারবেন।',
  founderCallPrompt: 'সরাসরি কথা বলতে কল বা WhatsApp করুন:',
  highlight1: 'Full Theory + Live Shop Practical (6 Seats/Batch)',
  highlight2: 'Wallet Deposit & Instant Direct Pay',
  highlight3: 'Unique Access Token Delivery',
  highlight4: 'Hardware 308 Pages + Software & iOS Editions',
  heroEyebrowHardware: 'Technical Training Edition · 2026 · বাংলা ও English',
  heroEyebrowSoftware: 'Software & iOS Edition · 2026 · Basic to Professional',
  heroAuthorTagline: 'Senior Trainer · 15+ Yrs Exp.',
  legalNoticeHeading: 'বৈধ মালিকানা যাচাই ছাড়া কোনো লক রিমুভ সার্ভিস প্রদান করা হয় না',
  legalNoticeSummary:
    'Al Amin Hardware Academy-তে সকল FRP, Screen Lock, Mi Account, Samsung KG/MDM ও iPhone iCloud/MDM রিমোট সাপোর্ট এবং সফটওয়্যার টুল কেবল ডিভাইসের প্রকৃত মালিক বা অনুমোদিত টেকনিশিয়ানের বৈধ সার্ভিসিংয়ের জন্য নির্ধারিত। প্রতিটি লক রিমুভ অর্ডারের পূর্বে হোয়াটসঅ্যাপে ক্রয়ের ইনভয়েস/বক্স মেমো অথবা মালিকের জাতীয় পরিচয়পত্র (NID) প্রদর্শন বাধ্যতামূলক।',
  footerTitle: 'MD Al Amin Sarkar · Al Amin Hardware Academy',
  footerTagline:
    'Repair Books · Software & Tools Shop · Live Training · Video Courses · Wallet · Remote Servicing',
  footerCopyrightLine:
    'বই, ভিডিও কোর্স ও ওয়েবসাইটের সকল কনটেন্ট কপিরাইট আইনে সংরক্ষিত — বৈধ মালিকানা যাচাই ছাড়া লক রিমুভ ও অবৈধ কাজ সম্পূর্ণ নিষিদ্ধ।',
  shopSectionEyebrow: 'Al Amin E-Commerce · Software Licenses & Repair Tools',
  shopSectionHeading: 'সফটওয়্যার অ্যাক্টিভেশন ও হার্ডওয়্যার ল্যাব টুলস স্টোর',
  shopSectionSubtitle:
    'UnlockTool, Borneo Schematics, Chimera অরিজিনাল লাইসেন্স এবং মাইক্রোস্কোপ, DC পাওয়ার সাপ্লাই ও BGA স্টেনসিল সরাসরি অর্ডার করুন।',
  shopSoftwareBadge: 'Instant Digital License · 3–12 Months',
  shopSoftwareTitle: 'UnlockTool, Borneo & Chimera Activations',
  shopSoftwareDesc:
    'হান্ড্রেড পার্সেন্ট জেনুইন রিসেলার অ্যাক্টিভেশন ও ডঙ্গল ক্রেডিট—ওয়ালেট অথবা bKash/Nagad পেমেন্টে দ্রুত ইস্যু।',
  shopSoftwareImageUrl: '',
  shopHardwareBadge: 'Technician Tested · Nationwide Courier',
  shopHardwareTitle: 'Microscopes, BGA Stencils & Lab Equipment',
  shopHardwareDesc:
    'MD Al Amin Sarkar কর্তৃক পরীক্ষিত প্রফেশনাল হার্ডওয়্যার টুলস—সারা দেশে কুরিয়ার ডেলিভারি সুবিধা।',
  shopHardwareImageUrl: '',
  trainingEyebrow: 'Senior Trainer · 15+ Years Experience · Max 6 Seats / Batch',
  trainingHeading: 'সম্পূর্ণ থিওরি ও কাস্টমারের লাইভ ফোনে সরাসরি হার্ডওয়্যার প্রশিক্ষণ',
  trainingSubtitle:
    'বেসিক থেকে অ্যাডভান্সড পূর্ণাঙ্গ থিওরি ক্লাসের পাশাপাশি দোকানে বসে কাস্টমারের আসল নষ্ট ফোন দিয়ে হাতে-কলমে প্র্যাকটিক্যাল! দেশের স্বনামধন্য ট্রেনিং ইনস্টিটিউটে সিনিয়র ট্রেইনার হিসেবে কর্মরত ও ১৫+ বছরের বাস্তব সার্ভিসিং অভিজ্ঞতাসম্পন্ন MD Al Amin Sarkar-এর তত্ত্বাবধানে ১ মাসে সম্পূর্ণ কাজ শিখুন।',
  trainingBannerUrl: '',
  trainingImageCaption: 'MD Al Amin Sarkar · Diploma Engineer & Senior Trainer',
  trainingShopAddressNote:
    'পেমেন্ট যাচাই হওয়ার পর আপনার একাউন্টে Seat Confirmation ID (SEAT-XXXX-XXXX) চালু হবে এবং Admit Pass ডাউনলোড করতে পারবেন।',
};

export interface ChapterItem {
  number: string;
  category:
    | 'Foundation'
    | 'Power & Diagnostics'
    | 'Subsystems'
    | 'Advanced IC'
    | 'Motherboard & Recovery'
    | 'Schematic Reference';
  titleBn: string;
  titleEn: string;
  topics: string;
  startPage: number;
}

export const BOOK_CHAPTERS: ChapterItem[] = [
  {
    number: '01',
    category: 'Foundation',
    titleBn: 'অধ্যায় ০১: Mobile Electronics Basic',
    titleEn: 'Voltage, Current, Resistance, AC/DC & Ohm’s Law',
    topics:
      'মোবাইল ইলেকট্রনিক্সের মৌলিক ধারণা থেকে বাস্তব বোর্ড পরিমাপ ও মাল্টিমিটার টেস্ট পর্যন্ত সম্পূর্ণ গাইড।',
    startPage: 5,
  },
  {
    number: '02',
    category: 'Foundation',
    titleBn: 'অধ্যায় ০২: Mobile Component Identification',
    titleEn: 'SMD Resistor, Capacitor, Coil, Diode, MOSFET & IC',
    topics:
      'মাদারবোর্ডের প্রতিটি কম্পোনেন্ট চেনা, কোড পড়া, কাজ বোঝা ও শর্ট/ওপেন টেস্টিং পদ্ধতি।',
    startPage: 20,
  },
  {
    number: '03',
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ০৩: DC Power Supply Reading Analysis',
    titleEn: 'Boot Ampere Curve, Primary/Secondary Short & Leakage',
    topics:
      'DC পাওয়ার সাপ্লাই রিডিং দেখে ডেড ফোন, অটো-রিডিং, হাফ-শর্ট ও লিকেজ নির্ণয়।',
    startPage: 38,
  },
  {
    number: '04',
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ০৪: 6-Port USB Charger Ampere Analysis',
    titleEn: 'Charging Current Diagnostics & Fast Charge Detection',
    topics:
      '6-Port চার্জারে অ্যাম্পিয়ার রিডিং বিশ্লেষণ করে চার্জিং ও পাওয়ার সেকশনের ত্রুটি নির্ণয়।',
    startPage: 51,
  },
  {
    number: '05',
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ০৫: Power & PMIC Section Diagnosis & Repair',
    titleEn: 'Power Sequence, Buck/LDO, Boot Lines & PMIC Replacement',
    topics:
      'পাওয়ার আইসি, বাক-কয়েল, LDO লাইন, PWR_KEY ও পুরো পাওয়ার সিকুয়েন্স ট্রেসিং।',
    startPage: 61,
  },
  {
    number: '06',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ০৬: Android Mobile Charging Problem & Repair',
    titleEn: 'VBUS, OVP, Charging IC, USB Data Lines & Fake Charging',
    topics:
      'স্লো চার্জিং, ফেইক চার্জিং, টেম্পারেচার এরর ও টাইপ-সি চার্জিং সার্কিট সমাধান।',
    startPage: 83,
  },
  {
    number: '07',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ০৭: Android Mobile LCD Display & Touch Repair',
    titleEn: 'Backlight Driver, VSP/VSN, MIPI DSI & Touch Circuit',
    topics:
      'নো ডিসপ্লে, ব্ল্যাক স্ক্রিন, ব্যাকলাইট সমস্যা, গ্রাফিক্স লাইন ও টাচ আইসি রিপেয়ার।',
    startPage: 93,
  },
  {
    number: '08',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ০৮: Android Mobile Audio Section Repair',
    titleEn: 'Speaker, Earpiece, Mic, Headphone Jack & Audio Codec',
    topics: 'রিঙ্গার, স্পিকার, মাইক ও অডিও অ্যামপ্লিফায়ার সার্কিট ডায়াগনোসিস।',
    startPage: 107,
  },
  {
    number: '09',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ০৯: Android Mobile Camera Section Repair',
    titleEn: 'Camera Voltage, MIPI CSI, Flash Driver & Camera LDO',
    topics: 'ক্যামেরা এরর, ব্ল্যাক ক্যামেরা, ফ্ল্যাশ ড্রাইভার ও MIPI CSI লাইন পরিমাপ।',
    startPage: 123,
  },
  {
    number: '10',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ১০: Android Mobile Network Problem & Repair',
    titleEn: 'Antenna, SIM Circuit, RFFE, RF Transceiver & PA IC',
    topics: 'নো সার্ভিস, ইমার্জেন্সি কল, বেসব্যান্ড, RF ও PA আইসি রিবলিং ও রিপেয়ার।',
    startPage: 148,
  },
  {
    number: '11',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ১১: Wi-Fi & Bluetooth Section Diagnosis & Repair',
    titleEn: 'Wi-Fi/BT Combo IC, RF Filter, Crystal & Matching Network',
    topics:
      'ওয়াইফাই ও ব্লুটুথ অন না হওয়া, উইক সিগন্যাল ও কম্বো আইসি রিপেয়ার পদ্ধতি।',
    startPage: 159,
  },
  {
    number: '12',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ১২: Android Mobile Sensor Section Repair',
    titleEn: 'Proximity, Light, Gyroscope, Accelerometer & Fingerprint',
    topics:
      'কল স্ক্রিন অফ সমস্যা, অটো-রোটেট ও ফিঙ্গারপ্রিন্ট সেন্সর সার্কিট ডায়াগনোসিস।',
    startPage: 184,
  },
  {
    number: '13',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ১৩: Vibration & Button Section Repair',
    titleEn: 'ERM/LRA Motor, Power & Volume Keys, Flex & Driver IC',
    topics:
      'পাওয়ার বাটন, ভলিউম কি, ফ্লেক্স কেবল ও ভাইব্রেটর ড্রাইভার সার্কিট রিপেয়ার।',
    startPage: 203,
  },
  {
    number: '14',
    category: 'Advanced IC',
    titleBn: 'অধ্যায় ১৪: Memory & CPU Section Diagnosis & Repair',
    titleEn: 'eMMC, UFS, RAM, CPU, Dead Boot & Bootloop',
    topics:
      'স্টোরেজ আইসি, র‍্যাম, সিপিইউ লাইন, ডেড বুট ও বুটলুপ হার্ডওয়্যার সমাধান।',
    startPage: 226,
  },
  {
    number: '15',
    category: 'Motherboard & Recovery',
    titleBn: 'অধ্যায় ১৫: Android Mobile Motherboard Repair',
    titleEn: 'Track, Jumper, Pad Repair & Short/Open Circuit Diagnosis',
    topics: 'ছেঁড়া ট্র্যাক, জাম্পার, প্যাড রিপেয়ার, শর্ট কিলার ও ওপেন লাইন ট্রেসিং।',
    startPage: 247,
  },
  {
    number: '16',
    category: 'Motherboard & Recovery',
    titleBn: 'অধ্যায় ১৬: Water Damage Repair & Corrosion Cleaning',
    titleEn: 'Liquid Damage Diagnosis, IPA & Ultrasonic Cleaning',
    topics:
      'পানিতে পড়া ফোন রিকভারি, করোশন ক্লিনিং ও ক্ষতিগ্রস্ত ট্র্যাক পুনরুদ্ধার।',
    startPage: 267,
  },
  {
    number: '17',
    category: 'Advanced IC',
    titleBn: 'অধ্যায় ১৭: BGA & Advanced IC Repair',
    titleEn: 'BGA IC Reballing, Stencil Selection & Micro Soldering',
    topics: 'BGA আইসি তোলা, রিবলিং, স্টেনসিল ব্যবহার ও মাইক্রো সোল্ডারিং প্র্যাকটিস।',
    startPage: 287,
  },
  {
    number: '18',
    category: 'Schematic Reference',
    titleBn: 'অধ্যায় ১৮: Mobile Schematic Net Name ও Line',
    titleEn: 'Schematic Net Names for Power, Charging, Display, RF & CPU',
    topics:
      'স্কিম্যাটিক ডায়াগ্রামের গুরুত্বপূর্ণ নেট নেম ও লাইন রেফারেন্স—দ্রুত ফল্ট ফাইন্ডিং।',
    startPage: 305,
  },
];

export interface SoftwareChapterItem {
  number: string;
  category:
    | 'Basic'
    | 'Intermediate'
    | 'Advanced'
    | 'Professional'
    | 'Master CPU & Locks';
  titleBn: string;
  titleEn: string;
  topics: string;
  lessonsList: string[];
  startPage: number;
}

export const SOFTWARE_BOOK_CHAPTERS: SoftwareChapterItem[] = [
  {
    number: '01',
    category: 'Basic',
    titleBn: 'অধ্যায় ০১: Software Fundamentals (বেসিক ফান্ডামেন্টাল)',
    titleEn: 'Android OS, Security Patch, Bootloader, Recovery, Fastboot, EDL & ADB',
    topics:
      'Mobile Software কী, Hardware vs Software, Android OS/Version/Security Patch, Bootloader, Recovery, Fastboot, Download, EDL Mode ও ADB-এর সহজ পরিচয়।',
    lessonsList: [
      'Mobile Software কী?',
      'Hardware vs Software',
      'Android Operating System',
      'Android Version ও Security Patch',
      'Bootloader কী?',
      'Recovery Mode',
      'Fastboot Mode',
      'Download Mode',
      'EDL Mode',
      'ADB কী?',
    ],
    startPage: 4,
  },
  {
    number: '02',
    category: 'Basic',
    titleBn: 'অধ্যায় ০২: Mobile Diagnostic (ডায়াগনোসিস ও ফল্ট নির্ণয়)',
    titleEn: 'Phone Info, Model/Build, IMEI/Baseband, Boot Process, Bootloop & Safe Mode',
    topics:
      'Phone Info Check, Model ও Build Number, IMEI/Baseband যাচাই, Boot Process, Bootloop, Stuck on Logo, System Crash, Safe Mode ও Recovery ডায়াগনোসিস।',
    lessonsList: [
      'Phone Information Check',
      'Model Number ও Build Number',
      'IMEI ও Baseband Information',
      'Android Boot Process',
      'Bootloop সমস্যা',
      'Stuck on Logo',
      'System Crash',
      'Safe Mode',
      'Recovery Diagnosis',
    ],
    startPage: 6,
  },
  {
    number: '03',
    category: 'Intermediate',
    titleBn: 'অধ্যায় ০৩: ADB & Fastboot কমান্ড ও ড্রাইভার',
    titleEn: 'USB Debugging, ADB Devices/Reboot/Shell, Bootloader Status & Drivers',
    topics:
      'ADB Installation, USB Debugging, ADB Devices/Reboot/Shell, Fastboot Devices, Bootloader Lock/Unlock স্ট্যাটাস, কমান্ড ও Driver ইনস্টলেশন।',
    lessonsList: [
      'ADB Installation',
      'USB Debugging',
      'ADB Devices',
      'ADB Reboot',
      'ADB Shell',
      'Fastboot Devices',
      'Bootloader Status',
      'Fastboot Commands',
      'Driver Installation',
    ],
    startPage: 7,
  },
  {
    number: '04',
    category: 'Intermediate',
    titleBn: 'অধ্যায় ০৪: Firmware & Flashing ফাইল ও প্রসেস',
    titleEn: 'Stock vs Custom ROM, Scatter, XML, OFP, PAC & Samsung AP/BL/CP/CSC',
    topics:
      'Firmware কী, Stock vs Custom ROM, ডাউনলোড ও Extraction, Scatter/XML/OFP/PAC ফাইল, Samsung AP/BL/CP/CSC, Flashing ধাপ ও Compatibility চেক।',
    lessonsList: [
      'Firmware কী?',
      'Stock ROM ও Custom ROM',
      'Firmware Download',
      'Firmware Extraction',
      'Scatter File',
      'XML Firmware',
      'OFP Firmware',
      'PAC Firmware',
      'AP, BL, CP, CSC',
      'Flashing Procedure',
      'Firmware Compatibility',
    ],
    startPage: 8,
  },
  {
    number: '05',
    category: 'Intermediate',
    titleBn: 'অধ্যায় ০৫: Brand Wise Software (১০টি ব্র্যান্ডের টেকনিক)',
    titleEn: 'Samsung, Xiaomi/Redmi/POCO, OPPO, Vivo, Realme, Infinix, Tecno, Itel, OnePlus & Motorola',
    topics:
      'প্রতিটি প্রধান ব্র্যান্ডের ফ্ল্যাশিং মোড, Auth ও লক সিস্টেম—Samsung, Xiaomi/Redmi/POCO, OPPO, Vivo, Realme, Infinix, Tecno, Itel, OnePlus ও Motorola।',
    lessonsList: [
      'Samsung Software',
      'Xiaomi / Redmi / POCO',
      'OPPO',
      'Vivo',
      'Realme',
      'Infinix',
      'Tecno',
      'Itel',
      'OnePlus',
      'Motorola',
    ],
    startPage: 9,
  },
  {
    number: '06',
    category: 'Advanced',
    titleBn: 'অধ্যায় ০৬: Professional Tools (১১টি ফ্ল্যাশ ও আনলক টুল)',
    titleEn: 'SP Flash Tool, Odin, Mi Flash, QFIL/QPST, MSM, Research Download, UnlockTool, UMT, Pandora & Chimera',
    topics:
      'ফ্রি অফিসিয়াল টুল (SP Flash, Odin, Mi Flash, QFIL, QPST, MSM, Research Download) এবং পেইড প্রো টুল (UnlockTool, UMT, Pandora, Chimera) ব্যবহারের গাইড।',
    lessonsList: [
      'SP Flash Tool',
      'Odin',
      'Mi Flash Tool',
      'QFIL',
      'QPST',
      'MSM Download Tool',
      'Research Download Tool',
      'UnlockTool',
      'UMT',
      'Pandora',
      'Chimera',
    ],
    startPage: 10,
  },
  {
    number: '07',
    category: 'Advanced',
    titleBn: 'অধ্যায় ০৭: Advanced Software Repair (পার্টিশন ও ডেড বুট)',
    titleEn: 'Boot/Recovery Repair, GPT Partition Table, Qualcomm EDL, MTK Preloader, FRP, OTA & Baseband',
    topics:
      'Boot ও Recovery রিপেয়ার, Partition & GPT Table, Qualcomm EDL, MediaTek Preloader, FRP Troubleshooting, OTA Failure, Baseband ও Software Dead Boot সমাধান।',
    lessonsList: [
      'Boot Repair',
      'Recovery Repair',
      'Partition Understanding',
      'GPT ও Partition Table',
      'Qualcomm EDL',
      'MediaTek Preloader',
      'FRP Troubleshooting',
      'OTA Update Failure',
      'Baseband Troubleshooting',
      'Software Dead Boot Diagnosis',
    ],
    startPage: 11,
  },
  {
    number: '08',
    category: 'Professional',
    titleBn: 'অধ্যায় ০৮: iPhone Software (iOS, DFU, 3uTools & Error Fix)',
    titleEn: 'iOS Build, Recovery/DFU Mode, iTunes/Apple Devices, 3uTools, IPSW Restore, Errors & Activation',
    topics:
      'iOS পরিচিতি, Version ও Build, Recovery বনাম DFU Mode, iTunes/Apple Devices, 3uTools, IPSW Firmware, Update/Restore, Error Code এবং Activation/Apple Account সমাধান।',
    lessonsList: [
      'iOS Introduction',
      'iOS Version & Build',
      'Recovery Mode',
      'DFU Mode',
      'iTunes / Apple Devices',
      '3uTools',
      'IPSW Firmware',
      'Update & Restore',
      'Error Diagnosis',
      'Activation & Apple Account Troubleshooting',
    ],
    startPage: 12,
  },
  {
    number: '09',
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ০৯: সকল CPU-এর IMEI ও Baseband রিপেয়ার (Step-by-Step)',
    titleEn: 'MediaTek, Qualcomm Snapdragon, Unisoc/SPD, Samsung Exynos, Kirin, Tensor & iPhone Baseband',
    topics:
      'সকল মোবাইল CPU-এর IMEI, NVRAM, QCN, EFS, Cert ও Unknown Baseband ধাপে ধাপে রিপেয়ার—MTK Meta/SP Flash, Qualcomm Diag/QPST, SPD WriteIMEI, Exynos CP/EFS ও Apple RF Diag।',
    lessonsList: [
      'MediaTek (MTK) NVRAM / APDB / ModemMeta IMEI Fix',
      'Qualcomm Diag Port & QPST / QFIL QCN IMEI Restore',
      'Spreadtrum / Unisoc (SPD) WriteIMEI & NV Partition',
      'Samsung Exynos EFS / CP / Cert & Sec-EFS Repair',
      'HiSilicon Kirin / Google Tensor NV & Radio Fix',
      'iPhone Baseband IC, Modem Firmware & RF Diagnosis',
    ],
    startPage: 13,
  },
  {
    number: '10',
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ১০: সকল ধরনের মোবাইল লক সার্ভিসিং (Screen, FRP, KG, iCloud)',
    titleEn: 'PIN/Pattern, FRP Android 8–15, Mi Account, Samsung KG/Knox, OPPO/Vivo Demo & iOS Locks',
    topics:
      'সব ধরনের ফোন লক আনলক প্রোটোকল: Screen Lock, Google FRP (Android 8–15), Xiaomi Mi Account, Samsung KG/Finance/Knox Guard, OPPO/Realme/Vivo Demo ও Apple Passcode/iCloud/MDM।',
    lessonsList: [
      'Pattern / PIN / Password Reset & Data-Safe Strategy',
      'Google FRP Unlock (Android 8–15 ADB / EDL / BROM / Testpoint)',
      'Xiaomi Mi Account Relock Fix & Auth / Persist Repair',
      'Samsung KG Lock, Knox Guard & MDM Servicing',
      'OPPO / Realme / Vivo Demo Mode & Region Lock',
      'Apple iPhone Passcode, Activation Lock & MDM Bypass',
    ],
    startPage: 17,
  },
  {
    number: '11',
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ১১: সফটওয়্যারের সকল জটিল সমস্যা ও সমাধান',
    titleEn: 'Dead Boot, DM-Verity, System Destroyed, Persist/Wi-Fi, Dynamic Super.img & UFS 90% Health',
    topics:
      'সফটওয়্যার কাজের জটিল ও ক্রিটিক্যাল সমস্যাগুলোর চূড়ান্ত সমাধান: Dead Boot Recovery, DM-Verity / Orange-Red State, Xiaomi NV Corrupt, Anti-Rollback, Scatter/Firehose Error ও eMMC/UFS 90% Read-Only সিম্পটম।',
    lessonsList: [
      'Software Dead Boot Recovery (MTK BROM vs Qualcomm 9008)',
      'DM-Verity Corruption, Orange State & Red State Fix',
      'Xiaomi System Has Been Destroyed / NV Data Corrupted',
      'Unknown Baseband, No Wi-Fi/BT & Persist Sensor Error',
      'Flash Tool Errors (PMT Changed, Sahara Fail, Dynamic Super)',
      'Software vs eMMC / UFS 90% Health Read-Only Diagnosis',
    ],
    startPage: 19,
  },
  {
    number: '12',
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ১২: যেকোনো CPU-এর IMEI রিপেয়ার — শুরু থেকে শেষ পর্যন্ত কখন কোন ধাপে যাবেন',
    titleEn: 'Any-CPU IMEI Repair Master Sequence (Step 1 to Final Sign-Off)',
    topics:
      'হাতে ফোন পাওয়ার পর থেকে চূড়ান্ত ডেলিভারি পর্যন্ত পূর্ণাঙ্গ ডিসিশন ফ্লো: Status/Baseband Triage, বাধ্যতামূলক ব্যাকআপ, কখন META/Diag/EDL/BROM/Root মোডে যাবেন, CPU-ভিত্তিক স্টেপ, রিস্টার্ট/No Service ফিক্স ও ৭-পয়েন্ট ফাইনাল চেকলিস্ট।',
    lessonsList: [
      'Step 1: *#06# & Baseband Triage (Software vs Hardware Decision)',
      'Step 2: Mandatory NV / EFS / QCN / OEMINFO Backup Protocol',
      'Step 3: True CPU Detection, Security & RSA / KG Pre-Check',
      'Step 4: Mode Selection (META vs BROM vs Diag 901D vs EDL 9008)',
      'Step 5: Any-CPU Start-to-Finish Execution (MTK, QCOM, SPD, Exynos, Kirin, Tensor, iOS)',
      'Step 6: Post-Write Fix (Reboot IMEI Loss, No Service, Single SIM, 4G)',
      'Step 7: 7-Point Final Verification & Any-CPU Quick Cheat Sheet',
    ],
    startPage: 21,
  },
];

// Explicit starter templates (ONLY created when Admin clicks "Load Starter Templates")
export const STARTER_COURSE_TEMPLATES: Array<{
  id: string;
  title: string;
  subtitle: string;
  category: string;
  priceBdt: number;
  regularPriceBdt: number;
  durationLabel: string;
  lessonSummaries: string[];
}> = [
  {
    id: 'course-dead-boot-pmic',
    title: 'Dead Boot & DC Power Supply Diagnostics Masterclass',
    subtitle:
      'DC পাওয়ার সাপ্লাই রিডিং, শর্ট কিলিং ও PMIC সিকুয়েন্স ট্রেসিংয়ের প্র্যাকটিক্যাল ভিডিও কোর্স।',
    category: 'Hardware & Power',
    priceBdt: 1200,
    regularPriceBdt: 2500,
    durationLabel: '12 Lessons · 5.5 Hours',
    lessonSummaries: [
      '01. DC Power Supply Ampere Reading Fundamentals',
      '02. VPH_PWR Primary Line Short Tracing',
      '03. PMIC Buck & LDO Voltage Sequencing',
      '04. Live Dead Android Board Troubleshooting',
    ],
  },
  {
    id: 'course-bga-emmc-reballing',
    title: 'BGA IC, CPU & eMMC/UFS Micro-Soldering Course',
    subtitle:
      'CPU, RAM, eMMC ও UFS আইসি সেফ রিমুভাল, আন্ডারফিল ক্লিনিং এবং পারফেক্ট রিবলিং প্রশিক্ষণ।',
    category: 'Advanced IC & BGA',
    priceBdt: 1500,
    regularPriceBdt: 3000,
    durationLabel: '15 Lessons · 7 Hours',
    lessonSummaries: [
      '01. Hot Air Station Temperature & Airflow Calibration',
      '02. Black Glue / Underfill Safe Scraping Without Pad Rip',
      '03. Universal & Stencil BGA Reballing Technique',
      '04. UV Masking Broken Motherboard Pads & Jumper',
    ],
  },
];

export const STARTER_REMOTE_SERVICES: Array<{
  id: string;
  platform: RemotePlatform;
  title: string;
  description: string;
  supportedModels: string;
  priceLabel: string;
  estimatedTime: string;
}> = [
  {
    id: 'remote-android-frp-unlock',
    platform: 'android',
    title: 'Android FRP / Google Account & Screen Lock Remote Support',
    description:
      'AnyDesk বা TeamViewer-এর মাধ্যমে অনলাইনে Android ফোনের FRP Lock, Mi Account, বা অফিসিয়াল ফার্মওয়্যার ফ্ল্যাশিং সাপোর্ট।',
    supportedModels: 'Samsung, Xiaomi, Redmi, Poco, Vivo, Oppo, Realme, Tecno',
    priceLabel: DEFAULT_REMOTE_PRICE_LABEL,
    estimatedTime: '20–45 Minutes',
  },
  {
    id: 'remote-android-unbrick-auth',
    platform: 'android',
    title: 'Android Dead Boot / Auth Flash & Network Fix (Remote)',
    description:
      'সফটওয়্যার আপডেটের পর হ্যাং অন লোগো, সফট-ব্রিক বা অথোরাইজড ফ্ল্যাশিং রিমোটলি সমাধান করা হয়।',
    supportedModels: 'MediaTek (MTK) & Qualcomm EDL Supported Android Devices',
    priceLabel: DEFAULT_REMOTE_PRICE_LABEL,
    estimatedTime: '30–60 Minutes',
  },
  {
    id: 'remote-iphone-bypass-hello',
    platform: 'iphone',
    title: 'iPhone Activation / Hello Screen & Passcode Support (Remote)',
    description:
      'রিমোট USB কানেকশনের মাধ্যমে সাপোর্টেড iPhone/iPad ডিভাইসের Activation, Hello Screen বা Passcode রিকভারি সাপোর্ট।',
    supportedModels: 'iPhone 6s to iPhone X (Checkm8) & Supported iOS Models',
    priceLabel: DEFAULT_REMOTE_PRICE_LABEL,
    estimatedTime: '30–60 Minutes',
  },
  {
    id: 'remote-iphone-mdm-restore',
    platform: 'iphone',
    title: 'iPhone MDM Lock / iTunes Error & Firmware Restore',
    description:
      'iPhone ও iPad-এর MDM রিমুভাল, iTunes এরর ফিক্স এবং ক্লিন iOS ফার্মওয়্যার রিস্টোর রিমোটলি করে দেওয়া হয়।',
    supportedModels: 'iPhone 8, X, XR, 11, 12, 13, 14, 15 Series & iPad',
    priceLabel: DEFAULT_REMOTE_PRICE_LABEL,
    estimatedTime: '25–50 Minutes',
  },
];

export const STARTER_STORE_PRODUCTS: Array<{
  id: string;
  productCategory: ProductCategory;
  title: string;
  subtitle: string;
  brand: string;
  deliveryType: ProductDeliveryType;
  priceBdt: number;
  regularPriceBdt: number;
  stockStatus: ProductStockStatus;
}> = [
  {
    id: 'sw-unlocktool-12m',
    productCategory: 'software_license',
    title: 'UnlockTool Digital License (12 Months Activation)',
    subtitle:
      'অফিসিয়াল UnlockTool ১ বছরের একাউন্ট অ্যাক্টিভেশন ও রিনিউয়াল — Samsung, Xiaomi, Oppo, Vivo, MTK ও Qualcomm সফটওয়্যার সার্ভিসিংয়ের জন্য।',
    brand: 'UnlockTool',
    deliveryType: 'instant_license',
    priceBdt: 6200,
    regularPriceBdt: 7200,
    stockStatus: 'in_stock',
  },
  {
    id: 'sw-borneo-schematics-12m',
    productCategory: 'software_license',
    title: 'Borneo Schematics & Hardware Bitmap (12 Months · 1 PC)',
    subtitle:
      'মোবাইল মাদারবোর্ড স্কিম্যাটিক, ডায়ােড ভ্যালু, হার্ডওয়্যার সলিউশন ও লাইন ট্রেসিংয়ের অফিসিয়াল ১ বছরের লাইসেন্স কোড।',
    brand: 'Borneo',
    deliveryType: 'instant_license',
    priceBdt: 5400,
    regularPriceBdt: 6500,
    stockStatus: 'in_stock',
  },
  {
    id: 'sw-chimera-pro-12m',
    productCategory: 'software_license',
    title: 'Chimera Tool Pro Official Activation (12 Months)',
    subtitle:
      'Samsung Exynos, MTK, Huawei ও LG সফটওয়্যার, ফার্মওয়্যার ও সার্টিফায়েড রিকভারির জন্য প্রো লাইসেন্স।',
    brand: 'Chimera',
    deliveryType: 'remote_activation',
    priceBdt: 15500,
    regularPriceBdt: 17500,
    stockStatus: 'in_stock',
  },
  {
    id: 'sw-pandora-digital-12m',
    productCategory: 'software_license',
    title: 'Pandora Digital Pro License (12 Months Activation)',
    subtitle:
      'MediaTek ও Unisoc ফ্ল্যাশিং, ডেড-বুট রিকভারি এবং অফিসিয়াল মেইনটেন্যান্সের জন্য ডংল-বিহীন ডিজিটাল লাইসেন্স।',
    brand: 'Z3X Pandora',
    deliveryType: 'instant_license',
    priceBdt: 9800,
    regularPriceBdt: 11000,
    stockStatus: 'in_stock',
  },
  {
    id: 'hw-bga-reball-stencil-kit',
    productCategory: 'hardware_tool',
    title: '3D Universal CPU & eMMC/UFS BGA Reballing Stencil Kit',
    subtitle:
      'Qualcomm, MediaTek, iPhone CPU, eMMC ও UFS রিবলিংয়ের জন্য প্রিমিয়াম স্টেইনলেস স্টেনসিল, ফ্লাক্স ও ১৮৩° সোল্ডার পেস্ট কম্বো।',
    brand: 'Amaoe / QianLi',
    deliveryType: 'courier',
    priceBdt: 1850,
    regularPriceBdt: 2400,
    stockStatus: 'in_stock',
  },
  {
    id: 'hw-smd-multimeter-pack',
    productCategory: 'hardware_tool',
    title: 'Pro SMD Multimeter, Precision Tweezers & Micro-Soldering Pack',
    subtitle:
      'ডায়োড মোড ফাস্ট রেসপন্স মাল্টিমিটার, নন-ম্যাগনেটিক টাইটানিয়াম টুইজার ও জাম্পার ওয়্যার — শপ ওয়ার্কবেঞ্চের জন্য রেডি সেট।',
    brand: 'Sunshine / Relife',
    deliveryType: 'courier',
    priceBdt: 2650,
    regularPriceBdt: 3300,
    stockStatus: 'in_stock',
  },
];

export const STARTER_TECH_RESOURCES: Array<{
  id: string;
  title: string;
  category: TechResourceCategory;
  brandOrCpu: string;
  versionLabel: string;
  description: string;
  downloadUrl: string;
  accessLevel: TechResourceAccessLevel;
}> = [
  {
    id: 'res-driver-mtk-vcom',
    title: 'MediaTek MTK USB VCOM & Preloader Official Driver Pack',
    category: 'driver',
    brandOrCpu: 'MediaTek (MTK) · Win 10/11',
    versionLabel: 'v5.2307 WHQL',
    description:
      'SP Flash Tool, BROM, META Mode এবং UnlockTool-এর জন্য স্থিতিশীল ৬৪-বিট MediaTek USB VCOM ও CDC ড্রাইভার।',
    downloadUrl: 'https://developer.mediatek.com/',
    accessLevel: 'free',
  },
  {
    id: 'res-driver-qcom-9008',
    title: 'Qualcomm HS-USB QDLoader 9008 & Diag 901D Driver',
    category: 'driver',
    brandOrCpu: 'Qualcomm Snapdragon · Win 10/11',
    versionLabel: 'v2.1.3.7',
    description:
      'EDL 9008 মোড ফ্ল্যাশিং, QFIL/QPST এবং Diag পোর্ট QCN ব্যাকআপ-রিস্টোরের জন্য অফিসিয়াল কোয়ালকম ড্রাইভার।',
    downloadUrl: 'https://developer.qualcomm.com/',
    accessLevel: 'free',
  },
  {
    id: 'res-tool-platform-tools',
    title: 'Android SDK Platform-Tools (Latest ADB & Fastboot)',
    category: 'flash_tool',
    brandOrCpu: 'Universal Android · Windows / Linux',
    versionLabel: 'r35.0.2',
    description:
      'Google অফিসিয়াল সর্বশেষ ADB ও Fastboot কমান্ড-লাইন বাইনারি — বুটলোডার, সাইডলোড ও ডায়াগনস্টিকস কাজের জন্য।',
    downloadUrl: 'https://developer.android.com/tools/releases/platform-tools',
    accessLevel: 'free',
  },
  {
    id: 'res-tool-3utools-ios',
    title: '3uTools & Apple Mobile Device Support Portal',
    category: 'flash_tool',
    brandOrCpu: 'Apple iPhone / iPad (iOS)',
    versionLabel: 'v3.x Official',
    description:
      'iOS IPSW ফার্মওয়্যার ফ্ল্যাশিং, DFU/Recovery ডায়াগনোসিস এবং হার্ডওয়্যার সিরিয়াল ভেরিফিকেশনের অফিসিয়াল টুল।',
    downloadUrl: 'https://www.3u.com/',
    accessLevel: 'free',
  },
  {
    id: 'res-pinout-emmc-ufs-guide',
    title: 'Samsung & Xiaomi Universal eMMC / UFS ISP Pinout Pack',
    category: 'pinout',
    brandOrCpu: 'CLK / CMD / DAT0 / VCCQ ISP',
    versionLabel: '2025 Reference',
    description:
      'ডেড-বুট রিকভারি, Dump ব্যাকআপ ও KG/FRP রিসেটের জন্য সর্বাধিক প্রচলিত মডেলের ISP Pinout ও ভোল্টেজ পয়েন্ট।',
    downloadUrl: 'https://gsmarena.com/',
    accessLevel: 'verified_user',
  },
  {
    id: 'res-fw-samfw-official',
    title: 'Samsung Official Firmware & CSC Archive Portal',
    category: 'firmware',
    brandOrCpu: 'Samsung Galaxy (All Binary / Bit)',
    versionLabel: 'Latest Binary',
    description:
      'Odin দিয়ে ফ্ল্যাশ করার আগে সঠিক মডেল, CSC এবং Binary (U/S Bit) যাচাই করে স্টক ফার্মওয়্যার ডাউনলোডের রেফারেন্স।',
    downloadUrl: 'https://samfw.com/',
    accessLevel: 'verified_user',
  },
];

