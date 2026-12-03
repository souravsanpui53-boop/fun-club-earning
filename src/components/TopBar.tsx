import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Coins, 
  Plus, 
  Volume2, 
  VolumeX, 
  MoreVertical, 
  Users, 
  User, 
  BookOpen, 
  QrCode, 
  ArrowDownRight, 
  LogOut, 
  X,
  GraduationCap,
  DollarSign,
  Headphones
} from 'lucide-react';
import { playSound } from '../lib/sound';
import { LogoDisplay } from './BrandLogo';

interface TopBarProps {
  coins: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenHamburger: () => void;
  userName?: string;
  studentId?: string;
  phone?: string;
  isBanned?: boolean;
  onOpenReferTeam?: () => void;
  onOpenProfile?: () => void;
  onOpenPassbook?: () => void;
  onOpenWithdraw?: () => void;
  onOpenManagementTeam?: () => void;
  onOpenHelpline?: () => void;
  onLogout?: () => void;
  isActive?: boolean;
  onSecretAdminClick?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  coins,
  soundEnabled,
  onToggleSound,
  onOpenHamburger,
  userName = 'SOURAV',
  studentId = 'STU-00003',
  phone = '7439527089',
  isBanned = false,
  onOpenReferTeam = () => {},
  onOpenProfile = () => {},
  onOpenPassbook = () => {},
  onOpenWithdraw = () => {},
  onOpenManagementTeam,
  onOpenHelpline,
  onLogout = () => {},
  isActive = true,
  onSecretAdminClick,
}) => {
  // 3-dot profile menu state
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Secret 5-click logo counter
  const logoTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [logoClicks, setLogoClicks] = useState(0);

  const handleLogoClick = () => {
    playSound('click');
    setLogoClicks((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        if (logoTimerRef.current) clearTimeout(logoTimerRef.current);
        playSound('win');
        if (onSecretAdminClick) onSecretAdminClick();
        return 0;
      }
      return next;
    });

    if (logoTimerRef.current) clearTimeout(logoTimerRef.current);
    logoTimerRef.current = setTimeout(() => {
      setLogoClicks(0);
    }, 2500);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-4 py-2.5 select-none">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2.5">
        
        {/* Left Side: User Info + Avatar */}
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-pink-500 text-slate-950 font-black text-xl flex items-center justify-center shadow-lg">
            {userName ? userName.charAt(0).toUpperCase() : 'P'}
          </div>
          {/* User Details (3 lines) */}
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white leading-tight uppercase">{userName}</span>
            <span className="text-[10px] text-amber-300 font-mono font-black leading-tight tracking-wider">
              ID: {studentId && studentId !== 'N/A' ? (studentId.startsWith('STU-') ? studentId : `STU-${String(studentId).padStart(5, '0')}`) : 'STU-00001'}
            </span>
            <span className="text-[10px] text-slate-400 font-medium leading-tight">Ph: {phone || 'N/A'}</span>
          </div>
        </div>

        {/* Brand Logo & Hamburger Menu */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              playSound('click');
              onOpenHamburger();
            }}
            aria-label="Open Navigation Menu"
            title="Open Menu (Profile, Passbook, Withdraw)"
            className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-400/60 text-slate-300 hover:text-amber-400 flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-sm"
          >
            <Menu className="w-5 h-5 stroke-[2.5]" />
          </button>

          <div 
            onClick={handleLogoClick}
            className="flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
            title="FUN CLUB"
          >
            <LogoDisplay size="w-7 h-7" textSize="text-xs" />
            <span className="font-extrabold text-sm sm:text-base text-white tracking-wider font-display hidden min-[420px]:inline">
              FUN CLUB
            </span>
          </div>
        </div>

        {/* Center/Right: Coins Pill + Sound Toggle + 3-Dot Profile Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Coin Balance Pill (Hidden if account is inactive) - NO + BUTTON */}
          {isActive ? (
            <div className="flex items-center bg-slate-900/90 border border-amber-500/40 rounded-full px-3 py-1.5 shadow-md shadow-amber-500/10 transition-all hover:border-amber-400">
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center text-slate-950 shadow-inner mr-1.5">
                <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
              </div>
              <span className="font-extrabold text-amber-300 text-xs sm:text-sm tracking-wide font-mono">
                {coins.toLocaleString()}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-black uppercase tracking-wider">
              <span>⏳ PENDING</span>
            </div>
          )}

          {/* Sound Toggle */}
          <button
            onClick={() => {
              playSound('click');
              onToggleSound();
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
            title={soundEnabled ? "Mute Arcade SFX" : "Unmute Arcade SFX"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          </button>

          {/* 3-DOT PROFILE MENU */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => {
                playSound('click');
                setIsProfileMenuOpen(!isProfileMenuOpen);
              }}
              aria-label="Open 3-Dot Profile Menu"
              title="Profile & Team Menu"
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-900 border transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                isProfileMenuOpen
                  ? 'border-amber-400 text-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                  : 'border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <MoreVertical className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* 3-Dot Dropdown Menu */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl py-2 z-50 animate-in zoom-in-95 duration-150">
                {/* User info banner in menu */}
                <div className="px-3.5 py-2 border-b border-slate-800/80 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-xs truncate uppercase">{userName}</span>
                    <span className={`px-1.5 py-0.2 rounded font-black font-mono text-[9px] border ${
                      isActive 
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' 
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    }`}>
                      {isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Student Portal</span>
                </div>

                {/* OPTION: My Refer Team */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsProfileMenuOpen(false);
                    onOpenReferTeam();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-amber-300 hover:bg-amber-400/10 flex items-center justify-between transition cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-extrabold text-amber-300">My Refer Team</span>
                  </div>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-400 text-slate-950">
                    Team
                  </span>
                </button>

                {/* Option: My Profile */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsProfileMenuOpen(false);
                    onOpenProfile();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 flex items-center gap-2.5 transition cursor-pointer"
                >
                  <User className="w-4 h-4 text-cyan-400" />
                  <span>My Profile</span>
                </button>

                {/* Option: Passbook */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsProfileMenuOpen(false);
                    onOpenPassbook();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 flex items-center gap-2.5 transition cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-blue-400" />
                  <span>Passbook</span>
                </button>

                {/* Option: Withdraw */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsProfileMenuOpen(false);
                    onOpenWithdraw();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 flex items-center gap-2.5 transition cursor-pointer"
                >
                  <ArrowDownRight className="w-4 h-4 text-purple-400" />
                  <span>Withdraw Points</span>
                </button>

                {onOpenManagementTeam && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setIsProfileMenuOpen(false);
                      onOpenManagementTeam();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 flex items-center gap-2.5 transition cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Management Team</span>
                  </button>
                )}

                {onOpenHelpline && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setIsProfileMenuOpen(false);
                      onOpenHelpline();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 flex items-center gap-2.5 transition cursor-pointer"
                  >
                    <Headphones className="w-4 h-4 text-emerald-400" />
                    <span>Helpline</span>
                  </button>
                )}

                <div className="border-t border-slate-800/80 my-1" />

                {/* Option: Logout */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsProfileMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full px-3.5 py-2 text-left text-xs font-bold text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isBanned && (
        <div className="max-w-6xl mx-auto mt-2 p-2 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
          <span>⚠️ Your account has been restricted by Admin. Mini-games are in spectator mode.</span>
        </div>
      )}
    </header>
  );
};
