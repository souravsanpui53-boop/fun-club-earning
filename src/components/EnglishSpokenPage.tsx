import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Lightbulb,
  MessagesSquare,
  Mic,
  Presentation,
  Radio,
} from 'lucide-react';
import businessMeetingHero from '../assets/images/english_business_meeting_1795168083608.jpg';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface EnglishSpokenPageProps {
  onBack: () => void;
}

const BOOKMARK_KEY = 'fun_club_bookmark_spoken_english';

export const EnglishSpokenPage: React.FC<EnglishSpokenPageProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'spoken-english',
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
    const unsub = subscribeToLiveClass('spoken-english', (record) => {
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
    { label: 'Pronunciation & Accent', icon: Mic },
    { label: 'Daily Conversation', icon: MessagesSquare },
    { label: 'Client Communication', icon: Briefcase },
    { label: 'Public Speaking', icon: Presentation },
  ];

  return (
    <div className="min-h-screen w-full bg-white text-[#0A2259] flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-white/95 backdrop-blur-md px-4 sm:px-6 pt-3 pb-2">
        <div className="max-w-2xl mx-auto flex items-center justify-between rounded-2xl border border-[#DCE6F7] bg-white px-3 py-2 shadow-[0_4px_16px_rgba(10,36,99,0.06)]">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-xl bg-[#EEF4FF] hover:bg-[#DFEAFE] text-[#082B7A] flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.25]" />
          </button>

          <div className="flex items-center gap-3">
            <span className="text-base sm:text-lg font-semibold text-[#082B7A] tracking-tight">
              Class Details
            </span>
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark class'}
              className="w-11 h-11 rounded-xl hover:bg-[#EEF4FF] text-[#082B7A] flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Bookmark
                className={`w-5 h-5 stroke-[2.1] ${
                  isBookmarked ? 'fill-[#082B7A] text-[#082B7A]' : 'text-[#082B7A]'
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {bookmarkToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#082B7A] text-white text-xs font-semibold shadow-lg">
          {bookmarkToast}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-3 pb-32 flex flex-col gap-5">
        {/* Hero Image */}
        <section className="rounded-2xl overflow-hidden border border-[#DCE6F7] shadow-[0_8px_24px_rgba(10,36,99,0.08)] bg-[#EEF4FF]">
          <div className="relative h-56 sm:h-64 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={businessMeetingHero}
                alt="Professional woman in blue blazer presenting in English inside a modern glass office"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0A3A9C] to-[#1D6CE0] flex items-center justify-center">
                <Presentation className="w-14 h-14 text-white/80" />
              </div>
            )}
          </div>
        </section>

        {/* Title & Subtitle */}
        <section className="px-1">
          <h1
            className="text-[2.15rem] sm:text-[2.6rem] font-extrabold text-[#062674] tracking-tight leading-tight"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            English Spoken
          </h1>
          <p className="mt-1.5 text-base sm:text-lg font-medium text-slate-600">
            Fluent English speaking mastery
          </p>
        </section>

        {/* Middle Card: What you will learn */}
        <section className="rounded-3xl bg-[#F2F6FF] border border-[#DCE7FB] p-5 sm:p-6 shadow-[0_8px_26px_rgba(10,46,122,0.06)]">
          <div className="flex items-center gap-3 mb-3 pb-1">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#D4E2FA] flex items-center justify-center text-[#0A3A9C] shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <h2
              className="text-lg sm:text-xl font-bold text-[#062674]"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              What you will learn
            </h2>
          </div>

          <div className="divide-y divide-[#DFEAFA]">
            {learningItems.map(({ label, icon: Icon }) => (
              <div key={label} className="flex items-center gap-3.5 py-3.5 first:pt-2 last:pb-1">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#DCE7FB] flex items-center justify-center text-[#0B4DBB] shrink-0">
                  <Icon className="w-4 h-4 stroke-[2.1]" />
                </div>
                <span className="text-base sm:text-[17px] font-medium text-[#111E3E]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Bottom Sticky Big Blue Gradient Join Class Button */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-gradient-to-t from-white via-white/95 to-transparent pt-5 pb-5 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          {isClassLive ? (
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-full bg-[#0B57D0]/35 blur-md animate-pulse pointer-events-none"
              />
              <a
                href={normalizedLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playSound('win');
                  incrementLiveClassParticipants('spoken-english');
                }}
                className="relative w-full py-4 px-6 rounded-full bg-gradient-to-r from-[#062B80] via-[#0B57D0] to-[#0052CC] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center gap-3 shadow-[0_10px_28px_rgba(11,87,208,0.45)] hover:brightness-110 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
                </span>
                <Radio className="w-5 h-5" />
                <span>Live Now - Join Class</span>
              </a>
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-4 px-6 rounded-full bg-gradient-to-r from-[#062B80] via-[#0B57D0] to-[#0052CC] text-white font-bold text-base sm:text-lg tracking-wide flex items-center justify-center opacity-45 cursor-not-allowed"
            >
              Join Class - Waiting for Teacher
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
