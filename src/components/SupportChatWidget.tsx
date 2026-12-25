import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Loader2,
  LogIn,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  markSupportThreadRead,
  sendSupportMessage,
  subscribeToMySupportThread,
  subscribeToThreadMessages,
  syncSupportThreadPhoto,
} from '../services/storeService';
import {
  formatSupportContact,
  SCHEMA_LIMITS,
  type SupportMessageRecord,
  type SupportThreadRecord,
} from '../types/bookStore';
import { buildPublicShareUrl } from './SharePostModal';

interface SupportChatWidgetProps {
  user: User | null;
  isAdmin: boolean;
  isAdminView?: boolean;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  onSignIn: () => Promise<void>;
  onOpenAdminChat?: () => void;
  whatsappNumber: string;
  bookPriceBdt?: number;
}

const CHAT_TOPICS = [
  'Live Training Admission',
  'Book & Token',
  'Video Courses',
  'Remote Servicing',
  'Wallet & Refund',
] as const;

const buildStudentQuickGreetings = (
  bookPriceBdt: number
): ReadonlyArray<{
  id: string;
  label: string;
  topic: (typeof CHAT_TOPICS)[number];
  text: string;
}> => [
  {
    id: 'training',
    label: '১ মাসের লাইভ ট্রেনিং ও ২০,০০০৳ ফি',
    topic: 'Live Training Admission',
    text: 'আসসালামু আলাইকুম স্যার, আমি ১ মাসের লাইভ শপ প্র্যাকটিক্যাল ট্রেনিং (মোট ফি ৳২০,০০০, সিট বুকিং ৳২,০০০) সম্পর্কে জানতে চাই।',
  },
  {
    id: 'seat',
    label: '২,০০০৳ সিট বুকিং ও Admit Pass',
    topic: 'Live Training Admission',
    text: 'আসসালামু আলাইকুম, আমি ৳২,০০০ সিট বুকিং পেমেন্ট ও Seat Confirmation ID / Admit Pass সম্পর্কে সাহায্য চাচ্ছি।',
  },
  {
    id: 'book',
    label: `৩০৮ পৃষ্ঠার বই (৳${bookPriceBdt}) ও টোকেন হেল্প`,
    topic: 'Book & Token',
    text: `আসসালামু আলাইকুম, হার্ডওয়্যার PDF বই (৳${bookPriceBdt}) ও Access Token অ্যাক্টিভেশন নিয়ে সাহায্য প্রয়োজন।`,
  },
  {
    id: 'remote',
    label: 'রিমোট Android / iPhone সার্ভিস',
    topic: 'Remote Servicing',
    text: 'আসসালামু আলাইকুম, আমার ডিভাইসের রিমোট (AnyDesk) সার্ভিসিং সম্পর্কে কথা বলতে চাই।',
  },
];

const StudentAvatarBadge: React.FC<{
  photoUrl?: string | null;
  name: string;
}> = ({ photoUrl, name }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const initial = (name || 'S').trim().charAt(0).toUpperCase() || 'S';

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-7 h-7 rounded-full object-cover border border-white/30 shrink-0"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="w-7 h-7 rounded-full bg-blue-800 border border-white/25 text-white text-xs font-bold inline-flex items-center justify-center shrink-0"
    >
      {initial}
    </span>
  );
};

export const SupportChatWidget: React.FC<SupportChatWidgetProps> = ({
  user,
  isAdmin,
  isAdminView = false,
  isOpen,
  onToggleOpen,
  onSignIn,
  onOpenAdminChat,
  whatsappNumber,
  bookPriceBdt = 499,
}) => {
  const contact = formatSupportContact(
    whatsappNumber,
    'আসসালামু আলাইকুম স্যার, Al Amin Hardware Academy সম্পর্কে জানতে চাচ্ছি।'
  );
  const quickGreetings = buildStudentQuickGreetings(bookPriceBdt);
  const [thread, setThread] = useState<SupportThreadRecord | null>(null);
  const [messages, setMessages] = useState<SupportMessageRecord[]>([]);
  const [topic, setTopic] = useState<string>(CHAT_TOPICS[0]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [showQuickPrompts, setShowQuickPrompts] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const syncedPhotoForUidRef = useRef<string>('');

  const isVerifiedStudent = Boolean(user && user.emailVerified);

  useEffect(() => {
    if (!isVerifiedStudent || !user || isAdmin) {
      setThread(null);
      return;
    }
    const unsub = subscribeToMySupportThread(user.uid, (nextThread) => {
      setThread(nextThread);
      if (nextThread?.topic) {
        setTopic(nextThread.topic);
      }
    });
    return unsub;
  }, [isVerifiedStudent, user, isAdmin]);

  useEffect(() => {
    if (!isVerifiedStudent || !user || isAdmin || !isOpen) {
      return;
    }
    const unsub = subscribeToThreadMessages(user.uid, setMessages);
    return unsub;
  }, [isVerifiedStudent, user, isAdmin, isOpen]);

  // Backfill student's Google profile image onto existing support threads seamlessly
  useEffect(() => {
    if (
      !isVerifiedStudent ||
      !user ||
      isAdmin ||
      !thread ||
      thread.userPhotoUrl ||
      !user.photoURL ||
      !user.photoURL.startsWith('https://') ||
      syncedPhotoForUidRef.current === user.uid
    ) {
      return;
    }
    syncedPhotoForUidRef.current = user.uid;
    void syncSupportThreadPhoto(user.uid, user.photoURL).catch(() => undefined);
  }, [isVerifiedStudent, user, isAdmin, thread]);

  useEffect(() => {
    if (!isVerifiedStudent || !user || isAdmin || !isOpen || !thread?.unreadByUser) {
      return;
    }
    void markSupportThreadRead({
      threadUid: user.uid,
      readerRole: 'student',
    }).catch(() => undefined);
  }, [isVerifiedStudent, user, isAdmin, isOpen, thread?.unreadByUser]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen]);

  if (isAdmin && isAdminView) {
    return null;
  }

  const hasUnread = Boolean(!isAdmin && thread?.unreadByUser);

  const dispatchMessage = async (textToSend: string, targetTopic?: string) => {
    if (!isVerifiedStudent || !user || isAdmin) return;
    const clean = textToSend.trim();
    if (!clean) return;

    setErrorMsg('');
    setSending(true);
    try {
      await sendSupportMessage({
        threadUid: user.uid,
        senderUid: user.uid,
        senderName: user.displayName || 'Student',
        senderEmail: user.email || '',
        senderPhotoUrl: user.photoURL || '',
        senderRole: 'student',
        topic: targetTopic || topic,
        text: clean,
      });
      setDraft('');
      setShowQuickPrompts(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not send message. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatchMessage(draft);
  };

  const handleQuickGreetingClick = async (
    preset: ReturnType<typeof buildStudentQuickGreetings>[number]
  ) => {
    setTopic(preset.topic);
    await dispatchMessage(preset.text, preset.topic);
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Open Live Chat Support"
          className="fixed bottom-[74px] right-3 md:bottom-5 md:right-5 z-40 min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-full md:rounded-md shadow-lg border border-blue-900 transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Live Chat</span>
          {hasUnread && (
            <span className="font-mono text-[10px] uppercase bg-emerald-500 text-slate-950 font-bold px-1.5 py-0.5 rounded">
              New
            </span>
          )}
        </button>
      )}

      {isOpen && (
        <aside
          aria-label="Live Support Chat"
          className="fixed bottom-[74px] right-3 left-3 sm:left-auto sm:w-96 md:bottom-5 md:right-5 z-50 bg-white border border-slate-300 rounded-xl md:rounded-lg shadow-2xl flex flex-col max-h-[75vh] overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#0B1F4D] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 relative">
            <div className="flex items-center gap-2.5 min-w-0">
              {user && !isAdmin && (
                <StudentAvatarBadge
                  photoUrl={user.photoURL}
                  name={user.displayName || 'Student'}
                />
              )}
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-blue-200">
                  Direct Instructor Support
                </p>
                <h2 className="text-sm font-bold truncate">
                  MD Al Amin Sarkar · Live Chat
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <ChatShareLinkButton />
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                aria-label="Close Live Chat"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isVerifiedStudent ? (
            <div className="p-5 space-y-4 text-center">
              <div className="w-10 h-10 rounded-md bg-blue-50 text-[#0B1F4D] flex items-center justify-center mx-auto">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {user
                    ? 'চ্যাট করতে আপনার Gmail ভেরিফাই/যুক্ত করুন'
                    : 'সরাসরি কথা বলতে Gmail দিয়ে Sign In করুন'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  সিট বুকিং, Admit Pass, বইয়ের টোকেন, ভিডিও কোর্স বা রিমোট
                  সার্ভিস নিয়ে MD Al Amin Sarkar-এর সাথে লাইভ চ্যাট করতে
                  ভেরিফাইড Gmail দিয়ে সাইন-ইন করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{user ? 'Verify / Link Gmail' : 'Sign In with Gmail to Chat'}</span>
              </button>
              <div className="pt-2 border-t border-slate-200 space-y-2">
                <p className="text-[11px] font-medium text-slate-600">
                  অথবা সরাসরি কল বা WhatsApp-এ যোগাযোগ করুন:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={contact.telHref}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-900 text-xs font-mono font-semibold rounded-md"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-700" />
                    <span>Call {contact.displayNumber}</span>
                  </a>
                  <a
                    href={contact.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono font-semibold rounded-md"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp {contact.displayNumber}</span>
                  </a>
                </div>
              </div>
            </div>
          ) : isAdmin ? (
            <div className="p-5 space-y-4 text-center">
              <div className="w-10 h-10 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Signed in as Academy Admin
                </h3>
                <p className="text-xs text-slate-600">
                  শিক্ষার্থী ও কাস্টমারদের সব লাইভ মেসেজের উত্তর দিতে Admin
                  Panel-এর <strong>Live Chat</strong> ইনবক্স ব্যবহার করুন।
                </p>
              </div>
              {onOpenAdminChat && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleOpen(false);
                    onOpenAdminChat();
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
                >
                  Open Admin Live Chat Inbox
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Topic selector */}
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                <label
                  htmlFor="support-chat-topic"
                  className="text-[11px] font-mono uppercase text-slate-500 shrink-0"
                >
                  Topic:
                </label>
                <select
                  id="support-chat-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 text-xs font-medium bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {CHAT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message list & Welcome Auto-Greeting Card */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 min-h-[220px] max-h-[340px]">
                {/* Personalized Academy Auto-Greeting Card */}
                <div className="bg-white border border-blue-200 rounded-md p-3.5 text-xs text-slate-700 space-y-2 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#0B1F4D]">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>
                        আসসালামু আলাইকুম, {user?.displayName || 'Student'}!
                      </span>
                    </span>
                    <span className="text-[10px] font-mono uppercase text-blue-700 font-semibold">
                      Welcome
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-600">
                    <strong>Al Amin Hardware Academy</strong>-তে স্বাগতম। ১
                    মাসের লাইভ শপ ট্রেনিং (ফি ৳২০,০০০ · বুকিং ৳২,০০০), Admit
                    Pass, ৩০৮ পৃষ্ঠার বই (বর্তমান সেল মূল্য ৳{bookPriceBdt})
                    অথবা রিমোট সার্ভিস নিয়ে নিচের যেকোনো বাটনে ট্যাপ করে অথবা
                    সরাসরি লিখে মেসেজ পাঠান।
                  </p>
                  {(messages.length === 0 || showQuickPrompts) && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {quickGreetings.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={sending}
                          onClick={() => void handleQuickGreetingClick(preset)}
                          className="text-left px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 border border-blue-200 text-[#0B1F4D] text-[11px] font-semibold rounded transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {messages.map((msg) => {
                  const isMine = msg.senderRole === 'student';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      }`}
                    >
                      <span className="text-[10px] font-mono text-slate-500 mb-0.5 px-1">
                        {isMine
                          ? 'You'
                          : `${msg.senderName || 'MD Al Amin Sarkar'} · Admin`}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-md px-3 py-2 text-xs leading-relaxed break-words whitespace-pre-wrap ${
                          isMine
                            ? 'bg-[#0B1F4D] text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {msg.text}
                      </div>
                      {msg.createdAt?.toDate && (
                        <span className="text-[10px] text-slate-400 mt-0.5 px-1 tabular-nums">
                          {msg.createdAt.toDate().toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="px-3.5 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowQuickPrompts((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {showQuickPrompts
                        ? 'Hide Quick Greetings'
                        : 'Quick Prompts'}
                    </span>
                  </button>
                ) : (
                  <span className="text-[10px] font-mono text-slate-500">
                    Direct Helpline:
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <a
                    href={contact.telHref}
                    className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-blue-700 hover:underline"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{contact.displayNumber}</span>
                  </a>
                  <a
                    href={contact.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700 hover:underline"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span>WhatsApp {contact.displayNumber}</span>
                  </a>
                </div>
              </div>

              {errorMsg && (
                <div className="px-3.5 py-2 bg-rose-50 border-t border-rose-200 text-[11px] text-rose-800">
                  {errorMsg}
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  required
                  minLength={SCHEMA_LIMITS.chatMessageText.min}
                  maxLength={SCHEMA_LIMITS.chatMessageText.max}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="আপনার প্রশ্ন লিখুন..."
                  className="flex-1 min-w-0 min-h-[40px] px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send Message"
                  className="min-w-[44px] min-h-[40px] inline-flex items-center justify-center px-3 bg-[#0B1F4D] hover:bg-[#132F73] disabled:bg-slate-300 text-white rounded-md transition-colors cursor-pointer shrink-0"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </>
          )}
        </aside>
      )}
    </>
  );
};

const ChatShareLinkButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'contact' | 'chat' | null>(null);

  const contactUrl = buildPublicShareUrl('?view=contact');
  const directChatUrl = buildPublicShareUrl('?chat=1');

  const contactText =
    'MD Al Amin Sarkar-এর সাথে সরাসরি লাইভ চ্যাট, WhatsApp বা ফোনে যোগাযোগ করুন:';
  const directChatText =
    'MD Al Amin Sarkar-এর সাথে ওয়েবসাইটে সরাসরি লাইভ চ্যাট করুন:';

  const handleCopy = async (key: 'contact' | 'chat', url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleNativeShare = async (
    key: 'contact' | 'chat',
    title: string,
    text: string,
    url: string
  ) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopy(key, url);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Share Live Chat Link"
        title="Share Chat / Contact Link"
        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 max-w-[calc(100vw-2rem)] bg-white text-slate-900 border border-slate-200 rounded-lg shadow-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-900">
              শেয়ারযোগ্য চ্যাট লিংক
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Close share menu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {(
            [
              {
                key: 'contact' as const,
                title: 'চয়েস লিংক (Chat + WhatsApp + Call)',
                text: contactText,
                url: contactUrl,
              },
              {
                key: 'chat' as const,
                title: 'সরাসরি চ্যাট লিংক (Chat Auto-Open)',
                text: directChatText,
                url: directChatUrl,
              },
            ]
          ).map((entry) => {
            const waHref = `https://wa.me/?text=${encodeURIComponent(
              `${entry.text} ${entry.url}`
            )}`;
            const fbHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              entry.url
            )}&quote=${encodeURIComponent(entry.text)}`;

            return (
              <div
                key={entry.key}
                className="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 space-y-2"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-slate-900">
                    {entry.title}
                  </span>
                  <span className="block text-[10px] font-mono text-slate-500 truncate mt-0.5">
                    {entry.url}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleNativeShare(
                        entry.key,
                        'Al Amin Hardware Academy',
                        entry.text,
                        entry.url
                      )
                    }
                    className="min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-[10px] font-semibold rounded cursor-pointer"
                  >
                    <Share2 className="w-3 h-3 shrink-0" />
                    <span>শেয়ার</span>
                  </button>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold rounded"
                  >
                    <MessageCircle className="w-3 h-3 shrink-0" />
                    <span>WA</span>
                  </a>

                  <a
                    href={fbHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold rounded"
                  >
                    <Share2 className="w-3 h-3 shrink-0" />
                    <span>FB</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => void handleCopy(entry.key, entry.url)}
                    className={`min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer transition-colors ${
                      copiedKey === entry.key
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {copiedKey === entry.key ? (
                      <Check className="w-3 h-3 shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 shrink-0" />
                    )}
                    <span>{copiedKey === entry.key ? 'হয়েছে' : 'কপি'}</span>
                  </button>
                </div>
              </div>
            );
          })}

          {copiedKey && (
            <p className="text-[11px] font-semibold text-emerald-700 text-center">
              লিংক কপি হয়েছে!
            </p>
          )}
        </div>
      )}
    </div>
  );
};
