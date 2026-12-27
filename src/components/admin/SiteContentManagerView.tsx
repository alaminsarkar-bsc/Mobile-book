import React, { useState } from 'react';
import {
  BookOpen,
  Download,
  Eye,
  GraduationCap,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  compressImageFileToDataUrl,
  saveSiteInspiration,
} from '../../services/storeService';
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SITE_INSPIRATION,
  INSPIRATION_LIMITS,
  SCHEMA_LIMITS,
  SITE_CONTENT_LIMITS,
  type InspirationItem,
  type SiteContent,
  type SiteInspirationConfig,
  type StoreSettings,
} from '../../types/bookStore';
import { InspirationModal } from '../InspirationModal';
import { AdminSubjectHeader } from './AdminShared';

type CmsSection = 'brand' | 'hero_shop' | 'founder' | 'training_footer' | 'inspiration';

interface SiteContentManagerViewProps {
  siteContentForm: Omit<SiteContent, 'updatedAt'>;
  onChangeSiteContentForm: (next: Omit<SiteContent, 'updatedAt'>) => void;
  formSettings: Omit<StoreSettings, 'updatedAt'>;
  onChangeFormSettings: (next: Omit<StoreSettings, 'updatedAt'>) => void;
  savingSiteContent: boolean;
  siteContentSavedMsg: string;
  onSaveSiteContent: (e: React.FormEvent) => void;
  onResetDefaults: () => void;
  onError: (msg: string) => void;
  onOpenBooksSettings: () => void;
  inspirationConfig?: Omit<SiteInspirationConfig, 'updatedAt'>;
  onInspirationSaved?: (next: Omit<SiteInspirationConfig, 'updatedAt'>) => void;
}

export const SiteContentManagerView: React.FC<SiteContentManagerViewProps> = ({
  siteContentForm,
  onChangeSiteContentForm,
  formSettings,
  onChangeFormSettings,
  savingSiteContent,
  siteContentSavedMsg,
  onSaveSiteContent,
  onResetDefaults,
  onError,
  onOpenBooksSettings,
  inspirationConfig,
  onInspirationSaved,
}) => {
  const [section, setSection] = useState<CmsSection>('brand');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [inspForm, setInspForm] = useState<Omit<SiteInspirationConfig, 'updatedAt'>>(
    () =>
      inspirationConfig
        ? { ...inspirationConfig, items: inspirationConfig.items.map((it) => ({ ...it })) }
        : { ...DEFAULT_SITE_INSPIRATION, items: DEFAULT_SITE_INSPIRATION.items.map((it) => ({ ...it })) }
  );
  const [savingInsp, setSavingInsp] = useState(false);
  const [inspSavedMsg, setInspSavedMsg] = useState('');
  const [previewInspOpen, setPreviewInspOpen] = useState(false);

  React.useEffect(() => {
    if (inspirationConfig) {
      setInspForm({
        ...inspirationConfig,
        items: inspirationConfig.items.map((it) => ({ ...it })),
      });
    }
  }, [inspirationConfig]);

  const handleSaveInspiration = async (bumpRevision = false) => {
    onError('');
    setInspSavedMsg('');
    setSavingInsp(true);
    try {
      const payload: Omit<SiteInspirationConfig, 'updatedAt'> = {
        ...inspForm,
        revision: bumpRevision
          ? Math.min(100000, (inspForm.revision || 1) + 1)
          : inspForm.revision || 1,
      };
      const saved = await saveSiteInspiration(payload);
      setInspForm(saved);
      onInspirationSaved?.(saved);
      setInspSavedMsg(
        bumpRevision
          ? 'সেভ হয়েছে এবং সব ভিজিটর ও ইউজারের জন্য পুনরায় দেখানো চালু হয়েছে!'
          : saved.enabled
          ? 'হাদিস ও অনুপ্রেরণা মডেল সেভ ও চালু (ON) হয়েছে!'
          : 'হাদিস মডেল সেভ করা হয়েছে (বর্তমানে বন্ধ / OFF)।'
      );
      window.setTimeout(() => setInspSavedMsg(''), 4500);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'হাদিস মডেল সেভ করা যায়নি।'
      );
    } finally {
      setSavingInsp(false);
    }
  };

  const handleUpdateInspItem = (
    idx: number,
    patch: Partial<InspirationItem>
  ) => {
    setInspForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const handleAddInspItem = () => {
    if (inspForm.items.length >= INSPIRATION_LIMITS.maxItems) return;
    setInspForm((prev) => ({
      ...prev,
      items: [...prev.items, { title: '', text: '', source: '' }],
    }));
  };

  const handleRemoveInspItem = (idx: number) => {
    setInspForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handleImageFileChange = async (
    field:
      | 'founderPortraitUrl'
      | 'labBannerUrl'
      | 'shopSoftwareImageUrl'
      | 'shopHardwareImageUrl'
      | 'trainingBannerUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onError('');
    setUploadingField(field);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      onChangeSiteContentForm({
        ...siteContentForm,
        [field]: dataUrl,
      });
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Could not process image. Please select a smaller JPEG/PNG/WebP image.'
      );
    } finally {
      setUploadingField(null);
    }
  };

  const renderImagePicker = (
    field:
      | 'founderPortraitUrl'
      | 'labBannerUrl'
      | 'shopSoftwareImageUrl'
      | 'shopHardwareImageUrl'
      | 'trainingBannerUrl',
    label: string,
    hint: string
  ) => {
    const val = siteContentForm[field];
    const isBusy = uploadingField === field;
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-slate-900">{label}</p>
            <p className="text-[11px] text-slate-500">{hint}</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded cursor-pointer">
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5" />
              )}
              <span>{isBusy ? 'Compressing...' : 'Upload Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleImageFileChange(field, e)}
                disabled={isBusy}
                className="sr-only"
              />
            </label>
            {val && (
              <button
                type="button"
                onClick={() =>
                  onChangeSiteContentForm({
                    ...siteContentForm,
                    [field]: '',
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded cursor-pointer"
                title="Use default built-in image"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
            )}
          </div>
        </div>

        <input
          type="text"
          maxLength={SITE_CONTENT_LIMITS.imageUrl}
          value={val}
          onChange={(e) =>
            onChangeSiteContentForm({
              ...siteContentForm,
              [field]: e.target.value,
            })
          }
          placeholder="Or paste https:// image URL (leave empty for built-in Academy image)"
          className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
        />

        {val && (
          <div className="w-40 h-24 rounded border border-slate-300 overflow-hidden bg-slate-900">
            <img
              src={val}
              alt={label}
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <AdminSubjectHeader
        subjectGroup="Overview & Merchant"
        title="Website Front-End CMS & Contact Editor"
        description="এখান থেকে ওয়েবসাইটের সামনের কল ও WhatsApp নম্বর, ব্র্যান্ড নাম, হিরো ট্যাগলাইন, শপ সেকশনের লেখা ও ছবি, ফাউন্ডার প্রোফাইল, লাইভ ট্রেনিং বিবরণ, লিগ্যাল নোটিশ এবং ফুটারের সব কনটেন্ট যেকোনো সময় পরিবর্তন করতে পারবেন।"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBooksSettings}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-md cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-700" />
              <span>Edit Books &amp; Prices</span>
            </button>
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Text Defaults</span>
            </button>
          </div>
        }
      />

      {/* Section Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        <button
          type="button"
          onClick={() => setSection('brand')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md border cursor-pointer ${
            section === 'brand'
              ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Contact, Brand &amp; Banner</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('hero_shop')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md border cursor-pointer ${
            section === 'hero_shop'
              ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Hero &amp; Shop Preview</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('founder')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md border cursor-pointer ${
            section === 'founder'
              ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Founder &amp; Lab Photos</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('training_footer')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md border cursor-pointer ${
            section === 'training_footer'
              ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Training, Legal &amp; Footer</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('inspiration')}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-md border cursor-pointer ${
            section === 'inspiration'
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>হাদিস ও অনুপ্রেরণা মডেল</span>
        </button>
      </div>

      {section === 'inspiration' ? (
        <div className="bg-white border border-emerald-200 rounded-lg p-5 sm:p-6 space-y-5">
          {/* Enable Checkbox (ঠিক চিহ্ন) */}
          <label className="flex items-start gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inspForm.enabled}
              onChange={(e) =>
                setInspForm((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="mt-0.5 w-5 h-5 accent-emerald-700 rounded cursor-pointer shrink-0"
            />
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-emerald-950">
                হাদিস ও অনুপ্রেরণামূলক ওয়েলকাম মডেল চালু করুন (ঠিক চিহ্ন দিলে শো করবে)
              </p>
              <p className="text-xs text-emerald-800/90 leading-relaxed">
                নতুন ভিজিটর ও প্রথমবার লগইন করার সময় ড্যাশবোর্ডে এই টপ মডেলটি একবার দেখাবে। পড়ে Skip বা বন্ধ করলে আর দেখাবে না; আবার লগআউট করে পুনরায় লগইন করলে একবার দেখাবে।
              </p>
            </div>
          </label>

          {/* Header & Text Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                উপরের ছোট ব্যাজ (Eyebrow)
              </label>
              <input
                type="text"
                maxLength={INSPIRATION_LIMITS.eyebrow}
                value={inspForm.eyebrow}
                onChange={(e) =>
                  setInspForm((prev) => ({ ...prev, eyebrow: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                মডেলের মূল শিরোনাম (Heading) *
              </label>
              <input
                type="text"
                maxLength={INSPIRATION_LIMITS.heading}
                value={inspForm.heading}
                onChange={(e) =>
                  setInspForm((prev) => ({ ...prev, heading: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                ভূমিকা / উপশিরোনাম (Subtitle)
              </label>
              <textarea
                rows={2}
                maxLength={INSPIRATION_LIMITS.subtitle}
                value={inspForm.subtitle}
                onChange={(e) =>
                  setInspForm((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* Hadith Items Editor */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  হাদিস ও কুরআনের বাণীসমূহ ({inspForm.items.length} / {INSPIRATION_LIMITS.maxItems})
                </h3>
                <p className="text-xs text-slate-500">
                  যেকোনো বাণী এডিট করুন, মুছুন বা নতুন বাণী যোগ করুন।
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setInspForm((prev) => ({
                      ...prev,
                      ...DEFAULT_SITE_INSPIRATION,
                      enabled: prev.enabled,
                      revision: prev.revision,
                      items: DEFAULT_SITE_INSPIRATION.items.map((it) => ({ ...it })),
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>ডিফল্ট হাদিস আনুন</span>
                </button>
                <button
                  type="button"
                  disabled={inspForm.items.length >= INSPIRATION_LIMITS.maxItems}
                  onClick={handleAddInspItem}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>নতুন বাণী যোগ</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {inspForm.items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0B1F4D]">
                      বাণী #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveInspItem(idx)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      maxLength={INSPIRATION_LIMITS.itemTitle}
                      placeholder="শিরোনাম (যেমন: নিজ হাতের হালাল উপার্জন)"
                      value={item.title}
                      onChange={(e) =>
                        handleUpdateInspItem(idx, { title: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-md"
                    />
                    <input
                      type="text"
                      maxLength={INSPIRATION_LIMITS.itemSource}
                      placeholder="সূত্র (যেমন: সহীহ বুখারী)"
                      value={item.source}
                      onChange={(e) =>
                        handleUpdateInspItem(idx, { source: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-md"
                    />
                    <textarea
                      rows={2}
                      maxLength={INSPIRATION_LIMITS.itemText}
                      placeholder="হাদিস বা বাণীর মূল কথা..."
                      value={item.text}
                      onChange={(e) =>
                        handleUpdateInspItem(idx, { text: e.target.value })
                      }
                      className="sm:col-span-2 w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Closing Quote & Button Labels */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                নিচের অনুপ্রেরণামূলক বাক্য (Closing Quote)
              </label>
              <input
                type="text"
                maxLength={INSPIRATION_LIMITS.closingQuote}
                value={inspForm.closingQuote}
                onChange={(e) =>
                  setInspForm((prev) => ({
                    ...prev,
                    closingQuote: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Skip বাটনের লেখা
              </label>
              <input
                type="text"
                maxLength={INSPIRATION_LIMITS.skipLabel}
                value={inspForm.skipLabel}
                onChange={(e) =>
                  setInspForm((prev) => ({
                    ...prev,
                    skipLabel: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বন্ধ বাটনের লেখা
              </label>
              <input
                type="text"
                maxLength={INSPIRATION_LIMITS.closeLabel}
                value={inspForm.closeLabel}
                onChange={(e) =>
                  setInspForm((prev) => ({
                    ...prev,
                    closeLabel: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* Action Bar */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewInspOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                <Eye className="w-4 h-4 text-[#0B1F4D]" />
                <span>মডেল প্রিভিউ দেখুন</span>
              </button>
              <button
                type="button"
                disabled={savingInsp}
                onClick={() => void handleSaveInspiration(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>সেভ করে সবাইকে আবার দেখান</span>
              </button>
            </div>
            <button
              type="button"
              disabled={savingInsp}
              onClick={() => void handleSaveInspiration(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              {savingInsp && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Save Hadith Modal</span>
            </button>
          </div>

          {inspSavedMsg && (
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{inspSavedMsg}</span>
            </div>
          )}

          <InspirationModal
            isOpen={previewInspOpen}
            config={inspForm}
            previewBadge
            onClose={() => setPreviewInspOpen(false)}
            onSkip={() => setPreviewInspOpen(false)}
          />
        </div>
      ) : null}

      <form
        onSubmit={onSaveSiteContent}
        className={`bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-6 ${
          section === 'inspiration' ? 'hidden' : ''
        }`}
      >
        {section === 'brand' && (
          <div className="space-y-5">
            <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F4D]">
                <Phone className="w-4 h-4" />
                <span>Direct Call &amp; WhatsApp Support Number</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Call &amp; WhatsApp Number (Live Across Whole Site)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={SCHEMA_LIMITS.phoneNumber.max}
                      value={formSettings.whatsappNumber}
                      onChange={(e) =>
                        onChangeFormSettings({
                          ...formSettings,
                          whatsappNumber: e.target.value,
                        })
                      }
                      placeholder="01411170955"
                      className="flex-1 min-w-0 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFormSettings({
                          ...formSettings,
                          whatsappNumber: '01411170955',
                        })
                      }
                      className="px-2.5 py-2 text-[11px] font-mono font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-md cursor-pointer shrink-0"
                    >
                      01411170955
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    ডিফল্ট নম্বর: <span className="font-mono font-semibold">01411170955</span> — এই নম্বর সেভ করলে পুরো ওয়েবসাইটের কল ও WhatsApp বাটন অটোমেটিক আপডেট হবে।
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Call / WhatsApp Prompt Label (Founder Card)
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.founderCallPrompt}
                    value={siteContentForm.founderCallPrompt}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        founderCallPrompt: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Navbar Short Brand Name
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.brandShortName}
                  value={siteContentForm.brandShortName}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      brandShortName: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Academy Title
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.brandFullName}
                  value={siteContentForm.brandFullName}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      brandFullName: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Founder / Author Name
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.founderName}
                  value={siteContentForm.founderName}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      founderName: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            {/* Announcement Bar & APK Link Quick Control */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-mono uppercase font-bold text-slate-500">
                Top Announcement Notice Bar &amp; Android APK URL
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formSettings.announcementEnabled)}
                      onChange={(e) =>
                        onChangeFormSettings({
                          ...formSettings,
                          announcementEnabled: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#0B1F4D]"
                    />
                    <span>Show Top Homepage Announcement Bar</span>
                  </label>
                  <select
                    value={formSettings.announcementTone ?? 'info'}
                    onChange={(e) =>
                      onChangeFormSettings({
                        ...formSettings,
                        announcementTone: e.target.value as 'info' | 'emerald' | 'amber',
                      })
                    }
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded bg-white"
                  >
                    <option value="info">Navy Blue Banner</option>
                    <option value="emerald">Emerald Offer Banner</option>
                    <option value="amber">Amber Urgent Notice</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Announcement Notice Text
                  </label>
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.announcementText.max}
                    value={formSettings.announcementText ?? ''}
                    onChange={(e) =>
                      onChangeFormSettings({
                        ...formSettings,
                        announcementText: e.target.value,
                      })
                    }
                    placeholder="e.g. নতুন ব্যাচে ভর্তি চলছে! কল করুন 01411170955"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Direct Android .APK URL
                  </label>
                  <input
                    type="url"
                    maxLength={SCHEMA_LIMITS.apkDownloadUrl.max}
                    value={formSettings.apkDownloadUrl ?? ''}
                    onChange={(e) =>
                      onChangeFormSettings({
                        ...formSettings,
                        apkDownloadUrl: e.target.value,
                      })
                    }
                    placeholder="https://github.com/alaminsarkar-bsc/Mobile-book/releases/download/android-latest/Al-Amin-Hardware-Academy.apk"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                  <div className="mt-2 bg-emerald-50/70 border border-emerald-200 rounded-md p-2.5 text-[11px] text-slate-700 space-y-1">
                    <p className="font-semibold text-emerald-950">
                      GitHub Direct .APK Auto-Update (শুধুমাত্র অ্যাডমিন প্যানেলে দৃশ্যমান):
                    </p>
                    <p>
                      GitHub-এ কোড পুশ করলেই{' '}
                      <strong>Releases → android-latest</strong>-এ সরাসরি{' '}
                      <strong>Al-Amin-Hardware-Academy.apk</strong> তৈরি হয়ে যায় (কোনো
                      ZIP লাগে না)। Actions Summary থেকে সেই স্থায়ী{' '}
                      <span className="font-mono">
                        .../releases/download/android-latest/Al-Amin-Hardware-Academy.apk
                      </span>{' '}
                      লিংকটি এখানে বসালেই ওয়েবসাইটের বাটন থেকে ১ ট্যাপে সরাসরি .APK ডাউনলোড হবে।
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Direct Windows PC (.EXE) URL
                  </label>
                  <input
                    type="url"
                    maxLength={SCHEMA_LIMITS.exeDownloadUrl.max}
                    value={formSettings.exeDownloadUrl ?? ''}
                    onChange={(e) =>
                      onChangeFormSettings({
                        ...formSettings,
                        exeDownloadUrl: e.target.value,
                      })
                    }
                    placeholder="https://github.com/alaminsarkar-bsc/Mobile-book/releases/download/windows-latest/Al-Amin-Hardware-Academy-Setup.exe"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                  <div className="mt-2 bg-blue-50/70 border border-blue-200 rounded-md p-3 text-[11px] text-slate-700 space-y-2">
                    <p className="font-semibold text-[#0B1F4D]">
                      Admin PC .EXE Builder Kit v5.0.0 (শুধুমাত্র অ্যাডমিন প্যানেলে দৃশ্যমান):
                    </p>
                    <p>
                      নিচের বাটন থেকে ফাইলটি ডাউনলোড করে Extract করুন এবং{' '}
                      <strong>build-exe.bat</strong> ফাইলে ডাবল ক্লিক করলেই আইকনসহ{' '}
                      <strong>Setup-v5.0.0.exe</strong> ও{' '}
                      <strong>Portable-v5.0.0.exe</strong> তৈরি হয়ে যাবে (Node.js LTS
                      থাকলেই চলবে)।
                    </p>
                    <a
                      href="./Al-Amin-Academy-PC-EXE-Builder.zip?v=5.0.0"
                      download="Al-Amin-Academy-PC-EXE-Builder-v5.0.0.zip"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PC .EXE Builder v5.0.0 (.ZIP)</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'hero_shop' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hero Eyebrow (Book 01 Hardware)
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.heroEyebrow}
                  value={siteContentForm.heroEyebrowHardware}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      heroEyebrowHardware: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hero Eyebrow (Book 02 Software)
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.heroEyebrow}
                  value={siteContentForm.heroEyebrowSoftware}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      heroEyebrowSoftware: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hero Author Tagline
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.heroAuthorTagline}
                  value={siteContentForm.heroAuthorTagline}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      heroAuthorTagline: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-4">
              <p className="text-xs font-mono uppercase font-bold text-slate-500">
                Homepage E-Commerce Showcase Section
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Shop Section Eyebrow
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopSectionEyebrow}
                    value={siteContentForm.shopSectionEyebrow}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopSectionEyebrow: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Shop Section Heading
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopSectionHeading}
                    value={siteContentForm.shopSectionHeading}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopSectionHeading: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Shop Section Subtitle
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopSectionSubtitle}
                    value={siteContentForm.shopSectionSubtitle}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopSectionSubtitle: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Card 1: Software */}
                <div className="border border-slate-200 rounded-lg p-4 space-y-3">
                  <p className="text-xs font-bold text-emerald-800 uppercase font-mono">
                    Promo Card 01 · Software Licenses
                  </p>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopCardBadge}
                    value={siteContentForm.shopSoftwareBadge}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopSoftwareBadge: e.target.value,
                      })
                    }
                    placeholder="Badge label"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopCardTitle}
                    value={siteContentForm.shopSoftwareTitle}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopSoftwareTitle: e.target.value,
                      })
                    }
                    placeholder="Card title"
                    className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-md"
                  />
                  <textarea
                    rows={2}
                    maxLength={SITE_CONTENT_LIMITS.shopCardDesc}
                    value={siteContentForm.shopSoftwareDesc}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopSoftwareDesc: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                  {renderImagePicker(
                    'shopSoftwareImageUrl',
                    'Software Promo Card Image',
                    'Upload photo or paste HTTPS link'
                  )}
                </div>

                {/* Card 2: Hardware */}
                <div className="border border-slate-200 rounded-lg p-4 space-y-3">
                  <p className="text-xs font-bold text-blue-800 uppercase font-mono">
                    Promo Card 02 · Hardware Lab Equipment
                  </p>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopCardBadge}
                    value={siteContentForm.shopHardwareBadge}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopHardwareBadge: e.target.value,
                      })
                    }
                    placeholder="Badge label"
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
                  />
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.shopCardTitle}
                    value={siteContentForm.shopHardwareTitle}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopHardwareTitle: e.target.value,
                      })
                    }
                    placeholder="Card title"
                    className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-md"
                  />
                  <textarea
                    rows={2}
                    maxLength={SITE_CONTENT_LIMITS.shopCardDesc}
                    value={siteContentForm.shopHardwareDesc}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        shopHardwareDesc: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                  />
                  {renderImagePicker(
                    'shopHardwareImageUrl',
                    'Hardware Tools Promo Card Image',
                    'Upload photo or paste HTTPS link'
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'founder' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {renderImagePicker(
                'founderPortraitUrl',
                'Founder Portrait Image',
                'Displayed on Homepage Founder Showcase (4:3)'
              )}
              {renderImagePicker(
                'labBannerUrl',
                'Academy Lab Workbench Image',
                'Displayed below Founder Portrait (16:9)'
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Portrait Role Badge
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.founderTitleBadge}
                  value={siteContentForm.founderTitleBadge}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      founderTitleBadge: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Portrait Credentials Line
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.founderCredentials}
                  value={siteContentForm.founderCredentials}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      founderCredentials: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lab Banner Caption
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.labBannerCaption}
                  value={siteContentForm.labBannerCaption}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      labBannerCaption: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Founder Section Eyebrow
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.founderEyebrow}
                  value={siteContentForm.founderEyebrow}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      founderEyebrow: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Founder Section Heading
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.founderHeading}
                  value={siteContentForm.founderHeading}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      founderHeading: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Founder Bio &amp; Academy Description
                </label>
                <textarea
                  rows={4}
                  maxLength={SITE_CONTENT_LIMITS.founderBio}
                  value={siteContentForm.founderBio}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      founderBio: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Highlight Item 1
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.highlight}
                  value={siteContentForm.highlight1}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      highlight1: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Highlight Item 2
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.highlight}
                  value={siteContentForm.highlight2}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      highlight2: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Highlight Item 3
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.highlight}
                  value={siteContentForm.highlight3}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      highlight3: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Highlight Item 4
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.highlight}
                  value={siteContentForm.highlight4}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      highlight4: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
              </div>
            </div>
          </div>
        )}

        {section === 'training_footer' && (
          <div className="space-y-5">
            <div className="space-y-4">
              <p className="text-xs font-mono uppercase font-bold text-slate-500">
                Live Shop Training Page Copy &amp; Workbench Image
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Training Eyebrow
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.trainingEyebrow}
                    value={siteContentForm.trainingEyebrow}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        trainingEyebrow: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Training Image Caption
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.trainingImageCaption}
                    value={siteContentForm.trainingImageCaption}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        trainingImageCaption: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Training Page Main Heading
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.trainingHeading}
                    value={siteContentForm.trainingHeading}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        trainingHeading: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Training Description / Fee Summary
                  </label>
                  <textarea
                    rows={3}
                    maxLength={SITE_CONTENT_LIMITS.trainingSubtitle}
                    value={siteContentForm.trainingSubtitle}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        trainingSubtitle: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Shop Location &amp; Seat Admit Note
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.trainingShopAddressNote}
                    value={siteContentForm.trainingShopAddressNote}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        trainingShopAddressNote: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              {renderImagePicker(
                'trainingBannerUrl',
                'Live Training Workbench Photo',
                'Displayed in Live Training page hero'
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-4">
              <p className="text-xs font-mono uppercase font-bold text-slate-500">
                Lock Remove &amp; Legal Compliance Notice
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Legal Notice Heading
                </label>
                <input
                  type="text"
                  maxLength={SITE_CONTENT_LIMITS.legalNoticeHeading}
                  value={siteContentForm.legalNoticeHeading}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      legalNoticeHeading: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Legal Notice Summary Text
                </label>
                <textarea
                  rows={3}
                  maxLength={SITE_CONTENT_LIMITS.legalNoticeSummary}
                  value={siteContentForm.legalNoticeSummary}
                  onChange={(e) =>
                    onChangeSiteContentForm({
                      ...siteContentForm,
                      legalNoticeSummary: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-4">
              <p className="text-xs font-mono uppercase font-bold text-slate-500">
                Website Footer Text &amp; Copyright
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Footer Title
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.footerTitle}
                    value={siteContentForm.footerTitle}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        footerTitle: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Footer Tagline
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.footerTagline}
                    value={siteContentForm.footerTagline}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        footerTagline: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Footer Bottom Copyright / Warning Line
                  </label>
                  <input
                    type="text"
                    maxLength={SITE_CONTENT_LIMITS.footerCopyrightLine}
                    value={siteContentForm.footerCopyrightLine}
                    onChange={(e) =>
                      onChangeSiteContentForm({
                        ...siteContentForm,
                        footerCopyrightLine: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          {siteContentSavedMsg ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              {siteContentSavedMsg}
            </span>
          ) : (
            <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
              <LayoutTemplate className="w-3.5 h-3.5 text-blue-700" />
              Changes publish immediately across all live pages.
            </span>
          )}
          <button
            type="submit"
            disabled={savingSiteContent || Boolean(uploadingField)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-400 text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {savingSiteContent && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Front-End CMS &amp; Contact</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const buildDefaultSiteContentCopy = (): Omit<SiteContent, 'updatedAt'> => ({
  ...DEFAULT_SITE_CONTENT,
});
