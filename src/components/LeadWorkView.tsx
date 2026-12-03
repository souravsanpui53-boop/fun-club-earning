import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Laptop,
  Mail,
  Play,
  Search,
  Sparkle,
  UserCheck,
  X,
} from 'lucide-react';
import leadGenHero from '../assets/images/lead_generation_pro_1795170748261.jpg';
import {
  AppSettings,
  getCoinSettingsFromFirestore,
  submitLeadToFirestore,
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface LeadWorkViewProps {
  onBack: () => void;
  userId: string;
  userName: string;
  studentId?: string;
  userPhone?: string;
  coins: number;
  onUpdateCoins: (newCoins: number) => void;
  appSettings: AppSettings;
}

const LEAD_QUERIES = [
  {
    id: 'real_estate',
    title: 'Real Estate Agents',
    subtitle: 'Local agents • Verified',
    query: 'site:linkedin.com/in/ "Real Estate Agent" "USA" "@gmail.com"',
    icon: Building2,
  },
  {
    id: 'marketing_founders',
    title: 'Digital Marketing Agency Founders',
    subtitle: 'Agencies • Founders',
    query: 'site:linkedin.com/in/ "Founder" "Marketing Agency" "@gmail.com"',
    icon: Laptop,
  },
];

export const LeadWorkView: React.FC<LeadWorkViewProps> = ({
  onBack,
  userId,
  userName,
  studentId = 'STU-00003',
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);

  usePhoneBackLayer(
    'lead-work-tutorial',
    showTutorial,
    () => setShowTutorial(false),
    BACK_PRIORITY.MODAL
  );

  const [companyName, setCompanyName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [submitCoins, setSubmitCoins] = useState<number>(200);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    getCoinSettingsFromFirestore()
      .then((cs) => {
        if (cs && cs.leadSubmitCoins) {
          setSubmitCoins(cs.leadSubmitCoins);
        }
      })
      .catch(() => {});
  }, []);

  const handleCopyQuery = async (queryText: string, id: string) => {
    playSound('coin');
    try {
      await navigator.clipboard?.writeText(queryText);
    } catch {}
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!companyName.trim()) {
      playSound('lose');
      setStatusMsg({ type: 'error', text: 'Please enter a Company Name.' });
      return;
    }
    if (!businessEmail.trim() || !businessEmail.includes('@')) {
      playSound('lose');
      setStatusMsg({ type: 'error', text: 'Please enter a valid Business Email.' });
      return;
    }

    setIsSubmitting(true);
    try {
      playSound('click');
      const rewardCoins = submitCoins || 200;
      const res = await submitLeadToFirestore({
        userId,
        userName,
        studentId,
        companyName: companyName.trim(),
        contactPerson: 'N/A',
        businessEmail: businessEmail.trim(),
        websiteOrLinkedin: '',
        category: 'Business Lead',
        country: 'Global',
        rewardCoins,
      });

      if (!res || !res.success) {
        setStatusMsg({ type: 'error', text: 'Could not submit lead. Please try again.' });
        return;
      }

      playSound('win');
      setStatusMsg({
        type: 'success',
        text: `Lead submitted for "${companyName.trim()}"! Pending verification (+${rewardCoins} Coins).`,
      });
      setCompanyName('');
      setBusinessEmail('');
      setTimeout(() => setStatusMsg(null), 5000);
    } catch (err) {
      playSound('lose');
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to submit lead.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const howItWorksSteps = [
    {
      title: 'Find Business Lead',
      subtitle: 'Search & identify',
      icon: Search,
    },
    {
      title: 'Copy Email',
      subtitle: 'Get verified contact',
      icon: Mail,
    },
    {
      title: 'Submit & Earn',
      subtitle: 'Get paid per lead',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="relative min-h-screen w-full bg-[#070918] text-white flex flex-col font-sans overflow-x-hidden selection:bg-[#7C3AED] selection:text-white">
      {/* Subtle Cosmic Blue-Violet Ambient Backdrop */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-24 w-80 h-80 rounded-full bg-[#4F46E5]/18 blur-[120px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-[#7C3AED]/16 blur-[125px]" />
      </div>

      {/* Top Back Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#070918]/85 backdrop-blur-md px-4 sm:px-6 pt-3 pb-2">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-[#6366F1]/35 text-slate-100 flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-1 pb-14 flex flex-col gap-5">
        {/* Top Hero Image with Leads Found Overlay */}
        <section className="relative rounded-2xl overflow-hidden border border-[#6366F1]/40 shadow-[0_18px_45px_rgba(0,0,0,0.55)] bg-[#0D1026]">
          <div className="relative h-52 sm:h-60 w-full overflow-hidden">
            {!heroImgError ? (
              <img
                src={leadGenHero}
                alt="Professional working on laptop researching business leads"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1E1B4B] via-[#0F172A] to-[#312E81] flex items-center justify-center">
                <Laptop className="w-14 h-14 text-[#A5B4FC]" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#070918]/90 via-transparent to-transparent" />
          </div>

          {/* Leads Found Bar Overlay */}
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-[#0D122A]/80 backdrop-blur-md border border-[#818CF8]/35 px-3.5 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#C7D2FE]">
              <UserCheck className="w-4 h-4 text-[#818CF8]" />
              <span>Verified B2B Pipeline</span>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white tabular-nums">
              <span>Leads Found: 128</span>
              <span className="text-emerald-400 font-extrabold">+24 ▲</span>
            </div>
          </div>
        </section>

        {/* Title with WORK Badge & Subtitle */}
        <section className="px-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-[1.85rem] sm:text-[2.35rem] font-extrabold text-white tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
            >
              Lead Generation Work
            </h1>
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white text-xs sm:text-sm font-black tracking-wider shadow-[0_0_16px_rgba(99,102,241,0.45)]">
              WORK
            </span>
          </div>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#A5B4FC]">
            Find verified business leads &amp; earn for every lead
          </p>
        </section>

        {/* Section 1: How It Works (3 steps side by side) */}
        <section className="rounded-3xl p-[1px] bg-gradient-to-br from-[#6366F1]/60 via-[#8B5CF6]/35 to-[#38BDF8]/50 shadow-[0_0_28px_rgba(99,102,241,0.16)]">
          <div className="rounded-[23px] bg-[#0B0F23]/95 backdrop-blur-md px-3 sm:px-5 py-5">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkle className="w-4 h-4 fill-[#A5B4FC] text-[#A5B4FC]" />
              <h2
                className="text-base sm:text-lg font-bold text-white"
                style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
              >
                How It Works
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4 text-center">
              {howItWorksSteps.map(({ title, subtitle, icon: Icon }) => (
                <div key={title} className="flex flex-col items-center">
                  <div className="w-11 h-11 rounded-full bg-[#151B3B] border border-[#818CF8]/45 flex items-center justify-center text-[#A5B4FC] mb-2.5 shadow-[0_0_14px_rgba(99,102,241,0.2)]">
                    <Icon className="w-5 h-5 stroke-[2]" />
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-white leading-tight">
                    {title}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-300/80 mt-1 leading-tight">
                    {subtitle}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Small Bar - Watch Tutorial - 2 min */}
        <section>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowTutorial((prev) => !prev);
            }}
            className="w-full rounded-2xl border border-[#6366F1]/40 bg-[#0F142C]/90 hover:bg-[#141A38] px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer shadow-[0_6px_22px_rgba(0,0,0,0.3)]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] flex items-center justify-center text-white shrink-0 shadow-[0_0_14px_rgba(99,102,241,0.45)]">
                <Play className="w-4 h-4 fill-white ml-0.5" />
              </div>
              <span className="text-sm sm:text-base font-bold text-white truncate">
                Watch Tutorial - 2 min
              </span>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-white/[0.06] border border-[#818CF8]/30 text-xs font-semibold text-[#C7D2FE] whitespace-nowrap shrink-0">
              {showTutorial ? 'Hide Guide' : 'Learn quickly ▸'}
            </span>
          </button>

          {showTutorial && (
            <div className="mt-2.5 rounded-2xl border border-[#6366F1]/35 bg-[#0D1126] p-4 text-xs sm:text-sm text-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#A5B4FC]">Quick 2-Minute Workflow</span>
                <button
                  type="button"
                  onClick={() => setShowTutorial(false)}
                  aria-label="Close tutorial"
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p>1. Tap Copy Query on one of the two lead cards below.</p>
              <p>2. Search the copied query on Google to find a verified business contact email.</p>
              <p>3. Enter the Company Name and Business Email below and click Submit Lead.</p>
            </div>
          )}
        </section>

        {/* Section 3: Find Leads - Only 2 Cards */}
        <section className="space-y-3">
          <h2
            className="text-lg sm:text-xl font-bold text-white px-1"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            Find Leads
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {LEAD_QUERIES.map(({ id, title, subtitle, query, icon: Icon }) => {
              const isCopied = copiedId === id;
              return (
                <div
                  key={id}
                  className="rounded-2xl border border-[#6366F1]/40 bg-[#0D1229]/95 p-4 flex flex-col justify-between gap-4 shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex flex-col items-center text-center pt-1">
                    <div className="w-11 h-11 rounded-xl bg-[#161D42] border border-[#818CF8]/40 flex items-center justify-center text-[#A5B4FC] mb-2.5">
                      <Icon className="w-5 h-5 stroke-[2]" />
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-white leading-snug">
                      {title}
                    </h3>
                    <p className="text-xs text-[#A5B4FC]/85 mt-1">{subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyQuery(query, id)}
                    className={`w-full py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer ${
                      isCopied
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-[#151B3B] hover:bg-[#1D254E] border-[#818CF8]/45 text-white'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Query Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-[#A5B4FC]" />
                        <span>Copy Query</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 4: Submit a Lead */}
        <section className="space-y-3">
          <h2
            className="text-lg sm:text-xl font-bold text-white px-1"
            style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif" }}
          >
            Submit a Lead
          </h2>

          <form
            onSubmit={handleSubmitLead}
            className="rounded-2xl border border-[#6366F1]/45 bg-[#0D1229]/95 p-5 space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.4)]"
          >
            <div>
              <label
                htmlFor="lead-company-name"
                className="block text-xs sm:text-sm font-semibold text-[#C7D2FE] mb-1.5"
              >
                Company Name
              </label>
              <input
                id="lead-company-name"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Innovations"
                className="w-full rounded-xl bg-[#151B38] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#818CF8] focus:ring-2 focus:ring-[#6366F1]/25"
              />
            </div>

            <div>
              <label
                htmlFor="lead-business-email"
                className="block text-xs sm:text-sm font-semibold text-[#C7D2FE] mb-1.5"
              >
                Business Email
              </label>
              <input
                id="lead-business-email"
                type="email"
                value={businessEmail}
                onChange={(e) => setBusinessEmail(e.target.value)}
                placeholder="e.g. contact@company.com"
                className="w-full rounded-xl bg-[#151B38] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#818CF8] focus:ring-2 focus:ring-[#6366F1]/25"
              />
            </div>

            {statusMsg && (
              <div
                className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold border ${
                  statusMsg.type === 'success'
                    ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-100'
                    : 'bg-rose-950/70 border-rose-400/50 text-rose-100'
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#5B6CFA] via-[#7C3AED] to-[#6366F1] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(99,102,241,0.38)] hover:brightness-105 disabled:opacity-60 active:scale-[0.99] transition cursor-pointer"
            >
              <span>{isSubmitting ? 'Submitting...' : 'Submit Lead'}</span>
              <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
