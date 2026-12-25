import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  Award,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Cpu,
  CreditCard,
  Download,
  GraduationCap,
  IdCard,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Microscope,
  Phone,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import workbenchImg from '../assets/images/live_repair_training_workbench_1797168785174.jpg';
import {
  submitTrainingApplication,
  submitTrainingApplicationWithWallet,
} from '../services/storeService';
import {
  computeTrainingFeeSummary,
  DEFAULT_SITE_CONTENT,
  formatSupportContact,
  getMfsChannelMeta,
  getPaymentMethodMode,
  SCHEMA_LIMITS,
  TRAINING_SEAT_BOOKING_FEE_BDT,
  TRAINING_TOTAL_FEE_BDT,
  type PaymentMethod,
  type SiteContent,
  type StoreSettings,
  type TrainingApplicationRecord,
  type TrainingExperienceLevel,
  type TrainingInstallmentMethod,
  type TrainingShift,
  type WalletRecord,
} from '../types/bookStore';
import {
  PaymentChannelGuide,
  TrxIdPasteInput,
} from './PaymentChannelGuide';
import {
  getPaymentMethodAccentClasses,
  PaymentMethodLogo,
} from './PaymentMethodLogo';
import { QuickShareLinkButton } from './QuickShareLinkButton';

const INSTALLMENT_METHOD_LABEL: Record<TrainingInstallmentMethod, string> = {
  cash: 'Cash (Shop)',
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  bank: 'Bank',
  wallet: 'Wallet',
};

interface LiveTrainingViewProps {
  user: User | null;
  isAdmin: boolean;
  settings: StoreSettings;
  siteContent?: SiteContent;
  wallet: WalletRecord | null;
  myApplications: TrainingApplicationRecord[];
  onSignIn: () => void;
  onOpenWallet: () => void;
  onOpenAdminTraining: () => void;
  onOpenChat?: () => void;
  referrerUid?: string;
}

const FOUR_WEEK_ROADMAP = [
  {
    week: 'Week 01',
    titleBn: 'Electronics Basic, DC Power & Ampere Reading',
    summaryBn:
      'মাল্টিমিটার, SMD কম্পোনেন্ট টেস্ট, শর্ট/লিকেজ শনাক্তকরণ এবং ৬-পোর্ট চার্জার ও DC পাওয়ার সাপ্লাই বুট অ্যাম্পিয়ার রিডিং বিশ্লেষণ।',
    points: [
      'Resistor, Capacitor, Coil, Diode, MOSFET লাইভ বোর্ড টেস্টিং',
      'Primary ও Secondary লাইন শর্ট কিলিং ও হাফ-শর্ট সমাধান',
      'কাস্টমারের ফোনে DC ও USB অ্যাম্পিয়ার দেখে ফল্ট নির্ণয়',
    ],
  },
  {
    week: 'Week 02',
    titleBn: 'Schematic Diagram, PMIC & Subsystem Repair',
    summaryBn:
      'স্কিম্যাটিক নেট নেম ও বোর্ডভিউ ব্যবহার করে পাওয়ার সিকুয়েন্স, চার্জিং, ডিসপ্লে লাইট, অডিও, ক্যামেরা ও নেটওয়ার্ক সেকশন রিপেয়ার।',
    points: [
      'PMIC Buck & LDO ভোল্টেজ সিকুয়েন্স ও নো-পাওয়ার ট্রাবলশুটিং',
      'Type-C Fast Charging, VBUS/OVP ও Fake Charging সমাধান',
      'Backlight, MIPI Display, No Service (RF/Baseband) মেরামত',
    ],
  },
  {
    week: 'Week 03',
    titleBn: 'Microscope, BGA Reballing & CPU/eMMC Work',
    summaryBn:
      'মাইক্রোস্কোপের নিচে নিরাপদ হট-এয়ার তাপমাত্রা নিয়ন্ত্রণ, কালো গ্লু (Underfill) পরিষ্কার, CPU/eMMC/UFS রিবলিং ও UV প্যাড রিপেয়ার।',
    points: [
      'প্যাড না ছিঁড়ে Black Glue ও Underfill IC সেফ রিমুভাল',
      'Universal ও Dedicated Stencil দিয়ে নিখুঁত BGA রিবলিং',
      'ছেঁড়া মাদারবোর্ড ট্র্যাক জাম্পার ও UV মাস্কিং প্র্যাকটিস',
    ],
  },
  {
    week: 'Week 04',
    titleBn: 'Live Customer Phones, Software & Shop Mastery',
    summaryBn:
      'প্রতিদিন দোকানে আসা বাস্তব কাস্টমারের ডেড ফোন, ওয়াটার ড্যামেজ, FRP/ফ্ল্যাশিং ও হ্যান্ডসেট ডেলিভারি—নিজের দোকান চালানোর পূর্ণ প্রস্তুতি।',
    points: [
      'কাস্টমারের লাইভ ডেড, রিস্টার্ট ও পানিতে পড়া ফোন রিকভারি',
      'FRP, Auth Flash ও হার্ডওয়্যার-সফটওয়্যার কম্বাইন্ড ডায়াগনসিস',
      'কাস্টমার হ্যান্ডলিং, সার্ভিস চার্জ নির্ধারণ ও শপ ম্যানেজমেন্ট',
    ],
  },
];

const EXPERIENCE_LABELS: Record<TrainingExperienceLevel, string> = {
  beginner: 'একদম নতুন (Fresher / Beginner)',
  basic_software: 'বেসিক রিপেয়ার বা সফটওয়্যার ধারণা আছে',
  working_technician: 'দোকানে কাজ করি (Advanced IC ও Schematic শিখতে চাই)',
};

const SHIFT_LABELS: Record<TrainingShift, string> = {
  full_day: 'ফুল ডে লাইভ শপ ব্যাচ (সকাল – সন্ধ্যা)',
  morning: 'সকালের ব্যাচ',
  afternoon: 'বিকেলের ব্যাচ',
};

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; sub: string }> =
  [
    { id: 'wallet', label: 'Wallet', sub: 'Instant Pay' },
    { id: 'bkash', label: 'bKash', sub: 'MFS' },
    { id: 'nagad', label: 'Nagad', sub: 'MFS' },
    { id: 'rocket', label: 'Rocket', sub: 'MFS' },
    { id: 'bank', label: 'Bank', sub: 'Bank Transfer' },
  ];

export const LiveTrainingView: React.FC<LiveTrainingViewProps> = ({
  user,
  isAdmin,
  settings,
  siteContent = DEFAULT_SITE_CONTENT,
  wallet,
  myApplications,
  onSignIn,
  onOpenWallet,
  onOpenAdminTraining,
  onOpenChat,
  referrerUid,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [siteContent.trainingBannerUrl]);

  const walletBalance = wallet?.balanceBdt ?? 0;
  const hasEnoughBalance = walletBalance >= TRAINING_SEAT_BOOKING_FEE_BDT;
  const userPickedMethod = useRef(false);

  const [applicantName, setApplicantName] = useState(user?.displayName ?? '');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [districtAddress, setDistrictAddress] = useState('');
  const [experienceLevel, setExperienceLevel] =
    useState<TrainingExperienceLevel>('beginner');
  const [preferredShift, setPreferredShift] =
    useState<TrainingShift>('full_day');
  const [motivationNote, setMotivationNote] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    hasEnoughBalance ? 'wallet' : 'bkash'
  );
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [copiedSeatId, setCopiedSeatId] = useState<string | null>(null);
  const [selectedAdmitApp, setSelectedAdmitApp] =
    useState<TrainingApplicationRecord | null>(null);
  const liveAdmitApp = selectedAdmitApp
    ? myApplications.find((a) => a.id === selectedAdmitApp.id) ?? selectedAdmitApp
    : null;

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [formError, setFormError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<{
    id: string;
    viaWallet: boolean;
  } | null>(null);

  useEffect(() => {
    if (!paymentModalOpen && !selectedAdmitApp) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPaymentModalOpen(false);
        setSelectedAdmitApp(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [paymentModalOpen, selectedAdmitApp]);

  const isWalletMethod = paymentMethod === 'wallet';

  useEffect(() => {
    if (user?.displayName && !applicantName) {
      setApplicantName(user.displayName);
    }
  }, [user, applicantName]);

  useEffect(() => {
    if (!userPickedMethod.current && hasEnoughBalance) {
      setPaymentMethod('wallet');
    }
  }, [hasEnoughBalance]);

  const getAccountNumber = (): string => {
    switch (paymentMethod) {
      case 'bkash':
        return settings.bkashNumber || 'Not configured yet';
      case 'nagad':
        return settings.nagadNumber || 'Not configured yet';
      case 'rocket':
        return settings.rocketNumber || 'Not configured yet';
      case 'bank':
        return settings.bankDetails || 'Not configured yet';
      case 'wallet':
        return `৳${walletBalance.toLocaleString()}`;
    }
  };

  const activeMfsMeta = getMfsChannelMeta(
    paymentMethod,
    getPaymentMethodMode(settings, paymentMethod)
  );

  const handleCopySeatId = async (seatId: string) => {
    try {
      await navigator.clipboard.writeText(seatId);
      setCopiedSeatId(seatId);
      setTimeout(() => setCopiedSeatId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadAdmitPassPng = (app: TrainingApplicationRecord) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1040;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background & outer border
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#0B1F4D';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

    // Top Navy Header
    ctx.fillStyle = '#0B1F4D';
    ctx.fillRect(16, 16, canvas.width - 32, 134);

    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 16px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText('AL AMIN HARDWARE ACADEMY · OFFICIAL SEAT ADMIT PASS', 48, 56);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText('1-Month Live Practical Shop Training (Max 6 Seats)', 48, 98);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '16px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      'Instructor: MD Al Amin Sarkar · Senior Trainer (15+ Years Experience)',
      48,
      128
    );

    // Verified Seat Confirmation ID Box
    ctx.fillStyle = '#ECFDF5';
    ctx.fillRect(48, 174, canvas.width - 96, 92);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 174, canvas.width - 96, 92);

    ctx.fillStyle = '#065F46';
    ctx.font = 'bold 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText('VERIFIED SEAT CONFIRMATION ID', 72, 204);

    ctx.fillStyle = '#0B1F4D';
    ctx.font = 'bold 34px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(app.seatConfirmationId, 72, 246);

    ctx.fillStyle = '#047857';
    ctx.font = 'bold 18px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      app.status === 'completed' ? 'STATUS: COMPLETED' : 'STATUS: SEAT CONFIRMED',
      canvas.width - 72,
      230
    );
    ctx.textAlign = 'left';

    const feeSummary = computeTrainingFeeSummary(app);
    // Student & Booking Details Grid
    const rows: Array<[string, string]> = [
      ['STUDENT NAME', app.applicantName],
      ['MOBILE / WHATSAPP', app.applicantPhone],
      ['DISTRICT & ADDRESS', app.districtAddress],
      [
        'BATCH SHIFT',
        app.preferredShift === 'morning'
          ? 'Morning Shift'
          : app.preferredShift === 'afternoon'
          ? 'Afternoon Shift'
          : 'Full Day Live Shop Batch',
      ],
      [
        'COURSE FEE & BALANCE',
        `Net ${feeSummary.netTotalBdt.toLocaleString()} | Paid ${feeSummary.totalPaidBdt.toLocaleString()} | Due ${feeSummary.dueBdt.toLocaleString()}`,
      ],
      ['PAYMENT REF', `${app.paymentMethod.toUpperCase()} · ${app.transactionId || 'VERIFIED'}`],
    ];

    let y = 308;
    rows.forEach(([label, value], idx) => {
      const colX = idx % 2 === 0 ? 48 : 540;
      const maxWidth = idx % 2 === 0 ? 464 : 452;
      if (idx > 0 && idx % 2 === 0) y += 74;

      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 13px "Inter", "Noto Sans Bengali", sans-serif';
      ctx.fillText(label, colX, y);

      ctx.fillStyle = '#0F172A';
      let fontSize = 20;
      ctx.font = `bold ${fontSize}px "Inter", "Noto Sans Bengali", sans-serif`;
      while (fontSize > 15 && ctx.measureText(value).width > maxWidth) {
        fontSize -= 1;
        ctx.font = `bold ${fontSize}px "Inter", "Noto Sans Bengali", sans-serif`;
      }
      let displayVal = value;
      while (
        displayVal.length > 3 &&
        ctx.measureText(displayVal).width > maxWidth
      ) {
        displayVal = `${displayVal.slice(0, -2)}…`;
      }
      ctx.fillText(displayVal, colX, y + 28);
    });

    // Footer instruction bar
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(48, 520, canvas.width - 96, 86);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(48, 520, canvas.width - 96, 86);

    ctx.fillStyle = '#0B1F4D';
    ctx.font = 'bold 14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      'Arrival Rule: Bring this Admit Pass (Seat ID) + NID/Photo ID. Includes 308-Page PDF Book & Lifetime Support.',
      68,
      554
    );
    ctx.fillStyle = '#475569';
    ctx.font = '14px "Inter", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      `Call & WhatsApp: ${formatSupportContact(settings.whatsappNumber).displayNumber} · Single-Student Non-Transferable Pass`,
      68,
      584
    );

    const link = document.createElement('a');
    link.download = `Al-Amin-Academy-Admit-Pass-${app.seatConfirmationId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const scrollToForm = () => {
    const el = document.getElementById('apply-training-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleProceedToPaymentPopup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    setFormError('');
    setSubmittedInfo(null);
    setPaymentModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!user || !user.emailVerified) {
      onSignIn();
      return;
    }
    setFormError('');
    setSubmittedInfo(null);
    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (paymentMethod === 'wallet') {
        const id = await submitTrainingApplicationWithWallet({
          applicantUid: user.uid,
          applicantName,
          applicantEmail: user.email ?? '',
          applicantPhone,
          districtAddress,
          experienceLevel,
          preferredShift,
          motivationNote,
        });
        setSubmittedInfo({ id, viaWallet: true });
      } else {
        const id = await submitTrainingApplication({
          applicantUid: user.uid,
          applicantName,
          applicantEmail: user.email ?? '',
          applicantPhone,
          districtAddress,
          experienceLevel,
          preferredShift,
          motivationNote,
          paymentMethod,
          senderNumber,
          transactionId,
        });
        setSubmittedInfo({ id, viaWallet: false });
        setSenderNumber('');
        setTransactionId('');
      }
      setMotivationNote('');
      setPaymentModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not submit training application. Please try again.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 lg:py-12 space-y-12">
      {/* Hero Split */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
                {siteContent.trainingEyebrow}
              </p>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-[1.3] mb-4">
                {siteContent.trainingHeading}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5 whitespace-pre-line">
                {siteContent.trainingSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#0B1F4D]" />
                  Senior Trainer (Renowned Institute) · 15+ Years Exp.
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-700" />
                  Full Theory + Live Customer Phones + PDF Book Free
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-blue-700" />
                  Total Fee ৳20,000 · Book Seat with ৳2,000 Advance
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={scrollToForm}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                <span>সিট বুক করুন (৳২,০০০ পেমেন্ট ও আবেদন)</span>
              </button>

              {onOpenChat && (
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#0B1F4D]" />
                  <span>লাইভ চ্যাট (Instructor)</span>
                </button>
              )}

              <QuickShareLinkButton
                variant="light"
                pathQuery="?view=training"
                title={siteContent.trainingHeading}
                subtitle="১ মাসের প্র্যাকটিক্যাল মোবাইল হার্ডওয়্যার ও সফটওয়্যার ট্রেনিং"
                badge="SHARE TRAINING PAGE"
                referrerUid={referrerUid}
                className="min-h-[44px]"
              />

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdminTraining}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4 text-blue-700" />
                  <span>Review Applications (Admin)</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-900 relative min-h-[240px] lg:min-h-full">
            {!imgFailed ? (
              <img
                src={siteContent.trainingBannerUrl || workbenchImg}
                alt="Live mobile hardware repair training workbench with microscope and DC power supply"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-[#0B1F4D] to-slate-900 flex flex-col items-center justify-center p-8 text-center text-white">
                <Microscope className="w-12 h-12 text-blue-300 mb-3" />
                <p className="text-sm font-bold">
                  {siteContent.brandFullName} · Live Shop Desk
                </p>
                <p className="text-xs text-blue-200 mt-1">
                  Trinocular Microscope · DC Power Supply · Real Customer Phones
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-5 text-white">
              <p className="text-[11px] font-mono uppercase tracking-wider text-blue-200">
                Senior Trainer · Live Shop Workbench
              </p>
              <p className="text-sm font-semibold mt-0.5">
                {siteContent.trainingImageCaption}
              </p>
            </div>
          </div>
        </div>

        {/* 4-Metric Proof Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-200 bg-slate-50 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-4 sm:p-5">
            <span className="block text-[11px] font-mono uppercase text-slate-500">
              Instructor Experience
            </span>
            <span className="text-xl sm:text-2xl font-extrabold font-mono text-[#0B1F4D] tabular-nums">
              15+ Years
            </span>
            <span className="block text-xs text-slate-600 mt-0.5">
              সিনিয়র ট্রেইনার ও শপ অভিজ্ঞতা
            </span>
          </div>
          <div className="p-4 sm:p-5">
            <span className="block text-[11px] font-mono uppercase text-slate-500">
              Duration & Capacity
            </span>
            <span className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
              1 Mo · 6 Seats
            </span>
            <span className="block text-xs text-slate-600 mt-0.5">
              প্রতি ব্যাচে সর্বোচ্চ ৬ জন ছাত্র
            </span>
          </div>
          <div className="p-4 sm:p-5">
            <span className="block text-[11px] font-mono uppercase text-slate-500">
              Training Method
            </span>
            <span className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900">
              Theory + Live
            </span>
            <span className="block text-xs text-slate-600 mt-0.5">
              পূর্ণাঙ্গ থিওরি ও কাস্টমারের লাইভ ফোন
            </span>
          </div>
          <div className="p-4 sm:p-5">
            <span className="block text-[11px] font-mono uppercase text-slate-500">
              1-Month Course Fee
            </span>
            <span className="text-xl sm:text-2xl font-extrabold font-mono text-emerald-700 tabular-nums">
              ৳{TRAINING_TOTAL_FEE_BDT.toLocaleString()}
            </span>
            <span className="block text-xs text-slate-600 mt-0.5">
              বুকিং ৳২,০০০ · বাকি ৳১৮,০০০ দোকানে
            </span>
          </div>
        </div>
      </div>

      {/* Why Live Shop Training */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-2">
          <div className="w-10 h-10 rounded-md bg-blue-50 text-[#0B1F4D] flex items-center justify-center mb-2">
            <Smartphone className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            গভীর থিওরি + কাস্টমারের লাইভ ফোনে প্র্যাকটিক্যাল
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            প্রথমে ইলেকট্রনিক্স, মাল্টিমিটার, ভোল্টেজ ও স্কিম্যাটিক ডায়াগ্রামের
            পূর্ণাঙ্গ থিওরি সহজভাবে বোঝানো হয়। এরপর দোকানে প্রতিদিন কাস্টমার যে
            ডেড, ওয়াটার ড্যামেজ, নো-ডিসপ্লে বা চার্জিং ফোন নিয়ে আসেন—সেগুলোর
            ডায়াগনোসিস ও রিপেয়ার সরাসরি হাতে-কলমে করানো হয়।
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-2">
          <div className="w-10 h-10 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
            <Users className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            প্রতি ব্যাচে মাত্র ৬ জন — ব্যক্তিগত গাইডলাইন
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            বড় ব্যাচে ৫০ জনের ভিড়ে পেছনে বসে কিছু শেখা যায় না। তাই প্রতি ব্যাচে
            সর্বোচ্চ ৬ জন ছাত্র নেওয়া হয়, যাতে প্রত্যেক শিক্ষার্থী আলাদাভাবে
            মাইক্রোস্কোপ, রিওয়ার্ক স্টেশন ও DC সাপ্লাই নিয়ে নিজের হাতে প্র্যাকটিস
            করতে পারেন।
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-2">
          <div className="w-10 h-10 rounded-md bg-slate-100 text-[#0B1F4D] flex items-center justify-center mb-2">
            <Wrench className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            সিনিয়র ট্রেইনার ও ১৫+ বছরের বাস্তব অভিজ্ঞতা
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            MD Al Amin Sarkar (Diploma Engineer, Computer Technology) বর্তমানে
            দেশের একটি স্বনামধন্য ট্রেনিং ইনস্টিটিউটে সিনিয়র ট্রেইনার হিসেবে
            কর্মরত এবং ১৫ বছরেরও বেশি সময় ধরে মোবাইল হার্ডওয়্যার সার্ভিসিং করছেন।
            ইনস্টিটিউটের নিয়মতান্ত্রিক শেখার ধরণ ও দোকানের লাইভ কাজের অভিজ্ঞতা
            একসাথে পাবেন এখানে।
          </p>
        </div>
      </div>

      {/* 4-Week Intensive Roadmap */}
      <div className="space-y-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1">
            Structured 30-Day Shop Curriculum
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            ১ মাসের লাইভ প্র্যাকটিক্যাল কোর্সের ৪ সপ্তাহের রোডম্যাপ
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            আমাদের ৩০০+ পৃষ্ঠার হার্ডওয়্যার ও স্কিম্যাটিক বইয়ের সম্পূর্ণ সিলেবাস
            দোকানে বসে বাস্তব বোর্ডে প্রয়োগ করা হয়।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {FOUR_WEEK_ROADMAP.map((item) => (
            <div
              key={item.week}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold uppercase text-blue-700">
                  {item.week} · Live Bench
                </span>
                <Cpu className="w-4 h-4 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {item.titleBn}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {item.summaryBn}
              </p>
              <ul className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                {item.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Online Admission Form + ৳2,000 Seat Booking Payment */}
      <div
        id="apply-training-form"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start scroll-mt-20"
      >
        {/* Left: Application & Seat Booking Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-1">
                Total Fee ৳{TRAINING_TOTAL_FEE_BDT.toLocaleString()} · Book Now with ৳{TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()} Advance
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                সিট কনফার্মেশন পেমেন্ট ও ভর্তির আবেদন ফর্ম
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                মোট ১ মাসের কোর্স ফি{' '}
                <strong>
                  ৳{TRAINING_TOTAL_FEE_BDT.toLocaleString()}
                </strong>
                । সিট লক করতে এখন{' '}
                <strong>
                  ৳{TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()}
                </strong>{' '}
                বুকিং ফি দিন—বাকি{' '}
                <strong>
                  ৳
                  {(
                    TRAINING_TOTAL_FEE_BDT - TRAINING_SEAT_BOOKING_FEE_BDT
                  ).toLocaleString()}
                </strong>{' '}
                ক্লাস শুরুর পর দোকানে ২ কিস্তিতে দিতে পারবেন।
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2 text-right shrink-0">
              <span className="block text-[10px] font-mono uppercase text-slate-500">
                Booking Advance
              </span>
              <span className="text-lg font-extrabold font-mono text-[#0B1F4D] tabular-nums">
                ৳{TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()}
              </span>
              <span className="block text-[10px] font-mono text-slate-500 tabular-nums">
                Total: ৳{TRAINING_TOTAL_FEE_BDT.toLocaleString()}
              </span>
            </div>
          </div>

          {!user || !user.emailVerified ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 text-center space-y-3">
              <GraduationCap className="w-9 h-9 text-[#0B1F4D] mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">
                {user
                  ? 'সিট বুকিং করতে আপনার Gmail ভেরিফাই/যুক্ত করুন'
                  : 'সিট বুকিং ও পেমেন্ট করতে Gmail দিয়ে Sign In করুন'}
              </h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                আপনার ৳২,০০০ সিট বুকিং পেমেন্ট ও আবেদন স্ট্যাটাস সরাসরি আপনার
                অ্যাকাউন্টের সাথে যুক্ত রাখতে ভেরিফাইড Gmail দিয়ে সাইন-ইন করুন।
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
              >
                {user ? 'Verify / Link Gmail to Book Seat' : 'Sign In with Gmail to Book Seat'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleProceedToPaymentPopup} className="space-y-6">
              {/* Step 1: Student Details */}
              <div className="space-y-4">
                <p className="text-xs font-mono uppercase text-slate-600 font-semibold">
                  Step 1 · শিক্ষার্থীর তথ্য (Student Information)
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      শিক্ষার্থীর পূর্ণ নাম (Full Name) *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={SCHEMA_LIMITS.buyerName.min}
                      maxLength={SCHEMA_LIMITS.buyerName.max}
                      value={applicantName}
                      onChange={(e) => setApplicantName(e.target.value)}
                      placeholder="যেমন: মো. রাশেদ হাসান"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      মোবাইল / WhatsApp নম্বর *
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={SCHEMA_LIMITS.buyerPhone.min}
                      maxLength={SCHEMA_LIMITS.buyerPhone.max}
                      value={applicantPhone}
                      onChange={(e) => setApplicantPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      জেলা ও বর্তমান ঠিকানা (District & Address) *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={SCHEMA_LIMITS.districtAddress.min}
                      maxLength={SCHEMA_LIMITS.districtAddress.max}
                      value={districtAddress}
                      onChange={(e) => setDistrictAddress(e.target.value)}
                      placeholder="যেমন: মিরপুর, ঢাকা / বগুড়া সদর"
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      আপনার বর্তমান অভিজ্ঞতা *
                    </label>
                    <select
                      value={experienceLevel}
                      onChange={(e) =>
                        setExperienceLevel(
                          e.target.value as TrainingExperienceLevel
                        )
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="beginner">
                        {EXPERIENCE_LABELS.beginner}
                      </option>
                      <option value="basic_software">
                        {EXPERIENCE_LABELS.basic_software}
                      </option>
                      <option value="working_technician">
                        {EXPERIENCE_LABELS.working_technician}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      পছন্দের ব্যাচ সময় *
                    </label>
                    <select
                      value={preferredShift}
                      onChange={(e) =>
                        setPreferredShift(e.target.value as TrainingShift)
                      }
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="full_day">{SHIFT_LABELS.full_day}</option>
                      <option value="morning">{SHIFT_LABELS.morning}</option>
                      <option value="afternoon">
                        {SHIFT_LABELS.afternoon}
                      </option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      লক্ষ্য বা বিশেষ কোনো প্রশ্ন (ঐচ্ছিক)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={SCHEMA_LIMITS.trainingMotivation.max}
                      value={motivationNote}
                      onChange={(e) => setMotivationNote(e.target.value)}
                      placeholder="যেমন: নতুন দোকান দিতে চাই / CPU ও Schematic প্র্যাকটিস করতে চাই..."
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              </div>

              {submittedInfo && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm rounded-md px-4 py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">
                      {submittedInfo.viaWallet
                        ? `৳২,০০০ ওয়ালেট পেমেন্টসহ সিট বুকিং আবেদন সম্পন্ন! (ID: #${submittedInfo.id.slice(0, 8).toUpperCase()})`
                        : `৳২,০০০ পেমেন্ট তথ্যসহ আবেদন জমা হয়েছে! (ID: #${submittedInfo.id.slice(0, 8).toUpperCase()})`}
                    </p>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      MD Al Amin Sarkar পেমেন্ট যাচাই করে নিচের আবেদন তালিকায়
                      এবং WhatsApp-এ সিট কনফার্মেশন ও ব্যাচের তারিখ জানিয়ে
                      দেবেন।
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  পরবর্তী ধাপ: ৳{TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()} পেমেন্ট পপআপ খুলুন
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Right: Admission Rules + Submitted Applications */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0B1F4D] text-white rounded-lg p-6 space-y-4">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold">
              Batch Rules & Booking Fee Policy
            </p>
            <h3 className="text-lg font-bold">
              ভর্তি ও ৳২,০০০ সিট বুকিং নিয়মাবলি
            </h3>

            <div className="space-y-3 text-xs sm:text-sm text-blue-100">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-blue-300 mt-0.5 shrink-0" />
                <span>
                  <strong className="text-white">সময়কাল:</strong> ১ মাস (৩০ দিন)
                  দোকানে বসে পূর্ণাঙ্গ থিওরি ও লাইভ প্র্যাকটিক্যাল।
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Users className="w-4 h-4 text-blue-300 mt-0.5 shrink-0" />
                <span>
                  <strong className="text-white">আসন সংখ্যা:</strong> প্রতি ব্যাচে
                  মাত্র ৬ জন শিক্ষার্থী। সিট পূর্ণ হলে পরবর্তী ব্যাচে সিরিয়াল
                  দেওয়া হয়।
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
                <span>
                  <strong className="text-white">
                    মোট কোর্স ফি ৳{TRAINING_TOTAL_FEE_BDT.toLocaleString()} (বুকিং
                    ৳২,০০০ + বাকি ৳১৮,০০০):
                  </strong>{' '}
                  ৩০৮ পৃষ্ঠার PDF বই অ্যাক্সেস ও লাইফটাইম সাপোর্ট ফ্রি। সিট
                  লক করতে ৳২,০০০ বুকিং ফি দিতে হবে; বাকি ৳১৮,০০০ দোকানে ২
                  কিস্তিতে (শুরুর দিন ৳১০,০০০ + ২য় সপ্তাহে ৳৮,০০০) পরিশোধ করার
                  সুযোগ থাকবে। কোনো ব্যাচে সিট না পেলে বুকিং টাকা Academy
                  Wallet-এ ফেরত দেওয়া হবে।
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-blue-300 mt-0.5 shrink-0" />
                <div className="space-y-1.5">
                  <div>
                    <strong className="text-white">কল ও WhatsApp সাপোর্ট:</strong>{' '}
                    <span className="font-mono text-white font-semibold">
                      {formatSupportContact(settings.whatsappNumber).displayNumber}
                    </span>
                  </div>
                  {(() => {
                    const contact = formatSupportContact(
                      settings.whatsappNumber,
                      'আসসালামু আলাইকুম স্যার, ১ মাসের লাইভ প্র্যাকটিক্যাল ট্রেনিং (সিট বুকিং ৳২,০০০) সম্পর্কে জানতে চাই।'
                    );
                    return (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={contact.telHref}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white text-xs font-mono font-semibold rounded"
                        >
                          <Phone className="w-3 h-3 text-blue-200" />
                          <span>Call {contact.displayNumber}</span>
                        </a>
                        <a
                          href={contact.whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-semibold rounded"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp: {contact.displayNumber}</span>
                        </a>
                      </div>
                    );
                  })()}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-300 mt-0.5 shrink-0" />
                <span>
                  <strong className="text-white">লোকেশন ও Seat Admit ID:</strong>{' '}
                  {siteContent.trainingShopAddressNote}
                </span>
              </div>
            </div>

            {onOpenChat && (
              <button
                type="button"
                onClick={onOpenChat}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-blue-400/30 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-blue-200" />
                <span>প্রশ্ন থাকলে সরাসরি Live Chat করুন</span>
              </button>
            )}
          </div>

          {user && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  আমার জমা দেওয়া আবেদনসমূহ ({myApplications.length})
                </h3>
                <span className="text-[11px] font-mono text-slate-500">
                  Live Status
                </span>
              </div>

              {myApplications.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  আপনি এখনো লাইভ ট্রেনিংয়ের জন্য কোনো আবেদন জমা দেননি।
                </p>
              ) : (
                <div className="space-y-3">
                  {myApplications.map((app) => {
                    const fee = computeTrainingFeeSummary(app);
                    const installments = app.installments ?? [];
                    return (
                      <div
                        key={app.id}
                        className="border border-slate-200 rounded-md p-3.5 bg-slate-50 space-y-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            #{app.id.slice(0, 8).toUpperCase()}
                          </span>
                          <span
                            className={`font-mono uppercase font-bold ${
                              app.status === 'approved' ||
                              app.status === 'completed'
                                ? 'text-emerald-700'
                                : app.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {app.status === 'approved'
                              ? 'Seat Confirmed'
                              : app.status === 'completed'
                              ? 'Completed'
                              : app.status === 'rejected'
                              ? 'Closed / Rejected'
                              : 'Pending Review'}
                          </span>
                        </div>

                        <p className="font-semibold text-slate-800">
                          {app.applicantName} · {app.districtAddress}
                        </p>
                        <p className="text-slate-600">
                          {EXPERIENCE_LABELS[app.experienceLevel]} ·{' '}
                          {SHIFT_LABELS[app.preferredShift]}
                        </p>

                        <div className="bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-[11px] flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-700 tabular-nums">
                            Booking: <strong>৳{app.bookingFeeBdt.toLocaleString()}</strong>{' '}
                            · {app.paymentMethod.toUpperCase()} ·{' '}
                            <strong>{app.transactionId || 'N/A'}</strong>
                          </span>
                          <span
                            className={`uppercase font-bold ${
                              app.paymentStatus === 'verified'
                                ? 'text-emerald-700'
                                : app.paymentStatus === 'refunded'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {app.paymentStatus === 'verified'
                              ? 'Paid & Verified'
                              : app.paymentStatus === 'refunded'
                              ? 'Refunded to Wallet'
                              : 'Payment Checking'}
                          </span>
                        </div>

                        {/* Student EMI / Installment Fee Tracker */}
                        <div className="bg-white border border-slate-200 rounded-md p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="text-[11px] font-bold text-[#0B1F4D]">
                              কোর্স ফি ও কিস্তি (EMI) হিসাব
                            </span>
                            {fee.isFullyPaid ? (
                              <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase">
                                সম্পূর্ণ পরিশোধিত
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono font-bold text-slate-600 tabular-nums">
                                {fee.progressPercent}% পরিশোধিত
                              </span>
                            )}
                          </div>

                          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 ${
                                fee.isFullyPaid ? 'bg-emerald-600' : 'bg-[#0B1F4D]'
                              }`}
                              style={{ width: `${fee.progressPercent}%` }}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums pt-0.5">
                            <div className="bg-slate-50 border border-slate-200 rounded px-2 py-1.5">
                              <span className="block text-[10px] text-slate-500">
                                মোট ফি
                              </span>
                              <strong className="text-slate-900">
                                ৳{fee.netTotalBdt.toLocaleString()}
                              </strong>
                              {fee.discountBdt > 0 && (
                                <span className="block text-[9px] text-emerald-700">
                                  <span className="line-through text-slate-400 mr-1">
                                    ৳{fee.baseTotalBdt.toLocaleString()}
                                  </span>
                                  -৳{fee.discountBdt.toLocaleString()}
                                </span>
                              )}
                            </div>
                            <div className="bg-emerald-50 border border-emerald-200 rounded px-2 py-1.5">
                              <span className="block text-[10px] text-emerald-800">
                                জমা
                              </span>
                              <strong className="text-emerald-800">
                                ৳{fee.totalPaidBdt.toLocaleString()}
                              </strong>
                            </div>
                            <div
                              className={`rounded px-2 py-1.5 border ${
                                fee.dueBdt > 0
                                  ? 'bg-amber-50 border-amber-200'
                                  : 'bg-emerald-50 border-emerald-200'
                              }`}
                            >
                              <span
                                className={`block text-[10px] ${
                                  fee.dueBdt > 0
                                    ? 'text-amber-800'
                                    : 'text-emerald-800'
                                }`}
                              >
                                বাকি
                              </span>
                              <strong
                                className={
                                  fee.dueBdt > 0
                                    ? 'text-amber-800'
                                    : 'text-emerald-800'
                                }
                              >
                                ৳{fee.dueBdt.toLocaleString()}
                              </strong>
                            </div>
                          </div>

                          {app.feeNote && (
                            <p className="text-[11px] text-slate-600 bg-blue-50/70 border border-blue-200 rounded px-2 py-1">
                              <strong className="text-[#0B1F4D]">ফি নোট:</strong>{' '}
                              {app.feeNote}
                            </p>
                          )}

                          {installments.length > 0 && (
                            <div className="pt-1 border-t border-slate-200 space-y-1">
                              <span className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                                কিস্তি জমার তালিকা ({installments.length})
                              </span>
                              {installments.map((inst, idx) => (
                                <div
                                  key={inst.id}
                                  className="flex items-start justify-between gap-2 text-[11px] py-1 border-b border-dashed border-slate-200 last:border-b-0"
                                >
                                  <div className="min-w-0">
                                    <span className="font-semibold text-slate-800">
                                      কিস্তি #{idx + 1}
                                    </span>{' '}
                                    <span className="font-mono text-[10px] text-slate-500">
                                      ({inst.paidDate || '—'} ·{' '}
                                      {INSTALLMENT_METHOD_LABEL[inst.method]})
                                    </span>
                                    {inst.reference && (
                                      <span className="block font-mono text-[10px] text-blue-700 truncate">
                                        Ref: {inst.reference}
                                      </span>
                                    )}
                                    {inst.note && (
                                      <span className="block text-[10px] text-slate-500">
                                        {inst.note}
                                      </span>
                                    )}
                                  </div>
                                  <strong className="font-mono text-emerald-700 tabular-nums shrink-0">
                                    +৳{inst.amountBdt.toLocaleString()}
                                  </strong>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {(app.status === 'approved' || app.status === 'completed') &&
                          app.seatConfirmationId && (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3 space-y-2.5 mt-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <span className="block text-[10px] font-mono uppercase text-emerald-800 font-semibold">
                                    Verified Seat Confirmation ID
                                  </span>
                                  <code className="text-sm font-mono font-extrabold text-[#0B1F4D]">
                                    {app.seatConfirmationId}
                                  </code>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopySeatId(app.seatConfirmationId)
                                  }
                                  className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-[11px] font-semibold rounded cursor-pointer"
                                >
                                  {copiedSeatId === app.seatConfirmationId ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy ID</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedAdmitApp(app)}
                                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
                              >
                                <IdCard className="w-4 h-4" />
                                <span>View & Download Official Admit Pass</span>
                              </button>
                            </div>
                          )}

                        {app.adminNote && (
                          <div className="bg-white border border-blue-200 rounded px-2.5 py-2 text-blue-900 mt-1">
                            <strong>Instructor Note:</strong> {app.adminNote}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Standalone Seat Booking Payment Popup Modal */}
      {paymentModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Live Training Seat Booking Payment Popup"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPaymentModalOpen(false);
            }}
            className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CreditCard className="w-5 h-5 text-[#0B1F4D] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      Seat Booking Payment (৳{TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()})
                    </h2>
                    <p className="text-xs text-slate-500 truncate">
                      {applicantName} · {SHIFT_LABELS[preferredShift]}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  aria-label="Close payment popup"
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-mono uppercase text-blue-700 font-semibold">
                    Select Payment Channel — ৳
                    {TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()} Advance
                  </p>
                  <span className="text-xs font-mono text-slate-600 tabular-nums">
                    Wallet: ৳{walletBalance.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const active = paymentMethod === opt.id;
                    const dynamicSub =
                      opt.id === 'wallet'
                        ? opt.sub
                        : getMfsChannelMeta(
                            opt.id,
                            getPaymentMethodMode(settings, opt.id)
                          ).shortAction;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          userPickedMethod.current = true;
                          setPaymentMethod(opt.id);
                        }}
                        className={`min-h-[68px] p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col items-start gap-2 ${getPaymentMethodAccentClasses(
                          opt.id,
                          active
                        )}`}
                      >
                        <PaymentMethodLogo
                          method={opt.id}
                          size="md"
                          className={active ? 'ring-white/60 ring-2' : ''}
                        />
                        <div className="min-w-0 w-full">
                          <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                            {opt.label}
                          </span>
                          <span
                            className={`block text-[10px] leading-tight mt-0.5 truncate ${
                              active ? 'text-white/85' : 'text-slate-500'
                            }`}
                          >
                            {dynamicSub}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {isWalletMethod ? (
                  <div
                    className={`rounded-md p-4 border ${
                      hasEnoughBalance
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Wallet
                          className={`w-5 h-5 ${
                            hasEnoughBalance
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        />
                        <div>
                          <span className="block text-xs font-mono uppercase font-semibold text-slate-700">
                            Available Wallet Balance
                          </span>
                          <span className="text-lg font-extrabold font-mono text-slate-900 tabular-nums">
                            ৳{walletBalance.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {!hasEnoughBalance && (
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentModalOpen(false);
                            onOpenWallet();
                          }}
                          className="min-h-[40px] px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                        >
                          Deposit ৳2,000 to Wallet
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 mt-2">
                      {hasEnoughBalance
                        ? `সাবমিট করার সাথে সাথে আপনার ওয়ালেট থেকে ৳${TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()} বুকিং ফি কেটে নেওয়া হবে এবং পেমেন্ট Verified হিসেবে জমা হবে।`
                        : `ওয়ালেট দিয়ে বুকিং করতে কমপক্ষে ৳${TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()} ব্যালেন্স প্রয়োজন। ওয়ালেটে ডিপোজিট করুন অথবা সরাসরি bKash / Nagad / Rocket / Bank নির্বাচন করুন।`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <PaymentChannelGuide
                      paymentMethod={paymentMethod}
                      amountBdt={TRAINING_SEAT_BOOKING_FEE_BDT}
                      accountNumber={getAccountNumber()}
                      settings={settings}
                      compact
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Sender {paymentMethod.toUpperCase()} Number / Account
                          *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={SCHEMA_LIMITS.senderNumber.min}
                          maxLength={SCHEMA_LIMITS.senderNumber.max}
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder="যে নম্বর থেকে টাকা পাঠিয়েছেন"
                          className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>

                      <TrxIdPasteInput
                        value={transactionId}
                        onChange={setTransactionId}
                        actionLabel={activeMfsMeta.shortAction}
                      />
                    </div>
                  </div>
                )}

                {formError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-md px-3.5 py-2.5">
                    {formError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPaymentModalOpen(false)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || (isWalletMethod && !hasEnoughBalance)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <GraduationCap className="w-4 h-4" />
                    )}
                    <span>
                      {submitting
                        ? 'Processing...'
                        : isWalletMethod
                        ? `Pay ৳${TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()} & Book`
                        : `Confirm Payment (৳${TRAINING_SEAT_BOOKING_FEE_BDT.toLocaleString()})`}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Official Seat Admit Pass Modal */}
      {liveAdmitApp &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Official Seat Confirmation Admit Pass"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedAdmitApp(null);
            }}
            className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="bg-white border border-slate-300 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl my-auto">
            <div className="bg-[#0B1F4D] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-wider text-blue-200">
                  Al Amin Hardware Academy · Verified Seat Pass
                </p>
                <h3 className="text-base font-bold">
                  Student Seat Confirmation Admit Pass
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAdmitApp(null)}
                aria-label="Close Admit Pass"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block text-[10px] font-mono uppercase text-emerald-800 font-semibold">
                    Seat Confirmation ID
                  </span>
                  <p className="text-xl font-mono font-extrabold text-[#0B1F4D] tracking-wide">
                    {liveAdmitApp.seatConfirmationId}
                  </p>
                </div>
                <span className="font-mono text-xs uppercase font-bold text-emerald-800">
                  {liveAdmitApp.status === 'completed'
                    ? 'Completed'
                    : 'Seat Confirmed'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border border-slate-200 rounded-md p-4 bg-slate-50">
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Student Name
                  </span>
                  <strong className="text-slate-900">
                    {liveAdmitApp.applicantName}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Mobile / WhatsApp
                  </span>
                  <strong className="font-mono text-slate-900">
                    {liveAdmitApp.applicantPhone}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    District & Address
                  </span>
                  <strong className="text-slate-900">
                    {liveAdmitApp.districtAddress}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Batch Shift
                  </span>
                  <strong className="text-slate-900">
                    {SHIFT_LABELS[liveAdmitApp.preferredShift]}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Course Fee & Shop Balance
                  </span>
                  {(() => {
                    const admitFee = computeTrainingFeeSummary(liveAdmitApp);
                    return (
                      <strong className="text-emerald-700 font-mono">
                        Paid ৳{admitFee.totalPaidBdt.toLocaleString()} · Due ৳
                        {admitFee.dueBdt.toLocaleString()} (Net ৳
                        {admitFee.netTotalBdt.toLocaleString()}
                        {admitFee.discountBdt > 0
                          ? `, -৳${admitFee.discountBdt.toLocaleString()} disc.`
                          : ''}
                        )
                      </strong>
                    );
                  })()}
                </div>
                <div>
                  <span className="block text-[10px] font-mono uppercase text-slate-500">
                    Instructor
                  </span>
                  <strong className="text-slate-900">
                    MD Al Amin Sarkar (Senior Trainer)
                  </strong>
                </div>
              </div>

              {liveAdmitApp.adminNote && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-xs text-blue-950">
                  <strong>Batch & Shop Arrival Note:</strong>{' '}
                  {liveAdmitApp.adminNote}
                </div>
              )}

              <p className="text-[11px] text-slate-600 leading-relaxed">
                দোকানে ক্লাস শুরুর দিন এই <strong>Seat Confirmation ID</strong>{' '}
                (অথবা ডাউনলোড করা Admit Pass ছবি) এবং মূল NID/ফটো আইডি সাথে নিয়ে
                আসুন। এটি শুধুমাত্র নির্ধারিত শিক্ষার্থীর জন্য প্রযোজ্য
                (Non-transferable)।
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopySeatId(liveAdmitApp.seatConfirmationId)
                  }
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
                >
                  {copiedSeatId === liveAdmitApp.seatConfirmationId ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Copied ID</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Seat ID</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadAdmitPassPng(liveAdmitApp)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Admit Pass (PNG)</span>
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
