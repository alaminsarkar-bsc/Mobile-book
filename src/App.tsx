import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { BookOpen, KeyRound, ShieldCheck } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { ChapterSyllabus } from './components/ChapterSyllabus';
import { CheckoutModal } from './components/CheckoutModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MyOrdersPanel } from './components/MyOrdersPanel';
import { Navbar, type AppView } from './components/Navbar';
import { PdfReader } from './components/PdfReader';
import { StorefrontHero } from './components/StorefrontHero';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  fetchStoreSettings,
  subscribeToMyOrders,
} from './services/storeService';
import {
  ADMIN_EMAIL,
  DEFAULT_STORE_SETTINGS,
  type OrderRecord,
  type StoreSettings,
} from './types/bookStore';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);

  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [readerToken, setReaderToken] = useState('');
  const [readerSampleMode, setReaderSampleMode] = useState(false);
  const [readerInitialPage, setReaderInitialPage] = useState(1);
  const [authError, setAuthError] = useState('');

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Check ?token=... query parameter on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token')?.trim();
    if (urlToken) {
      setReaderToken(urlToken);
      setReaderSampleMode(false);
      setActiveView('reader');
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

  // Subscribe to current buyer's own orders only when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setMyOrders([]);
      return;
    }
    const unsubscribe = subscribeToMyOrders(user.uid, setMyOrders);
    return unsubscribe;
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

  const handleScrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'reader' && !readerToken && !readerSampleMode) {
            setReaderSampleMode(false);
          }
          setActiveView(view);
        }}
        onScrollToSection={handleScrollToSection}
        user={user}
        isAdmin={isAdmin}
        onSignIn={handleSignIn}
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
              onBuyClick={() => setCheckoutOpen(true)}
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
                      About Author & Licensing
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 mb-3">
                      Written by MD Al Amin Sarkar
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4">
                      Diploma Engineer (Computer Technology), Mobile Engineer
                      (Hardware & Software), and Lead Trainer. দীর্ঘ বছরের বাস্তব
                      ওয়ার্কশপ ও প্রশিক্ষণ অভিজ্ঞতা থেকে নতুন ও অ্যাডভান্সড
                      টেকনিশিয়ানদের জন্য বইটি সাজানো হয়েছে।
                    </p>
                    <div className="flex flex-wrap gap-6 text-xs text-slate-700 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Verified Payment Approval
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
                      onClick={() => setCheckoutOpen(true)}
                      className="w-full py-3 px-5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      Buy Full Book — ৳{settings.priceBdt}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenTokenReader('')}
                      className="w-full py-3 px-5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      Already Paid? Enter Access Token
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'orders' && (
          <MyOrdersPanel
            user={user}
            orders={myOrders}
            onSignIn={handleSignIn}
            onOpenCheckout={() => setCheckoutOpen(true)}
            onOpenReaderWithToken={(code) => handleOpenTokenReader(code)}
          />
        )}

        {activeView === 'reader' && (
          <PdfReader
            initialToken={readerToken}
            initialSampleMode={readerSampleMode}
            initialPage={readerInitialPage}
            onBuyBook={() => setCheckoutOpen(true)}
            onBackToStore={() => setActiveView('storefront')}
          />
        )}

        {activeView === 'admin' && isAdmin && user && (
          <AdminDashboard
            user={user}
            settings={settings}
            onSettingsSaved={setSettings}
            onPreviewReaderWithToken={(code) => handleOpenTokenReader(code)}
          />
        )}
      </main>

      {activeView !== 'reader' && (
        <footer className="bg-[#0B1F4D] text-blue-100 border-t border-blue-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div>
              <p className="font-semibold text-white text-sm">
                MD Al Amin Sarkar · Mobile Hardware & Schematic Repair
              </p>
              <p className="text-blue-200/80 mt-0.5">
                Complete 18-Chapter Training Edition · 2026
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
                onClick={() => setActiveView('orders')}
                className="hover:text-white cursor-pointer"
              >
                My Orders
              </button>
              <button
                type="button"
                onClick={() => handleOpenTokenReader('')}
                className="hover:text-white cursor-pointer"
              >
                Token Reader
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveView('admin')}
                  className="hover:text-white font-semibold cursor-pointer"
                >
                  Seller Admin
                </button>
              )}
            </div>
          </div>
        </footer>
      )}

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        settings={settings}
        user={user}
        onSignIn={handleSignIn}
        onOrderSubmitted={() => setActiveView('orders')}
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
