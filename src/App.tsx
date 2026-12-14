import { useEffect, useMemo, useRef, useState } from 'react';
import { onIdTokenChanged, type User } from 'firebase/auth';
import { BellRing, BookOpen, GraduationCap, KeyRound, ShieldCheck } from 'lucide-react';
import { AccountPanel, type AccountTab } from './components/AccountPanel';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { AuthModal, type AuthModalTab } from './components/AuthModal';
import { ChapterSyllabus } from './components/ChapterSyllabus';
import { CheckoutModal } from './components/CheckoutModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveTrainingView } from './components/LiveTrainingView';
import { Navbar, type AppView } from './components/Navbar';
import { PdfReader } from './components/PdfReader';
import { PolicyPages } from './components/PolicyPages';
import { RemoteServiceView } from './components/RemoteServiceView';
import { StorefrontHero } from './components/StorefrontHero';
import { SupportChatWidget } from './components/SupportChatWidget';
import { VideoCoursesView } from './components/VideoCoursesView';
import {
  auth,
  completeGmailSignInLink,
  getFriendlyAuthError,
  isIncomingEmailSignInLink,
  refreshCurrentUser,
  resendVerificationEmail,
  signOutUser,
} from './firebase';
import {
  subscribeToAdminDeviceChangeRequests,
  subscribeToAdminOrders,
  subscribeToAdminRefundRequests,
  subscribeToAdminSupportThreads,
  subscribeToAdminTrainingApplications,
  subscribeToMyDeviceChangeRequests,
  subscribeToMyOrders,
  subscribeToMyRefundRequests,
  subscribeToMyTrainingApplications,
  subscribeToMyWallet,
  subscribeToStoreSettings,
} from './services/storeService';
import {
  ADMIN_EMAIL,
  BOOK_ITEM_ID,
  DEFAULT_SOFTWARE_BOOK_SETTINGS,
  DEFAULT_STORE_SETTINGS,
  SOFTWARE_BOOK_ITEM_ID,
  type BookId,
  type CheckoutItem,
  type DeviceChangeRequestRecord,
  type OrderRecord,
  type RefundRequestRecord,
  type StoreSettings,
  type SupportThreadRecord,
  type TrainingApplicationRecord,
  type WalletRecord,
} from './types/bookStore';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authRevision, setAuthRevision] = useState(0);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [softwareSettings, setSoftwareSettings] = useState<StoreSettings>(
    DEFAULT_SOFTWARE_BOOK_SETTINGS
  );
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
  const [wallet, setWallet] = useState<WalletRecord | null>(null);

  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [accountTab, setAccountTab] = useState<AccountTab>('wallet');
  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedRefundOrderId, setSelectedRefundOrderId] =
    useState<string>('');
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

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

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const getBookCheckoutItem = (bookId: BookId = selectedBookId): CheckoutItem => {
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

  // Check ?token=... or ?refundOrder=... query parameter on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token')?.trim();
    const urlRefundOrder = params.get('refundOrder')?.trim();
    if (urlToken) {
      setReaderToken(urlToken);
      setReaderSampleMode(false);
      setActiveView('reader');
    } else if (urlRefundOrder) {
      setSelectedRefundOrderId(urlRefundOrder);
      setActiveView('refund');
    }
  }, []);

  // Complete incoming Gmail Email-Link sign-in if present in URL
  useEffect(() => {
    if (!isIncomingEmailSignInLink()) return;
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

  // Subscribe to public store configuration in real time
  useEffect(() => {
    const unsubMain = subscribeToStoreSettings(setSettings, 'main');
    const unsubSoftware = subscribeToStoreSettings(
      setSoftwareSettings,
      'software_book'
    );
    return () => {
      unsubMain();
      unsubSoftware();
    };
  }, []);

  // Subscribe to current buyer's own orders, wallet, refund, training & device requests when Gmail verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setMyOrders([]);
      setMyRefundRequests([]);
      setMyTrainingApps([]);
      setMyDeviceChangeRequests([]);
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
    return () => {
      unsubOrders();
      unsubWallet();
      unsubRefunds();
      unsubTraining();
      unsubDeviceReqs();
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

  useEffect(() => {
    const baseTitle = 'Al Amin Hardware Academy — Mobile Repair Book';
    if (isAdmin && adminActionCounts.total > 0) {
      document.title = `(+${adminActionCounts.total}) ${baseTitle}`;
    } else {
      document.title = baseTitle;
    }

    if (!isAdmin) {
      prevAdminTotalRef.current = null;
      return;
    }

    if (
      prevAdminTotalRef.current !== null &&
      adminActionCounts.total > prevAdminTotalRef.current
    ) {
      // Subtle short notification chime when a new order/request arrives while Admin is online
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          gain.gain.setValueAtTime(0.06, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.18);
        }
      } catch {
        // Ignore browser audio autoplay restrictions
      }
    }
    prevAdminTotalRef.current = adminActionCounts.total;
  }, [isAdmin, adminActionCounts.total]);

  const handleSignIn = async (mode: AuthModalTab = 'google') => {
    setAuthError('');
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    setAuthError('');
    setPendingEmailLinkCompletion(false);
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
    setCheckoutItem(getBookCheckoutItem(bookId));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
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
        onOpenAccount={(tab = 'wallet') => {
          setAccountTab(tab);
          setActiveView('account');
        }}
        user={user}
        walletBalance={wallet ? wallet.balanceBdt : null}
        isAdmin={isAdmin}
        adminActionCount={isAdmin ? adminActionCounts.total : 0}
        onSignOut={handleSignOut}
      />

      {isAdmin && adminActionCounts.total > 0 && activeView !== 'admin' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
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
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs text-amber-950">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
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
                      void refreshCurrentUser().then((u) => {
                        if (u) {
                          setUser(u);
                          setAuthRevision((r) => r + 1);
                        }
                      });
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

      <main className="flex-1">
        {activeView === 'storefront' && (
          <>
            <StorefrontHero
              selectedBookId={selectedBookId}
              onSelectBook={setSelectedBookId}
              hardwareSettings={settings}
              softwareSettings={softwareSettings}
              onBuyClick={(bookId) => handleOpenBookCheckout(bookId)}
              onOpenSample={(bookId) => handleOpenSample(1, bookId)}
              onOpenTokenReader={(bookId) => handleOpenTokenReader('', bookId)}
            />

            <ChapterSyllabus
              selectedBookId={selectedBookId}
              onSelectBook={setSelectedBookId}
              onOpenSampleAtPage={(page, bookId) => handleOpenSample(page, bookId)}
              onOpenTokenReader={(bookId) => handleOpenTokenReader('', bookId)}
            />

            {/* Author, 15+ Years Live Shop Training & Academy Services Section */}
            <section className="bg-white py-14 lg:py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-slate-200 rounded-lg p-6 sm:p-10 bg-slate-50">
                  <div className="lg:col-span-7">
                    <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
                      Senior Trainer (Renowned Institute) · 15+ Years Experience
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 mb-3">
                      MD Al Amin Sarkar · দোকানে ১ মাসের লাইভ প্র্যাকটিক্যাল প্রশিক্ষণ
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4">
                      Diploma Engineer (Computer Technology),{' '}
                      <strong className="text-slate-900">
                        দেশের স্বনামধন্য ট্রেনিং ইনস্টিটিউটে কর্মরত সিনিয়র
                        ট্রেইনার
                      </strong>{' '}
                      এবং ১৫+ বছরের বাস্তব সার্ভিসিং অভিজ্ঞতাসম্পন্ন MD Al Amin
                      Sarkar-এর তত্ত্বাবধানে পূর্ণাঙ্গ থিওরি ক্লাস ও দোকানে
                      প্রতিদিন আসা কাস্টমারের লাইভ ফোন দিয়ে ১ মাসের প্র্যাকটিক্যাল
                      কাজ শিখুন (প্রতি ব্যাচে আসন সংখ্যা মাত্র ৬ জন, মোট ফি
                      ৳২০,০০০ — সিট বুকিং ৳২,০০০ ও PDF বই ফ্রি)। পাশাপাশি
                      ওয়ালেটে ব্যালেন্স ডিপোজিট করে ৩০৮ পৃষ্ঠার বই, অনলাইন ভিডিও
                      কোর্স ও রিমোট সার্ভিসও নিতে পারবেন।
                    </p>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-700 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="w-4 h-4 text-[#0B1F4D]" />
                        Full Theory + Live Shop Practical (6 Seats/Batch)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Wallet Deposit & Direct Pay
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-blue-700" />
                        Unique Access Token Delivery
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-slate-700" />
                        All 308 Pages Indexed
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveView('training')}
                        className="w-full min-h-[44px] py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>Apply Live Training</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          selectedBookId === SOFTWARE_BOOK_ITEM_ID
                            ? !softwareSettings.isAvailable
                            : !settings.isAvailable
                        }
                        onClick={() => handleOpenBookCheckout(selectedBookId)}
                        className="w-full min-h-[44px] py-3 px-4 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        {selectedBookId === SOFTWARE_BOOK_ITEM_ID
                          ? `Buy Software PDF — ৳${softwareSettings.priceBdt}`
                          : `Buy Hardware PDF — ৳${settings.priceBdt}`}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountTab('wallet');
                          setActiveView('account');
                        }}
                        className="min-h-[40px] py-2 px-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        My Account
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveView('courses')}
                        className="min-h-[40px] py-2 px-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        Courses
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveView('remote')}
                        className="min-h-[40px] py-2 px-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        Remote
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'training' && (
          <LiveTrainingView
            user={user}
            isAdmin={isAdmin}
            settings={settings}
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
            initialCourseId={selectedCourseId}
          />
        )}

        {activeView === 'remote' && (
          <RemoteServiceView
            settings={settings}
            isAdmin={isAdmin}
            onOrderService={(item) => setCheckoutItem(item)}
            onOpenAdminServices={() => {
              setAdminTab('remote');
              setActiveView('admin');
            }}
          />
        )}

        {activeView === 'account' && (
          <AccountPanel
            user={user}
            activeTab={accountTab}
            onChangeTab={setAccountTab}
            wallet={wallet}
            orders={myOrders}
            refundRequests={myRefundRequests}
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
            onOpenPolicy={(mode) => {
              setSelectedRefundOrderId('');
              setActiveView(mode);
            }}
          />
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
            onSignIn={() => void handleSignIn('google')}
            onBuyBook={(bookId) => handleOpenBookCheckout(bookId)}
            onBackToStore={() => setActiveView('storefront')}
          />
        )}

        {activeView === 'admin' && isAdmin && user && (
          <AdminDashboard
            user={user}
            settings={settings}
            softwareSettings={softwareSettings}
            initialTab={adminTab}
            liveOrders={adminOrders}
            liveRefundRequests={adminRefundRequests}
            liveTrainingApps={adminTrainingApps}
            liveChatThreads={adminChatThreads}
            liveDeviceChangeRequests={adminDeviceChangeRequests}
            onSettingsSaved={setSettings}
            onSoftwareSettingsSaved={setSoftwareSettings}
            onPreviewReaderWithToken={(code) => handleOpenTokenReader(code)}
          />
        )}
      </main>

      {activeView !== 'reader' && (
        <footer className="bg-[#0B1F4D] text-blue-100 border-t border-blue-900 pb-20 md:pb-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-white text-sm">
                MD Al Amin Sarkar · Al Amin Hardware Academy
              </p>
              <p className="text-blue-200/80 mt-0.5">
                Repair Book · Live Training · Video Courses · Wallet · Remote Servicing
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-blue-200">
              <button
                type="button"
                onClick={() => handleOpenSample(1)}
                className="hover:text-white cursor-pointer"
              >
                Free Sample
              </button>
              <button
                type="button"
                onClick={() => setActiveView('training')}
                className="hover:text-white cursor-pointer"
              >
                Live Training
              </button>
              <button
                type="button"
                onClick={() => setActiveView('courses')}
                className="hover:text-white cursor-pointer"
              >
                Video Courses
              </button>
              <button
                type="button"
                onClick={() => setActiveView('remote')}
                className="hover:text-white cursor-pointer"
              >
                Remote Service
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountTab('wallet');
                  setActiveView('account');
                }}
                className="hover:text-white cursor-pointer"
              >
                Account & Wallet
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountTab('orders');
                  setActiveView('account');
                }}
                className="hover:text-white cursor-pointer"
              >
                My Orders
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRefundOrderId('');
                  setActiveView('refund');
                }}
                className="hover:text-white cursor-pointer"
              >
                Refund Policy
              </button>
              <button
                type="button"
                onClick={() => setActiveView('terms')}
                className="hover:text-white cursor-pointer"
              >
                Terms & Conditions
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
                  Seller Admin
                </button>
              )}
            </div>
          </div>
          <div className="border-t border-blue-900/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-blue-200/80">
              <p>
                © {new Date().getFullYear()} Al Amin Hardware Academy · MD Al Amin
                Sarkar. All Rights Reserved.
              </p>
              <p>
                বই, ভিডিও কোর্স ও ওয়েবসাইটের সকল কনটেন্ট কপিরাইট আইনে সংরক্ষিত — অনুমতি ছাড়া কপি বা শেয়ার করা দণ্ডনীয়।
              </p>
            </div>
          </div>
        </footer>
      )}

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
            setSelectedRefundOrderId('');
            setActiveView(mode);
          }}
        />
      )}

      {activeView !== 'reader' && (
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
