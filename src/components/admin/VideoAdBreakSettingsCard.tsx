import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Megaphone,
  PlayCircle,
  Save,
} from 'lucide-react';
import { parseEmbedVideoUrl, saveStoreSettings } from '../../services/storeService';
import { SCHEMA_LIMITS, type StoreSettings } from '../../types/bookStore';

interface VideoAdBreakSettingsCardProps {
  settings: StoreSettings;
  onSettingsSaved: (next: StoreSettings) => void;
}

export const VideoAdBreakSettingsCard: React.FC<VideoAdBreakSettingsCardProps> = ({
  settings,
  onSettingsSaved,
}) => {
  const [enabled, setEnabled] = useState(Boolean(settings.videoAdEnabled ?? false));
  const [freeOnly, setFreeOnly] = useState(
    settings.videoAdFreeOnly === undefined ? true : Boolean(settings.videoAdFreeOnly)
  );
  const [adUrl, setAdUrl] = useState(settings.videoAdUrl ?? '');
  const [adTitle, setAdTitle] = useState(settings.videoAdTitle ?? 'Sponsored Video');
  const [skipSeconds, setSkipSeconds] = useState(
    String(settings.videoAdSkipSeconds ?? 5)
  );
  const [ctaLabel, setCtaLabel] = useState(
    settings.videoAdCtaLabel ?? 'বিস্তারিত দেখুন'
  );
  const [ctaUrl, setCtaUrl] = useState(settings.videoAdCtaUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setEnabled(Boolean(settings.videoAdEnabled ?? false));
    setFreeOnly(
      settings.videoAdFreeOnly === undefined ? true : Boolean(settings.videoAdFreeOnly)
    );
    setAdUrl(settings.videoAdUrl ?? '');
    setAdTitle(settings.videoAdTitle ?? 'Sponsored Video');
    setSkipSeconds(String(settings.videoAdSkipSeconds ?? 5));
    setCtaLabel(settings.videoAdCtaLabel ?? 'বিস্তারিত দেখুন');
    setCtaUrl(settings.videoAdCtaUrl ?? '');
  }, [settings]);

  const parsedPreview = adUrl.trim() ? parseEmbedVideoUrl(adUrl.trim()) : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedMsg('');

    const trimmedUrl = adUrl.trim();
    const trimmedCtaUrl = ctaUrl.trim();
    const parsedSkip = skipSeconds.trim() === '' ? 0 : Number(skipSeconds);

    if (enabled && !trimmedUrl) {
      setErrorMsg('অ্যাড চালু করতে একটি বৈধ HTTPS ভিডিও লিংক (MP4 / YouTube / Google Drive) দিন।');
      return;
    }
    if (trimmedUrl && !trimmedUrl.startsWith('https://')) {
      setErrorMsg('ভিডিও অ্যাড লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।');
      return;
    }
    if (trimmedUrl && parseEmbedVideoUrl(trimmedUrl).type === 'invalid') {
      setErrorMsg('সঠিক MP4, YouTube বা Google Drive ভিডিও লিংক দিন।');
      return;
    }
    if (trimmedCtaUrl && !trimmedCtaUrl.startsWith('https://')) {
      setErrorMsg('বাটন লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।');
      return;
    }
    if (
      !Number.isFinite(parsedSkip) ||
      parsedSkip < SCHEMA_LIMITS.videoAdSkipSeconds.min ||
      parsedSkip > SCHEMA_LIMITS.videoAdSkipSeconds.max
    ) {
      setErrorMsg('Skip সময় ০ থেকে ৬০ সেকেন্ডের মধ্যে হতে হবে।');
      return;
    }

    setSaving(true);
    try {
      const payload: Omit<StoreSettings, 'updatedAt'> = {
        bookTitle: settings.bookTitle,
        bookSubtitle: settings.bookSubtitle,
        priceBdt: settings.priceBdt,
        regularPriceBdt: settings.regularPriceBdt,
        bkashNumber: settings.bkashNumber,
        bkashMode: settings.bkashMode ?? 'send_money',
        nagadNumber: settings.nagadNumber,
        nagadMode: settings.nagadMode ?? 'send_money',
        rocketNumber: settings.rocketNumber,
        rocketMode: settings.rocketMode ?? 'send_money',
        bankDetails: settings.bankDetails,
        whatsappNumber: settings.whatsappNumber,
        paymentInstructions: settings.paymentInstructions,
        isAvailable: settings.isAvailable,
        isFree: Boolean(settings.isFree ?? false),
        coverImageUrl: settings.coverImageUrl ?? '',
        comboFreeBookEnabled: Boolean(settings.comboFreeBookEnabled ?? false),
        announcementEnabled: Boolean(settings.announcementEnabled ?? false),
        announcementText: settings.announcementText ?? '',
        announcementTone: settings.announcementTone ?? 'info',
        apkDownloadUrl: settings.apkDownloadUrl ?? '',
        exeDownloadUrl: settings.exeDownloadUrl ?? '',
        referralBonusBdt: settings.referralBonusBdt ?? 50,
        videoAdEnabled: enabled,
        videoAdFreeOnly: freeOnly,
        videoAdUrl: trimmedUrl,
        videoAdTitle: adTitle.trim() || 'Sponsored Video',
        videoAdSkipSeconds: Math.round(parsedSkip),
        videoAdCtaUrl: trimmedCtaUrl,
        videoAdCtaLabel: ctaLabel.trim() || 'বিস্তারিত দেখুন',
      };
      const saved = await saveStoreSettings(payload, 'main');
      onSettingsSaved(saved);
      setSavedMsg(
        enabled
          ? 'ভিডিও অ্যাড ব্রেক সেভ ও চালু হয়েছে!'
          : 'ভিডিও অ্যাড ব্রেক সেভ করা হয়েছে (বর্তমানে বন্ধ)।'
      );
      window.setTimeout(() => setSavedMsg(''), 4000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ভিডিও অ্যাড সেটিংস সেভ করা যায়নি।'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0B1F4D] text-white flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              ভিডিও অ্যাড ব্রেক (১ম ভিডিও → ভিডিও অ্যাড → ২য় ভিডিও)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              একটা লেসন দেখা শেষ করে পরের ভিডিও চালু করলে আপনার নিজস্ব অ্যাড ভিডিও আগে চলবে, তারপর ২য় ভিডিও লোড হবে।
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded ${
            enabled && adUrl.trim()
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-slate-200 text-slate-700'
          }`}
        >
          {enabled && adUrl.trim() ? 'ACTIVE' : 'OFF'}
        </span>
      </div>

      <form onSubmit={handleSave} className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between gap-3 p-3 rounded-md border border-slate-200 bg-slate-50 cursor-pointer">
            <div>
              <span className="block text-xs font-bold text-slate-900">
                ভিডিও অ্যাড ব্রেক চালু রাখুন
              </span>
              <span className="block text-[11px] text-slate-500">
                পরের ভিডিও প্লে করার আগে অ্যাড দেখাবে
              </span>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#0B1F4D] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3 rounded-md border border-slate-200 bg-slate-50 cursor-pointer">
            <div>
              <span className="block text-xs font-bold text-slate-900">
                শুধুমাত্র ফ্রি ভিডিও কোর্সে দেখান
              </span>
              <span className="block text-[11px] text-slate-500">
                পেইড কোর্সে অ্যাড দেখাবে না (বন্ধ করলে সব কোর্সে)
              </span>
            </div>
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="w-4 h-4 accent-[#0B1F4D] cursor-pointer"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              অ্যাড ভিডিও লিংক (Direct MP4 হলে অটো শেষ হয়ে ২য় ভিডিও চালু হবে)
            </label>
            <input
              type="url"
              value={adUrl}
              onChange={(e) => setAdUrl(e.target.value)}
              maxLength={SCHEMA_LIMITS.videoAdUrl.max}
              placeholder="https://example.com/my-sponsor-ad.mp4 বা YouTube লিংক"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {parsedPreview && (
              <p className="mt-1 text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
                <PlayCircle className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span>
                  Detected: <strong>{parsedPreview.providerLabel}</strong>
                  {parsedPreview.type === 'video'
                    ? ' (অ্যাড শেষ হলে অটো ২য় ভিডিও চলবে)'
                    : parsedPreview.type === 'iframe'
                    ? ' (Skip সময় শেষে ২য় ভিডিও প্লে করা যাবে)'
                    : ' — বৈধ HTTPS লিংক দিন'}
                </span>
              </p>
            )}
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              অ্যাড টাইটেল / স্পনসর নাম
            </label>
            <input
              type="text"
              value={adTitle}
              onChange={(e) => setAdTitle(e.target.value)}
              maxLength={SCHEMA_LIMITS.videoAdTitle.max}
              placeholder="Sponsored Video"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Skip সময় (সেকেন্ড)
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={skipSeconds}
              onChange={(e) =>
                setSkipSeconds(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-xs sm:text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              অ্যাকশন বাটনের লেখা (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              maxLength={SCHEMA_LIMITS.videoAdCtaLabel.max}
              placeholder="বিস্তারিত দেখুন"
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              অ্যাকশন বাটন লিংক (ঐচ্ছিক — WhatsApp / Shop / Offer)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                maxLength={SCHEMA_LIMITS.videoAdCtaUrl.max}
                placeholder="https://unlocka2z.pages.dev/..."
                className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              {ctaUrl.trim().startsWith('https://') && (
                <a
                  href={ctaUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open CTA URL"
                  className="p-2 border border-slate-300 rounded-md text-slate-600 hover:bg-slate-100 shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
            {errorMsg}
          </p>
        )}
        {savedMsg && (
          <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedMsg}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="text-[11px] text-slate-500">
            টিপস: সরাসরি <strong>.mp4</strong> ভিডিও লিংক (যেমন Cloudflare R2 / নিজের সার্ভার) দিলে অ্যাড শেষ হওয়ামাত্র অটো ২য় ভিডিও চালু হবে।
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>সেভ করুন</span>
          </button>
        </div>
      </form>
    </div>
  );
};
