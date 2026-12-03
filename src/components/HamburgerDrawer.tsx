import React from 'react';
import { 
  X, 
  User, 
  BookOpen, 
  ArrowDownRight, 
  LogOut, 
  Coins, 
  ChevronRight,
  DollarSign,
  Users,
  Headphones
} from 'lucide-react';
import { ArcadeUser, normalizeSingleFullPhone } from '../lib/firebase';
import { playSound } from '../lib/sound';

interface HamburgerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: ArcadeUser;
  onOpenProfile: () => void;
  onOpenPassbook: () => void;
  onOpenWithdraw: () => void;
  onOpenManagementTeam?: () => void;
  onOpenHelpline?: () => void;
  onLogout: () => void;
}

export const HamburgerDrawer: React.FC<HamburgerDrawerProps> = ({
  isOpen,
  onClose,
  user,
  onOpenProfile,
  onOpenPassbook,
  onOpenWithdraw,
  onOpenManagementTeam,
  onOpenHelpline,
  onLogout,
}) => {
  if (!isOpen) return null;

  const menuItems: {
    title: string;
    subtitle: string;
    icon: any;
    color: string;
    action: () => void;
    badge?: string;
  }[] = [
    {
      title: 'My Profile',
      subtitle: 'View user phone & account stats',
      icon: User,
      color: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
      action: onOpenProfile,
    },
    {
      title: 'Passbook',
      subtitle: 'All credit & debit coin transactions',
      icon: BookOpen,
      color: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      action: onOpenPassbook,
    },
    {
      title: 'Withdraw',
      subtitle: 'Cashout coins to your mobile wallet',
      icon: ArrowDownRight,
      color: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      action: onOpenWithdraw,
    },
    ...(onOpenManagementTeam
      ? [
          {
            title: 'Management Team',
            subtitle: 'Your Sathi Captain & WhatsApp contact',
            icon: Users,
            color: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
            action: onOpenManagementTeam,
          },
        ]
      : []),
    ...(onOpenHelpline
      ? [
          {
            title: 'Helpline',
            subtitle: 'Manager & CEO WhatsApp / SMS help',
            icon: Headphones,
            color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
            action: onOpenHelpline,
          },
        ]
      : []),
  ];


  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      {/* Slide-out Drawer Panel */}
      <div className="relative w-full max-w-xs sm:max-w-sm bg-slate-950 border-r border-slate-800 text-slate-100 flex flex-col h-full shadow-2xl z-10 animate-in slide-in-from-left duration-200">
        
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-800/80 bg-slate-900/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-sm">$</span>
              </div>
              <span className="font-extrabold text-lg text-white font-display tracking-wider">
                FUN CLUB
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* User mini profile card */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-400 to-pink-500 text-slate-950 font-black text-lg flex items-center justify-center shadow-md">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-white text-sm truncate">{user.name}</h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {normalizeSingleFullPhone(user.phone, user.countryCode) || 'N/A'}
              </p>
            </div>
          </div>

          {/* Coins bar */}
          <div className="mt-3 flex items-center justify-between px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
            <span className="text-xs font-semibold">Total Coin:</span>
            <div className="flex items-center gap-1 font-mono font-black text-sm">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>{(user.coins || 0).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Navigation Items (Student Only) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
            Arcade Wallet & Account
          </div>

          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                onClick={() => {
                  playSound('click');
                  item.action();
                  onClose();
                }}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${item.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                        {item.title}
                      </span>
                      {item.badge && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-amber-400 text-slate-950">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 block line-clamp-1">
                      {item.subtitle}
                    </span>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-200 group-hover:translate-x-0.5 transition" />
              </button>
            );
          })}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-900/30">
          <button
            onClick={() => {
              playSound('click');
              onLogout();
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-400" />
            <span>Logout Account</span>
          </button>
        </div>

      </div>
    </div>
  );
};
