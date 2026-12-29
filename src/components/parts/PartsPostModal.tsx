import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  findDistrictsByDivision,
  getUnionsByDistrictAndUpazila,
  getUpazilasByDistrict,
} from '../../data/bangladeshLocations';
import {
  compressPartsImageToDataUrl,
  createPartsListing,
  formatPartsError,
  savePartsSellerProfile,
  updatePartsListingOwner,
} from '../../services/partsHubService';
import {
  PARTS_CATEGORIES,
  PARTS_CONDITIONS,
  PARTS_DELIVERY_OPTIONS,
  PARTS_LIMITS,
  POPULAR_BRANDS,
  type PartsCategory,
  type PartsCondition,
  type PartsDeliveryOption,
  type PartsHubConfig,
  type PartsListingRecord,
  type PartsSellerProfileRecord,
} from '../../types/partsHub';

interface PartsPostModalProps {
  open: boolean;
  onClose: () => void;
  editingListing: PartsListingRecord | null;
  userUid: string;
  userDisplayName: string;
  defaultShopName: string;
  defaultPhone: string;
  defaultWhatsapp?: string;
  defaultDivision?: string;
  defaultDistrict: string;
  defaultUpazila?: string;
  defaultUnionName?: string;
  defaultArea?: string;
  defaultCallHours?: string;
  defaultHidePhone?: boolean;
  defaultDeliveryOption?: PartsDeliveryOption;
  savedProfile?: PartsSellerProfileRecord | null;
  isBn?: boolean;
  isVerifiedSeller: boolean;
  isAdminUser: boolean;
  config: PartsHubConfig;
  usedFreePostsThisMonth: number;
  monthlyPostLimit?: number;
  walletBalanceBdt: number;
  onOpenWalletTopUp: () => void;
  onProfileSaved?: (profile: PartsSellerProfileRecord) => void;
  onSaved: (listingId: string, created: boolean) => void;
}

export const PartsPostModal: React.FC<PartsPostModalProps> = ({
  open,
  onClose,
  editingListing,
  userUid,
  userDisplayName,
  defaultShopName,
  defaultPhone,
  defaultWhatsapp = '',
  defaultDivision = '',
  defaultDistrict,
  defaultUpazila = '',
  defaultUnionName = '',
  defaultArea = '',
  defaultCallHours = '10 AM - 9 PM',
  defaultHidePhone = true,
  defaultDeliveryOption = 'both',
  savedProfile = null,
  isBn = false,
  isVerifiedSeller,
  isAdminUser,
  config,
  usedFreePostsThisMonth,
  monthlyPostLimit,
  walletBalanceBdt,
  onOpenWalletTopUp,
  onProfileSaved,
  onSaved,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PartsCategory>('display');
  const [brand, setBrand] = useState('Samsung');
  const [model, setModel] = useState('');
  const [condition, setCondition] = useState<PartsCondition>('pulled_original');
  const [priceBdt, setPriceBdt] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [quantity, setQuantity] = useState('1');
  const [warrantyNote, setWarrantyNote] = useState('');
  const [deliveryOption, setDeliveryOption] =
    useState<PartsDeliveryOption>('both');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [upazila, setUpazila] = useState('');
  const [unionName, setUnionName] = useState('');
  const [area, setArea] = useState('');
  const [description, setDescription] = useState('');
  const [sellerName, setSellerName] = useState(userDisplayName);
  const [shopName, setShopName] = useState(defaultShopName);
  const [contactPhone, setContactPhone] = useState(defaultPhone);
  const [contactWhatsapp, setContactWhatsapp] = useState(defaultPhone);
  const [hidePhone, setHidePhone] = useState(true);
  const [callHours, setCallHours] = useState('10 AM - 9 PM');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [safeDealEnabled, setSafeDealEnabled] = useState(true);
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [saveAsDefault, setSaveAsDefault] = useState(true);
  const [autoFilledFromSaved, setAutoFilledFromSaved] = useState(false);

  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const shopSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    if (editingListing) {
      setTitle(editingListing.title);
      setCategory(editingListing.category);
      setBrand(editingListing.brand);
      setModel(editingListing.model);
      setCondition(editingListing.condition);
      setPriceBdt(String(editingListing.priceBdt));
      setNegotiable(editingListing.negotiable);
      setQuantity(String(editingListing.quantity));
      setWarrantyNote(editingListing.warrantyNote);
      setDeliveryOption(editingListing.deliveryOption);
      setDivision(editingListing.division);
      setDistrict(editingListing.district);
      setUpazila(editingListing.upazila || '');
      setUnionName(editingListing.unionName || '');
      setArea(editingListing.area);
      setDescription(editingListing.description);
      setSellerName(editingListing.sellerName);
      setShopName(editingListing.shopName);
      setContactPhone(editingListing.contactPhone || savedProfile?.contactPhone || defaultPhone || '');
      setContactWhatsapp(
        editingListing.contactWhatsapp || savedProfile?.contactWhatsapp || defaultWhatsapp || ''
      );
      setHidePhone(editingListing.hidePhone);
      setCallHours(editingListing.callHours || savedProfile?.callHours || defaultCallHours || '10 AM - 9 PM');
      const existingGallery =
        editingListing.galleryUrls && editingListing.galleryUrls.length > 0
          ? editingListing.galleryUrls
          : [editingListing.imageUrl, editingListing.extraImageUrl].filter(Boolean);
      setGalleryUrls(existingGallery.slice(0, 5));
      setSafeDealEnabled(Boolean(editingListing.safeDealEnabled));
      setAgreedTerms(true);
      setSaveAsDefault(false);
      setAutoFilledFromSaved(false);
    } else {
      const initDistrict = savedProfile?.district || defaultDistrict || 'Dhaka';
      const initDiv =
        savedProfile?.division ||
        defaultDivision ||
        BANGLADESH_DIVISIONS.find((d) =>
          d.districts.some((dist) => dist.nameEn === initDistrict)
        )?.nameEn ||
        'Dhaka';
      const initUpazila = savedProfile?.upazila ?? defaultUpazila ?? '';
      const initUnion = savedProfile?.unionName ?? defaultUnionName ?? '';
      const initArea = savedProfile?.area ?? defaultArea ?? '';
      const initShop = savedProfile?.shopName || defaultShopName || '';
      const initSeller = savedProfile?.sellerName || userDisplayName || '';
      const initPhone = savedProfile?.contactPhone || defaultPhone || '';
      const initWhatsapp = savedProfile?.contactWhatsapp || defaultWhatsapp || initPhone || '';
      const initCallHours = savedProfile?.callHours || defaultCallHours || '10 AM - 9 PM';
      const initHidePhone = savedProfile ? savedProfile.hidePhone : defaultHidePhone;
      const initDelivery = savedProfile?.deliveryOption || defaultDeliveryOption || 'both';

      setTitle('');
      setCategory('display');
      setBrand('Samsung');
      setModel('');
      setCondition('pulled_original');
      setPriceBdt('');
      setNegotiable(true);
      setQuantity('1');
      setWarrantyNote('');
      setDeliveryOption(initDelivery);
      setDivision(initDiv);
      setDistrict(initDistrict);
      setUpazila(initUpazila);
      setUnionName(initUnion);
      setArea(initArea);
      setDescription('');
      setSellerName(initSeller);
      setShopName(initShop);
      setContactPhone(initPhone);
      setContactWhatsapp(initWhatsapp);
      setHidePhone(initHidePhone);
      setCallHours(initCallHours);
      setGalleryUrls([]);
      setSafeDealEnabled(config.escrowEnabled);
      setAgreedTerms(true);
      setSaveAsDefault(true);
      setAutoFilledFromSaved(
        Boolean(savedProfile || defaultArea || defaultUpazila || defaultShopName || defaultPhone)
      );
    }
  }, [
    open,
    editingListing,
    savedProfile,
    userDisplayName,
    defaultShopName,
    defaultPhone,
    defaultWhatsapp,
    defaultDivision,
    defaultDistrict,
    defaultUpazila,
    defaultUnionName,
    defaultArea,
    defaultCallHours,
    defaultHidePhone,
    defaultDeliveryOption,
  ]);

  const districts = useMemo(
    () => findDistrictsByDivision(division),
    [division]
  );

  const popularMarkets = useMemo(() => {
    const found = districts.find((d) => d.nameEn === district);
    return found ? found.popularMarkets : [];
  }, [districts, district]);

  const upazilas = useMemo(() => getUpazilasByDistrict(district), [district]);
  const unions = useMemo(
    () => getUnionsByDistrictAndUpazila(district, upazila),
    [district, upazila]
  );

  if (!open) return null;

  const effectiveMonthlyLimit = Math.max(config.freePostsPerMonth, monthlyPostLimit ?? 0);
  const freeRemaining = Math.max(
    0,
    effectiveMonthlyLimit - usedFreePostsThisMonth
  );
  const feeToPayBdt =
    editingListing || isAdminUser || freeRemaining > 0
      ? 0
      : config.extraPostFeeBdt;

  const handlePhotoUpload = async (
    slot: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setUploadingSlot(slot);
    try {
      // Compress each photo <= ~105 KB so 5 photos stay safely under Firestore's 1 MiB doc limit
      const compressed = await compressPartsImageToDataUrl(file, 720, 105000);
      setGalleryUrls((prev) => {
        const next = [...prev];
        if (slot < next.length) {
          next[slot] = compressed;
        } else {
          next.push(compressed);
        }
        return next.slice(0, 5);
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Photo upload failed.'
      );
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setGalleryUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (title.trim().length < PARTS_LIMITS.titleMin) {
      setErrorMsg('Please enter a clear listing title (at least 4 characters).');
      return;
    }
    if (!model.trim()) {
      setErrorMsg('Please specify the phone model or IC part number.');
      return;
    }
    if (description.trim().length < PARTS_LIMITS.descriptionMin) {
      setErrorMsg('Please add a brief description (at least 10 characters).');
      return;
    }
    const numericPrice = Number(priceBdt);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setErrorMsg('Please enter a valid price in BDT.');
      return;
    }
    if (!hidePhone && contactPhone.trim().length < 6) {
      setErrorMsg('Please enter a valid phone number, or switch to In-App Chat Only.');
      return;
    }
    if (sellerName.trim().length > 0 && sellerName.trim().length < 2) {
      setErrorMsg(
        isBn
          ? 'অনুগ্রহ করে আপনার পুরো নাম লিখুন (কমপক্ষে ২ অক্ষর)।'
          : 'Please enter your name (at least 2 characters).'
      );
      return;
    }
    if (!agreedTerms) {
      setErrorMsg('Please confirm the item details are accurate.');
      return;
    }
    if (feeToPayBdt > 0 && walletBalanceBdt < feeToPayBdt) {
      setErrorMsg(
        `Insufficient wallet balance for extra post fee (need ৳${feeToPayBdt}, available ৳${walletBalanceBdt}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const cleanGallery = galleryUrls.filter(Boolean).slice(0, 5);
      if (editingListing) {
        await updatePartsListingOwner(editingListing.id, {
          title: title.trim(),
          category,
          brand: brand.trim(),
          model: model.trim(),
          condition,
          priceBdt: Math.round(numericPrice),
          negotiable,
          quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
          warrantyNote: warrantyNote.trim(),
          deliveryOption,
          division,
          district,
          upazila,
          unionName,
          area: area.trim(),
          description: description.trim(),
          imageUrl: cleanGallery[0] || '',
          extraImageUrl: cleanGallery[1] || '',
          galleryUrls: cleanGallery,
          safeDealEnabled: Boolean(config.escrowEnabled && safeDealEnabled),
          contactPhone: hidePhone ? '' : contactPhone.trim(),
          contactWhatsapp: hidePhone ? '' : contactWhatsapp.trim(),
          hidePhone,
          callHours: callHours.trim(),
          sellerName: sellerName.trim() || userDisplayName || 'Technician',
          shopName: shopName.trim(),
        });
        onSaved(editingListing.id, false);
      } else {
        const newId = await createPartsListing({
          sellerUid: userUid,
          sellerName: sellerName.trim() || userDisplayName || 'Technician',
          shopName: shopName.trim(),
          sellerVerified: isVerifiedSeller,
          isAdminUser,
          title,
          category,
          brand,
          model,
          condition,
          priceBdt: numericPrice,
          negotiable,
          quantity: Number(quantity) || 1,
          warrantyNote,
          deliveryOption,
          division,
          district,
          upazila,
          unionName,
          area,
          description,
          imageUrl: cleanGallery[0] || '',
          extraImageUrl: cleanGallery[1] || '',
          galleryUrls: cleanGallery,
          safeDealEnabled: Boolean(config.escrowEnabled && safeDealEnabled),
          expiryDays: config.listingExpiryDays || 30,
          contactPhone,
          contactWhatsapp,
          hidePhone,
          callHours,
          feeToPayBdt,
          requireAdminApproval: config.requireAdminApproval,
        });
        onSaved(newId, true);
      }
      if (saveAsDefault) {
        try {
          const saved = await savePartsSellerProfile({
            uid: userUid,
            sellerName: sellerName.trim() || userDisplayName || 'Technician',
            shopName: shopName.trim(),
            division,
            district,
            upazila,
            unionName,
            area: area.trim(),
            contactPhone: contactPhone.trim(),
            contactWhatsapp: contactWhatsapp.trim(),
            hidePhone,
            callHours: callHours.trim(),
            deliveryOption,
          });
          onProfileSaved?.(saved);
        } catch {
          // Non-fatal: listing itself already saved
        }
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        formatPartsError(
          err,
          isBn,
          'Could not save listing. Please try again.',
          'বিজ্ঞাপনটি প্রকাশ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl bg-white sm:rounded-xl rounded-t-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingListing ? 'Edit Listing' : 'Post a Part or Tool'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Reach verified mobile technicians across all 64 districts
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post form"
            className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Fee / Quota Strip */}
          {!editingListing && !isAdminUser && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                {feeToPayBdt === 0 ? (
                  <span>
                    <strong className="text-emerald-700">Free Post</strong>
                    <span className="mx-1.5 text-slate-400">·</span>
                    <span className="tabular-nums">
                      {freeRemaining} of {effectiveMonthlyLimit} quota posts remaining this month
                    </span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-[#0B1F4D]" />
                    <span>
                      Extra post fee:{' '}
                      <strong className="tabular-nums">৳{feeToPayBdt}</strong> from your wallet (Balance:{' '}
                      <strong className="tabular-nums">৳{walletBalanceBdt}</strong>)
                    </span>
                  </span>
                )}
              </div>
              {feeToPayBdt > 0 && walletBalanceBdt < feeToPayBdt && (
                <button
                  type="button"
                  onClick={onOpenWalletTopUp}
                  className="text-xs font-semibold text-[#0B1F4D] underline cursor-pointer"
                >
                  Top up Wallet
                </button>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 break-words overflow-hidden max-w-full">
              {errorMsg}
            </div>
          )}

          {/* Auto-filled Saved Shop Defaults Banner */}
          {!editingListing && autoFilledFromSaved && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950 min-w-0">
                  <p className="font-semibold">
                    {isBn
                      ? 'সেভ করা দোকানের ঠিকানা ও নাম্বার অটো-ফিল হয়েছে'
                      : 'Saved shop address & contact auto-filled'}
                  </p>
                  <p className="text-[11px] text-emerald-800 truncate">
                    {[
                      shopName || sellerName,
                      area,
                      unionName,
                      upazila,
                      district,
                      contactWhatsapp || contactPhone,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  shopSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="text-[11px] font-semibold text-emerald-900 underline underline-offset-2 shrink-0 cursor-pointer"
              >
                {isBn ? 'পরিবর্তন করুন' : 'Change'}
              </button>
            </div>
          )}

          {/* Photos (up to 5) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-slate-700">
                {isBn
                  ? `ছবি (সর্বোচ্চ ৫টি আসল ছবি) — ${galleryUrls.length}/5`
                  : `Photos (up to 5 real images) — ${galleryUrls.length}/5`}
              </label>
              <span className="text-[11px] text-slate-400">
                {isBn ? 'প্রথম ছবি কভার হিসেবে দেখাবে' : 'First photo is cover image'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {galleryUrls.map((url, idx) => (
                <div
                  key={`${idx}-${url.slice(-12)}`}
                  className="relative aspect-[4/3] rounded-lg border border-slate-200 bg-slate-50 overflow-hidden"
                >
                  <img
                    src={url}
                    alt={`Listing photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute bottom-1 left-1 text-[9px] font-semibold bg-slate-900/75 text-white px-1.5 py-0.5 rounded">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-md bg-slate-900/75 text-white inline-flex items-center justify-center cursor-pointer hover:bg-rose-600"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {galleryUrls.length < 5 && (
                <label className="aspect-[4/3] rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:border-[#0B1F4D] hover:text-[#0B1F4D] flex flex-col items-center justify-center gap-1 cursor-pointer text-slate-500 transition-colors">
                  {uploadingSlot !== null ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Camera className="w-5 h-5" />
                  )}
                  <span className="text-[11px] font-medium">
                    {galleryUrls.length === 0
                      ? isBn
                        ? 'কভার ছবি'
                        : 'Cover Photo'
                      : isBn
                      ? 'আরও ছবি'
                      : `Photo ${galleryUrls.length + 1}`}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingSlot !== null}
                    onChange={(e) => void handlePhotoUpload(galleryUrls.length, e)}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Core Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Listing Title *
              </label>
              <input
                type="text"
                required
                maxLength={PARTS_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Samsung A52 Original Pulled AMOLED Display"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PartsCategory)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                {PARTS_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.labelEn} — {c.labelBn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Condition *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as PartsCondition)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                {PARTS_CONDITIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.labelEn} — {c.labelBn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand *
              </label>
              <input
                type="text"
                list="parts-brand-list"
                required
                maxLength={PARTS_LIMITS.brandMax}
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              />
              <datalist id="parts-brand-list">
                {POPULAR_BRANDS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Model / IC Number *
              </label>
              <input
                type="text"
                required
                maxLength={PARTS_LIMITS.modelMax}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. A525F / PMI632 / MT6357"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Price (BDT ৳) *
              </label>
              <input
                type="number"
                min={0}
                max={500000}
                required
                value={priceBdt}
                onChange={(e) => setPriceBdt(e.target.value)}
                placeholder="e.g. 2400"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900 tabular-nums"
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 mt-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                />
                <span>Negotiable price</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quantity Available
              </label>
              <input
                type="number"
                min={1}
                max={10000}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Delivery Option
              </label>
              <select
                value={deliveryOption}
                onChange={(e) =>
                  setDeliveryOption(e.target.value as PartsDeliveryOption)
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                {PARTS_DELIVERY_OPTIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Testing / Warranty Note
              </label>
              <input
                type="text"
                maxLength={PARTS_LIMITS.warrantyMax}
                value={warrantyNote}
                onChange={(e) => setWarrantyNote(e.target.value)}
                placeholder="e.g. 24h check warranty / No return on scrap"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              />
            </div>
          </div>

          {/* Location: Division -> District -> Upazila/Thana -> Union -> Market */}
          <div
            ref={shopSectionRef}
            className="pt-4 border-t border-slate-200 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0B1F4D]" />
                <span>
                  {isBn
                    ? 'দোকানের স্থায়ী ঠিকানা (একবার বসালে সেভ থাকবে)'
                    : 'Shop Address (Saved for future ads)'}
                </span>
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Division *
              </label>
              <select
                value={division}
                onChange={(e) => {
                  const nextDiv = e.target.value;
                  setDivision(nextDiv);
                  const list = findDistrictsByDivision(nextDiv);
                  setDistrict(list[0]?.nameEn || '');
                  setUpazila('');
                  setUnionName('');
                  setArea('');
                }}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                {BANGLADESH_DIVISIONS.map((d) => (
                  <option key={d.id} value={d.nameEn}>
                    {d.nameEn} ({d.nameBn})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                District *
              </label>
              <select
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setUpazila('');
                  setUnionName('');
                  setArea('');
                }}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                {districts.map((dist) => (
                  <option key={dist.nameEn} value={dist.nameEn}>
                    {dist.nameEn} ({dist.nameBn})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Upazila / Thana
              </label>
              <select
                value={upazila}
                onChange={(e) => {
                  setUpazila(e.target.value);
                  setUnionName('');
                }}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                <option value="">All / Any Upazila</option>
                {upazilas.map((u) => (
                  <option key={u.id} value={u.nameEn}>
                    {u.nameEn} ({u.nameBn})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Union / Ward / Thana
              </label>
              <select
                value={unionName}
                disabled={!upazila || unions.length === 0}
                onChange={(e) => setUnionName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50 disabled:text-slate-400 focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              >
                <option value="">
                  {!upazila ? 'Select Upazila first' : unions.length === 0 ? 'Not listed' : 'All / Any Union'}
                </option>
                {unions.map((un) => (
                  <option key={un.id} value={un.nameEn}>
                    {un.nameEn} ({un.nameBn})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Market / Bazar / Road (Optional)
              </label>
              <input
                type="text"
                list="parts-area-list"
                maxLength={PARTS_LIMITS.areaMax}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Motaleb Plaza, Station Road, New Market"
                className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
              />
              <datalist id="parts-area-list">
                {popularMarkets.map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
            </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Details &amp; Condition Notes *
            </label>
            <textarea
              rows={3}
              required
              maxLength={PARTS_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write board status, testing notes, compatible models, courier terms..."
              className="w-full p-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900 resize-y"
            />
          </div>

          {/* Seller Contact & Privacy */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={PARTS_LIMITS.sellerNameMax}
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Shop Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={PARTS_LIMITS.shopNameMax}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Rahim Telecom & Parts"
                  className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={hidePhone}
                onChange={(e) => setHidePhone(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <span className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Hide phone &amp; WhatsApp (In-App Chat Only)
                </span>
                <span className="text-xs text-slate-500 block mt-0.5">
                  Buyers will message you privately inside UnlockA2Z without saving your personal number.
                </span>
              </div>
            </label>

            {!hidePhone && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    maxLength={PARTS_LIMITS.phoneMax}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    maxLength={PARTS_LIMITS.phoneMax}
                    value={contactWhatsapp}
                    onChange={(e) => setContactWhatsapp(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Call Hours
                  </label>
                  <input
                    type="text"
                    maxLength={PARTS_LIMITS.callHoursMax}
                    value={callHours}
                    onChange={(e) => setCallHours(e.target.value)}
                    placeholder="10 AM - 9 PM"
                    className="w-full h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-900"
                  />
                </div>
              </div>
            )}

            <label className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg bg-[#0B1F4D]/[0.03] border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={saveAsDefault}
                onChange={(e) => setSaveAsDefault(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">
                  {isBn
                    ? 'দোকানের নাম, ঠিকানা, ফোন ও হোয়াটসঅ্যাপ স্থায়ীভাবে সেভ রাখুন'
                    : 'Save shop name, address, phone & WhatsApp as permanent default'}
                </strong>{' '}
                {isBn
                  ? '— পরের বিজ্ঞাপন দেওয়ার সময় আর বারবার লিখতে হবে না; শুধু পণ্যের নাম, মডেল, দাম ও ছবি দিলেই হবে।'
                  : '— auto-filled on every future ad so you only enter item model, price & photos.'}
              </span>
            </label>
          </div>

          {config.escrowEnabled && (
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={safeDealEnabled}
                onChange={(e) => setSafeDealEnabled(e.target.checked)}
                className="mt-0.5"
              />
              <div>
                <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  {isBn
                    ? `UnlockA2Z সেফ ডিল (Escrow) চালু রাখুন (${config.escrowCommissionPercent}% সার্ভিস ফি)`
                    : `Enable UnlockA2Z Safe Deal Escrow (${config.escrowCommissionPercent}% service fee)`}
                </span>
                <span className="text-[11px] text-emerald-900/80 block mt-0.5">
                  {isBn
                    ? 'ক্রেতার টাকা অ্যাডমিন ওয়ালেটে নিরাপদ থাকবে; পণ্য বুঝে পেলে আপনার ওয়ালেটে পেআউট ছাড়া হবে।'
                    : 'Buyer funds are held securely by UnlockA2Z until courier delivery is confirmed, then released to your wallet minus platform fee.'}
                </span>
              </div>
            </label>
          )}

          <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedTerms}
              onChange={(e) => setAgreedTerms(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I confirm this item is genuine and accurately described. UnlockA2Z acts as a listing platform connecting buyers and sellers directly.
            </span>
          </label>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-6 text-sm font-semibold text-white bg-[#0B1F4D] hover:bg-[#132f73] disabled:opacity-60 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {editingListing
                  ? 'Save Changes'
                  : feeToPayBdt > 0
                  ? `Publish Ad · ৳${feeToPayBdt}`
                  : 'Publish Free Ad'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
