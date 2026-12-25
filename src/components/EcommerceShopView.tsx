import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User } from 'firebase/auth';
import {
  Check,
  Cpu,
  KeyRound,
  MessageSquareText,
  Package,
  Plus,
  Search,
  Settings,
  Share2,
  ShoppingBag,
  ShoppingCart,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import softwarePackImg from '../assets/images/software_activations_pack_1797321827118.jpg';
import hardwareToolsImg from '../assets/images/microscope_tools_kit_1797321828893.jpg';
import {
  fetchAllPublishedReviewsSummary,
  fetchPublishedStoreProducts,
} from '../services/storeService';
import type {
  CartItem,
  CheckoutItem,
  ProductCategory,
  ProductDeliveryType,
  ReviewRecord,
  StoreProductRecord,
} from '../types/bookStore';
import { LegalComplianceNotice } from './LegalComplianceNotice';
import {
  computeRatingSummary,
  RatingSummaryInline,
  ReviewsSection,
} from './ReviewsSection';
import { QuickShareLinkButton } from './QuickShareLinkButton';
import { SharePostModal, type SharePostPayload } from './SharePostModal';

interface EcommerceShopViewProps {
  user?: User | null;
  onSignIn?: () => Promise<void>;
  cartCount: number;
  isAdmin: boolean;
  onAddToCart: (product: StoreProductRecord) => void;
  onBuyNow: (item: CheckoutItem) => void;
  onOpenCart: () => void;
  onOpenAdminShop: () => void;
  onOpenTerms?: () => void;
  whatsappNumber?: string;
  referrerUid?: string;
  initialProductId?: string;
}

const DELIVERY_LABELS: Record<ProductDeliveryType, string> = {
  instant_license: 'Instant Digital License',
  remote_activation: 'Remote Account Activation',
  courier: 'Nationwide Courier Delivery',
};

export const EcommerceShopView: React.FC<EcommerceShopViewProps> = ({
  user = null,
  onSignIn,
  cartCount,
  isAdmin,
  onAddToCart,
  onBuyNow,
  onOpenCart,
  onOpenAdminShop,
  onOpenTerms,
  whatsappNumber,
  referrerUid,
  initialProductId,
}) => {
  const [products, setProducts] = useState<StoreProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewModalProduct, setReviewModalProduct] =
    useState<StoreProductRecord | null>(null);
  const [sharePayload, setSharePayload] = useState<SharePostPayload | null>(
    null
  );
  const [urlProductId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('product')?.trim() || '';
  });
  const highlightedProductId = initialProductId || urlProductId;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>(
    'all'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedProductId || loading) return;
    const el = document.getElementById(`shop-product-${highlightedProductId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedProductId, loading, products]);

  const refreshReviews = () => {
    fetchAllPublishedReviewsSummary()
      .then((r) => setReviews(r))
      .catch(() => {});
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchPublishedStoreProducts(),
      fetchAllPublishedReviewsSummary().catch(() => [] as ReviewRecord[]),
    ])
      .then(([list, revList]) => {
        if (!active) return;
        setProducts(list);
        setReviews(revList);
        setLoadError('');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Could not load shop products right now.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!reviewModalProduct) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setReviewModalProduct(null);
        refreshReviews();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [reviewModalProduct]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.productCategory !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, categoryFilter, searchTerm]);

  const softwareCount = useMemo(
    () => products.filter((p) => p.productCategory === 'software_license').length,
    [products]
  );
  const hardwareCount = useMemo(
    () => products.filter((p) => p.productCategory === 'hardware_tool').length,
    [products]
  );

  const handleAdd = (product: StoreProductRecord) => {
    onAddToCart(product);
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1500);
  };

  const handleBuySingle = (product: StoreProductRecord) => {
    onBuyNow({
      category: 'product',
      itemId: product.id,
      title: product.title,
      priceBdt: product.priceBdt,
      quantity: 1,
      ...(product.softwareVersion
        ? { softwareVersion: product.softwareVersion }
        : {}),
      subtitle: `${product.brand} · ${DELIVERY_LABELS[product.deliveryType]}`,
    });
  };

  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 sm:py-10 space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0B1F4D] text-white rounded-lg p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-blue-200 font-semibold">
            <KeyRound className="w-4 h-4" />
            <span>Official Software Licenses &amp; Repair Hardware Tools</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
            প্রফেশনাল সফটওয়্যার অ্যাক্টিভেশন ও মাইক্রো-সোল্ডারিং টুলস শপ
          </h1>
          <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
            UnlockTool, Borneo Schematics, Chimera, Pandora-এর অফিসিয়াল লাইসেন্স এবং পরীক্ষিত BGA স্টেনসিল, ফ্লাক্স ও মাল্টিমিটার কিনুন সরাসরি Al Amin Hardware Academy থেকে।
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenCart}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#0B1F4D] hover:bg-blue-50 text-sm font-bold rounded-md transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>View Cart</span>
              <span className="font-mono font-bold tabular-nums px-1.5 py-0.5 bg-[#0B1F4D] text-white rounded text-xs">
                {cartCount}
              </span>
            </button>
            <QuickShareLinkButton
              variant="dark"
              pathQuery="?view=shop"
              title="প্রফেশনাল সফটওয়্যার অ্যাক্টিভেশন ও মাইক্রো-সোল্ডারিং টুলস শপ"
              subtitle="UnlockTool, Borneo Schematics, Chimera ও রিপেয়ার টুলস"
              badge="SHARE SHOP PAGE"
              referrerUid={referrerUid}
            />
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminShop}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>Manage Shop Products</span>
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="bg-white/10 border border-white/15 rounded-md overflow-hidden">
            <img
              src={softwarePackImg}
              alt="Official mobile software licenses and schematics activations"
              className="w-full h-32 sm:h-40 object-cover"
            />
            <div className="p-2.5">
              <p className="text-[11px] font-mono uppercase text-blue-200 font-semibold">
                Software Tools
              </p>
              <p className="text-xs font-bold text-white truncate">
                UnlockTool · Borneo · Chimera
              </p>
            </div>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-md overflow-hidden">
            <img
              src={hardwareToolsImg}
              alt="Micro-soldering hardware repair workbench tools"
              className="w-full h-32 sm:h-40 object-cover"
            />
            <div className="p-2.5">
              <p className="text-[11px] font-mono uppercase text-blue-200 font-semibold">
                Hardware Gear
              </p>
              <p className="text-xs font-bold text-white truncate">
                BGA Stencils · SMD Multimeter
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border cursor-pointer transition-colors ${
              categoryFilter === 'all'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>All Products ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('software_license')}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border cursor-pointer transition-colors ${
              categoryFilter === 'software_license'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Software Licenses &amp; Tools ({softwareCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('hardware_tool')}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-md border cursor-pointer transition-colors ${
              categoryFilter === 'hardware_tool'
                ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Cpu className="w-4 h-4" />
            <span>Hardware &amp; Repair Tools ({hardwareCount})</span>
          </button>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search UnlockTool, Borneo, Stencil..."
            className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-lg p-5 animate-pulse space-y-4"
            >
              <div className="h-44 bg-slate-200 rounded" />
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-4 bg-slate-200 rounded w-full" />
              <div className="h-10 bg-slate-200 rounded w-full" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-lg p-6 text-sm">
          {loadError}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <Package className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            {products.length === 0
              ? 'Shop Catalog Coming Soon'
              : 'No matching products found'}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {products.length === 0
              ? 'সফটওয়্যার লাইসেন্স ও হার্ডওয়্যার টুলস ক্যাটালগ শীঘ্রই যুক্ত হচ্ছে। অ্যাডমিন প্যানেল থেকে "Seed Starter Catalog" বাটনে ক্লিক করে এক ক্লিকেই ক্যাটালগ চালু করা যাবে।'
              : 'Try clearing the search box or switching category tabs.'}
          </p>
          {isAdmin && products.length === 0 && (
            <button
              type="button"
              onClick={onOpenAdminShop}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Open Admin Shop Manager</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredProducts.map((product) => {
            const isSoftware = product.productCategory === 'software_license';
            const fallbackImage = isSoftware ? softwarePackImg : hardwareToolsImg;
            const displayImage = product.imageUrl || fallbackImage;
            const outOfStock = product.stockStatus === 'out_of_stock';
            const preOrder = product.stockStatus === 'pre_order';
            const hasDiscount =
              product.regularPriceBdt > product.priceBdt;
            const discountPct = hasDiscount
              ? Math.round(
                  ((product.regularPriceBdt - product.priceBdt) /
                    product.regularPriceBdt) *
                    100
                )
              : 0;
            const wasAdded = justAddedId === product.id;

            return (
              <article
                key={product.id}
                id={`shop-product-${product.id}`}
                className={`bg-white border rounded-lg overflow-hidden flex flex-col justify-between transition-colors ${
                  highlightedProductId === product.id
                    ? 'border-blue-600 ring-2 ring-blue-500/30 shadow-md'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="relative h-48 bg-slate-100 border-b border-slate-200 overflow-hidden">
                    <img
                      src={displayImage}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-1 text-[10px] font-mono uppercase font-bold rounded border ${
                          isSoftware
                            ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
                            : 'bg-slate-900 text-white border-slate-900'
                        }`}
                      >
                        {isSoftware ? 'Software License' : 'Hardware Tool'}
                      </span>
                      {discountPct > 0 && (
                        <span className="px-2 py-1 text-[10px] font-mono font-bold bg-emerald-700 text-white rounded tabular-nums">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-bold uppercase text-blue-700 truncate">
                        {product.brand}
                      </span>
                      <span
                        className={`font-semibold uppercase shrink-0 ${
                          outOfStock
                            ? 'text-rose-700'
                            : preOrder
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {outOfStock
                          ? 'Out of Stock'
                          : preOrder
                          ? 'Pre-Order'
                          : 'In Stock'}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-slate-900 leading-snug line-clamp-2">
                      {product.title}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {product.subtitle}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-500 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        {product.deliveryType === 'courier' ? (
                          <Truck className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        ) : (
                          <Zap className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        )}
                        <span>{DELIVERY_LABELS[product.deliveryType]}</span>
                      </span>
                      {product.deliveryType === 'instant_license' &&
                        product.autoDeliverEnabled !== false && (
                          <span className="px-1.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-mono text-[10px] font-bold">
                            Auto-Delivery
                          </span>
                        )}
                      {product.softwareVersion && (
                        <span className="px-1.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-800 rounded font-mono text-[10px] font-semibold">
                          {product.softwareVersion}
                        </span>
                      )}
                    </div>
                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <RatingSummaryInline
                        avg={
                          computeRatingSummary(reviews, 'product', product.id).avg
                        }
                        count={
                          computeRatingSummary(reviews, 'product', product.id)
                            .count
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setReviewModalProduct(product)}
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        <MessageSquareText className="w-3 h-3" />
                        <span>Reviews</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 pt-0 space-y-3">
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="text-xl font-extrabold font-mono text-slate-900 tabular-nums">
                        ৳{product.priceBdt.toLocaleString()}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                          ৳{product.regularPriceBdt.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSharePayload({
                          typeLabel: isSoftware
                            ? 'SOFTWARE LICENSE'
                            : 'HARDWARE TOOL',
                          badgeText: product.brand,
                          title: product.title,
                          description: product.subtitle,
                          metaLine: DELIVERY_LABELS[product.deliveryType],
                          priceBdt: product.priceBdt,
                          regularPriceBdt: hasDiscount
                            ? product.regularPriceBdt
                            : undefined,
                          imageUrl: displayImage,
                          pathQuery: `?view=shop&product=${encodeURIComponent(
                            product.id
                          )}`,
                          whatsappNumber,
                          referrerUid,
                        })
                      }
                      aria-label={`Share ${product.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-[11px] font-semibold text-slate-700 cursor-pointer shrink-0 transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-blue-700" />
                      <span>Share</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleAdd(product)}
                      className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed ${
                        wasAdded
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {wasAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => handleBuySingle(product)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{outOfStock ? 'Sold Out' : 'Buy Now'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Lock Remove & Illegal Activity Legal Notice */}
      <LegalComplianceNotice variant="full" onOpenTerms={onOpenTerms} />

      {/* Product Reviews Portal Modal */}
      {reviewModalProduct &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${reviewModalProduct.title} Reviews`}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setReviewModalProduct(null);
                refreshReviews();
              }
            }}
            className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          >
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl my-auto">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <p className="text-[11px] font-mono uppercase text-blue-700 font-semibold">
                    Verified Product Reviews
                  </p>
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {reviewModalProduct.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReviewModalProduct(null);
                    refreshReviews();
                  }}
                  aria-label="Close reviews modal"
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <ReviewsSection
                  targetType="product"
                  targetId={reviewModalProduct.id}
                  targetTitle={reviewModalProduct.title}
                  user={user}
                  onSignIn={onSignIn || (async () => {})}
                  compact
                  referrerUid={referrerUid}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      <SharePostModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />
    </section>
  );
};

export function toCartItem(product: StoreProductRecord): CartItem {
  return {
    productId: product.id,
    title: product.title,
    brand: product.brand,
    productCategory: product.productCategory,
    deliveryType: product.deliveryType,
    priceBdt: product.priceBdt,
    ...(product.softwareVersion
      ? { softwareVersion: product.softwareVersion }
      : {}),
    imageUrl: product.imageUrl,
    quantity: 1,
  };
}
