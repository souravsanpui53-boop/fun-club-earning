import React, { useState, useEffect } from 'react';
import { X, Coins, Sparkles, RefreshCw, AlertCircle, Dices, Trophy, ShieldAlert } from 'lucide-react';
import confetti from 'canvas-confetti';
import { GameDefinition } from '../types';
import { playSound } from '../lib/sound';

interface MiniGameModalProps {
  game: GameDefinition | null;
  isOpen: boolean;
  onClose: () => void;
  userCoins: number;
  isBanned?: boolean;
  onPlayGame: (bet: number, payout: number, won: boolean) => void;
}

export const MiniGameModal: React.FC<MiniGameModalProps> = ({
  game,
  isOpen,
  onClose,
  userCoins,
  isBanned = false,
  onPlayGame,
}) => {
  const [selectedBet, setSelectedBet] = useState<number>(50);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<{
    won: boolean;
    payout: number;
    multiplier: number;
    message: string;
  } | null>(null);

  // Specific game internal state
  // Dice Fun:
  const [diceValues, setDiceValues] = useState<[number, number]>([3, 4]);
  // Card Match:
  const [cards, setCards] = useState<string[]>(['👑 K', '💎 Q', '⚡ J']);
  // Number Guess:
  const [selectedGuess, setSelectedGuess] = useState<number>(7);
  const [winningNumber, setWinningNumber] = useState<number | null>(7);
  // Slots (Treasure Hunt, Bird Fortune, Coin Rain):
  const [slotReels, setSlotReels] = useState<string[]>(['💎', '🪙', '🎁']);
  // Fish Hunter & Lucky Pond:
  const [caughtFish, setCaughtFish] = useState<{ name: string; emoji: string; mult: number } | null>(null);

  // Reset or setup when game changes
  useEffect(() => {
    if (game) {
      setLastResult(null);
      if (game.id === 'dice_fun') setDiceValues([3, 4]);
      else if (game.id === 'card_match') setCards(['👑 K', '👑 K', '💎 Q']);
      else if (game.id === 'number_guess') {
        setSelectedGuess(7);
        setWinningNumber(7);
      } else if (game.id === 'treasure_hunt') setSlotReels(['💎', '🎁', '🪙']);
      else if (game.id === 'bird_fortune') setSlotReels(['🔥', '🦅', '🦚']);
      else if (game.id === 'coin_rain') setSlotReels(['🪙', '💰', '⚡']);
      else if (game.id === 'fish_hunter') setCaughtFish({ name: 'Golden Shark', emoji: '🦈', mult: 5 });
      else if (game.id === 'lucky_pond') setCaughtFish({ name: 'Golden Koi', emoji: '🐠', mult: 4 });
      else setSlotReels(['🎲', '⭐', '🏮']);
    }
  }, [game]);

  if (!isOpen || !game) return null;

  const betOptions = [10, 50, 100];

  const handleSpin = () => {
    if (isBanned) {
      alert("Account suspended by Admin. Gameplay disabled.");
      return;
    }
    if (userCoins < selectedBet) {
      alert("Not enough virtual coins! Please contact Admin for a refill.");
      return;
    }
    if (isSpinning) return;

    setIsSpinning(true);
    setLastResult(null);
    playSound('spin');

    // Simulate animated spin / action
    const spinDuration = 1200;
    const interval = setInterval(() => {
      playSound('reel');
      // Rapid shuffle for animation
      if (game.id === 'dice_fun') {
        setDiceValues([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1,
        ]);
      } else if (game.id === 'card_match') {
        const suits = ['👑 K', '💎 Q', '⚡ J', '🔥 A', '🃏 10'];
        setCards([
          suits[Math.floor(Math.random() * suits.length)],
          suits[Math.floor(Math.random() * suits.length)],
          suits[Math.floor(Math.random() * suits.length)],
        ]);
      } else if (game.id === 'number_guess') {
        setWinningNumber(Math.floor(Math.random() * 10) + 1);
      } else if (game.id === 'treasure_hunt') {
        const symbols = ['💎', '🎁', '🪙', '👑', '🗝️', '🏴‍☠️'];
        setSlotReels([
          symbols[Math.floor(Math.random() * symbols.length)],
          symbols[Math.floor(Math.random() * symbols.length)],
          symbols[Math.floor(Math.random() * symbols.length)],
        ]);
      } else if (game.id === 'bird_fortune') {
        const birds = ['🔥', '🦅', '🦚', '🦜', '🦉', '🪶'];
        setSlotReels([
          birds[Math.floor(Math.random() * birds.length)],
          birds[Math.floor(Math.random() * birds.length)],
          birds[Math.floor(Math.random() * birds.length)],
        ]);
      } else if (game.id === 'coin_rain') {
        const coinsIcons = ['🪙', '💰', '⚡', '🌈', '⭐'];
        setSlotReels([
          coinsIcons[Math.floor(Math.random() * coinsIcons.length)],
          coinsIcons[Math.floor(Math.random() * coinsIcons.length)],
          coinsIcons[Math.floor(Math.random() * coinsIcons.length)],
        ]);
      } else {
        const general = ['🏮', '🎴', '🎲', '⭐', '💎'];
        setSlotReels([
          general[Math.floor(Math.random() * general.length)],
          general[Math.floor(Math.random() * general.length)],
          general[Math.floor(Math.random() * general.length)],
        ]);
      }
    }, 90);

    setTimeout(() => {
      clearInterval(interval);
      setIsSpinning(false);

      // Compute Fair Random Outcome (No win/loss control, pure mathematical probability)
      let won = false;
      let multiplier = 0;
      let message = '';

      if (game.id === 'dice_fun') {
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        setDiceValues([d1, d2]);
        const sum = d1 + d2;
        if (d1 === d2) {
          won = true;
          multiplier = 4;
          message = `Double ${d1}s rolled! Massive 4x Win!`;
        } else if (sum === 7) {
          won = true;
          multiplier = 3;
          message = `Lucky 7 rolled! 3x Payout!`;
        } else if (sum >= 9) {
          won = true;
          multiplier = 2;
          message = `High Roll (${sum})! 2x Payout!`;
        } else {
          won = false;
          multiplier = 0;
          message = `Sum is ${sum}. Better luck next roll!`;
        }
      } else if (game.id === 'card_match') {
        const deck = ['👑 King', '💎 Queen', '⚡ Jack', '🔥 Ace'];
        const c1 = deck[Math.floor(Math.random() * deck.length)];
        const c2 = deck[Math.floor(Math.random() * deck.length)];
        const c3 = deck[Math.floor(Math.random() * deck.length)];
        setCards([c1, c2, c3]);
        if (c1 === c2 && c2 === c3) {
          won = true;
          multiplier = 5;
          message = `Triple Royal Match (${c1})! 5x Jackpot!`;
        } else if (c1 === c2 || c2 === c3 || c1 === c3) {
          won = true;
          multiplier = 2;
          message = `Royal Pair matched! 2x Payout!`;
        } else {
          won = false;
          multiplier = 0;
          message = `No card pair matched. Draw again!`;
        }
      } else if (game.id === 'number_guess') {
        const roll = Math.floor(Math.random() * 10) + 1;
        setWinningNumber(roll);
        if (roll === selectedGuess) {
          won = true;
          multiplier = 6;
          message = `Bullseye! Exact number ${roll} matched! 6x Win!`;
        } else if (Math.abs(roll - selectedGuess) === 1) {
          won = true;
          multiplier = 2;
          message = `Near miss! Number was ${roll}. 2x Close Call Bonus!`;
        } else {
          won = false;
          multiplier = 0;
          message = `Winning number was ${roll}. Try another guess!`;
        }
      } else if (game.id === 'treasure_hunt') {
        const pool = ['💎', '🎁', '🪙', '👑', '🗝️', '🏴‍☠️'];
        const r1 = pool[Math.floor(Math.random() * pool.length)];
        const r2 = pool[Math.floor(Math.random() * pool.length)];
        const r3 = pool[Math.floor(Math.random() * pool.length)];
        setSlotReels([r1, r2, r3]);
        if (r1 === '🎁' && r2 === '🎁' && r3 === '🎁') {
          won = true;
          multiplier = 10;
          message = 'TREASURE VAULT CRACKED! 10x Grand Jackpot!';
        } else if (r1 === r2 && r2 === r3) {
          won = true;
          multiplier = 5;
          message = `Three ${r1}s aligned! 5x Win!`;
        } else if (r1 === r2 || r2 === r3 || r1 === r3) {
          won = true;
          multiplier = 2;
          message = 'Pair of treasures found! 2x Win!';
        } else {
          won = false;
          multiplier = 0;
          message = 'Chest locked this spin. Try again!';
        }
      } else if (game.id === 'bird_fortune') {
        const birds = ['🔥', '🦅', '🦚', '🦜', '🦉'];
        const r1 = birds[Math.floor(Math.random() * birds.length)];
        const r2 = birds[Math.floor(Math.random() * birds.length)];
        const r3 = birds[Math.floor(Math.random() * birds.length)];
        setSlotReels([r1, r2, r3]);
        if (r1 === '🔥' && r2 === '🔥' && r3 === '🔥') {
          won = true;
          multiplier = 8;
          message = 'PHOENIX FLAME SURGE! 8x Jackpot!';
        } else if (r1 === r2 && r2 === r3) {
          won = true;
          multiplier = 5;
          message = `Triple ${r1} sacred flock! 5x Win!`;
        } else if (r1 === r2 || r2 === r3 || r1 === r3) {
          won = true;
          multiplier = 2;
          message = 'Feather flock paired! 2x Win!';
        } else {
          won = false;
          multiplier = 0;
          message = 'The birds scatter. Spin again for fortune!';
        }
      } else if (game.id === 'coin_rain') {
        const coinsList = ['🪙', '💰', '⚡', '🌈'];
        const r1 = coinsList[Math.floor(Math.random() * coinsList.length)];
        const r2 = coinsList[Math.floor(Math.random() * coinsList.length)];
        const r3 = coinsList[Math.floor(Math.random() * coinsList.length)];
        setSlotReels([r1, r2, r3]);
        if (r1 === '💰' && r2 === '💰' && r3 === '💰') {
          won = true;
          multiplier = 7;
          message = 'GOLDEN COIN DELUGE! 7x Torrential Win!';
        } else if (r1 === r2 && r2 === r3) {
          won = true;
          multiplier = 4;
          message = `Golden 3-in-a-row ${r1}! 4x Win!`;
        } else if (r1 === r2 || r2 === r3 || r1 === r3) {
          won = true;
          multiplier = 2;
          message = 'Coin drops caught! 2x Win!';
        } else {
          won = false;
          multiplier = 0;
          message = 'Clouds clearing. Spin for next coin storm!';
        }
      } else if (game.id === 'fish_hunter') {
        const fishTypes = [
          { name: 'Golden Shark', emoji: '🦈', mult: 10, prob: 0.1 },
          { name: 'Manta Ray', emoji: '🐟', mult: 5, prob: 0.2 },
          { name: 'Sea Turtle', emoji: '🐢', mult: 3, prob: 0.3 },
          { name: 'Clownfish', emoji: '🐠', mult: 2, prob: 0.2 },
          { name: 'Fish Escaped', emoji: '💨', mult: 0, prob: 0.2 },
        ];
        const rand = Math.random();
        let cumulative = 0;
        let selected = fishTypes[4];
        for (const f of fishTypes) {
          cumulative += f.prob;
          if (rand <= cumulative) {
            selected = f;
            break;
          }
        }
        setCaughtFish(selected);
        if (selected.mult > 0) {
          won = true;
          multiplier = selected.mult;
          message = `Hooked a ${selected.name} ${selected.emoji}! ${selected.mult}x Payout!`;
        } else {
          won = false;
          multiplier = 0;
          message = `The creature escaped the net! Cast again!`;
        }
      } else if (game.id === 'lucky_pond') {
        const pondCreatures = [
          { name: 'Dragon Koi', emoji: '🐉', mult: 8, prob: 0.12 },
          { name: 'Ruby Kohaku Koi', emoji: '🐠', mult: 4, prob: 0.25 },
          { name: 'Lotus Blossom', emoji: '🪷', mult: 2, prob: 0.35 },
          { name: 'Pond Ripple', emoji: '🌊', mult: 0, prob: 0.28 },
        ];
        const rand = Math.random();
        let cumulative = 0;
        let chosen = pondCreatures[3];
        for (const p of pondCreatures) {
          cumulative += p.prob;
          if (rand <= cumulative) {
            chosen = p;
            break;
          }
        }
        setCaughtFish(chosen);
        if (chosen.mult > 0) {
          won = true;
          multiplier = chosen.mult;
          message = `Sacred ${chosen.name} caught! ${chosen.mult}x Win!`;
        } else {
          won = false;
          multiplier = 0;
          message = `Gentle ripple in the pond. Cast your net again!`;
        }
      } else {
        // Fallback for extra games (Sic Bo / Rummy)
        const rand = Math.random();
        if (rand > 0.5) {
          won = true;
          multiplier = 3;
          message = `Winning round in ${game.name}! 3x Payout!`;
        } else {
          won = false;
          multiplier = 0;
          message = `Round concluded. Try again!`;
        }
      }

      const payout = won ? selectedBet * multiplier : 0;

      if (won) {
        playSound('win');
        confetti({
          particleCount: multiplier >= 5 ? 120 : 60,
          spread: 80,
          origin: { y: 0.6 }
        });
      } else {
        playSound('lose');
      }

      setLastResult({ won, payout, multiplier, message });
      onPlayGame(selectedBet, payout, won);
    }, spinDuration);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 overflow-hidden flex flex-col max-h-[95vh]">
        {/* Glow background */}
        <div className="absolute top-0 right-0 w-60 h-60 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{game.emoji}</span>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-wide font-display">
                {game.name}
              </h2>
              <p className="text-xs text-slate-400">{game.tagline}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mandatory Explicit Disclaimer Badge */}
        <div className="my-3 py-1.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold text-center tracking-wide flex items-center justify-center gap-2">
          <span>⚡</span>
          <span>This is a Fun Game - No Real Money</span>
          <span>⚡</span>
        </div>

        {/* Coin Balance Bar */}
        <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-2xl px-4 py-2.5 mb-4">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
            Virtual Balance
          </span>
          <div className="flex items-center gap-1.5 text-amber-300 font-mono font-black text-lg">
            <Coins className="w-5 h-5 text-amber-400" />
            <span>{userCoins.toLocaleString()}</span>
          </div>
        </div>

        {/* Mini Game Interactive Display Arena */}
        <div className="flex-1 min-h-[170px] bg-slate-950/90 rounded-2xl border border-slate-800 p-4 flex flex-col items-center justify-center relative overflow-hidden mb-4">
          
          {/* DICE FUN VIEW */}
          {game.id === 'dice_fun' && (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-5 my-2">
                {diceValues.map((val, idx) => (
                  <div
                    key={idx}
                    className={`w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-white to-slate-200 text-slate-900 rounded-2xl flex items-center justify-center shadow-xl font-black text-3xl sm:text-4xl border-2 border-indigo-400/50 transition-transform ${
                      isSpinning ? 'animate-bounce scale-105' : 'hover:scale-105'
                    }`}
                  >
                    {val}
                  </div>
                ))}
              </div>
              <p className="text-xs text-indigo-300 mt-2 font-medium">
                Sum: <span className="font-bold text-white">{diceValues[0] + diceValues[1]}</span> • Target 7 (3x) or Doubles (4x)
              </p>
            </div>
          )}

          {/* CARD MATCH VIEW */}
          {game.id === 'card_match' && (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-3 my-2">
                {cards.map((c, idx) => (
                  <div
                    key={idx}
                    className={`w-14 h-20 sm:w-16 sm:h-24 bg-gradient-to-b from-blue-900/90 to-slate-900 rounded-xl border-2 border-cyan-400/40 flex flex-col items-center justify-center shadow-lg transition-transform ${
                      isSpinning ? 'rotate-6 scale-95 opacity-80' : 'rotate-0'
                    }`}
                  >
                    <span className="text-xl sm:text-2xl mb-1">{c.split(' ')[0]}</span>
                    <span className="text-xs sm:text-sm font-black text-cyan-200">{c.split(' ')[1]}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-cyan-300 mt-2 font-medium">
                Pair = 2x • Triple = 5x Royal Jackpot
              </p>
            </div>
          )}

          {/* NUMBER GUESS VIEW */}
          {game.id === 'number_guess' && (
            <div className="flex flex-col items-center w-full">
              <div className="flex items-center justify-center mb-3">
                <div
                  className={`w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black text-4xl flex items-center justify-center shadow-lg shadow-emerald-500/20 border-4 border-slate-900 ${
                    isSpinning ? 'animate-spin' : ''
                  }`}
                >
                  {winningNumber ?? '?'}
                </div>
              </div>
              <div className="text-xs text-slate-300 mb-2 font-medium">Pick Your Lucky Number:</div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-xs">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    disabled={isSpinning}
                    onClick={() => {
                      playSound('click');
                      setSelectedGuess(num);
                    }}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                      selectedGuess === num
                        ? 'bg-emerald-400 text-slate-950 scale-110 shadow-md'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3-REEL SLOTS (Treasure Hunt, Bird Fortune, Coin Rain, Sic Bo, Rummy) */}
          {(game.id === 'treasure_hunt' ||
            game.id === 'bird_fortune' ||
            game.id === 'coin_rain' ||
            game.id === 'sic_bo' ||
            game.id === 'rummy') && (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-3 my-2">
                {slotReels.map((sym, idx) => (
                  <div
                    key={idx}
                    className={`w-16 h-20 sm:w-20 sm:h-24 bg-gradient-to-b from-slate-800 to-slate-950 border-2 border-amber-500/50 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl shadow-inner ${
                      isSpinning ? 'animate-pulse scale-95' : 'scale-100'
                    }`}
                  >
                    {sym}
                  </div>
                ))}
              </div>
              <p className="text-xs text-amber-300 mt-2 font-medium">
                Match 3 symbols for Max {game.maxMultiplier} Multiplier!
              </p>
            </div>
          )}

          {/* FISHING FUN (Fish Hunter, Lucky Pond) */}
          {(game.id === 'fish_hunter' || game.id === 'lucky_pond') && (
            <div className="flex flex-col items-center">
              <div
                className={`w-24 h-24 rounded-full bg-cyan-950/80 border-2 border-cyan-400/50 flex flex-col items-center justify-center shadow-lg shadow-cyan-500/10 ${
                  isSpinning ? 'animate-ping' : ''
                }`}
              >
                <span className="text-4xl mb-1">{caughtFish?.emoji || '🎣'}</span>
                <span className="text-[11px] font-bold text-cyan-200">
                  {caughtFish?.mult ? `${caughtFish.mult}x` : '0x'}
                </span>
              </div>
              <p className="text-xs text-cyan-300 mt-3 font-medium">
                {caughtFish ? caughtFish.name : 'Cast into the water to catch aquatic prizes!'}
              </p>
            </div>
          )}

          {/* Result Banner Overlay */}
          {lastResult && (
            <div
              className={`mt-3 py-2 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-2 border animate-in zoom-in-95 duration-150 ${
                lastResult.won
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                  : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
              }`}
            >
              {lastResult.won ? (
                <>
                  <Trophy className="w-4 h-4 text-emerald-400" />
                  <span>WIN +{lastResult.payout.toLocaleString()} Coins! ({lastResult.multiplier}x) — {lastResult.message}</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span>{lastResult.message}</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bet Selection Controls */}
        <div className="flex items-center justify-between gap-2 mb-4 bg-slate-950/60 p-2.5 rounded-2xl border border-slate-800">
          <span className="text-xs text-slate-400 font-bold ml-2">CHIP BET:</span>
          <div className="flex items-center gap-2">
            {betOptions.map((amount) => (
              <button
                key={amount}
                disabled={isSpinning}
                onClick={() => {
                  playSound('click');
                  setSelectedBet(amount);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                  selectedBet === amount
                    ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20 scale-105'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
              >
                {amount}
              </button>
            ))}
            <button
              disabled={isSpinning}
              onClick={() => {
                playSound('click');
                setSelectedBet(Math.min(userCoins > 0 ? userCoins : 100, 500));
              }}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 cursor-pointer"
            >
              MAX
            </button>
          </div>
        </div>

        {/* Big SPIN / PLAY Action Button */}
        <button
          onClick={handleSpin}
          disabled={isSpinning || isBanned || userCoins < selectedBet}
          className={`w-full py-4 rounded-2xl font-black text-lg sm:text-xl tracking-wider uppercase font-display shadow-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
            isBanned
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              : userCoins < selectedBet
              ? 'bg-rose-950/60 border border-rose-500/40 text-rose-300'
              : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-amber-500/25 active:scale-[0.98]'
          }`}
        >
          {isSpinning ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>SPINNING...</span>
            </>
          ) : isBanned ? (
            <>
              <ShieldAlert className="w-5 h-5" />
              <span>ACCOUNT RESTRICTED</span>
            </>
          ) : userCoins < selectedBet ? (
            <span>NOT ENOUGH COINS</span>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>SPIN ({selectedBet} Coins)</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-slate-500 text-center mt-2 font-medium">
          Outcomes are 100% mathematically random • Zero real financial value
        </p>
      </div>
    </div>
  );
};
