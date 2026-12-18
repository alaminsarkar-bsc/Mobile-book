import React from 'react';
import {
  CheckCircle2,
  Printer,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { formatSupportContact, type OrderRecord } from '../types/bookStore';

interface PrintableInvoiceModalProps {
  order: OrderRecord | null;
  whatsappNumber?: string;
  onClose: () => void;
}

export const PrintableInvoiceModal: React.FC<PrintableInvoiceModalProps> = ({
  order,
  whatsappNumber,
  onClose,
}) => {
  const contact = formatSupportContact(whatsappNumber);
  if (!order) return null;

  const createdDate = order.createdAt?.toDate
    ? order.createdAt.toDate().toLocaleString()
    : new Date().toLocaleString();
  const discountBdt = Number(order.discountBdt ?? 0);
  const subtotalBdt = order.amountBdt + (discountBdt > 0 ? discountBdt : 0);
  const receiptNo = `INV-${order.id.slice(0, 8).toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Official Money Receipt Invoice"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden my-auto print:shadow-none print:border-slate-300 print:rounded-none print:max-w-none">
        {/* Action bar (hidden when printing) */}
        <div className="bg-[#0B1F4D] text-white px-5 py-3.5 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-100">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Official Money Receipt · {receiptNo}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 rounded-md text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-900">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#0B1F4D] pb-5">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-700 font-bold">
                Al Amin Hardware &amp; Software Academy
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B1F4D] mt-1">
                OFFICIAL MONEY RECEIPT
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Instructor &amp; Founder: MD Al Amin Sarkar · Mobile Repair, Courses &amp; E-Commerce Store
              </p>
              <p className="text-xs font-mono text-slate-700 mt-0.5">
                Call &amp; WhatsApp Support: <strong>{contact.displayNumber}</strong>
              </p>
            </div>
            <div className="text-left sm:text-right font-mono text-xs space-y-1">
              <p className="font-bold text-slate-900">{receiptNo}</p>
              <p className="text-slate-500">Order ID: {order.id.slice(0, 12)}</p>
              <p className="text-slate-500">{createdDate}</p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold uppercase text-[10px]">
                <CheckCircle2 className="w-3 h-3" />
                {order.status}
              </span>
            </div>
          </div>

          {/* Buyer & Payment Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
            <div className="space-y-1">
              <p className="font-mono uppercase text-[10px] font-bold text-slate-500">
                Billed To
              </p>
              <p className="text-sm font-bold text-slate-900">{order.buyerName}</p>
              <p className="text-slate-600">{order.buyerEmail}</p>
              <p className="text-slate-600">Phone: {order.buyerPhone}</p>
              {order.deviceInfo && (
                <p className="text-slate-700 pt-1 break-words">
                  Note / Address: {order.deviceInfo}
                </p>
              )}
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="font-mono uppercase text-[10px] font-bold text-slate-500">
                Payment Verification
              </p>
              <p className="font-semibold uppercase text-slate-900">
                Method: {order.paymentMethod}
              </p>
              <p className="font-mono text-slate-700">
                TrxID: <strong>{order.transactionId}</strong>
              </p>
              <p className="text-slate-600">Sender: {order.senderNumber}</p>
              <p className="text-slate-600 uppercase font-mono text-[11px]">
                Category: {order.orderCategory}
              </p>
            </div>
          </div>

          {/* Line Item Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-600">
                  <th className="py-2.5 px-4">Item / Service Description</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-slate-900">
                      {order.itemTitle}
                      {order.softwareVersion && (
                        <span className="ml-2 text-xs font-mono font-semibold text-indigo-700">
                          ({order.softwareVersion})
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                      Ref: {order.itemId}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono">
                    {order.quantity ?? 1}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold">
                    ৳{subtotalBdt.toLocaleString()}
                  </td>
                </tr>
                {discountBdt > 0 && (
                  <tr className="bg-emerald-50/50 border-b border-slate-100 text-emerald-800">
                    <td className="py-2.5 px-4 text-xs font-medium flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Promo Coupon ({order.couponCode || 'DISCOUNT'})</span>
                    </td>
                    <td className="py-2.5 px-3 text-center">—</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">
                      -৳{discountBdt.toLocaleString()}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td colSpan={2} className="py-3 px-4 text-right text-xs uppercase font-mono">
                    Total Paid (BDT)
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-base text-[#0B1F4D]">
                    ৳{order.amountBdt.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Fulfillment Details: Token / License / Server Link / Courier Tracking */}
          {(order.accessTokenCode ||
            order.deliveredLicense ||
            order.deliveredDownloadUrl ||
            order.trackingNumber) && (
            <div className="bg-blue-50/60 border border-blue-200 rounded-lg p-4 space-y-2 text-xs">
              <p className="font-mono uppercase text-[10px] font-bold text-[#0B1F4D]">
                Fulfillment &amp; Delivery Reference
              </p>
              {order.accessTokenCode && (
                <p className="font-mono text-slate-800">
                  Access Token:{' '}
                  <strong className="text-[#0B1F4D]">{order.accessTokenCode}</strong>
                </p>
              )}
              {order.deliveredLicense && (
                <p className="font-mono text-slate-800 break-all">
                  Digital License Key:{' '}
                  <strong className="text-emerald-800">
                    {order.deliveredLicense}
                  </strong>
                </p>
              )}
              {order.deliveredDownloadUrl && (
                <div className="font-mono text-slate-800 break-all space-y-0.5">
                  <p>
                    Server Build Download{order.softwareVersion ? ` (${order.softwareVersion})` : ''}:{' '}
                    <strong className="text-indigo-800">
                      {order.deliveredDownloadUrl}
                    </strong>
                  </p>
                  {order.downloadNote && (
                    <p className="font-sans text-slate-600">
                      Note: {order.downloadNote}
                    </p>
                  )}
                </div>
              )}
              {order.trackingNumber && (
                <p className="flex items-center gap-1.5 font-mono text-slate-800">
                  <Truck className="w-3.5 h-3.5 text-blue-700" />
                  <span>
                    Courier: <strong>{order.courierName || 'Courier'}</strong> · Tracking #:{' '}
                    <strong className="text-blue-900">{order.trackingNumber}</strong>
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Footer Signature */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-[11px] text-slate-500">
            <p>
              This is a digitally generated receipt from Al Amin Hardware &amp; Software Academy.
              Verify orders anytime inside Account → My Orders.
            </p>
            <div className="sm:text-right shrink-0">
              <p className="font-bold text-slate-900">MD Al Amin Sarkar</p>
              <p>Authorized Signatory · Al Amin Academy</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
