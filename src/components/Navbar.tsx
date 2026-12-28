import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  Globe,
  GraduationCap,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  ScreenShare,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserCircle2,
  Video,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import type { AccountTab } from './AccountPanel';
import { PWAInstallButton } from './PWAInstallButton';
import { formatSupportContact } from '../types/bookStore';
import { LANGUAGE_OPTIONS, useLanguage } from '../i18n/LanguageContext';

export type AppView =
  | 'storefront'
  | 'shop'
  | 'training'
  | 'courses'
  | 'remote'
  | 'desk'
  | 'tools'
  | 'parts'
  | 'certificates'
  | 'account'
  | 'reader'
  | 'admin'
  | 'terms'
  | 'refund'
  | 'hishabdesk';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAccount: (tab?: AccountTab) => void;
  user: User | null;
  walletBalance: number | null;
  isAdmin: boolean;
  adminActionCount?: number;
  cartCount?: number;
  apkDownloadUrl?: string;
  exeDownloadUrl?: string;
  brandShortName?: string;
  supportPhone?: string;
  onOpenSample?: () => void;
  onOpenCart?: () => void;
  onBack?: () => void;
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  onOpenAccount,
  user,
  walletBalance,
  isAdmin,
  adminActionCount = 0,
  cartCount = 0,
  apkDownloadUrl = '',
  exeDownloadUrl = '',
  brandShortName = 'Al Amin Academy',
  supportPhone = '',
  onOpenSample,
  onOpenCart,
  onBack,
  drawerOpen: controlledDrawerOpen,
  onDrawerOpenChange,
  onSignOut,
}) => {
  const { language, setLanguage, currentOption, t } = useLanguage();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [internalDrawerOpen, setInternalDrawerOpen] = useState(false);
  const drawerOpen =
    controlledDrawerOpen !== undefined ? controlledDrawerOpen : internalDrawerOpen;
  const setDrawerOpen = (next: boolean) => {
    if (onDrawerOpenChange) {
      onDrawerOpenChange(next);
    } else {
      setInternalDrawerOpen(next);
    }
  };
  const menuRef = useRef<HTMLDivElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setLangMenuOpen(false);
  }, [activeView]);

  useEffect(() => {
    if (!drawerOpen && !langMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerOpen, langMenuOpen]);

  const navigateFromDrawer = (view: AppView) => {
    setDrawerOpen(false);
    onNavigate(view);
  };

  const openAccountFromDrawer = (tab: AccountTab) => {
    setDrawerOpen(false);
    onOpenAccount(tab);
  };

  const handleReloadPage = () => {
    setAccountMenuOpen(false);
    setDrawerOpen(false);
    window.location.reload();
  };

  const contact = formatSupportContact(
    supportPhone,
    'আসসালামু আলাইকুম স্যার, Al Amin Hardware Academy অ্যাপ থেকে যোগাযোগ করছি।'
  );

  const isSubView = activeView !== 'storefront';
  const mobileScreenTitle =
    activeView === 'storefront'
      ? language === 'bn' || language === 'hi' || language === 'ur'
        ? t.mobileTitles.storefront
        : brandShortName || t.mobileTitles.storefront
      : t.mobileTitles[activeView];

  return (
    <>
      {/* Android Native Top AppBar (Mobile Only < md) */}
      <header className="md:hidden sticky top-0 z-40 bg-[#0B1F4D] text-white shadow-sm pt-safe select-none">
        <div className="h-14 px-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.nav.openMenu}
              className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 active:bg-white/30 border border-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>

            {isSubView && (
              <button
                type="button"
                onClick={() => (onBack ? onBack() : onNavigate('storefront'))}
                aria-label={t.nav.backToHome}
                className="w-8 h-9 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/25 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-[18px] h-[18px] rtl:rotate-180" />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                isSubView
                  ? onBack
                    ? onBack()
                    : onNavigate('storefront')
                  : setDrawerOpen(true)
              }
              className="flex items-center gap-2 min-w-0 flex-1 text-start cursor-pointer"
            >
              {!isSubView && (
                <img
                  src={brandLogoImg}
                  alt="Al Amin Hardware Academy Logo"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover border border-white/25 shrink-0"
                />
              )}
              <span className="font-bold text-sm tracking-tight truncate block">
                {mobileScreenTitle}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Open Shopping Cart"
                className="relative w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20 transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-[18px] h-[18px]" />
                {cartCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-emerald-400 text-slate-950 font-mono text-[10px] font-extrabold flex items-center justify-center tabular-nums leading-none">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            <PWAInstallButton
              variant="compact"
              apkDownloadUrl={apkDownloadUrl}
              exeDownloadUrl={exeDownloadUrl}
              mobileDark
            />

            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                aria-label="Open Seller Admin Panel"
                className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  activeView === 'admin'
                    ? 'bg-white/20 text-white'
                    : 'hover:bg-white/10 text-blue-100'
                }`}
              >
                <ShieldCheck className="w-[18px] h-[18px]" />
                {adminActionCount > 0 && (
                  <span className="absolute top-0.5 right-0 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white font-mono text-[9px] font-bold flex items-center justify-center tabular-nums leading-none">
                    +{adminActionCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('reader')}
              aria-label="Access PDF Reader"
              className="ml-1 inline-flex items-center gap-1 px-2.5 h-8 rounded-full bg-white text-[#0B1F4D] text-xs font-bold active:bg-blue-50 cursor-pointer shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{t.nav.pdfShort}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Sticky Header (Preserved for md+ screens with Top-Left Menu Bar button) */}
      <header className="hidden md:block sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-5 lg:px-6 xl:px-10 h-16 flex items-center justify-between gap-2 lg:gap-3">
          {/* Zone 1: Top-Left Menu Bar Button + Brand Wordmark */}
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.nav.openMenu}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold rounded-md transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4 text-[#0B1F4D]" />
              <span className="hidden xl:inline">{t.nav.menu}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="flex items-center gap-2 text-start shrink-0 cursor-pointer whitespace-nowrap min-w-0"
            >
              <img
                src={brandLogoImg}
                alt="Al Amin Hardware Academy Logo"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-md object-cover border border-[#0B1F4D]/15 shadow-xs shrink-0"
              />
              <span className="font-bold text-sm xl:text-base tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[125px] xl:max-w-none">
                {brandShortName || 'Al Amin Academy'}
              </span>
            </button>
          </div>

          {/* Zone 2: Concise Single-Line Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center md:gap-2 lg:gap-2.5 xl:gap-5 text-xs xl:text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'storefront'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.nav.repairBook}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'shop'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.nav.shop}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('training')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'training'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.nav.training}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'courses'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.nav.courses}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('remote')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'remote'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.nav.remote}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('desk')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'desk'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ScreenShare className="w-3.5 h-3.5" />
              <span>{t.nav.desk}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tools')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'tools'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{t.nav.tools}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('parts')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'parts'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-emerald-700" />
              <span>{t.nav.partsHub}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hishabdesk')}
              className={`hidden lg:inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'hishabdesk'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>{t.nav.hishabDesk}</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeView === 'admin'
                    ? 'text-blue-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.nav.admin}</span>
                {adminActionCount > 0 && (
                  <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                    +{adminActionCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* Zone 3: Language Switcher, Cart, App Install, Account Dropdown + Access PDF CTA */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                aria-label={t.common.selectLanguage}
                title={t.common.selectLanguage}
                className="min-h-[38px] inline-flex items-center gap-1 px-2 py-1.5 text-xs font-bold border border-slate-300 text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-[#0B1F4D] shrink-0" />
                <span>{currentOption.shortLabel}</span>
              </button>
              {langMenuOpen && (
                <div className="absolute end-0 mt-2 w-40 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = opt.code === language;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          setLanguage(opt.code);
                          setLangMenuOpen(false);
                        }}
                        className={`w-full px-3 py-2 text-start text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-blue-50 text-[#0B1F4D] font-bold'
                            : 'text-slate-700 hover:bg-slate-50 font-medium'
                        }`}
                      >
                        <span>{opt.nativeLabel}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {opt.englishName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {onOpenCart && (
              <button
                type="button"
                onClick={onOpenCart}
                aria-label="Open Shopping Cart"
                className="relative min-h-[38px] inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShoppingCart className="w-4 h-4 text-[#0B1F4D]" />
                {cartCount > 0 && (
                  <span className="font-mono text-[11px] font-bold bg-[#0B1F4D] text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            <PWAInstallButton
              variant="compact"
              apkDownloadUrl={apkDownloadUrl}
              exeDownloadUrl={exeDownloadUrl}
            />
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className={`min-h-[38px] inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeView === 'account'
                      ? 'border-[#0B1F4D] bg-blue-50 text-[#0B1F4D]'
                      : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <UserCircle2 className="w-4 h-4 text-[#0B1F4D] shrink-0" />
                  <span className="hidden xl:inline">{t.nav.account}</span>
                  {walletBalance !== null && (
                    <span className="font-mono text-xs text-emerald-700 font-bold tabular-nums">
                      ৳{walletBalance.toLocaleString()}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute end-0 mt-2 w-60 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {user.displayName || 'Customer Account'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAccount('overview');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-start text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#0B1F4D]" />
                      <span>{t.nav.accountOverview}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAccount('wallet');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-start text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-blue-700" />
                        <span>{t.nav.myWallet}</span>
                      </span>
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        ৳{(walletBalance ?? 0).toLocaleString()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAccount('orders');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-start text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <ReceiptText className="w-4 h-4 text-blue-700" />
                      <span>{t.nav.myOrders}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAccount('certificates');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-start text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-amber-600" />
                      <span>{t.nav.myCertificates}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAccount('profile');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-start text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <UserCircle2 className="w-4 h-4 text-slate-600" />
                      <span>{t.nav.profileSecurity}</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onNavigate('admin');
                        }}
                        className="w-full min-h-[42px] px-4 py-2.5 text-start text-xs font-semibold text-[#0B1F4D] hover:bg-blue-50 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#0B1F4D]" />
                          <span>{t.nav.sellerAdmin}</span>
                        </span>
                        {adminActionCount > 0 && (
                          <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                            +{adminActionCount}
                          </span>
                        )}
                      </button>
                    )}

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      onClick={handleReloadPage}
                      className="w-full min-h-[42px] px-4 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 text-blue-700" />
                      <span>{t.nav.refreshReload}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 text-start text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t.nav.signOut}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAccount('wallet')}
                aria-label={t.nav.account}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 text-xs xl:text-sm font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeView === 'account'
                    ? 'border-[#0B1F4D] bg-blue-50 text-[#0B1F4D]'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <UserCircle2 className="w-4 h-4" />
                <span className="hidden xl:inline">{t.nav.account}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('reader')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B1F4D] hover:bg-[#132F73] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{t.nav.accessPdf}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Universal Slide-Out Left Menu Bar Drawer (Mobile & Desktop, Portaled to document.body) */}
      {drawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[90] flex select-none">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
              onClick={() => setDrawerOpen(false)}
            />
            <aside
              aria-label="App Navigation Menu Bar"
              className="relative w-[82vw] max-w-[320px] h-full bg-white shadow-2xl flex flex-col z-10 overflow-hidden"
            >
              {/* Drawer Header Profile */}
              <div className="bg-[#0B1F4D] text-white px-4 pt-5 pb-4 pt-safe shrink-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={brandLogoImg}
                      alt="Al Amin Hardware Academy Logo"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-xl object-cover border border-white/25 shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {user
                          ? user.displayName || 'Verified Student'
                          : brandShortName || 'Al Amin Academy'}
                      </p>
                      <p className="text-[11px] text-blue-200 truncate">
                        {user
                          ? user.email || user.phoneNumber || 'Account Active'
                          : 'Sign in to sync orders & wallet'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close Menu"
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 bg-white/10 rounded-lg px-3 py-2 text-xs">
                  <span className="text-blue-100">{t.nav.walletBalance}</span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums">
                    ৳{(walletBalance ?? 0).toLocaleString()}
                  </span>
                </div>

                {/* 4-Language Selector Grid (Bangla, English, Hindi, Urdu) */}
                <div className="mt-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-blue-200/90 mb-1.5 flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    <span>{t.common.language}</span>
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = opt.code === language;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => setLanguage(opt.code)}
                          className={`min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-white text-[#0B1F4D] shadow-xs'
                              : 'bg-white/10 text-blue-100 hover:bg-white/20'
                          }`}
                        >
                          {opt.nativeLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Scrollable Drawer Menu Items */}
              <div className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
                <div className="space-y-1.5">
                  <PWAInstallButton
                    variant="menuItem"
                    apkDownloadUrl={apkDownloadUrl}
                    exeDownloadUrl={exeDownloadUrl}
                  />
                  <button
                    type="button"
                    onClick={handleReloadPage}
                    className="w-full min-h-[44px] px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <RefreshCw className="w-4 h-4 text-[#0B1F4D]" />
                      <span>{t.nav.refreshReload}</span>
                    </span>
                  </button>
                </div>

                <div>
                  <p className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                    {t.nav.academyStore}
                  </p>
                  <div className="space-y-0.5">
                    {[
                      {
                        view: 'storefront' as AppView,
                        label: `${t.nav.home} · ${t.nav.repairBook}`,
                        icon: Home,
                      },
                      {
                        view: 'shop' as AppView,
                        label: t.nav.shop,
                        icon: ShoppingBag,
                      },
                      {
                        view: 'training' as AppView,
                        label: t.nav.training,
                        icon: GraduationCap,
                      },
                      {
                        view: 'courses' as AppView,
                        label: t.nav.courses,
                        icon: Video,
                      },
                      {
                        view: 'remote' as AppView,
                        label: t.nav.remote,
                        icon: MonitorSmartphone,
                      },
                      {
                        view: 'desk' as AppView,
                        label: `${t.mobileTitles.desk} (Screen Share)`,
                        icon: ScreenShare,
                      },
                      {
                        view: 'tools' as AppView,
                        label: t.nav.tools,
                        icon: Wrench,
                      },
                      {
                        view: 'parts' as AppView,
                        label: t.mobileTitles.parts,
                        icon: Store,
                      },
                      {
                        view: 'hishabdesk' as AppView,
                        label: t.mobileTitles.hishabdesk,
                        icon: Store,
                      },
                      {
                        view: 'certificates' as AppView,
                        label: t.nav.verifyCert,
                        icon: Award,
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = activeView === item.view;
                      return (
                        <button
                          key={item.view}
                          type="button"
                          onClick={() => navigateFromDrawer(item.view)}
                          className={`w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-50 text-[#0B1F4D]'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon
                              className={`w-4 h-4 ${
                                active ? 'text-[#0B1F4D]' : 'text-slate-500'
                              }`}
                            />
                            <span>{item.label}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                    {t.nav.readerAccount}
                  </p>
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => navigateFromDrawer('reader')}
                      className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <KeyRound className="w-4 h-4 text-blue-700" />
                        <span>{t.nav.accessPdfToken}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180" />
                    </button>

                    {onOpenSample && (
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onOpenSample();
                        }}
                        className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <BookOpen className="w-4 h-4 text-emerald-600" />
                          <span>{t.nav.readFreeSample}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openAccountFromDrawer('wallet')}
                      className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <Wallet className="w-4 h-4 text-emerald-700" />
                        <span>{t.nav.myWallet}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openAccountFromDrawer('orders')}
                      className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="flex items-center gap-3">
                        <ReceiptText className="w-4 h-4 text-blue-700" />
                        <span>{t.nav.myOrders}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180" />
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => navigateFromDrawer('admin')}
                        className="w-full min-h-[44px] px-3 rounded-lg flex items-center justify-between text-xs font-bold text-[#0B1F4D] bg-blue-50/70 hover:bg-blue-100 cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <ShieldCheck className="w-4 h-4 text-[#0B1F4D]" />
                          <span>{t.nav.sellerAdmin}</span>
                        </span>
                        {adminActionCount > 0 && (
                          <span className="font-mono text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums">
                            +{adminActionCount}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                    {t.nav.supportLegal}
                  </p>
                  <div className="px-3 py-1.5 grid grid-cols-1 gap-1.5">
                    <a
                      href={contact.telHref}
                      className="min-h-[38px] inline-flex items-center justify-center gap-1.5 bg-[#0B1F4D] text-white text-xs font-mono font-semibold rounded-lg"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t.nav.call}: {contact.displayNumber}</span>
                    </a>
                    <a
                      href={contact.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] inline-flex items-center justify-center gap-1.5 bg-emerald-600 text-white text-xs font-mono font-semibold rounded-lg"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t.nav.whatsapp}: {contact.displayNumber}</span>
                    </a>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    <button
                      type="button"
                      onClick={() => navigateFromDrawer('refund')}
                      className="w-full min-h-[40px] px-3 rounded-lg flex items-center gap-3 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-400" />
                      <span>{t.nav.refundPolicy}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateFromDrawer('terms')}
                      className="w-full min-h-[40px] px-3 rounded-lg flex items-center gap-3 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-slate-400" />
                      <span>{t.nav.termsConditions}</span>
                    </button>
                  </div>
                </div>
              </div>

              {user && (
                <div className="p-3 border-t border-slate-200 pb-safe shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onSignOut();
                    }}
                    className="w-full min-h-[42px] rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t.nav.signOut}</span>
                  </button>
                </div>
              )}
            </aside>
          </div>,
          document.body
        )}

      {/* Material Android 5-Tab Bottom Navigation Bar (hidden inside PDF reader & HishabDesk ERP) */}
      {activeView !== 'reader' && activeView !== 'hishabdesk' && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-safe select-none"
        >
          <div className="grid h-16 items-stretch grid-cols-5">
            {(
              [
                { id: 'storefront', label: t.nav.home, icon: Home },
                { id: 'shop', label: t.nav.shop, icon: ShoppingBag },
                { id: 'training', label: t.nav.training, icon: GraduationCap },
                { id: 'courses', label: t.nav.courses, icon: Video },
                { id: 'account', label: user ? t.nav.account : t.nav.signIn, icon: UserCircle2 },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeView === tab.id;
              const isMobileSignIn = tab.id === 'account' && !user;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    tab.id === 'account'
                      ? onOpenAccount('overview')
                      : onNavigate(tab.id)
                  }
                  className={`relative h-full flex flex-col items-center justify-center gap-1 text-[11px] transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#0B1F4D] font-bold'
                      : isMobileSignIn
                        ? 'text-blue-700 font-bold active:bg-slate-100'
                        : 'text-slate-500 font-medium active:bg-slate-100'
                  }`}
                >
                  <span
                    className={`px-3.5 py-0.5 rounded-full transition-colors ${
                      isActive ? 'bg-blue-100 text-[#0B1F4D]' : 'bg-transparent'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </span>
                  <span
                    className={`leading-none ${
                      isMobileSignIn && !isActive ? 'signin-text-glow font-extrabold' : ''
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
};
