import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  BookText,
  ChevronRight,
  Clapperboard,
  Compass,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  PenTool,
  PlayCircle,
  Share2,
  Sparkle,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import funClubComboBanner from '../assets/images/fun_club_combo_banner_1795169800740.jpg';
import { playSound } from '../lib/sound';

export type ComboCourseTargetId =
  | 'gfh_store'
  | 'sahi_al_quran'
  | 'namaz_and_dua'
  | 'spoken_english'
  | 'photo_editing'
  | 'video_editing'
  | 'graphics_design'
  | 'digital_marketing'
  | 'lead_generation_work'
  | 'reference_earning'
  | 'arabic_language'
  | 'watch_and_win';

interface AllEventsComboPageProps {
  onBack: () => void;
  onSelectIncludedCourse: (targetId: ComboCourseTargetId) => void;
}

const BOOKMARK_KEY = 'fun_club_bookmark_all_courses_combo';

export const AllEventsComboPage: React.FC<AllEventsComboPageProps> = ({
  onBack,
  onSelectIncludedCourse,
}) => {
  const [isBookmarked, setIsBookmarked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BOOKMARK_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);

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
    showToast(next ? 'Event bookmarked' : 'Bookmark removed');
  };

  const handleShare = async () => {
    playSound('click');
    const title = 'All Events Combo - FUN CLUB';
    const text = 'Get access to all events - One Combo, Everything';
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(`${title} — ${url}`);
      showToast('Combo link copied');
    } catch {
      showToast('Ready to share All Events Combo');
    }
  };

  const includedCourses: Array<{
    id: ComboCourseTargetId;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    iconStyle: string;
  }> = [
    {
      id: 'gfh_store',
      title: 'Global Fashion House',
      icon: Globe,
      iconStyle: 'border-[#A855F7]/50 text-[#D8B4FE] bg-[#1F1238]/90',
    },
    {
      id: 'sahi_al_quran',
      title: 'Sahi Al Quran',
      icon: BookOpen,
      iconStyle: 'border-[#10B981]/50 text-[#D4AF37] bg-[#0B2E24]/90',
    },
    {
      id: 'namaz_and_dua',
      title: 'Namaz & Dua Learning',
      icon: Compass,
      iconStyle: 'border-[#D4AF37]/50 text-[#F4DA84] bg-[#0B2E24]/90',
    },
    {
      id: 'spoken_english',
      title: 'English Spoken',
      icon: MessageSquare,
      iconStyle: 'border-[#38BDF8]/50 text-[#7DD3FC] bg-[#0D2342]/90',
    },
    {
      id: 'photo_editing',
      title: 'Photo Editing',
      icon: ImageIcon,
      iconStyle: 'border-[#EC4899]/50 text-[#F9A8D4] bg-[#281330]/90',
    },
    {
      id: 'video_editing',
      title: 'AI Video Editing',
      icon: Clapperboard,
      iconStyle: 'border-[#38BDF8]/50 text-[#67E8F9] bg-[#0E2440]/90',
    },
    {
      id: 'graphics_design',
      title: 'AI Graphics Design',
      icon: PenTool,
      iconStyle: 'border-[#F472B6]/50 text-[#FDA4AF] bg-[#2A132C]/90',
    },
    {
      id: 'digital_marketing',
      title: 'Digital Marketing',
      icon: TrendingUp,
      iconStyle: 'border-[#10B981]/50 text-[#6EE7B7] bg-[#0E2B2A]/90',
    },
    {
      id: 'lead_generation_work',
      title: 'Lead Generation Work',
      icon: Target,
      iconStyle: 'border-[#60A5FA]/50 text-[#93C5FD] bg-[#102042]/90',
    },
    {
      id: 'reference_earning',
      title: 'Reference Earning',
      icon: Users,
      iconStyle: 'border-[#FBBF24]/50 text-[#FDE68A] bg-[#261E0F]/90',
    },
    {
      id: 'arabic_language',
      title: 'Arabic Language',
      icon: BookText,
      iconStyle: 'border-[#EAB308]/50 text-[#FDE047] bg-[#241B0D]/90',
    },
    {
      id: 'watch_and_win',
      title: 'Watch & Win',
      icon: PlayCircle,
      iconStyle: 'border-[#818CF8]/50 text-[#C7D2FE] bg-[#15183D]/90',
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#060916] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#60A5FA] selection:text-[#060916]">
      {/* Subtle Circuit Network Glow Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-24 w-80 h-80 rounded-full bg-[#3B82F6]/14 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#8B5CF6]/16 blur-[125px]" />
        <div className="absolute bottom-12 left-1/4 w-72 h-72 rounded-full bg-[#F59E0B]/10 blur-[120px]" />
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#060916]/85 backdrop-blur-md px-4 sm:px-6 pt-3.5 pb-2.5 border-b border-white/[0.06]">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <span className="text-base sm:text-lg font-bold text-white tracking-wide">
            Event Details
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleBookmark}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark event'}
              className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Bookmark
                className={`w-5 h-5 stroke-[2.1] ${
                  isBookmarked ? 'fill-[#F5C542] text-[#F5C542]' : 'text-slate-100'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share All Events Combo"
              className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
            >
              <Share2 className="w-5 h-5 stroke-[2.1]" />
            </button>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#101830] border border-[#60A5FA]/50 text-white text-xs font-semibold shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-14 flex flex-col gap-5">
        {/* Top Banner */}
        <section className="rounded-2xl overflow-hidden border border-[#60A5FA]/40 shadow-[0_14px_38px_rgba(59,130,246,0.2)] bg-[#0B1124]">
          <div className="relative h-52 sm:h-60 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={funClubComboBanner}
                alt="FUN CLUB digital neon banner with world map and futuristic circuit background"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1D4ED8]/45 via-[#0F172A] to-[#7C3AED]/45 flex items-center justify-center">
                <span className="text-3xl font-black tracking-widest text-[#93C5FD]">
                  FUN CLUB
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Title with COMBO Badge & Subtitle */}
        <section className="px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-[1.95rem] sm:text-[2.45rem] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              All Events Combo
            </h1>
            <span className="inline-flex items-center px-3.5 py-1 rounded-xl bg-gradient-to-r from-[#F6D365] via-[#E5A93B] to-[#C98620] text-[#1E1304] text-xs sm:text-sm font-black tracking-wider shadow-[0_0_16px_rgba(245,180,65,0.4)]">
              COMBO
            </span>
          </div>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#A5B4FC]">
            Get access to all events • One Combo, Everything
          </p>
        </section>

        {/* Middle Card: All Courses Included */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-br from-[#38BDF8]/55 via-[#8B5CF6]/45 to-[#F59E0B]/55 shadow-[0_0_34px_rgba(99,102,241,0.18)]">
          <div className="rounded-[23px] bg-[#0B1020]/95 backdrop-blur-md p-4 sm:p-6">
            <div className="flex items-center gap-2.5 mb-3 pb-1 px-1">
              <Sparkle className="w-5 h-5 fill-[#FDE68A] text-[#FDE68A]" />
              <h2
                className="text-lg sm:text-xl font-bold text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                All Courses Included
              </h2>
            </div>

            <div className="divide-y divide-white/[0.08]">
              {includedCourses.map(({ id, title, icon: Icon, iconStyle }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onSelectIncludedCourse(id);
                  }}
                  className="w-full flex items-center justify-between gap-3.5 py-3 px-2 rounded-xl hover:bg-white/[0.05] active:scale-[0.99] transition text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconStyle}`}
                    >
                      <Icon className="w-5 h-5 stroke-[2]" />
                    </div>
                    <span className="text-base sm:text-[17px] font-semibold text-slate-100 group-hover:text-white truncate">
                      {title}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
