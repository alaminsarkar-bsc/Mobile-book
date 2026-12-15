import React from 'react';
import { FileCheck2, ShieldAlert } from 'lucide-react';

interface LegalComplianceNoticeProps {
  variant?: 'full' | 'compact';
  onOpenTerms?: () => void;
}

export const LegalComplianceNotice: React.FC<LegalComplianceNoticeProps> = ({
  variant = 'full',
  onOpenTerms,
}) => {
  if (variant === 'compact') {
    return (
      <div className="bg-amber-50 border border-amber-300 rounded-md p-3.5 text-xs text-amber-950 space-y-1.5">
        <div className="flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="font-semibold leading-snug">
            Lock Remove &amp; Legal Ownership Notice (আইনগত সতর্কবার্তা):
          </p>
        </div>
        <p className="text-[11px] leading-relaxed text-amber-900">
          Screen Lock, FRP, KG/Knox, MDM বা iCloud লক সার্ভিস কেবল{' '}
          <strong>বৈধ মালিকানা প্রমাণের (ফোন কেনার ক্যাশ মেমো / ইনভয়েস + মালিকের NID)</strong>{' '}
          ভিত্তিতেই করা হয়। চোরাই ফোন, হারানো ডিভাইস বা অবৈধ IMEI পরিবর্তনের (IMEI Tampering/Cloning) কোনো কাজ এখানে করা হয় না।
        </p>
      </div>
    );
  }

  return (
    <div className="bg-amber-50/90 border border-amber-300 rounded-lg p-5 sm:p-6 text-slate-900">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="p-2.5 bg-amber-100 border border-amber-300 rounded-md text-amber-800 shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-2 min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-amber-800 font-bold">
              Legal Compliance &amp; Lock Removal Policy · আইনগত নীতিমালা
            </p>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              বৈধ মালিকানা যাচাই ছাড়া কোনো লক রিমুভ সার্ভিস প্রদান করা হয় না
            </h3>
            <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
              Al Amin Hardware Academy-তে সকল{' '}
              <strong>
                FRP, Screen Lock, Mi Account, Samsung KG/MDM ও iPhone iCloud/MDM
              </strong>{' '}
              রিমোট সাপোর্ট এবং সফটওয়্যার টুল কেবল ডিভাইসের প্রকৃত মালিক বা অনুমোদিত টেকনিশিয়ানের বৈধ সার্ভিসিংয়ের জন্য নির্ধারিত। প্রতিটি লক রিমুভ অর্ডারের পূর্বে হোয়াটসঅ্যাপে{' '}
              <strong>ক্রয়ের ইনভয়েস/বক্স মেমো অথবা মালিকের জাতীয় পরিচয়পত্র (NID)</strong>{' '}
              প্রদর্শন বাধ্যতামূলক।
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1 text-xs">
              <div className="bg-white/80 border border-amber-200 rounded px-3 py-2 flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Allowed:</strong> নিজের ভুলে যাওয়া PIN/FRP, অফিসিয়াল MDM/KG ক্লিয়ারেন্স বা ক্রেতার মেমো-সহ বৈধ শপ সার্ভিসিং।
                </span>
              </div>
              <div className="bg-white/80 border border-rose-200 rounded px-3 py-2 flex items-start gap-2 text-rose-900">
                <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Strictly Prohibited:</strong> চোরাই/হারানো ফোন আনলক, অবৈধ IMEI টেম্পারিং/ক্লোনিং বা প্রতারণামূলক ব্যবহার সম্পূর্ণ নিষিদ্ধ ও আইনত দণ্ডনীয়।
                </span>
              </div>
            </div>
          </div>
        </div>

        {onOpenTerms && (
          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenTerms}
              className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 bg-amber-900 hover:bg-amber-950 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
            >
              Read Full Legal Policy
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
