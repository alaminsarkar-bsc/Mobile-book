import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  findDistrictsByDivision,
  getUnionsByDistrictAndUpazila,
  getUpazilasByDistrict,
} from '../../data/bangladeshLocations';
import { formatPartsError } from '../../services/partsHubService';
import {
  createWantedRequest,
  deleteWantedRequest,
  incrementWantedResponseCount,
  updateWantedRequestStatus,
} from '../../services/partsMarketplaceExtrasService';
import {
  getCategoryLabel,
  PARTS_CATEGORIES,
  POPULAR_BRANDS,
  type PartsCategory,
  type PartsWantedRequestRecord,
} from '../../types/partsHub';

interface PartsWantedPanelProps {
  requests: PartsWantedRequestRecord[];
  currentUid: string | null;
  currentUserName: string;
  isBn: boolean;
  onRequireAuth: () => void;
  onRespondToRequest: (req: PartsWantedRequestRecord) => void;
  onNotify: (msg: string) => void;
}

export const PartsWantedPanel: React.FC<PartsWantedPanelProps> = ({
  requests,
  currentUid,
  currentUserName,
  isBn,
  onRequireAuth,
  onRespondToRequest,
  onNotify,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'' | PartsCategory>('');
  const [districtFilter, setDistrictFilter] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PartsCategory>('display');
  const [brand, setBrand] = useState('Samsung');
  const [model, setModel] = useState('');
  const [budgetMaxBdt, setBudgetMaxBdt] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [district, setDistrict] = useState('Dhaka');
  const [upazila, setUpazila] = useState('');
  const [unionName, setUnionName] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const allDistrictNames = useMemo(
    () =>
      BANGLADESH_DIVISIONS.flatMap((d) => d.districts.map((dist) => dist.nameEn)).sort(),
    []
  );
  const districts = useMemo(() => findDistrictsByDivision(division), [division]);
  const upazilas = useMemo(() => getUpazilasByDistrict(district), [district]);
  const unions = useMemo(
    () => getUnionsByDistrictAndUpazila(district, upazila),
    [district, upazila]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (categoryFilter && r.category !== categoryFilter) return false;
      if (districtFilter && r.district !== districtFilter) return false;
      if (!q) return true;
      return [r.title, r.brand, r.model, r.district, r.upazila, r.details]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [requests, search, categoryFilter, districtFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) {
      onRequireAuth();
      return;
    }
    if (title.trim().length < 4) {
      setErrorMsg(isBn ? 'পার্টসের নাম স্পষ্টভাবে লিখুন।' : 'Please enter a clear title.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await createWantedRequest({
        buyerUid: currentUid,
        buyerName: currentUserName || 'Technician',
        title,
        category,
        brand,
        model,
        budgetMaxBdt: Number(budgetMaxBdt) || 0,
        division,
        district,
        upazila,
        unionName,
        details,
      });
      setTitle('');
      setModel('');
      setBudgetMaxBdt('');
      setDetails('');
      setFormOpen(false);
      onNotify(
        isBn
          ? 'আপনার পার্টস খোঁজার রিকোয়েস্ট প্রকাশিত হয়েছে!'
          : 'Wanted request posted! Shops can respond directly.'
      );
    } catch (err) {
      setErrorMsg(
        formatPartsError(
          err,
          isBn,
          'Could not post request. Please try again.',
          'রিকোয়েস্ট পোস্ট করা যায়নি। আবার চেষ্টা করুন।'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {isBn
              ? 'পার্টস খুঁজছি — ক্রেতাদের রিকোয়েস্ট বোর্ড'
              : 'Wanted Parts — Buyer Request Board'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn
              ? 'কোনো ডিসপ্লে, মাদারবোর্ড বা IC না পেলে এখানে পোস্ট করুন — ৬৪ জেলার দোকানদাররা সরাসরি যোগাযোগ করবে।'
              : 'Looking for a rare motherboard, display, or IC? Post your budget and let shops across 64 districts reach out.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!currentUid) onRequireAuth();
            else setFormOpen((v) => !v);
          }}
          className="h-10 px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>
            {formOpen
              ? isBn
                ? 'বন্ধ করুন'
                : 'Close Form'
              : isBn
              ? 'পার্টস রিকোয়েস্ট দিন'
              : 'Post Wanted Request'}
          </span>
        </button>
      </div>

      {/* Create Wanted Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">
            {isBn ? 'আপনার কোন পার্টস দরকার?' : 'What part are you looking for?'}
          </h3>
          {errorMsg && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 break-words overflow-hidden max-w-full">
              {errorMsg}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Need Samsung A52s Original Pulled Motherboard"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PartsCategory)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {PARTS_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isBn ? c.labelBn : c.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand
              </label>
              <input
                type="text"
                list="wanted-brand-list"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg"
              />
              <datalist id="wanted-brand-list">
                {POPULAR_BRANDS.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Model / IC
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. A528B / MT6357"
                className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Max Budget (BDT ৳)
              </label>
              <input
                type="number"
                min={0}
                max={500000}
                value={budgetMaxBdt}
                onChange={(e) => setBudgetMaxBdt(e.target.value)}
                placeholder="e.g. 4500"
                className="w-full h-10 px-3 text-xs border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Division
              </label>
              <select
                value={division}
                onChange={(e) => {
                  setDivision(e.target.value);
                  const dList = findDistrictsByDivision(e.target.value);
                  setDistrict(dList[0]?.nameEn || '');
                  setUpazila('');
                  setUnionName('');
                }}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {BANGLADESH_DIVISIONS.map((d) => (
                  <option key={d.id} value={d.nameEn}>
                    {d.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                District
              </label>
              <select
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setUpazila('');
                  setUnionName('');
                }}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {districts.map((dist) => (
                  <option key={dist.nameEn} value={dist.nameEn}>
                    {dist.nameEn}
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
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">Any Upazila</option>
                {upazilas.map((u) => (
                  <option key={u.id} value={u.nameEn}>
                    {u.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Union / Ward
              </label>
              <select
                value={unionName}
                disabled={!upazila || unions.length === 0}
                onChange={(e) => setUnionName(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg disabled:bg-slate-50"
              >
                <option value="">Any Union</option>
                {unions.map((un) => (
                  <option key={un.id} value={un.nameEn}>
                    {un.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Condition / Courier Details
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Write preferred condition, warranty expectations, courier options..."
                className="w-full p-3 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-5 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isBn ? 'রিকোয়েস্ট পোস্ট করুন' : 'Publish Request'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBn ? 'মডেল বা পার্টস খুঁজুন...' : 'Search requested models or ICs...'}
            className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as '' | PartsCategory)}
          className="h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg"
        >
          <option value="">All Categories</option>
          {PARTS_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {isBn ? c.labelBn : c.labelEn}
            </option>
          ))}
        </select>
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="h-10 px-3 text-xs bg-white border border-slate-300 rounded-lg"
        >
          <option value="">All 64 Districts</option>
          {allDistrictNames.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Request Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-14 text-center text-xs text-slate-500">
          {isBn
            ? 'এখনও কোনো রিকোয়েস্ট নেই। প্রথম পার্টস রিকোয়েস্টটি আপনিই দিন!'
            : 'No open wanted requests right now. Post one to notify verified shops!'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((req) => {
            const isMine = Boolean(currentUid && currentUid === req.buyerUid);
            return (
              <div
                key={req.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-emerald-700">
                      {getCategoryLabel(req.category, isBn)}
                      {req.model ? ` · ${req.model}` : ''}
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                      {req.title}
                    </h3>
                  </div>
                  {req.budgetMaxBdt > 0 && (
                    <span className="text-xs font-bold text-[#0B1F4D] bg-slate-100 px-2.5 py-1 rounded tabular-nums shrink-0">
                      Max ৳{req.budgetMaxBdt.toLocaleString()}
                    </span>
                  )}
                </div>

                {req.details && (
                  <p className="text-xs text-slate-600 line-clamp-2">{req.details}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 mt-auto text-xs">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {[req.upazila, req.district].filter(Boolean).join(', ')} ·{' '}
                    {req.buyerName} ·{' '}
                    <span className="tabular-nums">{req.responsesCount} offers</span>
                  </span>

                  {isMine ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void updateWantedRequestStatus(req.id, 'fulfilled')}
                        className="h-7 px-2.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Found</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteWantedRequest(req.id)}
                        className="h-7 w-7 rounded border border-rose-200 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                        aria-label="Delete request"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUid) {
                          onRequireAuth();
                          return;
                        }
                        void incrementWantedResponseCount(req.id);
                        onRespondToRequest(req);
                      }}
                      className="h-8 px-3 rounded-md bg-[#0B1F4D] hover:bg-[#132f73] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>{isBn ? 'আমার কাছে আছে' : 'I Have This Part'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
