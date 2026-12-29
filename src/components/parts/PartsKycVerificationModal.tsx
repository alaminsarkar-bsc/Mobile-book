import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Lock,
  Trash2,
  X,
} from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  findDistrictsByDivision,
  getUnionsByDistrictAndUpazila,
  getUpazilasByDistrict,
} from '../../data/bangladeshLocations';
import {
  processKycFileToPayload,
  submitSellerVerificationRequest,
  type KycFilePayload,
} from '../../services/partsHubService';
import {
  PARTS_KYC_DOC_SLOTS,
  type PartsKycDocType,
  type PartsSellerVerificationRecord,
} from '../../types/partsHub';

export function isSafeKycDataUrl(url: string, mimeType: string): boolean {
  if (!url || typeof url !== 'string') return false;
  if (mimeType === 'application/pdf') {
    return url.startsWith('data:application/pdf;base64,');
  }
  return (
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/webp;base64,')
  );
}

export function downloadSafeKycFile(
  dataUrl: string,
  mimeType: string,
  fileName: string
): void {
  if (!isSafeKycDataUrl(dataUrl, mimeType)) return;
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx < 0) return;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName.replace(/[^a-zA-Z0-9._\- ]/g, '_') || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
  } catch {
    // Non-fatal fallback ignored
  }
}

interface PartsKycVerificationModalProps {
  open: boolean;
  onClose: () => void;
  uid: string;
  defaultOwnerName: string;
  existing: PartsSellerVerificationRecord | null;
  feeBdt: number;
  walletBalanceBdt: number;
  isBn: boolean;
  onOpenWalletTopUp: () => void;
  onSubmitted: () => void;
}

export const PartsKycVerificationModal: React.FC<PartsKycVerificationModalProps> = ({
  open,
  onClose,
  uid,
  defaultOwnerName,
  existing,
  feeBdt,
  walletBalanceBdt,
  isBn,
  onOpenWalletTopUp,
  onSubmitted,
}) => {
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [backupPhone, setBackupPhone] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [tradeLicenseNumber, setTradeLicenseNumber] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [upazila, setUpazila] = useState('');
  const [unionName, setUnionName] = useState('');
  const [marketArea, setMarketArea] = useState('');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(true);

  const [pendingFiles, setPendingFiles] = useState<
    Partial<Record<PartsKycDocType, KycFilePayload>>
  >({});
  const [uploadingDoc, setUploadingDoc] = useState<PartsKycDocType | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{
    label: string;
    dataUrl: string;
    mimeType: string;
    fileName: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setShopName(existing?.shopName || '');
    setOwnerName(existing?.ownerName || defaultOwnerName || '');
    setPhone(existing?.phone || '');
    setBackupPhone(existing?.backupPhone || '');
    setNidNumber(existing?.nidNumber || '');
    setTradeLicenseNumber(existing?.tradeLicenseNumber || '');
    setDivision(existing?.division || 'Dhaka');
    setDistrict(existing?.district || 'Dhaka');
    setUpazila(existing?.upazila || '');
    setUnionName(existing?.unionName || '');
    setMarketArea(existing?.marketArea || '');
    setNote(existing?.note || '');
    setConfirmed(true);
    setPendingFiles({});
    setErr('');
    setPreviewDoc(null);
  }, [open, existing, defaultOwnerName]);

  const districts = useMemo(() => findDistrictsByDivision(division), [division]);
  const upazilas = useMemo(() => getUpazilasByDistrict(district), [district]);
  const unions = useMemo(
    () => getUnionsByDistrictAndUpazila(district, upazila),
    [district, upazila]
  );

  if (!open) return null;

  const isLockedVerified = existing?.status === 'verified';
  const feeToCharge = existing ? 0 : feeBdt;

  const hasSavedFlag = (type: PartsKycDocType): boolean => {
    if (!existing) return false;
    switch (type) {
      case 'nid_front':
        return Boolean(existing.hasNidFront);
      case 'nid_back':
        return Boolean(existing.hasNidBack);
      case 'trade_license':
        return Boolean(existing.hasTradeLicense);
      case 'shop_photo':
        return Boolean(existing.hasShopPhoto);
      case 'owner_selfie':
        return Boolean(existing.hasOwnerSelfie);
    }
  };

  const handleFileChange = async (
    docType: PartsKycDocType,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setUploadingDoc(docType);
    try {
      const payload = await processKycFileToPayload(file);
      setPendingFiles((prev) => ({ ...prev, [docType]: payload }));
    } catch (uploadErr) {
      setErr(
        uploadErr instanceof Error
          ? uploadErr.message
          : 'Could not process the selected file.'
      );
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedVerified) return;
    setErr('');

    if (shopName.trim().length < 2 || ownerName.trim().length < 2) {
      setErr(
        isBn
          ? 'দোকানের নাম ও মালিকের নাম (এনআইডি অনুযায়ী) সঠিকভাবে লিখুন।'
          : 'Please enter both shop name and owner name as printed on your NID.'
      );
      return;
    }
    if (phone.trim().length < 6) {
      setErr(
        isBn
          ? 'সক্রিয় মোবাইল নাম্বার দিন।'
          : 'Please enter an active mobile number.'
      );
      return;
    }
    if (nidNumber.replace(/\D/g, '').length < 10) {
      setErr(
        isBn
          ? 'সঠিক এনআইডি (NID) নাম্বার দিন (কমপক্ষে ১০ ডিজিট)।'
          : 'Please enter a valid NID number (at least 10 digits).'
      );
      return;
    }
    if (tradeLicenseNumber.trim().length < 3) {
      setErr(
        isBn
          ? 'বৈধ ট্রেড লাইসেন্স নাম্বার দিন।'
          : 'Please enter your valid Trade License number.'
      );
      return;
    }
    if (marketArea.trim().length < 2) {
      setErr(
        isBn
          ? 'মার্কেট, ফ্লোর ও দোকান নাম্বার লিখুন।'
          : 'Please enter your market name, floor, or shop number.'
      );
      return;
    }

    const hasNidFront = Boolean(pendingFiles.nid_front || hasSavedFlag('nid_front'));
    const hasNidBack = Boolean(pendingFiles.nid_back || hasSavedFlag('nid_back'));
    const hasTradeLicense = Boolean(
      pendingFiles.trade_license || hasSavedFlag('trade_license')
    );
    const hasShopPhoto = Boolean(pendingFiles.shop_photo || hasSavedFlag('shop_photo'));
    const hasOwnerSelfie = Boolean(
      pendingFiles.owner_selfie || hasSavedFlag('owner_selfie')
    );

    if (!hasNidFront || !hasNidBack || !hasTradeLicense || !hasShopPhoto) {
      setErr(
        isBn
          ? 'নিরাপত্তার জন্য এনআইডি (সামনে ও পিছনে), ট্রেড লাইসেন্স এবং দোকানের সামনের পরিষ্কার ছবি বা PDF আপলোড করুন।'
          : 'For security, please upload clear photos or PDFs for NID Front, NID Back, Trade License, and Shop Front Photo.'
      );
      return;
    }

    if (!confirmed) {
      setErr(
        isBn
          ? 'তথ্য ও ডকুমেন্টগুলো আসল বলে সম্মতি টিক দিন।'
          : 'Please confirm that all uploaded documents are genuine and accurate.'
      );
      return;
    }

    if (feeToCharge > 0 && walletBalanceBdt < feeToCharge) {
      setErr(
        isBn
          ? `ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই (প্রয়োজন ৳${feeToCharge}, আছে ৳${walletBalanceBdt})।`
          : `Insufficient wallet balance (need ৳${feeToCharge}, available ৳${walletBalanceBdt}).`
      );
      return;
    }

    const docCount = [
      hasNidFront,
      hasNidBack,
      hasTradeLicense,
      hasShopPhoto,
      hasOwnerSelfie,
    ].filter(Boolean).length;

    setSubmitting(true);
    try {
      await submitSellerVerificationRequest({
        uid,
        ownerName: ownerName.trim(),
        shopName: shopName.trim(),
        division,
        district,
        upazila,
        unionName,
        marketArea: marketArea.trim(),
        phone: phone.trim(),
        backupPhone: backupPhone.trim(),
        nidNumber: nidNumber.trim(),
        tradeLicenseNumber: tradeLicenseNumber.trim(),
        hasNidFront,
        hasNidBack,
        hasTradeLicense,
        hasShopPhoto,
        hasOwnerSelfie,
        docCount,
        note: note.trim(),
        feeBdt: feeToCharge,
        pendingFiles,
      });
      onSubmitted();
      onClose();
    } catch (submitErr) {
      setErr(
        submitErr instanceof Error
          ? submitErr.message
          : 'Could not submit verification request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[96] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl bg-white sm:rounded-xl rounded-t-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {isBn
                ? 'ভেরিফায়েড শপ আবেদন (NID ও ট্রেড লাইসেন্স)'
                : 'Verified Shop KYC Application'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>
                {isBn
                  ? 'আপনার সব ডকুমেন্ট গোপন রাখা হবে—শুধু আপনি ও অ্যাডমিন দেখতে পারবেন।'
                  : 'Private & encrypted access: only you and Admin can view uploaded documents.'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close KYC form"
            className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {isLockedVerified && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
              <span>
                {isBn
                  ? 'আপনার দোকানটি ভেরিফায়েড। ডকুমেন্ট পরিবর্তন করতে হলে অ্যাডমিনের সাথে যোগাযোগ করুন।'
                  : 'Your shop is already verified. Contact Admin if you need to update identity documents.'}
              </span>
            </div>
          )}

          {existing?.status === 'rejected' && existing.adminNote && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
              <strong>{isBn ? 'অ্যাডমিন নোট:' : 'Admin Note:'}</strong>{' '}
              {existing.adminNote}
            </div>
          )}

          {feeToCharge > 0 && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <span>
                {isBn ? 'এককালীন ভেরিফিকেশন ফি:' : 'One-time verification fee:'}{' '}
                <strong className="tabular-nums text-[#0B1F4D]">৳{feeToCharge}</strong>{' '}
                ({isBn ? 'ওয়ালেট ব্যালেন্স:' : 'Wallet balance:'}{' '}
                <strong className="tabular-nums">৳{walletBalanceBdt}</strong>)
              </span>
              {walletBalanceBdt < feeToCharge && (
                <button
                  type="button"
                  onClick={onOpenWalletTopUp}
                  className="font-semibold text-[#0B1F4D] underline cursor-pointer"
                >
                  {isBn ? 'ওয়ালেট রিচার্জ করুন' : 'Top up Wallet'}
                </button>
              )}
            </div>
          )}

          {err && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-800">
              {err}
            </div>
          )}

          {/* Section 1: Owner & Shop Identity */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isBn ? '১. মালিক ও দোকানের তথ্য' : '1. Owner & Shop Identity'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'দোকানের নাম *' : 'Shop Name *'}
                </label>
                <input
                  required
                  disabled={isLockedVerified}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Rahim Telecom & Parts"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'মালিকের নাম (এনআইডি অনুযায়ী) *' : 'Owner Name (as on NID) *'}
                </label>
                <input
                  required
                  disabled={isLockedVerified}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'এনআইডি (NID) নাম্বার *' : 'NID Card Number *'}
                </label>
                <input
                  required
                  disabled={isLockedVerified}
                  maxLength={40}
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value)}
                  placeholder="10 / 13 / 17 digit NID"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'ট্রেড লাইসেন্স নাম্বার *' : 'Trade License Number *'}
                </label>
                <input
                  required
                  disabled={isLockedVerified}
                  maxLength={60}
                  value={tradeLicenseNumber}
                  onChange={(e) => setTradeLicenseNumber(e.target.value)}
                  placeholder="e.g. TRAD/DSCC/123456/2025"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'সক্রিয় মোবাইল নাম্বার *' : 'Active Phone Number *'}
                </label>
                <input
                  type="tel"
                  required
                  disabled={isLockedVerified}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'বিকল্প / জরুরি নাম্বার' : 'Backup / Emergency Phone'}
                </label>
                <input
                  type="tel"
                  disabled={isLockedVerified}
                  value={backupPhone}
                  onChange={(e) => setBackupPhone(e.target.value)}
                  placeholder="01XXXXXXXXX (optional)"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Location Cascade */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isBn ? '২. দোকানের সঠিক ঠিকানা' : '2. Exact Shop Location'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Division *
                </label>
                <select
                  disabled={isLockedVerified}
                  value={division}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDivision(next);
                    const d = findDistrictsByDivision(next);
                    setDistrict(d[0]?.nameEn || '');
                    setUpazila('');
                    setUnionName('');
                  }}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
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
                  disabled={isLockedVerified}
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setUpazila('');
                    setUnionName('');
                  }}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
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
                  disabled={isLockedVerified}
                  value={upazila}
                  onChange={(e) => {
                    setUpazila(e.target.value);
                    setUnionName('');
                  }}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
                >
                  <option value="">Select Upazila / Thana</option>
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
                  disabled={isLockedVerified || !upazila || unions.length === 0}
                  value={unionName}
                  onChange={(e) => setUnionName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
                >
                  <option value="">
                    {!upazila
                      ? 'Select Upazila first'
                      : unions.length === 0
                      ? 'Not listed'
                      : 'Select Union / Ward'}
                  </option>
                  {unions.map((un) => (
                    <option key={un.id} value={un.nameEn}>
                      {un.nameEn} ({un.nameBn})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn
                    ? 'মার্কেট, ফ্লোর ও দোকান নাম্বার *'
                    : 'Market / Floor / Shop No. *'}
                </label>
                <input
                  required
                  disabled={isLockedVerified}
                  value={marketArea}
                  onChange={(e) => setMarketArea(e.target.value)}
                  placeholder="Motaleb Plaza, 3rd Floor, Shop 412"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Clear Document Uploads (Image / Screenshot / PDF) */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isBn
                  ? '৩. পরিষ্কার ছবি, স্ক্রিনশট বা PDF আপলোড করুন'
                  : '3. Upload Clear Photos, Screenshots, or PDFs'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isBn
                  ? 'মোবাইল ক্যামেরায় তোলা পরিষ্কার ছবি (JPG/PNG/WebP) অথবা ৫০০ KB-এর নিচের PDF দিন যাতে সব লেখা স্পষ্ট পড়া যায়।'
                  : 'Upload sharp mobile photos (JPG/PNG/WebP) or PDFs under 500 KB so every number and nameplate is clearly readable.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PARTS_KYC_DOC_SLOTS.map((slot) => {
                const picked = pendingFiles[slot.type];
                const savedEarlier = hasSavedFlag(slot.type);
                const isBusy = uploadingDoc === slot.type;
                const isImage = picked && picked.mimeType.startsWith('image/');
                return (
                  <div
                    key={slot.type}
                    className={`rounded-xl border p-3.5 flex flex-col gap-2.5 ${
                      picked || savedEarlier
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : slot.required
                        ? 'border-slate-300 bg-slate-50/60'
                        : 'border-dashed border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {isBn ? slot.labelBn : slot.labelEn}
                          {slot.required && <span className="text-rose-600 ml-0.5">*</span>}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {isBn ? slot.hintBn : slot.hintEn}
                        </p>
                      </div>
                      {(picked || savedEarlier) && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                    </div>

                    {picked ? (
                      <div className="flex items-center gap-2.5 bg-white border border-slate-200 rounded-lg p-2">
                        {isImage && isSafeKycDataUrl(picked.dataUrl, picked.mimeType) ? (
                          <img
                            src={picked.dataUrl}
                            alt={slot.labelEn}
                            onClick={() =>
                              setPreviewDoc({
                                label: isBn ? slot.labelBn : slot.labelEn,
                                dataUrl: picked.dataUrl,
                                mimeType: picked.mimeType,
                                fileName: picked.fileName,
                              })
                            }
                            className="w-14 h-12 object-cover rounded cursor-pointer border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-12 rounded bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-slate-800 truncate">
                            {picked.fileName}
                          </p>
                          <p className="text-[10px] text-slate-500 tabular-nums">
                            {Math.round((picked.sizeBytes * 0.75) / 1024)} KB · Ready
                          </p>
                        </div>
                        {!isLockedVerified && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingFiles((p) => {
                                const next = { ...p };
                                delete next[slot.type];
                                return next;
                              })
                            }
                            aria-label="Remove file"
                            className="w-7 h-7 rounded hover:bg-rose-50 text-slate-500 hover:text-rose-700 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : savedEarlier ? (
                      <div className="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg px-3 py-2 text-[11px] text-emerald-800">
                        <span className="font-medium">
                          {isBn ? 'আগে আপলোড করা আছে' : 'Previously uploaded'}
                        </span>
                        {!isLockedVerified && (
                          <label className="font-semibold text-[#0B1F4D] hover:underline cursor-pointer">
                            {isBn ? 'পরিবর্তন' : 'Replace'}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              className="hidden"
                              onChange={(e) => void handleFileChange(slot.type, e)}
                            />
                          </label>
                        )}
                      </div>
                    ) : (
                      !isLockedVerified && (
                        <label className="h-10 rounded-lg border border-dashed border-slate-400 bg-white hover:border-[#0B1F4D] hover:text-[#0B1F4D] text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                          {isBusy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Camera className="w-4 h-4" />
                          )}
                          <span>
                            {isBn ? 'ছবি বা PDF বেছে নিন' : 'Choose Photo or PDF'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            className="hidden"
                            onChange={(e) => void handleFileChange(slot.type, e)}
                          />
                        </label>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Extra Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn
                ? 'অতিরিক্ত তথ্য (ঐচ্ছিক)'
                : 'Additional Notes (Optional)'}
            </label>
            <textarea
              rows={2}
              disabled={isLockedVerified}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Shop open 10 AM–9 PM, Facebook page name, years in business..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg disabled:bg-slate-50"
            />
          </div>

          {!isLockedVerified && (
            <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                {isBn
                  ? 'আমি নিশ্চিত করছি যে প্রদত্ত এনআইডি, ট্রেড লাইসেন্স ও দোকানের ছবি আমার নিজস্ব এবং সঠিক। ভুয়া তথ্য দিলে অ্যাকাউন্ট বাতিল হবে।'
                  : 'I confirm that the NID, Trade License, and shop photos are genuine and belong to my business. Submitting forged documents results in permanent suspension.'}
              </span>
            </label>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {isBn ? 'বন্ধ করুন' : 'Cancel'}
            </button>
            {!isLockedVerified && (
              <button
                type="submit"
                disabled={submitting || Boolean(uploadingDoc)}
                className="h-10 px-5 text-xs font-semibold text-white bg-[#0B1F4D] hover:bg-[#132f73] rounded-lg inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {existing
                    ? isBn
                      ? 'ডকুমেন্ট আপডেট করুন'
                      : 'Update Verification'
                    : isBn
                    ? `আবেদন জমা দিন · ৳${feeToCharge}`
                    : `Submit KYC · ৳${feeToCharge}`}
                </span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Inline Full-Size Image Preview Lightbox */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="max-w-3xl w-full bg-white rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">{previewDoc.label}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadSafeKycFile(
                      previewDoc.dataUrl,
                      previewDoc.mimeType,
                      previewDoc.fileName
                    )
                  }
                  className="h-8 px-2.5 rounded border border-slate-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="w-8 h-8 rounded hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewDoc.dataUrl}
                alt={previewDoc.label}
                className="max-w-full max-h-[70vh] object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
