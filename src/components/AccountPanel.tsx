import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  IdCard,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  ReceiptText,
  RefreshCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UserCircle2,
  Video,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  getFriendlyAuthError,
  resendVerificationEmail,
  updateUserDisplayName,
} from '../firebase';
import { fetchUserProfile, saveUserProfile } from '../services/storeService';
import {
  formatCustomerId,
  formatSupportContact,
  SCHEMA_LIMITS,
  type CertificateRecord,
  type OrderRecord,
  type RefundRequestRecord,
  type StoreSettings,
  type UserProfileExperience,
  type WalletRecord,
} from '../types/bookStore';
import { PrintableCertificateModal } from './CertificatePortalView';
import { MyOrdersPanel } from './MyOrdersPanel';
import {
  StudentIdCardFace,
  StudentIdCardModal,
  type StudentIdCardData,
} from './StudentIdCardModal';
import { WalletPanel } from './WalletPanel';

export type AccountTab =
  | 'overview'
  | 'wallet'
  | 'orders'
  | 'certificates'
  | 'profile';

interface AccountPanelProps {
  user: User | null;
  authRevision?: number;
  activeTab: AccountTab;
  onChangeTab: (tab: AccountTab) => void;
  wallet: WalletRecord | null;
  orders: OrderRecord[];
  certificates?: CertificateRecord[];
  refundRequests?: RefundRequestRecord[];
  settings: StoreSettings;
  onSignIn: () => Promise<void>;
  onOpenPhoneOtp?: () => void;
  onSignOut: () => Promise<void>;
  onOpenCheckout: () => void;
  onOpenReaderWithToken: (tokenCode: string) => void;
  onOpenCourse: (courseId: string) => void;
  onNavigateServices: (
    target: 'storefront' | 'shop' | 'courses' | 'remote'
  ) => void;
  onOpenRefundForOrder?: (orderId: string) => void;
  onOpenPolicy?: (mode: 'terms' | 'refund') => void;
  onOpenCertificatePortal?: (certId?: string) => void;
}

function getOrderStatusMeta(status: OrderRecord['status']) {
  switch (status) {
    case 'approved':
      return {
        label: 'Approved',
        textClass: 'text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'completed':
      return {
        label: 'Completed',
        textClass: 'text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'in_progress':
      return {
        label: 'In Progress',
        textClass: 'text-blue-700',
        Icon: Clock,
      };
    case 'rejected':
      return {
        label: 'Rejected',
        textClass: 'text-rose-700',
        Icon: XCircle,
      };
    case 'service_failed':
      return {
        label: 'Failed',
        textClass: 'text-rose-700',
        Icon: AlertCircle,
      };
    default:
      return {
        label: 'Pending',
        textClass: 'text-amber-700',
        Icon: Clock,
      };
  }
}

function getOrderCategoryLabel(category?: OrderRecord['orderCategory']) {
  switch (category) {
    case 'wallet':
      return 'Wallet Deposit';
    case 'course':
      return 'Video Course';
    case 'bundle':
      return 'Combo Bundle';
    case 'remote':
      return 'Remote Service';
    case 'product':
      return 'Shop / Software';
    default:
      return 'PDF Book';
  }
}

export const AccountPanel: React.FC<AccountPanelProps> = ({
  user,
  activeTab,
  onChangeTab,
  wallet,
  orders,
  certificates = [],
  refundRequests = [],
  settings,
  onSignIn,
  onOpenPhoneOtp,
  onSignOut,
  onOpenCheckout,
  onOpenReaderWithToken,
  onOpenCourse,
  onNavigateServices,
  onOpenRefundForOrder,
  onOpenPolicy,
  onOpenCertificatePortal,
  authRevision = 0,
}) => {
  const verifiedPhone =
    user?.phoneNumber ||
    user?.providerData?.find((p) => p.providerId === 'phone' && p.phoneNumber)
      ?.phoneNumber ||
    '';
  void authRevision;
  const [selectedCertificate, setSelectedCertificate] =
    useState<CertificateRecord | null>(null);

  // Clean Customer Support ID & Biodata Profile State
  const [customerId, setCustomerId] = useState(() =>
    user ? formatCustomerId(user.uid) : ''
  );
  const [displayNameDraft, setDisplayNameDraft] = useState(
    user?.displayName || ''
  );
  const [savedDisplayName, setSavedDisplayName] = useState(
    user?.displayName || ''
  );
  const [phoneDraft, setPhoneDraft] = useState(user?.phoneNumber || '');
  const [whatsappDraft, setWhatsappDraft] = useState(user?.phoneNumber || '');
  const [shopNameDraft, setShopNameDraft] = useState('');
  const [districtDraft, setDistrictDraft] = useState('');
  const [addressDraft, setAddressDraft] = useState('');
  const [experienceDraft, setExperienceDraft] =
    useState<UserProfileExperience>('');
  const [bioDraft, setBioDraft] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [resendingEmail, setResendingEmail] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [showIdCardModal, setShowIdCardModal] = useState(false);
  const [idCardPhotoPreview, setIdCardPhotoPreview] = useState('');
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!user || typeof window === 'undefined') {
      setIdCardPhotoPreview('');
      return;
    }
    try {
      setIdCardPhotoPreview(
        window.localStorage.getItem(`alamin_id_card_photo_v1_${user.uid}`) || ''
      );
    } catch {
      setIdCardPhotoPreview('');
    }
  }, [user, showIdCardModal]);

  // Load saved biodata profile from Firestore whenever user changes
  useEffect(() => {
    if (!user) {
      setCustomerId('');
      setDisplayNameDraft('');
      setSavedDisplayName('');
      setPhoneDraft('');
      setWhatsappDraft('');
      setShopNameDraft('');
      setDistrictDraft('');
      setAddressDraft('');
      setExperienceDraft('');
      setBioDraft('');
      return;
    }

    const fallbackId = formatCustomerId(user.uid);
    setCustomerId(fallbackId);
    setDisplayNameDraft(user.displayName || '');
    setSavedDisplayName(user.displayName || '');
    setPhoneDraft(user.phoneNumber || '');
    setWhatsappDraft(user.phoneNumber || '');
    setProfileFeedback(null);

    if (!user.emailVerified) return;

    let cancelled = false;
    setProfileLoading(true);
    fetchUserProfile(user.uid)
      .then((profile) => {
        if (cancelled || !profile) return;
        setCustomerId(profile.customerId || fallbackId);
        if (profile.displayName) {
          setDisplayNameDraft(profile.displayName);
          setSavedDisplayName(profile.displayName);
        }
        setPhoneDraft(profile.phone || user.phoneNumber || '');
        setWhatsappDraft(profile.whatsapp || profile.phone || user.phoneNumber || '');
        setShopNameDraft(profile.shopName || '');
        setDistrictDraft(profile.district || '');
        setAddressDraft(profile.address || '');
        setExperienceDraft(profile.experienceLevel || '');
        setBioDraft(profile.bio || '');
      })
      .catch(() => {
        // Keep clean fallback auth info if profile fetch fails
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const metrics = useMemo(() => {
    const pendingCount = orders.filter(
      (o) => o.status === 'pending' || o.status === 'in_progress'
    ).length;
    const unlockedCount = orders.filter(
      (o) =>
        (o.status === 'approved' || o.status === 'completed') &&
        o.orderCategory !== 'wallet'
    ).length;
    const totalSpent = orders
      .filter(
        (o) =>
          o.orderCategory !== 'wallet' &&
          (o.status === 'approved' ||
            o.status === 'completed' ||
            o.status === 'in_progress')
      )
      .reduce((sum, o) => sum + (Number(o.amountBdt) || 0), 0);
    return { pendingCount, unlockedCount, totalSpent };
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const supportContact = useMemo(
    () =>
      formatSupportContact(
        settings.whatsappNumber,
        `আসসালামু আলাইকুম স্যার, আমার সাহায্য লাগবে।\nSupport ID: ${customerId || (user ? formatCustomerId(user.uid) : '')}${savedDisplayName ? `\nনাম: ${savedDisplayName}` : ''}`
      ),
    [settings.whatsappNumber, customerId, user, savedDisplayName]
  );

  const studentIdCardData = useMemo<StudentIdCardData | null>(() => {
    if (!user) return null;
    return {
      uid: user.uid,
      customerId: customerId || formatCustomerId(user.uid),
      displayName:
        displayNameDraft.trim() ||
        savedDisplayName.trim() ||
        user.displayName?.trim() ||
        user.email?.split('@')[0] ||
        user.phoneNumber ||
        'Academy Member',
      email: user.email || '',
      phone: phoneDraft || user.phoneNumber || '',
      whatsapp: whatsappDraft || phoneDraft || user.phoneNumber || '',
      shopName: shopNameDraft,
      district: districtDraft,
      address: addressDraft,
      experienceLevel: experienceDraft,
      isVerified: user.emailVerified,
    };
  }, [
    user,
    customerId,
    displayNameDraft,
    savedDisplayName,
    phoneDraft,
    whatsappDraft,
    shopNameDraft,
    districtDraft,
    addressDraft,
    experienceDraft,
  ]);

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
          <div className="w-14 h-14 rounded-xl bg-slate-100 text-[#0B1F4D] flex items-center justify-center mx-auto mb-4">
            <UserCircle2 className="w-8 h-8" />
          </div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Customer Portal
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Sign in to access your account
          </h1>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto leading-relaxed">
            আপনার অ্যাকাউন্টের ভেতরেই ওয়ালেট ব্যালেন্স, ডিপোজিট রিকোয়েস্ট, সব
            অর্ডার, সফটওয়্যার লাইসেন্স, বইয়ের টোকেন এবং সার্টিফিকেট এক জায়গায়
            পাবেন।
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Gmail / OTP</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenReaderWithToken('')}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4 text-blue-700" />
              <span>Open PDF Token Reader</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const displayCustomerId = customerId || formatCustomerId(user.uid);
  const effectiveName =
    savedDisplayName.trim() ||
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    user.phoneNumber ||
    'Customer Account';

  const initial = (effectiveName[0] || 'U').toUpperCase();
  const walletBalance = wallet?.balanceBdt ?? 0;

  const navItems: Array<{
    id: AccountTab;
    label: string;
    mobileLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }> = [
    {
      id: 'overview',
      label: 'Overview',
      mobileLabel: 'Overview',
      Icon: LayoutDashboard,
    },
    {
      id: 'wallet',
      label: 'Wallet & Deposit',
      mobileLabel: 'Wallet',
      Icon: Wallet,
      meta: `৳${walletBalance.toLocaleString()}`,
    },
    {
      id: 'orders',
      label: 'Orders & Licenses',
      mobileLabel: 'Orders',
      Icon: ReceiptText,
      meta: String(orders.length),
    },
    {
      id: 'certificates',
      label: 'Certificates',
      mobileLabel: 'Certs',
      Icon: Award,
      meta: String(certificates.length),
    },
    {
      id: 'profile',
      label: 'Profile & Biodata',
      mobileLabel: 'Profile',
      Icon: UserCircle2,
    },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);

    if (!user.emailVerified) {
      setProfileFeedback({
        type: 'error',
        message: 'বায়োডাটা সেভ করতে অনুগ্রহ করে আগে আপনার Gmail ভেরিফাই করুন।',
      });
      return;
    }

    const cleanName = displayNameDraft.trim();
    if (cleanName.length < 2) {
      setProfileFeedback({
        type: 'error',
        message: 'অনুগ্রহ করে কমপক্ষে ২ অক্ষরের একটি সঠিক নাম লিখুন।',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const saved = await saveUserProfile({
        uid: user.uid,
        email: user.email || '',
        displayName: cleanName,
        phone: phoneDraft,
        whatsapp: whatsappDraft,
        shopName: shopNameDraft,
        district: districtDraft,
        address: addressDraft,
        experienceLevel: experienceDraft,
        bio: bioDraft,
      });

      setCustomerId(saved.customerId);
      setSavedDisplayName(saved.displayName);

      // Keep Firebase Auth displayName synced cleanly
      if (user.displayName !== saved.displayName) {
        try {
          await updateUserDisplayName(saved.displayName);
        } catch {
          // Firestore profile is already saved; don't block success
        }
      }

      setProfileFeedback({
        type: 'success',
        message: `আপনার প্রোফাইল ও বায়োডাটা সেভ হয়েছে। Support ID: ${saved.customerId}`,
      });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'প্রোফাইল সেভ করা যায়নি। আবার চেষ্টা করুন।',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyFeedback(null);
    setResendingEmail(true);
    try {
      await resendVerificationEmail();
      setVerifyFeedback({
        type: 'success',
        message:
          'ভেরিফিকেশন লিংক আপনার Gmail ইনবক্সে পাঠানো হয়েছে। ইনবক্স/Spam চেক করুন।',
      });
    } catch (err) {
      setVerifyFeedback({
        type: 'error',
        message: getFriendlyAuthError(err),
      });
    } finally {
      setResendingEmail(false);
    }
  };

  const handleCopySupportId = async () => {
    try {
      await navigator.clipboard.writeText(displayCustomerId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSignOutClick = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const activeNavMeta = navItems.find((item) => item.id === activeTab);

  return (
    <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-5 sm:py-8">
      {/* Top Breadcrumb & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            Account <span aria-hidden="true">/</span>{' '}
            <span className="text-slate-800 font-medium">
              {activeNavMeta?.label || 'Overview'}
            </span>
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5 truncate">
            {activeNavMeta?.label || 'My Account'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopySupportId()}
            title="Copy your Support ID to share with Admin"
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="text-slate-500 font-medium">ID:</span>
            <span className="font-mono font-bold text-[#0B1F4D] tabular-nums">
              {displayCustomerId}
            </span>
            {copiedId ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('wallet')}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Add Money</span>
          </button>
        </div>
      </div>

      {/* Mobile Profile Strip + Horizontal Tab Switcher */}
      <div className="lg:hidden space-y-3 mb-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#0B1F4D] text-white flex items-center justify-center font-bold text-base shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {effectiveName}
              </p>
              <p className="text-xs text-slate-500 truncate">
                <span className="font-mono font-semibold text-[#0B1F4D]">
                  {displayCustomerId}
                </span>
                {shopNameDraft ? ` · ${shopNameDraft}` : ''}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="block text-[11px] text-slate-500">Balance</span>
            <span className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
              ৳{walletBalance.toLocaleString()}
            </span>
          </div>
        </div>

        <nav
          aria-label="Account navigation"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
        >
          {navItems.map(({ id, mobileLabel, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0B1F4D] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Desktop 2-Column Workspace */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* Left Sidebar Navigation (Desktop) */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-20">
          {/* Compact Profile Identity */}
          <div className="p-5 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#0B1F4D] text-white flex items-center justify-center font-bold text-base shrink-0">
                {initial}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {effectiveName}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {shopNameDraft || user.email || user.phoneNumber || 'Customer'}
                </p>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">Support ID</span>
              <button
                type="button"
                onClick={() => void handleCopySupportId()}
                className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0B1F4D] hover:text-blue-700 cursor-pointer tabular-nums"
              >
                <span>{displayCustomerId}</span>
                {copiedId ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3 text-slate-400" />
                )}
              </button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span
                className={
                  user.emailVerified
                    ? 'text-emerald-700 font-medium'
                    : 'text-amber-700 font-medium'
                }
              >
                {user.emailVerified ? 'Gmail verified' : 'Gmail pending'}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  verifiedPhone
                    ? 'text-emerald-700 font-medium'
                    : 'text-slate-500'
                }
              >
                {verifiedPhone ? 'OTP verified' : 'No OTP'}
              </span>
            </div>
          </div>

          {/* Primary Menu Links */}
          <nav aria-label="Account sections" className="p-2 space-y-0.5">
            {navItems.map(({ id, label, Icon, meta }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-lg text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#0B1F4D] text-white font-semibold'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-200' : 'text-slate-500'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {meta !== undefined && (
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        active ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Support & Sign Out Footer */}
          <div className="p-3 mt-1 border-t border-slate-100 space-y-2 bg-slate-50/70">
            <a
              href={supportContact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[38px] px-3 py-2 rounded-lg text-xs font-semibold text-emerald-800 bg-white border border-slate-200 hover:bg-emerald-50 flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Help on WhatsApp</span>
            </a>

            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOutClick()}
              className="w-full min-h-[38px] px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-200/70 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <LogOut className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Right Main Content Viewport */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Friendly Support ID Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    Your Customer Support ID
                  </p>
                  <p className="font-mono text-2xl font-extrabold text-[#0B1F4D] tracking-wide tabular-nums mt-0.5">
                    {displayCustomerId}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    যেকোনো সমস্যা, অর্ডার বা সহায়তার জন্য অ্যাডমিনকে শুধু এই ছোট
                    ID-টি বললেই আপনাকে খুঁজে পাওয়া যাবে।
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopySupportId()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>ID Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowIdCardModal(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <IdCard className="w-3.5 h-3.5 text-[#0B1F4D]" />
                    <span>View ID Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTab('profile')}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <UserCircle2 className="w-3.5 h-3.5 text-slate-600" />
                    <span>Edit Biodata</span>
                  </button>
                </div>
              </div>

              {/* Verification Status Card (Green once Gmail verified; Amber only if Gmail pending) */}
              {(() => {
                const emailDone = Boolean(user.emailVerified);
                const phoneDone = Boolean(verifiedPhone);
                const allDone = emailDone && phoneDone;
                return (
                  <div
                    className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      emailDone
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <ShieldCheck
                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                          emailDone ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            emailDone ? 'text-emerald-950' : 'text-amber-950'
                          }`}
                        >
                          {allDone
                            ? 'Account Verified (Gmail & Mobile OTP)'
                            : emailDone
                            ? 'Gmail Verified ✓'
                            : 'Complete your account verification'}
                        </p>
                        <p
                          className={`text-xs mt-0.5 ${
                            emailDone ? 'text-emerald-900/90' : 'text-amber-900/90'
                          }`}
                        >
                          {allDone
                            ? `আপনার Gmail ও মোবাইল নম্বর (${verifiedPhone}) সফলভাবে ভেরিফাই করা আছে।`
                            : emailDone
                            ? 'আপনার Gmail ভেরিফাই সম্পন্ন হয়েছে। চাইলে বাড়তি নিরাপত্তার জন্য মোবাইল SMS OTP যুক্ত করতে পারেন।'
                            : 'অর্ডার ও বুক টোকেন নিরাপদ রাখতে আপনার Gmail ভেরিফাই করুন।'}
                        </p>
                      </div>
                    </div>
                    {(!emailDone || (!phoneDone && onOpenPhoneOtp)) && (
                      <div className="flex flex-wrap gap-2 shrink-0">
                        {!emailDone && (
                          <button
                            type="button"
                            onClick={() => onChangeTab('profile')}
                            className="min-h-[38px] px-3.5 py-2 bg-amber-900 hover:bg-amber-950 text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            Verify Gmail
                          </button>
                        )}
                        {!phoneDone && onOpenPhoneOtp && (
                          <button
                            type="button"
                            onClick={onOpenPhoneOtp}
                            className={`min-h-[38px] px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap border ${
                              emailDone
                                ? 'bg-white border-emerald-300 hover:bg-emerald-100 text-emerald-950'
                                : 'bg-white border-amber-300 hover:bg-amber-100 text-amber-950'
                            }`}
                          >
                            Verify Mobile OTP
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 4 Key Summary Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => onChangeTab('wallet')}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs text-slate-500">Wallet Balance</p>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                    ৳{walletBalance.toLocaleString()}
                  </p>
                  <p className="text-xs font-medium text-blue-700 mt-2 inline-flex items-center gap-1">
                    <span>Deposit funds</span>
                    <ArrowRight className="w-3 h-3" />
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeTab('orders')}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs text-slate-500">Pending / Active</p>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                    {metrics.pendingCount}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Awaiting approval
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeTab('orders')}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs text-slate-500">Unlocked Items</p>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                    {metrics.unlockedCount}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Books, courses &amp; keys
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeTab('certificates')}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 text-left transition-colors cursor-pointer"
                >
                  <p className="text-xs text-slate-500">Certificates</p>
                  <p className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
                    {certificates.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">
                    Verified academy IDs
                  </p>
                </button>
              </div>

              {/* Quick Actions Strip */}
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h2 className="text-sm font-bold text-slate-900 mb-3">
                  Quick Actions
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenReaderWithToken('')}
                    className="min-h-[44px] px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left text-xs font-semibold text-slate-800 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                    <span className="truncate">PDF Book Reader</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateServices('shop')}
                    className="min-h-[44px] px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left text-xs font-semibold text-slate-800 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                    <span className="truncate">Software &amp; Tools</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateServices('courses')}
                    className="min-h-[44px] px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left text-xs font-semibold text-slate-800 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Video className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                    <span className="truncate">Video Courses</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateServices('remote')}
                    className="min-h-[44px] px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-left text-xs font-semibold text-slate-800 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wrench className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                    <span className="truncate">Remote Service</span>
                  </button>
                </div>
              </div>

              {/* Recent Orders Compact Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Recent Activity
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Total spent on items: ৳{metrics.totalSpent.toLocaleString()}
                    </p>
                  </div>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onChangeTab('orders')}
                      className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <span>View all ({orders.length})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {recentOrders.length === 0 ? (
                  <div className="p-8 text-center">
                    <ReceiptText className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
                    <p className="text-sm font-semibold text-slate-800">
                      No orders yet
                    </p>
                    <p className="text-xs text-slate-500 mt-1 mb-4 max-w-sm mx-auto">
                      ওয়ালেটে টাকা যোগ করে অথবা সরাসরি পছন্দের বই, সফটওয়্যার
                      লাইসেন্স বা কোর্স অর্ডার করুন।
                    </p>
                    <button
                      type="button"
                      onClick={onOpenCheckout}
                      className="min-h-[40px] px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Buy Repair Book
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {recentOrders.map((order) => {
                      const statusMeta = getOrderStatusMeta(order.status);
                      const StatusIcon = statusMeta.Icon;
                      const createdLabel = order.createdAt?.toDate
                        ? order.createdAt.toDate().toLocaleDateString()
                        : 'Today';
                      return (
                        <button
                          key={order.id}
                          type="button"
                          onClick={() => onChangeTab('orders')}
                          className="w-full px-5 py-3.5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {order.itemTitle}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 truncate">
                              <span className="font-mono">
                                #{order.id.slice(0, 8).toUpperCase()}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>
                                {getOrderCategoryLabel(order.orderCategory)}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>{createdLabel}</span>
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                              ৳{order.amountBdt.toLocaleString()}
                            </p>
                            <p
                              className={`inline-flex items-center gap-1 text-xs font-medium mt-0.5 ${statusMeta.textClass}`}
                            >
                              <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{statusMeta.label}</span>
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: WALLET & DEPOSIT */}
          {activeTab === 'wallet' && (
            <WalletPanel
              user={user}
              wallet={wallet}
              orders={orders}
              settings={settings}
              onSignIn={onSignIn}
              onNavigateServices={onNavigateServices}
              onOpenPolicy={onOpenPolicy}
              embedded
            />
          )}

          {/* TAB 3: ORDERS & LICENSES */}
          {activeTab === 'orders' && (
            <MyOrdersPanel
              user={user}
              orders={orders}
              refundRequests={refundRequests}
              whatsappNumber={settings.whatsappNumber}
              onSignIn={() => void onSignIn()}
              onOpenCheckout={onOpenCheckout}
              onOpenWallet={() => onChangeTab('wallet')}
              onOpenReaderWithToken={onOpenReaderWithToken}
              onOpenCourse={onOpenCourse}
              onOpenRefundForOrder={onOpenRefundForOrder}
              embedded
            />
          )}

          {/* TAB 4: CERTIFICATES */}
          {activeTab === 'certificates' && (
            <section className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    My Issued Academy Certificates
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    ১ মাসের লাইভ ট্রেনিং বা ভিডিও কোর্স সম্পন্ন করার পর অ্যাডমিন
                    সার্টিফিকেট ইস্যু করলে এখানে প্রিন্ট ও ভেরিফাই করতে পারবেন।
                  </p>
                </div>
                {onOpenCertificatePortal && (
                  <button
                    type="button"
                    onClick={() => onOpenCertificatePortal()}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#0B1F4D]" />
                    <span>Public Certificate Verifier</span>
                  </button>
                )}
              </div>

              {certificates.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                  <Award className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-800">
                    No certificates issued yet
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    আপনার কোর্স বা লাইভ ট্রেনিং শেষ হলে অ্যাডমিন আপনার
                    অ্যাকাউন্টের সাথে ভেরিফায়েড Certificate ID যুক্ত করে দেবেন।
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0B1F4D]">
                            {cert.certificateId}
                          </span>
                          <span
                            className={`font-semibold ${
                              cert.status === 'valid'
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {cert.status === 'valid' ? 'Verified' : 'Revoked'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">
                          {cert.programTitle}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Recipient: <strong>{cert.studentName}</strong> ·
                          Issued: {cert.issuedDateLabel}
                        </p>
                        {(cert.batchOrRef || cert.gradeOrRemarks) && (
                          <p className="text-xs font-mono text-slate-500">
                            {[cert.batchOrRef, cert.gradeOrRemarks]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setSelectedCertificate(cert)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>View &amp; Print</span>
                        </button>
                        {onOpenCertificatePortal && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCertificatePortal(cert.certificateId)
                            }
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Verify Online</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <PrintableCertificateModal
                certificate={selectedCertificate}
                onClose={() => setSelectedCertificate(null)}
              />
            </section>
          )}

          {/* TAB 5: PROFILE, BIODATA & SECURITY */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Friendly Customer Support ID Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Permanent Customer Support ID
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold text-[#0B1F4D] tracking-wide tabular-nums mt-0.5">
                    {displayCustomerId}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 max-w-lg">
                    এটি আপনার ব্যক্তিগত ছোট সাপোর্ট আইডি। কোনো সমস্যায় অ্যাডমিনকে
                    লম্বা কোডের বদলে শুধু{' '}
                    <strong className="font-mono text-slate-900">
                      {displayCustomerId}
                    </strong>{' '}
                    বললেই অ্যাডমিন প্যানেল থেকে আপনাকে সাথে সাথে খুঁজে পাওয়া
                    যাবে।
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopySupportId()}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {copiedId ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                  <a
                    href={supportContact.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Send ID on WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Live Digital Student ID Card Preview */}
              {studentIdCardData && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col md:flex-row items-center gap-6">
                  <button
                    type="button"
                    onClick={() => setShowIdCardModal(true)}
                    className="cursor-pointer transition-transform hover:scale-[1.015] shrink-0"
                    title="Open full Student ID Card (Front & Back)"
                  >
                    <StudentIdCardFace
                      side="front"
                      data={studentIdCardData}
                      photoDataUrl={idCardPhotoPreview}
                      supportPhone={settings.whatsappNumber}
                      compact
                    />
                  </button>

                  <div className="flex-1 min-w-0 space-y-3 text-center md:text-left">
                    <div>
                      <p className="text-xs font-mono font-bold uppercase tracking-wider text-blue-700">
                        Digital Student ID Card · CR80 Print Ready
                      </p>
                      <h2 className="text-lg font-bold text-slate-900 mt-1">
                        Official Academy ID Card (Front &amp; Back)
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed max-w-lg">
                        নিচের ফর্ম থেকে আপনার নাম, দোকান, মোবাইল, জেলা ও ঠিকানা
                        আপডেট করলেই এই আইডি কার্ডটি স্বয়ংক্রিয়ভাবে আপডেট হবে।
                        ভেতরে নিজের পাসপোর্ট ছবি যোগ করে{' '}
                        <strong className="text-slate-900">
                          Front / Back PNG
                        </strong>{' '}
                        ডাউনলোড বা সরাসরি PVC কার্ড প্রিন্ট করতে পারবেন।
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowIdCardModal(true)}
                        className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <IdCard className="w-4 h-4" />
                        <span>Open Front &amp; Back / Add Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowIdCardModal(true)}
                        className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-4 h-4 text-[#0B1F4D]" />
                        <span>Print / Save PNG</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Editable Biodata Form */}
              <form
                onSubmit={(e) => void handleSaveProfile(e)}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Personal Biodata &amp; Shop Details
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      আপনার নাম, মোবাইল নম্বর, দোকানের নাম ও ঠিকানা সেভ করুন —
                      ডেলিভারি ও সাপোর্টের সময় এটি অ্যাডমিন দেখতে পারবেন।
                    </p>
                  </div>
                  {profileLoading && (
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin shrink-0 mt-1" />
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Full Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      maxLength={SCHEMA_LIMITS.profileName.max}
                      value={displayNameDraft}
                      onChange={(e) => setDisplayNameDraft(e.target.value)}
                      placeholder="আপনার পুরো নাম লিখুন"
                      className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-shop"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Shop / Business Name
                    </label>
                    <input
                      id="profile-shop"
                      type="text"
                      maxLength={SCHEMA_LIMITS.profileShopName.max}
                      value={shopNameDraft}
                      onChange={(e) => setShopNameDraft(e.target.value)}
                      placeholder="যেমন: ভাই ভাই টেলিকম"
                      className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-phone"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      maxLength={SCHEMA_LIMITS.profilePhone.max}
                      value={phoneDraft}
                      onChange={(e) => setPhoneDraft(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-whatsapp"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      WhatsApp Number
                    </label>
                    <input
                      id="profile-whatsapp"
                      type="tel"
                      maxLength={SCHEMA_LIMITS.profilePhone.max}
                      value={whatsappDraft}
                      onChange={(e) => setWhatsappDraft(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-district"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      District / City (জেলা / শহর)
                    </label>
                    <input
                      id="profile-district"
                      type="text"
                      maxLength={SCHEMA_LIMITS.profileDistrict.max}
                      value={districtDraft}
                      onChange={(e) => setDistrictDraft(e.target.value)}
                      placeholder="যেমন: ঢাকা, বগুড়া, চট্টগ্রাম"
                      className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-experience"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Technician Level
                    </label>
                    <select
                      id="profile-experience"
                      value={experienceDraft}
                      onChange={(e) =>
                        setExperienceDraft(
                          e.target.value as UserProfileExperience
                        )
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 cursor-pointer"
                    >
                      <option value="">Select experience level</option>
                      <option value="beginner">Beginner / Student</option>
                      <option value="intermediate">
                        Intermediate Technician
                      </option>
                      <option value="professional">
                        Working Shop Owner / Pro
                      </option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-address"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Full Address (কুরিয়ার ডেলিভারির জন্য)
                  </label>
                  <input
                    id="profile-address"
                    type="text"
                    maxLength={SCHEMA_LIMITS.profileAddress.max}
                    value={addressDraft}
                    onChange={(e) => setAddressDraft(e.target.value)}
                    placeholder="মার্কেট/বাসা, এলাকা, থানা ও জেলা"
                    className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-bio"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Short Bio / Note (ঐচ্ছিক)
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    maxLength={SCHEMA_LIMITS.profileBio.max}
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    placeholder="আপনি কী ধরনের কাজ করেন বা কোন বিষয়ে বেশি আগ্রহী..."
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 resize-y"
                  />
                  <p className="text-[11px] text-slate-400 text-right font-mono tabular-nums">
                    {bioDraft.length}/{SCHEMA_LIMITS.profileBio.max}
                  </p>
                </div>

                {profileFeedback && (
                  <p
                    className={`text-xs font-medium flex items-center gap-1.5 ${
                      profileFeedback.type === 'success'
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {profileFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{profileFeedback.message}</span>
                  </p>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {savingProfile ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>Save Biodata</span>
                  </button>
                </div>
              </form>

              {/* Verification Status */}
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                <div className="px-5 sm:px-6 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Verification &amp; Security
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    আপনার Gmail ও মোবাইল OTP ভেরিফিকেশন স্ট্যাটাস।
                  </p>
                </div>

                {/* Gmail Row */}
                <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Mail
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        user.emailVerified ? 'text-emerald-600' : 'text-slate-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {user.email || 'Gmail not linked'}
                      </p>
                      <p
                        className={`text-xs mt-0.5 font-medium ${
                          user.emailVerified
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {user.emailVerified
                          ? 'Gmail verified'
                          : 'Verification link pending'}
                      </p>
                    </div>
                  </div>
                  {!user.emailVerified && user.email && (
                    <button
                      type="button"
                      disabled={resendingEmail}
                      onClick={() => void handleResendVerification()}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-60"
                    >
                      {resendingEmail && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      <span>Resend Link</span>
                    </button>
                  )}
                </div>

                {verifyFeedback && (
                  <div className="px-5 sm:px-6 py-3 bg-slate-50">
                    <p
                      className={`text-xs font-medium ${
                        verifyFeedback.type === 'success'
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {verifyFeedback.message}
                    </p>
                  </div>
                )}

                {/* Mobile OTP Row */}
                <div className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Smartphone
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        verifiedPhone ? 'text-emerald-600' : 'text-slate-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {verifiedPhone || 'Mobile number not verified'}
                      </p>
                      <p
                        className={`text-xs mt-0.5 font-medium ${
                          verifiedPhone
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {verifiedPhone
                          ? 'SMS OTP verified ✓'
                          : 'Add a phone number for account security (optional)'}
                      </p>
                    </div>
                  </div>
                  {!verifiedPhone && onOpenPhoneOtp && (
                    <button
                      type="button"
                      onClick={onOpenPhoneOtp}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <span>Verify Mobile OTP</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Support & Policies */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">
                  Help, Policies &amp; Session
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={supportContact.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Support</span>
                  </a>
                  <a
                    href={supportContact.telHref}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-600" />
                    <span>Call {supportContact.displayNumber}</span>
                  </a>
                  {onOpenPolicy && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenPolicy('terms')}
                        className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-600" />
                        <span>Terms</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPolicy('refund')}
                        className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCcw className="w-3.5 h-3.5 text-slate-600" />
                        <span>Refund Policy</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleSignOutClick()}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LogOut className="w-3.5 h-3.5" />
                    )}
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <StudentIdCardModal
        isOpen={showIdCardModal}
        data={studentIdCardData}
        supportPhone={settings.whatsappNumber}
        allowPhotoUpload
        onClose={() => setShowIdCardModal(false)}
      />
    </div>
  );
};
