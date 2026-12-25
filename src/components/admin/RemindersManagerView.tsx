import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Clock,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { saveSiteReminders } from '../../services/storeService';
import {
  DEFAULT_SITE_REMINDERS,
  REMINDER_LIMITS,
  type ReminderAudience,
  type ReminderSlot,
  type ReminderTargetView,
  type SiteRemindersConfig,
} from '../../types/bookStore';
import {
  fireNativeNotification,
  getNotificationPermissionSafe,
  renderReminderTemplate,
  requestNotificationPermissionSafe,
} from '../../utils/reminderEngine';

interface RemindersManagerViewProps {
  config?: Omit<SiteRemindersConfig, 'updatedAt'>;
  onSaved?: (next: Omit<SiteRemindersConfig, 'updatedAt'>) => void;
  onError: (msg: string) => void;
}

const AUDIENCE_LABELS: Record<ReminderAudience, string> = {
  all: 'সবার জন্য (All Users)',
  buyers: 'শুধু বই কেনা স্টুডেন্ট (Buyers)',
  visitors: 'শুধু ভিজিটর (Visitors)',
};

const TARGET_LABELS: Record<ReminderTargetView, string> = {
  reader: 'কেনা বই রিডার (PDF Reader)',
  storefront: 'হোমপেজ / স্টোর',
  courses: 'ভিডিও কোর্স',
  account: 'ড্যাশবোর্ড / অর্ডার',
  shop: 'সফটওয়্যার ও টুলস শপ',
  training: 'লাইভ ট্রেনিং',
};

export const RemindersManagerView: React.FC<RemindersManagerViewProps> = ({
  config,
  onSaved,
  onError,
}) => {
  const [enabled, setEnabled] = useState(config?.enabled ?? DEFAULT_SITE_REMINDERS.enabled);
  const [catchUpInput, setCatchUpInput] = useState(
    String(config?.catchUpMinutes ?? DEFAULT_SITE_REMINDERS.catchUpMinutes)
  );
  const [slots, setSlots] = useState<ReminderSlot[]>(
    () =>
      (config?.slots?.length ? config.slots : DEFAULT_SITE_REMINDERS.slots).map((s) => ({
        ...s,
      }))
  );
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [testMsg, setTestMsg] = useState('');

  useEffect(() => {
    if (!config) return;
    setEnabled(config.enabled);
    setCatchUpInput(String(config.catchUpMinutes));
    setSlots(config.slots.map((s) => ({ ...s })));
  }, [config]);

  const updateSlot = (idx: number, patch: Partial<ReminderSlot>) => {
    setSavedMsg('');
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addSlot = () => {
    if (slots.length >= REMINDER_LIMITS.maxSlots) return;
    setSavedMsg('');
    setSlots((prev) => [
      ...prev,
      {
        id: `slot-${Date.now().toString(36)}`,
        enabled: true,
        time: '12:00',
        audience: 'all',
        targetView: 'reader',
        title: 'একটু সময় বের করে শিখে নিন, {name}!',
        body: 'আপনার {book} খুলে আজকের মতো ৫ মিনিট রিভিশন দিয়ে নিন।',
      },
    ]);
  };

  const removeSlot = (idx: number) => {
    setSavedMsg('');
    setSlots((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetDefaults = () => {
    setSavedMsg('');
    setCatchUpInput(String(DEFAULT_SITE_REMINDERS.catchUpMinutes));
    setSlots(DEFAULT_SITE_REMINDERS.slots.map((s) => ({ ...s })));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSavedMsg('');
    setSaving(true);
    try {
      const parsedCatchUp = catchUpInput.trim() === '' ? 0 : Number(catchUpInput);
      const saved = await saveSiteReminders({
        enabled,
        catchUpMinutes: Number.isFinite(parsedCatchUp) ? parsedCatchUp : 0,
        slots,
      });
      onSaved?.(saved);
      setCatchUpInput(String(saved.catchUpMinutes));
      setSlots(saved.slots.map((s) => ({ ...s })));
      setSavedMsg('ডেইলি রিমাইন্ডার অটোমেশন সেভ করা হয়েছে!');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to save reminders.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTestMsg('');
    const sampleSlot = slots.find((s) => s.enabled) ?? slots[0] ?? DEFAULT_SITE_REMINDERS.slots[0];
    let perm = getNotificationPermissionSafe();
    if (perm === 'default') {
      perm = await requestNotificationPermissionSafe();
    }
    const title = renderReminderTemplate(sampleSlot.title, 'আলামিন', 'হার্ডওয়্যার রিপেয়ার বই');
    const body = renderReminderTemplate(sampleSlot.body, 'আলামিন', 'হার্ডওয়্যার রিপেয়ার বই');

    if (perm === 'granted') {
      const ok = await fireNativeNotification({
        title,
        body,
        tag: 'alamin-reminder-test',
        url: './',
      });
      setTestMsg(
        ok
          ? 'টেস্ট ব্রাউজার/ফোন নোটিফিকেশন পাঠানো হয়েছে।'
          : 'নোটিফিকেশন পাঠানো যায়নি — ব্রাউজার সেটিংস চেক করুন।'
      );
    } else if (perm === 'unsupported') {
      setTestMsg('এই ব্রাউজারটি নেটিভ নোটিফিকেশন সাপোর্ট করে না, তবে অ্যাপের ভেতরে টোস্ট রিমাইন্ডার দেখাবে।');
    } else {
      setTestMsg('নোটিফিকেশন পারমিশন ব্লক করা আছে — ব্রাউজার সেটিংস থেকে Allow করুন।');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#0B1F4D] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 space-y-1 leading-relaxed">
          <p className="font-bold text-[#0B1F4D]">
            Duolingo-স্টাইল অটোমেটেড ডেইলি রিমাইন্ডার (Client-Side + PWA)
          </p>
          <p>
            ইউজাররা নোটিফিকেশন Allow করলে, অ্যাপ/ট্যাব খোলা থাকা অবস্থায় বা নির্ধারিত সময়ের পর ক্যাচ-আপ উইন্ডোর মধ্যে অ্যাপ খুললে এই রিমাইন্ডারগুলো দিনে একবার করে অটো পাঠানো হবে (ফোনের নোটিফিকেশন + অ্যাপের ভেতর কার্ড টোস্ট)।
          </p>
          <p className="text-slate-600">
            নোট: অ্যাপ পুরোপুরি বন্ধ থাকা অবস্থায় ২৪/৭ ব্যাকগ্রাউন্ড পুশ পাঠাতে আলাদা ব্যাকএন্ড Web Push/FCM সার্ভার প্রয়োজন হয়।
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => {
                setSavedMsg('');
                setEnabled(e.target.checked);
              }}
              className="w-4 h-4 accent-[#0B1F4D]"
            />
            <span className="text-sm font-bold text-slate-900">
              অটোমেটেড ডেইলি রিমাইন্ডার চালু করুন
            </span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSendTest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>টেস্ট নোটিফিকেশন</span>
            </button>
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ডিফল্ট ৩টি লোড</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              মিসড রিমাইন্ডার ক্যাচ-আপ সময় (মিনিট, 0 - {REMINDER_LIMITS.catchUpMax})
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={catchUpInput}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
                setSavedMsg('');
                setCatchUpInput(digits);
              }}
              placeholder="240"
              className="w-full max-w-[180px] px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              নির্ধারিত সময়ের পর কত মিনিটের মধ্যে ইউজার অ্যাপ খুললে রিমাইন্ডারটি পাবে (যেমন ২৪০ = ৪ ঘণ্টা)।
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900">ব্যবহারযোগ্য শর্টকোড:</p>
            <p>
              <span className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-semibold text-[#0B1F4D]">
                {'{name}'}
              </span>{' '}
              — ইউজারের নাম (লগইন না থাকলে “বন্ধু”)
            </p>
            <p>
              <span className="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-semibold text-emerald-800">
                {'{book}'}
              </span>{' '}
              — ইউজারের কেনা বইয়ের নাম
            </p>
          </div>
        </div>

        {testMsg && (
          <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
            {testMsg}
          </p>
        )}
      </div>

      {/* Daily Time Slots */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#0B1F4D]" />
            <span>দৈনিক রিমাইন্ডার সময়সূচি ({slots.length}/{REMINDER_LIMITS.maxSlots})</span>
          </h3>
          {slots.length < REMINDER_LIMITS.maxSlots && (
            <button
              type="button"
              onClick={addSlot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন টাইম যোগ করুন</span>
            </button>
          )}
        </div>

        {slots.map((slot, idx) => (
          <div
            key={slot.id}
            className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slot.enabled}
                    onChange={(e) => updateSlot(idx, { enabled: e.target.checked })}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>স্লট #{idx + 1} চালু</span>
                </label>

                <input
                  type="time"
                  value={slot.time}
                  onChange={(e) => updateSlot(idx, { time: e.target.value })}
                  className="px-2.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-md tabular-nums bg-slate-50"
                />

                <select
                  value={slot.audience}
                  onChange={(e) =>
                    updateSlot(idx, { audience: e.target.value as ReminderAudience })
                  }
                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
                >
                  {(Object.keys(AUDIENCE_LABELS) as ReminderAudience[]).map((k) => (
                    <option key={k} value={k}>
                      {AUDIENCE_LABELS[k]}
                    </option>
                  ))}
                </select>

                <select
                  value={slot.targetView}
                  onChange={(e) =>
                    updateSlot(idx, { targetView: e.target.value as ReminderTargetView })
                  }
                  className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
                >
                  {(Object.keys(TARGET_LABELS) as ReminderTargetView[]).map((k) => (
                    <option key={k} value={k}>
                      {TARGET_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => removeSlot(idx)}
                aria-label="Remove slot"
                className="p-2 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  নোটিফিকেশন শিরোনাম *
                </label>
                <input
                  type="text"
                  required
                  maxLength={REMINDER_LIMITS.title}
                  value={slot.title}
                  onChange={(e) => updateSlot(idx, { title: e.target.value })}
                  placeholder="যেমন: {name}, আপনার {book} পড়ার সময় হয়েছে!"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  নোটিফিকেশন বার্তা *
                </label>
                <input
                  type="text"
                  required
                  maxLength={REMINDER_LIMITS.body}
                  value={slot.body}
                  onChange={(e) => updateSlot(idx, { body: e.target.value })}
                  placeholder="সংক্ষিপ্ত অনুপ্রেরণামূলক বার্তা লিখুন..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
          {savedMsg && (
            <>
              <BellRing className="w-4 h-4" />
              <span>{savedMsg}</span>
            </>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-lg shadow-sm cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>অটোমেশন সেভ করুন</span>
        </button>
      </div>
    </form>
  );
};
