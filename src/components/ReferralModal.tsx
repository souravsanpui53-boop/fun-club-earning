import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Users,
  Copy,
  Check,
  Search,
  Share2,
} from 'lucide-react';
import { ArcadeUser, subscribeToReferralTeam } from '../lib/firebase';
import { playSound } from '../lib/sound';
import { CANONICAL_APP_URL } from '../types';

interface ReferralDashboardPageProps {
  onBack: () => void;
  currentUser: ArcadeUser;
}

export const ReferralDashboardPage: React.FC<ReferralDashboardPageProps> = ({
  onBack,
  currentUser,
}) => {
  const [dateFilterMode, setDateFilterMode] = useState<'all' | 'today' | 'month' | 'custom'>('all');
  const [customDate, setCustomDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [teamMembers, setTeamMembers] = useState<ArcadeUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const rawStudentId = currentUser.studentId || (currentUser as any).stuId || '';
  const cleanRawId = String(rawStudentId).trim().toUpperCase();
  const formattedStudentId = cleanRawId.startsWith('STU-')
    ? cleanRawId
    : /^\d+$/.test(cleanRawId)
      ? `STU-${cleanRawId.padStart(5, '0')}`
      : cleanRawId || String(currentUser.uid || '').trim();
  const myId = formattedStudentId;

  // Real-time subscription to ALL real referred users in Firestore (user.referredBy == loggedInUser.studentId)
  useEffect(() => {
    if (!myId) return;
    setIsLoading(true);

    const unsub = subscribeToReferralTeam(myId, (members) => {
      setTeamMembers(members);
      setIsLoading(false);
    });

    return () => unsub();
  }, [myId]);

  // Date helpers
  const formatLocalYyyyMmDd = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const isToday = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;
    return d.toDateString() === new Date().toDateString();
  };

  const isThisMonth = (dateStr?: string) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return false;
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  };

  const isCustomDate = (dateStr?: string, targetDate?: string) => {
    if (!dateStr || !targetDate) return false;
    return formatLocalYyyyMmDd(dateStr) === targetDate;
  };

  const isMemberActive = (m: ArcadeUser) =>
    m.isActive === true || String(m.status || '').toUpperCase() === 'ACTIVE';

  // Top 4 Real Stats
  const totalLeads = teamMembers.length;
  const totalActive = teamMembers.filter((m) => isMemberActive(m)).length;
  const totalInactive = teamMembers.filter((m) => !isMemberActive(m)).length;
  const todaysLeads = teamMembers.filter((m) => isToday(m.createdAt)).length;

  // Filtered members by date filter & search query
  const filteredMembers = teamMembers.filter((m) => {
    if (dateFilterMode === 'today' && !isToday(m.createdAt)) return false;
    if (dateFilterMode === 'month' && !isThisMonth(m.createdAt)) return false;
    if (dateFilterMode === 'custom' && customDate && !isCustomDate(m.createdAt, customDate)) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = (m.studentId || m.uid || '').toLowerCase().includes(q);
      const matchName = (m.name || '').toLowerCase().includes(q);
      const matchPhone = (m.phone || '').toLowerCase().includes(q);
      return matchId || matchName || matchPhone;
    }
    return true;
  });

  const referralLink = `${CANONICAL_APP_URL}/?ref=${formattedStudentId}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(referralLink)}`;

  const handleCopyLink = () => {
    playSound('coin');
    navigator.clipboard?.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen w-full bg-[#0a0418] text-slate-100 flex flex-col font-sans relative overflow-x-hidden">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed top-0 right-0 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 left-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl" />

      {/* Full-Width Sticky Top Header with Back Button */}
      <header className="sticky top-0 z-30 bg-[#0a0418]/95 backdrop-blur-md border-b border-slate-800/90 px-4 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Home"
            className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/60 text-slate-200 hover:text-amber-300 flex items-center justify-center transition cursor-pointer active:scale-95 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20 shrink-0">
            <Users className="w-5 h-5 stroke-[2.5]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-white font-display truncate">
                Referral Dashboard
              </h1>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate">
              Track your leads, active players &amp; signups ({formattedStudentId})
            </p>
          </div>
        </div>
      </header>

      {/* Main Scrollable Full-Page Body */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 py-5 space-y-5">
        {/* Canonical Referral Link Box */}
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider block mb-1">
                Your Canonical Referral Link
              </span>
              <div className="font-mono text-xs text-amber-200 truncate bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 select-all">
                {referralLink}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-slate-950 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-800 stroke-[3]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copied ? 'Copied!' : 'Copy Link'}</span>
              </button>

              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playSound('click')}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-[#00c853] hover:bg-emerald-400 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
              >
                <Share2 className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Top 4 Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 text-center shadow-lg">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block mb-1 truncate">
              Total Leads
            </span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-white">
              {totalLeads}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-emerald-500/30 text-center shadow-lg">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block mb-1 truncate">
              Total Active
            </span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-300">
              {totalActive}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-rose-500/30 text-center shadow-lg">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 block mb-1 truncate">
              Inactive
            </span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-rose-300">
              {totalInactive}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/30 text-center shadow-lg">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 block mb-1 truncate">
              Today
            </span>
            <div className="text-2xl sm:text-3xl font-black font-mono text-cyan-300">
              {todaysLeads}
            </div>
          </div>
        </div>

        {/* Date Filters & Search Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setDateFilterMode('all');
                setCustomDate('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                dateFilterMode === 'all'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              All ({totalLeads})
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setDateFilterMode('today');
                setCustomDate('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                dateFilterMode === 'today'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              Today ({todaysLeads})
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setDateFilterMode('month');
                setCustomDate('');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                dateFilterMode === 'month'
                  ? 'bg-amber-400 text-slate-950 font-black'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              This Month
            </button>

            <input
              type="date"
              value={customDate}
              onChange={(e) => {
                setCustomDate(e.target.value);
                if (e.target.value) setDateFilterMode('custom');
                else setDateFilterMode('all');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-amber-400 outline-none"
            />
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search name, STU ID, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 outline-none"
            />
          </div>
        </div>

        {/* Real Leads Table */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl">
          {isLoading ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              Loading referrals...
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-white mb-1">No Referrals Found</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                Share your referral link to see your real leads here!
              </p>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-950/90 text-slate-400 uppercase tracking-wider font-mono text-[10px] border-b border-slate-800">
                    <th className="py-3 px-4 font-bold">Name</th>
                    <th className="py-3 px-4 font-bold">STU ID</th>
                    <th className="py-3 px-4 font-bold">Join Date</th>
                    <th className="py-3 px-4 font-bold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredMembers.map((member) => {
                    const memberDate = new Date(member.createdAt || Date.now());
                    const dateStr = isNaN(memberDate.getTime())
                      ? '-'
                      : memberDate.toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        });
                    const active = isMemberActive(member);
                    const mId = member.studentId || member.uid;

                    return (
                      <tr key={member.uid || mId} className="hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4 font-extrabold text-white uppercase">
                          {member.name}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-amber-300 font-bold">
                          {mId}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                          {dateStr}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              active
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                            }`}
                          >
                            {active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Count Summary (NO Close button) */}
        <div className="pt-1 pb-6 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing <strong className="text-white">{filteredMembers.length}</strong> of{' '}
            <strong className="text-white">{totalLeads}</strong> leads
          </span>
        </div>
      </main>
    </div>
  );
};
