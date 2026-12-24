import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Printer,
  Sparkles,
  Tag,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  deleteCertificateAdmin,
  deleteCouponAdmin,
  deleteTechResourceAdmin,
  generateCertificateId,
  issueCertificateAdmin,
  saveCouponAdmin,
  saveTechResourceAdmin,
  seedStarterTechResourcesAdmin,
  toggleCertificateStatusAdmin,
  toggleCouponStatusAdmin,
} from '../../services/storeService';
import {
  SCHEMA_LIMITS,
  type CertificateProgramType,
  type CertificateRecord,
  type CouponDiscountType,
  type CouponRecord,
  type CouponScope,
  type TechResourceAccessLevel,
  type TechResourceCategory,
  type TechResourceRecord,
} from '../../types/bookStore';
import { PrintableCertificateModal } from '../CertificatePortalView';
import { AdminSearchBar, AdminSubjectHeader } from './AdminShared';
import type { SearchSeed } from './AdmissionsAndSupportPanel';

// ==================== 1. PROMO COUPONS MANAGER ====================

interface CouponsManagerViewProps {
  adminUid: string;
  coupons: CouponRecord[];
  copiedText: string | null;
  onCopy: (text: string) => void;
  onError: (msg: string) => void;
}

export const CouponsManagerView: React.FC<CouponsManagerViewProps> = ({
  adminUid,
  coupons,
  copiedText,
  onCopy,
  onError,
}) => {
  const [rawCode, setRawCode] = useState('');
  const [discountType, setDiscountType] =
    useState<CouponDiscountType>('fixed');
  const [discountValue, setDiscountValue] = useState('50');
  const [minOrderBdt, setMinOrderBdt] = useState('0');
  const [maxUses, setMaxUses] = useState('100');
  const [appliesTo, setAppliesTo] = useState<CouponScope>('all');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.appliesTo.toLowerCase().includes(q)
    );
  }, [coupons, searchQuery]);

  const resetForm = () => {
    setRawCode('');
    setDiscountType('fixed');
    setDiscountValue('50');
    setMinOrderBdt('0');
    setMaxUses('100');
    setAppliesTo('all');
    setDescription('');
    setIsActive(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSaving(true);
    try {
      await saveCouponAdmin({
        rawCode,
        discountType,
        discountValue: discountValue.trim() === '' ? 0 : Number(discountValue),
        minOrderBdt: minOrderBdt.trim() === '' ? 0 : Number(minOrderBdt),
        maxUses: maxUses.trim() === '' ? 0 : Number(maxUses),
        appliesTo,
        description,
        isActive,
        adminUid,
      });
      resetForm();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to save coupon code.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (c: CouponRecord) => {
    setRawCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMinOrderBdt(String(c.minOrderBdt));
    setMaxUses(String(c.maxUses));
    setAppliesTo(c.appliesTo);
    setDescription(c.description);
    setIsActive(c.isActive);
  };

  const handleToggle = async (c: CouponRecord) => {
    onError('');
    setBusyCode(c.code);
    try {
      await toggleCouponStatusAdmin(c.code, !c.isActive);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to update coupon status.'
      );
    } finally {
      setBusyCode(null);
    }
  };

  const handleDelete = async (code: string) => {
    onError('');
    setBusyCode(code);
    try {
      await deleteCouponAdmin(code);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to delete coupon code.'
      );
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Growth, Tools & Certificates"
        title="Promo Coupons & Referral Discounts"
        description="PDF বই, ভিডিও কোর্স, রিমোট সার্ভিস এবং ই-কমার্স শপ চেকআউটের জন্য ডিসকাউন্ট কুপন কোড তৈরি বা নিয়ন্ত্রণ করুন।"
      />

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            Create or Update Coupon Code
          </h3>
          {rawCode && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Reset Form
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.couponCode.min}
              maxLength={SCHEMA_LIMITS.couponCode.max}
              value={rawCode}
              onChange={(e) => setRawCode(e.target.value.toUpperCase())}
              placeholder="e.g. ALAMIN50"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Discount Type *
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as CouponDiscountType)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="fixed">Fixed Amount (৳ BDT)</option>
              <option value="percent">Percentage (%)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Discount Value ({discountType === 'percent' ? '%' : '৳'}) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={discountValue}
              onChange={(e) =>
                setDiscountValue(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Applies To *
            </label>
            <select
              value={appliesTo}
              onChange={(e) => setAppliesTo(e.target.value as CouponScope)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="all">All Categories</option>
              <option value="book">PDF Books Only</option>
              <option value="course">Video Courses Only</option>
              <option value="bundle">Combo Bundle Packs Only</option>
              <option value="remote">Remote Services Only</option>
              <option value="product">Shop / Software Only</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Min Order Amount (৳)
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={minOrderBdt}
              onChange={(e) =>
                setMinOrderBdt(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Max Total Uses *
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="0"
              value={maxUses}
              onChange={(e) =>
                setMaxUses(e.target.value.replace(/[^0-9]/g, ''))
              }
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Short Note / Campaign Label
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.couponDescription.max}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Eid Special ৳50 off on repair books"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#0B1F4D]"
            />
            <span>Active (Ready for Checkout Redemption)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>Save Coupon Code</span>
          </button>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search coupons by code, scope, or campaign note..."
        totalCount={coupons.length}
        filteredCount={filteredCoupons.length}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredCoupons.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No coupon codes match your search yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredCoupons.map((c) => {
              const busy = busyCode === c.code;
              return (
                <div
                  key={c.code}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#0B1F4D] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded">
                        <Tag className="w-3.5 h-3.5" />
                        <span>{c.code}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopy(c.code)}
                        className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        {copiedText === c.code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copy</span>
                      </button>
                      <span
                        className={`text-[11px] font-mono uppercase font-bold ${
                          c.isActive ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {c.isActive ? 'ACTIVE' : 'PAUSED'}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900">
                      {c.discountType === 'percent'
                        ? `${c.discountValue}% Off`
                        : `৳${c.discountValue.toLocaleString()} Off`}{' '}
                      <span className="text-slate-500 font-normal">
                        · Scope: {c.appliesTo.toUpperCase()} · Min Order: ৳
                        {c.minOrderBdt.toLocaleString()}
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="font-mono tabular-nums">
                        Redeemed: <strong>{c.usedCount}</strong> / {c.maxUses}
                      </span>
                      {c.description && <span>· {c.description}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggle(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                    >
                      {c.isActive ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(c.code)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== 2. STUDENT CERTIFICATES MANAGER ====================

export interface CertificatePrefillSeed {
  seq: number;
  studentUid: string;
  studentName: string;
  programTitle: string;
  programType: CertificateProgramType;
  batchOrRef: string;
}

interface CertificatesManagerViewProps {
  adminUid: string;
  certificates: CertificateRecord[];
  prefillSeed?: CertificatePrefillSeed;
  copiedText: string | null;
  onCopy: (text: string) => void;
  onError: (msg: string) => void;
  searchSeed?: SearchSeed;
}

function getTodayDateLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const CertificatesManagerView: React.FC<CertificatesManagerViewProps> = ({
  adminUid,
  certificates,
  prefillSeed,
  copiedText,
  onCopy,
  onError,
  searchSeed,
}) => {
  const [certificateId, setCertificateId] = useState('');
  const [studentUid, setStudentUid] = useState('');
  const [studentName, setStudentName] = useState('');
  const [programType, setProgramType] =
    useState<CertificateProgramType>('live_training');
  const [programTitle, setProgramTitle] = useState(
    '1-Month Practical Mobile Hardware & Schematic Repair Training'
  );
  const [batchOrRef, setBatchOrRef] = useState('');
  const [gradeOrRemarks, setGradeOrRemarks] = useState('A+ · Practical Verified');
  const [issuedDateLabel, setIssuedDateLabel] = useState(() =>
    getTodayDateLabel()
  );
  const [issuedByName, setIssuedByName] = useState('MD Al Amin Sarkar');
  const [issuing, setIssuing] = useState(false);
  const [busyCertId, setBusyCertId] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);

  useEffect(() => {
    if (prefillSeed && prefillSeed.seq > 0) {
      setCertificateId(generateCertificateId());
      setStudentUid(prefillSeed.studentUid);
      setStudentName(prefillSeed.studentName);
      setProgramType(prefillSeed.programType);
      setProgramTitle(prefillSeed.programTitle);
      setBatchOrRef(prefillSeed.batchOrRef);
      setIssuedDateLabel(getTodayDateLabel());
    }
  }, [prefillSeed]);

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return certificates;
    return certificates.filter(
      (c) =>
        c.certificateId.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.studentUid.toLowerCase().includes(q) ||
        c.programTitle.toLowerCase().includes(q) ||
        c.batchOrRef.toLowerCase().includes(q)
    );
  }, [certificates, searchQuery]);

  const buildVerifyUrl = (certId: string) =>
    `${window.location.origin}${window.location.pathname}?cert=${encodeURIComponent(certId)}`;

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setIssuing(true);
    try {
      await issueCertificateAdmin({
        certificateId: certificateId || undefined,
        studentUid,
        studentName,
        programTitle,
        programType,
        batchOrRef,
        gradeOrRemarks,
        issuedDateLabel,
        issuedByName,
        adminUid,
      });
      setCertificateId('');
      setStudentUid('');
      setStudentName('');
      setBatchOrRef('');
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to issue certificate.'
      );
    } finally {
      setIssuing(false);
    }
  };

  const handleToggleStatus = async (c: CertificateRecord) => {
    onError('');
    setBusyCertId(c.certificateId);
    try {
      await toggleCertificateStatusAdmin(
        c.certificateId,
        c.status === 'valid' ? 'revoked' : 'valid'
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Failed to update certificate status.'
      );
    } finally {
      setBusyCertId(null);
    }
  };

  const handleDelete = async (certId: string) => {
    onError('');
    setBusyCertId(certId);
    try {
      await deleteCertificateAdmin(certId);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to delete certificate.'
      );
    } finally {
      setBusyCertId(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Growth, Tools & Certificates"
        title="Student Certificates & Verification Registry"
        description="১ মাসের লাইভ শপ ট্রেনিং বা ভিডিও কোর্স সম্পন্ন করা স্টুডেন্টদের অফিশিয়াল CERT-XXXX-XXXX সার্টিফিকেট ইস্যু করুন। স্টুডেন্ট তার Account → Certificates ট্যাব ও পাবলিক পোর্টালে প্রিন্ট করতে পারবে।"
      />

      <form
        onSubmit={handleIssue}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            Issue Official Student Certificate
          </h3>
          <button
            type="button"
            onClick={() => setCertificateId(generateCertificateId())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-800 rounded cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#0B1F4D]" />
            <span>Generate CERT ID</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Certificate ID (Auto if blank)
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.certId.max}
              value={certificateId}
              onChange={(e) => setCertificateId(e.target.value.toUpperCase())}
              placeholder="CERT-XXXX-XXXX"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Student Full Name *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.buyerName.min}
              maxLength={SCHEMA_LIMITS.buyerName.max}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g. Md. Rakibul Islam"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Student Account UID (Optional — links to My Account)
            </label>
            <input
              type="text"
              maxLength={128}
              value={studentUid}
              onChange={(e) => setStudentUid(e.target.value)}
              placeholder="Firebase UID (auto-filled from Training)"
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Program Type *
            </label>
            <select
              value={programType}
              onChange={(e) =>
                setProgramType(e.target.value as CertificateProgramType)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="live_training">1-Month Live Shop Training</option>
              <option value="video_course">Certified Video Course</option>
              <option value="hardware_diploma">
                Hardware &amp; Schematic Diploma
              </option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Program / Course Title *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.certProgramTitle.min}
              maxLength={SCHEMA_LIMITS.certProgramTitle.max}
              value={programTitle}
              onChange={(e) => setProgramTitle(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Batch / Seat Ref (Optional)
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.certBatchOrRef.max}
              value={batchOrRef}
              onChange={(e) => setBatchOrRef(e.target.value)}
              placeholder="e.g. SEAT-AB12 · Batch Dec 2025"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Grade / Assessment Remarks
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.certRemarks.max}
              value={gradeOrRemarks}
              onChange={(e) => setGradeOrRemarks(e.target.value)}
              placeholder="A+ · Practical Verified"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Issue Date Label *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.certDateLabel.min}
              maxLength={SCHEMA_LIMITS.certDateLabel.max}
              value={issuedDateLabel}
              onChange={(e) => setIssuedDateLabel(e.target.value)}
              placeholder="16 Dec 2025"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Authorized Signatory
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.buyerName.max}
              value={issuedByName}
              onChange={(e) => setIssuedByName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={issuing}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {issuing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Award className="w-4 h-4" />
            )}
            <span>Issue Official Certificate</span>
          </button>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search certificates by CERT ID, student name, UID, batch, or program..."
        totalCount={certificates.length}
        filteredCount={filteredCertificates.length}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredCertificates.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No student certificates issued yet or matching this search.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredCertificates.map((c) => {
              const busy = busyCertId === c.certificateId;
              const verifyUrl = buildVerifyUrl(c.certificateId);
              return (
                <div
                  key={c.certificateId}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <code className="font-mono font-bold text-[#0B1F4D] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded">
                        {c.certificateId}
                      </code>
                      <button
                        type="button"
                        onClick={() => onCopy(c.certificateId)}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        {copiedText === c.certificateId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>ID</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCopy(verifyUrl)}
                        className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 cursor-pointer"
                      >
                        {copiedText === verifyUrl ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Verify URL</span>
                      </button>
                      <span
                        className={`font-mono uppercase font-bold ${
                          c.status === 'valid'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900">
                      {c.studentName}{' '}
                      <span className="font-normal text-slate-500">
                        — {c.programTitle}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      Issued: <strong className="font-mono">{c.issuedDateLabel}</strong>
                      {c.batchOrRef && ` · Batch/Ref: ${c.batchOrRef}`}
                      {c.gradeOrRemarks && ` · ${c.gradeOrRemarks}`}
                      {c.studentUid && (
                        <span className="ml-2 font-mono text-[10px] text-slate-400">
                          UID: {c.studentUid.slice(0, 10)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Preview &amp; Print</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleStatus(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                    >
                      {c.status === 'valid' ? 'Revoke' : 'Restore Valid'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(c.certificateId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <PrintableCertificateModal
        certificate={previewCert}
        onClose={() => setPreviewCert(null)}
      />
    </div>
  );
};

// ==================== 3. DRIVERS, FLASH TOOLS & ISP PINOUTS MANAGER ====================

interface TechResourcesManagerViewProps {
  resources: TechResourceRecord[];
  seeding: boolean;
  onSeedStarter: () => void;
  onRefresh: () => void;
  onError: (msg: string) => void;
}

export const TechResourcesManagerView: React.FC<
  TechResourcesManagerViewProps
> = ({ resources, seeding, onSeedStarter, onRefresh, onError }) => {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TechResourceCategory>('driver');
  const [brandOrCpu, setBrandOrCpu] = useState('');
  const [versionLabel, setVersionLabel] = useState('');
  const [description, setDescription] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [accessLevel, setAccessLevel] =
    useState<TechResourceAccessLevel>('free');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.brandOrCpu.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [resources, searchQuery]);

  const resetForm = () => {
    setEditingId(undefined);
    setTitle('');
    setCategory('driver');
    setBrandOrCpu('');
    setVersionLabel('');
    setDescription('');
    setDownloadUrl('');
    setAccessLevel('free');
    setIsPublished(true);
  };

  const handleEdit = (r: TechResourceRecord) => {
    setEditingId(r.id);
    setTitle(r.title);
    setCategory(r.category);
    setBrandOrCpu(r.brandOrCpu);
    setVersionLabel(r.versionLabel);
    setDescription(r.description);
    setDownloadUrl(r.downloadUrl);
    setAccessLevel(r.accessLevel);
    setIsPublished(r.isPublished);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setSaving(true);
    try {
      await saveTechResourceAdmin({
        id: editingId,
        title,
        category,
        brandOrCpu,
        versionLabel,
        description,
        downloadUrl,
        accessLevel,
        isPublished,
      });
      resetForm();
      onRefresh();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to save resource item.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    onError('');
    setDeletingId(id);
    try {
      await deleteTechResourceAdmin(id);
      onRefresh();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Failed to delete resource item.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="Growth, Tools & Certificates"
        title="Drivers, Flash Tools & ISP Pinouts Hub"
        description="টেকনিশিয়ানদের জন্য USB Drivers (MTK, Qualcomm 9008), Flash Tools, eMMC/UFS ISP Pinouts ও Firmware ডাউনলোড লিংক পাবলিশ করুন।"
        actions={
          <button
            type="button"
            disabled={seeding}
            onClick={onSeedStarter}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
          >
            {seeding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>Load Starter Drivers &amp; Tools</span>
          </button>
        }
      />

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {editingId
              ? 'Edit Tool / Driver Entry'
              : 'Add New Driver, Flash Tool or Pinout'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-600 underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as TechResourceCategory)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="driver">USB Driver</option>
              <option value="flash_tool">Flash Tool</option>
              <option value="pinout">ISP Pinout</option>
              <option value="firmware">Firmware Archive</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Resource Title *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.techTitle.min}
              maxLength={SCHEMA_LIMITS.techTitle.max}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Qualcomm HS-USB QDLoader 9008 Driver"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Brand / CPU / Chipset *
            </label>
            <input
              type="text"
              required
              minLength={SCHEMA_LIMITS.techBrandOrCpu.min}
              maxLength={SCHEMA_LIMITS.techBrandOrCpu.max}
              value={brandOrCpu}
              onChange={(e) => setBrandOrCpu(e.target.value)}
              placeholder="e.g. MediaTek MTK / Snapdragon"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Version Label
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.techVersionLabel.max}
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
              placeholder="e.g. v5.2307 WHQL"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Access Level *
            </label>
            <select
              value={accessLevel}
              onChange={(e) =>
                setAccessLevel(e.target.value as TechResourceAccessLevel)
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              <option value="free">Free Public Access</option>
              <option value="verified_user">
                Signed-In Verified Members Only
              </option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Official Download / Drive / Pinout URL (https://...) *
            </label>
            <input
              type="url"
              required
              minLength={SCHEMA_LIMITS.techDownloadUrl.min}
              maxLength={SCHEMA_LIMITS.techDownloadUrl.max}
              value={downloadUrl}
              onChange={(e) => setDownloadUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Short Technical Description *
            </label>
            <textarea
              rows={2}
              required
              minLength={SCHEMA_LIMITS.techDescription.min}
              maxLength={SCHEMA_LIMITS.techDescription.max}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="কোন কাজের জন্য এবং কীভাবে ব্যবহার করতে হবে সংক্ষেপে লিখুন..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 accent-[#0B1F4D]"
            />
            <span>Published on Tools Hub</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wrench className="w-4 h-4" />
            )}
            <span>{editingId ? 'Update Resource' : 'Save Resource'}</span>
          </button>
        </div>
      </form>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search tools by name, CPU/brand, or category..."
        totalCount={resources.length}
        filteredCount={filteredResources.length}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredResources.map((r) => (
          <div
            key={r.id}
            className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-blue-700 uppercase font-semibold">
                  {r.category.replace('_', ' ')}
                </span>
                <span
                  className={
                    r.isPublished ? 'text-emerald-700' : 'text-slate-400'
                  }
                >
                  {r.isPublished
                    ? r.accessLevel === 'verified_user'
                      ? 'Members'
                      : 'Public'
                    : 'Draft'}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900">{r.title}</h4>
              <p className="text-xs font-mono text-slate-700">
                {r.brandOrCpu} {r.versionLabel ? `· ${r.versionLabel}` : ''}
              </p>
              <p className="text-xs text-slate-600 line-clamp-2">
                {r.description}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <a
                href={r.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Open Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleEdit(r)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={deletingId === r.id}
                  onClick={() => void handleDelete(r.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-medium rounded cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
