import React, { useState } from 'react';
import { Ticket, Sparkles, Clock, CheckCircle2, Award } from 'lucide-react';
import confetti from 'canvas-confetti';
import { playSound } from '../lib/sound';

interface RaffleTabProps {
  onWinVirtualCoins: (coins: number) => void;
}

export const RaffleTab: React.FC<RaffleTabProps> = ({ onWinVirtualCoins }) => {
  const [tickets, setTickets] = useState<string[]>(['TK-8821', 'TK-4190']);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawnPrize, setDrawnPrize] = useState<{ number: string; coins: number } | null>(null);

  const handleClaimTicket = () => {
    playSound('coin');
    const newNum = `TK-${Math.floor(1000 + Math.random() * 9000)}`;
    setTickets([...tickets, newNum]);
  };

  const handleDrawRaffle = () => {
    if (tickets.length === 0) return;
    setIsDrawing(true);
    playSound('spin');

    setTimeout(() => {
      setIsDrawing(false);
      const luckyIndex = Math.floor(Math.random() * tickets.length);
      const winningTicket = tickets[luckyIndex];
      const prizeCoins = [1000, 2500, 5000, 10000][Math.floor(Math.random() * 4)];
      setDrawnPrize({ number: winningTicket, coins: prizeCoins });
      onWinVirtualCoins(prizeCoins);
      playSound('jackpot');
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    }, 1500);
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-200">
      {/* Raffle Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-950 via-yellow-950 to-slate-900 border border-amber-500/30 p-6 text-center sm:text-left relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 justify-center sm:justify-start mb-2">
              <Ticket className="w-5 h-5 text-amber-400" />
              <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                Daily Golden Raffle
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              Daily Golden Raffle Draw
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Collect free amusement tickets & draw for a chance to win commemorative rewards!
            </p>
          </div>
          <button
            onClick={handleClaimTicket}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm shadow-xl active:scale-95 transition cursor-pointer flex items-center gap-2 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Get Free Ticket</span>
          </button>
        </div>
      </div>

      {/* Your Tickets */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-white font-display">
            Your Active Tickets ({tickets.length})
          </h3>
          <span className="text-xs text-amber-400 font-mono">100% Free Entry</span>
        </div>

        <div className="flex flex-wrap gap-2.5 mb-5">
          {tickets.map((t, idx) => (
            <div
              key={idx}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-amber-300 font-mono font-bold text-xs flex items-center gap-2 shadow-inner"
            >
              <Ticket className="w-3.5 h-3.5 text-amber-400" />
              <span>{t}</span>
            </div>
          ))}
        </div>

        {/* Action Button */}
        <button
          onClick={handleDrawRaffle}
          disabled={isDrawing || tickets.length === 0}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider transition cursor-pointer active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg"
        >
          {isDrawing ? (
            <>
              <Clock className="w-4 h-4 animate-spin" />
              <span>Rolling Golden Drum...</span>
            </>
          ) : (
            <>
              <Award className="w-4 h-4" />
              <span>Draw Winning Ticket Now</span>
            </>
          )}
        </button>

        {drawnPrize && (
          <div className="mt-4 p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-center animate-in zoom-in-95">
            <h4 className="font-extrabold text-base mb-1">
              🎉 WINNING TICKET: {drawnPrize.number}
            </h4>
            <p className="text-xs">
              Congratulations! Your ticket was selected in the Daily Draw!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
