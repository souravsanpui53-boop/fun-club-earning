import React from 'react';
import { NavTab } from '../types';
import { playSound } from '../lib/sound';

interface BottomNavProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onClaimDailyBonus: () => void;
  dailyBonusAmount?: number;
  bonusReady?: boolean;
  cooldownText?: string;
  bonusAttemptsUsed?: number;
  isBonusCooldownActive?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
}) => {
  return (
    <nav className="flex justify-center items-center py-3 bg-[#0a0a12] border-t border-[#1a1a2e] fixed bottom-0 w-full z-40 select-none">
      {/* Only Home - Center Middle */}
      <button
        onClick={() => {
          playSound('click');
          onSelectTab('home');
        }}
        className="flex flex-col items-center text-yellow-400 cursor-pointer group"
      >
        <div className="bg-yellow-400/20 p-2 rounded-full group-hover:bg-yellow-400/30 transition">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
        </div>
        <span className="text-xs mt-1 font-semibold">Home</span>
      </button>
    </nav>
  );
};

