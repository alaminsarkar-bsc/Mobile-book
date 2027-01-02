const STORAGE_KEY = 'unlocka2z_read_new_chapters_v1';
const EVENT_NAME = 'unlocka2z:read-chapters-changed';

export const BUILT_IN_SMD_CHAPTER_KEY = 'builtin-hw-ch-02-1-smd';
export const BUILT_IN_SHORT_HUNTING_CHAPTER_KEY = 'builtin-hw-ch-19-short-hunting';
export const BUILT_IN_CH20_KEY = 'builtin-hw-ch-20-typec-pd-bms';
export const BUILT_IN_CH21_KEY = 'builtin-hw-ch-21-amoled-fpc';
export const BUILT_IN_CH22_KEY = 'builtin-hw-ch-22-underfill-pop-swap';
export const BUILT_IN_CH23_KEY = 'builtin-hw-ch-23-wireless-nfc-subboard';
export const BUILT_IN_CH24_KEY = 'builtin-hw-ch-24-sop-qc-pricing';

export const BUILT_IN_HARDWARE_UPDATE_KEYS = [
  BUILT_IN_SMD_CHAPTER_KEY,
  BUILT_IN_SHORT_HUNTING_CHAPTER_KEY,
  BUILT_IN_CH20_KEY,
  BUILT_IN_CH21_KEY,
  BUILT_IN_CH22_KEY,
  BUILT_IN_CH23_KEY,
  BUILT_IN_CH24_KEY,
] as const;

export const BUILT_IN_SW_CH13_KEY = 'builtin-sw-ch-13-drivers-usbdk-ports';
export const BUILT_IN_SW_CH14_KEY = 'builtin-sw-ch-14-ab-slot-root-integrity';
export const BUILT_IN_SW_CH15_KEY = 'builtin-sw-ch-15-isp-jtag-emmc-ufs';
export const BUILT_IN_SW_CH16_KEY = 'builtin-sw-ch-16-carrier-lock-ios-ramdisk';
export const BUILT_IN_SW_CH17_KEY = 'builtin-sw-ch-17-remote-auth-tools';
export const BUILT_IN_SW_CH18_KEY = 'builtin-sw-ch-18-fbe-debloat-logcat';
export const BUILT_IN_SW_CH19_KEY = 'builtin-sw-ch-19-sop-legal-pricing';
export const BUILT_IN_SW_CH20_KEY = 'builtin-sw-ch-20-csc-firmware-hyperos-frp';

export const BUILT_IN_SOFTWARE_UPDATE_KEYS = [
  BUILT_IN_SW_CH13_KEY,
  BUILT_IN_SW_CH14_KEY,
  BUILT_IN_SW_CH15_KEY,
  BUILT_IN_SW_CH16_KEY,
  BUILT_IN_SW_CH17_KEY,
  BUILT_IN_SW_CH18_KEY,
  BUILT_IN_SW_CH19_KEY,
  BUILT_IN_SW_CH20_KEY,
] as const;

export function getReadChapterIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set();
  }
}

export function markChapterAsRead(chapterKey: string): Set<string> {
  const next = getReadChapterIds();
  if (!chapterKey || next.has(chapterKey)) return next;
  next.add(chapterKey);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  }
  return next;
}

export function subscribeReadChapters(onChange: (next: Set<string>) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onChange(getReadChapterIds());
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener('storage', handler);
  };
}
