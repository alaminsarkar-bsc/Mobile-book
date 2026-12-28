import React, { useMemo, useState } from 'react';
import { ChevronRight, Globe2, MapPin, Search, X, ArrowLeft } from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  getAdminHierarchyTotals,
  getUnionsByDistrictAndUpazila,
  getUpazilasByDistrict,
  searchBangladeshLocations,
  TOP_MOBILE_MARKETS,
  type BdDistrict,
  type BdDivision,
} from '../../data/bangladeshLocations';

export interface SelectedLocationFilter {
  division: string; // '' = All Bangladesh
  district: string; // '' = All districts in division
  upazila: string; // '' = All upazilas/thanas in district
  unionName: string; // '' = All unions/wards in upazila
  area: string; // '' = All market areas
}

interface PartsLocationModalProps {
  open: boolean;
  onClose: () => void;
  selected: SelectedLocationFilter;
  listingCountsByDivision: Record<string, number>;
  listingCountsByDistrict: Record<string, number>;
  onSelect: (loc: SelectedLocationFilter) => void;
}

export const PartsLocationModal: React.FC<PartsLocationModalProps> = ({
  open,
  onClose,
  selected,
  listingCountsByDivision,
  listingCountsByDistrict,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [activeDivision, setActiveDivision] = useState<BdDivision | null>(() => {
    if (!selected.division) return null;
    return BANGLADESH_DIVISIONS.find((d) => d.nameEn === selected.division) || null;
  });
  const [activeDistrict, setActiveDistrict] = useState<BdDistrict | null>(() => {
    if (!selected.division || !selected.district) return null;
    const div = BANGLADESH_DIVISIONS.find((d) => d.nameEn === selected.division);
    return div?.districts.find((d) => d.nameEn === selected.district) || null;
  });
  const [activeUpazila, setActiveUpazila] = useState<string>(selected.upazila || '');

  const totals = useMemo(() => getAdminHierarchyTotals(), []);

  const searchResults = useMemo(() => {
    return searchBangladeshLocations(query, listingCountsByDistrict, 40);
  }, [query, listingCountsByDistrict]);

  const upazilas = useMemo(() => {
    if (!activeDistrict) return [];
    return getUpazilasByDistrict(activeDistrict.nameEn);
  }, [activeDistrict]);

  const unions = useMemo(() => {
    if (!activeDistrict || !activeUpazila) return [];
    return getUnionsByDistrictAndUpazila(activeDistrict.nameEn, activeUpazila);
  }, [activeDistrict, activeUpazila]);

  if (!open) return null;

  const choose = (loc: SelectedLocationFilter) => {
    onSelect(loc);
    setQuery('');
    onClose();
  };

  const resetDrill = () => {
    setActiveUpazila('');
    setActiveDistrict(null);
    setActiveDivision(null);
  };

  const levelBadgeLabel = (level: 'district' | 'upazila' | 'union' | 'market') => {
    if (level === 'market') return 'Market';
    if (level === 'union') return 'Union / Thana';
    if (level === 'upazila') return 'Upazila / Thana';
    return 'District';
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl bg-white sm:rounded-xl rounded-t-2xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Select Location Across Bangladesh
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {totals.divisions} Divisions · {totals.districts} Districts · {totals.upazilas} Upazilas/Thanas · {totals.unions.toLocaleString()} Unions
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location selector"
            className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search district, upazila, thana, union or market (EN / বাংলা)..."
              className="w-full h-10 pl-10 pr-4 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/20 focus:border-[#0B1F4D] text-slate-900"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {query.trim() ? (
            <div className="space-y-1">
              {searchResults.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No matching district, upazila, thana, or union found for &ldquo;{query}&rdquo;.
                </p>
              ) : (
                searchResults.map((res, idx) => {
                  const primaryText = res.area
                    ? `${res.area}, ${res.district}`
                    : res.unionName
                    ? `${res.unionName} (${res.unionBn})`
                    : res.upazila
                    ? `${res.upazila} (${res.upazilaBn})`
                    : `${res.district} (${res.districtBn})`;
                  const subText = res.unionName
                    ? `${res.upazila}, ${res.district}, ${res.division}`
                    : res.upazila
                    ? `${res.district}, ${res.division} Division`
                    : `${res.division} Division`;
                  return (
                    <button
                      key={`${res.level}-${res.district}-${res.upazila}-${res.unionName}-${res.area}-${idx}`}
                      type="button"
                      onClick={() =>
                        choose({
                          division: res.division,
                          district: res.district,
                          upazila: res.upazila,
                          unionName: res.unionName,
                          area: res.area,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {primaryText}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {levelBadgeLabel(res.level)} · {subText}
                        </p>
                      </div>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        {res.count} ads
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            <>
              {/* All Bangladesh shortcut */}
              <button
                type="button"
                onClick={() =>
                  choose({
                    division: '',
                    district: '',
                    upazila: '',
                    unionName: '',
                    area: '',
                  })
                }
                className={`w-full px-4 py-3 rounded-lg border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  !selected.division
                    ? 'border-[#0B1F4D] bg-[#0B1F4D]/5 text-[#0B1F4D]'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Globe2 className="w-4 h-4 shrink-0" />
                  <span className="text-sm font-semibold">All of Bangladesh</span>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {totals.districts} Districts · {totals.upazilas} Thanas
                </span>
              </button>

              {/* Popular Repair Markets */}
              {!activeDivision && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2.5">
                    Popular Mobile Repair Markets
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {TOP_MOBILE_MARKETS.map((m) => (
                      <button
                        key={m.label}
                        type="button"
                        onClick={() =>
                          choose({
                            division: m.division,
                            district: m.district,
                            upazila: '',
                            unionName: '',
                            area: m.area,
                          })
                        }
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                          selected.area === m.area && selected.district === m.district
                            ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Breadcrumb navigation when drilling down */}
              {activeDivision && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    onClick={resetDrill}
                    className="inline-flex items-center gap-1 font-semibold text-[#0B1F4D] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Divisions</span>
                  </button>
                  <span className="text-slate-400">/</span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDistrict(null);
                      setActiveUpazila('');
                    }}
                    className={`cursor-pointer hover:underline ${
                      !activeDistrict ? 'font-bold text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    {activeDivision.nameEn}
                  </button>
                  {activeDistrict && (
                    <>
                      <span className="text-slate-400">/</span>
                      <button
                        type="button"
                        onClick={() => setActiveUpazila('')}
                        className={`cursor-pointer hover:underline ${
                          !activeUpazila ? 'font-bold text-slate-900' : 'text-slate-600'
                        }`}
                      >
                        {activeDistrict.nameEn}
                      </button>
                    </>
                  )}
                  {activeUpazila && (
                    <>
                      <span className="text-slate-400">/</span>
                      <span className="font-bold text-slate-900">{activeUpazila}</span>
                    </>
                  )}
                </div>
              )}

              {/* Step 1: Pick Division */}
              {!activeDivision && (
                <div className="pt-1 border-t border-slate-200">
                  <p className="text-xs font-semibold text-slate-500 mb-2.5">
                    Select Division (বিভাগ নির্বাচন করুন)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {BANGLADESH_DIVISIONS.map((div) => {
                      const count = listingCountsByDivision[div.nameEn] || 0;
                      return (
                        <button
                          key={div.id}
                          type="button"
                          onClick={() => {
                            setActiveDivision(div);
                            setActiveDistrict(null);
                            setActiveUpazila('');
                          }}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#0B1F4D] hover:bg-slate-50 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <span className="text-sm font-semibold text-slate-900">
                              {div.nameEn}
                            </span>
                            <span className="text-xs text-slate-500 ml-1.5">
                              {div.nameBn}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-xs text-slate-400 tabular-nums">
                              {count}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 2: Pick District inside Division */}
              {activeDivision && !activeDistrict && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      choose({
                        division: activeDivision.nameEn,
                        district: '',
                        upazila: '',
                        unionName: '',
                        area: '',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg text-left text-sm font-semibold text-[#0B1F4D] bg-blue-50/70 hover:bg-blue-100/70 transition-colors cursor-pointer"
                  >
                    All of {activeDivision.nameEn} Division ({activeDivision.nameBn})
                  </button>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
                    {activeDivision.districts.map((dist) => {
                      const count = listingCountsByDistrict[dist.nameEn] || 0;
                      return (
                        <button
                          key={dist.nameEn}
                          type="button"
                          onClick={() => {
                            setActiveDistrict(dist);
                            setActiveUpazila('');
                          }}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#0B1F4D] hover:bg-slate-50 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                        >
                          <span className="text-sm flex items-center gap-1.5 min-w-0 truncate">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-medium text-slate-900 truncate">
                              {dist.nameEn}
                            </span>
                            <span className="text-xs text-slate-400 truncate">
                              {dist.nameBn}
                            </span>
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-xs text-slate-400 tabular-nums">
                              {count}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 3: Pick Upazila / Thana inside District */}
              {activeDivision && activeDistrict && !activeUpazila && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      choose({
                        division: activeDivision.nameEn,
                        district: activeDistrict.nameEn,
                        upazila: '',
                        unionName: '',
                        area: '',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg text-left text-sm font-semibold text-[#0B1F4D] bg-blue-50/70 hover:bg-blue-100/70 transition-colors cursor-pointer"
                  >
                    All of {activeDistrict.nameEn} District ({activeDistrict.nameBn})
                  </button>
                  <p className="text-xs font-semibold text-slate-500 pt-1">
                    Upazila / Thana ({upazilas.length}) — উপজেলা / থানা নির্বাচন করুন
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[320px] overflow-y-auto pr-1">
                    {upazilas.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setActiveUpazila(u.nameEn)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-[#0B1F4D] hover:bg-slate-50 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                      >
                        <span className="text-sm min-w-0 truncate">
                          <span className="font-medium text-slate-900">{u.nameEn}</span>
                          <span className="text-xs text-slate-400 ml-1.5">{u.nameBn}</span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 4: Pick Union / City Thana / Ward inside Upazila */}
              {activeDivision && activeDistrict && activeUpazila && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      choose({
                        division: activeDivision.nameEn,
                        district: activeDistrict.nameEn,
                        upazila: activeUpazila,
                        unionName: '',
                        area: '',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg text-left text-sm font-semibold text-[#0B1F4D] bg-blue-50/70 hover:bg-blue-100/70 transition-colors cursor-pointer"
                  >
                    All of {activeUpazila}, {activeDistrict.nameEn}
                  </button>
                  <p className="text-xs font-semibold text-slate-500 pt-1">
                    Union / Ward / Thana ({unions.length}) — ইউনিয়ন / থানা নির্বাচন করুন
                  </p>
                  {unions.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                      No sub-union list available for this unit — select &ldquo;All of {activeUpazila}&rdquo; above.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[320px] overflow-y-auto pr-1">
                      {unions.map((un) => (
                        <button
                          key={un.id}
                          type="button"
                          onClick={() =>
                            choose({
                              division: activeDivision.nameEn,
                              district: activeDistrict.nameEn,
                              upazila: activeUpazila,
                              unionName: un.nameEn,
                              area: '',
                            })
                          }
                          className={`w-full px-3.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                            selected.unionName === un.nameEn &&
                            selected.upazila === activeUpazila
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold'
                              : 'border-slate-200 hover:border-[#0B1F4D] hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <span className="text-sm font-medium">{un.nameEn}</span>
                          <span className="text-xs text-slate-400 ml-1.5">{un.nameBn}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
