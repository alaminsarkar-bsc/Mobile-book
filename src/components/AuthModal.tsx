import React, { useEffect, useRef, useState } from 'react';
import type { ConfirmationResult, User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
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
  linkGoogleToCurrentUser,
  refreshCurrentUser,
  resendVerificationEmail,
  sendGmailSignInLink,
  sendPhoneOtp,
  signInWithGmailPassword,
  signInWithGoogle,
  signUpWithGmailPassword,
} from '../firebase';

export type AuthModalTab = 'email' | 'phone' | 'google';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalTab;
  pendingEmailLinkCompletion?: boolean;
  user: User | null;
  onClose: () => void;
  onVerifiedSuccess?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'email',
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
    } else {
      clearRecaptchaVerifier();
      setConfirmationResult(null);
      setOtpCode('');
    }
  }, [isOpen, initialMode, pendingEmailLinkCompletion]);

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
      const signedUser = user
        ? await linkGoogleToCurrentUser()
        : await signInWithGoogle();
      if (signedUser.emailVerified) {
        handleSuccessClose();
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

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
        'আপনার Gmail ইনবক্সে একটি ভেরিফিকেশন সাইন-ইন লিংক পাঠানো হয়েছে। লিংকটিতে ক্লিক করলেই অটোমেটিক ভেরিফাইড লগইন সম্পন্ন হবে।'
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
          ? 'অ্যাকাউন্ট তৈরি হয়েছে এবং আপনার Gmail-এ ভেরিফিকেশন লিংক পাঠানো হয়েছে। ইনবক্স/স্প্যাম চেক করে লিংকে ক্লিক করুন, তারপর "Check Verification" বাটনে চাপ দিন।'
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
          'এখনো Gmail ভেরিফিকেশন সম্পন্ন হয়নি। অনুগ্রহ করে ইনবক্স থেকে ভেরিফিকেশন লিংকে ক্লিক করে তারপর আবার চেক করুন।'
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

      if (cred.user.emailVerified) {
        handleSuccessClose();
      } else {
        setInfoMsg(
          `মোবাইল নম্বর (${cred.user.phoneNumber}) সফলভাবে OTP ভেরিফাই হয়েছে! অর্ডার ও বুক অ্যাক্সেস ব্যবহারের জন্য নিচে ১-ক্লিকে আপনার Gmail যুক্ত/ভেরিফাই করুন।`
        );
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md overflow-hidden shadow-xl my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={brandLogoImg}
              alt="Al Amin Hardware Academy Logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-md object-cover border border-[#0B1F4D]/15 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                Verified Sign In & OTP Verification
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Gmail Verification · Email Link · Mobile SMS OTP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-slate-500 hover:text-slate-900 rounded cursor-pointer"
            aria-label="Close sign-in modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Pending Email Verification Gate (e.g. Phone-only login or unverified Gmail+Password) */}
          {needsEmailVerification && user && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3.5 space-y-2.5 text-xs text-amber-950">
              <p className="font-semibold">
                {user.email
                  ? `Gmail ভেরিফিকেশন বাকি আছে (${user.email})`
                  : `মোবাইল OTP ভেরিফাইড (${user.phoneNumber}) — এখন Gmail যুক্ত করুন`}
              </p>
              <p className="leading-relaxed text-amber-900">
                {user.email
                  ? 'নিরাপত্তার জন্য অর্ডার, ওয়ালেট বা টোকেন অ্যাক্টিভেশনের আগে Gmail ইনবক্সের লিংক থেকে ইমেইল ভেরিফাই করতে হবে।'
                  : 'ডাটাবেস নিরাপত্তা ও অর্ডার সিঙ্কের জন্য অনুগ্রহ করে Google দিয়ে আপনার একটি ভেরিফাইড Gmail যুক্ত করুন।'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {user.email ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleCheckVerified()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Check Verification</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleResendVerification()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Link & Verify Gmail (Google)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Method Switch Tabs (Gmail OTP Link/Pass Primary, Mobile OTP, Google Optional) */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setTab('email');
                setError('');
              }}
              className={`min-h-[38px] px-2 py-1.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'email'
                  ? 'bg-white text-[#0B1F4D] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Gmail Link/Pass
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('phone');
                setError('');
              }}
              className={`min-h-[38px] px-2 py-1.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'phone'
                  ? 'bg-white text-[#0B1F4D] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mobile OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('google');
                setError('');
              }}
              className={`min-h-[38px] px-2 py-1.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'google'
                  ? 'bg-white text-[#0B1F4D] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Google 1-Click
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md p-3">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="leading-relaxed">{infoMsg}</span>
            </div>
          )}

          {/* TAB 1: GOOGLE SIGN IN */}
          {tab === 'google' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                আপনার <strong>Gmail অ্যাকাউন্ট (Google)</strong> দিয়ে ১ ক্লিকে
                ভেরিফাইড লগইন করুন। পাসওয়ার্ড বা আলাদা ভেরিফিকেশনের ঝামেলা
                ছাড়াই সাথে সাথে অ্যাক্সেস পাবেন।
              </p>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleLogin()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {user && !user.emailVerified
                    ? 'Link Verified Gmail with Google'
                    : 'Continue with Google (Gmail)'}
                </span>
              </button>

              {user?.emailVerified && (
                <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-xs text-slate-600">
                  <span>Signed in as {user.email}</span>
                  <button
                    type="button"
                    onClick={() => setTab('phone')}
                    className="font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    {hasVerifiedPhone ? 'Phone Verified' : 'Verify Mobile OTP ->'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: GMAIL EMAIL LINK OR PASSWORD + VERIFICATION */}
          {tab === 'email' && (
            <div className="space-y-4">
              {!pendingEmailLinkCompletion && (
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailSubMode('link');
                      setError('');
                    }}
                    className={`font-semibold pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      emailSubMode === 'link'
                        ? 'border-[#0B1F4D] text-[#0B1F4D]'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Gmail OTP Sign-In Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailSubMode('password');
                      setError('');
                    }}
                    className={`font-semibold pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      emailSubMode === 'password'
                        ? 'border-[#0B1F4D] text-[#0B1F4D]'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Gmail + Password Verification
                  </button>
                </div>
              )}

              {emailSubMode === 'link' || pendingEmailLinkCompletion ? (
                <form onSubmit={handleSendEmailLink} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Your Gmail Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {pendingEmailLinkCompletion
                      ? 'আপনার ইমেইলের লিংক ভেরিফিকেশন সম্পন্ন করতে যে Gmail-এ লিংক পেয়েছেন সেটি লিখে Confirm করুন।'
                      : 'পাসওয়ার্ড ছাড়াই আপনার Gmail-এ ভেরিফিকেশন লগইন লিংক পাঠানো হবে। লিংকে ক্লিক করলেই অ্যাকাউন্ট ভেরিফাই হয়ে যাবে।'}
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    <span>
                      {pendingEmailLinkCompletion
                        ? 'Complete Gmail Sign-In'
                        : emailLinkSentTo
                        ? 'Resend Gmail Sign-In Link'
                        : 'Send Gmail Verification Link'}
                    </span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailPasswordSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setPasswordAuthAction('signin')}
                      className={`py-1.5 rounded cursor-pointer ${
                        passwordAuthAction === 'signin'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      Existing Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasswordAuthAction('signup')}
                      className={`py-1.5 rounded cursor-pointer ${
                        passwordAuthAction === 'signup'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      New Registration
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Gmail Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Password (min 6 chars) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    <span>
                      {passwordAuthAction === 'signup'
                        ? 'Create Account & Send Gmail Verification'
                        : 'Sign In with Gmail'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: MOBILE SMS OTP VERIFICATION */}
          {tab === 'phone' && (
            <div className="space-y-4">
              {hasVerifiedPhone && user ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 text-xs text-emerald-900 space-y-2">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Mobile Number Verified via OTP</span>
                  </p>
                  <p className="font-mono text-sm font-bold text-slate-900">
                    {user.phoneNumber}
                  </p>
                  <p className="text-emerald-800">
                    আপনার মোবাইল নম্বরটি OTP দিয়ে সফলভাবে ভেরিফাই করা আছে।
                  </p>
                </div>
              ) : !confirmationResult ? (
                <form onSubmit={handleSendSmsOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mobile Number (Bangladesh / International) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="017XXXXXXXX or +88017XXXXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-md"
                    />
                    <span className="block text-[11px] text-slate-500 mt-1">
                      {user
                        ? 'আপনার বর্তমান Gmail অ্যাকাউন্টের সাথে মোবাইল নম্বরটি OTP দিয়ে ভেরিফাই করে যুক্ত হবে।'
                        : 'আপনার মোবাইলে ৬ সংখ্যার Firebase SMS OTP কোড পাঠানো হবে।'}
                    </span>
                  </div>

                  {/* Visible Recaptcha box (required when invisible fails or in iframe) */}
                  <div
                    ref={recaptchaContainerRef}
                    id="firebase-recaptcha-container"
                    className="min-h-[40px] flex justify-center"
                  />

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#062E2B] hover:bg-[#0A4742] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Smartphone className="w-4 h-4" />
                    )}
                    <span>Send SMS OTP Code</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifySmsOtp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Enter 6-Digit SMS OTP Code *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={8}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 text-base font-mono tracking-[0.25em] text-center border border-slate-300 rounded-md tabular-nums"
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
                      className="px-3.5 py-2.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-md hover:bg-slate-50 cursor-pointer"
                    >
                      Change Number
                    </button>
                    <button
                      type="submit"
                      disabled={busy || otpCode.trim().length < 4}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      {busy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>Verify OTP & Continue</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
