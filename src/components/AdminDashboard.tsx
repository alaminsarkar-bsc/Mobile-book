import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  GraduationCap,
  ImagePlus,
  KeyRound,
  Laptop,
  Link2,
  ListVideo,
  Loader2,
  MessageSquare,
  MonitorSmartphone,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  Unlink,
  Video,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  adminAdjustWalletBalance,
  approveDeviceChangeRequestAdmin,
  approveOrderAndIssueToken,
  batchImportCoursePlaylist,
  buildRefundApplicationUrl,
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
  detachTokenDeviceAdmin,
  fetchAllCoursesAdmin,
  fetchAllRemoteServicesAdmin,
  fetchAllStoreProductsAdmin,
  fetchCourseLessons,
  markOrderServiceFailed,
  markSupportThreadRead,
  mintManualToken,
  rejectAndRefundTrainingAppAdmin,
  rejectDeviceChangeRequestAdmin,
  rejectOrder,
  resolveRefundRequestAdmin,
  saveCourse,
  saveCourseLesson,
  saveRemoteService,
  saveStoreProduct,
  saveStoreSettings,
  seedStarterCoursesAdmin,
  seedStarterRemoteServicesAdmin,
  seedStarterStoreProductsAdmin,
  sendSupportMessage,
  subscribeToAdminDeviceChangeRequests,
  subscribeToAdminOrders,
  subscribeToAdminRefundRequests,
  subscribeToAdminSupportThreads,
  subscribeToAdminTokens,
  subscribeToAdminTrainingApplications,
  subscribeToAdminWallets,
  subscribeToThreadMessages,
  toggleAccessTokenStatus,
  updateProductOrderStatusAdmin,
  updateRemoteOrderStatus,
  updateTokenBookAccessAdmin,
  updateTrainingApplicationStatus,
} from '../services/storeService';
import {
  BOOK_ITEM_ID,
  BOTH_BOOKS_ITEM_ID,
  SCHEMA_LIMITS,
  SOFTWARE_BOOK_ITEM_ID,
  SOFTWARE_PDF_ASSET_URL,
  type AccessScope,
  type AccessTokenRecord,
  type BookAccessTarget,
  type CourseLessonRecord,
  type CourseRecord,
  type DeviceChangeRequestRecord,
  type DeviceType,
  type OrderCategory,
  type OrderRecord,
  type OrderStatus,
  type ProductCategory,
  type ProductDeliveryType,
  type ProductStockStatus,
  type RefundRequestRecord,
  type RemotePlatform,
  type RemoteServiceRecord,
  type StoreProductRecord,
  type StoreSettings,
  type SupportMessageRecord,
  type SupportThreadRecord,
  type TrainingApplicationRecord,
  type TrainingPaymentStatus,
  type TrainingStatus,
  type WalletRecord,
} from '../types/bookStore';

export type AdminTab =
  | 'orders'
  | 'training'
  | 'chat'
  | 'refunds'
  | 'courses'
  | 'remote'
  | 'shop'
  | 'wallets'
  | 'tokens'
  | 'devices'
  | 'settings';

interface AdminDashboardProps {
  user: User;
  settings: StoreSettings;
  softwareSettings: StoreSettings;
  initialTab?: AdminTab;
  liveOrders?: OrderRecord[];
  liveRefundRequests?: RefundRequestRecord[];
  liveTrainingApps?: TrainingApplicationRecord[];
  liveChatThreads?: SupportThreadRecord[];
  liveDeviceChangeRequests?: DeviceChangeRequestRecord[];
  onSettingsSaved: (next: StoreSettings) => void;
  onSoftwareSettingsSaved: (next: StoreSettings) => void;
  onPreviewReaderWithToken: (tokenCode: string) => void;
}

const ADMIN_CUSTOM_GREETING_KEY = 'alamin_admin_custom_greeting';
const DEFAULT_ADMIN_AUTO_GREETING =
  'আসসালামু আলাইকুম {name} ভাই! Al Amin Hardware Academy-তে আপনাকে স্বাগতম। ১ মাসের লাইভ শপ ট্রেনিং, বই বা রিমোট সার্ভিস—কীভাবে সাহায্য করতে পারি বলুন?';

const ChatUserAvatar: React.FC<{
  photoUrl?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'student' | 'admin';
}> = ({ photoUrl, name, size = 'md', tone = 'student' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const sizeClass =
    size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
      ? 'w-10 h-10 text-sm'
      : 'w-9 h-9 text-xs';

  const initial = (name || 'S').trim().charAt(0).toUpperCase() || 'S';

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full font-bold inline-flex items-center justify-center shrink-0 border ${
        tone === 'admin'
          ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
          : 'bg-blue-100 text-[#0B1F4D] border-blue-200'
      }`}
    >
      {initial}
    </span>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  settings,
  softwareSettings,
  initialTab = 'orders',
  liveOrders,
  liveRefundRequests,
  liveTrainingApps,
  liveChatThreads,
  liveDeviceChangeRequests,
  onSettingsSaved,
  onSoftwareSettingsSaved,
  onPreviewReaderWithToken,
}) => {
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [localOrders, setLocalOrders] = useState<OrderRecord[]>([]);
  const [localRefundRequests, setLocalRefundRequests] = useState<
    RefundRequestRecord[]
  >([]);
  const [tokens, setTokens] = useState<AccessTokenRecord[]>([]);
  const [wallets, setWallets] = useState<WalletRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [remoteServices, setRemoteServices] = useState<RemoteServiceRecord[]>(
    []
  );
  const [storeProducts, setStoreProducts] = useState<StoreProductRecord[]>([]);
  const [localTrainingApps, setLocalTrainingApps] = useState<
    TrainingApplicationRecord[]
  >([]);
  const [localChatThreads, setLocalChatThreads] = useState<
    SupportThreadRecord[]
  >([]);
  const [localDeviceChangeRequests, setLocalDeviceChangeRequests] = useState<
    DeviceChangeRequestRecord[]
  >([]);
  const [deviceReqNotes, setDeviceReqNotes] = useState<Record<string, string>>(
    {}
  );
  const [processingDeviceReqId, setProcessingDeviceReqId] = useState<
    string | null
  >(null);

  const orders = liveOrders ?? localOrders;
  const refundRequests = liveRefundRequests ?? localRefundRequests;
  const trainingApps = liveTrainingApps ?? localTrainingApps;
  const chatThreads = liveChatThreads ?? localChatThreads;
  const deviceChangeRequests =
    liveDeviceChangeRequests ?? localDeviceChangeRequests;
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

  // Orders & Training filter & actions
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
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Course management state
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

  // Lesson & Playlist management state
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

  // Remote service management state
  const [editingServiceId, setEditingServiceId] = useState<string | undefined>(
    undefined
  );
  const [servicePlatform, setServicePlatform] =
    useState<RemotePlatform>('android');
  const [serviceTitle, setServiceTitle] = useState('');
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceModels, setServiceModels] = useState('');
  const [servicePrice, setServicePrice] = useState('500');
  const [serviceTime, setServiceTime] = useState('20–45 Minutes');
  const [serviceImageUrl, setServiceImageUrl] = useState('');
  const [uploadingServiceImage, setUploadingServiceImage] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState(true);
  const [savingService, setSavingService] = useState(false);

  // Shop / Software & Hardware Product state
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
  const [productImageUrl, setProductImageUrl] = useState('');
  const [uploadingProductImage, setUploadingProductImage] = useState(false);
  const [productPublished, setProductPublished] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);

  // Wallet admin controls
  const [walletDraftAmounts, setWalletDraftAmounts] = useState<
    Record<string, string>
  >({});
  const [updatingWalletUid, setUpdatingWalletUid] = useState<string | null>(
    null
  );

  // Manual Token Minting
  const [mintLabel, setMintLabel] = useState('');
  const [mintMaxViews, setMintMaxViews] = useState('100');
  const [mintScope, setMintScope] = useState<AccessScope>('book');
  const [mintBookId, setMintBookId] = useState<BookAccessTarget>(BOOK_ITEM_ID);
  const [mintCourseId, setMintCourseId] = useState('');
  const [minting, setMinting] = useState(false);
  const [mintedCode, setMintedCode] = useState('');
  const [tokenActionCode, setTokenActionCode] = useState<string | null>(null);

  // Hardware Book & Unified Merchant Settings Editor
  const [formSettings, setFormSettings] = useState<
    Omit<StoreSettings, 'updatedAt'>
  >({
    bookTitle: settings.bookTitle,
    bookSubtitle: settings.bookSubtitle,
    priceBdt: settings.priceBdt,
    regularPriceBdt: settings.regularPriceBdt,
    bkashNumber: settings.bkashNumber,
    nagadNumber: settings.nagadNumber,
    rocketNumber: settings.rocketNumber,
    bankDetails: settings.bankDetails,
    whatsappNumber: settings.whatsappNumber,
    paymentInstructions: settings.paymentInstructions,
    isAvailable: settings.isAvailable,
    comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
  });
  const [priceBdtInput, setPriceBdtInput] = useState(String(settings.priceBdt));
  const [regularPriceBdtInput, setRegularPriceBdtInput] = useState(
    String(settings.regularPriceBdt)
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // Book 02: Software Repair PDF Settings Editor
  const [swFormSettings, setSwFormSettings] = useState({
    bookTitle: softwareSettings.bookTitle,
    bookSubtitle: softwareSettings.bookSubtitle,
    isAvailable: softwareSettings.isAvailable,
  });
  const [swPriceInput, setSwPriceInput] = useState(
    String(softwareSettings.priceBdt)
  );
  const [swRegularPriceInput, setSwRegularPriceInput] = useState(
    String(softwareSettings.regularPriceBdt)
  );
  const [savingSwSettings, setSavingSwSettings] = useState(false);
  const [swSettingsSavedMsg, setSwSettingsSavedMsg] = useState('');

  const [actionError, setActionError] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Database Clear / Cleanup state
  const [clearChoices, setClearChoices] = useState({
    orders: true,
    tokens: true,
    wallets: true,
    refundRequests: true,
    trainingApplications: false,
    courses: false,
    remoteServices: false,
    storeProducts: false,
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
      nagadNumber: settings.nagadNumber,
      rocketNumber: settings.rocketNumber,
      bankDetails: settings.bankDetails,
      whatsappNumber: settings.whatsappNumber,
      paymentInstructions: settings.paymentInstructions,
      isAvailable: settings.isAvailable,
      comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
    });
    setPriceBdtInput(String(settings.priceBdt));
    setRegularPriceBdtInput(String(settings.regularPriceBdt));
  }, [settings]);

  useEffect(() => {
    setSwFormSettings({
      bookTitle: softwareSettings.bookTitle,
      bookSubtitle: softwareSettings.bookSubtitle,
      isAvailable: softwareSettings.isAvailable,
    });
    setSwPriceInput(String(softwareSettings.priceBdt));
    setSwRegularPriceInput(String(softwareSettings.regularPriceBdt));
  }, [softwareSettings]);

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
    const unsubWallets = subscribeToAdminWallets(setWallets);
    void fetchAllCoursesAdmin().then(setCourses);
    void fetchAllRemoteServicesAdmin().then(setRemoteServices);
    void fetchAllStoreProductsAdmin().then(setStoreProducts);
    return () => {
      unsubOrders?.();
      unsubRefunds?.();
      unsubTraining?.();
      unsubChat?.();
      unsubDeviceReqs?.();
      unsubTokens();
      unsubWallets();
    };
  }, [
    liveOrders === undefined,
    liveRefundRequests === undefined,
    liveTrainingApps === undefined,
    liveChatThreads === undefined,
    liveDeviceChangeRequests === undefined,
  ]);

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
    const unsub = subscribeToThreadMessages(
      selectedChatThread.userUid,
      setChatMessages
    );
    return unsub;
  }, [tab, selectedChatThread]);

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
    const totalActionCount =
      pendingOrders.length +
      pendingTrainingCount +
      pendingRefundCount +
      unreadChatCount +
      pendingDeviceChangeCount;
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
      totalActionCount,
    };
  }, [
    orders,
    tokens,
    refundRequests,
    trainingApps,
    chatThreads,
    deviceChangeRequests,
  ]);

  const filteredTrainingApps = useMemo(() => {
    if (trainingFilter === 'all') return trainingApps;
    return trainingApps.filter((a) => a.status === trainingFilter);
  }, [trainingApps, trainingFilter]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (categoryFilter !== 'all' && o.orderCategory !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q) ||
        o.buyerPhone.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q) ||
        o.deviceInfo.toLowerCase().includes(q) ||
        o.transactionId.toLowerCase().includes(q) ||
        o.senderNumber.toLowerCase().includes(q) ||
        o.accessTokenCode.toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, categoryFilter, searchTerm]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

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
      if (selectedChatUid === threadUid) {
        setSelectedChatUid('');
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete conversation.'
      );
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

  // ==================== COURSE & PLAYLIST HANDLERS ====================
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
        priceBdt: Number(coursePrice),
        regularPriceBdt: Number(courseRegularPrice),
        durationLabel: courseDuration,
        previewVideoUrl: coursePreviewUrl,
        lessonSummaries: courseSummariesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        isPublished: coursePublished,
      });
      resetCourseForm();
      const updated = await fetchAllCoursesAdmin();
      setCourses(updated);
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
      const updated = await fetchAllCoursesAdmin();
      setCourses(updated);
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
      const list = await fetchCourseLessons(selectedCourseForLessons.id, true);
      setCourseLessons(list);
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
      const updated = await fetchAllCoursesAdmin();
      setCourses(updated);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load starter courses.'
      );
    } finally {
      setSeeding(false);
    }
  };

  // ==================== REMOTE SERVICE HANDLERS ====================
  const resetServiceForm = () => {
    setEditingServiceId(undefined);
    setServicePlatform('android');
    setServiceTitle('');
    setServiceDesc('');
    setServiceModels('');
    setServicePrice('500');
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
      const compressed = await compressImageFileToDataUrl(file);
      setServiceImageUrl(compressed);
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
        priceBdt: Number(servicePrice),
        estimatedTime: serviceTime,
        isAvailable: serviceAvailable,
        imageUrl: serviceImageUrl,
      });
      resetServiceForm();
      const updated = await fetchAllRemoteServicesAdmin();
      setRemoteServices(updated);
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
    setServicePrice(String(svc.priceBdt));
    setServiceTime(svc.estimatedTime);
    setServiceImageUrl(svc.imageUrl ?? '');
    setServiceAvailable(svc.isAvailable);
  };

  const handleDeleteRemoteService = async (serviceId: string) => {
    setActionError('');
    try {
      await deleteRemoteService(serviceId);
      const updated = await fetchAllRemoteServicesAdmin();
      setRemoteServices(updated);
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
      const updated = await fetchAllRemoteServicesAdmin();
      setRemoteServices(updated);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load starter services.'
      );
    } finally {
      setSeeding(false);
    }
  };

  // ==================== SHOP & SOFTWARE PRODUCT HANDLERS ====================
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
    setProductImageUrl('');
    setProductPublished(true);
  };

  const handleProductImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError('');
    setUploadingProductImage(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setProductImageUrl(compressed);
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
    setSavingProduct(true);
    try {
      await saveStoreProduct({
        id: editingProductId,
        productCategory,
        title: productTitle,
        subtitle: productSubtitle,
        brand: productBrand,
        deliveryType: productDeliveryType,
        priceBdt: Number(productPrice),
        regularPriceBdt: Number(productRegularPrice),
        stockStatus: productStockStatus,
        imageUrl: productImageUrl,
        isPublished: productPublished,
      });
      resetProductForm();
      setStoreProducts(await fetchAllStoreProductsAdmin());
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to save shop product.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleEditStoreProduct = (p: StoreProductRecord) => {
    setEditingProductId(p.id);
    setProductCategory(p.productCategory);
    setProductTitle(p.title);
    setProductSubtitle(p.subtitle);
    setProductBrand(p.brand);
    setProductDeliveryType(p.deliveryType);
    setProductPrice(String(p.priceBdt));
    setProductRegularPrice(String(p.regularPriceBdt));
    setProductStockStatus(p.stockStatus);
    setProductImageUrl(p.imageUrl ?? '');
    setProductPublished(p.isPublished);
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

  // ==================== WALLET ADMIN HANDLERS ====================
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

  // ==================== TOKENS & SETTINGS HANDLERS ====================
  const handleMintManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setMinting(true);
    setMintedCode('');
    try {
      const targetCourseId =
        mintScope === 'course'
          ? mintCourseId
          : mintScope === 'book' && mintBookId === BOTH_BOOKS_ITEM_ID
          ? BOTH_BOOKS_ITEM_ID
          : mintScope === 'book' && mintBookId === SOFTWARE_BOOK_ITEM_ID
          ? SOFTWARE_BOOK_ITEM_ID
          : '';
      const code = await mintManualToken({
        label: mintLabel,
        maxViews: parseInt(mintMaxViews, 10) || 100,
        adminUid: user.uid,
        accessScope: mintScope,
        courseId: targetCourseId,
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

  const handleToggleTokenBothBooks = async (token: AccessTokenRecord) => {
    setActionError('');
    setTokenActionCode(token.tokenCode);
    try {
      const currentlyBoth = token.courseId === BOTH_BOOKS_ITEM_ID;
      await updateTokenBookAccessAdmin(
        token.tokenCode,
        currentlyBoth ? '' : BOTH_BOOKS_ITEM_ID
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update token book access.'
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

  const handleDetachTokenDevice = async (tokenCode: string, slot: DeviceType) => {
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
        err instanceof Error ? err.message : 'Failed to delete device change request.'
      );
    } finally {
      setProcessingDeviceReqId(null);
    }
  };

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
      setClearConfirmText('');
      setClearResultMsg(
        `Database cleared: ${res.ordersDeleted} orders, ${res.tokensDeleted} tokens, ${res.walletsDeleted} wallets, ${res.refundRequestsDeleted} refunds, ${res.trainingApplicationsDeleted} training apps, ${res.coursesDeleted} courses, ${res.remoteServicesDeleted} remote services, ${res.storeProductsDeleted} shop products deleted.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to clear selected data.'
      );
    } finally {
      setClearingDb(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setSettingsSavedMsg('');

    const parsedPrice = Number(priceBdtInput.trim());
    if (
      priceBdtInput.trim() === '' ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < SCHEMA_LIMITS.priceBdt.min ||
      parsedPrice > SCHEMA_LIMITS.priceBdt.max
    ) {
      setActionError(
        `Please enter a valid Book Selling Price between ৳${SCHEMA_LIMITS.priceBdt.min} and ৳${SCHEMA_LIMITS.priceBdt.max.toLocaleString()}.`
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

    const payload: Omit<StoreSettings, 'updatedAt'> = {
      ...formSettings,
      priceBdt: Math.round(parsedPrice),
      regularPriceBdt: Math.round(parsedRegular),
    };

    setSavingSettings(true);
    try {
      const saved = await saveStoreSettings(payload);
      onSettingsSaved(saved);
      setPriceBdtInput(String(saved.priceBdt));
      setRegularPriceBdtInput(String(saved.regularPriceBdt));
      setSettingsSavedMsg(
        `Settings saved! Live book price is now ৳${saved.priceBdt.toLocaleString()}.`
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

    const parsedPrice = Number(swPriceInput.trim());
    if (
      swPriceInput.trim() === '' ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice < SCHEMA_LIMITS.priceBdt.min ||
      parsedPrice > SCHEMA_LIMITS.priceBdt.max
    ) {
      setActionError(
        `Please enter a valid Software Book Selling Price between ৳${SCHEMA_LIMITS.priceBdt.min} and ৳${SCHEMA_LIMITS.priceBdt.max.toLocaleString()}.`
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

    const payload: Omit<StoreSettings, 'updatedAt'> = {
      bookTitle: swFormSettings.bookTitle,
      bookSubtitle: swFormSettings.bookSubtitle,
      priceBdt: Math.round(parsedPrice),
      regularPriceBdt: Math.round(parsedRegular),
      bkashNumber: formSettings.bkashNumber,
      nagadNumber: formSettings.nagadNumber,
      rocketNumber: formSettings.rocketNumber,
      bankDetails: formSettings.bankDetails,
      whatsappNumber: formSettings.whatsappNumber,
      paymentInstructions: formSettings.paymentInstructions,
      isAvailable: swFormSettings.isAvailable,
    };

    setSavingSwSettings(true);
    try {
      const saved = await saveStoreSettings(payload, 'software_book');
      onSoftwareSettingsSaved(saved);
      setSwPriceInput(String(saved.priceBdt));
      setSwRegularPriceInput(String(saved.regularPriceBdt));
      setSwSettingsSavedMsg(
        `Software Book settings saved! Live price is now ৳${saved.priceBdt.toLocaleString()}.`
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

  const buildDirectTokenUrl = (tokenCode: string) =>
    `${window.location.origin}${window.location.pathname}?token=${encodeURIComponent(tokenCode)}`;

  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1">
            Seller Control Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Deposits, Orders, Courses & Remote Desk
          </h1>
          <p className="text-sm text-slate-600">
            Approve wallet deposits, build course video playlists, manage remote
            Android/iPhone unlocks, and issue tokens.
          </p>
        </div>

        <div className="flex md:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'orders'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span>Orders</span>
            {kpis.pendingCount > 0 ? (
              <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                +{kpis.pendingCount}
              </span>
            ) : (
              <span className="font-mono text-xs opacity-75 tabular-nums">
                (0)
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('training')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'training'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Training</span>
            {kpis.pendingTrainingCount > 0 ? (
              <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                +{kpis.pendingTrainingCount}
              </span>
            ) : (
              <span className="font-mono text-xs opacity-75 tabular-nums">
                (0)
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'chat'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Live Chat</span>
            {kpis.unreadChatCount > 0 ? (
              <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                +{kpis.unreadChatCount}
              </span>
            ) : (
              <span className="font-mono text-xs opacity-75 tabular-nums">
                (0)
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('refunds')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'refunds'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <RefreshCcw className="w-4 h-4" />
            <span>Refunds</span>
            {kpis.pendingRefundCount > 0 ? (
              <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                +{kpis.pendingRefundCount}
              </span>
            ) : (
              <span className="font-mono text-xs opacity-75 tabular-nums">
                (0)
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('wallets')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'wallets'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>Wallets ({wallets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('courses')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'courses'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>Courses ({courses.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('remote')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'remote'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <MonitorSmartphone className="w-4 h-4" />
            <span>Remote ({remoteServices.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'shop'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Shop &amp; Software ({storeProducts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('tokens')}
            className={`min-h-[40px] shrink-0 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'tokens'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Tokens ({tokens.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('devices')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'devices'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Device Requests</span>
            {kpis.pendingDeviceChangeCount > 0 ? (
              <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                +{kpis.pendingDeviceChangeCount}
              </span>
            ) : (
              <span className="font-mono text-xs opacity-75 tabular-nums">
                ({deviceChangeRequests.length})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'settings'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Cash / Bank Revenue
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            ৳{kpis.totalRevenue.toLocaleString()}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            if (kpis.pendingCount > 0) {
              setTab('orders');
              setOrderFilter('pending');
            } else if (kpis.pendingDeviceChangeCount > 0) {
              setTab('devices');
            } else if (kpis.pendingTrainingCount > 0) {
              setTab('training');
            } else if (kpis.unreadChatCount > 0) {
              setTab('chat');
            } else if (kpis.pendingRefundCount > 0) {
              setTab('refunds');
            }
          }}
          className={`text-left border rounded-md p-5 transition-colors cursor-pointer ${
            kpis.totalActionCount > 0
              ? 'bg-rose-50/70 border-rose-300 hover:bg-rose-50'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Pending New Actions
          </span>
          <span
            className={`text-2xl font-bold font-mono tabular-nums ${
              kpis.totalActionCount > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {kpis.totalActionCount > 0 ? `+${kpis.totalActionCount}` : '0'}
          </span>
          <span className="block text-[11px] text-slate-600 mt-1 font-mono tabular-nums">
            Ord {kpis.pendingCount} · Seat {kpis.pendingTrainingCount} · Chat{' '}
            {kpis.unreadChatCount} · Ref {kpis.pendingRefundCount} · Dev{' '}
            {kpis.pendingDeviceChangeCount}
          </span>
        </button>
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Approved / Completed
          </span>
          <span className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
            {kpis.paidCount}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-md p-5">
          <span className="block text-xs font-mono uppercase text-slate-500 mb-1">
            Active Tokens
          </span>
          <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {kpis.activeTokens}
          </span>
        </div>
      </div>

      {actionError && (
        <div className="mb-6 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-md px-4 py-3 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* TAB 1: UNIFIED ORDERS & WALLET DEPOSITS */}
      {tab === 'orders' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Types' },
                    { id: 'wallet', label: 'Wallet Deposit' },
                    { id: 'book', label: 'Book' },
                    { id: 'course', label: 'Video Course' },
                    { id: 'remote', label: 'Remote Service' },
                    { id: 'product', label: 'Shop / Software' },
                  ] as const
                ).map((cat) => {
                  const catPending = kpis.pendingByCategory[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>{cat.label}</span>
                      {catPending > 0 && (
                        <span className="font-mono text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                          +{catPending}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search TrxID, phone, model, name..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'all',
                  'pending',
                  'in_progress',
                  'approved',
                  'completed',
                  'service_failed',
                  'rejected',
                ] as const
              ).map((status) => {
                const statusBadge =
                  status === 'pending'
                    ? kpis.pendingCount
                    : status === 'in_progress'
                    ? kpis.inProgressRemoteCount
                    : 0;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                      orderFilter === status
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{status.replace('_', ' ')}</span>
                    {statusBadge > 0 && (
                      <span
                        className={`px-1 py-0.5 rounded text-[10px] tabular-nums leading-none ${
                          status === 'pending'
                            ? 'bg-rose-600 text-white'
                            : 'bg-blue-700 text-white'
                        }`}
                      >
                        {status === 'pending' ? `+${statusBadge}` : statusBadge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No matching orders found.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredOrders.map((order) => {
                const isPending = order.status === 'pending';
                const isInProgress = order.status === 'in_progress';
                const isApproved = order.status === 'approved';
                const isCompleted = order.status === 'completed';
                const isServiceFailed = order.status === 'service_failed';
                const isRejected = order.status === 'rejected';
                const isRemoteOrder = order.orderCategory === 'remote';
                const isProductOrder = order.orderCategory === 'product';
                const isWalletDeposit = order.orderCategory === 'wallet';
                const refundAppUrl = buildRefundApplicationUrl(order.id);
                const busy = processingOrderId === order.id;

                return (
                  <div
                    key={order.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                  >
                    <div className="space-y-2.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <span className="font-mono font-bold text-slate-900">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span className="font-mono uppercase text-blue-700 font-semibold">
                          {isWalletDeposit
                            ? 'Wallet Deposit'
                            : order.orderCategory === 'course'
                            ? 'Video Course'
                            : isRemoteOrder
                            ? 'Remote Service'
                            : isProductOrder
                            ? 'Shop / Software'
                            : 'PDF Book'}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={`font-mono uppercase font-semibold ${
                            isApproved || isCompleted
                              ? 'text-emerald-700'
                              : isInProgress
                              ? 'text-blue-700'
                              : isPending
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {order.status.replace('_', ' ')}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-500">
                          {order.createdAt?.toDate
                            ? order.createdAt.toDate().toLocaleString()
                            : 'Just now'}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {order.itemTitle}
                          {order.quantity && order.quantity > 1 && (
                            <span className="ml-2 font-mono text-xs text-blue-700 tabular-nums">
                              × {order.quantity} pcs
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 break-words">
                          <span className="font-semibold text-slate-800">
                            {order.buyerName}
                          </span>{' '}
                          (<span className="break-all">{order.buyerEmail}</span> · {order.buyerPhone})
                        </p>
                      </div>

                      {order.deviceInfo && (
                        <div className="bg-blue-50 border border-blue-200 rounded px-3 py-2 text-xs text-slate-800">
                          <strong className="font-mono text-[11px] uppercase text-blue-800">
                            {isProductOrder
                              ? 'Shipping / Activation Details: '
                              : 'Device & AnyDesk Info: '}
                          </strong>
                          <span className="font-medium">{order.deviceInfo}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                        <span>
                          METHOD:{' '}
                          <strong className="uppercase">
                            {order.paymentMethod}
                          </strong>
                        </span>
                        <span>
                          SENDER: <strong>{order.senderNumber}</strong>
                        </span>
                        <span>
                          TRXID:{' '}
                          <strong className="text-blue-700">
                            {order.transactionId}
                          </strong>
                        </span>
                        <span className="tabular-nums">
                          AMOUNT: <strong>৳{order.amountBdt}</strong>
                        </span>
                      </div>

                      {order.accessTokenCode && (
                        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
                          <span className="text-slate-500 font-mono">
                            ISSUED TOKEN:
                          </span>
                          <code className="font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                            {order.accessTokenCode}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(order.accessTokenCode)}
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            {copiedText === order.accessTokenCode ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Copy</span>
                          </button>
                          {order.orderCategory === 'book' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  buildDirectTokenUrl(order.accessTokenCode)
                                )
                              }
                              className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 cursor-pointer"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>Copy Direct Link</span>
                            </button>
                          )}
                        </div>
                      )}

                      {(isPending ||
                        isInProgress ||
                        (isApproved && !isWalletDeposit)) && (
                        <input
                          type="text"
                          maxLength={280}
                          value={orderNotes[order.id] ?? ''}
                          onChange={(e) =>
                            setOrderNotes({
                              ...orderNotes,
                              [order.id]: e.target.value,
                            })
                          }
                          placeholder={
                            isRemoteOrder
                              ? 'Note to buyer (e.g. Ready on AnyDesk / Failure reason)'
                              : 'Optional note to buyer'
                          }
                          className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      )}

                      {isServiceFailed && !isWalletDeposit && (
                        <div className="bg-rose-50 border border-rose-200 rounded px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                          <span className="text-rose-800 font-medium">
                            Service Failed — Refund Application Link Active
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(refundAppUrl)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-rose-300 rounded text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer"
                          >
                            {copiedText === refundAppUrl ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {copiedText === refundAppUrl
                                ? 'Refund Link Copied'
                                : 'Copy Refund Link'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isRemoteOrder ? (
                        <>
                          {!isInProgress &&
                            !isCompleted &&
                            !isServiceFailed && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleRemoteStatus(order, 'in_progress')
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                              >
                                {busy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Wrench className="w-3.5 h-3.5" />
                                )}
                                <span>Start Remote Work</span>
                              </button>
                            )}
                          {!isCompleted && !isServiceFailed && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleRemoteStatus(order, 'completed')
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Mark Completed</span>
                            </button>
                          )}
                        </>
                      ) : isProductOrder ? (
                        <>
                          {isPending && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleProductOrderStatus(order, 'approved')
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Verify &amp; Prepare</span>
                            </button>
                          )}
                          {!isInProgress &&
                            !isCompleted &&
                            !isServiceFailed &&
                            !isRejected && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleProductOrderStatus(
                                    order,
                                    'in_progress'
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                <span>Mark Active / Dispatched</span>
                              </button>
                            )}
                          {!isCompleted &&
                            !isServiceFailed &&
                            !isRejected && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleProductOrderStatus(
                                    order,
                                    'completed'
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Completed / Delivered</span>
                              </button>
                            )}
                        </>
                      ) : (
                        !isApproved &&
                        !isServiceFailed && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApproveOrder(order)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4" />
                              )}
                              <span>
                                {isWalletDeposit
                                  ? `Approve & Add ৳${order.amountBdt}`
                                  : order.orderCategory === 'course'
                                  ? 'Approve & Unlock Course'
                                  : settings.comboFreeBookEnabled
                                  ? 'Approve (Both Books Free)'
                                  : 'Approve & Issue Token'}
                              </span>
                            </button>

                            {order.orderCategory === 'book' &&
                              !settings.comboFreeBookEnabled && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleApproveOrder(order, true)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#062E2B] hover:bg-[#0A4742] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>Approve + 2nd Book Free</span>
                                </button>
                              )}
                          </div>
                        )
                      )}

                      {!isWalletDeposit &&
                        !isCompleted &&
                        !isServiceFailed &&
                        !isRejected && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleMarkServiceFailed(order)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                          >
                            <RefreshCcw className="w-3.5 h-3.5" />
                            <span>Service Failed (Refund Link)</span>
                          </button>
                        )}

                      {isPending && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRejectOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                      )}

                      {isApproved &&
                        order.orderCategory === 'book' &&
                        order.accessTokenCode && (
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewReaderWithToken(order.accessTokenCode)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-blue-700" />
                            <span>Test Token</span>
                          </button>
                        )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteOrder(order.id)}
                        title="Delete order / log"
                        className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: 1-MONTH LIVE PRACTICAL TRAINING ADMISSIONS */}
      {tab === 'training' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                1-Month Live Practical Shop Training Applications (Max 6 Seats /
                Batch)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                কাস্টমারের লাইভ ফোন দিয়ে ১ মাসের প্রশিক্ষণের জন্য{' '}
                <strong>৳২,০০০ সিট বুকিং ফি</strong> পেমেন্টসহ আবেদনকৃত
                ছাত্রদের তালিকা। TrxID যাচাই করে{' '}
                <strong>Verify Payment & Approve Seat</strong> দিন; ব্যাচ পূর্ণ
                হলে <strong>Reject & Refund ৳2,000 to Wallet</strong> চাপলে
                স্বয়ংক্রিয়ভাবে ছাত্রের ওয়ালেটে টাকা ফেরত যাবে।
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {(
                ['all', 'pending', 'approved', 'completed', 'rejected'] as const
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setTrainingFilter(status)}
                  className={`px-2.5 py-1 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                    trainingFilter === status
                      ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {filteredTrainingApps.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No training applications in this view yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {filteredTrainingApps.map((app) => {
                  const busy = processingTrainingId === app.id;
                  return (
                    <div
                      key={app.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                    >
                      <div className="space-y-2.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            #{app.id.slice(0, 8).toUpperCase()}
                          </span>
                          <span className="font-mono uppercase text-blue-700 font-semibold">
                            Shift: {app.preferredShift.replace('_', ' ')}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span
                            className={`font-mono uppercase font-semibold ${
                              app.status === 'approved' ||
                              app.status === 'completed'
                                ? 'text-emerald-700'
                                : app.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {app.status}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span
                            className={`font-mono uppercase font-semibold ${
                              app.paymentStatus === 'verified'
                                ? 'text-emerald-700'
                                : app.paymentStatus === 'refunded'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {app.paymentStatus === 'verified'
                              ? 'Payment Verified'
                              : app.paymentStatus === 'refunded'
                              ? 'Refunded to Wallet'
                              : 'Verify TrxID'}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-slate-500">
                            {app.createdAt?.toDate
                              ? app.createdAt.toDate().toLocaleString()
                              : 'Just now'}
                          </span>
                        </div>

                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {app.applicantName} · {app.applicantPhone}
                          </p>
                          <p className="text-xs text-slate-600 break-words">
                            <span className="break-all">
                              {app.applicantEmail}
                            </span>{' '}
                            · <strong>Address:</strong> {app.districtAddress}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono text-slate-700 bg-blue-50/60 border border-blue-200 rounded px-3 py-2">
                          <span className="tabular-nums">
                            FEE: <strong>৳{app.bookingFeeBdt.toLocaleString()}</strong>
                          </span>
                          <span>
                            METHOD:{' '}
                            <strong className="uppercase">
                              {app.paymentMethod}
                            </strong>
                          </span>
                          <span>
                            SENDER: <strong>{app.senderNumber || 'N/A'}</strong>
                          </span>
                          <span>
                            TRXID:{' '}
                            <strong className="text-blue-800">
                              {app.transactionId || 'N/A'}
                            </strong>
                          </span>
                        </div>

                        {app.seatConfirmationId && (
                          <div className="flex flex-wrap items-center gap-2 bg-emerald-50 border border-emerald-200 rounded px-3 py-2 text-xs">
                            <span className="font-mono text-emerald-800 font-semibold uppercase">
                              Seat ID:
                            </span>
                            <code className="font-mono font-extrabold text-[#0B1F4D]">
                              {app.seatConfirmationId}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopy(app.seatConfirmationId)
                              }
                              className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 font-semibold cursor-pointer"
                            >
                              {copiedText === app.seatConfirmationId ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        <div className="bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs space-y-1">
                          <p>
                            <strong>Experience Level:</strong>{' '}
                            <span className="font-mono uppercase text-slate-800">
                              {app.experienceLevel.replace('_', ' ')}
                            </span>
                          </p>
                          {app.motivationNote && (
                            <p className="text-slate-700">
                              <strong>Goal / Question:</strong>{' '}
                              {app.motivationNote}
                            </p>
                          )}
                          {app.adminNote && (
                            <p className="text-blue-800">
                              <strong>Admin Note:</strong> {app.adminNote}
                            </p>
                          )}
                        </div>

                        <input
                          type="text"
                          maxLength={280}
                          value={trainingNotes[app.id] ?? ''}
                          onChange={(e) =>
                            setTrainingNotes({
                              ...trainingNotes,
                              [app.id]: e.target.value,
                            })
                          }
                          placeholder="Batch start date, shop address & seat confirmation note..."
                          className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {app.status !== 'approved' &&
                          app.status !== 'completed' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleUpdateTrainingStatus(
                                  app,
                                  'approved',
                                  'verified'
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Verify Payment & Approve Seat</span>
                            </button>
                          )}

                        {app.status !== 'completed' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleUpdateTrainingStatus(
                                app,
                                'completed',
                                'verified'
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <span>Mark Completed</span>
                          </button>
                        )}

                        {app.paymentStatus !== 'refunded' &&
                          app.status !== 'completed' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleRejectAndRefundTraining(app)
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md cursor-pointer"
                            >
                              <Wallet className="w-3.5 h-3.5" />
                              <span>Reject & Refund ৳2,000 to Wallet</span>
                            </button>
                          )}

                        {app.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleUpdateTrainingStatus(
                                app,
                                'rejected',
                                app.paymentStatus
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject (Fake TrxID)</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteTrainingApp(app.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {lastIssuedSeatBanner && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-md px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{lastIssuedSeatBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setLastIssuedSeatBanner('')}
                className="text-xs underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: REAL-TIME LIVE CHAT INBOX */}
      {tab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Conversations List */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Student Live Chats ({chatThreads.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Unread threads: {kpis.unreadChatCount}
                </p>
              </div>
            </div>

            {chatThreads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No student chat messages yet. When a student sends a message via
                Live Chat, it appears here in real time.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 max-h-[580px] overflow-y-auto">
                {chatThreads.map((t) => {
                  const active = selectedChatThread?.userUid === t.userUid;
                  return (
                    <button
                      key={t.userUid}
                      type="button"
                      onClick={() => setSelectedChatUid(t.userUid)}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer flex items-start gap-3 ${
                        active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <ChatUserAvatar
                        photoUrl={t.userPhotoUrl}
                        name={t.userName}
                        size="md"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {t.userName}
                          </span>
                          {t.unreadByAdmin && (
                            <span className="font-mono text-[10px] uppercase bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded shrink-0">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-blue-700 truncate">
                          {t.topic}
                        </p>
                        <p className="text-xs text-slate-600 truncate">
                          {t.lastSenderRole === 'admin' ? 'You: ' : ''}
                          {t.lastMessage}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Active Thread & Reply Box */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col min-h-[500px] max-h-[680px]">
            {!selectedChatThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-sm text-slate-500">
                <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
                <span>Select a student conversation on the left to reply.</span>
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ChatUserAvatar
                      photoUrl={selectedChatThread.userPhotoUrl}
                      name={selectedChatThread.userName}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {selectedChatThread.userName}{' '}
                        <span className="text-xs font-normal text-slate-500 break-all">
                          ({selectedChatThread.userEmail})
                        </span>
                      </h3>
                      <p className="text-[11px] font-mono text-blue-700">
                        Topic: {selectedChatThread.topic}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void handleDeleteChatThread(selectedChatThread.userUid)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Chat</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60">
                  {chatMessages.map((msg) => {
                    const isMine = msg.senderRole === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex items-end gap-2 ${
                          isMine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {!isMine && (
                          <ChatUserAvatar
                            photoUrl={selectedChatThread.userPhotoUrl}
                            name={msg.senderName || selectedChatThread.userName}
                            size="sm"
                          />
                        )}
                        <div
                          className={`flex flex-col max-w-[78%] ${
                            isMine ? 'items-end' : 'items-start'
                          }`}
                        >
                          <span className="text-[10px] font-mono text-slate-500 mb-0.5 px-1">
                            {isMine ? 'You (Instructor)' : msg.senderName}
                          </span>
                          <div
                            className={`rounded-md px-3.5 py-2 text-xs sm:text-sm leading-relaxed break-words whitespace-pre-wrap ${
                              isMine
                                ? 'bg-[#0B1F4D] text-white'
                                : 'bg-white border border-slate-200 text-slate-800'
                            }`}
                          >
                            {msg.text}
                          </div>
                          {msg.createdAt?.toDate && (
                            <span className="text-[10px] text-slate-400 mt-0.5 px-1 tabular-nums">
                              {msg.createdAt.toDate().toLocaleString()}
                            </span>
                          )}
                        </div>
                        {isMine && (
                          <ChatUserAvatar
                            photoUrl={user.photoURL}
                            name={user.displayName || 'Al Amin'}
                            size="sm"
                            tone="admin"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Admin Auto-Greetings & Quick Reply Bar */}
                <div className="px-3.5 py-2.5 bg-blue-50/70 border-t border-slate-200 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0B1F4D]">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Auto-Greetings & Quick Replies:</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={sendingChatReply}
                        onClick={() =>
                          void sendAdminChatText(
                            formatGreetingForStudent(
                              autoGreetingTemplate,
                              selectedChatThread.userName
                            )
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-[11px] font-semibold rounded cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send Welcome Greeting</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingAutoGreeting((prev) => !prev)
                        }
                        className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-[11px] font-medium rounded cursor-pointer"
                      >
                        {editingAutoGreeting ? 'Cancel' : 'Edit Welcome'}
                      </button>
                    </div>
                  </div>

                  {editingAutoGreeting && (
                    <div className="flex flex-col sm:flex-row gap-2 bg-white p-2 rounded border border-blue-200">
                      <input
                        type="text"
                        maxLength={500}
                        value={autoGreetingTemplate}
                        onChange={(e) =>
                          setAutoGreetingTemplate(e.target.value)
                        }
                        placeholder="Use {name} for student name..."
                        className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAutoGreetingTemplate}
                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded cursor-pointer shrink-0"
                      >
                        Save Greeting
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      {
                        label: '৳২০,০০০ ফি ও ৳২,০০০ সিট বুকিং',
                        text: `ওয়ালাইকুম আসসালাম ${selectedChatThread.userName} ভাই। আমাদের ১ মাসের ফুল-প্র্যাকটিক্যাল শপ ট্রেনিং ফি মোট ৳২০,০০০। সিট কনফার্ম করতে ৳২,০০০ অ্যাডভান্স বুকিং দিয়ে Seat Confirmation ID ও Admit Pass পাবেন; বাকি ৳১৮,০০০ দোকানে এসে দেবেন।`,
                      },
                      {
                        label: 'TrxID চেকিং ও Seat ID',
                        text: `ধন্যবাদ ${selectedChatThread.userName} ভাই! আপনার পেমেন্ট TrxID যাচাই করা হচ্ছে। ভেরিফিকেশন শেষ হলেই আপনার Seat Confirmation ID (SEAT-XXXX-XXXX) ও Admit Pass অ্যাক্টিভ হয়ে যাবে।`,
                      },
                      {
                        label: `বই (৳${settings.priceBdt}) ও টোকেন হেল্প`,
                        text: `আসসালামু আলাইকুম ${selectedChatThread.userName} ভাই, আমাদের ৩০৮ পৃষ্ঠার হার্ডওয়্যার বইয়ের বর্তমান সেল মূল্য ৳${settings.priceBdt}। আপনার বইয়ের অর্ডার নম্বর বা TrxID দিন—আমি এখনই টোকেন চেক করে দিচ্ছি।`,
                      },
                      {
                        label: 'AnyDesk রিমোট রেডি',
                        text: `আসসালামু আলাইকুম ${selectedChatThread.userName} ভাই, আপনার ফোনের মডেল এবং AnyDesk ID পাঠান—আমি রিমোট সাপোর্ট শুরু করছি।`,
                      },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setChatReplyDraft(preset.text)}
                        className="px-2.5 py-1 bg-white hover:bg-blue-100 border border-blue-200 text-[#0B1F4D] text-[11px] font-medium rounded cursor-pointer transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleSendAdminChatReply}
                  className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.chatMessageText.min}
                    maxLength={SCHEMA_LIMITS.chatMessageText.max}
                    value={chatReplyDraft}
                    onChange={(e) => setChatReplyDraft(e.target.value)}
                    placeholder={`Reply to ${selectedChatThread.userName}...`}
                    className="flex-1 min-w-0 min-h-[42px] px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={sendingChatReply || !chatReplyDraft.trim()}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer shrink-0"
                  >
                    {sendingChatReply ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Send Reply</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB: REFUND APPLICATIONS (SERVICE FAILURE) */}
      {tab === 'refunds' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Service Failure Refund Applications
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              যেসব অর্ডার <strong>Service Failed</strong> হিসেবে চিহ্নিত করা
              হয়েছে, কাস্টমাররা Refund Application Link দিয়ে এখানে আবেদন করবেন।
              আপনি চাইলে সরাসরি <strong>Wallet-এ ব্যালেন্স ফেরত</strong> দিতে বা{' '}
              <strong>bKash/Nagad/Bank রিফান্ড</strong> অনুমোদন করতে পারবেন।
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {refundRequests.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No service-failure refund applications submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {refundRequests.map((req) => {
                  const busy = processingRefundId === req.orderId;
                  return (
                    <div
                      key={req.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900">
                            Order #{req.orderId.slice(0, 8).toUpperCase()}
                          </span>
                          <span className="font-mono uppercase text-blue-700 font-semibold">
                            Target: {req.refundTarget}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span
                            className={`font-mono uppercase font-semibold ${
                              req.status === 'approved'
                                ? 'text-emerald-700'
                                : req.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>

                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {req.itemTitle} · ৳{req.amountBdt}
                          </p>
                          <p className="text-xs text-slate-600 break-words">
                            {req.buyerName} (<span className="break-all">{req.buyerEmail}</span>)
                          </p>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs space-y-1">
                          <p>
                            <strong>Payout Details:</strong>{' '}
                            <span className="font-mono break-all">
                              {req.accountDetails}
                            </span>
                          </p>
                          <p className="text-slate-700">
                            <strong>Reason:</strong> {req.reason}
                          </p>
                          {req.adminNote && (
                            <p className="text-blue-800">
                              <strong>Admin Note:</strong> {req.adminNote}
                            </p>
                          )}
                        </div>

                        {req.status === 'pending' && (
                          <input
                            type="text"
                            maxLength={280}
                            value={refundNotes[req.orderId] ?? ''}
                            onChange={(e) =>
                              setRefundNotes({
                                ...refundNotes,
                                [req.orderId]: e.target.value,
                              })
                            }
                            placeholder="Optional admin note / refund TrxID"
                            className="w-full max-w-xl px-3 py-1.5 text-xs border border-slate-300 rounded"
                          />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {req.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolveRefund(req, 'approved', true)
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                            >
                              {busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Wallet className="w-3.5 h-3.5" />
                              )}
                              <span>Approve & Credit Wallet (৳{req.amountBdt})</span>
                            </button>
                            {req.refundTarget !== 'wallet' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleResolveRefund(
                                    req,
                                    'approved',
                                    false
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-md cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  Approve {req.refundTarget.toUpperCase()} Refund
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleResolveRefund(req, 'rejected', false)
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteRefund(req.orderId)}
                          className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMER WALLETS & APPROVED DEPOSIT BALANCES */}
      {tab === 'wallets' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Customer Wallet Balances (Deposit & Admin Control)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              কাস্টমাররা <strong>Account → Wallet</strong> থেকে bKash/Nagad/Rocket
              ডিপোজিট সাবমিট করলে{' '}
              <strong>Orders → Wallet Deposit</strong> থেকে অ্যাপ্রুভ করুন—ব্যালেন্স
              অটোমেটিক যোগ হয়ে যাবে। প্রয়োজনে এখান থেকে সরাসরিও ব্যালেন্স আপডেট করতে
              পারবেন।
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Updated</th>
                    <th className="py-3 px-4">Total Spent</th>
                    <th className="py-3 px-4">Current Balance</th>
                    <th className="py-3 px-4 text-right">Adjust Balance (৳)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {wallets.map((w) => {
                    const draft =
                      walletDraftAmounts[w.uid] ?? String(w.balanceBdt);
                    const busy = updatingWalletUid === w.uid;
                    return (
                      <tr key={w.uid} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 block">
                            {w.displayName || 'Customer'}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            {w.email}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                          {w.updatedAt?.toDate
                            ? w.updatedAt.toDate().toLocaleDateString()
                            : 'Active'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700">
                          ৳{w.totalSpentBdt.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 tabular-nums">
                          ৳{w.balanceBdt.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={500000}
                              value={draft}
                              onChange={(e) =>
                                setWalletDraftAmounts({
                                  ...walletDraftAmounts,
                                  [w.uid]: e.target.value,
                                })
                              }
                              className="w-28 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded tabular-nums"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleAdjustWallet(w)}
                              className="px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded cursor-pointer"
                            >
                              {busy ? 'Saving...' : 'Update'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteWallet(w.uid)}
                              title="Delete wallet record"
                              className="px-2.5 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {wallets.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-slate-500 text-sm"
                      >
                        No customer wallets created yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VIDEO COURSES & PLAYLIST MANAGER */}
      {tab === 'courses' && (
        <div className="space-y-6">
          {courses.length === 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Quick Start: Load Sample Mobile Repair Video Courses
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  এক ক্লিকে ২টি স্টার্টার কোর্স তৈরি করুন, তারপর প্রতিটিতে
                  আপনার ভিডিও প্লেলিস্ট যোগ করুন।
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedStarterCourses}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
              >
                {seeding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Load Starter Courses</span>
              </button>
            </div>
          )}

          {/* How to Build a Playlist Guide */}
          <div className="bg-slate-900 text-slate-100 rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="font-mono text-blue-300 font-bold uppercase block mb-1">
                Step 1. Create the Course Container
              </span>
              <p className="text-slate-300">
                নিচের ফর্ম থেকে কোর্সের নাম, দাম ও বর্ণনা দিয়ে Save Video Course
                করুন (এটাই আপনার প্লেলিস্ট ফোল্ডার)।
              </p>
            </div>
            <div>
              <span className="font-mono text-blue-300 font-bold uppercase block mb-1">
                Step 2. Click Manage Playlist / Lessons
              </span>
              <p className="text-slate-300">
                কোর্স কার্ডের <strong>Manage Playlist / Lessons</strong> বাটনে
                ক্লিক করলে ভিডিও যোগ করার প্যানেল খুলবে।
              </p>
            </div>
            <div>
              <span className="font-mono text-blue-300 font-bold uppercase block mb-1">
                Step 3. Add Videos One-by-One or Bulk
              </span>
              <p className="text-slate-300">
                YouTube Unlisted, YouTube Playlist লিংক অথবা Google Drive
                (Download Disabled) ভিডিও লিংক একসাথে বা একে একে যোগ করুন।
              </p>
            </div>
          </div>

          {/* Create / Edit Course Form */}
          <form
            onSubmit={handleSaveCourse}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingCourseId ? 'Edit Video Course' : 'Add New Video Course'}
              </h2>
              {editingCourseId && (
                <button
                  type="button"
                  onClick={resetCourseForm}
                  className="text-xs text-slate-600 underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="e.g. Dead Boot & PMIC Repair Video Course"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                  placeholder="Hardware & Power"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Course Description *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={320}
                  value={courseSubtitle}
                  onChange={(e) => setCourseSubtitle(e.target.value)}
                  placeholder="কোর্সটির বিষয়বস্তু সংক্ষেপে লিখুন..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Selling Price (৳) *
                </label>
                <input
                  type="number"
                  required
                  min={50}
                  max={50000}
                  value={coursePrice}
                  onChange={(e) => setCoursePrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Regular Price (৳) *
                </label>
                <input
                  type="number"
                  required
                  min={50}
                  max={100000}
                  value={courseRegularPrice}
                  onChange={(e) => setCourseRegularPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Duration Label *
                </label>
                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={60}
                  value={courseDuration}
                  onChange={(e) => setCourseDuration(e.target.value)}
                  placeholder="12 Lessons · 6 Hours"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Free Demo / Intro Video URL (Optional HTTPS link)
                </label>
                <input
                  type="url"
                  maxLength={400}
                  value={coursePreviewUrl}
                  onChange={(e) => setCoursePreviewUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or Google Drive link"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Public Syllabus Highlights (one topic per line)
                </label>
                <textarea
                  rows={3}
                  value={courseSummariesText}
                  onChange={(e) => setCourseSummariesText(e.target.value)}
                  placeholder={
                    '01. DC Power Supply Reading\n02. Short Killer & Leakage Detection\n03. PMIC Buck & LDO Tracing'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={coursePublished}
                    onChange={(e) => setCoursePublished(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F4D]"
                  />
                  <span>Publish course publicly on storefront</span>
                </label>

                <button
                  type="submit"
                  disabled={savingCourse}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  {savingCourse ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {editingCourseId ? 'Update Course' : 'Save Video Course'}
                  </span>
                </button>
              </div>
            </div>
          </form>

          {/* Existing Courses List */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {courses.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono mb-1">
                    <span className="text-blue-700 font-semibold uppercase">
                      {c.category} · {c.durationLabel}
                    </span>
                    <span
                      className={
                        c.isPublished
                          ? 'text-emerald-700 font-semibold'
                          : 'text-slate-500'
                      }
                    >
                      {c.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">{c.subtitle}</p>
                  <p className="text-sm font-mono font-bold text-slate-900 mt-2 tabular-nums">
                    ৳{c.priceBdt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => void handleOpenCourseLessons(c)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded cursor-pointer"
                  >
                    <ListVideo className="w-3.5 h-3.5" />
                    <span>Manage Playlist / Lessons</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditCourse(c)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCourse(c.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Playlist & Lesson Builder Panel */}
          {selectedCourseForLessons && (
            <div className="bg-white border border-slate-300 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <span className="text-xs font-mono uppercase text-blue-700 font-semibold">
                    Course Playlist Builder
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    {selectedCourseForLessons.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setPlaylistMode('single')}
                      className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                        playlistMode === 'single'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Single Lesson
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaylistMode('bulk')}
                      className={`px-3 py-1 rounded font-semibold cursor-pointer ${
                        playlistMode === 'bulk'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Bulk Playlist Import
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCourseForLessons(null)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              {playlistMode === 'single' ? (
                <form
                  onSubmit={handleSaveLesson}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50 border border-slate-200 rounded-md p-4"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Lesson #
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={200}
                      value={lessonOrder}
                      onChange={(e) => setLessonOrder(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Lesson Title *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={lessonTitle}
                      onChange={(e) => setLessonTitle(e.target.value)}
                      placeholder="e.g. Buck Coil Testing on Board"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Duration *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={lessonDuration}
                      onChange={(e) => setLessonDuration(e.target.value)}
                      placeholder="22 min"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      HTTPS Video / Playlist Link *
                    </label>
                    <input
                      type="url"
                      required
                      maxLength={500}
                      value={lessonVideoUrl}
                      onChange={(e) => setLessonVideoUrl(e.target.value)}
                      placeholder="https://youtu.be/... or Drive link"
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>

                  <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lessonFreePreview}
                        onChange={(e) => setLessonFreePreview(e.target.checked)}
                        className="w-4 h-4 accent-[#0B1F4D]"
                      />
                      <span>Allow as Free Demo lesson (anyone can preview)</span>
                    </label>

                    <button
                      type="submit"
                      disabled={savingLesson}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {savingLesson ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Add to Playlist</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form
                  onSubmit={handleBulkImportPlaylist}
                  className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Paste Multiple Playlist Videos (One per line)
                    </label>
                    <p className="text-[11px] text-slate-600 mb-2">
                      ফরম্যাট: <code>Lesson Title | 18 min | https://...</code> (অথবা শুধু লিংক দিলেও চলবে)
                    </p>
                    <textarea
                      rows={5}
                      required
                      value={bulkPlaylistLines}
                      onChange={(e) => setBulkPlaylistLines(e.target.value)}
                      placeholder={
                        '01. DC Power Supply Basic | 18 min | https://youtu.be/...\n02. Half Short vs Full Short | 22 min | https://drive.google.com/file/d/.../view\n03. PMIC Reballing Demo | 30 min | https://youtu.be/...'
                      }
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingLesson}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {savingLesson ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ListVideo className="w-3.5 h-3.5" />
                      )}
                      <span>Import Playlist Lessons</span>
                    </button>
                  </div>
                </form>
              )}

              {loadingLessons ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Loading playlist...
                </div>
              ) : courseLessons.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  No video lessons in this playlist yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                  {courseLessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">
                          {lesson.orderIndex}. {lesson.title}{' '}
                          <span className="font-mono text-slate-500 font-normal">
                            ({lesson.duration})
                          </span>
                          {lesson.isFreePreview && (
                            <span className="ml-2 font-mono text-emerald-700 uppercase">
                              · Free Demo
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 truncate">
                          {lesson.videoUrl}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteLesson(lesson.id)}
                        className="px-2.5 py-1 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: REMOTE ANDROID & IPHONE SERVICES */}
      {tab === 'remote' && (
        <div className="space-y-6">
          {remoteServices.length === 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Quick Start: Load Android & iPhone Remote Bypass Services
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  এক ক্লিকে Android FRP/Flash ও iPhone Hello/MDM রিমোট সার্ভিস
                  প্যাকেজগুলো লোড করে কাস্টমাইজ করুন।
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedStarterServices}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
              >
                {seeding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Load Starter Remote Services</span>
              </button>
            </div>
          )}

          <form
            onSubmit={handleSaveRemoteService}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingServiceId
                  ? 'Edit Remote Service Package'
                  : 'Add Android / iPhone Remote Service'}
              </h2>
              {editingServiceId && (
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="text-xs text-slate-600 underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Platform *
                </label>
                <select
                  value={servicePlatform}
                  onChange={(e) =>
                    setServicePlatform(e.target.value as RemotePlatform)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="android">Android</option>
                  <option value="iphone">iPhone / iOS</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Service Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={serviceTitle}
                  onChange={(e) => setServiceTitle(e.target.value)}
                  placeholder="e.g. Samsung / Xiaomi FRP & Mi Account Remote Unlock"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Service Description *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={360}
                  value={serviceDesc}
                  onChange={(e) => setServiceDesc(e.target.value)}
                  placeholder="AnyDesk বা TeamViewer-এর মাধ্যমে কী কাজ করে দেওয়া হবে..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Supported Models *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={180}
                  value={serviceModels}
                  onChange={(e) => setServiceModels(e.target.value)}
                  placeholder="e.g. iPhone 6s–X / Samsung, Xiaomi, Vivo, Oppo"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Price (৳) *
                  </label>
                  <input
                    type="number"
                    required
                    min={50}
                    max={50000}
                    value={servicePrice}
                    onChange={(e) => setServicePrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Est. Time *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={serviceTime}
                    onChange={(e) => setServiceTime(e.target.value)}
                    placeholder="30 Min"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800">
                      Service Post Image (Optional — Upload Photo or Paste HTTPS URL)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      ডিভাইসের ছবি, FRP/Unlock ব্যানার বা সফটওয়্যার স্ক্রিনশট আপলোড করুন।
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded cursor-pointer">
                      {uploadingServiceImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5 text-blue-700" />
                      )}
                      <span>
                        {uploadingServiceImage ? 'Compressing...' : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        onChange={(e) => void handleRemoteImageUpload(e)}
                        className="hidden"
                      />
                    </label>
                    {serviceImageUrl && (
                      <button
                        type="button"
                        onClick={() => setServiceImageUrl('')}
                        className="px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 bg-white hover:bg-rose-50 rounded cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={150000}
                  value={
                    serviceImageUrl.startsWith('data:image/')
                      ? '[Uploaded Image Ready]'
                      : serviceImageUrl
                  }
                  onChange={(e) => {
                    if (!e.target.value.startsWith('[Uploaded Image')) {
                      setServiceImageUrl(e.target.value);
                    }
                  }}
                  readOnly={serviceImageUrl.startsWith('data:image/')}
                  placeholder="Or paste HTTPS image URL (https://...)"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                />

                {serviceImageUrl && (
                  <div className="w-full max-w-xs aspect-[16/9] rounded border border-slate-200 overflow-hidden bg-white">
                    <img
                      src={serviceImageUrl}
                      alt="Remote service preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={serviceAvailable}
                    onChange={(e) => setServiceAvailable(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F4D]"
                  />
                  <span>Service currently accepting remote orders</span>
                </label>

                <button
                  type="submit"
                  disabled={savingService || uploadingServiceImage}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  {savingService ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {editingServiceId ? 'Update Service' : 'Save Remote Service'}
                  </span>
                </button>
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {remoteServices.map((svc) => (
              <div
                key={svc.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {svc.imageUrl && (
                    <div className="aspect-[16/9] w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                      <img
                        src={svc.imageUrl}
                        alt={svc.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="p-5 pb-3">
                    <div className="flex items-center justify-between text-xs font-mono mb-1">
                      <span className="text-blue-700 font-semibold uppercase">
                        {svc.platform === 'iphone' ? 'iPhone / iOS' : 'Android'} ·{' '}
                        {svc.estimatedTime}
                      </span>
                      <span
                        className={
                          svc.isAvailable ? 'text-emerald-700' : 'text-slate-400'
                        }
                      >
                        {svc.isAvailable ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {svc.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {svc.description}
                    </p>
                    <p className="text-xs text-slate-500 mt-2">
                      <strong>Models:</strong> {svc.supportedModels}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                    ৳{svc.priceBdt}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditRemoteService(svc)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRemoteService(svc.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: E-COMMERCE SHOP & SOFTWARE LICENSE MANAGER */}
      {tab === 'shop' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Software Licenses &amp; Repair Hardware Tools Catalog
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                UnlockTool, Borneo Schematics, Chimera, Pandora ও BGA/SMD টুলস এখান থেকে ম্যানেজ করুন। স্টার্টার ক্যাটালগ একবারে লোড করতে ডান পাশের বাটনে ক্লিক করুন।
              </p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarterStoreProducts}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>Load Starter Software &amp; Tools</span>
            </button>
          </div>

          <form
            onSubmit={handleSaveStoreProduct}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingProductId
                  ? 'Edit Shop Product'
                  : 'Add New Software License / Hardware Tool'}
              </h2>
              {editingProductId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-xs text-slate-600 underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  value={productCategory}
                  onChange={(e) => {
                    const nextCat = e.target.value as ProductCategory;
                    setProductCategory(nextCat);
                    setProductDeliveryType(
                      nextCat === 'hardware_tool'
                        ? 'courier'
                        : 'instant_license'
                    );
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="software_license">
                    Software License / Activation
                  </option>
                  <option value="hardware_tool">
                    Hardware &amp; Repair Tool
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Brand / Software Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={SCHEMA_LIMITS.productBrand.max}
                  value={productBrand}
                  onChange={(e) => setProductBrand(e.target.value)}
                  placeholder="e.g. UnlockTool / Borneo / Amaoe"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Delivery Method *
                </label>
                <select
                  value={productDeliveryType}
                  onChange={(e) =>
                    setProductDeliveryType(e.target.value as ProductDeliveryType)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="instant_license">
                    Instant Digital License
                  </option>
                  <option value="remote_activation">
                    Remote Account Activation
                  </option>
                  <option value="courier">Nationwide Courier Delivery</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={SCHEMA_LIMITS.productTitle.max}
                  value={productTitle}
                  onChange={(e) => setProductTitle(e.target.value)}
                  placeholder="e.g. UnlockTool Digital License (12 Months)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Stock Status *
                </label>
                <select
                  value={productStockStatus}
                  onChange={(e) =>
                    setProductStockStatus(e.target.value as ProductStockStatus)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="pre_order">Pre-Order</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description / Specs *
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={SCHEMA_LIMITS.productSubtitle.max}
                  value={productSubtitle}
                  onChange={(e) => setProductSubtitle(e.target.value)}
                  placeholder="সাপোর্টেড মডেল, ওয়ারেন্টি বা অ্যাক্টিভেশন বিস্তারিত লিখুন..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Selling Price (৳) *
                </label>
                <input
                  type="number"
                  required
                  min={SCHEMA_LIMITS.productPriceBdt.min}
                  max={SCHEMA_LIMITS.productPriceBdt.max}
                  value={productPrice}
                  onChange={(e) => setProductPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Regular Price (৳ · optional strike-through)
                </label>
                <input
                  type="number"
                  min={SCHEMA_LIMITS.productRegularPriceBdt.min}
                  max={SCHEMA_LIMITS.productRegularPriceBdt.max}
                  value={productRegularPrice}
                  onChange={(e) => setProductRegularPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div className="flex items-end">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={productPublished}
                    onChange={(e) => setProductPublished(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F4D]"
                  />
                  <span>Published on Storefront</span>
                </label>
              </div>

              <div className="sm:col-span-3 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800">
                      Product Image (Optional — Default studio image used if blank)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      প্রোডাক্টের ছবি আপলোড করুন অথবা HTTPS URL পেস্ট করুন।
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded cursor-pointer">
                      {uploadingProductImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5 text-blue-700" />
                      )}
                      <span>
                        {uploadingProductImage ? 'Compressing...' : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/*"
                        onChange={(e) => void handleProductImageUpload(e)}
                        className="hidden"
                      />
                    </label>
                    {productImageUrl && (
                      <button
                        type="button"
                        onClick={() => setProductImageUrl('')}
                        className="px-2.5 py-1.5 text-xs font-medium text-rose-700 border border-rose-300 bg-white hover:bg-rose-50 rounded cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  maxLength={150000}
                  value={
                    productImageUrl.startsWith('data:image/')
                      ? '[Uploaded Image Ready]'
                      : productImageUrl
                  }
                  onChange={(e) => {
                    if (!e.target.value.startsWith('[Uploaded Image')) {
                      setProductImageUrl(e.target.value);
                    }
                  }}
                  readOnly={productImageUrl.startsWith('data:image/')}
                  placeholder="Or paste HTTPS image URL (https://...)"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                />

                {productImageUrl && (
                  <div className="w-full max-w-xs aspect-[16/9] rounded border border-slate-200 overflow-hidden bg-white">
                    <img
                      src={productImageUrl}
                      alt="Product preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="sm:col-span-3 flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingProduct || uploadingProductImage}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  {savingProduct ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {editingProductId ? 'Update Product' : 'Save Shop Product'}
                  </span>
                </button>
              </div>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {storeProducts.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div className="p-5 pb-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-blue-700 font-semibold uppercase">
                      {item.brand} ·{' '}
                      {item.productCategory === 'software_license'
                        ? 'Software'
                        : 'Hardware'}
                    </span>
                    <span
                      className={
                        item.isPublished ? 'text-emerald-700' : 'text-slate-400'
                      }
                    >
                      {item.isPublished ? item.stockStatus.replace('_', ' ') : 'Draft'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {item.subtitle}
                  </p>
                </div>

                <div className="px-5 pb-5 flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                    ৳{item.priceBdt.toLocaleString()}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditStoreProduct(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteStoreProduct(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: ACCESS TOKENS & DIRECT MINTING */}
      {tab === 'tokens' && (
        <div className="space-y-6">
          <form
            onSubmit={handleMintManual}
            className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
          >
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Mint Direct Access Token (Offline / WhatsApp Sale)
            </h2>
            <p className="text-xs text-slate-600 mb-4">
              হোয়াটসঅ্যাপ বা সরাসরি ক্যাশে বই অথবা ভিডিও কোর্স বিক্রি করলে
              এখান থেকে অ্যাক্সেস টোকেন তৈরি করে দিন।
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Buyer / Batch Reference Label *
                </label>
                <input
                  type="text"
                  required
                  minLength={1}
                  maxLength={80}
                  value={mintLabel}
                  onChange={(e) => setMintLabel(e.target.value)}
                  placeholder="e.g. Rahim Hardware · Dhaka"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Token Scope
                </label>
                <select
                  value={mintScope}
                  onChange={(e) => setMintScope(e.target.value as AccessScope)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="book">PDF Book Only</option>
                  <option value="course">Specific Video Course</option>
                  <option value="bundle">Full Bundle (Book + Courses)</option>
                </select>
              </div>

              {mintScope === 'book' && (
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target PDF Book *
                  </label>
                  <select
                    value={mintBookId}
                    onChange={(e) => setMintBookId(e.target.value as BookAccessTarget)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value={BOOK_ITEM_ID}>
                      Book 01: Hardware Repair (308 P)
                    </option>
                    <option value={SOFTWARE_BOOK_ITEM_ID}>
                      Book 02: Software, CPU IMEI & Locks (26 P)
                    </option>
                    <option value={BOTH_BOOKS_ITEM_ID}>
                      Both Books (Hardware + Software · 1+1 Free)
                    </option>
                  </select>
                </div>
              )}

              {mintScope === 'course' && (
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Video Course *
                  </label>
                  <select
                    required
                    value={mintCourseId}
                    onChange={(e) => setMintCourseId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">Select course...</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Max Views
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={mintMaxViews}
                  onChange={(e) => setMintMaxViews(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div
                className={
                  mintScope === 'course' || mintScope === 'book'
                    ? 'sm:col-span-12'
                    : 'sm:col-span-3'
                }
              >
                <button
                  type="submit"
                  disabled={minting}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {minting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>Generate Token</span>
                </button>
              </div>
            </div>

            {mintedCode && (
              <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-emerald-800 font-semibold block">
                    New Token Ready:
                  </span>
                  <code className="font-mono text-base font-bold text-slate-900">
                    {mintedCode}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(mintedCode)}
                    className="px-3 py-1.5 bg-white border border-emerald-300 rounded font-medium text-emerald-900 cursor-pointer"
                  >
                    {copiedText === mintedCode ? 'Copied' : 'Copy Code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(buildDirectTokenUrl(mintedCode))}
                    className="px-3 py-1.5 bg-white border border-emerald-300 rounded font-medium text-emerald-900 cursor-pointer"
                  >
                    {copiedText === buildDirectTokenUrl(mintedCode)
                      ? 'Link Copied'
                      : 'Copy Direct URL'}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                    <th className="py-3 px-4">Access Token</th>
                    <th className="py-3 px-4">Reference Label</th>
                    <th className="py-3 px-4">Scope</th>
                    <th className="py-3 px-4">Bound Devices (1 Mobile + 1 PC)</th>
                    <th className="py-3 px-4">Views</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {tokens.map((token) => {
                    const active = token.status === 'active';
                    const busy = tokenActionCode === token.tokenCode;
                    return (
                      <tr key={token.tokenCode} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {token.tokenCode}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {token.label}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs uppercase text-blue-700">
                          <span>{token.accessScope}</span>
                          {token.accessScope === 'book' && (
                            <span
                              className={`block text-[10px] normal-case ${
                                token.courseId === BOTH_BOOKS_ITEM_ID
                                  ? 'text-emerald-700 font-semibold'
                                  : 'text-slate-500'
                              }`}
                            >
                              {token.courseId === BOTH_BOOKS_ITEM_ID
                                ? 'Both Books Free (308 + 26 P)'
                                : token.courseId === SOFTWARE_BOOK_ITEM_ID
                                ? 'Software Book (26 P)'
                                : 'Hardware Book (308 P)'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs min-w-[230px]">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-slate-700 truncate">
                                <Smartphone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                <span className="truncate max-w-[140px]">
                                  {token.mobileDeviceId
                                    ? token.mobileDeviceName || 'Mobile Locked'
                                    : 'Mobile: Empty'}
                                </span>
                              </span>
                              {token.mobileDeviceId && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleDetachTokenDevice(
                                      token.tokenCode,
                                      'mobile'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-amber-300 text-amber-800 hover:bg-amber-50 rounded cursor-pointer shrink-0"
                                >
                                  <Unlink className="w-3 h-3" />
                                  <span>Detach</span>
                                </button>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-slate-700 truncate">
                                <Laptop className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                <span className="truncate max-w-[140px]">
                                  {token.desktopDeviceId
                                    ? token.desktopDeviceName || 'PC Locked'
                                    : 'Laptop/PC: Empty'}
                                </span>
                              </span>
                              {token.desktopDeviceId && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleDetachTokenDevice(
                                      token.tokenCode,
                                      'desktop'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-amber-300 text-amber-800 hover:bg-amber-50 rounded cursor-pointer shrink-0"
                                >
                                  <Unlink className="w-3 h-3" />
                                  <span>Detach</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700">
                          {token.viewCount} / {token.maxViews}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs uppercase font-semibold">
                          <span
                            className={
                              active ? 'text-emerald-700' : 'text-rose-700'
                            }
                          >
                            {token.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(buildDirectTokenUrl(token.tokenCode))
                              }
                              className="px-2.5 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100 text-slate-700 cursor-pointer"
                            >
                              {copiedText === buildDirectTokenUrl(token.tokenCode)
                                ? 'Copied URL'
                                : 'Copy Link'}
                            </button>
                            {token.accessScope === 'book' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleToggleTokenBothBooks(token)}
                                className={`px-2.5 py-1 text-xs rounded border font-medium cursor-pointer ${
                                  token.courseId === BOTH_BOOKS_ITEM_ID
                                    ? 'border-amber-300 text-amber-800 hover:bg-amber-50'
                                    : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                }`}
                              >
                                {token.courseId === BOTH_BOOKS_ITEM_ID
                                  ? '1 Book Only'
                                  : '+ Free 2nd Book'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleToken(token)}
                              className={`px-2.5 py-1 text-xs rounded border font-medium cursor-pointer ${
                                active
                                  ? 'border-rose-300 text-rose-700 hover:bg-rose-50'
                                  : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {active ? 'Revoke' : 'Reactivate'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteToken(token.tokenCode)}
                              className="px-2.5 py-1 text-xs rounded border border-rose-300 text-rose-700 hover:bg-rose-50 font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {tokens.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-slate-500 text-sm"
                      >
                        No access tokens issued yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: DEVICE CHANGE REQUESTS (1 MOBILE + 1 LAPTOP LOCK MANAGEMENT) */}
      {tab === 'devices' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-base font-bold text-slate-900">
              Device Change & Detach Requests ({deviceChangeRequests.length})
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              ১টি টোকেন দিয়ে ছাত্ররা সর্বোচ্চ ১টি Mobile ও ১টি Laptop/PC চালাতে পারবে। নতুন ডিভাইস বদলানোর আবেদন করলে এখান থেকে Approve করলে অটোমেটিক আগের ডিভাইস Detach হয়ে নতুন ডিভাইস সেট হয়ে যাবে।
            </p>
          </div>

          {deviceChangeRequests.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
              No device change requests submitted yet.
            </div>
          ) : (
            <div className="space-y-4">
              {deviceChangeRequests.map((req) => {
                const busy = processingDeviceReqId === req.id;
                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <span className="font-bold text-[#0B1F4D]">
                            {req.tokenCode}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="uppercase font-semibold text-blue-700">
                            {req.deviceType === 'mobile'
                              ? 'MOBILE SLOT'
                              : 'LAPTOP/PC SLOT'}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span
                            className={`uppercase font-bold ${
                              req.status === 'approved'
                                ? 'text-emerald-700'
                                : req.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 mt-1">
                          {req.requesterName} ({req.requesterEmail})
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteDeviceChange(req.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded p-3">
                      <div>
                        <span className="block text-[10px] font-mono uppercase text-slate-500">
                          Previous Bound Device (To Detach)
                        </span>
                        <span className="font-semibold text-slate-800">
                          {req.previousDeviceName || 'Previously registered device'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-mono uppercase text-slate-500">
                          Requested New Device (To Bind)
                        </span>
                        <span className="font-semibold text-emerald-800">
                          {req.newDeviceName}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700">
                      <strong>Reason:</strong> {req.reason}
                    </p>

                    {req.status === 'pending' ? (
                      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          maxLength={250}
                          value={deviceReqNotes[req.id] ?? ''}
                          onChange={(e) =>
                            setDeviceReqNotes({
                              ...deviceReqNotes,
                              [req.id]: e.target.value,
                            })
                          }
                          placeholder="Optional admin note..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleApproveDeviceChange(req)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md cursor-pointer"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Approve & Switch Device</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRejectDeviceChange(req)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 border border-rose-300 hover:bg-rose-100 text-rose-800 text-xs font-semibold rounded-md cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      req.adminNote && (
                        <p className="text-xs text-slate-600 border-t border-slate-100 pt-2">
                          <strong>Admin Note:</strong> {req.adminNote}
                        </p>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: STORE SETTINGS & DATABASE CLEANUP */}
      {tab === 'settings' && (
        <div className="space-y-8 max-w-4xl">
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-6"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Storefront & Unified Merchant Payment Settings
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                These bKash / Nagad / Rocket / Bank details apply across Wallet
                Deposits, Book, Video Courses, and Remote Servicing checkouts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Book Title
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={formSettings.bookTitle}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, bookTitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Book Subtitle / Description
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={320}
                  value={formSettings.bookSubtitle}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      bookSubtitle: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Book Selling Price (BDT ৳) *
                </label>
                <input
                  type="number"
                  required
                  min={SCHEMA_LIMITS.priceBdt.min}
                  max={SCHEMA_LIMITS.priceBdt.max}
                  value={priceBdtInput}
                  onChange={(e) => setPriceBdtInput(e.target.value)}
                  placeholder="e.g. 499"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
                <span className="block text-[11px] text-slate-500 mt-1">
                  Published live price: ৳{settings.priceBdt.toLocaleString()} (৳1 – ৳50,000)
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Book Regular Price (BDT ৳ — 0 to hide)
                </label>
                <input
                  type="number"
                  min={SCHEMA_LIMITS.regularPriceBdt.min}
                  max={SCHEMA_LIMITS.regularPriceBdt.max}
                  value={regularPriceBdtInput}
                  onChange={(e) => setRegularPriceBdtInput(e.target.value)}
                  placeholder="e.g. 950 or 0"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  bKash Number
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={formSettings.bkashNumber}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      bkashNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nagad Number
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={formSettings.nagadNumber}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      nagadNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rocket Number
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={formSettings.rocketNumber}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      rocketNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Support WhatsApp Number
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={formSettings.whatsappNumber}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      whatsappNumber: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bank Transfer Details
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={formSettings.bankDetails}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      bankDetails: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Checkout Payment Instructions
                </label>
                <textarea
                  rows={4}
                  maxLength={800}
                  value={formSettings.paymentInstructions}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      paymentInstructions: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2 bg-emerald-50 border border-emerald-200 rounded-md p-4 space-y-1.5">
                <div className="flex items-start gap-2.5">
                  <input
                    id="combo-free-book"
                    type="checkbox"
                    checked={Boolean(formSettings.comboFreeBookEnabled)}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        comboFreeBookEnabled: e.target.checked,
                      })
                    }
                    className="w-4 h-4 mt-0.5 accent-emerald-700 cursor-pointer"
                  />
                  <label
                    htmlFor="combo-free-book"
                    className="text-sm font-bold text-emerald-950 cursor-pointer"
                  >
                    ১টি বইয়ের সাথে অপর বইটি ফ্রি দিন (1+1 Combo Book Offer)
                  </label>
                </div>
                <p className="text-xs text-emerald-900 pl-6 leading-relaxed">
                  এটি চালু করে Save করলে কাস্টমার Hardware অথবা Software—যেকোনো ১টি বই অর্ডার করলেই একই অ্যাক্সেস টোকেনে ২টি বই-ই (Hardware 308 P + Software 26 P) আনলক হয়ে যাবে। বন্ধ থাকলেও আপনি চাইলে Orders বা Tokens ট্যাব থেকে যেকোনো ১ জন কাস্টমারকে আলাদা করে ২য় বই ফ্রি দিতে পারবেন।
                </p>
              </div>

              <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
                <input
                  id="store-available"
                  type="checkbox"
                  checked={formSettings.isAvailable}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      isAvailable: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#0B1F4D]"
                />
                <label
                  htmlFor="store-available"
                  className="text-sm font-medium text-slate-800"
                >
                  Accept new book orders online
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
              {settingsSavedMsg ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  {settingsSavedMsg}
                </span>
              ) : (
                <span className="text-xs text-slate-500">
                  Changes reflect immediately for all visitors.
                </span>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save & Publish Settings</span>
              </button>
            </div>
          </form>

          {/* Book 02: Software Repair PDF Book Pricing & Catalog */}
          <form
            onSubmit={handleSaveSoftwareSettings}
            className="bg-white border border-emerald-200 rounded-lg p-6 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono uppercase text-emerald-700 font-semibold mb-1">
                  Book 02 · Mobile Software & iPhone iOS PDF
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  Software Repair PDF Book Price & Catalog (12 Chapters · Any-CPU IMEI & Locks)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  নতুন তৈরি হওয়া ১২ অধ্যায়ের (Any-CPU Start-to-Finish IMEI, সকল ফোন লক FRP/KG/MDM/iCloud ও iPhone iOS) PDF বইটির
                  বিক্রয়মূল্য, শিরোনাম ও অনলাইন বিক্রয় এখান থেকে নিয়ন্ত্রণ করুন।
                </p>
              </div>
              <a
                href={SOFTWARE_PDF_ASSET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold rounded-md shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download / Open Software PDF</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Software Book Title
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={swFormSettings.bookTitle}
                  onChange={(e) =>
                    setSwFormSettings({
                      ...swFormSettings,
                      bookTitle: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Software Book Subtitle / Description
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={3}
                  maxLength={320}
                  value={swFormSettings.bookSubtitle}
                  onChange={(e) =>
                    setSwFormSettings({
                      ...swFormSettings,
                      bookSubtitle: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Software Book Selling Price (BDT ৳) *
                </label>
                <input
                  type="number"
                  required
                  min={SCHEMA_LIMITS.priceBdt.min}
                  max={SCHEMA_LIMITS.priceBdt.max}
                  value={swPriceInput}
                  onChange={(e) => setSwPriceInput(e.target.value)}
                  placeholder="e.g. 499"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
                <span className="block text-[11px] text-slate-500 mt-1">
                  Published live price: ৳{softwareSettings.priceBdt.toLocaleString()}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Software Book Regular Price (BDT ৳ — 0 to hide)
                </label>
                <input
                  type="number"
                  min={SCHEMA_LIMITS.regularPriceBdt.min}
                  max={SCHEMA_LIMITS.regularPriceBdt.max}
                  value={swRegularPriceInput}
                  onChange={(e) => setSwRegularPriceInput(e.target.value)}
                  placeholder="e.g. 950 or 0"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
                <input
                  id="sw-store-available"
                  type="checkbox"
                  checked={swFormSettings.isAvailable}
                  onChange={(e) =>
                    setSwFormSettings({
                      ...swFormSettings,
                      isAvailable: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#062E2B]"
                />
                <label
                  htmlFor="sw-store-available"
                  className="text-sm font-medium text-slate-800"
                >
                  Accept online orders for Software Repair PDF Book
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
              {swSettingsSavedMsg ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  {swSettingsSavedMsg}
                </span>
              ) : (
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                  All 12 Chapters (Any-CPU IMEI Workflow, Locks & iOS) · 26 Pages PDF synced online
                </span>
              )}

              <button
                type="submit"
                disabled={savingSwSettings}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#062E2B] hover:bg-[#0A4742] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {savingSwSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Software Book Settings</span>
              </button>
            </div>
          </form>

          {/* Database Reset & Test Log Cleanup */}
          <form
            onSubmit={handleClearDatabase}
            className="bg-white border border-rose-200 rounded-lg p-6 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono uppercase text-rose-700 font-semibold mb-1">
                  Database Maintenance
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  Clear Test Logs, Tokens, Balances & Posts
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  টেস্টিংয়ের জন্য তৈরি করা অতিরিক্ত অর্ডার লগ, টোকেন, ওয়ালেট
                  ব্যালেন্স বা কোর্স/রিমোট সার্ভিস পোস্ট একবারে ক্লিয়ার করুন। আপনার{' '}
                  <strong>Store Payment Settings (bKash/Nagad/WhatsApp)</strong>{' '}
                  সুরক্ষিত থাকবে।
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setClearChoices({
                    orders: true,
                    tokens: true,
                    wallets: true,
                    refundRequests: true,
                    trainingApplications: true,
                    courses: true,
                    remoteServices: true,
                    storeProducts: true,
                  })
                }
                className="px-3 py-1.5 text-xs font-semibold border border-rose-300 text-rose-700 hover:bg-rose-50 rounded cursor-pointer shrink-0"
              >
                Select All Categories
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  {
                    key: 'orders',
                    label: `Orders & Deposit Logs (${orders.length})`,
                  },
                  {
                    key: 'tokens',
                    label: `Access Tokens (${tokens.length})`,
                  },
                  {
                    key: 'wallets',
                    label: `Customer Wallets & Test Balances (${wallets.length})`,
                  },
                  {
                    key: 'refundRequests',
                    label: `Refund Applications (${refundRequests.length})`,
                  },
                  {
                    key: 'trainingApplications',
                    label: `Live Training Applications (${trainingApps.length})`,
                  },
                  {
                    key: 'courses',
                    label: `Video Courses, Playlists & Enrollments (${courses.length})`,
                  },
                  {
                    key: 'remoteServices',
                    label: `Remote Service Posts (${remoteServices.length})`,
                  },
                  {
                    key: 'storeProducts',
                    label: `Shop Software & Hardware Products (${storeProducts.length})`,
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 p-3 rounded-md border border-slate-200 bg-slate-50 cursor-pointer hover:bg-slate-100"
                >
                  <input
                    type="checkbox"
                    checked={clearChoices[item.key]}
                    onChange={(e) =>
                      setClearChoices({
                        ...clearChoices,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-rose-700"
                  />
                  <span className="font-semibold text-slate-800">
                    {item.label}
                  </span>
                </label>
              ))}
            </div>

            {clearResultMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md px-4 py-3 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{clearResultMsg}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-700 shrink-0">
                  Type <strong>CLEAR</strong> to confirm:
                </label>
                <input
                  type="text"
                  value={clearConfirmText}
                  onChange={(e) => setClearConfirmText(e.target.value)}
                  placeholder="CLEAR"
                  className="w-32 px-3 py-1.5 text-xs font-mono uppercase border border-slate-300 rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={
                  clearingDb ||
                  clearConfirmText.trim().toUpperCase() !== 'CLEAR'
                }
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-rose-700 hover:bg-rose-800 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {clearingDb ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Clear Selected Database Data</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
