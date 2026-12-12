import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BookOpen, KeyRound, ShieldCheck } from 'lucide-react';
import { AccountPanel, type AccountTab } from './components/AccountPanel';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { ChapterSyllabus } from './components/ChapterSyllabus';
import { CheckoutModal } from './components/CheckoutModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type AppView } from './components/Navbar';
import { PdfReader } from './components/PdfReader';
import { PolicyPages } from './components/PolicyPages';
import { RemoteServiceView } from './components/RemoteServiceView';
import { StorefrontHero } from './components/StorefrontHero';
import { VideoCoursesView } from './components/VideoCoursesView';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  fetchStoreSettings,
  subscribeToMyOrders,
  subscribeToMyRefundRequests,
  subscribeToMyWallet,
} from './services/storeService';
import {
  ADMIN_EMAIL,
  BOOK_ITEM_ID,
  DEFAULT_STORE_SETTINGS,
  type CheckoutItem,
  type OrderRecord,
  type RefundRequestRecord,
  type StoreSettings,
  type WalletRecord,
} from './types/bookStore';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [myRefundRequests, setMyRefundRequests] = useState<
    RefundRequestRecord[]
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
  const [authError, setAuthError] = useState('');

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const defaultBookCheckoutItem: CheckoutItem = {
    category: 'book',
    itemId: BOOK_ITEM_ID,
    title: settings.bookTitle || 'Android Mobile Hardware & Schematic Repair',
    priceBdt: settings.priceBdt,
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

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Fetch public store configuration
  useEffect(() => {
    void fetchStoreSettings().then(setSettings);
  }, []);

  // Subscribe to current buyer's own orders, wallet & refund applications when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setMyOrders([]);
      setMyRefundRequests([]);
      setWallet(null);
      return;
    }
    const unsubOrders = subscribeToMyOrders(user.uid, setMyOrders);
    const unsubWallet = subscribeToMyWallet(user.uid, setWallet);
    const unsubRefunds = subscribeToMyRefundRequests(
      user.uid,
      setMyRefundRequests
    );
    return () => {
      unsubOrders();
      unsubWallet();
      unsubRefunds();
    };
  }, [authReady, user]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(
        msg.includes('popup-blocked')
          ? 'Browser blocked the Google Sign-In popup. Please allow popups for this site and click Sign In again.'
          : msg
      );
    }
  };

  const handleSignOut = async () => {
    setAuthError('');
    await signOutUser();
    if (activeView === 'admin') {
      setActiveView('storefront');
    }
  };

  const handleOpenSample = (page = 1) => {
    setReaderToken('');
    setReaderSampleMode(true);
    setReaderInitialPage(page);
    setActiveView('reader');
  };

  const handleOpenTokenReader = (token = '') => {
    setReaderSampleMode(false);
    setReaderToken(token);
    setReaderInitialPage(1);
    setActiveView('reader');
  };

  const handleOpenBookCheckout = () => {
    setCheckoutItem(defaultBookCheckoutItem);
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
        onSignOut={handleSignOut}
      />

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
              settings={settings}
              onBuyClick={handleOpenBookCheckout}
              onOpenSample={() => handleOpenSample(1)}
              onOpenTokenReader={() => handleOpenTokenReader('')}
            />

            <ChapterSyllabus
              onOpenSampleAtPage={(page) => handleOpenSample(page)}
              onOpenTokenReader={() => handleOpenTokenReader('')}
            />

            {/* Author & Token Delivery Section */}
            <section className="bg-white py-14 lg:py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-slate-200 rounded-lg p-6 sm:p-10 bg-slate-50">
                  <div className="lg:col-span-8">
                    <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
                      About Author & Academy Services
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 mb-3">
                      Written by MD Al Amin Sarkar
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4">
                      Diploma Engineer (Computer Technology), Mobile Engineer
                      (Hardware & Software), and Lead Trainer. আগে অ্যাকাউন্টের
                      ওয়ালেটে ব্যালেন্স ডিপোজিট করুন—অ্যাডমিন অনুমোদন দিলেই
                      অটোমেটিক যোগ হবে, তারপর ৩০০+ পৃষ্ঠার বই, অনলাইন ভিডিও
                      কোর্স ও Android/iPhone রিমোট সার্ভিস এক জায়গা থেকেই নিতে
                      পারবেন।
                    </p>
                    <div className="flex flex-wrap gap-6 text-xs text-slate-700 font-medium">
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

                  <div className="lg:col-span-4 flex flex-col gap-3">
                    <button
                      type="button"
                      disabled={!settings.isAvailable}
                      onClick={handleOpenBookCheckout}
                      className="w-full py-3 px-5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      Buy Full Book — ৳{settings.priceBdt}
                    </button>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountTab('wallet');
                          setActiveView('account');
                        }}
                        className="py-2.5 px-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        My Account
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveView('courses')}
                        className="py-2.5 px-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        Courses
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveView('remote')}
                        className="py-2.5 px-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer"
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
            onSignIn={handleSignIn}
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
            onSignIn={handleSignIn}
          />
        )}

        {activeView === 'reader' && (
          <PdfReader
            initialToken={readerToken}
            initialSampleMode={readerSampleMode}
            initialPage={readerInitialPage}
            onBuyBook={handleOpenBookCheckout}
            onBackToStore={() => setActiveView('storefront')}
          />
        )}

        {activeView === 'admin' && isAdmin && user && (
          <AdminDashboard
            user={user}
            settings={settings}
            initialTab={adminTab}
            onSettingsSaved={setSettings}
            onPreviewReaderWithToken={(code) => handleOpenTokenReader(code)}
          />
        )}
      </main>

      {activeView !== 'reader' && (
        <footer className="bg-[#0B1F4D] text-blue-100 border-t border-blue-900 pb-20 md:pb-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-white text-sm">
                MD Al Amin Sarkar · Al Amin Hardware Academy
              </p>
              <p className="text-blue-200/80 mt-0.5">
                Repair Book · Video Courses · Wallet · Android & iPhone Remote Servicing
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
