import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  ArcadeUser,
  activateStudentDirectFirestore,
  isStudentInactive,
  subscribeToUsers,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface PendingStudentsActivationModalProps {
  isOpen: boolean;
  onClose: () => void;
  actorLabel?: string;
  usersList?: ArcadeUser[];
}

export const PendingStudentsActivationModal: React.FC<PendingStudentsActivationModalProps> = ({
  isOpen,
  onClose,
  actorLabel = 'Sub-Admin',
  usersList,
}) => {
  const [liveUsers, setLiveUsers] = useState<ArcadeUser[]>(usersList || []);
  const [searchQuery, setSearchQuery] = useState('');
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (usersList) {
      setLiveUsers(usersList);
    }
  }, [usersList]);

  useEffect(() => {
    if (!isOpen || usersList) return;
    const unsub = subscribeToUsers((list) => {
      setLiveUsers(list);
    });
    return () => unsub();
  }, [isOpen, usersList]);

  const inactiveStudents = useMemo(() => {
    const base = liveUsers.filter(isStudentInactive);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((u) => {
      const name = String(u.name || '').toLowerCase();
      const phone = String(u.phone || '').toLowerCase();
      const sid = String(u.studentId || u.stuId || u.uid || '').toLowerCase();
      const ref = String(u.referrerId || u.referrerName || '').toLowerCase();
      return name.includes(q) || phone.includes(q) || sid.includes(q) || ref.includes(q);
    });
  }, [liveUsers, searchQuery]);

  if (!isOpen) return null;

  const handleActivate = async (student: ArcadeUser) => {
    const targetKey = student.uid || student.id || student.studentId;
    if (!targetKey) return;
    playSound('click');
    setActivatingId(targetKey);
    setFeedback(null);
    try {
      await activateStudentDirectFirestore(targetKey, actorLabel);
      setLiveUsers((prev) =>
        prev.map((item) =>
          item.uid === student.uid || (student.studentId && item.studentId === student.studentId)
            ? { ...item, status: 'ACTIVE', isActive: true, isApproved: true }
            : item
        )
      );
      playSound('win');
      setFeedback({
        type: 'success',
        text: `${student.name} (${student.phone || student.studentId}) এখন ACTIVE! স্টুডেন্ট এখন লগইন করতে পারবে।`,
      });
    } catch (err: any) {
      playSound('lose');
      setFeedback({
        type: 'error',
        text: err?.message || 'Student activate করা যায়নি। আবার চেষ্টা করুন।',
      });
    } finally {
      setActivatingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !activatingId) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#111827] border border-emerald-500/35 rounded-2xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-transparent border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <span>Pending / Inactive Students</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {inactiveStudents.length}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Activate pending accounts so students can log in with Phone + Password
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Feedback */}
        <div className="p-4 border-b border-white/10 space-y-3 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, ID or reference..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {inactiveStudents.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Clock className="w-8 h-8 mx-auto text-slate-500" />
              <p className="text-sm font-bold text-slate-300">No Inactive / Pending Students</p>
              <p className="text-xs text-slate-500">
                New signups awaiting approval will appear here.
              </p>
            </div>
          ) : (
            inactiveStudents.map((student) => {
              const key = student.uid || student.id || student.studentId;
              const isBusy = activatingId === key;
              const refInfo =
                student.signupReferrerId ||
                student.referrerId ||
                student.referredBy ||
                'DIRECT';
              return (
                <div
                  key={key}
                  className="p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white">{student.name}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-mono font-bold">
                        {student.studentId || student.stuId}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 text-[10px] font-black uppercase">
                        INACTIVE
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-mono">
                      <span className="flex items-center gap-1 text-slate-200">
                        <Phone className="w-3.5 h-3.5 text-emerald-400" />
                        {student.phone || 'N/A'}
                      </span>
                      <span>
                        Ref: <strong className="text-amber-200">{refInfo}</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleActivate(student)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 shrink-0"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{isBusy ? 'Activating...' : 'ACTIVATE'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
