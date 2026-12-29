export type PartsCategory =
  | 'display'
  | 'ic_pmic_cpu'
  | 'motherboard'
  | 'dead_board'
  | 'charging_flex'
  | 'camera_speaker'
  | 'battery'
  | 'tools_machine'
  | 'accessory';

export type PartsCondition =
  | 'brand_new'
  | 'pulled_original'
  | 'refurbished'
  | 'dead_scrap';

export type PartsDeliveryOption = 'pickup_only' | 'courier_cod' | 'both';

export type PartsListingStatus =
  | 'active'
  | 'pending_review'
  | 'sold'
  | 'hidden'
  | 'rejected';

export type PartsReportReason =
  | 'scam_fraud'
  | 'wrong_info'
  | 'duplicate'
  | 'prohibited_item'
  | 'other';

export interface PartsHubConfig {
  enabled: boolean;
  freePostsPerMonth: number;
  extraPostFeeBdt: number;
  boost7DaysFeeBdt: number;
  boost15DaysFeeBdt: number;
  verifiedBadgeFeeBdt: number;
  requireAdminApproval: boolean;
  promoBannerText: string;
  updatedAt?: Date | null;
}

export const DEFAULT_PARTS_HUB_CONFIG: PartsHubConfig = {
  enabled: true,
  freePostsPerMonth: 5,
  extraPostFeeBdt: 30,
  boost7DaysFeeBdt: 100,
  boost15DaysFeeBdt: 180,
  verifiedBadgeFeeBdt: 500,
  requireAdminApproval: false,
  promoBannerText: 'Launch Offer: First 5 posts every month are free across all 64 districts.',
};

export interface PartsListingRecord {
  id: string;
  sellerUid: string;
  sellerName: string;
  shopName: string;
  sellerVerified: boolean;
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
  contactPhone: string;
  contactWhatsapp: string;
  hidePhone: boolean;
  callHours: string;
  isFeatured: boolean;
  boostExpiresAt?: Date | null;
  boostDays: number;
  status: PartsListingStatus;
  isPaidPost: boolean;
  feePaidBdt: number;
  inquiriesCount: number;
  monthKey: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface PartsSellerVerificationRecord {
  id: string;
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
  status: 'pending' | 'verified' | 'rejected';
  adminNote: string;
  feePaidBdt: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface PartsSellerProfileRecord {
  uid: string;
  sellerName: string;
  shopName: string;
  division: string;
  district: string;
  upazila: string;
  unionName: string;
  area: string;
  contactPhone: string;
  contactWhatsapp: string;
  hidePhone: boolean;
  callHours: string;
  deliveryOption: PartsDeliveryOption;
  updatedAt?: Date | null;
}

export type PartsKycDocType =
  | 'nid_front'
  | 'nid_back'
  | 'trade_license'
  | 'shop_photo'
  | 'owner_selfie';

export type PartsKycMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'application/pdf';

export interface PartsVerificationDocRecord {
  id: PartsKycDocType;
  uid: string;
  docType: PartsKycDocType;
  fileName: string;
  mimeType: PartsKycMimeType;
  dataUrl: string;
  sizeBytes: number;
  uploadedAt?: Date | null;
}

export const PARTS_KYC_DOC_SLOTS: Array<{
  type: PartsKycDocType;
  labelEn: string;
  labelBn: string;
  hintEn: string;
  hintBn: string;
  required: boolean;
}> = [
  {
    type: 'nid_front',
    labelEn: 'NID Card — Front Side',
    labelBn: 'এনআইডি কার্ড (সামনের দিক)',
    hintEn: 'Clear photo with readable name, photo & NID number',
    hintBn: 'নাম, ছবি ও এনআইডি নাম্বার পরিষ্কার দেখা যায় এমন ছবি বা PDF',
    required: true,
  },
  {
    type: 'nid_back',
    labelEn: 'NID Card — Back Side',
    labelBn: 'এনআইডি কার্ড (পিছনের দিক)',
    hintEn: 'Clear photo showing address & barcode',
    hintBn: 'ঠিকানা ও বারকোড পরিষ্কার দেখা যায় এমন ছবি বা PDF',
    required: true,
  },
  {
    type: 'trade_license',
    labelEn: 'Trade License (Image / PDF)',
    labelBn: 'ট্রেড লাইসেন্স (ছবি / PDF)',
    hintEn: 'Clear scan or mobile photo of valid shop license',
    hintBn: 'দোকানের বৈধ ট্রেড লাইসেন্সের পরিষ্কার ছবি বা PDF',
    required: true,
  },
  {
    type: 'shop_photo',
    labelEn: 'Shop Front / Signboard Photo',
    labelBn: 'দোকানের সামনের ছবি / সাইনবোর্ড',
    hintEn: 'Shows your shop nameplate or workbench clearly',
    hintBn: 'দোকানের সাইনবোর্ড বা কাজের ডেস্কের পরিষ্কার ছবি',
    required: true,
  },
  {
    type: 'owner_selfie',
    labelEn: 'Owner Selfie Holding NID',
    labelBn: 'এনআইডি হাতে মালিকের সেলফি (ঐচ্ছিক কিন্তু দ্রুত ভেরিফাই)',
    hintEn: 'Boosts approval speed & prevents fake shop accounts',
    hintBn: 'দ্রুত ভেরিফাই ও ভুয়া অ্যাকাউন্ট প্রতিরোধের জন্য সহায়ক',
    required: false,
  },
];

export interface PartsReportRecord {
  id: string;
  listingId: string;
  listingTitle: string;
  reporterUid: string;
  reason: PartsReportReason;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  adminNote: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface PartsThreadRecord {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPriceBdt: number;
  listingDistrict: string;
  buyerUid: string;
  buyerName: string;
  sellerUid: string;
  sellerName: string;
  lastMessage: string;
  lastSenderUid: string;
  unreadByBuyer: boolean;
  unreadBySeller: boolean;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface PartsMessageRecord {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt?: Date | null;
}

export const PARTS_CATEGORIES: Array<{
  id: PartsCategory;
  labelEn: string;
  labelBn: string;
}> = [
  { id: 'display', labelEn: 'Display & Touch', labelBn: 'ডিসপ্লে ও টাচ' },
  { id: 'ic_pmic_cpu', labelEn: 'IC / PMIC / CPU', labelBn: 'IC / PMIC / CPU' },
  { id: 'motherboard', labelEn: 'Motherboard', labelBn: 'মাদারবোর্ড' },
  { id: 'dead_board', labelEn: 'Dead / Scrap Board', labelBn: 'ডেড / স্ক্র্যাপ বোর্ড' },
  { id: 'charging_flex', labelEn: 'Charging & Flex', labelBn: 'চার্জিং ও ফ্লেক্স' },
  { id: 'camera_speaker', labelEn: 'Camera & Audio', labelBn: 'ক্যামেরা ও স্পিকার' },
  { id: 'battery', labelEn: 'Battery', labelBn: 'ব্যাটারি' },
  { id: 'tools_machine', labelEn: 'Tools & Machines', labelBn: 'টুলস ও মেশিন' },
  { id: 'accessory', labelEn: 'Cables & Misc', labelBn: 'ক্যাবল ও অন্যান্য' },
];

export const PARTS_CONDITIONS: Array<{
  id: PartsCondition;
  labelEn: string;
  labelBn: string;
}> = [
  { id: 'brand_new', labelEn: 'Brand New', labelBn: 'একদম নতুন' },
  { id: 'pulled_original', labelEn: 'Pulled Original', labelBn: 'পুল্ড অরিজিনাল' },
  { id: 'refurbished', labelEn: 'Refurbished', labelBn: 'রিফার্বিশড' },
  { id: 'dead_scrap', labelEn: 'Dead / Scrap', labelBn: 'ডেড / স্ক্র্যাপ' },
];

export const PARTS_DELIVERY_OPTIONS: Array<{
  id: PartsDeliveryOption;
  labelEn: string;
  labelBn: string;
}> = [
  { id: 'both', labelEn: 'Pickup & Courier COD', labelBn: 'দোকান ও কুরিয়ার (COD)' },
  { id: 'courier_cod', labelEn: 'Courier COD Only', labelBn: 'শুধু কুরিয়ার (COD)' },
  { id: 'pickup_only', labelEn: 'Shop Pickup Only', labelBn: 'শুধু দোকান থেকে' },
];

export const POPULAR_BRANDS = [
  'Samsung',
  'iPhone / Apple',
  'Xiaomi / Redmi',
  'Vivo',
  'Oppo',
  'Realme',
  'OnePlus',
  'Infinix',
  'Tecno',
  'Walton / Symphony',
  'Huawei / Honor',
  'Universal / IC',
];

export const PARTS_REPORT_REASONS: Array<{
  id: PartsReportReason;
  label: string;
}> = [
  { id: 'scam_fraud', label: 'Fraud / Fake Seller' },
  { id: 'wrong_info', label: 'Wrong Price or Info' },
  { id: 'duplicate', label: 'Duplicate / Spam Post' },
  { id: 'prohibited_item', label: 'Prohibited / Stolen Item' },
  { id: 'other', label: 'Other Issue' },
];

export const PARTS_LIMITS = {
  titleMin: 4,
  titleMax: 140,
  sellerNameMin: 2,
  sellerNameMax: 80,
  shopNameMax: 100,
  brandMax: 60,
  modelMax: 80,
  areaMax: 80,
  warrantyMax: 120,
  descriptionMin: 10,
  descriptionMax: 1500,
  phoneMax: 25,
  callHoursMax: 60,
  imageMaxBytes: 145000,
  kycDataUrlMaxBytes: 700000,
  kycPdfMaxBytes: 500000,
  reportDetailsMin: 5,
  reportDetailsMax: 400,
  messageMax: 800,
} as const;

export function getCategoryLabel(category: PartsCategory, isBn: boolean): string {
  const found = PARTS_CATEGORIES.find((c) => c.id === category);
  return found ? (isBn ? found.labelBn : found.labelEn) : category;
}

export function getConditionLabel(condition: PartsCondition, isBn: boolean): string {
  const found = PARTS_CONDITIONS.find((c) => c.id === condition);
  return found ? (isBn ? found.labelBn : found.labelEn) : condition;
}

export function getDeliveryLabel(delivery: PartsDeliveryOption, isBn: boolean): string {
  const found = PARTS_DELIVERY_OPTIONS.find((c) => c.id === delivery);
  return found ? (isBn ? found.labelBn : found.labelEn) : delivery;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}
