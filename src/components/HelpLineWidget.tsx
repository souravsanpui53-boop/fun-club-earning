import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, Send, X } from 'lucide-react';
import { playSound } from '../lib/sound';
import {
  HelpLineMessage,
  OUTER_STORE_EVENTS,
  addHelpLineMessage,
  getHelpLineMessages,
} from '../lib/outerStoreSync';

interface HelpLineWidgetProps {
  customerName?: string;
  customerPhone?: string;
  shopName?: string;
  hasBottomNav?: boolean;
}

const QUICK_INQUIRIES = [
  'Where is my order status?',
  'How do I pay with bKash?',
  'What is your return & refund policy?',
  'How do I redeem Lucky Coin?',
];

const CHAT_SESSION_STORAGE_KEY = 'funclub_helpline_chat_session_id';

function getOrCreateChatSessionPhone(defaultPhone?: string): string {
  const cleanDefault = (defaultPhone || '').trim();
  if (cleanDefault) return cleanDefault;
  try {
    const existing = localStorage.getItem(CHAT_SESSION_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();
    const generated = `Guest-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    localStorage.setItem(CHAT_SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'Guest-Chat';
  }
}

function formatMessageTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const HelpLineWidget: React.FC<HelpLineWidgetProps> = ({
  customerName: defaultName = '',
  customerPhone: defaultPhone = '',
  shopName = 'FUN CLUB',
  hasBottomNav = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<string>('');
  const [allMessages, setAllMessages] = useState<HelpLineMessage[]>(() => getHelpLineMessages());
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const resolvedName = useMemo(() => {
    const clean = (defaultName || '').trim();
    return clean && clean !== 'Guest' && clean !== 'Guest Shopper' ? clean : 'Customer';
  }, [defaultName]);

  const resolvedPhone = useMemo(() => getOrCreateChatSessionPhone(defaultPhone), [defaultPhone]);

  useEffect(() => {
    const syncMessages = () => setAllMessages(getHelpLineMessages());
    window.addEventListener(OUTER_STORE_EVENTS.HELPLINE_MESSAGES, syncMessages);
    window.addEventListener('storage', syncMessages);
    return () => {
      window.removeEventListener(OUTER_STORE_EVENTS.HELPLINE_MESSAGES, syncMessages);
      window.removeEventListener('storage', syncMessages);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  const myChatMessages = useMemo(() => {
    const cleanPhone = resolvedPhone.replace(/\s+/g, '');
    let guestFallback = '';
    try {
      guestFallback = (localStorage.getItem(CHAT_SESSION_STORAGE_KEY) || '').replace(/\s+/g, '');
    } catch {}

    return allMessages
      .filter((m) => {
        const msgPhone = (m.customerPhone || '').replace(/\s+/g, '');
        return msgPhone === cleanPhone || (guestFallback && msgPhone === guestFallback);
      })
      .slice()
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [allMessages, resolvedPhone]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [isOpen, myChatMessages.length]);

  const handleOpen = () => {
    playSound('click');
    setAllMessages(getHelpLineMessages());
    setIsOpen(true);
  };

  const handleClose = () => {
    playSound('click');
    setIsOpen(false);
  };

  const sendMessageText = (rawText: string) => {
    const trimmed = rawText.trim().slice(0, 1000);
    if (!trimmed) return;

    addHelpLineMessage({
      customerName: resolvedName,
      customerPhone: resolvedPhone,
      message: trimmed,
    });
    playSound('coin');
    setMessage('');
    setAllMessages(getHelpLineMessages());
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessageText(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessageText(message);
    }
  };

  return (
    <>
      {/* Floating Green Circular HelpLine Chat Button (Bottom-Left above Bottom Nav) */}
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Help Line Live Support"
          className={`fixed left-4 z-45 w-14 h-14 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-[0_6px_20px_rgba(22,163,74,0.42)] flex items-center justify-center transition transform active:scale-95 cursor-pointer ${
            hasBottomNav ? 'bottom-20' : 'bottom-5'
          }`}
        >
          <MessageCircle className="w-7 h-7 text-white fill-white" strokeWidth={1.8} />
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-white shadow-xs"
          />
        </button>
      )}

      {/* Full-Page Live Support Screen */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-support-title"
          className="fixed inset-0 z-[70] w-full h-[100dvh] bg-[#FFF8E7] flex flex-col overflow-hidden"
          style={{ fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif" }}
        >
          {/* 1. Green Header */}
          <header className="shrink-0 bg-[#15803D] text-white px-3 sm:px-5 py-3.5 shadow-md flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                aria-label="Back"
                onClick={handleClose}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition cursor-pointer active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center relative shrink-0">
                <MessageCircle className="w-5 h-5 text-white fill-white" />
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] border border-white" />
              </div>

              <div className="min-w-0">
                <h1
                  id="live-support-title"
                  className="text-base sm:text-lg font-extrabold leading-tight truncate"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Live Support
                </h1>
                <p className="text-[11px] sm:text-xs text-[#DCFCE7] font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] inline-block" />
                  <span>Online • Replies quickly</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close Live Support"
              onClick={handleClose}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition cursor-pointer active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </header>

          {/* 2 & 3. Welcome Message + Quick Inquiries + 4. Chat Area */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-4">
            <div className="max-w-2xl mx-auto space-y-4">
              {/* Welcome Message */}
              <div className="bg-white border border-[#E6DEC8] rounded-2xl rounded-tl-sm p-3.5 sm:p-4 shadow-xs max-w-[92%] sm:max-w-[85%]">
                <p className="text-xs font-extrabold text-[#15803D] mb-1">
                  {shopName} Support Team
                </p>
                <p className="text-xs sm:text-sm text-[#1E293B] leading-relaxed font-medium">
                  Assalamu Alaikum! Welcome to {shopName}, Have questions about orders, products, or deliveries? Our team is here to help you right away.
                </p>
              </div>

              {/* Quick Inquiries */}
              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748B] px-0.5">
                  QUICK INQUIRIES
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_INQUIRIES.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessageText(q)}
                      className="px-3.5 py-2 rounded-full bg-white hover:bg-[#ECFDF5] border border-[#CBD5E1] hover:border-[#16A34A] text-xs font-semibold text-[#1E293B] hover:text-[#15803D] shadow-2xs transition cursor-pointer active:scale-95 text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Open Chat Area for Messages */}
              <div className="pt-2 space-y-3 min-h-[220px]">
                {myChatMessages.map((msg) => (
                  <div key={msg.id} className="space-y-2">
                    {/* Customer Sent Message Bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-[82%] sm:max-w-[75%] rounded-2xl rounded-br-sm bg-[#15803D] text-white px-3.5 py-2.5 shadow-xs">
                        <p className="text-xs sm:text-sm font-medium whitespace-pre-wrap break-words leading-relaxed">
                          {msg.message}
                        </p>
                        <p className="text-[10px] text-[#DCFCE7]/90 text-right mt-1 font-medium">
                          {formatMessageTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Support Reply Bubble (if Admin replied) */}
                    {msg.adminReply && (
                      <div className="flex justify-start">
                        <div className="max-w-[85%] sm:max-w-[78%] rounded-2xl rounded-tl-sm bg-white border border-[#86EFAC] px-3.5 py-2.5 shadow-xs">
                          <span className="block text-[10px] font-extrabold text-[#15803D] uppercase tracking-wide mb-0.5">
                            Live Support Reply
                          </span>
                          <p className="text-xs sm:text-sm text-[#1E293B] font-medium whitespace-pre-wrap break-words leading-relaxed">
                            {msg.adminReply}
                          </p>
                          {msg.repliedAt && (
                            <p className="text-[10px] text-[#64748B] mt-1 font-medium">
                              {formatMessageTime(msg.repliedAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </div>
          </div>

          {/* 5. Bottom Message Composer */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 bg-white border-t border-[#E6DEC8] px-3 sm:px-5 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]"
          >
            <div className="max-w-2xl mx-auto space-y-1.5">
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  rows={1}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
                  onKeyDown={handleKeyDown}
                  placeholder="Write your message..."
                  aria-label="Write your message"
                  className="flex-1 min-h-[44px] max-h-28 px-3.5 py-2.5 rounded-xl bg-[#FFFDF7] border border-[#CBD5E1] focus:border-[#15803D] focus:outline-none text-sm font-medium text-[#1E293B] placeholder:text-[#64748B] resize-none"
                />
                <button
                  type="submit"
                  disabled={!message.trim()}
                  aria-label="Send message"
                  className="h-11 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-[#94A3B8] disabled:cursor-not-allowed text-white text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer shrink-0 active:scale-95"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B] px-1">
                <span>Press Enter to send</span>
                <span className="tabular-nums font-mono">{message.length}/1000</span>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default HelpLineWidget;
