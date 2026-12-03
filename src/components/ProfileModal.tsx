import React from 'react';
import { X, User, Phone, Calendar, ShieldCheck, LogOut } from 'lucide-react';
import { ArcadeUser, safeFormatDate, normalizeSingleFullPhone } from '../lib/firebase';
import { playSound } from '../lib/sound';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: ArcadeUser;
  onLogout: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onLogout,
}) => {
  if (!isOpen) return null;

  const firstName = user.name ? user.name.split(' ')[0] : 'Student';
  const studentId = user.studentId 
    ? (user.studentId.startsWith('STU-') ? user.studentId : `STU-${String(user.studentId).padStart(5, '0')}`) 
    : 'STU-00001';
  const phoneNumber = normalizeSingleFullPhone(user.phone, user.countryCode) || 'N/A';
  const joinDate = safeFormatDate(user.createdAt, 'Today');
  const isActive = user.isActive !== false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-slate-100 overflow-hidden">
        {/* Glow */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white font-display">
                Student Profile
              </h2>
              <p className="text-xs text-slate-400">Account Details & Status</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Card showing ONLY: First Name, Student ID, Phone Number, Join Date, Role/Status */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4 mb-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold">First Name</span>
            <span className="text-sm font-black text-white">{firstName}</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold">Student ID</span>
            <span className="text-sm font-mono font-black text-amber-400">{studentId}</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold">Phone Number</span>
            <span className="text-sm font-mono font-bold text-slate-200">{phoneNumber}</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <span className="text-xs text-slate-400 font-semibold">Join Date</span>
            <span className="text-sm font-medium text-slate-300">{joinDate}</span>
          </div>

          <div className="flex items-center justify-between pb-2">
            <span className="text-xs text-slate-400 font-semibold">Role / Status</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                Student
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                isActive 
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}>
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>

        {/* Logout Action */}
        <button
          onClick={() => {
            playSound('click');
            onLogout();
          }}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 hover:text-rose-300 hover:border-rose-500/40 border border-slate-700 text-slate-300 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Switch Phone / Logout</span>
        </button>
      </div>
    </div>
  );
};
