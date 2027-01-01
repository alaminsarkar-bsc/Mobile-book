import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onIdTokenChanged, type User } from 'firebase/auth';
import {
  ArrowRight,
  Award,
  BellRing,
  BookOpen,
  GraduationCap,
  KeyRound,
  Megaphone,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Video,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import academyLabBanner from './assets/images/academy_lab_banner_1797321827603.jpg';
import brandLogoImg from './assets/images/alamin_brand_logo.png';
import founderPortrait from './assets/images/founder_portrait_1797321826474.jpg';
import hardwareToolsImg from './assets/images/microscope_tools_kit_1797321828893.jpg';
import softwarePackImg from './assets/images/software_activations_pack_1797321827118.jpg';
import { AccountPanel, type AccountTab } from './components/AccountPanel';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { AppLoadingScreen } from './components/AppLoadingScreen';
import { AppUpdateBanner } from './components/AppUpdateBanner';
import { AuthModal, type AuthModalTab } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CertificatePortalView } from './components/CertificatePortalView';
import { ChapterSyllabus } from './components/ChapterSyllabus';
import { CheckoutModal } from './components/CheckoutModal';
import { ComboBundlesSection } from './components/ComboBundlesSection';
import { ContactChannelModal } from './components/ContactChannelModal';
import { EcommerceShopView, toCartItem } from './components/EcommerceShopView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InspirationModal } from './components/InspirationModal';
import { LegalComplianceNotice } from './components/LegalComplianceNotice';
import { LiveTrainingView } from './components/LiveTrainingView';
import { Navbar, type AppView } from './components/Navbar';
import { ReminderToast, type ActiveReminderToast } from './components/ReminderToast';
import {
  formatOfferCountdown,
  isNoticeExpired,
  NoticeBoardModal,
  stripInlineMarkdown,
} from './components/NoticeBoardModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PdfReader } from './components/PdfReader';
import { PolicyPages } from './components/PolicyPages';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RemoteDeskView } from './components/RemoteDeskView';
import { RemoteServiceView } from './components/RemoteServiceView';
import { ReviewsSection } from './components/ReviewsSection';
import { StorefrontHero } from './components/StorefrontHero';
import { SupportChatWidget } from './components/SupportChatWidget';
import { EmbeddedHishabDeskView } from './components/EmbeddedHishabDeskView';
import { PartsHubView } from './components/parts/PartsHubView';
import { TechResourcesView } from './components/TechResourcesView';
import { VideoCoursesView } from './components/VideoCoursesView';
import {
  auth,
  completeGmailSignInLink,
  completeGoogleRedirectSignIn,
  completeNativeApkGoogleAuth,
  getFriendlyAuthError,
  isIncomingEmailSignInLink,
  refreshCurrentUser,
  resendVerificationEmail,
  signOutUser,
} from './firebase';
import {
  fetchPublishedNotices,
  fetchPublishedTechResources,
  getOrCreateVisitorSessionId,
  reportActiveVisitorHeartbeat,
  saveReferrerUid,
  subscribeToAdminDeviceChangeRequests,
  subscribeToAdminOrders,
  subscribeToAdminRefundRequests,
  subscribeToAdminSupportThreads,
  subscribeToAdminTrainingApplications,
  subscribeToMyCertificates,
  subscribeToMyDeviceChangeRequests,
  subscribeToMyOrders,
  subscribeToMyRefundRequests,
  subscribeToMyTrainingApplications,
  subscribeToMyWallet,
  subscribeToSiteContent,
  subscribeToSiteInspiration,
  subscribeToSiteReminders,
  subscribeToStoreSettings,
} from './services/storeService';
import {
  findDueReminderSlot,
  fireNativeNotification,
  getLocalDateKey,
  getNotificationPermissionSafe,
  getUserRemindersEnabled,
  markReminderFiredToday,
  renderReminderTemplate,
  requestNotificationPermissionSafe,
  resolvePurchasedBook,
  setUserRemindersEnabled,
} from './utils/reminderEngine';
import {
  detectDeviceName,
  detectDeviceType,
} from './utils/deviceIdentity';
import {
  ADMIN_EMAIL,
  BOOK_ITEM_ID,
  DEFAULT_IPHONE_BOOK_SETTINGS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_SITE_INSPIRATION,
  DEFAULT_SITE_REMINDERS,
  DEFAULT_SOFTWARE_BOOK_SETTINGS,
  DEFAULT_STORE_SETTINGS,
  formatSupportContact,
  IPHONE_BOOK_ITEM_ID,
  SOFTWARE_BOOK_ITEM_ID,
  type BookId,
  type CartItem,
  type CertificateRecord,
  type CheckoutItem,
  type DeviceChangeRequestRecord,
  type NoticeRecord,
  type OrderRecord,
  type RefundRequestRecord,
  type ReminderTargetView,
  type SiteContent,
  type SiteInspirationConfig,
  type SiteRemindersConfig,
  type StoreProductRecord,
  type StoreSettings,
  type SupportThreadRecord,
  type TechResourceRecord,
  type TrainingApplicationRecord,
  type WalletRecord,
} from './types/bookStore';

import { useLanguage } from './i18n/LanguageContext';

const CART_STORAGE_KEY = 'alamin_shop_cart_v1';

const VIEW_LABELS: Record<AppView, string> = {
  storefront: 'Home / Books',
  shop: 'Shop & Software',
  training: 'Live Training',
  courses: 'Video Courses',
  remote: 'Remote Services',
  desk: 'Remote Desk',
  tools: 'Drivers & Tools',
  parts: 'Parts Hub (64 Districts)',
  certificates: 'Certificates',
  account: 'My Account',
  terms: 'Terms & Conditions',
  refund: 'Refund Request',
  reader: 'PDF Book Reader',
  admin: 'Admin Dashboard',
  hishabdesk: 'HishabDesk ERP',
};

function isEditableOrAllowedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], .allow-select'
    )
  );
}

function AppShell() {
  const { t } = useLanguage();
  const [authReady, setAuthReady] = useState(false);

  // Global anti-copy / anti-cut / non-selectable protection outside form inputs & opt-in elements
  useEffect(() => {
    const preventIfProtected = (e: Event) => {
      if (!isEditableOrAllowedTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      // Always allow normal copy/cut/paste/select-all inside inputs & textareas (e.g., TrxID paste)
      if (isEditableOrAllowedTarget(e.target)) {
        if (key === 's' || key === 'p' || key === 'u') {
          e.preventDefault();
        }
        return;
      }
      if (
        key === 'c' ||
        key === 'x' ||
        key === 'a' ||
        key === 's' ||
        key === 'u' ||
        key === 'p'
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', preventIfProtected);
    document.addEventListener('copy', preventIfProtected);
    document.addEventListener('cut', preventIfProtected);
    document.addEventListener('selectstart', preventIfProtected);
    document.addEventListener('dragstart', preventIfProtected);
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('contextmenu', preventIfProtected);
      document.removeEventListener('copy', preventIfProtected);
      document.removeEventListener('cut', preventIfProtected);
      document.removeEventListener('selectstart', preventIfProtected);
      document.removeEventListener('dragstart', preventIfProtected);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);
  const [user, setUser] = useState<User | null>(null);
  const [authRevision, setAuthRevision] = useState(0);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [softwareSettings, setSoftwareSettings] = useState<StoreSettings>(
    DEFAULT_SOFTWARE_BOOK_SETTINGS
  );
  const [iphoneSettings, setIphoneSettings] = useState<StoreSettings>(
    DEFAULT_IPHONE_BOOK_SETTINGS
  );
  const [siteContent, setSiteContent] = useState<SiteContent>(
    DEFAULT_SITE_CONTENT
  );
  const [inspirationConfig, setInspirationConfig] = useState<
    Omit<SiteInspirationConfig, 'updatedAt'>
  >(DEFAULT_SITE_INSPIRATION);
  const [inspirationLoaded, setInspirationLoaded] = useState(false);
  const [inspirationModalOpen, setInspirationModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const skipGuestInspirationAfterLogoutRef = useRef(false);
  const dismissInspirationRef = useRef<() => void>(() => {});
  const [remindersConfig, setRemindersConfig] = useState<
    Omit<SiteRemindersConfig, 'updatedAt'>
  >(DEFAULT_SITE_REMINDERS);
  const [remindersLoaded, setRemindersLoaded] = useState(false);
  const [userRemindersOn, setUserRemindersOn] = useState<boolean>(() =>
    getUserRemindersEnabled()
  );
  const [notifPerm, setNotifPerm] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermissionSafe());
  const [activeReminderToast, setActiveReminderToast] =
    useState<ActiveReminderToast | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<BookId>(BOOK_ITEM_ID);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [myRefundRequests, setMyRefundRequests] = useState<
    RefundRequestRecord[]
  >([]);
  const [myTrainingApps, setMyTrainingApps] = useState<
    TrainingApplicationRecord[]
  >([]);
  const [myDeviceChangeRequests, setMyDeviceChangeRequests] = useState<
    DeviceChangeRequestRecord[]
  >([]);
  const [myCertificates, setMyCertificates] = useState<CertificateRecord[]>([]);
  const [techResources, setTechResources] = useState<TechResourceRecord[]>([]);
  const [publishedNotices, setPublishedNotices] = useState<NoticeRecord[]>([]);
  const [noticeBoardOpen, setNoticeBoardOpen] = useState(false);
  const [liveNowMs, setLiveNowMs] = useState(() => Date.now());
  const [wallet, setWallet] = useState<WalletRecord | null>(null);

  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [accountTab, setAccountTab] = useState<AccountTab>('overview');
  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [initialCertId, setInitialCertId] = useState<string>('');
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [selectedRefundOrderId, setSelectedRefundOrderId] =
    useState<string>('');
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [readerToken, setReaderToken] = useState('');
  const [readerSampleMode, setReaderSampleMode] = useState(false);
  const [readerInitialPage, setReaderInitialPage] = useState(1);
  const [readerBookId, setReaderBookId] = useState<BookId>(BOOK_ITEM_ID);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalTab>('google');
  const [pendingEmailLinkCompletion, setPendingEmailLinkCompletion] =
    useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [initialUrlParsed, setInitialUrlParsed] = useState(false);
  const [initialSection, setInitialSection] = useState<
    'reviews' | 'bundles' | 'syllabus' | ''
  >('');
  const [initialBundleId, setInitialBundleId] = useState('');
  const [initialProductId, setInitialProductId] = useState('');
  const [initialServiceId, setInitialServiceId] = useState('');
  const [initialDeskId, setInitialDeskId] = useState('');
  const [initialListingId, setInitialListingId] = useState('');
  const [initialShopUid, setInitialShopUid] = useState('');
  const [exitToastVisible, setExitToastVisible] = useState(false);

  const historyInitializedRef = useRef(false);
  const historyDepthRef = useRef(0);
  const isPoppingPageRef = useRef(false);
  const lastSyncedKeyRef = useRef('');
  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const syncedOverlayCountRef = useRef(0);
  const ignoringOverlayBackRef = useRef(false);
  const exitArmedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const isAdminRef = useRef(false);
  const activeViewRef = useRef<AppView>('storefront');
  const latestNavRef = useRef<{
    view: AppView;
    accountTab: AccountTab;
    adminTab: AdminTab;
    selectedCourseId: string;
    readerBookId: BookId;
    readerSampleMode: boolean;
    readerToken: string;
    readerInitialPage: number;
    selectedRefundOrderId: string;
    initialCertId: string;
  }>({
    view: 'storefront',
    accountTab: 'overview',
    adminTab: 'orders',
    selectedCourseId: '',
    readerBookId: BOOK_ITEM_ID,
    readerSampleMode: false,
    readerToken: '',
    readerInitialPage: 1,
    selectedRefundOrderId: '',
    initialCertId: '',
  });
  const overlayStateRef = useRef({
    auth: false,
    checkout: false,
    notice: false,
    inspiration: false,
    contact: false,
    cart: false,
    chat: false,
    drawer: false,
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const cartTotalUnits = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const handleAddToCart = (product: StoreProductRecord) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: Math.min(50, item.quantity + 1) }
            : item
        );
      }
      return [...prev, toCartItem(product)];
    });
  };

  const handleUpdateCartQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(50, nextQty) }
          : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  // Live Admin action feeds (only active when signed in as verified Admin)
  const [adminOrders, setAdminOrders] = useState<OrderRecord[]>([]);
  const [adminRefundRequests, setAdminRefundRequests] = useState<
    RefundRequestRecord[]
  >([]);
  const [adminTrainingApps, setAdminTrainingApps] = useState<
    TrainingApplicationRecord[]
  >([]);
  const [adminChatThreads, setAdminChatThreads] = useState<
    SupportThreadRecord[]
  >([]);
  const [adminDeviceChangeRequests, setAdminDeviceChangeRequests] = useState<
    DeviceChangeRequestRecord[]
  >([]);
  const prevAdminTotalRef = useRef<number | null>(null);
  const adminAlertsReadyRef = useRef(false);
  const adminSeenRef = useRef({
    orders: new Set<string>(),
    training: new Set<string>(),
    refunds: new Set<string>(),
    devices: new Set<string>(),
    chats: new Set<string>(),
  });
  const [adminAlertsEnabled, setAdminAlertsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alamin_admin_alerts_enabled') !== '0';
    } catch {
      return true;
    }
  });
  const [adminAlertToast, setAdminAlertToast] = useState<{
    id: string;
    title: string;
    body: string;
    tab: AdminTab;
  } | null>(null);
  const visitorSessionIdRef = useRef<string>('');
  const lastVisitorUidRef = useRef<string>('');

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const getBookCheckoutItem = (bookId: BookId = selectedBookId): CheckoutItem => {
    if (bookId === IPHONE_BOOK_ITEM_ID) {
      return {
        category: 'book',
        itemId: IPHONE_BOOK_ITEM_ID,
        title:
          iphoneSettings.bookTitle ||
          DEFAULT_IPHONE_BOOK_SETTINGS.bookTitle,
        priceBdt: iphoneSettings.priceBdt,
      };
    }
    if (bookId === SOFTWARE_BOOK_ITEM_ID) {
      return {
        category: 'book',
        itemId: SOFTWARE_BOOK_ITEM_ID,
        title:
          softwareSettings.bookTitle ||
          DEFAULT_SOFTWARE_BOOK_SETTINGS.bookTitle,
        priceBdt: softwareSettings.priceBdt,
      };
    }
    return {
      category: 'book',
      itemId: BOOK_ITEM_ID,
      title: settings.bookTitle || 'Android Mobile Hardware & Schematic Repair',
      priceBdt: settings.priceBdt,
    };
  };

  // Check ?token=, ?refundOrder=, ?cert=, ?view=, and ?ref= query parameters on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRef = params.get('ref')?.trim();
    if (urlRef) {
      saveReferrerUid(urlRef);
    }
    const urlToken = params.get('token')?.trim();
    const urlRefundOrder = params.get('refundOrder')?.trim();
    const urlCert = params.get('cert')?.trim();
    const urlView = params.get('view')?.trim().toLowerCase();
    const urlCourse = params.get('course')?.trim();
    const urlBook = params.get('book')?.trim();
    const urlRead = params.get('read')?.trim();
    const urlPage = parseInt(params.get('page')?.trim() || '1', 10);
    const resolvedBookId: BookId | null =
      urlBook === BOOK_ITEM_ID ||
      urlBook === SOFTWARE_BOOK_ITEM_ID ||
      urlBook === IPHONE_BOOK_ITEM_ID
        ? urlBook
        : null;

    const urlTab = params.get('tab')?.trim().toLowerCase();
    const urlChat = params.get('chat')?.trim();
    const urlSection = params.get('section')?.trim().toLowerCase();
    const urlBundle = params.get('bundle')?.trim();
    const urlProduct = params.get('product')?.trim();
    const urlService = params.get('service')?.trim();
    const urlDesk = params.get('desk')?.trim();
    const urlListing = params.get('listing')?.trim();
    const urlShop = params.get('shop')?.trim();
    const isValidAccountTab = (t: string | undefined): t is AccountTab =>
      t === 'overview' ||
      t === 'wallet' ||
      t === 'orders' ||
      t === 'certificates' ||
      t === 'profile';

    if (
      urlSection === 'reviews' ||
      urlSection === 'bundles' ||
      urlSection === 'syllabus'
    ) {
      setInitialSection(urlSection);
    }
    if (urlBundle) {
      setInitialBundleId(urlBundle);
    }
    if (urlProduct) {
      setInitialProductId(urlProduct);
    }
    if (urlService) {
      setInitialServiceId(urlService);
    }
    if (urlDesk) {
      setInitialDeskId(urlDesk.replace(/\D/g, '').slice(0, 9));
    }
    if (urlListing) {
      setInitialListingId(urlListing);
    }
    if (urlShop) {
      setInitialShopUid(urlShop);
    }

    if (urlChat === '1') {
      setIsChatOpen(true);
    }

    if (urlView === 'contact') {
      setContactModalOpen(true);
    } else if (urlToken) {
      if (resolvedBookId) {
        setSelectedBookId(resolvedBookId);
        setReaderBookId(resolvedBookId);
      }
      setReaderToken(urlToken);
      setReaderSampleMode(false);
      setActiveView('reader');
    } else if (resolvedBookId) {
      setSelectedBookId(resolvedBookId);
      if (urlRead === '1') {
        setReaderBookId(resolvedBookId);
        setReaderToken('');
        setReaderSampleMode(true);
        setReaderInitialPage(Number.isFinite(urlPage) && urlPage >= 1 ? urlPage : 1);
        setActiveView('reader');
      } else {
        setActiveView('storefront');
      }
    } else if (urlRefundOrder) {
      setSelectedRefundOrderId(urlRefundOrder);
      setActiveView('refund');
    } else if (urlCert) {
      setInitialCertId(urlCert.toUpperCase());
      setActiveView('certificates');
    } else if (urlView === 'orders') {
      setAccountTab('orders');
      setActiveView('account');
    } else if (urlView === 'hishabdesk' || urlView === 'ab-combo') {
      setActiveView('hishabdesk');
    } else if (
      urlView === 'shop' ||
      urlView === 'training' ||
      urlView === 'courses' ||
      urlView === 'remote' ||
      urlView === 'desk' ||
      urlView === 'tools' ||
      urlView === 'parts' ||
      urlView === 'certificates' ||
      urlView === 'account' ||
      urlView === 'terms' ||
      urlView === 'refund'
    ) {
      if (urlView === 'courses' && urlCourse) {
        setSelectedCourseId(urlCourse);
      }
      if (urlView === 'account' && isValidAccountTab(urlTab)) {
        setAccountTab(urlTab);
      }
      setActiveView(urlView);
    }
    setInitialUrlParsed(true);
  }, []);

  // Scroll smoothly to deep-linked storefront section (?section=reviews|bundles|syllabus or ?bundle=<id>)
  const didScrollInitialSectionRef = useRef(false);
  useEffect(() => {
    if (didScrollInitialSectionRef.current) return;
    if (!initialUrlParsed || activeView !== 'storefront') return;
    if (!initialSection && !initialBundleId) return;

    const targetId = initialBundleId
      ? `combo-bundle-${initialBundleId}`
      : initialSection === 'bundles'
        ? 'combo-bundles'
        : initialSection === 'reviews'
          ? 'reviews'
          : 'syllabus';

    let attempts = 0;
    const maxAttempts = 12;
    let timerId: number | null = null;

    const tryScroll = () => {
      const el =
        document.getElementById(targetId) ||
        (initialBundleId ? document.getElementById('combo-bundles') : null);
      if (el) {
        didScrollInitialSectionRef.current = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setInitialSection('');
        return;
      }
      attempts += 1;
      if (attempts < maxAttempts) {
        timerId = window.setTimeout(tryScroll, 250);
      } else {
        didScrollInitialSectionRef.current = true;
        setInitialSection('');
      }
    };

    timerId = window.setTimeout(tryScroll, 180);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [initialUrlParsed, activeView, initialSection, initialBundleId]);

  // Keep refs updated for popstate listener without re-binding
  useEffect(() => {
    isAdminRef.current = isAdmin;
    activeViewRef.current = activeView;
    latestNavRef.current = {
      view: activeView,
      accountTab,
      adminTab,
      selectedCourseId,
      readerBookId,
      readerSampleMode,
      readerToken,
      readerInitialPage,
      selectedRefundOrderId,
      initialCertId,
    };
  }, [
    isAdmin,
    activeView,
    accountTab,
    adminTab,
    selectedCourseId,
    readerBookId,
    readerSampleMode,
    readerToken,
    readerInitialPage,
    selectedRefundOrderId,
    initialCertId,
  ]);

  useEffect(() => {
    overlayStateRef.current = {
      auth: authModalOpen,
      checkout: Boolean(checkoutItem),
      notice: noticeBoardOpen,
      inspiration: inspirationModalOpen,
      contact: contactModalOpen,
      cart: cartOpen,
      chat: isChatOpen,
      drawer: mobileDrawerOpen,
    };
  }, [
    authModalOpen,
    checkoutItem,
    noticeBoardOpen,
    inspirationModalOpen,
    contactModalOpen,
    cartOpen,
    isChatOpen,
    mobileDrawerOpen,
  ]);

  const isStandaloneApp = () =>
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true);

  const getNavKey = (nav: typeof latestNavRef.current) => {
    const viewPart = nav.view;
    if (viewPart === 'account') return `account:${nav.accountTab}`;
    if (viewPart === 'admin') return `admin:${nav.adminTab}`;
    if (viewPart === 'courses') return `courses:${nav.selectedCourseId}`;
    if (viewPart === 'reader') {
      return `reader:${nav.readerBookId}:${nav.readerSampleMode ? '1' : '0'}:${nav.readerInitialPage}`;
    }
    if (viewPart === 'refund') return `refund:${nav.selectedRefundOrderId}`;
    if (viewPart === 'certificates') return `certificates:${nav.initialCertId}`;
    return viewPart;
  };

  const buildUrlForNav = (nav: typeof latestNavRef.current) => {
    const base = window.location.pathname;
    if (nav.view === 'storefront') return base;
    const qs = new URLSearchParams();
    qs.set('view', nav.view);
    if (nav.view === 'account' && nav.accountTab !== 'overview') {
      qs.set('tab', nav.accountTab);
    } else if (nav.view === 'admin' && nav.adminTab !== 'overview') {
      qs.set('tab', nav.adminTab);
    } else if (nav.view === 'courses' && nav.selectedCourseId) {
      qs.set('course', nav.selectedCourseId);
    } else if (nav.view === 'reader') {
      qs.set('book', nav.readerBookId);
      if (nav.readerSampleMode) {
        qs.set('read', '1');
        if (nav.readerInitialPage > 1) {
          qs.set('page', String(nav.readerInitialPage));
        }
      }
    } else if (nav.view === 'refund' && nav.selectedRefundOrderId) {
      qs.set('refundOrder', nav.selectedRefundOrderId);
    } else if (nav.view === 'certificates' && nav.initialCertId) {
      qs.set('cert', nav.initialCertId);
    }
    return `${base}?${qs.toString()}`;
  };

  // Native-style History API sync (pages + tabs + standalone double-back-to-exit)
  useEffect(() => {
    if (!initialUrlParsed) return;
    const currentNav = latestNavRef.current;
    const currentKey = getNavKey(currentNav);

    if (!historyInitializedRef.current) {
      historyInitializedRef.current = true;
      lastSyncedKeyRef.current = currentKey;
      historyDepthRef.current = 0;

      const existingState = window.history.state as {
        __appNav?: boolean;
        depth?: number;
      } | null;
      if (existingState?.__appNav) {
        historyDepthRef.current = existingState.depth ?? 0;
        window.history.replaceState(
          { __appNav: true, depth: historyDepthRef.current, nav: currentNav },
          '',
          buildUrlForNav(currentNav)
        );
      } else if (isStandaloneApp() && currentNav.view === 'storefront') {
        window.history.replaceState(
          { __appExitSentinel: true, nav: currentNav },
          '',
          buildUrlForNav(currentNav)
        );
        window.history.pushState(
          { __appNav: true, depth: 0, nav: currentNav },
          '',
          buildUrlForNav(currentNav)
        );
      } else {
        window.history.replaceState(
          { __appNav: true, depth: 0, nav: currentNav },
          '',
          buildUrlForNav(currentNav)
        );
      }
      return;
    }

    if (currentKey === lastSyncedKeyRef.current) return;

    if (isPoppingPageRef.current) {
      isPoppingPageRef.current = false;
      lastSyncedKeyRef.current = currentKey;
      const savedY = scrollPositionsRef.current.get(currentKey) ?? 0;
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
      });
      return;
    }

    // Save previous screen scroll position before pushing forward
    scrollPositionsRef.current.set(lastSyncedKeyRef.current, window.scrollY);
    lastSyncedKeyRef.current = currentKey;

    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    exitArmedRef.current = false;
    setExitToastVisible(false);

    historyDepthRef.current += 1;
    if (syncedOverlayCountRef.current > 0) {
      // Navigating straight from inside an open overlay/drawer replaces it cleanly
      syncedOverlayCountRef.current = 0;
      window.history.replaceState(
        { __appNav: true, depth: historyDepthRef.current, nav: currentNav },
        '',
        buildUrlForNav(currentNav)
      );
    } else {
      window.history.pushState(
        { __appNav: true, depth: historyDepthRef.current, nav: currentNav },
        '',
        buildUrlForNav(currentNav)
      );
    }

    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [
    initialUrlParsed,
    activeView,
    accountTab,
    adminTab,
    selectedCourseId,
    readerBookId,
    readerSampleMode,
    readerToken,
    readerInitialPage,
    selectedRefundOrderId,
    initialCertId,
  ]);

  // Push/pop lightweight history entries for modals, cart, chat, and mobile menu drawer
  useEffect(() => {
    if (!initialUrlParsed || !historyInitializedRef.current) return;
    if (isPoppingPageRef.current) return;
    const openCount =
      (authModalOpen ? 1 : 0) +
      (checkoutItem ? 1 : 0) +
      (noticeBoardOpen ? 1 : 0) +
      (inspirationModalOpen ? 1 : 0) +
      (contactModalOpen ? 1 : 0) +
      (cartOpen ? 1 : 0) +
      (isChatOpen ? 1 : 0) +
      (mobileDrawerOpen ? 1 : 0);

    const prevCount = syncedOverlayCountRef.current;
    if (openCount === prevCount) return;

    if (openCount > prevCount) {
      const toPush = openCount - prevCount;
      for (let i = 0; i < toPush; i++) {
        window.history.pushState(
          {
            __appOverlay: true,
            overlayDepth: prevCount + i + 1,
            depth: historyDepthRef.current,
            nav: latestNavRef.current,
          },
          '',
          window.location.href
        );
      }
      syncedOverlayCountRef.current = openCount;
    } else {
      // Closed via X button / backdrop instead of hardware Back
      const toPop = prevCount - openCount;
      syncedOverlayCountRef.current = openCount;
      const state = window.history.state as { __appOverlay?: boolean } | null;
      if (state?.__appOverlay) {
        ignoringOverlayBackRef.current = true;
        window.history.go(-toPop);
      }
    }
  }, [
    initialUrlParsed,
    authModalOpen,
    checkoutItem,
    noticeBoardOpen,
    inspirationModalOpen,
    contactModalOpen,
    cartOpen,
    isChatOpen,
    mobileDrawerOpen,
  ]);

  // Hardware Back button & iOS swipe-back handler
  useEffect(() => {
    const closeTopOverlay = (): boolean => {
      const ov = overlayStateRef.current;
      if (ov.auth) {
        setAuthModalOpen(false);
        setPendingEmailLinkCompletion(false);
        return true;
      }
      if (ov.checkout) {
        setCheckoutItem(null);
        return true;
      }
      if (ov.notice) {
        setNoticeBoardOpen(false);
        return true;
      }
      if (ov.inspiration) {
        dismissInspirationRef.current();
        return true;
      }
      if (ov.contact) {
        setContactModalOpen(false);
        return true;
      }
      if (ov.cart) {
        setCartOpen(false);
        return true;
      }
      if (ov.chat) {
        setIsChatOpen(false);
        return true;
      }
      if (ov.drawer) {
        setMobileDrawerOpen(false);
        return true;
      }
      return false;
    };

    const handlePopState = (event: PopStateEvent) => {
      if (ignoringOverlayBackRef.current) {
        ignoringOverlayBackRef.current = false;
        return;
      }

      const st = event.state as {
        __appExitSentinel?: boolean;
        __appOverlay?: boolean;
        __appNav?: boolean;
        overlayDepth?: number;
        depth?: number;
        nav?: typeof latestNavRef.current;
      } | null;

      // Disarm exit toast if navigating away from sentinel
      if (!st?.__appExitSentinel && exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
        exitArmedRef.current = false;
        setExitToastVisible(false);
      }

      // Close top-most open overlay first before stepping back through pages
      if (syncedOverlayCountRef.current > 0 && closeTopOverlay()) {
        const nextOverlayDepth = st?.__appOverlay
          ? st.overlayDepth ?? Math.max(0, syncedOverlayCountRef.current - 1)
          : 0;
        syncedOverlayCountRef.current = Math.max(0, nextOverlayDepth);
        return;
      }

      // Standalone PWA root double-back-to-exit guard
      if (st?.__appExitSentinel) {
        if (exitArmedRef.current) {
          return;
        }
        exitArmedRef.current = true;
        setExitToastVisible(true);
        if (exitTimerRef.current !== null) {
          window.clearTimeout(exitTimerRef.current);
        }
        exitTimerRef.current = window.setTimeout(() => {
          exitArmedRef.current = false;
          setExitToastVisible(false);
          exitTimerRef.current = null;
          if (
            isStandaloneApp() &&
            (window.history.state as { __appExitSentinel?: boolean } | null)
              ?.__appExitSentinel &&
            activeViewRef.current === 'storefront'
          ) {
            window.history.pushState(
              { __appNav: true, depth: 0, nav: latestNavRef.current },
              '',
              buildUrlForNav(latestNavRef.current)
            );
          }
        }, 2200);
        return;
      }

      if (st?.__appNav && st.nav) {
        const target = st.nav;
        if (target.view === 'admin' && !isAdminRef.current) {
          setActiveView('storefront');
          return;
        }
        historyDepthRef.current = st.depth ?? 0;
        isPoppingPageRef.current = true;
        setActiveView(target.view);
        setAccountTab(target.accountTab);
        setAdminTab(target.adminTab);
        setSelectedCourseId(target.selectedCourseId);
        setReaderBookId(target.readerBookId);
        setReaderSampleMode(target.readerSampleMode);
        setReaderToken(target.readerToken);
        setReaderInitialPage(target.readerInitialPage);
        setSelectedRefundOrderId(target.selectedRefundOrderId);
        setInitialCertId(target.initialCertId);
        return;
      }

      // Fallback if popped onto an untagged entry
      if (activeViewRef.current !== 'storefront') {
        isPoppingPageRef.current = true;
        historyDepthRef.current = 0;
        setActiveView('storefront');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Complete incoming Gmail Email-Link, Google redirect, or Android APK Custom Tab sign-in
  useEffect(() => {
    const win = window as unknown as {
      __onAndroidGoogleAuthResult?: (
        idToken: string,
        accessToken: string,
        nonce: string,
        error: string
      ) => void;
    };

    win.__onAndroidGoogleAuthResult = (idToken, accessToken, nonce, error) => {
      if (error) {
        if (error !== 'auth_nonce_mismatch') {
          setAuthError(`Google sign-in failed (${error}).`);
        }
        return;
      }
      void completeNativeApkGoogleAuth(idToken, accessToken, nonce)
        .then((signedUser) => {
          setUser(signedUser);
          setAuthRevision((r) => r + 1);
          setAuthModalOpen(false);
          setAuthError('');
        })
        .catch((err) => {
          setAuthError(getFriendlyAuthError(err));
        });
    };

    void completeGoogleRedirectSignIn()
      .then((redirectedUser) => {
        if (redirectedUser) {
          setUser(redirectedUser);
          setAuthRevision((r) => r + 1);
          setAuthModalOpen(false);
          setAuthError('');
        }
      })
      .catch((err) => {
        setAuthError(getFriendlyAuthError(err));
      });

    if (isIncomingEmailSignInLink()) {
      void completeGmailSignInLink()
        .then((res) => {
          if (res.status === 'needs_email') {
            setPendingEmailLinkCompletion(true);
            setAuthModalMode('email');
            setAuthModalOpen(true);
          } else if (res.status === 'completed') {
            setPendingEmailLinkCompletion(false);
            setAuthModalOpen(false);
            setAuthError('');
          }
        })
        .catch((err) => {
          setAuthError(getFriendlyAuthError(err));
        });
    }

    return () => {
      delete win.__onAndroidGoogleAuthResult;
    };
  }, []);

  // Auth & ID-token listener (keeps real User prototype intact across verification/linking)
  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      setAuthRevision((r) => r + 1);
    });
    return unsubscribe;
  }, []);

  // Subscribe to public store configuration & CMS content in real time
  useEffect(() => {
    const unsubMain = subscribeToStoreSettings(setSettings, 'main');
    const unsubSoftware = subscribeToStoreSettings(
      setSoftwareSettings,
      'software_book'
    );
    const unsubIphone = subscribeToStoreSettings(
      setIphoneSettings,
      'iphone_book'
    );
    const unsubSiteContent = subscribeToSiteContent(setSiteContent);
    const unsubInspiration = subscribeToSiteInspiration((cfg, loaded) => {
      setInspirationConfig(cfg);
      if (loaded) setInspirationLoaded(true);
    });
    const unsubReminders = subscribeToSiteReminders((cfg, loaded) => {
      setRemindersConfig(cfg);
      if (loaded) setRemindersLoaded(true);
    });
    return () => {
      unsubMain();
      unsubSoftware();
      unsubIphone();
      unsubSiteContent();
      unsubInspiration();
      unsubReminders();
    };
  }, []);

  const getInspirationDismissKey = useCallback(
    (uid: string | null, revision: number) =>
      uid
        ? `alamin_inspiration_dismissed_user_${uid}_r${revision}`
        : `alamin_inspiration_dismissed_guest_r${revision}`,
    []
  );

  const handleDismissInspiration = useCallback(() => {
    try {
      localStorage.setItem(
        getInspirationDismissKey(user?.uid ?? null, inspirationConfig.revision),
        '1'
      );
    } catch {
      // Ignore storage quota errors
    }
    setInspirationModalOpen(false);
  }, [getInspirationDismissKey, inspirationConfig.revision, user?.uid]);

  useEffect(() => {
    dismissInspirationRef.current = handleDismissInspiration;
  }, [handleDismissInspiration]);

  // Show Hadith & inspiration modal once for new visitors and once per login (when enabled by admin)
  useEffect(() => {
    if (!authReady || !inspirationLoaded) return;
    if (!inspirationConfig.enabled) {
      setInspirationModalOpen(false);
      return;
    }
    if (activeView !== 'storefront' && activeView !== 'account') return;
    if (authModalOpen || pendingEmailLinkCompletion) return;

    if (user) {
      skipGuestInspirationAfterLogoutRef.current = false;
    } else if (skipGuestInspirationAfterLogoutRef.current) {
      return;
    }

    const key = getInspirationDismissKey(
      user?.uid ?? null,
      inspirationConfig.revision
    );
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(key) === '1';
    } catch {
      dismissed = false;
    }
    if (!dismissed) {
      setInspirationModalOpen(true);
    }
  }, [
    authReady,
    inspirationLoaded,
    inspirationConfig.enabled,
    inspirationConfig.revision,
    activeView,
    authModalOpen,
    pendingEmailLinkCompletion,
    user,
    getInspirationDismissKey,
  ]);

  // Duolingo-style automated daily reminder scheduler (native notification + in-app toast)
  useEffect(() => {
    if (!authReady || !remindersLoaded || !remindersConfig.enabled || !userRemindersOn) {
      return;
    }
    if (activeView === 'admin' || activeView === 'reader' || activeView === 'hishabdesk') return;

    const purchasedBook = resolvePurchasedBook(
      myOrders,
      settings,
      softwareSettings,
      iphoneSettings
    );
    const displayName =
      user?.displayName?.split(' ')[0] ||
      user?.email?.split('@')[0] ||
      'বন্ধু';
    const bookLabel = purchasedBook?.title || 'মোবাইল রিপেয়ার গাইড';

    const checkAndFire = () => {
      if (inspirationModalOpen || authModalOpen) return;
      const due = findDueReminderSlot({
        slots: remindersConfig.slots,
        catchUpMinutes: remindersConfig.catchUpMinutes,
        hasPurchasedBook: Boolean(purchasedBook),
      });
      if (!due) return;

      const dateKey = getLocalDateKey();
      markReminderFiredToday(dateKey, due.id);

      const title = renderReminderTemplate(due.title, displayName, bookLabel);
      const body = renderReminderTemplate(due.body, displayName, bookLabel);
      const targetView: ReminderTargetView =
        due.targetView === 'reader' && !purchasedBook
          ? 'storefront'
          : due.targetView;

      setActiveReminderToast({
        id: `${dateKey}-${due.id}`,
        title,
        body,
        targetView,
        ctaLabel:
          targetView === 'reader'
            ? 'বই পড়তে যান'
            : targetView === 'courses'
            ? 'কোর্স দেখুন'
            : targetView === 'account'
            ? 'ড্যাশবোর্ডে যান'
            : targetView === 'shop'
            ? 'শপ দেখুন'
            : targetView === 'training'
            ? 'ট্রেনিং দেখুন'
            : 'ভিজিট করুন',
      });

      void fireNativeNotification({
        title,
        body,
        tag: `alamin-reminder-${due.id}`,
        url: targetView === 'storefront' ? './' : `./?view=${targetView}`,
      });
    };

    const initialTimer = window.setTimeout(checkAndFire, 4000);
    const interval = window.setInterval(checkAndFire, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNotifPerm(getNotificationPermissionSafe());
        checkAndFire();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    authReady,
    remindersLoaded,
    remindersConfig,
    userRemindersOn,
    activeView,
    myOrders,
    settings,
    softwareSettings,
    iphoneSettings,
    user,
    inspirationModalOpen,
    authModalOpen,
  ]);

  const handleToggleUserReminders = async () => {
    const next = !userRemindersOn;
    setUserRemindersOn(next);
    setUserRemindersEnabled(next);
    if (next && getNotificationPermissionSafe() === 'default') {
      const result = await requestNotificationPermissionSafe();
      setNotifPerm(result);
    }
  };

  const handleEnableBrowserNotif = async () => {
    const result = await requestNotificationPermissionSafe();
    setNotifPerm(result);
    if (!userRemindersOn) {
      setUserRemindersOn(true);
      setUserRemindersEnabled(true);
    }
  };

  const handleReminderAction = (targetView: ReminderTargetView) => {
    setActiveReminderToast(null);
    if (targetView === 'reader') {
      const purchasedBook = resolvePurchasedBook(
        myOrders,
        settings,
        softwareSettings,
        iphoneSettings
      );
      if (purchasedBook?.tokenCode) {
        handleOpenTokenReader(purchasedBook.tokenCode, purchasedBook.bookId);
        return;
      }
      setActiveView('storefront');
      return;
    }
    if (targetView === 'account') {
      setAccountTab('overview');
    }
    setActiveView(targetView);
  };

  const refreshPublishedNotices = () => {
    void fetchPublishedNotices()
      .then((list) => setPublishedNotices(list))
      .catch(() => setPublishedNotices([]));
  };

  // Fetch public/member drivers, flash tools, ISP pinouts & smart notice board alerts
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    void fetchPublishedTechResources(Boolean(user && user.emailVerified))
      .then((list) => {
        if (!cancelled) setTechResources(list);
      })
      .catch(() => {
        if (!cancelled) setTechResources([]);
      });
    void fetchPublishedNotices()
      .then((list) => {
        if (!cancelled) setPublishedNotices(list);
      })
      .catch(() => {
        if (!cancelled) setPublishedNotices([]);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user, authRevision]);

  const activeNotices = useMemo(
    () => publishedNotices.filter((n) => !isNoticeExpired(n, liveNowMs)),
    [publishedNotices, liveNowMs]
  );

  const pinnedNotice = useMemo(
    () => activeNotices.find((n) => n.isPinned) ?? activeNotices[0] ?? null,
    [activeNotices]
  );

  useEffect(() => {
    const now = Date.now();
    const hasFutureTimer = publishedNotices.some((n) => n.offerEndsAtMs > now);
    if (!hasFutureTimer) return;
    setLiveNowMs(now);
    const timer = window.setInterval(() => {
      const tick = Date.now();
      setLiveNowMs(tick);
      if (!publishedNotices.some((n) => n.offerEndsAtMs > tick)) {
        window.clearInterval(timer);
      }
    }, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        setLiveNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [publishedNotices]);

  useEffect(() => {
    if (
      noticeBoardOpen &&
      publishedNotices.length > 0 &&
      activeNotices.length === 0
    ) {
      setNoticeBoardOpen(false);
    }
  }, [noticeBoardOpen, publishedNotices.length, activeNotices.length]);

  // Subscribe to current buyer's own orders, wallet, refund, training, device & certificate records when verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setMyOrders([]);
      setMyRefundRequests([]);
      setMyTrainingApps([]);
      setMyDeviceChangeRequests([]);
      setMyCertificates([]);
      setWallet(null);
      return;
    }
    const unsubOrders = subscribeToMyOrders(user.uid, setMyOrders);
    const unsubWallet = subscribeToMyWallet(user.uid, setWallet);
    const unsubRefunds = subscribeToMyRefundRequests(
      user.uid,
      setMyRefundRequests
    );
    const unsubTraining = subscribeToMyTrainingApplications(
      user.uid,
      setMyTrainingApps
    );
    const unsubDeviceReqs = subscribeToMyDeviceChangeRequests(
      user.uid,
      setMyDeviceChangeRequests
    );
    const unsubCerts = subscribeToMyCertificates(user.uid, setMyCertificates);
    return () => {
      unsubOrders();
      unsubWallet();
      unsubRefunds();
      unsubTraining();
      unsubDeviceReqs();
      unsubCerts();
    };
  }, [authReady, user, authRevision]);

  // Real-time Admin queues & pending action counter across the entire site
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAdminOrders([]);
      setAdminRefundRequests([]);
      setAdminTrainingApps([]);
      setAdminChatThreads([]);
      setAdminDeviceChangeRequests([]);
      prevAdminTotalRef.current = null;
      return;
    }
    const unsubOrders = subscribeToAdminOrders(setAdminOrders);
    const unsubRefunds = subscribeToAdminRefundRequests(setAdminRefundRequests);
    const unsubTraining = subscribeToAdminTrainingApplications(
      setAdminTrainingApps
    );
    const unsubChats = subscribeToAdminSupportThreads(setAdminChatThreads);
    const unsubDeviceReqs = subscribeToAdminDeviceChangeRequests(
      setAdminDeviceChangeRequests
    );
    return () => {
      unsubOrders();
      unsubRefunds();
      unsubTraining();
      unsubChats();
      unsubDeviceReqs();
    };
  }, [authReady, isAdmin]);

  // Lightweight live visitor presence heartbeat (rotates session ID on logout/account switch)
  useEffect(() => {
    if (!authReady) return;
    const currentUid = user?.uid ?? '';
    if (!visitorSessionIdRef.current) {
      visitorSessionIdRef.current = getOrCreateVisitorSessionId();
    }
    if (lastVisitorUidRef.current && lastVisitorUidRef.current !== currentUid) {
      visitorSessionIdRef.current = getOrCreateVisitorSessionId(true);
    }
    lastVisitorUidRef.current = currentUid;

    const deviceType = detectDeviceType();
    const deviceName = detectDeviceName(deviceType);
    const pageLabel = VIEW_LABELS[activeView] ?? 'Home / Books';

    let cancelled = false;
    const sendHeartbeat = () => {
      if (cancelled) return;
      void reportActiveVisitorHeartbeat({
        sessionId: visitorSessionIdRef.current,
        user,
        isAdmin,
        currentView: activeView,
        pageLabel,
        deviceType,
        deviceName,
      }).then((resolvedId) => {
        if (!cancelled && resolvedId) {
          visitorSessionIdRef.current = resolvedId;
        }
      });
    };

    sendHeartbeat();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    }, 120_000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authReady, user, isAdmin, activeView]);

  const adminActionCounts = useMemo(() => {
    const pendingOrders = adminOrders.filter(
      (o) => o.status === 'pending'
    ).length;
    const pendingTraining = adminTrainingApps.filter(
      (a) => a.status === 'pending'
    ).length;
    const pendingRefunds = adminRefundRequests.filter(
      (r) => r.status === 'pending'
    ).length;
    const unreadChats = adminChatThreads.filter(
      (t) => t.unreadByAdmin
    ).length;
    const pendingDeviceChanges = adminDeviceChangeRequests.filter(
      (r) => r.status === 'pending'
    ).length;
    const total =
      pendingOrders +
      pendingTraining +
      pendingRefunds +
      unreadChats +
      pendingDeviceChanges;
    return {
      pendingOrders,
      pendingTraining,
      pendingRefunds,
      unreadChats,
      pendingDeviceChanges,
      total,
    };
  }, [
    adminOrders,
    adminTrainingApps,
    adminRefundRequests,
    adminChatThreads,
    adminDeviceChangeRequests,
  ]);

  const playAdminAlertChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [880, 1174.66];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + i * 0.14;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.07, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.22);
      });
    } catch {
      // Ignore browser audio autoplay restrictions
    }
  }, []);

  // Listen for notificationclick deep-link messages from Service Worker
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | null;
      if (!data || data.type !== 'OPEN_APP_URL' || !data.url) return;
      try {
        const parsed = new URL(data.url, window.location.origin);
        const view = parsed.searchParams.get('view');
        const tabParam = parsed.searchParams.get('tab');
        if (view === 'admin') {
          const validTabs: AdminTab[] = [
            'overview',
            'orders',
            'training',
            'refunds',
            'devices',
            'chat',
          ];
          if (tabParam && validTabs.includes(tabParam as AdminTab)) {
            setAdminTab(tabParam as AdminTab);
          }
          setActiveView('admin');
        } else if (
          view === 'courses' ||
          view === 'shop' ||
          view === 'training' ||
          view === 'desk' ||
          view === 'parts' ||
          view === 'hishabdesk' ||
          view === 'account'
        ) {
          setActiveView(view);
        }
      } catch {
        // Ignore malformed URL payloads
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, []);

  // Prime seen IDs after initial Admin snapshot loads so existing pending items do not spam
  useEffect(() => {
    if (!isAdmin) {
      adminAlertsReadyRef.current = false;
      adminSeenRef.current = {
        orders: new Set(),
        training: new Set(),
        refunds: new Set(),
        devices: new Set(),
        chats: new Set(),
      };
      return;
    }
    const timer = window.setTimeout(() => {
      adminAlertsReadyRef.current = true;
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [isAdmin]);

  // Fire screen/OS notification + chime + toast for any brand-new Admin order/request/chat
  useEffect(() => {
    const baseTitle = `${siteContent.brandFullName || 'Al Amin Hardware Academy'} — Mobile Repair Book`;
    if (isAdmin && adminActionCounts.total > 0) {
      document.title = `(+${adminActionCounts.total}) ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }

    if (!isAdmin) {
      prevAdminTotalRef.current = null;
      return;
    }

    const pendingOrders = adminOrders.filter((o) => o.status === 'pending');
    const pendingTraining = adminTrainingApps.filter((a) => a.status === 'pending');
    const pendingRefunds = adminRefundRequests.filter((r) => r.status === 'pending');
    const pendingDevices = adminDeviceChangeRequests.filter(
      (r) => r.status === 'pending'
    );
    const unreadChats = adminChatThreads.filter((t) => t.unreadByAdmin);

    const seen = adminSeenRef.current;

    if (!adminAlertsReadyRef.current) {
      pendingOrders.forEach((o) => seen.orders.add(o.id));
      pendingTraining.forEach((a) => seen.training.add(a.id));
      pendingRefunds.forEach((r) => seen.refunds.add(r.id));
      pendingDevices.forEach((r) => seen.devices.add(r.id));
      unreadChats.forEach((t) => seen.chats.add(t.id));
      prevAdminTotalRef.current = adminActionCounts.total;
      return;
    }

    const triggerAdminAlert = (payload: {
      id: string;
      title: string;
      body: string;
      tab: AdminTab;
    }) => {
      if (!adminAlertsEnabled) return;
      playAdminAlertChime();
      setAdminAlertToast(payload);
      void fireNativeNotification({
        title: payload.title,
        body: payload.body,
        tag: `admin-${payload.tab}-${payload.id}`,
        url: `./?view=admin&tab=${payload.tab}`,
        onClick: () => {
          setAdminTab(payload.tab);
          setActiveView('admin');
        },
      });
    };

    const newOrder = pendingOrders.find((o) => !seen.orders.has(o.id));
    pendingOrders.forEach((o) => seen.orders.add(o.id));
    if (newOrder) {
      triggerAdminAlert({
        id: newOrder.id,
        title: `নতুন অর্ডার এসেছে! (${newOrder.itemTitle || 'অর্ডার'})`,
        body: `${newOrder.buyerName || 'কাস্টমার'} · ৳${Number(newOrder.amountBdt || 0).toLocaleString()} (${(newOrder.paymentMethod || '').toUpperCase()})`,
        tab: 'orders',
      });
    }

    const newTraining = pendingTraining.find((a) => !seen.training.has(a.id));
    pendingTraining.forEach((a) => seen.training.add(a.id));
    if (newTraining && !newOrder) {
      triggerAdminAlert({
        id: newTraining.id,
        title: 'নতুন লাইভ ট্রেনিং আবেদন!',
        body: `${newTraining.applicantName || 'স্টুডেন্ট'} · ৳${Number(newTraining.bookingFeeBdt || 0).toLocaleString()}`,
        tab: 'training',
      });
    }

    const newRefund = pendingRefunds.find((r) => !seen.refunds.has(r.id));
    pendingRefunds.forEach((r) => seen.refunds.add(r.id));
    if (newRefund && !newOrder && !newTraining) {
      triggerAdminAlert({
        id: newRefund.id,
        title: 'নতুন রিফান্ড আবেদন!',
        body: `${newRefund.buyerName || 'কাস্টমার'} · ৳${Number(newRefund.amountBdt || 0).toLocaleString()}`,
        tab: 'refunds',
      });
    }

    const newDevice = pendingDevices.find((r) => !seen.devices.has(r.id));
    pendingDevices.forEach((r) => seen.devices.add(r.id));
    if (newDevice && !newOrder && !newTraining && !newRefund) {
      triggerAdminAlert({
        id: newDevice.id,
        title: 'নতুন ডিভাইস চেঞ্জ রিকোয়েস্ট!',
        body: `${newDevice.requesterName || 'ইউজার'} · ${newDevice.newDeviceName || 'নতুন ডিভাইস'}`,
        tab: 'devices',
      });
    }

    const newChat = unreadChats.find((t) => !seen.chats.has(t.id));
    unreadChats.forEach((t) => seen.chats.add(t.id));
    if (newChat && !newOrder && !newTraining && !newRefund && !newDevice) {
      triggerAdminAlert({
        id: `${newChat.id}-${Date.now()}`,
        title: 'নতুন সাপোর্ট চ্যাট মেসেজ!',
        body: `${newChat.userName || 'কাস্টমার'}: ${(newChat.lastMessage || 'নতুন মেসেজ').slice(0, 70)}`,
        tab: 'chat',
      });
    }

    // Remove threads from seen once marked read so future unread replies notify again
    const activeUnreadChatIds = new Set(unreadChats.map((t) => t.id));
    seen.chats.forEach((id) => {
      if (!activeUnreadChatIds.has(id)) seen.chats.delete(id);
    });

    prevAdminTotalRef.current = adminActionCounts.total;
  }, [
    isAdmin,
    adminOrders,
    adminTrainingApps,
    adminRefundRequests,
    adminDeviceChangeRequests,
    adminChatThreads,
    adminActionCounts.total,
    adminAlertsEnabled,
    playAdminAlertChime,
    siteContent.brandFullName,
  ]);

  const handleToggleAdminAlerts = async () => {
    const next = !adminAlertsEnabled;
    setAdminAlertsEnabled(next);
    try {
      localStorage.setItem('alamin_admin_alerts_enabled', next ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
    if (next && getNotificationPermissionSafe() === 'default') {
      const perm = await requestNotificationPermissionSafe();
      setNotifPerm(perm);
    }
  };

  const handleTestAdminAlert = async () => {
    let perm = getNotificationPermissionSafe();
    if (perm === 'default') {
      perm = await requestNotificationPermissionSafe();
      setNotifPerm(perm);
    }
    if (!adminAlertsEnabled) {
      setAdminAlertsEnabled(true);
      try {
        localStorage.setItem('alamin_admin_alerts_enabled', '1');
      } catch {
        // Ignore storage quota errors
      }
    }
    playAdminAlertChime();
    const payload = {
      id: `test-${Date.now()}`,
      title: 'টেস্ট অর্ডার অ্যালার্ট! (নতুন অর্ডার এসেছে)',
      body: 'স্যাম্পল কাস্টমার · ৳490 (BKASH)',
      tab: 'orders' as AdminTab,
    };
    setAdminAlertToast(payload);
    await fireNativeNotification({
      title: payload.title,
      body: payload.body,
      tag: 'admin-order-test',
      url: './?view=admin&tab=orders',
      onClick: () => {
        setAdminTab('orders');
        setActiveView('admin');
      },
    });
  };

  const handleSignIn = async (mode: AuthModalTab = 'google') => {
    setAuthError('');
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    setAuthError('');
    setPendingEmailLinkCompletion(false);
    setInspirationModalOpen(false);
    const signingOutUid = user?.uid ?? null;
    if (signingOutUid) {
      skipGuestInspirationAfterLogoutRef.current = true;
      try {
        const prefix = `alamin_inspiration_dismissed_user_${signingOutUid}_`;
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(prefix)) keysToRemove.push(k);
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      } catch {
        // Ignore storage access errors
      }
    }
    await signOutUser();
    if (activeView === 'admin') {
      setActiveView('storefront');
    }
  };

  const handleOpenSample = (page = 1, bookId: BookId = selectedBookId) => {
    setReaderBookId(bookId);
    setReaderToken('');
    setReaderSampleMode(true);
    setReaderInitialPage(page);
    setActiveView('reader');
  };

  const handleOpenTokenReader = (token = '', bookId: BookId = selectedBookId) => {
    setReaderBookId(bookId);
    setReaderSampleMode(false);
    setReaderToken(token);
    setReaderInitialPage(1);
    setActiveView('reader');
  };

  const handleOpenBookCheckout = (bookId: BookId = selectedBookId) => {
    const targetSettings =
      bookId === IPHONE_BOOK_ITEM_ID
        ? iphoneSettings
        : bookId === SOFTWARE_BOOK_ITEM_ID
        ? softwareSettings
        : settings;
    if (targetSettings.isFree) {
      handleOpenSample(1, bookId);
      return;
    }
    setCheckoutItem(getBookCheckoutItem(bookId));
  };

  const handleAppBack = () => {
    if (
      syncedOverlayCountRef.current > 0 ||
      historyDepthRef.current > 0
    ) {
      window.history.back();
      return;
    }
    if (activeView !== 'storefront') {
      setActiveView('storefront');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-x-hidden">
      <AppLoadingScreen isReady={authReady} />
      <OfflineIndicator />
      <AppUpdateBanner
        apkDownloadUrl={settings.apkDownloadUrl}
        exeDownloadUrl={settings.exeDownloadUrl}
      />
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'reader' && !readerToken && !readerSampleMode) {
            setReaderSampleMode(false);
          }
          if (view === 'courses') {
            setSelectedCourseId('');
          }
          setActiveView(view);
        }}
        onOpenAccount={(tab = 'overview') => {
          setAccountTab(tab);
          setActiveView('account');
        }}
        onBack={handleAppBack}
        drawerOpen={mobileDrawerOpen}
        onDrawerOpenChange={setMobileDrawerOpen}
        user={user}
        walletBalance={wallet ? wallet.balanceBdt : null}
        isAdmin={isAdmin}
        adminActionCount={isAdmin ? adminActionCounts.total : 0}
        cartCount={cartTotalUnits}
        apkDownloadUrl={settings.apkDownloadUrl}
        exeDownloadUrl={settings.exeDownloadUrl}
        brandShortName={siteContent.brandShortName}
        supportPhone={settings.whatsappNumber}
        onOpenSample={() => handleOpenSample(1)}
        onOpenCart={() => setCartOpen(true)}
        onSignOut={handleSignOut}
      />

      {(() => {
        const hasNotice = Boolean(pinnedNotice);
        const hasLegacyAnnouncement = Boolean(
          settings.announcementEnabled && settings.announcementText?.trim()
        );
        if (announcementDismissed || activeView === 'reader' || activeView === 'hishabdesk') return null;
        if (!hasNotice && !hasLegacyAnnouncement) return null;

        const tone = hasNotice
          ? pinnedNotice!.tone
          : settings.announcementTone;
        const text = stripInlineMarkdown(
          hasNotice
            ? `${pinnedNotice!.title} — ${pinnedNotice!.message}`
            : settings.announcementText!
        );
        const countdown = hasNotice
          ? formatOfferCountdown(pinnedNotice!.offerEndsAtMs, liveNowMs)
          : '';

        return (
          <div
            className={`px-3 sm:px-6 lg:px-10 py-2 text-xs font-medium border-b ${
              tone === 'emerald'
                ? 'bg-emerald-700 text-white border-emerald-800'
                : tone === 'amber'
                ? 'bg-amber-400 text-slate-950 border-amber-500'
                : 'bg-[#0B1F4D] text-white border-blue-900'
            }`}
          >
            <div className="max-w-[1600px] w-full mx-auto flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Megaphone className="w-4 h-4 shrink-0" />
                <p className="truncate">{text}</p>
                {countdown && (
                  <span className="hidden sm:inline-block shrink-0 font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-black/25 text-white tabular-nums">
                    Ends in {countdown}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {pinnedNotice?.ctaLabel && pinnedNotice.ctaView && (
                  <button
                    type="button"
                    onClick={() => {
                      if (pinnedNotice.ctaView === 'account') {
                        setAccountTab('orders');
                        setActiveView('account');
                      } else if (pinnedNotice.ctaView) {
                        setActiveView(pinnedNotice.ctaView);
                      }
                    }}
                    className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-[#0B1F4D] font-semibold hover:bg-blue-50 cursor-pointer"
                  >
                    <span>{pinnedNotice.ctaLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}

                {activeNotices.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setNoticeBoardOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-black/20 hover:bg-black/30 font-semibold cursor-pointer"
                  >
                    <BellRing className="w-3 h-3" />
                    <span className="tabular-nums">
                      Notices ({activeNotices.length})
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAnnouncementDismissed(true)}
                  aria-label="Dismiss announcement"
                  className="p-1 rounded hover:bg-black/10 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {isAdmin && adminActionCounts.total > 0 && activeView !== 'admin' && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 sm:px-6 lg:px-10 py-2 text-xs text-amber-950">
          <div className="max-w-[1600px] w-full mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 font-medium">
              <BellRing className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-mono font-bold text-rose-700 tabular-nums">
                +{adminActionCounts.total} New Admin Action
                {adminActionCounts.total > 1 ? 's' : ''}:
              </span>
              {adminActionCounts.pendingOrders > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('orders');
                    setActiveView('admin');
                  }}
                  className="underline font-semibold text-[#0B1F4D] hover:text-blue-700 cursor-pointer tabular-nums"
                >
                  Orders (+{adminActionCounts.pendingOrders})
                </button>
              )}
              {adminActionCounts.pendingTraining > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('training');
                    setActiveView('admin');
                  }}
                  className="underline font-semibold text-[#0B1F4D] hover:text-blue-700 cursor-pointer tabular-nums"
                >
                  Training (+{adminActionCounts.pendingTraining})
                </button>
              )}
              {adminActionCounts.unreadChats > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('chat');
                    setActiveView('admin');
                  }}
                  className="underline font-semibold text-[#0B1F4D] hover:text-blue-700 cursor-pointer tabular-nums"
                >
                  Live Chat (+{adminActionCounts.unreadChats})
                </button>
              )}
              {adminActionCounts.pendingRefunds > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('refunds');
                    setActiveView('admin');
                  }}
                  className="underline font-semibold text-[#0B1F4D] hover:text-blue-700 cursor-pointer tabular-nums"
                >
                  Refunds (+{adminActionCounts.pendingRefunds})
                </button>
              )}
              {adminActionCounts.pendingDeviceChanges > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('devices');
                    setActiveView('admin');
                  }}
                  className="underline font-semibold text-[#0B1F4D] hover:text-blue-700 cursor-pointer tabular-nums"
                >
                  Device Requests (+{adminActionCounts.pendingDeviceChanges})
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className="px-2.5 py-1 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-[11px] font-semibold rounded cursor-pointer shrink-0"
            >
              Open Admin Panel
            </button>
          </div>
        </div>
      )}

      {user && !user.emailVerified && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 sm:px-6 lg:px-10 py-2.5 text-xs text-amber-950">
          <div className="max-w-[1600px] w-full mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              {user.email
                ? `আপনার Gmail (${user.email}) ভেরিফিকেশন এখনো বাকি আছে — ইনবক্সের লিংকে ক্লিক করে ভেরিফাই করুন।`
                : `মোবাইল OTP (${user.phoneNumber}) দিয়ে সাইন ইন করা আছে — অর্ডার ও বুক অ্যাক্সেসের জন্য আপনার Gmail ভেরিফাই/যুক্ত করুন।`}
            </span>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {user.email ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void refreshCurrentUser()
                        .then((u) => {
                          if (u) {
                            setUser(u);
                            setAuthRevision((r) => r + 1);
                          }
                        })
                        .catch((e) => setAuthError(getFriendlyAuthError(e)));
                    }}
                    className="px-2.5 py-1 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded cursor-pointer"
                  >
                    Refresh Status
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void resendVerificationEmail().catch((e) =>
                        setAuthError(getFriendlyAuthError(e))
                      );
                    }}
                    className="px-2.5 py-1 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 font-semibold rounded cursor-pointer"
                  >
                    Resend Gmail Link
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn('google')}
                  className="px-2.5 py-1 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded cursor-pointer"
                >
                  Link & Verify Gmail
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="underline font-semibold text-rose-700 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {authError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 text-xs text-rose-800 flex items-center justify-between gap-4">
          <span>{authError}</span>
          <button
            type="button"
            onClick={() => setAuthError('')}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <main
        key={activeView}
        className={`flex-1 ${
          activeView !== 'reader' && activeView !== 'hishabdesk'
            ? 'mobile-screen-enter pb-20 md:pb-0'
            : ''
        }`}
      >
        {activeView === 'storefront' && (
          <>
            {/* Mobile-Only Android App Dashboard & Quick Service Launcher */}
            <section className="md:hidden bg-gradient-to-b from-[#0B1F4D] to-[#132F73] text-white px-3 pt-3 pb-5">
              <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono uppercase tracking-wider text-blue-200">
                      {siteContent.brandShortName || 'Al Amin Academy'} App
                    </p>
                    <p className="text-sm font-bold truncate">
                      {user
                        ? `স্বাগতম, ${user.displayName?.split(' ')[0] || 'Student'}`
                        : 'মোবাইল রিপেয়ার ল্যাব ও স্টোর'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountTab('wallet');
                      setActiveView('account');
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-mono font-bold text-emerald-300 tabular-nums shrink-0 cursor-pointer"
                  >
                    {user
                      ? `৳${(wallet?.balanceBdt ?? 0).toLocaleString()}`
                      : 'Sign In'}
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[
                    {
                      label: 'Shop',
                      icon: ShoppingBag,
                      color: 'bg-blue-500/25 text-blue-100',
                      action: () => setActiveView('shop'),
                    },
                    {
                      label: 'Training',
                      icon: GraduationCap,
                      color: 'bg-emerald-500/25 text-emerald-100',
                      action: () => setActiveView('training'),
                    },
                    {
                      label: 'Courses',
                      icon: Video,
                      color: 'bg-amber-500/25 text-amber-100',
                      action: () => setActiveView('courses'),
                    },
                    {
                      label: 'Remote',
                      icon: MonitorSmartphone,
                      color: 'bg-sky-500/25 text-sky-100',
                      action: () => setActiveView('remote'),
                    },
                    {
                      label: 'Tools',
                      icon: Wrench,
                      color: 'bg-indigo-500/25 text-indigo-100',
                      action: () => setActiveView('tools'),
                    },
                    {
                      label: 'Orders',
                      icon: ReceiptText,
                      color: 'bg-teal-500/25 text-teal-100',
                      action: () => {
                        setAccountTab('orders');
                        setActiveView('account');
                      },
                    },
                    {
                      label: 'Wallet',
                      icon: Wallet,
                      color: 'bg-emerald-500/25 text-emerald-100',
                      action: () => {
                        setAccountTab('wallet');
                        setActiveView('account');
                      },
                    },
                    {
                      label: 'Certify',
                      icon: Award,
                      color: 'bg-amber-500/25 text-amber-100',
                      action: () => setActiveView('certificates'),
                    },
                  ].map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.label}
                        type="button"
                        onClick={tile.action}
                        className="flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-xl bg-white/10 active:bg-white/20 transition-colors cursor-pointer"
                      >
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${tile.color}`}
                        >
                          <Icon className="w-[18px] h-[18px]" />
                        </span>
                        <span className="text-[11px] font-semibold leading-none text-white/95">
                          {tile.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <StorefrontHero
              selectedBookId={selectedBookId}
              onSelectBook={setSelectedBookId}
              hardwareSettings={settings}
              softwareSettings={softwareSettings}
              iphoneSettings={iphoneSettings}
              siteContent={siteContent}
              onBuyClick={(bookId) => handleOpenBookCheckout(bookId)}
              onOpenSample={(bookId) => handleOpenSample(1, bookId)}
              onOpenTokenReader={(bookId) => handleOpenTokenReader('', bookId)}
              onOpenTraining={() => setActiveView('training')}
              onOpenRemote={() => setActiveView('remote')}
              referrerUid={user?.uid}
            />

            <ChapterSyllabus
              selectedBookId={selectedBookId}
              onSelectBook={setSelectedBookId}
              onOpenSampleAtPage={(page, bookId) => handleOpenSample(page, bookId)}
              onOpenTokenReader={(bookId) => handleOpenTokenReader('', bookId)}
              freeBooks={{
                [BOOK_ITEM_ID]: Boolean(settings.isFree),
                [SOFTWARE_BOOK_ITEM_ID]: Boolean(softwareSettings.isFree),
                [IPHONE_BOOK_ITEM_ID]: Boolean(iphoneSettings.isFree),
              }}
              referrerUid={user?.uid}
            />

            <ComboBundlesSection
              user={user}
              onSignIn={() => handleSignIn('google')}
              onBuyBundle={(item) => setCheckoutItem(item)}
              isAdmin={isAdmin}
              onOpenAdminBundles={() => {
                setAdminTab('bundles');
                setActiveView('admin');
              }}
              referrerUid={user?.uid}
              whatsappNumber={settings.whatsappNumber}
              highlightedBundleId={initialBundleId}
            />

            {/* Verified Student Reviews for the Active PDF Book Edition */}
            <section className="bg-white py-10 lg:py-12 border-b border-slate-200">
              <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10">
                <ReviewsSection
                  targetType="book"
                  targetId={selectedBookId}
                  targetTitle={
                    selectedBookId === IPHONE_BOOK_ITEM_ID
                      ? iphoneSettings.bookTitle
                      : selectedBookId === SOFTWARE_BOOK_ITEM_ID
                      ? softwareSettings.bookTitle
                      : settings.bookTitle
                  }
                  user={user}
                  onSignIn={() => handleSignIn('google')}
                  referrerUid={user?.uid}
                />
              </div>
            </section>

            {/* Featured Software Licenses & Hardware Tools Shop Preview (Desktop Only - mobile uses Shop tab) */}
            <section className="hidden md:block bg-white py-12 lg:py-16 border-b border-slate-200">
              <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 space-y-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1.5">
                      {siteContent.shopSectionEyebrow}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                      {siteContent.shopSectionHeading}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      {siteContent.shopSectionSubtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('shop')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Open Software &amp; Tools Shop</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 grid grid-cols-1 sm:grid-cols-12">
                    <div className="sm:col-span-5 bg-slate-900 min-h-[190px]">
                      <img
                        src={siteContent.shopSoftwareImageUrl || softwarePackImg}
                        alt={siteContent.shopSoftwareTitle}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div>
                        <span className="inline-block text-[11px] font-mono uppercase font-bold text-emerald-700 mb-1">
                          {siteContent.shopSoftwareBadge}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">
                          {siteContent.shopSoftwareTitle}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                          {siteContent.shopSoftwareDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('shop')}
                        className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer self-start"
                      >
                        <KeyRound className="w-4 h-4 text-emerald-700" />
                        <span>{t.home.browseSoftwareLicenses}</span>
                      </button>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 grid grid-cols-1 sm:grid-cols-12">
                    <div className="sm:col-span-5 bg-slate-900 min-h-[190px]">
                      <img
                        src={siteContent.shopHardwareImageUrl || hardwareToolsImg}
                        alt={siteContent.shopHardwareTitle}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div>
                        <span className="inline-block text-[11px] font-mono uppercase font-bold text-blue-700 mb-1">
                          {siteContent.shopHardwareBadge}
                        </span>
                        <h3 className="text-lg font-bold text-slate-900">
                          {siteContent.shopHardwareTitle}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                          {siteContent.shopHardwareDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('shop')}
                        className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer self-start"
                      >
                        <Wrench className="w-4 h-4 text-[#0B1F4D]" />
                        <span>{t.home.browseHardwareTools}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Founder Portrait, Lab Gallery & 15+ Years Live Shop Training Showcase */}
            <section className="bg-slate-50 py-12 lg:py-16 border-b border-slate-200">
              <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10">
                <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Visual Column: Founder Portrait + Academy Lab Workbench */}
                  <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-[4/3]">
                      <img
                        src={siteContent.founderPortraitUrl || founderPortrait}
                        alt={`Founder ${siteContent.founderName}`}
                        className="w-full h-full object-cover object-top"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-4 text-white">
                        <span className="block text-[10px] font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold">
                          {siteContent.founderTitleBadge}
                        </span>
                        <p className="text-sm sm:text-base font-bold">
                          {siteContent.founderName}
                        </p>
                        <p className="text-[11px] text-slate-200">
                          {siteContent.founderCredentials}
                        </p>
                      </div>
                    </div>

                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/9]">
                      <img
                        src={siteContent.labBannerUrl || academyLabBanner}
                        alt={siteContent.labBannerCaption}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent px-4 py-3 text-white">
                        <p className="text-xs font-bold">
                          {siteContent.labBannerCaption}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Bio, Credentials & Actions Column */}
                  <div className="lg:col-span-7 space-y-5">
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
                        {siteContent.founderEyebrow}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug mb-3">
                        {siteContent.founderHeading}
                      </h2>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                        {siteContent.founderBio}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 font-medium bg-slate-50 border border-slate-200 rounded-md p-4">
                      <span className="inline-flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                        {siteContent.highlight1}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        {siteContent.highlight2}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-blue-700 shrink-0" />
                        {siteContent.highlight3}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-slate-700 shrink-0" />
                        {siteContent.highlight4}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {(() => {
                        const contact = formatSupportContact(
                          settings.whatsappNumber,
                          'আসসালামু আলাইকুম স্যার, Al Amin Hardware Academy সম্পর্কে জানতে চাচ্ছি।'
                        );
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/70 border border-blue-200 rounded-md px-3.5 py-2.5 text-xs">
                            <span className="font-semibold text-[#0B1F4D]">
                              {siteContent.founderCallPrompt}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={contact.telHref}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-mono font-semibold rounded"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>{t.nav.call}: {contact.displayNumber}</span>
                              </a>
                              <a
                                href={contact.whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-semibold rounded"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>{t.nav.whatsapp}: {contact.displayNumber}</span>
                              </a>
                            </div>
                          </div>
                        );
                      })()}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveView('training')}
                          className="w-full min-h-[46px] py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                          <GraduationCap className="w-4 h-4" />
                          <span>{t.home.applyLiveTraining}</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            selectedBookId === IPHONE_BOOK_ITEM_ID
                              ? !iphoneSettings.isFree && !iphoneSettings.isAvailable
                              : selectedBookId === SOFTWARE_BOOK_ITEM_ID
                              ? !softwareSettings.isFree && !softwareSettings.isAvailable
                              : !settings.isFree && !settings.isAvailable
                          }
                          onClick={() => handleOpenBookCheckout(selectedBookId)}
                          className={`w-full min-h-[46px] py-3 px-4 disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                            (selectedBookId === IPHONE_BOOK_ITEM_ID && iphoneSettings.isFree) ||
                            (selectedBookId === SOFTWARE_BOOK_ITEM_ID && softwareSettings.isFree) ||
                            (selectedBookId === BOOK_ITEM_ID && settings.isFree)
                              ? 'bg-emerald-700 hover:bg-emerald-800'
                              : selectedBookId === IPHONE_BOOK_ITEM_ID
                              ? 'bg-[#1E3A5F] hover:bg-[#162C49]'
                              : selectedBookId === SOFTWARE_BOOK_ITEM_ID
                              ? 'bg-[#062E2B] hover:bg-[#0A4742]'
                              : 'bg-[#0B1F4D] hover:bg-[#132F73]'
                          }`}
                        >
                          {selectedBookId === IPHONE_BOOK_ITEM_ID
                            ? iphoneSettings.isFree
                              ? 'বিনামূল্যে আইফোন প্রো বই পড়ুন'
                              : `${t.home.buyIphonePdf} — ৳${iphoneSettings.priceBdt}`
                            : selectedBookId === SOFTWARE_BOOK_ITEM_ID
                            ? softwareSettings.isFree
                              ? 'বিনামূল্যে সফটওয়্যার বই পড়ুন'
                              : `${t.home.buySoftwarePdf} — ৳${softwareSettings.priceBdt}`
                            : settings.isFree
                            ? 'বিনামূল্যে হার্ডওয়্যার বই পড়ুন'
                            : `${t.home.buyHardwarePdf} — ৳${settings.priceBdt}`}
                        </button>
                      </div>

                      <div className="hidden md:grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveView('shop')}
                          className="min-h-[42px] py-2 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          {t.home.softwareAndTools}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('tools')}
                          className="min-h-[42px] py-2 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          {t.home.driversAndPinouts}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountTab('wallet');
                            setActiveView('account');
                          }}
                          className="min-h-[42px] py-2 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          {t.home.myAccount}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('courses')}
                          className="min-h-[42px] py-2 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          {t.home.videoCourses}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('remote')}
                          className="min-h-[42px] py-2 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          {t.home.remoteService}
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('certificates')}
                          className="min-h-[42px] py-2 px-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
                        >
                          <Award className="w-3.5 h-3.5 text-amber-600" />
                          <span>{t.home.verifyCertShort}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Mobile App / APK Install Banner & Lock Remove Compliance Notice */}
            <section className="bg-white py-10 lg:py-12">
              <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 space-y-6">
                <PWAInstallButton
                  variant="banner"
                  apkDownloadUrl={settings.apkDownloadUrl}
                  exeDownloadUrl={settings.exeDownloadUrl}
                />
                <LegalComplianceNotice
                  variant="full"
                  siteContent={siteContent}
                  onOpenTerms={() => {
                    setSelectedRefundOrderId('');
                    setActiveView('terms');
                  }}
                />
              </div>
            </section>
          </>
        )}

        {activeView === 'shop' && (
          <EcommerceShopView
            user={user}
            onSignIn={() => handleSignIn('google')}
            cartCount={cartTotalUnits}
            isAdmin={isAdmin}
            onAddToCart={handleAddToCart}
            onBuyNow={(item) => setCheckoutItem(item)}
            onOpenCart={() => setCartOpen(true)}
            onOpenAdminShop={() => {
              setAdminTab('shop');
              setActiveView('admin');
            }}
            onOpenTerms={() => {
              setSelectedRefundOrderId('');
              setActiveView('terms');
            }}
            whatsappNumber={settings.whatsappNumber}
            referrerUid={user?.uid}
            initialProductId={initialProductId}
          />
        )}

        {activeView === 'training' && (
          <LiveTrainingView
            user={user}
            isAdmin={isAdmin}
            settings={settings}
            siteContent={siteContent}
            wallet={wallet}
            myApplications={myTrainingApps}
            onSignIn={handleSignIn}
            onOpenWallet={() => {
              setAccountTab('wallet');
              setActiveView('account');
            }}
            onOpenAdminTraining={() => {
              setAdminTab('training');
              setActiveView('admin');
            }}
            onOpenChat={() => setIsChatOpen(true)}
            referrerUid={user?.uid}
          />
        )}

        {activeView === 'courses' && (
          <VideoCoursesView
            user={user}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onBuyCourse={(item) => setCheckoutItem(item)}
            onOpenAdminCourses={() => {
              setAdminTab('courses');
              setActiveView('admin');
            }}
            onOpenCertificates={() => setActiveView('certificates')}
            initialCourseId={selectedCourseId}
            settings={settings}
            referrerUid={user?.uid}
          />
        )}

        {activeView === 'remote' && (
          <RemoteServiceView
            settings={settings}
            isAdmin={isAdmin}
            onOrderService={(item) => setCheckoutItem(item)}
            onOpenChat={() => setIsChatOpen(true)}
            onOpenRemoteDesk={() => setActiveView('desk')}
            onOpenAdminServices={() => {
              setAdminTab('remote');
              setActiveView('admin');
            }}
            referrerUid={user?.uid}
            initialServiceId={initialServiceId}
          />
        )}

        {activeView === 'desk' && (
          <RemoteDeskView
            initialPartnerDeskId={initialDeskId}
            exeDownloadUrl={settings.exeDownloadUrl}
            apkDownloadUrl={settings.apkDownloadUrl}
            referrerUid={user?.uid}
            onBackToRemoteServices={() => setActiveView('remote')}
          />
        )}

        {activeView === 'tools' && (
          <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10">
            <TechResourcesView
              resources={techResources}
              isSignedInVerified={Boolean(user && user.emailVerified)}
              onRequireAuth={() => void handleSignIn('google')}
              onBackToCatalog={() => setActiveView('storefront')}
              referrerUid={user?.uid}
            />
          </div>
        )}

        {activeView === 'parts' && (
          <PartsHubView
            user={user}
            isVerified={Boolean(user && user.emailVerified)}
            isAdmin={isAdmin}
            wallet={wallet}
            initialListingId={initialListingId}
            initialShopUid={initialShopUid}
            onRequireAuth={() => void handleSignIn('google')}
            onOpenWalletTopUp={() => {
              setAccountTab('wallet');
              setActiveView('account');
            }}
          />
        )}

        {activeView === 'hishabdesk' && (
          <EmbeddedHishabDeskView onBack={() => setActiveView('storefront')} />
        )}

        {activeView === 'certificates' && (
          <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10">
            <CertificatePortalView
              initialCertId={initialCertId}
              onBackToCatalog={() => setActiveView('storefront')}
              referrerUid={user?.uid}
            />
          </div>
        )}

        {activeView === 'account' && (
          <>
            {remindersConfig.enabled && (
              <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 pt-4">
                <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BellRing className="w-4 h-4 text-emerald-800 shrink-0" />
                    <p className="text-xs sm:text-[13px] font-medium text-emerald-950">
                      দৈনিক বই পড়ার রিমাইন্ডার:{' '}
                      <strong>{userRemindersOn ? 'চালু আছে' : 'বন্ধ আছে'}</strong>
                      {notifPerm === 'default' && userRemindersOn && (
                        <span className="text-emerald-800">
                          {' '}
                          — ফোনের নোটিফিকেশন পেতে Allow করুন।
                        </span>
                      )}
                      {notifPerm === 'denied' && (
                        <span className="text-amber-900">
                          {' '}
                          — ব্রাউজারে নোটিফিকেশন ব্লক করা আছে (শুধু অ্যাপের ভেতর দেখাবে)।
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {notifPerm === 'default' && (
                      <button
                        type="button"
                        onClick={() => void handleEnableBrowserNotif()}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Allow নোটিফিকেশন
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleToggleUserReminders()}
                      className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold cursor-pointer"
                    >
                      {userRemindersOn ? 'বন্ধ করুন' : 'চালু করুন'}
                    </button>
                  </div>
                </div>
              </div>
            )}
            <AccountPanel
            user={user}
            authRevision={authRevision}
            activeTab={accountTab}
            onChangeTab={setAccountTab}
            wallet={wallet}
            orders={myOrders}
            refundRequests={myRefundRequests}
            certificates={myCertificates}
            settings={settings}
            onSignIn={() => handleSignIn('google')}
            onOpenPhoneOtp={() => void handleSignIn('phone')}
            onSignOut={handleSignOut}
            onOpenCheckout={handleOpenBookCheckout}
            onOpenReaderWithToken={(code) => handleOpenTokenReader(code)}
            onOpenCourse={(courseId) => {
              setSelectedCourseId(courseId);
              setActiveView('courses');
            }}
            onNavigateServices={(target) => setActiveView(target)}
            onOpenRefundForOrder={(orderId) => {
              setSelectedRefundOrderId(orderId);
              setActiveView('refund');
            }}
            onOpenCertificatePortal={(certId) => {
              setInitialCertId(certId ?? '');
              setActiveView('certificates');
            }}
            onOpenPolicy={(mode) => {
              setSelectedRefundOrderId('');
              setActiveView(mode);
            }}
          />
          </>
        )}

        {(activeView === 'terms' || activeView === 'refund') && (
          <PolicyPages
            mode={activeView}
            user={user}
            orders={myOrders}
            refundRequests={myRefundRequests}
            settings={settings}
            initialOrderId={selectedRefundOrderId}
            onSwitchMode={(mode) => setActiveView(mode)}
            onBackHome={() => setActiveView('storefront')}
            onOpenMyOrders={() => {
              setAccountTab('orders');
              setActiveView('account');
            }}
            onSignIn={() => handleSignIn('google')}
          />
        )}

        {activeView === 'reader' && (
          <PdfReader
            user={user}
            myDeviceChangeRequests={myDeviceChangeRequests}
            initialToken={readerToken}
            initialSampleMode={readerSampleMode}
            initialPage={readerInitialPage}
            initialBookId={readerBookId}
            freeBooks={{
              [BOOK_ITEM_ID]: Boolean(settings.isFree),
              [SOFTWARE_BOOK_ITEM_ID]: Boolean(softwareSettings.isFree),
              [IPHONE_BOOK_ITEM_ID]: Boolean(iphoneSettings.isFree),
            }}
            onSignIn={() => void handleSignIn('google')}
            onBuyBook={(bookId) => handleOpenBookCheckout(bookId)}
            onBackToStore={handleAppBack}
          />
        )}

        {activeView === 'admin' && isAdmin && user && (
          <>
            <div className="bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 lg:px-10 py-2">
              <div className="max-w-[1600px] w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing
                    className={`w-4 h-4 shrink-0 ${
                      adminAlertsEnabled && notifPerm === 'granted'
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  />
                  <span className="font-medium truncate">
                    অর্ডার স্ক্রিন নোটিফিকেশন:{' '}
                    <strong className="text-white">
                      {!adminAlertsEnabled
                        ? 'বন্ধ আছে'
                        : notifPerm === 'granted'
                        ? 'চালু আছে (মিনিমাইজ অবস্থাতেও দেখাবে)'
                        : notifPerm === 'denied'
                        ? 'ব্রাউজারে ব্লক করা (শুধু সাউন্ড ও ইন-অ্যাপ অ্যালার্ট)'
                        : notifPerm === 'unsupported'
                        ? 'শুধু সাউন্ড ও ইন-অ্যাপ অ্যালার্ট'
                        : 'অনুমতি বাকি — Allow চাপুন'}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {notifPerm === 'default' && (
                    <button
                      type="button"
                      onClick={() => void handleEnableBrowserNotif()}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                    >
                      Allow নোটিফিকেশন
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleTestAdminAlert()}
                    className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
                  >
                    টেস্ট অ্যালার্ট
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleAdminAlerts()}
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-200 font-semibold cursor-pointer"
                  >
                    {adminAlertsEnabled ? 'মিউট করুন' : 'চালু করুন'}
                  </button>
                </div>
              </div>
            </div>
            <AdminDashboard
            user={user}
            settings={settings}
            softwareSettings={softwareSettings}
            iphoneSettings={iphoneSettings}
            siteContent={siteContent}
            inspirationConfig={inspirationConfig}
            remindersConfig={remindersConfig}
            initialTab={adminTab}
            onTabChange={setAdminTab}
            liveOrders={adminOrders}
            liveRefundRequests={adminRefundRequests}
            liveTrainingApps={adminTrainingApps}
            liveChatThreads={adminChatThreads}
            liveDeviceChangeRequests={adminDeviceChangeRequests}
            onSettingsSaved={setSettings}
            onSoftwareSettingsSaved={setSoftwareSettings}
            onIphoneSettingsSaved={setIphoneSettings}
            onSiteContentSaved={setSiteContent}
            onInspirationSaved={setInspirationConfig}
            onRemindersSaved={setRemindersConfig}
            onNoticesChanged={refreshPublishedNotices}
            onPreviewReaderWithToken={(code) => handleOpenTokenReader(code)}
          />
          </>
        )}
      </main>

      {activeView !== 'reader' && activeView !== 'hishabdesk' && (
        <footer className="hidden md:block bg-[#0B1F4D] text-blue-100 border-t border-blue-900">
          <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 pt-8 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={brandLogoImg}
                  alt="Al Amin Hardware Academy Logo"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover border border-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-white text-sm">
                    {siteContent.footerTitle}
                  </p>
                  <p className="text-blue-200/80 mt-0.5">
                    {siteContent.footerTagline}
                  </p>
                  <p className="text-blue-200/70 text-[11px] mt-0.5 font-mono">
                    Official Web Portal: UnlockA2Z (https://unlocka2z.pages.dev)
                  </p>
                </div>
              </div>
              {(() => {
                const contact = formatSupportContact(
                  settings.whatsappNumber,
                  'আসসালামু আলাইকুম স্যার, Al Amin Hardware Academy সম্পর্কে কথা বলতে চাচ্ছি।'
                );
                return (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <a
                      href={contact.telHref}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white font-mono font-semibold rounded"
                    >
                      <Phone className="w-3.5 h-3.5 text-blue-300" />
                      <span>{t.nav.call}: {contact.displayNumber}</span>
                    </a>
                    <a
                      href={contact.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-semibold rounded"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t.nav.whatsapp}: {contact.displayNumber}</span>
                    </a>
                  </div>
                );
              })()}
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-blue-200">
              <button
                type="button"
                onClick={() => handleOpenSample(1)}
                className="hover:text-white cursor-pointer"
              >
                {t.home.freeSampleFooter}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('shop')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.shop}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('training')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.training}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('courses')}
                className="hover:text-white cursor-pointer"
              >
                {t.home.videoCourses}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('remote')}
                className="hover:text-white cursor-pointer"
              >
                {t.home.remoteService}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('tools')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.tools}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('certificates')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.verifyCert}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountTab('wallet');
                  setActiveView('account');
                }}
                className="hover:text-white cursor-pointer"
              >
                {t.home.accountWalletFooter}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountTab('orders');
                  setActiveView('account');
                }}
                className="hover:text-white cursor-pointer"
              >
                {t.home.myOrdersFooter}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRefundOrderId('');
                  setActiveView('refund');
                }}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.refundPolicy}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('terms')}
                className="hover:text-white cursor-pointer"
              >
                {t.nav.termsConditions}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('orders');
                    setActiveView('admin');
                  }}
                  className="hover:text-white font-semibold cursor-pointer"
                >
                  {t.nav.sellerAdmin}
                </button>
              )}
            </div>
          </div>
          <div className="border-t border-blue-900/70">
            <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-blue-200/80">
              <p>
                © {new Date().getFullYear()} {siteContent.brandFullName} ·{' '}
                {siteContent.founderName}. All Rights Reserved.
              </p>
              <p>{siteContent.footerCopyrightLine}</p>
            </div>
          </div>
        </footer>
      )}

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        user={user}
        wallet={wallet}
        settings={settings}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onSignIn={() => handleSignIn('google')}
        onGoToWallet={() => {
          setCartOpen(false);
          setAccountTab('wallet');
          setActiveView('account');
        }}
        onSuccessOrder={() => {
          setCartOpen(false);
          setAccountTab('orders');
          setActiveView('account');
        }}
      />

      {checkoutItem && (
        <CheckoutModal
          isOpen={Boolean(checkoutItem)}
          onClose={() => setCheckoutItem(null)}
          item={checkoutItem}
          settings={settings}
          user={user}
          wallet={wallet}
          onSignIn={handleSignIn}
          onOpenWallet={() => {
            setAccountTab('wallet');
            setActiveView('account');
          }}
          onOrderSubmitted={() => {
            setAccountTab('orders');
            setActiveView('account');
          }}
          onOpenPolicy={(mode) => {
            setCheckoutItem(null);
            setSelectedRefundOrderId('');
            setActiveView(mode);
          }}
        />
      )}

      {activeView !== 'reader' && activeView !== 'hishabdesk' && (
        <SupportChatWidget
          user={user}
          isAdmin={isAdmin}
          isAdminView={activeView === 'admin'}
          isOpen={isChatOpen}
          onToggleOpen={setIsChatOpen}
          onSignIn={() => handleSignIn('google')}
          onOpenAdminChat={() => {
            setAdminTab('chat');
            setActiveView('admin');
          }}
          whatsappNumber={settings.whatsappNumber}
          bookPriceBdt={settings.priceBdt}
        />
      )}

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        pendingEmailLinkCompletion={pendingEmailLinkCompletion}
        user={user}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingEmailLinkCompletion(false);
        }}
        onVerifiedSuccess={() => {
          setPendingEmailLinkCompletion(false);
          if (auth.currentUser) {
            setUser(auth.currentUser);
            setAuthRevision((r) => r + 1);
          }
        }}
      />

      <NoticeBoardModal
        isOpen={noticeBoardOpen}
        notices={activeNotices}
        onClose={() => setNoticeBoardOpen(false)}
        onNavigate={(target) => {
          if (target === 'account') {
            setAccountTab('orders');
            setActiveView('account');
          } else if (target) {
            setActiveView(target);
          }
        }}
      />

      <InspirationModal
        isOpen={inspirationModalOpen}
        config={inspirationConfig}
        onClose={handleDismissInspiration}
        onSkip={handleDismissInspiration}
      />

      <ContactChannelModal
        isOpen={contactModalOpen}
        whatsappNumber={settings.whatsappNumber}
        onClose={() => setContactModalOpen(false)}
        onOpenLiveChat={() => {
          setContactModalOpen(false);
          setIsChatOpen(true);
        }}
      />

      <ReminderToast
        reminder={activeReminderToast}
        onAction={handleReminderAction}
        onDismiss={() => setActiveReminderToast(null)}
      />

      {isAdmin && adminAlertToast && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-4 right-3 left-3 sm:left-auto sm:right-6 sm:w-[370px] z-[95] bg-white border-2 border-rose-500 rounded-2xl shadow-[0_18px_50px_-15px_rgba(159,18,57,0.4)] overflow-hidden"
        >
          <div className="bg-rose-600 text-white px-4 py-1.5 text-[11px] font-bold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <BellRing className="w-3.5 h-3.5" />
              Admin লাইভ অ্যালার্ট
            </span>
            <button
              type="button"
              onClick={() => setAdminAlertToast(null)}
              aria-label="Close alert"
              className="p-0.5 rounded hover:bg-white/20 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-4 space-y-2">
            <p className="text-sm font-bold text-[#0B1F4D] leading-snug">
              {adminAlertToast.title}
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              {adminAlertToast.body}
            </p>
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetTab = adminAlertToast.tab;
                  setAdminAlertToast(null);
                  setAdminTab(targetTab);
                  setActiveView('admin');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
              >
                <span>এখনই দেখুন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setAdminAlertToast(null)}
                className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 text-xs font-medium cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {exitToastVisible && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-full bg-slate-900/95 text-white text-xs font-medium shadow-lg whitespace-nowrap pointer-events-none"
        >
          অ্যাপ থেকে বের হতে আবার Back চাপুন
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
