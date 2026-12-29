import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Filter,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trash2,
  Edit3,
  Wallet,
  X,
  ArrowLeft,
  ArrowUpCircle,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Phone,
  PackageOpen,
  RefreshCw,
} from 'lucide-react';
import heroBannerImg from '../../assets/images/parts_hub_hero_banner_1798476815553.jpg';
import oledDisplayImg from '../../assets/images/part_oled_display_set_1798476815443.jpg';
import motherboardIcImg from '../../assets/images/part_motherboard_ic_tray_1798476816333.jpg';
import repairToolsImg from '../../assets/images/part_repair_tools_kit_1798476815687.jpg';
import {
  BANGLADESH_DIVISIONS,
  getAdminHierarchyTotals,
  TOP_MOBILE_MARKETS,
} from '../../data/bangladeshLocations';
import {
  boostPartsListingWithWallet,
  deletePartsListing,
  fetchPartsSellerProfile,
  markPartsThreadRead,
  openOrCreatePartsThread,
  readSavedPartsSellerProfileCache,
  sendPartsMessage,
  subscribeToActivePartsListings,
  subscribeToMyPartsFavorites,
  subscribeToMyPartsListings,
  subscribeToMyPartsThreads,
  subscribeToMySellerVerification,
  subscribeToPartsHubConfig,
  subscribeToPartsMessages,
  togglePartsFavorite,
  updatePartsListingOwner,
} from '../../services/partsHubService';
import {
  boostListingWithMembershipCredit,
  bumpPartsListingWithWallet,
  incrementSponsorBannerClick,
  markPartsListingUrgentWithWallet,
  renewPartsListingWithWallet,
  subscribeToActiveSponsorBanners,
  subscribeToMySafeDeals,
  subscribeToMySavedAlerts,
  subscribeToMySellerMembership,
  subscribeToOpenWantedRequests,
} from '../../services/partsMarketplaceExtrasService';
import {
  DEFAULT_PARTS_HUB_CONFIG,
  getCategoryLabel,
  getConditionLabel,
  getCurrentMonthKey,
  PARTS_CATEGORIES,
  PARTS_CONDITIONS,
  PARTS_DELIVERY_OPTIONS,
  type PartsCategory,
  type PartsCondition,
  type PartsDeliveryOption,
  type PartsHubConfig,
  type PartsListingRecord,
  type PartsMessageRecord,
  type PartsSafeDealRecord,
  type PartsSavedAlertRecord,
  type PartsSellerMembershipRecord,
  type PartsSellerProfileRecord,
  type PartsSellerVerificationRecord,
  type PartsSponsorBannerRecord,
  type PartsThreadRecord,
  type PartsWantedRequestRecord,
} from '../../types/partsHub';
import type { WalletRecord } from '../../types/bookStore';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  PartsLocationModal,
  type SelectedLocationFilter,
} from './PartsLocationModal';
import { PartsPostModal } from './PartsPostModal';
import { PartsDetailModal } from './PartsDetailModal';
import { PartsKycVerificationModal } from './PartsKycVerificationModal';
import { PartsMiniShopModal } from './PartsMiniShopModal';
import { PartsWantedPanel } from './PartsWantedPanel';
import { PartsMembershipAndDealsPanel } from './PartsMembershipAndDealsPanel';

type HubTab = 'browse' | 'wanted' | 'my_posts' | 'messages';
type SortOption = 'featured' | 'newest' | 'price_asc' | 'price_desc';

interface PartsHubViewProps {
  user: User | null;
  isVerified: boolean;
  isAdmin: boolean;
  wallet: WalletRecord | null;
  initialListingId?: string;
  initialShopUid?: string;
  onRequireAuth: () => void;
  onOpenWalletTopUp: () => void;
}

function isSafeHttpUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  return /^https?:\/\//i.test(trimmed);
}

function getCategoryFallbackImage(category: PartsCategory): string {
  switch (category) {
    case 'display':
    case 'camera_speaker':
    case 'battery':
      return oledDisplayImg;
    case 'tools_machine':
    case 'accessory':
      return repairToolsImg;
    case 'ic_pmic_cpu':
    case 'motherboard':
    case 'dead_board':
    case 'charging_flex':
    default:
      return motherboardIcImg;
  }
}

export const PartsHubView: React.FC<PartsHubViewProps> = ({
  user,
  isVerified,
  isAdmin,
  wallet,
  initialListingId = '',
  initialShopUid = '',
  onRequireAuth,
  onOpenWalletTopUp,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [config, setConfig] = useState<PartsHubConfig>(DEFAULT_PARTS_HUB_CONFIG);
  const [listings, setListings] = useState<PartsListingRecord[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [myListings, setMyListings] = useState<PartsListingRecord[]>([]);
  const [myVerification, setMyVerification] =
    useState<PartsSellerVerificationRecord | null>(null);
  const [sellerProfile, setSellerProfile] =
    useState<PartsSellerProfileRecord | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [threads, setThreads] = useState<PartsThreadRecord[]>([]);
  const [activeThreadId, setActiveThreadId] = useState('');
  const [messages, setMessages] = useState<PartsMessageRecord[]>([]);
  const [draftMessage, setDraftMessage] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const [activeTab, setActiveTab] = useState<HubTab>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState<SelectedLocationFilter>({
    division: '',
    district: '',
    upazila: '',
    unionName: '',
    area: '',
  });
  const [categoryFilter, setCategoryFilter] = useState<'' | PartsCategory>('');
  const [conditionFilter, setConditionFilter] = useState<'' | PartsCondition>('');
  const [deliveryFilter, setDeliveryFilter] = useState<'' | PartsDeliveryOption>('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<PartsListingRecord | null>(
    null
  );
  const [selectedListing, setSelectedListing] =
    useState<PartsListingRecord | null>(null);

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [miniShopState, setMiniShopState] = useState<{
    open: boolean;
    sellerUid: string;
    sellerName: string;
  }>({ open: false, sellerUid: '', sellerName: '' });

  const [myMembership, setMyMembership] =
    useState<PartsSellerMembershipRecord | null>(null);
  const [mySafeDeals, setMySafeDeals] = useState<PartsSafeDealRecord[]>([]);
  const [myAlerts, setMyAlerts] = useState<PartsSavedAlertRecord[]>([]);
  const [wantedRequests, setWantedRequests] = useState<PartsWantedRequestRecord[]>([]);
  const [sponsorBanners, setSponsorBanners] = useState<PartsSponsorBannerRecord[]>([]);

  const [toastMsg, setToastMsg] = useState('');
  const [ownerBusyId, setOwnerBusyId] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const deepLinkOpenedRef = useRef(false);
  const deepLinkShopOpenedRef = useRef(false);

  // Toast auto clear
  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(''), 3800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Public subscriptions
  useEffect(() => {
    const unsubCfg = subscribeToPartsHubConfig(setConfig);
    const unsubList = subscribeToActivePartsListings((items) => {
      setListings(items);
      setLoadingListings(false);
    }, 150);
    const unsubWanted = subscribeToOpenWantedRequests(setWantedRequests, 80);
    const unsubBanners = subscribeToActiveSponsorBanners(setSponsorBanners);
    return () => {
      unsubCfg();
      unsubList();
      unsubWanted();
      unsubBanners();
    };
  }, []);

  // User subscriptions
  useEffect(() => {
    if (!user) {
      setMyListings([]);
      setMyVerification(null);
      setSellerProfile(null);
      setMyMembership(null);
      setMySafeDeals([]);
      setMyAlerts([]);
      setFavoriteIds(new Set());
      setThreads([]);
      setActiveThreadId('');
      setMessages([]);
      return;
    }
    let cancelled = false;
    setSellerProfile(readSavedPartsSellerProfileCache(user.uid));
    void fetchPartsSellerProfile(user.uid).then((prof) => {
      if (!cancelled && prof) setSellerProfile(prof);
    });
    const u1 = subscribeToMyPartsListings(user.uid, setMyListings);
    const u2 = subscribeToMySellerVerification(user.uid, setMyVerification);
    const u3 = subscribeToMyPartsFavorites(user.uid, setFavoriteIds);
    const u4 = subscribeToMyPartsThreads(user.uid, setThreads);
    const u5 = subscribeToMySellerMembership(user.uid, setMyMembership);
    const u6 = subscribeToMySafeDeals(user.uid, setMySafeDeals);
    const u7 = subscribeToMySavedAlerts(user.uid, setMyAlerts);
    return () => {
      cancelled = true;
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
    };
  }, [user]);

  // Deep link listing open
  useEffect(() => {
    if (deepLinkOpenedRef.current || !initialListingId || listings.length === 0) {
      return;
    }
    const match = listings.find((l) => l.id === initialListingId);
    if (match) {
      setSelectedListing(match);
      deepLinkOpenedRef.current = true;
    }
  }, [initialListingId, listings]);

  // Deep link mini-shop open (?view=parts&shop=<uid>)
  useEffect(() => {
    if (deepLinkShopOpenedRef.current || !initialShopUid) return;
    const match = listings.find((l) => l.sellerUid === initialShopUid);
    setMiniShopState({
      open: true,
      sellerUid: initialShopUid,
      sellerName: match?.shopName || match?.sellerName || 'Verified Shop',
    });
    deepLinkShopOpenedRef.current = true;
  }, [initialShopUid, listings]);

  // Keep selected listing fresh when Firestore updates
  useEffect(() => {
    if (!selectedListing) return;
    const updated =
      listings.find((l) => l.id === selectedListing.id) ||
      myListings.find((l) => l.id === selectedListing.id);
    if (updated && updated !== selectedListing) {
      setSelectedListing(updated);
    }
  }, [listings, myListings, selectedListing]);

  // Subscribe to active thread messages
  useEffect(() => {
    if (!user || !activeThreadId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeToPartsMessages(activeThreadId, (msgs) => {
      setMessages(msgs);
    });
    const threadObj = threads.find((t) => t.id === activeThreadId);
    if (threadObj) {
      void markPartsThreadRead(threadObj, user.uid);
    }
    return () => unsub();
  }, [user, activeThreadId, threads.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeThreadId]);

  // Live location counts
  const { countsByDivision, countsByDistrict } = useMemo(() => {
    const byDiv: Record<string, number> = {};
    const byDist: Record<string, number> = {};
    for (const item of listings) {
      byDiv[item.division] = (byDiv[item.division] || 0) + 1;
      byDist[item.district] = (byDist[item.district] || 0) + 1;
    }
    return { countsByDivision: byDiv, countsByDistrict: byDist };
  }, [listings]);

  const unreadThreadsCount = useMemo(() => {
    if (!user) return 0;
    return threads.filter((t) =>
      t.buyerUid === user.uid ? t.unreadByBuyer : t.unreadBySeller
    ).length;
  }, [threads, user]);

  const currentMonthKey = getCurrentMonthKey();
  const usedFreePostsThisMonth = useMemo(() => {
    return myListings.filter(
      (l) => l.monthKey === currentMonthKey && !l.isPaidPost
    ).length;
  }, [myListings, currentMonthKey]);

  const effectiveMonthlyLimit =
    myMembership?.status === 'active'
      ? Math.max(config.freePostsPerMonth, myMembership.monthlyPostLimit)
      : config.freePostsPerMonth;
  const freeBoostsLeft =
    myMembership?.status === 'active' ? myMembership.freeBoostsRemaining : 0;

  const isSellerVerified =
    isAdmin || myVerification?.status === 'verified';

  const walletBalanceBdt = wallet?.balanceBdt ?? 0;

  const visibleTopBanner = useMemo(
    () =>
      sponsorBanners.find(
        (b) =>
          b.placement === 'top' &&
          (!b.district || !locationFilter.district || b.district === locationFilter.district)
      ) || null,
    [sponsorBanners, locationFilter.district]
  );
  const visibleMidBanner = useMemo(
    () =>
      sponsorBanners.find(
        (b) =>
          b.placement === 'mid_feed' &&
          (!b.district || !locationFilter.district || b.district === locationFilter.district)
      ) || null,
    [sponsorBanners, locationFilter.district]
  );
  const visibleWantedBanner = useMemo(
    () => sponsorBanners.find((b) => b.placement === 'wanted') || null,
    [sponsorBanners]
  );

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;

    const list = listings.filter((item) => {
      if (savedOnly && !favoriteIds.has(item.id)) return false;
      if (locationFilter.division && item.division !== locationFilter.division) {
        return false;
      }
      if (locationFilter.district && item.district !== locationFilter.district) {
        return false;
      }
      if (
        locationFilter.upazila &&
        (item.upazila || '').toLowerCase() !== locationFilter.upazila.toLowerCase()
      ) {
        return false;
      }
      if (
        locationFilter.unionName &&
        (item.unionName || '').toLowerCase() !== locationFilter.unionName.toLowerCase()
      ) {
        return false;
      }
      if (
        locationFilter.area &&
        !item.area.toLowerCase().includes(locationFilter.area.toLowerCase())
      ) {
        return false;
      }
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (conditionFilter && item.condition !== conditionFilter) return false;
      if (deliveryFilter && item.deliveryOption !== deliveryFilter) return false;
      if (verifiedOnly && !item.sellerVerified) return false;
      if (minP !== null && Number.isFinite(minP) && item.priceBdt < minP) {
        return false;
      }
      if (maxP !== null && Number.isFinite(maxP) && item.priceBdt > maxP) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.brand,
          item.model,
          item.district,
          item.upazila || '',
          item.unionName || '',
          item.division,
          item.area,
          item.shopName,
          item.sellerName,
          item.description,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'price_asc') return a.priceBdt - b.priceBdt;
      if (sortBy === 'price_desc') return b.priceBdt - a.priceBdt;
      if (sortBy === 'newest') {
        return (b.bumpedAt?.getTime() ?? b.createdAt?.getTime() ?? 0) -
          (a.bumpedAt?.getTime() ?? a.createdAt?.getTime() ?? 0);
      }
      // featured -> urgent -> bumpedAt/createdAt
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      if (Boolean(a.isUrgent) !== Boolean(b.isUrgent)) return a.isUrgent ? -1 : 1;
      return (b.bumpedAt?.getTime() ?? b.createdAt?.getTime() ?? 0) -
        (a.bumpedAt?.getTime() ?? a.createdAt?.getTime() ?? 0);
    });
    return list;
  }, [
    listings,
    searchQuery,
    locationFilter,
    categoryFilter,
    conditionFilter,
    deliveryFilter,
    minPrice,
    maxPrice,
    verifiedOnly,
    savedOnly,
    favoriteIds,
    sortBy,
  ]);

  const activeFilterCount =
    (categoryFilter ? 1 : 0) +
    (conditionFilter ? 1 : 0) +
    (deliveryFilter ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (savedOnly ? 1 : 0);

  const geoTotals = useMemo(() => getAdminHierarchyTotals(), []);

  const locationButtonLabel = locationFilter.area
    ? `${locationFilter.area}, ${locationFilter.district}`
    : locationFilter.unionName
    ? `${locationFilter.unionName}, ${locationFilter.upazila || locationFilter.district}`
    : locationFilter.upazila
    ? `${locationFilter.upazila}, ${locationFilter.district}`
    : locationFilter.district
    ? locationFilter.district
    : locationFilter.division
    ? `${locationFilter.division} Div.`
    : isBn
    ? 'সারা বাংলাদেশ (৬৪ জেলা)'
    : 'All Bangladesh (64)';

  const resetFilters = () => {
    setCategoryFilter('');
    setConditionFilter('');
    setDeliveryFilter('');
    setMinPrice('');
    setMaxPrice('');
    setVerifiedOnly(false);
    setSavedOnly(false);
    setLocationFilter({ division: '', district: '', upazila: '', unionName: '', area: '' });
    setSearchQuery('');
  };

  const handleOpenPostModal = (editItem: PartsListingRecord | null = null) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!isVerified && !isAdmin) {
      setToastMsg(
        isBn
          ? 'বিজ্ঞাপন পোস্ট করতে প্রথমে ইমেইল ভেরিফাই করুন।'
          : 'Please verify your email address before posting an ad.'
      );
      return;
    }
    setEditingListing(editItem);
    setPostModalOpen(true);
  };

  const handleToggleFavorite = async (listingId: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const already = favoriteIds.has(listingId);
    try {
      await togglePartsFavorite(user.uid, listingId, already);
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Could not update bookmark.');
    }
  };

  const handleStartChat = async (listing: PartsListingRecord) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (user.uid === listing.sellerUid) {
      setActiveTab('messages');
      return;
    }
    try {
      const threadId = await openOrCreatePartsThread({
        listing,
        buyerUid: user.uid,
        buyerName: user.displayName || user.email?.split('@')[0] || 'Buyer',
      });
      setSelectedListing(null);
      setActiveTab('messages');
      setActiveThreadId(threadId);
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Could not start chat.');
    }
  };

  const handleSendChat = async (e: React.FormEvent, quickText?: string) => {
    e.preventDefault();
    if (!user) return;
    const text = (quickText ?? draftMessage).trim();
    const thread = threads.find((t) => t.id === activeThreadId);
    if (!thread || !text) return;
    setSendingMsg(true);
    try {
      await sendPartsMessage({
        thread,
        senderUid: user.uid,
        senderName: user.displayName || user.email?.split('@')[0] || 'Technician',
        text,
      });
      if (!quickText) setDraftMessage('');
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Message send failed.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleOwnerBoost = async (item: PartsListingRecord, days: 7 | 15) => {
    if (!user) return;
    const fee = days === 15 ? config.boost15DaysFeeBdt : config.boost7DaysFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setToastMsg(`Need ৳${fee} in wallet (Balance: ৳${walletBalanceBdt}).`);
      return;
    }
    setOwnerBusyId(`${item.id}_${days}`);
    try {
      await boostPartsListingWithWallet(item.id, user.uid, days, fee);
      setToastMsg(`Featured for ${days} days!`);
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Boost failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const handleOwnerFreeCreditBoost = async (item: PartsListingRecord) => {
    if (!user) return;
    setOwnerBusyId(`${item.id}_credit`);
    try {
      await boostListingWithMembershipCredit(item.id, user.uid);
      setToastMsg('Featured for 7 days using 1 free membership boost credit!');
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Boost failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const handleOwnerUrgent = async (item: PartsListingRecord) => {
    if (!user) return;
    const fee = config.urgentFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setToastMsg(`Need ৳${fee} in wallet (Balance: ৳${walletBalanceBdt}).`);
      return;
    }
    setOwnerBusyId(`${item.id}_urgent`);
    try {
      await markPartsListingUrgentWithWallet(item.id, user.uid, fee);
      setToastMsg('Urgent badge activated for 7 days!');
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const handleOwnerBump = async (item: PartsListingRecord) => {
    if (!user) return;
    const fee = config.bumpFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setToastMsg(`Need ৳${fee} in wallet (Balance: ৳${walletBalanceBdt}).`);
      return;
    }
    setOwnerBusyId(`${item.id}_bump`);
    try {
      await bumpPartsListingWithWallet(item.id, user.uid, fee);
      setToastMsg('Listing bumped to top of feed!');
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Bump failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const handleOwnerRenew = async (item: PartsListingRecord) => {
    if (!user) return;
    const fee = config.renewFeeBdt;
    if (fee > 0 && walletBalanceBdt < fee) {
      setToastMsg(`Need ৳${fee} in wallet (Balance: ৳${walletBalanceBdt}).`);
      return;
    }
    setOwnerBusyId(`${item.id}_renew`);
    try {
      await renewPartsListingWithWallet(
        item.id,
        user.uid,
        config.listingExpiryDays || 30,
        fee
      );
      setToastMsg(`Listing renewed for ${config.listingExpiryDays || 30} days!`);
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Renew failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const renderSponsorBanner = (banner: PartsSponsorBannerRecord | null) => {
    if (!banner) return null;
    const href = isSafeHttpUrl(banner.targetUrl) ? banner.targetUrl : '';
    const inner = (
      <div className="bg-white border border-slate-200 hover:border-[#0B1F4D] rounded-xl overflow-hidden flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 transition-colors">
        {banner.imageUrl && (
          <img
            src={banner.imageUrl}
            alt={banner.title}
            referrerPolicy="no-referrer"
            className="w-full sm:w-44 h-24 object-cover rounded-lg border border-slate-100 shrink-0"
          />
        )}
        <div className="min-w-0 flex-1 space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">
            Sponsored Wholesaler{banner.district ? ` · ${banner.district}` : ''}
          </span>
          <h3 className="text-sm font-bold text-slate-900 truncate">{banner.title}</h3>
          {banner.subtitle && (
            <p className="text-xs text-slate-600 line-clamp-2">{banner.subtitle}</p>
          )}
        </div>
        {href && (
          <span className="text-xs font-semibold text-[#0B1F4D] inline-flex items-center gap-1 shrink-0">
            <span>Visit</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    );
    if (!href) return inner;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => void incrementSponsorBannerClick(banner.id)}
        className="block"
      >
        {inner}
      </a>
    );
  };

  const handleOwnerToggleSold = async (item: PartsListingRecord) => {
    setOwnerBusyId(`${item.id}_sold`);
    try {
      await updatePartsListingOwner(item.id, {
        status: item.status === 'sold' ? 'active' : 'sold',
      });
      setToastMsg(item.status === 'sold' ? 'Relisted as Active.' : 'Marked as Sold.');
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const handleOwnerDelete = async (item: PartsListingRecord) => {
    setOwnerBusyId(`${item.id}_del`);
    try {
      await deletePartsListing(item.id);
      setToastMsg('Listing deleted.');
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setOwnerBusyId('');
    }
  };

  const openVerificationModal = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setVerifyModalOpen(true);
  };

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;

  const renderFilterControls = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {isBn ? 'ফিল্টার' : 'Filters'}
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[#0B1F4D] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{isBn ? 'রিসেট' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* Category */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">
          {isBn ? 'ক্যাটাগরি' : 'Category'}
        </label>
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('')}
            className={`w-full px-2.5 py-1.5 text-left text-xs rounded-md transition-colors cursor-pointer ${
              !categoryFilter
                ? 'bg-[#0B1F4D] text-white font-semibold'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isBn ? 'সব ক্যাটাগরি' : 'All Categories'}
          </button>
          {PARTS_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.id)}
              className={`w-full px-2.5 py-1.5 text-left text-xs rounded-md transition-colors cursor-pointer ${
                categoryFilter === c.id
                  ? 'bg-[#0B1F4D] text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isBn ? c.labelBn : c.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Condition */}
      <div className="pt-3 border-t border-slate-200 space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">
          {isBn ? 'অবস্থা' : 'Condition'}
        </label>
        <select
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value as '' | PartsCondition)}
          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D]"
        >
          <option value="">{isBn ? 'যেকোনো অবস্থা' : 'Any Condition'}</option>
          {PARTS_CONDITIONS.map((c) => (
            <option key={c.id} value={c.id}>
              {isBn ? c.labelBn : c.labelEn}
            </option>
          ))}
        </select>
      </div>

      {/* Delivery */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">
          {isBn ? 'ডেলিভারি' : 'Delivery'}
        </label>
        <select
          value={deliveryFilter}
          onChange={(e) =>
            setDeliveryFilter(e.target.value as '' | PartsDeliveryOption)
          }
          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D]"
        >
          <option value="">{isBn ? 'সব মাধ্যম' : 'All Options'}</option>
          {PARTS_DELIVERY_OPTIONS.map((d) => (
            <option key={d.id} value={d.id}>
              {isBn ? d.labelBn : d.labelEn}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-700">
          {isBn ? 'দাম (৳)' : 'Price Range (৳)'}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min"
            className="h-9 px-2.5 text-xs border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0B1F4D]"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max"
            className="h-9 px-2.5 text-xs border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#0B1F4D]"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="pt-3 border-t border-slate-200 space-y-2.5">
        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
          />
          <span className="inline-flex items-center gap-1">
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
            {isBn ? 'শুধু ভেরিফায়েড দোকান' : 'Verified Shops Only'}
          </span>
        </label>

        {user && (
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={(e) => setSavedOnly(e.target.checked)}
            />
            <span className="inline-flex items-center gap-1">
              <Bookmark className="w-3.5 h-3.5 text-amber-600" />
              {isBn ? `সেভ করা (${favoriteIds.size})` : `Saved Ads (${favoriteIds.size})`}
            </span>
          </label>
        )}
      </div>
    </div>
  );

  if (!config.enabled && !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-3">
        <Store className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">
          Parts Hub is Temporarily Paused
        </h2>
        <p className="text-sm text-slate-500">
          Marketplace maintenance is underway. Please check back shortly.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] pb-20 md:pb-12">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[110] bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Split Editorial Marketplace Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-emerald-700 tracking-wide tabular-nums">
                  {isBn
                    ? `বাংলাদেশের ${geoTotals.divisions} বিভাগ · ${geoTotals.districts} জেলা · ${geoTotals.upazilas} উপজেলা/থানা · ${geoTotals.unions.toLocaleString()} ইউনিয়ন`
                    : `${geoTotals.divisions} Divisions · ${geoTotals.districts} Districts · ${geoTotals.upazilas} Upazilas/Thanas · ${geoTotals.unions.toLocaleString()} Unions`}
                </p>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B1F4D] leading-tight">
                  {isBn
                    ? 'মাদারবোর্ড, ডিসপ্লে, IC ও টুলস — সরাসরি দোকানদারের সাথে'
                    : 'Buy & Sell Mobile Parts Across All 64 Districts'}
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  {isBn
                    ? 'মোতালেব প্লাজা, গুলিস্তান, রিয়াজউদ্দিন বাজার থেকে শুরু করে প্রতিটি জেলার টেকনিশিয়ানদের সরাসরি ইন-অ্যাপ চ্যাট মার্কেটপ্লেস।'
                    : 'From Motaleb Plaza and Reazuddin Bazar to every district town. Trade displays, pulled boards, ICs, dead scrap & tools with private in-app chat.'}
                </p>
              </div>

              {/* Unified Search + Location + Post Bar */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (activeTab !== 'browse') setActiveTab('browse');
                    }}
                    placeholder={
                      isBn
                        ? 'মডেল, ডিসপ্লে, IC বা দোকানের নাম খুঁজুন...'
                        : 'Search model, display, IC, board or shop...'
                    }
                    className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-[#0B1F4D] text-slate-900"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setLocationModalOpen(true)}
                  className="h-11 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-medium inline-flex items-center justify-between gap-2 cursor-pointer whitespace-nowrap sm:max-w-[230px]"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="truncate">{locationButtonLabel}</span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenPostModal(null)}
                  className="h-11 px-5 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isBn ? 'বিজ্ঞাপন দিন' : 'Post Ad'}</span>
                </button>
              </div>

              {/* Clean Text Metrics Line */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500 pt-0.5 tabular-nums">
                <span>
                  <strong className="text-slate-900">{listings.length}</strong>{' '}
                  {isBn ? 'সক্রিয় বিজ্ঞাপন' : 'active listings'}
                </span>
                <span>
                  <strong className="text-slate-900">8</strong>{' '}
                  {isBn ? 'বিভাগ' : 'divisions'}
                </span>
                <span>
                  <strong className="text-slate-900">{config.freePostsPerMonth}</strong>{' '}
                  {isBn ? 'ফ্রি পোস্ট / মাস' : 'free posts / month'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  {isBn ? 'প্রাইভেট ইন-অ্যাপ চ্যাট' : 'Private chat protection'}
                </span>
              </div>
            </div>

            {/* Right Studio Photography */}
            <div className="lg:col-span-5 hidden sm:block">
              <div className="aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={heroBannerImg}
                  alt="Mobile repair displays, motherboards, ICs, and precision tools"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Optional Slim Promo Line */}
        {config.promoBannerText && (
          <div className="border-t border-slate-100 bg-emerald-50/70">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-2 flex items-center justify-between gap-3 text-xs text-emerald-900">
              <span className="font-medium truncate">{config.promoBannerText}</span>
              <button
                type="button"
                onClick={openVerificationModal}
                className="font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSellerVerified
                  ? isBn
                    ? 'ভেরিফায়েড শপ সক্রিয়'
                    : 'Verified Shop Active'
                  : isBn
                  ? 'ভেরিফায়েড শপ নিন'
                  : 'Get Verified Shop'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main Content Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 space-y-5">
        {/* Segmented Workspace Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto">
            {(
              [
                { id: 'browse', label: isBn ? 'মার্কেটপ্লেস' : 'Browse Market', count: 0 },
                { id: 'wanted', label: isBn ? 'পার্টস খুঁজছি' : 'Wanted', count: wantedRequests.length },
                { id: 'my_posts', label: isBn ? 'আমার শপ ও ডিল' : 'My Posts', count: myListings.length },
                { id: 'messages', label: isBn ? 'মেসেজ ইনবক্স' : 'Messages', count: unreadThreadsCount },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if ((tab.id === 'my_posts' || tab.id === 'messages') && !user) {
                      onRequireAuth();
                      return;
                    }
                    setActiveTab(tab.id);
                  }}
                  className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0B1F4D] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded leading-none ${
                        active
                          ? 'bg-white/20 text-white'
                          : tab.id === 'messages'
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={onOpenWalletTopUp}
                className="h-9 px-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 text-emerald-700" />
                <span className="tabular-nums font-semibold">৳{walletBalanceBdt.toLocaleString()}</span>
              </button>
            )}
            {activeTab === 'browse' && (
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  {isBn ? 'ফিল্টার' : 'Filters'}
                  {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* BROWSE TAB */}
        {activeTab === 'browse' && (
          <div className="space-y-5">
            {renderSponsorBanner(visibleTopBanner)}
            {/* Popular Mobile Markets Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() =>
                  setLocationFilter({ division: '', district: '', upazila: '', unionName: '', area: '' })
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  !locationFilter.division
                    ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                {isBn ? 'সারা বাংলাদেশ' : 'All Bangladesh'}
              </button>
              {TOP_MOBILE_MARKETS.map((m) => {
                const isActive =
                  locationFilter.district === m.district &&
                  locationFilter.area === m.area;
                return (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() =>
                      setLocationFilter({
                        division: m.division,
                        district: m.district,
                        upazila: '',
                        unionName: '',
                        area: m.area,
                      })
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* 8 Divisions Quick Selector Grid (shown when no division is selected) */}
            {!locationFilter.division && !searchQuery.trim() && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                {BANGLADESH_DIVISIONS.map((div) => {
                  const count = countsByDivision[div.nameEn] || 0;
                  return (
                    <button
                      key={div.id}
                      type="button"
                      onClick={() =>
                        setLocationFilter({
                          division: div.nameEn,
                          district: '',
                          upazila: '',
                          unionName: '',
                          area: '',
                        })
                      }
                      className="bg-white border border-slate-200 hover:border-[#0B1F4D] rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {isBn ? div.nameBn : div.nameEn}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {count} {isBn ? 'টি বিজ্ঞাপন' : 'ads'}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Sidebar + Product Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Desktop Left Filter Rail */}
              <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 sticky top-20">
                {renderFilterControls()}
              </aside>

              {/* Right Results Pane */}
              <div className="lg:col-span-9 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {filteredListings.length}
                    </span>
                    <span>
                      {isBn ? 'টি বিজ্ঞাপন পাওয়া গেছে' : 'listings found'}
                      {locationFilter.division
                        ? ` in ${locationButtonLabel}`
                        : ''}
                    </span>
                    {(locationFilter.division || activeFilterCount > 0 || searchQuery) && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-xs font-medium text-[#0B1F4D] hover:underline cursor-pointer"
                      >
                        {isBn ? 'সব দেখান' : 'Clear all'}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-xs text-slate-500 hidden sm:inline">
                      {isBn ? 'সাজান:' : 'Sort:'}
                    </label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D] text-slate-800"
                    >
                      <option value="featured">Featured First</option>
                      <option value="newest">Newest First</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>
                  </div>
                </div>

                {loadingListings ? (
                  <div className="bg-white border border-slate-200 rounded-xl py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0B1F4D]" />
                    <span className="text-xs">Loading marketplace...</span>
                  </div>
                ) : filteredListings.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center space-y-3">
                    <PackageOpen className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-900">
                      {isBn
                        ? 'এই ফিল্টারে কোনো বিজ্ঞাপন নেই'
                        : 'No matching parts found'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                      {listings.length === 0
                        ? isBn
                          ? 'প্রথম বিজ্ঞাপনটি দিয়ে বাংলাদেশের ৬৪ জেলার টেকনিশিয়ানদের সাথে যুক্ত হন!'
                          : 'Be the first technician to post a part, motherboard, or repair tool across all 64 districts.'
                        : isBn
                        ? 'অন্য জেলা বা ক্যাটাগরি নির্বাচন করে চেষ্টা করুন।'
                        : 'Try clearing some filters or switching to All Bangladesh.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      {(activeFilterCount > 0 || locationFilter.division || searchQuery) && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="min-h-[40px] px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          Show All Listings
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenPostModal(null)}
                        className="min-h-[40px] px-5 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{isBn ? 'বিজ্ঞাপন পোস্ট করুন' : 'Post Your First Ad'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                    {filteredListings.map((item) => {
                      const isSaved = favoriteIds.has(item.id);
                      const photo =
                        item.imageUrl || getCategoryFallbackImage(item.category);
                      return (
                        <article
                          key={item.id}
                          onClick={() => setSelectedListing(item)}
                          className="group bg-white border border-slate-200 hover:border-slate-400 rounded-xl overflow-hidden flex flex-col cursor-pointer transition-colors"
                        >
                          <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                            <img
                              src={photo}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                            />
                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1">
                              {item.isFeatured && (
                                <span className="bg-[#0B1F4D] text-white text-[10px] font-semibold tracking-wide px-2 py-1 rounded">
                                  Featured
                                </span>
                              )}
                              {item.isUrgent && (
                                <span className="bg-rose-700 text-white text-[10px] font-semibold tracking-wide px-2 py-1 rounded inline-flex items-center gap-0.5">
                                  <Flame className="w-2.5 h-2.5" />
                                  Urgent
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              aria-label={isSaved ? 'Remove bookmark' : 'Save ad'}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleToggleFavorite(item.id);
                              }}
                              className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                                isSaved
                                  ? 'bg-white text-amber-600 shadow-sm'
                                  : 'bg-slate-900/45 text-white hover:bg-slate-900/70'
                              }`}
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-600' : ''}`}
                              />
                            </button>
                            {item.galleryUrls && item.galleryUrls.length > 1 && (
                              <span className="absolute bottom-2 right-2 bg-slate-900/70 text-white text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums">
                                {item.galleryUrls.length} photos
                              </span>
                            )}
                          </div>

                          <div className="p-4 flex-1 flex flex-col gap-2">
                            <div className="text-[11px] text-slate-500 flex items-center gap-1 min-w-0 truncate">
                              <span className="truncate font-medium text-slate-600">
                                {[item.district, item.upazila || item.area]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0">
                                {getConditionLabel(item.condition, isBn)}
                              </span>
                            </div>

                            <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem]">
                              {item.title}
                            </h3>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="text-lg font-bold text-[#0B1F4D] tabular-nums">
                                  ৳ {item.priceBdt.toLocaleString('en-US')}
                                </span>
                                {item.negotiable && (
                                  <span className="text-[11px] text-slate-400">
                                    Neg.
                                  </span>
                                )}
                              </div>
                              {config.escrowEnabled && item.safeDealEnabled && (
                                <span className="text-[10px] font-semibold text-emerald-800 inline-flex items-center gap-0.5 shrink-0">
                                  <ShieldCheck className="w-3 h-3" />
                                  Safe Deal
                                </span>
                              )}
                            </div>

                            <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMiniShopState({
                                    open: true,
                                    sellerUid: item.sellerUid,
                                    sellerName: item.shopName || item.sellerName,
                                  });
                                }}
                                className="inline-flex items-center gap-1 min-w-0 truncate hover:text-[#0B1F4D] hover:underline cursor-pointer"
                              >
                                <span className="truncate font-medium text-slate-700">
                                  {item.shopName || item.sellerName}
                                </span>
                                {item.sellerVerified && (
                                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                              </button>
                              <span className="inline-flex items-center gap-2 text-[11px] text-slate-500 shrink-0 tabular-nums">
                                <span className="inline-flex items-center gap-0.5">
                                  <Eye className="w-3 h-3 text-slate-400" />
                                  {item.viewsCount ?? 0}
                                </span>
                                {item.hidePhone ? (
                                  <MessageSquare className="w-3 h-3 text-[#0B1F4D]" />
                                ) : (
                                  <Phone className="w-3 h-3 text-emerald-700" />
                                )}
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {renderSponsorBanner(visibleMidBanner)}
              </div>
            </div>
          </div>
        )}

        {/* WANTED / LOOKING-FOR-PART TAB */}
        {activeTab === 'wanted' && (
          <div className="space-y-5">
            {renderSponsorBanner(visibleWantedBanner)}
            <PartsWantedPanel
              requests={wantedRequests}
              currentUid={user?.uid || null}
              currentUserName={
                sellerProfile?.sellerName ||
                user?.displayName ||
                user?.email?.split('@')[0] ||
                'Technician'
              }
              isBn={isBn}
              onRequireAuth={onRequireAuth}
              onNotify={(msg) => setToastMsg(msg)}
              onRespondToRequest={(req) => {
                setToastMsg(
                  isBn
                    ? `অফার কাউন্ট যুক্ত হয়েছে! "${req.title}"-এর জন্য আপনার শপে বিজ্ঞাপন দিন বা ইন-অ্যাপে জানান।`
                    : `Response recorded for "${req.title}"! Post your matching ad or share your Mini-Shop link.`
                );
                handleOpenPostModal(null);
              }}
            />
          </div>
        )}

        {/* MY POSTS TAB */}
        {activeTab === 'my_posts' && (
          <div className="space-y-5">
            {/* Quota & Verified Shop Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    Monthly Post Quota
                    {myMembership?.status === 'active' && (
                      <span className="ml-1.5 text-[11px] font-semibold text-emerald-700">
                        ({myMembership.planLabel})
                      </span>
                    )}
                  </h2>
                  <span className="text-xs font-mono font-bold text-[#0B1F4D] tabular-nums">
                    {usedFreePostsThisMonth} / {effectiveMonthlyLimit}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#0B1F4D] rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        effectiveMonthlyLimit > 0
                          ? (usedFreePostsThisMonth / effectiveMonthlyLimit) * 100
                          : 100
                      )}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Extra posts beyond your monthly quota cost{' '}
                  <strong className="text-slate-800 tabular-nums">
                    ৳{config.extraPostFeeBdt}
                  </strong>{' '}
                  from your wallet. Urgent ৳{config.urgentFeeBdt} · Bump ৳{config.bumpFeeBdt} · Boost 7d ৳{config.boost7DaysFeeBdt}.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenPostModal(null)}
                    className="min-h-[40px] px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Listing</span>
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 text-emerald-600" />
                    <span>Verified Shop Badge</span>
                  </h2>
                  {myVerification && (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        myVerification.status === 'verified'
                          ? 'bg-emerald-50 text-emerald-800'
                          : myVerification.status === 'pending'
                          ? 'bg-amber-50 text-amber-800'
                          : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      {myVerification.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {myVerification?.status === 'verified'
                    ? isBn
                      ? `আপনার শপ "${myVerification.shopName}"-এ ভেরিফাইড ব্যাজ চালু আছে।`
                      : `Your shop "${myVerification.shopName}" displays the Verified badge across all listings.`
                    : myVerification?.status === 'pending'
                    ? isBn
                      ? `"${myVerification.shopName}"-এর আবেদন অ্যাডমিন যাচাইয়ের অপেক্ষায় আছে।`
                      : `Application for "${myVerification.shopName}" is waiting for admin verification.`
                    : isBn
                    ? `এনআইডি কার্ড, ট্রেড লাইসেন্স ও দোকানের ছবি দিয়ে ভেরিফাইড ব্যাজ নিন। এককালীন ফি: ৳${config.verifiedBadgeFeeBdt}।`
                    : `Upload NID card, trade license & shop photo for a Verified Shop badge. One-time fee: ৳${config.verifiedBadgeFeeBdt}.`}
                </p>
                {myVerification && (
                  <p className="text-[11px] font-medium text-slate-600 tabular-nums">
                    {isBn
                      ? `জমাকৃত ডকুমেন্ট: ${myVerification.docCount || 0} / 5টি (শুধুমাত্র অ্যাডমিনের জন্য সংরক্ষিত)`
                      : `Submitted KYC docs: ${myVerification.docCount || 0} / 5 (kept private for admin review)`}
                  </p>
                )}
                {myVerification?.adminNote && (
                  <p className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                    Admin note: {myVerification.adminNote}
                  </p>
                )}
                <button
                  type="button"
                  onClick={openVerificationModal}
                  className="min-h-[40px] px-4 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  {myVerification
                    ? isBn
                      ? 'তথ্য ও ডকুমেন্ট আপডেট করুন'
                      : 'Update Shop & KYC Docs'
                    : isBn
                    ? `আবেদন করুন · ৳${config.verifiedBadgeFeeBdt}`
                    : `Apply · ৳${config.verifiedBadgeFeeBdt}`}
                </button>
              </div>
            </div>

            {/* User Listings */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Your Listings ({myListings.length})
                </h3>
              </div>

              {myListings.length === 0 ? (
                <div className="py-14 px-6 text-center space-y-2.5">
                  <p className="text-sm font-semibold text-slate-800">
                    You have not posted any parts yet
                  </p>
                  <p className="text-xs text-slate-500">
                    List your extra displays, dead motherboards, ICs, or tools to reach technicians nationwide.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenPostModal(null)}
                    className="mt-2 min-h-[40px] px-5 rounded-lg bg-[#0B1F4D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Post First Ad
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myListings.map((item) => {
                    const photo =
                      item.imageUrl || getCategoryFallbackImage(item.category);
                    return (
                      <div
                        key={item.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-slate-50/70"
                      >
                        <img
                          src={photo}
                          alt={item.title}
                          onClick={() => setSelectedListing(item)}
                          className="w-full sm:w-28 aspect-[4/3] object-cover rounded-lg border border-slate-200 cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                                item.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : item.status === 'sold'
                                  ? 'bg-slate-100 text-slate-600'
                                  : item.status === 'pending_review'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-rose-50 text-rose-800'
                              }`}
                            >
                              {item.status.replace('_', ' ')}
                            </span>
                            {item.isFeatured && (
                              <span className="text-[10px] font-semibold bg-[#0B1F4D] text-white px-2 py-0.5 rounded">
                                Featured
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {item.district}
                              {item.area ? ` · ${item.area}` : ''}
                            </span>
                          </div>
                          <h4
                            onClick={() => setSelectedListing(item)}
                            className="text-sm font-bold text-slate-900 truncate cursor-pointer hover:underline"
                          >
                            {item.title}
                          </h4>
                          <p className="text-xs text-slate-600 tabular-nums">
                            <strong className="text-[#0B1F4D]">
                              ৳{item.priceBdt.toLocaleString()}
                            </strong>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{getCategoryLabel(item.category, isBn)}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{item.inquiriesCount} inquiries</span>
                            {item.hidePhone && (
                              <>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <EyeOff className="w-3 h-3" /> Private Chat
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {!item.isFeatured && item.status === 'active' && freeBoostsLeft > 0 && (
                            <button
                              type="button"
                              disabled={Boolean(ownerBusyId)}
                              onClick={() => void handleOwnerFreeCreditBoost(item)}
                              className="h-8 px-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Free Boost</span>
                            </button>
                          )}
                          {!item.isFeatured && item.status === 'active' && (
                            <button
                              type="button"
                              disabled={Boolean(ownerBusyId)}
                              onClick={() => void handleOwnerBoost(item, 7)}
                              className="h-8 px-2.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Boost 7d</span>
                            </button>
                          )}
                          {!item.isUrgent && item.status === 'active' && (
                            <button
                              type="button"
                              disabled={Boolean(ownerBusyId)}
                              onClick={() => void handleOwnerUrgent(item)}
                              className="h-8 px-2.5 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Flame className="w-3 h-3" />
                              <span>Urgent</span>
                            </button>
                          )}
                          {item.status === 'active' && (
                            <button
                              type="button"
                              disabled={Boolean(ownerBusyId)}
                              onClick={() => void handleOwnerBump(item)}
                              className="h-8 px-2.5 rounded-md border border-slate-300 hover:bg-white text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowUpCircle className="w-3 h-3 text-[#0B1F4D]" />
                              <span>Bump</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={Boolean(ownerBusyId)}
                            onClick={() => void handleOwnerRenew(item)}
                            className="h-8 px-2.5 rounded-md border border-slate-300 hover:bg-white text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3 text-emerald-700" />
                            <span>Renew</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenPostModal(item)}
                            className="h-8 px-2.5 rounded-md border border-slate-300 hover:bg-white text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(ownerBusyId)}
                            onClick={() => void handleOwnerToggleSold(item)}
                            className="h-8 px-2.5 rounded-md border border-slate-300 hover:bg-white text-slate-700 text-[11px] font-semibold cursor-pointer"
                          >
                            {item.status === 'sold' ? 'Relist' : 'Sold'}
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(ownerBusyId)}
                            onClick={() => void handleOwnerDelete(item)}
                            aria-label="Delete listing"
                            className="h-8 w-8 rounded-md border border-rose-200 hover:bg-rose-50 text-rose-700 inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {user && (
              <PartsMembershipAndDealsPanel
                uid={user.uid}
                config={config}
                walletBalanceBdt={walletBalanceBdt}
                isBn={isBn}
                myMembership={myMembership}
                mySafeDeals={mySafeDeals}
                myAlerts={myAlerts}
                activeListings={listings}
                onOpenWalletTopUp={onOpenWalletTopUp}
                onNotify={(msg) => setToastMsg(msg)}
                onSearchAlertClick={(alert) => {
                  setSearchQuery(alert.keyword || '');
                  setCategoryFilter((alert.category as '' | PartsCategory) || '');
                  setLocationFilter({
                    division: '',
                    district: alert.district || '',
                    upazila: '',
                    unionName: '',
                    area: '',
                  });
                  setMaxPrice(alert.maxPriceBdt > 0 ? String(alert.maxPriceBdt) : '');
                  setActiveTab('browse');
                }}
              />
            )}
          </div>
        )}

        {/* MESSAGES TAB (Buyer <-> Seller Real-Time Chat) */}
        {activeTab === 'messages' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
            {/* Thread List */}
            <div
              className={`md:col-span-4 border-r border-slate-200 flex flex-col ${
                activeThread ? 'hidden md:flex' : 'flex'
              }`}
            >
              <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Private Chats ({threads.length})
                </h2>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {threads.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No conversations yet. Open any listing and tap Chat In App to message the seller privately.
                  </div>
                ) : (
                  threads.map((t) => {
                    const isBuyer = user?.uid === t.buyerUid;
                    const peerName = isBuyer ? t.sellerName : t.buyerName;
                    const unread = isBuyer ? t.unreadByBuyer : t.unreadBySeller;
                    const active = t.id === activeThreadId;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveThreadId(t.id)}
                        className={`w-full px-4 py-3 text-left transition-colors cursor-pointer ${
                          active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {peerName}
                          </span>
                          {unread && (
                            <span className="text-[10px] font-semibold bg-rose-600 text-white px-1.5 py-0.5 rounded">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-[#0B1F4D] truncate mt-0.5">
                          {t.listingTitle} · ৳{t.listingPriceBdt.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {t.lastMessage || 'No messages yet'}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Active Chat Window */}
            <div
              className={`md:col-span-8 flex flex-col ${
                !activeThread ? 'hidden md:flex' : 'flex'
              }`}
            >
              {activeThread ? (
                <>
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveThreadId('')}
                        className="md:hidden w-8 h-8 rounded-md hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer shrink-0"
                        aria-label="Back to chats"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {user?.uid === activeThread.buyerUid
                            ? activeThread.sellerName
                            : activeThread.buyerName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {activeThread.listingTitle} · {activeThread.listingDistrict} · ৳
                          {activeThread.listingPriceBdt.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/60 max-h-[400px]">
                    {messages.length === 0 ? (
                      <div className="py-8 text-center space-y-3">
                        <p className="text-xs text-slate-500">
                          Start the conversation safely inside UnlockA2Z.
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                          {[
                            'Is this part still available?',
                            'What is your last wholesale price?',
                            'Can you send via courier COD?',
                          ].map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={(e) => void handleSendChat(e, q)}
                              className="px-3 py-1.5 text-[11px] font-medium bg-white border border-slate-200 hover:border-[#0B1F4D] rounded-md cursor-pointer"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      messages.map((m) => {
                        const mine = m.senderUid === user?.uid;
                        return (
                          <div
                            key={m.id}
                            className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] px-3.5 py-2 rounded-xl text-xs sm:text-sm leading-relaxed ${
                                mine
                                  ? 'bg-[#0B1F4D] text-white'
                                  : 'bg-white border border-slate-200 text-slate-800'
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">{m.text}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <form
                    onSubmit={(e) => void handleSendChat(e)}
                    className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={draftMessage}
                      onChange={(e) => setDraftMessage(e.target.value)}
                      placeholder="Write a private message..."
                      className="flex-1 h-10 px-3.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B1F4D]"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !draftMessage.trim()}
                      className="h-10 px-4 rounded-lg bg-[#0B1F4D] hover:bg-[#132f73] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <MessageSquare className="w-9 h-9 mb-2 opacity-60" />
                  <p className="text-xs text-slate-500">
                    Select a conversation on the left to read and reply.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[90] bg-slate-950/55 lg:hidden flex justify-end"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-[85vw] max-w-xs h-full bg-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#0B1F4D]" />
                Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-8 h-8 rounded-md hover:bg-slate-100 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderFilterControls()}</div>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full h-10 rounded-lg bg-[#0B1F4D] text-white text-sm font-semibold cursor-pointer"
              >
                Apply Filters ({filteredListings.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Location Selector Modal */}
      <PartsLocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        selected={locationFilter}
        listingCountsByDivision={countsByDivision}
        listingCountsByDistrict={countsByDistrict}
        onSelect={(loc) => {
          setLocationFilter(loc);
          if (activeTab !== 'browse') setActiveTab('browse');
        }}
      />

      {/* Post / Edit Listing Modal */}
      {user && (
        <PartsPostModal
          open={postModalOpen}
          onClose={() => setPostModalOpen(false)}
          editingListing={editingListing}
          userUid={user.uid}
          userDisplayName={
            sellerProfile?.sellerName ||
            myVerification?.ownerName ||
            user.displayName ||
            user.email?.split('@')[0] ||
            'Technician'
          }
          defaultShopName={
            sellerProfile?.shopName ||
            myVerification?.shopName ||
            myListings[0]?.shopName ||
            ''
          }
          defaultPhone={
            sellerProfile?.contactPhone ||
            myVerification?.phone ||
            myListings[0]?.contactPhone ||
            ''
          }
          defaultWhatsapp={
            sellerProfile?.contactWhatsapp ||
            myListings[0]?.contactWhatsapp ||
            myVerification?.phone ||
            ''
          }
          defaultDivision={
            sellerProfile?.division ||
            myVerification?.division ||
            myListings[0]?.division ||
            'Dhaka'
          }
          defaultDistrict={
            sellerProfile?.district ||
            myVerification?.district ||
            myListings[0]?.district ||
            'Dhaka'
          }
          defaultUpazila={
            sellerProfile?.upazila ||
            myVerification?.upazila ||
            myListings[0]?.upazila ||
            ''
          }
          defaultUnionName={
            sellerProfile?.unionName ||
            myVerification?.unionName ||
            myListings[0]?.unionName ||
            ''
          }
          defaultArea={
            sellerProfile?.area ||
            myVerification?.marketArea ||
            myListings[0]?.area ||
            ''
          }
          defaultCallHours={
            sellerProfile?.callHours ||
            myListings[0]?.callHours ||
            '10 AM - 9 PM'
          }
          defaultHidePhone={
            sellerProfile
              ? sellerProfile.hidePhone
              : myListings[0]
              ? myListings[0].hidePhone
              : true
          }
          defaultDeliveryOption={
            sellerProfile?.deliveryOption ||
            myListings[0]?.deliveryOption ||
            'both'
          }
          savedProfile={sellerProfile}
          isBn={isBn}
          isVerifiedSeller={isSellerVerified}
          isAdminUser={isAdmin}
          config={config}
          usedFreePostsThisMonth={usedFreePostsThisMonth}
          monthlyPostLimit={effectiveMonthlyLimit}
          walletBalanceBdt={walletBalanceBdt}
          onOpenWalletTopUp={onOpenWalletTopUp}
          onProfileSaved={(prof) => setSellerProfile(prof)}
          onSaved={(_id, created) => {
            setToastMsg(
              created
                ? config.requireAdminApproval && !isAdmin
                  ? isBn
                    ? 'বিজ্ঞাপন অ্যাডমিন রিভিউয়ের জন্য পাঠানো হয়েছে!'
                    : 'Ad submitted for admin review!'
                  : isBn
                  ? 'আপনার বিজ্ঞাপন লাইভ হয়েছে! দোকানের ঠিকানাও সেভ রাখা হয়েছে।'
                  : 'Your ad is live! Shop details saved for next time.'
                : isBn
                ? 'বিজ্ঞাপন আপডেট হয়েছে!'
                : 'Listing updated!'
            );
            setActiveTab('my_posts');
          }}
        />
      )}

      {/* Detail Modal */}
      <PartsDetailModal
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        isBn={isBn}
        currentUid={user?.uid || null}
        currentUserName={
          sellerProfile?.sellerName ||
          user?.displayName ||
          user?.email?.split('@')[0] ||
          'Buyer'
        }
        isAdminUser={isAdmin}
        isSaved={selectedListing ? favoriteIds.has(selectedListing.id) : false}
        config={config}
        myMembership={myMembership}
        walletBalanceBdt={walletBalanceBdt}
        fallbackImage={
          selectedListing
            ? getCategoryFallbackImage(selectedListing.category)
            : motherboardIcImg
        }
        onRequireAuth={onRequireAuth}
        onToggleSave={(id) => void handleToggleFavorite(id)}
        onStartChat={(item) => void handleStartChat(item)}
        onEditListing={(item) => handleOpenPostModal(item)}
        onOpenWalletTopUp={onOpenWalletTopUp}
        onOpenShop={(sellerUid, sellerName) =>
          setMiniShopState({ open: true, sellerUid, sellerName })
        }
        onSafeDealCreated={() => setActiveTab('my_posts')}
      />

      {/* Shareable Mini-Shop Modal */}
      <PartsMiniShopModal
        open={miniShopState.open}
        sellerUid={miniShopState.sellerUid}
        sellerNameHint={miniShopState.sellerName}
        listings={listings}
        currentUid={user?.uid || null}
        currentUserName={
          sellerProfile?.sellerName ||
          user?.displayName ||
          user?.email?.split('@')[0] ||
          'Technician'
        }
        isBn={isBn}
        getFallbackImage={(item) => getCategoryFallbackImage(item.category)}
        onClose={() =>
          setMiniShopState((prev) => ({ ...prev, open: false }))
        }
        onSelectListing={(item) => setSelectedListing(item)}
        onRequireAuth={onRequireAuth}
      />

      {/* Verified Shop KYC Application Modal */}
      {user && (
        <PartsKycVerificationModal
          open={verifyModalOpen}
          onClose={() => setVerifyModalOpen(false)}
          uid={user.uid}
          defaultOwnerName={user.displayName || ''}
          existing={myVerification}
          feeBdt={config.verifiedBadgeFeeBdt}
          walletBalanceBdt={walletBalanceBdt}
          isBn={isBn}
          onOpenWalletTopUp={onOpenWalletTopUp}
          onSubmitted={() => {
            setVerifyModalOpen(false);
            setToastMsg(
              isBn
                ? 'ভেরিফিকেশন আবেদন ও ডকুমেন্ট অ্যাডমিনের কাছে পাঠানো হয়েছে!'
                : 'Shop verification & KYC documents sent for admin review!'
            );
          }}
        />
      )}
    </div>
  );
};
