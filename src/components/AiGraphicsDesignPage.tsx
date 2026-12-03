import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  LayoutGrid,
  Palette,
  Pencil,
  PenTool,
  Radio,
  Share2,
  Sparkle,
} from 'lucide-react';
import aiGraphicsStudioHero from '../assets/images/ai_graphics_design_studio_1795168876632.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface AiGraphicsDesignPageProps {
  onBack: () => void;
}

const BOOKMARK_KEY = 'fun_club_bookmark_graphics_design';

export const AiGraphicsDesignPage: React.FC<AiGraphicsDesignPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'graphics-design',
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
    const unsub = subscribeToLiveClass('graphics-design', (record) => {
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
    const title = 'AI Graphics Design';
    const text = 'Design logos, brands & viral creatives with AI like a pro';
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
      showToast('Ready to share AI Graphics Design');
    }
  };

  const features = [
    {
      label: 'AI Logo Design & Branding',
      icon: PenTool,
      iconStyle: 'border-[#FB7185]/45 text-[#FDA4AF] bg-[#2D1229]/85',
    },
    {
      label: 'AI Photoshop & Illustrator Mastery',
      icon: Pencil,
      iconStyle: 'border-[#F472B6]/45 text-[#F9A8D4] bg-[#291330]/85',
    },
    {
      label: 'AI Social Media Posters & Banners',
      icon: LayoutGrid,
      iconStyle: 'border-[#FB7185]/45 text-[#FDBA74] bg-[#2D1528]/85',
    },
    {
      label: 'AI Color Theory & Typography',
      icon: Palette,
      iconStyle: 'border-[#C084FC]/45 text-[#E9D5FF] bg-[#231438]/85',
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#0C0816] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#EC4899] selection:text-white">
      {/* Cosmic Creative Gradient Glow Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-24 w-80 h-80 rounded-full bg-[#EC4899]/16 blur-[120px]" />
        <div className="absolute bottom-1/4 -right-24 w-96 h-96 rounded-full bg-[#9333EA]/18 blur-[125px]" />
        <div className="absolute bottom-10 left-1/3 w-72 h-72 rounded-full bg-[#FB923C]/12 blur-[110px]" />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#0C0816]/80 backdrop-blur-md px-4 sm:px-6 pt-3.5 pb-2.5">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark class'}
              className="w-11 h-11 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-[#F9A8D4] flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Bookmark
                className={`w-5 h-5 stroke-[2.1] ${
                  isBookmarked ? 'fill-[#F472B6] text-[#F472B6]' : 'text-[#F9A8D4]'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share AI Graphics Design Class"
              className="w-11 h-11 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Share2 className="w-5 h-5 stroke-[2.1]" />
            </button>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#1E122E] border border-[#EC4899]/50 text-white text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-32 flex flex-col gap-5">
        {/* Hero Image */}
        <section className="rounded-2xl overflow-hidden border border-[#F472B6]/35 shadow-[0_16px_42px_rgba(0,0,0,0.55)] bg-[#171026]">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={aiGraphicsStudioHero}
                alt="AI creative studio featuring pen-display tablet with AI logo design"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#EC4899]/40 via-[#1E1233] to-[#9333EA]/40 flex items-center justify-center">
                <Palette className="w-14 h-14 text-[#F9A8D4]" />
              </div>
            )}
          </div>
        </section>

        {/* Title with AI Badge & Subtitle */}
        <section className="px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-[1.95rem] sm:text-[2.45rem] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              AI Graphics Design
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#581C87]/80 to-[#BE185D]/80 border border-[#F472B6]/60 text-white text-sm sm:text-base font-extrabold shadow-[0_0_16px_rgba(236,72,153,0.3)]">
              <Sparkle className="w-3.5 h-3.5 fill-[#F9A8D4] text-[#F9A8D4]" />
              <span>AI</span>
            </span>
          </div>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#E2D4F8]">
            Design logos, brands &amp; viral creatives with AI like a pro
          </p>
        </section>

        {/* Middle Card: What you will learn */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-br from-[#F472B6]/65 via-[#9333EA]/45 to-[#FB923C]/55 shadow-[0_0_32px_rgba(236,72,153,0.16)]">
          <div className="rounded-[23px] bg-[#140D22]/94 backdrop-blur-md p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-3 pb-1">
              <Sparkle className="w-5 h-5 fill-[#F9A8D4] text-[#F9A8D4]" />
              <h2
                className="text-lg sm:text-xl font-bold text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                What you will learn
              </h2>
            </div>

            <div className="divide-y divide-white/[0.08]">
              {features.map(({ label, icon: Icon, iconStyle }) => (
                <div key={label} className="flex items-center gap-3.5 py-3.5 first:pt-2 last:pb-1">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${iconStyle}`}
                  >
                    <Icon className="w-5 h-5 stroke-[2]" />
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

      {/* Bottom Sticky Big Coral-Pink-Purple Gradient Join Class Button */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-gradient-to-t from-[#0C0816] via-[#0C0816]/95 to-transparent pt-5 pb-5 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {isClassLive ? (
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-full bg-gradient-to-r from-[#FF7B6B]/45 via-[#EC4899]/45 to-[#A855F7]/45 blur-md animate-pulse pointer-events-none"
              />
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playSound('win');
                  incrementLiveClassParticipants('graphics-design');
                }}
                className="relative w-full py-4 px-6 rounded-full bg-gradient-to-r from-[#FF7B6B] via-[#EC4899] to-[#A855F7] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-[0_0_28px_rgba(236,72,153,0.6)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-300" />
                </span>
                <Radio className="w-5 h-5" />
                <span>Live Now - Join Class</span>
              </a>
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-4 px-6 rounded-full bg-gradient-to-r from-[#FF7B6B] via-[#EC4899] to-[#A855F7] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center opacity-45 cursor-not-allowed"
            >
              Join Class - Waiting for Teacher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
