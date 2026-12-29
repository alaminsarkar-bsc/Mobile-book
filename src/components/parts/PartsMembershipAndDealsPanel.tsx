import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Crown,
  Loader2,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
} from '../../data/bangladeshLocations';
import {
  buyerUpdateSafeDealStatus,
  createSavedAlert,
  deleteSavedAlert,
  markSafeDealShipped,
  purchaseSellerMembershipWithWallet,
  toggleSavedAlert,
} from '../../services/partsMarketplaceExtrasService';
import {
  PARTS_CATEGORIES,
  PARTS_MEMBERSHIP_PLANS,
  type PartsHubConfig,
  type PartsListingRecord,
  type PartsPlanId,
  type PartsSafeDealRecord,
  type PartsSavedAlertRecord,
  type PartsSellerMembershipRecord,
} from '../../types/partsHub';

interface PartsMembershipAndDealsPanelProps {
  uid: string;
  config: PartsHubConfig;
  walletBalanceBdt: number;
  isBn: boolean;
  myMembership: PartsSellerMembershipRecord | null;
  mySafeDeals: PartsSafeDealRecord[];
  myAlerts: PartsSavedAlertRecord[];
  activeListings: PartsListingRecord[];
  onOpenWalletTopUp: () => void;
  onNotify: (msg: string) => void;
  onSearchAlertClick: (alert: PartsSavedAlertRecord) => void;
}

export const PartsMembershipAndDealsPanel: React.FC<
  PartsMembershipAndDealsPanelProps
> = ({
  uid,
  config,
  walletBalanceBdt,
  isBn,
  myMembership,
  mySafeDeals,
  myAlerts,
  activeListings,
  onOpenWalletTopUp,
  onNotify,
  onSearchAlertClick,
}) => {
  const [busyPlan, setBusyPlan] = useState<string>('');
  const [busyDealId, setBusyDealId] = useState<string>('');
  const [shipInputs, setShipInputs] = useState<
    Record<string, { courier: string; tracking: string }>
  >({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});

  // Saved alert form
  const [alertKeyword, setAlertKeyword] = useState('');
  const [alertCategory, setAlertCategory] = useState('');
  const [alertDistrict, setAlertDistrict] = useState('');
  const [alertMaxPrice, setAlertMaxPrice] = useState('');
  const [savingAlert, setSavingAlert] = useState(false);

  const allDistrictNames = useMemo(
    () =>
      BANGLADESH_DIVISIONS.flatMap((d) =>
        d.districts.map((dist) => dist.nameEn)
      ).sort(),
    []
  );

  const getPlanFee = (planId: PartsPlanId) => {
    if (planId === 'pro') return config.proPlanFeeBdt;
    if (planId === 'wholesale') return config.wholesalePlanFeeBdt;
    return config.starterPlanFeeBdt;
  };

  const handleSubscribe = async (planId: PartsPlanId) => {
    const fee = getPlanFee(planId);
    if (fee > 0 && walletBalanceBdt < fee) {
      onNotify(
        isBn
          ? `ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই (দরকার ৳${fee}, আছে ৳${walletBalanceBdt})।`
          : `Insufficient wallet balance (need ৳${fee}, have ৳${walletBalanceBdt}).`
      );
      onOpenWalletTopUp();
      return;
    }
    setBusyPlan(planId);
    try {
      await purchaseSellerMembershipWithWallet(uid, planId, fee);
      onNotify(
        isBn
          ? 'শপ মেম্বারশিপ প্ল্যান সক্রিয় হয়েছে!'
          : 'Shop Membership Plan activated for 30 days!'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Subscription failed.');
    } finally {
      setBusyPlan('');
    }
  };

  const handleShip = async (dealId: string) => {
    const draft = shipInputs[dealId] || { courier: '', tracking: '' };
    if (!draft.courier.trim() || !draft.tracking.trim()) {
      onNotify('Please enter both courier name and tracking number.');
      return;
    }
    setBusyDealId(dealId);
    try {
      await markSafeDealShipped(dealId, draft.courier, draft.tracking);
      onNotify('Shipment details updated! Buyer notified.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyDealId('');
    }
  };

  const handleBuyerStatus = async (
    dealId: string,
    status: 'buyer_confirmed' | 'disputed'
  ) => {
    setBusyDealId(dealId);
    try {
      await buyerUpdateSafeDealStatus(
        dealId,
        status,
        disputeNotes[dealId] || (status === 'buyer_confirmed' ? 'Received in good condition' : 'Issue reported')
      );
      onNotify(
        status === 'buyer_confirmed'
          ? 'Delivery confirmed! Admin will release payout to seller.'
          : 'Dispute opened for Admin review.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyDealId('');
    }
  };

  const handleAddAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertKeyword.trim() && !alertCategory && !alertDistrict) {
      onNotify('Enter a keyword, category, or district for the alert.');
      return;
    }
    setSavingAlert(true);
    try {
      await createSavedAlert({
        uid,
        keyword: alertKeyword,
        category: alertCategory,
        district: alertDistrict,
        maxPriceBdt: Number(alertMaxPrice) || 0,
      });
      setAlertKeyword('');
      setAlertCategory('');
      setAlertDistrict('');
      setAlertMaxPrice('');
      onNotify(isBn ? 'সার্চ অ্যালার্ট সেভ হয়েছে!' : 'Saved search alert created!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save alert.');
    } finally {
      setSavingAlert(false);
    }
  };

  const countMatchingAds = (alert: PartsSavedAlertRecord) => {
    const q = alert.keyword.trim().toLowerCase();
    return activeListings.filter((l) => {
      if (alert.category && l.category !== alert.category) return false;
      if (alert.district && l.district !== alert.district) return false;
      if (alert.maxPriceBdt > 0 && l.priceBdt > alert.maxPriceBdt) return false;
      if (!q) return true;
      return [l.title, l.brand, l.model, l.description]
        .join(' ')
        .toLowerCase()
        .includes(q);
    }).length;
  };

  return (
    <div className="space-y-5">
      {/* Monthly Shop Membership Plans */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-600" />
              <span>
                {isBn
                  ? 'মাসিক শপ মেম্বারশিপ প্ল্যান (৩০ দিন)'
                  : 'Monthly Shop Membership Plans (30 Days)'}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isBn
                ? 'বেশি বিজ্ঞাপন ও ফ্রি Featured Boost পেতে মাসিক প্ল্যান নিন।'
                : 'Upgrade for higher monthly post limits and included free Featured Boost credits.'}
            </p>
          </div>
          {myMembership?.status === 'active' && (
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg tabular-nums">
              Active: {myMembership.planLabel} · {myMembership.freeBoostsRemaining} free boost
              {myMembership.freeBoostsRemaining === 1 ? '' : 's'} left
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {PARTS_MEMBERSHIP_PLANS.map((plan) => {
            const fee = getPlanFee(plan.id);
            const isActivePlan =
              myMembership?.status === 'active' && myMembership.planId === plan.id;
            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-4 flex flex-col gap-3 ${
                  isActivePlan
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : plan.id === 'pro'
                    ? 'border-[#0B1F4D] bg-slate-50/40'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isBn ? plan.labelBn : plan.labelEn}
                  </p>
                  <p className="text-2xl font-bold text-[#0B1F4D] tabular-nums mt-1">
                    ৳{fee.toLocaleString()}
                    <span className="text-xs font-normal text-slate-500"> / 30d</span>
                  </p>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600 flex-1">
                  {(isBn ? plan.perksBn : plan.perksEn).map((perk) => (
                    <li key={perk} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={Boolean(busyPlan)}
                  onClick={() => void handleSubscribe(plan.id)}
                  className={`h-9 w-full rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    isActivePlan
                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      : 'bg-[#0B1F4D] hover:bg-[#132f73] text-white'
                  }`}
                >
                  {busyPlan === plan.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isActivePlan
                      ? isBn
                        ? 'রিনিউ করুন'
                        : 'Renew Plan'
                      : isBn
                      ? `সক্রিয় করুন · ৳${fee}`
                      : `Activate · ৳${fee}`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* My Safe Deals (Escrow Orders) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>
              {isBn
                ? `আমার সেফ ডিল অর্ডার (${mySafeDeals.length})`
                : `My Safe Deal Escrow Orders (${mySafeDeals.length})`}
            </span>
          </h3>
        </div>
        {mySafeDeals.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-lg border border-slate-100">
            {isBn
              ? 'এখনও কোনো সেফ ডিল অর্ডার নেই। যেকোনো Safe Deal বিজ্ঞাপনে অর্ডার করলে এখানে ট্র্যাক করতে পারবেন।'
              : 'No Safe Deal orders yet. Orders placed via escrow appear here for tracking.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {mySafeDeals.map((deal) => {
              const isSeller = deal.sellerUid === uid;
              const isBuyer = deal.buyerUid === uid;
              const ship = shipInputs[deal.id] || { courier: '', tracking: '' };
              return (
                <div key={deal.id} className="py-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {deal.listingTitle}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {isSeller ? `Buyer: ${deal.buyerName}` : `Seller: ${deal.sellerName}`} ·
                        Amount: <strong>৳{deal.itemAmountBdt.toLocaleString()}</strong> · Fee: ৳
                        {deal.commissionBdt} ({deal.commissionPercent}%)
                        {deal.courierName && ` · ${deal.courierName} (${deal.trackingNumber})`}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                        deal.status === 'delivered_released'
                          ? 'bg-emerald-50 text-emerald-800'
                          : deal.status === 'disputed'
                          ? 'bg-rose-50 text-rose-800'
                          : deal.status === 'refunded'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {deal.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {deal.buyerNote && (
                    <p className="text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded">
                      Note: {deal.buyerNote}
                    </p>
                  )}

                  {isSeller && deal.status === 'funded' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Courier (e.g. Sundarban, Steadfast)"
                        value={ship.courier}
                        onChange={(e) =>
                          setShipInputs((p) => ({
                            ...p,
                            [deal.id]: { ...ship, courier: e.target.value },
                          }))
                        }
                        className="h-8 px-2.5 text-xs border border-slate-300 rounded-md flex-1 min-w-[160px]"
                      />
                      <input
                        type="text"
                        placeholder="Tracking / CN Number"
                        value={ship.tracking}
                        onChange={(e) =>
                          setShipInputs((p) => ({
                            ...p,
                            [deal.id]: { ...ship, tracking: e.target.value },
                          }))
                        }
                        className="h-8 px-2.5 text-xs border border-slate-300 rounded-md flex-1 min-w-[140px]"
                      />
                      <button
                        type="button"
                        disabled={busyDealId === deal.id}
                        onClick={() => void handleShip(deal.id)}
                        className="h-8 px-3 rounded-md bg-[#0B1F4D] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Mark Shipped</span>
                      </button>
                    </div>
                  )}

                  {isBuyer && (deal.status === 'funded' || deal.status === 'shipped') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Optional confirmation or issue note..."
                        value={disputeNotes[deal.id] || ''}
                        onChange={(e) =>
                          setDisputeNotes((p) => ({ ...p, [deal.id]: e.target.value }))
                        }
                        className="h-8 px-2.5 text-xs border border-slate-300 rounded-md flex-1 min-w-[180px]"
                      />
                      <button
                        type="button"
                        disabled={busyDealId === deal.id}
                        onClick={() => void handleBuyerStatus(deal.id, 'buyer_confirmed')}
                        className="h-8 px-3 rounded-md bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Delivery
                      </button>
                      <button
                        type="button"
                        disabled={busyDealId === deal.id}
                        onClick={() => void handleBuyerStatus(deal.id, 'disputed')}
                        className="h-8 px-3 rounded-md border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer"
                      >
                        Open Dispute
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved Search / Model Alerts */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#0B1F4D]" />
            <span>
              {isBn ? 'সেভ করা সার্চ ও মডেল অ্যালার্ট' : 'Saved Search & Model Alerts'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isBn
              ? 'পছন্দের মডেল বা জেলা সেভ রাখুন — নতুন বিজ্ঞাপন এলে সরাসরি ম্যাচ সংখ্যা দেখতে পাবেন।'
              : 'Save your target part, model, or district to see live matching ads in one tap.'}
          </p>
        </div>

        <form onSubmit={(e) => void handleAddAlert(e)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            value={alertKeyword}
            onChange={(e) => setAlertKeyword(e.target.value)}
            placeholder="Keyword (e.g. A52 display)"
            className="h-9 px-3 text-xs border border-slate-300 rounded-lg"
          />
          <select
            value={alertCategory}
            onChange={(e) => setAlertCategory(e.target.value)}
            className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">Any Category</option>
            {PARTS_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {isBn ? c.labelBn : c.labelEn}
              </option>
            ))}
          </select>
          <select
            value={alertDistrict}
            onChange={(e) => setAlertDistrict(e.target.value)}
            className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="">All 64 Districts</option>
            {allDistrictNames.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={alertMaxPrice}
            onChange={(e) => setAlertMaxPrice(e.target.value)}
            placeholder="Max Price (৳)"
            className="h-9 px-3 text-xs border border-slate-300 rounded-lg tabular-nums"
          />
          <button
            type="submit"
            disabled={savingAlert}
            className="h-9 px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {savingAlert ? 'Saving...' : isBn ? 'অ্যালার্ট যোগ করুন' : 'Save Alert'}
          </button>
        </form>

        {myAlerts.length > 0 && (
          <div className="divide-y divide-slate-100">
            {myAlerts.map((alert) => {
              const matches = countMatchingAds(alert);
              return (
                <div
                  key={alert.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => onSearchAlertClick(alert)}
                    className="text-left hover:underline font-medium text-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <span>
                      {[
                        alert.keyword || 'Any part',
                        alert.category || 'All categories',
                        alert.district || 'All BD',
                        alert.maxPriceBdt > 0 ? `<= ৳${alert.maxPriceBdt}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded tabular-nums">
                      {matches} live match{matches === 1 ? '' : 'es'}
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleSavedAlert(alert.id, !alert.active)}
                      className="text-[11px] text-slate-600 hover:text-[#0B1F4D] cursor-pointer"
                    >
                      {alert.active ? 'Mute' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteSavedAlert(alert.id)}
                      aria-label="Delete alert"
                      className="text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
