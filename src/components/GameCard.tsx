import React from 'react';
import { Play, Sparkles } from 'lucide-react';
import { GameDefinition } from '../types';
import { playSound } from '../lib/sound';

interface GameCardProps {
  game: GameDefinition;
  onSelect: (game: GameDefinition) => void;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onSelect }) => {
  return (
    <div
      onClick={() => {
        playSound('click');
        onSelect(game);
      }}
      className={`group relative rounded-3xl p-5 bg-gradient-to-br ${game.gradient} border border-slate-800/80 hover:border-amber-400/60 shadow-xl hover:shadow-2xl hover:shadow-amber-500/10 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between overflow-hidden`}
    >
      {/* Background Accent glow */}
      <div className="absolute -top-12 -right-12 w-28 h-28 bg-white/5 rounded-full blur-2xl group-hover:bg-amber-400/15 transition-all duration-500" />

      {/* Top Card Bar */}
      <div className="flex items-start justify-between gap-2 mb-4 relative z-10">
        <div className="w-14 h-14 rounded-2xl bg-slate-900/90 border border-slate-700/80 group-hover:border-amber-400/50 flex items-center justify-center text-3xl shadow-lg transition-transform group-hover:scale-110">
          <span>{game.emoji}</span>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider text-white bg-gradient-to-r ${game.badgeColor} shadow-md`}
        >
          {game.badge}
        </span>
      </div>

      {/* Card Info */}
      <div className="relative z-10 mb-4">
        <div className="flex items-center gap-1.5 mb-1">
          <h3 className="font-extrabold text-lg sm:text-xl text-white group-hover:text-amber-300 transition-colors font-display">
            {game.name}
          </h3>
          <Sparkles className="w-3.5 h-3.5 text-amber-400/0 group-hover:text-amber-400 transition-colors" />
        </div>
        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed font-medium">
          {game.tagline}
        </p>
      </div>

      {/* Card Action Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 relative z-10">
        <span className="text-[11px] font-bold text-amber-400/90 font-mono">
          Win up to {game.maxMultiplier}
        </span>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 group-hover:bg-amber-300 text-slate-950 text-xs font-black transition-all shadow-md group-hover:shadow-amber-400/30">
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>PLAY</span>
        </div>
      </div>
    </div>
  );
};
