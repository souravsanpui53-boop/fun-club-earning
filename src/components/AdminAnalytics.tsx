import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  Users, 
  UserCheck, 
  UserMinus, 
  Calendar, 
  TrendingUp, 
  Coins, 
  ChevronLeft,
  Filter,
  ArrowRight
} from 'lucide-react';
import { ArcadeUser, safeGetTimestamp, safeGetIsoDateString } from '../lib/firebase';

interface AdminAnalyticsProps {
  users: ArcadeUser[];
  onBack?: () => void;
}

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({ users, onBack }) => {
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month' | 'all' | 'custom'>('all');
  const [customDate, setCustomDate] = useState<string>('');

  const stats = useMemo(() => {
    const totalSignups = users.length;
    const totalActive = users.filter(u => u.isActive).length;
    const totalInactive = users.filter(u => !u.isActive).length;
    
    const nowObj = new Date();
    const todayStart = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate()).getTime();
    const monthStart = new Date(nowObj.getFullYear(), nowObj.getMonth(), 1).getTime();

    const todaySignups = users.filter(u => u.createdAt && safeGetTimestamp(u.createdAt) >= todayStart).length;
    const todayActivated = users.filter(u => u.activatedAt && safeGetTimestamp(u.activatedAt) >= todayStart).length;
    
    const monthSignups = users.filter(u => u.createdAt && safeGetTimestamp(u.createdAt) >= monthStart).length;
    const monthActivated = users.filter(u => u.activatedAt && safeGetTimestamp(u.activatedAt) >= monthStart).length;
    
    const totalCoins = users.reduce((acc, u) => acc + (u.coins || 0), 0);

    // Last 7 days chart data
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const dStr = d.toISOString().split('T')[0];
      const count = users.filter(u => u.createdAt && safeGetIsoDateString(u.createdAt) === dStr).length;
      return {
        label: d.toLocaleDateString([], { weekday: 'short' }),
        count
      };
    });

    const maxCount = Math.max(...last7Days.map(d => d.count), 1);

    return {
      totalSignups,
      totalActive,
      totalInactive,
      todaySignups,
      todayActivated,
      monthSignups,
      monthActivated,
      totalCoins,
      last7Days,
      maxCount
    };
  }, [users]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header & Filters */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {onBack && (
              <button 
                onClick={onBack}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <div>
              <h2 className="text-xl font-black text-white font-display flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-indigo-400" />
                <span>Analytics & Counts</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live stats of your business
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            {(['today', 'week', 'month', 'all'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setTimeFilter(mode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition capitalize ${
                  timeFilter === mode
                    ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
            <input 
              type="date"
              value={customDate}
              onChange={(e) => {
                setCustomDate(e.target.value);
                setTimeFilter('custom');
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl px-2 py-1 text-[10px] text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Row 1: Primary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 shadow-xl relative overflow-hidden group">
          <div className="absolute -right-2 -top-2 w-16 h-16 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition" />
          <Users className="w-5 h-5 text-indigo-400 mb-3" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Signups</p>
          <p className="text-3xl font-black text-white mt-1 font-mono">{stats.totalSignups}</p>
        </div>

        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 shadow-xl relative overflow-hidden group">
          <div className="absolute -right-2 -top-2 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition" />
          <UserCheck className="w-5 h-5 text-emerald-400 mb-3" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Active</p>
          <p className="text-3xl font-black text-emerald-400 mt-1 font-mono">{stats.totalActive}</p>
        </div>

        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 shadow-xl relative overflow-hidden group">
          <div className="absolute -right-2 -top-2 w-16 h-16 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition" />
          <UserMinus className="w-5 h-5 text-amber-400 mb-3" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Inactive/Pending</p>
          <p className="text-3xl font-black text-amber-400 mt-1 font-mono">{stats.totalInactive}</p>
        </div>

        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 shadow-xl relative overflow-hidden group">
          <div className="absolute -right-2 -top-2 w-16 h-16 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition" />
          <Calendar className="w-5 h-5 text-blue-400 mb-3" />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Today's Signups</p>
          <p className="text-3xl font-black text-blue-400 mt-1 font-mono">{stats.todaySignups}</p>
        </div>
      </div>

      {/* Row 2: Secondary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/50 rounded-3xl border border-slate-800 p-5 shadow-lg group">
          <TrendingUp className="w-5 h-5 text-pink-400 mb-3" />
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Today's Active</p>
          <p className="text-2xl font-black text-white mt-1 font-mono">{stats.todayActivated}</p>
        </div>

        <div className="bg-slate-900/50 rounded-3xl border border-slate-800 p-5 shadow-lg group">
          <Calendar className="w-5 h-5 text-cyan-400 mb-3" />
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">This Month Signups</p>
          <p className="text-2xl font-black text-white mt-1 font-mono">{stats.monthSignups}</p>
        </div>

        <div className="bg-slate-900/50 rounded-3xl border border-slate-800 p-5 shadow-lg group">
          <UserCheck className="w-5 h-5 text-emerald-400 mb-3" />
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">This Month Active</p>
          <p className="text-2xl font-black text-white mt-1 font-mono">{stats.monthActivated}</p>
        </div>

        <div className="bg-slate-900/50 rounded-3xl border border-slate-800 p-5 shadow-lg group">
          <Coins className="w-5 h-5 text-amber-400 mb-3" />
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Total Coins Dist.</p>
          <p className="text-2xl font-black text-amber-400 mt-1 font-mono">{stats.totalCoins.toLocaleString()}</p>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-lg font-black text-white">Signup Trends</h3>
            <p className="text-xs text-slate-400">Last 7 days performance</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            New Signups
          </div>
        </div>

        <div className="flex items-end justify-between gap-2 h-48 px-2">
          {stats.last7Days.map((day, i) => {
            const height = (day.count / stats.maxCount) * 100;
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
                <div className="w-full relative flex flex-col items-center justify-end h-full">
                  {/* Bar */}
                  <div 
                    className="w-full max-w-[40px] bg-gradient-to-t from-indigo-600 to-indigo-400 rounded-t-lg transition-all duration-500 group-hover:from-indigo-500 group-hover:to-indigo-300 relative"
                    style={{ height: `${height}%` }}
                  >
                    {/* Tooltip */}
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-indigo-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      {day.count}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-black text-slate-500 uppercase">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-950/50 rounded-2xl border border-slate-800 p-4 text-center">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Data synchronized with Firebase Firestore • Last update {new Date().toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
};
