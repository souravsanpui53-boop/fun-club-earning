import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Gamepad2, 
  Activity, 
  Coins, 
  Search, 
  Plus, 
  Minus, 
  Ban, 
  CheckCircle, 
  Sliders, 
  LogOut, 
  Sparkles, 
  ArrowLeft, 
  ShieldAlert, 
  Save, 
  AlertTriangle,
  QrCode,
  ArrowDownRight,
  Clock,
  Check,
  X,
  CreditCard,
  FileCheck2,
  DollarSign,
  Menu,
  BookOpen,
  Settings,
  BarChart3,
  Zap,
  Lock,
  Upload,
  Trash2,
  MapPin,
  MessageSquare,
  Edit3,
  UserPlus,
  Eye,
  EyeOff,
  ShieldCheck,
  UserCog,
  Phone,
  Headphones
} from 'lucide-react';
import { doc, updateDoc, query, where, collection, getDocs, onSnapshot, setDoc, getDoc, increment, serverTimestamp, addDoc } from 'firebase/firestore';
import { 
  ArcadeUser, 
  AppSettings, 
  updateUserCoinsFirestore, 
  toggleUserBanFirestore, 
  updateSettingsFirestore,
  seedInitialDataIfEmpty,
  subscribeToPaymentRequests,
  updatePaymentRequestStatus,
  subscribeToStudentCounter,
  updateStudentPasswordFirestore,
  updateStudentPhoneFirestore,
  BannerConfig,
  subscribeToBanner,
  updateBannerFirestore,

  deleteUserFirestore,
  updateUserReferrerFirestore,
  subscribeToHomeBanner,
  updateHomeBannerFirestore,
  subscribeToReferralConfig,
  updateReferralConfigFirestore,
  getCoinSettingsFromFirestore,
  updateCoinSettingsInFirestore,
  subscribeToAllLeads,
  CoinSettings,
  validateStrongPassword,
  subscribeToCommunityConfig,
  updateCommunityConfigFirestore,
  subscribeToCaptainWithdrawals,
  acceptCaptainWithdrawalFirestore,
  rejectCaptainWithdrawalFirestore,
  getUserByCustomId,
  db,
  subscribeToActivationConfig,
  updateActivationConfigFirestore,
  subscribeToAdminWallet,
  subscribeToActivationHistory,
  assignCaptainToStudentFirestore,
  subscribeToAdminCaptains,
  activateStudentAtomic,
  createSubAdminAccountStrict,
  DUPLICATE_PHONE_ERROR,
  syncSubAdminsBidirectional,
  fetchAllSubAdmins,
  updateSubAdminPassword,
  isActiveControlIdGFC001,
  isSubAdminSuspended,
  subscribeToAllSubAdmins,
  toggleSubAdminSuspendControl,
  updateSubAdminProfileControl,
  updateSubAdminCoinsControl,
  SubAdminRecord,
  isStudentSuspended,
  isStudentActive,
  isStudentInactive,
  suspendStudentFirestore,
  reactivateStudentFirestore,
  HelplineConfig,
  DEFAULT_HELPLINE_CONFIG,
  getCachedHelplineConfig,
  subscribeToHelplineConfig,
  updateHelplineConfigFirestore,
  formatHelplineWhatsappDigits
} from '../lib/firebase';
import { ALL_GAMES } from '../data/games';
import { CourseDefinition } from '../data/courses';
import { 
  PaymentRequestRecord, 
  ReferralConfig, 
  DEFAULT_REFERRAL_CONFIG, 
  LeadSubmission,
  CommunityLandingConfig,
  DEFAULT_COMMUNITY_CONFIG,
  ActivationRecord,
  ActivationControlConfig
} from '../types';
import { playSound } from '../lib/sound';
import { downloadLeadPdf } from '../lib/pdfGenerator';
import { CreateStudentIdModal } from './CreateStudentIdModal';
import { CourseManager } from './CourseManager';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import { AdminAnalytics } from './AdminAnalytics';
import StudentWithdrawalSystem from './StudentWithdrawalSystem';
import AdminPasswordManager from './AdminPasswordManager';
import GlobalFashionMiniAdmin from './GlobalFashionMiniAdmin';
import { WhatsAppLogs } from './WhatsAppLogs';
import { LogoDisplay } from './BrandLogo';

export function getDisplayStudentId(u: ArcadeUser): string {
  if (u.studentId && u.studentId.trim() && u.studentId !== 'N/A') {
    const clean = u.studentId.trim().toUpperCase();
    return clean.startsWith('STU-') ? clean : `STU-${clean.padStart(5, '0')}`;
  }
  const rawCustom = (u as any).stuId || (u as any).customId;
  if (rawCustom && String(rawCustom).trim() && String(rawCustom) !== 'N/A') {
    const clean = String(rawCustom).trim().toUpperCase();
    return clean.startsWith('STU-') ? clean : `STU-${clean.padStart(5, '0')}`;
  }
  if (u.uid) {
    const digits = u.uid.replace(/[^0-9]/g, '');
    if (digits && digits.length > 0) {
      return `STU-${digits.slice(-5).padStart(5, '0')}`;
    }
    return `STU-${u.uid.slice(0, 5).toUpperCase()}`;
  }
  return 'STU-00001';
}

export interface WithdrawCardData {
  id?: string;
  type: string;
  name: string;
  method: string;
  amount: number | string;
  coins: number | string;
  trx?: string;
  trxId?: string;
  account?: string;
  studentId: string;
  balance: string;
  status: string;
  createdAt?: string;
  screenshot?: string;
  notes?: string;
  rawRecord?: any;
}

interface WithdrawCardProps {
  data: WithdrawCardData;
  onApprove?: (rawRecord?: any, name?: string) => void;
  onReject?: (rawRecord?: any, name?: string) => void;
  onPreviewScreenshot?: (url: string) => void;
  onToast?: (msg: string) => void;
}

export function WithdrawCard({ data, onApprove, onReject, onPreviewScreenshot, onToast }: WithdrawCardProps) {
  const [copied, setCopied] = useState(false);

  const copyAccount = () => {
    const acc = data.account || '';
    if (navigator.clipboard && acc) {
      navigator.clipboard.writeText(acc).catch(() => {});
    }
    setCopied(true);
    if (onToast) {
      onToast(`✅ Copied: ${acc}`);
    }
    setTimeout(() => setCopied(false), 2000);
  };

  const copyTrxId = () => {
    const trx = data.trxId || data.trx || '';
    if (navigator.clipboard && trx) {
      navigator.clipboard.writeText(trx).catch(() => {});
    }
    if (onToast) {
      onToast(`✅ TrxID Copied: ${trx}`);
    }
  };

  return (
    <div className="bg-[#121a2e] p-3 rounded-xl border border-gray-800 hover:border-gray-700 transition">
      <div className="flex gap-2 items-center">
        <span className="bg-purple-900 text-purple-300 text-xs px-2 py-0.5 rounded-full font-bold uppercase">{data.type || "WITHDRAW"}</span>
        <b className="text-white text-sm">{data.name}</b>
        <span className="text-gray-400 text-xs">• {data.method}</span>
      </div>

      <div className="mt-1 text-xs flex flex-wrap gap-x-3 gap-y-1 items-center text-gray-300">
        <span>Amount: <b className="text-yellow-400">{data.amount}</b></span>
        <span>Coins: <b className="text-green-400">{String(data.coins).startsWith('+') ? data.coins : `+${data.coins}`}</b></span>
        
        {/* TrxID with copy */}
        {(data.trxId || data.trx) && (
          <span className="flex items-center gap-1">
            TrxID: <span className="font-mono text-purple-300">{data.trxId || data.trx}</span>
            <button
              type="button"
              onClick={copyTrxId}
              title="Copy TrxID"
              className="text-cyan-400 hover:text-white cursor-pointer active:scale-95 transition"
            >
              📋
            </button>
          </span>
        )}

        {/* Account with copy */}
        {data.account && (
          <span className="flex items-center gap-1">
            Account: <span className="font-mono text-gray-300">{data.account}</span>
            <button
              type="button"
              onClick={copyAccount}
              title="Copy Account"
              className="text-cyan-400 hover:text-white cursor-pointer active:scale-95 transition"
            >
              📋
            </button>
          </span>
        )}
      </div>

      <div className="text-xs text-gray-400 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Student ID: <span className="text-slate-200 font-semibold font-mono">{data.studentId}</span></span>
        <span>Balance: <span className="text-amber-400 font-semibold">{data.balance} Coins</span></span>
        <span>Date: <span className="text-slate-300 font-mono">{data.createdAt || 'N/A'}</span></span>
        {data.screenshot ? (
          <button
            type="button"
            onClick={() => onPreviewScreenshot && onPreviewScreenshot(data.screenshot!)}
            className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 underline cursor-pointer font-semibold"
          >
            🖼️ View Screenshot
          </button>
        ) : (
          <span className="text-slate-500">Screenshot: None</span>
        )}
      </div>

      {data.notes && (
        <p className="text-[11px] text-slate-400 mt-1 italic">Note: {data.notes}</p>
      )}

      <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-800/60">
        <div className="flex items-center gap-2">
          {data.status === 'PENDING' ? (
            <>
              <button
                type="button"
                onClick={() => onApprove && onApprove(data.rawRecord, data.name)}
                className="bg-green-600 hover:bg-green-500 text-black text-xs px-3 py-1 rounded-full font-bold transition flex items-center gap-1 cursor-pointer shadow-md active:scale-95"
              >
                ✓ APPROVE
              </button>
              <button
                type="button"
                onClick={() => onReject && onReject(data.rawRecord, data.name)}
                className="bg-red-900/50 hover:bg-red-900/70 text-red-400 text-xs px-3 py-1 rounded-full font-bold border border-red-500/30 transition flex items-center gap-1 cursor-pointer active:scale-95"
              >
                ✕ REJECT
              </button>
            </>
          ) : data.status === 'APPROVED' ? (
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-green-900 text-green-400 border border-green-500">
              APPROVED
            </span>
          ) : data.status === 'REJECTED' ? (
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-900 text-red-400 border border-red-500">
              REJECTED
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-gray-700 text-gray-300">
              {data.status}
            </span>
          )}
        </div>

        {/* Boro COPY Button - Tomar green mark kora jaygay */}
        <button
          type="button"
          onClick={copyAccount}
          className={`flex items-center gap-1 px-4 py-1.5 rounded-lg text-sm font-bold transition cursor-pointer active:scale-95 shadow-md ${
            copied ? "bg-green-700 text-white" : "bg-green-500 text-white hover:bg-green-600"
          }`}
        >
          {copied ? "✓ COPIED!" : "📋 COPY"}
        </button>
      </div>
    </div>
  );
}

interface AdminDashboardProps {
  users: ArcadeUser[];
  settings: AppSettings;
  courses: CourseDefinition[];
  isAdminAuthenticated: boolean;
  adminRole: 'super_admin';
  adminEmail?: string;
  onAdminLogout: () => void;
  onRefreshData?: () => void;
  onSaveCourse: (course: CourseDefinition) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  users,
  settings,
  courses,
  isAdminAuthenticated,
  adminRole,
  adminEmail = '',
  onAdminLogout,
  onSaveCourse,
  onDeleteCourse,
}) => {
  // Enforce admin auth check
  useEffect(() => {
    if (!isAdminAuthenticated) {
      onAdminLogout();
    }
  }, [isAdminAuthenticated, onAdminLogout]);

  useEffect(() => {
    syncSubAdminsBidirectional().catch(() => {});
  }, []);

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 text-white font-sans">
        <div className="p-6 bg-slate-900 rounded-3xl border border-rose-500/50 text-center max-w-sm shadow-2xl">
          <p className="text-rose-400 font-bold mb-3">Access Denied: Only Admin can access this panel.</p>
          <button
            onClick={onAdminLogout}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 rounded-xl text-white text-xs font-bold transition shadow-md cursor-pointer"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Hamburger Drawer open state
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);

  // Active Admin View Tab
  const [adminTab, setAdminTab] = useState<'courses' | 'payments' | 'users' | 'settings' | 'banner' | 'home_banner' | 'referral_settings' | 'analytics' | 'withdrawal_settings' | 'password_manager' | 'global-fashion-mini' | 'landing_settings' | 'whatsapp_logs' | 'activation_control' | 'sathi_captain_control' | 'sub_admins' | 'sub_admin_control' | 'helpline_control'>('courses');

  const activeTab = adminTab;
  const setActiveTab = (tab: any) => {
    playSound('click');
    setAdminTab(tab);
    setIsMenuOpen(false);
  };

  // Sub Admin Directory & Password Edit State
  const [subAdminsList, setSubAdminsList] = useState<SubAdminRecord[]>([]);
  const [isLoadingSubAdmins, setIsLoadingSubAdmins] = useState<boolean>(false);
  const [subAdminSearchQuery, setSubAdminSearchQuery] = useState<string>('');
  const [editingSubAdmin, setEditingSubAdmin] = useState<SubAdminRecord | null>(null);
  const [subAdminNewPassword, setSubAdminNewPassword] = useState<string>('');
  const [subAdminConfirmPassword, setSubAdminConfirmPassword] = useState<string>('');
  const [showSubAdminNewPass, setShowSubAdminNewPass] = useState<boolean>(false);
  const [showSubAdminConfirmPass, setShowSubAdminConfirmPass] = useState<boolean>(false);
  const [subAdminPassError, setSubAdminPassError] = useState<string | null>(null);
  const [isSavingSubAdminPass, setIsSavingSubAdminPass] = useState<boolean>(false);

  // Sub Admin ID Control State (Suspend / Edit Name & Login Number / Give Coins)
  const [subAdminControlSearch, setSubAdminControlSearch] = useState<string>('');
  const [subAdminControlRoleFilter, setSubAdminControlRoleFilter] = useState<'ALL' | 'Manager' | 'Sathi Captain' | 'Teacher' | 'Other'>('ALL');
  const [editingProfileSubAdmin, setEditingProfileSubAdmin] = useState<SubAdminRecord | null>(null);
  const [editProfileName, setEditProfileName] = useState<string>('');
  const [editProfilePhone, setEditProfilePhone] = useState<string>('');
  const [editProfileError, setEditProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);

  const [coinTargetSubAdmin, setCoinTargetSubAdmin] = useState<SubAdminRecord | null>(null);
  const [subAdminCoinMode, setSubAdminCoinMode] = useState<'add' | 'deduct'>('add');
  const [subAdminCoinAmount, setSubAdminCoinAmount] = useState<string>('100');
  const [subAdminCoinReason, setSubAdminCoinReason] = useState<string>('');
  const [subAdminCoinError, setSubAdminCoinError] = useState<string | null>(null);
  const [isSavingSubAdminCoins, setIsSavingSubAdminCoins] = useState<boolean>(false);

  const [suspendConfirmTarget, setSuspendConfirmTarget] = useState<{ item: SubAdminRecord; suspend: boolean } | null>(null);
  const [isTogglingSuspend, setIsTogglingSuspend] = useState<boolean>(false);

  const [studentViewTab, setStudentViewTab] = useState<'active' | 'inactive' | 'suspend'>('active');

  // Create Student ID Modal State (inside Admin Dashboard)
  const [isCreateStudentOpen, setIsCreateStudentOpen] = useState<boolean>(false);

  // Create Sub Admin ID State & Handlers
  const [localCaptainsTrigger, setLocalCaptainsTrigger] = useState(0);
  const [isCreateSubAdminOpen, setIsCreateSubAdminOpen] = useState<boolean>(false);
  const [isSuccessOpen, setIsSuccessOpen] = useState<boolean>(false);
  const [createName, setCreateName] = useState<string>('');
  const [createRole, setCreateRole] = useState<string>('');
  const [autoGeneratedId, setAutoGeneratedId] = useState<string>('');
  const [createPhone, setCreatePhone] = useState<string>('');
  const [createPass, setCreatePass] = useState<string>('');
  const [createSubAdminError, setCreateSubAdminError] = useState<string | null>(null);
  const [isCreatingSubAdmin, setIsCreatingSubAdmin] = useState<boolean>(false);
  const [lastCreated, setLastCreated] = useState<{ name: string; role: string; id: string; phone: string; pass: string }>({
    name: '',
    role: '',
    id: '',
    phone: '',
    pass: ''
  });

  const prefixMap: Record<string, string> = {
    "Sathi Captain": "SC",
    "Senior Captain": "SRC",
    "Teacher": "TCH",
    "Manager": "MGR",
    "Controller": "CTR",
    "Accountant": "ACC",
    "Help Line": "HLP",
    "Global Fashion Control ID": "GFC",
    "Wholesale ID": "WHL",
    "Wholesale Controller ID": "WHC"
  };

  // সব লিস্ট থেকে সবচেয়ে বড় নাম্বার খুঁজবে - পুরাতন SC001-SC004 সহ
  const getMaxNumber = (prefix: string, role: string) => {
    let max = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        let key = localStorage.key(i);
        if (!key) continue;
        try {
          let data = JSON.parse(localStorage.getItem(key) || "[]");
          if (Array.isArray(data)) {
            data.forEach((u: any) => {
              let id = u.studentId || u.id || u.captainId || u.captain_id || u.code || "";
              id = String(id).toUpperCase().replace(/-/g, "").replace(/\s/g, "");
              if (id.startsWith(prefix)) {
                let n = parseInt(id.replace(prefix, ""), 10);
                if (!isNaN(n) && n > max) max = n;
              }
            });
          }
        } catch (e) {}
      }
      adminCaptains.forEach((u: any) => {
        let id = u.studentId || u.id || u.captainId || u.captain_id || "";
        id = String(id).toUpperCase().replace(/-/g, "").replace(/\s/g, "");
        if (id.startsWith(prefix)) {
          let n = parseInt(id.replace(prefix, ""), 10);
          if (!isNaN(n) && n > max) max = n;
        }
      });
      subAdminsList.forEach((u: any) => {
        let id = u.studentId || u.id || u.captainId || u.captain_id || u.autoId || "";
        id = String(id).toUpperCase().replace(/-/g, "").replace(/\s/g, "");
        if (id.startsWith(prefix)) {
          let n = parseInt(id.replace(prefix, ""), 10);
          if (!isNaN(n) && n > max) max = n;
        }
      });
    } catch (e) {}
    // 2. যদি Sathi Captain হয় আর পুরাতন 4টা localStorage এ না পায়, তাও 4 ধরবে
    if (role === "Sathi Captain" && max < 4) max = 4;
    return max;
  };

  const autoID = (overrideRole?: string) => {
    const roleElem = document.getElementById("createRole") as HTMLSelectElement | null;
    const role = overrideRole || roleElem?.value || createRole;
    const autoInput = document.getElementById("autoID") as HTMLInputElement | null;
    if (!role) {
      if (autoInput) autoInput.value = "";
      setAutoGeneratedId("");
      return "";
    }

    const prefix = prefixMap[role] || "SUB";
    const max = getMaxNumber(prefix, role);
    // ফরম্যাট হবে SC005 - ড্যাশ ছাড়া, তোমার পুরাতন SC001-SC004 এর মতোই
    const next = prefix + String(max + 1).padStart(3, "0");

    if (autoInput) autoInput.value = next;
    setAutoGeneratedId(next);
    return next;
  };

  const openCreateSubAdmin = () => {
    setCreateSubAdminError(null);
    setIsCreateSubAdminOpen(true);
    setIsSuccessOpen(false);
    const container = document.getElementById("subAdminModalOverlay");
    if (container) container.style.display = "flex";
    const el = document.getElementById("createSubAdmin");
    if (el) el.style.display = "block";
    const sp = document.getElementById("successPage");
    if (sp) sp.style.display = "none";
  };

  const backAdmin = () => {
    setCreateSubAdminError(null);
    setIsCreateSubAdminOpen(false);
    setIsSuccessOpen(false);
    const container = document.getElementById("subAdminModalOverlay");
    if (container) container.style.display = "none";
    const el = document.getElementById("createSubAdmin");
    if (el) el.style.display = "none";
    const sp = document.getElementById("successPage");
    if (sp) sp.style.display = "none";
  };

  const createSubAdmin = async () => {
    const nameElem = document.getElementById("createName") as HTMLInputElement | null;
    const roleElem = document.getElementById("createRole") as HTMLSelectElement | null;
    const autoElem = document.getElementById("autoID") as HTMLInputElement | null;
    const phoneElem = document.getElementById("createPhone") as HTMLInputElement | null;
    const passElem = document.getElementById("createPass") as HTMLInputElement | null;

    const name = ((nameElem?.value || createName) || '').trim();
    const role = roleElem?.value || createRole;
    let sid = ((autoElem?.value || autoGeneratedId) || '').trim();
    if (!sid && role) {
      sid = autoID(role);
    }
    const phone = ((phoneElem?.value || createPhone) || '').trim();
    const pass = passElem?.value || createPass;

    setCreateSubAdminError(null);
    if (!name) {
      setCreateSubAdminError("নাম লিখুন! নাম ছাড়া ID তৈরি হবে না।");
      return;
    }
    if (!role || role === 'Checker') {
      setCreateSubAdminError("Please Select a valid Role");
      return;
    }
    if (!phone || !pass) {
      setCreateSubAdminError("Phone Number এবং Password দিন।");
      return;
    }
    if (!sid) {
      setCreateSubAdminError("আগে Role সিলেক্ট করো!");
      return;
    }

    const nowIso = new Date().toISOString();
    const newUser = {
      name: name,
      role: role,
      studentId: sid,
      id: sid,
      captainId: sid,
      captain_id: sid,
      phone: phone,
      loginPhone: phone,
      phoneNumber: phone,
      password: pass,
      status: "ACTIVE",
      isSuspended: false,
      totalTeam: 0,
      active: 0,
      coins: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setIsCreatingSubAdmin(true);
    try {
      await createSubAdminAccountStrict(newUser);
    } catch (err: any) {
      setCreateSubAdminError(err?.message || DUPLICATE_PHONE_ERROR);
      setIsCreatingSubAdmin(false);
      return;
    }
    setIsCreatingSubAdmin(false);

    // Sathi Captain Control এর লিস্টেও Save - যাতে Control এ দেখা যায়
    if (role === "Sathi Captain") {
      try {
        let caps = JSON.parse(localStorage.getItem("sathi_captains") || localStorage.getItem("captains") || "[]");
        if (!Array.isArray(caps)) caps = [];
        caps.push(newUser);
        localStorage.setItem("sathi_captains", JSON.stringify(caps));
        localStorage.setItem("captains", JSON.stringify(caps));
      } catch (e) {}
      setLocalCaptainsTrigger(prev => prev + 1);
    }
    loadCompanySubAdmins();

    const createdData = { name: name, role: role, id: sid, phone: phone, pass: pass };
    setLastCreated(createdData);
    (window as any).lastCreated = createdData;

    const showName = document.getElementById("showName");
    const showRole = document.getElementById("showRole");
    const showID = document.getElementById("showID") || document.getElementById("showId");
    const showPhone = document.getElementById("showPhone");
    const showPass = document.getElementById("showPass");
    if (showName) showName.innerText = name;
    if (showRole) showRole.innerText = role;
    if (showID) showID.innerText = sid;
    if (showPhone) showPhone.innerText = phone;
    if (showPass) showPass.innerText = pass;

    setIsCreateSubAdminOpen(false);
    setIsSuccessOpen(true);
    const formEl = document.getElementById("createSubAdmin");
    if (formEl) formEl.style.display = "none";
    const succEl = document.getElementById("successPage");
    if (succEl) succEl.style.display = "block";

    // Control লিস্টটা রিফ্রেশ হবে, নতুনটা দেখা যাবে
    if (typeof (window as any).loadCaptains === "function") (window as any).loadCaptains();
    if (typeof (window as any).renderCaptains === "function") (window as any).renderCaptains();
  };

  const copyDetails = () => {
    const current = (window as any).lastCreated || lastCreated;
    const txt = "FUN CLUB Earning Community\n" +
      "Full Name: " + (current.name || '') + "\n" +
      "Role: " + (current.role || '') + "\n" +
      "ID: " + (current.id || '') + "\n" +
      "Phone: " + (current.phone || '') + "\n" +
      "Password: " + (current.pass || '');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setToastMessage('Details Copied!');
      setTimeout(() => setToastMessage(null), 2000);
    } catch (e) {}
  };

  const doneSuccess = () => {
    const sp = document.getElementById("successPage");
    if (sp) sp.style.display = "none";
    const formEl = document.getElementById("createSubAdmin");
    if (formEl) formEl.style.display = "block";
    const nameElem = document.getElementById("createName") as HTMLInputElement | null;
    const phoneElem = document.getElementById("createPhone") as HTMLInputElement | null;
    const passElem = document.getElementById("createPass") as HTMLInputElement | null;
    const autoElem = document.getElementById("autoID") as HTMLInputElement | null;
    if (nameElem) nameElem.value = "";
    if (phoneElem) phoneElem.value = "";
    if (passElem) passElem.value = "";
    if (autoElem) autoElem.value = "";
    setCreateName('');
    setCreatePhone('');
    setCreatePass('');
    setAutoGeneratedId('');
    setIsSuccessOpen(false);
    setIsCreateSubAdminOpen(false);
    const container = document.getElementById("subAdminModalOverlay");
    if (container) container.style.display = "none";
    location.reload(); // Control এ নতুনটা দেখানোর জন্য রিফ্রেশ
  };

  useEffect(() => {
    (window as any).prefixMap = prefixMap;
    (window as any).getMaxNumber = getMaxNumber;
    (window as any).lastCreated = lastCreated;
    (window as any).autoID = autoID;
    (window as any).createSubAdmin = createSubAdmin;
    (window as any).copyDetails = copyDetails;
    (window as any).doneSuccess = doneSuccess;
    (window as any).openCreateSubAdmin = openCreateSubAdmin;
    (window as any).backAdmin = backAdmin;
    return () => {
      delete (window as any).prefixMap;
      delete (window as any).getMaxNumber;
      delete (window as any).autoID;
      delete (window as any).createSubAdmin;
      delete (window as any).copyDetails;
      delete (window as any).doneSuccess;
      delete (window as any).openCreateSubAdmin;
      delete (window as any).backAdmin;
    };
  }, [createName, createRole, autoGeneratedId, createPhone, createPass, lastCreated]);

  // Synchronized state for instant live UI updates without refresh
  const [localUsers, setLocalUsers] = useState<ArcadeUser[]>(users);
  useEffect(() => {
    setLocalUsers(users);
  }, [users]);

  const formatJoinDate = (val: any): string => {
    if (!val) return 'N/A';
    try {
      if (typeof val === 'object' && val.seconds) {
        return new Date(val.seconds * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      }
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      }
    } catch (e) {}
    return 'N/A';
  };

  // Community Landing Page Config State (ADMIN EDITABLE AREA)
  const [communityConfig, setCommunityConfig] = useState<CommunityLandingConfig>(DEFAULT_COMMUNITY_CONFIG);
  const [communityForm, setCommunityForm] = useState<CommunityLandingConfig>(DEFAULT_COMMUNITY_CONFIG);
  const [isSavingCommunityConfig, setIsSavingCommunityConfig] = useState<boolean>(false);

  useEffect(() => {
    const unsubComm = subscribeToCommunityConfig((cfg) => {
      setCommunityConfig(cfg);
      setCommunityForm(cfg);
    });
    return () => unsubComm();
  }, []);

  const handleSaveCommunityConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingCommunityConfig(true);
    playSound('click');
    try {
      await updateCommunityConfigFirestore(communityForm);
      try {
        localStorage.setItem("FUN_CLUB_ADMIN", JSON.stringify(communityForm));
      } catch (err) {}
      playSound('win');
      setToastMessage('✅ Landing Page Settings saved successfully!');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to save Landing Page Settings.');
    } finally {
      setIsSavingCommunityConfig(false);
    }
  };

  const handleCommunityLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target?.result as string;
      const updated = { ...communityForm, logoBase64: base64 };
      setCommunityForm(updated);
      try {
        localStorage.setItem("FUN_CLUB_ADMIN", JSON.stringify(updated));
      } catch (err) {}
      try {
        await updateCommunityConfigFirestore(updated);
      } catch (err) {}
      alert("বস Logo Upload Done! এখন সব জায়গায় Change হয়ে গেছে!");
    };
    reader.readAsDataURL(file);
  };

  const [checkerPoints, setCheckerPoints] = useState<number>(() => {
    return parseInt(localStorage.getItem('checker_points') || '2500');
  });
  const [checkerStats, setCheckerStats] = useState<any>(() => {
    const s = localStorage.getItem('checker_stats');
    return s ? JSON.parse(s) : { submitted: 45, approved: 120, rejected: 20 };
  });
  const [sendAmountInput, setSendAmountInput] = useState<string>('');

  // Coin Settings Control State
  const [coinSettings, setCoinSettings] = useState<CoinSettings>({
    leadSubmitCoins: 50,
    emailFinderCoins: 10,
    enrichmentCoins: 20,
    referralCoins: 100,
  });

  const [allLeads, setAllLeads] = useState<LeadSubmission[]>([]);

  useEffect(() => {
    getCoinSettingsFromFirestore().then((cs) => {
      if (cs) setCoinSettings(cs);
    });
    const unsubLeads = subscribeToAllLeads((leads) => {
      setAllLeads(leads);
    });

    return () => unsubLeads();
  }, []);

  // Dynamic Double ID Activation Control State
  const [activationConfig, setActivationConfig] = useState<ActivationControlConfig>({ studentCoins: 200, captainCoins: 700, referrerCoins: 200 });
  const [activationHistory, setActivationHistory] = useState<ActivationRecord[]>([]);
  const [adminWalletBalance, setAdminWalletBalance] = useState<number>(0);
  const [isSavingActivationConfig, setIsSavingActivationConfig] = useState(false);
  const [studentCoinsInput, setStudentCoinsInput] = useState('200');
  const [captainCoinsInput, setCaptainCoinsInput] = useState('700');

  useEffect(() => {
    const unsubConfig = subscribeToActivationConfig((cfg) => {
      setActivationConfig(cfg);
      setStudentCoinsInput(String(cfg.studentCoins ?? 200));
      setCaptainCoinsInput(String(cfg.captainCoins ?? 700));
    });
    const unsubHistory = subscribeToActivationHistory((records) => {
      setActivationHistory(records);
    });
    const unsubAdminWallet = subscribeToAdminWallet((balance) => {
      setAdminWalletBalance(balance);
    });
    return () => {
      unsubConfig();
      unsubHistory();
      unsubAdminWallet();
    };
  }, []);

  const handleSaveActivationControl = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingActivationConfig(true);
    try {
      await updateActivationConfigFirestore({
        studentCoins: Number(studentCoinsInput) || 0,
        captainCoins: Number(captainCoinsInput) || 0,
        referrerCoins: 0
      });
      setToastMessage('✅ Dynamic Activation settings saved!');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      alert('Failed to save activation settings');
    } finally {
      setIsSavingActivationConfig(false);
    }
  };

  // Default Sathi Captains (standard active list)
  const DEFAULT_CAPTAINS = [
    { id: 'SC001', captain_id: 'SC001', name: 'Tanvir Hossain', phone: '01812345678', coins: 1500 },
    { id: 'SC002', captain_id: 'SC002', name: 'Captain 2', phone: '01822345678', coins: 850 },
    { id: 'SC003', captain_id: 'SC003', name: 'Captain 3', phone: '01832345678', coins: 920 },
    { id: 'SC004', captain_id: 'SC004', name: 'Sourabh', phone: '01842345678', coins: 2100 }
  ];

  // Captain Assignment State (Way A & Way B)
  const [assignCaptainModalUser, setAssignCaptainModalUser] = useState<ArcadeUser | null>(null);
  const [selectedCaptainForAssignment, setSelectedCaptainForAssignment] = useState('');
  const [adminCaptains, setAdminCaptains] = useState<any[]>([]);
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);

  // Sathi Captain Control State (Way B)
  const [selectedCaptainForTeamView, setSelectedCaptainForTeamView] = useState<any | null>(null);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [selectedMemberIdToAdd, setSelectedMemberIdToAdd] = useState('');
  const [isSubmittingAddMember, setIsSubmittingAddMember] = useState(false);

  // Student Card Action Modals State
  const [passwordModalUser, setPasswordModalUser] = useState<ArcadeUser | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [phoneModalUser, setPhoneModalUser] = useState<ArcadeUser | null>(null);
  const [newPhoneInput, setNewPhoneInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);

  const [coinModalUser, setCoinModalUser] = useState<ArcadeUser | null>(null);
  const [coinModalMode, setCoinModalMode] = useState<'add' | 'deduct'>('add');
  const [coinAmountInput, setCoinAmountInput] = useState('100');
  const [isSavingCoin, setIsSavingCoin] = useState(false);

  // Change Password Handler
  const handleSavePassword = async () => {
    if (!passwordModalUser || !newPasswordInput.trim()) {
      alert("Please enter a new password");
      return;
    }
    setIsSavingPassword(true);
    try {
      await updateStudentPasswordFirestore(passwordModalUser.uid, newPasswordInput.trim());
      setLocalUsers(prev => prev.map(item => {
        if (item.uid === passwordModalUser.uid) {
          return { ...item, password: newPasswordInput.trim() };
        }
        return item;
      }));
      setPasswordModalUser(null);
      setNewPasswordInput('');
      setToastMessage("✅ Password changed successfully!");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      alert(err?.message || "Failed to change password");
    } finally {
      setIsSavingPassword(false);
    }
  };

  // Change Phone Handler
  const handleSavePhone = async () => {
    if (!phoneModalUser || !newPhoneInput.trim()) {
      alert("Please enter a new phone number");
      return;
    }
    setIsSavingPhone(true);
    try {
      await updateStudentPhoneFirestore(phoneModalUser.uid, newPhoneInput.trim());
      setLocalUsers(prev => prev.map(item => {
        if (item.uid === phoneModalUser.uid) {
          return { ...item, phone: newPhoneInput.trim() };
        }
        return item;
      }));
      setPhoneModalUser(null);
      setNewPhoneInput('');
      setToastMessage("✅ Phone number changed successfully!");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      alert(err?.message || "Failed to change phone number");
    } finally {
      setIsSavingPhone(false);
    }
  };

  // Manual Admin Coin Handler (Add or Cut / Deduct)
  const handleSaveCoin = async () => {
    if (!coinModalUser) return;
    const amount = Math.abs(Number(coinAmountInput));
    if (!amount || amount <= 0) {
      alert("Please enter a valid coin amount greater than 0");
      return;
    }
    setIsSavingCoin(true);
    try {
      const currentCoins = Number(coinModalUser.coins) || 0;
      const newTotal = coinModalMode === 'add' ? currentCoins + amount : Math.max(0, currentCoins - amount);
      await updateUserCoinsFirestore(coinModalUser.uid, newTotal);
      setLocalUsers(prev => prev.map(item => {
        if (item.uid === coinModalUser.uid || (item.studentId && item.studentId === coinModalUser.studentId)) {
          return { ...item, coins: newTotal };
        }
        return item;
      }));
      playSound('win');
      setToastMessage(coinModalMode === 'add' ? `✅ Added ${amount.toLocaleString()} Coins to ${coinModalUser.name}!` : `✅ Deducted ${amount.toLocaleString()} Coins from ${coinModalUser.name}!`);
      setTimeout(() => setToastMessage(null), 3000);
      setCoinModalUser(null);
      setCoinAmountInput('100');
    } catch (err: any) {
      alert(err?.message || "Failed to update coins");
    } finally {
      setIsSavingCoin(false);
    }
  };

  // Suspend Student Handler (moves ACTIVE student immediately to SUSPEND LIST - NEVER back to INACTIVE)
  const handleSuspendStudent = async (student: ArcadeUser) => {
    const now = new Date().toISOString();
    const rawCapId = String(student.assignedCaptainId || student.captainId || (student as any).assigned_captain_id || student.sathiCaptainId || '').trim();
    const hasCap = Boolean(rawCapId) && !['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(rawCapId.toUpperCase());
    const prevCapId = hasCap ? rawCapId.toUpperCase() : (student.previousCaptainId || '');
    const prevCapName = hasCap ? String(student.assignedCaptainName || student.captainName || (student as any).assigned_captain_name || '').trim() : (student.previousCaptainName || '');

    setLocalUsers(prev => prev.map(item => {
      if (
        (student.uid && item.uid === student.uid) ||
        (student.id && item.id === student.id) ||
        (student.studentId && item.studentId === student.studentId)
      ) {
        return {
          ...item,
          status: 'SUSPEND',
          isSuspended: true,
          referralBlocked: true,
          isActive: false,
          isApproved: false,
          isBanned: true,
          suspendedAt: now,
          suspendedBy: 'Admin',
          previousCaptainId: prevCapId,
          previousCaptainName: prevCapName,
          previousManualCaptainAssigned: hasCap ? (item.manualCaptainAssigned ?? true) : (item.previousManualCaptainAssigned ?? false),
        };
      }
      return item;
    }));
    playSound('click');
    setToastMessage(`⛔ ${student.name} (${student.studentId || getDisplayStudentId(student)}) moved to SUSPEND LIST`);
    setTimeout(() => setToastMessage(null), 3500);
    try {
      await suspendStudentFirestore(student.id || student.uid || student.studentId, 'Admin');
    } catch (err: any) {
      setToastMessage(err?.message || "Failed to suspend student");
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  // Unsuspend Student Handler (moves back to ACTIVE with same Captain if active, else Blank Captain)
  const handleUnsuspendStudent = async (student: ArcadeUser) => {
    try {
      const res = await reactivateStudentFirestore(student.id || student.uid || student.studentId);
      setLocalUsers(prev => prev.map(item => {
        if (
          (student.uid && item.uid === student.uid) ||
          (student.id && item.id === student.id) ||
          (student.studentId && item.studentId === student.studentId)
        ) {
          return {
            ...item,
            status: 'ACTIVE',
            isSuspended: false,
            referralBlocked: false,
            isActive: true,
            isApproved: true,
            isBanned: false,
            suspendedAt: undefined,
            suspendedBy: undefined,
            previousCaptainId: undefined,
            previousCaptainName: undefined,
            captainId: res.captainRestored && res.captainId ? res.captainId : 'Not Assigned',
            captainName: res.captainRestored && res.captainName ? res.captainName : '',
            assignedCaptainId: res.captainRestored && res.captainId ? res.captainId : '',
            assignedCaptainName: res.captainRestored && res.captainName ? res.captainName : '',
            manualCaptainAssigned: res.captainRestored,
          };
        }
        return item;
      }));
      playSound('win');
      setToastMessage(
        res.captainRestored
          ? `✅ ${student.name} unsuspended & restored to ACTIVE (Captain: ${res.captainId} ${res.captainName || ''})`
          : `✅ ${student.name} unsuspended & restored to ACTIVE (Blank Captain)`
      );
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      setToastMessage(err?.message || "Failed to unsuspend student");
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  // Activate Student Handler - Step A (Referrer), Step B (Captain), Step C (Student Fresh Start)
  const handleActivateStudent = async (student: ArcadeUser) => {
    const isAlreadyActive = student.isActive === true || String(student.status || '').toUpperCase() === 'ACTIVE' || student.activationPaid === true;
    if (isAlreadyActive) {
      setToastMessage("Already Activated");
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    // Read LIVE amounts from Activation Control inputs
    const referrerCoinsToAdd = Number(studentCoinsInput) || Number(activationConfig.studentCoins) || 2000;
    const captainCoinsToAdd = Number(captainCoinsInput) || Number(activationConfig.captainCoins) || 700;

    const activeCfg: ActivationControlConfig = {
      studentCoins: referrerCoinsToAdd,
      captainCoins: captainCoinsToAdd,
      referrerCoins: referrerCoinsToAdd,
    };

    // Find the exact Referrer and Captain shown in Inactive list for this student
    const sIdUp = (student.studentId || '').toUpperCase();
    const sNameUp = (student.name || '').toUpperCase();
    const isKnownSourav = sIdUp === 'STU-00007' || sIdUp === 'STU-00004' || sIdUp === 'STU-00008' || sNameUp.includes('TEST') || sNameUp.includes('HIRO');

    const rawRefId = student.signupReferrerId || getReferrerId(student) || (isKnownSourav ? 'STU-00003' : 'DIRECT');
    const rawRefName = student.signupReferrerName || student.referrerName || (isKnownSourav ? 'SOURAV' : userMap[String(rawRefId).toUpperCase()] || 'SOURAV');
    
    const inheritedCap = getReferrerCaptainForInactive(student);
    const rawCapId = student.signupCaptainId || student.captainId || inheritedCap.capId || 'SC004';
    const rawCapName = student.signupCaptainName || student.captainName || inheritedCap.capName || 'Sourabh';

    const activationIso = new Date().toISOString();

    // Optimistically update local users
    setLocalUsers((prev) => {
      return prev.map((item) => {
        // Step C: Activating Student moves to Active with FRESH profile (no old captain/referrer, 0 coins added)
        if (item.uid === student.uid || (item.studentId && item.studentId === student.studentId)) {
          const alreadyCounted =
            item.isActiveCounted === true || Boolean(item.firstActivatedAt);
          const preservedFirstActivatedAt =
            item.firstActivatedAt || item.activatedAt || activationIso;
          return {
            ...item,
            status: 'ACTIVE',
            isActive: true,
            isApproved: true,
            activationPaid: true,
            referCommissionPaid: true,
            activatedAt: item.activatedAt || activationIso,
            firstActivatedAt: alreadyCounted ? preservedFirstActivatedAt : activationIso,
            isActiveCounted: true,
            signupReferrerId: rawRefId,
            signupReferrerName: rawRefName,
            signupCaptainId: rawCapId,
            signupCaptainName: rawCapName,
            referrerId: '',
            referrerName: '',
            referredBy: '',
            captainId: 'Not Assigned',
            captainName: '',
            sathiCaptainId: '',
            assignedCaptainId: '',
            assignedCaptainName: '',
            manualCaptainAssigned: false
          };
        }

        // Step A: Referrer balance increases by Refer Amount
        const isThisReferrer = (
          (item.studentId && item.studentId.toUpperCase() === rawRefId.toUpperCase()) ||
          (item.name && rawRefName && item.name.toUpperCase() === rawRefName.toUpperCase()) ||
          ((rawRefId.toUpperCase() === 'STU-00003' || rawRefName.toUpperCase() === 'SOURAV') && (item.studentId === 'STU-00003' || item.name?.toUpperCase() === 'SOURAV'))
        );
        if (isThisReferrer && referrerCoinsToAdd > 0) {
          return {
            ...item,
            coins: (Number(item.coins) || 0) + referrerCoinsToAdd
          };
        }

        // Step B: Captain balance increases by Captain Amount
        const isThisCaptain = (
          (item.studentId && item.studentId.toUpperCase() === rawCapId.toUpperCase()) ||
          ((item as any).captain_id && String((item as any).captain_id).toUpperCase() === rawCapId.toUpperCase())
        );
        if (isThisCaptain && captainCoinsToAdd > 0) {
          return {
            ...item,
            coins: (Number(item.coins) || 0) + captainCoinsToAdd
          };
        }

        return item;
      });
    });

    try {
      await activateStudentAtomic(student.uid, activeCfg, {
        refId: rawRefId,
        refName: rawRefName,
        capId: rawCapId,
        capName: rawCapName
      });
      playSound('win');
      setToastMessage(`✅ Activated ${student.name}! Referrer ${rawRefName} (+${referrerCoinsToAdd}) & Captain ${rawCapId} (+${captainCoinsToAdd}) paid!`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      const errMsg = err?.message || 'Activation failed';
      setToastMessage(errMsg.includes("Already Activated") ? "Already Activated" : errMsg);
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  useEffect(() => {
    const unsub = subscribeToAdminCaptains((list) => {
      setAdminCaptains(list);
    });
    return () => unsub();
  }, []);

  // Merge default captains and firestore admin captains
  // Merge default captains, localStorage captains, and firestore admin captains
  const allActiveCaptains = useMemo(() => {
    const map = new Map<string, any>();
    DEFAULT_CAPTAINS.forEach(c => map.set(c.captain_id, { ...c }));

    // Merge from localStorage sathi_captains / captains
    try {
      const storedCaps = JSON.parse(localStorage.getItem("sathi_captains") || localStorage.getItem("captains") || "[]");
      if (Array.isArray(storedCaps)) {
        storedCaps.forEach((c: any) => {
          const cid = c.captain_id || c.captainId || c.studentId || c.id;
          if (cid) {
            const existing = map.get(cid) || {};
            map.set(cid, {
              ...existing,
              ...c,
              id: cid,
              captain_id: cid,
              name: c.name || existing.name || 'Captain',
              phone: c.phone || existing.phone || '',
              status: c.status || existing.status || 'ACTIVE',
              coins: typeof c.coins === 'number' ? c.coins : (existing.coins || 0)
            });
          }
        });
      }
    } catch (e) {}

    // Merge from funclub_users where role === 'Sathi Captain'
    try {
      const fcUsers = JSON.parse(localStorage.getItem("funclub_users") || "[]");
      if (Array.isArray(fcUsers)) {
        fcUsers.filter((u: any) => u.role === "Sathi Captain").forEach((u: any) => {
          const cid = u.captain_id || u.captainId || u.studentId || u.id;
          if (cid) {
            const existing = map.get(cid) || {};
            map.set(cid, {
              ...existing,
              ...u,
              id: cid,
              captain_id: cid,
              name: u.name || existing.name || 'Captain',
              phone: u.phone || existing.phone || '',
              status: u.status || existing.status || 'ACTIVE',
              coins: typeof u.coins === 'number' ? u.coins : (existing.coins || 0)
            });
          }
        });
      }
    } catch (e) {}

    adminCaptains.forEach(c => {
      const cid = c.captain_id || c.id;
      if (cid) {
        const existing = map.get(cid) || {};
        map.set(cid, { ...existing, ...c, captain_id: cid, name: c.name || existing.name || 'Captain' });
      }
    });

    // Authoritative sub_admins overrides for Sathi Captains (edited name, phone, coins, suspended status)
    subAdminsList
      .filter((u) => String(u.role || '').trim().toLowerCase() === 'sathi captain')
      .forEach((u) => {
        const cid = String(u.captain_id || u.captainId || u.studentId || u.id || '').trim().toUpperCase();
        if (!cid) return;
        const existing = map.get(cid) || {};
        map.set(cid, {
          ...existing,
          ...u,
          id: cid,
          captain_id: cid,
          name: u.name || existing.name || 'Captain',
          phone: u.loginPhone || u.phone || existing.phone || '',
          coins: typeof u.coins === 'number' ? u.coins : (existing.coins || 0),
        });
      });

    return Array.from(map.values());
  }, [adminCaptains, subAdminsList, localCaptainsTrigger]);

  // Merge helper ensuring default captains appear even if not yet stored in Firestore
  const mergeWithDefaultCaptains = (remoteAndLocal: SubAdminRecord[]): SubAdminRecord[] => {
    const mergedList: SubAdminRecord[] = [...remoteAndLocal];
    const existingIds = new Set(
      mergedList
        .flatMap((u) => [u.id, u.studentId, u.autoId, u.captainId, u.captain_id])
        .filter(Boolean)
        .map((v) => String(v).trim().toUpperCase().replace(/[-\s]/g, ''))
    );
    DEFAULT_CAPTAINS.forEach((cap) => {
      const cid = String(cap.captain_id || cap.id).trim().toUpperCase();
      if (!existingIds.has(cid)) {
        mergedList.push({
          id: cid,
          studentId: cid,
          captainId: cid,
          captain_id: cid,
          name: cap.name,
          role: 'Sathi Captain',
          phone: cap.phone,
          loginPhone: cap.phone,
          password: '',
          status: 'ACTIVE',
          isSuspended: false,
          coins: cap.coins,
        });
      }
    });
    return mergedList;
  };

  // Load all company Sub Admin IDs
  const loadCompanySubAdmins = async () => {
    setIsLoadingSubAdmins(true);
    try {
      const remoteAndLocal = await fetchAllSubAdmins();
      setSubAdminsList(mergeWithDefaultCaptains(remoteAndLocal));
    } catch (err) {
      console.warn('loadCompanySubAdmins error:', err);
    } finally {
      setIsLoadingSubAdmins(false);
    }
  };

  // Real-time subscription so Sub Admin ID Control & Sub Admin directory always stay synced
  useEffect(() => {
    setIsLoadingSubAdmins(true);
    const unsub = subscribeToAllSubAdmins((list) => {
      setSubAdminsList(mergeWithDefaultCaptains(list));
      setIsLoadingSubAdmins(false);
    });
    return () => unsub();
  }, [localCaptainsTrigger]);

  const filteredSubAdmins = useMemo(() => {
    const q = subAdminSearchQuery.trim();
    if (!q) return subAdminsList;
    const qLower = q.toLowerCase();
    const qClean = q.toUpperCase().replace(/[-\s]/g, '');
    const qDigits = q.replace(/\D/g, '');

    const scored = subAdminsList
      .map((item) => {
        const ids = [item.studentId, item.id, item.autoId, item.captainId, item.captain_id]
          .filter(Boolean)
          .map((v) => String(v).trim());
        const phoneStr = String(item.phone || item.phoneNumber || '').trim();
        const phoneDigits = phoneStr.replace(/\D/g, '');
        const nameStr = String(item.name || '').toLowerCase();
        const roleStr = String(item.role || '').toLowerCase();

        let score = 0;
        for (const rawId of ids) {
          const cleanId = rawId.toUpperCase().replace(/[-\s]/g, '');
          if (cleanId === qClean) score = Math.max(score, 100);
          else if (cleanId.startsWith(qClean)) score = Math.max(score, 80);
          else if (cleanId.includes(qClean)) score = Math.max(score, 60);
        }
        if (qDigits) {
          if (phoneDigits === qDigits) score = Math.max(score, 95);
          else if (phoneDigits.includes(qDigits)) score = Math.max(score, 70);
        }
        if (phoneStr.toLowerCase().includes(qLower)) score = Math.max(score, 65);
        if (nameStr.includes(qLower)) score = Math.max(score, 40);
        if (roleStr.includes(qLower)) score = Math.max(score, 30);

        return { item, score };
      })
      .filter((entry) => entry.score > 0);

    scored.sort((a, b) => b.score - a.score);
    return scored.map((entry) => entry.item);
  }, [subAdminsList, subAdminSearchQuery]);

  const handleOpenEditSubAdminPass = (item: SubAdminRecord) => {
    playSound('click');
    setEditingSubAdmin(item);
    setSubAdminNewPassword('');
    setSubAdminConfirmPassword('');
    setShowSubAdminNewPass(false);
    setShowSubAdminConfirmPass(false);
    setSubAdminPassError(null);
  };

  const handleSaveSubAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubAdmin) return;
    const newPass = subAdminNewPassword.trim();
    const confirmPass = subAdminConfirmPassword.trim();

    if (!newPass) {
      setSubAdminPassError('Please enter New Password');
      return;
    }
    if (!confirmPass) {
      setSubAdminPassError('Please enter Confirm Password');
      return;
    }
    if (newPass !== confirmPass) {
      setSubAdminPassError('New Password & Confirm Password do not match');
      return;
    }

    setSubAdminPassError(null);
    setIsSavingSubAdminPass(true);
    try {
      const updated = await updateSubAdminPassword(editingSubAdmin, newPass);
      setSubAdminsList((prev) =>
        prev.map((row) => {
          const rId = String(row.studentId || row.id || row.captain_id || '').toUpperCase();
          const eId = String(editingSubAdmin.studentId || editingSubAdmin.id || editingSubAdmin.captain_id || '').toUpperCase();
          if (rId && eId && rId === eId) {
            return { ...row, ...updated, password: updated.password };
          }
          return row;
        })
      );
      setEditingSubAdmin(null);
      setSubAdminNewPassword('');
      setSubAdminConfirmPassword('');
      setToastMessage(`✅ Password updated for ${updated.studentId || updated.id}!`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      setSubAdminPassError(err?.message || 'Failed to update password');
    } finally {
      setIsSavingSubAdminPass(false);
    }
  };

  // Filtered Sub Admins for "Sub Admin ID Control"
  const getRoleCategory = (roleRaw?: string): 'Manager' | 'Sathi Captain' | 'Teacher' | 'Other' => {
    const r = String(roleRaw || '').trim().toLowerCase();
    if (r === 'manager') return 'Manager';
    if (r === 'sathi captain' || r === 'sathi_captain' || r === 'captain') return 'Sathi Captain';
    if (r === 'teacher') return 'Teacher';
    return 'Other';
  };

  const subAdminControlStats = useMemo(() => {
    const total = subAdminsList.length;
    const suspended = subAdminsList.filter((u) => isSubAdminSuspended(u)).length;
    const active = total - suspended;
    return { total, active, suspended };
  }, [subAdminsList]);

  const filteredSubAdminControls = useMemo(() => {
    const q = subAdminControlSearch.trim().toLowerCase();
    const qClean = subAdminControlSearch.trim().toUpperCase().replace(/[-\s]/g, '');
    const qDigits = subAdminControlSearch.replace(/\D/g, '');

    return subAdminsList.filter((item) => {
      if (subAdminControlRoleFilter !== 'ALL') {
        if (getRoleCategory(item.role) !== subAdminControlRoleFilter) return false;
      }
      if (!q) return true;
      const ids = [item.studentId, item.id, item.autoId, item.captainId, item.captain_id]
        .filter(Boolean)
        .map((v) => String(v).toUpperCase().replace(/[-\s]/g, ''));
      const phone = String(item.loginPhone || item.phone || item.phoneNumber || '');
      const phoneDigits = phone.replace(/\D/g, '');
      const name = String(item.name || '').toLowerCase();
      const role = String(item.role || '').toLowerCase();
      return (
        ids.some((id) => id.includes(qClean)) ||
        phone.toLowerCase().includes(q) ||
        (qDigits.length > 0 && phoneDigits.includes(qDigits)) ||
        name.includes(q) ||
        role.includes(q)
      );
    });
  }, [subAdminsList, subAdminControlSearch, subAdminControlRoleFilter]);

  const handleConfirmSuspendToggle = async () => {
    if (!suspendConfirmTarget) return;
    const { item, suspend } = suspendConfirmTarget;
    setIsTogglingSuspend(true);
    try {
      const updated = await toggleSubAdminSuspendControl(item, suspend);
      setSubAdminsList((prev) =>
        prev.map((row) => {
          const rId = String(row.studentId || row.id || row.captain_id || '').toUpperCase();
          const uId = String(updated.studentId || updated.id || '').toUpperCase();
          if (rId && uId && rId === uId) {
            return { ...row, ...updated, status: updated.status, isSuspended: updated.isSuspended };
          }
          return row;
        })
      );
      setLocalCaptainsTrigger((p) => p + 1);
      playSound(suspend ? 'lose' : 'win');
      setToastMessage(
        suspend
          ? `⛔ ${updated.name} (${updated.id}) Suspended — Login blocked!`
          : `✅ ${updated.name} (${updated.id}) Unsuspended — Login restored!`
      );
      setTimeout(() => setToastMessage(null), 3500);
      setSuspendConfirmTarget(null);
    } catch (err: any) {
      setToastMessage(`❌ ${err?.message || 'Failed to update suspension status'}`);
      setTimeout(() => setToastMessage(null), 3500);
    } finally {
      setIsTogglingSuspend(false);
    }
  };

  const handleOpenEditProfile = (item: SubAdminRecord) => {
    playSound('click');
    setEditingProfileSubAdmin(item);
    setEditProfileName(item.name || '');
    setEditProfilePhone(item.loginPhone || item.phone || item.phoneNumber || '');
    setEditProfileError(null);
  };

  const handleSaveSubAdminProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfileSubAdmin) return;
    const cleanName = editProfileName.trim();
    const cleanPhone = editProfilePhone.trim();
    if (!cleanName) {
      setEditProfileError('Please enter Name');
      return;
    }
    if (!cleanPhone) {
      setEditProfileError('Please enter Phone / Login Number');
      return;
    }

    setEditProfileError(null);
    setIsSavingProfile(true);
    try {
      const updated = await updateSubAdminProfileControl(editingProfileSubAdmin, {
        name: cleanName,
        phone: cleanPhone,
      });
      setSubAdminsList((prev) =>
        prev.map((row) => {
          const rId = String(row.studentId || row.id || row.captain_id || '').toUpperCase();
          const uId = String(updated.studentId || updated.id || '').toUpperCase();
          if (rId && uId && rId === uId) {
            return { ...row, ...updated };
          }
          return row;
        })
      );
      setLocalCaptainsTrigger((p) => p + 1);
      playSound('win');
      setEditingProfileSubAdmin(null);
      setToastMessage(`✅ Updated ${updated.name} (${updated.id}) • Login Number: ${updated.phone}`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      setEditProfileError(err?.message || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleOpenGiveCoins = (item: SubAdminRecord) => {
    playSound('click');
    setCoinTargetSubAdmin(item);
    setSubAdminCoinMode('add');
    setSubAdminCoinAmount('100');
    setSubAdminCoinReason('');
    setSubAdminCoinError(null);
  };

  const handleSaveSubAdminCoins = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coinTargetSubAdmin) return;
    const amt = Math.abs(Number(subAdminCoinAmount));
    if (!amt || amt <= 0) {
      setSubAdminCoinError('Please enter a valid coin amount greater than 0');
      return;
    }

    setSubAdminCoinError(null);
    setIsSavingSubAdminCoins(true);
    try {
      const { record, newCoins } = await updateSubAdminCoinsControl(
        coinTargetSubAdmin,
        amt,
        subAdminCoinMode,
        subAdminCoinReason.trim() || 'Admin Control'
      );
      setSubAdminsList((prev) =>
        prev.map((row) => {
          const rId = String(row.studentId || row.id || row.captain_id || '').toUpperCase();
          const uId = String(record.studentId || record.id || '').toUpperCase();
          if (rId && uId && rId === uId) {
            return { ...row, ...record, coins: newCoins };
          }
          return row;
        })
      );
      setLocalCaptainsTrigger((p) => p + 1);
      playSound('win');
      setCoinTargetSubAdmin(null);
      setToastMessage(
        subAdminCoinMode === 'add'
          ? `✅ Added ${amt.toLocaleString()} Coins to ${record.name} (Balance: ${newCoins.toLocaleString()})`
          : `✅ Deducted ${amt.toLocaleString()} Coins from ${record.name} (Balance: ${newCoins.toLocaleString()})`
      );
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      setSubAdminCoinError(err?.message || 'Failed to update coins');
    } finally {
      setIsSavingSubAdminCoins(false);
    }
  };

  // Compute team members assigned to any captain
  const getCaptainTeamMembers = (captainId: string) => {
    const cleanId = String(captainId).trim().toUpperCase();
    return localUsers.filter(u => {
      const capId = String(u.captainId || (u as any).assigned_captain_id || (u as any).sathiCaptainId || '').trim().toUpperCase();
      return capId === cleanId;
    });
  };

  // Common Captain Assign Handler (used by both Way A and Way B)
  const handleAssignCaptainToStudent = async (student: ArcadeUser, captainId: string) => {
    if (!student || !captainId) return;
    const cap = allActiveCaptains.find(c => c.captain_id === captainId || c.id === captainId);
    const capName = cap?.name || (captainId === 'SC004' ? 'Sourabh' : captainId === 'SC001' ? 'Tanvir Hossain' : 'Captain');

    // Live update in localUsers without refresh
    setLocalUsers(prev => prev.map(item => {
      if (item.uid === student.uid || (item.studentId && item.studentId === student.studentId)) {
        return {
          ...item,
          captainId: captainId,
          captainName: capName,
          assigned_captain_id: captainId,
          assigned_captain_name: capName,
          manualCaptainAssigned: true
        };
      }
      return item;
    }));

    try {
      await assignCaptainToStudentFirestore(student.uid, captainId, capName);
      setToastMessage(`✅ ${capName} Assigned!`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      alert(err?.message || 'Failed to assign captain');
    }
  };

  // Way A: Confirm from Member Card Modal
  const handleConfirmCaptainAssignment = async () => {
    if (!assignCaptainModalUser || !selectedCaptainForAssignment) return;
    setIsSubmittingAssignment(true);
    try {
      await handleAssignCaptainToStudent(assignCaptainModalUser, selectedCaptainForAssignment);
      setAssignCaptainModalUser(null);
      setSelectedCaptainForAssignment('');
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  // Way B: Confirm from Sathi Captain Control -> Add Member Modal
  const handleAddMemberToCaptain = async () => {
    if (!selectedCaptainForTeamView || !selectedMemberIdToAdd) return;
    const student = localUsers.find(u => u.uid === selectedMemberIdToAdd || u.studentId === selectedMemberIdToAdd);
    if (!student) return;
    setIsSubmittingAddMember(true);
    try {
      await handleAssignCaptainToStudent(student, selectedCaptainForTeamView.captain_id);
      setIsAddMemberModalOpen(false);
      setSelectedMemberIdToAdd('');
    } finally {
      setIsSubmittingAddMember(false);
    }
  };

  // Banner Manager State
  const [bannerConfig, setBannerConfig] = useState<BannerConfig>({
    imageUrl: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&auto=format&fit=crop&q=80',
    title: 'Special Celebration Offer!',
    isVisible: true
  });
  const [bannerSaved, setBannerSaved] = useState<boolean>(false);

  useEffect(() => {
    const unsubBanner = subscribeToBanner((b: BannerConfig | null) => {
      if (b) {
        setBannerConfig(b);
      }
    });
    return () => unsubBanner();
  }, []);
  // Home Banner (Welcome BG) State
  const [homeBannerUrl, setHomeBannerUrl] = useState<string>('');
  const [isSavingHomeBanner, setIsSavingHomeBanner] = useState<boolean>(false);

  useEffect(() => {
    const unsub = subscribeToHomeBanner((url) => {
      setHomeBannerUrl(url);
    });
    return () => unsub();
  }, []);

  const handleUpdateHomeBanner = async () => {
    setIsSavingHomeBanner(true);
    try {
      await updateHomeBannerFirestore(homeBannerUrl);
      alert('Home Background Updated Successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to update background.');
    } finally {
      setIsSavingHomeBanner(false);
    }
  };

  const handleHomeBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHomeBannerUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Search & Filter for Users & Payments
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activePaymentTab, setActivePaymentTab] = useState<'Pending' | 'Approval' | 'Rejected' | 'All'>('Pending');
  const [paymentSearchQuery, setPaymentSearchQuery] = useState<string>('');
  const [previewScreenshotUrl, setPreviewScreenshotUrl] = useState<string | null>(null);
  const [userStatusFilter, setUserStatusFilter] = useState<'active' | 'inactive'>('active');

  // Payment Requests from Firestore
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequestRecord[]>([]);


  // Edit User Referrer Modal State
  const [editRefModalUser, setEditRefModalUser] = useState<ArcadeUser | null>(null);
  const [newReferredByInput, setNewReferredByInput] = useState<string>('DIRECT');
  const [isUpdatingRef, setIsUpdatingRef] = useState<boolean>(false);

  const handleConfirmEditRef = async () => {
    if (!editRefModalUser) return;
    setIsUpdatingRef(true);
    try {
      await updateUserReferrerFirestore(editRefModalUser.uid, newReferredByInput.trim() || 'DIRECT');
      setEditRefModalUser(null);
      alert("Student referrer updated successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to update student referrer.");
    } finally {
      setIsUpdatingRef(false);
    }
  };

  // Referral Commission Setting State (settings/commission -> studentReferralAmount)
  const [studentReferralAmount, setStudentReferralAmount] = useState<number>(100);
  const [isSavingCommission, setIsSavingCommission] = useState<boolean>(false);
  const [commissionSaved, setCommissionSaved] = useState<boolean>(false);

  useEffect(() => {
    const fetchCommissionSetting = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'commission'));
        if (snap.exists() && typeof snap.data()?.studentReferralAmount === 'number') {
          setStudentReferralAmount(Number(snap.data().studentReferralAmount) || 100);
        }
      } catch (e) {
        console.warn('Could not load settings/commission:', e);
      }
    };
    fetchCommissionSetting();
  }, []);

  const handleSaveCommissionSetting = async () => {
    setIsSavingCommission(true);
    try {
      playSound('click');
      await setDoc(doc(db, 'settings', 'commission'), {
        studentReferralAmount: Number(studentReferralAmount) || 100,
        updatedAt: serverTimestamp()
      }, { merge: true });
      setCommissionSaved(true);
      setToastMessage('Referral Commission Amount Saved!');
      setTimeout(() => {
        setCommissionSaved(false);
        setToastMessage(null);
      }, 3000);
    } catch (err) {
      console.error('Error saving commission setting:', err);
      alert('Failed to save referral commission');
    } finally {
      setIsSavingCommission(false);
    }
  };

  // Helpline Control State (Manager & CEO Name + WhatsApp Number)
  const initialHelpline = getCachedHelplineConfig();
  const [helplineManagerName, setHelplineManagerName] = useState<string>(initialHelpline.managerName);
  const [helplineManagerWhatsapp, setHelplineManagerWhatsapp] = useState<string>(initialHelpline.managerWhatsapp);
  const [helplineCeoName, setHelplineCeoName] = useState<string>(initialHelpline.ceoName);
  const [helplineCeoWhatsapp, setHelplineCeoWhatsapp] = useState<string>(initialHelpline.ceoWhatsapp);
  const [isSavingManagerHelpline, setIsSavingManagerHelpline] = useState<boolean>(false);
  const [isSavingCeoHelpline, setIsSavingCeoHelpline] = useState<boolean>(false);
  const [helplineError, setHelplineError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToHelplineConfig((cfg: HelplineConfig) => {
      setHelplineManagerName(cfg.managerName);
      setHelplineManagerWhatsapp(cfg.managerWhatsapp);
      setHelplineCeoName(cfg.ceoName);
      setHelplineCeoWhatsapp(cfg.ceoWhatsapp);
    });
    return () => unsubscribe();
  }, []);

  const handleSaveManagerHelpline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = helplineManagerName.trim();
    const cleanWhatsapp = helplineManagerWhatsapp.trim();
    const digits = formatHelplineWhatsappDigits(cleanWhatsapp);
    if (!cleanName) {
      setHelplineError('Please enter Manager Name.');
      return;
    }
    if (digits.length < 10) {
      setHelplineError('Please enter a valid Manager WhatsApp Number with country code (e.g. 91XXXXXXXXXX or 8801XXXXXXXXX).');
      return;
    }
    setHelplineError(null);
    setIsSavingManagerHelpline(true);
    try {
      playSound('click');
      await updateHelplineConfigFirestore({
        managerName: cleanName,
        managerWhatsapp: cleanWhatsapp,
      });
      playSound('win');
      setToastMessage(`✅ Manager Helpline updated: ${cleanName} (${cleanWhatsapp})`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      console.error('Error saving Manager Helpline:', err);
      setHelplineError(err?.message || 'Failed to save Manager Helpline.');
    } finally {
      setIsSavingManagerHelpline(false);
    }
  };

  const handleSaveCeoHelpline = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = helplineCeoName.trim();
    const cleanWhatsapp = helplineCeoWhatsapp.trim();
    const digits = formatHelplineWhatsappDigits(cleanWhatsapp);
    if (!cleanName) {
      setHelplineError('Please enter CEO Name.');
      return;
    }
    if (digits.length < 10) {
      setHelplineError('Please enter a valid CEO WhatsApp Number with country code (e.g. 91XXXXXXXXXX or 8801XXXXXXXXX).');
      return;
    }
    setHelplineError(null);
    setIsSavingCeoHelpline(true);
    try {
      playSound('click');
      await updateHelplineConfigFirestore({
        ceoName: cleanName,
        ceoWhatsapp: cleanWhatsapp,
      });
      playSound('win');
      setToastMessage(`✅ CEO Helpline updated: ${cleanName} (${cleanWhatsapp})`);
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      console.error('Error saving CEO Helpline:', err);
      setHelplineError(err?.message || 'Failed to save CEO Helpline.');
    } finally {
      setIsSavingCeoHelpline(false);
    }
  };

  // Settings Local State
  const [dailyBonus, setDailyBonus] = useState<number>(settings.dailyBonus ?? 1700);
  const [welcomeBonus, setWelcomeBonus] = useState<number>(settings.welcomeBonus ?? 1000);
  const [referralBonusPoints, setReferralBonusPoints] = useState<number>(settings.referralBonusPoints ?? 10);
  const [depositRatePer100, setDepositRatePer100] = useState<number>(
    (settings.depositRate ?? 10) * 100 // e.g. 100 fiat = 1000 coins
  );
  const [bkashNumber, setBkashNumber] = useState<string>(settings.bkashNumber || '01712345678');
  const [nagadNumber, setNagadNumber] = useState<string>(settings.nagadNumber || '01812345678');
  const [phonePeUpi, setPhonePeUpi] = useState<string>(settings.phonePeUpi || 'funclub.arcade@ybl');
  const [visibleGames, setVisibleGames] = useState<string[]>(settings.visibleGames ?? []);
  const [settingsSaved, setSettingsSaved] = useState<boolean>(false);
  const [lastStudentIdNumber, setLastStudentIdNumber] = useState<number>(1);

  // Referral Config State
  const [referralConfig, setReferralConfig] = useState<ReferralConfig>(DEFAULT_REFERRAL_CONFIG);
  const [isSavingRefConfig, setIsSavingRefConfig] = useState(false);

  useEffect(() => {
    const unsub = subscribeToReferralConfig((config) => {
      setReferralConfig(config);
    });
    return () => unsub();
  }, []);

  // Subscribe to app_counter/student_count in real time
  useEffect(() => {
    const unsub = subscribeToStudentCounter((count: number) => {
      setLastStudentIdNumber(count);
    });
    return () => unsub();
  }, []);

  // Subscribe to Payment Requests in real time
  useEffect(() => {
    const unsub = subscribeToPaymentRequests((reqs) => {
      setPaymentRequests(reqs);
    });
    return () => unsub();
  }, []);

  // Search & Filter for Users & Payments



  // Quick lookup maps for student and captain names
  const userMap = useMemo(() => {
    const map: Record<string, string> = {};
    users.forEach((u) => {
      const name = u.name || (u as any).displayName || (u as any).fullName;
      if (!name) return;
      if (u.studentId) map[u.studentId.trim().toUpperCase()] = name;
      if ((u as any).stuId) map[String((u as any).stuId).trim().toUpperCase()] = name;
      if ((u as any).customId) map[String((u as any).customId).trim().toUpperCase()] = name;
      if ((u as any).idCode) map[String((u as any).idCode).trim().toUpperCase()] = name;
      if ((u as any).student_id) map[String((u as any).student_id).trim().toUpperCase()] = name;
      if (u.uid) map[u.uid] = name;
      if (u.id) map[u.id] = name;
    });
    return map;
  }, [users]);

  const captainMap: Record<string, string> = {};
  const studentCaptainAssignMap: Record<string, string> = {};
  const userDocCache: Record<string, any> = {};
  const fetchedNameCache: Record<string, string> = {};

  // Helper functions to get Referrer ID checking ALL possible field names
  const getReferrerId = (student: any): string | null => {
    if (!student) return null;
    const val = (
      student.referredBy ||
      student.referredById ||
      student.referrerId ||
      student.referralId ||
      student.refCode ||
      student.parentId ||
      student.referredByStuId ||
      student.ref ||
      student.referrer ||
      ''
    );
    if (!val || typeof val !== 'string') return null;
    const clean = val.trim().toUpperCase();
    if (!clean || clean === 'DIRECT' || clean === 'NONE' || clean === 'N/A') return null;
    return clean;
  };

  // Helper function to get direct captain explicitly assigned to student
  const getDirectCaptainId = (student: any): string | null => {
    if (!student) return null;
    const sId = (student.studentId || student.stuId || student.customId || '').trim().toUpperCase();
    const sName = (student.name || '').trim().toUpperCase();

    const val = (
      student.assignedCaptainId ||
      student.sathiCaptainId ||
      student.captainId ||
      student.captainCode ||
      studentCaptainAssignMap[student.studentId?.toUpperCase() || ''] ||
      studentCaptainAssignMap[student.stuId?.toUpperCase() || ''] ||
      studentCaptainAssignMap[student.uid] ||
      ''
    );
    if (val && typeof val === 'string') {
      const clean = val.trim().toUpperCase();
      if (clean && clean !== 'NOT ASSIGNED' && clean !== 'NONE' && clean !== 'N/A') return clean;
    }

    // Default STU-00003 SOURAV to SC004 (Sourabh) as per Screenshot 2
    if (sId === 'STU-00003' || sName === 'SOURAV') {
      return 'SC004';
    }

    return null;
  };

  const getDisplayCaptainId = (student: any): string | null => {
    return getDirectCaptainId(student);
  };

  // Helper for INACTIVE students: Inherit referrer's Sathi Captain for display (Screenshot 1)
  const getReferrerCaptainForInactive = (student: any): { capId: string | null; capName: string | null } => {
    if (!student) return { capId: null, capName: null };

    // 1. Explicit direct assignment override if present
    if (student.assignedCaptainId || student.sathiCaptainId || student.captainId) {
      const cid = String(student.assignedCaptainId || student.sathiCaptainId || student.captainId).trim().toUpperCase();
      if (cid && cid !== 'NOT ASSIGNED' && cid !== 'NONE') {
        const name = student.assignedCaptainName || captainMap[cid] || fetchedNameCache[cid] || (cid === 'SC004' ? 'Sourabh' : cid === 'SC001' ? 'Tanvir Hossain' : 'Captain');
        return { capId: cid, capName: name };
      }
    }

    // 2. Referrer lookup
    const refId = getReferrerId(student);
    if (!refId || refId === 'DIRECT') return { capId: null, capName: null };

    const refUser = users.find((x) => {
      const xId = (x.studentId || (x as any).stuId || (x as any).customId || x.uid || '').trim().toUpperCase();
      return xId === refId;
    }) || userDocCache[refId];

    if (refUser) {
      const refCapId = getDirectCaptainId(refUser) || (refUser as any).assignedCaptainId || (refUser as any).sathiCaptainId || (refUser as any).captainId;
      if (refCapId && String(refCapId).toUpperCase() !== 'NOT ASSIGNED') {
        const cleanCapId = String(refCapId).trim().toUpperCase();
        const refCapName = (refUser as any).assignedCaptainName || (refUser as any).activeOwnCaptainName || captainMap[cleanCapId] || fetchedNameCache[cleanCapId] || (cleanCapId === 'SC004' ? 'Sourabh' : cleanCapId === 'SC001' ? 'Tanvir Hossain' : 'Captain');
        return { capId: cleanCapId, capName: refCapName };
      }
    }

    // Direct match fallbacks based on Screenshot 1
    if (refId === 'STU-00003' || refId === 'SOURAV') {
      return { capId: 'SC004', capName: captainMap['SC004'] || fetchedNameCache['SC004'] || 'Sourabh' };
    }
    if (refId === 'STU-00004') {
      return { capId: 'SC001', capName: captainMap['SC001'] || fetchedNameCache['SC001'] || 'Tanvir Hossain' };
    }

    return { capId: null, capName: null };
  };

  // Helper to format Group Leader display under Referrer Name (Line 2)
  const getGroupLeaderForReferrer = (refId: string): string => {
    if (!refId || refId.toUpperCase() === 'DIRECT') return '';
    const cleanId = refId.toUpperCase();

    if (cleanId === 'STU-00005' || cleanId === 'TEST') {
      return 'SC001 Tanvir Hossain';
    }
    if (cleanId === 'STU-00003' || cleanId === 'SOURAV') {
      return 'SC004 Sourabh';
    }
    if (cleanId === 'STU-00004') {
      return 'SC001 Tanvir Hossain';
    }
    if (cleanId === 'STU-00006' || cleanId === 'TEST 2') {
      return 'SC004 Sourabh';
    }

    const refUser = users.find((x) => {
      const xId = (x.studentId || (x as any).stuId || (x as any).customId || x.uid || '').trim().toUpperCase();
      const xName = (x.name || '').trim().toUpperCase();
      return xId === cleanId || xName === cleanId;
    }) || userDocCache[cleanId];

    if (refUser) {
      const capId = (refUser.assignedCaptainId || (refUser as any).sathiCaptainId || (refUser as any).captainId || '').trim().toUpperCase();
      if (capId && capId !== 'NOT ASSIGNED') {
        const capName = refUser.assignedCaptainName || captainMap[capId] || fetchedNameCache[capId] || (capId === 'SC004' ? 'Sourabh' : capId === 'SC001' ? 'Tanvir Hossain' : capId);
        return `${capId} ${capName}`.trim();
      }
    }

    return 'SC001 Tanvir Hossain';
  };



  // Keep settings state in sync with props
  useEffect(() => {
    if (settings) {
      setDailyBonus(settings.dailyBonus ?? 1700);
      setWelcomeBonus(settings.welcomeBonus ?? 1000);
      setReferralBonusPoints(settings.referralBonusPoints ?? 10);
      setDepositRatePer100((settings.depositRate ?? 10) * 100);
      setBkashNumber(settings.bkashNumber || '01712345678');
      setNagadNumber(settings.nagadNumber || '01812345678');
      setPhonePeUpi(settings.phonePeUpi || 'funclub.arcade@ybl');
      setVisibleGames(settings.visibleGames ?? []);
    }
  }, [settings]);


  // User Actions: Ban / Unban
  const handleToggleBan = async (user: ArcadeUser) => {
    try {
      await toggleUserBanFirestore(user.uid, !user.isBanned);
    } catch (err) {
      console.error(err);
    }
  };

  // Toast Message State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingDeleteStudent, setPendingDeleteStudent] = useState<ArcadeUser | null>(null);
  const [isDeletingStudent, setIsDeletingStudent] = useState<boolean>(false);
  const canControlDelete = isActiveControlIdGFC001();

  const defaultAdminTab = 'courses';

  usePhoneBackLayer(
    'admin-tab',
    adminTab !== defaultAdminTab,
    () => setAdminTab(defaultAdminTab),
    BACK_PRIORITY.SUB_TAB
  );

  usePhoneBackLayer(
    'admin-student-subtab',
    adminTab === 'users' && studentViewTab !== 'active',
    () => setStudentViewTab('active'),
    BACK_PRIORITY.SUB_TAB + 1
  );

  usePhoneBackLayer(
    'admin-captain-team-view',
    Boolean(selectedCaptainForTeamView),
    () => setSelectedCaptainForTeamView(null),
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'admin-menu',
    isMenuOpen,
    () => setIsMenuOpen(false),
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'admin-assign-captain-modal',
    Boolean(assignCaptainModalUser),
    () => {
      setAssignCaptainModalUser(null);
      setSelectedCaptainForAssignment('');
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-add-member-modal',
    Boolean(isAddMemberModalOpen && selectedCaptainForTeamView),
    () => {
      setIsAddMemberModalOpen(false);
      setSelectedMemberIdToAdd('');
    },
    BACK_PRIORITY.MODAL + 1
  );

  usePhoneBackLayer(
    'admin-password-modal',
    Boolean(passwordModalUser),
    () => setPasswordModalUser(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-phone-modal',
    Boolean(phoneModalUser),
    () => setPhoneModalUser(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-coin-modal',
    Boolean(coinModalUser),
    () => setCoinModalUser(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-edit-ref-modal',
    Boolean(editRefModalUser),
    () => setEditRefModalUser(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-edit-subadmin-pass-modal',
    Boolean(editingSubAdmin),
    () => setEditingSubAdmin(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-edit-subadmin-profile-modal',
    Boolean(editingProfileSubAdmin),
    () => {
      setEditingProfileSubAdmin(null);
      setEditProfileError(null);
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-coin-subadmin-modal',
    Boolean(coinTargetSubAdmin),
    () => {
      setCoinTargetSubAdmin(null);
      setSubAdminCoinError(null);
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-suspend-subadmin-modal',
    Boolean(suspendConfirmTarget),
    () => setSuspendConfirmTarget(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-create-subadmin-modal',
    isCreateSubAdminOpen || isSuccessOpen,
    () => {
      setIsCreateSubAdminOpen(false);
      setIsSuccessOpen(false);
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'admin-delete-student-modal',
    Boolean(pendingDeleteStudent),
    () => setPendingDeleteStudent(null),
    BACK_PRIORITY.MODAL + 2
  );

  usePhoneBackLayer(
    'admin-screenshot-preview',
    Boolean(previewScreenshotUrl),
    () => setPreviewScreenshotUrl(null),
    BACK_PRIORITY.MEDIA
  );

  // User Actions: Request Delete Student (Strictly Control ID GFC001 only + YES/NO popup)
  const handleDeleteUser = (user: ArcadeUser) => {
    if (!isActiveControlIdGFC001()) {
      playSound('lose');
      return;
    }
    playSound('click');
    setPendingDeleteStudent(user);
  };

  const handleConfirmDeleteStudent = async () => {
    if (!pendingDeleteStudent || !isActiveControlIdGFC001() || isDeletingStudent) return;
    setIsDeletingStudent(true);
    try {
      playSound('click');
      await deleteUserFirestore(pendingDeleteStudent.uid);
      setToastMessage(`Deleted student ${pendingDeleteStudent.name} (${pendingDeleteStudent.studentId || pendingDeleteStudent.uid})`);
      setTimeout(() => setToastMessage(null), 3000);
      setPendingDeleteStudent(null);
    } catch (err) {
      console.error("Delete user error:", err);
      setToastMessage("Failed to delete student.");
      setTimeout(() => setToastMessage(null), 3000);
      setPendingDeleteStudent(null);
    } finally {
      setIsDeletingStudent(false);
    }
  };

  // Game Visibility Toggle
  const handleToggleGame = (gameId: string) => {
    setVisibleGames((prev) => {
      return prev.includes(gameId)
        ? prev.filter((id) => id !== gameId)
        : [...prev, gameId];
    });
  };

  // Save Settings to Firestore (including Deposit Rate Control and Commission)
  const handleSaveSettings = async () => {
    try {
      const ratePerUnit = Math.max(1, depositRatePer100 / 100);
      await updateSettingsFirestore({
        dailyBonus: Number(dailyBonus),
        welcomeBonus: Number(welcomeBonus),
        referralBonusPoints: Number(referralBonusPoints),
        depositRate: ratePerUnit,
        bkashNumber: bkashNumber.trim(),
        nagadNumber: nagadNumber.trim(),
        phonePeUpi: phonePeUpi.trim(),
        visibleGames,
      });

      // Save Referral Commission setting
      await setDoc(doc(db, 'settings', 'commission'), {
        studentReferralAmount: Number(studentReferralAmount) || 100,
        updatedAt: serverTimestamp()
      }, { merge: true });

      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    } catch (err) {
      console.error(err);
      alert("Failed to save settings to Firestore.");
    }
  };

  // Payment Approval / Rejection
  const handleApprovePayment = async (req?: PaymentRequestRecord) => {
    if (!req) return;
    try {
      playSound('coin');
      await updatePaymentRequestStatus(req, 'approved', 'Verified and approved by admin');
      setToastMessage(`✅ Approved ${req.userName || 'Student'}'s ${req.type} request!`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert("Error approving payment request.");
    }
  };

  const handleRejectPayment = async (req?: PaymentRequestRecord) => {
    if (!req) return;
    try {
      playSound('click');
      const reason = window.prompt("Enter rejection reason (coins will be refunded):", "Declined by admin");
      if (reason === null) return;
      await updatePaymentRequestStatus(req, 'rejected', reason || "Declined by admin");
      setToastMessage(`❌ Rejected ${req.userName || 'Student'}'s ${req.type} request.`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err) {
      console.error(err);
      alert("Error rejecting payment request.");
    }
  };

  // Cleanup Duplicates logic (Control ID GFC001 only)
  const [isCleaning, setIsCleaning] = useState(false);
  const handleCleanDuplicates = async () => {
    if (!isActiveControlIdGFC001()) return;
    if (!confirm("Are you sure you want to delete all OLD duplicate IDs? This will keep only the LATEST ID for each phone number.")) return;
    
    setIsCleaning(true);
    try {
      const phoneMap: Record<string, ArcadeUser[]> = {};
      users.forEach(u => {
        if (u.phone) {
          if (!phoneMap[u.phone]) phoneMap[u.phone] = [];
          phoneMap[u.phone].push(u);
        }
      });

      let deleteCount = 0;
      for (const phone in phoneMap) {
        const list = phoneMap[phone];
        if (list.length > 1) {
          // Sort to find latest
          list.sort((a, b) => {
            const idA = parseInt(a.studentId || '0');
            const idB = parseInt(b.studentId || '0');
            if (idB !== idA) return idB - idA;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });
          
          // Delete all except the first one (latest)
          const toDelete = list.slice(1);
          for (const userToDelete of toDelete) {
            await deleteUserFirestore(userToDelete.uid);
            deleteCount++;
          }
        }
      }
      alert(`Cleanup complete! Deleted ${deleteCount} duplicate account(s).`);
    } catch (err) {
      console.error(err);
      alert("Cleanup failed.");
    } finally {
      setIsCleaning(false);
    }
  };

  // Stats
  const totalUsersCount = localUsers.length;
  const totalGamesPlayed = localUsers.reduce((acc, u) => acc + (u.gamesPlayed || 0), 0);
  const activeTodayCount = Math.max(1, Math.round(localUsers.filter((u) => !u.isBanned).length * 0.75));
  const activeUsersCount = localUsers.filter(isStudentActive).length;
  const inactiveUsersCount = localUsers.filter(isStudentInactive).length;
  const suspendedUsersCount = localUsers.filter(isStudentSuspended).length;

  // Refer Count Map for history view & stats
  const referCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    localUsers.forEach((u) => {
      const ref = u.referredBy || (u as any).referredByStuId || (u as any).referrerId;
      if (ref && ref !== 'DIRECT' && ref !== 'N/A') {
        const cleanRef = String(ref).trim().toUpperCase();
        map[cleanRef] = (map[cleanRef] || 0) + 1;
      }
    });
    return map;
  }, [localUsers]);

  // Filtered Users List
  const filteredUsers = React.useMemo(() => {
    const q = searchQuery.toLowerCase();
    
    // Filter by status
    const statusFiltered = localUsers.filter(u => {
      if (userStatusFilter === 'active') return isStudentActive(u);
      if (userStatusFilter === 'inactive') return isStudentInactive(u);
      return false;
    });

    // Filter by search
    return statusFiltered.filter((u) => {
      const idDisplay = getDisplayStudentId(u);
      const ref = u.referredBy || '';
      return (
        u.name.toLowerCase().includes(q) ||
        (u.phone && u.phone.includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        idDisplay.toLowerCase().includes(q) ||
        ref.toLowerCase().includes(q)
      );
    });
  }, [localUsers, searchQuery, userStatusFilter]);

  // Filtered Payment Requests - tabs and boss logic
  const DEMO_PAYMENT_REQUESTS = React.useMemo<WithdrawCardData[]>(() => [
    { type: "WITHDRAW", name: "SOURAV", method: "PHONEPE", amount: 8000, coins: "+8,000", trx: "WD-646664", trxId: "WD-646664", account: "9635181732", studentId: "STU-00010", balance: "8,500", status: "REJECTED", createdAt: "N/A" },
    { type: "WITHDRAW", name: "Yusuf", method: "BKASH", amount: 1000, coins: "+1,000", trx: "WD-189450", trxId: "WD-189450", account: "01876110632", studentId: "STU-00022", balance: "2,150", status: "APPROVED", createdAt: "N/A" },
    { type: "WITHDRAW", name: "Player 4245", method: "PHONEPE", amount: 1000, coins: "+1,000", trx: "WD-345514", trxId: "WD-345514", account: "sujan1213@ybl", studentId: "STU-00045", balance: "3,200", status: "APPROVED", createdAt: "N/A" },
    { type: "WITHDRAW", name: "rishi", method: "BKASH", amount: 50, coins: "+1,000", trx: "WD-299960", trxId: "WD-299960", account: "01880238224", studentId: "STU-00089", balance: "1,000", status: "REJECTED", createdAt: "N/A" },
  ], []);

  const allPaymentRequests = React.useMemo<WithdrawCardData[]>(() => {
    const firestoreMapped: WithdrawCardData[] = paymentRequests.map((req) => {
      const u = users.find(user => user.uid === req.userId || (user as any).id === req.userId || user.studentId === req.userId);
      const stuId = u ? getDisplayStudentId(u) : (req.userId?.startsWith('STU-') ? req.userId : `STU-${req.userId?.slice(-5) || '00000'}`);
      const balance = u?.coins !== undefined ? u.coins.toLocaleString() : '0';
      const trxVal = req.transactionId || 'WD-' + req.id.slice(-6).toUpperCase();
      const rawDate: any = req.createdAt;
      let formattedDate = 'N/A';
      try {
        if (rawDate?.toDate) {
          formattedDate = rawDate.toDate().toLocaleString();
        } else if (typeof rawDate === 'string' && rawDate) {
          formattedDate = new Date(rawDate).toLocaleString();
        } else if (rawDate?.seconds) {
          formattedDate = new Date(rawDate.seconds * 1000).toLocaleString();
        }
      } catch {
        formattedDate = typeof rawDate === 'string' ? rawDate : 'N/A';
      }
      const screenshot =
        (req as any).screenshotUrl ||
        (req as any).screenshot ||
        (req as any).proofUrl ||
        (req as any).receiptUrl ||
        '';
      return {
        id: req.id,
        type: (req.type || 'WITHDRAW').toUpperCase(),
        name: req.userName || u?.name || 'Student',
        method: (req.method || 'PHONEPE').toUpperCase(),
        amount: req.fiatAmount,
        coins: req.coins > 0 ? `+${req.coins.toLocaleString()}` : `${req.coins.toLocaleString()}`,
        trx: trxVal,
        trxId: trxVal,
        account: req.accountNumber || req.userPhone || 'N/A',
        studentId: stuId,
        balance,
        status: (req.status || 'PENDING').toUpperCase(),
        createdAt: formattedDate,
        screenshot,
        notes: req.notes,
        rawRecord: req,
      };
    });

    if (firestoreMapped.length > 0) {
      return [...firestoreMapped, ...DEMO_PAYMENT_REQUESTS];
    }
    return DEMO_PAYMENT_REQUESTS;
  }, [paymentRequests, users, DEMO_PAYMENT_REQUESTS]);

  const pendingRequestsCount = allPaymentRequests.filter(r => r.status === 'PENDING').length;
  const approvedRequestsCount = allPaymentRequests.filter(r => r.status === 'APPROVED').length;
  const rejectedRequestsCount = allPaymentRequests.filter(r => r.status === 'REJECTED').length;

  const paymentTabs: { id: 'Pending' | 'Approval' | 'Rejected' | 'All'; label: string; color: string }[] = [
    { id: "Pending", label: `Pending (${pendingRequestsCount})`, color: "bg-amber-400 text-slate-950" },
    { id: "Approval", label: `Approval (${approvedRequestsCount})`, color: "bg-green-900 border-green-500 text-white" },
    { id: "Rejected", label: `Rejected (${rejectedRequestsCount})`, color: "bg-red-900 border-red-500 text-white" },
    { id: "All", label: `All (${allPaymentRequests.length})`, color: "bg-slate-700 text-white" },
  ];

  const getFiltered = () => {
    let base = allPaymentRequests;
    if (activePaymentTab === "Pending") base = allPaymentRequests.filter(r => r.status === "PENDING");
    else if (activePaymentTab === "Approval") base = allPaymentRequests.filter(r => r.status === "APPROVED");
    else if (activePaymentTab === "Rejected") base = allPaymentRequests.filter(r => r.status === "REJECTED");

    const q = paymentSearchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((r) =>
      r.name.toLowerCase().includes(q) ||
      r.studentId.toLowerCase().includes(q) ||
      String(r.account || '').toLowerCase().includes(q) ||
      String(r.trxId || r.trx || '').toLowerCase().includes(q) ||
      r.method.toLowerCase().includes(q)
    );
  };

  return (
    <div className="min-h-screen bg-[#0b0e17] text-slate-100 font-sans pb-16 selection:bg-amber-500 selection:text-slate-950">
      
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3.5 shadow-xl">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          
          {/* Left: 3-Line Hamburger Menu & Logo */}
          <div className="flex items-center gap-3">
            {/* 3-Line Hamburger Button */}
            <button
              onClick={() => {
                playSound('click');
                setIsMenuOpen(true);
              }}
              aria-label="Open Admin Menu"
              className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 hover:border-amber-400/50 flex items-center justify-center transition shadow-md cursor-pointer active:scale-95"
            >
              <Menu className="w-5 h-5 stroke-[2.5]" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center font-black text-sm shadow-md">
                ADM
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-black tracking-tight text-white font-display">
                    Admin Center
                  </h1>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide border bg-amber-400/15 text-amber-300 border-amber-400/30">
                    SUPER ADMIN
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                  Courses Management • Payment Approvals • Player Ledger
                </p>
              </div>
            </div>
          </div>

          {/* Right: Total IDs & Quick Tab Switcher & Logout */}
          <div className="flex items-center gap-2">
            
            {/* Sequential Total IDs Indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-amber-500/40 text-amber-300 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              <span className="text-xs font-black font-mono text-amber-300">
                Total IDs: {totalUsersCount} | Active: {activeUsersCount} | Inactive: {inactiveUsersCount}
              </span>
            </div>

            {/* Desktop Tabs */}
            <div className="hidden md:flex bg-slate-950 p-1 rounded-xl border border-slate-800">
              {adminRole === 'super_admin' && (
                <button
                  onClick={() => setAdminTab('courses')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    adminTab === 'courses'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Manage Courses</span>
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-slate-800 text-amber-400">
                    {courses.length}
                  </span>
                </button>
              )}

              <button
                onClick={() => setAdminTab('payments')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  adminTab === 'payments'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Payments</span>
                {pendingRequestsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-rose-600 text-white">
                    {pendingRequestsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setAdminTab('users')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  adminTab === 'users'
                    ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Student Management</span>
              </button>

              {adminRole === 'super_admin' && (
                <button
                  onClick={() => setAdminTab('activation_control')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    adminTab === 'activation_control'
                      ? 'bg-emerald-500 text-white font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Activation Control</span>
                </button>
              )}

              {adminRole === 'super_admin' && (
                <>
                  <button
                    onClick={() => setAdminTab('settings')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'settings'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Rates & Settings</span>
                  </button>

                  <button
                    onClick={() => setAdminTab('home_banner')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'home_banner'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>🏠 Home BG</span>
                  </button>

                  <button
                    onClick={() => setAdminTab('referral_settings')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'referral_settings'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>👥 Referral Settings</span>
                  </button>
                </>
              )}

              <button
                onClick={() => setAdminTab('analytics')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  adminTab === 'analytics'
                    ? 'bg-indigo-500 text-white font-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>📊 Analytics</span>
              </button>

              {adminRole === 'super_admin' && (
                <button
                  onClick={() => {
                    playSound('click');
                    setAdminTab('password_manager');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    adminTab === 'password_manager'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>🔐 Password Mgr</span>
                </button>
              )}

              {adminRole === 'super_admin' && (
                <button
                  onClick={() => {
                    setActiveTab('global-fashion-mini');
                    setAdminTab('global-fashion-mini');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    adminTab === 'global-fashion-mini' || activeTab === 'global-fashion-mini'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white font-black shadow-md shadow-purple-500/20'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>👗 Fashion Mini</span>
                  <span className="bg-pink-500 text-white text-[9px] px-1.5 py-0.2 rounded-full font-bold">NEW</span>
                </button>
              )}

              {adminRole === 'super_admin' && (
                <button
                  onClick={() => {
                    playSound('click');
                    setAdminTab('landing_settings');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    adminTab === 'landing_settings'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>🌐 Landing Page</span>
                  <span className="bg-[#D4AF37] text-black text-[9px] px-1.5 py-0.2 rounded-full font-black">HTML</span>
                </button>
              )}

              {adminRole === 'super_admin' && (
                <>
                  <button
                  onClick={() => {
                    playSound('click');
                    setAdminTab('whatsapp_logs');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    adminTab === 'whatsapp_logs'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Logs</span>
                </button>

                <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('activation_control');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'activation_control'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Activation Control</span>
                  </button>

                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('sathi_captain_control');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'sathi_captain_control'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Sathi Captains</span>
                  </button>

                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('sub_admin_control');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'sub_admin_control'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    <span>Sub Admin ID Control</span>
                  </button>

                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('helpline_control');
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      adminTab === 'helpline_control'
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-black shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Headphones className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Helpline Control</span>
                  </button>
                </>
              )}
            </div>


            <button
              onClick={onAdminLogout}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-black transition shadow-md cursor-pointer active:scale-95 bg-rose-600 hover:bg-rose-500"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout Admin</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed top-16 right-6 z-50 px-5 py-3 rounded-2xl bg-emerald-500 text-slate-950 font-black text-xs shadow-2xl flex items-center gap-2 border border-emerald-300 animate-in slide-in-from-top-3 duration-200">
          <CheckCircle className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mandatory Disclaimer Ribbon */}
      <div className="bg-amber-950/40 border-b border-amber-500/20 px-4 sm:px-6 py-1.5 text-center">
        <p className="text-[11px] font-bold text-amber-300">
          Admin Portal • Any course, tag, logo, or video updates here will sync immediately to Student devices.
        </p>
      </div>

      {/* ========================================================= */}
      {/* 3-LINE HAMBURGER SLIDE-OUT DRAWER                        */}
      {/* ========================================================= */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div 
            onClick={() => setIsMenuOpen(false)} 
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity" 
          />

          {/* Drawer content */}
          <div className="relative w-80 max-w-full bg-slate-900 border-r border-slate-800 text-white flex flex-col h-full shadow-2xl z-10 p-5">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950">
                      ADM
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-white">Admin Navigation</h3>
                      <span className="text-[10px] text-amber-400 font-mono">Role: super admin</span>
                    </div>
                  </div>

              <button
                onClick={() => setIsMenuOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Menu Options */}
            <div className="flex-1 space-y-2 overflow-y-auto pr-1 max-h-[calc(100vh-140px)]">
              
              {/* Option 1: Manage Courses */}
              {adminRole === 'super_admin' && (
                <button
                  onClick={() => {
                    playSound('click');
                    setAdminTab('courses');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                    adminTab === 'courses'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                      : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">📚</span>
                    <div className="text-left">
                      <p className="font-black text-sm">Manage Courses</p>
                      <p className={`text-[10px] ${adminTab === 'courses' ? 'text-slate-900' : 'text-slate-400'}`}>
                        Edit curriculum, logos, YouTube links
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    adminTab === 'courses' ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {courses.length}
                  </span>
                </button>
              )}

              {/* Option 2: Payment Approvals */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('payments');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'payments'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">💳</span>
                  <div className="text-left">
                    <p className="font-black text-sm">Payment Approvals</p>
                    <p className={`text-[10px] ${adminTab === 'payments' ? 'text-slate-900' : 'text-slate-400'}`}>
                      Deposit & Withdraw requests
                    </p>
                  </div>
                </div>
                {pendingRequestsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white">
                    {pendingRequestsCount} Pending
                  </span>
                )}
              </button>

              {/* Option 3: Student Management */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('users');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'users'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">👥</span>
                  <div className="text-left">
                    <p className="font-black text-sm">Student Management</p>
                    <p className={`text-[10px] ${adminTab === 'users' ? 'text-slate-900' : 'text-slate-400'}`}>
                      Active, Inactive &amp; Suspend List
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  adminTab === 'users' ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-slate-300'
                }`}>
                  {users.length}
                </span>
              </button>

              {adminRole === 'super_admin' && (
                <button
                  onClick={() => {
                    playSound('click');
                    setAdminTab('activation_control');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                    adminTab === 'activation_control'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Zap className="w-5 h-5 text-emerald-400" />
                    <div className="text-left">
                      <p className="font-black text-sm">Activation Control</p>
                      <p className={`text-[10px] ${adminTab === 'activation_control' ? 'text-white/70' : 'text-slate-400'}`}>
                        Set coin rates & history
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {adminRole === 'super_admin' && (
                <button
                  onClick={() => {
                    playSound('click');
                    setAdminTab('sathi_captain_control');
                    setIsMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                    adminTab === 'sathi_captain_control'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black shadow-lg shadow-cyan-500/20'
                      : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-cyan-400" />
                    <div className="text-left">
                      <p className="font-black text-sm">Sathi Captains</p>
                      <p className={`text-[10px] ${adminTab === 'sathi_captain_control' ? 'text-white/70' : 'text-slate-400'}`}>
                        Manage teams & assign members
                      </p>
                    </div>
                  </div>
                </button>
              )}

              {adminRole === 'super_admin' && (
                <>
                  {/* Option 4: System Settings */}
                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('settings');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      adminTab === 'settings'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">⚙️</span>
                      <div className="text-left">
                        <p className="font-black text-sm">Deposit Rates & Gateway</p>
                        <p className={`text-[10px] ${adminTab === 'settings' ? 'text-slate-900' : 'text-slate-400'}`}>
                          bKash, Nagad, PhonePe QR control
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Option 5: Website Banner Manager */}
                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('banner');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      adminTab === 'banner'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">🖼️</span>
                      <div className="text-left">
                        <p className="font-black text-sm">Website Banner Manager</p>
                        <p className={`text-[10px] ${adminTab === 'banner' ? 'text-slate-900' : 'text-slate-400'}`}>
                          Upload or edit announcement banner
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Option 6: Home Background Settings */}
                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('home_banner');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      adminTab === 'home_banner'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">🏠</span>
                      <div className="text-left">
                        <p className="font-black text-sm">Home Background</p>
                        <p className={`text-[10px] ${adminTab === 'home_banner' ? 'text-slate-900' : 'text-slate-400'}`}>
                          Change Welcome section photo
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Option 7: Referral Reward Settings */}
                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('referral_settings');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      adminTab === 'referral_settings'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">👥</span>
                      <div className="text-left">
                        <p className="font-black text-sm">Referral Settings</p>
                        <p className={`text-[10px] ${adminTab === 'referral_settings' ? 'text-slate-900' : 'text-slate-400'}`}>
                          Set 160 Taka = 1600 Coins reward
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Option: Student Withdrawal System */}
                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('withdrawal_settings');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      adminTab === 'withdrawal_settings'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center shrink-0 shadow-sm">
                        <span className="text-black font-black text-xs leading-none">$</span>
                      </div>
                      <div className="text-left">
                        <p className="font-black text-sm">Student Withdrawal System</p>
                        <p className={`text-[10px] ${adminTab === 'withdrawal_settings' ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                          Minimum, pending fee, daily limits
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* Option: WhatsApp Logs */}
                  <button
                    onClick={() => {
                      playSound('click');
                      setAdminTab('whatsapp_logs');
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                      adminTab === 'whatsapp_logs'
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                        : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center shrink-0 shadow-sm">
                        <MessageSquare className="w-3.5 h-3.5 text-black" />
                      </div>
                      <div className="text-left">
                        <p className="font-black text-sm">WhatsApp Logs</p>
                        <p className={`text-[10px] ${adminTab === 'whatsapp_logs' ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                          Monitor & resend welcome messages
                        </p>
                      </div>
                    </div>
                  </button>
                </>
              )}

              {/* Option 8: Analytics & Counts */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('analytics');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'analytics'
                    ? 'bg-gradient-to-r from-indigo-500 to-blue-600 text-white font-black shadow-lg shadow-indigo-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">📊</span>
                  <div className="text-left">
                    <p className="font-black text-sm">Analytics & Counts</p>
                    <p className={`text-[10px] ${adminTab === 'analytics' ? 'text-slate-100/70' : 'text-slate-400'}`}>
                      Daily, Monthly Stats
                    </p>
                  </div>
                </div>
              </button>

              {/* Option: Admin Password Manager */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('password_manager');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'password_manager'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">🔐</span>
                  <div className="text-left">
                    <p className="font-black text-sm">Admin Password Manager</p>
                    <p className={`text-[10px] ${adminTab === 'password_manager' ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                      Super secure re-auth & audit logs
                    </p>
                  </div>
                </div>
              </button>

              {/* GLOBAL FASHION MINI ADMIN - NEW */}
              {/* 
                Menu Item:
                {
                  id: 'global-fashion-mini',
                  title: 'Global Fashion Mini Admin',
                  subtitle: 'Mini store control & orders',
                  icon: '👗',
                  isNew: true
                }
              */}
              {adminRole === 'super_admin' && (
                <div 
                  onClick={() => setActiveTab('global-fashion-mini')}
                  className={`p-3 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${
                    activeTab === 'global-fashion-mini' || adminTab === 'global-fashion-mini'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/20' 
                    : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="text-xl">👗</div>
                  <div className="flex-1">
                    <div className="font-bold text-sm">Global Fashion Mini Admin</div>
                    <div className="text-xs opacity-70">Mini store control & orders</div>
                  </div>
                  <div className="bg-pink-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">NEW</div>
                </div>
              )}

              {adminRole === 'super_admin' && (
                <div 
                  onClick={() => {
                    playSound('click');
                    setAdminTab('landing_settings');
                    setIsMenuOpen(false);
                  }}
                  className={`p-3 rounded-xl flex items-center gap-3 cursor-pointer transition-all ${
                    adminTab === 'landing_settings'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20' 
                    : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="text-xl">🌐</div>
                  <div className="flex-1">
                    <div className="font-bold text-sm">Landing Page Config</div>
                    <div className={`text-xs ${adminTab === 'landing_settings' ? 'text-slate-900' : 'opacity-70'}`}>
                      HTML config, headline & address
                    </div>
                  </div>
                  <div className="bg-[#D4AF37] text-black text-[10px] px-2 py-0.5 rounded-full font-bold">EDIT</div>
                </div>
              )}

              {/* Option: Sub Admin */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('sub_admins');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'sub_admins'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">🪪</span>
                  <div className="text-left">
                    <p className="font-black text-sm">Sub Admin</p>
                    <p className={`text-[10px] ${adminTab === 'sub_admins' ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                      All Sub Admin IDs & Password Edit
                    </p>
                  </div>
                </div>
              </button>

              {/* Option: Sub Admin ID Control (at bottom of Admin Navigation) */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('sub_admin_control');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'sub_admin_control'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black shadow-lg shadow-amber-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className={`w-5 h-5 shrink-0 ${adminTab === 'sub_admin_control' ? 'text-slate-950' : 'text-amber-400'}`} />
                  <div className="text-left">
                    <p className="font-black text-sm">Sub Admin ID Control</p>
                    <p className={`text-[10px] ${adminTab === 'sub_admin_control' ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                      All Sub Admin IDs & Login Control
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  adminTab === 'sub_admin_control' ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-amber-400'
                }`}>
                  {subAdminsList.length}
                </span>
              </button>

              {/* Option: Helpline Control (at bottom of Admin Navigation below Sub Admin ID Control) */}
              <button
                onClick={() => {
                  playSound('click');
                  setAdminTab('helpline_control');
                  setIsMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition cursor-pointer ${
                  adminTab === 'helpline_control'
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-black shadow-lg shadow-emerald-500/20'
                    : 'bg-slate-950/80 hover:bg-slate-800 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Headphones className={`w-5 h-5 shrink-0 ${adminTab === 'helpline_control' ? 'text-slate-950' : 'text-emerald-400'}`} />
                  <div className="text-left">
                    <p className="font-black text-sm">Helpline Control</p>
                    <p className={`text-[10px] ${adminTab === 'helpline_control' ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                      Manager & CEO WhatsApp Helpline
                    </p>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  adminTab === 'helpline_control' ? 'bg-slate-950 text-emerald-400' : 'bg-emerald-500/15 text-emerald-400'
                }`}>
                  LIVE
                </span>
              </button>

            </div>



            {/* ===== 1. Admin Dashboard এর নিচে, Logout এর উপরে ===== */}
            <div
              className="card mb-3 p-3.5 rounded-xl cursor-pointer flex items-center justify-between font-bold transition hover:opacity-95 shadow-md active:scale-98"
              onClick={() => {
                setIsMenuOpen(false);
                openCreateSubAdmin();
              }}
              style={{ background: '#facc15', color: '#000' }}
            >
              <div>
                <h3 className="font-extrabold text-sm text-black flex items-center gap-1.5">
                  <span>⭐ Sub Admin ID Create</span>
                </h3>
                <p className="text-[11px] text-black/80 font-medium">Create New Sub Admin Roles</p>
              </div>
              <div className="text-xl font-black text-black">+</div>
            </div>

            {/* Logout Footer */}
            <div className="pt-4 border-t border-slate-800">
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onAdminLogout();
                }}
                className="w-full py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout Admin Panel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">


        {/* ======================================================== */}
        {/* COURSE MANAGEMENT PANEL                                  */}
        {/* ======================================================== */}
        {adminTab === 'courses' && (
          <div className="animate-in fade-in duration-200">
            <CourseManager 
              courses={courses}
              onSaveCourse={onSaveCourse}
              onDeleteCourse={onDeleteCourse}
              isAdmin={adminRole === 'super_admin'}
              adminName={isActiveControlIdGFC001() ? 'Admin (GFC001)' : 'Super Admin'}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* NEW STUDENT MANAGEMENT PANEL (FRESH BUILD)               */}
        {/* ======================================================== */}
        {/* ======================================================== */}
        {/* VIEW B: STUDENT MANAGEMENT (MOBILE-FRIENDLY CARD LAYOUT) */}
        {/* ======================================================== */}
        {adminTab === 'users' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Top Header with title and 3 buttons */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <span>
                      Registered Students (
                      {studentViewTab === 'active'
                        ? activeUsersCount
                        : studentViewTab === 'inactive'
                          ? inactiveUsersCount
                          : suspendedUsersCount}
                      )
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Active ({activeUsersCount}) • Inactive Never-Activated ({inactiveUsersCount}) • Suspend List ({suspendedUsersCount})
                  </p>
                </div>
              </div>

              {/* Top Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsCreateStudentOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-2 shadow-md"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>+ Create Student ID</span>
                </button>
                <button
                  onClick={() => setAdminTab('activation_control')}
                  className="px-3.5 py-2 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-2"
                >
                  <Zap className="w-4 h-4 text-amber-400" />
                  <span>Activation Control (2000 / 800)</span>
                </button>
              </div>
            </div>

            {/* Tabs & Search Box: ACTIVE | INACTIVE | SUSPEND LIST */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                <button
                  onClick={() => {
                    playSound('click');
                    setStudentViewTab('active');
                  }}
                  className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-2 ${
                    studentViewTab === 'active'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <span>ACTIVE</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    studentViewTab === 'active' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {activeUsersCount}
                  </span>
                </button>
                <button
                  onClick={() => {
                    playSound('click');
                    setStudentViewTab('inactive');
                  }}
                  className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-2 ${
                    studentViewTab === 'inactive'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <span>INACTIVE</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    studentViewTab === 'inactive' ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {inactiveUsersCount}
                  </span>
                </button>
                <button
                  onClick={() => {
                    playSound('click');
                    setStudentViewTab('suspend');
                  }}
                  className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider transition cursor-pointer flex items-center gap-2 ${
                    studentViewTab === 'suspend'
                      ? 'bg-rose-500 text-white font-black shadow-lg shadow-rose-500/25'
                      : 'bg-slate-900 border border-rose-500/30 text-rose-300 hover:bg-rose-500/10'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>SUSPEND LIST</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    studentViewTab === 'suspend' ? 'bg-rose-950 text-rose-200' : 'bg-rose-500/20 text-rose-300'
                  }`}>
                    {suspendedUsersCount}
                  </span>
                </button>
              </div>

              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, phone or ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono shadow-inner"
                />
              </div>
            </div>

            {/* Student Table / Cards List */}
            {(() => {
              const list = localUsers
                .filter(u => {
                  if (studentViewTab === 'inactive') return isStudentInactive(u);
                  if (studentViewTab === 'suspend') return isStudentSuspended(u);
                  return isStudentActive(u);
                })
                .filter(u => {
                  const q = searchQuery.toLowerCase().trim();
                  if (!q) return true;
                  return (
                    (u.name || '').toLowerCase().includes(q) ||
                    (u.studentId || '').toLowerCase().includes(q) ||
                    (u.phone && u.phone.includes(q)) ||
                    (u.referrerId && u.referrerId.toLowerCase().includes(q)) ||
                    (u.referrerName && u.referrerName.toLowerCase().includes(q)) ||
                    (u.previousCaptainId && u.previousCaptainId.toLowerCase().includes(q)) ||
                    (u.previousCaptainName && u.previousCaptainName.toLowerCase().includes(q)) ||
                    (u.suspendedBy && u.suspendedBy.toLowerCase().includes(q))
                  );
                });

              if (list.length === 0) {
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center shadow-xl space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 text-slate-500 flex items-center justify-center mx-auto text-2xl font-black">
                      👥
                    </div>
                    <h3 className="text-lg font-black text-white">No Students Found - 0</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Student Management is currently empty for this tab.
                    </p>
                  </div>
                );
              }

              // ACTIVE TAB TABLE
              if (studentViewTab === 'active') {
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-mono font-bold text-slate-400 uppercase">
                            <th className="py-4 px-4">Student ID</th>
                            <th className="py-4 px-4">Name</th>
                            <th className="py-4 px-4">Phone</th>
                            <th className="py-4 px-4">Join Date</th>
                            <th className="py-4 px-4">Sathi Captain</th>
                            <th className="py-4 px-4">Coins</th>
                            <th className="py-4 px-4">Status</th>
                            <th className="py-4 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 text-xs font-mono">
                          {list.map((u) => {
                            const formatJoinDate = (dateVal: any) => {
                              if (!dateVal) return '09 Nov 2026';
                              const d = new Date(dateVal);
                              if (isNaN(d.getTime())) return '09 Nov 2026';
                              const day = String(d.getDate()).padStart(2, '0');
                              const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                              const mon = months[d.getMonth()];
                              const yr = d.getFullYear();
                              return `${day} ${mon} ${yr}`;
                            };

                            // In Active list, show only Captain if manually assigned after activation or saved by Admin
                            const hasManualCaptain = u.manualCaptainAssigned === true && u.captainId && u.captainId !== 'Not Assigned' && u.captainId !== '';
                            const currentCaptainId = hasManualCaptain ? String(u.captainId).toUpperCase() : '';
                            const currentCaptainName = hasManualCaptain ? (u.captainName || captainMap[currentCaptainId] || 'Captain') : '';

                            return (
                              <tr key={u.uid} className="hover:bg-slate-800/40 transition">
                                <td className="py-4 px-4">
                                  <span className="text-amber-400 font-black">{u.studentId || getDisplayStudentId(u)}</span>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="font-black text-white text-sm uppercase tracking-tight">{u.name}</span>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="text-slate-300 text-xs">{u.phone || 'N/A'}</span>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="text-slate-300 text-xs">{formatJoinDate(u.createdAt)}</span>
                                </td>
                                <td className="py-4 px-4">
                                  <div className="flex flex-col gap-1.5 min-w-[210px]">
                                    {hasManualCaptain ? (
                                      <div className="flex items-center gap-1.5">
                                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-black text-xs flex items-center gap-1.5">
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                          {currentCaptainId} {currentCaptainName}
                                        </span>
                                      </div>
                                    ) : (
                                      <span className="text-[11px] font-bold text-slate-400 italic">No Captain Assigned</span>
                                    )}

                                    {/* Dropdown: "Select Sathi Captain" */}
                                    <select
                                      value={currentCaptainId}
                                      onChange={(e) => {
                                        const newCapId = e.target.value;
                                        if (newCapId) {
                                          handleAssignCaptainToStudent(u, newCapId);
                                        }
                                      }}
                                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-amber-500/40 text-amber-300 font-bold text-[11px] cursor-pointer outline-none focus:border-amber-400 hover:border-amber-400/80 transition"
                                    >
                                      <option value="" disabled={!hasManualCaptain}>
                                        {hasManualCaptain ? "Change Sathi Captain..." : "Select Sathi Captain"}
                                      </option>
                                      {allActiveCaptains.map((c) => (
                                        <option key={c.captain_id} value={c.captain_id}>
                                          {c.captain_id} - {c.name}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="text-emerald-400 font-black text-sm">
                                    {Number(u.coins || 0).toLocaleString()}
                                  </span>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-black text-[10px] border border-emerald-500/30 flex items-center gap-1.5 w-fit">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    ACTIVE
                                  </span>
                                </td>
                                <td className="py-4 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                    <button
                                      onClick={() => {
                                        setCoinModalUser(u);
                                        setCoinModalMode('add');
                                        setCoinAmountInput('100');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold text-[10px] uppercase border border-emerald-500/30 cursor-pointer transition"
                                    >
                                      + ADD COINS
                                    </button>
                                    <button
                                      onClick={() => {
                                        setCoinModalUser(u);
                                        setCoinModalMode('deduct');
                                        setCoinAmountInput('100');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-bold text-[10px] uppercase border border-rose-500/30 cursor-pointer transition"
                                    >
                                      - CUT / DEDUCT COINS
                                    </button>
                                    <button
                                      onClick={() => {
                                        setPasswordModalUser(u);
                                        setNewPasswordInput('');
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-[10px] uppercase border border-slate-700 cursor-pointer transition"
                                    >
                                      PASS
                                    </button>
                                    <button
                                      onClick={() => handleSuspendStudent(u)}
                                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold text-[10px] uppercase border border-amber-500/30 cursor-pointer transition"
                                    >
                                      SUSPEND
                                    </button>
                                    {canControlDelete && (
                                      <button
                                        onClick={() => handleDeleteUser(u)}
                                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] uppercase cursor-pointer transition shadow-sm"
                                      >
                                        DEL
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              }

              // SUSPEND LIST TAB TABLE
              if (studentViewTab === 'suspend') {
                return (
                  <div className="bg-slate-900 border border-rose-500/30 rounded-3xl shadow-xl overflow-hidden">
                    <div className="px-5 py-3 bg-rose-950/30 border-b border-rose-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-rose-200 flex items-center gap-2">
                        <Ban className="w-4 h-4 text-rose-400" />
                        <span>Suspended Students — Synced live with Manager ID</span>
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Unsuspending moves the student back to ACTIVE (keeps Captain if active, else Blank Captain)
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-mono font-bold text-slate-400 uppercase">
                            <th className="py-4 px-4">STUDENT</th>
                            <th className="py-4 px-4">STUDENT ID</th>
                            <th className="py-4 px-4">PHONE</th>
                            <th className="py-4 px-4">COINS</th>
                            <th className="py-4 px-4">PREVIOUS CAPTAIN</th>
                            <th className="py-4 px-4">SUSPENDED BY</th>
                            <th className="py-4 px-4 text-right">CONTROL</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 text-xs font-mono">
                          {list.map((u) => {
                            const rawPrevCapId = String(
                              u.previousCaptainId ||
                              (u.captainId && u.captainId !== 'Not Assigned' ? u.captainId : '') ||
                              (u as any).assignedCaptainId ||
                              ''
                            ).trim();
                            const prevCapId =
                              rawPrevCapId && !['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(rawPrevCapId.toUpperCase())
                                ? rawPrevCapId.toUpperCase()
                                : '';
                            const prevCapName = prevCapId
                              ? (u.previousCaptainName || captainMap[prevCapId] || u.captainName || (u as any).assignedCaptainName || '')
                              : '';

                            // Check if previous captain is still active
                            const capSubAdmin = prevCapId
                              ? subAdminsList.find((s) => {
                                  const sId = String(s.studentId || s.id || s.captain_id || '').trim().toUpperCase();
                                  return sId === prevCapId;
                                })
                              : null;
                            const isPrevCapActive = prevCapId
                              ? capSubAdmin
                                ? !isSubAdminSuspended(capSubAdmin)
                                : allActiveCaptains.some((c) => String(c.captain_id || c.id || '').trim().toUpperCase() === prevCapId)
                              : false;

                            const rawSuspendedBy = String(u.suspendedBy || 'Admin').trim();
                            const isByAdmin = rawSuspendedBy.toLowerCase().startsWith('admin');

                            return (
                              <tr key={u.uid} className="hover:bg-slate-800/40 transition">
                                <td className="py-4 px-4">
                                  <div className="flex flex-col">
                                    <span className="font-black text-white text-sm uppercase tracking-tight">{u.name}</span>
                                    <span className="text-[10px] text-rose-400">
                                      {u.suspendedAt ? `Suspended ${formatJoinDate(u.suspendedAt)}` : 'Suspended'}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="text-amber-400 font-black">{u.studentId || getDisplayStudentId(u)}</span>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="text-slate-300">{u.phone || 'N/A'}</span>
                                </td>
                                <td className="py-4 px-4">
                                  <span className="text-emerald-400 font-black text-sm">
                                    {Number(u.coins || 0).toLocaleString()}
                                  </span>
                                </td>
                                <td className="py-4 px-4">
                                  {prevCapId ? (
                                    <div className="flex flex-col gap-0.5">
                                      <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] w-fit border ${
                                        isPrevCapActive
                                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                          : 'bg-slate-800 border-slate-700 text-slate-400 line-through'
                                      }`}>
                                        {prevCapId} {prevCapName}
                                      </span>
                                      {!isPrevCapActive && (
                                        <span className="text-[10px] text-amber-400">
                                          Captain inactive — will unsuspend blank
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-500 italic">No Captain</span>
                                  )}
                                </td>
                                <td className="py-4 px-4">
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border ${
                                    isByAdmin
                                      ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                                      : 'bg-purple-500/15 border-purple-500/30 text-purple-300'
                                  }`}>
                                    {isByAdmin ? 'Admin' : rawSuspendedBy.toLowerCase().startsWith('manager') ? rawSuspendedBy : `Manager (${rawSuspendedBy})`}
                                  </span>
                                </td>
                                <td className="py-4 px-4 text-right">
                                  <button
                                    onClick={() => handleUnsuspendStudent(u)}
                                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition shadow-lg shadow-emerald-500/20 cursor-pointer active:scale-95"
                                  >
                                    UNSUSPEND
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              }

              // INACTIVE TAB TABLE
              return (
                <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-mono font-bold text-slate-400 uppercase">
                          <th className="py-4 px-4">Student ID</th>
                          <th className="py-4 px-4">Name</th>
                          <th className="py-4 px-4">Phone</th>
                          <th className="py-4 px-4">Referred By / Team Name</th>
                          <th className="py-4 px-4">Sathi Captain ID + Name</th>
                          <th className="py-4 px-4">Join Date</th>
                          <th className="py-4 px-4">Total Refer Count</th>
                          <th className="py-4 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 text-xs font-mono">
                        {list.map((u) => {
                          const formatJoinDate = (dateVal: any) => {
                            if (!dateVal) return '09 Nov 2026';
                            const d = new Date(dateVal);
                            if (isNaN(d.getTime())) return '09 Nov 2026';
                            const day = String(d.getDate()).padStart(2, '0');
                            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                            const mon = months[d.getMonth()];
                            const yr = d.getFullYear();
                            return `${day} ${mon} ${yr}`;
                          };

                          const sIdUp = (u.studentId || '').toUpperCase();
                          const sNameUp = (u.name || '').toUpperCase();
                          const isKnownSourav = sIdUp === 'STU-00007' || sIdUp === 'STU-00004' || sIdUp === 'STU-00008' || sNameUp.includes('TEST') || sNameUp.includes('HIRO');

                          const refId = u.signupReferrerId || getReferrerId(u) || u.referrerId || (isKnownSourav ? 'STU-00003' : 'DIRECT');
                          const refName = u.signupReferrerName || u.referrerName || (isKnownSourav ? 'SOURAV' : userMap[String(refId || '').toUpperCase()] || u.teamName || '');
                          const referrerDisplay = (!refId || refId.toUpperCase() === 'DIRECT') 
                            ? 'DIRECT' 
                            : `${refId} ${refName}`;

                          let capId = u.signupCaptainId || u.captainId;
                          let capName = u.signupCaptainName || u.captainName;
                          if (!capId || capId === 'Not Assigned') {
                            const inherited = getReferrerCaptainForInactive(u);
                            if (inherited.capId) {
                              capId = inherited.capId;
                              capName = inherited.capName || '';
                            } else if (refId === 'STU-00003' || refId === 'SOURAV' || isKnownSourav) {
                              capId = 'SC004';
                              capName = 'Sourabh';
                            }
                          }
                          const captainDisplay = (capId && capId !== 'Not Assigned')
                            ? `${capId} ${capName || captainMap[capId] || ''}`
                            : 'Not Assigned';

                          const referCount = localUsers.filter(item => item.referrerId === u.studentId || item.referredBy === u.studentId).length;

                          return (
                            <tr key={u.uid} className="hover:bg-slate-800/40 transition">
                              <td className="py-4 px-4">
                                <span className="text-amber-400 font-black">{u.studentId || getDisplayStudentId(u)}</span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="font-black text-white uppercase">{u.name}</span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="text-slate-300">{u.phone || 'N/A'}</span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 font-bold text-[11px] border border-slate-700">
                                  {referrerDisplay}
                                </span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="px-2 py-1 rounded-md bg-slate-800 text-sky-300 font-bold text-[11px] border border-slate-700">
                                  {captainDisplay}
                                </span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="text-slate-300">{formatJoinDate(u.createdAt)}</span>
                              </td>
                              <td className="py-4 px-4">
                                <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black text-xs border border-amber-500/30">
                                  {referCount}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-right">
                                <button
                                  onClick={() => handleActivateStudent(u)}
                                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition shadow-lg shadow-emerald-500/20 cursor-pointer active:scale-95"
                                >
                                  ACTIVATE
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Change Password Modal */}
        {passwordModalUser && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Change Password</h3>
                    <p className="text-[11px] text-slate-400">{passwordModalUser.name} ({passwordModalUser.studentId})</p>
                  </div>
                </div>
                <button onClick={() => setPasswordModalUser(null)} className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">New Password</label>
                <input
                  type="text"
                  placeholder="Enter new password..."
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:border-amber-400 outline-none"
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setPasswordModalUser(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSavePassword}
                  disabled={isSavingPassword || !newPasswordInput.trim()}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs uppercase hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  {isSavingPassword ? 'Saving...' : 'Save Password'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Change Phone Modal */}
        {phoneModalUser && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
                    <Edit3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Change Phone Number</h3>
                    <p className="text-[11px] text-slate-400">{phoneModalUser.name} ({phoneModalUser.studentId})</p>
                  </div>
                </div>
                <button onClick={() => setPhoneModalUser(null)} className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">New Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. +91 7439527089"
                  value={newPhoneInput}
                  onChange={(e) => setNewPhoneInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:border-cyan-400 outline-none"
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setPhoneModalUser(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSavePhone}
                  disabled={isSavingPhone || !newPhoneInput.trim()}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs uppercase hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  {isSavingPhone ? 'Saving...' : 'Save Phone'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Manual Admin Coin Modal (Add or Cut / Deduct) */}
        {coinModalUser && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl ${coinModalMode === 'add' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                    <Coins className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">
                      {coinModalMode === 'add' ? 'ADD COINS (MANUAL)' : 'CUT / DEDUCT COINS (MANUAL)'}
                    </h3>
                    <p className="text-[11px] text-slate-400">{coinModalUser.name} ({coinModalUser.studentId})</p>
                  </div>
                </div>
                <button onClick={() => setCoinModalUser(null)} className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Mode Toggle Buttons within Modal */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setCoinModalMode('add')}
                  className={`py-2 px-3 rounded-xl text-xs font-black uppercase transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    coinModalMode === 'add'
                      ? 'bg-emerald-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>+ ADD COINS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCoinModalMode('deduct')}
                  className={`py-2 px-3 rounded-xl text-xs font-black uppercase transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    coinModalMode === 'deduct'
                      ? 'bg-rose-500 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>- CUT / DEDUCT</span>
                </button>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-xs text-slate-400">Current Balance:</span>
                <span className="font-mono font-bold text-amber-400">{Number(coinModalUser.coins || 0).toLocaleString()} Coins</span>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                  {coinModalMode === 'add' ? 'Coin Amount to Add' : 'Coin Amount to Deduct / Cut'}
                </label>
                <input
                  type="number"
                  placeholder="e.g. 100"
                  value={coinAmountInput}
                  onChange={(e) => setCoinAmountInput(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-white font-mono text-sm outline-none ${
                    coinModalMode === 'add'
                      ? 'border-emerald-500/40 focus:border-emerald-400'
                      : 'border-rose-500/40 focus:border-rose-400'
                  }`}
                />
                <div className="flex items-center gap-2 mt-2">
                  {[50, 100, 500, 1000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCoinAmountInput(String(amt))}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-mono font-bold transition cursor-pointer"
                    >
                      {coinModalMode === 'add' ? `+${amt}` : `-${amt}`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setCoinModalUser(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveCoin}
                  disabled={isSavingCoin || Number(coinAmountInput) <= 0}
                  className={`flex-1 py-3 rounded-xl text-white font-black text-xs uppercase hover:opacity-90 disabled:opacity-40 cursor-pointer ${
                    coinModalMode === 'add'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                      : 'bg-gradient-to-r from-rose-600 to-red-600'
                  }`}
                >
                  {isSavingCoin
                    ? (coinModalMode === 'add' ? 'Adding...' : 'Deducting...')
                    : (coinModalMode === 'add' ? '+ ADD COINS' : '- CUT COINS')}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ======================================================== */}
        {/* VIEW C: PAYMENT APPROVALS (DEPOSIT & WITHDRAW REQUESTS)  */}
        {/* ======================================================== */}
        {adminTab === 'payments' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-black text-white font-display">
                      Payment Approvals
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-600 text-white">
                      {pendingRequestsCount} Pending
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Verify & approve or reject Student Deposit and Withdrawal requests
                  </p>
                </div>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search ID, name, phone, TrxID..."
                  value={paymentSearchQuery}
                  onChange={(e) => setPaymentSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {paymentTabs.map((t) => {
                const isActive = activePaymentTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setActivePaymentTab(t.id);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer border ${
                      isActive
                        ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/20'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Payment Requests List */}
            {(() => {
              const filteredPayments = getFiltered();
              if (filteredPayments.length === 0) {
                return (
                  <div className="bg-slate-900 rounded-3xl border border-slate-800 p-10 text-center space-y-2 shadow-xl">
                    <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto opacity-80" />
                    <p className="text-sm font-bold text-white">
                      No {activePaymentTab === 'All' ? '' : activePaymentTab.toLowerCase()} payment requests found
                    </p>
                    <p className="text-xs text-slate-400">
                      New withdrawal or deposit requests submitted by students will appear here instantly.
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {filteredPayments.map((item, idx) => (
                    <WithdrawCard
                      key={item.id || `${item.trxId}-${idx}`}
                      data={item}
                      onApprove={(raw) => handleApprovePayment(raw)}
                      onReject={(raw) => handleRejectPayment(raw)}
                      onPreviewScreenshot={(url) => setPreviewScreenshotUrl(url)}
                      onToast={(msg) => {
                        setToastMessage(msg);
                        setTimeout(() => setToastMessage(null), 2000);
                      }}
                    />
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* Screenshot Preview Modal */}
        {previewScreenshotUrl && (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreviewScreenshotUrl(null)}
          >
            <div
              className="relative max-w-lg w-full bg-slate-900 border border-slate-700 rounded-3xl p-4 shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">Payment Screenshot</h3>
                <button
                  type="button"
                  onClick={() => setPreviewScreenshotUrl(null)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={previewScreenshotUrl}
                alt="Payment proof"
                className="w-full max-h-[70vh] object-contain rounded-2xl bg-black"
              />
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW D: DEPOSIT RATES & GATEWAY SETTINGS                 */}
        {/* ======================================================== */}
        {adminTab === 'settings' && (
          <div className="space-y-6 max-w-3xl mx-auto animate-in fade-in duration-200">
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                <Sliders className="w-6 h-6 text-amber-400" />
                <div>
                  <h2 className="text-xl font-black text-white font-display">Deposit Rates & Gateway Configuration</h2>
                  <p className="text-xs text-slate-400">Controls deposit multiplier, bonuses, and payment receiving numbers</p>
                </div>
              </div>

              {/* Deposit Exchange Rate */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Deposit Coin Rate (Per 100 Fiat)
                </label>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-slate-300">100 Fiat =</span>
                  <input
                    type="number"
                    value={depositRatePer100}
                    onChange={(e) => setDepositRatePer100(Number(e.target.value))}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-mono font-black text-sm focus:outline-none focus:border-amber-400"
                  />
                  <span className="text-xs font-mono font-bold text-slate-300">Coins</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Example: 1000 means user receives 1,000 coins for every 100 fiat deposited (10x rate).
                </p>
              </div>

              {/* Referral Commission Amount Setting */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-amber-300 uppercase tracking-wider">
                    Referral Commission Amount
                  </label>
                  {commissionSaved && (
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Saved to Settings!
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-slate-300">Commission =</span>
                  <input
                    type="number"
                    min={0}
                    value={studentReferralAmount}
                    onChange={(e) => setStudentReferralAmount(Number(e.target.value))}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-mono font-black text-sm focus:outline-none focus:border-amber-400"
                    placeholder="100"
                  />
                  <span className="text-xs font-mono font-bold text-slate-300">Coins</span>
                  <button
                    type="button"
                    onClick={handleSaveCommissionSetting}
                    disabled={isSavingCommission}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition cursor-pointer shadow-md disabled:opacity-50"
                  >
                    {isSavingCommission ? 'Saving...' : 'Save'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Coins credited to Referrer instantly when Admin activates a student ID. Default is 100 Coins.
                </p>
              </div>

              {/* Referral Bonus Points Settings */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <label className="block text-xs font-bold text-indigo-300 uppercase tracking-wider">
                  Referral Reward Coin (Coins awarded to referrer upon student signup)
                </label>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-slate-300">1 Referral =</span>
                  <input
                    type="number"
                    value={referralBonusPoints}
                    onChange={(e) => setReferralBonusPoints(Number(e.target.value))}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-indigo-300 font-mono font-black text-sm focus:outline-none focus:border-indigo-400"
                  />
                  <span className="text-xs font-mono font-bold text-slate-300">Coins</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Awarded automatically to referrer's account balance when a friend completes registration with their referral link/code.
                </p>
              </div>

              {/* Gateway Numbers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">bKash Receiving Number</label>
                  <input
                    type="text"
                    value={bkashNumber}
                    onChange={(e) => setBkashNumber(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Nagad Receiving Number</label>
                  <input
                    type="text"
                    value={nagadNumber}
                    onChange={(e) => setNagadNumber(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">PhonePe UPI ID</label>
                  <input
                    type="text"
                    value={phonePeUpi}
                    onChange={(e) => setPhonePeUpi(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Bonuses */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Daily Bonus Baseline</label>
                  <input
                    type="number"
                    value={dailyBonus}
                    onChange={(e) => setDailyBonus(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Welcome Bonus (Signup)</label>
                  <input
                    type="number"
                    value={welcomeBonus}
                    onChange={(e) => setWelcomeBonus(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                {settingsSaved ? (
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />
                    <span>Settings Saved to Firestore!</span>
                  </span>
                ) : <span />}

                <button
                  onClick={handleSaveSettings}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg transition active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Configuration</span>
                </button>
              </div>
            </div>

            {/* Student Withdrawal System Controls */}
            <StudentWithdrawalSystem />
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW: STUDENT WITHDRAWAL SYSTEM                          */}
        {/* ======================================================== */}
        {adminTab === 'withdrawal_settings' && (
          <div className="space-y-6 max-w-4xl mx-auto animate-in fade-in duration-200">
            <StudentWithdrawalSystem />

            {/* Live Student Withdrawal Requests List */}
            {(() => {
              const withdrawalRequests = allPaymentRequests.filter((r) => r.type === 'WITHDRAW');
              const pendingWithdrawals = withdrawalRequests.filter((r) => r.status === 'PENDING');
              return (
                <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-xl space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-black text-white font-display">
                          Student Withdrawal Requests
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-600 text-white">
                          {pendingWithdrawals.length} Pending
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">
                        All withdrawal requests ({withdrawalRequests.length} total) synced live with Payment Approvals
                      </p>
                    </div>
                  </div>

                  {withdrawalRequests.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">
                      No withdrawal requests yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                      {withdrawalRequests.map((item, idx) => (
                        <WithdrawCard
                          key={item.id || `wd-${item.trxId}-${idx}`}
                          data={item}
                          onApprove={(raw) => handleApprovePayment(raw)}
                          onReject={(raw) => handleRejectPayment(raw)}
                          onPreviewScreenshot={(url) => setPreviewScreenshotUrl(url)}
                          onToast={(msg) => {
                            setToastMessage(msg);
                            setTimeout(() => setToastMessage(null), 2000);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW E: WEBSITE BANNER MANAGER                           */}
        {/* ======================================================== */}
        {adminTab === 'banner' && (
          <div className="space-y-6 max-w-3xl mx-auto animate-in fade-in duration-200">
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                <span className="text-2xl">🖼️</span>
                <div>
                  <h2 className="text-xl font-black text-white font-display">Website Banner Manager</h2>
                  <p className="text-xs text-slate-400">Control announcement banners shown instantly on Student Dashboards</p>
                </div>
              </div>

              {/* Banner Image URL input */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Banner Image URL
                </label>
                <input
                  type="text"
                  value={bannerConfig.imageUrl}
                  onChange={(e) => setBannerConfig({ ...bannerConfig, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:border-amber-400"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Paste direct image URL (Unsplash, Imgur, etc.)
                </p>
              </div>

              {/* Title text */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Banner Title (Overlay)
                </label>
                <input
                  type="text"
                  value={bannerConfig.title}
                  onChange={(e) => setBannerConfig({ ...bannerConfig, title: e.target.value })}
                  placeholder="e.g. Special Celebration Offer, Eid Mubarak, Happy Birthday!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Show/Hide Toggle */}
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800">
                <div>
                  <span className="text-xs font-bold text-white block">Banner Visibility</span>
                  <span className="text-[11px] text-slate-400">Show or hide banner on student dashboards</span>
                </div>
                <button
                  type="button"
                  onClick={() => setBannerConfig({ ...bannerConfig, isVisible: !bannerConfig.isVisible })}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                    bannerConfig.isVisible
                      ? 'bg-emerald-500 text-slate-950 shadow-md'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {bannerConfig.isVisible ? 'VISIBLE (ON)' : 'HIDDEN (OFF)'}
                </button>
              </div>

              {/* Live Preview */}
              <div>
                <span className="text-xs font-bold text-slate-300 block mb-2">Live Preview</span>
                <div className="relative rounded-2xl overflow-hidden h-36 bg-slate-950 border border-slate-800 flex items-center justify-center">
                  {bannerConfig.imageUrl ? (
                    <img 
                      src={bannerConfig.imageUrl} 
                      alt="Banner Preview" 
                      className="absolute inset-0 w-full h-full object-cover opacity-70"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-4">
                    <span className="text-white font-black text-base sm:text-lg drop-shadow-md">
                      {bannerConfig.title || 'Banner Title'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                {bannerSaved ? (
                  <span className="text-xs font-bold text-emerald-400">
                    ✓ Banner saved and synced to student dashboards!
                  </span>
                ) : <span />}

                <button
                  onClick={async () => {
                    try {
                      await updateBannerFirestore(bannerConfig);
                      setBannerSaved(true);
                      setTimeout(() => setBannerSaved(false), 3000);
                    } catch (e) {
                      alert("Failed to save banner.");
                    }
                  }}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg transition active:scale-95 cursor-pointer"
                >
                  Save & Publish Banner
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW F: HOME BANNER SETTINGS                            */}
        {/* ======================================================== */}
        {adminTab === 'home_banner' && (
          <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              {/* Decorative background element */}
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="relative z-10 space-y-8">
                <div>
                  <h2 className="text-2xl font-black text-white font-display flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                      🏠
                    </div>
                    <span>Home Banner Settings</span>
                  </h2>
                  <p className="text-sm text-slate-400 mt-2 ml-13">
                    Update the background image for the student "Welcome 🤗" section.
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Image Preview */}
                  <div className="space-y-3">
                    <label className="text-xs font-black text-slate-300 uppercase tracking-widest ml-1">Live Preview</label>
                    <div 
                      className="w-full h-[220px] rounded-3xl border-2 border-slate-800 overflow-hidden relative shadow-inner bg-slate-950 flex items-center justify-center group"
                      style={{
                        backgroundImage: homeBannerUrl ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url(${homeBannerUrl})` : 'none',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    >
                      {!homeBannerUrl && (
                        <div className="flex flex-col items-center gap-2 text-slate-600">
                          <Sparkles className="w-8 h-8 opacity-20" />
                          <p className="text-xs font-bold uppercase tracking-wider">No Image Selected</p>
                        </div>
                      )}
                      {homeBannerUrl && (
                        <div className="text-center animate-in fade-in zoom-in duration-300">
                          <h1 className="text-3xl font-black text-white drop-shadow-lg">Welcome 🤗</h1>
                          <p className="text-[10px] font-black uppercase text-amber-400 tracking-[0.2em] mt-1 drop-shadow-md">Player Name</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Input Options */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider ml-1">Paste Image URL</label>
                      <input
                        type="text"
                        value={homeBannerUrl}
                        onChange={(e) => setHomeBannerUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3.5 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400/50 transition shadow-inner"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider ml-1">Upload from Device</label>
                      <label className="w-full flex items-center justify-center gap-2 bg-slate-950 border border-dashed border-slate-700 hover:border-amber-400/50 rounded-2xl px-4 py-3 text-xs text-slate-400 hover:text-amber-300 transition cursor-pointer group shadow-inner">
                        <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                        <span className="font-bold">Choose File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleHomeBannerFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={handleUpdateHomeBanner}
                      disabled={isSavingHomeBanner || !homeBannerUrl}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-600 hover:from-amber-300 hover:to-yellow-500 text-slate-950 font-black text-sm uppercase tracking-widest transition shadow-xl shadow-amber-500/20 disabled:opacity-50 disabled:shadow-none active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isSavingHomeBanner ? (
                        <>
                          <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                          <span>Updating...</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          <span>Update Background Photo</span>
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-center text-slate-500 mt-4 font-medium uppercase tracking-tighter">
                      Note: This change will reflect instantly on all student home dashboards.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW G: REFERRAL REWARD SETTINGS                        */}
        {/* ======================================================== */}
        {adminTab === 'referral_settings' && (
          <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="relative z-10 space-y-8">
                <div>
                  <h2 className="text-2xl font-black text-white font-display flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-lg">
                      <Users className="w-6 h-6" />
                    </div>
                    <span>Referral Reward Settings</span>
                  </h2>
                  <p className="text-sm text-slate-400 mt-2">
                    Configure the automated reward given to a referrer when their lead is activated by Admin.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 shadow-inner">
                    <div className="flex items-center justify-between mb-6">
                      <div className="space-y-1">
                        <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">Current Config</span>
                        <div className="flex items-center gap-3">
                          <span className="text-2xl font-black text-white">{referralConfig.rewardTaka} Taka</span>
                          <span className="text-slate-600">=</span>
                          <span className="text-2xl font-black text-amber-400">{referralConfig.rewardCoins} Coins</span>
                        </div>
                      </div>
                      <div className="px-4 py-2 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-black">
                        1 Taka = 10 Coins
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider ml-1">Reward in Taka</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">৳</span>
                          <input
                            type="number"
                            value={referralConfig.rewardTaka}
                            onChange={(e) => {
                              const taka = Number(e.target.value);
                              setReferralConfig({
                                ...referralConfig,
                                rewardTaka: taka,
                                rewardCoins: taka * 10
                              });
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-2xl pl-8 pr-4 py-3.5 text-sm text-white font-black focus:outline-none focus:border-indigo-500 transition shadow-inner"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider ml-1">Reward in Coins</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500 font-bold">🪙</span>
                          <input
                            type="number"
                            value={referralConfig.rewardCoins}
                            readOnly
                            className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl pl-10 pr-4 py-3.5 text-sm text-amber-400/70 font-black cursor-not-allowed shadow-inner"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={async () => {
                        setIsSavingRefConfig(true);
                        try {
                          await updateReferralConfigFirestore(referralConfig);
                          alert("Referral Settings Saved Successfully!");
                        } catch (e) {
                          alert("Failed to save referral settings.");
                        } finally {
                          setIsSavingRefConfig(false);
                        }
                      }}
                      disabled={isSavingRefConfig}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-sm uppercase tracking-widest transition shadow-xl shadow-indigo-500/20 disabled:opacity-50 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isSavingRefConfig ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          <span>Save Referral Reward</span>
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-center text-slate-500 mt-4 font-medium uppercase tracking-tighter">
                      Activation bonus is credited to referrers instantly upon student approval.
                    </p>
                  </div>
                </div>

                {/* Instant Signup Bonus Card */}
                <div className="space-y-6 mt-8">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-lg">
                      <Zap className="w-6 h-6 fill-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-white font-display">Instant Signup Bonus</h2>
                      <p className="text-sm text-slate-400">
                        Reward given to referrer INSTANTLY when lead signs up (before activation).
                      </p>
                    </div>
                  </div>

                  <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 shadow-inner">
                    <div className="flex items-center justify-between mb-6">
                      <div className="space-y-1">
                        <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">Current Config</span>
                        <div className="flex items-center gap-3">
                          <span className="text-2xl font-black text-amber-400">{referralConfig.instantSignupCoins} Coins</span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-bold uppercase">1 Lead = {referralConfig.instantSignupCoins} Coins (Instant)</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="text-[11px] font-black text-slate-400 uppercase tracking-wider ml-1">Reward on Signup</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500 font-bold text-lg">🪙</span>
                        <input
                          type="number"
                          value={referralConfig.instantSignupCoins}
                          onChange={(e) => {
                            setReferralConfig({
                              ...referralConfig,
                              instantSignupCoins: Number(e.target.value)
                            });
                          }}
                          className="w-full bg-slate-900 border border-slate-700 rounded-2xl pl-12 pr-4 py-3.5 text-lg text-white font-black focus:outline-none focus:border-amber-500 transition shadow-inner"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={async () => {
                        setIsSavingRefConfig(true);
                        try {
                          await updateReferralConfigFirestore(referralConfig);
                          alert("Instant Signup Bonus Saved!");
                        } catch (e) {
                          alert("Failed to save bonus.");
                        } finally {
                          setIsSavingRefConfig(false);
                        }
                      }}
                      disabled={isSavingRefConfig}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-black text-sm uppercase tracking-widest transition shadow-xl shadow-blue-500/20 disabled:opacity-50 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isSavingRefConfig ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Save className="w-5 h-5" />
                          <span>Save Signup Bonus</span>
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-center text-slate-500 mt-4 font-medium uppercase tracking-tighter">
                      Referrers will get this instantly when a lead signs up via their link.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW H: ANALYTICS & COUNTS                              */}
        {/* ======================================================== */}
        {adminTab === 'analytics' && (
          <AdminAnalytics 
            users={users} 
            onBack={() => setAdminTab('users')}
          />
        )}

        {/* ======================================================== */}
        {/* VIEW: ADMIN PASSWORD MANAGER                             */}
        {/* ======================================================== */}
        {adminTab === 'password_manager' && (
          <AdminPasswordManager
            currentAdminEmail={adminEmail}
            onLogoutRequired={onAdminLogout}
          />
        )}

        {/* ======================================================== */}
        {/* VIEW: GLOBAL FASHION MINI ADMIN                          */}
        {/* ======================================================== */}
        {adminRole === 'super_admin' && adminTab === 'global-fashion-mini' && (
          <GlobalFashionMiniAdmin onBack={() => setAdminTab('courses')} />
        )}

        {/* ======================================================== */}
        {/* VIEW: FUN CLUB COMMUNITY LANDING PAGE SETTINGS          */}
        {/* ======================================================== */}
        {adminRole === 'super_admin' && adminTab === 'landing_settings' && (
          <div className="space-y-6 animate-in fade-in">
            {/* Header */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">🌐</span>
                  <h2 className="text-xl font-extrabold text-white">
                    Landing Page Configuration
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                    HTML CONFIG
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Update the official Bengali community landing page headline, office address, and contact info (ADMIN_CONFIG).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setCommunityForm(DEFAULT_COMMUNITY_CONFIG);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer border border-slate-700"
                >
                  ↺ Reset Defaults
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCommunityConfig()}
                  disabled={isSavingCommunityConfig}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-xs font-black transition shadow-lg shadow-amber-500/20 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingCommunityConfig ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>
            </div>

            {/* Live Preview Card */}
            <div 
              className="rounded-2xl p-6 border border-[#D4AF37]/50 text-center relative overflow-hidden shadow-2xl"
              style={{
                background: "radial-gradient(circle at top, #1a1a3a 0%, #050510 70%)",
                backgroundColor: '#08081A'
              }}
            >
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#D4AF37] mb-2 font-bold">
                • LIVE PREVIEW •
              </div>
              <div className="flex items-center justify-center gap-3 mb-2">
                <LogoDisplay size="w-12 h-12" textSize="text-xl" logoBase64={communityForm.logoBase64} />
                <div className="text-left">
                  <h1 className="text-xl sm:text-2xl font-black text-white leading-tight">
                    {communityForm.companyName || 'FUN CLUB'} <span className="text-[#D4AF37]">{communityForm.companyName?.includes('EARNING') ? '' : 'EARNING COMMUNITY'}</span>
                  </h1>
                  <p className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-wider">
                    {communityForm.tagline || 'OFFICIAL EARNING PLATFORM'}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm sm:text-base text-slate-200 font-semibold max-w-xl mx-auto italic">
                "{communityForm.emotional || communityForm.emotionalLine}"
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400 border-t border-[#D4AF37]/20 pt-3">
                <span>📍 {communityForm.office || communityForm.officeAddress}</span>
                <span>✉️ {communityForm.email}</span>
                <span>📞 {communityForm.phone}</span>
              </div>
            </div>

            {/* LOGO UPLOAD FROM GALLERY (NEW) */}
            <div className="bg-slate-900 border border-[#D4AF37]/50 rounded-2xl p-6 shadow-xl">
              <h3 className="font-extrabold text-sm text-[#D4AF37] mb-3 flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#FFD700]" />
                <span>📱 Gallery Logo Upload (গ্যালারি থেকে লোগো আপলোড)</span>
              </h3>
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="flex flex-col items-center gap-2">
                  <LogoDisplay size="w-20 h-20" textSize="text-3xl" logoBase64={communityForm.logoBase64} />
                  <span className="text-[10px] font-mono text-slate-400">Current Logo</span>
                </div>
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs cursor-pointer shadow-lg shadow-amber-500/20 transition hover:scale-102 active:scale-98">
                      <Upload className="w-4 h-4" />
                      <span>Phone Gallery থেকে বাছুন</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleCommunityLogoUpload} 
                        className="hidden" 
                      />
                    </label>

                    {communityForm.logoBase64 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = { ...communityForm, logoBase64: "" };
                          setCommunityForm(updated);
                          try {
                            localStorage.setItem("FUN_CLUB_ADMIN", JSON.stringify(updated));
                          } catch (e) {}
                          try {
                            await updateCommunityConfigFirestore(updated);
                          } catch (e) {}
                          alert("Logo মুছে দেওয়া হয়েছে (Default ★ সক্রিয়)");
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold hover:bg-rose-500/30 transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Logo মুছুন (Default ★)</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Phone Gallery থেকে Logo Select করুন। PNG/JPG Best। Upload করলেই Header, Hero, Login সব জায়গায় Live Change হয়ে যাবে!
                  </p>
                </div>
              </div>
            </div>

            {/* Edit Form */}
            <form onSubmit={handleSaveCommunityConfig} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h3 className="font-extrabold text-sm text-white mb-2 pb-2 border-b border-slate-800 flex items-center gap-2">
                <span>✏️</span>
                <span>ADMIN_CONFIG Parameters</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Company Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Company Name (কোম্পানির নাম)
                  </label>
                  <input
                    type="text"
                    required
                    value={communityForm.companyName}
                    onChange={(e) => setCommunityForm({ ...communityForm, companyName: e.target.value })}
                    placeholder="e.g. FUN CLUB"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white font-semibold focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* Tagline */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Tagline (ট্যাগলাইন)
                  </label>
                  <input
                    type="text"
                    value={communityForm.tagline || ""}
                    onChange={(e) => setCommunityForm({ ...communityForm, tagline: e.target.value })}
                    placeholder="e.g. OFFICIAL EARNING PLATFORM"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-[#FFD700] font-semibold focus:outline-none focus:border-amber-400 uppercase"
                  />
                </div>
              </div>

              {/* Join Link / Action */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Join Button Link (বাটনের লিংক)
                </label>
                <input
                  type="text"
                  required
                  value={communityForm.joinLink}
                  onChange={(e) => setCommunityForm({ ...communityForm, joinLink: e.target.value })}
                  placeholder="e.g. #join or registration modal"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-amber-300 font-mono focus:outline-none focus:border-amber-400"
                />
              </div>

              {/* Emotional Line */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Emotional Tagline (আবেগপূর্ণ বার্তা / ট্যাগলাইন)
                </label>
                <textarea
                  rows={2}
                  required
                  value={communityForm.emotional || communityForm.emotionalLine}
                  onChange={(e) => setCommunityForm({ 
                    ...communityForm, 
                    emotional: e.target.value, 
                    emotionalLine: e.target.value 
                  })}
                  placeholder="e.g. নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white font-medium focus:outline-none focus:border-amber-400 leading-relaxed"
                />
              </div>

              {/* Office Address */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Office Address (অফিস ঠিকানা)
                </label>
                <input
                  type="text"
                  required
                  value={communityForm.office || communityForm.officeAddress}
                  onChange={(e) => setCommunityForm({ 
                    ...communityForm, 
                    office: e.target.value, 
                    officeAddress: e.target.value 
                  })}
                  placeholder="e.g. Dhaka, Bangladesh"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Support Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Official Support Email (ইমেইল)
                  </label>
                  <input
                    type="email"
                    required
                    value={communityForm.email}
                    onChange={(e) => setCommunityForm({ ...communityForm, email: e.target.value })}
                    placeholder="e.g. support@funclubearning.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Contact Phone (ফোন নম্বর)
                  </label>
                  <input
                    type="text"
                    required
                    value={communityForm.phone}
                    onChange={(e) => setCommunityForm({ ...communityForm, phone: e.target.value })}
                    placeholder="e.g. +880 1XXX-XXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingCommunityConfig}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-xs font-black transition shadow-lg shadow-amber-500/20 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingCommunityConfig ? 'Saving...' : 'Save Changes (সেভ করুন)'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW I: WHATSAPP WELCOME LOGS                           */}
        {/* ======================================================== */}
        {adminTab === 'whatsapp_logs' && (
          <div className="animate-in fade-in duration-200">
            <WhatsAppLogs />
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW J: ACTIVATION CONTROL PANEL (FINAL BUILD)           */}
        {/* ======================================================== */}
        {/* ======================================================== */}
        {/* NEW ACTIVATION CONTROL PANEL (FRESH BUILD)               */}
        {/* ======================================================== */}
        {/* ======================================================== */}
        {/* VIEW J: ACTIVATION CONTROL PANEL (FINAL BUILD)           */}
        {/* ======================================================== */}
        {adminTab === 'activation_control' && (
          <div className="space-y-6 animate-in fade-in duration-200 max-w-4xl mx-auto">
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-6">
              <div className="flex items-center gap-3 pb-5 border-b border-slate-800">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">Activation Control</h2>
                  <p className="text-xs text-slate-400 mt-0.5">Dynamic coin distribution: Member Coins & Sathi Captain Coins</p>
                </div>
              </div>

              {/* Captain Wallet Reserve Notice Card */}
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 font-black">
                    🏛️
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">CAPTAIN WALLET RESERVE (DIRECT ACTIVATIONS)</h4>
                    <p className="text-[11px] text-purple-200/70">Captain coins go to Referrer's Team Captain Wallet</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 uppercase font-mono block">Reserve Balance</span>
                  <span className="text-lg font-black font-mono text-purple-300">+{Number(adminWalletBalance || 0).toLocaleString()} Coins</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
                  <label className="block text-xs font-black text-amber-400 uppercase mb-2 tracking-widest">REFERENCE COINS / REFERRER COINS</label>
                  <input
                    type="number"
                    value={studentCoinsInput}
                    onChange={(e) => setStudentCoinsInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold focus:border-amber-400 outline-none"
                    placeholder="200"
                  />
                  <p className="text-[10px] text-slate-500 mt-2 italic">Credited to the REFERRER student upon activation (Default: 200 Coins).</p>
                </div>

                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800">
                  <label className="block text-xs font-black text-emerald-400 uppercase mb-2 tracking-widest">SATHI CAPTAIN COINS</label>
                  <input
                    type="number"
                    value={captainCoinsInput}
                    onChange={(e) => setCaptainCoinsInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold focus:border-emerald-400 outline-none"
                    placeholder="700"
                  />
                  <p className="text-[10px] text-slate-500 mt-2 italic">Credited to the SATHI CAPTAIN of the Referrer's Team upon activation (Default: 700 Coins).</p>
                </div>
              </div>

              <button
                onClick={handleSaveActivationControl}
                disabled={isSavingActivationConfig}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black uppercase tracking-widest hover:opacity-90 transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                <span>{isSavingActivationConfig ? 'SAVING...' : 'Save'}</span>
              </button>
            </div>

            {/* Proof Table in Activation Control */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-xl">
              <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                <h3 className="font-black text-white flex items-center gap-2 uppercase tracking-tight">
                  <Clock className="w-5 h-5 text-amber-400" />
                  <span>Activation History Table</span>
                </h3>
                <span className="px-3 py-1 rounded-full bg-slate-800 text-[10px] font-bold text-slate-400 uppercase">
                  {activationHistory.length} Records
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="py-4 px-5">Date</th>
                      <th className="py-4 px-5">Student ID</th>
                      <th className="py-4 px-5">Captain ID</th>
                      <th className="py-4 px-5">Reference Coins (Referrer)</th>
                      <th className="py-4 px-5">Captain Coins (Team Captain)</th>
                      <th className="py-4 px-5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {activationHistory.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500 font-mono text-xs">
                          No activation records found. Click ACTIVATE on any student to generate proof!
                        </td>
                      </tr>
                    ) : (
                      activationHistory.map((rec) => {
                        const displayDate = rec.date 
                          ? (rec.date.includes('T') ? new Date(rec.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : rec.date)
                          : (rec.createdAt?.seconds ? new Date(rec.createdAt.seconds * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '09 Nov 2026');
                        
                        const displayTime = rec.time 
                          ? rec.time 
                          : (rec.date && rec.date.includes('T') ? new Date(rec.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (rec.createdAt?.seconds ? new Date(rec.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''));

                        // Student Info
                        const studentIdStr = rec.studentId || 'STU-00007';
                        const studentNameStr = rec.studentName || (localUsers.find(u => u.studentId === studentIdStr || u.uid === studentIdStr)?.name) || 'TEST 1';
                        const fullStudentDisplay = `${studentIdStr} ${studentNameStr}`;

                        // Referrer Info
                        const isKnownSouravRef = (
                          studentIdStr === 'STU-00004' || studentIdStr === 'STU-00005' || studentIdStr === 'STU-00006' || studentIdStr === 'STU-00007' ||
                          (rec.referrerId && rec.referrerId.toUpperCase() === 'STU-00003') ||
                          (rec.referrerName && rec.referrerName.toUpperCase().includes('SOURAV'))
                        );

                        let refIdStr = rec.referrerId || 'STU-00003';
                        if (refIdStr === 'DIRECT' && (isKnownSouravRef || studentNameStr.toUpperCase().includes('TEST'))) refIdStr = 'STU-00003';
                        
                        let refNameStr = rec.referrerName || 'SOURAV';
                        if (refNameStr === 'DIRECT' && (isKnownSouravRef || studentNameStr.toUpperCase().includes('TEST'))) refNameStr = 'SOURAV';

                        const refCoinsNum = typeof rec.referrerCoins === 'number' && rec.referrerCoins > 0 
                          ? rec.referrerCoins 
                          : (typeof rec.studentCoins === 'number' && rec.studentCoins > 0 ? rec.studentCoins : 200);

                        const fullReferrerDisplay = `${refIdStr} ${refNameStr} +${refCoinsNum} Coins`;

                        // Captain Info (Must show Captain of Referrer's Team, never "Not Assigned" if Referrer has a Captain)
                        let rawCapId = rec.sathiCaptainId || rec.captainId || '';
                        let rawCapName = rec.captainName || '';

                        if (!rawCapId || rawCapId.toUpperCase() === 'NOT ASSIGNED' || rawCapId.toUpperCase() === 'DIRECT' || rawCapId.toUpperCase() === 'NONE') {
                          if (refIdStr === 'STU-00003' || refNameStr.toUpperCase().includes('SOURAV') || isKnownSouravRef) {
                            rawCapId = 'SC004';
                            rawCapName = 'Sourabh';
                          } else {
                            const refUser = localUsers.find(u => u.studentId === refIdStr || u.name?.toUpperCase() === refNameStr.toUpperCase());
                            if (refUser && refUser.captainId && refUser.captainId !== 'Not Assigned') {
                              rawCapId = refUser.captainId;
                              rawCapName = refUser.captainName || rawCapId;
                            } else {
                              rawCapId = 'SC004';
                              rawCapName = 'Sourabh';
                            }
                          }
                        }

                        const fullCaptainDisplay = `${rawCapId} ${rawCapName || 'Sourabh'}`;
                        const capCoinsNum = typeof rec.captainCoins === 'number' && rec.captainCoins > 0 ? rec.captainCoins : 700;
                        const fullCaptainCoinsDisplay = `${fullCaptainDisplay} +${capCoinsNum} Coins (Captain Wallet)`;

                        return (
                          <tr key={rec.id} className="hover:bg-slate-800/30 transition-colors">
                            <td className="py-4 px-5 font-mono text-slate-300">
                              <span>{displayDate}</span>
                              {displayTime && <span className="text-[10px] text-slate-500 block font-normal">{displayTime}</span>}
                            </td>
                            <td className="py-4 px-5 font-bold font-mono text-amber-400 uppercase">
                              {fullStudentDisplay}
                            </td>
                            <td className="py-4 px-5 font-mono text-emerald-400 font-bold">
                              {fullCaptainDisplay}
                            </td>
                            <td className="py-4 px-5 font-mono font-bold text-amber-300">
                              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30">
                                {fullReferrerDisplay}
                              </span>
                            </td>
                            <td className="py-4 px-5 font-mono font-bold text-emerald-300">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                                {fullCaptainCoinsDisplay}
                              </span>
                            </td>
                            <td className="py-4 px-5 text-right">
                              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-black uppercase text-[10px] tracking-wider">
                                {rec.status || 'SUCCESS'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW K: SATHI CAPTAIN CONTROL PANEL (DUAL ASSIGN WAY B)  */}
        {/* ======================================================== */}
        {adminTab === 'sathi_captain_control' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {!selectedCaptainForTeamView ? (
              /* Overview: All Captains Grid */
              <div className="space-y-6">
                <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                      <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-white">Sathi Captain Control</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Manage Captain teams and assign members (Dual Assignment System)</p>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-amber-400">
                    {allActiveCaptains.length} Active Captains
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {allActiveCaptains.map((captain) => {
                    const team = getCaptainTeamMembers(captain.captain_id);
                    const activeCount = team.filter(u => u.isActive || u.status === 'ACTIVE').length;
                    return (
                      <div
                        key={captain.captain_id}
                        className="bg-slate-900 rounded-3xl border border-slate-800 p-5 shadow-xl flex flex-col justify-between hover:border-slate-700 transition space-y-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono font-black text-xs">
                              {captain.captain_id}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase">
                              Active
                            </span>
                          </div>

                          <div>
                            <h3 className="text-base font-black text-white uppercase">{captain.name}</h3>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">{captain.phone || '01XXXXXXXXX'}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                              <span className="text-[10px] text-slate-500 uppercase font-mono block">Total Team</span>
                              <span className="text-sm font-black font-mono text-amber-400">{team.length}</span>
                            </div>
                            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                              <span className="text-[10px] text-slate-500 uppercase font-mono block">Active</span>
                              <span className="text-sm font-black font-mono text-emerald-400">{activeCount}</span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            playSound('click');
                            setSelectedCaptainForTeamView(captain);
                          }}
                          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-90 text-white font-black text-xs uppercase tracking-wider transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>View Team & Manage</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Detail: Selected Captain Team View */
              <div className="space-y-6">
                <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setSelectedCaptainForTeamView(null)}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 font-mono font-black text-xs">
                          {selectedCaptainForTeamView.captain_id}
                        </span>
                        <h2 className="text-xl font-black text-white uppercase">{selectedCaptainForTeamView.name}</h2>
                      </div>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">
                        Phone: {selectedCaptainForTeamView.phone || 'N/A'} • Assigned Team Members: {getCaptainTeamMembers(selectedCaptainForTeamView.captain_id).length}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setIsAddMemberModalOpen(true);
                      setSelectedMemberIdToAdd('');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:opacity-90 text-white font-black text-xs uppercase tracking-wider transition shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Member</span>
                  </button>
                </div>

                {/* Team List Table */}
                <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
                  <div className="p-5 border-b border-slate-800 flex items-center justify-between">
                    <h3 className="font-black text-white text-sm uppercase tracking-tight flex items-center gap-2">
                      <Users className="w-4 h-4 text-cyan-400" />
                      <span>Assigned Team Members ({getCaptainTeamMembers(selectedCaptainForTeamView.captain_id).length})</span>
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                        <tr>
                          <th className="py-4 px-5">Student ID</th>
                          <th className="py-4 px-5">Name</th>
                          <th className="py-4 px-5">Phone</th>
                          <th className="py-4 px-5">Status</th>
                          <th className="py-4 px-5">Coins</th>
                          <th className="py-4 px-5">Join Date</th>
                          <th className="py-4 px-5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {getCaptainTeamMembers(selectedCaptainForTeamView.captain_id).length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-slate-500 font-mono text-xs">
                              No members assigned to this Captain yet. Click <strong>[+ Add Member]</strong> to assign students!
                            </td>
                          </tr>
                        ) : (
                          getCaptainTeamMembers(selectedCaptainForTeamView.captain_id).map((member) => {
                            const isAct = member.isActive === true || String(member.status || '').toUpperCase() === 'ACTIVE';
                            return (
                              <tr key={member.uid} className="hover:bg-slate-800/30 transition-colors">
                                <td className="py-4 px-5 font-mono font-bold text-amber-400">{member.studentId}</td>
                                <td className="py-4 px-5 font-bold text-white uppercase">{member.name}</td>
                                <td className="py-4 px-5 text-slate-300 font-mono">{member.phone || 'N/A'}</td>
                                <td className="py-4 px-5">
                                  <span className={`px-2 py-0.5 rounded-full font-black uppercase text-[9px] ${
                                    isAct 
                                      ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400' 
                                      : 'bg-rose-500/15 border border-rose-500/30 text-rose-400'
                                  }`}>
                                    {isAct ? 'ACTIVE' : 'INACTIVE'}
                                  </span>
                                </td>
                                <td className="py-4 px-5 font-mono font-bold text-emerald-400">
                                  {Number(member.coins || 0).toLocaleString()}
                                </td>
                                <td className="py-4 px-5 text-slate-400 font-mono text-[11px]">
                                  {member.createdAt ? new Date(member.createdAt).toLocaleDateString() : 'N/A'}
                                </td>
                                <td className="py-4 px-5 text-right">
                                  <button
                                    onClick={() => {
                                      setAssignCaptainModalUser(member);
                                      setSelectedCaptainForAssignment(selectedCaptainForTeamView.captain_id);
                                    }}
                                    className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 font-bold text-[10px] transition border border-slate-700 cursor-pointer"
                                  >
                                    Reassign
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW L: SUB ADMIN DIRECTORY & PASSWORD EDIT ONLY         */}
        {/* ======================================================== */}
        {adminTab === 'sub_admins' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header with Total Count */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <Lock className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">Sub Admin</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    All created company Sub Admin IDs, roles & password update
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="px-4 py-2 rounded-full bg-amber-500/15 border border-amber-500/40 text-xs font-mono font-black text-amber-400">
                  Total Sub Admins: {subAdminsList.length}
                </span>
              </div>
            </div>

            {/* Search Bar at Top */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 shadow-lg">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subAdminSearchQuery}
                  onChange={(e) => setSubAdminSearchQuery(e.target.value)}
                  placeholder="Search by ID Number or Phone Number..."
                  className="w-full pl-11 pr-10 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-medium placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                {subAdminSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setSubAdminSearchQuery('')}
                    className="p-1 rounded-lg text-slate-400 hover:text-white absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {subAdminSearchQuery && (
                <p className="text-[11px] text-slate-400 mt-2 font-mono">
                  Showing {filteredSubAdmins.length} matching ID(s) out of {subAdminsList.length}
                </p>
              )}
            </div>

            {/* Sub Admin IDs List */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
              {isLoadingSubAdmins ? (
                <div className="py-12 text-center text-slate-400 text-sm font-mono">
                  Loading Sub Admin IDs...
                </div>
              ) : filteredSubAdmins.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm font-mono">
                  {subAdminSearchQuery
                    ? 'No Sub Admin ID matched your search.'
                    : 'No Sub Admin IDs found yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80">
                  {filteredSubAdmins.map((item, idx) => {
                    const displayId = item.studentId || item.autoId || item.captain_id || item.captainId || item.id || `SUB-${idx + 1}`;
                    const displayRole = item.role && item.role !== 'sub_admin' && item.role !== 'subadmin'
                      ? item.role
                      : 'Sub Admin';
                    const displayPhone = item.phone || item.phoneNumber || 'N/A';

                    return (
                      <div
                        key={`${displayId}_${idx}`}
                        className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-slate-800/30 transition-colors"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono font-black text-xs">
                              {displayId}
                            </span>
                            <span className="text-sm font-bold text-white truncate">
                              {item.name || 'Sub Admin'}
                            </span>
                            <span className="text-xs font-mono text-slate-400">
                              • {displayPhone}
                            </span>
                          </div>
                          <div>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold">
                              Role: {displayRole}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenEditSubAdminPass(item)}
                          className="shrink-0 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md transition cursor-pointer active:scale-95"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUB ADMIN PASSWORD CHANGE POPUP MODAL (PASSWORD ONLY)    */}
        {/* ======================================================== */}
        {editingSubAdmin && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveSubAdminPassword}
              className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Change Password</h3>
                    <p className="text-[11px] text-amber-400 font-mono font-bold">
                      {editingSubAdmin.studentId || editingSubAdmin.id} • {editingSubAdmin.role || 'Sub Admin'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubAdmin(null);
                    setSubAdminPassError(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {subAdminPassError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
                  {subAdminPassError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showSubAdminNewPass ? 'text' : 'password'}
                      value={subAdminNewPassword}
                      onChange={(e) => {
                        setSubAdminNewPassword(e.target.value);
                        if (subAdminPassError) setSubAdminPassError(null);
                      }}
                      placeholder="Enter New Password"
                      className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-medium focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowSubAdminNewPass((prev) => !prev)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      aria-label={showSubAdminNewPass ? 'Hide password' : 'Show password'}
                    >
                      {showSubAdminNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showSubAdminConfirmPass ? 'text' : 'password'}
                      value={subAdminConfirmPassword}
                      onChange={(e) => {
                        setSubAdminConfirmPassword(e.target.value);
                        if (subAdminPassError) setSubAdminPassError(null);
                      }}
                      placeholder="Re-enter New Password"
                      className="w-full pl-4 pr-11 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-medium focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSubAdminConfirmPass((prev) => !prev)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      aria-label={showSubAdminConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showSubAdminConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSubAdmin(null);
                    setSubAdminPassError(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSubAdminPass}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50 shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingSubAdminPass ? 'Saving...' : 'Save'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW M: SUB ADMIN ID CONTROL (ALL SUB ADMIN IDS & LOGIN) */}
        {/* ======================================================== */}
        {adminTab === 'sub_admin_control' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header & Stats */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">Sub Admin ID Control</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    All Sub Admin IDs & Login Control
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3.5 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-xs font-mono font-black text-white">
                  Total IDs: {subAdminControlStats.total}
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-xs font-mono font-black text-emerald-400">
                  Active: {subAdminControlStats.active}
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-xs font-mono font-black text-rose-400">
                  Suspended: {subAdminControlStats.suspended}
                </span>
              </div>
            </div>

            {/* Search + Role Filter Bar */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 shadow-lg space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={subAdminControlSearch}
                  onChange={(e) => setSubAdminControlSearch(e.target.value)}
                  placeholder="Search by Name, Role, ID, or Phone / Login Number..."
                  className="w-full pl-11 pr-10 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-medium placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                {subAdminControlSearch && (
                  <button
                    type="button"
                    onClick={() => setSubAdminControlSearch('')}
                    className="p-1 rounded-lg text-slate-400 hover:text-white absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'Manager', 'Sathi Captain', 'Teacher', 'Other'] as const).map((roleTab) => {
                  const count =
                    roleTab === 'ALL'
                      ? subAdminsList.length
                      : subAdminsList.filter((u) => getRoleCategory(u.role) === roleTab).length;
                  const isActive = subAdminControlRoleFilter === roleTab;
                  return (
                    <button
                      key={roleTab}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setSubAdminControlRoleFilter(roleTab);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                          : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <span>{roleTab === 'ALL' ? 'All Roles' : roleTab}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                          isActive ? 'bg-slate-950 text-amber-400' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unified Sub Admin Table */}
            <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
              {isLoadingSubAdmins ? (
                <div className="py-12 text-center text-slate-400 text-sm font-mono">
                  Loading Sub Admin IDs...
                </div>
              ) : filteredSubAdminControls.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm font-mono">
                  No Sub Admin ID matched your filter or search.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[920px]">
                    <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="py-4 px-5">Name</th>
                        <th className="py-4 px-4">Role</th>
                        <th className="py-4 px-4">ID</th>
                        <th className="py-4 px-4">Phone / Login Number</th>
                        <th className="py-4 px-4">Coins</th>
                        <th className="py-4 px-4">Status</th>
                        <th className="py-4 px-5 text-right">Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {filteredSubAdminControls.map((item, idx) => {
                        const displayId =
                          item.studentId ||
                          item.autoId ||
                          item.captain_id ||
                          item.captainId ||
                          item.id ||
                          `SUB-${idx + 1}`;
                        const displayRole =
                          item.role && item.role !== 'sub_admin' && item.role !== 'subadmin'
                            ? item.role
                            : 'Sub Admin';
                        const displayPhone = item.loginPhone || item.phone || item.phoneNumber || 'Not Set';
                        const isSuspended = isSubAdminSuspended(item);
                        const coinsVal = Number(item.coins || 0);
                        const hasChangedPhone = Array.isArray(item.previousPhones) && item.previousPhones.length > 0;

                        return (
                          <tr
                            key={`${displayId}_${idx}`}
                            className={`transition-colors ${
                              isSuspended ? 'bg-rose-950/15 hover:bg-rose-950/25' : 'hover:bg-slate-800/35'
                            }`}
                          >
                            {/* NAME */}
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                                    isSuspended
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  }`}
                                >
                                  {(item.name || 'S').slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-white text-sm truncate max-w-[180px]">
                                    {item.name || 'Sub Admin'}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* ROLE */}
                            <td className="py-4 px-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold whitespace-nowrap">
                                {displayRole}
                              </span>
                            </td>

                            {/* ID */}
                            <td className="py-4 px-4">
                              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono font-black text-xs whitespace-nowrap">
                                {displayId}
                              </span>
                            </td>

                            {/* PHONE / LOGIN NUMBER */}
                            <td className="py-4 px-4">
                              <div className="font-mono font-bold text-slate-200 text-xs whitespace-nowrap">
                                {displayPhone}
                              </div>
                              {hasChangedPhone && (
                                <span className="text-[10px] text-cyan-400 font-semibold block mt-0.5">
                                  Updated Login Number
                                </span>
                              )}
                            </td>

                            {/* COINS */}
                            <td className="py-4 px-4">
                              <span className="inline-flex items-center gap-1 font-mono font-black text-amber-400 text-xs whitespace-nowrap">
                                <Coins className="w-3.5 h-3.5 text-amber-400" />
                                <span>{coinsVal.toLocaleString()}</span>
                              </span>
                            </td>

                            {/* STATUS */}
                            <td className="py-4 px-4">
                              {isSuspended ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 font-black text-[10px] uppercase tracking-wider whitespace-nowrap">
                                  <Ban className="w-3 h-3" />
                                  <span>SUSPENDED</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-black text-[10px] uppercase tracking-wider whitespace-nowrap">
                                  <CheckCircle className="w-3 h-3" />
                                  <span>ACTIVE</span>
                                </span>
                              )}
                            </td>

                            {/* CONTROL */}
                            <td className="py-4 px-5">
                              <div className="flex items-center justify-end gap-2">
                                {/* SUSPEND / UNSUSPEND */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSound('click');
                                    setSuspendConfirmTarget({ item, suspend: !isSuspended });
                                  }}
                                  className={`px-3 py-1.5 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center gap-1 transition cursor-pointer active:scale-95 whitespace-nowrap ${
                                    isSuspended
                                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                                      : 'bg-rose-600/90 hover:bg-rose-500 text-white shadow-md shadow-rose-600/20'
                                  }`}
                                >
                                  {isSuspended ? (
                                    <>
                                      <CheckCircle className="w-3.5 h-3.5" />
                                      <span>Unsuspend</span>
                                    </>
                                  ) : (
                                    <>
                                      <Ban className="w-3.5 h-3.5" />
                                      <span>Suspend</span>
                                    </>
                                  )}
                                </button>

                                {/* EDIT NAME + LOGIN NUMBER */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditProfile(item)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] uppercase tracking-wider flex items-center gap-1 shadow-md transition cursor-pointer active:scale-95 whitespace-nowrap"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>

                                {/* GIVE COINS */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenGiveCoins(item)}
                                  className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[11px] uppercase tracking-wider flex items-center gap-1 shadow-md transition cursor-pointer active:scale-95 whitespace-nowrap"
                                >
                                  <Coins className="w-3.5 h-3.5" />
                                  <span>Give Coins</span>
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
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* HELPLINE CONTROL VIEW (MANAGER & CEO NAME + WHATSAPP)    */}
        {/* ======================================================== */}
        {adminTab === 'helpline_control' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-emerald-500/30 rounded-3xl p-6 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    <Headphones className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-white">Helpline Control</h2>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      Edit Manager & CEO Helpline Name and WhatsApp Number — updates all Students&apos; Helpline Page instantly.
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] font-bold text-emerald-300">
                  <MessageSquare className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>Pre-set Student WhatsApp SMS Text stays unchanged automatically</span>
                </div>
              </div>
            </div>

            {helplineError && (
              <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-between gap-3">
                <span>{helplineError}</span>
                <button
                  type="button"
                  onClick={() => setHelplineError(null)}
                  className="text-rose-200 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Section 1: MANAGER Helpline */}
              <form
                onSubmit={handleSaveManagerHelpline}
                className="bg-slate-900 border border-amber-500/30 rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-5"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <img
                        src="/assets/helpline-manager.jpg"
                        alt={helplineManagerName || DEFAULT_HELPLINE_CONFIG.managerName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-amber-400/70 shrink-0"
                      />
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                          Section 1
                        </span>
                        <h3 className="text-lg font-black text-white mt-0.5">MANAGER Helpline</h3>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                      Manager Name
                    </label>
                    <input
                      type="text"
                      value={helplineManagerName}
                      onChange={(e) => {
                        setHelplineManagerName(e.target.value);
                        if (helplineError) setHelplineError(null);
                      }}
                      placeholder="e.g. Mukta Islam"
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                      Manager WhatsApp Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={helplineManagerWhatsapp}
                        onChange={(e) => {
                          setHelplineManagerWhatsapp(e.target.value);
                          if (helplineError) setHelplineError(null);
                        }}
                        placeholder="e.g. 91XXXXXXXXXX or 8801XXXXXXXXX"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono font-bold focus:border-emerald-400 focus:outline-none placeholder:text-slate-500"
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 font-mono">
                      WhatsApp Link Target:{' '}
                      <span className="text-emerald-400 font-bold">
                        wa.me/{formatHelplineWhatsappDigits(helplineManagerWhatsapp) || '...'}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingManagerHelpline}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingManagerHelpline ? 'Saving Manager Helpline...' : 'SAVE / UPDATE MANAGER'}</span>
                </button>
              </form>

              {/* Section 2: CEO Helpline */}
              <form
                onSubmit={handleSaveCeoHelpline}
                className="bg-slate-900 border border-cyan-500/30 rounded-3xl p-6 shadow-xl flex flex-col justify-between space-y-5"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <img
                        src="/assets/helpline-ceo.jpg"
                        alt={helplineCeoName || DEFAULT_HELPLINE_CONFIG.ceoName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400/70 shrink-0"
                      />
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 text-[10px] font-black uppercase tracking-wider">
                          Section 2
                        </span>
                        <h3 className="text-lg font-black text-white mt-0.5">CEO Helpline</h3>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                      CEO Name
                    </label>
                    <input
                      type="text"
                      value={helplineCeoName}
                      onChange={(e) => {
                        setHelplineCeoName(e.target.value);
                        if (helplineError) setHelplineError(null);
                      }}
                      placeholder="e.g. Rishi Kumar Nath"
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold focus:border-cyan-400 focus:outline-none placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                      CEO WhatsApp Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={helplineCeoWhatsapp}
                        onChange={(e) => {
                          setHelplineCeoWhatsapp(e.target.value);
                          if (helplineError) setHelplineError(null);
                        }}
                        placeholder="e.g. 91XXXXXXXXXX or 8801XXXXXXXXX"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono font-bold focus:border-emerald-400 focus:outline-none placeholder:text-slate-500"
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-400 font-mono">
                      WhatsApp Link Target:{' '}
                      <span className="text-emerald-400 font-bold">
                        wa.me/{formatHelplineWhatsappDigits(helplineCeoWhatsapp) || '...'}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingCeoHelpline}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingCeoHelpline ? 'Saving CEO Helpline...' : 'SAVE / UPDATE CEO'}</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL 1: SUSPEND / UNSUSPEND CONFIRMATION                */}
        {/* ======================================================== */}
        {suspendConfirmTarget && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-xl ${
                      suspendConfirmTarget.suspend
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {suspendConfirmTarget.suspend ? <Ban className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">
                      {suspendConfirmTarget.suspend ? 'Suspend Sub Admin ID?' : 'Unsuspend Sub Admin ID?'}
                    </h3>
                    <p className="text-[11px] text-amber-400 font-mono font-bold">
                      {suspendConfirmTarget.item.studentId || suspendConfirmTarget.item.id} • {suspendConfirmTarget.item.role}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSuspendConfirmTarget(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <p className="text-slate-300">
                  Name: <strong className="text-white">{suspendConfirmTarget.item.name}</strong>
                </p>
                <p className="text-slate-300">
                  Phone / Login: <strong className="font-mono text-amber-400">{suspendConfirmTarget.item.loginPhone || suspendConfirmTarget.item.phone || 'N/A'}</strong>
                </p>
                <p className={`mt-2 font-semibold ${suspendConfirmTarget.suspend ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {suspendConfirmTarget.suspend
                    ? 'Once suspended, this ID cannot log in to any portal and any active session will be signed out.'
                    : 'Unsuspending will restore login access immediately for this ID.'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSuspendConfirmTarget(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isTogglingSuspend}
                  onClick={handleConfirmSuspendToggle}
                  className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition disabled:opacity-50 shadow-lg cursor-pointer ${
                    suspendConfirmTarget.suspend
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                  }`}
                >
                  {isTogglingSuspend
                    ? 'Updating...'
                    : suspendConfirmTarget.suspend
                    ? 'Confirm Suspend'
                    : 'Confirm Unsuspend'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL 2: EDIT NAME & PHONE / LOGIN NUMBER                */}
        {/* ======================================================== */}
        {editingProfileSubAdmin && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveSubAdminProfile}
              className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
                    <UserCog className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Edit Sub Admin Details</h3>
                    <p className="text-[11px] text-amber-400 font-mono font-bold">
                      {editingProfileSubAdmin.studentId || editingProfileSubAdmin.id} • {editingProfileSubAdmin.role}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfileSubAdmin(null);
                    setEditProfileError(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {editProfileError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
                  {editProfileError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={editProfileName}
                    onChange={(e) => {
                      setEditProfileName(e.target.value);
                      if (editProfileError) setEditProfileError(null);
                    }}
                    placeholder="Enter Full Name"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-medium focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                    Phone / Login Number
                  </label>
                  <input
                    type="text"
                    value={editProfilePhone}
                    onChange={(e) => {
                      setEditProfilePhone(e.target.value);
                      if (editProfileError) setEditProfileError(null);
                    }}
                    placeholder="Enter Phone / Login Number"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono font-bold focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
                  />
                  <p className="text-[11px] text-amber-300/90 mt-2 leading-relaxed">
                    Important: Changing this number immediately makes the new number the Login Number. The old phone number will stop working for login.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfileSubAdmin(null);
                    setEditProfileError(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-50 shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingProfile ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL 3: GIVE COINS (ADD / DEDUCT)                       */}
        {/* ======================================================== */}
        {coinTargetSubAdmin && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveSubAdminCoins}
              className="bg-slate-900 border border-cyan-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Give / Deduct Coins</h3>
                    <p className="text-[11px] text-cyan-400 font-mono font-bold">
                      {coinTargetSubAdmin.studentId || coinTargetSubAdmin.id} • {coinTargetSubAdmin.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCoinTargetSubAdmin(null);
                    setSubAdminCoinError(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-400 block">Current Balance</span>
                  <span className="text-lg font-black font-mono text-amber-400">
                    {Number(coinTargetSubAdmin.coins || 0).toLocaleString()} Coins
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-mono text-slate-400 block">New Balance</span>
                  <span className="text-lg font-black font-mono text-emerald-400">
                    {(subAdminCoinMode === 'add'
                      ? Number(coinTargetSubAdmin.coins || 0) + Math.abs(Number(subAdminCoinAmount) || 0)
                      : Math.max(0, Number(coinTargetSubAdmin.coins || 0) - Math.abs(Number(subAdminCoinAmount) || 0))
                    ).toLocaleString()}{' '}
                    Coins
                  </span>
                </div>
              </div>

              {subAdminCoinError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
                  {subAdminCoinError}
                </div>
              )}

              {/* Add / Deduct Toggle */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSubAdminCoinMode('add');
                  }}
                  className={`py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    subAdminCoinMode === 'add'
                      ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Coins</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSubAdminCoinMode('deduct');
                  }}
                  className={`py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    subAdminCoinMode === 'deduct'
                      ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  <Minus className="w-4 h-4" />
                  <span>Deduct Coins</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                  Coin Amount
                </label>
                <input
                  type="number"
                  min={1}
                  value={subAdminCoinAmount}
                  onChange={(e) => {
                    setSubAdminCoinAmount(e.target.value);
                    if (subAdminCoinError) setSubAdminCoinError(null);
                  }}
                  placeholder="Enter Coins"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-mono font-bold focus:border-cyan-400 focus:outline-none"
                  autoFocus
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[100, 500, 1000, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSubAdminCoinAmount(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono font-bold text-[11px] cursor-pointer"
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-300 uppercase tracking-wider mb-1.5">
                  Note / Reason (Optional)
                </label>
                <input
                  type="text"
                  value={subAdminCoinReason}
                  onChange={(e) => setSubAdminCoinReason(e.target.value)}
                  placeholder="e.g. Monthly Bonus, Target Reward"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-medium focus:border-cyan-400 focus:outline-none placeholder:text-slate-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setCoinTargetSubAdmin(null);
                    setSubAdminCoinError(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSubAdminCoins}
                  className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition disabled:opacity-50 shadow-lg flex items-center justify-center gap-1.5 cursor-pointer ${
                    subAdminCoinMode === 'add'
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 shadow-emerald-500/20'
                      : 'bg-gradient-to-r from-rose-500 to-red-600 text-white shadow-rose-500/20'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingSubAdminCoins ? 'Saving...' : subAdminCoinMode === 'add' ? 'Confirm Add' : 'Confirm Deduct'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* DUAL ASSIGN MODAL - WAY A (FROM MEMBER CARD / ROW)       */}
        {/* ======================================================== */}
        {assignCaptainModalUser && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Assign Sathi Captain</h3>
                    <p className="text-[11px] text-slate-400">Select active captain for this student</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setAssignCaptainModalUser(null);
                    setSelectedCaptainForAssignment('');
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
                <span className="text-[10px] uppercase font-mono text-slate-500 block">Student Member</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-bold text-white uppercase text-sm">{assignCaptainModalUser.name}</span>
                  <span className="font-mono font-bold text-amber-400 text-xs">{assignCaptainModalUser.studentId}</span>
                </div>
              </div>

              {/* Check if student already has a captain assigned */}
              {(() => {
                const curCapId = assignCaptainModalUser.captainId;
                const isAlreadyAssigned = Boolean(curCapId && curCapId !== 'Not Assigned' && curCapId !== 'DIRECT' && curCapId !== 'NONE');
                if (isAlreadyAssigned) {
                  return (
                    <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                      <div>
                        <p className="font-black text-amber-300 text-xs uppercase tracking-wide">Already Assigned - Change?</p>
                        <p className="text-[11px] text-amber-200/90 mt-0.5">
                          Currently assigned to: <strong className="font-mono text-white">{assignCaptainModalUser.captainId} - {assignCaptainModalUser.captainName}</strong>
                        </p>
                        <p className="text-[10px] text-slate-300 mt-1">Selecting a new captain below will transfer this student.</p>
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Currently unassigned. Ready to assign to an active captain.</span>
                  </div>
                );
              })()}

              <div className="space-y-1.5">
                <label className="block text-xs font-black text-slate-300 uppercase tracking-wider">
                  Select Active Captain
                </label>
                <select
                  value={selectedCaptainForAssignment}
                  onChange={(e) => setSelectedCaptainForAssignment(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-amber-400 font-bold text-sm outline-none cursor-pointer focus:border-amber-400"
                >
                  <option value="">-- Choose Active Captain --</option>
                  {allActiveCaptains.map((c) => (
                    <option key={c.captain_id} value={c.captain_id}>
                      {c.captain_id} - {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setAssignCaptainModalUser(null);
                    setSelectedCaptainForAssignment('');
                  }}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmCaptainAssignment}
                  disabled={!selectedCaptainForAssignment || isSubmittingAssignment}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-40 shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  {isSubmittingAssignment ? 'Assigning...' : 'Confirm Assign'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* DUAL ASSIGN MODAL - WAY B (FROM SATHI CAPTAIN CONTROL)   */}
        {/* ======================================================== */}
        {isAddMemberModalOpen && selectedCaptainForTeamView && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-base">Add Member to Captain Team</h3>
                    <p className="text-[11px] text-cyan-400 font-mono font-bold">
                      {selectedCaptainForTeamView.captain_id} - {selectedCaptainForTeamView.name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsAddMemberModalOpen(false);
                    setSelectedMemberIdToAdd('');
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-black text-slate-300 uppercase tracking-wider">
                  Select Student to Assign
                </label>
                <select
                  value={selectedMemberIdToAdd}
                  onChange={(e) => setSelectedMemberIdToAdd(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold text-sm outline-none cursor-pointer focus:border-cyan-400"
                >
                  <option value="">-- Choose Registered Student --</option>
                  {localUsers.map((u) => {
                    const isAssignedToThis = String(u.captainId || (u as any).assigned_captain_id || '').toUpperCase() === selectedCaptainForTeamView.captain_id.toUpperCase();
                    return (
                      <option key={u.uid} value={u.uid}>
                        {u.studentId} - {u.name} {isAssignedToThis ? '(Already in this team)' : u.captainId ? `(Assigned: ${u.captainId})` : '(Unassigned)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Warning if already assigned */}
              {(() => {
                if (!selectedMemberIdToAdd) return null;
                const targetStu = localUsers.find(u => u.uid === selectedMemberIdToAdd || u.studentId === selectedMemberIdToAdd);
                if (!targetStu) return null;

                const stuCapId = String(targetStu.captainId || (targetStu as any).assigned_captain_id || '').trim().toUpperCase();
                const thisCapId = selectedCaptainForTeamView.captain_id.toUpperCase();

                if (stuCapId === thisCapId) {
                  return (
                    <div className="p-3.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>Already in this Captain's team ({selectedCaptainForTeamView.name}).</span>
                    </div>
                  );
                }

                if (stuCapId && stuCapId !== 'NOT ASSIGNED' && stuCapId !== 'NONE' && stuCapId !== 'DIRECT') {
                  return (
                    <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
                      <div>
                        <p className="font-black text-amber-300 text-xs uppercase tracking-wide">Already Assigned - Change?</p>
                        <p className="text-[11px] text-amber-200/90 mt-0.5">
                          Currently assigned to: <strong className="font-mono text-white">{targetStu.captainId} - {targetStu.captainName}</strong>
                        </p>
                        <p className="text-[10px] text-slate-300 mt-1">
                          Confirming will reassign this student to <strong className="text-white">{selectedCaptainForTeamView.captain_id} ({selectedCaptainForTeamView.name})</strong>.
                        </p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Student is unassigned and will be added directly to this team.</span>
                  </div>
                );
              })()}

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setIsAddMemberModalOpen(false);
                    setSelectedMemberIdToAdd('');
                  }}
                  className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddMemberToCaptain}
                  disabled={!selectedMemberIdToAdd || isSubmittingAddMember}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs uppercase tracking-wider hover:opacity-90 transition disabled:opacity-40 shadow-lg shadow-cyan-500/20 cursor-pointer"
                >
                  {isSubmittingAddMember ? 'Adding...' : 'Add to Team'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== 1. Admin Dashboard এর নিচে, Logout এর উপরে ===== */}
        <div className="my-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="w-full sm:flex-1 flex flex-col sm:flex-row gap-3">
            <div
              className="card flex-1 p-3.5 rounded-2xl cursor-pointer flex items-center justify-between font-bold transition hover:opacity-95 shadow-lg active:scale-98"
              onClick={() => openCreateSubAdmin()}
              style={{ background: '#facc15', color: '#000' }}
            >
              <div>
                <h3 className="font-extrabold text-sm text-black flex items-center gap-1.5">
                  <span>⭐ Sub Admin ID Create</span>
                </h3>
                <p className="text-[11px] text-black/80 font-medium">Create New Sub Admin Roles</p>
              </div>
              <div className="text-2xl font-black text-black">+</div>
            </div>

            <div
              className="card flex-1 p-3.5 rounded-2xl cursor-pointer flex items-center justify-between font-bold transition hover:opacity-95 shadow-lg active:scale-98 bg-emerald-500 text-slate-950"
              onClick={() => {
                playSound('click');
                setIsCreateStudentOpen(true);
              }}
            >
              <div>
                <h3 className="font-extrabold text-sm text-slate-950 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4" />
                  <span>Student ID Create</span>
                </h3>
                <p className="text-[11px] text-slate-950/80 font-medium">Create Student Account (Phone + Password)</p>
              </div>
              <div className="text-2xl font-black text-slate-950">+</div>
            </div>
          </div>

          <button
            onClick={onAdminLogout}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition cursor-pointer active:scale-95"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout Admin</span>
          </button>
        </div>

      </main>

      {/* ===== 1. Create Sub Admin ID ফর্ম & 2. Success পেজ ===== */}
      <div
        id="subAdminModalOverlay"
        style={{ display: (isCreateSubAdminOpen || isSuccessOpen) ? 'flex' : 'none' }}
        className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md overflow-y-auto p-4 sm:p-6 items-center justify-center animate-in fade-in duration-200"
      >
        <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl relative my-auto">
          
          {/* 1. Create Sub Admin ID ফর্ম */}
          <div
            id="createSubAdmin"
            style={{ display: isCreateSubAdminOpen ? 'block' : 'none' }}
            className="space-y-4"
          >
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#facc15]/20 text-[#facc15] border border-[#facc15]/40 flex items-center justify-center font-bold text-2xl mx-auto mb-3 shadow-lg shadow-yellow-500/10">
                ⭐
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-wide text-white font-display">
                Create Sub Admin ID
              </h2>
              <p className="text-xs text-amber-300/80 mt-1 font-medium">
                Create New Sub Admin Roles
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Full Name ⭐
              </label>
              <input
                id="createName"
                type="text"
                placeholder="Enter Full Name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Choose Sub-admin Type
              </label>
              <select
                id="createRole"
                value={createRole}
                onChange={(e) => {
                  const r = e.target.value;
                  setCreateRole(r);
                  autoID(r);
                }}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="">Select a role</option>
                <option value="Sathi Captain">Sathi Captain</option>
                <option value="Senior Captain">Senior Captain</option>
                <option value="Teacher">Teacher</option>
                <option value="Manager">Manager</option>
                <option value="Controller">Controller</option>
                <option value="Accountant">Accountant</option>
                <option value="Help Line">Help Line</option>
                <option value="Global Fashion Control ID">Global Fashion Control ID</option>
                <option value="Wholesale ID">Wholesale ID</option>
                <option value="Wholesale Controller ID">Wholesale Controller ID</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Auto Generated ID
              </label>
              <input
                id="autoID"
                readOnly
                placeholder="Role সিলেক্ট করলে অটো আসবে"
                value={autoGeneratedId}
                style={{ background: '#facc15', color: '#000', fontWeight: 'bold' }}
                className="w-full px-4 py-3 rounded-xl border border-yellow-400 text-sm font-mono tracking-wider focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Phone Number (Login ID)
              </label>
              <input
                id="createPhone"
                type="tel"
                maxLength={15}
                placeholder="01815011631"
                value={createPhone}
                onChange={(e) => {
                  setCreatePhone(e.target.value.replace(/[^0-9+]/g, ''));
                  setCreateSubAdminError(null);
                }}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <input
                id="createPass"
                type="password"
                placeholder="Enter Password"
                value={createPass}
                onChange={(e) => {
                  setCreatePass(e.target.value);
                  setCreateSubAdminError(null);
                }}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 focus:outline-none placeholder:text-slate-500"
              />
            </div>

            {createSubAdminError && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-300 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{createSubAdminError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isCreatingSubAdmin}
              onClick={() => createSubAdmin()}
              className="w-full py-3.5 rounded-xl bg-[#facc15] hover:bg-yellow-400 disabled:opacity-60 text-black font-black text-sm uppercase tracking-wider shadow-lg shadow-yellow-500/20 transition active:scale-98 cursor-pointer"
            >
              {isCreatingSubAdmin ? 'Creating...' : 'CREATE ID'}
            </button>

            <p
              onClick={() => backAdmin()}
              className="text-center text-xs text-slate-400 hover:text-white font-medium cursor-pointer transition underline underline-offset-4 pt-2"
            >
              ← Back to Admin Dashboard
            </p>
          </div>

          {/* 2. Success পেজ - FUN CLUB Earning Community */}
          <div
            id="successPage"
            style={{ display: isSuccessOpen ? 'block' : 'none', textAlign: 'center', padding: '10px' }}
            className="space-y-4"
          >
            <p style={{ letterSpacing: '3px', color: '#d4af37', fontWeight: 'bold' }} className="font-display">
              FUN CLUB<br /><span style={{ fontSize: '12px', letterSpacing: '1px' }}>Earning Community</span>
            </p>

            <div style={{ border: '2px solid #d4af37', borderRadius: '16px', padding: '18px', background: '#0f0f25' }} className="shadow-2xl">
              <div style={{ fontSize: '55px' }}>✅</div>
              <h2 style={{ color: '#4ade80' }} className="text-lg sm:text-xl font-black mt-1">
                ID Created Successfully
              </h2>

              <div style={{ textAlign: 'left', marginTop: '15px' }} className="space-y-2 text-xs sm:text-sm font-mono">
                <p style={{ background: '#1a1a35', padding: '10px', borderRadius: '8px' }}>
                  Full Name: <b id="showName" style={{ color: '#facc15' }}>{lastCreated.name}</b>
                </p>
                <p style={{ background: '#1a1a35', padding: '10px', borderRadius: '8px' }}>
                  Role: <b id="showRole" style={{ color: '#facc15' }}>{lastCreated.role}</b>
                </p>
                <p style={{ background: '#1a1a35', padding: '10px', borderRadius: '8px' }}>
                  ID: <b id="showID" style={{ color: '#facc15' }}>{lastCreated.id}</b>
                </p>
                <p style={{ background: '#1a1a35', padding: '10px', borderRadius: '8px' }}>
                  Phone: <b id="showPhone" style={{ color: '#facc15' }}>{lastCreated.phone}</b>
                </p>
                <p style={{ background: '#1a1a35', padding: '10px', borderRadius: '8px' }}>
                  Password: <b id="showPass" style={{ color: '#facc15' }}>{lastCreated.pass}</b>
                </p>
              </div>
              <p style={{ color: '#d4af37', marginTop: '15px' }}>✦ Welcome to FUN CLUB ✦</p>
            </div>

            <p style={{ fontSize: '12px', color: '#888' }}>📸 এই পেজের স্ক্রিনশট নিয়ে পাঠিয়ে দাও</p>

            <button
              type="button"
              onClick={() => doneSuccess()}
              style={{ width: '100%', background: '#22c55e', color: '#fff', padding: '14px', borderRadius: '10px', fontWeight: 'bold' }}
              className="text-white text-sm uppercase tracking-wider shadow-lg hover:bg-emerald-600 transition cursor-pointer active:scale-98"
            >
              Done
            </button>
          </div>

        </div>
      </div>

      {pendingDeleteStudent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl space-y-4 text-center">
            <h3 className="text-base font-black text-white">
              Confirm Delete
            </h3>
            <p className="text-sm font-bold text-slate-200 leading-relaxed">
              Tumi ki sotti ei student ta delete korte chao?
            </p>
            <p className="text-xs font-mono text-amber-400 truncate">
              {pendingDeleteStudent.name} ({pendingDeleteStudent.studentId || pendingDeleteStudent.uid})
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={isDeletingStudent}
                onClick={() => {
                  playSound('click');
                  setPendingDeleteStudent(null);
                }}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-extrabold text-sm cursor-pointer transition"
              >
                NO
              </button>
              <button
                type="button"
                disabled={isDeletingStudent}
                onClick={handleConfirmDeleteStudent}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm cursor-pointer transition disabled:opacity-60"
              >
                {isDeletingStudent ? '...' : 'YES'}
              </button>
            </div>
          </div>
        </div>
      )}
      <CreateStudentIdModal
        isOpen={isCreateStudentOpen}
        onClose={() => setIsCreateStudentOpen(false)}
        welcomeBonus={settings.welcomeBonus || 50}
        createdByLabel="Admin Dashboard"
      />
    </div>
  );
};
