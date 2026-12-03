import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { 
  Sparkles, 
  Coins, 
  Gamepad2, 
  LayoutGrid,
  GraduationCap,
  BookOpen,
  Clock,
  ShieldAlert,
  LogOut,
  MessageSquare,
  ChevronRight,
  Users,
  Headphones
} from 'lucide-react';
import confetti from 'canvas-confetti';

import { ALL_GAMES } from './data/games';
import { ALL_COURSES, CourseDefinition } from './data/courses';
import { useEventLabel } from './hooks/useEventLabel';
import { GameDefinition, NavTab, Quest, TransactionRecord, CANONICAL_APP_URL } from './types';
import { doc, onSnapshot } from 'firebase/firestore';
import { 
  ArcadeUser, 
  AppSettings, 
  DEFAULT_SETTINGS, 
  DEFAULT_VISIBLE_GAMES,
  db,
  isSubAdminSuspended,
  isStudentSuspended,
  normalizeSingleFullPhone,
  subscribeToUsers, 
  subscribeToSettings, 
  syncUserToFirestore, 
  seedInitialDataIfEmpty,
  seedInitialCoursesIfEmpty,
  subscribeToUserTransactions,
  addTransaction,
  addCredit,
  adminSignOut,
  updateStudentBonusProgress,
  subscribeToCourses,
  saveCourseToFirestore,
  deleteCourseFromFirestore,
  BannerConfig,
  subscribeToBanner,
  subscribeToHomeBanner,
  subscribeToCommunityConfig,
  SathiCaptain,
  subscribeToSathiCaptain,
  verifySubAdminCredentials,
  createSubAdminAccountStrict,
  syncSubAdminsBidirectional
} from './lib/firebase';
import { playSound, isSoundEnabled, toggleSound } from './lib/sound';
import {
  syncBairerProductsFromFirestore,
  syncOuterStoreOrdersFromFirestore,
} from './lib/outerStoreSync';
import { syncBhitorerProductsFromFirestore } from './lib/innerStoreSync';
import {
  BACK_PRIORITY,
  clearPhoneBackExitHint,
  initPhoneBackSystem,
  usePhoneBackLayer,
} from './lib/phoneBack';
import { consumeLoginToken, LOGIN_ERROR_440 } from './lib/loginRateLimiter';

import { TopBar } from './components/TopBar';
import { GameCard } from './components/GameCard';
import { CourseCard } from './components/CourseCard';
import { CourseModal } from './components/CourseModal';
import { MiniGameModal } from './components/MiniGameModal';
import { BottomNav } from './components/BottomNav';
import { ExploreTab } from './components/ExploreTab';
import { RaffleTab } from './components/RaffleTab';
import { QuestTab } from './components/QuestTab';
import { AdminDashboard } from './components/AdminDashboard';
import {
  AuthModal,
  clearStoredReferralCode,
  extractReferralFromUrl,
  getActiveReferralCode,
} from './components/AuthModal';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { ProfileModal } from './components/ProfileModal';
import CoinPassbookLedger from './components/CoinPassbookLedger';
import StudentWithdrawalClean from './components/StudentWithdrawalClean';
import { StudentBonusModal } from './components/StudentBonusModal';
import { ReferralDashboardPage } from './components/ReferralModal';
import { LeadWorkView } from './components/LeadWorkView';
import { ProductStoreHome } from './components/ProductStoreHome';
import { GlobalFashionStudentStore } from './components/GlobalFashionStudentStore';
import { FunClubCommunityLanding } from './components/FunClubCommunityLanding';
import { SathiCaptainDashboard } from './components/SathiCaptainDashboard';
import { StudentTrainingClass } from './components/StudentTrainingClass';
import { GlobalFashionControlAuth } from './components/GlobalFashionControlAuth';
import { ControlIdAdminPanel } from './components/ControlIdAdminPanel';
import { BairerStoreControlDashboard } from './components/BairerStoreControlDashboard';
import { BhitorerStoreControlDashboard } from './components/BhitorerStoreControlDashboard';
import { ManagementTeamPage } from './components/ManagementTeamPage';
import { HelplinePage } from './components/HelplinePage';
import { WatchAndWinPage } from './components/WatchAndWinPage';
import { SahiAlQuranPage } from './components/SahiAlQuranPage';
import { NamazAndDuaPage } from './components/NamazAndDuaPage';
import { EnglishSpokenPage } from './components/EnglishSpokenPage';
import { PhotoEditingPage } from './components/PhotoEditingPage';
import { AiVideoEditingPage } from './components/AiVideoEditingPage';
import { AiGraphicsDesignPage } from './components/AiGraphicsDesignPage';
import { DigitalMarketingPage } from './components/DigitalMarketingPage';
import { AllEventsComboPage, ComboCourseTargetId } from './components/AllEventsComboPage';
import { ReferenceEarningPage } from './components/ReferenceEarningPage';
import { WholesalerPartnerPage } from './components/WholesalerPartnerPage';
import { SocialGrowthEarningPage } from './components/SocialGrowthEarningPage';
import { TeacherDashboard } from './components/TeacherDashboard';
import { ManagerDashboard } from './components/ManagerDashboard';
import { CommunityLandingConfig, DEFAULT_COMMUNITY_CONFIG } from './types';


const STORAGE_KEYS = {
  USER_LOGGED_IN: 'fun_club_student_logged_in',
  COINS: 'fun_club_user_coins',
  USER_ID: 'fun_club_user_id',
  STUDENT_ID: 'fun_club_student_id',
  USER_NAME: 'fun_club_user_name',
  USER_PHONE: 'fun_club_user_phone',
  USER_COUNTRY_CODE: 'fun_club_user_country_code',
  USER_EMAIL: 'fun_club_user_email',
  GAMES_PLAYED: 'fun_club_games_played',
  LAST_CLAIMED: 'fun_club_last_bonus_claimed',
  QUESTS: 'fun_club_quests',
  BONUS_ATTEMPTS: 'fun_club_bonus_attempts',
  BONUS_COOLDOWN_UNTIL: 'fun_club_bonus_cooldown_until',
};

const DEFAULT_QUESTS: Quest[] = [
  { id: 'q1', title: 'Arcade Debut', desc: 'Play 3 mini-games today', reward: 300, progress: 0, maxProgress: 3, claimed: false },
  { id: 'q2', title: 'High Roller Strike', desc: 'Accumulate 1,000 points in winnings', reward: 500, progress: 0, maxProgress: 1000, claimed: false },
  { id: 'q3', title: 'Lucky Reel Spin', desc: 'Spin any machine 5 times', reward: 400, progress: 0, maxProgress: 5, claimed: false },
];

export default function App() {
  const eventLabel = useEventLabel();
  // Navigation & Screen View
  type AppScreenType = 'home' | 'work' | 'fashion' | 'community' | 'training' | 'gfh_store' | 'management_team' | 'helpline' | 'referral' | 'watch_and_win' | 'sahi_al_quran' | 'namaz_and_dua' | 'spoken_english' | 'photo_editing' | 'video_editing' | 'graphics_design' | 'digital_marketing' | 'all_courses_combo' | 'reference_earning' | 'wholesaler_partner' | 'social_growth_earning' | 'passbook' | 'withdraw';
  const [screenStack, setScreenStack] = useState<Array<{ screen: AppScreenType; returnToHamburger?: boolean }>>([]);
  const screenStackRef = useRef<Array<{ screen: AppScreenType; returnToHamburger?: boolean }>>([]);
  screenStackRef.current = screenStack;
  const currentScreen: AppScreenType =
    screenStack.length > 0 ? screenStack[screenStack.length - 1].screen : 'home';
  const [isPublicStoreOpen, setIsPublicStoreOpen] = useState<boolean>(false);
  const [isControlAuthOpen, setIsControlAuthOpen] = useState<boolean>(false);
  const [isControlLoggedIn, setIsControlLoggedIn] = useState<boolean>(() => {
    try {
      const role = String(localStorage.getItem('userRole') || '').trim().toLowerCase();
      const rawUser = localStorage.getItem('subadmin_user');
      return (role === 'teacher' || role === 'manager') && Boolean(rawUser && rawUser !== 'null');
    } catch {
      return false;
    }
  });
  const [isBairerControlOpen, setIsBairerControlOpen] = useState<boolean>(false);
  const [isBhitorerControlOpen, setIsBhitorerControlOpen] = useState<boolean>(false);
  const [isControlStoreReturn, setIsControlStoreReturn] = useState<boolean>(false);
  const [controlUser, setControlUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('subadmin_user') || 'null');
    } catch {
      return null;
    }
  });
  const [currentTab, setCurrentTab] = useState<NavTab>('home');
  const [courseFilter, setCourseFilter] = useState<'all' | 'islamic' | 'freelancing' | 'language' | 'earning' | 'fashion'>('all');
  const categoryBarRef = useRef<HTMLDivElement | null>(null);
  const homeScrollYRef = useRef<number>(0);
  const shouldRestoreHomeScrollRef = useRef<boolean>(false);
  const isHomeVisibleRef = useRef<boolean>(true);
  const returnToHamburgerRef = useRef<boolean>(false);
  const [exitHintMessage, setExitHintMessage] = useState<string | null>(null);
  const [coursesList, setCoursesList] = useState<CourseDefinition[]>(ALL_COURSES);
  const [selectedCourse, setSelectedCourse] = useState<CourseDefinition | null>(null);

  const openPublicStore = () => {
    clearPhoneBackExitHint();
    setIsPublicStoreOpen(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closePublicStore = () => {
    setIsPublicStoreOpen(false);
    if (isControlStoreReturn) {
      setIsControlStoreReturn(false);
      setIsControlLoggedIn(true);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateBackOneScreen = () => {
    clearPhoneBackExitHint();
    const prev = screenStackRef.current;
    if (prev.length === 0) return;
    const popped = prev[prev.length - 1];
    const next = prev.slice(0, -1);
    screenStackRef.current = next;
    setScreenStack(next);

    if (next.length === 0) {
      shouldRestoreHomeScrollRef.current = true;
      if (popped.returnToHamburger || returnToHamburgerRef.current) {
        returnToHamburgerRef.current = false;
        setIsHamburgerOpen(true);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const navigateToScreen = (
    nextScreen: AppScreenType,
    options?: { resetHomeScroll?: boolean; returnToHamburger?: boolean }
  ) => {
    clearPhoneBackExitHint();
    if (nextScreen === 'home') {
      if (options?.resetHomeScroll) {
        returnToHamburgerRef.current = false;
        setIsHamburgerOpen(false);
        homeScrollYRef.current = 0;
        shouldRestoreHomeScrollRef.current = false;
        screenStackRef.current = [];
        setScreenStack([]);
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        navigateBackOneScreen();
      }
      return;
    }

    if (currentScreen === 'home' && currentTab === 'home' && !isPublicStoreOpen && isStudentAuthenticated) {
      homeScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    }
    returnToHamburgerRef.current = Boolean(options?.returnToHamburger);
    isHomeVisibleRef.current = false;
    const next = [
      ...screenStackRef.current,
      { screen: nextScreen, returnToHamburger: Boolean(options?.returnToHamburger) },
    ];
    screenStackRef.current = next;
    setScreenStack(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Fun Club Community Landing Config State
  const [communityConfig, setCommunityConfig] = useState<CommunityLandingConfig>(() => {
    try {
      const saved = localStorage.getItem("FUN_CLUB_ADMIN");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_COMMUNITY_CONFIG,
          ...parsed,
          logoBase64: parsed.logoBase64 || "",
          tagline: parsed.tagline || "OFFICIAL EARNING PLATFORM",
          companyName: parsed.companyName || "FUN CLUB",
          emotionalLine: parsed.emotional || parsed.emotionalLine || "নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!",
          officeAddress: parsed.office || parsed.officeAddress || "Dhaka, Bangladesh"
        };
      }
    } catch (e) {}
    return DEFAULT_COMMUNITY_CONFIG;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    const adminParam = params.get('admin');
    const refParam = extractReferralFromUrl();
    return Boolean(
      params.get('login') ||
        params.get('auth') ||
        adminParam === 'true' ||
        refParam ||
        window.location.pathname.includes('sathi-captain-login')
    );
  });
  const [authModalScreen, setAuthModalScreen] = useState<'student' | 'admin' | 'hub' | 'pin_prompt' | 'sathi_captain' | 'sub_admin'>(() => {
    const params = new URLSearchParams(window.location.search);
    const adminParam = params.get('admin');
    if (adminParam === 'true') return 'pin_prompt';
    if (window.location.pathname.includes('sathi-captain-login') || params.get('portal') === 'captain' || params.get('screen') === 'captain') return 'sathi_captain';
    if (params.get('portal') === 'subadmin' || params.get('screen') === 'subadmin') return 'sub_admin';
    return 'student';
  });
  const [authStudentMode, setAuthStudentMode] = useState<'login' | 'signup'>(() => {
    const params = new URLSearchParams(window.location.search);
    return extractReferralFromUrl() || params.get('signup') ? 'signup' : 'login';
  });
  const [signupRefId, setSignupRefId] = useState<string>(() => getActiveReferralCode());

  useEffect(() => {
    (window as any).openControlAuth = () => setIsControlAuthOpen(true);
    (window as any).openSathi = () => {
      setAuthModalScreen('sathi_captain');
      setIsAuthModalOpen(true);
    };
    (window as any).togglePortal = () => {
      const p = document.getElementById("portalList");
      if (p) {
        p.style.display = (p.style.display === "none" || !p.style.display) ? "block" : "none";
      }
    };
    (window as any).openSubAdmin = () => {
      setAuthModalScreen('sub_admin');
      setIsAuthModalOpen(true);
      setTimeout(() => {
        const el = document.getElementById("subAdmin");
        if (el) el.style.display = "block";
      }, 50);
    };
    (window as any).openCreateSubAdmin = () => {
      const el = document.getElementById("createSubAdmin");
      if (el) el.style.display = "block";
    };
    (window as any).backAdmin = () => {
      const el = document.getElementById("createSubAdmin");
      if (el) el.style.display = "none";
    };

    (window as any).autoID = (overrideRole?: string) => {
      let role = overrideRole || (document.getElementById("createRole") as HTMLSelectElement | null)?.value;
      let autoInput = document.getElementById("autoID") as HTMLInputElement | null;
      if (!role) {
        if (autoInput) autoInput.value = "";
        return "";
      }
      let prefix = "SUB";
      if (role === "Sathi Captain") prefix = "SC";
      else if (role === "Senior Captain") prefix = "SR";
      else if (role === "Teacher") prefix = "TCH";
      else if (role === "Manager") prefix = "MGR";
      else if (role === "Controller") prefix = "CTL";
      else if (role === "Accountant") prefix = "ACC";
      else if (role === "Help Line") prefix = "HLP";
      else if (role === "Global Fashion Control ID") prefix = "GFC";
      else if (role === "Wholesale ID") prefix = "WHS";
      else if (role === "Wholesale Controller ID") prefix = "WHC";

      let users: any[] = JSON.parse(localStorage.getItem("funclub_users") || "[]");
      let count = users.filter((u: any) => u.role === role || String(u.id || '').toUpperCase().startsWith(prefix)).length + 1;
      let genId = `${prefix}-${String(count).padStart(3, '0')}`;
      while (users.some((u: any) => (u.id === genId || u.phone === genId || u.autoId === genId))) {
        count++;
        genId = `${prefix}-${String(count).padStart(3, '0')}`;
      }
      if (autoInput) autoInput.value = genId;
      return genId;
    };

    syncSubAdminsBidirectional().catch(() => {});
    syncBairerProductsFromFirestore().catch(() => {});
    syncBhitorerProductsFromFirestore().catch(() => {});
    syncOuterStoreOrdersFromFirestore().catch(() => {});

    (window as any).createSubAdmin = async () => {
      let name = ((document.getElementById("createName") as HTMLInputElement | null)?.value || '').trim();
      let role = (document.getElementById("createRole") as HTMLSelectElement | null)?.value;
      let autoElem = document.getElementById("autoID") as HTMLInputElement | null;
      let genId = autoElem?.value?.trim() || '';
      if (!genId && role) {
        genId = (window as any).autoID(role);
      }
      let phone = ((document.getElementById("createPhone") as HTMLInputElement | null)?.value || '').trim();
      let pass = (document.getElementById("createPass") as HTMLInputElement | null)?.value || '';
      const errBox = document.getElementById("createSubAdminError");
      const showInlineErr = (msg: string) => {
        if (errBox) {
          errBox.textContent = msg;
          errBox.style.display = 'block';
        }
      };
      if (errBox) errBox.style.display = 'none';

      if (!name) return showInlineErr("নাম লিখুন! নাম ছাড়া ID তৈরি হবে না।");
      if (!role || role === 'Checker') return showInlineErr("Please Select a valid Role");
      if (!phone || !pass) return showInlineErr("Phone Number এবং Password দিন।");

      const nowIso = new Date().toISOString();
      const newUser = {
        name: name,
        role: role,
        id: genId,
        studentId: genId,
        autoId: genId,
        captainId: genId,
        captain_id: genId,
        phone: phone,
        loginPhone: phone,
        phoneNumber: phone,
        password: pass,
        status: "ACTIVE",
        isSuspended: false,
        coins: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      try {
        await createSubAdminAccountStrict(newUser);
      } catch (err: any) {
        return showInlineErr(err?.message || 'এই নাম্বার দিয়ে already আইডি আছে');
      }

      (window as any).lastCreated = { name: name, role: role, id: genId, phone: phone, pass: pass };
      const showName = document.getElementById("showName");
      const showRole = document.getElementById("showRole");
      const showId = document.getElementById("showId");
      const showPhone = document.getElementById("showPhone");
      const showPass = document.getElementById("showPass");
      if (showName) showName.innerText = name;
      if (showRole) showRole.innerText = role;
      if (showId) showId.innerText = genId;
      if (showPhone) showPhone.innerText = phone;
      if (showPass) showPass.innerText = pass;

      const f = document.getElementById("createSubAdmin");
      if (f) f.style.display = "none";
      const s = document.getElementById("successPage");
      if (s) s.style.display = "block";
    };

    (window as any).copyDetails = () => {
      let lastCreated = (window as any).lastCreated || {};
      let txt = "FUN CLUB Earning Community\n" +
        "Full Name: " + (lastCreated.name || '') + "\n" +
        "Role: " + (lastCreated.role || '') + "\n" +
        "Auto Generated ID: " + (lastCreated.id || '') + "\n" +
        "Phone Number: " + (lastCreated.phone || '') + "\n" +
        "Password: " + (lastCreated.pass || '');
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
      } catch (e) {}
    };

    (window as any).doneSuccess = () => {
      const s = document.getElementById("successPage");
      if (s) s.style.display = "none";
      const f = document.getElementById("createSubAdmin");
      if (f) f.style.display = "block";
      const n = document.getElementById("createName") as HTMLInputElement | null;
      const r = document.getElementById("createRole") as HTMLSelectElement | null;
      const a = document.getElementById("autoID") as HTMLInputElement | null;
      const ph = document.getElementById("createPhone") as HTMLInputElement | null;
      const ps = document.getElementById("createPass") as HTMLInputElement | null;
      if (n) n.value = "";
      if (r) r.value = "";
      if (a) a.value = "";
      if (ph) ph.value = "";
      if (ps) ps.value = "";
      location.reload();
    };

    (window as any).loginSub = async () => {
      const role = ((document.getElementById("roleSelect") as HTMLSelectElement | null)?.value || '').trim();
      const rawId = ((document.getElementById("loginId") as HTMLInputElement | null)?.value || (document.getElementById("phone") as HTMLInputElement | null)?.value || '').trim();
      const pass = (document.getElementById("pass") as HTMLInputElement | null)?.value || '';

      if (!role || !rawId || !pass || role === 'Checker') return;

      const tokenCheck = consumeLoginToken();
      if (!tokenCheck.allowed) {
        playSound('lose');
        const errElem = document.getElementById("subAdminError");
        if (errElem) {
          errElem.textContent = LOGIN_ERROR_440;
          errElem.style.display = "block";
        }
        return;
      }

      const res = await verifySubAdminCredentials({ role, loginId: rawId, password: pass });
      if (!res.success || !res.user) return;

      const found = res.user;
      try {
        localStorage.setItem("subadmin_user", JSON.stringify(found));
        localStorage.setItem("userRole", role);
      } catch (e) {}

      if (role === 'Sathi Captain') {
        setSathiCaptainSession({
          id: found.id || found.captainId || '',
          name: found.name || 'Sathi Captain',
          captain_id: found.captain_id || found.id || '',
          phone: found.phone || rawId,
          status: 'active',
          coins: typeof found.coins === 'number' ? found.coins : 0
        } as any);
        setIsAuthModalOpen(false);
      } else if (role === 'Senior Captain' || role === 'Controller' || role === 'Accountant') {
        localStorage.removeItem("userRole");
        setIsAdminAuthenticated(true);
        setAdminRole('super_admin');
        setAdminEmail(found.email || '');
        setIsAuthModalOpen(false);
      } else {
        setControlUser(found);
        setIsAuthModalOpen(false);
        setIsControlAuthOpen(false);
        setIsControlLoggedIn(true);
      }
    };
  }, []);

  // Sound FX State
  const [soundActive, setSoundActive] = useState<boolean>(isSoundEnabled());


  // Read saved session from localStorage on App load
  const getSavedUserObj = () => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  };

  // Strict Authentication State
  // 1. Admin Authentication (NO auto-login from localStorage!)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminRole, setAdminRole] = useState<'super_admin'>('super_admin');
  const [adminEmail, setAdminEmail] = useState<string>('');

  // Clear any legacy unverified admin localStorage auto-login flags on mount
  useEffect(() => {
    try {
      const legacyRole = String(localStorage.getItem("userRole") || '').trim().toLowerCase();
      if (legacyRole === 'admin' || legacyRole === 'super_admin' || legacyRole === 'checker') {
        localStorage.removeItem("userRole");
        localStorage.removeItem("user");
      }
      localStorage.removeItem("fun_admin_email");
      localStorage.removeItem("fun_admin_pass");
      localStorage.removeItem("fun_admin_pin");
      localStorage.removeItem("admin_password");
      localStorage.removeItem("checker_pass");
    } catch {}
  }, []);

  // 2. Student Authentication
  const [isStudentAuthenticated, setIsStudentAuthenticated] = useState<boolean>(() => {
    const role = localStorage.getItem("userRole");
    if (role === 'admin' || role === 'super_admin' || role === 'checker') return false;
    if (role === 'student') return true;
    return localStorage.getItem(STORAGE_KEYS.USER_LOGGED_IN) === 'true';
  });

  const [sathiCaptainSession, setSathiCaptainSession] = useState<SathiCaptain | null>(() => {
    const role = localStorage.getItem("userRole");
    const raw = localStorage.getItem("sathi_captain_user");
    if (raw && (role === 'sathi_captain' || !role)) {
      try {
        return JSON.parse(raw);
      } catch (e) {}
    }
    return null;
  });

  // Subscribe to real-time Sathi Captain data when captain session is active (and kick out if suspended)
  useEffect(() => {
    if (!sathiCaptainSession) return;
    const capId = sathiCaptainSession.captain_id || sathiCaptainSession.id;
    const unsubCap = subscribeToSathiCaptain(capId, (cap) => {
      if (cap) {
        if (isSubAdminSuspended(cap) || cap.status === 'inactive') {
          handleSathiCaptainLogout();
          return;
        }
        setSathiCaptainSession(cap);
        try {
          localStorage.setItem("sathi_captain_user", JSON.stringify(cap));
        } catch (e) {}
      }
    });
    const unsubSubCap = onSnapshot(
      doc(db, 'sub_admins', String(capId).trim().toUpperCase()),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data() as any;
        if (isSubAdminSuspended(d)) {
          handleSathiCaptainLogout();
          return;
        }
        setSathiCaptainSession((prev) => {
          if (!prev) return prev;
          const updated: SathiCaptain = {
            ...prev,
            name: d.name || prev.name,
            phone: d.loginPhone || d.phone || prev.phone,
            coins: typeof d.coins === 'number' ? d.coins : prev.coins,
          };
          try {
            localStorage.setItem("sathi_captain_user", JSON.stringify(updated));
          } catch {}
          return updated;
        });
      },
      () => {}
    );
    return () => {
      unsubCap();
      unsubSubCap();
    };
  }, [sathiCaptainSession?.captain_id, sathiCaptainSession?.id]);

  // Subscribe to real-time Sub Admin updates for Control/Manager/Teacher active sessions
  useEffect(() => {
    if (isControlLoggedIn && controlUser) {
      const subId = String(controlUser.id || controlUser.studentId || controlUser.autoId || '').trim();
      if (!subId) return;
      const unsub = onSnapshot(
        doc(db, 'sub_admins', subId),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data() as any;
          if (isSubAdminSuspended(d)) {
            setIsControlLoggedIn(false);
            setIsBairerControlOpen(false);
            setIsBhitorerControlOpen(false);
            setIsControlStoreReturn(false);
            setControlUser(null);
            localStorage.removeItem('subadmin_user');
            localStorage.removeItem('userRole');
            return;
          }
          setControlUser((prev: any) => {
            if (!prev) return prev;
            const next = { ...prev, ...d, id: snap.id };
            try {
              localStorage.setItem('subadmin_user', JSON.stringify(next));
            } catch {}
            return next;
          });
        },
        () => {}
      );
      return () => unsub();
    }
  }, [isControlLoggedIn, controlUser?.id, controlUser?.studentId]);

  const [userUid, setUserUid] = useState<string>(() => {
    const savedUserId = localStorage.getItem("userId");
    if (savedUserId) return savedUserId;
    const existing = localStorage.getItem(STORAGE_KEYS.USER_ID);
    if (existing) return existing;
    const generated = `sourav_stu_00003`;
    localStorage.setItem(STORAGE_KEYS.USER_ID, generated);
    return generated;
  });

  const [userStudentId, setUserStudentId] = useState<string>(() => {
    const u = getSavedUserObj();
    if (u && (u.studentId || u.stuId)) return u.studentId || u.stuId;
    const stored = localStorage.getItem(STORAGE_KEYS.STUDENT_ID);
    if (stored && stored !== 'STU-00001') return stored;
    return 'STU-00003';
  });

  const [userName, setUserName] = useState<string>(() => {
    const u = getSavedUserObj();
    if (u && u.name) return u.name;
    const stored = localStorage.getItem(STORAGE_KEYS.USER_NAME);
    if (stored && stored !== 'Player Lucky') return stored;
    return 'SOURAV';
  });

  const [userPhone, setUserPhone] = useState<string>(() => {
    const u = getSavedUserObj();
    if (u && u.phone) return normalizeSingleFullPhone(u.phone, u.countryCode);
    const stored = localStorage.getItem(STORAGE_KEYS.USER_PHONE);
    if (stored && stored !== '9876543210') {
      return normalizeSingleFullPhone(stored, localStorage.getItem(STORAGE_KEYS.USER_COUNTRY_CODE) || '');
    }
    return '';
  });

  const [userCountryCode, setUserCountryCode] = useState<string>(() => {
    return '';
  });

  const [coins, setCoins] = useState<number>(() => {
    const u = getSavedUserObj();
    if (u && typeof u.coins === 'number') return u.coins;
    const stored = localStorage.getItem(STORAGE_KEYS.COINS);
    return stored ? Math.max(0, parseInt(stored, 10)) : 3160;
  });

  const [gamesPlayed, setGamesPlayed] = useState<number>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.GAMES_PLAYED);
    return stored ? parseInt(stored, 10) : 12;
  });

  const [lastBonusClaimed, setLastBonusClaimed] = useState<number>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.LAST_CLAIMED);
    return stored ? parseInt(stored, 10) : 0;
  });

  const [quests, setQuests] = useState<Quest[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.QUESTS);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        return DEFAULT_QUESTS;
      }
    }
    return DEFAULT_QUESTS;
  });

  // Student Drawer & Modals State
  const [isHamburgerOpen, setIsHamburgerOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [activeGame, setActiveGame] = useState<GameDefinition | null>(null);

  // Super Hard Daily Bonus Game State
  const [isBonusModalOpen, setIsBonusModalOpen] = useState<boolean>(false);
  const [bonusAttemptsToday, setBonusAttemptsToday] = useState<number>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.BONUS_ATTEMPTS);
    return stored ? parseInt(stored, 10) : 0;
  });
  const [bonusCooldownUntil, setBonusCooldownUntil] = useState<number>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.BONUS_COOLDOWN_UNTIL);
    return stored ? parseInt(stored, 10) : 0;
  });

  // Check if cooldown has expired (24h elapsed)
  useEffect(() => {
    const checkCooldownExpiry = () => {
      const now = Date.now();
      if (bonusCooldownUntil > 0 && now >= bonusCooldownUntil) {
        setBonusAttemptsToday(0);
        setBonusCooldownUntil(0);
        localStorage.setItem(STORAGE_KEYS.BONUS_ATTEMPTS, '0');
        localStorage.setItem(STORAGE_KEYS.BONUS_COOLDOWN_UNTIL, '0');
      }
    };
    checkCooldownExpiry();
    const timer = setInterval(checkCooldownExpiry, 5000);
    return () => clearInterval(timer);
  }, [bonusCooldownUntil]);

  // Sync bonus attempts & cooldown to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BONUS_ATTEMPTS, bonusAttemptsToday.toString());
  }, [bonusAttemptsToday]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BONUS_COOLDOWN_UNTIL, bonusCooldownUntil.toString());
  }, [bonusCooldownUntil]);

  // Firestore Real-Time State
  const [firestoreUsers, setFirestoreUsers] = useState<ArcadeUser[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [bannerConfig, setBannerConfig] = useState<BannerConfig | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string>('');
  const [userTransactions, setUserTransactions] = useState<TransactionRecord[]>([]);

  // Check if current user is banned or inactive
  const currentUserRecord = firestoreUsers.find(
    (u) =>
      u.uid === userUid ||
      u.id === userUid ||
      (userStudentId &&
        (u.studentId?.toUpperCase() === userStudentId.toUpperCase() ||
          (u as any).stuId?.toUpperCase() === userStudentId.toUpperCase())) ||
      (u.phone && u.phone === userPhone)
  );
  const isBanned = currentUserRecord?.isBanned || false;
  const isActive = currentUserRecord ? (currentUserRecord.isActive !== false) : true;

  // Floating Toast state for View Only Mode when isActive === false
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showApprovalToast = (customMsg?: string) => {
    playSound('click');
    setToastMessage(customMsg || 'Wait for Admin Approval');
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.COINS, coins.toString());
  }, [coins]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GAMES_PLAYED, gamesPlayed.toString());
  }, [gamesPlayed]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LAST_CLAIMED, lastBonusClaimed.toString());
  }, [lastBonusClaimed]);

  // Clear any legacy referral localStorage keys on load
  useEffect(() => {
    localStorage.removeItem('pendingReferralCode');
    localStorage.removeItem('referralCode');
  }, []);

  // Initial Boot: Seed Firestore & attach real-time listeners
  useEffect(() => {
    seedInitialDataIfEmpty();
    seedInitialCoursesIfEmpty();

    // Sync current student to Firestore if authenticated
    if (isStudentAuthenticated) {
      syncUserToFirestore({
        uid: userUid,
        name: userName,
        phone: normalizeSingleFullPhone(userPhone, userCountryCode),
        countryCode: '',
        coins,
        gamesPlayed,
        bonusAttemptsToday,
        bonusCooldownUntil,
        isBanned: false,
        studentId: userStudentId || 'STU-00003',
        referrerId: currentUserRecord?.referrerId || 'DIRECT',
        referrerName: currentUserRecord?.referrerName || 'DIRECT',
        captainId: currentUserRecord?.captainId || 'Not Assigned',
        captainName: currentUserRecord?.captainName || 'Not Assigned',
        status: isActive ? 'ACTIVE' : 'INACTIVE',
        isActive: isActive,
        isApproved: isActive,
        createdAt: currentUserRecord?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // Subscribe to Firestore users collection
    const unsubUsers = subscribeToUsers((users) => {
      setFirestoreUsers(users);
      const remoteUser = users.find(
        (u) =>
          u.uid === userUid ||
          u.id === userUid ||
          (userStudentId &&
            (u.studentId?.toUpperCase() === userStudentId.toUpperCase() ||
              (u as any).stuId?.toUpperCase() === userStudentId.toUpperCase())) ||
          (u.phone && u.phone === userPhone)
      );
      if (remoteUser) {
        if (isStudentAuthenticated && isStudentSuspended(remoteUser)) {
          setIsStudentAuthenticated(false);
          localStorage.removeItem(STORAGE_KEYS.USER_LOGGED_IN);
          setAuthModalScreen('student');
          setAuthStudentMode('login');
          setIsAuthModalOpen(true);
          return;
        }
        if (remoteUser.studentId) {
          const cleanStuId = remoteUser.studentId.startsWith('STU-') ? remoteUser.studentId : `STU-${String(remoteUser.studentId).padStart(5, '0')}`;
          if (cleanStuId !== userStudentId) {
            setUserStudentId(cleanStuId);
            localStorage.setItem(STORAGE_KEYS.STUDENT_ID, cleanStuId);
          }
        }
        if (remoteUser.coins !== undefined) {
          setCoins((prev) => (prev !== remoteUser.coins ? remoteUser.coins : prev));
        }
        if (remoteUser.bonusAttemptsToday !== undefined) {
          const now = Date.now();
          const remoteCooldown = remoteUser.bonusCooldownUntil || 0;
          if (remoteCooldown > 0 && now >= remoteCooldown) {
            setBonusAttemptsToday(0);
            setBonusCooldownUntil(0);
          } else {
            setBonusAttemptsToday(remoteUser.bonusAttemptsToday);
            setBonusCooldownUntil(remoteCooldown);
          }
        }
      }
    });

    const handleWalletUpdated = (evt: Event) => {
      const detail = (evt as CustomEvent<{ studentId?: string; nextCoins?: number }>).detail;
      if (!detail || typeof detail.nextCoins !== 'number') return;
      const targetStu = String(detail.studentId || '').trim().toUpperCase();
      const activeStu = String(userStudentId || localStorage.getItem(STORAGE_KEYS.STUDENT_ID) || '')
        .trim()
        .toUpperCase();
      if (targetStu && activeStu && targetStu === activeStu) {
        setCoins(Math.max(0, detail.nextCoins));
      }
    };
    window.addEventListener('funclub_wallet_updated', handleWalletUpdated);

    // Subscribe to Firestore global settings
    const unsubSettings = subscribeToSettings((settings) => {
      setAppSettings(settings);
    });

    // Subscribe to User Passbook transactions
    const unsubTx = subscribeToUserTransactions(userUid, (txs) => {
      setUserTransactions(txs);
    });

    // Subscribe to Banner
    const unsubBanner = subscribeToBanner((b) => {
      setBannerConfig(b);
    });

    // Subscribe to Courses collection from Firestore
    const unsubCourses = subscribeToCourses((courses) => {
      setCoursesList(
        courses.map((c) => {
          if (c.id === 'video_editing') {
            return {
              ...c,
              name: c.name === 'Video Editing' ? 'AI Video Editing' : c.name,
              subtitle:
                c.subtitle === 'Pro video editing course'
                  ? 'Create viral videos with AI - 10x faster'
                  : c.subtitle,
            };
          }
          if (c.id === 'graphics_design') {
            return {
              ...c,
              name: c.name === 'Graphics Design' ? 'AI Graphics Design' : c.name,
              subtitle:
                c.subtitle === 'Creative graphics design'
                  ? 'Design logos, brands & viral creatives with AI like a pro'
                  : c.subtitle,
            };
          }
          return c;
        })
      );
    });

    // Subscribe to Home Welcome Banner
    const unsubHomeBanner = subscribeToHomeBanner((url) => {
      setBannerUrl(url);
    });

    // Subscribe to Community Landing Config
    const unsubCommunity = subscribeToCommunityConfig((cfg) => {
      setCommunityConfig(cfg);
      try {
        localStorage.setItem("FUN_CLUB_ADMIN", JSON.stringify(cfg));
      } catch (e) {}
    });

    return () => {
      window.removeEventListener('funclub_wallet_updated', handleWalletUpdated);
      unsubUsers();
      unsubSettings();
      unsubTx();
      unsubBanner();
      unsubCourses();
      unsubHomeBanner();
      unsubCommunity();
    };
  }, [userUid, isStudentAuthenticated, userStudentId]);

  // Handle Student Login Success from AuthModal
  const handleStudentLoginSuccess = (userData: ArcadeUser) => {
    if (isStudentSuspended(userData)) {
      setIsStudentAuthenticated(false);
      localStorage.removeItem(STORAGE_KEYS.USER_LOGGED_IN);
      setAuthModalScreen('student');
      setAuthStudentMode('login');
      setIsAuthModalOpen(true);
      return;
    }

    const stuId = userData.studentId 
      ? (userData.studentId.startsWith('STU-') ? userData.studentId : `STU-${String(userData.studentId).padStart(5, '0')}`) 
      : 'STU-00001';

    const cleanPhone = normalizeSingleFullPhone(userData.phone || '', userData.countryCode);
    const fullStudentData = { ...userData, studentId: stuId, stuId, phone: cleanPhone, countryCode: '' };

    setUserStudentId(stuId);
    setUserUid(userData.uid);
    setUserName(userData.name);
    setUserPhone(cleanPhone);
    setUserCountryCode('');
    setCoins(userData.coins);
    setGamesPlayed(userData.gamesPlayed || 0);

    // Mark student logged in, ensure admin, captain, and control sessions are cleared
    setIsStudentAuthenticated(true);
    setIsAdminAuthenticated(false);
    setSathiCaptainSession(null);
    setControlUser(null);
    localStorage.removeItem("sathi_captain_user");
    localStorage.removeItem("subadmin_user");
    clearStoredReferralCode();

    // Save requested session keys in localStorage
    localStorage.setItem("userRole", "student");
    localStorage.setItem("userId", userData.uid);
    localStorage.setItem("user", JSON.stringify(fullStudentData));

    // Legacy keys
    localStorage.setItem(STORAGE_KEYS.USER_LOGGED_IN, 'true');
    localStorage.setItem(STORAGE_KEYS.USER_ID, userData.uid);
    localStorage.setItem(STORAGE_KEYS.STUDENT_ID, stuId);
    localStorage.setItem(STORAGE_KEYS.USER_NAME, userData.name);
    localStorage.setItem(STORAGE_KEYS.USER_PHONE, cleanPhone);
    localStorage.setItem(STORAGE_KEYS.USER_COUNTRY_CODE, '');
    localStorage.setItem(STORAGE_KEYS.COINS, userData.coins.toString());

    if (userData.bonusAttemptsToday !== undefined) {
      setBonusAttemptsToday(userData.bonusAttemptsToday);
      localStorage.setItem(STORAGE_KEYS.BONUS_ATTEMPTS, userData.bonusAttemptsToday.toString());
    }
    if (userData.bonusCooldownUntil !== undefined) {
      setBonusCooldownUntil(userData.bonusCooldownUntil);
      localStorage.setItem(STORAGE_KEYS.BONUS_COOLDOWN_UNTIL, userData.bonusCooldownUntil.toString());
    }

    // Redirect to Student Dashboard (Home Page) with All Events selected by default
    setCourseFilter('all');
    navigateToScreen('home', { resetHomeScroll: true });
    setCurrentTab('home');
    requestAnimationFrame(() => {
      if (categoryBarRef.current) {
        categoryBarRef.current.scrollLeft = 0;
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  };

  // Handle Admin Login Success from AuthModal (No localStorage auto-login persistence)
  const handleAdminLoginSuccess = (admin: { uid: string; email: string | null; role: 'super_admin' }) => {
    setAdminRole(admin.role);
    setAdminEmail(admin.email || '');
    setIsAdminAuthenticated(true);
    setIsStudentAuthenticated(false);

    localStorage.removeItem("userRole");
    localStorage.removeItem("fun_admin_email");
    localStorage.removeItem("fun_admin_pass");
    localStorage.removeItem("fun_admin_pin");
    localStorage.removeItem("admin_password");
    localStorage.removeItem("checker_pass");
    localStorage.removeItem(STORAGE_KEYS.USER_LOGGED_IN);
    setSathiCaptainSession(null);
    localStorage.removeItem("sathi_captain_user");
  };

  // Handle Sathi Captain Login Success from AuthModal
  const handleSathiCaptainLoginSuccess = (captain: SathiCaptain) => {
    setSathiCaptainSession(captain);
    localStorage.setItem("userRole", "sathi_captain");
    localStorage.setItem("sathi_captain_user", JSON.stringify(captain));
    setIsStudentAuthenticated(false);
    setIsAdminAuthenticated(false);
    setIsAuthModalOpen(false);
  };

  const handleSathiCaptainLogout = () => {
    setSathiCaptainSession(null);
    setControlUser(null);
    localStorage.removeItem("sathi_captain_user");
    localStorage.removeItem("subadmin_user");
    if (localStorage.getItem("userRole") === 'sathi_captain') {
      localStorage.removeItem("userRole");
    }
    setIsStudentAuthenticated(false);
    setIsAdminAuthenticated(false);
    setAuthModalScreen('hub');
    setIsAuthModalOpen(true);
  };

  const handleStudentLogout = () => {
    setIsStudentAuthenticated(false);
    setControlUser(null);
    localStorage.removeItem("userRole");
    localStorage.removeItem("user");
    localStorage.removeItem("userId");
    localStorage.removeItem("subadmin_user");
    localStorage.removeItem(STORAGE_KEYS.USER_LOGGED_IN);
    localStorage.removeItem(STORAGE_KEYS.USER_ID);
    localStorage.removeItem(STORAGE_KEYS.STUDENT_ID);
    localStorage.removeItem(STORAGE_KEYS.USER_NAME);
    localStorage.removeItem(STORAGE_KEYS.USER_PHONE);
    localStorage.removeItem(STORAGE_KEYS.USER_COUNTRY_CODE);
    localStorage.removeItem(STORAGE_KEYS.COINS);
    setIsHamburgerOpen(false);
    setIsProfileOpen(false);
    setIsBonusModalOpen(false);
    setCourseFilter('all');
    navigateToScreen('home', { resetHomeScroll: true });
    setCurrentTab('home');
  };

  useEffect(() => {
    if (!isStudentAuthenticated) return;
    setCourseFilter('all');
    navigateToScreen('home', { resetHomeScroll: true });
    setCurrentTab('home');
    const rafId = requestAnimationFrame(() => {
      if (categoryBarRef.current) {
        categoryBarRef.current.scrollLeft = 0;
      }
    });
    const timer = setTimeout(() => {
      if (categoryBarRef.current) {
        categoryBarRef.current.scrollLeft = 0;
      }
    }, 50);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
    };
  }, [isStudentAuthenticated]);

  // Continuously track Home scroll position while Home is visible
  useEffect(() => {
    const isHomeShowing =
      currentScreen === 'home' &&
      currentTab === 'home' &&
      !isPublicStoreOpen &&
      isStudentAuthenticated &&
      !isAdminAuthenticated &&
      !sathiCaptainSession &&
      !isControlLoggedIn &&
      !isBairerControlOpen &&
      !isBhitorerControlOpen;
    isHomeVisibleRef.current = isHomeShowing;
    if (!isHomeShowing) return;

    const handleScroll = () => {
      if (!isHomeVisibleRef.current || shouldRestoreHomeScrollRef.current) return;
      homeScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [
    currentScreen,
    currentTab,
    isPublicStoreOpen,
    isStudentAuthenticated,
    isAdminAuthenticated,
    sathiCaptainSession,
    isControlLoggedIn,
    isBairerControlOpen,
    isBhitorerControlOpen,
  ]);

  // Restore exact Home scroll position immediately on Back navigation without reload/jump
  useLayoutEffect(() => {
    const isHomeShowing =
      currentScreen === 'home' &&
      currentTab === 'home' &&
      !isPublicStoreOpen &&
      isStudentAuthenticated &&
      !isAdminAuthenticated &&
      !sathiCaptainSession &&
      !isControlLoggedIn &&
      !isBairerControlOpen &&
      !isBhitorerControlOpen;
    if (!isHomeShowing || !shouldRestoreHomeScrollRef.current) return;

    const savedY = homeScrollYRef.current;
    window.scrollTo({ top: savedY, behavior: 'auto' });
    const rafId = window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'auto' });
      shouldRestoreHomeScrollRef.current = false;
      isHomeVisibleRef.current = true;
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [
    currentScreen,
    currentTab,
    isPublicStoreOpen,
    isStudentAuthenticated,
    isAdminAuthenticated,
    sathiCaptainSession,
    isControlLoggedIn,
    isBairerControlOpen,
    isBhitorerControlOpen,
  ]);

  // Universal Phone Back button = In-App Back button + 2-Step Back exit across ALL IDs & Events
  useEffect(() => {
    return initPhoneBackSystem({
      onShowExitHint: () => setExitHintMessage('আবার Back চাপলে App থেকে বের হবেন'),
      onClearExitHint: () => setExitHintMessage(null),
    });
  }, []);

  const isStudentPortalActive =
    isStudentAuthenticated &&
    !isAdminAuthenticated &&
    !sathiCaptainSession &&
    !isControlLoggedIn &&
    !isBairerControlOpen &&
    !isBhitorerControlOpen &&
    !isPublicStoreOpen;

  usePhoneBackLayer(
    'app-student-tab',
    isStudentPortalActive && currentScreen === 'home' && currentTab !== 'home',
    () => {
      shouldRestoreHomeScrollRef.current = true;
      setCurrentTab('home');
    },
    BACK_PRIORITY.SUB_TAB
  );

  usePhoneBackLayer(
    'app-screen-1',
    isStudentPortalActive && screenStack.length >= 1,
    () => {
      if (currentScreen === 'gfh_store' && isControlStoreReturn) {
        setIsControlStoreReturn(false);
        setIsControlLoggedIn(true);
      }
      navigateBackOneScreen();
    },
    BACK_PRIORITY.SCREEN
  );

  usePhoneBackLayer(
    'app-screen-2',
    isStudentPortalActive && screenStack.length >= 2,
    navigateBackOneScreen,
    BACK_PRIORITY.SCREEN + 1
  );

  usePhoneBackLayer(
    'app-screen-3',
    isStudentPortalActive && screenStack.length >= 3,
    navigateBackOneScreen,
    BACK_PRIORITY.SCREEN + 2
  );

  usePhoneBackLayer(
    'app-screen-4',
    isStudentPortalActive && screenStack.length >= 4,
    navigateBackOneScreen,
    BACK_PRIORITY.SCREEN + 3
  );

  usePhoneBackLayer(
    'app-public-store',
    isPublicStoreOpen && !isAdminAuthenticated && !sathiCaptainSession && !isControlLoggedIn,
    closePublicStore,
    BACK_PRIORITY.SCREEN
  );

  usePhoneBackLayer(
    'app-bairer-control',
    isBairerControlOpen && !isAdminAuthenticated && !sathiCaptainSession && !isControlLoggedIn,
    () => {
      setIsBairerControlOpen(false);
      setIsControlLoggedIn(true);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    BACK_PRIORITY.SCREEN
  );

  usePhoneBackLayer(
    'app-bhitorer-control',
    isBhitorerControlOpen && !isAdminAuthenticated && !sathiCaptainSession && !isControlLoggedIn,
    () => {
      setIsBhitorerControlOpen(false);
      setIsControlLoggedIn(true);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    BACK_PRIORITY.SCREEN
  );

  usePhoneBackLayer(
    'app-hamburger',
    isStudentPortalActive && currentScreen === 'home' && isHamburgerOpen,
    () => {
      returnToHamburgerRef.current = false;
      setIsHamburgerOpen(false);
    },
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'app-course-modal',
    isStudentPortalActive && currentScreen === 'home' && Boolean(selectedCourse),
    () => setSelectedCourse(null),
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'app-mini-game',
    isStudentPortalActive && currentScreen === 'home' && Boolean(activeGame),
    () => setActiveGame(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'app-bonus-modal',
    isStudentPortalActive && currentScreen === 'home' && isBonusModalOpen,
    () => setIsBonusModalOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'app-profile-modal',
    isStudentPortalActive && currentScreen === 'home' && isProfileOpen,
    () => {
      setIsProfileOpen(false);
      if (returnToHamburgerRef.current) {
        returnToHamburgerRef.current = false;
        setIsHamburgerOpen(true);
      }
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'app-control-auth',
    isControlAuthOpen && !isControlLoggedIn && !isAdminAuthenticated && !sathiCaptainSession,
    () => setIsControlAuthOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'app-auth-modal',
    !isStudentAuthenticated &&
      !isAdminAuthenticated &&
      !sathiCaptainSession &&
      !isControlLoggedIn &&
      !isPublicStoreOpen &&
      isAuthModalOpen,
    () => setIsAuthModalOpen(false),
    BACK_PRIORITY.MODAL
  );

  const handleAdminLogout = async () => {
    await adminSignOut();
    setIsAdminAuthenticated(false);
    setAdminEmail('');
    setControlUser(null);
    localStorage.removeItem("userRole");
    localStorage.removeItem("user");
    localStorage.removeItem("userId");
    localStorage.removeItem("subadmin_user");
    localStorage.removeItem(STORAGE_KEYS.USER_LOGGED_IN);
  };

  // Handle Play Game Outcome
  const handlePlayGame = (bet: number, payout: number, won: boolean) => {
    const newCoins = Math.max(0, coins - bet + payout);
    const newGamesCount = gamesPlayed + 1;
    setCoins(newCoins);
    setGamesPlayed(newGamesCount);

    // Record bet debit and win credit in Passbook
    addTransaction({
      id: `tx_${Date.now()}_bet`,
      userId: userUid,
      type: 'debit',
      category: 'game_bet',
      amount: bet,
      title: `${activeGame?.name || 'Mini-Game'} Bet`,
      description: `Bet placed on ${activeGame?.name}`,
      status: 'completed',
      createdAt: new Date().toISOString(),
    });

    if (won && payout > 0) {
      addTransaction({
        id: `tx_${Date.now()}_win`,
        userId: userUid,
        type: 'credit',
        category: 'game_win',
        amount: payout,
        title: `${activeGame?.name || 'Mini-Game'} Payout`,
        description: `Won +${payout.toLocaleString()} Points in ${activeGame?.name}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    }

    // Update quest progress
    setQuests((prev) =>
      prev.map((q) => {
        if (q.id === 'q1') {
          return { ...q, progress: Math.min(q.maxProgress, q.progress + 1) };
        }
        if (q.id === 'q2' && won) {
          return { ...q, progress: Math.min(q.maxProgress, q.progress + payout) };
        }
        if (q.id === 'q3') {
          return { ...q, progress: Math.min(q.maxProgress, q.progress + 1) };
        }
        return q;
      })
    );

    // Sync to Firestore
    syncUserToFirestore({
      uid: userUid,
      name: userName,
      phone: normalizeSingleFullPhone(userPhone, userCountryCode),
      countryCode: '',
      coins: newCoins,
      gamesPlayed: newGamesCount,
      isBanned,
      studentId: userStudentId || 'STU-00003',
      referrerId: currentUserRecord?.referrerId || 'DIRECT',
      referrerName: currentUserRecord?.referrerName || 'DIRECT',
      captainId: currentUserRecord?.captainId || 'Not Assigned',
      captainName: currentUserRecord?.captainName || 'Not Assigned',
      status: isActive ? 'ACTIVE' : 'INACTIVE',
      isActive: isActive,
      isApproved: isActive,
      createdAt: currentUserRecord?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRewardCoins = (amount: number, reason: string) => {
    const newCoins = coins + amount;
    setCoins(newCoins);
    addTransaction({
      id: `tx_${Date.now()}_reward`,
      userId: userUid,
      type: 'credit',
      category: 'quest_reward',
      amount: amount,
      title: reason,
      description: `Course Reward: ${reason}`,
      status: 'completed',
      createdAt: new Date().toISOString(),
    });
    if (currentUserRecord) {
      syncUserToFirestore({
        ...currentUserRecord,
        coins: newCoins,
        updatedAt: new Date().toISOString(),
      });
    }
  };
  // ================================================================
  // SUPER HARD STUDENT BONUS GAME HANDLER
  // 1. Attempts 1 to 10: 99% chance = 0 points, 1% chance = 2 points only.
  // 2. Attempt 11: 90% = 0 points, 10% = 10 points max.
  // 3. Attempt 12 (Last): 99% = 0 to 5 points, 1% = 200 points jackpot only.
  // 4. 24 hour cooldown after 12 attempts.
  // 5. Daily limit message: "Today's bonus finished"
  // ================================================================
  const isBonusCooldownActive = Boolean(bonusCooldownUntil && bonusCooldownUntil > Date.now());

  const handlePlayBonusAttempt = async (
    pointsWon: number,
    nextAttempt: number,
    newCooldownUntil: number
  ) => {
    setBonusAttemptsToday(nextAttempt);
    if (newCooldownUntil > 0) {
      setBonusCooldownUntil(newCooldownUntil);
      localStorage.setItem(STORAGE_KEYS.BONUS_COOLDOWN_UNTIL, newCooldownUntil.toString());
    }
    localStorage.setItem(STORAGE_KEYS.BONUS_ATTEMPTS, nextAttempt.toString());

    if (pointsWon > 0) {
      addTransaction({
        id: `tx_${Date.now()}_bonus`,
        userId: userUid,
        type: 'credit',
        category: 'daily_bonus',
        amount: 0,
        title: `Achievement: Tier ${pointsWon} Master`,
        description: `Unlocked honorary achievement on bonus attempt #${nextAttempt}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
    }

    // Persist atomically to Firestore
    await updateStudentBonusProgress(userUid, nextAttempt, newCooldownUntil, pointsWon);
  };

  // Filter courses based on active filter button: All Courses, Islamic, Freelancing, Language, Earning Work
  // Only show active courses (isActive !== false) to students
  const activeCourses = coursesList.filter((c) => c.isActive !== false);
  const filteredCourses = activeCourses.filter((course) => {
    if (courseFilter === 'all') return true;
    if (courseFilter === 'islamic') {
      return course.category === 'islamic' || course.tag.toUpperCase() === 'ISLAMIC';
    }
    if (courseFilter === 'freelancing') {
      return (
        course.category === 'freelancing' ||
        ['FREELANCING', 'EDITING', 'EARNING', 'DESIGN', 'MARKETING', 'TECH', 'BUSINESS'].includes(course.tag.toUpperCase())
      );
    }
    if (courseFilter === 'language') {
      return course.category === 'language' || course.tag.toUpperCase() === 'LANGUAGE';
    }
    if (courseFilter === 'earning') {
      return (
        course.category === 'earning' ||
        ['EARNING', 'EDITING'].includes(course.tag.toUpperCase()) ||
        ['lead_generation_work', 'reference_earning', 'photo_editing'].includes(course.id)
      );
    }
    if (courseFilter === 'fashion') {
      return false;
    }
    return true;
  });

  // Filter games based on admin settings (for Explore & Quest)
  const visibleGameIds = appSettings.visibleGames ?? DEFAULT_VISIBLE_GAMES;
  const activeGamesList = ALL_GAMES.filter((g) => visibleGameIds.includes(g.id));

  const currentUserObj: ArcadeUser = {
    uid: userUid,
    studentId: currentUserRecord?.studentId || userStudentId || 'STU-00001',
    name: userName,
    phone: normalizeSingleFullPhone(userPhone, userCountryCode),
    countryCode: '',
    coins,
    gamesPlayed,
    isBanned,
    isActive,
    isApproved: currentUserRecord?.isApproved || isActive,
    status: currentUserRecord?.status || (isActive ? 'ACTIVE' : 'INACTIVE'),
    referrerId: currentUserRecord?.referrerId || 'DIRECT',
    referrerName: currentUserRecord?.referrerName || 'DIRECT',
    captainId: currentUserRecord?.captainId || 'Not Assigned',
    captainName: currentUserRecord?.captainName || 'Not Assigned',
    bonusAttemptsToday,
    bonusCooldownUntil,
    lastBonusPlayDate: new Date().toISOString(),
    createdAt: currentUserRecord?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const renderActiveRoute = () => {
  // ==========================================================
  // ROUTE 1: ADMIN DASHBOARD (Strictly secured with admin auth)
  // ==========================================================
  if (isAdminAuthenticated) {
    return (
      <AdminDashboard
        users={firestoreUsers}
        settings={appSettings}
        courses={coursesList}
        isAdminAuthenticated={true}
        adminRole={adminRole}
        adminEmail={adminEmail}
        onAdminLogout={handleAdminLogout}
        onSaveCourse={saveCourseToFirestore}
        onDeleteCourse={deleteCourseFromFirestore}
      />
    );
  }

  // ==========================================================
  // ROUTE 1.5: SATHI CAPTAIN PORTAL (Strictly secured with Captain auth)
  // ==========================================================
  if (sathiCaptainSession) {
    return (
      <SathiCaptainDashboard
        captain={sathiCaptainSession}
        users={firestoreUsers}
        onLogout={handleSathiCaptainLogout}
      />
    );
  }

  // ==========================================================
  // ROUTE 1.8: CONTROL ID - ADMIN PANEL (2 Store Controls)
  // ==========================================================
  if (isControlLoggedIn) {
    const isTeacherSession =
      String(controlUser?.role || localStorage.getItem('userRole') || '').trim().toLowerCase() === 'teacher' ||
      String(controlUser?.id || controlUser?.studentId || controlUser?.autoId || '').trim().toUpperCase().startsWith('TCH');

    const isManagerSession =
      String(controlUser?.role || localStorage.getItem('userRole') || '').trim().toLowerCase() === 'manager' ||
      String(controlUser?.id || controlUser?.studentId || controlUser?.autoId || '').trim().toUpperCase().startsWith('MGR');

    if (isManagerSession) {
      return (
        <ManagerDashboard
          manager={controlUser}
          users={firestoreUsers}
          onLogout={() => {
            setIsControlLoggedIn(false);
            setIsBairerControlOpen(false);
            setIsBhitorerControlOpen(false);
            setIsControlStoreReturn(false);
            setControlUser(null);
            localStorage.removeItem('subadmin_user');
            localStorage.removeItem('userRole');
          }}
        />
      );
    }

    if (isTeacherSession) {
      return (
        <TeacherDashboard
          teacher={controlUser}
          onLogout={() => {
            setIsControlLoggedIn(false);
            setIsBairerControlOpen(false);
            setIsBhitorerControlOpen(false);
            setIsControlStoreReturn(false);
            setControlUser(null);
            localStorage.removeItem('subadmin_user');
            localStorage.removeItem('userRole');
          }}
        />
      );
    }

    return (
      <ControlIdAdminPanel
        subAdmin={controlUser}
        onOpenOuterStore={() => {
          setIsControlLoggedIn(false);
          setIsBairerControlOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenInnerStore={() => {
          setIsControlLoggedIn(false);
          setIsBhitorerControlOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={() => {
          setIsControlLoggedIn(false);
          setIsBairerControlOpen(false);
          setIsBhitorerControlOpen(false);
          setIsControlStoreReturn(false);
          setControlUser(null);
          localStorage.removeItem('subadmin_user');
          localStorage.removeItem('userRole');
        }}
      />
    );
  }

  if (isBairerControlOpen) {
    return (
      <BairerStoreControlDashboard
        onBack={() => {
          setIsBairerControlOpen(false);
          setIsControlLoggedIn(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={() => {
          setIsBairerControlOpen(false);
          setIsBhitorerControlOpen(false);
          setIsControlLoggedIn(false);
          setIsControlStoreReturn(false);
          setControlUser(null);
          localStorage.removeItem('subadmin_user');
          localStorage.removeItem('userRole');
        }}
      />
    );
  }

  if (isBhitorerControlOpen) {
    return (
      <BhitorerStoreControlDashboard
        onBack={() => {
          setIsBhitorerControlOpen(false);
          setIsControlLoggedIn(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={() => {
          setIsBhitorerControlOpen(false);
          setIsBairerControlOpen(false);
          setIsControlLoggedIn(false);
          setIsControlStoreReturn(false);
          setControlUser(null);
          localStorage.removeItem('subadmin_user');
          localStorage.removeItem('userRole');
        }}
      />
    );
  }

  // ==========================================================
  // ROUTE 2: FUN CLUB COMMUNITY LANDING & PUBLIC PRODUCT STORE
  // ==========================================================
  if (isPublicStoreOpen) {
    return (
      <ProductStoreHome
        onBack={closePublicStore}
        studentId={isStudentAuthenticated ? (currentUserRecord?.studentId || userStudentId || 'STU-00003') : 'GUEST'}
        studentName={isStudentAuthenticated ? (userName || 'Student Member') : 'Guest Shopper'}
        studentPhone={isStudentAuthenticated ? userPhone : undefined}
      />
    );
  }

  if (currentScreen === 'gfh_store') {
    return (
      <GlobalFashionStudentStore
        onBack={() => {
          navigateToScreen('home');
          if (isControlStoreReturn) {
            setIsControlStoreReturn(false);
            setIsControlLoggedIn(true);
          }
        }}
        studentId={currentUserRecord?.studentId || userStudentId || 'CONTROL'}
        studentName={isStudentAuthenticated ? (userName || 'Student Member') : 'Control Admin'}
        studentPhone={userPhone}
        coins={coins}
        onUpdateCoins={(newCoins) => setCoins(newCoins)}
      />
    );
  }

  if (!isStudentAuthenticated) {
    return (
      <div className="relative min-h-screen">
        <FunClubCommunityLanding
          config={communityConfig}
          onJoinClick={() => {
            setAuthModalScreen('student');
            setAuthStudentMode('signup');
            setIsAuthModalOpen(true);
          }}
          onLoginClick={() => {
            setAuthModalScreen('student');
            setAuthStudentMode('login');
            setIsAuthModalOpen(true);
          }}
          onAdminClick={() => {
            setAuthModalScreen('admin');
            setIsAuthModalOpen(true);
          }}
          onOpenStore={openPublicStore}
          onExploreProduct={(prodId: string) => {
            if (prodId === 'fashion' || prodId === 'mall') {
              openPublicStore();
            } else {
              setAuthModalScreen('student');
              setAuthStudentMode('login');
              setIsAuthModalOpen(true);
            }
          }}
        />

        {isAuthModalOpen && (
          <AuthModal
            isOpen={true}
            onClose={() => setIsAuthModalOpen(false)}
            initialScreen={authModalScreen}
            initialStudentMode={authStudentMode}
            initialRefId={signupRefId}
            onStudentLoginSuccess={handleStudentLoginSuccess}
            onAdminLoginSuccess={handleAdminLoginSuccess}
            onSathiCaptainLoginSuccess={handleSathiCaptainLoginSuccess}
            onControlLoginSuccess={(subAdmin) => {
              setControlUser(subAdmin);
              setIsAuthModalOpen(false);
              setIsControlAuthOpen(false);
              setIsControlLoggedIn(true);
            }}
            welcomeBonus={appSettings.welcomeBonus || 1000}
          />
        )}

        <GlobalFashionControlAuth
          isOpen={isControlAuthOpen && !isControlLoggedIn}
          onClose={() => setIsControlAuthOpen(false)}
          onLoginSuccess={() => {
            try {
              setControlUser(JSON.parse(localStorage.getItem('subadmin_user') || 'null'));
            } catch {}
            setIsControlLoggedIn(true);
          }}
        />
      </div>
    );
  }

  // ==========================================================
  // ROUTE 2.5: LEAD GENERATION WORK SCREEN (#work dedicated view)
  // ==========================================================
  if (currentScreen === 'work') {
    return (
      <LeadWorkView
        onBack={() => navigateToScreen('home')}
        userId={userUid}
        userName={userName}
        studentId={currentUserRecord?.studentId || userStudentId || 'STU-00003'}
        userPhone={userPhone}
        coins={coins}
        onUpdateCoins={(newCoins) => setCoins(newCoins)}
        appSettings={appSettings}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.6: PRODUCT STORE HOME PAGE (CODE 1)
  // ==========================================================
  if (currentScreen === 'fashion') {
    return (
      <ProductStoreHome
        onBack={() => navigateToScreen('home')}
        studentId={currentUserRecord?.studentId || userStudentId || 'STU-00010'}
        studentName={userName || 'Student Member'}
        studentPhone={userPhone}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.7: FUN CLUB COMMUNITY LANDING (Authenticated Student)
  // ==========================================================
  if (currentScreen === 'community') {
    return (
      <FunClubCommunityLanding
        config={communityConfig}
        isLoggedIn={true}
        onBackToDashboard={() => navigateToScreen('home')}
        onJoinClick={() => navigateToScreen('home')}
        onOpenStore={() => navigateToScreen('fashion')}
        onExploreProduct={(prodId: string) => {
          if (prodId === 'fashion' || prodId === 'mall') {
            navigateToScreen('fashion');
          } else {
            navigateToScreen('home');
          }
        }}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.8: STUDENT TRAINING CLASS SCREEN (#training view)
  // ==========================================================
  if (currentScreen === 'training') {
    return (
      <StudentTrainingClass
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.9: MANAGEMENT TEAM PAGE (#managementTeamPage)
  // ==========================================================
  if (currentScreen === 'management_team') {
    return (
      <ManagementTeamPage
        onBack={() => navigateToScreen('home')}
        studentRecord={currentUserRecord || currentUserObj}
        studentId={currentUserRecord?.studentId || userStudentId}
        studentName={currentUserRecord?.name || userName}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.10: HELPLINE PAGE (#helplinePage)
  // ==========================================================
  if (currentScreen === 'helpline') {
    return (
      <HelplinePage
        onBack={() => navigateToScreen('home')}
        studentRecord={currentUserRecord || currentUserObj}
        studentId={currentUserRecord?.studentId || userStudentId}
        studentName={currentUserRecord?.name || userName}
      />
    );
  }


  // ==========================================================
  // ROUTE 2.11: REFERRAL DASHBOARD PAGE (Full Screen)
  // ==========================================================
  if (currentScreen === 'referral') {
    return (
      <ReferralDashboardPage
        onBack={() => navigateToScreen('home')}
        currentUser={currentUserRecord || currentUserObj}
      />
    );
  }


  // ==========================================================
  // ROUTE 2.12: WATCH & WIN PAGE
  // ==========================================================
  if (currentScreen === 'watch_and_win') {
    const watchAndWinCourse = coursesList.find((c) => c.id === 'watch_and_win');
    return (
      <WatchAndWinPage
        onBack={() => navigateToScreen('home')}
        onOpenRefer={() => navigateToScreen('referral')}
        watchAndWinCourse={watchAndWinCourse}
        userUid={currentUserRecord?.id || userUid}
        studentId={currentUserRecord?.studentId || userStudentId || 'STU-00003'}
        watchAndWinPoints={currentUserRecord?.totalPoints ?? currentUserRecord?.watchAndWinPoints ?? 0}
        mainCoins={coins}
        onUpdateCoins={(newCoins) => setCoins(newCoins)}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.13: SAHI AL QURAN FULL PAGE
  // ==========================================================
  if (currentScreen === 'sahi_al_quran') {
    return (
      <SahiAlQuranPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.14: NAMAZ & DUA LEARNING FULL PAGE
  // ==========================================================
  if (currentScreen === 'namaz_and_dua') {
    return (
      <NamazAndDuaPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.15: ENGLISH SPOKEN FULL PAGE
  // ==========================================================
  if (currentScreen === 'spoken_english') {
    return (
      <EnglishSpokenPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.16: PHOTO EDITING FULL PAGE
  // ==========================================================
  if (currentScreen === 'photo_editing') {
    return (
      <PhotoEditingPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.17: AI VIDEO EDITING FULL PAGE
  // ==========================================================
  if (currentScreen === 'video_editing') {
    return (
      <AiVideoEditingPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.18: AI GRAPHICS DESIGN FULL PAGE
  // ==========================================================
  if (currentScreen === 'graphics_design') {
    return (
      <AiGraphicsDesignPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.19: DIGITAL MARKETING FULL PAGE
  // ==========================================================
  if (currentScreen === 'digital_marketing') {
    return (
      <DigitalMarketingPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.20: ALL EVENTS COMBO FULL PAGE
  // ==========================================================
  if (currentScreen === 'all_courses_combo') {
    const handleSelectComboCourse = (targetId: ComboCourseTargetId) => {
      if (targetId === 'gfh_store') {
        navigateToScreen('gfh_store');
      } else if (targetId === 'lead_generation_work') {
        navigateToScreen('work');
      } else if (
        targetId === 'sahi_al_quran' ||
        targetId === 'namaz_and_dua' ||
        targetId === 'spoken_english' ||
        targetId === 'photo_editing' ||
        targetId === 'video_editing' ||
        targetId === 'graphics_design' ||
        targetId === 'digital_marketing' ||
        targetId === 'reference_earning' ||
        targetId === 'watch_and_win'
      ) {
        navigateToScreen(targetId);
      } else {
        const matched = coursesList.find((c) => c.id === targetId);
        navigateToScreen('home');
        if (matched) {
          setSelectedCourse(matched);
        }
      }
    };

    return (
      <AllEventsComboPage
        onBack={() => navigateToScreen('home')}
        onSelectIncludedCourse={handleSelectComboCourse}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.21: REFERENCE EARNING FULL PAGE
  // ==========================================================
  if (currentScreen === 'reference_earning') {
    return (
      <ReferenceEarningPage
        onBack={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.22: WHOLESALER PARTNER FULL PAGE
  // ==========================================================
  if (currentScreen === 'wholesaler_partner') {
    return (
      <WholesalerPartnerPage
        onBack={() => navigateToScreen('home')}
        course={coursesList.find((c) => c.id === 'wholesaler_partner')}
        studentRecord={currentUserRecord}
        fallbackStudentId={userStudentId}
        fallbackStudentName={userName}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.23: SOCIAL GROWTH EARNING FULL PAGE
  // ==========================================================
  if (currentScreen === 'social_growth_earning') {
    return (
      <SocialGrowthEarningPage
        onBack={() => navigateToScreen('home')}
        course={coursesList.find((c) => c.id === 'social_growth_earning')}
        studentRecord={currentUserRecord}
        fallbackStudentId={userStudentId}
        fallbackStudentName={userName}
      />
    );
  }


  // ==========================================================
  // ROUTE 2.24: COIN PASSBOOK LEDGER FULL PAGE
  // ==========================================================
  if (currentScreen === 'passbook') {
    return (
      <CoinPassbookLedger
        userId={userUid}
        studentId={currentUserObj.studentId || (currentUserObj as any).stuId}
        initialTransactions={userTransactions}
        onClose={() => navigateToScreen('home')}
      />
    );
  }

  // ==========================================================
  // ROUTE 2.25: STUDENT WITHDRAWAL FULL PAGE
  // ==========================================================
  if (currentScreen === 'withdraw') {
    return (
      <StudentWithdrawalClean
        available={coins}
        userId={userUid}
        userName={userName}
        userPhone={userPhone}
        studentId={userStudentId}
        depositRate={appSettings?.depositRate || 10}
        onCoinsDeducted={(newCoins) => setCoins(newCoins)}
        onClose={() => navigateToScreen('home')}
        onSuccess={() => navigateToScreen('home')}
      />
    );
  }


  // ==========================================================
  // ROUTE 3: STUDENT DASHBOARD (100% Student-only, NO Admin buttons)
  // ==========================================================
  return (
    <div className="min-h-screen bg-[#0a0418] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* Top Bar with Top-Left 3-Line Hamburger Menu (NO ADMIN BUTTON) */}
        <TopBar
          coins={coins}
          soundEnabled={soundActive}
          onToggleSound={() => setSoundActive(toggleSound())}
          onOpenHamburger={() => {
            returnToHamburgerRef.current = false;
            setIsHamburgerOpen(true);
          }}
          userName={userName}
          studentId={currentUserRecord?.studentId || userStudentId || 'STU-00001'}
          phone={userPhone}
          isBanned={isBanned}
          onOpenReferTeam={() => navigateToScreen('referral')}
          onOpenProfile={() => {
            returnToHamburgerRef.current = false;
            setIsProfileOpen(true);
          }}
          onOpenPassbook={() => {
            if (!isActive) {
              showApprovalToast();
              return;
            }
            navigateToScreen('passbook');
          }}
          onOpenWithdraw={() => {
            if (!isActive) {
              showApprovalToast();
              return;
            }
            navigateToScreen('withdraw');
          }}
          onOpenManagementTeam={() => navigateToScreen('management_team')}
          onOpenHelpline={() => navigateToScreen('helpline')}
          onLogout={handleStudentLogout}
          isActive={isActive}
          onSecretAdminClick={() => {
            setAuthModalScreen('admin');
            setIsAuthModalOpen(true);
          }}
        />



      {/* Dynamic Banner (Only if active) */}
      {bannerConfig && bannerConfig.isVisible && (
        <div className="mx-4 mt-3 rounded-2xl overflow-hidden relative shadow-lg border border-slate-700">
           <img src={bannerConfig.imageUrl} alt={bannerConfig.title} className="w-full h-24 object-cover" />
           <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
             <span className="text-white font-bold text-sm">{bannerConfig.title}</span>
           </div>
        </div>
      )}

      {/* FLOATING TOAST NOTIFICATION FOR VIEW ONLY MODE */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white font-black text-xs sm:text-sm py-3 px-6 rounded-2xl shadow-2xl border-2 border-red-400 flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-200">
          <span className="text-lg">⚠️</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Student Dashboard Body */}
      <main className="main-container flex-1 mx-auto w-full">
        
        {/* RED / ORANGE ADMIN APPROVAL PENDING BANNER AT VERY TOP OF DASHBOARD */}
        {!isActive && (
          <div className="mb-4 p-4 rounded-2xl bg-gradient-to-r from-red-950/90 via-rose-900/90 to-amber-950/90 border-2 border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.3)] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in slide-in-from-top-3 duration-300">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-400/50 flex items-center justify-center text-rose-300 shrink-0 text-xl font-black animate-pulse">
                ⚠️
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-black text-rose-100 tracking-wide flex items-center gap-2">
                  <span>Admin Approval Pending</span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/30 text-rose-200 text-[10px] font-mono border border-rose-400/40 uppercase">View Only Mode</span>
                </h2>
                <p className="text-[11px] sm:text-xs text-rose-200/90 font-medium mt-0.5">
                  Your account is not approved yet. View only mode.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                const stuId = currentUserRecord?.studentId || userStudentId || 'STU-00002';
                const msg = encodeURIComponent(`Hello Admin, please activate my Student ID: ${stuId}`);
                window.open(`https://wa.me/919635181732?text=${msg}`, '_blank');
              }}
              className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] uppercase tracking-wider transition cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95"
            >
              <span>WhatsApp Admin</span>
            </button>
          </div>
        )}

        {/* Render Tab Contents */}
        {currentTab === 'home' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* TOP PROFILE CARD & REFERRAL SECTIONS */}
            <div className="space-y-4">
              {/* Welcome Section with Dynamic Background */}
              <div 
                className="banner relative w-full rounded-[20px] overflow-hidden shadow-2xl flex items-center justify-center text-center p-6 border border-slate-800"
                style={{
                  backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(${bannerUrl || 'https://images.unsplash.com/photo-1614850523296-d8c1af93d400?w=1200&auto=format&fit=crop&q=80'})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                <div className="relative z-10 animate-in fade-in zoom-in duration-500">
                  <h1 className="text-4xl sm:text-5xl font-black text-white mb-2 drop-shadow-lg tracking-tight">
                    Welcome 🤗
                  </h1>
                  <div className="flex items-center justify-center gap-2">
                    <div className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider shadow-md">
                      {userName}
                    </div>
                    <div className="px-3 py-1 rounded-full bg-slate-900/80 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold">
                      {currentUserRecord?.studentId || userStudentId || 'STU-00001'}
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: My Referrals + Training Class পাশাপাশি */}
              <div className="two-cards flex gap-2.5">
                {/* My Referrals Card */}
                <div 
                  onClick={() => {
                    if (!isActive) {
                      showApprovalToast();
                      return;
                    }
                    playSound('click');
                    navigateToScreen('referral');
                  }}
                  className="flex-1 p-3.5 sm:p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 shadow-xl transition cursor-pointer flex flex-col justify-between group relative"
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold text-base sm:text-lg group-hover:scale-105 transition shrink-0">
                        👥
                      </div>
                      <div>
                        <h3 className="font-extrabold text-white text-xs sm:text-sm group-hover:text-amber-300 transition">
                          My Referrals
                        </h3>
                      </div>
                    </div>
                    {/* Right Arrow (➡️) */}
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-white/90 group-hover:text-amber-300 group-hover:bg-slate-800 group-hover:translate-x-0.5 transition shrink-0">
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                    </div>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-400">
                    Track your leads
                  </p>
                </div>

                {/* Training Class Card (Premium Gradient) */}
                <div 
                  onClick={() => {
                    if (!isActive) {
                      showApprovalToast();
                      return;
                    }
                    playSound('click');
                    navigateToScreen('training');
                  }}
                  className="training-class-card flex-1 p-3.5 sm:p-4 rounded-3xl transition cursor-pointer flex flex-col justify-between group relative"
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="icon w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center font-bold text-base sm:text-lg group-hover:scale-105 transition shrink-0">
                        🎓
                      </div>
                      <div>
                        <h3 className="font-black text-xs sm:text-sm">
                          Training Class
                        </h3>
                      </div>
                    </div>
                    {/* Right Arrow (➡️) */}
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/20 border border-white/40 flex items-center justify-center text-white group-hover:bg-white/30 group-hover:translate-x-0.5 transition shrink-0">
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                    </div>
                  </div>
                  <p className="text-[11px] sm:text-xs font-bold">
                    3 Day Training
                  </p>
                </div>
              </div>

              {/* SECTION 3: Management Team + Helpline Navigation Cards */}
              <div className="two-cards flex gap-2.5">
                {/* Management Team Card */}
                <div
                  onClick={() => {
                    playSound('click');
                    navigateToScreen('management_team');
                  }}
                  className="flex-1 p-3.5 sm:p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 shadow-xl transition cursor-pointer flex flex-col justify-between group relative"
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center group-hover:scale-105 transition shrink-0">
                        <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-white text-xs sm:text-sm group-hover:text-amber-300 transition">
                          Management Team
                        </h3>
                      </div>
                    </div>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-white/90 group-hover:text-amber-300 group-hover:bg-slate-800 group-hover:translate-x-0.5 transition shrink-0">
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                    </div>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-400">
                    Your Sathi Captain
                  </p>
                </div>

                {/* Helpline Card */}
                <div
                  onClick={() => {
                    playSound('click');
                    navigateToScreen('helpline');
                  }}
                  className="flex-1 p-3.5 sm:p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-emerald-400/50 shadow-xl transition cursor-pointer flex flex-col justify-between group relative"
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center group-hover:scale-105 transition shrink-0">
                        <Headphones className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-white text-xs sm:text-sm group-hover:text-emerald-300 transition">
                          Helpline
                        </h3>
                      </div>
                    </div>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-800/90 border border-slate-700/80 flex items-center justify-center text-white/90 group-hover:text-emerald-300 group-hover:bg-slate-800 group-hover:translate-x-0.5 transition shrink-0">
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
                    </div>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-400">
                    Emergency &amp; CEO Support
                  </p>
                </div>
              </div>
            </div>

            {/* HOME PAGE CENTER: ALL COURSES IN A 2-COLUMN GRID LAYOUT (Visible in View Only Mode, click triggers toast) */}
            <section>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-amber-400" />
                  <h2 className="text-base sm:text-lg font-black text-white font-display">
                    {eventLabel} ({activeCourses.length}+)
                  </h2>
                  <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    2-Col Grid
                  </span>
                </div>

                <div
                  ref={categoryBarRef}
                  className="flex items-center justify-start gap-1.5 overflow-x-auto pb-1 sm:pb-0 w-full sm:w-auto"
                >
                  <button
                    type="button"
                    onClick={() => setCourseFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      courseFilter === 'all'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    {eventLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseFilter('islamic')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      courseFilter === 'islamic'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    📖 Islamic
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseFilter('freelancing')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      courseFilter === 'freelancing'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    💻 Freelancing
                  </button>
                  <button
                    type="button"
                    onClick={() => setCourseFilter('language')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      courseFilter === 'language'
                        ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    🗣️ Language
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setCourseFilter('earning');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      courseFilter === 'earning'
                        ? 'bg-[#facc15] text-slate-950 font-black shadow-md'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    🎯 Earning Work
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setCourseFilter('fashion');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      courseFilter === 'fashion'
                        ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white font-black shadow-md shadow-pink-500/25'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    👗 Fashion
                  </button>
                </div>
              </div>

              <div className="event-grid grid grid-cols-2 gap-3.5 sm:gap-4.5">
                {/* 1. FIRST POSITION: GLOBAL FASHION HOUSE EVENT CARD */}
                {(courseFilter === 'all' || courseFilter === 'earning' || courseFilter === 'fashion') && (
                  <div
                    onClick={() => {
                      playSound('click');
                      if (!isActive) {
                        showApprovalToast();
                        return;
                      }
                      navigateToScreen('gfh_store');
                    }}
                    className="event-card group relative rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-purple-950/95 via-pink-950/80 to-slate-900 border-2 border-pink-500/60 shadow-xl shadow-pink-500/20 hover:shadow-2xl hover:shadow-pink-500/40 hover:border-pink-400 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between overflow-hidden select-none"
                  >
                    {/* Background Accent glow */}
                    <div className="absolute -top-12 -right-12 w-32 h-32 bg-pink-500/20 rounded-full blur-2xl group-hover:bg-pink-400/35 transition-all duration-500 pointer-events-none" />

                    {/* Top Card Bar: Emoji Box + Badge */}
                    <div className="flex items-start justify-between gap-2 mb-3.5 relative z-10">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-pink-600 via-purple-600 to-indigo-600 border border-pink-400/60 flex items-center justify-center text-2xl sm:text-3xl shadow-lg shadow-pink-500/30 group-hover:scale-110 transition-transform overflow-hidden">
                        👗
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-pink-500 to-rose-600 shadow-md shadow-pink-500/30 flex items-center gap-1 animate-pulse">
                        <Sparkles className="w-3 h-3 text-yellow-300" />
                        <span>FASHION</span>
                      </span>
                    </div>

                    {/* Card Info: Name + Subtitle */}
                    <div className="relative z-10 mb-3.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <h3 className="font-extrabold text-sm sm:text-base text-white group-hover:text-pink-300 transition-colors font-display leading-tight">
                          Global Fashion House
                        </h3>
                        <Sparkles className="w-3.5 h-3.5 text-pink-400 flex-shrink-0" />
                      </div>
                      <p className="text-xs text-pink-100/80 leading-normal font-medium">
                        Buy trendy clothes with student discount
                      </p>
                    </div>

                    {/* Card Action Footer: "Event" label + "ENTRY" button */}
                    <div className="flex items-center justify-between pt-3 border-t border-pink-500/30 relative z-10">
                      <span className="text-[11px] font-bold text-pink-300 font-mono">
                        Event
                      </span>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 group-hover:from-pink-400 group-hover:to-purple-500 text-white text-xs font-black transition-all shadow-md group-hover:shadow-pink-500/40">
                        <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                        <span>ENTRY</span>
                      </div>
                    </div>
                  </div>
                )}
                {filteredCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    onSelect={(c) => {
                      if (!isActive) {
                        showApprovalToast();
                        return;
                      }
                      if (c.id === 'lead_generation_work') {
                        navigateToScreen('work');
                      } else if (c.id === 'watch_and_win') {
                        navigateToScreen('watch_and_win');
                      } else if (c.id === 'sahi_al_quran') {
                        navigateToScreen('sahi_al_quran');
                      } else if (c.id === 'namaz_and_dua') {
                        navigateToScreen('namaz_and_dua');
                      } else if (c.id === 'spoken_english') {
                        navigateToScreen('spoken_english');
                      } else if (c.id === 'photo_editing') {
                        navigateToScreen('photo_editing');
                      } else if (c.id === 'video_editing') {
                        navigateToScreen('video_editing');
                      } else if (c.id === 'graphics_design') {
                        navigateToScreen('graphics_design');
                      } else if (c.id === 'digital_marketing') {
                        navigateToScreen('digital_marketing');
                      } else if (c.id === 'all_courses_combo') {
                        navigateToScreen('all_courses_combo');
                      } else if (c.id === 'reference_earning') {
                        navigateToScreen('reference_earning');
                      } else if (c.id === 'wholesaler_partner') {
                        navigateToScreen('wholesaler_partner');
                      } else if (c.id === 'social_growth_earning') {
                        navigateToScreen('social_growth_earning');
                      } else {
                        setSelectedCourse(c);
                      }
                    }}
                  />
                ))}
              </div>
            </section>

          </div>
        )}

        {/* Tab 2: Explore */}
        {currentTab === 'explore' && (
          <ExploreTab
            games={activeGamesList}
            onSelectGame={(g) => {
              if (!isActive) {
                showApprovalToast();
                return;
              }
              setActiveGame(g);
            }}
            usersLeaderboard={firestoreUsers}
          />
        )}

        {/* Tab 3: Raffle */}
        {currentTab === 'raffle' && (
          <RaffleTab
            onWinVirtualCoins={() => {
              if (!isActive) {
                showApprovalToast();
                return;
              }
            }}
          />
        )}

        {/* Tab 4: Quest */}
        {currentTab === 'quest' && (
          <QuestTab
            quests={quests}
            onClaimQuest={() => {
              if (!isActive) {
                showApprovalToast();
                return;
              }
            }}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav
        currentTab={currentTab}
        onSelectTab={(tab) => {
          if (tab !== 'home' && currentTab === 'home') {
            homeScrollYRef.current =
              window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
          }
          if (tab === 'home' && currentTab !== 'home') {
            shouldRestoreHomeScrollRef.current = true;
          }
          setCurrentTab(tab);
          if (tab !== 'home') {
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
        }}
        onClaimDailyBonus={() => {
          if (!isActive) {
            showApprovalToast();
            return;
          }
          setIsBonusModalOpen(true);
        }}
        bonusAttemptsUsed={bonusAttemptsToday}
        isBonusCooldownActive={isBonusCooldownActive}
      />

      {/* Mini-Game Modal */}
      <MiniGameModal
        game={activeGame}
        isOpen={!!activeGame}
        onClose={() => setActiveGame(null)}
        userCoins={coins}
        isBanned={isBanned}
        onPlayGame={handlePlayGame}
      />

      {/* Student Hamburger Drawer (3 lines menu - NO ADMIN OPTION) */}
      <HamburgerDrawer
        isOpen={isHamburgerOpen}
        onClose={() => setIsHamburgerOpen(false)}
        user={currentUserObj}
        onOpenProfile={() => {
          returnToHamburgerRef.current = true;
          setIsProfileOpen(true);
        }}
        onOpenPassbook={() => {
          if (!isActive) {
            showApprovalToast();
            return;
          }
          navigateToScreen('passbook', { returnToHamburger: true });
        }}
        onOpenWithdraw={() => {
          if (!isActive) {
            showApprovalToast();
            return;
          }
          navigateToScreen('withdraw', { returnToHamburger: true });
        }}
        onOpenManagementTeam={() => navigateToScreen('management_team', { returnToHamburger: true })}
        onOpenHelpline={() => navigateToScreen('helpline', { returnToHamburger: true })}
        onLogout={handleStudentLogout}
      />

      {/* Hamburger Item 1: My Profile */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => {
          setIsProfileOpen(false);
          if (returnToHamburgerRef.current) {
            returnToHamburgerRef.current = false;
            setIsHamburgerOpen(true);
          }
        }}
        user={currentUserObj}
        onLogout={handleStudentLogout}
      />

      {/* Super Hard Student Bonus Game Modal */}
      <StudentBonusModal
        isOpen={isBonusModalOpen}
        onClose={() => setIsBonusModalOpen(false)}
        attemptsUsed={bonusAttemptsToday}
        cooldownUntil={bonusCooldownUntil}
        onPlayAttempt={handlePlayBonusAttempt}
      />

      {/* Course Details & Interactive Lesson Modal */}
      <CourseModal
        course={selectedCourse}
        isOpen={!!selectedCourse}
        onClose={() => setSelectedCourse(null)}
        onRewardCoins={handleRewardCoins}
        studentId={userStudentId || userUid}
      />

      {/* Global Fashion Control ID Login Modal */}
      <GlobalFashionControlAuth
        isOpen={isControlAuthOpen && !isControlLoggedIn}
        onClose={() => setIsControlAuthOpen(false)}
        onLoginSuccess={() => setIsControlLoggedIn(true)}
      />
    </div>
  );
  };

  return (
    <>
      {renderActiveRoute()}
      {exitHintMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[120] bg-slate-900/95 text-white border border-slate-700/80 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold whitespace-nowrap pointer-events-none">
          {exitHintMessage}
        </div>
      )}
    </>
  );
}
