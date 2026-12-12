import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  Check,
  Clock,
  Copy,
  KeyRound,
  LogIn,
  ReceiptText,
  XCircle,
} from 'lucide-react';
import type { OrderRecord } from '../types/bookStore';

interface MyOrdersPanelProps {
  user: User | null;
  orders: OrderRecord[];
  onSignIn: () => void;
  onOpenCheckout: () => void;
  onOpenReaderWithToken: (tokenCode: string) => void;
}

export const MyOrdersPanel: React.FC<MyOrdersPanelProps> = ({
  user,
  orders,
  onSignIn,
  onOpenCheckout,
  onOpenReaderWithToken,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyToken = async (tokenCode: string) => {
    try {
      await navigator.clipboard.writeText(tokenCode);
      setCopiedId(tokenCode);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10">
          <ReceiptText className="w-10 h-10 text-slate-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Sign In to View Your Orders & Access Tokens
          </h2>
          <p className="text-sm text-slate-600 mb-6 max-w-md mx-auto">
            আপনার অর্ডার স্ট্যাটাস এবং অনুমোদিত PDF অ্যাক্সেস টোকেন দেখতে আপনার
            Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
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

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1">
            Customer Portal
          </p>
          <h2 className="text-2xl font-bold text-slate-900">
            My Orders & Access Tokens
          </h2>
          <p className="text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCheckout}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>New Purchase</span>
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <BookOpen className="w-9 h-9 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            No Orders Found Yet
          </h3>
          <p className="text-sm text-slate-600 mb-5">
            বইটি কিনতে পেমেন্ট সাবমিট করুন অথবা আপনার কাছে আগে থেকে টোকেন থাকলে
            সরাসরি PDF রিডারে প্রবেশ করুন।
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onOpenCheckout}
              className="px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Buy Full Book
            </button>
            <button
              type="button"
              onClick={() => onOpenReaderWithToken('')}
              className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              Open Token Reader
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isApproved = order.status === 'approved' && order.accessTokenCode;
            const isRejected = order.status === 'rejected';
            const createdLabel = order.createdAt?.toDate
              ? order.createdAt.toDate().toLocaleString()
              : 'Just now';

            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-3 text-xs font-mono text-slate-500 mb-1">
                      <span>Order #{order.id.slice(0, 8).toUpperCase()}</span>
                      <span>·</span>
                      <span>{createdLabel}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      Android Mobile Hardware & Schematic Repair (PDF)
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase">
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <Check className="w-4 h-4" />
                        Approved
                      </span>
                    ) : isRejected ? (
                      <span className="inline-flex items-center gap-1.5 text-rose-700">
                        <XCircle className="w-4 h-4" />
                        Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-700">
                        <Clock className="w-4 h-4" />
                        Pending Verification
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Method
                    </span>
                    <span className="font-semibold text-slate-900 uppercase">
                      {order.paymentMethod}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Sender Number
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {order.senderNumber}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Transaction ID
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {order.transactionId}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-mono uppercase text-[10px]">
                      Amount Paid
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      ৳{order.amountBdt}
                    </span>
                  </div>
                </div>

                {isApproved && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="block text-[11px] font-mono uppercase text-emerald-800 font-semibold">
                        Your Active Access Token
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="font-mono text-base sm:text-lg font-bold text-slate-900 tracking-wide">
                          {order.accessTokenCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyToken(order.accessTokenCode)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-white border border-emerald-300 rounded text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                        >
                          {copiedId === order.accessTokenCode ? (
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
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenReaderWithToken(order.accessTokenCode)}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Open Full Book (308 Pages)</span>
                    </button>
                  </div>
                )}

                {!isApproved && order.adminNote && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                    <strong className="text-slate-800">Note:</strong>{' '}
                    {order.adminNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
