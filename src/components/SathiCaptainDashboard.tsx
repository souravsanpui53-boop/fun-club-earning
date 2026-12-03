import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Menu,
  MoreVertical,
  X,
  User,
  BookOpen,
  Users,
  BarChart3,
  ArrowDownRight,
  ArrowUpRight,
  LogOut,
  Coins,
  CheckCircle,
  Clock,
  XCircle,
  Phone,
  Copy,
  Check,
  Search,
  Camera,
  ShieldCheck,
  ChevronRight,
  LayoutDashboard,
  Wallet,
  Sparkles,
  AlertCircle,
  ArrowLeft,
  Calendar,
  UserPlus,
  MessageCircle,
} from 'lucide-react';
import {
  SathiCaptain,
  ArcadeUser,
  CaptainTransaction,
  CaptainWithdrawal,
  subscribeToCaptainTransactions,
  subscribeToCaptainWithdrawals,
  subscribeToActivationHistory,
  submitCaptainWithdrawalFirestore,
  updateSathiCaptainPhotoFirestore,
  markCaptainNewMemberAssignDoneFirestore,
  safeFormatDate,
} from '../lib/firebase';
import { ActivationRecord, CANONICAL_APP_URL } from '../types';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import { CreateStudentIdModal } from './CreateStudentIdModal';
import { PendingStudentsActivationModal } from './PendingStudentsActivationModal';

interface SathiCaptainDashboardProps {
  captain: SathiCaptain;
  users: ArcadeUser[];
  onLogout: () => void;
}

type DashboardSection =
  | 'overview'
  | 'profile'
  | 'passbook'
  | 'team'
  | 'counter'
  | 'withdraw'
  | 'new_member_assign';

const isStudentActive = (s: ArcadeUser): boolean =>
  !s.isBanned && (s.isActive === true || String(s.status || '').toUpperCase() === 'ACTIVE');

const normalizeCaptainCode = (val: unknown): string => {
  const raw = String(val ?? '').trim().toUpperCase();
  if (
    !raw ||
    raw === 'NOT ASSIGNED' ||
    raw === 'NONE' ||
    raw === 'DIRECT' ||
    raw === 'NULL' ||
    raw === 'UNDEFINED' ||
    raw === 'N/A' ||
    raw === '—' ||
    raw === '-'
  ) {
    return '';
  }
  return raw.replace(/[\s-]+/g, '');
};

const getStudentAssignedCaptainCode = (u: ArcadeUser): string => {
  const rawPrimary = String(u.captainId ?? '').trim().toUpperCase();
  if (rawPrimary === 'NOT ASSIGNED' || rawPrimary === 'NONE' || rawPrimary === 'DIRECT') {
    return '';
  }
  if ((u as any).assigned_captain_id === null || (u as any).assignedCaptainId === null) {
    return '';
  }
  const candidates = [
    u.captainId,
    (u as any).assigned_captain_id,
    (u as any).sathiCaptainId,
    (u as any).assignedCaptainId,
    (u as any).activeOwnCaptainId,
  ];
  for (const val of candidates) {
    const code = normalizeCaptainCode(val);
    if (code) return code;
  }
  return '';
};

const formatDisplayDateTime = (val: any): string => {
  if (!val) return 'N/A';
  try {
    let d: Date;
    if (typeof val?.toDate === 'function') {
      d = val.toDate();
    } else if (typeof val?.seconds === 'number') {
      d = new Date(val.seconds * 1000);
    } else {
      d = new Date(val);
    }
    if (isNaN(d.getTime())) return safeFormatDate(val, 'N/A');
    return d.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return safeFormatDate(val, 'N/A');
  }
};

const pad2 = (n: number): string => String(n).padStart(2, '0');

const formatDateObjToKey = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const toLocalDateKey = (val: any): string => {
  if (!val) return '';
  try {
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
      return val.trim();
    }
    let d: Date;
    if (typeof val?.toDate === 'function') {
      d = val.toDate();
    } else if (typeof val?.seconds === 'number') {
      d = new Date(val.seconds * 1000);
    } else {
      d = new Date(val);
    }
    if (isNaN(d.getTime())) return '';
    return formatDateObjToKey(d);
  } catch {
    return '';
  }
};

type DateFilterMode = 'today' | '2days' | '1week' | '1month' | '2months' | 'custom';

interface CardDateFilter {
  mode: DateFilterMode;
  customDate: string;
}

const getOffsetDaysKey = (daysAgo: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatDateObjToKey(d);
};

const matchesDateFilter = (dateKey: string, filter: CardDateFilter, todayKey: string): boolean => {
  if (!dateKey) return false;
  if (filter.mode === 'custom') {
    return dateKey === filter.customDate;
  }
  if (filter.mode === 'today') {
    return dateKey === todayKey;
  }
  const daysBack =
    filter.mode === '2days'
      ? 2
      : filter.mode === '1week'
      ? 7
      : filter.mode === '1month'
      ? 30
      : 60;
  const startKey = getOffsetDaysKey(daysBack);
  return dateKey >= startKey && dateKey <= todayKey;
};

const formatFilterChip = (filter: CardDateFilter): string => {
  if (filter.mode === 'today') return 'Today';
  if (filter.mode === '2days') return 'Last 2 Days';
  if (filter.mode === '1week') return 'Last 7 Days';
  if (filter.mode === '1month') return 'Last 30 Days';
  if (filter.mode === '2months') return 'Last 60 Days';
  return formatShortDateChip(filter.customDate);
};

const formatFilterSubtitle = (filter: CardDateFilter): string => {
  if (filter.mode === 'today') return 'today';
  if (filter.mode === '2days') return 'in last 2 days';
  if (filter.mode === '1week') return 'in last 7 days';
  if (filter.mode === '1month') return 'in last 30 days';
  if (filter.mode === '2months') return 'in last 60 days';
  return `on ${formatShortDateChip(filter.customDate)}`;
};

const formatShortDateChip = (dateKey: string): string => {
  if (!dateKey) return 'Select Date';
  const [y, m, day] = dateKey.split('-').map(Number);
  if (!y || !m || !day) return dateKey;
  const d = new Date(y, m - 1, day);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatJoinedDateDDMMYYYY = (val: any): string => {
  if (!val) return '13/11/2026';
  try {
    let d: Date;
    if (typeof val?.toDate === 'function') d = val.toDate();
    else if (typeof val?.seconds === 'number') d = new Date(val.seconds * 1000);
    else d = new Date(val);
    if (isNaN(d.getTime())) return '13/11/2026';
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '13/11/2026';
  }
};

const formatWhatsAppNumber = (phone: string, countryCode?: string): string => {
  const raw = String(phone || '').trim();
  if (!raw || raw.toUpperCase() === 'N/A') return '';
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  const ccDigits = String(countryCode || '').replace(/\D/g, '');
  if (raw.startsWith('+')) {
    return digits;
  }
  if (ccDigits && !digits.startsWith(ccDigits)) {
    const trimmedLocal = digits.replace(/^0+/, '');
    return `${ccDigits}${trimmedLocal}`;
  }
  if (digits.length === 11 && digits.startsWith('01')) {
    return `88${digits}`;
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
};

const buildWhatsAppChatUrl = (
  phone: string,
  memberName: string,
  memberStudentId: string,
  captainName: string,
  countryCode?: string
): string => {
  const fullPhone = formatWhatsAppNumber(phone, countryCode);
  const message = [
    `Hi ${memberName} 👋`,
    '',
    `আমি ${captainName}, তোমার Sathi Captain from FUN CLUB 🚀`,
    '',
    `Great News! তোমার Student ID: ${memberStudentId} Active হয়ে গেছে ✅`,
    '',
    'আমাকে তোমার জন্য Assign করা হয়েছে, যাতে তোমার Learning Journey টা Easy হয়।',
    '',
    'তোমার কোনো Help লাগলে - Course, Login, বা যেকোনো Doubt - আমাকে এই WhatsApp এ Direct Message করতে পারো, আমি আছি! 😊',
    '',
    'তুমি Ready তো?',
    '',
    'Reply করো: YES or NO 🚀',
  ].join('\n');

  if (!fullPhone) return '';
  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;
};

export const SathiCaptainDashboard: React.FC<SathiCaptainDashboardProps> = ({
  captain,
  users,
  onLogout,
}) => {
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [passbookTab, setPassbookTab] = useState<'credit' | 'debit'>('credit');

  // Team Search
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Count Page Per-Card Calendar Filters (Range Total for presets + Single Day for custom calendar date)
  const todayKey = formatDateObjToKey(new Date());
  const [activeCardFilter, setActiveCardFilter] = useState<CardDateFilter>({
    mode: 'today',
    customDate: todayKey,
  });
  const [inactiveCardFilter, setInactiveCardFilter] = useState<CardDateFilter>({
    mode: 'today',
    customDate: todayKey,
  });
  const [totalCardFilter, setTotalCardFilter] = useState<CardDateFilter>({
    mode: 'today',
    customDate: todayKey,
  });
  const [openCalendarCard, setOpenCalendarCard] = useState<'active' | 'inactive' | 'total' | null>(null);

  // Part 3: New Member Assign state (keeps Part 1, Part 2 Count, and Part 3 separate)
  const [doneAssignKeys, setDoneAssignKeys] = useState<Set<string>>(() => new Set());
  const [completingAssignKey, setCompletingAssignKey] = useState<string | null>(null);
  const [showCreateStudentModal, setShowCreateStudentModal] = useState<boolean>(false);
  const [showPendingActivationModal, setShowPendingActivationModal] = useState<boolean>(false);

  // Toast Feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  // Real-time Firestore Data for Passbook, Withdrawals & Activation History
  const [transactions, setTransactions] = useState<CaptainTransaction[]>([]);
  const [withdrawals, setWithdrawals] = useState<CaptainWithdrawal[]>([]);
  const [activationRecords, setActivationRecords] = useState<ActivationRecord[]>([]);

  // Profile Photo Upload & Page Top Scroll Ref
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const pageTopRef = useRef<HTMLDivElement | null>(null);
  const overviewScrollYRef = useRef<number>(0);
  const shouldRestoreOverviewScrollRef = useRef<boolean>(false);
  const [localPhotoPreview, setLocalPhotoPreview] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Withdraw Form State
  const [withdrawMethod, setWithdrawMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState(captain.phone || '');
  const [withdrawAccountName, setWithdrawAccountName] = useState(captain.name || '');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState<string | null>(null);

  const captainId = (captain.captain_id || captain.id || '').trim().toUpperCase();
  const normalizedCaptainId = normalizeCaptainCode(captainId);
  const captainName = (captain.name || 'Captain').trim();
  const displayPhoto = localPhotoPreview || captain.photoUrl || '';

  useEffect(() => {
    if (!withdrawPhone && captain.phone) {
      setWithdrawPhone(captain.phone);
    }
    if (!withdrawAccountName && captain.name) {
      setWithdrawAccountName(captain.name);
    }
  }, [captain.phone, captain.name]);

  // Subscribe to real-time Captain Transactions, Withdrawals, and Activation History
  useEffect(() => {
    if (!captainId) return;
    const unsubTx = subscribeToCaptainTransactions(captainId, setTransactions);
    const unsubWd = subscribeToCaptainWithdrawals(captainId, setWithdrawals);
    const unsubAct = subscribeToActivationHistory((records) => {
      setActivationRecords(records);
    });
    return () => {
      unsubTx();
      unsubWd();
      unsubAct();
    };
  }, [captainId]);

  // Match ONLY students whose assigned Captain ID matches this Captain ID
  const allCaptainUsers = useMemo(() => {
    if (!normalizedCaptainId) return [];
    return users.filter((u) => getStudentAssignedCaptainCode(u) === normalizedCaptainId);
  }, [users, normalizedCaptainId]);

  // PART 3: Pending New Members newly assigned by Admin (excludes any marked Done)
  const pendingNewMembers = useMemo(() => {
    return allCaptainUsers.filter((u) => {
      const key = String(u.uid || u.studentId || u.id || '').trim();
      if (key && doneAssignKeys.has(key)) return false;
      return u.captainAssignStatus === 'pending';
    });
  }, [allCaptainUsers, doneAssignKeys]);

  // PART 1: Accepted Team Members Under Captain (excludes pending New Member Assign rows)
  const assignedStudents = useMemo(() => {
    return allCaptainUsers.filter((u) => {
      const key = String(u.uid || u.studentId || u.id || '').trim();
      if (key && doneAssignKeys.has(key)) return true;
      return u.captainAssignStatus !== 'pending';
    });
  }, [allCaptainUsers, doneAssignKeys]);

  const activeStudents = useMemo(() => {
    return assignedStudents.filter(isStudentActive);
  }, [assignedStudents]);

  const activeStudentsCount = activeStudents.length;

  interface NewMemberAssignRow {
    rowKey: string;
    uid: string;
    name: string;
    joinedDate: string;
    studentId: string;
    phone: string;
    countryCode?: string;
    isActive: boolean;
  }

  // Table rows for Part 3: Real Admin-assigned pending members
  const newMemberAssignRows: NewMemberAssignRow[] = useMemo(() => {
    if (pendingNewMembers.length > 0) {
      return pendingNewMembers.map((u) => {
        const rawPhone = String(u.phone || '').trim();
        const cc = String(u.countryCode || '').trim();
        const displayPhone =
          rawPhone && cc && !rawPhone.startsWith('+') && !rawPhone.startsWith(cc.replace('+', ''))
            ? `${cc} ${rawPhone}`
            : rawPhone || 'N/A';

        return {
          rowKey: String(u.uid || u.studentId || u.id || '').trim(),
          uid: u.uid || u.id || u.studentId,
          name: u.name || 'Student',
          joinedDate: formatJoinedDateDDMMYYYY(u.captainAssignedAt || u.createdAt),
          studentId: u.studentId || u.stuId || u.uid || 'STU-NEW',
          phone: displayPhone,
          countryCode: cc,
          isActive: isStudentActive(u),
        };
      });
    }
    return [];
  }, [pendingNewMembers]);

  const handleMarkNewMemberDone = async (row: NewMemberAssignRow) => {
    playSound('coin');
    setCompletingAssignKey(row.rowKey);
    setDoneAssignKeys((prev) => {
      const next = new Set(prev);
      next.add(row.rowKey);
      return next;
    });

    try {
      await markCaptainNewMemberAssignDoneFirestore(row.uid, captainId, row.studentId);
      showToast(`${row.name} (${row.studentId}) moved to Total Team Members!`);
    } catch (err: any) {
      setDoneAssignKeys((prev) => {
        const next = new Set(prev);
        next.delete(row.rowKey);
        return next;
      });
      showToast(err?.message || 'Failed to update assignment status');
    } finally {
      setCompletingAssignKey(null);
    }
  };

  // Strictly ACTIVE Team Members only, searched by Student ID (STU-00003), Phone, or Name with exact/prefix matches brought to front
  const filteredStudents = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    const qNorm = q.replace(/[^a-z0-9]/g, '');
    if (!q) return activeStudents;

    const getRank = (s: ArcadeUser): number => {
      const id = (s.studentId || s.uid || '').toLowerCase();
      const idNorm = id.replace(/[^a-z0-9]/g, '');
      const phone = (s.phone || '').toLowerCase();
      const name = (s.name || '').toLowerCase();

      if (id === q || (qNorm && idNorm === qNorm) || phone === q || name === q) return 0;
      if (id.startsWith(q) || (qNorm && idNorm.startsWith(qNorm)) || phone.startsWith(q) || name.startsWith(q)) return 1;
      if (id.includes(q) || (qNorm && idNorm.includes(qNorm)) || phone.includes(q) || name.includes(q)) return 2;
      return 99;
    };

    return activeStudents
      .map((s) => ({ student: s, rank: getRank(s) }))
      .filter((entry) => entry.rank < 99)
      .sort((a, b) => a.rank - b.rank)
      .map((entry) => entry.student);
  }, [activeStudents, searchTerm]);

  // PART 2: COUNT LOGIC (Work of Team Members - Referrals & Leads under this Captain's Team Members)
  // Strictly separate from Part 1 Team Members list: activated leads do NOT become team members here.
  const teamLeads = useMemo(() => {
    const teamMemberLookup = new Map<string, { id: string; name: string }>();
    assignedStudents.forEach((member) => {
      const displayId = (member.studentId || member.stuId || member.uid || '').trim();
      const displayName = (member.name || 'Member').trim();
      [member.studentId, member.stuId, member.uid]
        .filter(Boolean)
        .forEach((rawKey) => {
          const k = String(rawKey).trim().toUpperCase();
          if (k) teamMemberLookup.set(k, { id: displayId, name: displayName });
        });
    });

    interface TeamLeadEntry {
      id: string;
      referrerId: string;
      referrerName: string;
      newSignupId: string;
      newSignupName: string;
      isActive: boolean;
      statusLabel: 'ACTIVE' | 'INACTIVE / LEAD';
      statusNote: string;
      leadDateRaw: any;
      leadDateKey: string;
      activatedDateKey: string;
      rawTimestamp: number;
    }

    const leadsMap = new Map<string, TeamLeadEntry>();

    users.forEach((u) => {
      const candidateRefIds = [
        u.signupReferrerId,
        u.referrerId,
        u.referredBy,
        (u as any).referredByStuId,
      ]
        .filter(Boolean)
        .map((v) => String(v).trim().toUpperCase())
        .filter((v) => v !== 'DIRECT' && v !== 'NONE');

      let matchedMember: { id: string; name: string } | undefined;
      for (const refKey of candidateRefIds) {
        if (teamMemberLookup.has(refKey)) {
          matchedMember = teamMemberLookup.get(refKey);
          break;
        }
      }
      if (!matchedMember) return;

      const stuId = (u.studentId || u.stuId || u.uid || '').trim();
      const dedupeKey = stuId.toUpperCase() || String(u.uid || Math.random());
      const activeFlag = isStudentActive(u);
      const rawDate = u.createdAt || u.activatedAt || u.updatedAt;
      const dKey = toLocalDateKey(u.createdAt) || toLocalDateKey(u.activatedAt);
      const actKey = toLocalDateKey(u.activatedAt) || dKey;
      const tMs = rawDate ? new Date(rawDate).getTime() || 0 : 0;

      leadsMap.set(dedupeKey, {
        id: u.uid || stuId,
        referrerId: matchedMember.id,
        referrerName: matchedMember.name,
        newSignupId: stuId,
        newSignupName: u.name || stuId || 'Student',
        isActive: activeFlag,
        statusLabel: activeFlag ? 'ACTIVE' : 'INACTIVE / LEAD',
        statusNote: activeFlag ? 'Activated under him' : 'New Signup Lead',
        leadDateRaw: rawDate,
        leadDateKey: dKey,
        activatedDateKey: actKey,
        rawTimestamp: tMs,
      });
    });

    // Also include any historical activation_history records whose referrer is a team member
    activationRecords.forEach((rec) => {
      const refKey = String(rec.referrerId || '').trim().toUpperCase();
      if (!refKey || !teamMemberLookup.has(refKey)) return;
      const matchedMember = teamMemberLookup.get(refKey)!;
      const stuId = String(rec.studentId || '').trim();
      const dedupeKey = stuId.toUpperCase() || rec.id;
      if (leadsMap.has(dedupeKey)) return;

      const rawDate = rec.createdAt || rec.date;
      const dKey = toLocalDateKey(rawDate);
      const tMs = rec.timestamp || (rawDate ? new Date(rawDate).getTime() || 0 : 0);

      leadsMap.set(dedupeKey, {
        id: rec.id,
        referrerId: matchedMember.id,
        referrerName: matchedMember.name,
        newSignupId: stuId,
        newSignupName: rec.studentName || stuId || 'Student',
        isActive: true,
        statusLabel: 'ACTIVE',
        statusNote: 'Activated under him',
        leadDateRaw: rawDate,
        leadDateKey: dKey,
        activatedDateKey: dKey,
        rawTimestamp: tMs,
      });
    });

    return Array.from(leadsMap.values()).sort((a, b) => b.rawTimestamp - a.rawTimestamp);
  }, [assignedStudents, users, activationRecords]);

  // Date-filtered counts for each of the 3 Count cards (Range total for presets, single day for custom date)
  const countActiveInRange = useMemo(
    () =>
      teamLeads.filter(
        (l) =>
          l.isActive &&
          matchesDateFilter(l.activatedDateKey || l.leadDateKey, activeCardFilter, todayKey)
      ).length,
    [teamLeads, activeCardFilter, todayKey]
  );

  const countInactiveInRange = useMemo(
    () =>
      teamLeads.filter(
        (l) => !l.isActive && matchesDateFilter(l.leadDateKey, inactiveCardFilter, todayKey)
      ).length,
    [teamLeads, inactiveCardFilter, todayKey]
  );

  const countTotalLeadsInRange = useMemo(
    () =>
      teamLeads.filter((l) =>
        matchesDateFilter(l.leadDateKey || l.activatedDateKey, totalCardFilter, todayKey)
      ).length,
    [teamLeads, totalCardFilter, todayKey]
  );

  // This Month Total Work From Team summary (calendar month of todayKey)
  const currentMonthPrefix = todayKey.slice(0, 7);
  const currentMonthLabel = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const thisMonthTotalLeads = useMemo(
    () =>
      teamLeads.filter((l) =>
        (l.leadDateKey || l.activatedDateKey).startsWith(currentMonthPrefix)
      ).length,
    [teamLeads, currentMonthPrefix]
  );
  const thisMonthActiveLeads = useMemo(
    () =>
      teamLeads.filter(
        (l) =>
          l.isActive &&
          (l.activatedDateKey || l.leadDateKey).startsWith(currentMonthPrefix)
      ).length,
    [teamLeads, currentMonthPrefix]
  );

  const totalCoinsEarned = Math.max(
    0,
    Number(captain.coins ?? captain.coinsBalance ?? captain.pointsBalance ?? 0) || 0
  );

  // Captain Activation History (merges real activation_history with assignedStudents by studentId so no records are ever lost)
  const captainActivationHistory = useMemo(() => {
    const matchedFromFirestore = activationRecords.filter((rec) => {
      const recCap = String(rec.sathiCaptainId || rec.captainId || '')
        .trim()
        .toUpperCase();
      return recCap === captainId;
    });

    const seenStuIds = new Set(
      matchedFromFirestore
        .map((r) => String(r.studentId || '').trim().toUpperCase())
        .filter(Boolean)
    );

    const merged: ActivationRecord[] = [...matchedFromFirestore];

    assignedStudents.forEach((st) => {
      const stId = String(st.studentId || st.uid || '').trim().toUpperCase();
      if (stId && seenStuIds.has(stId)) return;
      if (stId) seenStuIds.add(stId);
      merged.push({
        id: `hist_${st.uid || st.studentId}`,
        studentId: st.studentId || st.uid || 'STU-00001',
        studentName: st.name || 'Student',
        captainId,
        captainName,
        captainCoins: 700,
        status: 'SUCCESS',
        date: st.activatedAt || st.createdAt || '',
        createdAt: st.activatedAt || st.createdAt || '',
      } as ActivationRecord);
    });

    return merged;
  }, [activationRecords, assignedStudents, captainId, captainName]);

  // Credit History (Team activation commissions, bonuses, admin credits)
  const creditHistoryList = useMemo(() => {
    const items: {
      id: string;
      date: string;
      rawTime: number;
      amount: number;
      fromWhom: string;
      reason: string;
      status: string;
      studentId?: string;
    }[] = [];

    const seenKeys = new Set<string>();

    transactions
      .filter((t) => t.type === 'credit')
      .forEach((tx) => {
        const stuId = (tx.studentId || tx.new_active_id || tx.referral_student_id || '').trim();
        const fromLabel =
          tx.fromWhom ||
          (tx.studentName ? `${tx.studentName} (${stuId})` : '') ||
          (stuId ? `Student ${stuId}` : 'Admin / Team Commission');
        const tMs = tx.created_at ? new Date(tx.created_at).getTime() || 0 : 0;
        if (stuId) seenKeys.add(`${stuId}_${tx.amount}`);
        items.push({
          id: tx.id,
          date: formatDisplayDateTime(tx.created_at),
          rawTime: tMs,
          amount: Number(tx.amount) || 0,
          fromWhom: fromLabel,
          reason: tx.reason || tx.description || 'Captain Commission Credit',
          status: tx.status || 'completed',
          studentId: stuId || undefined,
        });
      });

    // Include activation_history credits that aren't already duplicated in transactions
    captainActivationHistory.forEach((rec) => {
      const amt = Number(rec.captainCoins) || 0;
      if (amt <= 0) return;
      const stuId = (rec.studentId || '').trim();
      const key = `${stuId}_${amt}`;
      if (stuId && seenKeys.has(key)) return;
      seenKeys.add(key);
      const rawDate = rec.createdAt || rec.date;
      const tMs = rec.timestamp || (rawDate ? new Date(rawDate).getTime() || 0 : 0);
      items.push({
        id: `act_${rec.id}`,
        date: rec.time ? `${rec.date} • ${rec.time}` : formatDisplayDateTime(rawDate),
        rawTime: tMs,
        amount: amt,
        fromWhom: rec.studentName ? `${rec.studentName} (${stuId})` : stuId || 'Team Activation',
        reason: 'Team Activation Commission',
        status: rec.status === 'SUCCESS' ? 'completed' : String(rec.status || 'completed'),
        studentId: stuId,
      });
    });

    items.sort((a, b) => b.rawTime - a.rawTime);
    return items;
  }, [transactions, captainActivationHistory]);

  // Debit History (All withdrawals & debits with Date, Amount, bKash/Nagad, TrxID, Status)
  const debitHistoryList = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        date: string;
        rawTime: number;
        amount: number;
        method: string;
        account: string;
        trxId: string;
        status: string;
        note?: string;
      }
    >();

    withdrawals.forEach((wd) => {
      const tMs = wd.createdAt ? new Date(wd.createdAt).getTime() || 0 : 0;
      const trxId = `WD-${wd.id.slice(-6).toUpperCase()}`;
      map.set(wd.id, {
        id: wd.id,
        date: formatDisplayDateTime(wd.createdAt),
        rawTime: tMs,
        amount: Number(wd.amount) || 0,
        method: wd.method || 'bKash',
        account: wd.phone || wd.accountName || 'N/A',
        trxId,
        status: wd.status || 'pending',
        note: wd.rejectionReason,
      });
    });

    transactions
      .filter((t) => t.type === 'debit')
      .forEach((tx) => {
        const key = tx.withdrawalId || tx.id.replace(/^wd_/, '');
        if (map.has(key)) return;
        const tMs = tx.created_at ? new Date(tx.created_at).getTime() || 0 : 0;
        map.set(key, {
          id: tx.id,
          date: formatDisplayDateTime(tx.created_at),
          rawTime: tMs,
          amount: Number(tx.amount) || 0,
          method: tx.method || 'bKash',
          account: tx.phone || tx.account_name || 'N/A',
          trxId: tx.trxId || `WD-${key.slice(-6).toUpperCase()}`,
          status: tx.status || 'pending',
          note: tx.reason,
        });
      });

    return Array.from(map.values()).sort((a, b) => b.rawTime - a.rawTime);
  }, [withdrawals, transactions]);

  const totalCreditsCoins = useMemo(
    () => creditHistoryList.reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
    [creditHistoryList]
  );
  const totalDebitsCoins = useMemo(
    () =>
      debitHistoryList
        .filter((d) => d.status.toLowerCase() !== 'rejected')
        .reduce((sum, d) => sum + (Number(d.amount) || 0), 0),
    [debitHistoryList]
  );

  // Copy Student Referral Link
  const handleCopyReferralLink = (student: ArcadeUser) => {
    const stuRefCode = student.studentId || student.uid;
    const link = `${CANONICAL_APP_URL}?ref=${stuRefCode}`;
    navigator.clipboard?.writeText(link);
    playSound('coin');
    setCopiedId(stuRefCode);
    showToast(`Copied referral link for ${student.name} (${stuRefCode})`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Profile Photo Upload (compressed JPG data URI, updates photoUrl only)
  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG or PNG)');
      return;
    }

    setIsUploadingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        try {
          const maxSize = 280;
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas unavailable');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);

          setLocalPhotoPreview(compressedDataUrl);
          await updateSathiCaptainPhotoFirestore(captainId, compressedDataUrl);
          playSound('coin');
          showToast('Profile photo updated successfully!');
        } catch (err: any) {
          showToast(err?.message || 'Could not update photo');
        } finally {
          setIsUploadingPhoto(false);
          if (photoInputRef.current) photoInputRef.current.value = '';
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // Captain Withdraw Submission -> goes directly to Admin Payment Approvals (`paymentRequests` + `withdrawals`)
  const handleSubmitCaptainWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError(null);
    setWithdrawSuccess(null);

    const amt = Number(withdrawAmount);
    const cleanPhone = withdrawPhone.trim();

    if (!amt || isNaN(amt) || amt <= 0) {
      setWithdrawError('Please enter a valid withdrawal amount in Coins.');
      return;
    }
    if (amt > totalCoinsEarned) {
      setWithdrawError(
        `Insufficient balance. Available: ${totalCoinsEarned.toLocaleString()} Coins.`
      );
      return;
    }
    if (!cleanPhone || cleanPhone.length < 7) {
      setWithdrawError(`Please enter a valid ${withdrawMethod} mobile number.`);
      return;
    }

    setIsSubmittingWithdraw(true);
    try {
      const res = await submitCaptainWithdrawalFirestore({
        captainId,
        captainName,
        captainIdCode: captainId,
        amount: amt,
        method: withdrawMethod,
        phone: cleanPhone,
        accountName: withdrawAccountName.trim() || captainName,
      });
      playSound('coin');
      setWithdrawAmount('');
      const trxPreview = `WD-${res.withdrawalId.slice(-6).toUpperCase()}`;
      setWithdrawSuccess(
        `Withdrawal request for ${amt.toLocaleString()} Coins via ${withdrawMethod} (${cleanPhone}) submitted! TrxID: ${trxPreview}. Sent to Admin Payment Approvals.`
      );
      showToast('Withdrawal request sent to Admin Payment Approvals!');
    } catch (err: any) {
      setWithdrawError(err?.message || 'Failed to submit withdrawal request.');
    } finally {
      setIsSubmittingWithdraw(false);
    }
  };

  // Exact Menu Order Required by User:
  // a) Profile -> b) Passbook -> c) Team Members -> d) Counter -> e) Withdraw Option
  const dashboardMenuItems: {
    id: DashboardSection;
    title: string;
    subtitle: string;
    icon: any;
    badge?: string;
    color: string;
  }[] = [
    {
      id: 'profile',
      title: 'Profile',
      subtitle: `Name, ID ${captainId}, Phone & Photo`,
      icon: User,
      color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    },
    {
      id: 'passbook',
      title: 'Passbook',
      subtitle: 'Credit History & Debit History',
      icon: BookOpen,
      badge: `${creditHistoryList.length + debitHistoryList.length}`,
      color: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    },
    {
      id: 'team',
      title: 'Team Members',
      subtitle: 'Active students with Referral Links',
      icon: Users,
      badge: `${activeStudentsCount}`,
      color: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    },
    {
      id: 'counter',
      title: 'Count',
      subtitle: `${teamLeads.length} Team Referral Leads`,
      icon: BarChart3,
      badge: `${teamLeads.length}`,
      color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    },
    {
      id: 'withdraw',
      title: 'Withdraw Option',
      subtitle: 'Cashout via bKash / Nagad to Admin',
      icon: ArrowDownRight,
      color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    },
  ];

  const getStatusBadgeStyle = (status: string) => {
    const s = String(status || '').toLowerCase();
    if (s === 'accepted' || s === 'approved' || s === 'completed' || s === 'success') {
      return 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
    }
    if (s === 'rejected' || s === 'failed') {
      return 'bg-rose-500/20 text-rose-300 border border-rose-500/40';
    }
    return 'bg-amber-500/20 text-amber-300 border border-amber-500/30';
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (activeSection === 'overview') {
      if (shouldRestoreOverviewScrollRef.current) {
        shouldRestoreOverviewScrollRef.current = false;
        const savedY = overviewScrollYRef.current;
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: 'auto' });
        });
      }
      return;
    }
    window.scrollTo(0, 0);
    pageTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, [activeSection]);

  const navigateSection = (section: DashboardSection) => {
    playSound('click');
    if (section !== 'overview' && activeSection === 'overview') {
      overviewScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    }
    if (section === 'overview' && activeSection !== 'overview') {
      shouldRestoreOverviewScrollRef.current = true;
    }
    setActiveSection(section);
    setIsMenuOpen(false);
  };

  usePhoneBackLayer(
    'captain-section',
    activeSection !== 'overview',
    () => navigateSection('overview'),
    BACK_PRIORITY.SUB_TAB
  );

  usePhoneBackLayer(
    'captain-menu',
    isMenuOpen,
    () => setIsMenuOpen(false),
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'captain-calendar-modal',
    openCalendarCard !== null,
    () => setOpenCalendarCard(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'captain-create-student',
    showCreateStudentModal,
    () => setShowCreateStudentModal(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'captain-pending-activation',
    showPendingActivationModal,
    () => setShowPendingActivationModal(false),
    BACK_PRIORITY.MODAL
  );

  return (
    <div
      ref={pageTopRef}
      className="min-h-screen bg-[#0b0e17] text-slate-100 flex flex-col font-sans selection:bg-teal-500 selection:text-slate-950"
    >
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-slate-900 border border-teal-500/50 text-teal-200 text-xs font-bold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* TOP HEADER WITH TOP-LEFT 3-DOT / HAMBURGER DASHBOARD MENU BUTTON */}
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 px-3 sm:px-5 py-3 flex items-center justify-between shadow-xl gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {/* Top-Left 3-Dot + Hamburger Dashboard Menu Button */}
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setIsMenuOpen(true);
            }}
            aria-label="Open Captain Dashboard Menu"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-teal-500/50 text-white transition cursor-pointer active:scale-95 shrink-0 shadow-md"
          >
            <Menu className="w-4 h-4 text-teal-400" />
            <MoreVertical className="w-3.5 h-3.5 text-slate-400 -ml-1" />
            <span className="hidden sm:inline text-xs font-bold tracking-wide">Menu</span>
          </button>

          {/* Captain Avatar & Name */}
          <button
            type="button"
            onClick={() => navigateSection('overview')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            {displayPhoto ? (
              <img
                src={displayPhoto}
                alt={captainName}
                className="w-10 h-10 rounded-2xl object-cover border-2 border-teal-500/50 shadow-md shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center text-slate-950 font-black text-base shadow-md shrink-0">
                {captainName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black text-white tracking-tight truncate group-hover:text-teal-300 transition">
                  {captainName}
                </h1>
                <span className="px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-mono font-bold uppercase shrink-0">
                  {captainId}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium truncate">
                Sathi Captain Dashboard • Active Team: {activeStudentsCount}
              </p>
            </div>
          </button>
        </div>

        {/* Right Header Actions: Coins Pill + Quick Withdraw + Logout */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigateSection('passbook')}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono font-black hover:bg-amber-500/25 transition cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{totalCoinsEarned.toLocaleString()}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setShowPendingActivationModal(true);
            }}
            className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-black transition flex items-center gap-1.5 cursor-pointer active:scale-95"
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
            className="px-3 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black transition flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Create Student ID</span>
            <span className="sm:hidden">+ ID</span>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('withdraw')}
            className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Withdraw</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onLogout();
            }}
            className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* SLIDE-OUT DASHBOARD MENU DRAWER (Exact Order: Profile, Passbook, Team Members, Counter, Withdraw Option) */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setIsMenuOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
          />

          <aside className="relative w-full max-w-xs sm:max-w-sm bg-slate-950 border-r border-slate-800 text-slate-100 flex flex-col h-full shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-800 bg-slate-900/60 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-teal-400" />
                  <span className="font-black text-sm tracking-wider uppercase text-white">
                    Captain Menu
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Captain Mini Profile Summary */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-900 border border-slate-800">
                {displayPhoto ? (
                  <img
                    src={displayPhoto}
                    alt={captainName}
                    className="w-12 h-12 rounded-xl object-cover border border-teal-500/40 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-teal-400 to-emerald-500 text-slate-950 font-black text-lg flex items-center justify-center shrink-0">
                    {captainName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-black text-white text-sm truncate">{captainName}</h3>
                  <p className="text-[11px] font-mono text-teal-300 font-bold">{captainId}</p>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {captain.phone || 'Phone N/A'}
                  </p>
                </div>
              </div>

              {/* Quick Balance + Team Bar */}
              <div className="grid grid-cols-2 gap-2">
                <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <span className="text-[10px] text-amber-200/80 font-semibold block">
                    Captain Coins
                  </span>
                  <span className="text-sm font-mono font-black text-amber-300">
                    {totalCoinsEarned.toLocaleString()}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/25">
                  <span className="text-[10px] text-blue-200/80 font-semibold block">
                    Active Team
                  </span>
                  <span className="text-sm font-mono font-black text-blue-300">
                    {activeStudentsCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Menu Items in Exact Requested Order */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2 mb-1">
                Dashboard Navigation
              </div>

              {dashboardMenuItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateSection(item.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition cursor-pointer group ${
                      isActive
                        ? 'bg-teal-500/15 border-teal-500/50 shadow-md'
                        : 'bg-slate-900/75 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${item.color}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-white group-hover:text-teal-300 transition">
                            {idx + 1}. {item.title}
                          </span>
                          {item.badge && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black bg-slate-800 text-teal-300 border border-slate-700">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 block truncate">
                          {item.subtitle}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-300 shrink-0" />
                  </button>
                );
              })}

              {/* Return to Full Dashboard Overview */}
              <button
                type="button"
                onClick={() => navigateSection('overview')}
                className={`w-full mt-3 flex items-center justify-between p-3 rounded-2xl border text-left transition cursor-pointer ${
                  activeSection === 'overview'
                    ? 'bg-slate-800 border-slate-600 text-white'
                    : 'bg-slate-900/40 hover:bg-slate-900 border-slate-800/80 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-800 border border-slate-700 text-slate-300">
                    <LayoutDashboard className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold block">Full Dashboard Overview</span>
                    <span className="text-[10px] text-slate-400">
                      All panels &amp; Activation History
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              {/* 6. New Member Assign (Immediately after Full Dashboard Overview) */}
              <button
                type="button"
                onClick={() => navigateSection('new_member_assign')}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition cursor-pointer group ${
                  activeSection === 'new_member_assign'
                    ? 'bg-teal-500/15 border-teal-500/50 shadow-md'
                    : 'bg-slate-900/75 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 bg-indigo-500/15 text-indigo-300 border-indigo-500/30">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-white group-hover:text-teal-300 transition">
                        6. New Member Assign
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black bg-slate-800 text-indigo-300 border border-slate-700">
                        {newMemberAssignRows.length}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 block truncate">
                      Admin-assigned new members &amp; SMS onboarding
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-teal-300 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setIsMenuOpen(false);
                  setShowPendingActivationModal(true);
                }}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 bg-amber-500/20 text-amber-300 border-amber-500/40">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-amber-200 block">
                      Activate Pending Students
                    </span>
                    <span className="text-[11px] text-amber-300/80 block truncate">
                      Approve INACTIVE signups to ACTIVE
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setIsMenuOpen(false);
                  setShowCreateStudentModal(true);
                }}
                className="w-full flex items-center justify-between p-3 rounded-2xl border border-teal-500/40 bg-teal-500/15 hover:bg-teal-500/25 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 bg-teal-500/20 text-teal-300 border-teal-500/40">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-teal-200 block">
                      + Create Student ID
                    </span>
                    <span className="text-[11px] text-teal-300/80 block truncate">
                      Register new student under {captainId}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-teal-300 shrink-0" />
              </button>
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/40">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setIsMenuOpen(false);
                  onLogout();
                }}
                className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout Captain Portal</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MAIN CONTENT BODY */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-5 py-5 sm:py-6 space-y-6">
        {/* INNER PAGE TOP BAR: Back to Full Dashboard (Shown only when an inner menu page is open) */}
        {activeSection !== 'overview' && (
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <button
              type="button"
              onClick={() => navigateSection('overview')}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-teal-500/40 text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition shadow-md active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Full Dashboard</span>
            </button>

            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Captain Menu &rsaquo;{' '}
              <strong className="text-teal-300">
                {activeSection === 'new_member_assign'
                  ? 'New Member Assign'
                  : dashboardMenuItems.find((m) => m.id === activeSection)?.title}
              </strong>
            </span>
          </div>
        )}

        {/* ============================================================ */}
        {/* SECTION A: PROFILE (Name, ID SC004, Phone, Photo)            */}
        {/* ============================================================ */}
        {activeSection === 'profile' && (
          <section className="p-5 sm:p-7 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex items-center gap-4">
                <div className="relative">
                  {displayPhoto ? (
                    <img
                      src={displayPhoto}
                      alt={captainName}
                      className="w-20 h-20 rounded-3xl object-cover border-2 border-teal-400/60 shadow-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-teal-500 to-emerald-400 text-slate-950 font-black text-3xl flex items-center justify-center shadow-lg">
                      {captainName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    title="Upload / Change Captain Photo"
                    className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center justify-center shadow-lg border-2 border-slate-900 cursor-pointer transition"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/jpg,image/webp"
                    onChange={handlePhotoFileChange}
                    className="hidden"
                  />
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl sm:text-2xl font-black text-white">{captainName}</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black uppercase">
                      {captain.status || 'active'}
                    </span>
                  </div>
                  <p className="text-sm font-mono text-teal-300 font-bold mt-1">
                    Captain ID: {captainId}
                  </p>
                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="mt-2 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer transition inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-teal-400" />
                    <span>{isUploadingPhoto ? 'Uploading Photo...' : 'Upload / Change Photo'}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-right">
                <span className="text-[11px] text-slate-400 uppercase font-bold block">
                  Available Captain Coins
                </span>
                <span className="text-2xl font-black font-mono text-amber-300">
                  {totalCoinsEarned.toLocaleString()} Coins
                </span>
              </div>
            </div>

            {/* Profile Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">Captain Name</span>
                <span className="text-sm font-black text-white">{captainName}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">Captain ID</span>
                <span className="text-sm font-mono font-black text-teal-300">{captainId}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">Phone Number</span>
                <span className="text-sm font-mono font-bold text-white">
                  {captain.phone || 'Not Set'}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">Account Joined</span>
                <span className="text-sm font-mono text-slate-300">
                  {safeFormatDate(captain.created_at, 'Active Captain')}
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">Total Team Members</span>
                <span className="text-sm font-black text-blue-300">
                  {assignedStudents.length} Students
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-semibold">Activation Records</span>
                <span className="text-sm font-black text-emerald-300">
                  {captainActivationHistory.length} Records
                </span>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* SECTION B: PASSBOOK (Credit History + Debit History tabs)    */}
        {/* ============================================================ */}
        {activeSection === 'passbook' && (
          <section className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">Captain Passbook</h2>
                  <p className="text-xs text-slate-400">
                    Complete Credit &amp; Debit ledger for {captainName} ({captainId})
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono">
                <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                  Credits: <strong>+{totalCreditsCoins.toLocaleString()}</strong>
                </div>
                <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">
                  Debits: <strong>-{totalDebitsCoins.toLocaleString()}</strong>
                </div>
              </div>
            </div>

            {/* 2 Tabs Inside Passbook */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-950 border border-slate-800 max-w-md">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setPassbookTab('credit');
                }}
                className={`py-2.5 px-4 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-2 ${
                  passbookTab === 'credit'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Credit History ({creditHistoryList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setPassbookTab('debit');
                }}
                className={`py-2.5 px-4 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-2 ${
                  passbookTab === 'debit'
                    ? 'bg-rose-500 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ArrowDownRight className="w-4 h-4" />
                <span>Debit History ({debitHistoryList.length})</span>
              </button>
            </div>

            {/* Credit History Tab */}
            {passbookTab === 'credit' && (
              <div className="space-y-3">
                {creditHistoryList.length === 0 ? (
                  <div className="py-12 text-center bg-slate-950/60 rounded-2xl border border-slate-800">
                    <Sparkles className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-300">No credit transactions yet</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Team activations, commissions, and bonuses will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-950">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">From Whom</th>
                          <th className="py-3 px-4">Details / Reason</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 text-xs">
                        {creditHistoryList.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-900/60 transition">
                            <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-white">
                              {row.fromWhom}
                            </td>
                            <td className="py-3.5 px-4 text-slate-400">{row.reason}</td>
                            <td className="py-3.5 px-4 text-right font-mono font-black text-emerald-400 whitespace-nowrap">
                              +{row.amount.toLocaleString()} Coins
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Debit History Tab */}
            {passbookTab === 'debit' && (
              <div className="space-y-3">
                {debitHistoryList.length === 0 ? (
                  <div className="py-12 text-center bg-slate-950/60 rounded-2xl border border-slate-800">
                    <Wallet className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-300">No withdrawal history yet</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Any Captain withdrawal requests submitted via bKash/Nagad appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-950">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Amount</th>
                          <th className="py-3 px-4">bKash / Nagad</th>
                          <th className="py-3 px-4">TrxID</th>
                          <th className="py-3 px-4">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 text-xs">
                        {debitHistoryList.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-900/60 transition">
                            <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-black text-rose-400 whitespace-nowrap">
                              -{row.amount.toLocaleString()} Coins
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30 text-[10px] font-bold uppercase mr-2">
                                {row.method}
                              </span>
                              <span className="font-mono text-white font-semibold">
                                {row.account}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-amber-300 font-bold">
                              {row.trxId}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${getStatusBadgeStyle(
                                  row.status
                                )}`}
                              >
                                {row.status}
                              </span>
                              {row.note && row.status.toLowerCase() === 'rejected' && (
                                <span className="block text-[10px] text-rose-300 mt-1">
                                  {row.note}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ============================================================ */}
        {/* SECTION C: TEAM MEMBERS (ONLY section shown on Home Page)    */}
        {/* ============================================================ */}
        {(activeSection === 'team' || activeSection === 'overview') && (
          <section className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2 flex-wrap">
                  <span>Team Members Under Captain</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-xs font-mono">
                    {activeStudentsCount}
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Active team students assigned to {captainName} ({captainId})
                </p>
              </div>

              {/* Single Search Box (Student ID, Phone Number, or Name) */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search Student ID (STU-00003), Phone or Name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-teal-400 focus:outline-none"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="py-10 text-center bg-slate-950/50 rounded-2xl border border-slate-800/80">
                <Users className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-300">
                  {searchTerm.trim()
                    ? 'No matching active student found'
                    : 'No Team Members Yet'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Only students assigned to {captainId} by Admin appear in your team list.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-3">Student</th>
                      <th className="py-3 px-3">Student ID</th>
                      <th className="py-3 px-3">Phone</th>
                      <th className="py-3 px-3">Coins</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Referral Link + Copy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs font-medium">
                    {filteredStudents.map((st) => {
                      const stId = st.studentId || st.uid || 'STU-00001';
                      const refLink = `${CANONICAL_APP_URL}?ref=${stId}`;
                      const isAct = isStudentActive(st);
                      const isCopied = copiedId === stId;

                      return (
                        <tr key={st.uid || stId} className="hover:bg-slate-800/30 transition">
                          <td className="py-3 px-3">
                            <span className="font-bold text-white block">
                              {st.name || 'Student'}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              Joined:{' '}
                              {st.createdAt ? new Date(st.createdAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-amber-300 font-bold whitespace-nowrap">
                            {stId}
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-300 whitespace-nowrap">
                            {st.phone || 'N/A'}
                          </td>
                          <td className="py-3 px-3 font-mono text-emerald-400 font-bold whitespace-nowrap">
                            {(st.coins || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                isAct
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              }`}
                            >
                              {isAct ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="py-3 px-3 min-w-[230px]">
                            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
                              <span className="text-[11px] font-mono text-cyan-300 truncate max-w-[180px] sm:max-w-[220px]">
                                {refLink}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyReferralLink(st)}
                                className={`ml-auto px-2 py-1 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer transition shrink-0 ${
                                  isCopied
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'bg-teal-500/20 hover:bg-teal-500/35 text-teal-300 border border-teal-500/30'
                                }`}
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ============================================================ */}
        {/* PART 2: COUNT OPTION (Full Page, 3 Calendar Cards + History) */}
        {/* ============================================================ */}
        {activeSection === 'counter' && (
          <section className="space-y-6">
            {/* Header */}
            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-white">
                    Team Work &amp; Lead Count
                  </h2>
                  <p className="text-xs text-slate-400">
                    Leads generated by {captainName}&apos;s team referrals (Activated leads stay here, not in Team Members list)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  All-Time Active: <strong>{teamLeads.filter((l) => l.isActive).length}</strong>
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  All-Time Leads: <strong>{teamLeads.length}</strong>
                </span>
              </div>
            </div>

            {/* MONTHLY SUMMARY BANNER ON TOP */}
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-teal-500/15 via-slate-900 to-amber-500/15 border border-teal-500/35 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300 block">
                    Monthly Team Summary • {currentMonthLabel}
                  </span>
                  <p className="text-sm sm:text-base font-black text-white mt-0.5">
                    This Month Total Work From Team:{' '}
                    <span className="text-amber-300 font-mono">{thisMonthTotalLeads} Leads</span>,{' '}
                    <span className="text-emerald-300 font-mono">{thisMonthActiveLeads} Active</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono shrink-0">
                <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300">
                  Pending: <strong className="text-rose-300">{Math.max(0, thisMonthTotalLeads - thisMonthActiveLeads)}</strong>
                </span>
              </div>
            </div>

            {/* 3 CARDS WITH INDIVIDUAL CALENDAR RANGE/DATE PICKER ON TOP OF EACH CARD */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  {
                    key: 'active' as const,
                    title: 'Total Active',
                    count: countActiveInRange,
                    filter: activeCardFilter,
                    setFilter: setActiveCardFilter,
                    borderClass: 'border-emerald-500/35',
                    accentText: 'text-emerald-400',
                    chipClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
                    subtitle: `Activated under team ${formatFilterSubtitle(activeCardFilter)}`,
                  },
                  {
                    key: 'inactive' as const,
                    title: 'Total Inactive / Lead',
                    count: countInactiveInRange,
                    filter: inactiveCardFilter,
                    setFilter: setInactiveCardFilter,
                    borderClass: 'border-rose-500/35',
                    accentText: 'text-rose-400',
                    chipClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
                    subtitle: `Pending referral signups ${formatFilterSubtitle(inactiveCardFilter)}`,
                  },
                  {
                    key: 'total' as const,
                    title: 'Total Lead (Active + Inactive)',
                    count: countTotalLeadsInRange,
                    filter: totalCardFilter,
                    setFilter: setTotalCardFilter,
                    borderClass: 'border-blue-500/35',
                    accentText: 'text-blue-300',
                    chipClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
                    subtitle: `Total leads received ${formatFilterSubtitle(totalCardFilter)}`,
                  },
                ] as const
              ).map((card) => {
                const isPickerOpen = openCalendarCard === card.key;
                return (
                  <div
                    key={card.key}
                    className={`relative p-5 rounded-3xl bg-slate-900 border ${card.borderClass} shadow-xl flex flex-col justify-between gap-3`}
                  >
                    {/* Top Row of Card: Title + Small Calendar Icon & Range/Date */}
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        {card.title}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setOpenCalendarCard(isPickerOpen ? null : card.key);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold cursor-pointer transition hover:opacity-90 shrink-0 ${card.chipClass}`}
                        title="Tap to select date range or specific date"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatFilterChip(card.filter)}</span>
                      </button>
                    </div>

                    {/* Inline Date Range & Single-Date Picker Popover on Card */}
                    {isPickerOpen && (
                      <div className="p-3 rounded-2xl bg-slate-950 border border-slate-700 shadow-2xl space-y-2.5 z-20">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Range Total or Specific Date
                          </span>
                          <button
                            type="button"
                            onClick={() => setOpenCalendarCard(null)}
                            className="text-slate-400 hover:text-white cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { label: 'Today', key: 'today' },
                              { label: '2 Days Ago', key: '2days' },
                              { label: '1 Week Ago', key: '1week' },
                              { label: '1 Month Ago', key: '1month' },
                              { label: '2 Months Ago', key: '2months' },
                            ] as const
                          ).map((preset) => {
                            const isSelected = card.filter.mode === preset.key;
                            return (
                              <button
                                key={preset.key}
                                type="button"
                                onClick={() => {
                                  card.setFilter({
                                    mode: preset.key,
                                    customDate: card.filter.customDate || todayKey,
                                  });
                                  setOpenCalendarCard(null);
                                }}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition border ${
                                  isSelected
                                    ? 'bg-teal-500 text-slate-950 border-teal-400'
                                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] text-slate-400 block">
                            Specific Date (Single Day):
                          </span>
                          <input
                            type="date"
                            value={card.filter.customDate}
                            onChange={(e) => {
                              if (e.target.value) {
                                card.setFilter({
                                  mode: 'custom',
                                  customDate: e.target.value,
                                });
                                setOpenCalendarCard(null);
                              }
                            }}
                            className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-teal-400"
                          />
                        </div>
                      </div>
                    )}

                    {/* Count Value */}
                    <div>
                      <div className={`text-4xl font-black font-mono ${card.accentText}`}>
                        {card.count}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{card.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* LEAD HISTORY LIST BELOW CARDS */}
            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-black text-white">Lead History</h3>
                  <p className="text-xs text-slate-400">
                    Referrer Name — New Signup Name — Status (INACTIVE / LEAD or ACTIVE) — Date
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-bold">
                  {teamLeads.length} Records
                </span>
              </div>

              {teamLeads.length === 0 ? (
                <div className="py-12 text-center bg-slate-950/60 rounded-2xl border border-slate-800">
                  <Users className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-300">No referral leads yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    When someone signs up using any team member&apos;s referral link, they will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-950">
                        <th className="py-3 px-4">Referrer Name</th>
                        <th className="py-3 px-4">New Signup Name</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs">
                      {teamLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-900/60 transition">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-white block">{lead.referrerName}</span>
                            <span className="text-[10px] font-mono text-teal-300">
                              {lead.referrerId}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-slate-100 block">
                              {lead.newSignupName}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {lead.newSignupId}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase inline-block ${
                                lead.isActive
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                              }`}
                            >
                              {lead.statusLabel}
                            </span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">
                              {lead.statusNote}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-300 whitespace-nowrap">
                            {formatDisplayDateTime(lead.leadDateRaw)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* SECTION E: WITHDRAW OPTION (Goes to Admin Payment Approvals) */}
        {/* ============================================================ */}
        {activeSection === 'withdraw' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Withdraw Form */}
            <form
              onSubmit={handleSubmitCaptainWithdraw}
              className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">Captain Withdraw</h2>
                    <p className="text-xs text-slate-400">
                      Requests go directly to Admin Payment Approvals
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Balance
                  </span>
                  <span className="text-base font-mono font-black text-amber-300">
                    {totalCoinsEarned.toLocaleString()}
                  </span>
                </div>
              </div>

              {withdrawError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{withdrawError}</span>
                </div>
              )}

              {withdrawSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{withdrawSuccess}</span>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['bKash', 'Nagad'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setWithdrawMethod(m);
                      }}
                      className={`py-3 rounded-xl text-xs font-black uppercase border transition cursor-pointer ${
                        withdrawMethod === m
                          ? 'bg-pink-600/25 border-pink-400 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">
                  Withdraw Amount (Coins)
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, totalCoinsEarned)}
                  placeholder="Enter coins amount (e.g. 1000)"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-400 text-white font-mono text-sm outline-none"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[500, 1000, 2000, 5000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setWithdrawAmount(String(amt))}
                      disabled={amt > totalCoinsEarned}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-mono font-bold text-slate-200 cursor-pointer"
                    >
                      {amt}
                    </button>
                  ))}
                  {totalCoinsEarned > 0 && (
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(String(totalCoinsEarned))}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-xs font-mono font-bold cursor-pointer"
                    >
                      MAX ({totalCoinsEarned})
                    </button>
                  )}
                </div>
              </div>

              {/* bKash / Nagad Number */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">
                  {withdrawMethod} Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={`Enter ${withdrawMethod} mobile number`}
                    value={withdrawPhone}
                    onChange={(e) => setWithdrawPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-400 text-white font-mono text-sm outline-none"
                  />
                </div>
              </div>

              {/* Account Name */}
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1.5">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  placeholder="Account holder name"
                  value={withdrawAccountName}
                  onChange={(e) => setWithdrawAccountName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-400 text-white text-sm outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingWithdraw || totalCoinsEarned <= 0}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-95 disabled:opacity-40 text-slate-950 font-black text-sm uppercase tracking-wide shadow-lg cursor-pointer transition active:scale-99"
              >
                {isSubmittingWithdraw
                  ? 'Submitting to Admin...'
                  : 'Submit Withdraw Request'}
              </button>
            </form>

            {/* Recent Captain Withdrawal Requests */}
            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-black text-white">Withdrawal Requests</h3>
                  <p className="text-xs text-slate-400">
                    Live status from Admin Payment Approvals
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-mono font-bold">
                  {debitHistoryList.length}
                </span>
              </div>

              {debitHistoryList.length === 0 ? (
                <div className="py-12 text-center bg-slate-950/60 rounded-2xl border border-slate-800">
                  <Clock className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">No withdrawal requests submitted yet.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {debitHistoryList.map((wd) => (
                    <div
                      key={wd.id}
                      className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black font-mono text-white">
                            {wd.amount.toLocaleString()} Coins
                          </span>
                          <span className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30 text-[10px] font-bold uppercase">
                            {wd.method}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-300 mt-1">
                          {wd.account} • <span className="text-amber-300">{wd.trxId}</span>
                        </p>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">{wd.date}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase inline-flex items-center gap-1 ${getStatusBadgeStyle(
                            wd.status
                          )}`}
                        >
                          {wd.status.toLowerCase() === 'accepted' ||
                          wd.status.toLowerCase() === 'approved' ? (
                            <CheckCircle className="w-3 h-3" />
                          ) : wd.status.toLowerCase() === 'rejected' ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{wd.status}</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* PART 3: NEW MEMBER ASSIGN (Full Page Table View)             */}
        {/* ============================================================ */}
        {activeSection === 'new_member_assign' && (
          <section className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2 flex-wrap">
                    <span>New Member Assign</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-mono">
                      {newMemberAssignRows.length}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Send WhatsApp SMS to newly assigned members and tap Done to move them to Total Team Members
                  </p>
                </div>
              </div>
            </div>

            {newMemberAssignRows.length === 0 ? (
              <div className="py-14 text-center bg-slate-950/60 rounded-2xl border border-slate-800">
                <UserPlus className="w-9 h-9 text-slate-500 mx-auto mb-2.5" />
                <p className="text-base font-black text-slate-200">No New Members Assigned</p>
                <p className="text-xs text-slate-500 mt-1">
                  New members assigned by Admin to {captainName} ({captainId}) will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-950">
                      <th className="py-3.5 px-4">STUDENT</th>
                      <th className="py-3.5 px-4">STUDENT ID</th>
                      <th className="py-3.5 px-4">WhatsApp</th>
                      <th className="py-3.5 px-4">STATUS</th>
                      <th className="py-3.5 px-4">WhatsApp sms</th>
                      <th className="py-3.5 px-4">Sms done</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-xs">
                    {newMemberAssignRows.map((row) => {
                      const waUrl = buildWhatsAppChatUrl(
                        row.phone,
                        row.name,
                        row.studentId,
                        captainName,
                        row.countryCode
                      );
                      const isProcessing = completingAssignKey === row.rowKey;

                      return (
                        <tr key={row.rowKey} className="hover:bg-slate-900/60 transition">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-white block">{row.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                              Joined: {row.joinedDate}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-amber-300 whitespace-nowrap">
                            {row.studentId}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-200 whitespace-nowrap">
                            {row.phone}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase inline-block ${
                                row.isActive
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              }`}
                            >
                              {row.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {waUrl ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => playSound('click')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-500/40 text-xs font-bold transition cursor-pointer active:scale-95"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Sms</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => showToast(`No WhatsApp number saved for ${row.name}`)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 border border-slate-700 text-xs font-bold cursor-not-allowed"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Sms</span>
                              </button>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={isProcessing}
                              onClick={() => handleMarkNewMemberDone(row)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 text-xs font-black transition cursor-pointer active:scale-95 shadow-md"
                            >
                              <span>{isProcessing ? 'Moving...' : 'Done ✅'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

      </main>

      <CreateStudentIdModal
        isOpen={showCreateStudentModal}
        onClose={() => setShowCreateStudentModal(false)}
        defaultReferrerId={captainId}
        createdByLabel={`Sathi Captain (${captainId})`}
      />

      <PendingStudentsActivationModal
        isOpen={showPendingActivationModal}
        onClose={() => setShowPendingActivationModal(false)}
        actorLabel={`Sathi Captain (${captainId})`}
        usersList={users}
      />
    </div>
  );
};
