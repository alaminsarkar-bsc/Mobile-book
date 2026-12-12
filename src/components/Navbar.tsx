import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ChevronDown,
  Cpu,
  KeyRound,
  LogOut,
  ReceiptText,
  ShieldCheck,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import type { AccountTab } from './AccountPanel';

export type AppView =
  | 'storefront'
  | 'courses'
  | 'remote'
  | 'account'
  | 'reader'
  | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAccount: (tab?: AccountTab) => void;
  user: User | null;
  walletBalance: number | null;
  isAdmin: boolean;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  onOpenAccount,
  user,
  walletBalance,
  isAdmin,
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
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer whitespace-nowrap"
        >
          <span className="w-8 h-8 rounded bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </span>
          <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 whitespace-nowrap">
            Al Amin Academy
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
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
            </button>
          )}
        </nav>

        {/* Zone 3: Account Dropdown (contains Wallet & My Orders) + Access PDF CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeView === 'account'
                    ? 'border-[#0B1F4D] bg-blue-50 text-[#0B1F4D]'
                    : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <UserCircle2 className="w-4 h-4 text-[#0B1F4D]" />
                <span>Account</span>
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
                    className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center justify-between cursor-pointer"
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
                    className="w-full px-4 py-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                  >
                    <ReceiptText className="w-4 h-4 text-blue-700" />
                    <span>My Orders & Tokens</span>
                  </button>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium border rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B1F4D] hover:bg-[#132F73] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Access PDF</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Sub-Nav */}
      <div className="md:hidden border-t border-slate-200 px-4 py-2 flex items-center justify-between gap-4 overflow-x-auto text-xs font-medium bg-slate-50">
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'storefront' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          Book
        </button>
        <button
          type="button"
          onClick={() => onNavigate('courses')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'courses' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          Courses
        </button>
        <button
          type="button"
          onClick={() => onNavigate('remote')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'remote' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          Remote
        </button>
        <button
          type="button"
          onClick={() => onOpenAccount('wallet')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'account' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          Account{user && walletBalance !== null ? ` (৳${walletBalance})` : ''}
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 ${activeView === 'admin' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
          >
            Admin
          </button>
        )}
      </div>
    </header>
  );
};
