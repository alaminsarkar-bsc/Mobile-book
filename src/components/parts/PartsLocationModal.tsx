import React, { useMemo, useState } from 'react';
import { ChevronRight, Globe2, MapPin, Search, X } from 'lucide-react';
import {
  ALL_DISTRICT_COUNT,
  BANGLADESH_DIVISIONS,
  TOP_MOBILE_MARKETS,
  type BdDivision,
} from '../../data/bangladeshLocations';

export interface SelectedLocationFilter {
  division: string; // '' = All Bangladesh
  district: string; // '' = All districts in division
  area: string; // '' = All areas in district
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
    return (
      BANGLADESH_DIVISIONS.find((d) => d.nameEn === selected.division) || null
    );
  });

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      division: string;
      district: string;
      districtBn: string;
      area: string;
      count: number;
    }> = [];
    for (const div of BANGLADESH_DIVISIONS) {
      for (const dist of div.districts) {
        const distMatch =
          dist.nameEn.toLowerCase().includes(q) ||
          dist.nameBn.toLowerCase().includes(q) ||
          div.nameEn.toLowerCase().includes(q) ||
          div.nameBn.toLowerCase().includes(q);
        if (distMatch) {
          results.push({
            division: div.nameEn,
            district: dist.nameEn,
            districtBn: dist.nameBn,
            area: '',
            count: listingCountsByDistrict[dist.nameEn] || 0,
          });
        }
        for (const market of dist.popularMarkets) {
          if (market.toLowerCase().includes(q)) {
            results.push({
              division: div.nameEn,
              district: dist.nameEn,
              districtBn: dist.nameBn,
              area: market,
              count: listingCountsByDistrict[dist.nameEn] || 0,
            });
          }
        }
      }
    }
    return results.slice(0, 30);
  }, [query, listingCountsByDistrict]);

  if (!open) return null;

  const choose = (loc: SelectedLocationFilter) => {
    onSelect(loc);
    setQuery('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white sm:rounded-xl rounded-t-2xl shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Select Location Across Bangladesh
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              8 Divisions · {ALL_DISTRICT_COUNT} Districts · Top Repair Markets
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
              placeholder="Search district or market (e.g. Dhaka, Motaleb Plaza, Bogura, Sylhet)..."
              className="w-full h-10 pl-10 pr-4 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/20 focus:border-[#0B1F4D] text-slate-900"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {query.trim() ? (
            <div className="space-y-1.5">
              {searchResults.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No matching district or mobile market found for "{query}".
                </p>
              ) : (
                searchResults.map((res, idx) => (
                  <button
                    key={`${res.district}-${res.area}-${idx}`}
                    type="button"
                    onClick={() =>
                      choose({
                        division: res.division,
                        district: res.district,
                        area: res.area,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg hover:bg-slate-100 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {res.area ? `${res.area}, ${res.district}` : `${res.district} (${res.districtBn})`}
                      </p>
                      <p className="text-xs text-slate-500">
                        {res.division} Division
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums shrink-0">
                      {res.count} ads
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            <>
              {/* All Bangladesh shortcut */}
              <button
                type="button"
                onClick={() => choose({ division: '', district: '', area: '' })}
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
                <span className="text-xs text-slate-500">All 64 Districts</span>
              </button>

              {/* Popular Repair Markets */}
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

              {/* Division -> District Split Browser */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Divisions
                  </p>
                  <div className="space-y-1">
                    {BANGLADESH_DIVISIONS.map((div) => {
                      const isActive = activeDivision?.id === div.id;
                      const count = listingCountsByDivision[div.nameEn] || 0;
                      return (
                        <button
                          key={div.id}
                          type="button"
                          onClick={() => setActiveDivision(div)}
                          className={`w-full px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#0B1F4D] text-white'
                              : 'hover:bg-slate-100 text-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-sm font-medium">{div.nameEn}</span>
                            <span
                              className={`text-xs ml-1.5 ${
                                isActive ? 'text-blue-200' : 'text-slate-400'
                              }`}
                            >
                              {div.nameBn}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              className={`text-xs tabular-nums ${
                                isActive ? 'text-blue-100' : 'text-slate-400'
                              }`}
                            >
                              {count}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    {activeDivision
                      ? `Districts in ${activeDivision.nameEn}`
                      : 'Select a Division'}
                  </p>
                  {activeDivision ? (
                    <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
                      <button
                        type="button"
                        onClick={() =>
                          choose({
                            division: activeDivision.nameEn,
                            district: '',
                            area: '',
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg text-left text-sm font-semibold text-[#0B1F4D] bg-blue-50/70 hover:bg-blue-100/70 transition-colors cursor-pointer"
                      >
                        All of {activeDivision.nameEn} Division
                      </button>
                      {activeDivision.districts.map((dist) => {
                        const count = listingCountsByDistrict[dist.nameEn] || 0;
                        const isSelected = selected.district === dist.nameEn;
                        return (
                          <button
                            key={dist.nameEn}
                            type="button"
                            onClick={() =>
                              choose({
                                division: activeDivision.nameEn,
                                district: dist.nameEn,
                                area: '',
                              })
                            }
                            className={`w-full px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-50 text-emerald-900 font-semibold'
                                : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span className="text-sm flex items-center gap-1.5 min-w-0 truncate">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{dist.nameEn}</span>
                              <span className="text-xs text-slate-400 truncate">
                                {dist.nameBn}
                              </span>
                            </span>
                            <span className="text-xs text-slate-400 tabular-nums shrink-0">
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-44 rounded-lg border border-dashed border-slate-200 flex items-center justify-center text-center px-4">
                      <p className="text-xs text-slate-500">
                        Pick any division on the left to filter by all districts and markets.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
