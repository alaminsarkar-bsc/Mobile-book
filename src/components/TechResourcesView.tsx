import React, { useMemo, useState } from 'react';
import {
  Cpu,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  Search,
  Usb,
  Wrench,
} from 'lucide-react';
import type {
  TechResourceCategory,
  TechResourceRecord,
} from '../types/bookStore';
import { QuickShareLinkButton } from './QuickShareLinkButton';

interface TechResourcesViewProps {
  resources: TechResourceRecord[];
  isSignedInVerified: boolean;
  onRequireAuth: () => void;
  onBackToCatalog: () => void;
  referrerUid?: string;
}

const CATEGORY_TABS: Array<{
  id: 'all' | TechResourceCategory;
  label: string;
}> = [
  { id: 'all', label: 'All Resources' },
  { id: 'driver', label: 'USB Drivers' },
  { id: 'flash_tool', label: 'Flash Tools' },
  { id: 'pinout', label: 'ISP Pinouts' },
  { id: 'firmware', label: 'Firmware Links' },
];

export const TechResourcesView: React.FC<TechResourcesViewProps> = ({
  resources,
  isSignedInVerified,
  onRequireAuth,
  onBackToCatalog,
  referrerUid,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | TechResourceCategory
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resources.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.brandOrCpu.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.versionLabel.toLowerCase().includes(q)
      );
    });
  }, [resources, categoryFilter, searchQuery]);

  const getCategoryIcon = (cat: TechResourceCategory) => {
    if (cat === 'driver') return <Usb className="w-4 h-4 text-blue-700" />;
    if (cat === 'flash_tool') return <Wrench className="w-4 h-4 text-emerald-700" />;
    if (cat === 'pinout') return <Cpu className="w-4 h-4 text-amber-700" />;
    return <HardDrive className="w-4 h-4 text-indigo-700" />;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-blue-700 font-bold">
              Technician Toolkit &amp; Reference Hub
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              USB Drivers, Flash Tools &amp; ISP Pinouts
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              MediaTek, Qualcomm 9008, SPD/Unisoc, Apple 3uTools, eMMC/UFS ISP পিনআউট ও অফিসিয়াল ফার্মওয়্যার লিংক।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            <QuickShareLinkButton
              variant="light"
              pathQuery="?view=tools"
              title="USB Drivers, Flash Tools & ISP Pinouts"
              subtitle="Al Amin Hardware Academy · Technician Toolkit Hub"
              badge="SHARE TOOLS HUB"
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

        {!isSignedInVerified && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p>
                <strong>Member Resources Notice:</strong> ফ্রি ড্রাইভার সবার জন্য উন্মুক্ত।{' '}
                ISP Pinout ও Firmware আর্কাইভ দেখতে আপনার ফ্রি একাউন্টে Sign In করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md cursor-pointer shrink-0"
            >
              Sign In to Unlock All
            </button>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${
                  categoryFilter === tab.id
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search CPU, driver, tool, or pinout..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]"
            />
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-300 rounded-lg text-sm text-slate-500">
            No drivers, flash tools, or pinouts published yet for this filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((res) => (
              <div
                key={res.id}
                className="border border-slate-200 rounded-lg p-5 bg-slate-50/40 hover:bg-white hover:shadow-sm transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-mono uppercase font-semibold text-slate-700">
                      {getCategoryIcon(res.category)}
                      <span>{res.category.replace('_', ' ')}</span>
                    </span>
                    {res.versionLabel && (
                      <span className="text-[11px] font-mono text-slate-500">
                        {res.versionLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {res.title}
                  </h3>
                  <p className="text-xs font-mono text-blue-700 font-semibold">
                    {res.brandOrCpu}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {res.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                  <span
                    className={`text-[10px] font-mono uppercase font-bold ${
                      res.accessLevel === 'verified_user'
                        ? 'text-indigo-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {res.accessLevel === 'verified_user'
                      ? 'Member Vault'
                      : 'Free Public'}
                  </span>
                  <a
                    href={res.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Open / Download</span>
                    <ExternalLink className="w-3 h-3 opacity-75" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
