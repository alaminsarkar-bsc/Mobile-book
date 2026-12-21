import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Laptop,
  Loader2,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { fetchAvailableRemoteServices } from '../services/storeService';
import {
  formatSupportContact,
  type CheckoutItem,
  type RemotePlatform,
  type RemoteServiceRecord,
  type StoreSettings,
} from '../types/bookStore';
import { LegalComplianceNotice } from './LegalComplianceNotice';
import { SharePostModal, type SharePostPayload } from './SharePostModal';

interface RemoteServiceViewProps {
  settings: StoreSettings;
  isAdmin: boolean;
  onOrderService: (item: CheckoutItem) => void;
  onOpenAdminServices: () => void;
}

export const RemoteServiceView: React.FC<RemoteServiceViewProps> = ({
  settings,
  isAdmin,
  onOrderService,
  onOpenAdminServices,
}) => {
  const [services, setServices] = useState<RemoteServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'all' | RemotePlatform>(
    'all'
  );
  const [sharePayload, setSharePayload] = useState<SharePostPayload | null>(
    null
  );
  const [highlightedServiceId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('service')?.trim() || '';
  });

  useEffect(() => {
    if (!highlightedServiceId || loading) return;
    const el = document.getElementById(`remote-service-${highlightedServiceId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedServiceId, loading, services]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError('');
    void fetchAvailableRemoteServices()
      .then((list) => {
        if (mounted) setServices(list);
      })
      .catch((err) => {
        if (mounted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Could not load remote services right now.'
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const visibleServices = useMemo(() => {
    if (platformFilter === 'all') return services;
    return services.filter((s) => s.platform === platformFilter);
  }, [services, platformFilter]);

  return (
    <section className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 lg:px-10 py-8 lg:py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold mb-2">
            Online Remote Desk · AnyDesk & TeamViewer
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Android & iPhone Remote Servicing
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            দোকান বা বাসা থেকেই আপনার Windows কম্পিউটারে ফোনটি USB দিয়ে কানেক্ট
            করুন—অর্ডার ও পেমেন্ট কনফার্ম হলেই সরাসরি AnyDesk বা TeamViewer-এর
            মাধ্যমে রিমোটলি বাইপাস, আনলক বা ফ্ল্যাশ সাপোর্ট করে দেওয়া হবে।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 overflow-x-auto no-scrollbar max-w-full">
            {(
              [
                { id: 'all', label: 'All Devices' },
                { id: 'android', label: 'Android' },
                { id: 'iphone', label: 'iPhone / iOS' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlatformFilter(tab.id)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  platformFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminServices}
              className="px-4 py-2 text-xs font-semibold bg-[#0B1F4D] hover:bg-[#132F73] text-white rounded-md cursor-pointer whitespace-nowrap"
            >
              Manage Services
            </button>
          )}
        </div>
      </div>

      {/* 3-Step Remote Process */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <span className="text-xs font-mono font-bold text-blue-700 uppercase">
            01. Book & Pay Online
          </span>
          <h2 className="text-sm font-bold text-slate-900 mt-1 mb-1.5">
            Select Service & Submit TrxID
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            আপনার ডিভাইসের মডেল এবং bKash / Nagad / Rocket / Bank পেমেন্ট TrxID
            সহ রিমোট সার্ভিস অর্ডার সাবমিট করুন।
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <span className="text-xs font-mono font-bold text-blue-700 uppercase">
            02. Connect PC + USB
          </span>
          <h2 className="text-sm font-bold text-slate-900 mt-1 mb-1.5">
            Open AnyDesk & Plug Phone
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            একটি Windows কম্পিউটারে ভালো মানের USB কেবল দিয়ে ফোন কানেক্ট করুন এবং
            AnyDesk বা TeamViewer চালু রাখুন।
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <span className="text-xs font-mono font-bold text-blue-700 uppercase">
            03. Live Remote Execution
          </span>
          <h2 className="text-sm font-bold text-slate-900 mt-1 mb-1.5">
            Live Work & Order Tracking
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            অ্যাডমিন সরাসরি আপনার পিসিতে কানেক্ট হয়ে কাজ সম্পন্ন করবেন এবং My
            Orders-এ লাইভ স্ট্যাটাস আপডেট হবে।
          </p>
        </div>
      </div>

      {/* Services Grid */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B1F4D]" />
          <span className="text-xs font-mono">Loading remote services...</span>
        </div>
      ) : loadError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-6 text-center text-sm text-rose-800 max-w-2xl mx-auto">
          {loadError}
        </div>
      ) : visibleServices.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10 text-center max-w-2xl mx-auto">
          <MonitorSmartphone className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-1">
            Remote Service Catalog Not Published Yet
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            {isAdmin
              ? 'Seller Admin → Remote Services ট্যাব থেকে Android ও iPhone রিমোট বাইপাস সার্ভিসগুলো যোগ করুন বা স্টার্টার সার্ভিস লোড করুন।'
              : `কাস্টম Android বা iPhone রিমোট কাজের জন্য সরাসরি কল বা WhatsApp (${formatSupportContact(settings.whatsappNumber).displayNumber})-এ যোগাযোগ করুন।`}
          </p>
          {!isAdmin && (() => {
            const contact = formatSupportContact(
              settings.whatsappNumber,
              'আসসালামু আলাইকুম, রিমোট সার্ভিস নিয়ে কথা বলতে চাই।'
            );
            return (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href={contact.telHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold rounded-md"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {contact.displayNumber}</span>
                </a>
                <a
                  href={contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Chat</span>
                </a>
              </div>
            );
          })()}
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminServices}
              className="px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md cursor-pointer"
            >
              Configure Remote Services
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleServices.map((service) => {
            const isIphone = service.platform === 'iphone';
            return (
              <article
                key={service.id}
                id={`remote-service-${service.id}`}
                className={`bg-white border rounded-lg overflow-hidden flex flex-col justify-between transition-shadow ${
                  highlightedServiceId === service.id
                    ? 'border-blue-600 ring-2 ring-blue-500/30 shadow-md'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  {service.imageUrl && (
                    <div className="aspect-[16/9] w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                      <img
                        src={service.imageUrl}
                        alt={service.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <div className="p-6 pb-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 uppercase">
                        <Smartphone className="w-3.5 h-3.5" />
                        {isIphone ? 'iPhone / iOS Remote' : 'Android Remote'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="w-3.5 h-3.5" />
                        {service.estimatedTime}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900">
                      {service.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>

                    <div className="bg-slate-50 border border-slate-200 rounded px-3.5 py-2.5 text-xs">
                      <span className="block font-mono uppercase text-[10px] text-slate-500 mb-0.5">
                        Supported Models / Platforms
                      </span>
                      <span className="font-medium text-slate-800">
                        {service.supportedModels}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="block text-[11px] font-mono uppercase text-slate-500">
                      Service Charge
                    </span>
                    <span className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
                      ৳{service.priceBdt}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() =>
                        setSharePayload({
                          typeLabel: 'REMOTE SERVICE',
                          badgeText: isIphone
                            ? 'iPhone / iOS Remote'
                            : 'Android Remote',
                          title: service.title,
                          description: service.description,
                          metaLine: `${service.estimatedTime} · ${service.supportedModels}`,
                          priceBdt: service.priceBdt,
                          imageUrl: service.imageUrl || undefined,
                          pathQuery: `?view=remote&service=${encodeURIComponent(
                            service.id
                          )}`,
                          whatsappNumber: settings.whatsappNumber,
                        })
                      }
                      aria-label={`Share ${service.title}`}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <Share2 className="w-4 h-4 text-blue-700" />
                      <span>Share</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onOrderService({
                          category: 'remote',
                          itemId: service.id,
                          title: service.title,
                          priceBdt: service.priceBdt,
                          subtitle: `${isIphone ? 'iPhone' : 'Android'} · ${service.estimatedTime}`,
                        })
                      }
                      className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                    >
                      <span>Order Remote Service</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Requirements & Support Banner */}
      <div className="bg-slate-900 text-slate-100 rounded-lg p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Laptop className="w-5 h-5 text-blue-300 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-white">
              Requirements Before Remote Session
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Windows 10/11 PC, ভালো USB ডাটা কেবল, AnyDesk / TeamViewer এবং
              স্থিতিশীল ইন্টারনেট সংযোগ রাখুন।
            </p>
            {(() => {
              const contact = formatSupportContact(
                settings.whatsappNumber,
                'আসসালামু আলাইকুম, রিমোট AnyDesk সেশনের জন্য সাহায্য প্রয়োজন।'
              );
              return (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <a
                    href={contact.telHref}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-mono font-semibold rounded"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-300" />
                    <span>Call: {contact.displayNumber}</span>
                  </a>
                  <a
                    href={contact.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-semibold rounded"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp: {contact.displayNumber}</span>
                  </a>
                </div>
              );
            })()}
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 shrink-0">
          <ShieldCheck className="w-4 h-4" />
          <span>Same Verified Payment System</span>
        </div>
      </div>
      {/* Lock Removal & Anti-Illegal Activity Policy */}
      <LegalComplianceNotice variant="full" />

      <SharePostModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />
    </section>
  );
};
