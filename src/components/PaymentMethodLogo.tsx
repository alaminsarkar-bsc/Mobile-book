import React from 'react';
import type { PaymentMethod } from '../types/bookStore';
import bkashLogo from '../assets/images/payments/bkash-icon.svg';
import nagadLogo from '../assets/images/payments/nagad-v.svg';
import rocketLogo from '../assets/images/payments/rocket.png';
import bankLogo from '../assets/images/payments/bank.jpg';
import walletLogo from '../assets/images/payments/wallet.jpg';

interface PaymentMethodLogoProps {
  method: PaymentMethod;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PaymentMethodLogoProps['size']>, string> = {
  xs: 'w-5 h-5 rounded',
  sm: 'w-7 h-7 rounded-md',
  md: 'w-9 h-9 rounded-md',
  lg: 'w-11 h-11 rounded-lg',
};

const LOGO_META: Record<
  PaymentMethod,
  { src: string; alt: string; fullBleed: boolean; imgClass: string }
> = {
  bkash: {
    src: bkashLogo,
    alt: 'bKash logo',
    fullBleed: false,
    imgClass: 'w-full h-full object-contain scale-[1.15]',
  },
  nagad: {
    src: nagadLogo,
    alt: 'Nagad logo',
    fullBleed: false,
    imgClass: 'w-full h-full object-contain scale-[1.08]',
  },
  rocket: {
    src: rocketLogo,
    alt: 'Rocket (DBBL) logo',
    fullBleed: true,
    imgClass: 'w-full h-full object-cover',
  },
  bank: {
    src: bankLogo,
    alt: 'Bank Transfer icon',
    fullBleed: true,
    imgClass: 'w-full h-full object-cover scale-[1.62]',
  },
  wallet: {
    src: walletLogo,
    alt: 'Academy Wallet icon',
    fullBleed: true,
    imgClass: 'w-full h-full object-cover scale-[1.28]',
  },
};

/**
 * Official payment channel logos (bKash, Nagad, Rocket) plus crisp Bank & Wallet
 * icon images bundled locally under src/assets/images/payments/.
 */
export const PaymentMethodLogo: React.FC<PaymentMethodLogoProps> = ({
  method,
  size = 'md',
  className = '',
}) => {
  const meta = LOGO_META[method];
  const baseCls = `${SIZE_CLASSES[size]} inline-flex items-center justify-center shrink-0 overflow-hidden shadow-xs ring-1 ring-slate-900/10 ${
    meta.fullBleed ? 'bg-white' : 'bg-white p-1'
  } ${className}`;

  return (
    <span className={baseCls}>
      <img
        src={meta.src}
        alt={meta.alt}
        loading="eager"
        decoding="async"
        draggable={false}
        className={meta.imgClass}
      />
    </span>
  );
};

export function getPaymentMethodAccentClasses(
  method: PaymentMethod,
  active: boolean
): string {
  if (!active) {
    return 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50/70';
  }
  switch (method) {
    case 'bkash':
      return 'bg-[#D12053] text-white border-[#B81947] shadow-sm';
    case 'nagad':
      return 'bg-[#D9381E] text-white border-[#B82D16] shadow-sm';
    case 'rocket':
      return 'bg-[#7A2085] text-white border-[#63176D] shadow-sm';
    case 'bank':
      return 'bg-[#0D5C46] text-white border-[#094433] shadow-sm';
    default:
      return 'bg-[#0B1F4D] text-white border-[#0B1F4D] shadow-sm';
  }
}
