import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Calendar,
  Check,
  ClipboardPaste,
  Clock,
  ExternalLink,
  Home,
  Link2,
  LogOut,
  Phone,
  Power,
  Radio,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import teacherPortrait from '../assets/images/fun_club_teacher_avatar_1795258125279.jpg';
import {
  db,
  endLiveClassFirestore,
  isSubAdminSuspended,
  LiveClassRecord,
  normalizeMeetUrl,
  startLiveClassFirestore,
  subscribeToAllLiveClasses,
  TEACHER_CLASSES,
  TeacherClassId,
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import { CreateStudentIdModal } from './CreateStudentIdModal';
import { PendingStudentsActivationModal } from './PendingStudentsActivationModal';

interface TeacherInfo {
  name?: string;
  id?: string;
  studentId?: string;
  autoId?: string;
  role?: string;
  phone?: string;
  phoneNumber?: string;
  createdAt?: unknown;
  created_at?: unknown;
  joinedAt?: unknown;
}

interface TeacherDashboardProps {
  teacher?: TeacherInfo | null;
  onLogout: () => void;
}

type TeacherNavTab = 'home' | 'classes' | 'profile';

const MEET_PREFIX = 'https://meet.google.com/';

function extractMeetCode(raw: string): string {
  let cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  while (/^(?:https?:\/\/)?(?:www\.)?meet\.google\.com\/+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^(?:https?:\/\/)?(?:www\.)?meet\.google\.com\/+/i, '');
  }
  return cleaned.replace(/^\/+/, '').trim();
}

function formatJoinedDate(rawValue: unknown): string {
  if (!rawValue) return 'Verified Member';
  try {
    let dateObj: Date | null = null;
    if (
      typeof rawValue === 'object' &&
      rawValue !== null &&
      'toDate' in rawValue &&
      typeof (rawValue as { toDate: () => Date }).toDate === 'function'
    ) {
      dateObj = (rawValue as { toDate: () => Date }).toDate();
    } else if (
      typeof rawValue === 'object' &&
      rawValue !== null &&
      'seconds' in rawValue &&
      typeof (rawValue as { seconds: number }).seconds === 'number'
    ) {
      dateObj = new Date((rawValue as { seconds: number }).seconds * 1000);
    } else {
      const parsed = new Date(String(rawValue));
      if (!Number.isNaN(parsed.getTime())) {
        dateObj = parsed;
      }
    }
    if (!dateObj || Number.isNaN(dateObj.getTime())) return 'Verified Member';
    return dateObj.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Verified Member';
  }
}

function formatStartedTime(iso?: string): string {
  if (!iso) return 'Just now';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Just now';
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return 'Just now';
  }
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ teacher, onLogout }) => {
  const [activeTab, setActiveTab] = useState<TeacherNavTab>('home');
  const [avatarError, setAvatarError] = useState(false);

  usePhoneBackLayer(
    'teacher-tab',
    activeTab !== 'home',
    () => setActiveTab('home'),
    BACK_PRIORITY.SUB_TAB
  );

  const seedTeacherMeta = useMemo(() => {
    let stored: TeacherInfo | null = null;
    try {
      const raw = localStorage.getItem('subadmin_user');
      if (raw) stored = JSON.parse(raw);
    } catch {}
    const source = teacher || stored || {};
    return {
      name: String(source.name || 'Fun Club').trim() || 'Fun Club',
      id: String(source.studentId || source.id || source.autoId || 'TCH001').trim() || 'TCH001',
      role: String(source.role || 'Teacher').trim() || 'Teacher',
      phone: String(source.phone || source.phoneNumber || '7584843024').trim() || '7584843024',
      createdAt: source.createdAt || source.joinedAt || source.created_at || '',
    };
  }, [teacher]);

  const [liveProfileOverride, setLiveProfileOverride] = useState<{ name?: string; phone?: string; role?: string }>({});
  const initialTeacherMeta = useMemo(
    () => ({
      ...seedTeacherMeta,
      name: liveProfileOverride.name || seedTeacherMeta.name,
      phone: liveProfileOverride.phone || seedTeacherMeta.phone,
      role: liveProfileOverride.role || seedTeacherMeta.role,
    }),
    [seedTeacherMeta, liveProfileOverride]
  );

  const [teacherCreatedAt, setTeacherCreatedAt] = useState<unknown>(seedTeacherMeta.createdAt);
  const [selectedClassId, setSelectedClassId] = useState<TeacherClassId>(TEACHER_CLASSES[0].id);
  const [meetLinkInput, setMeetLinkInput] = useState('');
  const [pasteSuccess, setPasteSuccess] = useState(false);
  const [liveClassesMap, setLiveClassesMap] = useState<Record<string, LiveClassRecord>>({});
  const [isStarting, setIsStarting] = useState(false);
  const [endingClassId, setEndingClassId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showCreateStudentModal, setShowCreateStudentModal] = useState(false);
  const [showPendingActivationModal, setShowPendingActivationModal] = useState(false);

  usePhoneBackLayer(
    'teacher-create-student',
    showCreateStudentModal,
    () => setShowCreateStudentModal(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'teacher-pending-activation',
    showPendingActivationModal,
    () => setShowPendingActivationModal(false),
    BACK_PRIORITY.MODAL
  );

  // Real-time subscription to sub_admins for live name/phone/createdAt updates & suspension auto-logout
  useEffect(() => {
    if (seedTeacherMeta.createdAt) {
      setTeacherCreatedAt(seedTeacherMeta.createdAt);
    }
    const unsub = onSnapshot(
      doc(db, 'sub_admins', seedTeacherMeta.id),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as Record<string, any>;
        if (isSubAdminSuspended(data)) {
          onLogout();
          return;
        }
        const remoteDate = data.createdAt || data.joinedAt || data.created_at;
        if (remoteDate) {
          setTeacherCreatedAt(remoteDate);
        }
        setLiveProfileOverride({
          name: data.name ? String(data.name).trim() : undefined,
          phone: (data.loginPhone || data.phone || data.phoneNumber)
            ? String(data.loginPhone || data.phone || data.phoneNumber).trim()
            : undefined,
          role: data.role ? String(data.role).trim() : undefined,
        });
        try {
          const raw = localStorage.getItem('subadmin_user');
          if (raw) {
            const parsed = JSON.parse(raw);
            localStorage.setItem(
              'subadmin_user',
              JSON.stringify({
                ...parsed,
                ...data,
                name: data.name || parsed.name,
                phone: data.loginPhone || data.phone || parsed.phone,
              })
            );
          }
        } catch {}
      },
      () => {}
    );
    return () => unsub();
  }, [seedTeacherMeta.id, seedTeacherMeta.createdAt, onLogout]);

  // Real-time subscription to all liveClasses documents
  useEffect(() => {
    const unsub = subscribeToAllLiveClasses((map) => {
      setLiveClassesMap(map);
    });
    return () => unsub();
  }, []);

  const selectedClassMeta = useMemo(
    () => TEACHER_CLASSES.find((c) => c.id === selectedClassId) || TEACHER_CLASSES[0],
    [selectedClassId]
  );

  const selectedClassLive = liveClassesMap[selectedClassId];

  const activeLiveClasses = useMemo(() => {
    return TEACHER_CLASSES.map((cls) => ({
      meta: cls,
      record: liveClassesMap[cls.id],
    })).filter((entry) => Boolean(entry.record?.isLive && entry.record?.meetLink));
  }, [liveClassesMap]);

  const handlePasteLink = async () => {
    playSound('click');
    setFeedback(null);
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        setFeedback({
          type: 'error',
          text: 'Clipboard access unavailable in this browser. Paste manually in the box.',
        });
        return;
      }
      const clipText = await navigator.clipboard.readText();
      const cleanedCode = extractMeetCode(clipText);
      if (!cleanedCode) {
        setFeedback({
          type: 'error',
          text: 'Please paste Meet link',
        });
        return;
      }
      setMeetLinkInput(cleanedCode);
      setPasteSuccess(true);
      setTimeout(() => setPasteSuccess(false), 1800);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Clipboard permission denied. Please paste the link manually.',
      });
    }
  };

  const handleStartLiveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const codePart = extractMeetCode(meetLinkInput);
    if (!codePart) {
      playSound('lose');
      setFeedback({
        type: 'error',
        text: 'Please paste Meet link',
      });
      return;
    }

    const fullMeetLink = `${MEET_PREFIX}${codePart}`;

    setIsStarting(true);
    setFeedback(null);
    try {
      await startLiveClassFirestore({
        classId: selectedClassId,
        className: selectedClassMeta.name,
        meetLink: fullMeetLink,
        teacherId: initialTeacherMeta.id,
        startedByTeacherId: initialTeacherMeta.id,
        teacherName: initialTeacherMeta.name,
      });
      setMeetLinkInput('');
      playSound('win');
      setFeedback({
        type: 'success',
        text: `${selectedClassMeta.name} is now LIVE! Only ${selectedClassMeta.name} students can join this Meet link.`,
      });
    } catch (err) {
      playSound('lose');
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to go live. Please try again.',
      });
    } finally {
      setIsStarting(false);
    }
  };

  const isOwnedLiveClass = (record?: LiveClassRecord): boolean => {
    const ownerId = String(record?.startedByTeacherId || record?.teacherId || '')
      .trim()
      .toUpperCase();
    const currentId = String(initialTeacherMeta.id || '').trim().toUpperCase();
    return Boolean(ownerId && currentId && ownerId === currentId);
  };

  const handleEndLiveClass = async (classId: string, className: string) => {
    const currentRecord = liveClassesMap[classId];
    if (currentRecord && !isOwnedLiveClass(currentRecord)) {
      return;
    }
    playSound('click');
    setEndingClassId(classId);
    setFeedback(null);
    try {
      await endLiveClassFirestore(classId);
      setFeedback({
        type: 'success',
        text: `${className} live session ended. Join button has been turned off for students.`,
      });
    } catch (err) {
      playSound('lose');
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to end live class.',
      });
    } finally {
      setEndingClassId(null);
    }
  };

  const joinedDateFormatted = useMemo(
    () => formatJoinedDate(teacherCreatedAt),
    [teacherCreatedAt]
  );

  return (
    <div className="min-h-screen w-full bg-[#060B18] text-white flex flex-col font-sans selection:bg-[#D4AF37] selection:text-[#070B18]">
      {/* Ambient Gold/Navy Aura */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#D4AF37]/10 blur-[120px]" />
        <div className="absolute top-1/3 -left-24 w-80 h-80 rounded-full bg-[#1E3A8A]/20 blur-[120px]" />
      </div>

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-[#080F21]/92 backdrop-blur-md border-b border-[#D4AF37]/30 px-4 sm:px-6 py-3.5 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#9A7418] text-[#070B18] flex items-center justify-center font-black shadow-[0_0_18px_rgba(212,175,55,0.35)] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-black uppercase tracking-[0.22em] text-[#D4AF37] block leading-tight">
                FUN CLUB
              </span>
              <span className="text-[11px] font-semibold text-[#F4DA84]/90 block leading-tight">
                Earning Community
              </span>
              <h1
                className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate mt-0.5"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Teacher Dashboard
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeLiveClasses.length > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                {activeLiveClasses.length} Live
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShowPendingActivationModal(true);
              }}
              className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Activate Pending</span>
              <span className="sm:hidden">Activate</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShowCreateStudentModal(true);
              }}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Create Student ID</span>
              <span className="sm:hidden">+ ID</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                onLogout();
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5">
        {/* TOP PROFILE CARD (Visible on Home and Profile tabs) */}
        {(activeTab === 'home' || activeTab === 'profile') && (
          <section className="rounded-3xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#0F1830] via-[#0B1225] to-[#080D1B] p-5 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.5)] relative overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-[#D4AF37]/10 blur-2xl pointer-events-none"
            />
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
              {/* Circular Teacher Photo */}
              <div className="relative w-20 h-20 rounded-full p-0.5 bg-gradient-to-br from-[#F7DF8E] via-[#D4AF37] to-[#8C6812] shadow-[0_0_24px_rgba(212,175,55,0.35)] shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0A1022] flex items-center justify-center">
                  {!avatarError ? (
                    <img
                      src={teacherPortrait}
                      alt={initialTeacherMeta.name}
                      onError={() => setAvatarError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xl font-extrabold text-[#D4AF37]">
                      {initialTeacherMeta.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <span
                  title="Verified Teacher"
                  className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#080F21] border border-[#D4AF37] flex items-center justify-center text-[#F4DA84]"
                >
                  <BadgeCheck className="w-4 h-4 fill-[#D4AF37] text-[#080F21]" />
                </span>
              </div>

              {/* Teacher Details */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {initialTeacherMeta.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/55 text-[#F4DA84] text-[11px] font-extrabold tracking-wide">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{initialTeacherMeta.role} • Verified</span>
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#070B18]/85 border border-white/10 px-3 py-2 flex items-center gap-2">
                    <span className="text-[#D4AF37] font-bold">ID:</span>
                    <span className="font-mono font-extrabold text-[#F4DA84] tracking-wider">
                      {initialTeacherMeta.id}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#070B18]/85 border border-white/10 px-3 py-2 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span className="font-mono font-semibold text-slate-200 truncate">
                      {initialTeacherMeta.phone}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#070B18]/85 border border-white/10 px-3 py-2 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span className="text-slate-300 truncate">
                      Joined: <strong className="text-white">{joinedDateFormatted}</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 1: HOME */}
        {activeTab === 'home' && (
          <div className="space-y-5">
            {/* SECTION 1 & SECTION 2: SELECT CLASS + ENTER MEET LINK */}
            <form
              onSubmit={handleStartLiveClass}
              className="rounded-3xl border border-[#D4AF37]/40 bg-[#0C1326]/95 p-5 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.45)] space-y-5"
            >
              {/* SECTION 1: SELECT YOUR CLASS */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <label
                    htmlFor="teacher-class-select"
                    className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#D4AF37] flex items-center gap-2"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Select Your Class</span>
                  </label>
                  {selectedClassLive?.isLive && selectedClassLive?.meetLink ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[11px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Currently Live
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">
                      9 Earning Community Classes
                    </span>
                  )}
                </div>

                <select
                  id="teacher-class-select"
                  value={selectedClassId}
                  onChange={(e) => {
                    playSound('click');
                    setSelectedClassId(e.target.value as TeacherClassId);
                    setFeedback(null);
                  }}
                  className="w-full px-4 py-3.5 rounded-2xl bg-[#070B18] border border-[#D4AF37]/45 text-white font-bold text-sm sm:text-base focus:outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25 cursor-pointer"
                >
                  {TEACHER_CLASSES.map((cls, index) => (
                    <option key={cls.id} value={cls.id} className="bg-[#0B1225] text-white">
                      {index + 1}. {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* SECTION 2: ENTER MEET LINK */}
              <div>
                <label
                  htmlFor="teacher-meet-link-input"
                  className="block text-xs font-extrabold uppercase tracking-[0.18em] text-[#D4AF37] mb-2.5"
                >
                  Enter Meet Link
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1 flex items-center rounded-2xl bg-[#070B18] border border-[#D4AF37]/40 focus-within:border-[#D4AF37] focus-within:ring-2 focus-within:ring-[#D4AF37]/25 overflow-hidden">
                    <div className="flex items-center gap-2 pl-3.5 pr-2.5 py-3.5 bg-[#0C1429] border-r border-[#D4AF37]/25 text-[#F4DA84] select-none shrink-0">
                      <Video className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      <span className="font-mono text-xs sm:text-sm font-bold tracking-tight">
                        https://meet.google.com/
                      </span>
                    </div>
                    <input
                      id="teacher-meet-link-input"
                      type="text"
                      value={meetLinkInput}
                      onChange={(e) => {
                        setMeetLinkInput(extractMeetCode(e.target.value));
                        if (feedback?.type === 'error') setFeedback(null);
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData?.getData('text');
                        if (pasted) {
                          e.preventDefault();
                          setMeetLinkInput(extractMeetCode(pasted));
                          if (feedback?.type === 'error') setFeedback(null);
                        }
                      }}
                      placeholder="Paste Meet Code here - Example: zop-ydvy-xda"
                      className="w-full min-w-0 px-3 py-3.5 bg-transparent text-white placeholder:text-slate-500 text-xs sm:text-sm font-mono focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handlePasteLink}
                    className="px-4 py-3.5 rounded-2xl bg-[#131E3A] hover:bg-[#1B294E] border border-[#D4AF37]/45 text-[#F4DA84] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer shrink-0"
                  >
                    {pasteSuccess ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">Pasted</span>
                      </>
                    ) : (
                      <>
                        <ClipboardPaste className="w-4 h-4" />
                        <span>Paste</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  Full Link:{' '}
                  <span className="font-mono text-[#F4DA84]">
                    {meetLinkInput
                      ? `${MEET_PREFIX}${meetLinkInput}`
                      : 'https://meet.google.com/zop-ydvy-xda'}
                  </span>
                </p>
              </div>

              {feedback && (
                <div
                  className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold border ${
                    feedback.type === 'success'
                      ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-200'
                      : 'bg-rose-950/60 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* BIG GOLD BUTTON */}
              <button
                type="submit"
                disabled={isStarting}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#C89B22] via-[#F2D57E] to-[#D4AF37] text-[#070B18] font-black text-sm sm:text-base tracking-wide flex items-center justify-center gap-2.5 shadow-[0_0_28px_rgba(212,175,55,0.45)] hover:brightness-105 disabled:opacity-60 active:scale-[0.99] transition cursor-pointer"
              >
                <Radio className="w-5 h-5 stroke-[2.4]" />
                <span>
                  {isStarting ? 'Starting Live Class...' : 'Go Live Now - Start Class'}
                </span>
              </button>
            </form>

            {/* SECTION 3: MY LIVE CLASSES */}
            <section className="rounded-3xl border border-[#D4AF37]/35 bg-[#0C1326]/95 p-5 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.4)]">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37]">
                    <Radio className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      className="text-lg font-bold text-white"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      My Live Classes
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Real-time per-class Google Meet sessions
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-xl bg-[#070B18] border border-[#D4AF37]/30 text-xs font-extrabold text-[#F4DA84]">
                  {activeLiveClasses.length} Active
                </span>
              </div>

              {activeLiveClasses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#070B18]/70 px-5 py-8 text-center">
                  <Video className="w-9 h-9 text-slate-500 mx-auto mb-2.5" />
                  <p className="text-sm font-bold text-slate-300">No Live Classes Running</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Select any class above, paste your Google Meet link, and tap Go Live Now.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeLiveClasses.map(({ meta, record }) => {
                    const isMine = isOwnedLiveClass(record);
                    return (
                      <div
                        key={meta.id}
                        className="rounded-2xl border border-[#D4AF37]/45 bg-[#070B18]/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_8px_22px_rgba(0,0,0,0.35)]"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[11px] font-black tracking-wider">
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                              LIVE
                            </span>
                            <h4 className="text-base font-extrabold text-white truncate">
                              {meta.name}
                            </h4>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                              <span>
                                Participants:{' '}
                                <strong className="text-white">
                                  {record?.participantsCount ?? 0}
                                </strong>
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                              <span>
                                Started:{' '}
                                <strong className="text-white">
                                  {formatStartedTime(record?.startedAt)}
                                </strong>
                              </span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-[#F4DA84]/90 truncate">
                            <Link2 className="w-3.5 h-3.5 shrink-0 text-[#D4AF37]" />
                            <a
                              href={normalizeMeetUrl(record?.meetLink || '')}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="truncate hover:underline flex items-center gap-1"
                            >
                              <span className="truncate">{record?.meetLink}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          </div>
                        </div>

                        {isMine ? (
                          <button
                            type="button"
                            disabled={endingClassId === meta.id}
                            onClick={() => handleEndLiveClass(meta.id, meta.name)}
                            className="px-4 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 border border-rose-400/50 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-60 cursor-pointer shrink-0"
                          >
                            <Power className="w-4 h-4" />
                            <span>{endingClassId === meta.id ? 'Ending...' : 'End Live'}</span>
                          </button>
                        ) : (
                          <a
                            href={normalizeMeetUrl(record?.meetLink || '')}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playSound('click')}
                            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500/50 text-slate-100 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View</span>
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: ALL 9 CLASSES */}
        {activeTab === 'classes' && (
          <section className="rounded-3xl border border-[#D4AF37]/35 bg-[#0C1326]/95 p-5 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.4)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  className="text-xl font-bold text-white"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Assigned Classes
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select a class to start a dedicated Google Meet link
                </p>
              </div>
              <span className="px-3 py-1 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F4DA84] text-xs font-bold">
                9 Classes
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TEACHER_CLASSES.map((cls, idx) => {
                const rec = liveClassesMap[cls.id];
                const isLive = Boolean(rec?.isLive && rec?.meetLink);
                const isMine = isOwnedLiveClass(rec);
                return (
                  <div
                    key={cls.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                      isLive
                        ? 'border-emerald-400/60 bg-emerald-950/20'
                        : 'border-white/10 bg-[#070B18]/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#D4AF37]">
                          Class 0{idx + 1}
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                          {cls.name}
                        </h3>
                      </div>
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[10px] font-black">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          LIVE
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 text-[10px] font-bold">
                          OFFLINE
                        </span>
                      )}
                    </div>

                    {isLive ? (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                        <span className="text-[11px] text-slate-300">
                          {rec?.participantsCount ?? 0} joined • {formatStartedTime(rec?.startedAt)}
                        </span>
                        {isMine ? (
                          <button
                            type="button"
                            disabled={endingClassId === cls.id}
                            onClick={() => handleEndLiveClass(cls.id, cls.name)}
                            className="px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                          >
                            {endingClassId === cls.id ? 'Ending...' : 'End Live'}
                          </button>
                        ) : (
                          <a
                            href={normalizeMeetUrl(rec?.meetLink || '')}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playSound('click')}
                            className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500/50 text-slate-100 text-xs font-bold cursor-pointer"
                          >
                            View
                          </a>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedClassId(cls.id);
                          setActiveTab('home');
                          setFeedback(null);
                        }}
                        className="w-full py-2 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/45 text-[#F4DA84] text-xs font-bold transition cursor-pointer"
                      >
                        Go Live for This Class
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: PROFILE DETAILS */}
        {activeTab === 'profile' && (
          <section className="rounded-3xl border border-[#D4AF37]/35 bg-[#0C1326]/95 p-5 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.4)] space-y-4">
            <h3
              className="text-lg font-bold text-white"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Teacher Account Summary
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#070B18]/85 border border-white/10 p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                  Assigned Classes
                </p>
                <p className="text-2xl font-black text-[#F4DA84] mt-1">9</p>
              </div>
              <div className="rounded-2xl bg-[#070B18]/85 border border-white/10 p-4">
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                  Live Now
                </p>
                <p className="text-2xl font-black text-emerald-400 mt-1">
                  {activeLiveClasses.length}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                onLogout();
              }}
              className="w-full py-3.5 rounded-2xl bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Teacher Portal</span>
            </button>
          </section>
        )}
      </main>

      {/* BOTTOM NAVIGATION: Home, Classes, Profile */}
      <nav
        aria-label="Teacher Dashboard Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#080F21]/95 backdrop-blur-md border-t border-[#D4AF37]/30 px-3 py-2"
      >
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'classes', label: 'Classes', icon: BookOpen },
              { id: 'profile', label: 'Profile', icon: User },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveTab(id);
                }}
                className={`py-2 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  isActive
                    ? 'bg-[#D4AF37]/15 text-[#F4DA84] border border-[#D4AF37]/45'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#D4AF37]' : ''}`} />
                <span className="text-[11px] font-bold tracking-wide">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <CreateStudentIdModal
        isOpen={showCreateStudentModal}
        onClose={() => setShowCreateStudentModal(false)}
        defaultReferrerId={initialTeacherMeta.id}
        createdByLabel={`Sub-Admin (${initialTeacherMeta.id})`}
      />

      <PendingStudentsActivationModal
        isOpen={showPendingActivationModal}
        onClose={() => setShowPendingActivationModal(false)}
        actorLabel={`Sub-Admin (${initialTeacherMeta.id})`}
      />
    </div>
  );
};
