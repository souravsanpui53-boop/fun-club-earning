import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Layers,
  Palette,
  Radio,
  Scissors,
  Wand2,
  Zap,
} from 'lucide-react';
import photoEditingStudioHero from '../assets/images/photo_editing_studio_1795168340001.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface PhotoEditingPageProps {
  onBack: () => void;
}

const BOOKMARK_KEY = 'fun_club_bookmark_photo_editing';

export const PhotoEditingPage: React.FC<PhotoEditingPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'photo-editing',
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
  const [bookmarkToast, setBookmarkToast] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

  useEffect(() => {
    const unsub = subscribeToLiveClass('photo-editing', (record) => {
      setLiveClass(record);
    });
    return () => unsub();
  }, []);

  const normalizedLink = normalizeMeetUrl(liveClass.meetLink);
  const isClassLive = Boolean(liveClass.isLive && normalizedLink);

  const handleToggleBookmark = () => {
    playSound('click');
    const next = !isBookmarked;
    setIsBookmarked(next);
    try {
      localStorage.setItem(BOOKMARK_KEY, String(next));
    } catch {}
    setBookmarkToast(next ? 'Class bookmarked' : 'Bookmark removed');
    setTimeout(() => setBookmarkToast(null), 1800);
  };

  const learningItems = [
    { label: 'Photoshop & Lightroom', icon: Zap },
    { label: 'Color Grading & Exposure', icon: Palette },
    { label: 'Background Removal & Clipping Path', icon: Scissors },
    { label: 'Skin Retouching & Commercial Editing', icon: Wand2 },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#0D0A14] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#FF7D45] selection:text-white">
      {/* Subtle Creative Ambient Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-[#FF7B3D]/14 blur-[110px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#8B4CFF]/18 blur-[120px]" />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#0D0A14]/80 backdrop-blur-md px-4 sm:px-6 pt-3.5 pb-2.5">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <button
            type="button"
            onClick={handleToggleBookmark}
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark class'}
            className="w-11 h-11 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-[#8B5CF6]/35 text-[#D8B4FE] flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <Bookmark
              className={`w-5 h-5 stroke-[2.1] ${
                isBookmarked ? 'fill-[#FF8A4C] text-[#FF8A4C]' : 'text-[#D8B4FE]'
              }`}
            />
          </button>
        </div>
      </header>

      {bookmarkToast && (
        <div className="fixed top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#1C142B] border border-[#8B5CF6]/50 text-white text-xs font-semibold shadow-lg">
          {bookmarkToast}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-2 pb-32 flex flex-col gap-5">
        {/* Hero Image */}
        <section className="rounded-2xl overflow-hidden border border-white/12 shadow-[0_18px_45px_rgba(0,0,0,0.55)] bg-[#151020]">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={photoEditingStudioHero}
                alt="Photo editor working on Before and After retouching monitor with camera on desk"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#FF7B3D]/40 via-[#25163B] to-[#7C3AED]/40 flex items-center justify-center">
                <Camera className="w-14 h-14 text-white/80" />
              </div>
            )}
          </div>
        </section>

        {/* Title & Subtitle */}
        <section className="px-1">
          <h1
            className="text-[2.15rem] sm:text-[2.6rem] font-extrabold text-white tracking-tight leading-tight"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            Photo Editing
          </h1>
          <p className="mt-1.5 text-base sm:text-lg font-medium text-[#A995D6]">
            Professional photo editing mastery
          </p>
        </section>

        {/* Middle Card: Dark Card with Glowing Orange-Purple Border */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-br from-[#FF8B47]/65 via-[#9333EA]/45 to-[#8B5CF6]/70 shadow-[0_0_32px_rgba(139,92,246,0.18)]">
          <div className="rounded-[23px] bg-[#161121]/95 backdrop-blur-md p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-3 pb-1">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF8B47]/20 to-[#8B5CF6]/25 border border-[#FF8B47]/35 flex items-center justify-center text-[#FF9B63] shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <h2
                className="text-lg sm:text-xl font-bold text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                What you will learn
              </h2>
            </div>

            <div className="divide-y divide-white/[0.08]">
              {learningItems.map(({ label, icon: Icon }) => (
                <div key={label} className="flex items-center gap-3.5 py-3.5 first:pt-2 last:pb-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF8B47] via-[#E1588A] to-[#8B5CF6] flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Icon className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <span className="text-base sm:text-[17px] font-medium text-slate-100">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Sticky Big Orange-Purple Gradient Join Class Button */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-gradient-to-t from-[#0D0A14] via-[#0D0A14]/95 to-transparent pt-5 pb-5 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {isClassLive ? (
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-[#FF8B47]/45 to-[#8B4CFF]/45 blur-md animate-pulse pointer-events-none"
              />
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playSound('win');
                  incrementLiveClassParticipants('photo-editing');
                }}
                className="relative w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FF8B47] via-[#D9598C] to-[#8B4CFF] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-[0_0_28px_rgba(217,89,140,0.6)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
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
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FF8B47] via-[#D9598C] to-[#8B4CFF] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center opacity-45 cursor-not-allowed"
            >
              Join Class - Waiting for Teacher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
