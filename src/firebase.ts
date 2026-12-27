import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  linkWithPhoneNumber,
  linkWithPopup,
  RecaptchaVerifier,
  reload,
  sendEmailVerification,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const PENDING_EMAIL_LINK_STORAGE_KEY = 'alamin_pending_email_link_v1';

let activeRecaptchaVerifier: RecaptchaVerifier | null = null;

export function clearRecaptchaVerifier(): void {
  if (activeRecaptchaVerifier) {
    try {
      activeRecaptchaVerifier.clear();
    } catch {
      // Ignore cleanup errors if DOM node already unmounted
    }
    activeRecaptchaVerifier = null;
  }
}

export function normalizeBdPhoneNumber(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '').trim();
  if (digits.startsWith('+')) {
    return digits;
  }
  if (digits.startsWith('880') && digits.length >= 13) {
    return `+${digits}`;
  }
  if (digits.startsWith('01') && digits.length === 11) {
    return `+880${digits.slice(1)}`;
  }
  if (digits.startsWith('1') && digits.length === 10) {
    return `+880${digits}`;
  }
  return digits.startsWith('0') ? `+88${digits}` : `+${digits}`;
}

export function isAndroidNativeApk(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /AlAminAcademyAndroid\//i.test(navigator.userAgent || '');
}

export function isEmbeddedInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /AlAminAcademyAndroid\/|FBAN|FBAV|FB_IAB|Instagram|Messenger|WhatsApp|Telegram|Line\/|Twitter|Snapchat|; wv\)/i.test(
    ua
  );
}

export function isMobileViewportOrDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: string }).code)
        : '';
    // On regular mobile browsers, fall back to same-tab redirect if popup is blocked or unsupported.
    if (
      !isAndroidNativeApk() &&
      isMobileViewportOrDevice() &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment')
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: string }).code)
        : '';
    if (code === 'auth/no-current-user' || code === 'auth/redirect-cancelled-by-user') {
      return null;
    }
    throw err;
  }
}

export async function linkGoogleToCurrentUser(): Promise<User | null> {
  const current = auth.currentUser;
  if (!current) {
    return signInWithGoogle();
  }
  try {
    const result = await linkWithPopup(current, googleProvider);
    await reload(result.user);
    return result.user;
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: string }).code)
        : '';
    if (
      code === 'auth/credential-already-in-use' ||
      code === 'auth/email-already-in-use'
    ) {
      return signInWithGoogle();
    }
    if (code === 'auth/provider-already-linked') {
      await reload(current);
      return current;
    }
    throw err;
  }
}

export async function sendGmailSignInLink(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid Gmail or email address.');
  }
  const actionCodeSettings = {
    url: `${window.location.origin}/`,
    handleCodeInApp: true,
  };
  await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
  try {
    localStorage.setItem(PENDING_EMAIL_LINK_STORAGE_KEY, cleanEmail);
  } catch {
    // Ignore localStorage quota failure
  }
}

export function isIncomingEmailSignInLink(): boolean {
  try {
    return isSignInWithEmailLink(auth, window.location.href);
  } catch {
    return false;
  }
}

export async function completeGmailSignInLink(
  explicitEmail?: string
): Promise<{ status: 'completed' | 'needs_email' | 'not_link'; user?: User }> {
  if (!isSignInWithEmailLink(auth, window.location.href)) {
    return { status: 'not_link' };
  }

  let storedEmail = '';
  try {
    storedEmail = localStorage.getItem(PENDING_EMAIL_LINK_STORAGE_KEY) ?? '';
  } catch {
    storedEmail = '';
  }

  const emailToUse = (explicitEmail || storedEmail).trim().toLowerCase();
  if (!emailToUse) {
    return { status: 'needs_email' };
  }

  const result = await signInWithEmailLink(
    auth,
    emailToUse,
    window.location.href
  );
  try {
    localStorage.removeItem(PENDING_EMAIL_LINK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }

  // Strip Firebase oobCode/apiKey params from URL bar cleanly
  const cleanUrl = window.location.pathname || '/';
  window.history.replaceState({}, document.title, cleanUrl);
  return { status: 'completed', user: result.user };
}

export async function signUpWithGmailPassword(
  email: string,
  password: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await sendEmailVerification(result.user, {
    url: `${window.location.origin}/`,
  });
  return result.user;
}

export async function signInWithGmailPassword(
  email: string,
  password: string
): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return result.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in first.');
  }
  await sendEmailVerification(auth.currentUser, {
    url: `${window.location.origin}/`,
  });
}

export async function refreshCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

export async function updateUserDisplayName(displayName: string): Promise<User> {
  if (!auth.currentUser) {
    throw new Error('Please sign in first.');
  }
  const cleanName = displayName.trim();
  if (cleanName.length < 2) {
    throw new Error('অনুগ্রহ করে কমপক্ষে ২ অক্ষরের একটি সঠিক নাম লিখুন।');
  }
  await updateProfile(auth.currentUser, { displayName: cleanName });
  await reload(auth.currentUser);
  return auth.currentUser;
}

export async function sendPhoneOtp(
  rawPhone: string,
  containerElement: HTMLElement
): Promise<ConfirmationResult> {
  const phone = normalizeBdPhoneNumber(rawPhone);
  if (!/^\+\d{10,15}$/.test(phone)) {
    throw new Error(
      'সঠিক মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX বা +88017XXXXXXXX)।'
    );
  }

  clearRecaptchaVerifier();
  containerElement.innerHTML = '';
  activeRecaptchaVerifier = new RecaptchaVerifier(auth, containerElement, {
    size: 'normal',
  });
  await activeRecaptchaVerifier.render();

  if (auth.currentUser) {
    return linkWithPhoneNumber(
      auth.currentUser,
      phone,
      activeRecaptchaVerifier
    );
  }
  return signInWithPhoneNumber(auth, phone, activeRecaptchaVerifier);
}

export function getFriendlyAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: string }).code)
      : '';
  const message =
    err instanceof Error ? err.message : 'Authentication failed. Please try again.';

  switch (code) {
    case 'auth/popup-blocked':
      return isEmbeddedInAppBrowser()
        ? 'এই অ্যাপ/ইন-অ্যাপ ব্রাউজার Google popup ব্লক করছে। নিচে "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন অথবা "Chrome-এ খুলুন" চাপুন।'
        : 'Browser popup block হয়েছে। অনুগ্রহ করে popup allow করুন অথবা "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন।';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in window বন্ধ হয়েছে। Google পপআপ কাজ না করলে "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন।';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'এই ব্রাউজারে Google popup সাপোর্ট করছে না। অনুগ্রহ করে Chrome ব্রাউজারে খুলুন অথবা "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন।';
    case 'auth/internal-error':
      return 'মোবাইল লগইন পপআপ সম্পন্ন হয়নি। অনুগ্রহ করে "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন অথবা সরাসরি Chrome ব্রাউজার থেকে চেষ্টা করুন।';
    case 'auth/operation-not-allowed': {
      const lower = message.toLowerCase();
      if (lower.includes('region') || lower.includes('sms')) {
        return 'Phone provider চালু থাকলেও বাংলাদেশ (+880) রিজিয়নে SMS পাঠানো ব্লক করা আছে। Firebase Console → Authentication → Settings → SMS region policy-তে গিয়ে "Bangladesh (+880)" Allow করে Save করুন (অথবা টেস্টের জন্য Sign-in method → Phone → "Phone numbers for testing" ব্যবহার করুন)।';
      }
      if (lower.includes('billing') || lower.includes('quota')) {
        return 'Firebase SMS OTP পাঠানোর জন্য Blaze billing অথবা Test Phone Number কনফিগার প্রয়োজন।';
      }
      return `Firebase Console → Authentication → Sign-in method থেকে সংশ্লিষ্ট provider (Email/Password + Email link অথবা Phone) Save/Enable করা আছে কি না যাচাই করুন। (${message})`;
    }
    case 'auth/invalid-email':
      return 'সঠিক Gmail / Email ঠিকানা দিন।';
    case 'auth/email-already-in-use':
      return 'এই Gmail দিয়ে আগে থেকেই অ্যাকাউন্ট আছে। অনুগ্রহ করে Sign In করুন।';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Gmail বা Password সঠিক নয়।';
    case 'auth/weak-password':
      return 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।';
    case 'auth/invalid-phone-number':
      return 'সঠিক মোবাইল নম্বর দিন (যেমন +88017XXXXXXXX)।';
    case 'auth/invalid-verification-code':
      return 'OTP কোডটি সঠিক নয়। SMS চেক করে সঠিক ৬ সংখ্যার কোড দিন।';
    case 'auth/code-expired':
      return 'OTP কোডের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার নতুন OTP পাঠান।';
    case 'auth/too-many-requests':
      return 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification সফল হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।';
    case 'auth/billing-not-enabled':
      return 'Firebase Phone SMS OTP পাঠানোর জন্য Firebase Console-এ Blaze billing বা Test Phone Number কনফিগার প্রয়োজন।';
    case 'auth/credential-already-in-use':
      return 'এই মোবাইল নম্বর বা Gmail অন্য একটি অ্যাকাউন্টের সাথে যুক্ত আছে।';
    case 'auth/unauthorized-continue-uri':
    case 'auth/unauthorized-domain':
      return 'এই ওয়েবসাইট ডোমেইনটি Firebase Console → Authentication → Settings → Authorized domains-এ যুক্ত করা নেই। অনুগ্রহ করে ডোমেইনটি অ্যাড করুন অথবা Google Gmail বাটন দিয়ে লগইন করুন।';
    case 'auth/invalid-continue-uri':
    case 'auth/missing-continue-uri':
      return 'ভেরিফিকেশন লিংকের URL সঠিক নয়। অনুগ্রহ করে Google Gmail দিয়ে সাইন ইন করুন।';
    case 'auth/network-request-failed':
      return 'ইন্টারনেট সংযোগ দুর্বল বা বিচ্ছিন্ন। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
    case 'auth/requires-recent-login':
      return 'নিরাপত্তার জন্য অনুগ্রহ করে একবার Sign Out করে পুনরায় লগইন করুন।';
    default:
      if (/disallowed_useragent/i.test(message)) {
        return 'Google নিরাপত্তার কারণে এই অ্যাপের ভেতরের ব্রাউজার থেকে সরাসরি Google লগইন ব্লক করেছে। "Gmail ও পাসওয়ার্ড" দিয়ে লগইন করুন অথবা "Chrome-এ খুলুন" চাপুন।';
      }
      return message;
  }
}

export async function signOutUser(): Promise<void> {
  clearRecaptchaVerifier();
  await signOut(auth);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'storeSettings', 'main'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
