import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, MessageCircle, Store } from 'lucide-react';
import wholesalerBannerImg from '../assets/images/wholesaler_partner_banner_1795695464952.jpg';
import { CourseDefinition } from '../data/courses';
import { ArcadeUser } from '../lib/firebase';
import { useStudentCaptainInfo } from '../hooks/useStudentCaptainInfo';
import { playSound } from '../lib/sound';

interface WholesalerPartnerPageProps {
  onBack: () => void;
  course?: CourseDefinition;
  studentRecord?: ArcadeUser | null;
  fallbackStudentId?: string;
  fallbackStudentName?: string;
}

const DEFAULT_WHATSAPP_NUMBER = '8801837811419';

const NOTICE_POINTS = [
  '১. মার্কেটে কিভাবে বিক্রি করবেন - সম্পূর্ণ গাইডলাইন কোম্পানি দেবে',
  '২. কাস্টমারের সাথে কিভাবে কথা বলবেন - কোম্পানি শিখিয়ে দেবে',
  '৩. নতুন ব্যবসা শুরু করতে চাইলে কোম্পানি ফুল সাপোর্ট দেবে',
  '৪. আপনি একা নন, প্রতিটা স্টেপে কোম্পানি আপনার সাথে থাকবে',
];

export const WholesalerPartnerPage: React.FC<WholesalerPartnerPageProps> = ({
  onBack,
  course,
  studentRecord,
  fallbackStudentId,
  fallbackStudentName,
}) => {
  const [bannerImgError, setBannerImgError] = useState(false);

  const bannerSrc = useMemo(() => {
    const uploaded = String(course?.imageUrl || '').trim();
    return uploaded || wholesalerBannerImg;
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
      'আশা করি ভালো আছেন।',
      '',
      `আমার নাম: ${resolvedName}`,
      `আমার Student ID: ${resolvedId}`,
      `আমার সাথী ক্যাপ্টেন: ${resolvedCaptain}`,
      '',
      'আমি Wholesaler Partner এর জন্য Apply করতে আগ্রহী।',
      '',
      'পরবর্তীতে আমাকে কি কি করতে হবে, দয়া করে জানাবেন।',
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
            Wholesaler Partner
          </span>

          <div className="w-[44px] shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Mobile-Only Content Container */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-4 pb-8 flex flex-col gap-4">
        {/* 1. TOP BANNER */}
        <section className="relative rounded-3xl overflow-hidden bg-slate-900 shadow-sm border border-slate-200">
          <div className="relative w-full aspect-[16/10] overflow-hidden">
            {!bannerImgError ? (
              <img
                src={bannerSrc}
                alt="Smiling businessman inside a wholesale clothing shop"
                referrerPolicy="no-referrer"
                onError={() => setBannerImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-900 via-slate-800 to-indigo-950 flex flex-col items-center justify-center gap-2 text-white/90">
                <Store className="w-12 h-12 text-blue-300" />
                <span className="text-sm font-semibold">Wholesale Partner Shop</span>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <h1
                className="text-2xl font-extrabold tracking-tight leading-tight text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                Wholesaler Partner
              </h1>
              <p className="mt-1 text-base font-semibold text-amber-300 leading-snug">
                আপনার গ্রামে আপনার ব্যবসা
              </p>
            </div>
          </div>
        </section>

        {/* 2. MAIN BOX - WHITE CARD */}
        <section className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 leading-snug mb-3">
            নিজের বাড়িতে বসে নিজের স্বপ্ন পূরণ করুন?
          </h2>
          <div className="space-y-3 text-[15px] leading-relaxed text-slate-700 font-medium">
            <p>
              আপনার এলাকায়, আপনার পরিচিত মানুষের জন্য যত পণ্য দরকার, সবকিছু কোম্পানি আপনার কাছে পৌঁছে দেবে।
            </p>
            <p>
              আপনি শুধু আপনার পরিচয় আর বিশ্বাস দিয়ে ব্যবসাটা গড়ে তুলুন। বাকিটা - পণ্য পাঠানো থেকে সুরক্ষা পর্যন্ত - সম্পূর্ণ দায়িত্ব কোম্পানির।
            </p>
          </div>
        </section>

        {/* 3. NOTICE BOX - YELLOW CARD */}
        <section className="rounded-3xl bg-amber-50 border border-amber-300 p-5 shadow-sm">
          <h3 className="text-base font-bold text-amber-950 leading-snug mb-3.5">
            নোটিশ / গাইডলাইন - কোম্পানি আপনাকে ফুল সাপোর্ট দেবে
          </h3>
          <ul className="space-y-2.5 text-[14.5px] leading-relaxed text-amber-950 font-medium">
            {NOTICE_POINTS.map((point) => (
              <li key={point}>{point}</li>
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
