import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ExternalLink,
  Globe,
  MessageSquare,
  Monitor,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import type { ActiveVisitorRecord } from '../../types/bookStore';

const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const RECENT_WINDOW_MS = 30 * 60 * 1000;

type VisitorFilter = 'online' | 'all' | 'member' | 'guest' | 'mobile' | 'desktop';

interface LiveVisitorsViewProps {
  visitors: ActiveVisitorRecord[];
  currentSessionId: string;
  cleaningStale: boolean;
  onCleanupStale: (staleSessionIds: string[]) => Promise<void>;
  onOpenCustomerProfile: (searchText: string) => void;
  onOpenChatForUser: (uid: string) => void;
}

function getMs(ts?: { toMillis?: () => number }): number {
  return ts?.toMillis ? ts.toMillis() : 0;
}

function formatRelativeAgo(lastSeenMs: number, nowMs: number): string {
  if (!lastSeenMs) return '—';
  const diffSec = Math.max(0, Math.floor((nowMs - lastSeenMs) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function formatDuration(startedMs: number, lastSeenMs: number): string {
  if (!startedMs || !lastSeenMs || lastSeenMs <= startedMs) return '< 1m';
  const totalSec = Math.floor((lastSeenMs - startedMs) / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export const LiveVisitorsView: React.FC<LiveVisitorsViewProps> = ({
  visitors,
  currentSessionId,
  cleaningStale,
  onCleanupStale,
  onOpenCustomerProfile,
  onOpenChatForUser,
}) => {
  const [filter, setFilter] = useState<VisitorFilter>('online');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick relative timestamps every 15s while open
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const analytics = useMemo(() => {
    const online: ActiveVisitorRecord[] = [];
    const recent: ActiveVisitorRecord[] = [];
    const stale: ActiveVisitorRecord[] = [];

    let membersOnline = 0;
    let guestsOnline = 0;
    let adminsOnline = 0;
    let mobileOnline = 0;
    let desktopOnline = 0;
    const pageCounts = new Map<string, { label: string; count: number }>();

    for (const v of visitors) {
      const seenMs = getMs(v.lastSeenAt);
      const ageMs = seenMs ? Math.max(0, nowMs - seenMs) : Number.POSITIVE_INFINITY;
      if (ageMs <= ONLINE_WINDOW_MS) {
        online.push(v);
        if (v.userType === 'admin') adminsOnline += 1;
        else if (v.userType === 'member') membersOnline += 1;
        else guestsOnline += 1;

        if (v.deviceType === 'mobile') mobileOnline += 1;
        else desktopOnline += 1;

        const key = v.currentView || 'storefront';
        const prev = pageCounts.get(key);
        if (prev) prev.count += 1;
        else pageCounts.set(key, { label: v.pageLabel || key, count: 1 });
      } else if (ageMs <= RECENT_WINDOW_MS) {
        recent.push(v);
      } else {
        stale.push(v);
      }
    }

    const topPages = Array.from(pageCounts.entries())
      .map(([view, info]) => ({ view, label: info.label, count: info.count }))
      .sort((a, b) => b.count - a.count);

    const onlineTotal = online.length;
    const mobilePct = onlineTotal > 0 ? Math.round((mobileOnline / onlineTotal) * 100) : 0;
    const desktopPct = onlineTotal > 0 ? 100 - mobilePct : 0;

    return {
      online,
      recent,
      stale,
      onlineTotal,
      recentTotal: recent.length,
      membersOnline,
      guestsOnline,
      adminsOnline,
      mobileOnline,
      desktopOnline,
      mobilePct,
      desktopPct,
      topPages,
    };
  }, [visitors, nowMs]);

  const filteredVisitors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitors.filter((v) => {
      const seenMs = getMs(v.lastSeenAt);
      const isOnline = seenMs > 0 && nowMs - seenMs <= ONLINE_WINDOW_MS;

      if (filter === 'online' && !isOnline) return false;
      if (filter === 'member' && v.userType !== 'member' && v.userType !== 'admin') return false;
      if (filter === 'guest' && v.userType !== 'guest') return false;
      if (filter === 'mobile' && v.deviceType !== 'mobile') return false;
      if (filter === 'desktop' && v.deviceType !== 'desktop') return false;

      if (!q) return true;
      return (
        v.displayName.toLowerCase().includes(q) ||
        v.userEmail.toLowerCase().includes(q) ||
        v.pageLabel.toLowerCase().includes(q) ||
        v.currentView.toLowerCase().includes(q) ||
        v.deviceName.toLowerCase().includes(q)
      );
    });
  }, [visitors, filter, searchQuery, nowMs]);

  const filterOptions: Array<{ id: VisitorFilter; label: string; count: number }> = [
    { id: 'online', label: 'Online (5m)', count: analytics.onlineTotal },
    { id: 'all', label: 'All Tracked', count: visitors.length },
    {
      id: 'member',
      label: 'Signed-in Users',
      count: visitors.filter((v) => v.userType === 'member' || v.userType === 'admin').length,
    },
    {
      id: 'guest',
      label: 'Guests',
      count: visitors.filter((v) => v.userType === 'guest').length,
    },
    {
      id: 'mobile',
      label: 'Mobile',
      count: visitors.filter((v) => v.deviceType === 'mobile').length,
    },
    {
      id: 'desktop',
      label: 'Desktop',
      count: visitors.filter((v) => v.deviceType === 'desktop').length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Live Visitors &amp; Active Users
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time view of visitors active in the last 5 minutes, what page they are reading, and their device type.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNowMs(Date.now())}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>

          <button
            type="button"
            disabled={cleaningStale || analytics.stale.length === 0}
            onClick={() => void onCleanupStale(analytics.stale.map((s) => s.sessionId))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {cleaningStale
              ? 'Cleaning...'
              : `Clean Old (${analytics.stale.length})`}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Online Now</span>
            <Activity className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {analytics.onlineTotal}
          </div>
          <p className="text-[11px] text-emerald-700 font-medium mt-1">
            {analytics.recentTotal} idle (5–30m ago)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Logged-in Users</span>
            <UserCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {analytics.membersOnline + analytics.adminsOnline}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {analytics.membersOnline} member · {analytics.adminsOnline} admin
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Guest Visitors</span>
            <Globe className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {analytics.guestsOnline}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Browsing without sign-in
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
            <span>Mobile / Desktop</span>
            <Smartphone className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {analytics.mobileOnline}{' '}
            <span className="text-slate-300 font-normal">/</span>{' '}
            {analytics.desktopOnline}
          </div>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {analytics.mobilePct}% mobile · {analytics.desktopPct}% PC
          </p>
        </div>
      </div>

      {/* Breakdowns: Active Pages + Device Share */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-4 sm:p-5">
          <h3 className="text-xs font-mono uppercase font-bold text-slate-600 tracking-wide mb-3">
            Active Pages (Online Now)
          </h3>
          {analytics.topPages.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No active visitors in the last 5 minutes yet.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.topPages.map((item) => {
                const pct =
                  analytics.onlineTotal > 0
                    ? Math.max(6, Math.round((item.count / analytics.onlineTotal) * 100))
                    : 0;
                return (
                  <div key={item.view} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {item.label}{' '}
                        <span className="font-mono text-[10px] text-slate-400">
                          /{item.view}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-slate-700 tabular-nums">
                        {item.count} ({Math.round((item.count / analytics.onlineTotal) * 100)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B1F4D] rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-mono uppercase font-bold text-slate-600 tracking-wide mb-4">
              Device Breakdown
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                    Mobile / Tablet
                  </span>
                  <span className="font-mono font-bold text-slate-700 tabular-nums">
                    {analytics.mobileOnline} ({analytics.mobilePct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                    style={{ width: `${analytics.mobilePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <Monitor className="w-3.5 h-3.5 text-emerald-600" />
                    Desktop / Laptop
                  </span>
                  <span className="font-mono font-bold text-slate-700 tabular-nums">
                    {analytics.desktopOnline} ({analytics.desktopPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${analytics.desktopPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 mt-5 leading-relaxed">
            Heartbeats update automatically when visitors switch pages or every 2 minutes while the tab is open.
          </p>
        </div>
      </div>

      {/* Filters + Search + Live Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterOptions.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B1F4D] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}{' '}
                  <span className={`font-mono ml-1 ${active ? 'text-blue-200' : 'text-slate-500'}`}>
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, page, device..."
              className="w-full ps-9 pe-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="px-4 py-2.5 font-semibold">Visitor</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Current Page</th>
                <th className="px-4 py-2.5 font-semibold">Device</th>
                <th className="px-4 py-2.5 font-semibold">Session</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {filteredVisitors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    <Users className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    No matching visitor sessions found.
                  </td>
                </tr>
              ) : (
                filteredVisitors.map((v) => {
                  const seenMs = getMs(v.lastSeenAt);
                  const startedMs = getMs(v.startedAt);
                  const ageMs = seenMs ? Math.max(0, nowMs - seenMs) : Number.POSITIVE_INFINITY;
                  const isOnline = ageMs <= ONLINE_WINDOW_MS;
                  const isRecent = !isOnline && ageMs <= RECENT_WINDOW_MS;
                  const isYou = v.sessionId === currentSessionId;

                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                              v.userType === 'admin'
                                ? 'bg-[#0B1F4D] text-white'
                                : v.userType === 'member'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {v.userType === 'admin' ? (
                              <ShieldCheck className="w-4 h-4" />
                            ) : v.userType === 'member' ? (
                              (v.displayName[0] || 'M').toUpperCase()
                            ) : (
                              <Globe className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 truncate max-w-[180px]">
                                {v.displayName}
                              </span>
                              {isYou && (
                                <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                                  YOU
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                              {v.userEmail || (v.userType === 'guest' ? 'Anonymous visitor' : v.uid)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-middle whitespace-nowrap">
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            Online
                          </span>
                        ) : isRecent ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <span className="w-2 h-2 rounded-full bg-amber-400" />
                            Idle
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                            <span className="w-2 h-2 rounded-full bg-slate-300" />
                            Offline
                          </span>
                        )}
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {formatRelativeAgo(seenMs, nowMs)}
                        </p>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <p className="font-medium text-slate-800 whitespace-nowrap">
                          {v.pageLabel}
                        </p>
                        <p className="text-[10px] font-mono text-slate-400">
                          /{v.currentView}
                        </p>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                          {v.deviceType === 'mobile' ? (
                            <Smartphone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          ) : (
                            <Monitor className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                          <span className="text-xs font-medium truncate max-w-[200px]">
                            {v.deviceName}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 align-middle whitespace-nowrap font-mono text-xs text-slate-600 tabular-nums">
                        {formatDuration(startedMs, seenMs)}
                      </td>

                      <td className="px-4 py-3 align-middle text-right whitespace-nowrap">
                        {v.uid && v.userType !== 'admin' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenCustomerProfile(v.userEmail || v.uid)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                              title="Open Customer Profile"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenChatForUser(v.uid)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer"
                              title="Open Live Chat"
                            >
                              <MessageSquare className="w-3 h-3" />
                              Chat
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
