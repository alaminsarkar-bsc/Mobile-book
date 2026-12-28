import React, { useEffect, useMemo, useState } from 'react';
import { Camera, Loader2, ShieldCheck, Trash2, Wallet, X } from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  findDistrictsByDivision,
  getUnionsByDistrictAndUpazila,
  getUpazilasByDistrict,
} from '../../data/bangladeshLocations';
import {
  compressPartsImageToDataUrl,
  createPartsListing,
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
} from '../../types/partsHub';

interface PartsPostModalProps {
  open: boolean;
  onClose: () => void;
  editingListing: PartsListingRecord | null;
  userUid: string;
  userDisplayName: string;
  defaultShopName: string;
  defaultPhone: string;
  defaultDistrict: string;
  isVerifiedSeller: boolean;
  isAdminUser: boolean;
  config: PartsHubConfig;
  usedFreePostsThisMonth: number;
  walletBalanceBdt: number;
  onOpenWalletTopUp: () => void;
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
  defaultDistrict,
  isVerifiedSeller,
  isAdminUser,
  config,
  usedFreePostsThisMonth,
  walletBalanceBdt,
  onOpenWalletTopUp,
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
  const [imageUrl, setImageUrl] = useState('');
  const [extraImageUrl, setExtraImageUrl] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(true);

  const [uploadingSlot, setUploadingSlot] = useState<1 | 2 | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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
      setContactPhone(editingListing.contactPhone);
      setContactWhatsapp(editingListing.contactWhatsapp);
      setHidePhone(editingListing.hidePhone);
      setCallHours(editingListing.callHours || '10 AM - 9 PM');
      setImageUrl(editingListing.imageUrl);
      setExtraImageUrl(editingListing.extraImageUrl);
      setAgreedTerms(true);
    } else {
      const initDiv =
        BANGLADESH_DIVISIONS.find((d) =>
          d.districts.some((dist) => dist.nameEn === defaultDistrict)
        )?.nameEn || 'Dhaka';
      setTitle('');
      setCategory('display');
      setBrand('Samsung');
      setModel('');
      setCondition('pulled_original');
      setPriceBdt('');
      setNegotiable(true);
      setQuantity('1');
      setWarrantyNote('');
      setDeliveryOption('both');
      setDivision(initDiv);
      setDistrict(defaultDistrict || 'Dhaka');
      setUpazila('');
      setUnionName('');
      setArea('');
      setDescription('');
      setSellerName(userDisplayName || '');
      setShopName(defaultShopName || '');
      setContactPhone(defaultPhone || '');
      setContactWhatsapp(defaultPhone || '');
      setHidePhone(true);
      setCallHours('10 AM - 9 PM');
      setImageUrl('');
      setExtraImageUrl('');
      setAgreedTerms(true);
    }
  }, [open, editingListing, userDisplayName, defaultShopName, defaultPhone, defaultDistrict]);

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

  const freeRemaining = Math.max(
    0,
    config.freePostsPerMonth - usedFreePostsThisMonth
  );
  const feeToPayBdt =
    editingListing || isAdminUser || freeRemaining > 0
      ? 0
      : config.extraPostFeeBdt;

  const handlePhotoUpload = async (
    slot: 1 | 2,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setUploadingSlot(slot);
    try {
      const compressed = await compressPartsImageToDataUrl(file);
      if (slot === 1) setImageUrl(compressed);
      else setExtraImageUrl(compressed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Photo upload failed.'
      );
    } finally {
      setUploadingSlot(null);
    }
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
          imageUrl,
          extraImageUrl,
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
          imageUrl,
          extraImageUrl,
          contactPhone,
          contactWhatsapp,
          hidePhone,
          callHours,
          feeToPayBdt,
          requireAdminApproval: config.requireAdminApproval,
        });
        onSaved(newId, true);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save listing.'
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
                      {freeRemaining} of {config.freePostsPerMonth} free posts remaining this month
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
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* Photos */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Photos (up to 2 real images)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([1, 2] as const).map((slot) => {
                const url = slot === 1 ? imageUrl : extraImageUrl;
                const isLoading = uploadingSlot === slot;
                return (
                  <div
                    key={slot}
                    className="relative aspect-[4/3] rounded-lg border border-dashed border-slate-300 bg-slate-50 overflow-hidden flex items-center justify-center"
                  >
                    {url ? (
                      <>
                        <img
                          src={url}
                          alt={`Listing photo ${slot}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            slot === 1 ? setImageUrl('') : setExtraImageUrl('')
                          }
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-md bg-slate-900/75 text-white inline-flex items-center justify-center cursor-pointer hover:bg-rose-600"
                          aria-label="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <label className="w-full h-full flex flex-col items-center justify-center gap-1.5 cursor-pointer text-slate-500 hover:text-[#0B1F4D] transition-colors">
                        {isLoading ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Camera className="w-5 h-5" />
                        )}
                        <span className="text-[11px] font-medium">
                          {slot === 1 ? 'Main Photo' : 'Extra Photo'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handlePhotoUpload(slot, e)}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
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
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
          </div>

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
