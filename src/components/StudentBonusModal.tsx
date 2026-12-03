import React, { useState, useEffect } from 'react';
import { 
  X, 
  Flame, 
  Clock, 
  Coins, 
  Trophy, 
  AlertTriangle, 
  Sparkles, 
  RefreshCw, 
  Lock, 
  CheckCircle2 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { playSound } from '../lib/sound';

interface StudentBonusModalProps {
  isOpen: boolean;
  onClose: () => void;
  attemptsUsed: number;
  cooldownUntil: number;
  onPlayAttempt: (pointsWon: number, nextAttempt: number, newCooldownUntil: number) => void;
}

export const StudentBonusModal: React.FC<StudentBonusModalProps> = ({
  isOpen,
  onClose,
  attemptsUsed,
  cooldownUntil,
  onPlayAttempt,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [reelDisplay, setReelDisplay] = useState<string>('0');
  const [lastOutcome, setLastOutcome] = useState<{
    points: number;
    attemptNum: number;
    message: string;
  } | null>(null);

  // Time remaining state for live countdown
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(null);

  // Calculate live countdown
  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      if (cooldownUntil && cooldownUntil > now) {
        const diff = cooldownUntil - now;
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ hours, minutes, seconds });
      } else {
        setTimeLeft(null);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [cooldownUntil]);

  if (!isOpen) return null;

  // Check if today's 12 attempts are exhausted and in 24h cooldown
  const now = Date.now();
  const isCooldownActive = Boolean(cooldownUntil && cooldownUntil > now);
  const isFinishedToday = attemptsUsed >= 12 || isCooldownActive;
  const currentAttempt = Math.min(12, attemptsUsed + 1);

  const handleSpinBonus = () => {
    if (isFinishedToday || isSpinning) return;

    setIsSpinning(true);
    setLastOutcome(null);
    playSound('spin');

    // Reel spinning animation
    const spinInterval = setInterval(() => {
      const symbols = ['0', '0', '0', '0', '2', '0', '0', '10', '0', '200'];
      setReelDisplay(symbols[Math.floor(Math.random() * symbols.length)]);
      playSound('reel');
    }, 80);

    setTimeout(() => {
      clearInterval(spinInterval);
      setIsSpinning(false);

      const attemptNumber = attemptsUsed + 1;
      let pointsWon = 0;
      let outcomeMsg = '';

      // ================================================================
      // SUPER HARD MODE PROBABILITY ENGINE:
      // 1. Attempts 1 to 10: 99% chance = 0 points, 1% chance = 2 points only.
      // 2. Attempt 11: 90% = 0 points, 10% = 10 points max.
      // 3. Attempt 12 (Last): 99% = 0 to 5 points, 1% = 200 points jackpot only.
      // ================================================================

      if (attemptNumber >= 1 && attemptNumber <= 10) {
        const rand = Math.random();
        if (rand < 0.01) {
          // 1% chance = 2 points only
          pointsWon = 2;
          outcomeMsg = 'Rare 1% Hit! Won 2 Coins!';
        } else {
          // 99% chance = 0 points
          pointsWon = 0;
          outcomeMsg = '0 Coin. Extremely tough luck!';
        }
      } else if (attemptNumber === 11) {
        const rand = Math.random();
        if (rand < 0.10) {
          // 10% = 10 points max
          pointsWon = 10;
          outcomeMsg = 'Penultimate Hit! Won 10 Coins!';
        } else {
          // 90% = 0 points
          pointsWon = 0;
          outcomeMsg = '0 Coin. Missed 11th try!';
        }
      } else if (attemptNumber === 12) {
        const rand = Math.random();
        if (rand < 0.01) {
          // 1% = 200 points jackpot only
          pointsWon = 200;
          outcomeMsg = 'LEGENDARY 1% FINAL JACKPOT! +200 Coins!';
        } else {
          // 99% = 0 to 5 points
          pointsWon = Math.floor(Math.random() * 6); // 0, 1, 2, 3, 4, or 5
          outcomeMsg = pointsWon > 0 
            ? `Final Attempt Won ${pointsWon} Coins!` 
            : 'Final Attempt = 0 Coin!';
        }
      }

      setReelDisplay(pointsWon.toString());

      // If attempt is 12, start 24 hour cooldown immediately!
      let newCooldown = 0;
      if (attemptNumber >= 12) {
        newCooldown = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
      }

      if (pointsWon > 0) {
        if (pointsWon >= 200) {
          playSound('jackpot');
          confetti({ particleCount: 200, spread: 100, origin: { y: 0.5 } });
        } else {
          playSound('win');
          confetti({ particleCount: 30, spread: 50, origin: { y: 0.6 } });
        }
      } else {
        playSound('lose');
      }

      setLastOutcome({
        points: pointsWon,
        attemptNum: attemptNumber,
        message: outcomeMsg,
      });

      onPlayAttempt(pointsWon, attemptNumber, newCooldown);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 flex flex-col overflow-hidden max-h-[95vh]">
        
        {/* Glow backdrop */}
        <div className="absolute -top-16 -right-16 w-44 h-44 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-44 h-44 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-lg font-black text-white font-display">
                  Student Bonus Game
                </h2>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  Super Hard
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                12 Daily Attempts • Achieving High Rank is Extremely Rare
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Difficulty Notice */}
        <div className="my-3 p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-[11px] text-rose-200 font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
          <span>
            Strict Probability: Attempts 1-10 have 99% chance of 0 Rank. Only 1% chance for Tier 2.
          </span>
        </div>

        {/* 12 Attempts Dots Indicator */}
        <div className="mb-4 bg-slate-950 p-3 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span className="text-slate-400">Attempts Progress</span>
            <span className="font-mono text-amber-400">
              {attemptsUsed} / 12 Used
            </span>
          </div>

          <div className="grid grid-cols-12 gap-1">
            {Array.from({ length: 12 }, (_, i) => {
              const attemptIdx = i + 1;
              const isUsed = attemptIdx <= attemptsUsed;
              const isCurrent = attemptIdx === attemptsUsed + 1 && !isFinishedToday;

              return (
                <div
                  key={i}
                  title={`Attempt ${attemptIdx}`}
                  className={`h-2.5 rounded-full transition-all ${
                    isUsed
                      ? 'bg-rose-500 shadow-xs'
                      : isCurrent
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-slate-800'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1.5 px-0.5">
            <span>1 (99% = 0)</span>
            <span>11 (10 Coin)</span>
            <span>12 (Jackpot 200)</span>
          </div>
        </div>

        {/* Interactive Reel Arena / Cooldown Screen */}
        <div className="flex-1 min-h-[160px] bg-slate-950 rounded-2xl border border-slate-800 p-5 flex flex-col items-center justify-center relative overflow-hidden mb-4">
          
          {isFinishedToday ? (
            /* Locked / Cooldown Screen */
            <div className="text-center py-2 animate-in zoom-in-95">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto mb-3">
                <Lock className="w-7 h-7" />
              </div>
              
              {/* Daily Limit Message Required */}
              <h3 className="text-xl font-black text-rose-300 font-display mb-1">
                Today's bonus finished
              </h3>
              
              <p className="text-xs text-slate-400 mb-3 max-w-xs">
                All 12 daily attempts have been exhausted. Next bonus cycle unlocks in:
              </p>

              {/* 24 Hour Countdown Timer */}
              {timeLeft && (
                <div className="inline-flex items-center gap-2 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-amber-300 font-mono font-black text-base shadow-inner">
                  <Clock className="w-4 h-4 text-amber-400 animate-spin" />
                  <span>
                    {String(timeLeft.hours).padStart(2, '0')}:
                    {String(timeLeft.minutes).padStart(2, '0')}:
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </div>
              )}
            </div>
          ) : (
            /* Active Spinner Screen */
            <div className="flex flex-col items-center">
              <div className="relative mb-2">
                <div
                  className={`w-28 h-28 rounded-3xl bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-rose-500/50 flex flex-col items-center justify-center shadow-2xl ${
                    isSpinning ? 'animate-pulse scale-95 border-amber-400' : 'scale-100'
                  }`}
                >
                  <span className="font-mono font-black text-5xl text-white">
                    {reelDisplay}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400 mt-1">
                    Rank
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-400 font-medium mt-1">
                {currentAttempt <= 10 && 'Attempts 1-10: 99% = 0 Rank • 1% = Tier 2'}
                {currentAttempt === 11 && 'Attempt 11: 90% = 0 Rank • 10% = Tier 10'}
                {currentAttempt === 12 && 'FINAL ATTEMPT: 99% = 0-5 Rank • 1% = LEGENDARY 200!'}
              </div>

              {lastOutcome && (
                <div
                  className={`mt-3 py-1.5 px-3 rounded-xl text-xs font-bold border animate-in zoom-in-95 ${
                    lastOutcome.points > 0
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                  }`}
                >
                  {lastOutcome.message}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Action Button */}
        {isFinishedToday ? (
          <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-center">
            <span className="text-xs font-bold text-slate-400">
              Today's bonus finished • Return in 24 hours
            </span>
          </div>
        ) : (
          <button
            onClick={handleSpinBonus}
            disabled={isSpinning}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-amber-600 to-rose-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-sm uppercase tracking-wider shadow-lg transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
          >
            {isSpinning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Testing Fortune...</span>
              </>
            ) : (
              <>
                <Flame className="w-4 h-4" />
                <span>
                  {currentAttempt === 12 ? 'FINAL TRY 12/12 (Jackpot Chance)' : `TRY BONUS (Attempt ${currentAttempt}/12)`}
                </span>
              </>
            )}
          </button>
        )}

      </div>
    </div>
  );
};
