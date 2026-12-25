import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Loader2,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { lookupCertificateById } from '../services/storeService';
import type { CertificateRecord } from '../types/bookStore';
import { QuickShareLinkButton } from './QuickShareLinkButton';

interface PrintableCertificateModalProps {
  certificate: CertificateRecord | null;
  onClose: () => void;
}

export const PrintableCertificateModal: React.FC<
  PrintableCertificateModalProps
> = ({ certificate, onClose }) => {
  if (!certificate) return null;

  const programBadge =
    certificate.programType === 'live_training'
      ? '1-Month Practical Shop Training'
      : certificate.programType === 'video_course'
      ? 'Certified Online Course'
      : 'Hardware & Schematic Diploma';

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Official Academy Certificate"
    >
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden my-auto print:shadow-none print:rounded-none print:max-w-none">
        <div className="bg-[#0B1F4D] text-white px-5 py-3.5 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider">
            <Award className="w-4 h-4 text-amber-300" />
            <span>Official Certificate · {certificate.certificateId}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate"
              className="p-1.5 rounded-md text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Certificate Artwork */}
        <div className="p-6 sm:p-10 bg-white">
          <div className="border-8 border-double border-[#0B1F4D] rounded-lg p-6 sm:p-10 text-center relative bg-gradient-to-b from-slate-50/70 to-white space-y-6">
            <div className="flex flex-col items-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-[#0B1F4D] text-amber-300 flex items-center justify-center shadow-md">
                <Award className="w-8 h-8" />
              </div>
              <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-blue-700 font-bold">
                Al Amin Hardware &amp; Software Academy
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F4D] tracking-tight">
                CERTIFICATE OF COMPLETION
              </h2>
              <span className="inline-block px-3 py-0.5 bg-blue-50 border border-blue-200 rounded text-[11px] font-mono font-semibold text-blue-900 uppercase">
                {programBadge}
              </span>
            </div>

            <div className="space-y-2 py-2">
              <p className="text-xs uppercase tracking-widest text-slate-500">
                This is proudly presented to
              </p>
              <p className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-sans border-b-2 border-amber-400 inline-block px-6 pb-1">
                {certificate.studentName}
              </p>
            </div>

            <div className="max-w-xl mx-auto space-y-2 text-sm text-slate-700 leading-relaxed">
              <p>
                for successfully completing the practical and technical curriculum of
              </p>
              <p className="text-base sm:text-lg font-bold text-[#0B1F4D]">
                {certificate.programTitle}
              </p>
              {(certificate.batchOrRef || certificate.gradeOrRemarks) && (
                <p className="text-xs font-mono text-slate-600">
                  {certificate.batchOrRef && `Batch / Ref: ${certificate.batchOrRef}`}
                  {certificate.batchOrRef && certificate.gradeOrRemarks && ' · '}
                  {certificate.gradeOrRemarks &&
                    `Assessment: ${certificate.gradeOrRemarks}`}
                </p>
              )}
            </div>

            {certificate.status === 'revoked' && (
              <div className="bg-rose-50 border border-rose-300 text-rose-800 px-4 py-2 rounded text-xs font-mono font-bold uppercase inline-block">
                Notice: This Certificate ID has been revoked
              </div>
            )}

            <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end text-xs">
              <div className="sm:text-left">
                <p className="font-mono font-bold text-slate-900">
                  {certificate.issuedDateLabel}
                </p>
                <p className="text-slate-500">Date of Issuance</p>
              </div>
              <div className="flex flex-col items-center">
                <ShieldCheck className="w-7 h-7 text-emerald-700 mb-1" />
                <p className="font-mono font-bold text-slate-900">
                  {certificate.certificateId}
                </p>
                <p className="text-[10px] text-slate-500">
                  Verified Digital Credential
                </p>
              </div>
              <div className="sm:text-right">
                <p className="font-bold text-slate-900 font-sans text-sm">
                  {certificate.issuedByName}
                </p>
                <p className="text-slate-500">Founder &amp; Lead Instructor</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface CertificatePortalViewProps {
  initialCertId?: string;
  onBackToCatalog: () => void;
  referrerUid?: string;
}

export const CertificatePortalView: React.FC<CertificatePortalViewProps> = ({
  initialCertId,
  onBackToCatalog,
  referrerUid,
}) => {
  const [certInput, setCertInput] = useState(initialCertId || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultCert, setResultCert] = useState<CertificateRecord | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const runLookup = async (idToLookup: string) => {
    setErrorMsg('');
    setResultCert(null);
    setLoading(true);
    try {
      const res = await lookupCertificateById(idToLookup);
      if (!res.found || !res.certificate) {
        setErrorMsg(res.reason || 'Certificate not found.');
      } else {
        setResultCert(res.certificate);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to verify certificate.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId && initialCertId.trim()) {
      setCertInput(initialCertId.trim().toUpperCase());
      void runLookup(initialCertId.trim());
    }
  }, [initialCertId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(certInput);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-700 font-bold">
              Official Credential Registry
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Verify Academy Certificate
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              ১ মাসের লাইভ ট্রেনিং বা অনলাইন কোর্স সম্পন্ন করা স্টুডেন্টের Certificate ID (যেমন{' '}
              <code className="font-mono font-semibold text-[#0B1F4D]">
                CERT-XXXX-XXXX
              </code>
              ) দিয়ে সত্যতা যাচাই ও প্রিন্ট করুন।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            <QuickShareLinkButton
              variant="light"
              pathQuery="?view=certificates"
              title="Verify Academy Certificate — Al Amin Hardware Academy"
              subtitle="অফিশিয়াল সার্টিফিকেট যাচাই ও প্রিন্ট পোর্টাল"
              badge="SHARE CERTIFICATE PORTAL"
              referrerUid={referrerUid}
            />
            <button
              type="button"
              onClick={onBackToCatalog}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 flex flex-col sm:flex-row gap-3 max-w-2xl"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={certInput}
              onChange={(e) => setCertInput(e.target.value.toUpperCase())}
              placeholder="Enter Certificate ID (e.g. CERT-AB12-CD34)"
              className="w-full pl-10 pr-4 py-3 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-lg cursor-pointer shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>Verify ID</span>
          </button>
        </form>

        {errorMsg && (
          <div className="mt-5 flex items-start gap-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-4 text-sm max-w-2xl">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{errorMsg}</p>
          </div>
        )}

        {resultCert && (
          <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {resultCert.status === 'valid' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-rose-600" />
                )}
                <span
                  className={`font-mono text-xs font-bold uppercase ${
                    resultCert.status === 'valid'
                      ? 'text-emerald-800'
                      : 'text-rose-800'
                  }`}
                >
                  {resultCert.status === 'valid'
                    ? 'Verified Authentic Certificate'
                    : 'Revoked Certificate'}
                </span>
              </div>
              <code className="px-2.5 py-1 bg-white border border-slate-300 rounded font-mono text-xs font-bold text-[#0B1F4D]">
                {resultCert.certificateId}
              </code>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-white border border-slate-200 rounded-lg p-4">
              <div>
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  Student Name
                </p>
                <p className="font-bold text-slate-900">{resultCert.studentName}</p>
              </div>
              <div>
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  Issue Date
                </p>
                <p className="font-semibold text-slate-900">
                  {resultCert.issuedDateLabel}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  Completed Program
                </p>
                <p className="font-bold text-[#0B1F4D]">
                  {resultCert.programTitle}
                </p>
              </div>
              {resultCert.batchOrRef && (
                <div>
                  <p className="text-[11px] font-mono uppercase text-slate-500">
                    Batch / Reference
                  </p>
                  <p className="font-mono text-slate-700">{resultCert.batchOrRef}</p>
                </div>
              )}
              {resultCert.gradeOrRemarks && (
                <div>
                  <p className="text-[11px] font-mono uppercase text-slate-500">
                    Grade / Remarks
                  </p>
                  <p className="text-slate-700">{resultCert.gradeOrRemarks}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowPrintModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>View &amp; Print Official Certificate</span>
              </button>
              <QuickShareLinkButton
                variant="compact"
                pathQuery={`?cert=${encodeURIComponent(resultCert.certificateId)}`}
                title={`${resultCert.studentName} — ${resultCert.programTitle}`}
                subtitle={`Verified Certificate ID: ${resultCert.certificateId}`}
                badge="SHARE CERTIFICATE"
                shareMessage={`Al Amin Hardware Academy ভেরিফাইড সার্টিফিকেট (${resultCert.certificateId}) দেখুন:`}
                referrerUid={referrerUid}
                label="সার্টিফিকেট শেয়ার"
                className="min-h-[42px]"
              />
            </div>
          </div>
        )}
      </div>

      <PrintableCertificateModal
        certificate={showPrintModal ? resultCert : null}
        onClose={() => setShowPrintModal(false)}
      />
    </div>
  );
};
