import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ConfirmationResult, User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import {
  clearRecaptchaVerifier,
  completeGmailSignInLink,
  getFriendlyAuthError,
  hasNativeApkGoogleAuth,
  isAndroidNativeApk,
  isEmbeddedInAppBrowser,
  linkGoogleToCurrentUser,
  refreshCurrentUser,
  resendVerificationEmail,
  sendGmailSignInLink,
  sendPhoneOtp,
  signInWithGmailPassword,
  signInWithGoogle,
  signUpWithGmailPassword,
  startNativeApkGoogleAuth,
} from '../firebase';

export type AuthModalTab = 'google' | 'email' | 'phone';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalTab;
  pendingEmailLinkCompletion?: boolean;
  user: User | null;
  onClose: () => void;
  onVerifiedSuccess?: () => void;
}

/** Crisp 4-color official Google G emblem for instant recognition. */
const GoogleEmblem: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'google',
  pendingEmailLinkCompletion = false,
  user,
  onClose,
  onVerifiedSuccess,
}) => {
  const [tab, setTab] = useState<AuthModalTab>(initialMode);
  const [emailSubMode, setEmailSubMode] = useState<'link' | 'password'>('link');
  const [passwordAuthAction, setPasswordAuthAction] = useState<'signin' | 'signup'>(
    'signin'
  );
  const [showPassword, setShowPassword] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailLinkSentTo, setEmailLinkSentTo] = useState('');

  const [phoneInput, setPhoneInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(pendingEmailLinkCompletion ? 'email' : initialMode);
      setError('');
      setInfoMsg('');
      setShowPassword(false);
    } else {
      clearRecaptchaVerifier();
      setConfirmationResult(null);
      setOtpCode('');
    }
  }, [isOpen, initialMode, pendingEmailLinkCompletion]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, busy, onClose]);

  useEffect(() => {
    return () => {
      clearRecaptchaVerifier();
    };
  }, []);

  if (!isOpen) return null;

  const needsEmailVerification = Boolean(user && !user.emailVerified);
  const hasVerifiedPhone = Boolean(user?.phoneNumber);

  const handleSuccessClose = () => {
    onVerifiedSuccess?.();
    onClose();
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError('');
    setInfoMsg('');
    try {
      // Inside our upgraded Android APK, launch real Chrome Custom Tab (no WebView 400/403 errors)
      if (hasNativeApkGoogleAuth() && startNativeApkGoogleAuth()) {
        window.setTimeout(() => setBusy(false), 600);
        return;
      }
      const signedUser = user
        ? await linkGoogleToCurrentUser()
        : await signInWithGoogle();
      if (signedUser?.emailVerified) {
        handleSuccessClose();
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenInChrome = () => {
    const targetUrl =
      typeof window !== 'undefined' && window.location.href.startsWith('https://')
        ? window.location.href
        : 'https://unlocka2z.pages.dev';
    const bridge = (
      window as unknown as {
        AndroidAppBridge?: { openInExternalBrowser?: (url: string) => void };
      }
    ).AndroidAppBridge;
    if (typeof bridge?.openInExternalBrowser === 'function') {
      bridge.openInExternalBrowser(targetUrl);
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = targetUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const supportsNativeCustomTabAuth = hasNativeApkGoogleAuth();
  const isInAppWebView = isEmbeddedInAppBrowser();
  const isNativeApk = isAndroidNativeApk();

  const handleSendEmailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfoMsg('');
    try {
      if (pendingEmailLinkCompletion) {
        const res = await completeGmailSignInLink(email);
        if (res.status === 'completed' && res.user?.emailVerified) {
          handleSuccessClose();
          return;
        }
      }
      await sendGmailSignInLink(email);
      setEmailLinkSentTo(email.trim().toLowerCase());
      setInfoMsg(
        'আপনার Gmail ইনবক্সে ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করলেই অটোমেটিক ভেরিফাইড লগইন সম্পন্ন হবে।'
      );
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setInfoMsg('');
    try {
      const resultUser =
        passwordAuthAction === 'signup'
          ? await signUpWithGmailPassword(email, password)
          : await signInWithGmailPassword(email, password);

      if (resultUser.emailVerified) {
        handleSuccessClose();
        return;
      }

      setInfoMsg(
        passwordAuthAction === 'signup'
          ? 'অ্যাকাউন্ট তৈরি হয়েছে এবং আপনার Gmail-এ ভেরিফিকেশন লিংক পাঠানো হয়েছে। ইনবক্স/স্প্যাম চেক করে লিংকে ক্লিক করুন, তারপর "Check Verification" চাপুন।'
          : 'আপনার Gmail এখনো ভেরিফাই করা হয়নি। ইনবক্সের লিংকে ক্লিক করে ভেরিফাই করুন অথবা নিচে থেকে আবার লিংক পাঠান।'
      );
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setBusy(true);
    setError('');
    setInfoMsg('');
    try {
      await resendVerificationEmail();
      setInfoMsg(
        `নতুন ভেরিফিকেশন লিংক ${user?.email || 'আপনার Gmail'}-এ পাঠানো হয়েছে।`
      );
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setBusy(true);
    setError('');
    try {
      const refreshed = await refreshCurrentUser();
      if (refreshed?.emailVerified) {
        handleSuccessClose();
      } else {
        setError(
          'এখনো Gmail ভেরিফিকেশন সম্পন্ন হয়নি। ইনবক্স থেকে ভেরিফিকেশন লিংকে ক্লিক করে আবার চেক করুন।'
        );
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendSmsOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recaptchaContainerRef.current) return;
    setBusy(true);
    setError('');
    setInfoMsg('');
    try {
      const result = await sendPhoneOtp(
        phoneInput,
        recaptchaContainerRef.current
      );
      setConfirmationResult(result);
      setInfoMsg(
        'আপনার মোবাইলে ৬ সংখ্যার OTP কোড পাঠানো হয়েছে। কোডটি নিচে লিখে Verify করুন।'
      );
    } catch (err) {
      clearRecaptchaVerifier();
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySmsOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setBusy(true);
    setError('');
    setInfoMsg('');
    try {
      const cred = await confirmationResult.confirm(otpCode.trim());
      setConfirmationResult(null);
      setOtpCode('');
      clearRecaptchaVerifier();

      let latestUser = cred.user;
      try {
        const refreshed = await refreshCurrentUser();
        if (refreshed) latestUser = refreshed;
      } catch {
        // Proceed with credential user if reload briefly fails
      }

      if (latestUser.emailVerified) {
        handleSuccessClose();
      } else {
        setInfoMsg(
          `মোবাইল নম্বর (${latestUser.phoneNumber || 'Verified'}) OTP ভেরিফাই হয়েছে! অর্ডার ও বুক অ্যাক্সেসের জন্য নিচে ১-ক্লিকে আপনার Gmail যুক্ত করুন।`
        );
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const headingText =
    tab === 'phone'
      ? 'মোবাইল SMS OTP ভেরিফিকেশন'
      : tab === 'email'
      ? pendingEmailLinkCompletion
        ? 'Gmail ভেরিফিকেশন সম্পন্ন করুন'
        : 'Gmail লিংক বা পাসওয়ার্ড'
      : 'আপনার অ্যাকাউন্টে সাইন ইন করুন';

  const subtitleText =
    tab === 'phone'
      ? '৬ সংখ্যার OTP কোডে নিরাপদ মোবাইল ভেরিফিকেশন'
      : tab === 'email'
      ? 'অর্ডার, ওয়ালেট ও বুক অ্যাক্সেসের জন্য ভেরিফাইড Gmail'
      : 'Al Amin Hardware Academy · দ্রুত ও নিরাপদ প্রবেশ';

  const modalNode = (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-[2px] flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto pt-safe pb-safe"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-[420px] max-h-[92dvh] overflow-y-auto shadow-2xl my-auto">
        {/* Top Accent Hairline */}
        <div className="h-1 bg-[#0B1F4D]" />

        <div className="p-5 sm:p-7 space-y-5">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={brandLogoImg}
                alt="Al Amin Hardware Academy"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <h2
                  id="auth-modal-title"
                  className="text-lg font-bold text-slate-900 tracking-tight leading-snug"
                >
                  {headingText}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {subtitleText}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="min-h-[38px] min-w-[38px] -mr-1 -mt-1 inline-flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              aria-label="Close sign-in modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Pending Email Verification Notice */}
          {needsEmailVerification && user && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-2.5 text-xs text-amber-950">
              <p className="font-semibold">
                {user.email
                  ? `Gmail ভেরিফিকেশন বাকি (${user.email})`
                  : `মোবাইল OTP ভেরিফাইড (${user.phoneNumber})`}
              </p>
              <p className="leading-relaxed text-amber-900">
                {user.email
                  ? 'অর্ডার ও বুক অ্যাক্সেসের আগে ইনবক্সের লিংক থেকে Gmail ভেরিফাই করুন।'
                  : 'অর্ডার সিঙ্ক ও বুক অ্যাক্সেসের জন্য নিচে ১-ক্লিকে আপনার Gmail যুক্ত করুন।'}
              </p>
              <div className="flex flex-wrap gap-2 pt-0.5">
                {user.email ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleCheckVerified()}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Check Verification</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResendVerification()}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 font-semibold rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Resend Link</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleLogin()}
                    className="min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-900 font-semibold rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <GoogleEmblem className="w-4 h-4" />
                    <span>Link Gmail with Google</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Feedback Banners */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="leading-relaxed">{infoMsg}</span>
            </div>
          )}

          {/* PRIMARY VIEW: GOOGLE 1-CLICK FIRST */}
          {tab === 'google' && (
            <div className="space-y-4">
              {user?.emailVerified ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-semibold">
                      সাইন ইন করা আছে
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {user.email}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('phone');
                      setError('');
                    }}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#062E2B] hover:bg-[#0A4742] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>
                      {hasVerifiedPhone
                        ? 'মোবাইল নম্বর ভেরিফাইড'
                        : 'মোবাইল SMS OTP যুক্ত করুন'}
                    </span>
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogleLogin()}
                    className="w-full min-h-[52px] inline-flex items-center justify-center gap-3 px-5 py-3 bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-300 hover:border-[#0B1F4D]/40 text-slate-900 text-sm font-semibold rounded-lg shadow-sm transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F4D]/30"
                  >
                    {busy ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#0B1F4D]" />
                    ) : (
                      <GoogleEmblem className="w-5 h-5" />
                    )}
                    <span>
                      {user && !user.emailVerified
                        ? 'Google দিয়ে Gmail যুক্ত করুন'
                        : 'Google দিয়ে ১-ক্লিকে সাইন ইন করুন'}
                    </span>
                  </button>

                  <p className="text-center text-xs text-slate-500">
                    পাসওয়ার্ড ছাড়াই ইনস্ট্যান্ট ভেরিফাইড
                    <span aria-hidden="true"> · </span>
                    সব অর্ডার ও বই সিঙ্ক থাকবে
                  </p>

                  {isInAppWebView && !supportsNativeCustomTabAuth && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2 text-[11px] text-amber-950">
                      <p className="leading-relaxed">
                        {isNativeApk
                          ? 'Android অ্যাপের ভেতরে Google পপআপ আটকে গেলে নিচে "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন (১০০% কাজ করে) অথবা সরাসরি Chrome-এ খুলুন।'
                          : 'এই ইন-অ্যাপ ব্রাউজার Google লগইন ব্লক করতে পারে। নিচে "Gmail ও পাসওয়ার্ড" ব্যবহার করুন অথবা Chrome-এ খুলুন।'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTab('email');
                            setEmailSubMode('password');
                            setError('');
                            setInfoMsg('');
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded-md cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Gmail ও পাসওয়ার্ড</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenInChrome}
                          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 font-semibold rounded-md cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Chrome-এ খুলুন</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Subtle Hairline Divider */}
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-3 text-[11px] font-medium text-slate-400">
                    অথবা বিকল্প পদ্ধতি
                  </span>
                </div>
              </div>

              {/* Secondary Alternatives */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTab('email');
                    setError('');
                    setInfoMsg('');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Gmail ও পাসওয়ার্ড</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTab('phone');
                    setError('');
                    setInfoMsg('');
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Smartphone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>মোবাইল SMS OTP</span>
                </button>
              </div>
            </div>
          )}

          {/* SECONDARY VIEW: GMAIL LINK / PASSWORD */}
          {tab === 'email' && (
            <div className="space-y-4">
              {!pendingEmailLinkCompletion && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setTab('google');
                      setError('');
                      setInfoMsg('');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1F4D] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Google ১-ক্লিকে ফিরে যান</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setTab('phone');
                      setError('');
                      setInfoMsg('');
                    }}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    SMS OTP →
                  </button>
                </div>
              )}

              {!pendingEmailLinkCompletion && (
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailSubMode('link');
                      setError('');
                    }}
                    className={`min-h-[36px] px-2 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      emailSubMode === 'link'
                        ? 'bg-white text-[#0B1F4D] shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    OTP লিংক
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailSubMode('password');
                      setError('');
                    }}
                    className={`min-h-[36px] px-2 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      emailSubMode === 'password'
                        ? 'bg-white text-[#0B1F4D] shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    পাসওয়ার্ড
                  </button>
                </div>
              )}

              {emailSubMode === 'link' || pendingEmailLinkCompletion ? (
                <form onSubmit={handleSendEmailLink} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="auth-email-link"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      আপনার Gmail ঠিকানা
                    </label>
                    <input
                      id="auth-email-link"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] focus:ring-2 focus:ring-[#0B1F4D]/15"
                    />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {pendingEmailLinkCompletion
                      ? 'যে Gmail-এ ভেরিফিকেশন লিংক পেয়েছেন সেটি লিখে Confirm করুন।'
                      : 'পাসওয়ার্ড ছাড়াই আপনার Gmail ইনবক্সে একটি ১-ক্লিক লগইন লিংক পাঠানো হবে।'}
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    <span>
                      {pendingEmailLinkCompletion
                        ? 'Gmail সাইন-ইন সম্পন্ন করুন'
                        : emailLinkSentTo
                        ? 'আবার ভেরিফিকেশন লিংক পাঠান'
                        : 'ভেরিফিকেশন লিংক পাঠান'}
                    </span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailPasswordSubmit} className="space-y-3.5">
                  <div className="flex items-center gap-4 border-b border-slate-200 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordAuthAction('signin');
                        setError('');
                      }}
                      className={`pb-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                        passwordAuthAction === 'signin'
                          ? 'border-[#0B1F4D] text-[#0B1F4D]'
                          : 'border-transparent text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      আগের অ্যাকাউন্ট
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordAuthAction('signup');
                        setError('');
                      }}
                      className={`pb-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                        passwordAuthAction === 'signup'
                          ? 'border-[#0B1F4D] text-[#0B1F4D]'
                          : 'border-transparent text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      নতুন রেজিস্ট্রেশন
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-email-pass"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Gmail ঠিকানা
                    </label>
                    <input
                      id="auth-email-pass"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] focus:ring-2 focus:ring-[#0B1F4D]/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          passwordAuthAction === 'signup'
                            ? 'new-password'
                            : 'current-password'
                        }
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] focus:ring-2 focus:ring-[#0B1F4D]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    <span>
                      {passwordAuthAction === 'signup'
                        ? 'অ্যাকাউন্ট খুলুন ও ভেরিফাই করুন'
                        : 'সাইন ইন করুন'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* SECONDARY VIEW: MOBILE SMS OTP */}
          {tab === 'phone' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTab('google');
                    setError('');
                    setInfoMsg('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1F4D] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Google ১-ক্লিকে ফিরে যান</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setTab('email');
                    setError('');
                    setInfoMsg('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Gmail →
                </button>
              </div>

              {hasVerifiedPhone && user ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-xs text-emerald-900 space-y-2">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>মোবাইল নম্বর OTP ভেরিফাইড</span>
                  </p>
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {user.phoneNumber}
                  </p>
                  <p className="text-emerald-800">
                    আপনার মোবাইল নম্বরটি সফলভাবে ভেরিফাই করা আছে।
                  </p>
                </div>
              ) : !confirmationResult ? (
                <form onSubmit={handleSendSmsOtp} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      মোবাইল নম্বর (বাংলাদেশ / ইন্টারন্যাশনাল)
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="017XXXXXXXX বা +88017XXXXXXXX"
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0B1F4D] focus:ring-2 focus:ring-[#0B1F4D]/15"
                    />
                    <span className="block text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {user
                        ? 'আপনার বর্তমান Gmail অ্যাকাউন্টের সাথে মোবাইল নম্বরটি যুক্ত হবে।'
                        : 'আপনার মোবাইলে ৬ সংখ্যার SMS OTP কোড পাঠানো হবে।'}
                    </span>
                  </div>

                  <div
                    ref={recaptchaContainerRef}
                    id="firebase-recaptcha-container"
                    className="min-h-[40px] flex justify-center"
                  />

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#062E2B] hover:bg-[#0A4742] disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Smartphone className="w-4 h-4" />
                    )}
                    <span>OTP কোড পাঠান</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifySmsOtp} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="auth-otp"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      ৬ সংখ্যার SMS OTP কোড লিখুন
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      maxLength={8}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full min-h-[48px] px-3.5 py-2.5 text-lg font-mono tracking-[0.25em] text-center border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0B1F4D] focus:ring-2 focus:ring-[#0B1F4D]/15"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setConfirmationResult(null);
                        setOtpCode('');
                        clearRecaptchaVerifier();
                      }}
                      className="min-h-[46px] px-3.5 py-2.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      নম্বর বদলান
                    </button>
                    <button
                      type="submit"
                      disabled={busy || otpCode.trim().length < 4}
                      className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>ভেরিফাই ও এগিয়ে যান</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Quiet Security Footer */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>এনক্রিপ্টেড ভেরিফাইড লগইন</span>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalNode, document.body)
    : modalNode;
};
