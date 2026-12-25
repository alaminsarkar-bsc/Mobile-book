import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  MessageCircle,
  MessageSquare,
  Phone,
  X,
} from 'lucide-react';
import brandLogoImg from '../assets/images/alamin_brand_logo.png';
import { formatSupportContact } from '../types/bookStore';

interface ContactChannelModalProps {
  isOpen: boolean;
  whatsappNumber: string;
  onClose: () => void;
  onOpenLiveChat: () => void;
}

export const ContactChannelModal: React.FC<ContactChannelModalProps> = ({
  isOpen,
  whatsappNumber,
  onClose,
  onOpenLiveChat,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const contact = formatSupportContact(
    whatsappNumber,
    'আসসালামু আলাইকুম, আমি ওয়েবসাইট থেকে সরাসরি যোগাযোগ করছি।'
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-channel-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B1F4D] text-white px-5 py-5 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact options"
            className="absolute top-3.5 right-3.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <img
              src={brandLogoImg}
              alt="Al Amin Hardware Academy"
              className="w-11 h-11 rounded-lg bg-white p-0.5 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-blue-200 font-semibold">
                Direct Support Desk
              </p>
              <h2
                id="contact-channel-modal-title"
                className="text-base sm:text-lg font-bold leading-snug"
              >
                কোন মাধ্যমে যোগাযোগ করতে চান?
              </h2>
            </div>
          </div>
          <p className="text-xs text-blue-100 mt-2.5 leading-relaxed">
            আপনার সুবিধামতো নিচের যেকোনো একটি মাধ্যমে সরাসরি MD Al Amin
            Sarkar-এর সাথে কথা বলুন।
          </p>
        </div>

        {/* Channel Choices */}
        <div className="p-5 space-y-3">
          {/* Option 1: Live Chat on Website */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLiveChat();
            }}
            className="w-full text-left group flex items-center justify-between gap-3 p-4 rounded-xl bg-[#0B1F4D] hover:bg-[#132F73] text-white transition-colors shadow-sm cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-bold">
                  ওয়েবসাইটে লাইভ চ্যাট করুন
                </span>
                <span className="block text-xs text-blue-200 mt-0.5">
                  সরাসরি ইনবক্স চ্যাট বক্স ওপেন করে মেসেজ পাঠান
                </span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-blue-200 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>

          {/* Option 2: WhatsApp */}
          <a
            href={contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full group flex items-center justify-between gap-3 p-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-bold">
                  WhatsApp-এ যোগাযোগ করুন
                </span>
                <span className="block text-xs font-mono text-emerald-100 mt-0.5">
                  {contact.displayNumber}
                </span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-emerald-100 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </a>

          {/* Option 3: Direct Phone Call */}
          <a
            href={contact.telHref}
            onClick={onClose}
            className="w-full group flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5 text-[#0B1F4D]" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-bold">
                  সরাসরি কল করুন
                </span>
                <span className="block text-xs font-mono text-slate-600 mt-0.5">
                  {contact.displayNumber}
                </span>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </a>
        </div>
      </div>
    </div>,
    document.body
  );
};
