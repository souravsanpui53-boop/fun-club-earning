import { GameDefinition } from '../types';

export const ALL_GAMES: GameDefinition[] = [
  // Section 1: Board Fun
  {
    id: 'dice_fun',
    name: 'Dice Fun',
    category: 'board',
    tagline: 'Roll twin dice for 7s or doubles!',
    badge: '3x Roll Multiplier',
    badgeColor: 'from-amber-500 to-orange-500',
    gradient: 'from-purple-900/60 via-indigo-900/40 to-slate-900/90',
    iconName: 'Dice',
    emoji: '🎲',
    maxMultiplier: '5x'
  },
  {
    id: 'card_match',
    name: 'Card Match',
    category: 'board',
    tagline: 'Flip & match the royal cards to win',
    badge: 'Royal Match',
    badgeColor: 'from-blue-500 to-cyan-500',
    gradient: 'from-blue-950/70 via-slate-900/60 to-cyan-950/70',
    iconName: 'Club',
    emoji: '🃏',
    maxMultiplier: '5x'
  },
  {
    id: 'number_guess',
    name: 'Number Guess',
    category: 'board',
    tagline: 'Predict the lucky chamber number (1-10)',
    badge: 'Pick 1-10',
    badgeColor: 'from-emerald-500 to-teal-500',
    gradient: 'from-emerald-950/70 via-teal-950/50 to-slate-900/80',
    iconName: 'Target',
    emoji: '🎯',
    maxMultiplier: '6x'
  },

  // Section 2: Spin Fun
  {
    id: 'treasure_hunt',
    name: 'Treasure Hunt',
    category: 'spin',
    tagline: 'Spin pirate reels for golden chests & rubies',
    badge: 'Wild Chests',
    badgeColor: 'from-yellow-400 to-amber-600',
    gradient: 'from-amber-950/70 via-yellow-950/40 to-stone-900/90',
    iconName: 'Coins',
    emoji: '💎',
    maxMultiplier: '10x'
  },
  {
    id: 'bird_fortune',
    name: 'Bird Fortune',
    category: 'spin',
    tagline: 'Sacred Phoenix flame spins celestial fortunes',
    badge: 'Phoenix Flame',
    badgeColor: 'from-rose-500 to-orange-500',
    gradient: 'from-rose-950/70 via-red-950/50 to-slate-900/90',
    iconName: 'Flame',
    emoji: '🦚',
    maxMultiplier: '8x'
  },
  {
    id: 'point_rain',
    name: 'Point Rain',
    category: 'spin',
    tagline: 'Cascade golden showers of virtual points',
    badge: 'Frenzy Drop',
    badgeColor: 'from-green-400 to-emerald-600',
    gradient: 'from-emerald-950/80 via-green-950/50 to-slate-900/90',
    iconName: 'Sparkles',
    emoji: '🪙',
    maxMultiplier: '7x'
  },

  // Section 3: Fishing Fun
  {
    id: 'fish_hunter',
    name: 'Fish Hunter',
    category: 'fishing',
    tagline: 'Cast laser nets to hook giant sea beasts',
    badge: 'Deep Ocean',
    badgeColor: 'from-cyan-400 to-blue-600',
    gradient: 'from-cyan-950/80 via-sky-950/50 to-slate-900/90',
    iconName: 'Anchor',
    emoji: '🦈',
    maxMultiplier: '10x'
  },
  {
    id: 'lucky_pond',
    name: 'Lucky Pond',
    category: 'fishing',
    tagline: 'Hook golden koi fish in tranquil waters',
    badge: 'Lotus Koi',
    badgeColor: 'from-fuchsia-400 to-pink-600',
    gradient: 'from-fuchsia-950/70 via-purple-950/50 to-slate-900/90',
    iconName: 'Waves',
    emoji: '🐠',
    maxMultiplier: '8x'
  },

  // Optional Extra Games manageable via Admin Settings
  {
    id: 'sic_bo',
    name: 'Sic Bo',
    category: 'extra',
    tagline: 'Traditional 3-dice high-roller prediction',
    badge: 'Asian Classic',
    badgeColor: 'from-red-500 to-amber-500',
    gradient: 'from-red-950/70 via-stone-900/60 to-amber-950/70',
    iconName: 'Boxes',
    emoji: '🏮',
    maxMultiplier: '8x'
  },
  {
    id: 'rummy',
    name: 'Rummy',
    category: 'extra',
    tagline: 'Form matching sets and runs to sweep the pot',
    badge: 'Card Classic',
    badgeColor: 'from-violet-500 to-indigo-600',
    gradient: 'from-violet-950/70 via-indigo-950/50 to-slate-900/90',
    iconName: 'Layers',
    emoji: '🎴',
    maxMultiplier: '6x'
  }
];
