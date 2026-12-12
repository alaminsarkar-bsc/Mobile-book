import type { Timestamp } from 'firebase/firestore';

export const ADMIN_EMAIL = 'alaminsarkar.bsc@gmail.com';
const BASE_PREFIX = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;
export const PDF_ASSET_URL = `${BASE_PREFIX}assets/aistudio/Mobile_Repair_Hardware_Solution_Book_ea225f05.pdf`;
export const TOTAL_BOOK_PAGES = 308;
export const FREE_SAMPLE_END_PAGE = 6;

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'bank';
export type OrderStatus = 'pending' | 'approved' | 'rejected';
export type TokenStatus = 'active' | 'revoked';

export interface StoreSettings {
  bookTitle: string;
  bookSubtitle: string;
  priceBdt: number;
  regularPriceBdt: number;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
  bankDetails: string;
  whatsappNumber: string;
  paymentInstructions: string;
  isAvailable: boolean;
  updatedAt?: Timestamp;
}

export interface OrderRecord {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethod: PaymentMethod;
  senderNumber: string;
  transactionId: string;
  amountBdt: number;
  status: OrderStatus;
  accessTokenCode: string;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AccessTokenRecord {
  id: string;
  tokenCode: string;
  label: string;
  orderId: string;
  buyerUid: string;
  status: TokenStatus;
  viewCount: number;
  maxViews: number;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Synchronized verbatim with firebase-blueprint.json bounds & patterns
export const SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  tokenPattern: /^[A-Z0-9-]+$/,
  bookTitle: { min: 3, max: 160 },
  bookSubtitle: { min: 3, max: 320 },
  priceBdt: { min: 50, max: 50000 },
  regularPriceBdt: { min: 50, max: 100000 },
  phoneNumber: { max: 30 },
  bankDetails: { max: 400 },
  paymentInstructions: { max: 800 },
  buyerName: { min: 2, max: 100 },
  buyerEmail: { min: 5, max: 150 },
  buyerPhone: { min: 6, max: 25 },
  senderNumber: { min: 4, max: 40 },
  transactionId: { min: 4, max: 64 },
  adminNote: { max: 300 },
  tokenCode: { min: 8, max: 40 },
  tokenLabel: { min: 1, max: 80 },
  maxViews: { min: 1, max: 100000 },
} as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  bookTitle: 'Android Mobile Hardware & Schematic Repair',
  bookSubtitle:
    'Mobile Electronics Basic ও Component Identification থেকে Power/PMIC, Subsystems, Motherboard Track, Water Damage, BGA Reballing ও Schematic Net Name-এর সম্পূর্ণ প্রশিক্ষণ বই।',
  priceBdt: 490,
  regularPriceBdt: 950,
  bkashNumber: '01700-000000',
  nagadNumber: '01700-000000',
  rocketNumber: '01700-000000',
  bankDetails: 'Dutch-Bangla Bank / Islami Bank — Seller updates account details in Admin Panel',
  whatsappNumber: '+8801700000000',
  paymentInstructions:
    '1. Select your preferred payment method (bKash / Nagad / Rocket / Bank).\n2. Send Money the exact amount shown above to the listed account.\n3. Copy your Transaction ID (TrxID) and submit the order form below.\n4. Once verified by MD Al Amin Sarkar, your unique PDF Access Token will appear directly in My Orders.',
  isAvailable: true,
};

export interface ChapterItem {
  number: string;
  category: 'Foundation' | 'Power & Diagnostics' | 'Subsystems' | 'Advanced IC' | 'Motherboard & Recovery' | 'Schematic Reference';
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
    topics: 'মোবাইল ইলেকট্রনিক্সের মৌলিক ধারণা থেকে বাস্তব বোর্ড পরিমাপ ও মাল্টিমিটার টেস্ট পর্যন্ত সম্পূর্ণ গাইড।',
    startPage: 5,
  },
  {
    number: '02',
    category: 'Foundation',
    titleBn: 'অধ্যায় ০২: Mobile Component Identification',
    titleEn: 'SMD Resistor, Capacitor, Coil, Diode, MOSFET & IC',
    topics: 'মাদারবোর্ডের প্রতিটি কম্পোনেন্ট চেনা, কোড পড়া, কাজ বোঝা ও শর্ট/ওপেন টেস্টিং পদ্ধতি।',
    startPage: 20,
  },
  {
    number: '03',
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ০৩: DC Power Supply Reading Analysis',
    titleEn: 'Boot Ampere Curve, Primary/Secondary Short & Leakage',
    topics: 'DC পাওয়ার সাপ্লাই রিডিং দেখে ডেড ফোন, অটো-রিডিং, হাফ-শর্ট ও লিকেজ নির্ণয়।',
    startPage: 38,
  },
  {
    number: '04',
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ০৪: 6-Port USB Charger Ampere Analysis',
    titleEn: 'Charging Current Diagnostics & Fast Charge Detection',
    topics: '6-Port চার্জারে অ্যাম্পিয়ার রিডিং বিশ্লেষণ করে চার্জিং ও পাওয়ার সেকশনের ত্রুটি নির্ণয়।',
    startPage: 51,
  },
  {
    number: '05',
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ০৫: Power & PMIC Section Diagnosis & Repair',
    titleEn: 'Power Sequence, Buck/LDO, Boot Lines & PMIC Replacement',
    topics: 'পাওয়ার আইসি, বাক-কয়েল, LDO লাইন, PWR_KEY ও পুরো পাওয়ার সিকুয়েন্স ট্রেসিং।',
    startPage: 61,
  },
  {
    number: '06',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ০৬: Android Mobile Charging Problem & Repair',
    titleEn: 'VBUS, OVP, Charging IC, USB Data Lines & Fake Charging',
    topics: 'স্লো চার্জিং, ফেইক চার্জিং, টেম্পারেচার এরর ও টাইপ-সি চার্জিং সার্কিট সমাধান।',
    startPage: 83,
  },
  {
    number: '07',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ০৭: Android Mobile LCD Display & Touch Repair',
    titleEn: 'Backlight Driver, VSP/VSN, MIPI DSI & Touch Circuit',
    topics: 'নো ডিসপ্লে, ব্ল্যাক স্ক্রিন, ব্যাকলাইট সমস্যা, গ্রাফিক্স লাইন ও টাচ আইসি রিপেয়ার।',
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
    topics: 'ওয়াইফাই ও ব্লুটুথ অন না হওয়া, উইক সিগন্যাল ও কম্বো আইসি রিপেয়ার পদ্ধতি।',
    startPage: 159,
  },
  {
    number: '12',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ১২: Android Mobile Sensor Section Repair',
    titleEn: 'Proximity, Light, Gyroscope, Accelerometer & Fingerprint',
    topics: 'কল স্ক্রিন অফ সমস্যা, অটো-রোটেট ও ফিঙ্গারপ্রিন্ট সেন্সর সার্কিট ডায়াগনোসিস।',
    startPage: 184,
  },
  {
    number: '13',
    category: 'Subsystems',
    titleBn: 'অধ্যায় ১৩: Vibration & Button Section Repair',
    titleEn: 'ERM/LRA Motor, Power & Volume Keys, Flex & Driver IC',
    topics: 'পাওয়ার বাটন, ভলিউম কি, ফ্লেক্স কেবল ও ভাইব্রেটর ড্রাইভার সার্কিট রিপেয়ার।',
    startPage: 203,
  },
  {
    number: '14',
    category: 'Advanced IC',
    titleBn: 'অধ্যায় ১৪: Memory & CPU Section Diagnosis & Repair',
    titleEn: 'eMMC, UFS, RAM, CPU, Dead Boot & Bootloop',
    topics: 'স্টোরেজ আইসি, র‍্যাম, সিপিইউ লাইন, ডেড বুট ও বুটলুপ হার্ডওয়্যার সমাধান।',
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
    topics: 'পানিতে পড়া ফোন রিকভারি, করোশন ক্লিনিং ও ক্ষতিগ্রস্ত ট্র্যাক পুনরুদ্ধার।',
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
    topics: 'স্কিম্যাটিক ডায়াগ্রামের গুরুত্বপূর্ণ নেট নেম ও লাইন রেফারেন্স—দ্রুত ফল্ট ফাইন্ডিং।',
    startPage: 305,
  },
];
