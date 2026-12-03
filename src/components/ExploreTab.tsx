import React from 'react';
import { Flame, Trophy, Sparkles, TrendingUp, Users, ShieldCheck } from 'lucide-react';
import { GameDefinition } from '../types';

interface ExploreTabProps {
  games: GameDefinition[];
  onSelectGame: (game: GameDefinition) => void;
  usersLeaderboard: { name: string; coins: number; gamesPlayed: number }[];
}

export const ExploreTab: React.FC<ExploreTabProps> = ({
  games,
  onSelectGame,
  usersLeaderboard,
}) => {
  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-purple-900/60 via-indigo-950 to-slate-900 border border-purple-500/30 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Flame className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-black uppercase tracking-wider text-amber-300">
            Featured Tournaments
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white font-display mb-2">
          Social Arcade Championship
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-lg mb-4">
          Compete on the global virtual leaderboard. Highest coin hoarders earn honorary Hall of Fame trophies!
        </p>
        <div className="flex items-center gap-3 text-xs text-amber-300/90 font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20">
            ⚡ 100% Free Virtual Fun
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/20">
            🏆 Weekly Resets
          </span>
        </div>
      </div>

      {/* Top Virtual Hall of Fame Leaderboard */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="text-base sm:text-lg font-extrabold text-white font-display">
              Top Coin Masters
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Live Rankings</span>
        </div>

        <div className="space-y-2">
          {usersLeaderboard.slice(0, 5).map((user, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : idx === 1
                      ? 'bg-slate-300 text-slate-950'
                      : idx === 2
                      ? 'bg-amber-700 text-amber-100'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </span>
                <div>
                  <h4 className="text-sm font-bold text-slate-200">{user.name}</h4>
                  <p className="text-[11px] text-slate-400">{user.gamesPlayed} games played</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-amber-300 text-sm">
                  {user.coins.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400 block">Virtual Points</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hot Games Spotlight */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <h3 className="text-base font-extrabold text-white font-display">
            Trending Mini-Games
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {games.slice(0, 4).map((g) => (
            <div
              key={g.id}
              onClick={() => onSelectGame(g)}
              className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-400/50 cursor-pointer flex items-center justify-between transition hover:-translate-y-0.5"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{g.emoji}</span>
                <div>
                  <h4 className="font-bold text-white text-sm">{g.name}</h4>
                  <p className="text-xs text-slate-400">{g.badge}</p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">
                Up to {g.maxMultiplier}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
