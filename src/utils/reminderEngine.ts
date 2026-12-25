import {
  BOOK_ITEM_ID,
  IPHONE_BOOK_ITEM_ID,
  SOFTWARE_BOOK_ITEM_ID,
  type BookId,
  type OrderRecord,
  type ReminderSlot,
  type StoreSettings,
} from '../types/bookStore';

export const USER_REMINDERS_PREF_KEY = 'alamin_user_reminders_enabled';
const SENT_KEY_PREFIX = 'alamin_reminder_sent_';

export interface ResolvedPurchasedBook {
  bookId: BookId;
  title: string;
  tokenCode: string;
}

export function getUserRemindersEnabled(): boolean {
  try {
    const val = localStorage.getItem(USER_REMINDERS_PREF_KEY);
    return val !== '0';
  } catch {
    return true;
  }
}

export function setUserRemindersEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(USER_REMINDERS_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

export function getNotificationPermissionSafe(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermissionSafe(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function resolvePurchasedBook(
  orders: OrderRecord[],
  settings: StoreSettings,
  softwareSettings: StoreSettings,
  iphoneSettings: StoreSettings
): ResolvedPurchasedBook | null {
  const approvedBookOrder = orders.find(
    (o) =>
      o.orderCategory === 'book' &&
      (o.status === 'approved' || o.status === 'completed')
  );
  if (!approvedBookOrder) return null;

  let bookId: BookId = BOOK_ITEM_ID;
  let fallbackTitle = settings.bookTitle || 'হার্ডওয়্যার রিপেয়ার বই';
  if (approvedBookOrder.itemId === SOFTWARE_BOOK_ITEM_ID) {
    bookId = SOFTWARE_BOOK_ITEM_ID;
    fallbackTitle = softwareSettings.bookTitle || 'সফটওয়্যার রিপেয়ার বই';
  } else if (approvedBookOrder.itemId === IPHONE_BOOK_ITEM_ID) {
    bookId = IPHONE_BOOK_ITEM_ID;
    fallbackTitle = iphoneSettings.bookTitle || 'iPhone রিপেয়ার বই';
  }

  return {
    bookId,
    title: approvedBookOrder.itemTitle || fallbackTitle,
    tokenCode: approvedBookOrder.accessTokenCode || '',
  };
}

export function renderReminderTemplate(
  template: string,
  userName: string,
  bookTitle: string
): string {
  const safeName = userName.trim() || 'বন্ধু';
  const safeBook = bookTitle.trim() || 'মোবাইল রিপেয়ার গাইড';
  return template
    .replace(/\{name\}/gi, safeName)
    .replace(/\{book\}/gi, safeBook);
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseSlotMinutes(hhmm: string): number | null {
  const match = /^([01][0-9]|2[0-3]):([0-5][0-9])$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getReminderSentKey(dateKey: string, slotId: string): string {
  return `${SENT_KEY_PREFIX}${dateKey}_${slotId}`;
}

export function hasReminderFiredToday(dateKey: string, slotId: string): boolean {
  try {
    return localStorage.getItem(getReminderSentKey(dateKey, slotId)) === '1';
  } catch {
    return false;
  }
}

export function markReminderFiredToday(dateKey: string, slotId: string): void {
  try {
    localStorage.setItem(getReminderSentKey(dateKey, slotId), '1');
    // Prune keys older than 7 days to keep localStorage tidy
    const cutoff = `${SENT_KEY_PREFIX}${dateKey.slice(0, 7)}`;
    const stale: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(SENT_KEY_PREFIX) && k < cutoff) {
        stale.push(k);
      }
    }
    stale.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage quota errors
  }
}

export function findDueReminderSlot(params: {
  slots: ReminderSlot[];
  catchUpMinutes: number;
  hasPurchasedBook: boolean;
  now?: Date;
}): ReminderSlot | null {
  const now = params.now ?? new Date();
  const dateKey = getLocalDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const windowMin = Math.max(0, params.catchUpMinutes);

  // Pick the most recent due slot within the catch-up window that hasn't fired today
  const candidates = params.slots
    .filter((slot) => {
      if (!slot.enabled) return false;
      if (slot.audience === 'buyers' && !params.hasPurchasedBook) return false;
      if (slot.audience === 'visitors' && params.hasPurchasedBook) return false;
      if (hasReminderFiredToday(dateKey, slot.id)) return false;
      const slotMin = parseSlotMinutes(slot.time);
      if (slotMin === null) return false;
      const diff = nowMinutes - slotMin;
      return diff >= 0 && diff <= Math.max(2, windowMin);
    })
    .sort((a, b) => (parseSlotMinutes(b.time) ?? 0) - (parseSlotMinutes(a.time) ?? 0));

  return candidates[0] ?? null;
}

export async function fireNativeNotification(params: {
  title: string;
  body: string;
  tag: string;
  url?: string;
  onClick?: () => void;
}): Promise<boolean> {
  if (getNotificationPermissionSafe() !== 'granted') return false;
  const targetUrl = params.url || './';
  const options: NotificationOptions = {
    body: params.body,
    icon: './pwa-192x192.png',
    badge: './pwa-192x192.png',
    tag: params.tag,
    data: { url: targetUrl },
  };
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(params.title, options);
        return true;
      }
    }
    const notif = new Notification(params.title, options);
    notif.onclick = () => {
      window.focus();
      params.onClick?.();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}
