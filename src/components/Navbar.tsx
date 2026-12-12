import React from 'react';
import type { User } from 'firebase/auth';
import { BookOpen, Cpu, KeyRound, LogIn, LogOut, ShieldCheck } from 'lucide-react';

export type AppView = 'storefront' | 'orders' | 'reader' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onScrollToSection: (sectionId: string) => void;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  onScrollToSection,
  user,
  isAdmin,
  onSignIn,
  onSignOut,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
        >
          <span className="w-8 h-8 rounded bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900 whitespace-nowrap">
              Al Amin Academy
            </span>
            <span className="text-[11px] text-slate-500 font-mono whitespace-nowrap hidden sm:block">
              Hardware & Schematic
            </span>
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              onNavigate('storefront');
              setTimeout(() => onScrollToSection('hero'), 20);
            }}
            className={`whitespace-nowrap transition-colors cursor-pointer ${
              activeView === 'storefront'
                ? 'text-slate-900 font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('storefront');
              setTimeout(() => onScrollToSection('syllabus'), 20);
            }}
            className="whitespace-nowrap text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            18 Chapters
          </button>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`whitespace-nowrap transition-colors cursor-pointer ${
              activeView === 'orders'
                ? 'text-blue-700 font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Orders
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                activeView === 'admin'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Seller Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('reader')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                activeView === 'reader'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Free Sample
            </button>
          )}
        </nav>

        {/* Zone 3: Auth & Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden lg:inline-block text-xs text-slate-600 max-w-[150px] truncate">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('reader')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B1F4D] hover:bg-[#132F73] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Access PDF</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Sub-Nav */}
      <div className="md:hidden border-t border-slate-200 px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto text-xs font-medium bg-slate-50">
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className={`whitespace-nowrap ${activeView === 'storefront' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className={`whitespace-nowrap ${activeView === 'orders' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          My Orders
        </button>
        <button
          type="button"
          onClick={() => onNavigate('reader')}
          className={`whitespace-nowrap ${activeView === 'reader' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
        >
          PDF Reader
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap ${activeView === 'admin' ? 'text-blue-700 font-semibold' : 'text-slate-600'}`}
          >
            Seller Admin
          </button>
        )}
      </div>
    </header>
  );
};
