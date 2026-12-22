import React from 'react';

interface BookCoverArtProps {
  title?: string;
  variant?: 'hardware' | 'software' | 'iphone';
}

export const BookCoverArt: React.FC<BookCoverArtProps> = ({
  title,
  variant = 'hardware',
}) => {
  const isSoftware = variant === 'software';
  const isIphone = variant === 'iphone';
  const resolvedTitle =
    title ||
    (isIphone
      ? 'iPhone Repair A2Z Training Manual'
      : isSoftware
      ? 'Mobile Software, Flashing & iPhone iOS Repair Solution'
      : 'Android Mobile Hardware & Schematic Repair');

  const cardBg = isIphone
    ? 'bg-[#1E3A5F] border-[#9A4A10]/60'
    : isSoftware
    ? 'bg-[#062E2B] border-[#0F5249]'
    : 'bg-[#0B1F4D] border-[#1E3A8A]';
  const barBorder = isIphone
    ? 'text-amber-200 border-amber-400/30'
    : isSoftware
    ? 'text-emerald-200 border-emerald-400/25'
    : 'text-blue-200 border-blue-400/25';
  const accentText = isIphone
    ? 'text-amber-300'
    : isSoftware
    ? 'text-emerald-300'
    : 'text-blue-300';
  const bodyText = isIphone
    ? 'text-amber-50/90'
    : isSoftware
    ? 'text-emerald-100/90'
    : 'text-blue-100/90';
  const dividerBorder = isIphone
    ? 'border-amber-400/25'
    : isSoftware
    ? 'border-emerald-400/25'
    : 'border-blue-400/25';
  const labelMuted = isIphone
    ? 'text-amber-200/80'
    : isSoftware
    ? 'text-emerald-300/80'
    : 'text-blue-300/80';
  const footAccent = isIphone
    ? 'text-amber-200'
    : isSoftware
    ? 'text-emerald-200'
    : 'text-blue-200';

  return (
    <div className="mx-auto w-full max-w-[320px] sm:max-w-[360px] pr-3 pb-3 select-none">
      <div className="relative">
        {/* Subtle paper backdrop offset */}
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-2.5 translate-y-2.5 sm:translate-x-3 sm:translate-y-3 rounded-md bg-slate-200 border border-slate-300"
        />

        {/* Main Blueprint Cover Card */}
        <div
          className={`relative rounded-md text-white overflow-hidden p-5 sm:p-7 flex flex-col justify-between aspect-[3/4] border ${cardBg}`}
        >
          {/* Precision Circuit / Data Bus SVG Decoration */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 480"
            className="absolute inset-0 w-full h-full opacity-[0.16] pointer-events-none"
            fill="none"
          >
            {isIphone ? (
              <>
                <rect x="210" y="92" width="110" height="196" rx="18" stroke="#FCD34D" strokeWidth="1.4" />
                <rect x="246" y="102" width="38" height="10" rx="5" stroke="#FCD34D" strokeWidth="1.1" />
                <rect x="224" y="128" width="82" height="118" rx="6" stroke="#F59E0B" strokeWidth="1" strokeDasharray="4 4" />
                <circle cx="265" cy="264" r="10" stroke="#FCD34D" strokeWidth="1" />
                <path d="M0 326 H120 L152 294 H210" stroke="#F59E0B" strokeWidth="1.2" />
                <path d="M24 388 H186 L216 358 H360" stroke="#FCD34D" strokeWidth="1.2" />
                <rect x="46" y="344" width="38" height="38" rx="4" stroke="#FCD34D" strokeWidth="1.1" />
                <g stroke="#FCD34D" strokeWidth="0.6" opacity="0.45">
                  <line x1="0" y1="168" x2="360" y2="168" strokeDasharray="3 6" />
                  <line x1="0" y1="308" x2="360" y2="308" strokeDasharray="3 6" />
                  <line x1="56" y1="0" x2="56" y2="480" strokeDasharray="3 6" />
                </g>
              </>
            ) : isSoftware ? (
              <>
                <path
                  d="M0 76 H96 L120 100 H268 L292 76 H360"
                  stroke="#5EEAD4"
                  strokeWidth="1.25"
                />
                <path
                  d="M0 94 H84 L110 120 H226"
                  stroke="#5EEAD4"
                  strokeWidth="1"
                />
                <circle cx="226" cy="120" r="4" stroke="#5EEAD4" strokeWidth="1.2" />
                <circle cx="292" cy="76" r="3" fill="#5EEAD4" />
                <rect
                  x="224"
                  y="328"
                  width="54"
                  height="54"
                  rx="6"
                  stroke="#5EEAD4"
                  strokeWidth="1.2"
                />
                <path
                  d="M238 355 H264 M251 342 V368"
                  stroke="#5EEAD4"
                  strokeWidth="1.1"
                />
                <path
                  d="M24 374 H136 L160 350 H224"
                  stroke="#34D399"
                  strokeWidth="1.2"
                />
                <path
                  d="M278 346 H328 L344 362 V480"
                  stroke="#34D399"
                  strokeWidth="1.2"
                />
                <g stroke="#5EEAD4" strokeWidth="0.6" opacity="0.45">
                  <line x1="0" y1="168" x2="360" y2="168" strokeDasharray="3 6" />
                  <line x1="0" y1="306" x2="360" y2="306" strokeDasharray="3 6" />
                  <line x1="52" y1="0" x2="52" y2="480" strokeDasharray="3 6" />
                </g>
              </>
            ) : (
              <>
                <path
                  d="M0 72 H110 L132 94 H280 L302 72 H360"
                  stroke="#93C5FD"
                  strokeWidth="1.25"
                />
                <path
                  d="M0 86 H98 L124 112 H240"
                  stroke="#93C5FD"
                  strokeWidth="1"
                />
                <circle cx="240" cy="112" r="4" stroke="#93C5FD" strokeWidth="1.2" />
                <circle cx="302" cy="72" r="3" fill="#93C5FD" />
                <path
                  d="M270 320 H320 L340 340 V480"
                  stroke="#60A5FA"
                  strokeWidth="1.2"
                />
                <path
                  d="M24 380 H130 L156 354 H228"
                  stroke="#60A5FA"
                  strokeWidth="1.2"
                />
                <rect
                  x="228"
                  y="334"
                  width="42"
                  height="42"
                  rx="3"
                  stroke="#93C5FD"
                  strokeWidth="1.2"
                />
                <circle cx="249" cy="355" r="9" stroke="#93C5FD" strokeWidth="1" />
                <path
                  d="M40 0 V42 L62 64 H190"
                  stroke="#60A5FA"
                  strokeWidth="1"
                />
                <g stroke="#60A5FA" strokeWidth="0.6" opacity="0.45">
                  <line x1="0" y1="160" x2="360" y2="160" strokeDasharray="3 6" />
                  <line x1="0" y1="310" x2="360" y2="310" strokeDasharray="3 6" />
                  <line x1="48" y1="0" x2="48" y2="480" strokeDasharray="3 6" />
                </g>
              </>
            )}
          </svg>

          {/* Top Bar Inside Cover */}
          <div
            className={`relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider uppercase pb-3 border-b ${barBorder}`}
          >
            <span>{isIphone ? '2nd Edition · 2026' : '2026 Training Edition'}</span>
            <span>
              {isIphone
                ? '15 Chapters · ~70 P'
                : isSoftware
                ? '12 Chapters · 26 P'
                : '18 Chapters · 308 P'}
            </span>
          </div>

          {/* Center Editorial Title */}
          <div className="relative z-10 my-auto py-4">
            <p
              className={`text-[11px] font-mono uppercase tracking-[0.2em] mb-3 ${accentText}`}
            >
              {isIphone
                ? 'iPhone Chip-Level & Panic Log Manual'
                : isSoftware
                ? 'Software, CPU IMEI & Locks Manual'
                : 'Technical Field Manual'}
            </p>
            <h3 className="text-2xl sm:text-[26px] font-bold leading-[1.18] tracking-tight text-white mb-4">
              {resolvedTitle}
            </h3>
            <p className={`text-sm leading-relaxed font-normal ${bodyText}`}>
              {isIphone
                ? 'আইফোন রিপেয়ারিং বেসিক থেকে প্রফেশনাল: ৬টি সার্কিট ডায়াগ্রাম, Panic Full ডিকোডিং ও ৩০টি ভাইভা প্রশ্নোত্তর'
                : isSoftware
                ? 'সকল CPU (MTK/Qualcomm/Unisoc/Exynos/Kirin) IMEI, FRP/KG/MDM/iCloud Lock ও iOS গাইড'
                : 'অ্যান্ড্রয়েড মোবাইল হার্ডওয়্যার ও স্কিম্যাটিক রিপেয়ার প্রশিক্ষণ বই'}
            </p>

            {/* Compact Specification Table */}
            <div
              className={`mt-6 pt-4 border-t grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs ${dividerBorder}`}
            >
              <div>
                <span className={`block text-[10px] uppercase tracking-wider ${labelMuted}`}>
                  Language
                </span>
                <span className="font-medium text-white">বাংলা · English</span>
              </div>
              <div>
                <span className={`block text-[10px] uppercase tracking-wider ${labelMuted}`}>
                  Coverage
                </span>
                <span className="font-medium text-white">
                  {isIphone
                    ? 'Panic · Sandwich · Face ID'
                    : isSoftware
                    ? 'CPU IMEI · Locks · iOS'
                    : 'PMIC · BGA · Net Name'}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Author Credit */}
          <div
            className={`relative z-10 border-t pt-3.5 flex items-end justify-between ${dividerBorder}`}
          >
            <div>
              <span className={`block text-[10px] font-mono uppercase tracking-wider ${labelMuted}`}>
                Author & Lead Trainer
              </span>
              <span className="text-sm font-semibold text-white">
                MD Al Amin Sarkar
              </span>
            </div>
            <span className={`text-[11px] font-mono ${footAccent}`}>
              {isIphone ? 'INTERACTIVE PDF' : 'DIGITAL PDF'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
