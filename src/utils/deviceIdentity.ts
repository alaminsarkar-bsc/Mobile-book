import type { DeviceType } from '../types/bookStore';

const DEVICE_ID_STORAGE_KEY = 'alamin_device_id_v1';

export interface CurrentDeviceInfo {
  deviceId: string;
  deviceType: DeviceType;
  deviceName: string;
}

function createRandomDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `DEV-${crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase()}`;
  }
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `DEV-${hex || Date.now().toString(36).toUpperCase()}`;
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY)?.trim();
    if (existing && existing.length >= 8 && existing.length <= 120) {
      return existing;
    }
    const created = createRandomDeviceId();
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return createRandomDeviceId();
  }
}

export function detectDeviceType(): DeviceType {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const hasCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const maxTouchPoints = navigator.maxTouchPoints ?? 0;

  // Treat Android phones/tablets, iPhones, iPads (including iPadOS Macintosh UA with touch), and mobile UAs as 'mobile'
  const isMobileUa =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(
      ua
    );
  const isIpadOsDesktopUa = /Macintosh/i.test(ua) && maxTouchPoints > 1;
  const isDesktopOs = /Windows NT|X11|Linux x86_64|Macintosh/i.test(ua);

  if (isMobileUa || isIpadOsDesktopUa) {
    return 'mobile';
  }
  if (!isDesktopOs && hasCoarsePointer) {
    return 'mobile';
  }
  return 'desktop';
}

export function detectDeviceName(deviceType: DeviceType): string {
  if (typeof navigator === 'undefined') {
    return deviceType === 'mobile' ? 'Mobile Device' : 'Laptop / Desktop PC';
  }

  const ua = navigator.userAgent || '';
  let osLabel = deviceType === 'mobile' ? 'Mobile' : 'PC';
  if (/iPhone/i.test(ua)) osLabel = 'iPhone';
  else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints ?? 0) > 1))
    osLabel = 'iPad';
  else if (/Android/i.test(ua)) osLabel = 'Android Mobile';
  else if (/Windows/i.test(ua)) osLabel = 'Windows PC/Laptop';
  else if (/Macintosh|Mac OS X/i.test(ua)) osLabel = 'MacBook / Mac';
  else if (/Linux/i.test(ua)) osLabel = 'Linux PC';

  let browserLabel = 'Browser';
  if (/Edg\//i.test(ua)) browserLabel = 'Edge';
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browserLabel = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browserLabel = 'Chrome';
  else if (/Firefox\//i.test(ua)) browserLabel = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browserLabel = 'Safari';

  const prefix = deviceType === 'mobile' ? 'Mobile' : 'Laptop/PC';
  return `${prefix} · ${osLabel} (${browserLabel})`.slice(0, 110);
}

export function getCurrentDeviceInfo(): CurrentDeviceInfo {
  const deviceId = getOrCreateDeviceId();
  const deviceType = detectDeviceType();
  const deviceName = detectDeviceName(deviceType);
  return { deviceId, deviceType, deviceName };
}
