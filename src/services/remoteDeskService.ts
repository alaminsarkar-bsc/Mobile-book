import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export type DeskSessionStatus =
  | 'standby'
  | 'ringing'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'ended';
export type DeskShareMode = 'screen' | 'camera';
export type DeskDeviceType = 'desktop' | 'mobile';

export interface RemoteDeskSessionDoc {
  deskId: string;
  status: DeskSessionStatus;
  shareMode: DeskShareMode;
  hostDeviceType: DeskDeviceType;
  viewerDeviceType: '' | DeskDeviceType;
  hostToken: string;
  viewerToken: string;
  offerSdp: string;
  answerSdp: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecentDeskEntry {
  deskId: string;
  label: string;
  lastConnectedAt: number;
}

export interface DeskChatMessage {
  id: string;
  sender: 'host' | 'viewer';
  text: string;
  ts: number;
}

export type DeskMouseAction =
  | 'move'
  | 'down'
  | 'up'
  | 'click'
  | 'dblclick'
  | 'wheel';

export type DeskMouseButton = 'left' | 'right' | 'middle';

export interface DeskSessionLogEntry {
  id: string;
  partnerDeskId: string;
  direction: 'outgoing' | 'incoming';
  deviceType: DeskDeviceType;
  shareMode: DeskShareMode | 'screenshot';
  startedAt: number;
  durationSec: number;
  outcome: 'connected' | 'declined' | 'missed' | 'cancelled';
}

export type DeskDataMessage =
  | { t: 'ptr'; x: number; y: number }
  | { t: 'clk'; x: number; y: number; id: string }
  | { t: 'drw'; color: string; strokeId: string; points: Array<{ x: number; y: number }> }
  | { t: 'clr' }
  | { t: 'msg'; id: string; sender: 'host' | 'viewer'; text: string; ts: number }
  | { t: 'cap'; remoteControl: boolean }
  | {
      t: 'mouse';
      action: DeskMouseAction;
      button?: DeskMouseButton;
      x: number;
      y: number;
      dy?: number;
    }
  | { t: 'key'; key: string; ctrl?: boolean; alt?: boolean; shift?: boolean }
  | { t: 'clip'; text: string; sender: 'host' | 'viewer'; ts: number }
  | {
      t: 'f_meta';
      id: string;
      name: string;
      size: number;
      mime: string;
      totalChunks: number;
      sender: 'host' | 'viewer';
    }
  | { t: 'f_chunk'; id: string; idx: number; data: string }
  | { t: 'f_done'; id: string }
  | { t: 'f_cancel'; id: string }
  | { t: 'bye' };

export const DESK_COLLECTION = 'remoteDeskSessions';
const HOST_ID_STORAGE_KEY = 'unlocka2z_desk_id_v1';
const HOST_TOKEN_STORAGE_KEY = 'unlocka2z_desk_host_token_v1';
const RECENT_DESKS_STORAGE_KEY = 'unlocka2z_recent_desks_v1';
const SESSION_LOGS_STORAGE_KEY = 'unlocka2z_desk_logs_v1';

export const MAX_FILE_TRANSFER_BYTES = 10 * 1024 * 1024;
export const FILE_CHUNK_BYTES = 16 * 1024;
export const MAX_CLIPBOARD_CHARS = 8000;

export const RTC_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

export const MAX_SDP_LENGTH = 16000;

export function detectDeskDeviceType(): DeskDeviceType {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return 'mobile';
  return 'desktop';
}

export interface AndroidScreenCaptureBridge {
  isSupported: () => boolean;
  isCapturing: () => boolean;
  startCapture: () => void;
  stopCapture: () => void;
  moveToBackground?: () => void;
}

type AndroidCaptureWindow = Window & {
  AndroidScreenCapture?: AndroidScreenCaptureBridge;
  __onAndroidScreenCaptureEvent?: (type: string, message?: string) => void;
  __onAndroidScreenCaptureFrame?: (base64Jpeg: string, width: number, height: number) => void;
};

let activeAndroidCaptureCleanup: (() => void) | null = null;

export function getAndroidScreenCaptureBridge(): AndroidScreenCaptureBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as AndroidCaptureWindow).AndroidScreenCapture;
  if (!bridge || typeof bridge.startCapture !== 'function' || typeof bridge.stopCapture !== 'function') {
    return null;
  }
  try {
    if (typeof bridge.isSupported === 'function' && !bridge.isSupported()) {
      return null;
    }
  } catch {
    return null;
  }
  return bridge;
}

export function stopAndroidMediaProjection(): void {
  if (activeAndroidCaptureCleanup) {
    const fn = activeAndroidCaptureCleanup;
    activeAndroidCaptureCleanup = null;
    fn();
  }
  const bridge = getAndroidScreenCaptureBridge();
  if (bridge) {
    try {
      bridge.stopCapture();
    } catch {
      // Ignore bridge stop error
    }
  }
}

export function minimizeAndroidAppToBackground(): boolean {
  const bridge = getAndroidScreenCaptureBridge();
  if (!bridge || typeof bridge.moveToBackground !== 'function') {
    return false;
  }
  try {
    bridge.moveToBackground();
    return true;
  } catch {
    return false;
  }
}

export function acquireAndroidMediaProjectionStream(
  bridge: AndroidScreenCaptureBridge
): Promise<MediaStream> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new DOMException('Display capture unavailable', 'NotSupportedError'));
  }

  stopAndroidMediaProjection();

  const win = window as AndroidCaptureWindow;
  const canvas = document.createElement('canvas');
  canvas.width = 540;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function') {
    return Promise.reject(new DOMException('Canvas capture unavailable', 'NotSupportedError'));
  }

  ctx.fillStyle = '#0B1F4D';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  return new Promise<MediaStream>((resolve, reject) => {
    let settled = false;
    let closed = false;
    let decoding = false;
    let streamRef: MediaStream | null = null;
    const frameImg = new Image();

    const clearHandlers = () => {
      win.__onAndroidScreenCaptureEvent = undefined;
      win.__onAndroidScreenCaptureFrame = undefined;
    };

    const cleanupLocal = () => {
      if (closed) return;
      closed = true;
      clearHandlers();
      if (activeAndroidCaptureCleanup === cleanupLocal) {
        activeAndroidCaptureCleanup = null;
      }
    };

    activeAndroidCaptureCleanup = cleanupLocal;

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanupLocal();
        try {
          bridge.stopCapture();
        } catch {
          // Ignore stop error
        }
        reject(new DOMException('Screen share permission timed out', 'AbortError'));
      }
    }, 60000);

    frameImg.onload = () => {
      decoding = false;
      if (closed) return;
      const w = frameImg.naturalWidth || canvas.width;
      const h = frameImg.naturalHeight || canvas.height;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
    };

    frameImg.onerror = () => {
      decoding = false;
    };

    win.__onAndroidScreenCaptureFrame = (base64Jpeg: string, _width: number, _height: number) => {
      if (closed || decoding || !base64Jpeg) return;
      decoding = true;
      frameImg.src = `data:image/jpeg;base64,${base64Jpeg}`;
    };

    win.__onAndroidScreenCaptureEvent = (type: string, message?: string) => {
      if (type === 'started') {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        const stream = canvas.captureStream(10);
        streamRef = stream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          const origStop = videoTrack.stop.bind(videoTrack);
          videoTrack.stop = () => {
            cleanupLocal();
            try {
              bridge.stopCapture();
            } catch {
              // Ignore stop error
            }
            origStop();
          };
        }
        resolve(stream);
      } else if (type === 'denied') {
        window.clearTimeout(timeoutId);
        cleanupLocal();
        if (!settled) {
          settled = true;
          reject(new DOMException(message || 'Permission denied', 'NotAllowedError'));
        }
      } else if (type === 'error') {
        window.clearTimeout(timeoutId);
        cleanupLocal();
        if (!settled) {
          settled = true;
          reject(new DOMException(message || 'Screen capture error', 'NotReadableError'));
        } else if (streamRef) {
          const videoTrack = streamRef.getVideoTracks()[0];
          if (videoTrack && typeof videoTrack.onended === 'function') {
            videoTrack.onended(new Event('ended'));
          }
        }
      } else if (type === 'stopped') {
        window.clearTimeout(timeoutId);
        const hadSettled = settled;
        cleanupLocal();
        if (!hadSettled) {
          settled = true;
          reject(new DOMException('Screen capture stopped', 'AbortError'));
        } else if (streamRef) {
          const videoTrack = streamRef.getVideoTracks()[0];
          if (videoTrack && typeof videoTrack.onended === 'function') {
            videoTrack.onended(new Event('ended'));
          }
        }
      }
    };

    try {
      bridge.startCapture();
    } catch (err) {
      window.clearTimeout(timeoutId);
      cleanupLocal();
      if (!settled) {
        settled = true;
        reject(err instanceof Error ? err : new DOMException('Bridge start failed', 'NotReadableError'));
      }
    }
  });
}

export function canShareDisplayScreen(): boolean {
  if (getAndroidScreenCaptureBridge()) return true;
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices) &&
    typeof navigator.mediaDevices.getDisplayMedia === 'function'
  );
}

export function canShareCamera(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices) &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

function randomDigits(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    const d = i === 0 ? 1 + (bytes[i] % 9) : bytes[i] % 10;
    out += String(d);
  }
  return out;
}

export function generateDeskId(): string {
  return randomDigits(9);
}

export function generateDeskPin(): string {
  return randomDigits(6);
}

export function generateSessionToken(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function sanitizeDeskId(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 9);
}

export function formatDeskId(raw: string): string {
  const digits = sanitizeDeskId(raw);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

export function loadOrCreateMyDeskId(): string {
  if (typeof window === 'undefined') return generateDeskId();
  try {
    const existing = sanitizeDeskId(window.localStorage.getItem(HOST_ID_STORAGE_KEY) || '');
    if (existing.length === 9) return existing;
    const next = generateDeskId();
    window.localStorage.setItem(HOST_ID_STORAGE_KEY, next);
    return next;
  } catch {
    return generateDeskId();
  }
}

export function regenerateMyDeskId(): string {
  const next = generateDeskId();
  try {
    window.localStorage.setItem(HOST_ID_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadOrCreateHostToken(): string {
  if (typeof window === 'undefined') return generateSessionToken();
  try {
    const existing = window.sessionStorage.getItem(HOST_TOKEN_STORAGE_KEY) || '';
    if (/^[a-zA-Z0-9_-]{16,64}$/.test(existing)) return existing;
    const next = generateSessionToken();
    window.sessionStorage.setItem(HOST_TOKEN_STORAGE_KEY, next);
    return next;
  } catch {
    return generateSessionToken();
  }
}

export function getRecentDesks(): RecentDeskEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_DESKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentDeskEntry =>
          Boolean(item) &&
          typeof item.deskId === 'string' &&
          /^[0-9]{9}$/.test(item.deskId) &&
          typeof item.lastConnectedAt === 'number'
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function saveRecentDesk(deskId: string, label = ''): RecentDeskEntry[] {
  const cleanId = sanitizeDeskId(deskId);
  if (cleanId.length !== 9) return getRecentDesks();
  const prev = getRecentDesks().filter((d) => d.deskId !== cleanId);
  const next: RecentDeskEntry[] = [
    {
      deskId: cleanId,
      label: label.trim().slice(0, 40),
      lastConnectedAt: Date.now(),
    },
    ...prev,
  ].slice(0, 5);
  try {
    window.localStorage.setItem(RECENT_DESKS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function removeRecentDesk(deskId: string): RecentDeskEntry[] {
  const cleanId = sanitizeDeskId(deskId);
  const next = getRecentDesks().filter((d) => d.deskId !== cleanId);
  try {
    window.localStorage.setItem(RECENT_DESKS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getDeskSessionLogs(): DeskSessionLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SESSION_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is DeskSessionLogEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.partnerDeskId === 'string' &&
          (item.direction === 'incoming' || item.direction === 'outgoing') &&
          typeof item.startedAt === 'number'
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function appendDeskSessionLog(
  entry: Omit<DeskSessionLogEntry, 'id'>
): DeskSessionLogEntry[] {
  const cleanPartner = sanitizeDeskId(entry.partnerDeskId) || '000000000';
  const nextEntry: DeskSessionLogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    partnerDeskId: cleanPartner,
    direction: entry.direction,
    deviceType: entry.deviceType === 'mobile' ? 'mobile' : 'desktop',
    shareMode:
      entry.shareMode === 'camera' || entry.shareMode === 'screenshot'
        ? entry.shareMode
        : 'screen',
    startedAt: entry.startedAt,
    durationSec: Math.max(0, Math.round(entry.durationSec || 0)),
    outcome: entry.outcome,
  };
  const next = [nextEntry, ...getDeskSessionLogs()].slice(0, 20);
  try {
    window.localStorage.setItem(SESSION_LOGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function clearDeskSessionLogs(): DeskSessionLogEntry[] {
  try {
    window.localStorage.removeItem(SESSION_LOGS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function sanitizeTransferFileName(raw: string): string {
  const base = String(raw || 'file')
    .replace(/[/\\:*?"<>|\u0000-\u001f]+/g, '_')
    .trim()
    .slice(0, 120);
  return base || 'shared-file';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Pure-JS SHA-256 fallback only used if crypto.subtle is unavailable (e.g. insecure LAN HTTP)
function sha256HexFallback(input: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let i = 0;
  let j = 0;
  let result = '';
  const words: number[] = [];
  const ascii = unescape(encodeURIComponent(input));
  const asciiBitLength = ascii.length * 8;
  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;
  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate += 1) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      primeCounter += 1;
    }
  }
  let padded = ascii + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (i = 0; i < padded.length; i += 1) {
    j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;
  for (j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (i = 0; i < 64; i += 1) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (i = 0; i < 8; i += 1) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }
  for (i = 0; i < 8; i += 1) {
    for (j = 3; j + 1; j -= 1) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function computeDeskSessionKey(
  rawDeskId: string,
  rawPin: string
): Promise<string> {
  const deskId = sanitizeDeskId(rawDeskId);
  const pin = rawPin.trim().replace(/\s+/g, '');
  if (deskId.length !== 9) {
    throw new Error('সঠিক ৯ সংখ্যার আইডি দিন।');
  }
  if (pin.length < 4) {
    throw new Error('সঠিক পিন / পাসওয়ার্ড দিন (কমপক্ষে ৪ অক্ষর)।');
  }
  const payload = `unlocka2z-desk-v1:${deskId}:${pin}`;
  if (
    typeof crypto !== 'undefined' &&
    crypto.subtle &&
    typeof TextEncoder !== 'undefined'
  ) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `${deskId}_${hex}`;
  }
  return `${deskId}_${sha256HexFallback(payload)}`;
}

export async function waitForIceGathering(
  pc: RTCPeerConnection,
  timeoutMs = 2600
): Promise<void> {
  if (pc.iceGatheringState === 'complete') return;
  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      pc.removeEventListener('icegatheringstatechange', onStateChange);
      window.clearTimeout(timer);
      resolve();
    };
    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') {
        done();
      }
    };
    const timer = window.setTimeout(done, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onStateChange);
  });
}

export async function openHostDeskSession(params: {
  deskId: string;
  pin: string;
  hostToken: string;
  shareMode: DeskShareMode;
  hostDeviceType: DeskDeviceType;
  initialStatus?: 'standby' | 'waiting';
}): Promise<{ sessionKey: string; hostToken: string }> {
  const targetStatus = params.initialStatus || 'waiting';
  const sessionKey = await computeDeskSessionKey(params.deskId, params.pin);
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Partial<RemoteDeskSessionDoc>;
      if (existingData.hostToken === params.hostToken) {
        await updateDoc(ref, {
          status: targetStatus,
          shareMode: params.shareMode,
          viewerDeviceType: '',
          viewerToken: '',
          offerSdp: '',
          answerSdp: '',
          updatedAt: serverTimestamp(),
        });
        return { sessionKey, hostToken: params.hostToken };
      }
      // Collision with another session holding this exact deskId+pin: caller should regenerate PIN
      throw new Error('PIN_COLLISION');
    }

    await setDoc(ref, {
      deskId: sanitizeDeskId(params.deskId),
      status: targetStatus,
      shareMode: params.shareMode,
      hostDeviceType: params.hostDeviceType,
      viewerDeviceType: '',
      hostToken: params.hostToken,
      viewerToken: '',
      offerSdp: '',
      answerSdp: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { sessionKey, hostToken: params.hostToken };
  } catch (err) {
    if (err instanceof Error && err.message === 'PIN_COLLISION') {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `${DESK_COLLECTION}/${sessionKey}`);
  }
}

export async function hostAcceptIncomingCall(
  sessionKey: string,
  shareMode: DeskShareMode
): Promise<void> {
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    await updateDoc(ref, {
      status: 'waiting',
      shareMode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${DESK_COLLECTION}/${sessionKey}`);
  }
}

export async function resetHostSessionToStandby(
  sessionKey: string,
  shareMode: DeskShareMode = 'screen'
): Promise<void> {
  if (!sessionKey) return;
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    await updateDoc(ref, {
      status: 'standby',
      shareMode,
      viewerDeviceType: '',
      viewerToken: '',
      offerSdp: '',
      answerSdp: '',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best effort reset
  }
}

export async function viewerRingStandbyHost(params: {
  sessionKey: string;
  viewerToken: string;
  viewerDeviceType: DeskDeviceType;
}): Promise<void> {
  const ref = doc(db, DESK_COLLECTION, params.sessionKey);
  try {
    await updateDoc(ref, {
      status: 'ringing',
      viewerToken: params.viewerToken,
      viewerDeviceType: params.viewerDeviceType,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${DESK_COLLECTION}/${params.sessionKey}`);
  }
}

export async function viewerCancelRinging(sessionKey: string): Promise<void> {
  if (!sessionKey) return;
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    await updateDoc(ref, {
      status: 'standby',
      viewerDeviceType: '',
      viewerToken: '',
      offerSdp: '',
      answerSdp: '',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best effort cancel
  }
}

export async function hostSubmitAnswerSdp(
  sessionKey: string,
  answerSdp: string
): Promise<void> {
  if (!answerSdp || answerSdp.length > MAX_SDP_LENGTH) {
    throw new Error('SDP ডেটা সীমার বাইরে চলে গেছে। আবার চেষ্টা করুন।');
  }
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    await updateDoc(ref, {
      status: 'connected',
      answerSdp,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${DESK_COLLECTION}/${sessionKey}`);
  }
}

export async function resetHostSessionToWaiting(
  sessionKey: string,
  shareMode: DeskShareMode
): Promise<void> {
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    await updateDoc(ref, {
      status: 'waiting',
      shareMode,
      viewerDeviceType: '',
      viewerToken: '',
      offerSdp: '',
      answerSdp: '',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best effort reset
  }
}

export async function endDeskSession(sessionKey: string): Promise<void> {
  if (!sessionKey) return;
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    await updateDoc(ref, {
      status: 'ended',
      offerSdp: '',
      answerSdp: '',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best effort cleanup on stop/unload
  }
}

export async function fetchWaitingDeskSession(
  deskId: string,
  pin: string
): Promise<{ sessionKey: string; session: RemoteDeskSessionDoc }> {
  const sessionKey = await computeDeskSessionKey(deskId, pin);
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error(
        'ভুল আইডি অথবা পিন/পাসওয়ার্ড! পার্টনারকে Remote Desk পেজটি খোলা রাখতে বলুন।'
      );
    }
    const data = snap.data() as RemoteDeskSessionDoc;
    if (data.status === 'ended') {
      throw new Error(
        'এই সেশনটি ইতিমধ্যে শেষ হয়ে গেছে। পার্টনারকে পেজটি রিলোড বা আবার চালু করতে বলুন।'
      );
    }
    if (data.status !== 'standby' && data.status !== 'waiting') {
      throw new Error(
        'এই আইডিতে ইতিমধ্যে অন্য একটি কল বা ডিভাইস যুক্ত আছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
      );
    }
    return { sessionKey, session: data };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('ভুল আইডি') ||
        err.message.includes('সেশনটি') ||
        err.message.includes('অন্য একটি'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `${DESK_COLLECTION}/${sessionKey}`);
  }
}

export async function viewerSubmitOfferSdp(params: {
  sessionKey: string;
  viewerToken: string;
  viewerDeviceType: DeskDeviceType;
  offerSdp: string;
}): Promise<void> {
  if (!params.offerSdp || params.offerSdp.length > MAX_SDP_LENGTH) {
    throw new Error('কানেকশন সিগন্যাল সাইজ সীমার বাইরে চলে গেছে।');
  }
  const ref = doc(db, DESK_COLLECTION, params.sessionKey);
  try {
    await updateDoc(ref, {
      status: 'connecting',
      viewerToken: params.viewerToken,
      viewerDeviceType: params.viewerDeviceType,
      offerSdp: params.offerSdp,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${DESK_COLLECTION}/${params.sessionKey}`);
  }
}

export function subscribeDeskSession(
  sessionKey: string,
  onChange: (data: RemoteDeskSessionDoc | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, DESK_COLLECTION, sessionKey);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(snap.data() as RemoteDeskSessionDoc);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
