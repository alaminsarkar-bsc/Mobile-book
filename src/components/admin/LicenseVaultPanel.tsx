import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Loader2,
  Plus,
  RotateCcw,
  ShieldOff,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  addProductLicensesBulkAdmin,
  deleteProductLicenseAdmin,
  updateProductLicenseStatusAdmin,
} from '../../services/storeService';
import {
  SCHEMA_LIMITS,
  type ProductLicenseRecord,
  type ProductLicenseStatus,
  type ProductServerLinkRecord,
  type StoreProductRecord,
} from '../../types/bookStore';
import { AdminSearchBar, AdminSubjectHeader } from './AdminShared';

interface LicenseVaultPanelProps {
  adminUid: string;
  storeProducts: StoreProductRecord[];
  productLicenses: ProductLicenseRecord[];
  productServerLinks: Record<string, ProductServerLinkRecord>;
  onSaveProductServerLink: (params: {
    product: StoreProductRecord;
    softwareVersion: string;
    serverDownloadUrl: string;
    downloadNote: string;
  }) => Promise<void>;
  onOpenShopCatalog?: () => void;
  copiedText: string | null;
  onCopy: (text: string) => void;
  onError: (msg: string) => void;
  searchSeed?: { text: string; seq: number };
}

export const LicenseVaultPanel: React.FC<LicenseVaultPanelProps> = ({
  adminUid,
  storeProducts,
  productLicenses,
  productServerLinks,
  onSaveProductServerLink,
  onOpenShopCatalog,
  copiedText,
  onCopy,
  onError,
  searchSeed,
}) => {
  const softwareProducts = useMemo(
    () =>
      storeProducts.filter(
        (p) =>
          p.productCategory === 'software_license' ||
          p.deliveryType !== 'courier'
      ),
    [storeProducts]
  );

  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => softwareProducts[0]?.id ?? storeProducts[0]?.id ?? ''
  );
  const [rawLicenseLines, setRawLicenseLines] = useState('');
  const [batchNote, setBatchNote] = useState('');
  const [addingKeys, setAddingKeys] = useState(false);
  const [addedBanner, setAddedBanner] = useState('');
  const [busyLicenseId, setBusyLicenseId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (searchSeed && searchSeed.seq > 0) {
      setSearchQuery(searchSeed.text);
    }
  }, [searchSeed]);
  const [statusFilter, setStatusFilter] = useState<'all' | ProductLicenseStatus>(
    'all'
  );
  const [productFilter, setProductFilter] = useState<string>('all');

  const activeProductId =
    selectedProductId || softwareProducts[0]?.id || storeProducts[0]?.id || '';

  const activeProduct = useMemo(
    () => storeProducts.find((p) => p.id === activeProductId) ?? null,
    [storeProducts, activeProductId]
  );

  const [serverVersionDraft, setServerVersionDraft] = useState('');
  const [serverUrlDraft, setServerUrlDraft] = useState('');
  const [serverNoteDraft, setServerNoteDraft] = useState('');
  const [savingServerLink, setSavingServerLink] = useState(false);
  const [serverLinkSavedBanner, setServerLinkSavedBanner] = useState('');
  const [serverLinkError, setServerLinkError] = useState('');

  useEffect(() => {
    if (!activeProductId) {
      setServerVersionDraft('');
      setServerUrlDraft('');
      setServerNoteDraft('');
      return;
    }
    const linked = productServerLinks[activeProductId];
    setServerVersionDraft(
      activeProduct?.softwareVersion ?? linked?.softwareVersion ?? ''
    );
    setServerUrlDraft(linked?.serverDownloadUrl ?? '');
    setServerNoteDraft(linked?.downloadNote ?? '');
    setServerLinkError('');
  }, [activeProductId, activeProduct, productServerLinks]);

  const countsByStatus = useMemo(() => {
    let available = 0;
    let assigned = 0;
    let revoked = 0;
    for (const lic of productLicenses) {
      if (lic.status === 'available') available += 1;
      else if (lic.status === 'assigned') assigned += 1;
      else revoked += 1;
    }
    return { available, assigned, revoked };
  }, [productLicenses]);

  const stockSummaryByProduct = useMemo(() => {
    const map = new Map<
      string,
      { title: string; available: number; assigned: number }
    >();
    for (const p of storeProducts) {
      if (p.productCategory === 'software_license' || p.deliveryType !== 'courier') {
        map.set(p.id, { title: p.title, available: 0, assigned: 0 });
      }
    }
    for (const lic of productLicenses) {
      const current = map.get(lic.productId) ?? {
        title: lic.productTitle,
        available: 0,
        assigned: 0,
      };
      if (lic.status === 'available') current.available += 1;
      if (lic.status === 'assigned') current.assigned += 1;
      map.set(lic.productId, current);
    }
    return Array.from(map.entries());
  }, [storeProducts, productLicenses]);

  const filteredLicenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return productLicenses.filter((lic) => {
      if (statusFilter !== 'all' && lic.status !== statusFilter) return false;
      if (productFilter !== 'all' && lic.productId !== productFilter) return false;
      if (!q) return true;
      return (
        lic.licenseKey.toLowerCase().includes(q) ||
        lic.productTitle.toLowerCase().includes(q) ||
        lic.note.toLowerCase().includes(q) ||
        lic.assignedBuyerEmail.toLowerCase().includes(q) ||
        lic.assignedBuyerUid.toLowerCase().includes(q) ||
        lic.assignedOrderId.toLowerCase().includes(q)
      );
    });
  }, [productLicenses, statusFilter, productFilter, searchQuery]);

  const handleAddLicenses = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setAddedBanner('');

    const targetProduct = storeProducts.find((p) => p.id === activeProductId);
    if (!targetProduct) {
      onError(
        'আগে Shop & Software ট্যাব থেকে অন্তত ১টি সফটওয়্যার প্রোডাক্ট যোগ করুন বা স্টার্টার ক্যাটালগ লোড করুন।'
      );
      return;
    }

    setAddingKeys(true);
    try {
      const count = await addProductLicensesBulkAdmin({
        productId: targetProduct.id,
        productTitle: targetProduct.title,
        rawLines: rawLicenseLines,
        note: batchNote,
        adminUid,
      });
      setRawLicenseLines('');
      setBatchNote('');
      setAddedBanner(
        `${count}টি নতুন Digital License Key "${targetProduct.title}" ভল্টে সংরক্ষিত হয়েছে। পেমেন্ট সফল হলে অর্ডার থেকে ১-ক্লিকেই কাস্টমারের অ্যাকাউন্টে পাঠানো যাবে।`
      );
      setTimeout(() => setAddedBanner(''), 5000);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Could not add license keys to vault.'
      );
    } finally {
      setAddingKeys(false);
    }
  };

  const handleSaveSelectedServerLink = async (e: React.FormEvent) => {
    e.preventDefault();
    onError('');
    setServerLinkError('');
    setServerLinkSavedBanner('');
    if (!activeProduct) {
      setServerLinkError(
        'আগে Shop & Software Catalog থেকে অন্তত ১টি প্রোডাক্ট যোগ করুন।'
      );
      return;
    }
    const cleanUrl = serverUrlDraft.trim();
    if (cleanUrl && !cleanUrl.startsWith('https://')) {
      setServerLinkError(
        'Own-server software download URL অবশ্যই https:// দিয়ে শুরু হতে হবে।'
      );
      return;
    }
    setSavingServerLink(true);
    try {
      await onSaveProductServerLink({
        product: activeProduct,
        softwareVersion: serverVersionDraft,
        serverDownloadUrl: cleanUrl,
        downloadNote: serverNoteDraft,
      });
      setServerLinkSavedBanner(
        cleanUrl
          ? `"${activeProduct.title}" এর ভার্সন ও নিজস্ব সার্ভার ডাউনলোড লিংক সেভ হয়েছে।`
          : `"${activeProduct.title}" এর ভার্সন আপডেট হয়েছে।`
      );
      setTimeout(() => setServerLinkSavedBanner(''), 5000);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save own-server download link.';
      setServerLinkError(msg);
      onError(msg);
    } finally {
      setSavingServerLink(false);
    }
  };

  const handleStatusChange = async (
    lic: ProductLicenseRecord,
    nextStatus: ProductLicenseStatus
  ) => {
    onError('');
    setBusyLicenseId(lic.id);
    try {
      await updateProductLicenseStatusAdmin(lic.id, nextStatus);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Could not update license status.'
      );
    } finally {
      setBusyLicenseId(null);
    }
  };

  const handleDelete = async (licenseId: string) => {
    onError('');
    setBusyLicenseId(licenseId);
    try {
      await deleteProductLicenseAdmin(licenseId);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Could not delete license key.'
      );
    } finally {
      setBusyLicenseId(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminSubjectHeader
        subjectGroup="E-Commerce · Digital Fulfillment"
        title="Instant Digital License Key Vault"
        description="এখানে আগে থেকেই আপনার UnlockTool, Borneo, Chimera বা অন্যান্য সফটওয়্যার লাইসেন্স কী / লগইন পেস্ট করে জমা রাখুন। কাস্টমারের পেমেন্ট সফল হলে Orders থেকে ১-ক্লিকেই ভল্ট কী বা কাস্টম লাইসেন্স তার অ্যাকাউন্টে (My Orders & Licenses) শো করবে।"
        actions={
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
            <span className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-semibold">
              Available: {countsByStatus.available}
            </span>
            <span className="px-2.5 py-1.5 bg-blue-50 border border-blue-200 text-blue-800 rounded font-semibold">
              Delivered: {countsByStatus.assigned}
            </span>
            <span className="px-2.5 py-1.5 bg-slate-100 border border-slate-200 text-slate-700 rounded font-semibold">
              Revoked: {countsByStatus.revoked}
            </span>
          </div>
        }
      />

      {/* Per-product stock strip */}
      {stockSummaryByProduct.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stockSummaryByProduct.map(([prodId, info]) => (
            <button
              key={prodId}
              type="button"
              onClick={() => {
                setSelectedProductId(prodId);
                setProductFilter(productFilter === prodId ? 'all' : prodId);
              }}
              className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                productFilter === prodId
                  ? 'bg-blue-50/70 border-blue-400'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="block text-xs font-bold text-slate-900 truncate">
                {info.title}
              </span>
              <div className="flex items-center gap-3 mt-1.5 text-[11px] font-mono tabular-nums">
                <span className="text-emerald-700 font-semibold">
                  Stock: {info.available}
                </span>
                <span className="text-slate-500">Sold: {info.assigned}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Paste Digital Licenses Form */}
      <form
        onSubmit={handleAddLicenses}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#0B1F4D]" />
            <h3 className="text-sm font-bold text-slate-900">
              Paste &amp; Add Digital Licenses (1 Key or Credentials per Line)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Admin-Only Encrypted Vault
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Target Software / Shop Product *
            </label>
            <select
              required
              value={activeProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              {storeProducts.length === 0 && (
                <option value="">No shop products found (Create one first)</option>
              )}
              {storeProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · ৳{p.priceBdt.toLocaleString()} (
                  {p.productCategory === 'software_license'
                    ? 'Software'
                    : 'Hardware'}
                  )
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Batch Label / Activation Guide Note (Optional)
            </label>
            <input
              type="text"
              maxLength={SCHEMA_LIMITS.licenseNote.max}
              value={batchNote}
              onChange={(e) => setBatchNote(e.target.value)}
              placeholder="e.g. 12 Months Official Key · Login at unlocktool.net"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Paste License Keys / Logins (প্রতি লাইনে ১টি করে কী বা ইউজার|পাসওয়ার্ড) *
            </label>
            <textarea
              rows={4}
              required
              value={rawLicenseLines}
              onChange={(e) => setRawLicenseLines(e.target.value)}
              placeholder={
                'UNLK-9482-AA71-8890\nBORNEO-KEY-X882-9910-MM21\nuser@gmail.com | Pass#12345 | LicenseKey-XYZ'
              }
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/25"
            />
          </div>
        </div>

        {addedBanner && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded px-3.5 py-2.5 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{addedBanner}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={addingKeys || storeProducts.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
          >
            {addingKeys ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>Save Licenses to Vault</span>
          </button>
        </div>
      </form>

      {/* Own-Server Specific Version & Download Link Editor for Selected Product */}
      {activeProduct && (
        <form
          onSubmit={handleSaveSelectedServerLink}
          className="bg-blue-50/60 border border-blue-200 rounded-lg p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0B1F4D] flex items-center gap-2">
                <Download className="w-4 h-4" />
                <span>
                  Specific Software Version &amp; Own Server Download Link ·{' '}
                  <span className="underline">{activeProduct.title}</span>
                </span>
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                উপরের ড্রপডাউন থেকে যে সফটওয়্যার সিলেক্ট করবেন, তার নির্দিষ্ট ভার্সন ও
                আপনার নিজস্ব সার্ভারের ডাউনলোড লিংক এখান থেকেই সেভ করতে পারবেন। অর্ডার
                ডেলিভারির সময় লাইসেন্স কী-এর সাথে এই লিংকটিও ক্রেতার My Orders-এ যুক্ত
                হবে।
              </p>
            </div>
            {onOpenShopCatalog && (
              <button
                type="button"
                onClick={onOpenShopCatalog}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-300 text-[#0B1F4D] hover:bg-blue-100/60 text-xs font-semibold rounded cursor-pointer shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Post New Software Product</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Specific Software Version
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.softwareVersion.max}
                value={serverVersionDraft}
                onChange={(e) => setServerVersionDraft(e.target.value)}
                placeholder="e.g. v2026.04.12 (Win 10/11 x64)"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Own Server HTTPS Download Link (Private · Buyers Only)
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.deliveredDownloadUrl.max}
                value={serverUrlDraft}
                onChange={(e) => {
                  setServerUrlDraft(e.target.value);
                  if (serverLinkError) setServerLinkError('');
                }}
                placeholder="https://files.yourdomain.com/software/Setup-v2026.zip"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Extract / Password / Setup Instructions (Optional)
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.downloadNote.max}
                value={serverNoteDraft}
                onChange={(e) => setServerNoteDraft(e.target.value)}
                placeholder="e.g. ZIP Password: alamin2026 · Run as Administrator"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {serverLinkError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium rounded px-3.5 py-2">
              {serverLinkError}
            </div>
          )}

          {serverLinkSavedBanner && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium rounded px-3.5 py-2 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{serverLinkSavedBanner}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingServerLink}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {savingServerLink ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Save Version &amp; Own Server Link</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search by license key, product title, buyer email, UID, or order ID..."
        totalCount={productLicenses.length}
        filteredCount={filteredLicenses.length}
        rightSlot={
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'available', 'assigned', 'revoked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-[11px] font-mono uppercase font-semibold rounded border cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      />

      {/* Vault Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">License Key / Credentials</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assigned Buyer &amp; Order</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredLicenses.map((lic) => {
                const busy = busyLicenseId === lic.id;
                return (
                  <tr key={lic.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">
                        {lic.productTitle}
                      </span>
                      {lic.note && (
                        <span className="text-[11px] text-slate-500 block">
                          {lic.note}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 max-w-xs sm:max-w-sm">
                        <code className="font-mono text-xs font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-1 rounded break-all">
                          {lic.licenseKey}
                        </code>
                        <button
                          type="button"
                          onClick={() => onCopy(lic.licenseKey)}
                          className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                          title="Copy key"
                        >
                          {copiedText === lic.licenseKey ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs uppercase font-bold">
                      <span
                        className={
                          lic.status === 'available'
                            ? 'text-emerald-700'
                            : lic.status === 'assigned'
                            ? 'text-blue-700'
                            : 'text-rose-700'
                        }
                      >
                        {lic.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {lic.assignedBuyerEmail ? (
                        <div>
                          <span className="font-medium text-slate-900 block break-all">
                            {lic.assignedBuyerEmail}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            Order #{lic.assignedOrderId.slice(0, 8).toUpperCase()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 font-mono">
                          Unassigned (In Stock)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {lic.status === 'available' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleStatusChange(lic, 'revoked')
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-amber-300 text-amber-800 hover:bg-amber-50 rounded cursor-pointer"
                          >
                            <ShieldOff className="w-3 h-3" />
                            <span>Revoke</span>
                          </button>
                        )}
                        {lic.status === 'revoked' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleStatusChange(lic, 'available')
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-emerald-300 text-emerald-800 hover:bg-emerald-50 rounded cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(lic.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-rose-300 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredLicenses.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-sm text-slate-500"
                  >
                    No digital licenses match this filter or search query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
