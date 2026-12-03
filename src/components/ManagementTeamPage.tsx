import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { ArcadeUser } from '../lib/firebase';
import { playSound } from '../lib/sound';
import { useStudentCaptainInfo } from '../hooks/useStudentCaptainInfo';

interface ManagementTeamPageProps {
  onBack: () => void;
  studentRecord?: ArcadeUser | null;
  studentId?: string;
  studentName?: string;
}

const WhatsAppCircleIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.2a9.8 9.8 0 0 0-8.48 14.7L2.35 21.2l4.4-1.15A9.8 9.8 0 1 0 12 2.2Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M9.4 8.5c-.2-.45-.4-.46-.6-.47h-.5c-.18 0-.46.07-.7.33-.24.26-.92.9-.92 2.2s.94 2.55 1.07 2.73c.13.18 1.82 2.9 4.49 3.95 2.22.87 2.67.7 3.15.65.48-.05 1.56-.64 1.78-1.25.22-.62.22-1.15.15-1.26-.07-.11-.24-.18-.5-.31-.26-.13-1.56-.77-1.8-.86-.24-.09-.42-.13-.59.13-.18.26-.68.86-.83 1.03-.15.18-.31.2-.57.07-.26-.13-1.11-.41-2.11-1.3-.78-.7-1.31-1.56-1.46-1.82-.15-.26-.02-.4.11-.53.12-.12.26-.31.4-.46.13-.15.18-.26.26-.44.09-.18.04-.33-.02-.46-.07-.13-.58-1.43-.81-1.95Z"
      fill="currentColor"
    />
  </svg>
);

const GoldIdBadgeIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="5" width="16" height="16" rx="2.5" fill="currentColor" fillOpacity="0.92" />
    <path d="M9.5 2.5h5v3h-5v-3Z" fill="currentColor" />
    <circle cx="12" cy="11.2" r="2.2" fill="#141418" />
    <path
      d="M8.3 17c.5-1.9 2-2.9 3.7-2.9s3.2 1 3.7 2.9"
      stroke="#141418"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const ManagementTeamPage: React.FC<ManagementTeamPageProps> = ({
  onBack,
  studentRecord,
  studentId,
  studentName: fallbackStudentName,
}) => {
  const {
    studentName,
    studentID,
    hasAssignedCaptain,
    captainName,
    captainDisplayId,
    captainPhotoUrl,
    captainWhatsappNumber,
  } = useStudentCaptainInfo(studentRecord, studentId, fallbackStudentName);

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [captainPhotoUrl, captainDisplayId]);

  const captainPhotoSrc =
    hasAssignedCaptain && captainPhotoUrl && !imgError
      ? captainPhotoUrl
      : '/assets/captain-default.jpg';

  const displayCaptainName = hasAssignedCaptain
    ? captainName
    : 'No Captain Assigned Yet';

  const displayCaptainIdLabel = hasAssignedCaptain
    ? captainDisplayId.toUpperCase().startsWith('ID')
      ? captainDisplayId
      : `ID: ${captainDisplayId}`
    : '-';

  const captainBanglaMessage =
    `আসসালামু আলাইকুম স্যার 🙏\nআশা করি ভালো আছেন।\nআমি আপনার টিমের একজন সদস্য।\nআমার নাম: ${studentName}\nআমার আইডি: ${studentID}\nআমার ক্যাপ্টেন: ${captainName} (${captainDisplayId})\nস্যার, আপনার একটু সাহায্য দরকার ছিল, সময় পেলে একটু রিপ্লাই দিবেন প্লিজ।`;

  const whatsappHref = captainWhatsappNumber
    ? `https://wa.me/${captainWhatsappNumber}?text=${encodeURIComponent(captainBanglaMessage)}`
    : '';

  return (
    <div className="relative min-h-screen bg-[#0a0a0d] text-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Dark Luxury Ambient Gold Background Accents */}
      <div
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          backgroundImage:
            'radial-gradient(circle at 82% 24%, rgba(212, 176, 106, 0.14), transparent 45%), radial-gradient(circle at 15% 78%, rgba(212, 176, 106, 0.08), transparent 45%)',
        }}
      />

      <main className="relative z-10 flex-1 w-full max-w-xl mx-auto px-4 pt-4 pb-10 flex flex-col gap-4">
        {/* Top Header Card */}
        <div className="rounded-3xl bg-gradient-to-b from-[#17171b]/95 to-[#121216]/95 border border-[#c8a866]/20 px-5 pt-4 pb-6 shadow-[0_14px_38px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between mb-1">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              className="w-10 h-10 rounded-xl bg-[#1a1a1f] border border-[#c8a866]/35 hover:border-[#e4c681] text-[#d4b06a] hover:text-white flex items-center justify-center transition cursor-pointer active:scale-95 shadow-md"
              aria-label="Back to Home"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-10" />
          </div>

          <div className="text-center">
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Management Team
            </h1>
            <p className="mt-2 text-base sm:text-lg font-medium text-[#d4b06a]">
              Your Sathi Captain
            </p>
          </div>
        </div>

        {/* Main Captain Container */}
        <div className="rounded-3xl bg-gradient-to-b from-[#16161a]/95 to-[#101013]/95 border border-[#c8a866]/20 p-4 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.85)]">
          {/* Top Label + Green Assigned Badge */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-[#d4b06a]">
              YOUR SATHI CAPTAIN
            </span>

            {hasAssignedCaptain ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#316d43] border border-[#4ade80]/30 text-white text-xs sm:text-sm font-semibold shadow-sm">
                <span className="w-4 h-4 rounded-full bg-[#4ade80] text-[#0d2214] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span>Assigned</span>
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300 text-xs font-semibold">
                Pending
              </span>
            )}
          </div>

          {/* BIG Ornate Gold-Bordered Captain Card */}
          <div className="relative rounded-2xl border border-[#c8a866]/75 bg-gradient-to-br from-[#1b1b1f] via-[#151518] to-[#111114] p-1.5 shadow-[inset_0_0_24px_rgba(200,168,102,0.06)]">
            <div className="relative rounded-xl border border-[#c8a866]/45 px-4 py-7 sm:px-6 sm:py-9 overflow-hidden">
              {/* Subtle Corner Gold Accents */}
              <span className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#d4b06a]/65 rounded-tl-sm" />
              <span className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#d4b06a]/65 rounded-tr-sm" />
              <span className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#d4b06a]/65 rounded-bl-sm" />
              <span className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#d4b06a]/65 rounded-br-sm" />

              <div className="relative z-10 flex items-center gap-5 sm:gap-7">
                {/* Left: Circular Smart Captain Photo */}
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full overflow-hidden border-[2px] border-[#d4b06a]/85 shadow-[0_0_28px_rgba(212,176,106,0.22)] shrink-0 bg-[#18181b]">
                  <img
                    src={captainPhotoSrc}
                    alt={displayCaptainName}
                    onError={() => setImgError(true)}
                    className={`w-full h-full object-cover scale-[1.06] ${
                      hasAssignedCaptain ? '' : 'opacity-65 grayscale-[30%]'
                    }`}
                  />
                </div>

                {/* Right: Big Bold Name + Gold ID */}
                <div className="flex-1 min-w-0 flex flex-col items-start">
                  <h2 className="text-2xl sm:text-[34px] font-bold text-white leading-tight tracking-tight break-words">
                    {displayCaptainName}
                  </h2>

                  <div className="mt-2.5 flex items-center gap-2 text-[#d4b06a]">
                    <GoldIdBadgeIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                    <span className="text-base sm:text-xl font-bold tracking-wide font-sans">
                      {displayCaptainIdLabel}
                    </span>
                  </div>

                  {!hasAssignedCaptain && (
                    <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                      Admin will assign your Sathi Captain shortly.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ONLY 1 Full-Width Green WhatsApp / SMS Button */}
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playSound('click')}
              className="mt-6 flex items-center justify-center gap-3 w-full bg-gradient-to-b from-[#34b656] to-[#278f44] hover:from-[#3bc760] hover:to-[#2da14d] text-white text-center py-3.5 sm:py-4 px-5 rounded-xl font-bold text-base sm:text-lg transition shadow-[0_8px_24px_rgba(46,159,77,0.3)] active:scale-[0.99]"
            >
              <WhatsAppCircleIcon className="w-6 h-6 shrink-0" />
              <span>WhatsApp / SMS</span>
            </a>
          ) : (
            <div className="mt-6 flex items-center justify-center gap-3 w-full bg-[#2e9f4d]/30 text-white/60 text-center py-3.5 sm:py-4 px-5 rounded-xl font-bold text-base sm:text-lg cursor-not-allowed select-none">
              <WhatsAppCircleIcon className="w-6 h-6 shrink-0" />
              <span>WhatsApp / SMS</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
