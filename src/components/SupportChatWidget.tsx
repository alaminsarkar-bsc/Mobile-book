import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Loader2,
  LogIn,
  MessageSquare,
  Phone,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  markSupportThreadRead,
  sendSupportMessage,
  subscribeToMySupportThread,
  subscribeToThreadMessages,
} from '../services/storeService';
import {
  SCHEMA_LIMITS,
  type SupportMessageRecord,
  type SupportThreadRecord,
} from '../types/bookStore';

interface SupportChatWidgetProps {
  user: User | null;
  isAdmin: boolean;
  isAdminView?: boolean;
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  onSignIn: () => Promise<void>;
  onOpenAdminChat?: () => void;
  whatsappNumber: string;
}

const CHAT_TOPICS = [
  'Live Training Admission',
  'Book & Token',
  'Video Courses',
  'Remote Servicing',
  'Wallet & Refund',
] as const;

export const SupportChatWidget: React.FC<SupportChatWidgetProps> = ({
  user,
  isAdmin,
  isAdminView = false,
  isOpen,
  onToggleOpen,
  onSignIn,
  onOpenAdminChat,
  whatsappNumber,
}) => {
  const [thread, setThread] = useState<SupportThreadRecord | null>(null);
  const [messages, setMessages] = useState<SupportMessageRecord[]>([]);
  const [topic, setTopic] = useState<string>(CHAT_TOPICS[0]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || isAdmin) {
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
  }, [user, isAdmin]);

  useEffect(() => {
    if (!user || isAdmin || !isOpen) {
      return;
    }
    const unsub = subscribeToThreadMessages(user.uid, setMessages);
    return unsub;
  }, [user, isAdmin, isOpen]);

  useEffect(() => {
    if (!user || isAdmin || !isOpen || !thread?.unreadByUser) {
      return;
    }
    void markSupportThreadRead({
      threadUid: user.uid,
      readerRole: 'student',
    });
  }, [user, isAdmin, isOpen, thread?.unreadByUser]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isOpen]);

  if (isAdmin && isAdminView) {
    return null;
  }

  const hasUnread = Boolean(!isAdmin && thread?.unreadByUser);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || isAdmin) return;
    const text = draft.trim();
    if (!text) return;

    setErrorMsg('');
    setSending(true);
    try {
      await sendSupportMessage({
        threadUid: user.uid,
        senderUid: user.uid,
        senderName: user.displayName || 'Student',
        senderEmail: user.email || '',
        senderRole: 'student',
        topic,
        text,
      });
      setDraft('');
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

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Open Live Chat Support"
          className="fixed bottom-16 right-3 md:bottom-5 md:right-5 z-40 min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md shadow-lg border border-blue-900 transition-colors cursor-pointer"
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
          className="fixed bottom-16 right-3 left-3 sm:left-auto sm:w-96 md:bottom-5 md:right-5 z-50 bg-white border border-slate-300 rounded-lg shadow-2xl flex flex-col max-h-[75vh] overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#0B1F4D] text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-blue-200">
                Direct Instructor Support
              </p>
              <h2 className="text-sm font-bold truncate">
                MD Al Amin Sarkar · Live Chat
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onToggleOpen(false)}
              aria-label="Close Live Chat"
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded text-blue-100 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!user ? (
            <div className="p-5 space-y-4 text-center">
              <div className="w-10 h-10 rounded-md bg-blue-50 text-[#0B1F4D] flex items-center justify-center mx-auto">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  সরাসরি কথা বলতে Google দিয়ে Sign In করুন
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  সিট বুকিং, Admit Pass, বইয়ের টোকেন, ভিডিও কোর্স বা রিমোট
                  সার্ভিস নিয়ে MD Al Amin Sarkar-এর সাথে লাইভ চ্যাট করতে
                  সাইন-ইন করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs sm:text-sm font-semibold rounded-md cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google to Chat</span>
              </button>
              {whatsappNumber && (
                <p className="text-[11px] font-mono text-slate-500 flex items-center justify-center gap-1.5 pt-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-700" />
                  <span>WhatsApp: {whatsappNumber}</span>
                </p>
              )}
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

              {/* Message list */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 min-h-[220px] max-h-[340px]">
                {messages.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-md p-4 text-xs text-slate-600 space-y-1.5">
                    <p className="font-semibold text-slate-900">
                      আসসালামু আলাইকুম, {user.displayName || 'Student'}!
                    </p>
                    <p className="leading-relaxed">
                      ১ মাসের লাইভ শপ ট্রেনিং, Seat Confirmation ID, বই বা
                      রিমোট সার্ভিস নিয়ে আপনার প্রশ্ন এখানে লিখুন—MD Al Amin
                      Sarkar সরাসরি উত্তর দেবেন।
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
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
                  })
                )}
                <div ref={messagesEndRef} />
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
