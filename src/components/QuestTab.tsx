import React from 'react';
import { Trophy, CheckCircle2, Sparkles, Coins } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Quest } from '../types';
import { playSound } from '../lib/sound';

interface QuestTabProps {
  quests: Quest[];
  onClaimQuest: (questId: string, reward: number) => void;
}

export const QuestTab: React.FC<QuestTabProps> = ({ quests, onClaimQuest }) => {
  const handleClaim = (q: Quest) => {
    playSound('coin');
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 }
    });
    onClaimQuest(q.id, q.reward);
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-950/80 via-teal-950 to-slate-900 border border-emerald-500/30 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
            Daily Arcade Quests
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
          Play Games, Master Your Skills
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          Complete daily mini-game missions to earn honorary achievements!
        </p>
      </div>

      {/* Quest List */}
      <div className="space-y-3">
        {quests.map((q) => {
          const isComplete = q.progress >= q.maxProgress;
          return (
            <div
              key={q.id}
              className={`p-4 rounded-2xl bg-slate-900/80 border transition-all ${
                q.claimed
                  ? 'border-slate-800 opacity-60'
                  : isComplete
                  ? 'border-emerald-500/50 shadow-lg shadow-emerald-500/5'
                  : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <div>
                  <h4 className="font-bold text-white text-sm">{q.title}</h4>
                  <p className="text-xs text-slate-400">{q.desc}</p>
                </div>
                <div className="flex items-center gap-1 text-amber-300 font-mono font-bold text-xs bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>Elite Mission</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className="bg-gradient-to-r from-emerald-400 to-teal-400 h-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (q.progress / q.maxProgress) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  {q.progress}/{q.maxProgress}
                </span>

                {/* Claim button */}
                {q.claimed ? (
                  <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Claimed
                  </span>
                ) : (
                  <button
                    disabled={!isComplete}
                    onClick={() => handleClaim(q)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isComplete
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-md shadow-emerald-400/20 animate-pulse'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Claim
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
