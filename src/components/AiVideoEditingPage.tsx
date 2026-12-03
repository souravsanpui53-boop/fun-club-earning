import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Clapperboard,
  Mic,
  PlaySquare,
  Radio,
  Share2,
  Sparkle,
  Wand2,
} from 'lucide-react';
import aiVideoStudioHero from '../assets/images/ai_video_editing_studio_1795168672453.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface AiVideoEditingPageProps {
  onBack: () => void;
}

const BOOKMARK_KEY = 'fun_club_bookmark_video_editing';

export const AiVideoEditingPage: React.FC<AiVideoEditingPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'video-editing',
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
    const unsub = subscribeToLiveClass('video-editing', (record) => {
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
    const title = 'AI Video Editing';
    const text = 'Create viral videos with AI - 10x faster';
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
      showToast('Ready to share AI Video Editing');
    }
  };

  const features = [
    {
      title: 'AI Auto Editing & Captions',
      desc: 'Generate cuts, transitions & captions instantly',
      icon: Sparkle,
      accent: 'border-[#38BDF8]/50 text-[#67E8F9] bg-[#0E2942]/80',
    },
    {
      title: 'AI Voiceover & Script',
      desc: 'AI-generated voiceovers & smart scripts',
      icon: Mic,
      accent: 'border-[#A855F7]/50 text-[#D8B4FE] bg-[#21153B]/80',
    },
    {
      title: 'AI Reels Shorts & YouTube',
      desc: 'Create viral shorts optimized for Reels & YouTube',
      icon: PlaySquare,
      accent: 'border-[#38BDF8]/50 text-[#7DD3FC] bg-[#0F2442]/80',
    },
    {
      title: 'AI Effects & Trending Templates',
      desc: 'Apply trending effects & templates with one tap',
      icon: Wand2,
      accent: 'border-[#C084FC]/50 text-[#E9D5FF] bg-[#261642]/80',
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#070B18] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#38BDF8] selection:text-[#070B18]">
      {/* Subtle Futuristic Ambient Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-24 w-80 h-80 rounded-full bg-[#38BDF8]/12 blur-[110px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#8B5CF6]/16 blur-[120px]" />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#070B18]/85 backdrop-blur-md px-4 sm:px-6 pt-3.5 pb-2">
        <div className="max-w-2xl mx-auto flex items-center justify-between rounded-2xl border border-[#38BDF8]/25 bg-[#0D1326]/90 px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-xl hover:bg-white/[0.08] text-[#7DD3FC] flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark class'}
              className="w-11 h-11 rounded-xl hover:bg-white/[0.08] text-[#C4B5FD] flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Bookmark
                className={`w-5 h-5 stroke-[2.1] ${
                  isBookmarked ? 'fill-[#38BDF8] text-[#38BDF8]' : 'text-[#C4B5FD]'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share AI Video Editing Class"
              className="w-11 h-11 rounded-xl hover:bg-white/[0.08] text-[#7DD3FC] flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Share2 className="w-5 h-5 stroke-[2.1]" />
            </button>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#0F172E] border border-[#38BDF8]/50 text-white text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-3 pb-32 flex flex-col gap-5">
        {/* Hero Image */}
        <section className="rounded-2xl overflow-hidden border border-[#56CCF2]/45 shadow-[0_0_32px_rgba(56,189,248,0.18)] bg-[#0C1326]">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={aiVideoStudioHero}
                alt="Futuristic AI video editing studio with AI Auto-Editing screen and Smart Captions"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0EA5E9]/35 via-[#131B36] to-[#7C3AED]/40 flex items-center justify-center">
                <Clapperboard className="w-14 h-14 text-[#7DD3FC]" />
              </div>
            )}
          </div>
        </section>

        {/* Title with AI Badge & Subtitle */}
        <section className="px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-[2rem] sm:text-[2.5rem] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              AI Video Editing
            </h1>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-gradient-to-r from-[#2E89FF] to-[#8B5CF6] border border-[#67E8F9]/55 text-white text-sm sm:text-base font-extrabold shadow-[0_0_16px_rgba(56,189,248,0.35)]">
              <span>AI</span>
              <Sparkle className="w-3.5 h-3.5 fill-white text-white" />
            </span>
          </div>
          <p className="mt-1.5 text-base sm:text-lg font-medium text-[#7DD3FC]">
            Create viral videos with AI - 10x faster
          </p>
        </section>

        {/* Middle Card: What you will learn */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-br from-[#38BDF8]/65 via-[#3B82F6]/40 to-[#9333EA]/70 shadow-[0_0_30px_rgba(56,189,248,0.14)]">
          <div className="rounded-[23px] bg-[#0B1224]/95 backdrop-blur-md p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-3 pb-1">
              <Sparkle className="w-5 h-5 fill-[#7DD3FC] text-[#7DD3FC]" />
              <h2
                className="text-lg sm:text-xl font-bold text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                What you will learn
              </h2>
            </div>

            <div className="divide-y divide-white/[0.08]">
              {features.map(({ title, desc, icon: Icon, accent }) => (
                <div key={title} className="flex items-center gap-3.5 py-3.5 first:pt-2 last:pb-1">
                  <div
                    className={`w-11 h-11 rounded-full border flex items-center justify-center shrink-0 ${accent}`}
                  >
                    <Icon className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base sm:text-[17px] font-bold text-white leading-snug">
                      {title}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300/85 mt-0.5 leading-snug">
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Sticky Big Blue-Purple Gradient Join Class Button */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-gradient-to-t from-[#070B18] via-[#070B18]/95 to-transparent pt-5 pb-5 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {isClassLive ? (
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-[#4FD1F9]/45 to-[#7C3AED]/45 blur-md animate-pulse pointer-events-none"
              />
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playSound('win');
                  incrementLiveClassParticipants('video-editing');
                }}
                className="relative w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#4FD1F9] via-[#5B6CFA] to-[#7C3AED] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-[0_0_28px_rgba(79,209,249,0.55)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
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
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#4FD1F9] via-[#5B6CFA] to-[#7C3AED] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center opacity-45 cursor-not-allowed"
            >
              Join Class - Waiting for Teacher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
