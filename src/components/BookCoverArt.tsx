import React from 'react';

interface BookCoverArtProps {
  title?: string;
}

export const BookCoverArt: React.FC<BookCoverArtProps> = ({
  title = 'Android Mobile Hardware & Schematic Repair',
}) => {
  return (
    <div className="mx-auto w-full max-w-[320px] sm:max-w-[360px] pr-3 pb-3 select-none">
      <div className="relative">
        {/* Subtle paper backdrop offset */}
        <div
          aria-hidden="true"
          className="absolute inset-0 translate-x-2.5 translate-y-2.5 sm:translate-x-3 sm:translate-y-3 rounded-md bg-slate-200 border border-slate-300"
        />

        {/* Main Blueprint Cover Card */}
        <div className="relative rounded-md bg-[#0B1F4D] text-white border border-[#1E3A8A] overflow-hidden p-5 sm:p-7 flex flex-col justify-between aspect-[3/4]">
        {/* Precision PCB Trace SVG Decoration */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 480"
          className="absolute inset-0 w-full h-full opacity-[0.14] pointer-events-none"
          fill="none"
        >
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
        </svg>

        {/* Top Bar Inside Cover */}
        <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider uppercase text-blue-200 border-b border-blue-400/25 pb-3">
          <span>2026 Training Edition</span>
          <span>18 Chapters · 308 P</span>
        </div>

        {/* Center Editorial Title */}
        <div className="relative z-10 my-auto py-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-300 mb-3">
            Technical Field Manual
          </p>
          <h3 className="text-2xl sm:text-[26px] font-bold leading-[1.18] tracking-tight text-white mb-4">
            {title}
          </h3>
          <p className="text-sm text-blue-100/90 leading-relaxed font-normal">
            অ্যান্ড্রয়েড মোবাইল হার্ডওয়্যার ও স্কিম্যাটিক রিপেয়ার প্রশিক্ষণ বই
          </p>

          {/* Compact Specification Table */}
          <div className="mt-6 pt-4 border-t border-blue-400/25 grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-blue-300/80">
                Language
              </span>
              <span className="font-medium text-white">বাংলা · English</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-blue-300/80">
                Coverage
              </span>
              <span className="font-medium text-white">PMIC · BGA · Net Name</span>
            </div>
          </div>
        </div>

        {/* Bottom Author Credit */}
        <div className="relative z-10 border-t border-blue-400/25 pt-3.5 flex items-end justify-between">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-wider text-blue-300/80">
              Author & Lead Trainer
            </span>
            <span className="text-sm font-semibold text-white">
              MD Al Amin Sarkar
            </span>
          </div>
          <span className="text-[11px] font-mono text-blue-200">
            DIGITAL PDF
          </span>
        </div>
        </div>
      </div>
    </div>
  );
};
