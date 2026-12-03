import React, { useState, useEffect } from 'react';
import { 
  X, 
  Users, 
  UserCheck, 
  Clock, 
  Calendar, 
  Copy, 
  Check, 
  Share2, 
  Search,
  ArrowUpRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { ArcadeUser, subscribeToReferralTeam, normalizeSingleFullPhone } from '../lib/firebase';
import { playSound } from '../lib/sound';
import { CANONICAL_APP_URL } from '../types';

interface ReferTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: ArcadeUser;
}

export const ReferTeamModal: React.FC<ReferTeamModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [filterPeriod, setFilterPeriod] = useState<'today' | 'week' | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [teamMembers, setTeamMembers] = useState<ArcadeUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const myId = currentUser.studentId || currentUser.uid;

  // Real-time subscription to referred team members
  useEffect(() => {
    if (!isOpen || !myId) return;
    setIsLoading(true);

    const unsub = subscribeToReferralTeam(myId, (members) => {
      setTeamMembers(members);
      setIsLoading(false);
    });

    return () => unsub();
  }, [isOpen, myId]);

  if (!isOpen) return null;

  // Date helper checks
  const isDateToday = (dateString?: string) => {
    if (!dateString) return false;
    const d = new Date(dateString);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  };

  const isDateThisWeek = (dateString?: string) => {
    if (!dateString) return false;
    const d = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - d.getTime());
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays <= 7;
  };

  // Card Stats calculation
  const todaySignupCount = teamMembers.filter((m) => isDateToday(m.createdAt)).length;
  const totalTeamCount = teamMembers.length;
  const activeCount = teamMembers.filter((m) => m.isActive !== false && !m.isBanned).length;
  const pendingCount = teamMembers.filter((m) => m.isActive === false || m.isBanned).length;

  // Filtered members by period & search query
  const filteredMembers = teamMembers.filter((m) => {
    // 1. Period filter
    if (filterPeriod === 'today' && !isDateToday(m.createdAt)) return false;
    if (filterPeriod === 'week' && !isDateThisWeek(m.createdAt)) return false;

    // 2. Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = (m.studentId || m.uid).toLowerCase().includes(q);
      const matchName = m.name.toLowerCase().includes(q);
      const matchPhone = (m.phone || '').includes(q);
      return matchId || matchName || matchPhone;
    }
    return true;
  });

  const referralLink = `${CANONICAL_APP_URL}?ref=${myId}`;

  const handleCopyCode = () => {
    playSound('coin');
    navigator.clipboard?.writeText(myId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLink = () => {
    playSound('coin');
    navigator.clipboard?.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareWhatsApp = () => {
    playSound('click');
    const waText = encodeURIComponent(`Join my student team on FUN CLUB! Link: ${referralLink}`);
    window.open(`https://wa.me/?text=${waText}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-7 shadow-2xl text-slate-100 max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Glow decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/90 mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
              <Users className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-white font-display">
                  My Refer Team
                </h2>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  LIVE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Track your invited students and sequential referral signups
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playSound('click');
              onClose();
            }}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Referral ID & Canonical Link Share Banner */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-950 to-purple-950/40 border border-amber-500/30 mb-4 shrink-0 flex flex-col gap-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider block">
                Your Referral Student ID
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xl sm:text-2xl font-black font-mono text-white tracking-widest">
                  {myId}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  (Give this ID to new students to join your team)
                </span>
              </div>
            </div>

            <button
              onClick={handleCopyCode}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-800 stroke-[3]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 stroke-[2.5]" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-800/80">
            <span className="text-[10px] font-mono text-amber-200/90 truncate flex-1 bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800 select-all">
              {referralLink}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-[#facc15] hover:bg-yellow-400 text-black font-bold text-xs cursor-pointer active:scale-95 transition"
              >
                Copy Link
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-[#00c853] hover:bg-emerald-400 text-white font-bold text-xs cursor-pointer active:scale-95 transition"
              >
                WhatsApp
              </button>
            </div>
          </div>
        </div>

        {/* TOP CARDS: Today Signup, Total Team, Active, Pending */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mb-4 shrink-0">
          
          {/* Card 1: Today Signup */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-950/90 border border-amber-500/30 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Today Signup</span>
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-white">
              {todaySignupCount}
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">Joined today</span>
          </div>

          {/* Card 2: Total Team */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-950/90 border border-cyan-500/30 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">Total Team</span>
              <Users className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-white">
              {totalTeamCount}
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">Lifetime invites</span>
          </div>

          {/* Card 3: Active */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-950/90 border border-emerald-500/30 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Active</span>
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-300">
              {activeCount}
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">Verified active</span>
          </div>

          {/* Card 4: Pending */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Pending</span>
              <Clock className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-slate-300">
              {pendingCount}
            </div>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">Inactive status</span>
          </div>

        </div>

        {/* Filters & Search Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3.5 shrink-0">
          
          {/* Period Filter Buttons: Today / This Week / All */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 w-fit">
            <button
              onClick={() => {
                playSound('click');
                setFilterPeriod('today');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterPeriod === 'today'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Today ({todaySignupCount})
            </button>
            <button
              onClick={() => {
                playSound('click');
                setFilterPeriod('week');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterPeriod === 'week'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => {
                playSound('click');
                setFilterPeriod('all');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterPeriod === 'all'
                  ? 'bg-amber-400 text-slate-950 font-black shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({totalTeamCount})
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by ID or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

        </div>

        {/* Team Members List / Table */}
        <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-2 sm:p-3">
          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Loading referral team...
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white mb-1">
                {teamMembers.length === 0 ? 'No Referrals Yet' : 'No Members Match Filter'}
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                {teamMembers.length === 0
                  ? `Share your Student ID (${myId}) with your friends. When they register using your ID, they will appear here!`
                  : 'Try selecting a different filter or clearing your search.'}
              </p>
              {teamMembers.length === 0 && (
                <button
                  onClick={handleCopyCode}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy ID: {myId}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredMembers.map((member) => {
                const memberDate = new Date(member.createdAt || Date.now());
                const dateStr = memberDate.toLocaleDateString([], {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                });
                const timeStr = memberDate.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                const isActive = member.isActive !== false && !member.isBanned;

                return (
                  <div
                    key={member.uid || member.studentId}
                    className="p-3 rounded-xl bg-slate-900/90 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between gap-3 transition"
                  >
                    {/* Member ID & Name */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-black text-sm shrink-0">
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs sm:text-sm truncate">
                            {member.name}
                          </span>
                          {/* Student ID badge */}
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-[10px] font-black shrink-0">
                            ID: {member.studentId || member.uid}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5 truncate">
                          {normalizeSingleFullPhone(member.phone, member.countryCode) || 'N/A'}
                        </div>
                      </div>
                    </div>

                    {/* Date, Time & Status */}
                    <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-right">
                      {/* Date & Time */}
                      <div className="text-right hidden sm:block">
                        <div className="text-xs font-semibold text-slate-200">{dateStr}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{timeStr}</div>
                      </div>

                      {/* Status indicator with green/red dot */}
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isActive
                              ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                              : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]'
                          }`}
                        />
                        <span
                          className={`text-[11px] font-extrabold uppercase tracking-wide ${
                            isActive ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-800/80 mt-4 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span>
            Total Team Size: <strong className="text-white font-mono">{totalTeamCount}</strong>
          </span>
          <button
            onClick={() => {
              playSound('click');
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
