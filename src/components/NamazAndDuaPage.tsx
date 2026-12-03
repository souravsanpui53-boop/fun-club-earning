import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Compass,
  Droplets,
  Heart,
  Radio,
  Share2,
  Star,
} from 'lucide-react';
import namazMosqueHero from '../assets/images/namaz_mosque_prayer_1795167826462.jpg';
import muftiSalmanPhoto from '../assets/images/mufti_salman_portrait_1795167825986.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface NamazAndDuaPageProps {
  onBack: () => void;
}

export const NamazAndDuaPage: React.FC<NamazAndDuaPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'namaz-and-dua',
    meetLink: '',
    isLive: false,
  });
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [instructorImgError, setInstructorImgError] = useState(false);

  useEffect(() => {
    const unsub = subscribeToLiveClass('namaz-and-dua', (record) => {
      setLiveClass(record);
    });
    return () => unsub();
  }, []);

  const normalizedLink = normalizeMeetUrl(liveClass.meetLink);
  const isClassLive = Boolean(liveClass.isLive && normalizedLink);

  const handleShare = async () => {
    playSound('click');
    const shareTitle = 'Namaz & Dua Learning';
    const shareText = 'Join Namaz & Dua Learning — Step-by-step Namaz & essential Duas with Mufti Salman.';
    const shareUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      }
    } catch {
      // Fall through to clipboard copy if native share cancelled/unsupported
    }

    try {
      await navigator.clipboard.writeText(`${shareTitle} — ${shareUrl}`);
      setShareToast('Class link copied');
      setTimeout(() => setShareToast(null), 2200);
    } catch {
      setShareToast('Ready to share Namaz & Dua Learning');
      setTimeout(() => setShareToast(null), 2200);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B3D2E] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#07291E]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#0B3D2E]/90 backdrop-blur-md border-b border-[#D4AF37]/25 px-4 sm:px-6 py-3.5">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-full border border-[#D4AF37]/40 bg-[#082d22] hover:bg-[#0e4d3a] text-[#D4AF37] flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <span className="text-xs uppercase tracking-[0.22em] font-semibold text-[#D4AF37]/90">
            Sacred Learning
          </span>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share Namaz and Dua Learning Class"
            className="w-11 h-11 rounded-full border border-[#D4AF37]/40 bg-[#082d22] hover:bg-[#0e4d3a] text-[#D4AF37] flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            {shareToast ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {shareToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#07291E] border border-[#D4AF37] text-[#F4DA84] text-xs font-semibold shadow-lg">
          {shareToast}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-32 flex flex-col gap-6">
        {/* Hero Card */}
        <section className="relative rounded-3xl overflow-hidden border border-[#D4AF37]/60 shadow-[0_18px_45px_rgba(0,0,0,0.45)] bg-[#07291E]">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-[#07291E]">
            {!heroImgError ? (
              <img
                src={namazMosqueHero}
                alt="Man praying respectfully inside a serene mosque"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0B3D2E] via-[#082d22] to-[#051d16] flex items-center justify-center">
                <Compass className="w-14 h-14 text-[#D4AF37]/50" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B3D2E] via-[#0B3D2E]/45 to-transparent" />
          </div>

          <div className="px-5 sm:px-7 pb-7 pt-2 text-center relative -mt-8">
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight text-[#D4AF37] drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Namaz &amp; Dua Learning
            </h1>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-[#E7F3EE]/90 tracking-wide">
              Step-by-step Namaz &amp; essential Duas
            </p>
          </div>
        </section>

        {/* Middle Section: What you will learn */}
        <section className="rounded-2xl border border-[#D4AF37]/70 bg-[#082d22]/90 p-5 sm:p-6 shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
          <h2
            className="text-lg sm:text-xl font-bold text-[#D4AF37] mb-4 tracking-wide"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            What you will learn
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <Droplets className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-white">Wudu &amp; Purification</p>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-white">Five Daily Prayers</p>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-white">Important Surahs</p>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <Heart className="w-5 h-5" />
              </div>
              <p className="text-base font-bold text-white">Daily Masnoon Duas</p>
            </div>
          </div>
        </section>

        {/* Instructor Card */}
        <section className="rounded-2xl border border-[#D4AF37]/70 bg-[#082d22]/90 p-5 sm:p-6 shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-[#0B3D2E] shrink-0">
              {!instructorImgError ? (
                <img
                  src={muftiSalmanPhoto}
                  alt="Mufti Salman - Certified Teacher"
                  referrerPolicy="no-referrer"
                  onError={() => setInstructorImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D4AF37] font-bold text-xl">
                  MS
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className="text-lg sm:text-xl font-bold text-[#F4DA84] truncate"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Mufti Salman
              </h3>
              <p className="text-sm text-[#E7F3EE]/90 font-medium mt-0.5">
                Certified Teacher
              </p>
              <div className="mt-2 flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#D4AF37]">
                <Star className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
                <span>5.0 • Trusted Instructor</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Sticky Big Gold Join Class Button */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-gradient-to-t from-[#06241B] via-[#0B3D2E]/95 to-transparent pt-5 pb-5 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {isClassLive ? (
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-2xl bg-[#D4AF37]/45 blur-md animate-pulse pointer-events-none"
              />
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playSound('win');
                  incrementLiveClassParticipants('namaz-and-dua');
                }}
                className="relative w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#F2D57E] to-[#D4AF37] text-[#07291E] font-extrabold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-[0_0_28px_rgba(212,175,55,0.75)] hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-800 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-900" />
                </span>
                <Radio className="w-5 h-5" />
                <span>Live Now - Join Class</span>
              </a>
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-4 px-6 rounded-2xl bg-[#D4AF37] text-[#07291E] font-extrabold text-base sm:text-lg tracking-wide flex items-center justify-center opacity-45 cursor-not-allowed"
            >
              Join Class - Waiting for Teacher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
