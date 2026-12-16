import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  KeyRound,
  LogIn,
  LogOut,
  Printer,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import type {
  CertificateRecord,
  OrderRecord,
  RefundRequestRecord,
  StoreSettings,
  WalletRecord,
} from '../types/bookStore';
import { PrintableCertificateModal } from './CertificatePortalView';
import { MyOrdersPanel } from './MyOrdersPanel';
import { WalletPanel } from './WalletPanel';

export type AccountTab = 'wallet' | 'orders' | 'certificates';

interface AccountPanelProps {
  user: User | null;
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
  onNavigateServices: (target: 'storefront' | 'shop' | 'courses' | 'remote') => void;
  onOpenRefundForOrder?: (orderId: string) => void;
  onOpenPolicy?: (mode: 'terms' | 'refund') => void;
  onOpenCertificatePortal?: (certId?: string) => void;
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
}) => {
  const [selectedCertificate, setSelectedCertificate] =
    useState<CertificateRecord | null>(null);
  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10">
          <UserCircle2 className="w-11 h-11 text-[#0B1F4D] mx-auto mb-4" />
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1.5">
            My Account · Wallet & Orders
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Sign In to Access Your Account
          </h1>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            আপনার অ্যাকাউন্টের ভেতরেই <strong>Wallet Balance</strong>,{' '}
            <strong>Deposit Request</strong> এবং{' '}
            <strong>My Orders & Access Tokens</strong> পাবেন। শুরু করতে আপনার
            Gmail (OTP লিংক বা পাসওয়ার্ড) দিয়ে সাইন ইন করুন।
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Gmail / OTP</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenReaderWithToken('')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-blue-700" />
              <span>Enter Token Directly</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const initial = (
    user.displayName?.trim()?.[0] ||
    user.email?.trim()?.[0] ||
    'U'
  ).toUpperCase();

  return (
    <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-10 space-y-6">
      {/* Unified Account Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#0B1F4D] text-white flex items-center justify-center font-bold text-lg shrink-0">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold">
              My Account
            </p>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {user.displayName || user.email || user.phoneNumber || 'Customer Account'}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-0.5">
              <span className="inline-flex items-center gap-1 truncate">
                <ShieldCheck
                  className={`w-3.5 h-3.5 shrink-0 ${
                    user.emailVerified ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                />
                <span>
                  {user.email
                    ? `${user.email} (${user.emailVerified ? 'Gmail Verified' : 'Unverified'})`
                    : 'Gmail Not Linked'}
                </span>
              </span>
              {user.phoneNumber ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span>OTP: {user.phoneNumber}</span>
                </span>
              ) : (
                onOpenPhoneOtp && (
                  <button
                    type="button"
                    onClick={onOpenPhoneOtp}
                    className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>Verify Mobile OTP</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-2">
            <span className="block text-[10px] font-mono uppercase text-slate-500">
              Wallet Balance
            </span>
            <span className="font-mono font-extrabold text-base text-slate-900 tabular-nums">
              ৳{(wallet?.balanceBdt ?? 0).toLocaleString()}
            </span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-2">
            <span className="block text-[10px] font-mono uppercase text-slate-500">
              Total Orders
            </span>
            <span className="font-mono font-extrabold text-base text-slate-900 tabular-nums">
              {orders.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation inside Account: Wallet, Orders & Certificates */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto">
        <button
          type="button"
          onClick={() => onChangeTab('wallet')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'wallet'
              ? 'border-[#0B1F4D] text-[#0B1F4D]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>Wallet & Deposit</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'orders'
              ? 'border-[#0B1F4D] text-[#0B1F4D]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <ReceiptText className="w-4 h-4" />
          <span>Orders &amp; Licenses ({orders.length})</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('certificates')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'certificates'
              ? 'border-[#0B1F4D] text-[#0B1F4D]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Certificates ({certificates.length})</span>
        </button>
      </div>

      {/* Account Content */}
      {activeTab === 'wallet' ? (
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
      ) : activeTab === 'orders' ? (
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
      ) : (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                My Issued Academy Certificates
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                ১ মাসের লাইভ ট্রেনিং বা ভিডিও কোর্স সম্পন্ন করার পর অ্যাডমিন সার্টিফিকেট ইস্যু করলে এখানে প্রিন্ট ও ভেরিফাই করতে পারবেন।
              </p>
            </div>
            {onOpenCertificatePortal && (
              <button
                type="button"
                onClick={() => onOpenCertificatePortal()}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-md cursor-pointer shrink-0"
              >
                <ShieldCheck className="w-4 h-4 text-[#0B1F4D]" />
                <span>Public Certificate Verifier</span>
              </button>
            )}
          </div>

          {certificates.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                No Certificates Issued Yet
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                আপনার কোর্স বা লাইভ ট্রেনিং শেষ হলে অ্যাডমিন আপনার অ্যাকাউন্টের সাথে ভেরিফায়েড Certificate ID যুক্ত করে দেবেন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F4D]">
                        {cert.certificateId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                          cert.status === 'valid'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {cert.status}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {cert.programTitle}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Recipient: <strong>{cert.studentName}</strong> · Issued:{' '}
                      {cert.issuedDateLabel}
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
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>View &amp; Print Certificate</span>
                    </button>
                    {onOpenCertificatePortal && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCertificatePortal(cert.certificateId)
                        }
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-md cursor-pointer"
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
    </div>
  );
};
