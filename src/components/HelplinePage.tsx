import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  ArcadeUser,
  HelplineConfig,
  formatHelplineWhatsappDigits,
  getCachedHelplineConfig,
  subscribeToHelplineConfig,
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { useStudentCaptainInfo } from '../hooks/useStudentCaptainInfo';

interface HelplinePageProps {
  onBack: () => void;
  studentRecord?: ArcadeUser | null;
  studentId?: string;
  studentName?: string;
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2a10 10 0 0 0-8.66 15l-1.2 4.38 4.49-1.18A10 10 0 1 0 12 2Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M9.4 8.5c-.2-.45-.4-.46-.6-.47h-.5c-.18 0-.46.07-.7.33-.24.26-.92.9-.92 2.2s.94 2.55 1.07 2.73c.13.18 1.82 2.9 4.49 3.95 2.22.87 2.67.7 3.15.65.48-.05 1.56-.64 1.78-1.25.22-.62.22-1.15.15-1.26-.07-.11-.24-.18-.5-.31-.26-.13-1.56-.77-1.8-.86-.24-.09-.42-.13-.59.13-.18.26-.68.86-.83 1.03-.15.18-.31.2-.57.07-.26-.13-1.11-.41-2.11-1.3-.78-.7-1.31-1.56-1.46-1.82-.15-.26-.02-.4.11-.53.12-.12.26-.31.4-.46.13-.15.18-.26.26-.44.09-.18.04-.33-.02-.46-.07-.13-.58-1.43-.81-1.95Z"
      fill="currentColor"
    />
  </svg>
);

const SmsBubbleIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.4A.5.5 0 0 1 5 19v-3.1A2.5 2.5 0 0 1 4 13.5v-8Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <text
      x="12"
      y="11.2"
      textAnchor="middle"
      fill="currentColor"
      fontSize="5.4"
      fontWeight="800"
      fontFamily="sans-serif"
      letterSpacing="0.3"
    >
      SMS
    </text>
  </svg>
);

export const HelplinePage: React.FC<HelplinePageProps> = ({
  onBack,
  studentRecord,
  studentId,
  studentName: fallbackStudentName,
}) => {
  const { studentName, studentID, captainName } = useStudentCaptainInfo(
    studentRecord,
    studentId,
    fallbackStudentName
  );

  const [helplineConfig, setHelplineConfig] = useState<HelplineConfig>(() =>
    getCachedHelplineConfig()
  );

  useEffect(() => {
    const unsubscribe = subscribeToHelplineConfig((cfg) => {
      setHelplineConfig(cfg);
    });
    return () => unsubscribe();
  }, []);

  const managerBanglaMsg =
    `আসসালামু আলাইকুম ম্যাডাম 🙏\nআশা করি ভালো আছেন।\nআমি FUN CLUB এর একজন সদস্য।\nআমার নাম: ${studentName}\nআমার আইডি: ${studentID}\nআমার ক্যাপ্টেন: ${captainName}\nম্যাডাম, একটা জরুরি বিষয়ে আপনার সাহায্য দরকার - আইডি / পেমেন্ট / জরুরি সমস্যা / কাজ করতে গিয়ে সমস্যার জন্য মেসেজ করছি। সময় পেলে একটু দেখবেন প্লিজ।`;

  const ceoBanglaMsg =
    `আসসালামু আলাইকুম স্যার 🙏\nআশা করি ভালো আছেন।\nআমি FUN CLUB এর একজন সদস্য।\nআমার নাম: ${studentName}\nআমার আইডি: ${studentID}\nআমার ক্যাপ্টেন: ${captainName}\nস্যার, একটা বড় সমস্যার জন্য আপনাকে মেসেজ করছি। আপনার একটু সাহায্য পেলে খুব উপকার হতো। সময় পেলে একটু দেখবেন প্লিজ।`;

  const managerWhatsappDigits = formatHelplineWhatsappDigits(helplineConfig.managerWhatsapp);
  const ceoWhatsappDigits = formatHelplineWhatsappDigits(helplineConfig.ceoWhatsapp);

  const managerHref = managerWhatsappDigits
    ? `https://wa.me/${managerWhatsappDigits}?text=${encodeURIComponent(managerBanglaMsg)}`
    : '#';
  const ceoHref = ceoWhatsappDigits
    ? `https://wa.me/${ceoWhatsappDigits}?text=${encodeURIComponent(ceoBanglaMsg)}`
    : '#';

  return (
    <div className="relative min-h-screen bg-[#0a0a0d] text-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Dark Luxury Ambient Gold Background Accents */}
      <div
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{
          backgroundImage:
            'radial-gradient(circle at 80% 18%, rgba(212, 176, 106, 0.14), transparent 42%), radial-gradient(circle at 18% 72%, rgba(212, 176, 106, 0.08), transparent 46%)',
        }}
      />
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 800 1200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M-50 180 Q 320 40 850 260"
          fill="none"
          stroke="#c8a866"
          strokeWidth="1"
        />
        <path
          d="M-50 210 Q 350 75 850 295"
          fill="none"
          stroke="#c8a866"
          strokeWidth="0.6"
        />
        <path
          d="M-50 880 Q 420 710 860 930"
          fill="none"
          stroke="#c8a866"
          strokeWidth="1"
        />
        <line x1="120" y1="0" x2="760" y2="620" stroke="#c8a866" strokeWidth="0.5" />
        <line x1="40" y1="580" x2="720" y2="1200" stroke="#c8a866" strokeWidth="0.5" />
      </svg>

      {/* Minimal Top Back Action */}
      <div className="relative z-10 w-full max-w-xl mx-auto px-4 pt-4 flex items-center">
        <button
          type="button"
          onClick={() => {
            playSound('click');
            onBack();
          }}
          className="w-10 h-10 rounded-xl bg-[#16161a]/90 border border-[#c8a866]/35 hover:border-[#e4c681] text-[#e4c681] hover:text-white flex items-center justify-center transition cursor-pointer active:scale-95 shadow-lg"
          aria-label="Back to Home"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-xl mx-auto px-4 pt-2 pb-10 flex flex-col justify-start">
        {/* Centered Premium Title & Subtitle */}
        <div className="text-center mb-7 sm:mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Helpline
          </h1>
          <p className="mt-2.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-[#d4b06a]">
            FUN CLUB • EARNING COMMUNITY
          </p>
        </div>

        <div className="space-y-6">
          {/* Card 1: Manager - Mukta Islam */}
          <div className="relative rounded-[26px] p-[1px] bg-gradient-to-b from-[#d8b772]/60 via-[#6f5b35]/40 to-[#c8a866]/55 shadow-[0_18px_45px_rgba(0,0,0,0.85)]">
            <div className="rounded-[25px] bg-gradient-to-br from-[#1b1b1f] via-[#141418] to-[#111114] p-4 sm:p-6">
              <div className="rounded-[18px] border border-[#c8a866]/25 p-4 sm:p-5 bg-[#16161a]/60">
                <div className="flex items-center gap-4 sm:gap-6">
                  {/* Left Photo */}
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-2 border-[#d4b06a]/75 shadow-[0_0_24px_rgba(212,176,106,0.2)] shrink-0 bg-[#dcdcdc]">
                    <img
                      src="/assets/helpline-manager.jpg"
                      alt={helplineConfig.managerName}
                      className="w-full h-full object-cover scale-[1.06]"
                    />
                  </div>

                  {/* Right Details */}
                  <div className="flex-1 min-w-0 flex flex-col items-start">
                    <span className="inline-flex items-center px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#e4c681] to-[#c29b4d] text-[#171209] text-xs sm:text-sm font-bold shadow-sm">
                      Manager
                    </span>

                    <h2 className="mt-2.5 text-xl sm:text-[26px] font-bold text-white leading-tight tracking-tight">
                      {helplineConfig.managerName}
                    </h2>

                    <p className="mt-2.5 text-xs sm:text-sm text-zinc-300/90 leading-relaxed">
                      For Emergency Help - ID, Payment, Emergency Problem, Kaj Korte Problem
                    </p>

                    <a
                      href={managerHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!managerWhatsappDigits) {
                          e.preventDefault();
                          return;
                        }
                        playSound('click');
                      }}
                      className="mt-4 w-full bg-gradient-to-b from-[#34d068] to-[#23aa50] hover:from-[#3de073] hover:to-[#27bc59] text-white font-bold text-xs sm:text-sm py-2.5 sm:py-3 px-3.5 sm:px-4 rounded-xl shadow-[0_8px_20px_rgba(37,211,102,0.28)] flex items-center justify-between gap-2 transition active:scale-[0.98]"
                    >
                      <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <span className="truncate">WhatsApp / SMS</span>
                      <SmsBubbleIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 opacity-95" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: CEO - Rishi Kumar Nath */}
          <div className="relative rounded-[26px] p-[1px] bg-gradient-to-b from-[#d8b772]/60 via-[#6f5b35]/40 to-[#c8a866]/55 shadow-[0_18px_45px_rgba(0,0,0,0.85)]">
            <div className="rounded-[25px] bg-gradient-to-br from-[#1b1b1f] via-[#141418] to-[#111114] p-4 sm:p-6">
              <div className="rounded-[18px] border border-[#c8a866]/25 p-4 sm:p-5 bg-[#16161a]/60">
                <div className="flex items-center gap-4 sm:gap-6">
                  {/* Left Photo */}
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-2 border-[#d4b06a]/75 shadow-[0_0_24px_rgba(212,176,106,0.2)] shrink-0 bg-[#dcdcdc]">
                    <img
                      src="/assets/helpline-ceo.jpg"
                      alt={helplineConfig.ceoName}
                      className="w-full h-full object-cover scale-[1.06]"
                    />
                  </div>

                  {/* Right Details */}
                  <div className="flex-1 min-w-0 flex flex-col items-start">
                    <span className="inline-flex items-center px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#e4c681] to-[#c29b4d] text-[#171209] text-xs sm:text-sm font-bold shadow-sm">
                      CEO
                    </span>

                    <h2 className="mt-2.5 text-xl sm:text-[26px] font-bold text-white leading-tight tracking-tight">
                      {helplineConfig.ceoName}
                    </h2>

                    <p className="mt-2.5 text-xs sm:text-sm text-zinc-300/90 leading-relaxed">
                      For Big Problem Only
                    </p>

                    <a
                      href={ceoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!ceoWhatsappDigits) {
                          e.preventDefault();
                          return;
                        }
                        playSound('click');
                      }}
                      className="mt-4 w-full bg-gradient-to-b from-[#34d068] to-[#23aa50] hover:from-[#3de073] hover:to-[#27bc59] text-white font-bold text-xs sm:text-sm py-2.5 sm:py-3 px-3.5 sm:px-4 rounded-xl shadow-[0_8px_20px_rgba(37,211,102,0.28)] flex items-center justify-between gap-2 transition active:scale-[0.98]"
                    >
                      <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <span className="truncate">WhatsApp / SMS</span>
                      <SmsBubbleIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 opacity-95" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
