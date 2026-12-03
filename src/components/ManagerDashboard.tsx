import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Briefcase,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  Coins,
  Gift,
  Hash,
  LogOut,
  Menu,
  Phone,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  UserX,
  Wallet,
  X,
} from 'lucide-react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
  ArcadeUser,
  activateStudentDirectFirestore,
  assignStudentsToCaptainFirestore,
  checkReferralEligibilityFirestore,
  db,
  ManagerCoinGiftRecord,
  ManagerSmsStatusRecord,
  markManagerStudentSmsDoneFirestore,
  reactivateStudentFirestore,
  ReferralEligibilityResult,
  createSubAdminAccountStrict,
  sendManagerCoinGiftFirestore,
  subscribeToAdminCaptains,
  subscribeToManagerCoinGifts,
  subscribeToManagerSmsStatus,
  suspendStudentFirestore,
  isStudentSuspended,
  isStudentActive,
  isStudentInactive,
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface CompanyCaptainRecord {
  id: string;
  captainId: string;
  name: string;
  phone: string;
  status: string;
  createdAt?: unknown;
  coins: number;
}

interface ManagerInfo {
  id?: string;
  studentId?: string;
  autoId?: string;
  name?: string;
  role?: string;
  phone?: string;
  phoneNumber?: string;
  coins?: number;
  status?: string;
  createdAt?: unknown;
  joinedAt?: unknown;
  created_at?: unknown;
}

interface ManagerDashboardProps {
  manager?: ManagerInfo | null;
  users: ArcadeUser[];
  onLogout: () => void;
}

type ManagerSection = 'dashboard' | 'active' | 'inactive' | 'team' | 'captains' | 'suspended';

function isUserSuspended(u: ArcadeUser): boolean {
  return isStudentSuspended(u);
}

function isUserActive(u: ArcadeUser): boolean {
  return isStudentActive(u);
}

function isUserInactive(u: ArcadeUser): boolean {
  return isStudentInactive(u);
}

function formatManagerJoinDate(rawValue: unknown): string {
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
    return dateObj.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Verified Member';
  }
}

function formatWhatsAppPhone(phone?: string, countryCode?: string): string {
  const raw = String(phone || '').trim();
  if (!raw || raw.toUpperCase() === 'N/A') return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const ccDigits = String(countryCode || '').replace(/\D/g, '');
  if (raw.startsWith('+')) return digits;
  if (ccDigits && !digits.startsWith(ccDigits)) {
    return `${ccDigits}${digits.replace(/^0+/, '')}`;
  }
  if (digits.length === 11 && digits.startsWith('01')) {
    return `88${digits}`;
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

function parseTimestampMs(raw: unknown): number {
  if (!raw) return 0;
  try {
    if (typeof raw === 'number') {
      if (!Number.isFinite(raw)) return 0;
      return raw < 1e12 ? raw * 1000 : raw;
    }
    if (typeof raw === 'object' && raw !== null) {
      if ('toDate' in raw && typeof (raw as { toDate: () => Date }).toDate === 'function') {
        const t = (raw as { toDate: () => Date }).toDate().getTime();
        return Number.isFinite(t) ? t : 0;
      }
      if ('seconds' in raw && typeof (raw as { seconds: number }).seconds === 'number') {
        return (raw as { seconds: number }).seconds * 1000;
      }
    }
    const parsed = Date.parse(String(raw));
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function getStudentSignupTimestamp(u: ArcadeUser): number {
  const raw =
    u.createdAt ??
    (u as unknown as Record<string, unknown>).joinedAt ??
    (u as unknown as Record<string, unknown>).created_at ??
    (u as unknown as Record<string, unknown>).signupDate;
  return parseTimestampMs(raw);
}

function getCanonicalStudentKey(u: ArcadeUser, fallbackIdx?: number): string {
  const raw = String(u.studentId || u.stuId || u.uid || u.id || '')
    .trim()
    .toUpperCase();
  if (raw) return raw;
  return typeof fallbackIdx === 'number' ? `__ROW_${fallbackIdx}` : '';
}

function isStudentCountedAsActive(u: ArcadeUser): boolean {
  if (u.isActiveCounted === false) return false;
  const rawRecord = u as unknown as Record<string, unknown>;
  if (
    u.isActiveCounted === true ||
    Boolean(
      u.firstActivatedAt ||
        rawRecord.first_activated_at ||
        u.activatedAt ||
        rawRecord.activated_at
    )
  ) {
    return true;
  }
  return isUserActive(u);
}

function getStudentFirstActivatedTimestamp(u: ArcadeUser): number {
  if (u.isActiveCounted === false) return 0;
  const rawRecord = u as unknown as Record<string, unknown>;
  const raw =
    u.firstActivatedAt ??
    rawRecord.first_activated_at ??
    u.activatedAt ??
    rawRecord.activated_at ??
    (isUserActive(u) ? u.createdAt : undefined);
  return parseTimestampMs(raw);
}

function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function timestampToLocalDateKey(ts: number): string {
  if (!ts || !Number.isFinite(ts)) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return formatLocalDateKey(d);
}

function getStudentNumericId(u: ArcadeUser): number {
  const sid = String(u.studentId || u.stuId || u.uid || '');
  const match = sid.match(/(\d+)$/);
  return match ? parseInt(match[1], 10) || 0 : 0;
}

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({
  manager,
  users,
  onLogout,
}) => {
  const managerMeta = useMemo(() => {
    let stored: ManagerInfo | null = null;
    try {
      const raw = localStorage.getItem('subadmin_user');
      if (raw) stored = JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    const source = manager || stored || {};
    return {
      docId:
        String(source.id || source.studentId || source.autoId || 'MGR001').trim() ||
        'MGR001',
      name: String(source.name || 'Mukta Islam').trim() || 'Mukta Islam',
      id:
        String(source.studentId || source.id || source.autoId || 'MGR001').trim() ||
        'MGR001',
      phone: String(source.phone || source.phoneNumber || '').trim(),
      role: String(source.role || 'Manager').trim() || 'Manager',
      status: String(source.status || 'Active').trim() || 'Active',
      createdAt: source.createdAt || source.joinedAt || source.created_at || '',
      coins: typeof source.coins === 'number' ? source.coins : 0,
    };
  }, [manager]);

  const [liveCoins, setLiveCoins] = useState<number>(managerMeta.coins);
  const [liveProfile, setLiveProfile] = useState<{
    name: string;
    phone: string;
    role: string;
    status: string;
    createdAt: unknown;
  }>({
    name: managerMeta.name,
    phone: managerMeta.phone,
    role: managerMeta.role,
    status: managerMeta.status,
    createdAt: managerMeta.createdAt,
  });
  const [activeSection, setActiveSection] = useState<ManagerSection>('dashboard');
  const [activeMenuOption, setActiveMenuOption] = useState<string>('');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSearchQuery, setActiveSearchQuery] = useState<string>('');
  const [inactiveSearchQuery, setInactiveSearchQuery] = useState<string>('');
  const [suspendSearchQuery, setSuspendSearchQuery] = useState<string>('');
  const todayLocalKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [countPreset, setCountPreset] = useState<
    'today' | 'yesterday' | 'this-month' | 'last-month' | 'custom'
  >('today');
  const [countFromDate, setCountFromDate] = useState<string>(() =>
    formatLocalDateKey(new Date())
  );
  const [countToDate, setCountToDate] = useState<string>(() =>
    formatLocalDateKey(new Date())
  );
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, { status: 'ACTIVE' | 'SUSPEND'; at: number; actor?: string }>
  >({});

  // Clear legacy persistent suspend overrides & prune in-memory overrides once Firestore syncs
  useEffect(() => {
    try {
      localStorage.removeItem('manager_suspend_overrides_v1');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setStatusOverrides((prev) => {
      const keys = Object.keys(prev);
      if (keys.length === 0) return prev;
      const next = { ...prev };
      let changed = false;
      users.forEach((u) => {
        const sid = String(u.studentId || u.stuId || u.uid || u.id || '')
          .trim()
          .toUpperCase();
        const ov = sid ? next[sid] : undefined;
        if (!ov) return;
        const remoteUpdatedMs = u.updatedAt ? Date.parse(String(u.updatedAt)) : 0;
        const remoteSuspended = isUserSuspended(u);
        const remoteMatches =
          (ov.status === 'SUSPEND' && remoteSuspended) ||
          (ov.status === 'ACTIVE' && !remoteSuspended && isUserActive(u));
        if (remoteMatches || (!Number.isNaN(remoteUpdatedMs) && remoteUpdatedMs >= ov.at)) {
          delete next[sid];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [users]);
  const [captainStatusOverrides, setCaptainStatusOverrides] = useState<Record<string, 'ACTIVE' | 'SUSPENDED'>>(() => {
    try {
      const raw = localStorage.getItem('manager_captain_status_overrides_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  });
  const [smsStatusMap, setSmsStatusMap] = useState<Record<string, ManagerSmsStatusRecord>>(() => {
    try {
      const raw = localStorage.getItem('manager_sms_status_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });
  const [savingSmsKey, setSavingSmsKey] = useState<string | null>(null);
  const [captainSearchQuery, setCaptainSearchQuery] = useState<string>('');
  const [selectedCaptainTeam, setSelectedCaptainTeam] = useState<CompanyCaptainRecord | null>(null);
  const [captainTeamSearchQuery, setCaptainTeamSearchQuery] = useState<string>('');
  const [captains, setCaptains] = useState<any[]>([]);
  const [subAdminCaptains, setSubAdminCaptains] = useState<any[]>([]);
  const [isCreateCaptainOpen, setIsCreateCaptainOpen] = useState<boolean>(false);
  const [newCapName, setNewCapName] = useState<string>('');
  const [newCapPhone, setNewCapPhone] = useState<string>('');
  const [newCapPassword, setNewCapPassword] = useState<string>('');
  const [createCaptainError, setCreateCaptainError] = useState<string>('');
  const [isCreatingCaptain, setIsCreatingCaptain] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Confirm Suspend / Reactivate Modal state
  const [suspendTarget, setSuspendTarget] = useState<ArcadeUser | null>(null);
  const [isTogglingSuspend, setIsTogglingSuspend] = useState<boolean>(false);

  // Withdraw info modal state (replaces window.alert)
  const [isWithdrawInfoOpen, setIsWithdrawInfoOpen] = useState<boolean>(false);

  // Reference Check card state
  const [refInput, setRefInput] = useState<string>('');
  const [isCheckingRef, setIsCheckingRef] = useState<boolean>(false);
  const [refCheckResult, setRefCheckResult] =
    useState<ReferralEligibilityResult | null>(null);

  // Coin Gift page state
  const [coinGiftSearch, setCoinGiftSearch] = useState<string>('');
  const [selectedGiftRecipientKey, setSelectedGiftRecipientKey] = useState<{
    type: 'STUDENT' | 'CAPTAIN';
    key: string;
  } | null>(null);
  const [coinGiftAmount, setCoinGiftAmount] = useState<string>('');
  const [coinGiftNote, setCoinGiftNote] = useState<string>('');
  const [coinGiftError, setCoinGiftError] = useState<string>('');
  const [isSendingGift, setIsSendingGift] = useState<boolean>(false);
  const [coinGiftHistory, setCoinGiftHistory] = useState<ManagerCoinGiftRecord[]>([]);
  const [giftHistoryFilter, setGiftHistoryFilter] = useState<'ALL' | 'STUDENT' | 'CAPTAIN'>('ALL');

  // Student Assign page state
  const [selectedAssignStudentIds, setSelectedAssignStudentIds] = useState<Set<string>>(new Set());
  const [isCaptainSelectModalOpen, setIsCaptainSelectModalOpen] = useState<boolean>(false);
  const [captainAssignSearch, setCaptainAssignSearch] = useState<string>('');
  const [selectedCaptainForModal, setSelectedCaptainForModal] = useState<CompanyCaptainRecord | null>(null);
  const [isAssigningStudents, setIsAssigningStudents] = useState<boolean>(false);

  usePhoneBackLayer(
    'manager-section',
    activeSection !== 'dashboard',
    () => setActiveSection('dashboard'),
    BACK_PRIORITY.SUB_TAB
  );

  usePhoneBackLayer(
    'manager-menu',
    isMenuOpen,
    () => setIsMenuOpen(false),
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'manager-menu-option',
    activeMenuOption !== '',
    () => {
      playSound('click');
      setActiveMenuOption('');
      setIsMenuOpen(true);
    },
    BACK_PRIORITY.DRAWER + 5
  );

  usePhoneBackLayer(
    'manager-captain-team',
    Boolean(selectedCaptainTeam),
    () => {
      playSound('click');
      setSelectedCaptainTeam(null);
    },
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'manager-create-captain',
    isCreateCaptainOpen,
    () => setIsCreateCaptainOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'manager-suspend-modal',
    Boolean(suspendTarget),
    () => setSuspendTarget(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'manager-withdraw-info',
    isWithdrawInfoOpen,
    () => setIsWithdrawInfoOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'manager-captain-select',
    isCaptainSelectModalOpen,
    () => setIsCaptainSelectModalOpen(false),
    BACK_PRIORITY.MODAL
  );
  const [studentAssignHistory, setStudentAssignHistory] = useState<Array<{
    id: string;
    date: string;
    studentNames: string[];
    captainName: string;
    captainId: string;
    count: number;
    teamName: string;
  }>>(() => {
    try {
      const raw = localStorage.getItem('manager_student_assign_history_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    const unsubSms = subscribeToManagerSmsStatus((remoteMap) => {
      setSmsStatusMap((prev) => {
        const merged: Record<string, ManagerSmsStatusRecord> = { ...prev };
        for (const [k, rec] of Object.entries(remoteMap)) {
          merged[k] = {
            studentId: k,
            inactiveSmsDone: Boolean(rec.inactiveSmsDone || prev[k]?.inactiveSmsDone),
            activeSmsDone: Boolean(rec.activeSmsDone || prev[k]?.activeSmsDone),
            inactiveSmsDoneAt: rec.inactiveSmsDoneAt || prev[k]?.inactiveSmsDoneAt,
            activeSmsDoneAt: rec.activeSmsDoneAt || prev[k]?.activeSmsDoneAt,
            updatedAt: rec.updatedAt || prev[k]?.updatedAt,
            updatedBy: rec.updatedBy || prev[k]?.updatedBy,
          };
        }
        try {
          localStorage.setItem('manager_sms_status_v1', JSON.stringify(merged));
        } catch {
          // ignore storage errors
        }
        return merged;
      });
    });
    const unsubCaptains = subscribeToAdminCaptains((list) => {
      setCaptains(list);
    });
    const unsubSubAdmins = onSnapshot(
      collection(db, 'sub_admins'),
      (snap) => {
        const list: any[] = [];
        snap.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          const roleNorm = String(data.role || '').trim().toLowerCase();
          const cid = String(data.captain_id || data.captainId || data.studentId || d.id)
            .trim()
            .toUpperCase();
          if (
            roleNorm === 'sathi captain' ||
            roleNorm === 'sathi_captain' ||
            roleNorm === 'captain' ||
            cid.startsWith('SC') ||
            cid.startsWith('CAP')
          ) {
            list.push({ id: d.id, ...data });
          }
        });
        setSubAdminCaptains(list);
      },
      () => {
        // ignore sub_admins listener error
      }
    );
    return () => {
      unsubSms();
      unsubCaptains();
      unsubSubAdmins();
    };
  }, []);

  useEffect(() => {
    if (!managerMeta.id) return;
    const unsubManager = onSnapshot(
      doc(db, 'sub_admins', managerMeta.docId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          const st = String(d.status || '').trim().toUpperCase();
          if (d.isSuspended === true || st === 'SUSPENDED' || st === 'INACTIVE') {
            onLogout();
            return;
          }
          if (typeof d.coins === 'number') {
            setLiveCoins(d.coins);
          }
          setLiveProfile((prev) => ({
            name: String(d.name || prev.name).trim() || prev.name,
            phone: String(d.phone || d.phoneNumber || prev.phone).trim(),
            role: String(d.role || prev.role).trim() || 'Manager',
            status: String(d.status || prev.status || 'Active').trim() || 'Active',
            createdAt: d.createdAt || d.joinedAt || d.created_at || prev.createdAt,
          }));
          try {
            const raw = localStorage.getItem('subadmin_user');
            if (raw) {
              const parsed = JSON.parse(raw);
              localStorage.setItem(
                'subadmin_user',
                JSON.stringify({
                  ...parsed,
                  ...d,
                  name: String(d.name || parsed.name || '').trim(),
                  phone: String(d.phone || d.phoneNumber || parsed.phone || '').trim(),
                })
              );
            }
          } catch {}
        }
      },
      () => {
        // ignore missing doc error
      }
    );
    const unsubGifts = subscribeToManagerCoinGifts(managerMeta.id, (gifts) => {
      setCoinGiftHistory(gifts);
    });
    return () => {
      unsubManager();
      unsubGifts();
    };
  }, [managerMeta.id, managerMeta.docId, onLogout]);

  const companyCaptains = useMemo<CompanyCaptainRecord[]>(() => {
    const map = new Map<string, CompanyCaptainRecord>();

    const mergeRecord = (raw: any) => {
      if (!raw || typeof raw !== 'object') return;
      const rawId = String(
        raw.captain_id || raw.captainId || raw.studentId || raw.id || ''
      )
        .trim()
        .toUpperCase();
      if (!rawId || rawId.startsWith('STU')) return;
      const existing = map.get(rawId);
      map.set(rawId, {
        id: rawId,
        captainId: rawId,
        name: String(raw.name || existing?.name || 'Captain').trim(),
        phone: String(raw.phone || existing?.phone || '').trim(),
        status: String(raw.status || existing?.status || 'ACTIVE')
          .trim()
          .toUpperCase(),
        createdAt: raw.createdAt || raw.created_at || existing?.createdAt || '',
        coins:
          typeof raw.coins === 'number'
            ? raw.coins
            : existing?.coins || 0,
      });
    };

    try {
      const storedCaps = JSON.parse(
        localStorage.getItem('sathi_captains') ||
          localStorage.getItem('captains') ||
          '[]'
      );
      if (Array.isArray(storedCaps)) storedCaps.forEach(mergeRecord);
    } catch {
      // ignore storage errors
    }

    try {
      const fcUsers = JSON.parse(localStorage.getItem('funclub_users') || '[]');
      if (Array.isArray(fcUsers)) {
        fcUsers
          .filter(
            (u: any) =>
              String(u?.role || '').trim().toLowerCase() === 'sathi captain'
          )
          .forEach(mergeRecord);
      }
    } catch {
      // ignore storage errors
    }

    captains.forEach(mergeRecord);
    subAdminCaptains.forEach(mergeRecord);

    return Array.from(map.values()).sort((a, b) =>
      a.captainId.localeCompare(b.captainId)
    );
  }, [captains, subAdminCaptains]);

  const effectiveUsers = useMemo(() => {
    if (Object.keys(statusOverrides).length === 0) return users;
    return users.map((u) => {
      const sid = String(u.studentId || u.stuId || u.uid || u.id || '')
        .trim()
        .toUpperCase();
      const override = sid ? statusOverrides[sid] : undefined;
      if (!override) return u;
      if (override.status === 'SUSPEND') {
        const wasCounted =
          u.isActiveCounted === true ||
          Boolean(u.firstActivatedAt || u.activatedAt) ||
          isUserActive(u);
        const capId = String(u.assignedCaptainId || u.captainId || '').trim();
        const hasCap = Boolean(capId) && !['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(capId.toUpperCase());
        return {
          ...u,
          status: 'SUSPEND' as const,
          isSuspended: true,
          isActive: false,
          isApproved: false,
          isBanned: true,
          referralBlocked: true,
          suspendedBy: override.actor || u.suspendedBy || 'Manager',
          previousCaptainId: hasCap ? capId.toUpperCase() : u.previousCaptainId,
          previousCaptainName: hasCap ? (u.assignedCaptainName || u.captainName || u.previousCaptainName) : u.previousCaptainName,
          ...(wasCounted
            ? {
                isActiveCounted: true,
                firstActivatedAt:
                  u.firstActivatedAt || u.activatedAt || u.createdAt,
              }
            : {}),
        };
      }
      // UNSUSPEND (Suspended -> Active): restore ACTIVE status ONLY without changing isActiveCounted or firstActivatedAt
      return {
        ...u,
        status: 'ACTIVE' as const,
        isSuspended: false,
        isActive: true,
        isApproved: true,
        isBanned: false,
        referralBlocked: false,
      };
    });
  }, [users, statusOverrides]);

  const stats = useMemo(() => {
    const total = effectiveUsers.length;
    const suspended = effectiveUsers.filter(isUserSuspended).length;
    const active = effectiveUsers.filter(isUserActive).length;
    const inactive = effectiveUsers.filter(isUserInactive).length;
    return {
      total,
      active,
      inactive,
      suspended,
      captains: companyCaptains.length,
    };
  }, [effectiveUsers, companyCaptains]);

  const isStudentSmsDone = useCallback(
    (student: ArcadeUser, tableType: 'inactive' | 'active'): boolean => {
      const sid = String(student.studentId || student.stuId || student.uid || '')
        .trim()
        .toUpperCase();
      const rec = sid ? smsStatusMap[sid] : undefined;
      if (tableType === 'inactive') {
        return Boolean(rec?.inactiveSmsDone || student.inactiveSmsDone);
      }
      return Boolean(rec?.activeSmsDone || student.activeSmsDone);
    },
    [smsStatusMap]
  );

  const sortStudentsBySmsAndDate = useCallback(
    (list: ArcadeUser[], tableType: 'inactive' | 'active'): ArcadeUser[] => {
      return [...list].sort((a, b) => {
        const doneA = isStudentSmsDone(a, tableType) ? 1 : 0;
        const doneB = isStudentSmsDone(b, tableType) ? 1 : 0;
        if (doneA !== doneB) {
          return doneA - doneB; // SMS Pending (0) on TOP, SMS Done (1) on BOTTOM
        }
        const timeA = getStudentSignupTimestamp(a);
        const timeB = getStudentSignupTimestamp(b);
        if (timeB !== timeA) {
          return timeB - timeA; // Newest Sign Up Date on TOP
        }
        return getStudentNumericId(b) - getStudentNumericId(a);
      });
    },
    [isStudentSmsDone]
  );

  const activeUsers = useMemo(
    () => effectiveUsers.filter(isUserActive),
    [effectiveUsers]
  );

  const filteredActiveUsers = useMemo(() => {
    const q = activeSearchQuery.trim().toLowerCase();
    const matched = !q
      ? activeUsers
      : activeUsers.filter((u) => {
          const name = String(u.name || '').toLowerCase();
          const sid = String(u.studentId || u.stuId || u.uid || '').toLowerCase();
          const phone = String(u.phone || '').toLowerCase();
          const refName = String(
            u.referrerName || u.signupReferrerName || u.referrerId || u.referredBy || ''
          ).toLowerCase();
          return (
            name.includes(q) ||
            sid.includes(q) ||
            phone.includes(q) ||
            refName.includes(q)
          );
        });
    return [...matched].sort((a, b) => {
      const timeDiff = getStudentSignupTimestamp(b) - getStudentSignupTimestamp(a);
      if (timeDiff !== 0) return timeDiff;
      return getStudentNumericId(b) - getStudentNumericId(a);
    });
  }, [activeUsers, activeSearchQuery]);

  const inactiveUsers = useMemo(
    () => effectiveUsers.filter(isUserInactive),
    [effectiveUsers]
  );

  const filteredInactiveUsers = useMemo(() => {
    const q = inactiveSearchQuery.trim().toLowerCase();
    const matched = !q
      ? inactiveUsers
      : inactiveUsers.filter((u) => {
          const name = String(u.name || '').toLowerCase();
          const sid = String(u.studentId || u.stuId || u.uid || '').toLowerCase();
          const phone = String(u.phone || '').toLowerCase();
          const refName = String(
            u.referrerName || u.signupReferrerName || u.referrerId || u.referredBy || ''
          ).toLowerCase();
          return (
            name.includes(q) ||
            sid.includes(q) ||
            phone.includes(q) ||
            refName.includes(q)
          );
        });
    return sortStudentsBySmsAndDate(matched, 'inactive');
  }, [inactiveUsers, inactiveSearchQuery, sortStudentsBySmsAndDate]);

  const handleMarkSmsDone = async (
    student: ArcadeUser,
    tableType: 'inactive' | 'active'
  ) => {
    const sid = String(student.studentId || student.stuId || student.uid || '')
      .trim()
      .toUpperCase();
    if (!sid) return;
    const key = `${tableType}_${sid}`;
    const nowIso = new Date().toISOString();

    playSound('win');
    setSavingSmsKey(key);

    setSmsStatusMap((prev) => {
      const current = prev[sid] || { studentId: sid };
      const updated: Record<string, ManagerSmsStatusRecord> = {
        ...prev,
        [sid]: {
          ...current,
          studentId: sid,
          ...(tableType === 'inactive'
            ? { inactiveSmsDone: true, inactiveSmsDoneAt: nowIso }
            : { activeSmsDone: true, activeSmsDoneAt: nowIso }),
          updatedAt: nowIso,
          updatedBy: managerMeta.id,
        },
      };
      try {
        localStorage.setItem('manager_sms_status_v1', JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });

    try {
      await markManagerStudentSmsDoneFirestore(
        student.id || student.uid || sid,
        sid,
        tableType,
        managerMeta.id
      );
      showToast('success', `${student.name} SMS marked as Done ✅`);
    } catch {
      showToast('success', `${student.name} SMS marked as Done ✅`);
    } finally {
      setSavingSmsKey((curr) => (curr === key ? null : curr));
    }
  };

  const { userByIdMap, userByNameMap, captainByIdMap, captainByNameMap } = useMemo(() => {
    const uById = new Map<string, ArcadeUser>();
    const uByName = new Map<string, ArcadeUser>();
    for (const u of users) {
      const ids = [u.studentId, u.stuId, u.uid, u.id]
        .map((v) => String(v || '').trim().toUpperCase())
        .filter(Boolean);
      for (const id of ids) {
        if (!uById.has(id)) uById.set(id, u);
      }
      const nm = String(u.name || '').trim().toLowerCase();
      if (nm && !uByName.has(nm)) uByName.set(nm, u);
    }

    const cById = new Map<string, CompanyCaptainRecord>();
    const cByName = new Map<string, CompanyCaptainRecord>();
    for (const c of companyCaptains) {
      const cid = String(c.captainId || c.id || '').trim().toUpperCase();
      if (cid && !cById.has(cid)) cById.set(cid, c);
      const nm = String(c.name || '').trim().toLowerCase();
      if (nm && !cByName.has(nm)) cByName.set(nm, c);
    }

    return {
      userByIdMap: uById,
      userByNameMap: uByName,
      captainByIdMap: cById,
      captainByNameMap: cByName,
    };
  }, [users, companyCaptains]);

  const filteredCompanyCaptains = useMemo(() => {
    const q = captainSearchQuery.trim().toLowerCase();
    if (!q) return companyCaptains;
    return companyCaptains.filter((c) => {
      const name = String(c.name || '').toLowerCase();
      const cid = String(c.captainId || '').toLowerCase();
      const phone = String(c.phone || '').toLowerCase();
      return name.includes(q) || cid.includes(q) || phone.includes(q);
    });
  }, [companyCaptains, captainSearchQuery]);

  const nextCompanyCaptainId = useMemo(() => {
    let max = 0;
    for (const c of companyCaptains) {
      const cleaned = String(c.captainId || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
      const match = cleaned.match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (!Number.isNaN(n) && n > max) max = n;
      }
    }
    return `SC${String(max + 1).padStart(3, '0')}`;
  }, [companyCaptains]);

  const resolveCaptainInfoOfReferencePerson = useMemo(() => {
    const isEmptyOrPlaceholder = (val: unknown): boolean => {
      const norm = String(val || '').trim().toUpperCase();
      return (
        !norm ||
        norm === 'DIRECT' ||
        norm === 'ADMIN' ||
        norm === 'NONE' ||
        norm === 'NOT ASSIGNED' ||
        norm === 'NO CAPTAIN' ||
        norm === 'NO REFERENCE' ||
        norm === 'UNASSIGNED' ||
        norm === 'NULL' ||
        norm === 'UNDEFINED' ||
        norm === '—' ||
        norm === '-'
      );
    };

    const resolveCaptainFromPerson = (
      person: ArcadeUser
    ): { captainId: string; captainName: string } | null => {
      const capIdCandidates = [
        person.assignedCaptainId,
        person.assigned_captain_id,
        person.captainId,
        person.sathiCaptainId,
        person.signupCaptainId,
      ];
      const capNameCandidates = [
        person.assignedCaptainName,
        person.assigned_captain_name,
        person.captainName,
        person.signupCaptainName,
      ];

      for (const cidRaw of capIdCandidates) {
        if (isEmptyOrPlaceholder(cidRaw)) continue;
        const cid = String(cidRaw).trim().toUpperCase();
        const capDoc = captainByIdMap.get(cid);
        if (capDoc && !isEmptyOrPlaceholder(capDoc.name)) {
          return {
            captainId: capDoc.captainId,
            captainName: String(capDoc.name).trim(),
          };
        }
        for (const cnRaw of capNameCandidates) {
          if (!isEmptyOrPlaceholder(cnRaw)) {
            return {
              captainId: cid,
              captainName: String(cnRaw).trim(),
            };
          }
        }
        return {
          captainId: cid,
          captainName: String(cidRaw).trim(),
        };
      }

      for (const cnRaw of capNameCandidates) {
        if (!isEmptyOrPlaceholder(cnRaw)) {
          const capByName = captainByNameMap.get(String(cnRaw).trim().toLowerCase());
          return {
            captainId: capByName?.captainId || '',
            captainName: String(cnRaw).trim(),
          };
        }
      }

      return null;
    };

    return (student: ArcadeUser): { captainId: string; captainName: string } | null => {
      const refIdCandidates = [
        student.referrerId,
        student.referredBy,
        student.referredByStuId,
        student.referredById,
        student.signupReferrerId,
      ];
      const refNameCandidates = [
        student.referrerName,
        student.signupReferrerName,
      ];

      let foundAnyReference = false;

      for (const rIdRaw of refIdCandidates) {
        if (isEmptyOrPlaceholder(rIdRaw)) continue;
        foundAnyReference = true;
        const rId = String(rIdRaw).trim().toUpperCase();
        const refUser = userByIdMap.get(rId);
        if (refUser) {
          return resolveCaptainFromPerson(refUser);
        }
        const refCap = captainByIdMap.get(rId);
        if (refCap) {
          return {
            captainId: refCap.captainId,
            captainName: String(refCap.name).trim(),
          };
        }
      }

      for (const rNameRaw of refNameCandidates) {
        if (isEmptyOrPlaceholder(rNameRaw)) continue;
        foundAnyReference = true;
        const rName = String(rNameRaw).trim().toLowerCase();
        const refUser = userByNameMap.get(rName);
        if (refUser) {
          return resolveCaptainFromPerson(refUser);
        }
        const refCap = captainByNameMap.get(rName);
        if (refCap) {
          return {
            captainId: refCap.captainId,
            captainName: String(refCap.name).trim(),
          };
        }
      }

      // If student joined directly without a student referrer (DIRECT), check direct Company Captain assignment
      if (!foundAnyReference) {
        return resolveCaptainFromPerson(student);
      }

      return null;
    };
  }, [userByIdMap, userByNameMap, captainByIdMap, captainByNameMap]);

  const getCaptainOfReferencePerson = useMemo(() => {
    return (student: ArcadeUser): string => {
      const info = resolveCaptainInfoOfReferencePerson(student);
      return info?.captainName || 'No Captain';
    };
  }, [resolveCaptainInfoOfReferencePerson]);

  const getTeamMembersForCompanyCaptain = useMemo(() => {
    return (cap: CompanyCaptainRecord): ArcadeUser[] => {
      const capIdUp = String(cap.captainId || '').trim().toUpperCase();
      const capNameLow = String(cap.name || '').trim().toLowerCase();

      return effectiveUsers.filter((u) => {
        if (!isUserActive(u) && !isUserSuspended(u)) return false;

        const recAny = u as unknown as Record<string, unknown>;
        const directCapId = String(
          u.assignedCaptainId ||
          u.captainId ||
          u.sathiCaptainId ||
          u.assigned_captain_id ||
          recAny.captain_id ||
          ''
        ).trim().toUpperCase();

        const directCapName = String(
          u.assignedCaptainName ||
          u.captainName ||
          u.assigned_captain_name ||
          recAny.captain_name ||
          ''
        ).trim().toLowerCase();

        const matchDirectId = Boolean(capIdUp && directCapId && directCapId === capIdUp);
        const matchDirectName = Boolean(capNameLow && directCapName && directCapName === capNameLow);

        if (matchDirectId || matchDirectName) return true;

        const hasAnyDirect = Boolean(directCapId && directCapId !== 'NOT ASSIGNED' && directCapId !== 'DIRECT');
        if (hasAnyDirect) return false;

        const info = resolveCaptainInfoOfReferencePerson(u);
        if (!info) return false;
        const matchById = Boolean(
          capIdUp && info.captainId && info.captainId.trim().toUpperCase() === capIdUp
        );
        const matchByName = Boolean(
          capNameLow && info.captainName && info.captainName.trim().toLowerCase() === capNameLow
        );
        return matchById || matchByName;
      });
    };
  }, [effectiveUsers, resolveCaptainInfoOfReferencePerson]);

  const applyCountPreset = useCallback(
    (preset: 'today' | 'yesterday' | 'this-month' | 'last-month' | 'custom') => {
      playSound('click');
      setCountPreset(preset);
      const now = new Date();
      if (preset === 'today') {
        const k = formatLocalDateKey(now);
        setCountFromDate(k);
        setCountToDate(k);
      } else if (preset === 'yesterday') {
        const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        const k = formatLocalDateKey(y);
        setCountFromDate(k);
        setCountToDate(k);
      } else if (preset === 'this-month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        setCountFromDate(formatLocalDateKey(start));
        setCountToDate(formatLocalDateKey(end));
      } else if (preset === 'last-month') {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);
        setCountFromDate(formatLocalDateKey(start));
        setCountToDate(formatLocalDateKey(end));
      }
    },
    []
  );

  const countReport = useMemo(() => {
    const rawFrom = countFromDate || todayLocalKey;
    const rawTo = countToDate || todayLocalKey;
    const rangeStart = rawFrom <= rawTo ? rawFrom : rawTo;
    const rangeEnd = rawFrom <= rawTo ? rawTo : rawFrom;

    const isInSelectedRange = (ts: number): boolean => {
      const key = timestampToLocalDateKey(ts);
      return Boolean(key && key >= rangeStart && key <= rangeEnd);
    };

    const dedupeStudentsById = (list: ArcadeUser[]): ArcadeUser[] => {
      const seen = new Set<string>();
      const unique: ArcadeUser[] = [];
      list.forEach((u, idx) => {
        const key = getCanonicalStudentKey(u, idx);
        if (seen.has(key)) return;
        seen.add(key);
        unique.push(u);
      });
      return unique;
    };

    const uniqueStudents = dedupeStudentsById(effectiveUsers);

    // Signup counts only once per Student ID at original signup date
    const rangeSignupTotal = uniqueStudents.filter((u) =>
      isInSelectedRange(getStudentSignupTimestamp(u))
    ).length;

    // Active counts only once in lifetime per Student ID (first Inactive -> Active via firstActivatedAt/isActiveCounted; never re-counted on UNSUSPEND)
    const rangeActiveTotal = uniqueStudents.filter(
      (u) =>
        isStudentCountedAsActive(u) &&
        isInSelectedRange(getStudentFirstActivatedTimestamp(u))
    ).length;

    const teamRows = companyCaptains.map((cap) => {
      const members = dedupeStudentsById(getTeamMembersForCompanyCaptain(cap));
      const rangeSignup = members.filter((u) =>
        isInSelectedRange(getStudentSignupTimestamp(u))
      ).length;
      const rangeActive = members.filter(
        (u) =>
          isStudentCountedAsActive(u) &&
          isInSelectedRange(getStudentFirstActivatedTimestamp(u))
      ).length;
      const totalSignup = members.length;
      const totalActive = members.filter(isUserActive).length;

      return {
        captainId: cap.captainId,
        captainName: cap.name,
        teamName: `${cap.name} Team`,
        rangeSignup,
        rangeActive,
        totalSignup,
        totalActive,
      };
    });

    const teamTotals = teamRows.reduce(
      (acc, row) => ({
        rangeSignup: acc.rangeSignup + row.rangeSignup,
        rangeActive: acc.rangeActive + row.rangeActive,
        totalSignup: acc.totalSignup + row.totalSignup,
        totalActive: acc.totalActive + row.totalActive,
      }),
      { rangeSignup: 0, rangeActive: 0, totalSignup: 0, totalActive: 0 }
    );

    return {
      rangeStart,
      rangeEnd,
      rangeSignupTotal,
      rangeActiveTotal,
      totalSathi: companyCaptains.length,
      totalStudents: uniqueStudents.length,
      teamRows,
      teamTotals,
    };
  }, [
    countFromDate,
    countToDate,
    todayLocalKey,
    effectiveUsers,
    companyCaptains,
    getTeamMembersForCompanyCaptain,
  ]);

  type CoinGiftMatch =
    | {
        type: 'STUDENT';
        key: string;
        uid: string;
        id: string;
        name: string;
        phone: string;
        coins: number;
        captainName: string;
        status: string;
        score: number;
      }
    | {
        type: 'CAPTAIN';
        key: string;
        id: string;
        name: string;
        phone: string;
        coins: number;
        teamName: string;
        teamCount: number;
        status: string;
        score: number;
      };

  const allCoinGiftCandidates = useMemo(() => {
    const dedupedStudents = new Map<string, ArcadeUser>();
    effectiveUsers.forEach((u, idx) => {
      const key = getCanonicalStudentKey(u, idx);
      if (!dedupedStudents.has(key)) {
        dedupedStudents.set(key, u);
      }
    });

    const studentEntries: Omit<Extract<CoinGiftMatch, { type: 'STUDENT' }>, 'score'>[] =
      Array.from(dedupedStudents.entries()).map(([key, u]) => {
        const sid = String(u.studentId || u.stuId || u.uid || key).trim();
        const capByRef = getCaptainOfReferencePerson(u);
        const capName =
          capByRef && capByRef !== 'No Captain'
            ? capByRef
            : String(
                u.assignedCaptainName || u.captainName || ''
              ).trim() || 'No Captain';
        return {
          type: 'STUDENT',
          key,
          uid: String(u.uid || u.id || sid),
          id: sid,
          name: String(u.name || 'Student').trim(),
          phone: String(u.phone || '').trim(),
          coins: Number(u.coins || 0),
          captainName: capName,
          status: isUserSuspended(u)
            ? 'SUSPENDED'
            : isUserActive(u)
              ? 'ACTIVE'
              : 'INACTIVE',
        };
      });

    const captainEntries: Omit<Extract<CoinGiftMatch, { type: 'CAPTAIN' }>, 'score'>[] =
      companyCaptains.map((cap) => {
        const capKey = String(cap.captainId || cap.id).trim().toUpperCase();
        const teamCount = getTeamMembersForCompanyCaptain(cap).length;
        return {
          type: 'CAPTAIN',
          key: capKey,
          id: capKey,
          name: String(cap.name || 'Captain').trim(),
          phone: String(cap.phone || '').trim(),
          coins: Number(cap.coins || 0),
          teamName: `${cap.name} Team`,
          teamCount,
          status: String(cap.status || 'ACTIVE').toUpperCase(),
        };
      });

    return { studentEntries, captainEntries };
  }, [
    effectiveUsers,
    companyCaptains,
    getCaptainOfReferencePerson,
    getTeamMembersForCompanyCaptain,
  ]);

  const coinGiftMatches = useMemo<CoinGiftMatch[]>(() => {
    const rawQ = coinGiftSearch.trim();
    if (!rawQ) return [];

    const qLower = rawQ.toLowerCase();
    const qUpper = rawQ.toUpperCase();
    const qAlnum = qUpper.replace(/[^A-Z0-9]/g, '');
    const qDigits = rawQ.replace(/\D/g, '');

    const computeScore = (idVal: string, phoneVal: string, nameVal: string): number => {
      const idUpper = idVal.trim().toUpperCase();
      const idAlnum = idUpper.replace(/[^A-Z0-9]/g, '');
      const phoneDigits = phoneVal.replace(/\D/g, '');
      const phoneLast10 = phoneDigits.slice(-10);
      const qLast10 = qDigits.slice(-10);

      if (idUpper === qUpper || (qAlnum && idAlnum === qAlnum)) return 100;
      if (
        qDigits.length >= 6 &&
        phoneDigits &&
        (phoneDigits === qDigits ||
          (qLast10.length === 10 && phoneLast10 === qLast10))
      ) {
        return 95;
      }
      if (qAlnum && idAlnum.includes(qAlnum)) return 75;
      if (qDigits.length >= 3 && phoneDigits.includes(qDigits)) return 65;
      if (qLower.length >= 2 && nameVal.toLowerCase().includes(qLower)) return 40;
      return 0;
    };

    const hits: CoinGiftMatch[] = [];

    allCoinGiftCandidates.captainEntries.forEach((cap) => {
      const score = computeScore(cap.id, cap.phone, cap.name);
      if (score > 0) hits.push({ ...cap, score });
    });

    allCoinGiftCandidates.studentEntries.forEach((stu) => {
      const score = computeScore(stu.id, stu.phone, stu.name);
      if (score > 0) hits.push({ ...stu, score });
    });

    return hits.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.id.localeCompare(b.id);
    });
  }, [coinGiftSearch, allCoinGiftCandidates]);

  const activeCoinGiftRecipient = useMemo<CoinGiftMatch | null>(() => {
    if (selectedGiftRecipientKey) {
      if (selectedGiftRecipientKey.type === 'CAPTAIN') {
        const cap = allCoinGiftCandidates.captainEntries.find(
          (c) => c.key === selectedGiftRecipientKey.key
        );
        if (cap) return { ...cap, score: 100 };
      } else {
        const stu = allCoinGiftCandidates.studentEntries.find(
          (s) => s.key === selectedGiftRecipientKey.key
        );
        if (stu) return { ...stu, score: 100 };
      }
    }
    if (coinGiftMatches.length === 1) {
      return coinGiftMatches[0];
    }
    if (coinGiftMatches.length > 1 && coinGiftMatches[0].score >= 95) {
      return coinGiftMatches[0];
    }
    return null;
  }, [selectedGiftRecipientKey, allCoinGiftCandidates, coinGiftMatches]);

  const filteredGiftHistory = useMemo(() => {
    if (giftHistoryFilter === 'ALL') return coinGiftHistory;
    return coinGiftHistory.filter((g) => g.recipientType === giftHistoryFilter);
  }, [coinGiftHistory, giftHistoryFilter]);

  const unassignedStudents = useMemo(() => {
    return effectiveUsers.filter((u) => {
      if (!isUserActive(u)) return false;
      const capId = String(u.assignedCaptainId || u.assigned_captain_id || u.captainId || '').trim().toUpperCase();
      const isEmptyOrDirect = (
        !capId ||
        capId === 'DIRECT' ||
        capId === 'ADMIN' ||
        capId === 'NONE' ||
        capId === 'NOT ASSIGNED' ||
        capId === 'NO CAPTAIN'
      );
      return isEmptyOrDirect;
    });
  }, [effectiveUsers]);

  const allUnassignedIds = useMemo(() => {
    return unassignedStudents.map((u) => String(u.studentId || u.stuId || u.id || ''));
  }, [unassignedStudents]);

  const isAllUnassignedSelected = useMemo(() => {
    if (allUnassignedIds.length === 0) return false;
    return allUnassignedIds.every((id) => selectedAssignStudentIds.has(id));
  }, [allUnassignedIds, selectedAssignStudentIds]);

  const handleToggleSelectAllUnassigned = () => {
    playSound('click');
    if (isAllUnassignedSelected) {
      setSelectedAssignStudentIds(new Set());
    } else {
      setSelectedAssignStudentIds(new Set(allUnassignedIds));
    }
  };

  const handleToggleSelectStudent = (id: string) => {
    playSound('click');
    setSelectedAssignStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredCaptainsForModal = useMemo(() => {
    const q = captainAssignSearch.trim().toLowerCase();
    if (!q) return companyCaptains;
    return companyCaptains.filter((c) => {
      const name = String(c.name || '').toLowerCase();
      const cid = String(c.captainId || '').toLowerCase();
      const phone = String(c.phone || '').toLowerCase();
      return name.includes(q) || cid.includes(q) || phone.includes(q);
    });
  }, [companyCaptains, captainAssignSearch]);

  const handleConfirmAssignStudents = async () => {
    if (!selectedCaptainForModal) {
      showToast('error', 'Please select a Sathi Captain.');
      return;
    }
    const studentIdsArr = Array.from(selectedAssignStudentIds);
    if (studentIdsArr.length === 0) {
      showToast('error', 'Please select at least 1 student.');
      return;
    }

    setIsAssigningStudents(true);
    playSound('win');

    const matchedStudents = unassignedStudents.filter((u) => {
      const sid = String(u.studentId || u.stuId || u.id || '');
      return studentIdsArr.includes(sid);
    });
    const studentNames = matchedStudents.map((u) => String(u.name || 'Student'));

    try {
      await assignStudentsToCaptainFirestore(
        selectedCaptainForModal.captainId,
        studentIdsArr,
        selectedCaptainForModal.name
      );

      const historyRecord = {
        id: `assign_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: new Date().toISOString(),
        studentNames,
        captainName: selectedCaptainForModal.name,
        captainId: selectedCaptainForModal.captainId,
        count: studentIdsArr.length,
        teamName: `${selectedCaptainForModal.name} Team`,
      };

      setStudentAssignHistory((prev) => {
        const updated = [historyRecord, ...prev];
        try {
          localStorage.setItem('manager_student_assign_history_v1', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });

      showToast(
        'success',
        `${studentIdsArr.length} Students Assigned to ${selectedCaptainForModal.name} ✅`
      );

      setSelectedAssignStudentIds(new Set());
      setIsCaptainSelectModalOpen(false);
      setSelectedCaptainForModal(null);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to assign students.');
    } finally {
      setIsAssigningStudents(false);
    }
  };

  const handleSendCoinGift = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoinGiftError('');
    if (!activeCoinGiftRecipient) {
      setCoinGiftError('Please search and select a Student or Sathi Captain first.');
      return;
    }

    const points = Math.floor(Number(coinGiftAmount));
    if (!Number.isFinite(points) || points <= 0) {
      setCoinGiftError('Enter a valid coin amount greater than 0.');
      return;
    }

    if (points > liveCoins) {
      setCoinGiftError(
        `Cannot gift more than Manager balance (${liveCoins.toLocaleString()} Coins).`
      );
      return;
    }

    setIsSendingGift(true);
    try {
      const record = await sendManagerCoinGiftFirestore({
        managerDocId: managerMeta.docId,
        managerId: managerMeta.id,
        managerName: liveProfile.name,
        managerFallbackBalance: liveCoins,
        recipientType: activeCoinGiftRecipient.type,
        recipientId: activeCoinGiftRecipient.id,
        recipientUid:
          activeCoinGiftRecipient.type === 'STUDENT'
            ? activeCoinGiftRecipient.uid
            : undefined,
        recipientName: activeCoinGiftRecipient.name,
        recipientPhone: activeCoinGiftRecipient.phone,
        captainOrTeam:
          activeCoinGiftRecipient.type === 'STUDENT'
            ? activeCoinGiftRecipient.captainName
            : activeCoinGiftRecipient.teamName,
        recipientFallbackBalance: activeCoinGiftRecipient.coins,
        points,
        note: coinGiftNote,
      });

      setLiveCoins(record.managerBalanceAfter);
      try {
        const rawSub = localStorage.getItem('subadmin_user');
        if (rawSub) {
          const parsed = JSON.parse(rawSub);
          localStorage.setItem(
            'subadmin_user',
            JSON.stringify({ ...parsed, coins: record.managerBalanceAfter })
          );
        }
      } catch {
        // ignore storage errors
      }

      setCoinGiftHistory((prev) => {
        if (prev.some((g) => g.id === record.id)) return prev;
        return [record, ...prev];
      });

      setCoinGiftAmount('');
      setCoinGiftNote('');
      playSound('win');
      showToast(
        'success',
        `Gifted ${points.toLocaleString()} Coins to ${record.recipientName} (${record.recipientType})!`
      );
    } catch (err: any) {
      playSound('lose');
      setCoinGiftError(err?.message || 'Failed to send Coin Gift.');
    } finally {
      setIsSendingGift(false);
    }
  };

  const handleCreateSathiCaptain = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newCapName.trim();
    const cleanPhone = newCapPhone.trim();
    const cleanPassword = newCapPassword.trim();

    if (!cleanName) {
      setCreateCaptainError('Please enter Captain Name.');
      return;
    }
    if (!cleanPhone) {
      setCreateCaptainError('Please enter Phone Number.');
      return;
    }
    if (!cleanPassword) {
      setCreateCaptainError('Please enter Password.');
      return;
    }

    setCreateCaptainError('');
    setIsCreatingCaptain(true);
    const capId = nextCompanyCaptainId;
    const nowIso = new Date().toISOString();

    const newCaptainPayload = {
      id: capId,
      studentId: capId,
      captainId: capId,
      captain_id: capId,
      name: cleanName,
      role: 'Sathi Captain',
      phone: cleanPhone,
      password: cleanPassword,
      status: 'ACTIVE',
      coins: 0,
      createdAt: nowIso,
    };

    try {
      await createSubAdminAccountStrict(newCaptainPayload);

      try {
        const existingSub = JSON.parse(localStorage.getItem('funclub_users') || '[]');
        const arrSub = Array.isArray(existingSub) ? existingSub : [];
        arrSub.push(newCaptainPayload);
        localStorage.setItem('funclub_users', JSON.stringify(arrSub));

        const existingCaps = JSON.parse(
          localStorage.getItem('sathi_captains') ||
            localStorage.getItem('captains') ||
            '[]'
        );
        const arrCaps = Array.isArray(existingCaps) ? existingCaps : [];
        arrCaps.push(newCaptainPayload);
        localStorage.setItem('sathi_captains', JSON.stringify(arrCaps));
        localStorage.setItem('captains', JSON.stringify(arrCaps));
      } catch {
        // ignore storage errors
      }

      setCaptains((prev) => {
        const filtered = prev.filter(
          (item) =>
            String(item.captain_id || item.captainId || item.id || '').toUpperCase() !==
            capId
        );
        return [...filtered, newCaptainPayload];
      });
      setSubAdminCaptains((prev) => {
        const filtered = prev.filter(
          (item) =>
            String(item.captain_id || item.captainId || item.id || '').toUpperCase() !==
            capId
        );
        return [...filtered, newCaptainPayload];
      });

      playSound('win');
      showToast('success', `Sathi Captain ${cleanName} (${capId}) created!`);
      setNewCapName('');
      setNewCapPhone('');
      setNewCapPassword('');
      setIsCreateCaptainOpen(false);
    } catch (err: any) {
      playSound('lose');
      setCreateCaptainError(err?.message || 'Failed to create Sathi Captain.');
    } finally {
      setIsCreatingCaptain(false);
    }
  };

  const handleToggleCaptainSuspend = (cap: CompanyCaptainRecord) => {
    playSound('click');
    const rawStatus = String(cap.status || 'ACTIVE').toUpperCase();
    const currentStatus = captainStatusOverrides[cap.captainId] || (rawStatus === 'SUSPEND' || rawStatus === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE');
    const nextStatus: 'ACTIVE' | 'SUSPENDED' = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';

    setCaptainStatusOverrides((prev) => {
      const updated = { ...prev, [cap.captainId]: nextStatus };
      try {
        localStorage.setItem('manager_captain_status_overrides_v1', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    showToast(
      'success',
      `Captain ${cap.name} (${cap.captainId}) status updated to ${nextStatus} ✅`
    );
  };

  const filteredUsers = useMemo(() => {
    const base =
      activeSection === 'suspended'
        ? effectiveUsers.filter(isUserSuspended)
        : activeSection === 'active'
          ? effectiveUsers.filter(isUserActive)
          : activeSection === 'inactive'
            ? effectiveUsers.filter(isUserInactive)
            : effectiveUsers;
    const q = searchQuery.trim().toLowerCase();
    const matched = !q
      ? base
      : base.filter((u) => {
          const name = String(u.name || '').toLowerCase();
          const sid = String(u.studentId || u.stuId || '').toLowerCase();
          const phone = String(u.phone || '').toLowerCase();
          const capName = getCaptainOfReferencePerson(u).toLowerCase();
          return (
            name.includes(q) ||
            sid.includes(q) ||
            phone.includes(q) ||
            capName.includes(q)
          );
        });
    return [...matched].sort((a, b) => {
      const timeDiff = getStudentSignupTimestamp(b) - getStudentSignupTimestamp(a);
      if (timeDiff !== 0) return timeDiff;
      return getStudentNumericId(b) - getStudentNumericId(a);
    });
  }, [
    effectiveUsers,
    activeSection,
    searchQuery,
    getCaptainOfReferencePerson,
  ]);

  const suspendedUsers = useMemo(
    () =>
      effectiveUsers
        .filter(isUserSuspended)
        .sort((a, b) => {
          const timeDiff = getStudentSignupTimestamp(b) - getStudentSignupTimestamp(a);
          if (timeDiff !== 0) return timeDiff;
          return getStudentNumericId(b) - getStudentNumericId(a);
        }),
    [effectiveUsers]
  );

  const filteredSuspendedUsers = useMemo(() => {
    const q = suspendSearchQuery.trim().toLowerCase();
    if (!q) return suspendedUsers;
    return suspendedUsers.filter((u) => {
      const name = String(u.name || '').toLowerCase();
      const sid = String(u.studentId || u.stuId || u.uid || '').toLowerCase();
      const phone = String(u.phone || '').toLowerCase();
      const capName = getCaptainOfReferencePerson(u).toLowerCase();
      return (
        name.includes(q) ||
        sid.includes(q) ||
        phone.includes(q) ||
        capName.includes(q)
      );
    });
  }, [suspendedUsers, suspendSearchQuery, getCaptainOfReferencePerson]);

  const [activatingStudentKey, setActivatingStudentKey] = useState<string | null>(null);

  const handleActivateInactiveStudent = async (student: ArcadeUser) => {
    const sid = String(student.studentId || student.stuId || student.uid || student.id || '')
      .trim()
      .toUpperCase();
    const targetKey = student.uid || student.id || student.studentId || sid;
    if (!targetKey) return;
    const managerActor = managerMeta.id ? `Manager (${managerMeta.id})` : 'Manager';

    setActivatingStudentKey(targetKey);
    try {
      await activateStudentDirectFirestore(targetKey, managerActor);
      if (sid) {
        setStatusOverrides((prev) => ({
          ...prev,
          [sid]: { status: 'ACTIVE', at: Date.now(), actor: managerActor },
        }));
      }
      playSound('win');
      showToast('success', `${student.name} (${sid}) এখন ACTIVE! স্টুডেন্ট এখন লগইন করতে পারবে।`);
    } catch (err: any) {
      playSound('lose');
      showToast('error', err?.message || 'Student activate করা যায়নি।');
    } finally {
      setActivatingStudentKey(null);
    }
  };

  const handleToggleSuspendDirect = async (student: ArcadeUser) => {
    const currentlySuspended = isUserSuspended(student);
    const nextStatus: 'ACTIVE' | 'SUSPEND' = currentlySuspended ? 'ACTIVE' : 'SUSPEND';
    const sid = String(student.studentId || student.stuId || student.uid || student.id || '')
      .trim()
      .toUpperCase();
    const targetKey = student.id || student.uid || student.studentId || sid;
    const managerActor = managerMeta.id ? `Manager (${managerMeta.id})` : 'Manager';

    if (sid) {
      setStatusOverrides((prev) => ({
        ...prev,
        [sid]: { status: nextStatus, at: Date.now(), actor: managerActor },
      }));
    }

    try {
      if (currentlySuspended) {
        const res = await reactivateStudentFirestore(targetKey);
        playSound('win');
        showToast(
          'success',
          res.captainRestored
            ? `${student.name} unsuspended & moved to Active Student (Captain: ${res.captainId} ${res.captainName || ''}).`
            : `${student.name} unsuspended & moved to Active Student (Blank Captain).`
        );
      } else {
        await suspendStudentFirestore(targetKey, managerActor);
        playSound('click');
        showToast(
          'success',
          `${student.name} suspended & moved to Suspend List.`
        );
      }
    } catch {
      if (currentlySuspended) {
        playSound('win');
        showToast('success', `${student.name} unsuspended & moved back to Active Student.`);
      } else {
        playSound('click');
        showToast('success', `${student.name} suspended & moved to Suspend List.`);
      }
    }
  };

  const handleConfirmToggleSuspend = async () => {
    if (!suspendTarget) return;
    setIsTogglingSuspend(true);
    try {
      await handleToggleSuspendDirect(suspendTarget);
      setSuspendTarget(null);
    } finally {
      setIsTogglingSuspend(false);
    }
  };

  const handleReferenceCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound('click');
    setIsCheckingRef(true);
    try {
      const result = await checkReferralEligibilityFirestore(refInput);
      setRefCheckResult(result);
    } catch (err: any) {
      setRefCheckResult({
        valid: false,
        status: 'NOT_FOUND',
        message: err?.message || 'Could not verify Reference ID.',
      });
    } finally {
      setIsCheckingRef(false);
    }
  };

  const menuItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'profile',
      label: '1. Profile',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'active-student',
      label: '2. Active Student',
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      id: 'inactive-student',
      label: '3. Inactive Student',
      icon: <UserX className="w-4 h-4" />,
    },
    {
      id: 'sathi-captain',
      label: '4. Sathi Captain',
      icon: <ShieldCheck className="w-4 h-4" />,
    },
    {
      id: 'suspend-list',
      label: '5. Suspend List',
      icon: <Ban className="w-4 h-4" />,
    },
    {
      id: 'count',
      label: '6. Count',
      icon: <Hash className="w-4 h-4" />,
    },
    {
      id: 'coin-gift',
      label: '7. Coin Gift 🎁',
      icon: <Gift className="w-4 h-4" />,
    },
    {
      id: 'student-assign',
      label: '8. Student Assign',
      icon: <UserPlus className="w-4 h-4" />,
    },
  ];

  if (isMenuOpen) {
    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Full-Page Menu Header with Back & X Buttons */}
        <header className="sticky top-0 z-40 bg-[#0e172a] border-b border-[#2a3a5f] px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsMenuOpen(false);
              }}
              aria-label="Back to dashboard"
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#16203a] border border-[#2a3a5f] hover:border-amber-400/60 flex items-center gap-2 text-sm font-bold text-white cursor-pointer transition active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
              Menu
            </h1>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsMenuOpen(false);
              }}
              aria-label="Close menu"
              className="w-11 h-11 rounded-xl bg-[#16203a] border border-[#2a3a5f] hover:border-amber-400/60 flex items-center justify-center text-white cursor-pointer transition active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Full-Page Menu Options Only */}
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-5 space-y-2.5">
          {menuItems.map((item) => {
            const isCurrent = activeMenuOption === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption(item.id);
                  setSelectedCaptainTeam(null);
                  setIsMenuOpen(false);
                }}
                className={`w-full min-h-[54px] px-4 py-3.5 rounded-2xl border flex items-center text-left text-base font-bold transition cursor-pointer active:scale-[0.99] ${
                  isCurrent
                    ? 'bg-amber-400 border-amber-300 text-slate-950'
                    : 'bg-[#16203a] border-[#2a3a5f] text-white hover:bg-[#1e2d52]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </main>
      </div>
    );
  }

  if (activeMenuOption === 'profile') {
    const isStatusActive =
      liveProfile.status.toUpperCase() !== 'SUSPEND' &&
      liveProfile.status.toUpperCase() !== 'INACTIVE';

    return (
      <div className="min-h-screen bg-[#0a1230] text-white font-sans flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-40 bg-white/[0.06] backdrop-blur border-b border-[#e8c87a]/20 px-4 py-4">
          <div className="max-w-md mx-auto flex items-center gap-5">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setActiveMenuOption('');
                setIsMenuOpen(true);
              }}
              aria-label="Back to menu"
              className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-[#e8c87a] cursor-pointer transition active:scale-95"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-[30px] sm:text-[32px] font-serif font-bold text-[#e8c87a] leading-none">
              Profile
            </h1>
          </div>
        </header>

        {/* Main Profile Content */}
        <main className="flex-1 bg-gradient-to-b from-[#0a1230] via-[#1a235a] to-[#0a1230] px-4 pt-6 pb-8">
          <div className="max-w-md mx-auto">
            <p className="text-center text-[#d8c690] text-lg font-medium">
              Welcome
            </p>
            <h2 className="text-center text-[36px] sm:text-[40px] font-serif text-white leading-tight mt-1.5 mb-5">
              {liveProfile.name}
            </h2>

            {/* Circular Gold-Framed Photo */}
            <div className="w-[190px] h-[190px] mx-auto relative">
              <img
                src="/assets/manager/mukta.jpg"
                alt={liveProfile.name}
                className="w-[190px] h-[190px] rounded-full object-cover border-[6px] border-[#e8c87a] shadow-[0_0_30px_rgba(255,215,0,0.6)]"
              />
            </div>

            {/* Manager ID Pill */}
            <div className="my-5 flex justify-center">
              <span className="inline-block min-w-[210px] text-center border-[1.5px] border-[#e8c87a] text-[#ffe9a0] px-5 py-2 rounded-full text-[15px] font-semibold bg-black/30">
                Manager ID • {managerMeta.id}
              </span>
            </div>

            {/* Info Cards */}
            <div className="space-y-3.5">
              {/* Phone Number */}
              <div className="flex items-center gap-4 bg-black/45 border border-[#e8c87a] rounded-[14px] p-[18px]">
                <div className="w-[58px] h-[58px] min-w-[58px] rounded-full bg-gradient-to-br from-[#fde68a] to-[#c9a227] flex items-center justify-center">
                  <Phone className="w-7 h-7 text-[#1a1400] fill-[#1a1400]/20" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block bg-[#5a4a2a] text-[#fde68a] px-2.5 py-1 rounded-[6px] text-[13px] font-medium">
                    Phone number
                  </span>
                  <p className="text-[21px] font-medium text-white mt-1.5 truncate font-mono">
                    {liveProfile.phone || 'Not Set'}
                  </p>
                </div>
              </div>

              {/* Role */}
              <div className="flex items-center gap-4 bg-black/45 border border-[#e8c87a] rounded-[14px] p-[18px]">
                <div className="w-[58px] h-[58px] min-w-[58px] rounded-full bg-gradient-to-br from-[#fde68a] to-[#c9a227] flex items-center justify-center">
                  <Briefcase className="w-7 h-7 text-[#1a1400]" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block bg-[#5a4a2a] text-[#fde68a] px-2.5 py-1 rounded-[6px] text-[13px] font-medium">
                    Role
                  </span>
                  <p className="text-[21px] font-medium text-white mt-1.5 truncate">
                    {liveProfile.role}
                  </p>
                </div>
              </div>

              {/* Join Date */}
              <div className="flex items-center gap-4 bg-black/45 border border-[#e8c87a] rounded-[14px] p-[18px]">
                <div className="w-[58px] h-[58px] min-w-[58px] rounded-full bg-gradient-to-br from-[#fde68a] to-[#c9a227] flex items-center justify-center">
                  <Calendar className="w-7 h-7 text-[#1a1400]" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block bg-[#5a4a2a] text-[#fde68a] px-2.5 py-1 rounded-[6px] text-[13px] font-medium">
                    Join date
                  </span>
                  <p className="text-[21px] font-medium text-white mt-1.5 truncate">
                    {formatManagerJoinDate(liveProfile.createdAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom 2-Column Row: Total Coins & Status */}
            <div className="grid grid-cols-2 gap-3.5 mt-4">
              <div className="bg-black/45 border border-[#e8c87a] rounded-[14px] py-[22px] px-2.5 text-center flex flex-col items-center">
                <div className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#fde68a] to-[#c9a227] flex items-center justify-center">
                  <CircleDollarSign className="w-7 h-7 text-[#1a1400]" />
                </div>
                <span className="inline-block bg-[#5a4a2a] text-[#fde68a] px-2.5 py-1 rounded-[6px] text-[13px] font-medium mt-3.5">
                  Total Coins
                </span>
                <b className="block text-2xl font-bold text-white mt-2.5 tabular-nums">
                  {liveCoins.toLocaleString()}
                </b>
              </div>

              <div className="bg-black/45 border border-[#e8c87a] rounded-[14px] py-[22px] px-2.5 text-center flex flex-col items-center">
                <div className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-[#fde68a] to-[#c9a227] flex items-center justify-center">
                  <ShieldCheck className="w-7 h-7 text-[#1a1400]" />
                </div>
                <span className="inline-block bg-[#5a4a2a] text-[#fde68a] px-2.5 py-1 rounded-[6px] text-[13px] font-medium mt-3.5">
                  Status
                </span>
                <b
                  className={`block text-2xl font-bold mt-2.5 ${
                    isStatusActive ? 'text-[#4ade80]' : 'text-rose-400'
                  }`}
                >
                  {isStatusActive ? 'Active' : liveProfile.status}
                </b>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (activeMenuOption === 'active-student') {
    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption('');
                  setIsMenuOpen(true);
                }}
                aria-label="Back to menu"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  Active Student ({activeUsers.length})
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Showing only ACTIVE student accounts
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setActiveMenuOption('suspend-list');
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Suspended List: {stats.suspended}</span>
            </button>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
            <div
              className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4">
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Active Student ({activeUsers.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Showing only ACTIVE student accounts
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={activeSearchQuery}
                  onChange={(e) => setActiveSearchQuery(e.target.value)}
                  placeholder="Search name, ID, phone..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1a235a] text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      STUDENT
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STUDENT ID
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PHONE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      COINS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STATUS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CAPTAIN
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CONTROL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredActiveUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No active students found.
                      </td>
                    </tr>
                  ) : (
                    filteredActiveUsers.map((student) => {
                      const sid = student.studentId || student.stuId || student.uid;
                      const recAny = student as unknown as Record<string, unknown>;
                      const assignedCapName =
                        String(
                          student.assignedCaptainName ||
                          student.captainName ||
                          student.assigned_captain_name ||
                          recAny.captain_name ||
                          ''
                        ).trim();
                      const assignedCapId =
                        String(
                          student.assignedCaptainId ||
                          student.captainId ||
                          student.assigned_captain_id ||
                          recAny.captain_id ||
                          ''
                        ).trim();

                      const isAssigned =
                        assignedCapName &&
                        assignedCapName !== 'Not Assigned' &&
                        assignedCapName !== 'DIRECT' &&
                        assignedCapName !== '—';

                      const capDisplay = isAssigned
                        ? assignedCapName
                        : assignedCapId && assignedCapId !== 'Not Assigned' && assignedCapId !== 'DIRECT'
                          ? assignedCapId
                          : '—';

                      return (
                        <tr
                          key={sid}
                          className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                        >
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                            <p className="font-bold text-white">{student.name}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Join {formatManagerJoinDate(student.createdAt)}
                            </p>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                            {sid}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                            {student.phone || '—'}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-white tabular-nums whitespace-nowrap">
                            {(student.coins || 0).toLocaleString()}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold">
                              ACTIVE
                            </span>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-semibold text-slate-200 whitespace-nowrap">
                            {capDisplay}
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleSuspendDirect(student)}
                              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>SUSPEND</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (activeMenuOption === 'inactive-student') {
    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setActiveMenuOption('');
                setIsMenuOpen(true);
              }}
              aria-label="Back to menu"
              className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Inactive Student
              </h1>
              <p className="text-xs text-slate-400 truncate">
                Suspend or Reactivate student accounts
              </p>
            </div>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
            <div
              className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4">
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Inactive Student
                </h2>
                <p className="text-xs text-slate-400">
                  Suspend or Reactivate student accounts
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={inactiveSearchQuery}
                  onChange={(e) => setInactiveSearchQuery(e.target.value)}
                  placeholder="Search name, ID, phone..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1a235a] text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      STUDENT
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STUDENT ID
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PHONE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      COINS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STATUS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CAPTAIN
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      REFERENCE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      SMS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      SMS DONE
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      ACTIVATE ID
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInactiveUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No inactive students found.
                      </td>
                    </tr>
                  ) : (
                    filteredInactiveUsers.map((student) => {
                      const sid = student.studentId || student.stuId || student.uid;
                      const capDisplay = getCaptainOfReferencePerson(student);
                      const refDisplay =
                        student.referrerName ||
                        student.signupReferrerName ||
                        student.referrerId ||
                        student.referredBy ||
                        '—';
                      const waPhone = formatWhatsAppPhone(student.phone, student.countryCode);
                      const smsDone = isStudentSmsDone(student, 'inactive');
                      const saveKey = `inactive_${String(sid).trim().toUpperCase()}`;
                      const inactiveAutoMessage = [
                        'Fun Club Earning Community তে আপনাকে স্বাগতম 🙏',
                        '',
                        'আপনি আমাদের কোম্পানিতে ফর্ম পূরণ করেছেন।',
                        '',
                        'আপনার ডিটেলস:',
                        `নাম: ${student.name || '—'}`,
                        `Student ID: ${sid}`,
                        `ফোন: ${student.phone || '—'}`,
                        '',
                        'আপনি কি কাজ সম্পর্কে জানতে আগ্রহী?',
                        'আগ্রহী হলে আপনার ফ্রি টাইমটা বলুন।',
                      ].join('\n');
                      const inactiveWaHref = waPhone
                        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(inactiveAutoMessage)}`
                        : '';
                      const smsButtonClass = smsDone
                        ? 'inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] whitespace-nowrap cursor-pointer transition active:scale-95'
                        : 'animate-sms-glow inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-[11px] whitespace-nowrap cursor-pointer transition active:scale-95';

                      return (
                        <tr
                          key={sid}
                          className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                        >
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                            <p className="font-bold text-white">{student.name}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Join {formatManagerJoinDate(student.createdAt)}
                            </p>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                            {sid}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                            {student.phone || '—'}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-white tabular-nums whitespace-nowrap">
                            {(student.coins || 0).toLocaleString()}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-orange-500 text-white text-[11px] font-extrabold">
                              INACTIVE
                            </span>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-semibold text-slate-200 whitespace-nowrap">
                            {capDisplay}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-semibold text-slate-200 whitespace-nowrap">
                            {refDisplay}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                            {inactiveWaHref ? (
                              <a
                                href={inactiveWaHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => playSound('click')}
                                className={smsButtonClass}
                              >
                                WhatsApp পাঠান
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  playSound('click');
                                  showToast('error', 'Student phone number not available.');
                                }}
                                className={smsButtonClass}
                              >
                                WhatsApp পাঠান
                              </button>
                            )}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                            {smsDone ? (
                              <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-extrabold text-[11px] whitespace-nowrap">
                                Done ✅
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={savingSmsKey === saveKey}
                                onClick={() => handleMarkSmsDone(student, 'inactive')}
                                className="min-h-[32px] px-3 py-1.5 rounded-lg bg-[#1a235a] hover:bg-emerald-500 hover:text-slate-950 border border-[#e8c87a]/50 text-[#e8c87a] font-extrabold text-[11px] whitespace-nowrap cursor-pointer transition active:scale-95 disabled:opacity-60"
                              >
                                Done
                              </button>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <button
                              type="button"
                              disabled={activatingStudentKey === (student.uid || student.id || student.studentId || sid)}
                              onClick={() => handleActivateInactiveStudent(student)}
                              className="min-h-[32px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition active:scale-95"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>
                                {activatingStudentKey === (student.uid || student.id || student.studentId || sid)
                                  ? 'Activating...'
                                  : 'ACTIVATE'}
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (activeMenuOption === 'sathi-captain') {
    if (selectedCaptainTeam) {
      const allTeamMembers = getTeamMembersForCompanyCaptain(selectedCaptainTeam);
      const teamQuery = captainTeamSearchQuery.trim().toLowerCase();
      const filteredTeamMembers = teamQuery
        ? allTeamMembers.filter((u) => {
            const name = String(u.name || '').toLowerCase();
            const sid = String(u.studentId || u.stuId || u.uid || '').toLowerCase();
            const phone = String(u.phone || '').toLowerCase();
            return name.includes(teamQuery) || sid.includes(teamQuery) || phone.includes(teamQuery);
          })
        : allTeamMembers;

      return (
        <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
            <div className="max-w-6xl mx-auto flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setSelectedCaptainTeam(null);
                }}
                aria-label="Back to Sathi Captain list"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  {selectedCaptainTeam.name} - Team
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Captain ID: <span className="text-amber-300 font-mono font-bold">{selectedCaptainTeam.captainId}</span> • {allTeamMembers.length} Students
                </p>
              </div>
            </div>
          </header>

          <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4">
            <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    Team Members Under {selectedCaptainTeam.name}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Students under Captain {selectedCaptainTeam.name} ({selectedCaptainTeam.captainId})
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={captainTeamSearchQuery}
                    onChange={(e) => setCaptainTeamSearchQuery(e.target.value)}
                    placeholder="Search name, ID, phone..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-transparent text-[#e8c87a]">
                      <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                        STUDENT
                      </th>
                      <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                        STUDENT ID
                      </th>
                      <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                        PHONE
                      </th>
                      <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                        COINS
                      </th>
                      <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                        STATUS
                      </th>
                      <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                        CAPTAIN
                      </th>
                      <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                        CONTROL
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTeamMembers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                        >
                          No students found under this Captain.
                        </td>
                      </tr>
                    ) : (
                      filteredTeamMembers.map((student) => {
                        const sid = student.studentId || student.stuId || student.uid;
                        const suspended = isUserSuspended(student);

                        const recAny = student as unknown as Record<string, unknown>;
                        const assignedCapName =
                          String(
                            student.assignedCaptainName ||
                            student.captainName ||
                            student.assigned_captain_name ||
                            recAny.captain_name ||
                            ''
                          ).trim();
                        const assignedCapId =
                          String(
                            student.assignedCaptainId ||
                            student.captainId ||
                            student.assigned_captain_id ||
                            recAny.captain_id ||
                            ''
                          ).trim();

                        const isAssigned =
                          assignedCapName &&
                          assignedCapName !== 'Not Assigned' &&
                          assignedCapName !== 'DIRECT' &&
                          assignedCapName !== '—';

                        const capDisplay = isAssigned
                          ? assignedCapName
                          : assignedCapId && assignedCapId !== 'Not Assigned' && assignedCapId !== 'DIRECT'
                            ? assignedCapId
                            : 'No Captain';

                        return (
                          <tr
                            key={sid}
                            className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                          >
                            <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                              <p className="font-bold text-white">{student.name}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Join {formatManagerJoinDate(student.createdAt)}
                              </p>
                            </td>
                            <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                              {sid}
                            </td>
                            <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                              {student.phone || '—'}
                            </td>
                            <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-white tabular-nums whitespace-nowrap">
                              {(student.coins || 0).toLocaleString()}
                            </td>
                            <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                              {suspended ? (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold">
                                  SUSPENDED
                                </span>
                              ) : (
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold">
                                  ACTIVE
                                </span>
                              )}
                            </td>
                            <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-semibold text-slate-200 whitespace-nowrap">
                              {capDisplay}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleToggleSuspendDirect(student)}
                                className={`min-h-[34px] px-3 py-1.5 rounded-lg font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95 ${
                                  suspended
                                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                    : 'bg-rose-500 hover:bg-rose-400 text-white'
                                }`}
                              >
                                {suspended ? <UserCheck className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                                <span>{suspended ? 'UNSUSPEND' : 'SUSPEND'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </main>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption('');
                  setIsMenuOpen(true);
                }}
                aria-label="Back to menu"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  Sathi Captain
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Company Sathi Captain Team ({companyCaptains.length} Captains)
                </p>
              </div>
            </div>

          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
            <div
              className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4">
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Sathi Captain ({companyCaptains.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Separate Sathi Captain IDs created by Company / Admin
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={captainSearchQuery}
                  onChange={(e) => setCaptainSearchQuery(e.target.value)}
                  placeholder="Search captain name, ID, phone..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-transparent text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      CAPTAIN NAME
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CAPTAIN ID
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PHONE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      TEAM STUDENTS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STATUS
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CONTROL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCompanyCaptains.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No Sathi Captains found.
                      </td>
                    </tr>
                  ) : (
                    filteredCompanyCaptains.map((cap) => {
                      const teamCount = getTeamMembersForCompanyCaptain(cap).length;
                      const rawStatus = String(cap.status || 'ACTIVE').toUpperCase();
                      const status = captainStatusOverrides[cap.captainId] || (rawStatus === 'SUSPEND' || rawStatus === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE');
                      const isCapActive = status === 'ACTIVE';

                      return (
                        <tr
                          key={cap.captainId}
                          className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                        >
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                            <p className="font-bold text-white">{cap.name}</p>
                            {cap.createdAt ? (
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Join {formatManagerJoinDate(cap.createdAt)}
                              </p>
                            ) : null}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                            {cap.captainId}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                            {cap.phone || '—'}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-bold text-white tabular-nums whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setCaptainTeamSearchQuery('');
                                setSelectedCaptainTeam(cap);
                              }}
                              className="underline decoration-[#e8c87a]/60 underline-offset-4 hover:text-amber-300 cursor-pointer transition"
                            >
                              {teamCount} Students
                            </button>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-white text-[11px] font-extrabold ${
                                isCapActive ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            >
                              {isCapActive ? 'ACTIVE' : 'SUSPENDED'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            {isCapActive ? (
                              <button
                                type="button"
                                onClick={() => handleToggleCaptainSuspend(cap)}
                                className="min-h-[32px] px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggleCaptainSuspend(cap)}
                                className="min-h-[32px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Unsuspend</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>

        {/* Create Sathi Captain Modal */}
        {isCreateCaptainOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateSathiCaptain}
              className="w-full max-w-md bg-[#111a33] border border-[#e8c87a]/50 rounded-2xl p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Create Sathi Captain
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Auto Company ID:{' '}
                    <span className="font-mono font-bold text-amber-300">
                      {nextCompanyCaptainId}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateCaptainOpen(false)}
                  aria-label="Close modal"
                  className="w-9 h-9 rounded-xl bg-[#0b1220] border border-[#2a3a5f] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Captain Name
                  </label>
                  <input
                    type="text"
                    value={newCapName}
                    onChange={(e) => setNewCapName(e.target.value)}
                    placeholder="Enter Captain Name"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={newCapPhone}
                    onChange={(e) => setNewCapPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-sm text-white placeholder:text-slate-500 font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={newCapPassword}
                    onChange={(e) => setNewCapPassword(e.target.value)}
                    placeholder="Enter Password"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {createCaptainError && (
                  <p className="text-xs font-bold text-rose-400">
                    {createCaptainError}
                  </p>
                )}
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsCreateCaptainOpen(false)}
                  className="flex-1 h-11 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-slate-300 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingCaptain}
                  className="flex-1 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer disabled:opacity-60"
                >
                  {isCreatingCaptain ? 'Creating...' : 'Create Sathi Captain'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (activeMenuOption === 'suspend-list') {
    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption('');
                  setIsMenuOpen(true);
                }}
                aria-label="Back to menu"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  Suspend List ({suspendedUsers.length})
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Suspended IDs are locked and blocked from referral signup
                </p>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 font-extrabold text-xs flex items-center gap-1.5 shrink-0 tabular-nums">
              <Ban className="w-3.5 h-3.5" />
              <span>Suspended: {suspendedUsers.length}</span>
            </div>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
            <div
              className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4">
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Suspend List ({suspendedUsers.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Click UNSUSPEND to move a student back to Active Student
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={suspendSearchQuery}
                  onChange={(e) => setSuspendSearchQuery(e.target.value)}
                  placeholder="Search name, ID, phone..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1a235a] text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      STUDENT
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STUDENT ID
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PHONE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      COINS
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PREVIOUS CAPTAIN
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      SUSPENDED BY
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CONTROL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSuspendedUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No suspended students found.
                      </td>
                    </tr>
                  ) : (
                    filteredSuspendedUsers.map((student) => {
                      const sid = student.studentId || student.stuId || student.uid;
                      const prevCapId = String(
                        student.previousCaptainId ||
                        (student.captainId && student.captainId !== 'Not Assigned' ? student.captainId : '') ||
                        student.assignedCaptainId ||
                        ''
                      ).trim();
                      const prevCapName = prevCapId
                        ? (student.previousCaptainName || student.captainName || student.assignedCaptainName || '')
                        : '';
                      const capDisplay = prevCapId && !['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(prevCapId.toUpperCase())
                        ? `${prevCapId.toUpperCase()} ${prevCapName}`.trim()
                        : getCaptainOfReferencePerson(student);
                      const suspendedByLabel = String(student.suspendedBy || 'Manager').trim();
                      const isByAdmin = suspendedByLabel.toLowerCase().startsWith('admin');

                      return (
                        <tr
                          key={sid}
                          className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                        >
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                            <p className="font-bold text-white">{student.name}</p>
                            <p className="text-[11px] text-rose-400 mt-0.5">
                              SUSPENDED
                            </p>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                            {sid}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                            {student.phone || '—'}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-white tabular-nums whitespace-nowrap">
                            {(student.coins || 0).toLocaleString()}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-semibold text-slate-200 whitespace-nowrap">
                            {capDisplay}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                isByAdmin
                                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                  : 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                              }`}
                            >
                              {isByAdmin ? 'Admin' : suspendedByLabel}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleSuspendDirect(student)}
                              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>UNSUSPEND</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (activeMenuOption === 'count') {
    const activeRangeLabel =
      countPreset === 'today'
        ? 'Today'
        : countPreset === 'yesterday'
          ? 'Yesterday'
          : countPreset === 'this-month'
            ? 'This Month'
            : countPreset === 'last-month'
              ? 'Last Month'
              : `${countReport.rangeStart} to ${countReport.rangeEnd}`;

    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption('');
                  setIsMenuOpen(true);
                }}
                aria-label="Back to menu"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  Count - Full Team Report
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Real-time Signup &amp; Active report across all Sathi Captain teams
                </p>
              </div>
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 text-[#e8c87a] font-bold text-xs flex items-center gap-1.5 shrink-0">
              <Calendar className="w-3.5 h-3.5" />
              <span>{activeRangeLabel}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4 space-y-4">
          {/* Calendar / Date Filter Controls */}
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: 'yesterday', label: 'Yesterday' },
                  { id: 'this-month', label: 'This Month' },
                  { id: 'last-month', label: 'Last Month' },
                  { id: 'custom', label: 'Custom Range' },
                ] as const
              ).map((btn) => {
                const isActive = countPreset === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => applyCountPreset(btn.id)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition active:scale-95 ${
                      isActive
                        ? 'bg-amber-400 border-amber-300 text-slate-950'
                        : 'bg-[#0b1220] border-[#e8c87a]/35 text-[#e8c87a] hover:bg-[#1a235a]'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#e8c87a] mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={countFromDate}
                  onChange={(e) => {
                    setCountPreset('custom');
                    setCountFromDate(e.target.value);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#e8c87a] mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={countToDate}
                  onChange={(e) => {
                    setCountPreset('custom');
                    setCountToDate(e.target.value);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-[#0b1220] border border-[#e8c87a]/40 text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </section>

          {/* Top 4 Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-300">Today Signup</p>
                <span className="text-[10px] font-bold text-[#e8c87a] font-mono">
                  {activeRangeLabel}
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-300 tabular-nums mt-1.5">
                {countReport.rangeSignupTotal}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                All Teams combined
              </p>
            </div>

            <div className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-300">Today Active</p>
                <span className="text-[10px] font-bold text-emerald-400 font-mono">
                  {activeRangeLabel}
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-400 tabular-nums mt-1.5">
                {countReport.rangeActiveTotal}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Made Active in range
              </p>
            </div>

            <div className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-300">Total Sathi</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums mt-1.5">
                {countReport.totalSathi}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Company Sathi Captains
              </p>
            </div>

            <div className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-300">Total Students</p>
              <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums mt-1.5">
                {countReport.totalStudents}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {stats.active} Active • {inactiveUsers.length} Inactive • {stats.suspended} Suspended
              </p>
            </div>
          </div>

          {/* Team Wise Table */}
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Team Wise Report
                </h2>
                <p className="text-xs text-slate-400">
                  Selected Range: <span className="text-[#e8c87a] font-mono">{countReport.rangeStart}</span> to <span className="text-[#e8c87a] font-mono">{countReport.rangeEnd}</span>
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1a235a] text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      Sathi Captain Name
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      Team Name
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      Today Signup
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      Today Active
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      Total Signup
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      Total Active
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {countReport.teamRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No Sathi Captain teams found.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {countReport.teamRows.map((row) => (
                        <tr
                          key={row.captainId}
                          className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                        >
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                            <p className="font-bold text-white">{row.captainName}</p>
                            <p className="text-[11px] font-mono text-amber-300 mt-0.5">
                              {row.captainId}
                            </p>
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left font-semibold text-slate-200 whitespace-nowrap">
                            {row.teamName}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">
                            {row.rangeSignup}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                            {row.rangeActive}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-white tabular-nums whitespace-nowrap">
                            {row.totalSignup}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                            {row.totalActive}
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t-2 border-[#e8c87a]/50 bg-[#1a235a]/60">
                        <td
                          colSpan={2}
                          className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left font-extrabold text-[#e8c87a] whitespace-nowrap"
                        >
                          Total (All Captain Teams)
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                          {countReport.teamTotals.rangeSignup}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
                          {countReport.teamTotals.rangeActive}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-extrabold text-white tabular-nums whitespace-nowrap">
                          {countReport.teamTotals.totalSignup}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                          {countReport.teamTotals.totalActive}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (activeMenuOption === 'student-assign') {
    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption('');
                  setIsMenuOpen(true);
                }}
                aria-label="Back to menu"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  Student Assign
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Assign unassigned newly activated students to Sathi Captains
                </p>
              </div>
            </div>

            {/* Select & Assign Button Header Action */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:block text-right">
                <p className="text-[11px] font-bold text-slate-400">
                  Selected Count
                </p>
                <p className="text-xs font-mono font-extrabold text-amber-300">
                  {selectedAssignStudentIds.size} Selected
                </p>
              </div>

              <button
                type="button"
                disabled={selectedAssignStudentIds.size === 0}
                onClick={() => {
                  playSound('click');
                  setIsCaptainSelectModalOpen(true);
                }}
                className="h-11 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <UserPlus className="w-4 h-4" />
                <span>Assign ({selectedAssignStudentIds.size})</span>
              </button>
            </div>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
            <div
              className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4 space-y-6">
          {/* Unassigned List Section */}
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                  <span>Unassigned Active Students</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-amber-400 text-slate-950">
                    {unassignedStudents.length}
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Select newly activated students and assign them to a Sathi Captain
                </p>
              </div>

              {unassignedStudents.length > 0 && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleSelectAllUnassigned}
                    className="px-3 py-1.5 rounded-xl bg-[#16203a] hover:bg-[#1e2d52] border border-[#2a3a5f] text-xs font-bold text-[#e8c87a] cursor-pointer transition active:scale-95"
                  >
                    {isAllUnassignedSelected ? 'Deselect All' : 'Select All'}
                  </button>
                  <span className="text-xs font-mono font-bold text-amber-300">
                    {selectedAssignStudentIds.size} Selected
                  </span>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-transparent text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/35 px-3 py-2.5 text-center w-12">
                      <input
                        type="checkbox"
                        checked={isAllUnassignedSelected}
                        onChange={handleToggleSelectAllUnassigned}
                        className="w-4 h-4 rounded accent-amber-400 cursor-pointer"
                      />
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/35 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      STUDENT NAME
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/35 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      STUDENT ID
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/35 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PHONE
                    </th>
                    <th className="border-b border-[#e8c87a]/35 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      ACTIVATED DATE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {unassignedStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-12 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        <div className="flex flex-col items-center justify-center gap-2">
                          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                          <p className="text-sm font-bold text-white">No New Student to Assign</p>
                          <p className="text-xs text-slate-400">
                            All active students are currently assigned to Sathi Captains.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    unassignedStudents.map((student, idx) => {
                      const sid = String(student.studentId || student.stuId || student.id || `ROW_${idx}`);
                      const isSelected = selectedAssignStudentIds.has(sid);
                      return (
                        <tr
                          key={sid}
                          onClick={() => handleToggleSelectStudent(sid)}
                          className={`border-t border-[#e8c87a]/25 transition cursor-pointer ${
                            isSelected ? 'bg-[#1a235a]/90' : 'bg-[#0b1220]/50 hover:bg-[#1a2747]/60'
                          }`}
                        >
                          <td
                            className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectStudent(sid)}
                              className="w-4 h-4 rounded accent-amber-400 cursor-pointer"
                            />
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left font-bold text-white whitespace-nowrap">
                            {student.name}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                            {sid}
                          </td>
                          <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                            {student.phone || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-center text-slate-300 whitespace-nowrap">
                            {formatManagerJoinDate(student.activatedAt || student.createdAt)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Assign History Section */}
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Assign History ({studentAssignHistory.length})
              </h2>
              <p className="text-xs text-slate-400">
                Log of students assigned to Sathi Captains
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-transparent text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      DATE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      STUDENT NAMES
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      COUNT
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      ASSIGNED TO CAPTAIN
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {studentAssignHistory.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No assign history recorded yet.
                      </td>
                    </tr>
                  ) : (
                    studentAssignHistory.map((item) => (
                      <tr
                        key={item.id}
                        className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                      >
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center text-slate-300 whitespace-nowrap">
                          {formatManagerJoinDate(item.date)}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left font-medium text-white max-w-xs truncate">
                          {item.studentNames.join(', ')}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                          {item.count} Students
                        </td>
                        <td className="px-3 py-2.5 text-center font-extrabold text-emerald-400 whitespace-nowrap">
                          {item.captainName} ({item.captainId})
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>

        {/* Step 3: Select Sathi Captain Popup */}
        {isCaptainSelectModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#111a33] border border-[#e8c87a]/60 rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-[#2a3a5f] flex items-center justify-between">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    Select Sathi Captain
                  </h3>
                  <p className="text-xs text-slate-400">
                    Assign {selectedAssignStudentIds.size} selected student(s) to a Captain team
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsCaptainSelectModalOpen(false);
                  }}
                  className="w-9 h-9 rounded-xl bg-[#16203a] border border-[#2a3a5f] hover:border-amber-400 flex items-center justify-center text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 space-y-4 flex-1 overflow-y-auto">
                {/* Search Captains */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={captainAssignSearch}
                    onChange={(e) => setCaptainAssignSearch(e.target.value)}
                    placeholder="Search Captain Name or ID (SC001)..."
                    className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#0b1220] border border-[#e8c87a]/45 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                  />
                  {captainAssignSearch && (
                    <button
                      type="button"
                      onClick={() => setCaptainAssignSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Captains List */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {filteredCaptainsForModal.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No Sathi Captain found matching &ldquo;{captainAssignSearch}&rdquo;.
                    </div>
                  ) : (
                    filteredCaptainsForModal.map((cap) => {
                      const isSelected = selectedCaptainForModal?.captainId === cap.captainId;
                      const memberCount = getTeamMembersForCompanyCaptain(cap).length;
                      return (
                        <label
                          key={cap.captainId}
                          onClick={() => {
                            playSound('click');
                            setSelectedCaptainForModal(cap);
                          }}
                          className={`flex items-center justify-between p-3.5 rounded-xl border transition cursor-pointer ${
                            isSelected
                              ? 'bg-[#1a235a] border-[#e8c87a]'
                              : 'bg-[#0b1220]/80 border-[#2a3a5f] hover:border-[#e8c87a]/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="selectCaptainRadio"
                              checked={isSelected}
                              onChange={() => setSelectedCaptainForModal(cap)}
                              className="w-4 h-4 accent-amber-400 cursor-pointer"
                            />
                            <div>
                              <p className="font-extrabold text-xs sm:text-sm text-white">
                                {cap.name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {cap.name} Team • <span className="font-mono text-amber-300">{cap.captainId}</span>
                              </p>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="inline-block px-2.5 py-1 rounded-lg bg-[#16203a] border border-[#2a3a5f] text-[11px] font-mono font-bold text-emerald-400">
                              {memberCount} Members
                            </span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Modal Footer (Step 4 Confirm Assign) */}
              <div className="px-5 py-4 border-t border-[#2a3a5f] bg-[#0b1220] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCaptainSelectModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#16203a] border border-[#2a3a5f] text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isAssigningStudents || !selectedCaptainForModal}
                  onClick={handleConfirmAssignStudents}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>
                    {isAssigningStudents
                      ? 'Assigning...'
                      : `Confirm Assign (${selectedAssignStudentIds.size})`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeMenuOption === 'coin-gift') {
    const parsedPoints = Math.floor(Number(coinGiftAmount || 0));
    const exceedsBalance = parsedPoints > liveCoins;

    return (
      <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#e8c87a]/30 px-4 py-3">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveMenuOption('');
                  setIsMenuOpen(true);
                }}
                aria-label="Back to menu"
                className="w-10 h-10 rounded-xl bg-[#16203a] border border-[#e8c87a]/40 hover:border-[#e8c87a] flex items-center justify-center text-[#e8c87a] shrink-0 cursor-pointer transition active:scale-95"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                  Coin Gift
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Gift coins to Students or Sathi Captains
                </p>
              </div>
            </div>

            <div className="px-3.5 py-2 rounded-xl bg-[#16203a] border border-[#e8c87a]/50 flex items-center gap-2 shrink-0">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  Manager Balance
                </p>
                <p className="font-mono font-extrabold text-sm text-amber-300 tabular-nums mt-0.5">
                  {liveCoins.toLocaleString()} Coins
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
            <div
              className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{toast.text}</span>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4 space-y-4">
          {/* Search + Gift Panel */}
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Search Student or Sathi Captain
                </h2>
                <p className="text-xs text-slate-400">
                  Enter Student ID / Phone or Captain ID / Phone to send Coin Gift
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0b1220] border border-[#e8c87a]/40 text-xs font-bold text-[#e8c87a]">
                <Gift className="w-3.5 h-3.5" />
                <span>Max Gift: {liveCoins.toLocaleString()} Coins</span>
              </span>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={coinGiftSearch}
                onChange={(e) => {
                  setCoinGiftSearch(e.target.value);
                  setSelectedGiftRecipientKey(null);
                  setCoinGiftError('');
                }}
                placeholder="Search Student ID (STU-...), Captain ID (SC001 / CAP-001) or Phone..."
                className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#0b1220] border border-[#e8c87a]/45 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
              />
              {coinGiftSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setCoinGiftSearch('');
                    setSelectedGiftRecipientKey(null);
                    setCoinGiftError('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Multiple Matches Picker */}
            {coinGiftSearch.trim() !== '' && coinGiftMatches.length === 0 && (
              <div className="rounded-xl bg-[#0b1220]/70 border border-[#e8c87a]/25 px-4 py-6 text-center text-xs text-slate-400">
                No Student or Sathi Captain matched &ldquo;{coinGiftSearch}&rdquo;.
              </div>
            )}

            {coinGiftMatches.length > 1 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Matching Recipients ({coinGiftMatches.length}) — Select one
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {coinGiftMatches.slice(0, 12).map((item) => {
                    const isSelected =
                      activeCoinGiftRecipient?.type === item.type &&
                      activeCoinGiftRecipient?.key === item.key;
                    return (
                      <button
                        key={`${item.type}_${item.key}`}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedGiftRecipientKey({
                            type: item.type,
                            key: item.key,
                          });
                          setCoinGiftError('');
                        }}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#1a235a] border-[#e8c87a]'
                            : 'bg-[#0b1220]/80 border-[#2a3a5f] hover:border-[#e8c87a]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-white truncate">
                            {item.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                              item.type === 'CAPTAIN'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {item.type}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1.5 text-[11px]">
                          <span className="font-mono font-bold text-amber-300">
                            {item.id}
                          </span>
                          <span className="font-mono text-slate-300">
                            {item.phone || '—'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected Recipient Card + Gift Form */}
            {activeCoinGiftRecipient && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                {/* Student / Captain Recipient Card */}
                <div className="rounded-2xl bg-[#0b1220] border border-[#e8c87a]/50 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Matched Recipient
                      </p>
                      <h3 className="text-lg font-extrabold text-white mt-0.5">
                        {activeCoinGiftRecipient.name}
                      </h3>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                        activeCoinGiftRecipient.type === 'CAPTAIN'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-emerald-500 text-slate-950'
                      }`}
                    >
                      {activeCoinGiftRecipient.type === 'CAPTAIN' ? (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      ) : (
                        <User className="w-3.5 h-3.5" />
                      )}
                      <span>Type: {activeCoinGiftRecipient.type}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl bg-[#111a33] border border-[#2a3a5f] p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {activeCoinGiftRecipient.type === 'CAPTAIN'
                          ? 'Captain ID'
                          : 'Student ID'}
                      </p>
                      <p className="font-mono font-extrabold text-amber-300 mt-0.5">
                        {activeCoinGiftRecipient.id}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#111a33] border border-[#2a3a5f] p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Phone
                      </p>
                      <p className="font-mono font-bold text-white mt-0.5">
                        {activeCoinGiftRecipient.phone || '—'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#111a33] border border-[#2a3a5f] p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Coins
                      </p>
                      <p className="font-mono font-extrabold text-emerald-400 tabular-nums mt-0.5">
                        {activeCoinGiftRecipient.coins.toLocaleString()}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#111a33] border border-[#2a3a5f] p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {activeCoinGiftRecipient.type === 'CAPTAIN'
                          ? 'Team'
                          : 'Captain Name'}
                      </p>
                      <p className="font-bold text-white truncate mt-0.5">
                        {activeCoinGiftRecipient.type === 'CAPTAIN'
                          ? `${activeCoinGiftRecipient.teamName} (${activeCoinGiftRecipient.teamCount})`
                          : activeCoinGiftRecipient.captainName}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Gift Coins Form */}
                <form
                  onSubmit={handleSendCoinGift}
                  className="rounded-2xl bg-[#0b1220] border border-[#e8c87a]/40 p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-white">
                        Send Coin Gift to {activeCoinGiftRecipient.type}
                      </h4>
                      <span className="text-xs font-mono font-bold text-amber-300">
                        Bal: {liveCoins.toLocaleString()}
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Gift Coins (Points)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={liveCoins > 0 ? liveCoins : undefined}
                        value={coinGiftAmount}
                        onChange={(e) => {
                          setCoinGiftAmount(e.target.value);
                          setCoinGiftError('');
                        }}
                        placeholder={`Enter coins (max ${liveCoins.toLocaleString()})`}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#111a33] border border-[#e8c87a]/45 text-sm font-mono font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                      />
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {[10, 50, 100, 500].map((presetAmt) => (
                          <button
                            key={presetAmt}
                            type="button"
                            disabled={liveCoins < presetAmt}
                            onClick={() => {
                              playSound('click');
                              setCoinGiftAmount(String(presetAmt));
                              setCoinGiftError('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#16203a] hover:bg-[#1e2d52] border border-[#2a3a5f] text-[11px] font-mono font-bold text-amber-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            +{presetAmt}
                          </button>
                        ))}
                        {liveCoins > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setCoinGiftAmount(String(liveCoins));
                              setCoinGiftError('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-[11px] font-mono font-extrabold text-amber-300 cursor-pointer"
                          >
                            Max ({liveCoins})
                          </button>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={coinGiftNote}
                        onChange={(e) => setCoinGiftNote(e.target.value)}
                        placeholder="Bonus / Performance reward..."
                        className="w-full h-10 px-3.5 rounded-xl bg-[#111a33] border border-[#2a3a5f] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#e8c87a]"
                      />
                    </div>

                    {(exceedsBalance || coinGiftError) && (
                      <p className="text-xs font-bold text-rose-400">
                        {exceedsBalance
                          ? `Cannot gift more than Manager balance (${liveCoins.toLocaleString()} Coins).`
                          : coinGiftError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isSendingGift ||
                      liveCoins <= 0 ||
                      !parsedPoints ||
                      parsedPoints <= 0 ||
                      exceedsBalance
                    }
                    className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isSendingGift
                        ? 'Sending Gift...'
                        : `Gift ${parsedPoints > 0 ? parsedPoints.toLocaleString() : ''} Coins to ${activeCoinGiftRecipient.type}`}
                    </span>
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* Gift History Table */}
          <section className="bg-[#111a33] border border-[#e8c87a]/40 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  Gift History ({filteredGiftHistory.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Track every Coin Gift sent to Students & Sathi Captains
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                {(['ALL', 'STUDENT', 'CAPTAIN'] as const).map((filterOpt) => (
                  <button
                    key={filterOpt}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setGiftHistoryFilter(filterOpt);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                      giftHistoryFilter === filterOpt
                        ? 'bg-[#e8c87a] text-slate-950 border-[#e8c87a]'
                        : 'bg-[#0b1220] text-slate-300 border-[#2a3a5f] hover:border-[#e8c87a]/60'
                    }`}
                  >
                    {filterOpt}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#e8c87a]/40">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-transparent text-[#e8c87a]">
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-left font-bold whitespace-nowrap">
                      RECIPIENT
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      ID
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      PHONE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      TYPE
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      CAPTAIN / TEAM
                    </th>
                    <th className="border-b border-r border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      GIFT COINS
                    </th>
                    <th className="border-b border-[#e8c87a]/30 px-3 py-2.5 text-center font-bold whitespace-nowrap">
                      DATE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGiftHistory.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-400 font-medium bg-[#0b1220]/60"
                      >
                        No coin gifts sent yet.
                      </td>
                    </tr>
                  ) : (
                    filteredGiftHistory.map((item) => (
                      <tr
                        key={item.id}
                        className="border-t border-[#e8c87a]/25 bg-[#0b1220]/50 hover:bg-[#1a2747]/60 transition"
                      >
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-left whitespace-nowrap">
                          <p className="font-bold text-white">{item.recipientName}</p>
                          {item.note ? (
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {item.note}
                            </p>
                          ) : null}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                          {item.recipientId}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono text-white whitespace-nowrap">
                          {item.recipientPhone || '—'}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                              item.recipientType === 'CAPTAIN'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {item.recipientType}
                          </span>
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-semibold text-slate-200 whitespace-nowrap">
                          {item.captainOrTeam || '—'}
                        </td>
                        <td className="border-r border-[#e8c87a]/25 px-3 py-2.5 text-center font-mono font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
                          +{item.points.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-center text-slate-300 whitespace-nowrap">
                          {formatManagerJoinDate(item.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1220] text-white font-sans flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-[#0e172a]/95 backdrop-blur border-b border-[#2a3a5f] px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsMenuOpen(true);
              }}
              aria-label="Open manager menu"
              className="w-11 h-11 rounded-xl bg-[#16203a] border border-[#2a3a5f] hover:border-amber-400/60 flex items-center justify-center text-white shrink-0 cursor-pointer transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Fun Club Manager
              </h1>
              <p className="text-xs font-semibold text-amber-300 truncate">
                {managerMeta.name} - <span className="font-mono">{managerMeta.id}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-[#16203a] border border-[#2a3a5f] flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-mono font-extrabold text-sm text-amber-300 tabular-nums">
                {liveCoins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsWithdrawInfoOpen(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition active:scale-95"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Withdraw</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                onLogout();
              }}
              aria-label="Logout"
              className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition active:scale-95"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
          <div
            className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
              toast.type === 'success'
                ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-4 space-y-4">
        {/* Quick Desktop/Tablet Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              activeSection === 'dashboard'
                ? 'bg-[#1e2d52] border-amber-400/70'
                : 'bg-[#16203a] border-[#2a3a5f] hover:border-slate-500'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-400">Team Members</p>
            <p className="text-xl font-extrabold text-white tabular-nums mt-0.5">
              {stats.total}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('active')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              activeSection === 'active'
                ? 'bg-[#1e2d52] border-emerald-400/70'
                : 'bg-[#16203a] border-[#2a3a5f] hover:border-slate-500'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-400">Active Members</p>
            <p className="text-xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
              {stats.active}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('inactive')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              activeSection === 'inactive'
                ? 'bg-[#1e2d52] border-amber-400/70'
                : 'bg-[#16203a] border-[#2a3a5f] hover:border-slate-500'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-400">Inactive / Pending</p>
            <p className="text-xl font-extrabold text-amber-400 tabular-nums mt-0.5">
              {stats.inactive}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('suspended')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              activeSection === 'suspended'
                ? 'bg-[#1e2d52] border-rose-400/70'
                : 'bg-[#16203a] border-[#2a3a5f] hover:border-slate-500'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-400">Suspended List</p>
            <p className="text-xl font-extrabold text-rose-400 tabular-nums mt-0.5">
              {stats.suspended}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('captains')}
            className={`p-3 rounded-xl border text-left transition cursor-pointer ${
              activeSection === 'captains'
                ? 'bg-[#1e2d52] border-amber-400/70'
                : 'bg-[#16203a] border-[#2a3a5f] hover:border-slate-500'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-400">Sathi Captains</p>
            <p className="text-xl font-extrabold text-amber-300 tabular-nums mt-0.5">
              {stats.captains}
            </p>
          </button>
        </div>

        {/* SECTION: TEAM MEMBERS TABLE (Dashboard, Active, Inactive, Team, or Suspended) */}
        {(activeSection === 'dashboard' ||
          activeSection === 'active' ||
          activeSection === 'inactive' ||
          activeSection === 'team' ||
          activeSection === 'suspended') && (
          <section className="bg-[#16203a] border border-[#2a3a5f] rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  {activeSection === 'suspended'
                    ? 'Suspended Members List'
                    : activeSection === 'active'
                      ? 'Active Members'
                      : activeSection === 'inactive'
                        ? 'Inactive / Pending Students'
                        : 'Team Members Under Manager'}
                </h2>
                <p className="text-xs text-slate-400">
                  {activeSection === 'suspended'
                    ? 'Suspended IDs are locked and their Referral Links are blocked from signup.'
                    : activeSection === 'active'
                      ? 'Showing only ACTIVE members.'
                      : activeSection === 'inactive'
                        ? 'Approve & activate pending student signups so they can log in.'
                        : 'Suspend, Activate, or Reactivate student accounts and referral links.'}
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, ID, phone..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#2a3a5f]">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#1e2d52] text-slate-200">
                    <th className="border-b border-r border-[#2a3a5f] px-3 py-2.5 text-left font-bold">
                      STUDENT
                    </th>
                    <th className="border-b border-r border-[#2a3a5f] px-3 py-2.5 text-center font-bold">
                      STUDENT ID
                    </th>
                    <th className="border-b border-r border-[#2a3a5f] px-3 py-2.5 text-center font-bold">
                      PHONE
                    </th>
                    <th className="border-b border-r border-[#2a3a5f] px-3 py-2.5 text-center font-bold">
                      COINS
                    </th>
                    <th className="border-b border-r border-[#2a3a5f] px-3 py-2.5 text-center font-bold">
                      STATUS
                    </th>
                    <th className="border-b border-r border-[#2a3a5f] px-3 py-2.5 text-center font-bold">
                      CAPTAIN
                    </th>
                    <th className="border-b border-[#2a3a5f] px-3 py-2.5 text-center font-bold">
                      CONTROL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-400 font-medium"
                      >
                        {activeSection === 'suspended'
                          ? 'No suspended members found.'
                          : 'No matching team members found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((student) => {
                      const suspended = isUserSuspended(student);
                      const active = isUserActive(student);
                      const capDisplay = getCaptainOfReferencePerson(student);
                      const sid = student.studentId || student.stuId || student.uid;

                      return (
                        <tr
                          key={student.uid || student.studentId}
                          className="border-t border-[#2a3a5f] hover:bg-[#1a2747]/60 transition"
                        >
                          <td className="border-r border-[#2a3a5f] px-3 py-2.5 text-left">
                            <p className="font-bold text-white">{student.name}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {capDisplay}
                            </p>
                          </td>
                          <td className="border-r border-[#2a3a5f] px-3 py-2.5 text-center font-mono font-bold text-amber-300 whitespace-nowrap">
                            {sid}
                          </td>
                          <td className="border-r border-[#2a3a5f] px-3 py-2.5 text-center font-mono text-slate-200 whitespace-nowrap">
                            {student.phone || '—'}
                          </td>
                          <td className="border-r border-[#2a3a5f] px-3 py-2.5 text-center font-mono font-bold text-white tabular-nums">
                            {(student.coins || 0).toLocaleString()}
                          </td>
                          <td className="border-r border-[#2a3a5f] px-3 py-2.5 text-center">
                            {suspended ? (
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold">
                                SUSPENDED
                              </span>
                            ) : active ? (
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold">
                                ACTIVE
                              </span>
                            ) : (
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-extrabold">
                                INACTIVE
                              </span>
                            )}
                          </td>
                          <td className="border-r border-[#2a3a5f] px-3 py-2.5 text-center font-semibold text-slate-200">
                            {capDisplay}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {!suspended && !active && (
                                <button
                                  type="button"
                                  disabled={activatingStudentKey === (student.uid || student.id || student.studentId || sid)}
                                  onClick={() => handleActivateInactiveStudent(student)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95 bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-60"
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  <span>
                                    {activatingStudentKey === (student.uid || student.id || student.studentId || sid)
                                      ? '...'
                                      : 'ACTIVATE'}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleToggleSuspendDirect(student)}
                                className={`min-h-[36px] px-3 py-1.5 rounded-lg font-extrabold text-xs inline-flex items-center gap-1 cursor-pointer transition active:scale-95 ${
                                  suspended
                                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                    : 'bg-rose-500 hover:bg-rose-400 text-white'
                                }`}
                              >
                                {suspended ? (
                                  <>
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>UNSUSPEND</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban className="w-3.5 h-3.5" />
                                    <span>SUSPEND</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* SECTION: SATHI CAPTAINS DIRECTORY */}
        {activeSection === 'captains' && (
          <section className="bg-[#16203a] border border-[#2a3a5f] rounded-2xl p-4 space-y-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Sathi Captain Directory
              </h2>
              <p className="text-xs text-slate-400">
                All registered Sathi Captains and their assigned student counts.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {captains.length === 0 ? (
                <p className="text-xs text-slate-400 col-span-full py-6 text-center">
                  No Sathi Captains found in Firestore.
                </p>
              ) : (
                captains.map((cap) => {
                  const capCode = cap.captain_id || cap.captainId || cap.id;
                  const assignedCount = users.filter(
                    (u) =>
                      String(u.captainId || '').toUpperCase() ===
                      String(capCode || '').toUpperCase()
                  ).length;
                  return (
                    <div
                      key={capCode}
                      className="rounded-xl bg-[#0b1220] border border-[#2a3a5f] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white truncate">
                          {cap.name || capCode}
                        </span>
                        <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">
                          {capCode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5" />
                          {cap.phone || 'N/A'}
                        </span>
                        <span className="font-semibold text-emerald-400 tabular-nums">
                          {assignedCount} Students
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* SECTION: SIGNUP TEST - REFERENCE CHECK */}
        <section className="bg-[#16203a] border border-[#2a3a5f] rounded-2xl p-4 space-y-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-white">
              Signup Test - Reference Check
            </h2>
            <p className="text-xs text-slate-400">
              Verify whether a Student or Captain Reference ID is active or blocked for new signups.
            </p>
          </div>

          <form
            onSubmit={handleReferenceCheck}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={refInput}
              onChange={(e) => {
                setRefInput(e.target.value);
                if (refCheckResult) setRefCheckResult(null);
              }}
              placeholder="Enter Referral ID, e.g. STU-00003 or SC001"
              className="flex-1 h-11 px-3.5 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-sm text-white placeholder:text-slate-500 font-mono focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={isCheckingRef}
              className="h-11 px-5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer transition active:scale-95 disabled:opacity-60 shrink-0"
            >
              {isCheckingRef ? 'Checking...' : 'Signup Check'}
            </button>
          </form>

          {refCheckResult && (
            <div
              className={`rounded-xl p-3 border text-xs sm:text-sm font-bold flex items-start gap-2.5 ${
                refCheckResult.status === 'ACTIVE'
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              }`}
            >
              {refCheckResult.status === 'ACTIVE' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{refCheckResult.message}</span>
            </div>
          )}

          {suspendedUsers.length > 0 && activeSection === 'dashboard' && (
            <p className="text-[11px] text-slate-400">
              Currently blocked reference IDs:{' '}
              <span className="font-mono text-rose-300">
                {suspendedUsers
                  .map((u) => u.studentId || u.uid)
                  .slice(0, 6)
                  .join(', ')}
                {suspendedUsers.length > 6 ? ` (+${suspendedUsers.length - 6} more)` : ''}
              </span>
            </p>
          )}
        </section>
      </main>

      {/* MODAL 2: CONFIRM SUSPEND / REACTIVATE */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#16203a] border border-[#2a3a5f] rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isUserSuspended(suspendTarget)
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {isUserSuspended(suspendTarget) ? (
                  <UserCheck className="w-5 h-5" />
                ) : (
                  <Ban className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {isUserSuspended(suspendTarget)
                    ? 'Reactivate Student ID?'
                    : 'Suspend Student ID?'}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {suspendTarget.name} • {suspendTarget.studentId || suspendTarget.uid}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {isUserSuspended(suspendTarget)
                ? 'This account will become ACTIVE again and their Reference Link will be re-enabled for new student signups.'
                : 'This student ID will be locked immediately and any new student trying to sign up with their Reference ID or referral link will be blocked.'}
            </p>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="flex-1 h-11 rounded-xl bg-[#0b1220] border border-[#2a3a5f] text-slate-300 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isTogglingSuspend}
                onClick={handleConfirmToggleSuspend}
                className={`flex-1 h-11 rounded-xl font-extrabold text-xs cursor-pointer disabled:opacity-60 ${
                  isUserSuspended(suspendTarget)
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-rose-500 hover:bg-rose-400 text-white'
                }`}
              >
                {isTogglingSuspend
                  ? 'Updating...'
                  : isUserSuspended(suspendTarget)
                  ? 'Confirm Reactivate'
                  : 'Confirm Suspend'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: MANAGER WITHDRAW NOTICE */}
      {isWithdrawInfoOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#16203a] border border-[#2a3a5f] rounded-2xl p-5 space-y-4 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                Manager Withdraw
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                Manager coin withdrawals are processed directly by Admin Payouts. Current balance:{' '}
                <strong className="text-amber-300 font-mono">
                  {liveCoins.toLocaleString()} Coins
                </strong>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsWithdrawInfoOpen(false)}
              className="w-full h-11 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
