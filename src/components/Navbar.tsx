import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  ChevronDown,
  Cpu,
  GraduationCap,
  KeyRound,
  LogOut,
  MonitorSmartphone,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  UserCircle2,
  Video,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { AccountTab } from './AccountPanel';
import { PWAInstallButton } from './PWAInstallButton';

export type AppView =
  | 'storefront'
  | 'shop'
  | 'training'
  | 'courses'
  | 'remote'
  | 'tools'
  | 'certificates'
  | 'account'
  | 'reader'
  | 'admin'
  | 'terms'
  | 'refund';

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
  brandShortName?: string;
  onOpenCart?: () => void;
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
  brandShortName = 'Al Amin Academy',
  onOpenCart,
  onSignOut,
}) => {
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className="flex items-center gap-2 text-left shrink-0 cursor-pointer whitespace-nowrap min-w-0"
          >
            <span className="w-8 h-8 rounded bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </span>
            <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[125px] sm:max-w-none">
              {brandShortName || 'Al Amin Academy'}
            </span>
          </button>

          {/* Zone 2: Concise Single-Line Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-5 xl:gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeView === 'storefront'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Repair Book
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
              Shop / Software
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
              Live Training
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
              Courses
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
              Remote Service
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
              <span>Tools &amp; Drivers</span>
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
                <span>Admin</span>
                {adminActionCount > 0 && (
                  <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                    +{adminActionCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* Zone 3: Cart, App Install, Account Dropdown + Access PDF CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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
            />
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                aria-label="Open Seller Admin Panel"
                className={`md:hidden min-h-[38px] inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeView === 'admin'
                    ? 'border-[#0B1F4D] bg-blue-50 text-[#0B1F4D]'
                    : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#0B1F4D]" />
                {adminActionCount > 0 && (
                  <span className="font-mono text-[11px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded tabular-nums leading-none">
                    +{adminActionCount}
                  </span>
                )}
              </button>
            )}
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
                  <span className="hidden sm:inline">Account</span>
                  {walletBalance !== null && (
                    <span className="font-mono text-xs text-emerald-700 font-bold tabular-nums">
                      ৳{walletBalance.toLocaleString()}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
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
                        onOpenAccount('wallet');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-blue-700" />
                        <span>My Wallet & Deposit</span>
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
                      className="w-full min-h-[42px] px-4 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <ReceiptText className="w-4 h-4 text-blue-700" />
                      <span>My Orders & Tokens</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAccount('certificates');
                      }}
                      className="w-full min-h-[42px] px-4 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-amber-600" />
                      <span>My Certificates</span>
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onNavigate('admin');
                        }}
                        className="w-full min-h-[42px] px-4 py-2.5 text-left text-xs font-semibold text-[#0B1F4D] hover:bg-blue-50 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#0B1F4D]" />
                          <span>Seller Admin Panel</span>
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
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full min-h-[42px] px-4 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAccount('wallet')}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeView === 'account'
                    ? 'border-[#0B1F4D] bg-blue-50 text-[#0B1F4D]'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <UserCircle2 className="w-4 h-4" />
                <span>Account</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('reader')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B1F4D] hover:bg-[#132F73] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Access PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Thumb-Zone Bottom Navigation Bar (hidden inside PDF reader for max viewport) */}
      {activeView !== 'reader' && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid h-14 items-center grid-cols-6">
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                activeView === 'storefront'
                  ? 'text-[#0B1F4D] font-bold'
                  : 'text-slate-500'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Book</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                activeView === 'shop'
                  ? 'text-[#0B1F4D] font-bold'
                  : 'text-slate-500'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Shop</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('training')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                activeView === 'training'
                  ? 'text-[#0B1F4D] font-bold'
                  : 'text-slate-500'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Train</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('courses')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                activeView === 'courses'
                  ? 'text-[#0B1F4D] font-bold'
                  : 'text-slate-500'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>Course</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('remote')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                activeView === 'remote'
                  ? 'text-[#0B1F4D] font-bold'
                  : 'text-slate-500'
              }`}
            >
              <MonitorSmartphone className="w-4 h-4" />
              <span>Remote</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenAccount('wallet')}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                activeView === 'account'
                  ? 'text-[#0B1F4D] font-bold'
                  : 'text-slate-500'
              }`}
            >
              <UserCircle2 className="w-4 h-4" />
              <span>Account</span>
            </button>
          </div>
        </nav>
      )}
    </>
  );
};
