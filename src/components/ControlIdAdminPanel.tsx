import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, LogOut, Package, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, isSubAdminSuspended } from '../lib/firebase';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import { CreateStudentIdModal } from './CreateStudentIdModal';
import { PendingStudentsActivationModal } from './PendingStudentsActivationModal';

interface SubAdminInfo {
  name?: string;
  id?: string;
  studentId?: string;
  autoId?: string;
  captainId?: string;
  captain_id?: string;
  role?: string;
}

interface ControlIdAdminPanelProps {
  subAdmin?: SubAdminInfo | null;
  onOpenOuterStore: () => void;
  onOpenInnerStore: () => void;
  onLogout: () => void;
}

export const ControlIdAdminPanel: React.FC<ControlIdAdminPanelProps> = ({
  subAdmin,
  onOpenOuterStore,
  onOpenInnerStore,
  onLogout,
}) => {
  const initialUserInfo = useMemo(() => {
    let stored: SubAdminInfo | null = null;
    try {
      const raw = localStorage.getItem('subadmin_user');
      if (raw) stored = JSON.parse(raw);
    } catch (e) {}

    const source = subAdmin || stored || {};
    const displayName = (source.name || 'Boss').trim();
    const displayId = (
      source.studentId ||
      source.id ||
      source.autoId ||
      source.captainId ||
      source.captain_id ||
      'GFC001'
    ).toString().trim();

    return { displayName, displayId };
  }, [subAdmin]);

  const [liveName, setLiveName] = useState<string>(initialUserInfo.displayName);
  const [showCreateStudentModal, setShowCreateStudentModal] = useState<boolean>(false);
  const [showPendingActivationModal, setShowPendingActivationModal] = useState<boolean>(false);

  usePhoneBackLayer(
    'control-create-student',
    showCreateStudentModal,
    () => setShowCreateStudentModal(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'control-pending-activation',
    showPendingActivationModal,
    () => setShowPendingActivationModal(false),
    BACK_PRIORITY.MODAL
  );

  useEffect(() => {
    setLiveName(initialUserInfo.displayName);
  }, [initialUserInfo.displayName]);

  useEffect(() => {
    if (!initialUserInfo.displayId) return;
    const unsub = onSnapshot(
      doc(db, 'sub_admins', initialUserInfo.displayId),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data() as Record<string, any>;
        if (isSubAdminSuspended(d)) {
          onLogout();
          return;
        }
        if (d.name) {
          setLiveName(String(d.name).trim());
        }
      },
      () => {}
    );
    return () => unsub();
  }, [initialUserInfo.displayId, onLogout]);

  const userInfo = {
    displayName: liveName || initialUserInfo.displayName,
    displayId: initialUserInfo.displayId,
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#080d1a] text-white overflow-y-auto">
      {/* TOP HEADER - Full width, dark blue, always on top */}
      <header className="sticky top-0 z-40 w-full bg-[#0b1b42] border-b border-blue-800/60 shadow-lg px-4 sm:px-8 py-4">
        <div className="w-full flex flex-wrap items-center justify-between gap-4">
          {/* Left side */}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl">⭐</span>
              <h1 className="text-lg sm:text-2xl font-black tracking-wide font-display text-white">
                GLOBAL FASHION
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-blue-200/90 font-semibold mt-0.5">
              Welcome Boss
            </p>
          </div>

          {/* Right side */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="text-right leading-snug bg-blue-950/70 border border-blue-800/70 rounded-xl px-3.5 py-2">
              <div className="text-xs sm:text-sm font-bold text-white">
                Name: <span className="text-amber-300">{userInfo.displayName}</span>
              </div>
              <div className="text-xs font-mono font-bold text-blue-200">
                ID: <span className="text-white">{userInfo.displayId}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                onLogout();
              }}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md transition cursor-pointer active:scale-95"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT - Full width, scrollable */}
      <main className="w-full px-4 sm:px-8 py-5 sm:py-6 flex flex-col gap-5">
        {/* MIDDLE - Dashboard Stats - Full width, 2 boxes */}
        <section className="w-full grid grid-cols-2 gap-3 sm:gap-4">
          <div className="w-full bg-[#111936] border border-blue-900/60 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-lg">
            <div>
              <span className="text-slate-300 text-xs sm:text-sm font-semibold uppercase tracking-wider block">
                Total Products
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-1 text-white font-display">
                248
              </h2>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
              <Package className="w-5 h-5" />
            </div>
          </div>

          <div className="w-full bg-[#111936] border border-blue-900/60 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-lg">
            <div>
              <span className="text-slate-300 text-xs sm:text-sm font-semibold uppercase tracking-wider block">
                Active Members
              </span>
              <h2 className="text-2xl sm:text-3xl font-black mt-1 text-white font-display">
                56
              </h2>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* BOTTOM - 2 SMALL COMPACT BUTTONS SIDE BY SIDE IN 1 ROW (50% - 50%, max 80-90px height) */}
        <section className="w-full grid grid-cols-2 gap-3 sm:gap-4">
          {/* 1. Bairer Store Control - Outer Store */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenOuterStore();
            }}
            className="w-full h-[80px] sm:h-[86px] max-h-[90px] bg-[#f5ead9] text-[#111] rounded-2xl px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:brightness-95 transition shadow-md active:scale-[0.98] group text-left"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#c4a98a] flex items-center justify-center text-lg sm:text-xl shrink-0">
                🛍️
              </div>
              <span className="text-xs sm:text-sm font-bold leading-tight line-clamp-2">
                1. Bairer Store Control - Outer Store
              </span>
            </div>
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#111] shrink-0 group-hover:translate-x-0.5 transition" />
          </button>

          {/* 2. Bhitorer Store Control - Premium Member Store */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onOpenInnerStore();
            }}
            className="w-full h-[80px] sm:h-[86px] max-h-[90px] bg-[#d92a6a] text-white rounded-2xl px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:brightness-105 transition shadow-md active:scale-[0.98] group text-left"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#8e1a52] flex items-center justify-center text-lg sm:text-xl shrink-0">
                👑
              </div>
              <span className="text-xs sm:text-sm font-bold leading-tight line-clamp-2">
                2. Bhitorer Store Control - Premium Member Store
              </span>
            </div>
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0 group-hover:translate-x-0.5 transition" />
          </button>
        </section>

        {/* Sub-Admin Dashboard: Create Student ID & Activate Pending */}
        <section className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowCreateStudentModal(true);
            }}
            className="w-full h-[64px] bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition shadow-md active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-black">Create Student ID</div>
                <div className="text-[11px] text-emerald-100">Create a new Student account inside Dashboard</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowPendingActivationModal(true);
            }}
            className="w-full h-[64px] bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition shadow-md active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-black/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-black">Activate Pending Students</div>
                <div className="text-[11px] text-slate-900 font-semibold">Approve INACTIVE signups to ACTIVE</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-950 shrink-0" />
          </button>
        </section>
      </main>

      <CreateStudentIdModal
        isOpen={showCreateStudentModal}
        onClose={() => setShowCreateStudentModal(false)}
        defaultReferrerId={userInfo.displayId}
        createdByLabel={`Sub-Admin (${userInfo.displayId})`}
      />

      <PendingStudentsActivationModal
        isOpen={showPendingActivationModal}
        onClose={() => setShowPendingActivationModal(false)}
        actorLabel={`Sub-Admin (${userInfo.displayId})`}
      />
    </div>
  );
};

