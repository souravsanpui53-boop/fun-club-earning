import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  GraduationCap,
  Radio,
  Share2,
  TrendingUp,
} from 'lucide-react';
import marketingAnalyticsHero from '../assets/images/digital_marketing_analytics_1795169451700.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface DigitalMarketingPageProps {
  onBack: () => void;
}

const BOOKMARK_KEY = 'fun_club_bookmark_digital_marketing';

export const DigitalMarketingPage: React.FC<DigitalMarketingPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'digital-marketing',
    meetLink: '',
    isLive: false,
  });
  const [isBookmarked, setIsBookmarked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BOOKMARK_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    const unsub = subscribeToLiveClass('digital-marketing', (record) => {
      setLiveClass(record);
    });
    return () => unsub();
  }, []);

  const normalizedLink = normalizeMeetUrl(liveClass.meetLink);
  const isClassLive = Boolean(liveClass.isLive && normalizedLink);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 1900);
  };

  const handleToggleBookmark = () => {
    playSound('click');
    const next = !isBookmarked;
    setIsBookmarked(next);
    try {
      localStorage.setItem(BOOKMARK_KEY, String(next));
    } catch {}
    showToast(next ? 'Class bookmarked' : 'Bookmark removed');
  };

  const handleShare = async () => {
    playSound('click');
    const title = 'Digital Marketing';
    const text = 'Grow business, sales & followers with digital marketing';
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(`${title} — ${url}`);
      showToast('Class link copied');
    } catch {
      showToast('Ready to share Digital Marketing');
    }
  };

  const features = [
    { label: 'Social Media Marketing & Branding', icon: BadgeCheck },
    { label: 'SEO & Google Ranking', icon: CheckCircle2 },
    { label: 'Meta Ads & Google Ads', icon: CheckCircle2 },
    { label: 'Email Marketing & Funnel', icon: CheckCircle2 },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#070B16] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#10B981] selection:text-white">
      {/* Blue & Emerald Network Glow Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-24 w-80 h-80 rounded-full bg-[#3B82F6]/14 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#10B981]/16 blur-[125px]" />
      </div>

      {toastMsg && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#0F1B2E] border border-[#10B981]/50 text-white text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-32 flex flex-col gap-5">
        {/* Top Hero Image with Bottom Action Strip */}
        <section className="relative rounded-2xl overflow-hidden border border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.55)] bg-[#0C1424]">
          <div className="relative h-60 sm:h-72 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={marketingAnalyticsHero}
                alt="Modern office laptop showing rising sales analytics and marketing dashboard"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#2563EB]/40 via-[#0F172A] to-[#10B981]/40 flex items-center justify-center">
                <TrendingUp className="w-14 h-14 text-[#34D399]" />
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#070B16]/90 via-[#070B16]/45 to-transparent" />
          </div>

          {/* Action Bar along bottom of Hero matching mockup */}
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label="Back to Home"
              className="w-11 h-11 rounded-xl bg-[#0B1222]/80 hover:bg-[#13203B] border border-white/20 backdrop-blur-md text-white flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="flex-1 max-w-xs mx-auto h-10 rounded-full bg-[#0B1222]/75 border border-white/20 backdrop-blur-md flex items-center justify-center px-4">
              <span className="text-sm font-semibold text-white tracking-wide">
                Class Detail
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share Digital Marketing Class"
                className="w-11 h-11 rounded-full bg-[#0B1222]/80 hover:bg-[#13203B] border border-white/20 backdrop-blur-md text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
              >
                <Share2 className="w-4 h-4 stroke-[2.1]" />
              </button>
              <button
                type="button"
                onClick={handleToggleBookmark}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark class'}
                className="w-11 h-11 rounded-xl bg-[#0B1222]/80 hover:bg-[#13203B] border border-white/20 backdrop-blur-md text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
              >
                <Bookmark
                  className={`w-4 h-4 stroke-[2.1] ${
                    isBookmarked ? 'fill-[#34D399] text-[#34D399]' : 'text-slate-100'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Title with Growth Badge & Subtitle */}
        <section className="px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-[1.95rem] sm:text-[2.45rem] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              Digital Marketing
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#3B82F6] to-[#10B981] text-white text-sm font-bold shadow-[0_0_16px_rgba(16,185,129,0.35)]">
              <TrendingUp className="w-4 h-4 stroke-[2.4]" />
              <span>Growth</span>
            </span>
          </div>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-slate-300">
            Grow business, sales &amp; followers with digital marketing
          </p>
        </section>

        {/* Middle Card: What you will learn */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-br from-[#3B82F6]/65 via-[#06B6D4]/45 to-[#10B981]/70 shadow-[0_0_32px_rgba(16,185,129,0.14)]">
          <div className="rounded-[23px] bg-[#0B1220]/95 backdrop-blur-md p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-3 pb-1">
              <GraduationCap className="w-6 h-6 text-[#38BDF8]" />
              <h2
                className="text-lg sm:text-xl font-bold text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                What you will learn
              </h2>
            </div>

            <div className="divide-y divide-white/[0.08]">
              {features.map(({ label, icon: Icon }) => (
                <div key={label} className="flex items-center gap-3.5 py-3.5 first:pt-2 last:pb-1">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#3B82F6]/30 to-[#10B981]/30 border border-[#38BDF8]/45 flex items-center justify-center text-[#5EEAD4] shrink-0">
                    <Icon className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <span className="text-base sm:text-[17px] font-medium text-slate-100 leading-snug">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Sticky Big Blue-Emerald Gradient Join Class Button */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-gradient-to-t from-[#070B16] via-[#070B16]/95 to-transparent pt-5 pb-5 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {isClassLive ? (
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-[#4F6BFF]/45 to-[#10D898]/45 blur-md animate-pulse pointer-events-none"
              />
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playSound('win');
                  incrementLiveClassParticipants('digital-marketing');
                }}
                className="relative w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#4F6BFF] via-[#26A6D1] to-[#10D898] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-[0_0_28px_rgba(16,216,152,0.5)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-200" />
                </span>
                <Radio className="w-5 h-5" />
                <span>Live Now - Join Class</span>
              </a>
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#4F6BFF] via-[#26A6D1] to-[#10D898] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center opacity-45 cursor-not-allowed"
            >
              Join Class - Waiting for Teacher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
