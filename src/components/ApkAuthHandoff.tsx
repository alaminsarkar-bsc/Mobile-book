import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import {
  HANDOFF_APK_AUTH_NONCE_KEY,
  getFriendlyAuthError,
  getRedirectGoogleHandoffTokens,
  signInWithGoogleForApkHandoff,
  type GoogleHandoffTokens,
} from '../firebase';

interface ApkAuthHandoffProps {
  nonce: string;
}

function buildDeepLink(nonce: string, tokens: GoogleHandoffTokens): string {
  const params = new URLSearchParams();
  params.set('nonce', nonce);
  if (tokens.idToken) params.set('id_token', tokens.idToken);
  if (tokens.accessToken) params.set('access_token', tokens.accessToken);
  return `alaminacademy://auth#${params.toString()}`;
}

export function ApkAuthHandoff({ nonce }: ApkAuthHandoffProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [returnUrl, setReturnUrl] = useState('');
  const [signedEmail, setSignedEmail] = useState('');

  const completeAndReturn = (tokens: GoogleHandoffTokens) => {
    if (!tokens.idToken && !tokens.accessToken) {
      setError('Google credential পাওয়া যায়নি। আবার চেষ্টা করুন।');
      return;
    }
    try {
      sessionStorage.removeItem(HANDOFF_APK_AUTH_NONCE_KEY);
    } catch {
      // Ignore storage error
    }
    const deepLink = buildDeepLink(nonce, tokens);
    setSignedEmail(tokens.email);
    setReturnUrl(deepLink);
    window.location.assign(deepLink);
  };

  useEffect(() => {
    let cancelled = false;
    void getRedirectGoogleHandoffTokens()
      .then((tokens) => {
        if (!cancelled && tokens) {
          completeAndReturn(tokens);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getFriendlyAuthError(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const handleContinueWithGoogle = async () => {
    setBusy(true);
    setError('');
    try {
      const tokens = await signInWithGoogleForApkHandoff(nonce);
      if (tokens) {
        completeAndReturn(tokens);
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1F4D] text-white flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-2xl w-full max-w-[380px] p-6 shadow-2xl space-y-5 text-center">
        <img
          src={brandLogoImg}
          alt="Al Amin Hardware Academy"
          className="w-16 h-16 rounded-2xl object-cover mx-auto border border-slate-200 shadow-sm"
        />

        <div className="space-y-1">
          <h1 className="text-lg font-bold text-[#0B1F4D]">
            Al Amin Hardware Academy
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            অ্যাপে নিরাপদে লগইন করতে আপনার Google অ্যাকাউন্ট সিলেক্ট করুন।
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 text-left text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {returnUrl ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 text-emerald-700 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              <span>লগইন সম্পন্ন হয়েছে!</span>
            </div>
            {signedEmail && (
              <p className="text-xs text-slate-600 truncate">{signedEmail}</p>
            )}
            <a
              href={returnUrl}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors"
            >
              <span>অ্যাপে ফিরে যান</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <p className="text-[11px] text-slate-500">
              স্বয়ংক্রিয়ভাবে অ্যাপে না ফিরলে উপরের বাটনে ট্যাপ করুন।
            </p>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleContinueWithGoogle()}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-3 px-4 py-3 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-bold rounded-xl shadow-sm transition-colors cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 shrink-0">
                <path fill="#fff" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#e2e8f0" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#cbd5e1" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#f1f5f9" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
            )}
            <span>Google দিয়ে লগইন করুন</span>
          </button>
        )}
      </div>
    </div>
  );
}
