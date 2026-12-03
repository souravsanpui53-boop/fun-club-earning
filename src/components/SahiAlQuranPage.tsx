import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Brain, Check, Mic, Radio, Share2, Star } from 'lucide-react';
import quranSilkHero from '../assets/images/quran_green_silk_1795167537687.jpg';
import ustadhAhmadPhoto from '../assets/images/ustadh_ahmad_portrait_1795167538224.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface SahiAlQuranPageProps {
  onBack: () => void;
}

export const SahiAlQuranPage: React.FC<SahiAlQuranPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'sahi-al-quran',
    meetLink: '',
    isLive: false,
  });
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [instructorImgError, setInstructorImgError] = useState(false);

  useEffect(() => {
    const unsub = subscribeToLiveClass('sahi-al-quran', (record) => {
      setLiveClass(record);
    });
    return () => unsub();
  }, []);

  const normalizedLink = normalizeMeetUrl(liveClass.meetLink);
  const isClassLive = Boolean(liveClass.isLive && normalizedLink);

  const handleShare = async () => {
    playSound('click');
    const shareTitle = 'Sahi Al Quran Live Class';
    const shareText = 'Join Sahi Al Quran — Learn Tajweed, Recitation & Memorization with Ustadh Ahmad.';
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
      setShareToast('Ready to share Sahi Al Quran');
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
            className="w-10 h-10 rounded-full border border-[#D4AF37]/40 bg-[#082d22] hover:bg-[#0e4d3a] text-[#D4AF37] flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <span className="text-xs uppercase tracking-[0.22em] font-semibold text-[#D4AF37]/90">
            Sacred Learning
          </span>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share Sahi Al Quran Class"
            className="w-10 h-10 rounded-full border border-[#D4AF37]/40 bg-[#082d22] hover:bg-[#0e4d3a] text-[#D4AF37] flex items-center justify-center transition active:scale-95 cursor-pointer"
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
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            <img
              src={quranSilkHero}
              alt="Holy Quran resting on rich emerald green silk"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B3D2E] via-[#0B3D2E]/45 to-transparent" />
          </div>

          <div className="px-5 sm:px-7 pb-7 pt-2 text-center relative -mt-8">
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight text-[#D4AF37] drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Sahi Al Quran
            </h1>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-[#E7F3EE]/90 tracking-wide">
              Learn Tajweed - Recitation - Memorization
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex sm:flex-col items-center sm:items-start gap-3.5 sm:gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base font-bold text-white">Tajweed</p>
                <p className="text-xs text-[#C7DFD6]/80 mt-0.5">Proper articulation &amp; rules</p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-start gap-3.5 sm:gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <Mic className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base font-bold text-white">Recitation</p>
                <p className="text-xs text-[#C7DFD6]/80 mt-0.5">Fluent melodious Tilawah</p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-start gap-3.5 sm:gap-2.5 rounded-xl border border-[#D4AF37]/30 bg-[#0B3D2E]/80 px-4 py-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37] shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <p className="text-base font-bold text-white">Memorization</p>
                <p className="text-xs text-[#C7DFD6]/80 mt-0.5">Structured Hifz retention</p>
              </div>
            </div>
          </div>
        </section>

        {/* Instructor Card */}
        <section className="rounded-2xl border border-[#D4AF37]/70 bg-[#082d22]/90 p-5 sm:p-6 shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-[#0B3D2E] shrink-0 shadow-[0_0_20px_rgba(212,175,55,0.25)]">
              {!instructorImgError ? (
                <img
                  src={ustadhAhmadPhoto}
                  alt="Ustadh Ahmad - Certified Quran Teacher"
                  onError={() => setInstructorImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#D4AF37] font-bold text-xl">
                  UA
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                className="text-lg sm:text-xl font-bold text-[#F4DA84] truncate"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Ustadh Ahmad
              </h3>
              <p className="text-sm text-[#E7F3EE]/90 font-medium mt-0.5">
                Certified Quran Teacher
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
                  incrementLiveClassParticipants('sahi-al-quran');
                }}
                className="relative w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#F2D57E] to-[#D4AF37] text-[#07291E] font-extrabold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 opacity-100 shadow-[0_0_28px_rgba(212,175,55,0.75)] hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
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
              className="w-full py-4 px-6 rounded-2xl bg-[#082d22] border border-[#D4AF37]/30 text-[#D4AF37]/65 font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-2.5 opacity-55 cursor-not-allowed"
            >
              <Radio className="w-5 h-5 opacity-60" />
              <span>Class Not Live Yet</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
