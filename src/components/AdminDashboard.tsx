import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  AlertCircle,
  Award,
  BellRing,
  BookOpen,
  CreditCard,
  GraduationCap,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  MessageSquare,
  MonitorSmartphone,
  RefreshCcw,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Users,
  Video,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  adminAdjustWalletBalance,
  approveDeviceChangeRequestAdmin,
  approveOrderAndIssueToken,
  batchImportCoursePlaylist,
  cleanupStaleActiveVisitorsAdmin,
  clearAdminDatabaseSections,
  compressImageFileToDataUrl,
  deleteAccessTokenAdmin,
  deleteCourse,
  deleteCourseLesson,
  deleteDeviceChangeRequestAdmin,
  deleteOrderAdmin,
  deleteRefundRequestAdmin,
  deleteRemoteService,
  deleteStoreProduct,
  deleteSupportThreadAdmin,
  deleteTrainingApplicationAdmin,
  deleteWalletAdmin,
  deliverProductOrderWithLicenseAdmin,
  detachTokenDeviceAdmin,
  fetchAllCoursesAdmin,
  fetchAllRemoteServicesAdmin,
  fetchAllStoreProductsAdmin,
  fetchAllTechResourcesAdmin,
  fetchCourseLessons,
  getOrCreateVisitorSessionId,
  markOrderServiceFailed,
  markSupportThreadRead,
  mintManualToken,
  rejectAndRefundTrainingAppAdmin,
  rejectDeviceChangeRequestAdmin,
  rejectOrder,
  resolveRefundRequestAdmin,
  saveCourse,
  saveCourseLesson,
  saveProductServerLinkAdmin,
  cleanupLegacyRemoteServicePricesAdmin,
  saveRemoteService,
  saveSiteContent,
  saveStoreProduct,
  saveStoreSettings,
  seedStarterCoursesAdmin,
  seedStarterRemoteServicesAdmin,
  seedStarterStoreProductsAdmin,
  seedStarterTechResourcesAdmin,
  sendSupportMessage,
  subscribeToAdminActiveVisitors,
  subscribeToAdminCertificates,
  subscribeToAdminCoupons,
  subscribeToAdminDeviceChangeRequests,
  subscribeToAdminOrders,
  subscribeToAdminProductLicenses,
  subscribeToAdminProductServerLinks,
  subscribeToAdminRefundRequests,
  subscribeToAdminSupportThreads,
  subscribeToAdminTokens,
  subscribeToAdminTrainingApplications,
  subscribeToAdminUserProfiles,
  subscribeToAdminWallets,
  subscribeToThreadMessages,
  toggleAccessTokenStatus,
  addTrainingInstallmentAdmin,
  removeTrainingInstallmentAdmin,
  updateProductOrderStatusAdmin,
  updateRemoteOrderStatus,
  updateTokenAllowedBooksAdmin,
  updateTrainingApplicationStatus,
  updateTrainingFeeAdmin,
} from '../services/storeService';
import {
  BOOK_ITEM_ID,
  DEFAULT_SITE_CONTENT,
  formatCustomerId,
  SCHEMA_LIMITS,
  type AccessScope,
  type AccessTokenRecord,
  type ActiveVisitorRecord,
  type CertificateRecord,
  type CouponRecord,
  type CourseLessonRecord,
  type CourseRecord,
  type DeviceChangeRequestRecord,
  type DeviceType,
  type OrderCategory,
  type OrderRecord,
  type OrderStatus,
  type ProductCategory,
  type ProductDeliveryType,
  type ProductLicenseRecord,
  type ProductServerLinkRecord,
  type ProductStockStatus,
  type RefundRequestRecord,
  DEFAULT_REMOTE_PRICE_LABEL,
  type RemotePlatform,
  type RemoteServiceRecord,
  type SiteContent,
  type SiteInspirationConfig,
  type SiteRemindersConfig,
  type StoreProductRecord,
  type StoreSettings,
  type SupportMessageRecord,
  type SupportThreadRecord,
  type TechResourceRecord,
  type TrainingApplicationRecord,
  type TrainingInstallmentMethod,
  type TrainingPaymentStatus,
  type TrainingStatus,
  type UserProfileRecord,
  type WalletRecord,
} from '../types/bookStore';
import {
  buildDefaultSiteContentCopy,
  SiteContentManagerView,
} from './admin/SiteContentManagerView';
import { LicenseVaultPanel } from './admin/LicenseVaultPanel';
import { OrdersFulfillmentPanel } from './admin/OrdersFulfillmentPanel';
import {
  BooksSettingsView,
  PaymentSettingsView,
  RemoteServicesView,
  ShopProductsView,
  VideoCoursesView,
} from './admin/CatalogAndMediaPanel';
import { VideoAdBreakSettingsCard } from './admin/VideoAdBreakSettingsCard';
import {
  CustomerProfilesView,
  DeviceRequestsView,
  LiveSupportChatView,
  OverviewWorkspaceView,
  RefundApplicationsView,
  SystemMaintenanceView,
  TokensView,
  TrainingAdmissionsView,
  WalletsView,
  type ClearDbChoices,
  type SearchSeed,
} from './admin/AdmissionsAndSupportPanel';
import {
  CertificatesManagerView,
  CouponsManagerView,
  TechResourcesManagerView,
  type CertificatePrefillSeed,
} from './admin/GrowthAndAcademyPanel';
import {
  ComboBundlesManagerView,
  NoticesManagerView,
  ReviewsModerationView,
} from './admin/BundlesNoticesReviewsPanel';
import { LiveVisitorsView } from './admin/LiveVisitorsView';
import { PartsHubAdminPanel } from './admin/PartsHubAdminPanel';
import { BookChapterEditorPanel } from './admin/BookChapterEditorPanel';

export type AdminTab =
  | 'overview'
  | 'visitors'
  | 'orders'
  | 'licenses'
  | 'shop'
  | 'books'
  | 'book_editor'
  | 'payments'
  | 'site_content'
  | 'tokens'
  | 'devices'
  | 'courses'
  | 'bundles'
  | 'remote'
  | 'training'
  | 'customers'
  | 'wallets'
  | 'refunds'
  | 'chat'
  | 'coupons'
  | 'notices'
  | 'reviews'
  | 'certificates'
  | 'tools'
  | 'parts_hub'
  | 'settings';

interface AdminDashboardProps {
  user: User;
  settings: StoreSettings;
  softwareSettings: StoreSettings;
  iphoneSettings: StoreSettings;
  siteContent?: SiteContent;
  inspirationConfig?: Omit<SiteInspirationConfig, 'updatedAt'>;
  remindersConfig?: Omit<SiteRemindersConfig, 'updatedAt'>;
  initialTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
  liveOrders?: OrderRecord[];
  liveRefundRequests?: RefundRequestRecord[];
  liveTrainingApps?: TrainingApplicationRecord[];
  liveChatThreads?: SupportThreadRecord[];
  liveDeviceChangeRequests?: DeviceChangeRequestRecord[];
  onSettingsSaved: (next: StoreSettings) => void;
  onSoftwareSettingsSaved: (next: StoreSettings) => void;
  onIphoneSettingsSaved: (next: StoreSettings) => void;
  onSiteContentSaved?: (next: SiteContent) => void;
  onInspirationSaved?: (next: Omit<SiteInspirationConfig, 'updatedAt'>) => void;
  onRemindersSaved?: (next: Omit<SiteRemindersConfig, 'updatedAt'>) => void;
  onNoticesChanged?: () => void;
  onPreviewReaderWithToken: (tokenCode: string) => void;
}

const ADMIN_CUSTOM_GREETING_KEY = 'alamin_admin_custom_greeting';
const ADMIN_AUTO_FULFILL_KEY = 'alamin_auto_fulfill_vault';
const DEFAULT_ADMIN_AUTO_GREETING =
  'আসসালামু আলাইকুম {name} ভাই! Al Amin Hardware Academy-তে আপনাকে স্বাগতম। ১ মাসের লাইভ শপ ট্রেনিং, বই বা রিমোট সার্ভিস—কীভাবে সাহায্য করতে পারি বলুন?';

interface GlobalMatchItem {
  id: string;
  tab: AdminTab;
  subject: string;
  primary: string;
  secondary: string;
  filterText: string;
  chatUid?: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  settings,
  softwareSettings,
  iphoneSettings,
  siteContent,
  inspirationConfig,
  remindersConfig,
  initialTab = 'overview',
  onTabChange,
  liveOrders,
  liveRefundRequests,
  liveTrainingApps,
  liveChatThreads,
  liveDeviceChangeRequests,
  onSettingsSaved,
  onSoftwareSettingsSaved,
  onIphoneSettingsSaved,
  onSiteContentSaved,
  onInspirationSaved,
  onRemindersSaved,
  onNoticesChanged,
  onPreviewReaderWithToken,
}) => {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Global Quick-Find User & Record Search across all subjects
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchSeed, setSearchSeed] = useState<SearchSeed>({ text: '', seq: 0 });

  // Data collections
  const [localOrders, setLocalOrders] = useState<OrderRecord[]>([]);
  const [localRefundRequests, setLocalRefundRequests] = useState<
    RefundRequestRecord[]
  >([]);
  const [tokens, setTokens] = useState<AccessTokenRecord[]>([]);
  const [activeVisitors, setActiveVisitors] = useState<ActiveVisitorRecord[]>([]);
  const [cleaningStaleVisitors, setCleaningStaleVisitors] = useState(false);
  const [visitorClockMs, setVisitorClockMs] = useState(() => Date.now());
  const [currentVisitorSessionId] = useState(() => getOrCreateVisitorSessionId());
  const [userProfiles, setUserProfiles] = useState<UserProfileRecord[]>([]);
  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [productLicenses, setProductLicenses] = useState<
    ProductLicenseRecord[]
  >([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [remoteServices, setRemoteServices] = useState<RemoteServiceRecord[]>(
    []
  );
  const [storeProducts, setStoreProducts] = useState<StoreProductRecord[]>([]);
  const [productServerLinks, setProductServerLinks] = useState<
    Record<string, ProductServerLinkRecord>
  >({});
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [techResources, setTechResources] = useState<TechResourceRecord[]>([]);
  const [certPrefillSeed, setCertPrefillSeed] =
    useState<CertificatePrefillSeed>({
      seq: 0,
      studentUid: '',
      studentName: '',
      programTitle: '',
      programType: 'live_training',
      batchOrRef: '',
    });
  const [autoFulfillEnabled, setAutoFulfillEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ADMIN_AUTO_FULFILL_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [processingAutoFulfill, setProcessingAutoFulfill] = useState(false);
  const inFlightAutoOrderIdsRef = useRef<Set<string>>(new Set());
  const [localTrainingApps, setLocalTrainingApps] = useState<
    TrainingApplicationRecord[]
  >([]);
  const [localChatThreads, setLocalChatThreads] = useState<
    SupportThreadRecord[]
  >([]);
  const [localDeviceChangeRequests, setLocalDeviceChangeRequests] = useState<
    DeviceChangeRequestRecord[]
  >([]);

  const orders = liveOrders ?? localOrders;
  const refundRequests = liveRefundRequests ?? localRefundRequests;
  const trainingApps = liveTrainingApps ?? localTrainingApps;
  const chatThreads = liveChatThreads ?? localChatThreads;
  const deviceChangeRequests =
    liveDeviceChangeRequests ?? localDeviceChangeRequests;

  // Live Chat state
  const [selectedChatUid, setSelectedChatUid] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<SupportMessageRecord[]>([]);
  const [chatReplyDraft, setChatReplyDraft] = useState('');
  const [sendingChatReply, setSendingChatReply] = useState(false);
  const [autoGreetingTemplate, setAutoGreetingTemplate] = useState<string>(
    () => {
      try {
        return (
          localStorage.getItem(ADMIN_CUSTOM_GREETING_KEY) ||
          DEFAULT_ADMIN_AUTO_GREETING
        );
      } catch {
        return DEFAULT_ADMIN_AUTO_GREETING;
      }
    }
  );
  const [editingAutoGreeting, setEditingAutoGreeting] = useState(false);

  // Orders, Training, Refunds, Device Requests UI state
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | OrderCategory>(
    'all'
  );
  const [trainingFilter, setTrainingFilter] = useState<'all' | TrainingStatus>(
    'all'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(
    null
  );
  const [orderNotes, setOrderNotes] = useState<Record<string, string>>({});
  const [refundNotes, setRefundNotes] = useState<Record<string, string>>({});
  const [processingRefundId, setProcessingRefundId] = useState<string | null>(
    null
  );
  const [trainingNotes, setTrainingNotes] = useState<Record<string, string>>(
    {}
  );
  const [processingTrainingId, setProcessingTrainingId] = useState<
    string | null
  >(null);
  const [lastIssuedSeatBanner, setLastIssuedSeatBanner] = useState<string>('');
  const [deviceReqNotes, setDeviceReqNotes] = useState<Record<string, string>>(
    {}
  );
  const [processingDeviceReqId, setProcessingDeviceReqId] = useState<
    string | null
  >(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Course & Playlist state
  const [editingCourseId, setEditingCourseId] = useState<string | undefined>(
    undefined
  );
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSubtitle, setCourseSubtitle] = useState('');
  const [courseCategory, setCourseCategory] = useState('Hardware & Power');
  const [coursePrice, setCoursePrice] = useState('1200');
  const [courseRegularPrice, setCourseRegularPrice] = useState('2500');
  const [courseDuration, setCourseDuration] = useState('10 Lessons · 5 Hours');
  const [coursePreviewUrl, setCoursePreviewUrl] = useState('');
  const [courseSummariesText, setCourseSummariesText] = useState('');
  const [coursePublished, setCoursePublished] = useState(true);
  const [savingCourse, setSavingCourse] = useState(false);

  const [selectedCourseForLessons, setSelectedCourseForLessons] =
    useState<CourseRecord | null>(null);
  const [courseLessons, setCourseLessons] = useState<CourseLessonRecord[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [playlistMode, setPlaylistMode] = useState<'single' | 'bulk'>('single');
  const [lessonOrder, setLessonOrder] = useState('1');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDuration, setLessonDuration] = useState('15 min');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonFreePreview, setLessonFreePreview] = useState(false);
  const [bulkPlaylistLines, setBulkPlaylistLines] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);

  // Remote Service state
  const [editingServiceId, setEditingServiceId] = useState<string | undefined>(
    undefined
  );
  const [servicePlatform, setServicePlatform] =
    useState<RemotePlatform>('android');
  const [serviceTitle, setServiceTitle] = useState('');
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceModels, setServiceModels] = useState('');
  const [servicePrice, setServicePrice] = useState(DEFAULT_REMOTE_PRICE_LABEL);
  const [serviceTime, setServiceTime] = useState('20–45 Minutes');
  const [serviceImageUrl, setServiceImageUrl] = useState('');
  const [uploadingServiceImage, setUploadingServiceImage] = useState(false);
  const [cleaningLegacyRemote, setCleaningLegacyRemote] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState(true);
  const [savingService, setSavingService] = useState(false);

  // Shop Product state
  const [editingProductId, setEditingProductId] = useState<string | undefined>(
    undefined
  );
  const [productCategory, setProductCategory] =
    useState<ProductCategory>('software_license');
  const [productTitle, setProductTitle] = useState('');
  const [productSubtitle, setProductSubtitle] = useState('');
  const [productBrand, setProductBrand] = useState('');
  const [productDeliveryType, setProductDeliveryType] =
    useState<ProductDeliveryType>('instant_license');
  const [productPrice, setProductPrice] = useState('4500');
  const [productRegularPrice, setProductRegularPrice] = useState('5500');
  const [productStockStatus, setProductStockStatus] =
    useState<ProductStockStatus>('in_stock');
  const [productSoftwareVersion, setProductSoftwareVersion] = useState('');
  const [productServerDownloadUrl, setProductServerDownloadUrl] = useState('');
  const [productDownloadNote, setProductDownloadNote] = useState('');
  const [productImageUrl, setProductImageUrl] = useState('');
  const [uploadingProductImage, setUploadingProductImage] = useState(false);
  const [productPublished, setProductPublished] = useState(true);
  const [productAutoDeliver, setProductAutoDeliver] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productSavedMsg, setProductSavedMsg] = useState('');
  const [productFormError, setProductFormError] = useState('');

  // Wallet & Token state
  const [walletDraftAmounts, setWalletDraftAmounts] = useState<
    Record<string, string>
  >({});
  const [updatingWalletUid, setUpdatingWalletUid] = useState<string | null>(
    null
  );
  const [mintLabel, setMintLabel] = useState('');
  const [mintMaxViews, setMintMaxViews] = useState('100');
  const [mintScope, setMintScope] = useState<AccessScope>('book');
  const [mintBookIds, setMintBookIds] = useState<string[]>([BOOK_ITEM_ID]);
  const [mintCourseId, setMintCourseId] = useState('');
  const [minting, setMinting] = useState(false);
  const [mintedCode, setMintedCode] = useState('');
  const [tokenActionCode, setTokenActionCode] = useState<string | null>(null);

  // Book 01 & Unified Merchant Settings state
  const [formSettings, setFormSettings] = useState<
    Omit<StoreSettings, 'updatedAt'>
  >({
    bookTitle: settings.bookTitle,
    bookSubtitle: settings.bookSubtitle,
    priceBdt: settings.priceBdt,
    regularPriceBdt: settings.regularPriceBdt,
    bkashNumber: settings.bkashNumber,
    bkashMode: settings.bkashMode ?? 'send_money',
    nagadNumber: settings.nagadNumber,
    nagadMode: settings.nagadMode ?? 'send_money',
    rocketNumber: settings.rocketNumber,
    rocketMode: settings.rocketMode ?? 'send_money',
    bankDetails: settings.bankDetails,
    whatsappNumber: settings.whatsappNumber,
    paymentInstructions: settings.paymentInstructions,
    isAvailable: settings.isAvailable,
    isFree: Boolean(settings.isFree ?? false),
    coverImageUrl: settings.coverImageUrl ?? '',
    comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
    announcementEnabled: Boolean(settings.announcementEnabled ?? false),
    announcementText: settings.announcementText ?? '',
    announcementTone: settings.announcementTone ?? 'info',
    apkDownloadUrl: settings.apkDownloadUrl ?? '',
    exeDownloadUrl: settings.exeDownloadUrl ?? '',
    referralBonusBdt: settings.referralBonusBdt ?? 50,
    videoAdEnabled: Boolean(settings.videoAdEnabled ?? false),
    videoAdFreeOnly:
      settings.videoAdFreeOnly === undefined ? true : Boolean(settings.videoAdFreeOnly),
    videoAdUrl: settings.videoAdUrl ?? '',
    videoAdTitle: settings.videoAdTitle ?? 'Sponsored Video',
    videoAdSkipSeconds: settings.videoAdSkipSeconds ?? 5,
    videoAdCtaUrl: settings.videoAdCtaUrl ?? '',
    videoAdCtaLabel: settings.videoAdCtaLabel ?? 'বিস্তারিত দেখুন',
  });
  const [priceBdtInput, setPriceBdtInput] = useState(String(settings.priceBdt));
  const [regularPriceBdtInput, setRegularPriceBdtInput] = useState(
    String(settings.regularPriceBdt)
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // Book 02 Software Settings state
  const [swFormSettings, setSwFormSettings] = useState({
    bookTitle: softwareSettings.bookTitle,
    bookSubtitle: softwareSettings.bookSubtitle,
    isAvailable: softwareSettings.isAvailable,
    isFree: Boolean(softwareSettings.isFree ?? false),
    coverImageUrl: softwareSettings.coverImageUrl ?? '',
  });
  const [swPriceInput, setSwPriceInput] = useState(
    String(softwareSettings.priceBdt)
  );
  const [swRegularPriceInput, setSwRegularPriceInput] = useState(
    String(softwareSettings.regularPriceBdt)
  );
  const [savingSwSettings, setSavingSwSettings] = useState(false);
  const [swSettingsSavedMsg, setSwSettingsSavedMsg] = useState('');

  // Book 03 iPhone Pro Settings state
  const [ipFormSettings, setIpFormSettings] = useState({
    bookTitle: iphoneSettings.bookTitle,
    bookSubtitle: iphoneSettings.bookSubtitle,
    isAvailable: iphoneSettings.isAvailable,
    isFree: Boolean(iphoneSettings.isFree ?? false),
    coverImageUrl: iphoneSettings.coverImageUrl ?? '',
  });
  const [ipPriceInput, setIpPriceInput] = useState(
    String(iphoneSettings.priceBdt)
  );
  const [ipRegularPriceInput, setIpRegularPriceInput] = useState(
    String(iphoneSettings.regularPriceBdt)
  );
  const [savingIpSettings, setSavingIpSettings] = useState(false);
  const [ipSettingsSavedMsg, setIpSettingsSavedMsg] = useState('');

  // Front-End Website CMS Content state
  const [siteContentForm, setSiteContentForm] = useState<
    Omit<SiteContent, 'updatedAt'>
  >(() => ({
    ...DEFAULT_SITE_CONTENT,
    ...(siteContent ?? {}),
  }));
  const [savingSiteContent, setSavingSiteContent] = useState(false);
  const [siteContentSavedMsg, setSiteContentSavedMsg] = useState('');

  const [actionError, setActionError] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Database Clear state
  const [clearChoices, setClearChoices] = useState<ClearDbChoices>({
    orders: true,
    tokens: true,
    wallets: true,
    refundRequests: true,
    trainingApplications: false,
    courses: false,
    remoteServices: false,
    storeProducts: false,
    productLicenses: false,
    certificates: false,
    coupons: false,
    techResources: false,
  });
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [clearingDb, setClearingDb] = useState(false);
  const [clearResultMsg, setClearResultMsg] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setFormSettings({
      bookTitle: settings.bookTitle,
      bookSubtitle: settings.bookSubtitle,
      priceBdt: settings.priceBdt,
      regularPriceBdt: settings.regularPriceBdt,
      bkashNumber: settings.bkashNumber,
      bkashMode: settings.bkashMode ?? 'send_money',
      nagadNumber: settings.nagadNumber,
      nagadMode: settings.nagadMode ?? 'send_money',
      rocketNumber: settings.rocketNumber,
      rocketMode: settings.rocketMode ?? 'send_money',
      bankDetails: settings.bankDetails,
      whatsappNumber: settings.whatsappNumber,
      paymentInstructions: settings.paymentInstructions,
      isAvailable: settings.isAvailable,
      isFree: Boolean(settings.isFree ?? false),
      coverImageUrl: settings.coverImageUrl ?? '',
      comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
      announcementEnabled: Boolean(settings.announcementEnabled ?? false),
      announcementText: settings.announcementText ?? '',
      announcementTone: settings.announcementTone ?? 'info',
      apkDownloadUrl: settings.apkDownloadUrl ?? '',
      exeDownloadUrl: settings.exeDownloadUrl ?? '',
      referralBonusBdt: settings.referralBonusBdt ?? 50,
      videoAdEnabled: Boolean(settings.videoAdEnabled ?? false),
      videoAdFreeOnly:
        settings.videoAdFreeOnly === undefined ? true : Boolean(settings.videoAdFreeOnly),
      videoAdUrl: settings.videoAdUrl ?? '',
      videoAdTitle: settings.videoAdTitle ?? 'Sponsored Video',
      videoAdSkipSeconds: settings.videoAdSkipSeconds ?? 5,
      videoAdCtaUrl: settings.videoAdCtaUrl ?? '',
      videoAdCtaLabel: settings.videoAdCtaLabel ?? 'বিস্তারিত দেখুন',
    });
    setPriceBdtInput(String(settings.priceBdt));
    setRegularPriceBdtInput(String(settings.regularPriceBdt));
  }, [settings]);

  useEffect(() => {
    setSwFormSettings({
      bookTitle: softwareSettings.bookTitle,
      bookSubtitle: softwareSettings.bookSubtitle,
      isAvailable: softwareSettings.isAvailable,
      isFree: Boolean(softwareSettings.isFree ?? false),
      coverImageUrl: softwareSettings.coverImageUrl ?? '',
    });
    setSwPriceInput(String(softwareSettings.priceBdt));
    setSwRegularPriceInput(String(softwareSettings.regularPriceBdt));
  }, [softwareSettings]);

  useEffect(() => {
    setIpFormSettings({
      bookTitle: iphoneSettings.bookTitle,
      bookSubtitle: iphoneSettings.bookSubtitle,
      isAvailable: iphoneSettings.isAvailable,
      isFree: Boolean(iphoneSettings.isFree ?? false),
      coverImageUrl: iphoneSettings.coverImageUrl ?? '',
    });
    setIpPriceInput(String(iphoneSettings.priceBdt));
    setIpRegularPriceInput(String(iphoneSettings.regularPriceBdt));
  }, [iphoneSettings]);

  useEffect(() => {
    if (siteContent) {
      const { updatedAt: _omit, ...rest } = siteContent;
      void _omit;
      setSiteContentForm({
        ...DEFAULT_SITE_CONTENT,
        ...rest,
      });
    }
  }, [siteContent]);

  useEffect(() => {
    const unsubOrders =
      liveOrders === undefined
        ? subscribeToAdminOrders(setLocalOrders)
        : undefined;
    const unsubRefunds =
      liveRefundRequests === undefined
        ? subscribeToAdminRefundRequests(setLocalRefundRequests)
        : undefined;
    const unsubTraining =
      liveTrainingApps === undefined
        ? subscribeToAdminTrainingApplications(setLocalTrainingApps)
        : undefined;
    const unsubChat =
      liveChatThreads === undefined
        ? subscribeToAdminSupportThreads(setLocalChatThreads)
        : undefined;
    const unsubDeviceReqs =
      liveDeviceChangeRequests === undefined
        ? subscribeToAdminDeviceChangeRequests(setLocalDeviceChangeRequests)
        : undefined;
    const unsubTokens = subscribeToAdminTokens(setTokens);
    const unsubVisitors = subscribeToAdminActiveVisitors(setActiveVisitors, (err) => {
      setActionError(
        err instanceof Error
          ? `Live visitors could not load: ${err.message}`
          : 'Live visitors could not load.'
      );
    });
    const unsubProfiles = subscribeToAdminUserProfiles(setUserProfiles, (err) => {
      setActionError(
        err instanceof Error
          ? `Customer profiles could not load: ${err.message}`
          : 'Customer profiles could not load.'
      );
    });
    const unsubWallets = subscribeToAdminWallets(setWallets);
    const unsubLicenses = subscribeToAdminProductLicenses(setProductLicenses);
    const unsubServerLinks = subscribeToAdminProductServerLinks(setProductServerLinks);
    const unsubCoupons = subscribeToAdminCoupons(setCoupons);
    const unsubCertificates = subscribeToAdminCertificates(setCertificates);
    void fetchAllCoursesAdmin()
      .then(setCourses)
      .catch((err) =>
        setActionError(err instanceof Error ? err.message : 'Failed to load courses.')
      );
    void fetchAllRemoteServicesAdmin()
      .then(setRemoteServices)
      .catch((err) =>
        setActionError(
          err instanceof Error ? err.message : 'Failed to load remote services.'
        )
      );
    void fetchAllStoreProductsAdmin()
      .then(setStoreProducts)
      .catch((err) =>
        setActionError(
          err instanceof Error ? err.message : 'Failed to load shop products.'
        )
      );
    void fetchAllTechResourcesAdmin()
      .then(setTechResources)
      .catch((err) =>
        setActionError(
          err instanceof Error ? err.message : 'Failed to load tech resources.'
        )
      );
    return () => {
      unsubOrders?.();
      unsubRefunds?.();
      unsubTraining?.();
      unsubChat?.();
      unsubDeviceReqs?.();
      unsubTokens();
      unsubVisitors();
      unsubProfiles();
      unsubWallets();
      unsubLicenses();
      unsubServerLinks();
      unsubCoupons();
      unsubCertificates();
    };
  }, [
    liveOrders === undefined,
    liveRefundRequests === undefined,
    liveTrainingApps === undefined,
    liveChatThreads === undefined,
    liveDeviceChangeRequests === undefined,
  ]);

  useEffect(() => {
    const id = window.setInterval(() => setVisitorClockMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const onlineVisitorsCount = useMemo(() => {
    const cutoffMs = visitorClockMs - 5 * 60 * 1000;
    return activeVisitors.reduce((count, visitor) => {
      const seenMs = visitor.lastSeenAt?.toMillis
        ? visitor.lastSeenAt.toMillis()
        : 0;
      return seenMs >= cutoffMs ? count + 1 : count;
    }, 0);
  }, [activeVisitors, visitorClockMs]);

  const handleCleanupStaleVisitors = async (staleSessionIds: string[]) => {
    if (staleSessionIds.length === 0) return;
    setCleaningStaleVisitors(true);
    setActionError('');
    try {
      await cleanupStaleActiveVisitorsAdmin(staleSessionIds);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to clean up inactive visitor sessions.'
      );
    } finally {
      setCleaningStaleVisitors(false);
    }
  };

  const selectedChatThread = useMemo(
    () =>
      chatThreads.find((t) => t.userUid === selectedChatUid) ??
      chatThreads[0] ??
      null,
    [chatThreads, selectedChatUid]
  );

  useEffect(() => {
    if (chatThreads.length > 0 && !selectedChatUid) {
      setSelectedChatUid(chatThreads[0].userUid);
    }
  }, [chatThreads, selectedChatUid]);

  useEffect(() => {
    if (tab !== 'chat' || !selectedChatThread) {
      setChatMessages([]);
      return;
    }
    return subscribeToThreadMessages(selectedChatThread.userUid, setChatMessages);
  }, [tab, selectedChatThread]);

  const handleToggleAutoFulfill = (next: boolean) => {
    setAutoFulfillEnabled(next);
    try {
      localStorage.setItem(ADMIN_AUTO_FULFILL_KEY, next ? 'true' : 'false');
    } catch {
      // Ignore storage failure
    }
  };

  const processAllAutoFulfillMatches = useCallback(async (): Promise<number> => {
    const eligibleProducts = new Map<string, StoreProductRecord>();
    for (const prod of storeProducts) {
      if (
        prod.deliveryType === 'instant_license' &&
        prod.autoDeliverEnabled !== false
      ) {
        eligibleProducts.set(prod.id, prod);
      }
    }
    if (eligibleProducts.size === 0) return 0;

    const availByProduct = new Map<string, ProductLicenseRecord[]>();
    for (const lic of productLicenses) {
      if (lic.status !== 'available') continue;
      const list = availByProduct.get(lic.productId) ?? [];
      list.push(lic);
      availByProduct.set(lic.productId, list);
    }

    const candidates = orders.filter(
      (o) =>
        o.orderCategory === 'product' &&
        o.paymentMethod === 'wallet' &&
        (o.status === 'pending' || o.status === 'approved') &&
        !o.deliveredLicense &&
        (o.quantity ?? 1) === 1 &&
        eligibleProducts.has(o.itemId) &&
        !inFlightAutoOrderIdsRef.current.has(o.id)
    );
    if (candidates.length === 0) return 0;

    setProcessingAutoFulfill(true);
    let deliveredCount = 0;
    const consumedKeyIds = new Set<string>();
    try {
      for (const order of candidates) {
        const pool = availByProduct.get(order.itemId) ?? [];
        const nextKey = pool.find((k) => !consumedKeyIds.has(k.id));
        if (!nextKey) continue;
        consumedKeyIds.add(nextKey.id);
        inFlightAutoOrderIdsRef.current.add(order.id);
        const prod = eligibleProducts.get(order.itemId);
        const serverLink = productServerLinks[order.itemId];
        const autoVersion =
          serverLink?.softwareVersion ||
          prod?.softwareVersion ||
          order.softwareVersion ||
          '';
        const autoDownloadUrl = serverLink?.serverDownloadUrl || '';
        const autoDownloadNote = serverLink?.downloadNote || '';
        try {
          await deliverProductOrderWithLicenseAdmin({
            order,
            deliveredLicense: nextKey.licenseKey,
            vaultLicenseId: nextKey.id,
            softwareVersion: autoVersion,
            deliveredDownloadUrl: autoDownloadUrl,
            downloadNote: autoDownloadNote,
            nextStatus: 'completed',
            adminNote:
              nextKey.note ||
              (autoDownloadUrl
                ? 'Wallet payment verified · Digital license & specific-version own-server download link auto-delivered.'
                : 'Wallet payment verified & digital license auto-delivered to your Account.'),
          });
          deliveredCount += 1;
        } catch (err) {
          inFlightAutoOrderIdsRef.current.delete(order.id);
          setActionError(
            err instanceof Error
              ? err.message
              : 'Auto-delivery failed for a software order.'
          );
        }
      }
    } finally {
      setProcessingAutoFulfill(false);
    }
    return deliveredCount;
  }, [orders, productLicenses, productServerLinks, storeProducts]);

  useEffect(() => {
    if (!autoFulfillEnabled || processingAutoFulfill) return;
    const hasMatch = orders.some((o) => {
      if (
        o.orderCategory !== 'product' ||
        o.paymentMethod !== 'wallet' ||
        (o.status !== 'pending' && o.status !== 'approved') ||
        o.deliveredLicense ||
        (o.quantity ?? 1) !== 1 ||
        inFlightAutoOrderIdsRef.current.has(o.id)
      ) {
        return false;
      }
      const prod = storeProducts.find((p) => p.id === o.itemId);
      if (
        !prod ||
        prod.deliveryType !== 'instant_license' ||
        prod.autoDeliverEnabled === false
      ) {
        return false;
      }
      return productLicenses.some(
        (l) => l.status === 'available' && l.productId === o.itemId
      );
    });
    if (hasMatch) {
      void processAllAutoFulfillMatches();
    }
  }, [
    autoFulfillEnabled,
    processingAutoFulfill,
    orders,
    productLicenses,
    storeProducts,
    processAllAutoFulfillMatches,
  ]);

  useEffect(() => {
    if (
      tab !== 'chat' ||
      !selectedChatThread ||
      !selectedChatThread.unreadByAdmin
    ) {
      return;
    }
    void markSupportThreadRead({
      threadUid: selectedChatThread.userUid,
      readerRole: 'admin',
    });
  }, [tab, selectedChatThread]);

  const kpis = useMemo(() => {
    const paidOrders = orders.filter(
      (o) =>
        (o.status === 'approved' || o.status === 'completed') &&
        o.paymentMethod !== 'wallet'
    );
    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const inProgressRemoteCount = orders.filter(
      (o) => o.status === 'in_progress'
    ).length;
    const pendingByCategory: Record<'all' | OrderCategory, number> = {
      all: pendingOrders.length,
      wallet: pendingOrders.filter((o) => o.orderCategory === 'wallet').length,
      book: pendingOrders.filter((o) => o.orderCategory === 'book').length,
      course: pendingOrders.filter((o) => o.orderCategory === 'course').length,
      bundle: pendingOrders.filter((o) => o.orderCategory === 'bundle').length,
      remote: pendingOrders.filter((o) => o.orderCategory === 'remote').length,
      product: pendingOrders.filter((o) => o.orderCategory === 'product').length,
    };
    const totalRevenue = paidOrders.reduce(
      (sum, o) => sum + (Number(o.amountBdt) || 0),
      0
    );
    const activeTokens = tokens.filter((t) => t.status === 'active').length;
    const pendingRefundCount = refundRequests.filter(
      (r) => r.status === 'pending'
    ).length;
    const pendingTrainingCount = trainingApps.filter(
      (a) => a.status === 'pending'
    ).length;
    const unreadChatCount = chatThreads.filter((t) => t.unreadByAdmin).length;
    const pendingDeviceChangeCount = deviceChangeRequests.filter(
      (r) => r.status === 'pending'
    ).length;
    const availableLicensesCount = productLicenses.filter(
      (l) => l.status === 'available'
    ).length;
    const assignedLicensesCount = productLicenses.filter(
      (l) => l.status === 'assigned'
    ).length;

    return {
      totalRevenue,
      pendingCount: pendingOrders.length,
      inProgressRemoteCount,
      pendingByCategory,
      paidCount: orders.filter(
        (o) => o.status === 'approved' || o.status === 'completed'
      ).length,
      activeTokens,
      pendingRefundCount,
      pendingTrainingCount,
      unreadChatCount,
      pendingDeviceChangeCount,
      availableLicensesCount,
      assignedLicensesCount,
    };
  }, [
    orders,
    tokens,
    refundRequests,
    trainingApps,
    chatThreads,
    deviceChangeRequests,
    productLicenses,
  ]);

  // Global Quick-Find matches across all operations
  const globalMatches = useMemo<GlobalMatchItem[]>(() => {
    const q = globalQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: GlobalMatchItem[] = [];

    for (const p of userProfiles) {
      if (results.length >= 16) break;
      const cid = p.customerId || formatCustomerId(p.uid);
      if (
        cid.toLowerCase().includes(q) ||
        p.displayName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.whatsapp.toLowerCase().includes(q) ||
        p.shopName.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `profile-${p.uid}`,
          tab: 'customers',
          subject: `Customer · ${cid}`,
          primary: `${p.displayName || 'Unnamed'}${p.shopName ? ` — ${p.shopName}` : ''}`,
          secondary: [p.phone, p.district, p.email].filter(Boolean).join(' · ') || `UID: ${p.uid.slice(0, 10)}`,
          filterText: cid,
        });
      }
    }

    for (const o of orders) {
      if (results.length >= 16) break;
      const buyerCustomerId = formatCustomerId(o.buyerUid);
      if (
        buyerCustomerId.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q) ||
        o.buyerPhone.toLowerCase().includes(q) ||
        o.buyerUid.toLowerCase().includes(q) ||
        o.transactionId.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q) ||
        (o.deliveredLicense ?? '').toLowerCase().includes(q)
      ) {
        results.push({
          id: `order-${o.id}`,
          tab: 'orders',
          subject: `Order · ${o.status}`,
          primary: `${o.buyerName} — ${o.itemTitle} (৳${o.amountBdt})`,
          secondary: `${buyerCustomerId} · ${o.buyerEmail} · TrxID: ${o.transactionId}`,
          filterText: o.buyerEmail || o.buyerName || o.transactionId,
        });
      }
    }

    for (const w of wallets) {
      if (results.length >= 16) break;
      const walletCustomerId = formatCustomerId(w.uid);
      if (
        walletCustomerId.toLowerCase().includes(q) ||
        w.displayName.toLowerCase().includes(q) ||
        w.email.toLowerCase().includes(q) ||
        w.uid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `wallet-${w.uid}`,
          tab: 'wallets',
          subject: 'Customer Wallet',
          primary: `${w.displayName} — Balance ৳${w.balanceBdt.toLocaleString()}`,
          secondary: `ID: ${walletCustomerId} · ${w.email}`,
          filterText: walletCustomerId,
        });
      }
    }

    for (const lic of productLicenses) {
      if (results.length >= 16) break;
      if (
        lic.licenseKey.toLowerCase().includes(q) ||
        lic.productTitle.toLowerCase().includes(q) ||
        lic.assignedBuyerEmail.toLowerCase().includes(q) ||
        lic.assignedBuyerUid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `lic-${lic.id}`,
          tab: 'licenses',
          subject: `License · ${lic.status}`,
          primary: `${lic.productTitle} — ${lic.licenseKey}`,
          secondary: lic.assignedBuyerEmail
            ? `Assigned to ${lic.assignedBuyerEmail}`
            : 'In Stock (Unassigned)',
          filterText: lic.assignedBuyerEmail || lic.licenseKey,
        });
      }
    }

    for (const t of tokens) {
      if (results.length >= 16) break;
      if (
        t.tokenCode.toLowerCase().includes(q) ||
        t.label.toLowerCase().includes(q) ||
        t.buyerUid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `tok-${t.id}`,
          tab: 'tokens',
          subject: `Access Token · ${t.status}`,
          primary: `${t.tokenCode} — ${t.label}`,
          secondary: `Scope: ${t.accessScope} · Views ${t.viewCount}/${t.maxViews}`,
          filterText: t.tokenCode,
        });
      }
    }

    for (const a of trainingApps) {
      if (results.length >= 16) break;
      if (
        a.applicantName.toLowerCase().includes(q) ||
        a.applicantEmail.toLowerCase().includes(q) ||
        a.applicantPhone.toLowerCase().includes(q) ||
        a.seatConfirmationId.toLowerCase().includes(q)
      ) {
        results.push({
          id: `trn-${a.id}`,
          tab: 'training',
          subject: `Training · ${a.status}`,
          primary: `${a.applicantName} (${a.districtAddress})`,
          secondary: `${a.applicantEmail} · ${a.applicantPhone}`,
          filterText: a.applicantEmail || a.applicantName,
        });
      }
    }

    for (const c of chatThreads) {
      if (results.length >= 16) break;
      if (
        c.userName.toLowerCase().includes(q) ||
        c.userEmail.toLowerCase().includes(q) ||
        c.userUid.toLowerCase().includes(q)
      ) {
        results.push({
          id: `chat-${c.userUid}`,
          tab: 'chat',
          subject: 'Live Support Chat',
          primary: `${c.userName} (${c.userEmail})`,
          secondary: c.lastMessage || c.topic,
          filterText: c.userEmail || c.userName,
          chatUid: c.userUid,
        });
      }
    }

    for (const r of refundRequests) {
      if (results.length >= 16) break;
      if (
        r.buyerName.toLowerCase().includes(q) ||
        r.buyerEmail.toLowerCase().includes(q) ||
        r.orderId.toLowerCase().includes(q)
      ) {
        results.push({
          id: `ref-${r.id}`,
          tab: 'refunds',
          subject: `Refund · ${r.status}`,
          primary: `${r.buyerName} — ৳${r.amountBdt}`,
          secondary: `${r.itemTitle} · ${r.refundTarget}`,
          filterText: r.buyerEmail || r.buyerName,
        });
      }
    }

    for (const d of deviceChangeRequests) {
      if (results.length >= 16) break;
      if (
        d.requesterName.toLowerCase().includes(q) ||
        d.requesterEmail.toLowerCase().includes(q) ||
        d.tokenCode.toLowerCase().includes(q)
      ) {
        results.push({
          id: `dev-${d.id}`,
          tab: 'devices',
          subject: `Device Switch · ${d.status}`,
          primary: `${d.requesterName} (${d.tokenCode})`,
          secondary: `${d.newDeviceName}`,
          filterText: d.requesterEmail || d.tokenCode,
        });
      }
    }

    for (const c of certificates) {
      if (results.length >= 16) break;
      if (
        c.certificateId.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.studentUid.toLowerCase().includes(q) ||
        c.programTitle.toLowerCase().includes(q)
      ) {
        results.push({
          id: `cert-${c.certificateId}`,
          tab: 'certificates',
          subject: `Certificate · ${c.status}`,
          primary: `${c.certificateId} — ${c.studentName}`,
          secondary: c.programTitle,
          filterText: c.certificateId,
        });
      }
    }

    for (const cp of coupons) {
      if (results.length >= 16) break;
      if (
        cp.code.toLowerCase().includes(q) ||
        cp.description.toLowerCase().includes(q)
      ) {
        results.push({
          id: `cp-${cp.code}`,
          tab: 'coupons',
          subject: `Coupon · ${cp.isActive ? 'Active' : 'Paused'}`,
          primary: `${cp.code} (${cp.discountType === 'percent' ? `${cp.discountValue}%` : `৳${cp.discountValue}`} off)`,
          secondary: cp.description || `Scope: ${cp.appliesTo}`,
          filterText: cp.code,
        });
      }
    }

    return results;
  }, [
    globalQuery,
    userProfiles,
    orders,
    wallets,
    productLicenses,
    tokens,
    trainingApps,
    chatThreads,
    refundRequests,
    deviceChangeRequests,
    certificates,
    coupons,
  ]);

  const navigateWithOptionalSearch = (targetTab: string, query?: string) => {
    const nextTab = targetTab as AdminTab;
    setTab(nextTab);
    onTabChange?.(nextTab);
    setMobileNavOpen(false);
    if (query !== undefined) {
      if (nextTab === 'orders') {
        setOrderFilter('all');
        setCategoryFilter('all');
        setSearchTerm(query);
      } else {
        setSearchSeed((prev) => ({ text: query, seq: prev.seq + 1 }));
      }
    }
  };

  const handleSelectGlobalMatch = (match: GlobalMatchItem) => {
    if (match.chatUid) {
      setSelectedChatUid(match.chatUid);
    }
    navigateWithOptionalSearch(match.tab, match.filterText);
    setGlobalQuery('');
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  // ==================== HANDLERS ====================

  const handleApproveOrder = async (
    order: OrderRecord,
    forceBothBooksFree?: boolean
  ) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      const includeOtherBookFree =
        order.orderCategory === 'book'
          ? forceBothBooksFree ?? Boolean(settings.comboFreeBookEnabled)
          : false;
      await approveOrderAndIssueToken({
        order,
        adminUid: user.uid,
        maxViews: 100,
        adminNote: orderNotes[order.id],
        includeOtherBookFree,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to approve order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleRemoteStatus = async (
    order: OrderRecord,
    status: 'in_progress' | 'completed' | 'rejected'
  ) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      await updateRemoteOrderStatus({
        orderId: order.id,
        status,
        adminNote: orderNotes[order.id] ?? '',
        order,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update remote order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleProductOrderStatus = async (
    order: OrderRecord,
    status: 'approved' | 'in_progress' | 'completed' | 'rejected'
  ) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      await updateProductOrderStatusAdmin({
        orderId: order.id,
        status,
        adminNote: orderNotes[order.id] ?? '',
        order,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update shop order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleRejectOrder = async (order: OrderRecord) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      await rejectOrder(
        order.id,
        orderNotes[order.id]?.trim() ||
          'Transaction ID could not be matched. Please contact support on WhatsApp.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reject order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleMarkServiceFailed = async (order: OrderRecord) => {
    setActionError('');
    setProcessingOrderId(order.id);
    try {
      await markOrderServiceFailed(
        order.id,
        orderNotes[order.id]?.trim() ||
          'Service could not be completed. Customer may apply for a refund using the Refund Application Link.'
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to mark order as service failed.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setActionError('');
    setProcessingOrderId(orderId);
    try {
      await deleteOrderAdmin(orderId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete order.'
      );
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleResolveRefund = async (
    request: RefundRequestRecord,
    nextStatus: 'approved' | 'rejected',
    creditWallet = false
  ) => {
    setActionError('');
    setProcessingRefundId(request.orderId);
    try {
      await resolveRefundRequestAdmin({
        request,
        nextStatus,
        creditWallet,
        adminNote: refundNotes[request.orderId],
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update refund request.'
      );
    } finally {
      setProcessingRefundId(null);
    }
  };

  const handleDeleteRefund = async (orderId: string) => {
    setActionError('');
    setProcessingRefundId(orderId);
    try {
      await deleteRefundRequestAdmin(orderId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete refund request.'
      );
    } finally {
      setProcessingRefundId(null);
    }
  };

  const handleUpdateTrainingStatus = async (
    app: TrainingApplicationRecord,
    nextStatus: TrainingStatus,
    nextPaymentStatus: TrainingPaymentStatus
  ) => {
    setActionError('');
    setLastIssuedSeatBanner('');
    setProcessingTrainingId(app.id);
    try {
      const issuedSeatId = await updateTrainingApplicationStatus({
        applicationId: app.id,
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        existingSeatConfirmationId: app.seatConfirmationId,
        adminNote: trainingNotes[app.id],
      });
      if (nextStatus === 'approved' && issuedSeatId) {
        setLastIssuedSeatBanner(
          `Seat Confirmed for ${app.applicantName}! Issued Seat Confirmation ID: ${issuedSeatId}`
        );
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to update training application.'
      );
    } finally {
      setProcessingTrainingId(null);
    }
  };

  const handleRejectAndRefundTraining = async (
    app: TrainingApplicationRecord
  ) => {
    setActionError('');
    setProcessingTrainingId(app.id);
    try {
      await rejectAndRefundTrainingAppAdmin({
        app,
        adminNote: trainingNotes[app.id],
      });
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to reject and refund booking fee to wallet.'
      );
    } finally {
      setProcessingTrainingId(null);
    }
  };

  const handleDeleteTrainingApp = async (applicationId: string) => {
    setActionError('');
    setProcessingTrainingId(applicationId);
    try {
      await deleteTrainingApplicationAdmin(applicationId);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to delete training application.'
      );
    } finally {
      setProcessingTrainingId(null);
    }
  };

  const formatAdminError = (err: unknown, fallback: string): string => {
    const raw = err instanceof Error ? err.message : fallback;
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
    } catch {
      // Not a JSON-wrapped Firestore error
    }
    return raw || fallback;
  };

  const handleUpdateTrainingFee = async (
    app: TrainingApplicationRecord,
    totalFeeBdt: number,
    discountBdt: number,
    feeNote: string
  ) => {
    setActionError('');
    setProcessingTrainingId(app.id);
    try {
      await updateTrainingFeeAdmin({
        applicationId: app.id,
        totalFeeBdt,
        discountBdt,
        feeNote,
      });
    } catch (err) {
      const msg = formatAdminError(err, 'Failed to update course fee.');
      setActionError(msg);
      throw new Error(msg);
    } finally {
      setProcessingTrainingId(null);
    }
  };

  const handleAddTrainingInstallment = async (
    app: TrainingApplicationRecord,
    payload: {
      amountBdt: number;
      method: TrainingInstallmentMethod;
      reference: string;
      note: string;
      paidDate: string;
    }
  ) => {
    setActionError('');
    setProcessingTrainingId(app.id);
    try {
      await addTrainingInstallmentAdmin({
        applicationId: app.id,
        existingInstallments: app.installments ?? [],
        ...payload,
      });
    } catch (err) {
      const msg = formatAdminError(err, 'Failed to add installment payment.');
      setActionError(msg);
      throw new Error(msg);
    } finally {
      setProcessingTrainingId(null);
    }
  };

  const handleRemoveTrainingInstallment = async (
    app: TrainingApplicationRecord,
    installmentId: string
  ) => {
    setActionError('');
    setProcessingTrainingId(app.id);
    try {
      await removeTrainingInstallmentAdmin({
        applicationId: app.id,
        existingInstallments: app.installments ?? [],
        installmentId,
      });
    } catch (err) {
      const msg = formatAdminError(err, 'Failed to remove installment entry.');
      setActionError(msg);
      throw new Error(msg);
    } finally {
      setProcessingTrainingId(null);
    }
  };

  const sendAdminChatText = async (rawText: string) => {
    if (!selectedChatThread) return;
    const text = rawText.trim();
    if (!text) return;
    setActionError('');
    setSendingChatReply(true);
    try {
      await sendSupportMessage({
        threadUid: selectedChatThread.userUid,
        senderUid: user.uid,
        senderName: user.displayName || 'MD Al Amin Sarkar',
        senderEmail: user.email || '',
        senderRole: 'admin',
        text,
      });
      setChatReplyDraft('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to send chat reply.'
      );
    } finally {
      setSendingChatReply(false);
    }
  };

  const handleSendAdminChatReply = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendAdminChatText(chatReplyDraft);
  };

  const formatGreetingForStudent = (template: string, studentName: string) => {
    const cleanStudentName = studentName.trim() || 'ভাই';
    return template.replace(/\{name\}/gi, cleanStudentName);
  };

  const handleSaveAutoGreetingTemplate = () => {
    const cleaned =
      autoGreetingTemplate.trim() || DEFAULT_ADMIN_AUTO_GREETING;
    setAutoGreetingTemplate(cleaned);
    try {
      localStorage.setItem(ADMIN_CUSTOM_GREETING_KEY, cleaned);
    } catch {
      // Ignore storage failure
    }
    setEditingAutoGreeting(false);
  };

  const handleDeleteChatThread = async (threadUid: string) => {
    setActionError('');
    try {
      await deleteSupportThreadAdmin(threadUid);
      if (selectedChatUid === threadUid) setSelectedChatUid('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete conversation.'
      );
    }
  };

  // Courses & Lessons
  const resetCourseForm = () => {
    setEditingCourseId(undefined);
    setCourseTitle('');
    setCourseSubtitle('');
    setCourseCategory('Hardware & Power');
    setCoursePrice('1200');
    setCourseRegularPrice('2500');
    setCourseDuration('10 Lessons · 5 Hours');
    setCoursePreviewUrl('');
    setCourseSummariesText('');
    setCoursePublished(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSavingCourse(true);
    try {
      await saveCourse({
        id: editingCourseId,
        title: courseTitle,
        subtitle: courseSubtitle,
        category: courseCategory,
        priceBdt: coursePrice.trim() === '' ? 0 : Number(coursePrice),
        regularPriceBdt:
          courseRegularPrice.trim() === '' ? 0 : Number(courseRegularPrice),
        durationLabel: courseDuration,
        previewVideoUrl: coursePreviewUrl,
        lessonSummaries: courseSummariesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        isPublished: coursePublished,
      });
      resetCourseForm();
      setCourses(await fetchAllCoursesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save course.'
      );
    } finally {
      setSavingCourse(false);
    }
  };

  const handleEditCourse = (c: CourseRecord) => {
    setEditingCourseId(c.id);
    setCourseTitle(c.title);
    setCourseSubtitle(c.subtitle);
    setCourseCategory(c.category);
    setCoursePrice(String(c.priceBdt));
    setCourseRegularPrice(String(c.regularPriceBdt));
    setCourseDuration(c.durationLabel);
    setCoursePreviewUrl(c.previewVideoUrl);
    setCourseSummariesText(c.lessonSummaries.join('\n'));
    setCoursePublished(c.isPublished);
  };

  const handleDeleteCourse = async (courseId: string) => {
    setActionError('');
    try {
      await deleteCourse(courseId);
      if (selectedCourseForLessons?.id === courseId) {
        setSelectedCourseForLessons(null);
      }
      setCourses(await fetchAllCoursesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete course.'
      );
    }
  };

  const handleOpenCourseLessons = async (course: CourseRecord) => {
    setSelectedCourseForLessons(course);
    setLoadingLessons(true);
    try {
      const list = await fetchCourseLessons(course.id, true);
      setCourseLessons(list);
      setLessonOrder(String(list.length + 1));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load lessons.'
      );
    } finally {
      setLoadingLessons(false);
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseForLessons) return;
    setActionError('');
    setSavingLesson(true);
    try {
      await saveCourseLesson({
        courseId: selectedCourseForLessons.id,
        orderIndex: Number(lessonOrder) || 1,
        title: lessonTitle,
        duration: lessonDuration,
        videoUrl: lessonVideoUrl,
        isFreePreview: lessonFreePreview,
      });
      setLessonTitle('');
      setLessonVideoUrl('');
      setLessonFreePreview(false);
      const list = await fetchCourseLessons(selectedCourseForLessons.id, true);
      setCourseLessons(list);
      setLessonOrder(String(list.length + 1));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save video lesson.'
      );
    } finally {
      setSavingLesson(false);
    }
  };

  const handleBulkImportPlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseForLessons) return;
    setActionError('');
    setSavingLesson(true);
    try {
      await batchImportCoursePlaylist({
        courseId: selectedCourseForLessons.id,
        rawLines: bulkPlaylistLines,
        startingIndex: courseLessons.length + 1,
      });
      setBulkPlaylistLines('');
      const list = await fetchCourseLessons(selectedCourseForLessons.id, true);
      setCourseLessons(list);
      setLessonOrder(String(list.length + 1));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to import playlist.'
      );
    } finally {
      setSavingLesson(false);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!selectedCourseForLessons) return;
    setActionError('');
    try {
      await deleteCourseLesson(selectedCourseForLessons.id, lessonId);
      setCourseLessons(await fetchCourseLessons(selectedCourseForLessons.id, true));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete lesson.'
      );
    }
  };

  const handleSeedStarterCourses = async () => {
    setActionError('');
    setSeeding(true);
    try {
      await seedStarterCoursesAdmin();
      setCourses(await fetchAllCoursesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load starter courses.'
      );
    } finally {
      setSeeding(false);
    }
  };

  // Remote Services
  const resetServiceForm = () => {
    setEditingServiceId(undefined);
    setServicePlatform('android');
    setServiceTitle('');
    setServiceDesc('');
    setServiceModels('');
    setServicePrice(DEFAULT_REMOTE_PRICE_LABEL);
    setServiceTime('20–45 Minutes');
    setServiceImageUrl('');
    setServiceAvailable(true);
  };

  const handleRemoteImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError('');
    setUploadingServiceImage(true);
    try {
      setServiceImageUrl(await compressImageFileToDataUrl(file));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to process selected image.'
      );
    } finally {
      setUploadingServiceImage(false);
      e.target.value = '';
    }
  };

  const handleSaveRemoteService = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSavingService(true);
    try {
      await saveRemoteService({
        id: editingServiceId,
        platform: servicePlatform,
        title: serviceTitle,
        description: serviceDesc,
        supportedModels: serviceModels,
        priceLabel: servicePrice.trim() || DEFAULT_REMOTE_PRICE_LABEL,
        estimatedTime: serviceTime,
        isAvailable: serviceAvailable,
        imageUrl: serviceImageUrl,
      });
      resetServiceForm();
      setRemoteServices(await fetchAllRemoteServicesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save remote service.'
      );
    } finally {
      setSavingService(false);
    }
  };

  const handleEditRemoteService = (svc: RemoteServiceRecord) => {
    setEditingServiceId(svc.id);
    setServicePlatform(svc.platform);
    setServiceTitle(svc.title);
    setServiceDesc(svc.description);
    setServiceModels(svc.supportedModels);
    setServicePrice(svc.priceLabel?.trim() || DEFAULT_REMOTE_PRICE_LABEL);
    setServiceTime(svc.estimatedTime);
    setServiceImageUrl(svc.imageUrl ?? '');
    setServiceAvailable(svc.isAvailable);
  };

  const handleDeleteRemoteService = async (serviceId: string) => {
    setActionError('');
    try {
      await deleteRemoteService(serviceId);
      setRemoteServices(await fetchAllRemoteServicesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete service.'
      );
    }
  };

  const handleSeedStarterServices = async () => {
    setActionError('');
    setSeeding(true);
    try {
      await seedStarterRemoteServicesAdmin();
      setRemoteServices(await fetchAllRemoteServicesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load starter services.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleCleanupLegacyRemotePrices = async () => {
    setActionError('');
    setCleaningLegacyRemote(true);
    try {
      await cleanupLegacyRemoteServicePricesAdmin();
      setRemoteServices(await fetchAllRemoteServicesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to clean legacy remote service fields.'
      );
    } finally {
      setCleaningLegacyRemote(false);
    }
  };

  // Shop Products
  const resetProductForm = () => {
    setEditingProductId(undefined);
    setProductCategory('software_license');
    setProductTitle('');
    setProductSubtitle('');
    setProductBrand('');
    setProductDeliveryType('instant_license');
    setProductPrice('4500');
    setProductRegularPrice('5500');
    setProductStockStatus('in_stock');
    setProductSoftwareVersion('');
    setProductServerDownloadUrl('');
    setProductDownloadNote('');
    setProductImageUrl('');
    setProductPublished(true);
    setProductAutoDeliver(true);
  };

  const handleProductImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError('');
    setUploadingProductImage(true);
    try {
      setProductImageUrl(await compressImageFileToDataUrl(file));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to process product image.'
      );
    } finally {
      setUploadingProductImage(false);
      e.target.value = '';
    }
  };

  const handleSaveStoreProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setProductFormError('');
    setProductSavedMsg('');

    const cleanServerUrl = productServerDownloadUrl.trim();
    if (cleanServerUrl && !cleanServerUrl.startsWith('https://')) {
      const msg =
        'Own-server software download URL অবশ্যই https:// দিয়ে শুরু হতে হবে (যেমন: https://files.yourdomain.com/setup.zip)।';
      setProductFormError(msg);
      setActionError(msg);
      return;
    }

    setSavingProduct(true);
    try {
      const wasEditing = Boolean(editingProductId);
      const savedTitle = productTitle.trim();
      const savedProductId = await saveStoreProduct({
        id: editingProductId,
        productCategory,
        title: productTitle,
        subtitle: productSubtitle,
        brand: productBrand,
        deliveryType: productDeliveryType,
        priceBdt: productPrice.trim() === '' ? 0 : Number(productPrice),
        regularPriceBdt:
          productRegularPrice.trim() === '' ? 0 : Number(productRegularPrice),
        stockStatus: productStockStatus,
        softwareVersion: productSoftwareVersion,
        imageUrl: productImageUrl,
        isPublished: productPublished,
        autoDeliverEnabled:
          productDeliveryType === 'instant_license'
            ? productAutoDeliver
            : false,
      });
      await saveProductServerLinkAdmin({
        productId: savedProductId,
        softwareVersion: productSoftwareVersion,
        serverDownloadUrl: cleanServerUrl,
        downloadNote: productDownloadNote,
      });
      resetProductForm();
      setStoreProducts(await fetchAllStoreProductsAdmin());
      setProductSavedMsg(
        cleanServerUrl
          ? `"${savedTitle}" ${wasEditing ? 'আপডেট' : 'সেভ'} হয়েছে এবং Own Server Download Link প্রাইভেট ভল্টে সংযুক্ত হয়েছে।`
          : `"${savedTitle}" শপ ক্যাটালগে ${wasEditing ? 'আপডেট' : 'সেভ'} হয়েছে।`
      );
      setTimeout(() => setProductSavedMsg(''), 6000);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save shop product.';
      setProductFormError(msg);
      setActionError(msg);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveProductServerLinkFromVault = async (params: {
    product: StoreProductRecord;
    softwareVersion: string;
    serverDownloadUrl: string;
    downloadNote: string;
  }) => {
    const cleanUrl = params.serverDownloadUrl.trim();
    if (cleanUrl && !cleanUrl.startsWith('https://')) {
      throw new Error(
        'Own-server software download URL অবশ্যই https:// দিয়ে শুরু হতে হবে।'
      );
    }
    await saveStoreProduct({
      id: params.product.id,
      productCategory: params.product.productCategory,
      title: params.product.title,
      subtitle: params.product.subtitle,
      brand: params.product.brand,
      deliveryType: params.product.deliveryType,
      priceBdt: params.product.priceBdt,
      regularPriceBdt: params.product.regularPriceBdt,
      stockStatus: params.product.stockStatus,
      softwareVersion: params.softwareVersion,
      imageUrl: params.product.imageUrl ?? '',
      isPublished: params.product.isPublished,
      autoDeliverEnabled: params.product.autoDeliverEnabled !== false,
    });
    await saveProductServerLinkAdmin({
      productId: params.product.id,
      softwareVersion: params.softwareVersion,
      serverDownloadUrl: cleanUrl,
      downloadNote: params.downloadNote,
    });
    setStoreProducts(await fetchAllStoreProductsAdmin());
  };

  const handleEditStoreProduct = (p: StoreProductRecord) => {
    const linked = productServerLinks[p.id];
    setProductFormError('');
    setProductSavedMsg('');
    setEditingProductId(p.id);
    setProductCategory(p.productCategory);
    setProductTitle(p.title);
    setProductSubtitle(p.subtitle);
    setProductBrand(p.brand);
    setProductDeliveryType(p.deliveryType);
    setProductPrice(String(p.priceBdt));
    setProductRegularPrice(String(p.regularPriceBdt));
    setProductStockStatus(p.stockStatus);
    setProductSoftwareVersion(p.softwareVersion ?? linked?.softwareVersion ?? '');
    setProductServerDownloadUrl(linked?.serverDownloadUrl ?? '');
    setProductDownloadNote(linked?.downloadNote ?? '');
    setProductImageUrl(p.imageUrl ?? '');
    setProductPublished(p.isPublished);
    setProductAutoDeliver(p.autoDeliverEnabled !== false);
  };

  const handleDeleteStoreProduct = async (productId: string) => {
    setActionError('');
    try {
      await deleteStoreProduct(productId);
      setStoreProducts(await fetchAllStoreProductsAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete product.'
      );
    }
  };

  const handleSeedStarterStoreProducts = async () => {
    setActionError('');
    setSeeding(true);
    try {
      await seedStarterStoreProductsAdmin();
      setStoreProducts(await fetchAllStoreProductsAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to seed starter shop catalog.'
      );
    } finally {
      setSeeding(false);
    }
  };

  // Wallets
  const handleAdjustWallet = async (w: WalletRecord) => {
    const raw = walletDraftAmounts[w.uid];
    const nextBalance =
      raw !== undefined && raw.trim() !== '' ? Number(raw) : w.balanceBdt;
    if (Number.isNaN(nextBalance) || nextBalance < 0) {
      setActionError('Please enter a valid non-negative wallet balance.');
      return;
    }
    setActionError('');
    setUpdatingWalletUid(w.uid);
    try {
      await adminAdjustWalletBalance({
        uid: w.uid,
        email: w.email,
        displayName: w.displayName,
        nextBalanceBdt: nextBalance,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update wallet balance.'
      );
    } finally {
      setUpdatingWalletUid(null);
    }
  };

  const handleDeleteWallet = async (uid: string) => {
    setActionError('');
    setUpdatingWalletUid(uid);
    try {
      await deleteWalletAdmin(uid);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete wallet.'
      );
    } finally {
      setUpdatingWalletUid(null);
    }
  };

  // Tokens & Devices
  const handleMintManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setMinting(true);
    setMintedCode('');
    try {
      const code = await mintManualToken({
        label: mintLabel,
        maxViews: parseInt(mintMaxViews, 10) || 100,
        adminUid: user.uid,
        accessScope: mintScope,
        courseId: mintScope === 'course' ? mintCourseId : '',
        allowedBookIds: mintScope === 'course' ? [] : mintBookIds,
      });
      setMintedCode(code);
      setMintLabel('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to create token.'
      );
    } finally {
      setMinting(false);
    }
  };

  const handleToggleToken = async (token: AccessTokenRecord) => {
    setActionError('');
    setTokenActionCode(token.tokenCode);
    try {
      await toggleAccessTokenStatus(
        token.tokenCode,
        token.status === 'active' ? 'revoked' : 'active'
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update token status.'
      );
    } finally {
      setTokenActionCode(null);
    }
  };

  const handleUpdateTokenBooks = async (
    token: AccessTokenRecord,
    nextBookIds: string[]
  ) => {
    setActionError('');
    setTokenActionCode(token.tokenCode);
    try {
      await updateTokenAllowedBooksAdmin(
        token.tokenCode,
        nextBookIds,
        token.accessScope === 'bundle' ? 'bundle' : 'book'
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to update token book access.'
      );
    } finally {
      setTokenActionCode(null);
    }
  };

  const handleDeleteToken = async (tokenCode: string) => {
    setActionError('');
    setTokenActionCode(tokenCode);
    try {
      await deleteAccessTokenAdmin(tokenCode);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete token.'
      );
    } finally {
      setTokenActionCode(null);
    }
  };

  const handleDetachTokenDevice = async (
    tokenCode: string,
    slot: DeviceType
  ) => {
    setActionError('');
    setTokenActionCode(tokenCode);
    try {
      await detachTokenDeviceAdmin(tokenCode, slot);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to detach bound device.'
      );
    } finally {
      setTokenActionCode(null);
    }
  };

  const handleApproveDeviceChange = async (req: DeviceChangeRequestRecord) => {
    setActionError('');
    setProcessingDeviceReqId(req.id);
    try {
      await approveDeviceChangeRequestAdmin({
        request: req,
        adminNote: deviceReqNotes[req.id],
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to approve device change.'
      );
    } finally {
      setProcessingDeviceReqId(null);
    }
  };

  const handleRejectDeviceChange = async (req: DeviceChangeRequestRecord) => {
    setActionError('');
    setProcessingDeviceReqId(req.id);
    try {
      await rejectDeviceChangeRequestAdmin({
        requestId: req.id,
        adminNote: deviceReqNotes[req.id],
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reject device change.'
      );
    } finally {
      setProcessingDeviceReqId(null);
    }
  };

  const handleDeleteDeviceChange = async (reqId: string) => {
    setActionError('');
    setProcessingDeviceReqId(reqId);
    try {
      await deleteDeviceChangeRequestAdmin(reqId);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to delete device change request.'
      );
    } finally {
      setProcessingDeviceReqId(null);
    }
  };

  // Clear DB & Settings
  const handleClearDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setClearResultMsg('');

    const anySelected = Object.values(clearChoices).some(Boolean);
    if (!anySelected) {
      setActionError('Please select at least one category to clear.');
      return;
    }
    if (clearConfirmText.trim().toUpperCase() !== 'CLEAR') {
      setActionError('Please type CLEAR in the confirmation box to proceed.');
      return;
    }

    setClearingDb(true);
    try {
      const res = await clearAdminDatabaseSections(clearChoices);
      if (clearChoices.courses) {
        setSelectedCourseForLessons(null);
        setCourses(await fetchAllCoursesAdmin());
      }
      if (clearChoices.remoteServices) {
        setRemoteServices(await fetchAllRemoteServicesAdmin());
      }
      if (clearChoices.storeProducts) {
        setStoreProducts(await fetchAllStoreProductsAdmin());
      }
      if (clearChoices.techResources) {
        setTechResources(await fetchAllTechResourcesAdmin());
      }
      setClearConfirmText('');
      setClearResultMsg(
        `Database cleared: ${res.ordersDeleted} orders, ${res.tokensDeleted} tokens, ${res.walletsDeleted} wallets, ${res.refundRequestsDeleted} refunds, ${res.trainingApplicationsDeleted} training apps, ${res.coursesDeleted} courses, ${res.remoteServicesDeleted} remote services, ${res.storeProductsDeleted} shop products, ${res.productLicensesDeleted} digital licenses, ${res.certificatesDeleted} certificates, ${res.couponsDeleted} coupons, ${res.techResourcesDeleted} tech resources deleted.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to clear selected data.'
      );
    } finally {
      setClearingDb(false);
    }
  };

  const handleSeedStarterTechResources = async () => {
    setActionError('');
    setSeeding(true);
    try {
      await seedStarterTechResourcesAdmin();
      setTechResources(await fetchAllTechResourcesAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to load starter drivers & tools.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleIssueCertificateFromTraining = (
    app: TrainingApplicationRecord
  ) => {
    setCertPrefillSeed((prev) => ({
      seq: prev.seq + 1,
      studentUid: app.applicantUid,
      studentName: app.applicantName,
      programTitle: '1-Month Practical Mobile Hardware & Schematic Repair Training',
      programType: 'live_training',
      batchOrRef: app.seatConfirmationId || app.preferredShift.toUpperCase(),
    }));
    navigateWithOptionalSearch('certificates');
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSettingsSavedMsg('');

    const trimmedPrice = priceBdtInput.trim();
    const rawPrice = trimmedPrice === '' ? 0 : Number(trimmedPrice);
    if (
      !Number.isFinite(rawPrice) ||
      rawPrice < 0 ||
      rawPrice > SCHEMA_LIMITS.priceBdt.max
    ) {
      setActionError(
        `Please enter a valid Book Selling Price between ৳0 and ৳${SCHEMA_LIMITS.priceBdt.max.toLocaleString()}.`
      );
      return;
    }

    const trimmedReg = regularPriceBdtInput.trim();
    const parsedRegular = trimmedReg === '' ? 0 : Number(trimmedReg);
    if (
      !Number.isFinite(parsedRegular) ||
      parsedRegular < SCHEMA_LIMITS.regularPriceBdt.min ||
      parsedRegular > SCHEMA_LIMITS.regularPriceBdt.max
    ) {
      setActionError(
        `Please enter a valid Book Regular Price between ৳${SCHEMA_LIMITS.regularPriceBdt.min} and ৳${SCHEMA_LIMITS.regularPriceBdt.max.toLocaleString()}.`
      );
      return;
    }

    const isZeroFree = rawPrice === 0;
    const savedPriceBdt = isZeroFree
      ? Math.max(SCHEMA_LIMITS.priceBdt.min, settings.priceBdt || 499)
      : Math.round(rawPrice);

    const payload: Omit<StoreSettings, 'updatedAt'> = {
      ...formSettings,
      isFree: isZeroFree ? true : Boolean(formSettings.isFree),
      priceBdt: savedPriceBdt,
      regularPriceBdt: Math.round(parsedRegular),
    };

    setSavingSettings(true);
    try {
      const saved = await saveStoreSettings(payload);
      onSettingsSaved(saved);
      setPriceBdtInput(isZeroFree ? '0' : String(saved.priceBdt));
      setRegularPriceBdtInput(String(saved.regularPriceBdt));
      setSettingsSavedMsg(
        saved.isFree
          ? 'Book 01 saved as FREE (৳0 — সবাই বিনামূল্যে পড়তে পারবে)!'
          : `Settings saved successfully! Live price: ৳${saved.priceBdt.toLocaleString()}.`
      );
      setTimeout(() => setSettingsSavedMsg(''), 4000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSoftwareSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSwSettingsSavedMsg('');

    const trimmedPrice = swPriceInput.trim();
    const rawPrice = trimmedPrice === '' ? 0 : Number(trimmedPrice);
    if (
      !Number.isFinite(rawPrice) ||
      rawPrice < 0 ||
      rawPrice > SCHEMA_LIMITS.priceBdt.max
    ) {
      setActionError(
        `Please enter a valid Software Book Selling Price between ৳0 and ৳${SCHEMA_LIMITS.priceBdt.max.toLocaleString()}.`
      );
      return;
    }

    const trimmedReg = swRegularPriceInput.trim();
    const parsedRegular = trimmedReg === '' ? 0 : Number(trimmedReg);
    if (
      !Number.isFinite(parsedRegular) ||
      parsedRegular < SCHEMA_LIMITS.regularPriceBdt.min ||
      parsedRegular > SCHEMA_LIMITS.regularPriceBdt.max
    ) {
      setActionError(
        `Please enter a valid Software Book Regular Price between ৳${SCHEMA_LIMITS.regularPriceBdt.min} and ৳${SCHEMA_LIMITS.regularPriceBdt.max.toLocaleString()}.`
      );
      return;
    }

    const isZeroFree = rawPrice === 0;
    const savedPriceBdt = isZeroFree
      ? Math.max(SCHEMA_LIMITS.priceBdt.min, softwareSettings.priceBdt || 499)
      : Math.round(rawPrice);

    const payload: Omit<StoreSettings, 'updatedAt'> = {
      bookTitle: swFormSettings.bookTitle,
      bookSubtitle: swFormSettings.bookSubtitle,
      priceBdt: savedPriceBdt,
      regularPriceBdt: Math.round(parsedRegular),
      bkashNumber: formSettings.bkashNumber,
      bkashMode: formSettings.bkashMode ?? 'send_money',
      nagadNumber: formSettings.nagadNumber,
      nagadMode: formSettings.nagadMode ?? 'send_money',
      rocketNumber: formSettings.rocketNumber,
      rocketMode: formSettings.rocketMode ?? 'send_money',
      bankDetails: formSettings.bankDetails,
      whatsappNumber: formSettings.whatsappNumber,
      paymentInstructions: formSettings.paymentInstructions,
      isAvailable: swFormSettings.isAvailable,
      isFree: isZeroFree ? true : Boolean(swFormSettings.isFree),
      coverImageUrl: swFormSettings.coverImageUrl,
    };

    setSavingSwSettings(true);
    try {
      const saved = await saveStoreSettings(payload, 'software_book');
      onSoftwareSettingsSaved(saved);
      setSwPriceInput(isZeroFree ? '0' : String(saved.priceBdt));
      setSwRegularPriceInput(String(saved.regularPriceBdt));
      setSwSettingsSavedMsg(
        saved.isFree
          ? 'Book 02 saved as FREE (৳0 — সবাই বিনামূল্যে পড়তে পারবে)!'
          : `Software Book settings saved! Live price: ৳${saved.priceBdt.toLocaleString()}.`
      );
      setTimeout(() => setSwSettingsSavedMsg(''), 4000);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to save Software Book settings.'
      );
    } finally {
      setSavingSwSettings(false);
    }
  };

  const handleSaveIphoneSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setIpSettingsSavedMsg('');

    const trimmedPrice = ipPriceInput.trim();
    const rawPrice = trimmedPrice === '' ? 0 : Number(trimmedPrice);
    const trimmedReg = ipRegularPriceInput.trim();
    const parsedRegular = trimmedReg === '' ? 0 : Number(trimmedReg);
    if (
      !Number.isFinite(rawPrice) ||
      rawPrice < 0 ||
      rawPrice > SCHEMA_LIMITS.priceBdt.max
    ) {
      setActionError(
        `Please enter a valid iPhone Book Selling Price between ৳0 and ৳${SCHEMA_LIMITS.priceBdt.max.toLocaleString()}.`
      );
      return;
    }
    if (
      !Number.isFinite(parsedRegular) ||
      parsedRegular < SCHEMA_LIMITS.regularPriceBdt.min ||
      parsedRegular > SCHEMA_LIMITS.regularPriceBdt.max
    ) {
      setActionError(
        `Please enter a valid iPhone Book Regular Price between ৳${SCHEMA_LIMITS.regularPriceBdt.min} and ৳${SCHEMA_LIMITS.regularPriceBdt.max.toLocaleString()}.`
      );
      return;
    }

    const isZeroFree = rawPrice === 0;
    const savedPriceBdt = isZeroFree
      ? Math.max(SCHEMA_LIMITS.priceBdt.min, iphoneSettings.priceBdt || 499)
      : Math.round(rawPrice);

    const payload: Omit<StoreSettings, 'updatedAt'> = {
      bookTitle: ipFormSettings.bookTitle,
      bookSubtitle: ipFormSettings.bookSubtitle,
      priceBdt: savedPriceBdt,
      regularPriceBdt: Math.round(parsedRegular),
      bkashNumber: formSettings.bkashNumber,
      bkashMode: formSettings.bkashMode ?? 'send_money',
      nagadNumber: formSettings.nagadNumber,
      nagadMode: formSettings.nagadMode ?? 'send_money',
      rocketNumber: formSettings.rocketNumber,
      rocketMode: formSettings.rocketMode ?? 'send_money',
      bankDetails: formSettings.bankDetails,
      whatsappNumber: formSettings.whatsappNumber,
      paymentInstructions: formSettings.paymentInstructions,
      isAvailable: ipFormSettings.isAvailable,
      isFree: isZeroFree ? true : Boolean(ipFormSettings.isFree),
      coverImageUrl: ipFormSettings.coverImageUrl,
    };

    setSavingIpSettings(true);
    try {
      const saved = await saveStoreSettings(payload, 'iphone_book');
      onIphoneSettingsSaved(saved);
      setIpPriceInput(isZeroFree ? '0' : String(saved.priceBdt));
      setIpRegularPriceInput(String(saved.regularPriceBdt));
      setIpSettingsSavedMsg(
        saved.isFree
          ? 'Book 03 saved as FREE (৳0 — সবাই বিনামূল্যে পড়তে পারবে)!'
          : `iPhone Book settings saved! Live price: ৳${saved.priceBdt.toLocaleString()}.`
      );
      setTimeout(() => setIpSettingsSavedMsg(''), 4000);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to save iPhone Book settings.'
      );
    } finally {
      setSavingIpSettings(false);
    }
  };

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSiteContentSavedMsg('');
    setSavingSiteContent(true);
    try {
      const [savedCms, savedMain] = await Promise.all([
        saveSiteContent(siteContentForm),
        saveStoreSettings(formSettings, 'main'),
      ]);
      onSettingsSaved(savedMain);
      onSiteContentSaved?.(savedCms);
      setSiteContentSavedMsg(
        'Website front-end content & contact number updated live!'
      );
      setTimeout(() => setSiteContentSavedMsg(''), 4000);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to save website front-end CMS content.'
      );
    } finally {
      setSavingSiteContent(false);
    }
  };

  // ==================== SUBJECT-SEPARATED NAVIGATION MODEL ====================
  const subjectGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: React.FC<{ className?: string }>;
      badge?: number;
      badgeTone?: 'urgent' | 'info' | 'stock';
    }>;
  }> = [
    {
      groupLabel: 'Overview & Merchant',
      items: [
        { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
        {
          id: 'visitors',
          label: 'Live Visitors',
          icon: Activity,
          badge: onlineVisitorsCount,
          badgeTone: 'stock',
        },
        { id: 'site_content', label: 'Front-End CMS & Contact', icon: LayoutTemplate },
        { id: 'payments', label: 'Payment Accounts', icon: CreditCard },
      ],
    },
    {
      groupLabel: 'Orders & Fulfillment',
      items: [
        {
          id: 'orders',
          label: 'Orders & Deposits',
          icon: ShieldCheck,
          badge: kpis.pendingCount,
          badgeTone: 'urgent',
        },
      ],
    },
    {
      groupLabel: 'E-Commerce & Licenses',
      items: [
        {
          id: 'licenses',
          label: 'Digital License Vault',
          icon: KeyRound,
          badge: kpis.availableLicensesCount,
          badgeTone: 'stock',
        },
        { id: 'shop', label: 'Shop & Software Catalog', icon: ShoppingBag },
      ],
    },
    {
      groupLabel: 'Books & Security',
      items: [
        { id: 'books', label: 'PDF Books & 1+1 Offer', icon: BookOpen },
        { id: 'book_editor', label: 'Books & Chapters Editor', icon: LayoutTemplate },
        { id: 'tokens', label: 'Access Tokens', icon: KeyRound },
        {
          id: 'devices',
          label: 'Device Requests',
          icon: MonitorSmartphone,
          badge: kpis.pendingDeviceChangeCount,
          badgeTone: 'urgent',
        },
      ],
    },
    {
      groupLabel: 'Courses, Remote & Training',
      items: [
        { id: 'courses', label: 'Video Courses & Quiz', icon: Video },
        { id: 'bundles', label: 'Combo Bundle Packs', icon: Layers },
        {
          id: 'remote',
          label: 'Remote Services',
          icon: Wrench,
          badge: kpis.inProgressRemoteCount,
          badgeTone: 'info',
        },
        {
          id: 'training',
          label: 'Live Shop Training',
          icon: GraduationCap,
          badge: kpis.pendingTrainingCount,
          badgeTone: 'urgent',
        },
      ],
    },
    {
      groupLabel: 'Growth, Notices & Certificates',
      items: [
        {
          id: 'coupons',
          label: 'Promo Coupons',
          icon: Tag,
          badge: coupons.filter((c) => c.isActive).length,
          badgeTone: 'stock',
        },
        {
          id: 'notices',
          label: 'Notice Board & Offers',
          icon: BellRing,
        },
        {
          id: 'reviews',
          label: 'Student Reviews',
          icon: Star,
        },
        {
          id: 'certificates',
          label: 'Certificates',
          icon: Award,
          badge: certificates.length,
          badgeTone: 'info',
        },
        {
          id: 'tools',
          label: 'Drivers & Tools Hub',
          icon: Wrench,
        },
        {
          id: 'parts_hub',
          label: 'Parts Hub (B2B Market)',
          icon: Store,
        },
      ],
    },
    {
      groupLabel: 'Wallets, Support & System',
      items: [
        { id: 'customers', label: 'Customer Profiles', icon: Users },
        { id: 'wallets', label: 'Customer Wallets', icon: Wallet },
        {
          id: 'refunds',
          label: 'Refund Requests',
          icon: RefreshCcw,
          badge: kpis.pendingRefundCount,
          badgeTone: 'urgent',
        },
        {
          id: 'chat',
          label: 'Live Support Chat',
          icon: MessageSquare,
          badge: kpis.unreadChatCount,
          badgeTone: 'urgent',
        },
        { id: 'settings', label: 'System Maintenance', icon: Settings },
      ],
    },
  ];

  const renderSidebarNav = () => (
    <nav aria-label="Admin Subject Sections" className="space-y-5">
      {subjectGroups.map((group) => (
        <div key={group.groupLabel}>
          <p className="px-3 text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400 font-bold mb-1.5">
            {group.groupLabel}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateWithOptionalSearch(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs sm:text-[13px] font-semibold rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B1F4D] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-200' : 'text-slate-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums leading-none shrink-0 ${
                        item.badgeTone === 'urgent'
                          ? 'bg-rose-600 text-white'
                          : item.badgeTone === 'stock'
                          ? active
                            ? 'bg-emerald-500 text-white'
                            : 'bg-emerald-100 text-emerald-800'
                          : 'bg-blue-700 text-white'
                      }`}
                    >
                      {item.badgeTone === 'urgent'
                        ? `+${item.badge}`
                        : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="pt-3 border-t border-slate-200">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-blue-50 hover:text-[#0B1F4D] border border-slate-200 rounded-md transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2.5">
            <RefreshCw className="w-4 h-4 text-[#0B1F4D]" />
            <span>Refresh / Reload Page</span>
          </span>
        </button>
      </div>
    </nav>
  );

  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Top Professional Command Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 mb-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-bold">
                Al Amin Hardware Academy · Admin Workspace
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
                Merchant, Digital License &amp; Student Control Center
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 border border-slate-300 rounded-md text-xs font-semibold text-slate-800 cursor-pointer shrink-0"
            >
              {mobileNavOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
              <span>Subjects</span>
            </button>
          </div>

          {/* Global Customer & Record Quick-Find */}
          <div className="relative w-full lg:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Global User Search: name, email, phone, TrxID, UID, key..."
              className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/25 focus:border-[#0B1F4D] text-slate-900"
            />
            {globalQuery && (
              <button
                type="button"
                onClick={() => setGlobalQuery('')}
                aria-label="Clear global search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {globalQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-slate-300 rounded-lg max-h-80 overflow-y-auto divide-y divide-slate-100 shadow-lg">
                {globalMatches.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 text-center">
                    No matching users, orders, licenses, tokens, or chats found.
                  </div>
                ) : (
                  globalMatches.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectGlobalMatch(m)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/70 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono uppercase font-bold text-blue-700">
                          {m.subject}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          Open &amp; Filter →
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                        {m.primary}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {m.secondary}
                      </p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Quick Subject Horizontal Strip */}
        <div className="lg:hidden flex gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100">
          {subjectGroups.flatMap((g) => g.items).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateWithOptionalSearch(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="font-mono text-[10px] font-bold bg-rose-600 text-white px-1 py-0.5 rounded leading-none tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Collapsible Grouped Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden bg-white border border-slate-200 rounded-lg p-4 mb-5">
          {renderSidebarNav()}
        </div>
      )}

      {/* Workspace Body: Left Subject Sidebar + Main Operational Area */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-slate-200 rounded-lg p-4 sticky top-20">
          {renderSidebarNav()}
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-5">
          {actionError && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-rose-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError('')}
                className="text-rose-700 hover:text-rose-950 font-semibold text-xs shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <OverviewWorkspaceView
              totalRevenue={kpis.totalRevenue}
              paidOrdersCount={kpis.paidCount}
              pendingOrdersCount={kpis.pendingCount}
              inProgressRemoteCount={kpis.inProgressRemoteCount}
              pendingTrainingCount={kpis.pendingTrainingCount}
              pendingRefundCount={kpis.pendingRefundCount}
              unreadChatCount={kpis.unreadChatCount}
              pendingDeviceChangeCount={kpis.pendingDeviceChangeCount}
              activeTokensCount={kpis.activeTokens}
              availableLicensesCount={kpis.availableLicensesCount}
              assignedLicensesCount={kpis.assignedLicensesCount}
              wallets={wallets}
              orders={orders}
              productLicenses={productLicenses}
              onNavigateTab={navigateWithOptionalSearch}
            />
          )}

          {tab === 'visitors' && (
            <LiveVisitorsView
              visitors={activeVisitors}
              currentSessionId={currentVisitorSessionId}
              cleaningStale={cleaningStaleVisitors}
              onCleanupStale={handleCleanupStaleVisitors}
              onOpenCustomerProfile={(searchText) =>
                navigateWithOptionalSearch('customers', searchText)
              }
              onOpenChatForUser={(uid) => {
                setSelectedChatUid(uid);
                setTab('chat');
                onTabChange?.('chat');
                setMobileNavOpen(false);
              }}
            />
          )}

          {tab === 'orders' && (
            <OrdersFulfillmentPanel
              orders={orders}
              productLicenses={productLicenses}
              settings={settings}
              pendingByCategory={kpis.pendingByCategory}
              pendingCount={kpis.pendingCount}
              inProgressRemoteCount={kpis.inProgressRemoteCount}
              orderFilter={orderFilter}
              onOrderFilterChange={setOrderFilter}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              searchTerm={searchTerm}
              onSearchTermChange={setSearchTerm}
              processingOrderId={processingOrderId}
              orderNotes={orderNotes}
              onOrderNoteChange={(orderId, val) =>
                setOrderNotes((prev) => ({ ...prev, [orderId]: val }))
              }
              copiedText={copiedText}
              onCopy={handleCopy}
              onApproveOrder={handleApproveOrder}
              onRemoteStatus={handleRemoteStatus}
              onProductOrderStatus={handleProductOrderStatus}
              onMarkServiceFailed={handleMarkServiceFailed}
              onRejectOrder={handleRejectOrder}
              onDeleteOrder={handleDeleteOrder}
              onPreviewReaderWithToken={onPreviewReaderWithToken}
              onOpenLicenseVault={() => navigateWithOptionalSearch('licenses')}
              onError={setActionError}
              storeProducts={storeProducts}
              productServerLinks={productServerLinks}
              autoFulfillEnabled={autoFulfillEnabled}
              onToggleAutoFulfill={handleToggleAutoFulfill}
              onProcessAllAutoFulfill={processAllAutoFulfillMatches}
              processingAutoFulfill={processingAutoFulfill}
            />
          )}

          {tab === 'licenses' && (
            <LicenseVaultPanel
              adminUid={user.uid}
              storeProducts={storeProducts}
              productLicenses={productLicenses}
              productServerLinks={productServerLinks}
              onSaveProductServerLink={handleSaveProductServerLinkFromVault}
              onOpenShopCatalog={() => navigateWithOptionalSearch('shop')}
              copiedText={copiedText}
              onCopy={handleCopy}
              onError={setActionError}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'shop' && (
            <ShopProductsView
              storeProducts={storeProducts}
              productLicenses={productLicenses}
              productServerLinks={productServerLinks}
              seeding={seeding}
              onSeedStarterProducts={handleSeedStarterStoreProducts}
              editingProductId={editingProductId}
              productCategory={productCategory}
              onChangeProductCategory={setProductCategory}
              productBrand={productBrand}
              onChangeProductBrand={setProductBrand}
              productDeliveryType={productDeliveryType}
              onChangeProductDeliveryType={setProductDeliveryType}
              productTitle={productTitle}
              onChangeProductTitle={setProductTitle}
              productStockStatus={productStockStatus}
              onChangeProductStockStatus={setProductStockStatus}
              productSoftwareVersion={productSoftwareVersion}
              onChangeProductSoftwareVersion={setProductSoftwareVersion}
              productServerDownloadUrl={productServerDownloadUrl}
              onChangeProductServerDownloadUrl={(v) => {
                setProductServerDownloadUrl(v);
                if (productFormError) setProductFormError('');
              }}
              productDownloadNote={productDownloadNote}
              onChangeProductDownloadNote={setProductDownloadNote}
              productSubtitle={productSubtitle}
              onChangeProductSubtitle={setProductSubtitle}
              productPrice={productPrice}
              onChangeProductPrice={setProductPrice}
              productRegularPrice={productRegularPrice}
              onChangeProductRegularPrice={setProductRegularPrice}
              productPublished={productPublished}
              onChangeProductPublished={setProductPublished}
              productAutoDeliver={productAutoDeliver}
              onChangeProductAutoDeliver={setProductAutoDeliver}
              productImageUrl={productImageUrl}
              onChangeProductImageUrl={setProductImageUrl}
              uploadingProductImage={uploadingProductImage}
              onProductImageUpload={handleProductImageUpload}
              savingProduct={savingProduct}
              productSavedMsg={productSavedMsg}
              productFormError={productFormError}
              onSaveStoreProduct={handleSaveStoreProduct}
              onResetProductForm={() => {
                resetProductForm();
                setProductFormError('');
                setProductSavedMsg('');
              }}
              onEditStoreProduct={handleEditStoreProduct}
              onDeleteStoreProduct={handleDeleteStoreProduct}
              onOpenLicenseVault={() => navigateWithOptionalSearch('licenses')}
            />
          )}

          {tab === 'books' && (
            <BooksSettingsView
              settings={settings}
              softwareSettings={softwareSettings}
              formSettings={formSettings}
              onChangeFormSettings={setFormSettings}
              priceBdtInput={priceBdtInput}
              onChangePriceBdtInput={setPriceBdtInput}
              regularPriceBdtInput={regularPriceBdtInput}
              onChangeRegularPriceBdtInput={setRegularPriceBdtInput}
              savingSettings={savingSettings}
              settingsSavedMsg={settingsSavedMsg}
              onSaveMainBook={handleSaveSettings}
              swFormSettings={swFormSettings}
              onChangeSwFormSettings={setSwFormSettings}
              swPriceInput={swPriceInput}
              onChangeSwPriceInput={setSwPriceInput}
              swRegularPriceInput={swRegularPriceInput}
              onChangeSwRegularPriceInput={setSwRegularPriceInput}
              savingSwSettings={savingSwSettings}
              swSettingsSavedMsg={swSettingsSavedMsg}
              onSaveSoftwareBook={handleSaveSoftwareSettings}
              iphoneSettings={iphoneSettings}
              ipFormSettings={ipFormSettings}
              onChangeIpFormSettings={setIpFormSettings}
              ipPriceInput={ipPriceInput}
              onChangeIpPriceInput={setIpPriceInput}
              ipRegularPriceInput={ipRegularPriceInput}
              onChangeIpRegularPriceInput={setIpRegularPriceInput}
              savingIpSettings={savingIpSettings}
              ipSettingsSavedMsg={ipSettingsSavedMsg}
              onSaveIphoneBook={handleSaveIphoneSettings}
            />
          )}

          {tab === 'book_editor' && (
            <BookChapterEditorPanel onError={setActionError} />
          )}

          {tab === 'payments' && (
            <PaymentSettingsView
              formSettings={formSettings}
              onChangeFormSettings={setFormSettings}
              savingSettings={savingSettings}
              settingsSavedMsg={settingsSavedMsg}
              onSave={handleSaveSettings}
            />
          )}

          {tab === 'site_content' && (
            <SiteContentManagerView
              siteContentForm={siteContentForm}
              onChangeSiteContentForm={setSiteContentForm}
              formSettings={formSettings}
              onChangeFormSettings={setFormSettings}
              savingSiteContent={savingSiteContent}
              siteContentSavedMsg={siteContentSavedMsg}
              onSaveSiteContent={handleSaveSiteContent}
              onResetDefaults={() => {
                setSiteContentForm(buildDefaultSiteContentCopy());
                setSiteContentSavedMsg(
                  'Defaults loaded in editor — click Save Front-End CMS & Contact to publish.'
                );
              }}
              onError={setActionError}
              onOpenBooksSettings={() => navigateWithOptionalSearch('books')}
              inspirationConfig={inspirationConfig}
              onInspirationSaved={onInspirationSaved}
            />
          )}

          {tab === 'tokens' && (
            <TokensView
              tokens={tokens}
              courses={courses}
              mintLabel={mintLabel}
              onChangeMintLabel={setMintLabel}
              mintScope={mintScope}
              onChangeMintScope={setMintScope}
              mintBookIds={mintBookIds}
              onChangeMintBookIds={setMintBookIds}
              mintCourseId={mintCourseId}
              onChangeMintCourseId={setMintCourseId}
              mintMaxViews={mintMaxViews}
              onChangeMintMaxViews={setMintMaxViews}
              minting={minting}
              mintedCode={mintedCode}
              onMintManual={handleMintManual}
              tokenActionCode={tokenActionCode}
              copiedText={copiedText}
              onCopy={handleCopy}
              onDetachDevice={handleDetachTokenDevice}
              onUpdateTokenBooks={handleUpdateTokenBooks}
              onToggleTokenStatus={handleToggleToken}
              onDeleteToken={handleDeleteToken}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'devices' && (
            <DeviceRequestsView
              deviceChangeRequests={deviceChangeRequests}
              deviceReqNotes={deviceReqNotes}
              onChangeDeviceReqNote={(id, val) =>
                setDeviceReqNotes((prev) => ({ ...prev, [id]: val }))
              }
              processingDeviceReqId={processingDeviceReqId}
              onApproveDeviceChange={handleApproveDeviceChange}
              onRejectDeviceChange={handleRejectDeviceChange}
              onDeleteDeviceChange={handleDeleteDeviceChange}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'courses' && (
            <>
              <VideoAdBreakSettingsCard
                settings={settings}
                onSettingsSaved={onSettingsSaved}
              />
              <VideoCoursesView
                courses={courses}
              seeding={seeding}
              onSeedStarterCourses={handleSeedStarterCourses}
              editingCourseId={editingCourseId}
              courseTitle={courseTitle}
              onChangeCourseTitle={setCourseTitle}
              courseCategory={courseCategory}
              onChangeCourseCategory={setCourseCategory}
              courseSubtitle={courseSubtitle}
              onChangeCourseSubtitle={setCourseSubtitle}
              coursePrice={coursePrice}
              onChangeCoursePrice={setCoursePrice}
              courseRegularPrice={courseRegularPrice}
              onChangeCourseRegularPrice={setCourseRegularPrice}
              courseDuration={courseDuration}
              onChangeCourseDuration={setCourseDuration}
              coursePreviewUrl={coursePreviewUrl}
              onChangeCoursePreviewUrl={setCoursePreviewUrl}
              courseSummariesText={courseSummariesText}
              onChangeCourseSummariesText={setCourseSummariesText}
              coursePublished={coursePublished}
              onChangeCoursePublished={setCoursePublished}
              savingCourse={savingCourse}
              onSaveCourse={handleSaveCourse}
              onResetCourseForm={resetCourseForm}
              onEditCourse={handleEditCourse}
              onDeleteCourse={handleDeleteCourse}
              selectedCourseForLessons={selectedCourseForLessons}
              onCloseCourseLessons={() => setSelectedCourseForLessons(null)}
              onOpenCourseLessons={handleOpenCourseLessons}
              courseLessons={courseLessons}
              loadingLessons={loadingLessons}
              playlistMode={playlistMode}
              onChangePlaylistMode={setPlaylistMode}
              lessonOrder={lessonOrder}
              onChangeLessonOrder={setLessonOrder}
              lessonTitle={lessonTitle}
              onChangeLessonTitle={setLessonTitle}
              lessonDuration={lessonDuration}
              onChangeLessonDuration={setLessonDuration}
              lessonVideoUrl={lessonVideoUrl}
              onChangeLessonVideoUrl={setLessonVideoUrl}
              lessonFreePreview={lessonFreePreview}
              onChangeLessonFreePreview={setLessonFreePreview}
              bulkPlaylistLines={bulkPlaylistLines}
              onChangeBulkPlaylistLines={setBulkPlaylistLines}
              savingLesson={savingLesson}
              onSaveLesson={handleSaveLesson}
              onBulkImportPlaylist={handleBulkImportPlaylist}
              onDeleteLesson={handleDeleteLesson}
              onError={setActionError}
            />
            </>
          )}

          {tab === 'bundles' && (
            <ComboBundlesManagerView
              courses={courses}
              onError={setActionError}
            />
          )}

          {tab === 'remote' && (
            <RemoteServicesView
              remoteServices={remoteServices}
              seeding={seeding}
              onSeedStarterServices={handleSeedStarterServices}
              editingServiceId={editingServiceId}
              servicePlatform={servicePlatform}
              onChangeServicePlatform={setServicePlatform}
              serviceTitle={serviceTitle}
              onChangeServiceTitle={setServiceTitle}
              serviceDesc={serviceDesc}
              onChangeServiceDesc={setServiceDesc}
              serviceModels={serviceModels}
              onChangeServiceModels={setServiceModels}
              servicePrice={servicePrice}
              onChangeServicePrice={setServicePrice}
              serviceTime={serviceTime}
              onChangeServiceTime={setServiceTime}
              serviceImageUrl={serviceImageUrl}
              onChangeServiceImageUrl={setServiceImageUrl}
              uploadingServiceImage={uploadingServiceImage}
              onRemoteImageUpload={handleRemoteImageUpload}
              serviceAvailable={serviceAvailable}
              onChangeServiceAvailable={setServiceAvailable}
              savingService={savingService}
              onSaveRemoteService={handleSaveRemoteService}
              onResetServiceForm={resetServiceForm}
              onEditRemoteService={handleEditRemoteService}
              onDeleteRemoteService={handleDeleteRemoteService}
              cleaningLegacyRemote={cleaningLegacyRemote}
              onCleanupLegacyRemotePrices={() =>
                void handleCleanupLegacyRemotePrices()
              }
            />
          )}

          {tab === 'training' && (
            <TrainingAdmissionsView
              trainingApps={trainingApps}
              trainingFilter={trainingFilter}
              onChangeTrainingFilter={setTrainingFilter}
              trainingNotes={trainingNotes}
              onChangeTrainingNote={(id, val) =>
                setTrainingNotes((prev) => ({ ...prev, [id]: val }))
              }
              processingTrainingId={processingTrainingId}
              lastIssuedSeatBanner={lastIssuedSeatBanner}
              copiedText={copiedText}
              onCopy={handleCopy}
              onUpdateTrainingStatus={handleUpdateTrainingStatus}
              onRejectAndRefundTraining={handleRejectAndRefundTraining}
              onDeleteTrainingApp={handleDeleteTrainingApp}
              onUpdateTrainingFee={handleUpdateTrainingFee}
              onAddTrainingInstallment={handleAddTrainingInstallment}
              onRemoveTrainingInstallment={handleRemoveTrainingInstallment}
              onIssueCertificate={handleIssueCertificateFromTraining}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'coupons' && (
            <CouponsManagerView
              adminUid={user.uid}
              coupons={coupons}
              copiedText={copiedText}
              onCopy={handleCopy}
              onError={setActionError}
            />
          )}

          {tab === 'notices' && (
            <NoticesManagerView
              onError={setActionError}
              onNoticesChanged={onNoticesChanged}
              remindersConfig={remindersConfig}
              onRemindersSaved={onRemindersSaved}
            />
          )}

          {tab === 'reviews' && (
            <ReviewsModerationView onError={setActionError} />
          )}

          {tab === 'certificates' && (
            <CertificatesManagerView
              adminUid={user.uid}
              certificates={certificates}
              prefillSeed={certPrefillSeed}
              copiedText={copiedText}
              onCopy={handleCopy}
              onError={setActionError}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'tools' && (
            <TechResourcesManagerView
              resources={techResources}
              seeding={seeding}
              onSeedStarter={() => void handleSeedStarterTechResources()}
              onRefresh={() =>
                void fetchAllTechResourcesAdmin()
                  .then(setTechResources)
                  .catch((err) =>
                    setActionError(
                      err instanceof Error
                        ? err.message
                        : 'Failed to refresh drivers and tools.'
                    )
                  )
              }
              onError={setActionError}
            />
          )}

          {tab === 'parts_hub' && (
            <PartsHubAdminPanel
              adminUid={user.uid}
              adminName={user.displayName || user.email || 'Admin'}
              onError={setActionError}
            />
          )}

          {tab === 'customers' && (
            <CustomerProfilesView
              profiles={userProfiles}
              wallets={wallets}
              orders={orders}
              whatsappNumber={settings.whatsappNumber}
              searchSeed={searchSeed}
              onOpenWalletForUser={(customerId) =>
                navigateWithOptionalSearch('wallets', customerId)
              }
              onOpenOrdersForUser={(searchText) =>
                navigateWithOptionalSearch('orders', searchText)
              }
              onOpenChatForUser={(uid) => {
                setSelectedChatUid(uid);
                setTab('chat');
                onTabChange?.('chat');
                setMobileNavOpen(false);
              }}
            />
          )}

          {tab === 'wallets' && (
            <WalletsView
              wallets={wallets}
              walletDraftAmounts={walletDraftAmounts}
              onChangeWalletDraftAmount={(uid, val) =>
                setWalletDraftAmounts((prev) => ({ ...prev, [uid]: val }))
              }
              updatingWalletUid={updatingWalletUid}
              onAdjustWallet={handleAdjustWallet}
              onDeleteWallet={handleDeleteWallet}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'refunds' && (
            <RefundApplicationsView
              refundRequests={refundRequests}
              refundNotes={refundNotes}
              onChangeRefundNote={(orderId, val) =>
                setRefundNotes((prev) => ({ ...prev, [orderId]: val }))
              }
              processingRefundId={processingRefundId}
              onResolveRefund={handleResolveRefund}
              onDeleteRefund={handleDeleteRefund}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'chat' && (
            <LiveSupportChatView
              chatThreads={chatThreads}
              selectedChatThread={selectedChatThread}
              onSelectChatUid={setSelectedChatUid}
              chatMessages={chatMessages}
              chatReplyDraft={chatReplyDraft}
              onChangeChatReplyDraft={setChatReplyDraft}
              sendingChatReply={sendingChatReply}
              onSendAdminChatReply={handleSendAdminChatReply}
              onSendQuickGreeting={sendAdminChatText}
              autoGreetingTemplate={autoGreetingTemplate}
              onChangeAutoGreetingTemplate={setAutoGreetingTemplate}
              editingAutoGreeting={editingAutoGreeting}
              onToggleEditAutoGreeting={setEditingAutoGreeting}
              onSaveAutoGreetingTemplate={handleSaveAutoGreetingTemplate}
              formatGreetingForStudent={formatGreetingForStudent}
              onDeleteChatThread={handleDeleteChatThread}
              searchSeed={searchSeed}
            />
          )}

          {tab === 'settings' && (
            <SystemMaintenanceView
              clearChoices={clearChoices}
              onChangeClearChoices={setClearChoices}
              clearConfirmText={clearConfirmText}
              onChangeClearConfirmText={setClearConfirmText}
              clearingDb={clearingDb}
              clearResultMsg={clearResultMsg}
              onClearDatabase={handleClearDatabase}
              onOpenBooksSettings={() => navigateWithOptionalSearch('books')}
              onOpenPaymentSettings={() =>
                navigateWithOptionalSearch('payments')
              }
            />
          )}
        </div>
      </div>
    </section>
  );
};
