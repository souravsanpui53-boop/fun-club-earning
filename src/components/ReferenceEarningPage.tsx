import React, { useState } from 'react';
import {
  ArrowLeft,
  BadgeDollarSign,
  Landmark,
  Share2,
  Sparkle,
  UserPlus,
  Users,
} from 'lucide-react';
import referenceEarningGoldHero from '../assets/images/reference_earning_gold_luxury_1795170290200.jpg';
import { playSound } from '../lib/sound';

interface ReferenceEarningPageProps {
  onBack: () => void;
}

const GOLD_PARTICLES = [
  { top: '14%', left: '12%', size: 'w-1.5 h-1.5', opacity: 'opacity-50' },
  { top: '22%', left: '84%', size: 'w-2 h-2', opacity: 'opacity-40' },
  { top: '38%', left: '8%', size: 'w-1 h-1', opacity: 'opacity-60' },
  { top: '44%', left: '91%', size: 'w-1.5 h-1.5', opacity: 'opacity-45' },
  { top: '62%', left: '16%', size: 'w-2 h-2', opacity: 'opacity-35' },
  { top: '69%', left: '88%', size: 'w-1 h-1', opacity: 'opacity-55' },
  { top: '83%', left: '24%', size: 'w-1.5 h-1.5', opacity: 'opacity-45' },
  { top: '88%', left: '76%', size: 'w-2 h-2', opacity: 'opacity-35' },
];

export const ReferenceEarningPage: React.FC<ReferenceEarningPageProps> = ({ onBack }) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleShare = async () => {
    playSound('click');
    const title = 'Reference Earning - FUN CLUB';
    const text = 'Refer friends & earn income from every referral';
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(`${title} — ${url}`);
      setToastMsg('Referral info link copied');
      setTimeout(() => setToastMsg(null), 1900);
    } catch {
      setToastMsg('Ready to share Reference Earning');
      setTimeout(() => setToastMsg(null), 1900);
    }
  };

  const steps = [
    {
      title: 'Share Your Referral Link',
      desc: 'Share your unique link via messages, social or email',
      icon: Share2,
    },
    {
      title: 'Friend Joins Fun Club',
      desc: 'Your friend signs up using your link',
      icon: UserPlus,
    },
    {
      title: 'You Earn Commission',
      desc: 'Earn commission from every purchase they make',
      icon: BadgeDollarSign,
    },
    {
      title: 'Withdraw Your Income',
      desc: 'Cash out your earnings anytime',
      icon: Landmark,
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#050505] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#D4AF37] selection:text-[#080705]">
      {/* Deep Black & Champagne Gold Ambient Glow + Gold Particles */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-72 rounded-full bg-[#D4AF37]/14 blur-[130px]" />
        <div className="absolute top-1/2 -left-24 w-80 h-80 rounded-full bg-[#F5D78E]/10 blur-[130px]" />
        <div className="absolute bottom-8 -right-20 w-80 h-80 rounded-full bg-[#B88924]/14 blur-[130px]" />
        {GOLD_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            style={{ top: p.top, left: p.left }}
            className={`absolute rounded-full bg-[#F5D78E] shadow-[0_0_8px_rgba(245,215,142,0.85)] ${p.size} ${p.opacity}`}
          />
        ))}
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#050505]/85 backdrop-blur-md px-4 sm:px-6 pt-3.5 pb-2.5 border-b border-[#D4AF37]/15">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-xl bg-[#12100B] hover:bg-[#1D1910] border border-[#D4AF37]/45 text-[#F5D78E] flex items-center justify-center transition active:scale-95 cursor-pointer shadow-[0_0_16px_rgba(212,175,55,0.12)]"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share Reference Earning"
            className="w-11 h-11 rounded-xl bg-[#12100B] hover:bg-[#1D1910] border border-[#D4AF37]/45 text-[#F5D78E] flex items-center justify-center transition active:scale-95 cursor-pointer shadow-[0_0_16px_rgba(212,175,55,0.12)]"
          >
            <Share2 className="w-4 h-4 stroke-[2.1]" />
          </button>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#14110A] border border-[#D4AF37] text-[#F5D78E] text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-3 pb-14 flex flex-col gap-5">
        {/* Top Hero Photo */}
        <section className="rounded-2xl overflow-hidden border border-[#E6C36A]/45 shadow-[0_18px_48px_rgba(212,175,55,0.16)] bg-[#0B0A08]">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={referenceEarningGoldHero}
                alt="Friends with golden smartphone and stacks of gold coins"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1B1508] via-[#0C0A07] to-[#261C0A] flex items-center justify-center">
                <Users className="w-14 h-14 text-[#F5D78E]" />
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#050505]/90 to-transparent" />
          </div>
        </section>

        {/* Title with Gold EARNING Badge & Subtitle */}
        <section className="px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-[1.95rem] sm:text-[2.45rem] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              Reference Earning
            </h1>
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-gradient-to-r from-[#F6DDA0] via-[#D4AF37] to-[#B88924] text-[#1A1202] text-xs sm:text-sm font-black tracking-wider shadow-[0_0_20px_rgba(212,175,55,0.45)]">
              EARNING
            </span>
          </div>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#E5D7B8]">
            Refer friends &amp; earn income from every referral
          </p>
        </section>

        {/* Middle Card: Black + Gold Glowing Card */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-b from-[#F5D78E]/75 via-[#D4AF37]/35 to-[#F5D78E]/65 shadow-[0_0_38px_rgba(212,175,55,0.2)]">
          <div className="rounded-[23px] bg-[#0B0A08]/95 backdrop-blur-md p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-3 pb-1">
              <Sparkle className="w-5 h-5 fill-[#F5D78E] text-[#F5D78E]" />
              <h2
                className="text-lg sm:text-xl font-bold text-[#F5D78E]"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                How You Earn
              </h2>
            </div>

            <div className="divide-y divide-[#D4AF37]/15">
              {steps.map(({ title, desc, icon: Icon }) => (
                <div key={title} className="flex items-center gap-4 py-4 first:pt-2 last:pb-1">
                  <div className="w-12 h-12 rounded-full bg-[#161209] border border-[#E6C36A]/65 shadow-[0_0_16px_rgba(212,175,55,0.22)] flex items-center justify-center text-[#F5D78E] shrink-0">
                    <Icon className="w-5 h-5 stroke-[2.1]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base sm:text-[17px] font-bold text-white leading-snug">
                      {title}
                    </p>
                    <p className="text-xs sm:text-sm text-[#CFC4AA] mt-0.5 leading-relaxed">
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
