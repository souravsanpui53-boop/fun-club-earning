import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, MessageCircle, TrendingUp } from 'lucide-react';
import { CourseDefinition } from '../data/courses';
import { ArcadeUser } from '../lib/firebase';
import { useStudentCaptainInfo } from '../hooks/useStudentCaptainInfo';
import { playSound } from '../lib/sound';

interface SocialGrowthEarningPageProps {
  onBack: () => void;
  course?: CourseDefinition;
  studentRecord?: ArcadeUser | null;
  fallbackStudentId?: string;
  fallbackStudentName?: string;
}

const DEFAULT_WHATSAPP_NUMBER = '8801837811419';
const DEFAULT_BANNER_IMAGE = '/assets/aistudio/IMG-20261126-WA8687_62db4b85.jpg';

const SHORT_POINTS = [
  'নিজের জন্য ফলোয়ার কিনুন',
  'বন্ধুদের ফলোয়ার দিন, কমিশন নিন',
];

export const SocialGrowthEarningPage: React.FC<SocialGrowthEarningPageProps> = ({
  onBack,
  course,
  studentRecord,
  fallbackStudentId,
  fallbackStudentName,
}) => {
  const [bannerImgError, setBannerImgError] = useState(false);

  const bannerSrc = useMemo(() => {
    const uploaded = String(course?.imageUrl || '').trim();
    return uploaded || DEFAULT_BANNER_IMAGE;
  }, [course?.imageUrl]);

  useEffect(() => {
    setBannerImgError(false);
  }, [bannerSrc]);

  const { studentName, studentID, captainName } = useStudentCaptainInfo(
    studentRecord,
    fallbackStudentId,
    fallbackStudentName
  );

  const whatsappUrl = useMemo(() => {
    const resolvedName = studentName || 'Student';
    const resolvedId = studentID || 'STU-00001';
    const resolvedCaptain = captainName || 'Not Assigned';
    const dynamicNumber =
      String(course?.whatsappNumber || '').replace(/\D/g, '').trim() ||
      DEFAULT_WHATSAPP_NUMBER;

    const message = [
      'নমস্কার স্যার, কেমন আছেন?',
      '',
      `আমার নাম: ${resolvedName}`,
      `আমার Student ID: ${resolvedId}`,
      `আমার সাথী ক্যাপ্টেন: ${resolvedCaptain}`,
      '',
      'আমি Social Growth Earning এ আগ্রহী।',
      'ফলোয়ার কিনতে চাই।',
      '',
      'পরবর্তীতে কি করতে হবে জানাবেন।',
    ].join('\n');

    return `https://wa.me/${dynamicNumber}?text=${encodeURIComponent(message)}`;
  }, [studentName, studentID, captainName, course?.whatsappNumber]);

  return (
    <div
      className="min-h-screen w-full bg-slate-100 text-slate-900 flex flex-col overflow-x-hidden"
      style={{ fontFamily: "'Hind Siliguri', 'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 w-full h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4">
        <div className="max-w-md mx-auto h-full flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to All Events"
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl text-slate-800 hover:bg-slate-100 active:scale-95 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>

          <span
            className="text-base font-bold text-slate-900 truncate"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            Social Growth Earning
          </span>

          <div className="w-[44px] shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Compact Simple Mobile Content */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-4 pb-8 flex flex-col gap-4">
        {/* 1. TOP BANNER */}
        <section className="relative w-full h-[180px] rounded-3xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm">
          {!bannerImgError ? (
            <img
              src={bannerSrc}
              alt="Social Growth Earning banner"
              referrerPolicy="no-referrer"
              onError={() => setBannerImgError(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-slate-900 flex items-center justify-center">
              <TrendingUp className="w-10 h-10 text-amber-300" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/15" />

          <div className="absolute inset-x-0 bottom-0 p-4 text-white">
            <h1
              className="text-xl font-extrabold tracking-tight leading-tight text-white"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              Social Growth Earning
            </h1>
            <p className="mt-1 text-base font-semibold text-amber-300 leading-snug">
              ফলোয়ার কিনে ইনকাম করুন
            </p>
          </div>
        </section>

        {/* 2. MAIN BOX - CHOTO WHITE CARD + 3. CHOTO 2 TA POINT */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 leading-snug mb-2.5">
            ফলোয়ার কিনুন, কমিশন নিন
          </h2>
          <div className="space-y-2 text-[15px] leading-relaxed text-slate-700 font-medium">
            <p>
              ফেসবুক, ইনস্টাগ্রাম, টিকটক ফলোয়ার এখন আমাদের কাছ থেকে কিনতে পারবেন।
            </p>
            <p>
              আপনি কিনলেও কমিশন পাবেন, অন্যকে দিলেও কমিশন পাবেন।
            </p>
          </div>

          <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2.5">
            {SHORT_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-center gap-2.5 text-[15px] font-semibold text-slate-800"
              >
                <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 4. APPLY NOW BUTTON - BLUE */}
        <div className="pt-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playSound('click')}
            className="w-full min-h-[52px] rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-base shadow-md shadow-blue-600/20 flex items-center justify-center gap-2.5 px-6 py-3.5 transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>Apply Now</span>
          </a>
        </div>
      </main>
    </div>
  );
};
