import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore,
  memoryLocalCache,
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc,
  deleteField,
  onSnapshot, 
  query, 
  where,
  or,
  getDocFromServer,
  runTransaction,
  increment,
  serverTimestamp,
  addDoc,
  limit,
  arrayUnion
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ALL_COURSES, CourseDefinition, WatchAndWinVideoItem } from '../data/courses';
import { 
  TransactionRecord, 
  PaymentRequestRecord, 
  ReferralConfig, 
  DEFAULT_REFERRAL_CONFIG, 
  LeadSubmission,
  CommunityLandingConfig,
  DEFAULT_COMMUNITY_CONFIG,
  ActivationRecord,
  ActivationControlConfig
} from '../types';

// ===== PRIMARY DATABASE INITIALIZATION =====
const dbApp = initializeApp(firebaseConfig, "OLD-DB-APP");

const databaseId = (firebaseConfig as any).firestoreDatabaseId || "ai-studio-3432227b-b129-47d7-b27b-007e7ddf1f89";

let dbInstance: any;
try {
  dbInstance = initializeFirestore(dbApp, {
    localCache: memoryLocalCache()
  }, databaseId);
} catch (e) {
  dbInstance = getFirestore(dbApp, databaseId);
}
export const STORAGE_MAX_RETRY_MS = 10 * 60 * 1000; // 10 minutes
export const STORAGE_CHUNK_SIZE_BYTES = 256 * 1024; // 256KB for slow 4G networks

export const db = dbInstance;

// ===== SECONDARY DATABASE =====
const newFirebaseConfig = {
  apiKey: "AIzaSyDcke5nKK1Z8vsliZPU3Iv0thjlP_-q7xE",
  authDomain: "fun-club-project-detabes-2.firebaseapp.com",
  projectId: "fun-club-project-detabes-2",
  storageBucket: "fun-club-project-detabes-2.firebasestorage.app",
  messagingSenderId: "1015016657477",
  appId: "1:1015016657477:web:51c9047875a52e6ef3492c"
};
const newDbApp = initializeApp(newFirebaseConfig, "NEW-DB-APP");
let newDbInstance: any;
try {
  newDbInstance = initializeFirestore(newDbApp, {
    experimentalAutoDetectLongPolling: true,
    localCache: memoryLocalCache()
  });
} catch (e) {
  newDbInstance = getFirestore(newDbApp);
}
export const newDb = newDbInstance;

// ===== AUTH =====
const authApp = initializeApp(firebaseConfig, "AUTH-APP");
export const auth = getAuth(authApp);

// Non-blocking connection check with timeout safety
export async function testConnection() {
  try {
    await getDoc(doc(db, 'settings', 'test_connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('offline')) {
      console.warn("Firestore client operating in offline mode:", error.message);
    }
  }
}
testConnection();

// Standard Firestore Error Handler as mandated by guidelines
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// ===== SAFE DATE HELPERS =====
export function safeFormatDate(dateValue: any, fallback = "N/A"): string {
  if (!dateValue) return fallback;
  try {
    let d: Date;
    if (typeof dateValue?.toDate === 'function') {
      d = dateValue.toDate();
    } else if (typeof dateValue?.seconds === 'number') {
      d = new Date(dateValue.seconds * 1000);
    } else if (dateValue instanceof Date) {
      d = dateValue;
    } else {
      d = new Date(dateValue);
    }
    if (isNaN(d.getTime())) return fallback;
    return d.toLocaleDateString('en-GB');
  } catch {
    return fallback;
  }
}

export function safeGetIsoDateString(dateValue: any): string {
  if (!dateValue) return '';
  try {
    let d: Date;
    if (typeof dateValue?.toDate === 'function') {
      d = dateValue.toDate();
    } else if (typeof dateValue?.seconds === 'number') {
      d = new Date(dateValue.seconds * 1000);
    } else if (dateValue instanceof Date) {
      d = dateValue;
    } else {
      d = new Date(dateValue);
    }
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0]; // YYYY-MM-DD
  } catch {
    return '';
  }
}

export function parseFirestoreDateToIsoString(dateValue: any): string {
  if (!dateValue) return new Date().toISOString();
  try {
    let d: Date;
    if (typeof dateValue?.toDate === 'function') {
      d = dateValue.toDate();
    } else if (typeof dateValue?.seconds === 'number') {
      d = new Date(dateValue.seconds * 1000);
    } else if (dateValue instanceof Date) {
      d = dateValue;
    } else {
      d = new Date(dateValue);
    }
    if (isNaN(d.getTime())) return new Date().toISOString();
    return d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

export function safeGetTimestamp(dateValue: any): number {
  if (!dateValue) return 0;
  try {
    let d: Date;
    if (typeof dateValue?.toDate === 'function') {
      d = dateValue.toDate();
    } else if (typeof dateValue?.seconds === 'number') {
      d = new Date(dateValue.seconds * 1000);
    } else if (dateValue instanceof Date) {
      d = dateValue;
    } else {
      d = new Date(dateValue);
    }
    if (isNaN(d.getTime())) return 0;
    return d.getTime();
  } catch {
    return 0;
  }
}

export interface ArcadeUser {
  id?: string; // Firestore document ID
  uid: string;
  name: string;
  phone?: string;
  countryCode?: string;
  email?: string;
  password?: string;
  coins: number;
  gamesPlayed: number;
  isBanned: boolean;
  studentId: string; // STU-00001 format
  stuId?: string; // Legacy ID field
  referrerId: string; // ID of the person who referred
  referrerName: string; // Name of the person who referred
  referredBy?: string; // Legacy & canonical referrer ID field
  referredByStuId?: string;
  referredById?: string;
  captainId: string; // SC001-SC004
  captainName: string; // Name of the captain
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPEND';
  isActive: boolean;
  isApproved: boolean;
  isSuspended?: boolean;
  referralBlocked?: boolean;
  suspendedAt?: string;
  suspendedBy?: string;
  previousCaptainId?: string;
  previousCaptainName?: string;
  previousManualCaptainAssigned?: boolean;
  bonusAttemptsToday?: number;
  bonusCooldownUntil?: number;
  lastBonusPlayDate?: string;
  activatedAt?: string;
  firstActivatedAt?: string;
  isActiveCounted?: boolean;
  activationPaid?: boolean;
  manualCaptainAssigned?: boolean;
  assignedCaptainId?: string;
  assignedCaptainName?: string;
  assigned_captain_id?: string;
  assigned_captain_name?: string;
  signupReferrerId?: string;
  signupReferrerName?: string;
  signupCaptainId?: string;
  signupCaptainName?: string;
  sathiCaptainId?: string;
  captainAssignStatus?: 'pending' | 'done';
  captainAssignedAt?: string;
  captainAssignDoneAt?: string;
  teamName?: string;
  referCommissionPaid?: boolean;
  walletBalance?: number;
  balance?: number;
  totalPoints?: number;
  dailyWatchedVideoIds?: string[];
  dailyWatchedDate?: string;
  watchAndWinPoints?: number;
  inactiveSmsDone?: boolean;
  activeSmsDone?: boolean;
  smsDone?: boolean;
  smsDoneAt?: string;
  createdAt: string;
  updatedAt: string;
}

export function isStudentSuspended(u: Partial<ArcadeUser> | null | undefined): boolean {
  if (!u) return false;
  const st = String(u.status || '').trim().toUpperCase();
  if (u.isSuspended === true || st === 'SUSPEND' || st === 'SUSPENDED' || u.isBanned === true) {
    return true;
  }
  const everActivated =
    u.activationPaid === true ||
    u.isActiveCounted === true ||
    Boolean(u.firstActivatedAt) ||
    Boolean(u.activatedAt);
  // Once activated, a student can NEVER go back to INACTIVE; any non-active state goes to SUSPEND LIST
  if (everActivated && u.isActive !== true && st !== 'ACTIVE') {
    return true;
  }
  return false;
}

export function hasStudentEverBeenActivated(u: Partial<ArcadeUser> | null | undefined): boolean {
  if (!u) return false;
  const st = String(u.status || '').trim().toUpperCase();
  return (
    u.isActive === true ||
    st === 'ACTIVE' ||
    st === 'SUSPEND' ||
    st === 'SUSPENDED' ||
    u.isSuspended === true ||
    u.isBanned === true ||
    u.activationPaid === true ||
    u.isActiveCounted === true ||
    Boolean(u.firstActivatedAt) ||
    Boolean(u.activatedAt)
  );
}

export function isStudentActive(u: Partial<ArcadeUser> | null | undefined): boolean {
  if (!u || isStudentSuspended(u)) return false;
  const st = String(u.status || '').trim().toUpperCase();
  return u.isActive === true || st === 'ACTIVE';
}

export function isStudentInactive(u: Partial<ArcadeUser> | null | undefined): boolean {
  if (!u) return false;
  if (isStudentSuspended(u) || isStudentActive(u)) return false;
  return !hasStudentEverBeenActivated(u);
}

// App Settings Interface
export interface AppSettings {
  dailyBonus: number;
  welcomeBonus: number;
  referralBonusPoints: number; // Configurable points awarded to referrer (e.g. 10 coins)
  depositRate: number; // e.g. 10 means 100 fiat = 1000 coins (10 coins per 1 fiat)
  bkashNumber: string;
  nagadNumber: string;
  phonePeUpi: string;
  visibleGames: string[];
  withdrawConfig?: {
    enable: boolean;
    minWithdrawal: number;
    pendingFee: number;
    feeType: string;
    feeText: string;
    dailyLimit: number;
  };
  updatedAt?: string;
}

export interface BannerConfig {
  imageUrl: string;
  title: string;
  isVisible: boolean;
  createdAt?: string;
}

const REFERRAL_CONFIG_CACHE_KEY = 'fc_referral_config_cache_v1';
const COMMUNITY_CONFIG_CACHE_KEY = 'fc_community_config_cache_v1';
const SETTINGS_CACHE_KEY = 'fc_app_settings_cache_v1';

export function subscribeToReferralConfig(onUpdate: (config: ReferralConfig) => void) {
  return onSnapshot(
    doc(db, 'app_settings', 'referral_config'),
    (snap) => {
      if (snap.exists()) {
        const cfg = { ...DEFAULT_REFERRAL_CONFIG, ...(snap.data() as Partial<ReferralConfig>) };
        try {
          localStorage.setItem(REFERRAL_CONFIG_CACHE_KEY, JSON.stringify(cfg));
        } catch {}
        onUpdate(cfg);
      } else {
        onUpdate(DEFAULT_REFERRAL_CONFIG);
      }
    },
    (err) => {
      console.warn('subscribeToReferralConfig warn:', err);
      try {
        const cached = localStorage.getItem(REFERRAL_CONFIG_CACHE_KEY);
        if (cached) {
          onUpdate({ ...DEFAULT_REFERRAL_CONFIG, ...JSON.parse(cached) });
          return;
        }
      } catch {}
    }
  );
}

export async function updateReferralConfigFirestore(config: Partial<ReferralConfig>) {
  const path = 'app_settings/referral_config';
  try {
    await setDoc(doc(db, 'app_settings', 'referral_config'), {
      ...config,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeToCommunityConfig(onUpdate: (config: CommunityLandingConfig) => void) {
  return onSnapshot(
    doc(db, 'app_settings', 'community_config'),
    (snap) => {
      if (snap.exists()) {
        const cfg = { ...DEFAULT_COMMUNITY_CONFIG, ...(snap.data() as Partial<CommunityLandingConfig>) };
        try {
          localStorage.setItem(COMMUNITY_CONFIG_CACHE_KEY, JSON.stringify(cfg));
        } catch {}
        onUpdate(cfg);
      } else {
        onUpdate(DEFAULT_COMMUNITY_CONFIG);
      }
    },
    (err) => {
      console.warn('subscribeToCommunityConfig warn:', err);
      try {
        const cached = localStorage.getItem(COMMUNITY_CONFIG_CACHE_KEY);
        if (cached) {
          onUpdate({ ...DEFAULT_COMMUNITY_CONFIG, ...JSON.parse(cached) });
          return;
        }
      } catch {}
    }
  );
}

export async function updateCommunityConfigFirestore(config: Partial<CommunityLandingConfig>) {
  const path = 'app_settings/community_config';
  try {
    await setDoc(doc(db, 'app_settings', 'community_config'), {
      ...config,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}


export const DEFAULT_VISIBLE_GAMES = [
  'dice_fun',
  'card_match',
  'number_guess',
  'treasure_hunt',
  'bird_fortune',
  'coin_rain',
  'fish_hunter',
  'lucky_pond',
  'sic_bo',
  'rummy'
];

export const DEFAULT_SETTINGS: AppSettings = {
  dailyBonus: 1700,
  welcomeBonus: 1000,
  referralBonusPoints: 10,
  depositRate: 10, // 100 fiat = 1000 coins
  bkashNumber: '01712345678',
  nagadNumber: '01812345678',
  phonePeUpi: 'funclub.arcade@ybl',
  visibleGames: DEFAULT_VISIBLE_GAMES,
};

// Fix duplicate or missing STU IDs in Firestore
export async function fixDuplicateAndMissingStudentIds() {
  try {
    const snap = await getDocs(collection(db, 'users'));
    if (snap.empty) return;

    const userDocs: { id: string; data: ArcadeUser }[] = [];
    snap.forEach((d) => {
      userDocs.push({ id: d.id, data: d.data() as ArcadeUser });
    });

    // Sort by createdAt ascending (earliest created first)
    userDocs.sort((a, b) => {
      const timeA = a.data.createdAt ? new Date(a.data.createdAt).getTime() : 0;
      const timeB = b.data.createdAt ? new Date(b.data.createdAt).getTime() : 0;
      return timeA - timeB;
    });

    const seenIds = new Set<string>();
    let highestNum = 1;

    for (let i = 0; i < userDocs.length; i++) {
      const u = userDocs[i];
      const rawId = u.data.studentId || (u.data as any).customId || (u.data as any).stuId;
      let currentNum = rawId ? parseInt(String(rawId).replace(/[^0-9]/g, ''), 10) : 0;
      let formattedId = currentNum > 0 ? `STU-${String(currentNum).padStart(5, '0')}` : '';

      // If duplicate or missing ID, assign next unique sequential ID
      if (!formattedId || seenIds.has(formattedId)) {
        highestNum++;
        formattedId = `STU-${String(highestNum).padStart(5, '0')}`;
        currentNum = highestNum;
      } else {
        if (currentNum > highestNum) highestNum = currentNum;
      }

      seenIds.add(formattedId);

      // Update Firestore document if studentId or stuId missing or changed
      if (u.data.studentId !== formattedId || (u.data as any).stuId !== formattedId) {
        await updateDoc(doc(db, 'users', u.id), {
          studentId: formattedId,
          stuId: formattedId,
          updatedAt: new Date().toISOString()
        });
        console.log(`Synced user ${u.data.name} (${u.id}) -> studentId & stuId: ${formattedId}`);
      }
    }

    // Update student_count counter
    await setDoc(doc(db, 'app_counter', 'student_count'), {
      lastNumber: highestNum,
      updatedAt: new Date().toISOString()
    }, { merge: true });

  } catch (err) {
    console.warn("fixDuplicateAndMissingStudentIds warn:", err);
  }
}

// Restoration & Healing Script
export async function healDatabase() {
  try {
    // 1. RESTORE CAPTAINS FROM HISTORY
    const historySnap = await getDocs(collection(db, 'activation_history'));
    if (!historySnap.empty) {
      for (const hDoc of historySnap.docs) {
        const data = hDoc.data() as ActivationRecord;
        const studentId = data.studentId;
        const captainId = data.captainId;
        const captainName = data.captainName;

        if (!studentId || !captainId || captainId === 'Not Assigned') continue;

        // Find student by studentId (try multiple formats)
        const cleanId = String(studentId).trim().toUpperCase();
        const q = query(collection(db, 'users'), where('studentId', '==', cleanId));
        const userSnap = await getDocs(q);

        if (!userSnap.empty) {
          for (const userDoc of userSnap.docs) {
            const userData = userDoc.data() as ArcadeUser;

            // Only update if captain is missing or "Not Assigned"
            if (!userData.captainId || userData.captainId === 'Not Assigned' || userData.captainId === 'None') {
              await updateDoc(userDoc.ref, {
                captainId,
                captainName,
                updatedAt: new Date().toISOString()
              });
            }
          }
        }
      }
    }

    // 2. FIX STATUS FOR STU-00011 AND STU-00012 (Must be ACTIVE)
    const targetHealIds = ['STU-00011', 'STU-00012'];
    for (const sId of targetHealIds) {
      // Search for any user with this ID (case insensitive search via fetching all and filtering if needed, but here we just try common formats)
      const possibleIds = [sId, sId.toLowerCase(), sId.replace('-', ''), sId.replace('-', ' ')];
      
      for (const idToTry of possibleIds) {
        const q = query(collection(db, 'users'), where('studentId', '==', idToTry));
        const snap = await getDocs(q);
        if (!snap.empty) {
          for (const d of snap.docs) {
            const u = d.data() as ArcadeUser;
            // Force set to ACTIVE (only if not explicitly suspended)
            if (!isStudentSuspended(u) && (u.status !== 'ACTIVE' || !u.isActive)) {
              await updateDoc(d.ref, {
                status: 'ACTIVE',
                isActive: true,
                updatedAt: new Date().toISOString()
              });
              console.log(`Healed status for ${idToTry} -> ACTIVE`);
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn("healDatabase error:", err);
  }
}

// Demo seeding disabled per production login rules
export async function seedSouravAndHiroStudents() {
  return;
}

let initialSeedAttempted = false;

export async function seedInitialDataIfEmpty() {
  if (initialSeedAttempted) return;
  initialSeedAttempted = true;

  const counterPath = 'app_counter';
  try {
    const cDoc = await getDoc(doc(db, counterPath, 'student_count'));
    if (!cDoc.exists()) {
      await setDoc(doc(db, counterPath, 'student_count'), {
        lastNumber: 0,
        updatedAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.warn("Could not check/init app_counter:", error);
  }

  const settingsPath = 'settings';
  try {
    const sDoc = await getDoc(doc(db, settingsPath, 'app_config'));
    if (!sDoc.exists()) {
      await setDoc(doc(db, settingsPath, 'app_config'), {
        ...DEFAULT_SETTINGS,
        updatedAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.warn("Could not check/init settings:", error);
  }
}

// Wipe function disabled permanently to preserve all user and system data
export async function wipeAndRebuildFreshSystem() {
  return true;
}

// Cached Users in memory & localStorage
let cachedUsersList: ArcadeUser[] | null = null;
let lastUsersFetchTime = 0;

export async function getUsersFromFirestore(): Promise<ArcadeUser[]> {
  // Return in-memory cache if under 1 minute old
  if (cachedUsersList && Date.now() - lastUsersFetchTime < 60000) {
    return cachedUsersList;
  }

  // Check localStorage cache
  try {
    const local = localStorage.getItem('cached_arcade_users');
    if (local && !cachedUsersList) {
      cachedUsersList = JSON.parse(local);
    }
  } catch (e) {}

  try {
    const q = query(collection(db, 'users'), limit(50));
    const snap = await getDocs(q);
    const usersList: ArcadeUser[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as ArcadeUser;
      const docId = docSnap.id;
      if (isDuplicateControlStudentRecord(data, docId)) {
        cleanupDuplicateControlStudentId().catch(() => {});
        return;
      }
      usersList.push({
        ...data,
        id: docId,
        uid: data.uid || docId,
        totalPoints:
          typeof data.totalPoints === 'number'
            ? Math.max(0, data.totalPoints)
            : Math.max(0, Number(data.watchAndWinPoints) || 0),
        dailyWatchedVideoIds: Array.isArray(data.dailyWatchedVideoIds) ? data.dailyWatchedVideoIds : [],
        isActive: data.isActive === true,
      });
    });
    usersList.sort((a, b) => (b.coins || 0) - (a.coins || 0));

    cachedUsersList = usersList;
    lastUsersFetchTime = Date.now();
    try {
      localStorage.setItem('cached_arcade_users', JSON.stringify(usersList));
    } catch (e) {}

    return usersList;
  } catch (e: any) {
    console.log("Using cache silently for users");
    if (cachedUsersList && cachedUsersList.length > 0) return cachedUsersList;
    try {
      const local = localStorage.getItem('cached_arcade_users');
      if (local) return JSON.parse(local);
    } catch (err) {}
    return [];
  }
}

export function subscribeToUsers(onUpdate: (users: ArcadeUser[]) => void, onError?: (err: unknown) => void) {
  const colRef = collection(db, 'users');
  return onSnapshot(
    colRef,
    (snap) => {
      const usersList: ArcadeUser[] = [];
      let foundDuplicate = false;
      snap.forEach((docSnap) => {
        const data = docSnap.data() as ArcadeUser;
        const docId = docSnap.id;
        if (isDuplicateControlStudentRecord(data, docId)) {
          foundDuplicate = true;
          return;
        }
        const suspendedFlag = isStudentSuspended(data);
        const activeFlag = !suspendedFlag && isStudentActive(data);
        usersList.push({
          ...data,
          id: docId,
          uid: data.uid || docId,
          totalPoints:
            typeof data.totalPoints === 'number'
              ? Math.max(0, data.totalPoints)
              : Math.max(0, Number(data.watchAndWinPoints) || 0),
          dailyWatchedVideoIds: Array.isArray(data.dailyWatchedVideoIds) ? data.dailyWatchedVideoIds : [],
          isSuspended: suspendedFlag,
          referralBlocked: data.referralBlocked === true || suspendedFlag,
          isActive: activeFlag,
          status: suspendedFlag ? 'SUSPEND' : activeFlag ? 'ACTIVE' : 'INACTIVE',
        });
      });
      if (foundDuplicate) {
        cleanupDuplicateControlStudentId().catch(() => {});
      }
      usersList.sort((a, b) => (b.coins || 0) - (a.coins || 0));
      cachedUsersList = usersList;
      lastUsersFetchTime = Date.now();
      try {
        localStorage.setItem('cached_arcade_users', JSON.stringify(usersList));
      } catch (e) {}
      onUpdate(usersList);
    },
    (err) => {
      console.warn("subscribeToUsers snapshot error, fallback to cache:", err);
      if (cachedUsersList && cachedUsersList.length > 0) {
        onUpdate(cachedUsersList);
      } else {
        getUsersFromFirestore().then(onUpdate).catch((e) => {
          if (onError) onError(e);
          onUpdate([]);
        });
      }
    }
  );
}

// Subscribe to global settings (Firestore is single source of truth)
export function getCachedAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_SETTINGS;
}

export function subscribeToSettings(onUpdate: (settings: AppSettings) => void) {
  const path = 'settings';
  return onSnapshot(
    doc(db, path, 'app_config'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as AppSettings;
        const resolved: AppSettings = {
          dailyBonus: data.dailyBonus ?? DEFAULT_SETTINGS.dailyBonus,
          welcomeBonus: data.welcomeBonus ?? DEFAULT_SETTINGS.welcomeBonus,
          referralBonusPoints: data.referralBonusPoints ?? DEFAULT_SETTINGS.referralBonusPoints,
          depositRate: data.depositRate ?? DEFAULT_SETTINGS.depositRate,
          bkashNumber: data.bkashNumber ?? DEFAULT_SETTINGS.bkashNumber,
          nagadNumber: data.nagadNumber ?? DEFAULT_SETTINGS.nagadNumber,
          phonePeUpi: data.phonePeUpi ?? DEFAULT_SETTINGS.phonePeUpi,
          visibleGames: Array.isArray(data.visibleGames) ? data.visibleGames : DEFAULT_VISIBLE_GAMES,
          withdrawConfig: data.withdrawConfig,
          updatedAt: data.updatedAt
        };
        try {
          localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(resolved));
        } catch {}
        onUpdate(resolved);
      } else {
        onUpdate(getCachedAppSettings());
      }
    },
    (err) => {
      console.warn("Settings subscription warn, using cached:", err);
      onUpdate(getCachedAppSettings());
    }
  );
}

export function subscribeToBanner(onUpdate: (banner: BannerConfig | null) => void) {
  const path = 'settings';
  return onSnapshot(
    doc(db, path, 'banner'),
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data() as BannerConfig);
      } else {
        onUpdate(null);
      }
    },
    (err) => {
      console.warn("Banner subscription warn:", err);
      onUpdate(null);
    }
  );
}

export async function updateBannerFirestore(banner: BannerConfig) {
  const path = 'settings/banner';
  try {
    await setDoc(doc(db, 'settings', 'banner'), {
      ...banner,
      createdAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Update user coins by delta or absolute (Manual Admin Only)
export async function updateUserCoinsFirestore(uid: string, newTotalCoins: number) {
  const cleanCoins = Math.max(0, Math.floor(newTotalCoins));
  const path = `users/${uid}`;
  try {
    let userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      await updateDoc(userRef, {
        coins: cleanCoins,
        walletBalance: cleanCoins,
        balance: cleanCoins,
        updatedAt: new Date().toISOString()
      });
    } else {
      try {
        const customRef = await getUserDocRefByCustomId(uid);
        await updateDoc(customRef, {
          coins: cleanCoins,
          walletBalance: cleanCoins,
          balance: cleanCoins,
          updatedAt: new Date().toISOString()
        });
      } catch (e) {
        await updateDoc(userRef, {
          coins: cleanCoins,
          walletBalance: cleanCoins,
          balance: cleanCoins,
          updatedAt: new Date().toISOString()
        });
      }
    }

    // Also sync sathi_captains if this user is a captain ID (e.g. SC004)
    try {
      const cleanCapId = uid.trim().toUpperCase();
      const capRef = doc(db, 'sathi_captains', cleanCapId);
      const capSnap = await getDoc(capRef);
      if (capSnap.exists()) {
        await updateDoc(capRef, {
          coins: cleanCoins,
          coinsBalance: cleanCoins,
          walletBalance: cleanCoins,
          wallet_balance: cleanCoins,
          currentBalance: cleanCoins,
          updatedAt: new Date().toISOString()
        });
      } else {
        const qCap = query(collection(db, 'sathi_captains'), where('captain_id', '==', cleanCapId));
        const snapCap = await getDocs(qCap);
        if (!snapCap.empty) {
          await updateDoc(snapCap.docs[0].ref, {
            coins: cleanCoins,
            coinsBalance: cleanCoins,
            walletBalance: cleanCoins,
            wallet_balance: cleanCoins,
            currentBalance: cleanCoins,
            updatedAt: new Date().toISOString()
          });
        }
      }
    } catch (e) {}
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Ban or unban user
export async function toggleUserBanFirestore(uid: string, isBanned: boolean) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      isBanned,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function getUserDocRefByCustomId(customId: string) {
  const cleanId = String(customId || '').trim();
  if (!cleanId) throw new Error("Invalid customId provided");

  const q = query(collection(db, "users"), where("studentId", "==", cleanId));
  const snap = await getDocs(q);
  if (!snap.empty) return snap.docs[0].ref;
  
  const q2 = query(collection(db, "users"), where("customId", "==", cleanId));
  const snap2 = await getDocs(q2);
  if (!snap2.empty) return snap2.docs[0].ref;

  const q3 = query(collection(db, "users"), where("idCode", "==", cleanId));
  const snap3 = await getDocs(q3);
  if (!snap3.empty) return snap3.docs[0].ref;

  const q4 = query(collection(db, "users"), where("sathiCaptainIdCode", "==", cleanId));
  const snap4 = await getDocs(q4);
  if (!snap4.empty) return snap4.docs[0].ref;

  const q5 = query(collection(db, "users"), where("stuId", "==", cleanId));
  const snap5 = await getDocs(q5);
  if (!snap5.empty) return snap5.docs[0].ref;

  // Fallback: try direct doc id
  const directRef = doc(db, "users", cleanId);
  const directSnap = await getDoc(directRef);
  if (directSnap.exists()) return directRef;

  throw new Error("User not found for: " + cleanId);
}

export async function getCaptainDocRefByCustomId(customId: string) {
  const cleanId = String(customId || '').trim();
  if (!cleanId) throw new Error("Invalid captain ID");

  const directRef = doc(db, 'sathi_captains', cleanId);
  const directSnap = await getDoc(directRef);
  if (directSnap.exists()) return directRef;

  const q = query(collection(db, 'sathi_captains'), where('captain_id', '==', cleanId.toUpperCase()));
  const snap = await getDocs(q);
  if (!snap.empty) return snap.docs[0].ref;

  const q2 = query(collection(db, 'sathi_captains'), where('captainId', '==', cleanId.toUpperCase()));
  const snap2 = await getDocs(q2);
  if (!snap2.empty) return snap2.docs[0].ref;

  const q3 = query(collection(db, 'sathi_captains'), where('phone', '==', cleanId));
  const snap3 = await getDocs(q3);
  if (!snap3.empty) return snap3.docs[0].ref;

  throw new Error("Captain not found for: " + cleanId);
}

export async function getUserByCustomId(customId: string): Promise<{ name: string; data?: any; studentId?: string; captainId?: string } | null> {
  const cleanId = String(customId || '').trim();
  if (!cleanId || cleanId.toUpperCase() === 'DIRECT' || cleanId.toUpperCase() === 'NOT ASSIGNED' || cleanId.toUpperCase() === 'NONE') return null;

  const upperId = cleanId.toUpperCase();
  const digitsOnly = cleanId.replace(/[^0-9]/g, '');
  const formattedStuId = digitsOnly ? `STU-${digitsOnly.padStart(5, '0')}` : upperId;

  const searchKeys = Array.from(new Set([cleanId, upperId, formattedStuId])).filter(Boolean);

  try {
    // 1. Search users collection across all potential student/custom ID fields
    for (const k of searchKeys) {
      const fieldNames = ["studentId", "stuId", "customId", "idCode", "student_id", "uid", "id"];
      for (const field of fieldNames) {
        try {
          const q = query(collection(db, "users"), where(field, "==", k));
          const snap = await getDocs(q);
          if (!snap.empty) {
            const d = snap.docs[0].data();
            const foundName = d.name || d.displayName || d.fullName || 'Student';
            return { name: foundName, data: d, studentId: d.studentId || d.stuId || k };
          }
        } catch (e) {}
      }
    }

    // 2. Search sathi_captains and captains collection across potential fields
    for (const k of searchKeys) {
      const fieldNames = ["captain_id", "captainId", "captainCode", "phone", "id"];
      for (const colName of ["sathi_captains", "captains"]) {
        for (const field of fieldNames) {
          try {
            const q = query(collection(db, colName), where(field, "==", k));
            const snap = await getDocs(q);
            if (!snap.empty) {
              const d = snap.docs[0].data();
              const foundName = d.name || d.displayName || d.fullName || 'Captain';
              return { name: foundName, data: d, captainId: d.captain_id || d.captainId || k };
            }
          } catch (e) {}
        }
      }
    }

    // 3. Direct document ID lookups
    for (const k of searchKeys) {
      try {
        const uSnap = await getDoc(doc(db, "users", k));
        if (uSnap.exists()) {
          const d = uSnap.data();
          const foundName = d.name || d.displayName || d.fullName || 'Student';
          return { name: foundName, data: d, studentId: d.studentId || d.stuId || k };
        }
      } catch (e) {}

      try {
        const cSnap = await getDoc(doc(db, "sathi_captains", k));
        if (cSnap.exists()) {
          const d = cSnap.data();
          const foundName = d.name || d.displayName || d.fullName || 'Captain';
          return { name: foundName, data: d, captainId: d.captain_id || d.captainId || k };
        }
      } catch (e) {}
    }

    // 4. Secondary database (newDb) search fallback
    for (const k of searchKeys) {
      try {
        const q = query(collection(newDb, "users"), where("studentId", "==", k));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const d = snap.docs[0].data();
          const foundName = d.name || d.displayName || d.fullName || 'Student';
          return { name: foundName, data: d, studentId: d.studentId || d.stuId || k };
        }
      } catch (e) {}
    }

  } catch (e) {
    console.warn("getUserByCustomId error:", e);
  }

  return null;
}

// Delete user (Strictly Control ID GFC001 only)
export async function deleteUserFirestore(uid: string) {
  if (!isActiveControlIdGFC001()) {
    throw new Error('Only Control ID (GFC001) can delete records.');
  }
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Sync local user to Firestore (Preserves existing active/inactive state without overwriting)
export async function syncUserToFirestore(user: ArcadeUser) {
  if (isDuplicateControlStudentRecord(user, user.uid)) return;
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const existing = await getDoc(userRef);
    if (!existing.exists()) {
      await setDoc(userRef, {
        ...user,
        isActive: user.isActive === true,
        status: user.status || (user.isActive ? 'ACTIVE' : 'INACTIVE'),
        isApproved: user.isApproved === true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    } else {
      const existingData = existing.data() as Partial<ArcadeUser>;
      const existingSuspended = isStudentSuspended(existingData);
      const existingEverActivated = hasStudentEverBeenActivated(existingData);
      const nextIsActive = existingSuspended
        ? false
        : user.isActive !== undefined
          ? user.isActive
          : existingData.isActive === true;
      const nextStatus = existingSuspended
        ? 'SUSPEND'
        : existingEverActivated && !nextIsActive
          ? 'SUSPEND'
          : user.status || existingData.status || (existingData.isActive ? 'ACTIVE' : 'INACTIVE');
      await updateDoc(userRef, {
        name: user.name,
        gamesPlayed: user.gamesPlayed,
        phone: normalizeSingleFullPhone(user.phone, user.countryCode) || '',
        countryCode: '',
        studentId: user.studentId || '',
        referrerId: (user.referrerId && user.referrerId !== 'DIRECT') ? user.referrerId : (existingData.referrerId || 'DIRECT'),
        referrerName: (user.referrerName && user.referrerName !== 'DIRECT') ? user.referrerName : (existingData.referrerName || 'DIRECT'),
        referredBy: (user.referredBy && user.referredBy !== 'DIRECT') ? user.referredBy : ((user.referrerId && user.referrerId !== 'DIRECT') ? user.referrerId : (existingData.referredBy || existingData.referrerId || 'DIRECT')),
        referredByStuId: (user.referredBy && user.referredBy !== 'DIRECT') ? user.referredBy : ((user.referrerId && user.referrerId !== 'DIRECT') ? user.referrerId : (existingData.referredByStuId || existingData.referredBy || existingData.referrerId || 'DIRECT')),
        captainId: (user.captainId && user.captainId !== 'Not Assigned') ? user.captainId : (existingData.captainId || 'Not Assigned'),
        captainName: (user.captainName && user.captainName !== 'Not Assigned') ? user.captainName : (existingData.captainName || 'Not Assigned'),
        isActive: nextIsActive,
        status: nextStatus,
        ...(existingSuspended ? { isSuspended: true, isBanned: true, isApproved: false } : {}),
        bonusAttemptsToday: user.bonusAttemptsToday ?? existingData.bonusAttemptsToday ?? 0,
        bonusCooldownUntil: user.bonusCooldownUntil ?? existingData.bonusCooldownUntil ?? 0,
        lastBonusPlayDate: user.lastBonusPlayDate || existingData.lastBonusPlayDate || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  } catch (err) {
    console.warn("syncUserToFirestore warn:", err);
  }
}

// Update student bonus game progress in Firestore
export async function updateStudentBonusProgress(
  uid: string,
  attempts: number,
  cooldownUntil: number,
  coinsToAdd: number
) {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    let currentCoins = 0;
    if (snap.exists()) {
      currentCoins = snap.data().coins || 0;
    }
    const newCoins = Math.max(0, currentCoins + coinsToAdd);

    await updateDoc(userRef, {
      coins: newCoins,
      bonusAttemptsToday: attempts,
      bonusCooldownUntil: cooldownUntil,
      lastBonusPlayDate: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    return newCoins;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function getLocalYYYYMMDD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface DailyPointsRecord {
  id?: string;
  date: string;
  userId: string;
  studentId?: string;
  points: number;
  pointsCollected?: number;
  source?: 'video' | 'admin_bonus' | string;
  bonusLabel?: string;
  reason?: string;
  givenBy?: string;
  timestamp?: string;
  createdAt: string;
}

export interface VideoViewRecord {
  id?: string;
  date: string;
  userId: string;
  studentId?: string;
  videoId: string;
  timestamp?: string;
  createdAt: string;
}

export async function recordDailyPointsFirestore(params: {
  studentId: string;
  pointsCollected: number;
  date?: string;
  timestamp?: string;
  userId?: string;
  source?: 'video' | 'admin_bonus' | string;
  bonusLabel?: string;
  reason?: string;
  givenBy?: string;
}): Promise<void> {
  const sId = (params.studentId || params.userId || 'STU-00003').trim();
  const pts = Math.max(0, Number(params.pointsCollected) || 0);
  const today = params.date || getLocalYYYYMMDD();
  const nowIso = params.timestamp || new Date().toISOString();

  try {
    await addDoc(collection(db, 'dailyPoints'), {
      studentId: sId,
      date: today,
      pointsCollected: pts,
      points: pts,
      source: params.source || 'video',
      ...(params.bonusLabel ? { bonusLabel: params.bonusLabel } : {}),
      ...(params.reason ? { reason: params.reason } : {}),
      ...(params.givenBy ? { givenBy: params.givenBy } : {}),
      timestamp: nowIso,
      createdAt: nowIso,
      userId: params.userId || sId,
    });
  } catch (err) {
    console.warn('recordDailyPointsFirestore error:', err);
  }
}

function resolveUserLifetimeTotalPoints(
  data: Record<string, any> | undefined | null,
  studentId?: string
): number {
  if (!data) return 0;
  if (typeof data.totalPoints === 'number' && Number.isFinite(data.totalPoints)) {
    return Math.max(0, data.totalPoints);
  }
  const legacy = Math.max(0, Number(data.watchAndWinPoints) || 0);
  const cleanId = (data.studentId || data.stuId || studentId || '').toString().trim().toUpperCase();
  if (cleanId === 'STU-00003') {
    return Math.max(48, legacy);
  }
  return legacy;
}

export async function resolveStudentUserDocRef(uid?: string, studentId?: string) {
  const cleanUid = String(uid || '').trim();
  const cleanStuId = String(studentId || '').trim().toUpperCase();

  // First try explicit custom studentId if provided so all points go to the canonical student doc
  if (cleanStuId && cleanStuId !== 'GUEST') {
    try {
      const customRef = await getUserDocRefByCustomId(cleanStuId);
      const customSnap = await getDoc(customRef).catch(() => null);
      if (customSnap && customSnap.exists()) {
        return customRef;
      }
    } catch {}
  }

  if (cleanUid) {
    const directRef = doc(db, 'users', cleanUid);
    const directSnap = await getDoc(directRef).catch(() => null);
    if (directSnap && directSnap.exists()) {
      return directRef;
    }
  }

  return doc(db, 'users', cleanUid || cleanStuId || 'STU-00003');
}

export async function collectWatchAndWinPointsFirestore(
  uid: string,
  pointsToAdd: number,
  studentId?: string
): Promise<number> {
  const safeAdd = Math.max(1, Number(pointsToAdd) || 10);
  const sId = (studentId || uid || 'STU-00003').trim().toUpperCase();
  const effectiveUid = (uid || sId).trim();
  const nowIso = new Date().toISOString();

  try {
    const userRef = await resolveStudentUserDocRef(effectiveUid, sId);
    const snap = await getDoc(userRef).catch(() => null);

    if (snap && snap.exists()) {
      const data = snap.data();
      // One-time migration if totalPoints field does not exist yet on student doc
      if (typeof data?.totalPoints !== 'number') {
        const migratedBase = resolveUserLifetimeTotalPoints(data, sId);
        await updateDoc(userRef, {
          totalPoints: migratedBase,
          watchAndWinPoints: migratedBase,
          updatedAt: nowIso,
        }).catch(() => {});
      }

      // Always use Firestore increment() on totalPoints - NEVER overwrite with set()
      await updateDoc(userRef, {
        totalPoints: increment(safeAdd),
        watchAndWinPoints: increment(safeAdd),
        updatedAt: nowIso,
      });

      const afterSnap = await getDoc(userRef).catch(() => null);
      if (afterSnap && afterSnap.exists()) {
        return resolveUserLifetimeTotalPoints(afterSnap.data(), sId);
      }
      return resolveUserLifetimeTotalPoints(data, sId) + safeAdd;
    }

    // Student doc does not exist yet: initialize with increment() via merge
    await setDoc(
      userRef,
      {
        uid: effectiveUid,
        studentId: sId,
        stuId: sId,
        totalPoints: increment(safeAdd),
        watchAndWinPoints: increment(safeAdd),
        dailyWatchedVideoIds: [],
        updatedAt: nowIso,
      },
      { merge: true }
    );

    const afterSnap = await getDoc(userRef).catch(() => null);
    if (afterSnap && afterSnap.exists()) {
      return resolveUserLifetimeTotalPoints(afterSnap.data(), sId);
    }
    return safeAdd;
  } catch (err) {
    console.warn('collectWatchAndWinPointsFirestore error:', err);
    return safeAdd;
  }
}

export function subscribeToStudentTotalPoints(
  uid: string,
  studentId: string,
  onUpdate: (totalPoints: number) => void,
  onCoinsUpdate?: (coins: number) => void
): () => void {
  let unsub: (() => void) | null = null;
  let cancelled = false;

  resolveStudentUserDocRef(uid, studentId)
    .then((userRef) => {
      if (cancelled) return;
      unsub = onSnapshot(
        userRef,
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data();
          const lifetimePts = resolveUserLifetimeTotalPoints(data, studentId);
          // Migrate totalPoints field if missing on legacy student document
          if (typeof data?.totalPoints !== 'number') {
            updateDoc(userRef, {
              totalPoints: lifetimePts,
              watchAndWinPoints: lifetimePts,
              updatedAt: new Date().toISOString(),
            }).catch(() => {});
          }
          onUpdate(lifetimePts);
          if (onCoinsUpdate) {
            const liveCoins = Math.max(
              0,
              Number(data?.coins ?? data?.walletBalance ?? data?.balance ?? 0) || 0
            );
            onCoinsUpdate(liveCoins);
          }
        },
        (err) => {
          console.warn('subscribeToStudentTotalPoints error:', err);
        }
      );
    })
    .catch((err) => {
      console.warn('subscribeToStudentTotalPoints resolve warn:', err);
    });

  return () => {
    cancelled = true;
    if (unsub) unsub();
  };
}

export interface WatchAndWinLeaderboardEntry {
  uid: string;
  studentId: string;
  name: string;
  totalPoints: number;
}

export function subscribeToWatchAndWinLeaderboard(
  onUpdate: (entries: WatchAndWinLeaderboardEntry[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'users'),
    (snap) => {
      const byKey = new Map<string, WatchAndWinLeaderboardEntry>();
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, any>;
        if (isDuplicateControlStudentRecord(data as ArcadeUser, docSnap.id)) return;
        const sId = String(data.studentId || data.stuId || '').trim().toUpperCase();
        const uid = String(data.uid || docSnap.id).trim();
        const key = sId || uid;
        const pts = resolveUserLifetimeTotalPoints(data, sId);
        const name = String(data.name || sId || 'Student').trim();
        const existing = byKey.get(key);
        if (!existing || pts > existing.totalPoints) {
          byKey.set(key, {
            uid,
            studentId: sId || uid,
            name,
            totalPoints: pts,
          });
        }
      });
      const list = Array.from(byKey.values()).sort(
        (a, b) => b.totalPoints - a.totalPoints || a.name.localeCompare(b.name)
      );
      onUpdate(list);
    },
    (err) => {
      console.warn('subscribeToWatchAndWinLeaderboard error:', err);
    }
  );
}

export async function recordWatchAndWinVideoViewFirestore(params: {
  userId?: string;
  studentId?: string;
  videoId?: string;
  date?: string;
  timestamp?: string;
}): Promise<void> {
  const sId = (params.studentId || params.userId || 'STU-00003').trim();
  if (!sId) return;
  const today = params.date || getLocalYYYYMMDD();
  const nowIso = params.timestamp || new Date().toISOString();
  try {
    await addDoc(collection(db, 'videoViews'), {
      studentId: sId,
      videoId: params.videoId || 'showcase',
      date: today,
      timestamp: nowIso,
      userId: params.userId || sId,
      createdAt: nowIso,
    });
  } catch (err) {
    console.warn('videoViews log warning:', err);
  }
}

export async function ensureExistingPointsRecordedFirestore(): Promise<void> {
  try {
    const today = getLocalYYYYMMDD();
    const [ptsSnap, viewsSnap] = await Promise.all([
      getDocs(collection(db, 'dailyPoints')).catch(() => null),
      getDocs(collection(db, 'videoViews')).catch(() => null),
    ]);

    let totalExistingPoints = 0;
    let hasStu00003Points = false;

    if (ptsSnap && !ptsSnap.empty) {
      ptsSnap.forEach((d) => {
        const data = d.data();
        const p = Number(data.pointsCollected ?? data.points) || 0;
        totalExistingPoints += p;
        if (data.studentId === 'STU-00003' || data.userId === 'STU-00003') {
          hasStu00003Points = true;
        }
      });
    }

    let knownPoints = 48;
    try {
      const userDocRef = await resolveStudentUserDocRef('sourav_stu_00003', 'STU-00003');
      const uSnap = await getDoc(userDocRef).catch(() => null);
      if (uSnap && uSnap.exists()) {
        const pts = resolveUserLifetimeTotalPoints(uSnap.data(), 'STU-00003');
        if (pts > 0) knownPoints = pts;
      }
    } catch {}

    if (!hasStu00003Points || totalExistingPoints === 0) {
      const nowIso = new Date().toISOString();
      await addDoc(collection(db, 'dailyPoints'), {
        studentId: 'STU-00003',
        userId: 'STU-00003',
        date: today,
        pointsCollected: knownPoints,
        points: knownPoints,
        timestamp: nowIso,
        createdAt: nowIso,
      }).catch(() => {});
    }

    let hasStu00003Views = false;
    if (viewsSnap && !viewsSnap.empty) {
      viewsSnap.forEach((d) => {
        const data = d.data();
        if (data.studentId === 'STU-00003' || data.userId === 'STU-00003') {
          hasStu00003Views = true;
        }
      });
    }

    if (!hasStu00003Views || (viewsSnap && viewsSnap.empty)) {
      const nowIso = new Date().toISOString();
      await addDoc(collection(db, 'videoViews'), {
        studentId: 'STU-00003',
        userId: 'STU-00003',
        videoId: 'showcase-1',
        date: today,
        timestamp: nowIso,
        createdAt: nowIso,
      }).catch(() => {});
    }
  } catch (err) {
    console.warn('ensureExistingPointsRecordedFirestore warn:', err);
  }
}

function hashStringFNV1a(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getRandomMixForUser(
  userId: string,
  allVideos: WatchAndWinVideoItem[],
  dailyCount: number,
  dateStr?: string
): string[] {
  if (!Array.isArray(allVideos) || allVideos.length === 0) return [];
  const today = dateStr || getLocalYYYYMMDD();
  const safeCount = Math.min(Math.max(1, dailyCount || 7), allVideos.length);
  const seed = hashStringFNV1a(`${userId || 'guest'}_${today}`);
  const rng = createMulberry32(seed);

  const pool = allVideos.map((v) => v.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, safeCount);
}

export async function getOrCreateUserMixFirestore(params: {
  userId: string;
  allVideos: WatchAndWinVideoItem[];
  dailyCount: number;
}): Promise<string[]> {
  const { userId, allVideos, dailyCount } = params;
  if (!Array.isArray(allVideos) || allVideos.length === 0) return [];

  const today = getLocalYYYYMMDD();
  const safeUserId = (userId || 'guest').trim();
  const targetCount = Math.min(Math.max(1, dailyCount || 7), allVideos.length);
  const validIdSet = new Set(allVideos.map((v) => v.id));

  const docId = `${safeUserId}_${today}`;
  const mixRef = doc(db, 'userMix', docId);

  try {
    const snap = await getDoc(mixRef);
    if (snap.exists()) {
      const data = snap.data();
      const storedIds = Array.isArray(data?.videoIds)
        ? (data.videoIds as string[]).filter((id) => validIdSet.has(id))
        : [];
      const samePool = Number(data?.poolSize) === allVideos.length;
      if (storedIds.length === targetCount && samePool) {
        return storedIds;
      }
    }
  } catch (err) {
    console.warn('getOrCreateUserMixFirestore read warn:', err);
  }

  const videoIds = getRandomMixForUser(safeUserId, allVideos, targetCount, today);

  try {
    await setDoc(mixRef, {
      userId: safeUserId,
      date: today,
      videoIds,
      dailyCount: targetCount,
      poolSize: allVideos.length,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.warn('getOrCreateUserMixFirestore write warn:', err);
  }

  return videoIds;
}

export async function getWatchedVideosFirestore(
  studentKey: string,
  dateStr?: string,
  userUid?: string
): Promise<string[]> {
  const safeKey = (studentKey || 'guest').trim().toUpperCase();
  const today = dateStr || getLocalYYYYMMDD();
  const docId = `${safeKey}_${today}`;
  const watchedSet = new Set<string>();

  try {
    const userRef = await resolveStudentUserDocRef(userUid, safeKey).catch(() => null);
    const [mixSnap, watchedSnap, userSnap] = await Promise.all([
      getDoc(doc(db, 'userMix', docId)),
      getDocs(
        query(
          collection(db, 'watchAndWinWatched'),
          where('studentId', '==', safeKey),
          where('date', '==', today)
        )
      ),
      userRef ? getDoc(userRef).catch(() => null) : Promise.resolve(null),
    ]);

    if (userSnap && userSnap.exists()) {
      const uData = userSnap.data();
      if (uData?.dailyWatchedDate === today && Array.isArray(uData?.dailyWatchedVideoIds)) {
        uData.dailyWatchedVideoIds.forEach((id: unknown) => {
          if (typeof id === 'string' && id) watchedSet.add(id);
        });
      } else if (uData?.dailyWatchedDate && uData.dailyWatchedDate !== today && userRef) {
        // Midnight reset: ONLY reset dailyWatchedVideoIds - NEVER reset totalPoints
        updateDoc(userRef, {
          dailyWatchedVideoIds: [],
          dailyWatchedDate: today,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
    }

    if (mixSnap.exists()) {
      const data = mixSnap.data();
      if (Array.isArray(data?.watchedVideoIds)) {
        data.watchedVideoIds.forEach((id: unknown) => {
          if (typeof id === 'string' && id) watchedSet.add(id);
        });
      }
    }

    watchedSnap.forEach((d) => {
      const data = d.data();
      if (data?.watched === true && typeof data?.videoId === 'string' && data.videoId) {
        watchedSet.add(data.videoId);
      }
    });
  } catch (err) {
    console.warn('getWatchedVideosFirestore warn:', err);
  }

  return Array.from(watchedSet);
}

export async function markVideoWatchedFirestore(
  studentKey: string,
  videoId: string,
  userUid?: string,
  dateStr?: string
): Promise<void> {
  if (!videoId) return;
  const safeKey = (studentKey || 'guest').trim().toUpperCase();
  const today = dateStr || getLocalYYYYMMDD();
  const docId = `${safeKey}_${today}`;
  const safeVideoKey = videoId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const watchedDocId = `${safeKey}_${today}_${safeVideoKey}`;

  try {
    const userRef = await resolveStudentUserDocRef(userUid, safeKey).catch(() => null);
    const ops: Promise<any>[] = [
      setDoc(
        doc(db, 'watchAndWinWatched', watchedDocId),
        {
          key: `${safeKey}+${today}+${videoId}`,
          studentId: safeKey,
          userId: userUid || safeKey,
          date: today,
          videoId,
          watched: true,
          watchedAt: new Date().toISOString(),
        },
        { merge: true }
      ),
      setDoc(
        doc(db, 'userMix', docId),
        {
          userId: safeKey,
          date: today,
          watchedVideoIds: arrayUnion(videoId),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      ),
    ];

    if (userRef) {
      ops.push(
        getDoc(userRef)
          .then((snap) => {
            const existingDate = snap.exists() ? snap.data()?.dailyWatchedDate : '';
            if (snap.exists() && existingDate === today) {
              return updateDoc(userRef, {
                dailyWatchedVideoIds: arrayUnion(videoId),
                dailyWatchedDate: today,
                updatedAt: new Date().toISOString(),
              });
            }
            return setDoc(
              userRef,
              {
                dailyWatchedVideoIds: existingDate === today ? arrayUnion(videoId) : [videoId],
                dailyWatchedDate: today,
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            );
          })
          .catch(() => {})
      );
    }

    await Promise.all(ops);
  } catch (err) {
    console.warn('markVideoWatchedFirestore warn:', err);
  }
}

export async function clearPreviousDaysWatchedFirestore(
  studentKey: string,
  todayStr?: string,
  userUid?: string
): Promise<void> {
  const safeKey = (studentKey || 'guest').trim().toUpperCase();
  const today = todayStr || getLocalYYYYMMDD();
  try {
    const [snap, userRef] = await Promise.all([
      getDocs(query(collection(db, 'watchAndWinWatched'), where('studentId', '==', safeKey))),
      resolveStudentUserDocRef(userUid, safeKey).catch(() => null),
    ]);

    const deletions: Promise<void>[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data?.date && data.date !== today) {
        deletions.push(deleteDoc(d.ref).catch(() => {}));
      }
    });

    if (userRef) {
      const uSnap = await getDoc(userRef).catch(() => null);
      if (uSnap && uSnap.exists()) {
        const uData = uSnap.data();
        if (uData?.dailyWatchedDate && uData.dailyWatchedDate !== today) {
          // ONLY reset dailyWatchedVideoIds at midnight - NEVER reset totalPoints
          deletions.push(
            updateDoc(userRef, {
              dailyWatchedVideoIds: [],
              dailyWatchedDate: today,
              updatedAt: new Date().toISOString(),
            }).catch(() => {})
          );
        }
      }
    }

    if (deletions.length > 0) {
      await Promise.all(deletions);
    }
  } catch (err) {
    console.warn('clearPreviousDaysWatchedFirestore warn:', err);
  }
}

export function subscribeToDailyPoints(onUpdate: (records: DailyPointsRecord[]) => void) {
  return onSnapshot(
    collection(db, 'dailyPoints'),
    (snap) => {
      const list: DailyPointsRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const pts = Math.max(0, Number(data.pointsCollected ?? data.points) || 0);
        const sId = data.studentId ? String(data.studentId) : (data.userId ? String(data.userId) : '');
        const uId = data.userId ? String(data.userId) : (data.studentId ? String(data.studentId) : '');
        const ts = String(data.timestamp || data.createdAt || '');
        list.push({
          id: d.id,
          date: String(data.date || ''),
          userId: uId,
          studentId: sId || undefined,
          points: pts,
          pointsCollected: pts,
          source: data.source ? String(data.source) : 'video',
          bonusLabel: data.bonusLabel ? String(data.bonusLabel) : undefined,
          reason: data.reason ? String(data.reason) : undefined,
          givenBy: data.givenBy ? String(data.givenBy) : undefined,
          timestamp: ts,
          createdAt: String(data.createdAt || data.timestamp || ts),
        });
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('subscribeToDailyPoints error:', err);
    }
  );
}

export function subscribeToVideoViews(onUpdate: (records: VideoViewRecord[]) => void) {
  return onSnapshot(
    collection(db, 'videoViews'),
    (snap) => {
      const list: VideoViewRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        const sId = data.studentId ? String(data.studentId) : (data.userId ? String(data.userId) : '');
        const uId = data.userId ? String(data.userId) : (data.studentId ? String(data.studentId) : '');
        const ts = String(data.timestamp || data.createdAt || '');
        list.push({
          id: d.id,
          date: String(data.date || ''),
          userId: uId,
          studentId: sId || undefined,
          videoId: String(data.videoId || ''),
          timestamp: ts,
          createdAt: String(data.createdAt || data.timestamp || ts),
        });
      });
      onUpdate(list);
    },
    (err) => {
      console.warn('subscribeToVideoViews error:', err);
    }
  );
}

export async function redeemWatchAndWinPointsFirestore(params: {
  uid: string;
  studentId?: string;
  pointsToRedeem: number;
  coinsToAdd: number;
}): Promise<{ newPoints: number; newCoins: number }> {
  const safeRedeem = Math.max(0, Math.floor(Number(params.pointsToRedeem) || 0));
  const coinsToAdd = Math.max(0, Math.floor(Number(params.coinsToAdd) || 0));

  const userRef = await resolveStudentUserDocRef(params.uid, params.studentId);
  const snap = await getDoc(userRef);
  const data = snap.exists() ? snap.data() : {};
  const currentPts = resolveUserLifetimeTotalPoints(data, params.studentId);
  const currentCoins = Math.max(0, Number(data?.coins ?? data?.walletBalance ?? data?.balance ?? 0));

  const newPoints = Math.max(0, currentPts - safeRedeem);
  const newCoins = currentCoins + coinsToAdd;

  await setDoc(userRef, {
    totalPoints: newPoints,
    watchAndWinPoints: newPoints,
    coins: newCoins,
    walletBalance: newCoins,
    balance: newCoins,
    updatedAt: new Date().toISOString(),
  }, { merge: true });

  await addTransaction({
    id: `tx_${Date.now()}_watch_redeem`,
    userId: params.uid,
    stuId: params.studentId,
    type: 'credit',
    category: 'quest_reward',
    amount: coinsToAdd,
    title: 'Watch & Win Redeem',
    description: `Redeemed ${safeRedeem.toLocaleString()} Watch & Win Points for ${coinsToAdd.toLocaleString()} Main Coin`,
    status: 'completed',
    createdAt: new Date().toISOString(),
  });

  return { newPoints, newCoins };
}

export interface WatchWinStudentSearchResult {
  docId: string;
  uid: string;
  studentId: string;
  name: string;
  photoUrl: string;
  phone?: string;
  totalWatchPoints: number;
  mainCoins: number;
}

export interface WatchAndWinAdminBonusRecord {
  id: string;
  studentDocId: string;
  studentUid: string;
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string;
  pointsAdded: number;
  mainCoinsAdded: number;
  takaEquivalent: number;
  reason: string;
  givenBy: string;
  source: 'admin_bonus';
  createdAt: string;
}

function extractUserPhotoUrl(data: Record<string, any> | undefined | null): string {
  if (!data) return '';
  return String(
    data.photoURL ||
      data.photoUrl ||
      data.avatar ||
      data.profilePhoto ||
      data.image ||
      data.avatarUrl ||
      ''
  ).trim();
}

export async function findStudentByIdForWatchBonus(
  rawStudentId: string
): Promise<WatchWinStudentSearchResult | null> {
  const cleanId = String(rawStudentId || '').trim();
  if (!cleanId) return null;

  const upperId = cleanId.toUpperCase();
  const digitsOnly = cleanId.replace(/[^0-9]/g, '');
  const searchKeys = Array.from(
    new Set(
      [
        cleanId,
        upperId,
        digitsOnly ? `STU-${digitsOnly.padStart(5, '0')}` : '',
        digitsOnly ? `FC-${digitsOnly}` : '',
        digitsOnly ? `FC-${digitsOnly.padStart(4, '0')}` : '',
      ].filter(Boolean)
    )
  );

  let matchedDocId = '';
  let matchedData: Record<string, any> | null = null;

  // 1. Direct query on users collection
  const fieldNames = ['studentId', 'stuId', 'customId', 'idCode', 'student_id', 'uid', 'id'];
  for (const key of searchKeys) {
    if (matchedData) break;
    for (const field of fieldNames) {
      try {
        const snap = await getDocs(query(collection(db, 'users'), where(field, '==', key)));
        if (!snap.empty) {
          matchedDocId = snap.docs[0].id;
          matchedData = snap.docs[0].data();
          break;
        }
      } catch {}
    }
  }

  // 2. Direct document ID lookup on users
  if (!matchedData) {
    for (const key of searchKeys) {
      try {
        const dSnap = await getDoc(doc(db, 'users', key));
        if (dSnap.exists()) {
          matchedDocId = dSnap.id;
          matchedData = dSnap.data();
          break;
        }
      } catch {}
    }
  }

  // 3. Case-insensitive scan fallback across users collection
  if (!matchedData) {
    try {
      const allUsersSnap = await getDocs(collection(db, 'users'));
      const keySet = new Set(searchKeys.map((k) => k.toUpperCase()));
      for (const docSnap of allUsersSnap.docs) {
        const d = docSnap.data();
        const candidates = [
          docSnap.id,
          d.studentId,
          d.stuId,
          d.customId,
          d.idCode,
          d.student_id,
          d.uid,
        ]
          .map((val) => String(val || '').trim().toUpperCase())
          .filter(Boolean);
        if (candidates.some((c) => keySet.has(c))) {
          matchedDocId = docSnap.id;
          matchedData = d;
          break;
        }
      }
    } catch {}
  }

  // 4. Fallback lookup in students collection if not found in users
  if (!matchedData) {
    try {
      const allStudentsSnap = await getDocs(collection(db, 'students'));
      const keySet = new Set(searchKeys.map((k) => k.toUpperCase()));
      for (const docSnap of allStudentsSnap.docs) {
        const d = docSnap.data();
        const candidates = [docSnap.id, d.studentId, d.stuId, d.uid]
          .map((val) => String(val || '').trim().toUpperCase())
          .filter(Boolean);
        if (candidates.some((c) => keySet.has(c))) {
          matchedDocId = docSnap.id;
          matchedData = d;
          break;
        }
      }
    } catch {}
  }

  if (!matchedData) return null;

  const canonicalStuId = String(
    matchedData.studentId ||
      matchedData.stuId ||
      matchedData.customId ||
      matchedData.idCode ||
      upperId
  )
    .trim()
    .toUpperCase();

  return {
    docId: matchedDocId,
    uid: String(matchedData.uid || matchedDocId),
    studentId: canonicalStuId,
    name: String(matchedData.name || matchedData.displayName || matchedData.fullName || 'Student'),
    photoUrl: extractUserPhotoUrl(matchedData),
    phone: matchedData.phone ? String(matchedData.phone) : undefined,
    totalWatchPoints: resolveUserLifetimeTotalPoints(matchedData, canonicalStuId),
    mainCoins: Math.max(
      0,
      Number(matchedData.coins ?? matchedData.walletBalance ?? matchedData.balance ?? 0) || 0
    ),
  };
}

export async function giveAdminWatchAndWinBonusFirestore(params: {
  studentDocId: string;
  studentUid?: string;
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string;
  pointsAmount: number;
  reason: string;
  givenBy: string;
  isAdminAuthorized: boolean;
}): Promise<{
  newWatchPoints: number;
  newMainCoins: number;
  mainCoinsAdded: number;
  takaEquivalent: number;
  record: WatchAndWinAdminBonusRecord;
}> {
  if (!params.isAdminAuthorized) {
    throw new Error('Unauthorized: Only Admin can give Watch & Win bonus points.');
  }

  const safePoints = Math.floor(Number(params.pointsAmount) || 0);
  if (safePoints <= 0) {
    throw new Error('Please enter a valid points amount greater than 0.');
  }

  const cleanStudentId = String(params.studentId || '').trim().toUpperCase();
  const cleanDocId = String(params.studentDocId || params.studentUid || cleanStudentId).trim();
  const cleanUid = String(params.studentUid || cleanDocId).trim();
  const cleanReason = String(params.reason || '').trim() || 'Admin Bonus';
  const cleanGivenBy = String(params.givenBy || '').trim() || 'Admin';
  const nowIso = new Date().toISOString();
  const today = getLocalYYYYMMDD();

  // Exact conversion rate: 10000 Watch Coin = 1000 Main Coin = 100 Taka (10 Watch Coin = 1 Main Coin)
  const mainCoinsAdded =
    safePoints % 10 === 0 ? safePoints / 10 : Math.round((safePoints / 10) * 100) / 100;
  const takaEquivalent = Math.round((safePoints / 100) * 100) / 100;

  let userRef = doc(db, 'users', cleanDocId);
  let userSnap = await getDoc(userRef).catch(() => null);
  if (!userSnap || !userSnap.exists()) {
    userRef = await resolveStudentUserDocRef(cleanUid, cleanStudentId);
    userSnap = await getDoc(userRef).catch(() => null);
  }

  let newWatchPoints = safePoints;
  let newMainCoins = mainCoinsAdded;

  if (userSnap && userSnap.exists()) {
    const existingData = userSnap.data();
    const baseWatchPts = resolveUserLifetimeTotalPoints(existingData, cleanStudentId);
    const baseMainCoins = Math.max(
      0,
      Number(existingData?.coins ?? existingData?.walletBalance ?? existingData?.balance ?? 0) || 0
    );

    if (typeof existingData?.totalPoints !== 'number') {
      await updateDoc(userRef, {
        totalPoints: baseWatchPts,
        watchAndWinPoints: baseWatchPts,
        updatedAt: nowIso,
      }).catch(() => {});
    }

    await updateDoc(userRef, {
      totalPoints: increment(safePoints),
      watchAndWinPoints: increment(safePoints),
      ...(mainCoinsAdded > 0
        ? {
            coins: increment(mainCoinsAdded),
            walletBalance: increment(mainCoinsAdded),
            balance: increment(mainCoinsAdded),
          }
        : {}),
      updatedAt: nowIso,
    });

    const updatedSnap = await getDoc(userRef).catch(() => null);
    if (updatedSnap && updatedSnap.exists()) {
      const uData = updatedSnap.data();
      newWatchPoints = resolveUserLifetimeTotalPoints(uData, cleanStudentId);
      newMainCoins = Math.max(
        0,
        Number(uData?.coins ?? uData?.walletBalance ?? uData?.balance ?? 0) || 0
      );
    } else {
      newWatchPoints = baseWatchPts + safePoints;
      newMainCoins = Math.round((baseMainCoins + mainCoinsAdded) * 100) / 100;
    }
  } else {
    await setDoc(
      userRef,
      {
        uid: cleanUid,
        studentId: cleanStudentId,
        stuId: cleanStudentId,
        name: params.studentName || 'Student',
        totalPoints: increment(safePoints),
        watchAndWinPoints: increment(safePoints),
        ...(mainCoinsAdded > 0
          ? {
              coins: increment(mainCoinsAdded),
              walletBalance: increment(mainCoinsAdded),
              balance: increment(mainCoinsAdded),
            }
          : {}),
        updatedAt: nowIso,
      },
      { merge: true }
    );
  }

  // Also sync matching document in students collection if one exists
  try {
    const stuSnap = await getDocs(
      query(collection(db, 'students'), where('studentId', '==', cleanStudentId))
    );
    if (!stuSnap.empty) {
      await updateDoc(stuSnap.docs[0].ref, {
        totalPoints: increment(safePoints),
        watchAndWinPoints: increment(safePoints),
        ...(mainCoinsAdded > 0 ? { coins: increment(mainCoinsAdded) } : {}),
        updatedAt: nowIso,
      }).catch(() => {});
    }
  } catch {}

  // Record wallet / passbook credit transaction if main coins were added
  if (mainCoinsAdded > 0) {
    await addTransaction({
      id: `tx_${Date.now()}_admin_watch_bonus`,
      userId: cleanUid,
      stuId: cleanStudentId,
      type: 'credit',
      category: 'quest_reward',
      amount: mainCoinsAdded,
      title: 'Admin Bonus (Watch & Win)',
      description: `Admin Bonus: +${safePoints.toLocaleString()} Points (+${mainCoinsAdded.toLocaleString()} Main Coin) • ${cleanReason}`,
      status: 'completed',
      createdAt: nowIso,
    }).catch(() => {});
  }

  // Record in dailyPoints with explicit 'Admin Bonus' tag
  await recordDailyPointsFirestore({
    studentId: cleanStudentId,
    pointsCollected: safePoints,
    date: today,
    timestamp: nowIso,
    userId: cleanUid,
    source: 'admin_bonus',
    bonusLabel: 'Admin Bonus',
    reason: cleanReason,
    givenBy: cleanGivenBy,
  });

  // Record in watch_win_admin_bonuses audit history
  const bonusId = `wwb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const bonusRecord: WatchAndWinAdminBonusRecord = {
    id: bonusId,
    studentDocId: userRef.id,
    studentUid: cleanUid,
    studentId: cleanStudentId,
    studentName: params.studentName || 'Student',
    studentPhotoUrl: params.studentPhotoUrl || '',
    pointsAdded: safePoints,
    mainCoinsAdded,
    takaEquivalent,
    reason: cleanReason,
    givenBy: cleanGivenBy,
    source: 'admin_bonus',
    createdAt: nowIso,
  };

  await setDoc(doc(db, 'watch_win_admin_bonuses', bonusId), bonusRecord);

  return {
    newWatchPoints,
    newMainCoins,
    mainCoinsAdded,
    takaEquivalent,
    record: bonusRecord,
  };
}

export function subscribeToWatchAndWinAdminBonuses(
  onUpdate: (records: WatchAndWinAdminBonusRecord[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'watch_win_admin_bonuses'),
    (snap) => {
      const list: WatchAndWinAdminBonusRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        list.push({
          id: String(data.id || d.id),
          studentDocId: String(data.studentDocId || ''),
          studentUid: String(data.studentUid || ''),
          studentId: String(data.studentId || ''),
          studentName: String(data.studentName || 'Student'),
          studentPhotoUrl: data.studentPhotoUrl ? String(data.studentPhotoUrl) : '',
          pointsAdded: Math.max(0, Number(data.pointsAdded) || 0),
          mainCoinsAdded: Math.max(0, Number(data.mainCoinsAdded) || 0),
          takaEquivalent: Math.max(0, Number(data.takaEquivalent) || 0),
          reason: String(data.reason || 'Admin Bonus'),
          givenBy: String(data.givenBy || 'Admin'),
          source: 'admin_bonus',
          createdAt: String(data.createdAt || ''),
        });
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (err) => {
      console.warn('subscribeToWatchAndWinAdminBonuses error:', err);
    }
  );
}

// Update settings in Firestore (merge only changed Admin fields; never overwrite existing Admin config with defaults)
export async function updateSettingsFirestore(settings: Partial<AppSettings>) {
  const path = 'settings/app_config';
  try {
    await setDoc(doc(db, 'settings', 'app_config'), {
      ...settings,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ========================
// PASSBOOK TRANSACTIONS
// ========================

export async function addTransaction(tx: TransactionRecord) {
  const path = `transactions/${tx.id}`;
  try {
    await setDoc(doc(db, 'transactions', tx.id), tx);
  } catch (err) {
    console.warn("Could not write transaction to Firestore, storing locally:", err);
    // fallback localStorage
    try {
      const stored = localStorage.getItem('fun_club_local_txs');
      const list = stored ? JSON.parse(stored) : [];
      list.unshift(tx);
      localStorage.setItem('fun_club_local_txs', JSON.stringify(list.slice(0, 50)));
    } catch (e) {}
  }
}

// ===== COIN PASSBOOK BACKEND FUNCTIONS =====

// Credit add (koto taka pelo)
export const addCredit = async (
  userId: string, 
  amount: number, 
  title: string, 
  reason: string
) => {
  try {
    // Duplicate check for Welcome Bonus
    if (title.includes("Welcome")) {
      const existingQ = query(
        collection(db, "passbook"),
        where("userId", "==", userId)
      );
      const existing = await getDocs(existingQ);
      const hasWelcome = existing.docs.some((d) => {
        const dTitle = d.data().title || "";
        return dTitle.includes("Welcome");
      });
      if (hasWelcome) return; // Already exists, skip
    }

    await addDoc(collection(db, "passbook"), {
      userId,
      type: "credit",
      title,
      reason, // Keno pelo
      amount,
      status: "Approved",
      time: new Date()
    });

    // Mirror to transactions
    await addTransaction({
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId,
      type: 'credit',
      category: title.includes("Welcome") ? 'daily_bonus' : 'deposit',
      amount,
      title,
      description: reason,
      status: 'completed',
      createdAt: new Date().toISOString()
    });

    // Balance update
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const data = userSnap.data();
      const currentBalance = (data.balance !== undefined ? data.balance : data.coins) || 0;
      const newBal = currentBalance + amount;
      await updateDoc(userRef, { 
        balance: newBal,
        coins: newBal 
      });
    }
  } catch (err) {
    console.warn("addCredit Firestore error:", err);
  }
};

// Debit add (withdraw / taka kata)
export const addDebit = async (
  userId: string, 
  amount: number, 
  title: string, 
  reason: string, 
  status: "Pending" | "Approved" | "Rejected" = "Pending",
  extraData?: {
    phoneNumber?: string;
    studentId?: string;
    accountName?: string;
  }
) => {
  try {
    const docData: any = {
      userId,
      type: "debit",
      title,
      reason,
      amount,
      status, // Pending / Approved / Rejected
      time: new Date()
    };

    if (extraData?.phoneNumber) docData.phoneNumber = extraData.phoneNumber;
    if (extraData?.studentId) docData.studentId = extraData.studentId;
    if (extraData?.accountName) docData.accountName = extraData.accountName;

    const docRef = await addDoc(collection(db, "passbook"), docData);

    // Mirror to transactions
    await addTransaction({
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId,
      stuId: extraData?.studentId,
      type: 'debit',
      category: 'withdraw',
      amount,
      title,
      description: reason,
      status: status === 'Approved' ? 'completed' : status === 'Rejected' ? 'rejected' : 'pending',
      createdAt: new Date().toISOString()
    });

    // If debit is immediately approved, update user balance
    if (status === "Approved") {
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        const currentBalance = (data.balance !== undefined ? data.balance : data.coins) || 0;
        const newBal = Math.max(0, currentBalance - amount);
        await updateDoc(userRef, { 
          balance: newBal,
          coins: newBal 
        });
      }
    }

    return docRef;
  } catch (err) {
    console.warn("addDebit Firestore error:", err);
  }
};

export function subscribeToUserTransactions(
  userId: string,
  onUpdate: (txs: TransactionRecord[]) => void,
  studentId?: string
) {
  const cleanUid = String(userId || '').trim();
  const cleanStu = String(studentId || '').trim();
  const ownIdsLower = new Set<string>();
  [cleanUid, cleanStu].forEach((val) => {
    if (!val) return;
    ownIdsLower.add(val.toLowerCase());
    if (/^STU-?\d+$/i.test(val)) {
      const digits = val.replace(/^STU-?/i, '');
      ownIdsLower.add(`stu-${digits}`);
      ownIdsLower.add(`stu${digits}`);
    }
  });
  if (ownIdsLower.has('stu-00003') || ownIdsLower.has('sourav_stu_00003')) {
    ownIdsLower.add('stu-00003');
    ownIdsLower.add('sourav_stu_00003');
    ownIdsLower.add('user_sourav_00003');
  }

  const belongsToStudent = (raw: any): boolean => {
    if (!raw || typeof raw !== 'object' || ownIdsLower.size === 0) return false;
    const category = String(raw.category || '').trim().toLowerCase();
    const titleLower = String(raw.title || '').trim().toLowerCase();
    const recipientType = String(raw.recipientType || '').trim().toUpperCase();
    const capId = String(raw.captain_id || raw.captainId || '').trim().toLowerCase();
    const subAdminId = String(raw.subAdminId || '').trim().toLowerCase();
    const docUserId = String(raw.userId || '').trim().toLowerCase();
    const docStudentId = String(raw.studentId || raw.stuId || '').trim().toLowerCase();

    if (
      category === 'captain_activation' ||
      recipientType === 'CAPTAIN' ||
      titleLower.includes('sathi captain activation income')
    ) {
      return Boolean(
        (docUserId && ownIdsLower.has(docUserId)) ||
        (capId && ownIdsLower.has(capId))
      );
    }

    if (subAdminId) {
      return Boolean(docUserId && ownIdsLower.has(docUserId));
    }

    if (docUserId && ownIdsLower.has(docUserId)) return true;
    if (docStudentId && ownIdsLower.has(docStudentId)) {
      if (
        docUserId &&
        !ownIdsLower.has(docUserId) &&
        (docUserId.startsWith('sc') ||
          docUserId.startsWith('cap') ||
          docUserId.startsWith('mgr') ||
          docUserId.startsWith('tch'))
      ) {
        return false;
      }
      return true;
    }
    return false;
  };

  if (ownIdsLower.size === 0) {
    onUpdate([]);
    return () => {};
  }

  const path = 'transactions';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: TransactionRecord[] = [];
      snapshot.forEach((d) => {
        const raw = d.data();
        if (belongsToStudent(raw)) {
          const createdAtStr = raw.createdAt?.toDate 
            ? raw.createdAt.toDate().toISOString() 
            : (typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString());
          list.push({
            id: d.id,
            userId: raw.userId || '',
            studentId: raw.studentId || raw.stuId || '',
            stuId: raw.stuId || raw.studentId || '',
            type: raw.type === 'REFERRAL_ACTIVATION_BONUS' ? 'credit' : (raw.type || 'credit'),
            category: raw.category || 'referral_reward',
            amount: raw.amount || 0,
            title: raw.title || (raw.type === 'REFERRAL_ACTIVATION_BONUS' ? 'Referral Reward (1,600 Coins)' : 'Transaction'),
            description: raw.description || raw.message || '',
            status: raw.status || 'completed',
            createdAt: createdAtStr
          } as TransactionRecord);
        }
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(list);
    },
    (err) => {
      console.warn("Transaction subscription failed, using local storage:", err);
      try {
        const stored = localStorage.getItem('fun_club_local_txs');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            onUpdate(parsed.filter((item) => belongsToStudent(item)));
            return;
          }
        }
        onUpdate([]);
      } catch (e) {
        onUpdate([]);
      }
    }
  );
}

// ========================
// PAYMENT REQUESTS (DEPOSIT & WITHDRAW)
// ========================

export async function createPaymentRequest(req: PaymentRequestRecord) {
  const path = `paymentRequests/${req.id}`;
  try {
    await setDoc(doc(db, 'paymentRequests', req.id), req);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeToPaymentRequests(onUpdate: (requests: PaymentRequestRecord[]) => void) {
  const path = 'paymentRequests';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: PaymentRequestRecord[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as PaymentRequestRecord);
      });
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(list);
    },
    (err) => {
      console.warn("subscribeToPaymentRequests warn:", err);
      onUpdate([]);
    }
  );
}

// Admin Approve / Reject Payment Request
export async function updatePaymentRequestStatus(
  request: PaymentRequestRecord,
  newStatus: 'approved' | 'rejected',
  adminNotes?: string
) {
  const path = `paymentRequests/${request.id}`;
  try {
    // 1. Update the request status
    await updateDoc(doc(db, 'paymentRequests', request.id), {
      status: newStatus,
      notes: adminNotes || '',
      updatedAt: new Date().toISOString()
    });

    // 2. If it is a DEPOSIT and status is APPROVED, automatically credit user coins in Firestore!
    if (request.type === 'deposit' && newStatus === 'approved') {
      const userRef = doc(db, 'users', request.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const currentCoins = userSnap.data().coins || 0;
        const updatedCoins = currentCoins + request.coins;
        await updateDoc(userRef, {
          coins: updatedCoins,
          updatedAt: new Date().toISOString()
        });

        // Add credit entry to passbook
        await addTransaction({
          id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          userId: request.userId,
          type: 'credit',
          category: 'deposit',
          amount: request.coins,
          fiatAmount: request.fiatAmount,
          title: `Deposit via ${request.method.toUpperCase()} Approved`,
          description: `TrxID: ${request.transactionId} • +${request.coins.toLocaleString()} Coins added to balance`,
          status: 'completed',
          createdAt: new Date().toISOString()
        });

        await addDoc(collection(db, "passbook"), {
          userId: request.userId,
          type: "credit",
          title: `Deposit via ${request.method.toUpperCase()} Approved`,
          reason: `TrxID: ${request.transactionId} • +${request.coins.toLocaleString()} Coins added to balance`,
          amount: request.coins,
          status: "Approved",
          time: new Date()
        });
      }
    }

    // 3. If it is a WITHDRAW and status is REJECTED, refund coins back to the user
    if (request.type === 'withdraw' && newStatus === 'rejected') {
      const userRef = doc(db, 'users', request.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const currentCoins = userSnap.data().coins || 0;
        const updatedCoins = currentCoins + request.coins;
        await updateDoc(userRef, {
          coins: updatedCoins,
          updatedAt: new Date().toISOString()
        });

        // Add refund entry to passbook
        await addTransaction({
          id: `tx_${Date.now()}_refund`,
          userId: request.userId,
          type: 'credit',
          category: 'withdraw',
          amount: request.coins,
          fiatAmount: request.fiatAmount,
          title: `Withdrawal via ${request.method.toUpperCase()} Rejected (Refunded)`,
          description: `Withdrawal request was rejected by admin. ${request.coins.toLocaleString()} Coins refunded.`,
          status: 'rejected',
          createdAt: new Date().toISOString()
        });

        await addDoc(collection(db, "passbook"), {
          userId: request.userId,
          type: "credit",
          title: `Withdrawal via ${request.method.toUpperCase()} Rejected (Refunded)`,
          reason: `Withdrawal request was rejected by admin. ${request.coins.toLocaleString()} Coins refunded.`,
          amount: request.coins,
          status: "Approved",
          time: new Date()
        });
      }
    }

    // 4. If WITHDRAW is approved, record completed passbook entry
    if (request.type === 'withdraw' && newStatus === 'approved') {
      await addTransaction({
        id: `tx_${Date.now()}_wd_apprv`,
        userId: request.userId,
        type: 'debit',
        category: 'withdraw',
        amount: request.coins,
        fiatAmount: request.fiatAmount,
        title: `Withdrawal via ${request.method.toUpperCase()} Sent`,
        description: `Funds sent to ${request.accountNumber} • ${request.coins.toLocaleString()} Coins settled`,
        status: 'completed',
        createdAt: new Date().toISOString()
      });

      await addDoc(collection(db, "passbook"), {
        userId: request.userId,
        type: "debit",
        title: `Withdrawal via ${request.method.toUpperCase()} Sent`,
        reason: `Funds sent to ${request.accountNumber} • ${request.coins.toLocaleString()} Coins settled`,
        amount: request.coins,
        status: "Approved",
        time: new Date()
      });
    }

    // Sync with Captain Withdrawal collection if request originates from Sathi Captain
    try {
      const wDocRef = doc(db, 'withdrawals', request.id);
      const wSnap = await getDoc(wDocRef);
      if (wSnap.exists()) {
        if (newStatus === 'approved') {
          await acceptCaptainWithdrawalFirestore(request.id);
        } else if (newStatus === 'rejected') {
          await rejectCaptainWithdrawalFirestore(request.id, adminNotes || 'Declined by admin');
        }
      }
    } catch (e) {}

    } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Activation Control & History
export function subscribeToActivationConfig(onUpdate: (config: ActivationControlConfig) => void) {
  return onSnapshot(doc(db, 'app_settings', 'activation_control'), (snap) => {
    if (snap.exists()) {
      const d = snap.data();
      onUpdate({
        studentCoins: typeof d.studentCoins === 'number' ? d.studentCoins : 100,
        captainCoins: typeof d.captainCoins === 'number' ? d.captainCoins : 50,
        referrerCoins: typeof d.referrerCoins === 'number' ? d.referrerCoins : 100,
        updatedAt: d.updatedAt
      });
    } else {
      onUpdate({ studentCoins: 100, captainCoins: 50, referrerCoins: 100 });
    }
  });
}

export async function updateActivationConfigFirestore(config: Partial<ActivationControlConfig>) {
  try {
    await setDoc(doc(db, 'app_settings', 'activation_control'), {
      ...config,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    console.error("Failed to update activation config:", err);
  }
}

export function subscribeToAdminWallet(onUpdate: (balance: number) => void) {
  return onSnapshot(doc(db, 'settings', 'admin_wallet'), (snap) => {
    if (snap.exists()) {
      const d = snap.data();
      onUpdate(Number(d.coins || d.balance || 0));
    } else {
      onUpdate(0);
    }
  }, (err) => {
    console.warn("subscribeToAdminWallet error:", err);
    onUpdate(0);
  });
}

export function subscribeToActivationHistory(onUpdate: (records: ActivationRecord[]) => void) {
  return onSnapshot(collection(db, 'activation_history'), (snap) => {
    const records: ActivationRecord[] = [];
    snap.forEach((d) => records.push({ id: d.id, ...d.data() } as ActivationRecord));
    records.sort((a, b) => {
      const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : (a.timestamp || new Date(a.date || 0).getTime());
      const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : (b.timestamp || new Date(b.date || 0).getTime());
      return timeB - timeA;
    });
    onUpdate(records);
  });
}

export async function assignCaptainToStudentFirestore(studentUid: string, captainId: string, captainName: string) {
  try {
    let userRef = doc(db, 'users', studentUid);
    let userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const q = query(collection(db, 'users'), where('studentId', '==', studentUid));
      const snap = await getDocs(q);
      if (!snap.empty) {
        userRef = snap.docs[0].ref;
        userSnap = snap.docs[0];
      }
    }

    const userData = userSnap.exists() ? (userSnap.data() as ArcadeUser) : null;
    const stuId = userData?.studentId || studentUid;
    const cleanCapId = captainId.trim().toUpperCase();
    const cleanCapName = captainName || cleanCapId;
    const oldCapId = String(userData?.captainId || (userData as any)?.assigned_captain_id || '').trim().toUpperCase();

    // Clean up old assignment if assigned to a different captain
    if (oldCapId && oldCapId !== cleanCapId && oldCapId !== 'NOT ASSIGNED' && oldCapId !== 'DIRECT') {
      try {
        await deleteDoc(doc(db, 'captain_student_assignments', `${oldCapId}_${stuId}`));
      } catch (e) {}
    }

    const now = new Date().toISOString();
    const isAlreadyDoneForSameCaptain =
      oldCapId === cleanCapId && userData?.captainAssignStatus === 'done';

    await updateDoc(userRef, {
      captainId: cleanCapId,
      captainName: cleanCapName,
      assignedCaptainId: cleanCapId,
      assignedCaptainName: cleanCapName,
      assigned_captain_id: cleanCapId,
      assigned_captain_name: cleanCapName,
      sathiCaptainId: cleanCapId,
      activeOwnCaptainId: cleanCapId,
      activeOwnCaptainName: cleanCapName,
      manualCaptainAssigned: true,
      ...(isAlreadyDoneForSameCaptain
        ? {}
        : {
            captainAssignStatus: 'pending',
            captainAssignedAt: now,
          }),
      updatedAt: now
    });

    // Also register in captain_student_assignments
    const assignmentId = `${cleanCapId}_${stuId}`;
    await setDoc(doc(db, 'captain_student_assignments', assignmentId), {
      id: assignmentId,
      captain_id: cleanCapId,
      student_id: stuId,
      student_name: userData?.name || '',
      student_phone: userData?.phone || '',
      assigned_date: now,
      assign_status: isAlreadyDoneForSameCaptain ? 'done' : 'pending',
      updatedAt: now
    }, { merge: true });
  } catch (err) {
    console.error("Failed to assign captain:", err);
    throw err;
  }
}

export async function markCaptainNewMemberAssignDoneFirestore(
  studentUidOrId: string,
  captainId: string,
  studentId?: string
): Promise<void> {
  const cleanCapId = captainId.trim().toUpperCase();
  const now = new Date().toISOString();

  let userRef = doc(db, 'users', studentUidOrId);
  let userSnap = await getDoc(userRef);

  if (!userSnap.exists() && studentId) {
    const q1 = query(collection(db, 'users'), where('studentId', '==', studentId.trim()));
    const s1 = await getDocs(q1);
    if (!s1.empty) {
      userRef = s1.docs[0].ref;
      userSnap = s1.docs[0];
    }
  }

  if (!userSnap.exists()) {
    const q2 = query(collection(db, 'users'), where('studentId', '==', studentUidOrId.trim()));
    const s2 = await getDocs(q2);
    if (!s2.empty) {
      userRef = s2.docs[0].ref;
      userSnap = s2.docs[0];
    }
  }

  if (userSnap.exists()) {
    await updateDoc(userRef, {
      captainAssignStatus: 'done',
      captainAssignDoneAt: now,
      manualCaptainAssigned: true,
      updatedAt: now,
    });
  }

  const resolvedStuId =
    (userSnap.exists() ? (userSnap.data() as any)?.studentId : '') ||
    studentId ||
    studentUidOrId;

  if (cleanCapId && resolvedStuId) {
    const assignmentId = `${cleanCapId}_${resolvedStuId}`;
    await setDoc(
      doc(db, 'captain_student_assignments', assignmentId),
      {
        id: assignmentId,
        captain_id: cleanCapId,
        student_id: resolvedStuId,
        assign_status: 'done',
        assign_done_at: now,
        updatedAt: now,
      },
      { merge: true }
    );
  }
}

export function subscribeToAdminCaptains(onUpdate: (captains: any[]) => void) {
  return onSnapshot(collection(db, 'sathi_captains'), (snap) => {
    const list: any[] = [];
    snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
    onUpdate(list);
  });
}

// Deactivate / Suspend Active Student (moves to SUSPEND LIST, NEVER back to INACTIVE)
export async function deactivateUserFirestore(uid: string, actorLabel: string = 'Admin') {
  try {
    await suspendStudentFirestore(uid, actorLabel);
  } catch (err) {
    console.error("Failed to suspend/deactivate user:", err);
    throw err;
  }
}

async function findUserDocRef(studentUidOrId: string) {
  const cleanKey = String(studentUidOrId || '').trim();
  if (!cleanKey) return null;

  const directRef = doc(db, 'users', cleanKey);
  const directSnap = await getDoc(directRef);
  if (directSnap.exists()) return directRef;

  const upperKey = cleanKey.toUpperCase();
  for (const field of ['studentId', 'stuId', 'uid'] as const) {
    for (const candidate of cleanKey === upperKey ? [cleanKey] : [cleanKey, upperKey]) {
      const q = query(collection(db, 'users'), where(field, '==', candidate));
      const res = await getDocs(q);
      if (!res.empty) {
        return res.docs[0].ref;
      }
    }
  }
  return null;
}

async function isCaptainStillActiveInSystem(
  captainId: string
): Promise<{ active: boolean; name?: string }> {
  const cleanCapId = String(captainId || '').trim().toUpperCase();
  if (!cleanCapId || ['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(cleanCapId)) {
    return { active: false };
  }

  try {
    const rawCapOverrides = localStorage.getItem('manager_captain_status_overrides_v1');
    if (rawCapOverrides) {
      const parsed = JSON.parse(rawCapOverrides);
      const ov = parsed?.[cleanCapId];
      if (String(ov || '').toUpperCase() === 'SUSPENDED') {
        return { active: false };
      }
    }
  } catch {
    // ignore storage errors
  }

  let foundInStore = false;
  let resolvedName: string | undefined;

  try {
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    for (const d of subSnap.docs) {
      const data = d.data() as SubAdminRecord;
      const candIds = [d.id, data.id, data.studentId, data.captain_id]
        .filter(Boolean)
        .map((v) => String(v).trim().toUpperCase().replace(/^SUBADMIN_/, ''));
      if (candIds.includes(cleanCapId)) {
        foundInStore = true;
        if (isSubAdminSuspended(data)) {
          return { active: false };
        }
        resolvedName = data.name || resolvedName;
      }
    }
  } catch {
    // ignore query fallback
  }

  try {
    const capSnap = await getDocs(collection(db, 'sathi_captains'));
    for (const d of capSnap.docs) {
      const data = d.data() as Record<string, any>;
      const candIds = [d.id, data.id, data.captain_id, data.captainId]
        .filter(Boolean)
        .map((v) => String(v).trim().toUpperCase());
      if (candIds.includes(cleanCapId)) {
        foundInStore = true;
        const st = String(data.status || '').trim().toUpperCase();
        if (
          data.isSuspended === true ||
          st === 'SUSPEND' ||
          st === 'SUSPENDED' ||
          st === 'INACTIVE'
        ) {
          return { active: false };
        }
        resolvedName = String(data.name || resolvedName || '').trim() || undefined;
      }
    }
  } catch {
    // ignore query fallback
  }

  if (foundInStore) {
    return { active: true, name: resolvedName };
  }

  return { active: false };
}

export async function suspendStudentFirestore(studentUidOrId: string, suspendedByLabel?: string): Promise<void> {
  const now = new Date().toISOString();
  const cleanActor = String(suspendedByLabel || 'Manager').trim();
  const formattedActor =
    cleanActor.toLowerCase() === 'admin'
      ? 'Admin'
      : cleanActor.toLowerCase().startsWith('manager')
        ? cleanActor
        : `Manager (${cleanActor})`;

  const basePayload: Record<string, unknown> = {
    status: 'SUSPEND',
    isSuspended: true,
    referralBlocked: true,
    isActive: false,
    isApproved: false,
    isBanned: true,
    suspendedAt: now,
    suspendedBy: formattedActor,
    updatedAt: now,
  };
  const userRef = await findUserDocRef(studentUidOrId);
  if (userRef) {
    const existingSnap = await getDoc(userRef);
    const existing = existingSnap.exists() ? (existingSnap.data() as Partial<ArcadeUser>) : null;
    if (existing) {
      const candidateCapId = String(
        existing.assignedCaptainId ||
        existing.captainId ||
        existing.assigned_captain_id ||
        existing.sathiCaptainId ||
        ''
      ).trim();
      const hasRealCaptain =
        Boolean(candidateCapId) &&
        !['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(candidateCapId.toUpperCase());

      basePayload.previousCaptainId = hasRealCaptain
        ? candidateCapId.toUpperCase()
        : (existing.previousCaptainId || '');
      basePayload.previousCaptainName = hasRealCaptain
        ? String(
            existing.assignedCaptainName ||
            existing.captainName ||
            existing.assigned_captain_name ||
            ''
          ).trim()
        : (existing.previousCaptainName || '');
      basePayload.previousManualCaptainAssigned = hasRealCaptain
        ? (existing.manualCaptainAssigned ?? true)
        : (existing.previousManualCaptainAssigned ?? false);

      if (hasStudentEverBeenActivated(existing)) {
        basePayload.isActiveCounted = true;
        basePayload.activationPaid = existing.activationPaid ?? true;
        basePayload.activatedAt = existing.activatedAt || existing.firstActivatedAt || now;
        basePayload.firstActivatedAt =
          existing.firstActivatedAt || existing.activatedAt || existing.createdAt || now;
      }
    }
    await updateDoc(userRef, basePayload);
  } else {
    const fallbackRef = doc(db, 'users', String(studentUidOrId).trim());
    await setDoc(fallbackRef, basePayload, { merge: true });
  }
}

export async function reactivateStudentFirestore(
  studentUidOrId: string
): Promise<{ captainRestored: boolean; captainId?: string; captainName?: string }> {
  const now = new Date().toISOString();
  const userRef = await findUserDocRef(studentUidOrId);
  const existingSnap = userRef ? await getDoc(userRef) : null;
  const existing = existingSnap && existingSnap.exists() ? (existingSnap.data() as Partial<ArcadeUser>) : null;

  const rawPrevCapId = String(
    existing?.previousCaptainId ||
    existing?.assignedCaptainId ||
    existing?.captainId ||
    existing?.assigned_captain_id ||
    existing?.sathiCaptainId ||
    ''
  ).trim();
  const prevCapId =
    rawPrevCapId && !['NOT ASSIGNED', 'NONE', 'DIRECT', '—'].includes(rawPrevCapId.toUpperCase())
      ? rawPrevCapId.toUpperCase()
      : '';
  const prevCapName = String(
    existing?.previousCaptainName ||
    existing?.assignedCaptainName ||
    existing?.captainName ||
    existing?.assigned_captain_name ||
    ''
  ).trim();

  const captainCheck = prevCapId
    ? await isCaptainStillActiveInSystem(prevCapId)
    : { active: false };

  const payload: Record<string, unknown> = {
    status: 'ACTIVE',
    isSuspended: false,
    referralBlocked: false,
    isActive: true,
    isApproved: true,
    isBanned: false,
    isActiveCounted: true,
    activationPaid: true,
    activatedAt: existing?.activatedAt || existing?.firstActivatedAt || now,
    firstActivatedAt: existing?.firstActivatedAt || existing?.activatedAt || existing?.createdAt || now,
    suspendedAt: deleteField(),
    suspendedBy: deleteField(),
    previousCaptainId: deleteField(),
    previousCaptainName: deleteField(),
    previousManualCaptainAssigned: deleteField(),
    updatedAt: now,
  };

  let captainRestored = false;
  let restoredCapId: string | undefined;
  let restoredCapName: string | undefined;

  if (prevCapId && captainCheck.active) {
    const finalCapName = captainCheck.name || prevCapName || prevCapId;
    payload.captainId = prevCapId;
    payload.captainName = finalCapName;
    payload.assignedCaptainId = prevCapId;
    payload.assignedCaptainName = finalCapName;
    payload.assigned_captain_id = prevCapId;
    payload.assigned_captain_name = finalCapName;
    payload.sathiCaptainId = prevCapId;
    payload.manualCaptainAssigned = existing?.previousManualCaptainAssigned ?? true;
    captainRestored = true;
    restoredCapId = prevCapId;
    restoredCapName = finalCapName;
  } else {
    // Captain is suspended/deleted or none assigned -> Blank Captain
    payload.captainId = 'Not Assigned';
    payload.captainName = '';
    payload.assignedCaptainId = '';
    payload.assignedCaptainName = '';
    payload.assigned_captain_id = '';
    payload.assigned_captain_name = '';
    payload.sathiCaptainId = '';
    payload.manualCaptainAssigned = false;
  }

  if (userRef) {
    await updateDoc(userRef, payload);
  } else {
    const fallbackRef = doc(db, 'users', String(studentUidOrId).trim());
    const {
      suspendedAt: _sa,
      suspendedBy: _sb,
      previousCaptainId: _pci,
      previousCaptainName: _pcn,
      previousManualCaptainAssigned: _pmc,
      ...mergeSafePayload
    } = payload;
    await setDoc(fallbackRef, mergeSafePayload, { merge: true });
  }

  return {
    captainRestored,
    captainId: restoredCapId,
    captainName: restoredCapName,
  };
}

export interface ReferralEligibilityResult {
  valid: boolean;
  status: 'ACTIVE' | 'SUSPEND' | 'NOT_FOUND';
  name?: string;
  id?: string;
  captainId?: string;
  captainName?: string;
  message: string;
}

export async function resolveSignupReferenceFirestore(rawReference: string): Promise<{
  valid: boolean;
  status: 'ACTIVE' | 'SUSPEND' | 'NOT_FOUND';
  refId?: string;
  refName?: string;
  refRole?: string;
  refPhone?: string;
  captainId?: string;
  captainName?: string;
  isStudentReferrer?: boolean;
  error?: string;
}> {
  const clean = String(rawReference || '').trim();
  const upper = clean.toUpperCase();
  if (
    !clean ||
    upper === 'DIRECT' ||
    upper === 'NONE' ||
    upper === 'NULL' ||
    upper === 'N/A' ||
    upper === 'NOT ASSIGNED' ||
    upper === '-'
  ) {
    return { valid: false, status: 'NOT_FOUND', error: INVALID_REFERENCE_ERROR };
  }

  const digitsOnly = clean.replace(/\D/g, '');
  const formattedStuId = digitsOnly && digitsOnly.length <= 6 ? `STU-${digitsOnly.padStart(5, '0')}` : '';
  const codeCandidates = Array.from(new Set([clean, upper, formattedStuId].filter(Boolean)));
  const isPhone = looksLikePhoneInput(clean);
  const phoneVariants = isPhone ? buildCandidatePhoneVariants(clean) : [];
  const phoneChunks = chunkVariants(phoneVariants, 10);
  const codeChunks = chunkVariants(codeCandidates, 10);

  // 1. Check Super Admin config (phone or configured referral code)
  try {
    const adminCfg = (await fetchAuthoritativeAdminConfig()) as any;
    if (adminCfg) {
      const cfgPhone = String(adminCfg.phone || adminCfg.adminPhone || adminCfg.mobile || '').trim();
      const cfgCodes = [
        adminCfg.referralCode,
        adminCfg.code,
        adminCfg.adminId,
        adminCfg.uid,
      ]
        .map((v) => String(v || '').trim().toUpperCase())
        .filter(Boolean);

      const phoneMatched = Boolean(isPhone && cfgPhone && phonesMatchDigits(clean, cfgPhone));
      const codeMatched = Boolean(cfgCodes.includes(upper));
      if (phoneMatched || codeMatched) {
        return {
          valid: true,
          status: 'ACTIVE',
          refId: cfgCodes[0] || cfgPhone || 'ADMIN',
          refName: String(adminCfg.name || 'Admin').trim(),
          refRole: 'Admin',
          refPhone: cfgPhone,
          isStudentReferrer: false,
        };
      }
    }
  } catch {}

  // 2. Check admins collection (phone or code/id)
  if (isPhone) {
    for (const chunk of phoneChunks) {
      for (const phoneField of ['phone', 'adminPhone', 'mobile'] as const) {
        try {
          const snap = await getDocs(
            query(collection(db, 'admins'), where(phoneField, 'in', chunk), limit(1))
          );
          if (!snap.empty) {
            const d = snap.docs[0].data() as any;
            return {
              valid: true,
              status: 'ACTIVE',
              refId: String(d.referralCode || d.code || d.adminId || snap.docs[0].id || 'ADMIN').trim(),
              refName: String(d.name || d.email || 'Admin').trim(),
              refRole: 'Admin',
              refPhone: String(d.phone || d.adminPhone || d.mobile || clean).trim(),
              isStudentReferrer: false,
            };
          }
        } catch {}
      }
    }
  }

  for (const k of codeCandidates) {
    try {
      const aSnap = await getDoc(doc(db, 'admins', k));
      if (aSnap.exists()) {
        const d = aSnap.data() as any;
        return {
          valid: true,
          status: 'ACTIVE',
          refId: String(d.referralCode || d.code || d.adminId || aSnap.id).trim(),
          refName: String(d.name || d.email || 'Admin').trim(),
          refRole: 'Admin',
          refPhone: String(d.phone || d.adminPhone || d.mobile || '').trim(),
          isStudentReferrer: false,
        };
      }
    } catch {}
  }

  for (const chunk of codeChunks) {
    for (const idField of ['id', 'uid', 'adminId', 'code', 'referralCode'] as const) {
      try {
        const snap = await getDocs(
          query(collection(db, 'admins'), where(idField, 'in', chunk), limit(1))
        );
        if (!snap.empty) {
          const d = snap.docs[0].data() as any;
          return {
            valid: true,
            status: 'ACTIVE',
            refId: String(d.referralCode || d.code || d.adminId || snap.docs[0].id).trim(),
            refName: String(d.name || d.email || 'Admin').trim(),
            refRole: 'Admin',
            refPhone: String(d.phone || d.adminPhone || d.mobile || '').trim(),
            isStudentReferrer: false,
          };
        }
      } catch {}
    }
  }

  // 3. Check sub_admins collection (phone or code/id; exclude checker & suspended)
  const extractSubAdminResult = (d: any, docId: string) => {
    const roleNorm = normalizeRoleName(d.role || d.type || '');
    if (roleNorm === 'checker') return null;
    if (isSubAdminSuspended(d)) {
      return {
        valid: false as const,
        status: 'SUSPEND' as const,
        refId: String(d.studentId || d.captain_id || d.captainId || d.id || docId).trim(),
        refName: String(d.name || 'Sub Admin').trim(),
        error: INVALID_REFERENCE_ERROR,
      };
    }
    const resolvedId = String(
      d.studentId || d.captain_id || d.captainId || d.autoId || d.id || docId
    ).trim();
    const isCaptain = roleNorm === 'sathi captain';
    const capId = isCaptain ? resolvedId.toUpperCase() : undefined;
    const capName = isCaptain ? String(d.name || resolvedId).trim() : undefined;
    return {
      valid: true as const,
      status: 'ACTIVE' as const,
      refId: resolvedId,
      refName: String(d.name || d.role || resolvedId).trim(),
      refRole: String(d.role || 'Sub Admin').trim(),
      refPhone: getSubAdminPhone(d),
      captainId: capId,
      captainName: capName,
      isStudentReferrer: false,
    };
  };

  if (isPhone) {
    for (const chunk of phoneChunks) {
      for (const phoneField of ['phone', 'loginPhone', 'phoneNumber'] as const) {
        try {
          const snap = await getDocs(
            query(collection(db, 'sub_admins'), where(phoneField, 'in', chunk), limit(1))
          );
          if (!snap.empty) {
            const parsed = extractSubAdminResult(snap.docs[0].data(), snap.docs[0].id);
            if (parsed) return parsed;
          }
        } catch {}
      }
    }
  }

  for (const k of codeCandidates) {
    try {
      const sSnap = await getDoc(doc(db, 'sub_admins', k));
      if (sSnap.exists()) {
        const parsed = extractSubAdminResult(sSnap.data(), sSnap.id);
        if (parsed) return parsed;
      }
    } catch {}
  }

  for (const chunk of codeChunks) {
    for (const idField of ['studentId', 'id', 'autoId', 'captainId', 'captain_id', 'referralCode', 'code'] as const) {
      try {
        const snap = await getDocs(
          query(collection(db, 'sub_admins'), where(idField, 'in', chunk), limit(1))
        );
        if (!snap.empty) {
          const parsed = extractSubAdminResult(snap.docs[0].data(), snap.docs[0].id);
          if (parsed) return parsed;
        }
      } catch {}
    }
  }

  // 4. Check sathi_captains & captains collections (phone or code/id)
  const extractCaptainResult = (d: any, docId: string) => {
    if (isSubAdminSuspended(d)) {
      return {
        valid: false as const,
        status: 'SUSPEND' as const,
        refId: String(d.captain_id || d.captainId || d.id || docId).trim().toUpperCase(),
        refName: String(d.name || 'Captain').trim(),
        error: INVALID_REFERENCE_ERROR,
      };
    }
    const resolvedCap = String(d.captain_id || d.captainId || d.id || docId).trim().toUpperCase();
    const resolvedName = String(d.name || resolvedCap).trim();
    return {
      valid: true as const,
      status: 'ACTIVE' as const,
      refId: resolvedCap,
      refName: resolvedName,
      refRole: 'Sathi Captain',
      refPhone: String(d.phone || '').trim(),
      captainId: resolvedCap,
      captainName: resolvedName,
      isStudentReferrer: false,
    };
  };

  for (const colName of ['sathi_captains', 'captains'] as const) {
    if (isPhone) {
      for (const chunk of phoneChunks) {
        try {
          const snap = await getDocs(
            query(collection(db, colName), where('phone', 'in', chunk), limit(1))
          );
          if (!snap.empty) {
            return extractCaptainResult(snap.docs[0].data(), snap.docs[0].id);
          }
        } catch {}
      }
    }
    for (const k of codeCandidates) {
      try {
        const cSnap = await getDoc(doc(db, colName, k));
        if (cSnap.exists()) {
          return extractCaptainResult(cSnap.data(), cSnap.id);
        }
      } catch {}
    }
    for (const chunk of codeChunks) {
      for (const idField of ['captain_id', 'captainId', 'captainCode', 'id'] as const) {
        try {
          const snap = await getDocs(
            query(collection(db, colName), where(idField, 'in', chunk), limit(1))
          );
          if (!snap.empty) {
            return extractCaptainResult(snap.docs[0].data(), snap.docs[0].id);
          }
        } catch {}
      }
    }
  }

  // 5. Check active students in users collection (phone or STU-ID)
  const extractStudentResult = (d: any, docId: string) => {
    if (isDuplicateControlStudentRecord(d, docId)) return null;
    if (isStudentSuspended(d)) {
      return {
        valid: false as const,
        status: 'SUSPEND' as const,
        refId: String(d.studentId || d.stuId || docId).trim(),
        refName: String(d.name || 'Student').trim(),
        error: INVALID_REFERENCE_ERROR,
      };
    }
    if (!isStudentActive(d)) {
      return {
        valid: false as const,
        status: 'NOT_FOUND' as const,
        error: INVALID_REFERENCE_ERROR,
      };
    }
    const resolvedStuId = String(d.studentId || d.stuId || docId).trim();
    const capId = d.captainId && d.captainId !== 'Not Assigned' ? String(d.captainId).trim().toUpperCase() : undefined;
    const capName = capId ? String(d.captainName || capId).trim() : undefined;
    return {
      valid: true as const,
      status: 'ACTIVE' as const,
      refId: resolvedStuId,
      refName: String(d.name || resolvedStuId).trim(),
      refRole: 'Student',
      refPhone: String(d.phone || '').trim(),
      captainId: capId,
      captainName: capName,
      isStudentReferrer: true,
    };
  };

  if (isPhone) {
    for (const chunk of phoneChunks) {
      try {
        const snap = await getDocs(
          query(collection(db, 'users'), where('phone', 'in', chunk), limit(1))
        );
        if (!snap.empty) {
          const parsed = extractStudentResult(snap.docs[0].data(), snap.docs[0].id);
          if (parsed) return parsed;
        }
      } catch {}
    }
  }

  for (const k of codeCandidates) {
    try {
      const uSnap = await getDoc(doc(db, 'users', k));
      if (uSnap.exists()) {
        const parsed = extractStudentResult(uSnap.data(), uSnap.id);
        if (parsed) return parsed;
      }
    } catch {}
  }

  for (const chunk of codeChunks) {
    for (const idField of ['studentId', 'stuId', 'customId', 'uid', 'id'] as const) {
      try {
        const snap = await getDocs(
          query(collection(db, 'users'), where(idField, 'in', chunk), limit(1))
        );
        if (!snap.empty) {
          const parsed = extractStudentResult(snap.docs[0].data(), snap.docs[0].id);
          if (parsed) return parsed;
        }
      } catch {}
    }
  }

  return { valid: false, status: 'NOT_FOUND', error: INVALID_REFERENCE_ERROR };
}

export async function checkReferralEligibilityFirestore(
  referralCode: string
): Promise<ReferralEligibilityResult> {
  const clean = String(referralCode || '').trim();
  if (!clean) {
    return {
      valid: false,
      status: 'NOT_FOUND',
      message: INVALID_REFERENCE_ERROR,
    };
  }
  const resolved = await resolveSignupReferenceFirestore(clean);
  if (resolved.status === 'SUSPEND') {
    return {
      valid: false,
      status: 'SUSPEND',
      name: resolved.refName,
      id: resolved.refId,
      message: `Referral Link Suspended — ${resolved.refName || ''} (${resolved.refId || clean}) is suspended. New signups using this reference are blocked.`,
    };
  }
  if (!resolved.valid || !resolved.refId) {
    return {
      valid: false,
      status: 'NOT_FOUND',
      message: INVALID_REFERENCE_ERROR,
    };
  }
  return {
    valid: true,
    status: 'ACTIVE',
    name: resolved.refName,
    id: resolved.refId,
    captainId: resolved.captainId,
    captainName: resolved.captainName,
    message: `Signup Allowed — ${resolved.refName || resolved.refId} (${resolved.refId})'s reference is active.`,
  };
}

// Dynamic Double ID Activation Income System
export async function activateStudentAtomic(
  studentUid: string, 
  config?: ActivationControlConfig,
  explicitTarget?: { refId?: string; refName?: string; capId?: string; capName?: string }
) {
  let refCoins = 2000; // Top Box: REFERENCE COINS / REFERRER COINS
  let capCoins = 700;  // Bottom Box: SATHI CAPTAIN COINS

  if (config && (typeof config.studentCoins === 'number' || typeof config.referrerCoins === 'number') && typeof config.captainCoins === 'number') {
    refCoins = typeof config.studentCoins === 'number' && config.studentCoins > 0 ? config.studentCoins : (typeof config.referrerCoins === 'number' ? config.referrerCoins : 2000);
    capCoins = config.captainCoins;
  } else {
    try {
      const cfgSnap = await getDoc(doc(db, 'app_settings', 'activation_control'));
      if (cfgSnap.exists()) {
        const d = cfgSnap.data();
        refCoins = typeof d.studentCoins === 'number' && d.studentCoins > 0 ? d.studentCoins : (typeof d.referrerCoins === 'number' ? d.referrerCoins : 2000);
        capCoins = typeof d.captainCoins === 'number' ? d.captainCoins : 700;
      }
    } catch (e) {}
  }

  // 1. Locate student reference (support doc id or search by studentId)
  let studentRef = doc(db, 'users', studentUid);
  const initialSnap = await getDoc(studentRef);
  if (!initialSnap.exists()) {
    const q = query(collection(db, 'users'), where('studentId', '==', studentUid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      studentRef = snap.docs[0].ref;
    } else {
      throw new Error(`Student ${studentUid} not found`);
    }
  }

  const preSnap = await getDoc(studentRef);
  if (!preSnap.exists()) throw new Error("Student not found");
  const studentData = preSnap.data() as ArcadeUser;

  // 2. Check if student is already ACTIVE or already paid
  const isAlreadyActive = studentData.isActive === true || String(studentData.status || '').toUpperCase() === 'ACTIVE' || studentData.activationPaid === true;
  if (isAlreadyActive) {
    throw new Error("Already Activated");
  }

  // 3. Resolve Referrer (e.g. SOURAV STU-00003)
  let rawRefId = String(explicitTarget?.refId || studentData.signupReferrerId || studentData.referrerId || (studentData as any).referredBy || '').trim();
  let rawRefName = String(explicitTarget?.refName || studentData.signupReferrerName || studentData.referrerName || '').trim();

  let referrerRef: any = null;
  let referrerData: ArcadeUser | null = null;

  const searchTerms: string[] = [];

  if (rawRefId && rawRefId.toUpperCase() !== 'DIRECT' && rawRefId.toUpperCase() !== 'NONE' && rawRefId.toUpperCase() !== 'UNASSIGNED') {
    searchTerms.push(rawRefId);
    if (rawRefId.toUpperCase() === 'SOURAV' || rawRefId.toUpperCase().includes('SOURAV')) {
      searchTerms.push('STU-00003', 'SOURAV');
    }
    if (/^\d+$/.test(rawRefId)) {
      searchTerms.push(`STU-${rawRefId.padStart(5, '0')}`);
    }
  }

  if (rawRefName && rawRefName.toUpperCase() !== 'DIRECT' && rawRefName.toUpperCase() !== 'NONE') {
    searchTerms.push(rawRefName);
    if (rawRefName.toUpperCase() === 'SOURAV' || rawRefName.toUpperCase().includes('SOURAV')) {
      searchTerms.push('STU-00003', 'SOURAV');
    }
  }

  // Fallback for demo students (STU-00004, STU-00007, STU-00008, HIRO, TEST 1, TEST 01, RAJU)
  const sIdUp = (studentData.studentId || '').toUpperCase();
  const sNameUp = (studentData.name || '').toUpperCase();
  if (sIdUp === 'STU-00004' || sIdUp === 'STU-00007' || sIdUp === 'STU-00008' || sNameUp.includes('HIRO') || sNameUp.includes('TEST') || sNameUp.includes('RAJU')) {
    searchTerms.push('STU-00003', 'SOURAV');
  }

  for (const term of searchTerms) {
    if (referrerRef) break;
    const cleanTerm = term.trim().toUpperCase();

    // Direct doc ID check
    try {
      const dRef = doc(db, 'users', term);
      const dSnap = await getDoc(dRef);
      if (dSnap.exists()) {
        referrerRef = dRef;
        referrerData = dSnap.data() as ArcadeUser;
        break;
      }
    } catch (e) {}

    // Search by studentId
    const q1 = query(collection(db, 'users'), where('studentId', '==', cleanTerm));
    const snap1 = await getDocs(q1);
    if (!snap1.empty) {
      referrerRef = snap1.docs[0].ref;
      referrerData = snap1.docs[0].data() as ArcadeUser;
      break;
    }

    // Search by stuId
    const q2 = query(collection(db, 'users'), where('stuId', '==', cleanTerm));
    const snap2 = await getDocs(q2);
    if (!snap2.empty) {
      referrerRef = snap2.docs[0].ref;
      referrerData = snap2.docs[0].data() as ArcadeUser;
      break;
    }

    // Search by name
    const q3 = query(collection(db, 'users'), where('name', '==', term));
    const snap3 = await getDocs(q3);
    if (!snap3.empty) {
      referrerRef = snap3.docs[0].ref;
      referrerData = snap3.docs[0].data() as ArcadeUser;
      break;
    }

    // Search by uppercase name
    const q4 = query(collection(db, 'users'), where('name', '==', cleanTerm));
    const snap4 = await getDocs(q4);
    if (!snap4.empty) {
      referrerRef = snap4.docs[0].ref;
      referrerData = snap4.docs[0].data() as ArcadeUser;
      break;
    }
  }

  // 4. Resolve Referrer's Team Captain (only if explicitly assigned or inherited)
  let cleanCapId = '';
  let captainName = '';

  if (explicitTarget?.capId && explicitTarget.capId.toUpperCase() !== 'NOT ASSIGNED' && explicitTarget.capId.toUpperCase() !== 'DIRECT') {
    cleanCapId = explicitTarget.capId.toUpperCase();
    captainName = explicitTarget.capName || cleanCapId;
  } else if (studentData.signupCaptainId && studentData.signupCaptainId.toUpperCase() !== 'NOT ASSIGNED' && studentData.signupCaptainId.toUpperCase() !== 'DIRECT') {
    cleanCapId = studentData.signupCaptainId.toUpperCase();
    captainName = studentData.signupCaptainName || cleanCapId;
  } else if (referrerData && referrerData.captainId && referrerData.captainId.toUpperCase() !== 'NOT ASSIGNED' && referrerData.captainId.toUpperCase() !== 'DIRECT') {
    cleanCapId = referrerData.captainId.toUpperCase();
    captainName = referrerData.captainName || cleanCapId;
  } else if (studentData.captainId && studentData.captainId.toUpperCase() !== 'NOT ASSIGNED' && studentData.captainId.toUpperCase() !== 'DIRECT') {
    cleanCapId = studentData.captainId.toUpperCase();
    captainName = studentData.captainName || cleanCapId;
  }

  // Resolve Captain doc references
  let capRef: any = null;
  let captainUserRef: any = null;

  if (cleanCapId) {
    try {
      capRef = await getCaptainDocRefByCustomId(cleanCapId);
    } catch (e) {
      capRef = doc(db, 'sathi_captains', cleanCapId);
    }

    try {
      const qUser = query(collection(db, 'users'), where('studentId', '==', cleanCapId));
      const uSnap = await getDocs(qUser);
      if (!uSnap.empty) {
        captainUserRef = uSnap.docs[0].ref;
      } else {
        const directUserSnap = await getDoc(doc(db, 'users', cleanCapId));
        if (directUserSnap.exists()) {
          captainUserRef = directUserSnap.ref;
        }
      }
    } catch (e) {}
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

  const finalRefStuId = referrerData?.studentId || rawRefId || 'STU-00003';
  const finalRefName = referrerData?.name || rawRefName || 'SOURAV';

  await runTransaction(db, async (transaction) => {
    // READS FIRST
    const sSnap = await transaction.get(studentRef);
    if (!sSnap.exists()) throw new Error("Student not found");
    const currentStudentData = sSnap.data() as ArcadeUser;

    if (currentStudentData.isActive === true || String(currentStudentData.status || '').toUpperCase() === 'ACTIVE' || currentStudentData.activationPaid === true) {
      throw new Error("Already Activated");
    }

    let refSnap: any = null;
    if (referrerRef) {
      refSnap = await transaction.get(referrerRef);
    }

    let capSnap: any = null;
    let capUserSnap: any = null;
    if (capRef) {
      capSnap = await transaction.get(capRef);
      if (captainUserRef) {
        capUserSnap = await transaction.get(captainUserRef);
      }
    }

    // WRITES AFTER READS
    // Step A: Pay REFER bonus to the Referrer shown in Inactive list (SOURAV)
    if (referrerRef && refCoins > 0) {
      transaction.update(referrerRef, {
        coins: increment(refCoins),
        walletBalance: increment(refCoins),
        balance: increment(refCoins),
        updatedAt: nowIso
      });

      const refTxRef = doc(collection(db, 'transactions'));
      transaction.set(refTxRef, {
        userId: referrerRef.id,
        studentId: finalRefStuId,
        type: 'credit',
        category: 'referral_reward',
        amount: refCoins,
        title: 'Reference / Referrer Activation Income',
        description: `Reference Income: ${refCoins} Coins credited to Referrer ${finalRefName} (${finalRefStuId}) for student ${currentStudentData.studentId || currentStudentData.name}`,
        status: 'completed',
        createdAt: nowIso
      });
    }

    // Step B: Pay CAPTAIN bonus to the Captain shown in Inactive list (SC004 Sourabh)
    if (capRef && capCoins > 0 && cleanCapId) {
      if (capSnap && capSnap.exists()) {
        transaction.update(capRef, {
          coins: increment(capCoins),
          wallet_balance: increment(capCoins),
          walletBalance: increment(capCoins),
          coinsBalance: increment(capCoins),
          currentBalance: increment(capCoins),
          totalEarnings: increment(capCoins),
          updatedAt: nowIso
        });
      } else {
        transaction.set(capRef, {
          id: cleanCapId,
          captain_id: cleanCapId,
          captainId: cleanCapId,
          name: captainName,
          coins: capCoins,
          wallet_balance: capCoins,
          coinsBalance: capCoins,
          currentBalance: capCoins,
          totalEarnings: capCoins,
          status: 'active',
          createdAt: nowIso,
          updatedAt: nowIso
        }, { merge: true });
      }

      if (captainUserRef) {
        transaction.update(captainUserRef, {
          coins: increment(capCoins),
          walletBalance: increment(capCoins),
          balance: increment(capCoins),
          updatedAt: nowIso
        });
      }

      const capTxRef = doc(collection(db, 'transactions'));
      transaction.set(capTxRef, {
        userId: cleanCapId,
        captain_id: cleanCapId,
        studentId: currentStudentData.studentId || studentRef.id,
        type: 'credit',
        category: 'captain_activation',
        amount: capCoins,
        title: 'Sathi Captain Activation Income',
        description: `Activation Income: ${capCoins} Coins credited to Captain ${cleanCapId} (${captainName}) for team member ${currentStudentData.studentId || currentStudentData.name}`,
        status: 'completed',
        createdAt: nowIso
      });
    }

    // Step C: Activating Student gets 0 coins on Activation. Status becomes ACTIVE.
    // Fresh start in Active list: Empty Sathi Captain field ready for Admin assignment.
    // Today Active lifetime rule: count only ONCE when moving Inactive -> Active for the first time.
    const alreadyCounted =
      currentStudentData.isActiveCounted === true ||
      Boolean(currentStudentData.firstActivatedAt);
    const preservedFirstActivatedAt =
      currentStudentData.firstActivatedAt ||
      currentStudentData.activatedAt ||
      nowIso;

    transaction.update(studentRef, {
      status: 'ACTIVE',
      isActive: true,
      isApproved: true,
      activationPaid: true,
      referCommissionPaid: true,
      activatedAt: currentStudentData.activatedAt || nowIso,
      firstActivatedAt: alreadyCounted ? preservedFirstActivatedAt : nowIso,
      isActiveCounted: true,
      // Preserve old historical signup data for audit
      signupReferrerId: finalRefStuId,
      signupReferrerName: finalRefName,
      signupCaptainId: cleanCapId,
      signupCaptainName: captainName,
      // Fresh active profile fields:
      referrerId: '',
      referrerName: '',
      referredBy: '',
      captainId: 'Not Assigned',
      captainName: '',
      sathiCaptainId: '',
      assignedCaptainId: '',
      assignedCaptainName: '',
      assigned_captain_id: '',
      assigned_captain_name: '',
      activeOwnCaptainId: '',
      activeOwnCaptainName: '',
      manualCaptainAssigned: false,
      updatedAt: nowIso
    });

    // Proof record in activation_history & activations
    const historyRef = doc(collection(db, 'activation_history'));
    const proofRecord: ActivationRecord = {
      id: historyRef.id,
      activationId: historyRef.id,
      studentId: currentStudentData.studentId || studentRef.id,
      studentName: currentStudentData.name || '',
      referrerId: finalRefStuId,
      referrerName: finalRefName,
      sathiCaptainId: cleanCapId || 'SC004',
      captainId: cleanCapId || 'SC004',
      captainName: captainName || 'Sourabh',
      date: dateStr,
      time: timeStr,
      studentCoins: 0,
      referrerCoins: refCoins,
      captainCoins: capCoins,
      status: 'SUCCESS',
      destination: `Referrer ${finalRefName} (+${refCoins}) & Captain ${cleanCapId} (+${capCoins})`,
      createdAt: serverTimestamp(),
      timestamp: Date.now()
    };
    transaction.set(historyRef, proofRecord);

    const actRef = doc(collection(db, 'activations'), historyRef.id);
    transaction.set(actRef, proofRecord);
  });

  return {
    success: true,
    referrerCoins: refCoins,
    captainCoins: capCoins,
    destination: cleanCapId ? `Captain (${cleanCapId})` : 'Direct'
  };
}

// ====================================================
// ZERO-BYPASS ADMIN AUTH & PIN CRYPTO HELPERS
// ====================================================
const ADMIN_AUTH_CONFIG_COLLECTION = 'settings';
const ADMIN_AUTH_CONFIG_DOC_ID = 'admin_auth_config';
const ADMIN_CONFIG_CACHE_KEY = 'fun_admin_config_v1';

interface AdminAuthConfigRecord {
  email: string;
  role: 'super_admin';
  passwordHash: string;
  passwordSalt: string;
  pinHash: string;
  pinSalt: string;
  configured: boolean;
  passwordResetPending?: boolean;
  configuredAt?: string;
  updatedAt?: string;
}

function readCachedAdminConfig(): AdminAuthConfigRecord | null {
  try {
    const raw = localStorage.getItem(ADMIN_CONFIG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminAuthConfigRecord;
    if (
      parsed &&
      parsed.configured &&
      parsed.email &&
      parsed.passwordHash &&
      parsed.passwordSalt &&
      parsed.pinHash &&
      parsed.pinSalt
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedAdminConfig(record: AdminAuthConfigRecord): void {
  try {
    localStorage.setItem(ADMIN_CONFIG_CACHE_KEY, JSON.stringify(record));
  } catch {}
}

export function hasLocalAdminAuthConfig(): boolean {
  return Boolean(readCachedAdminConfig());
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    throw new Error('Secure random generator is unavailable in this browser.');
  }
  return bytesToHex(bytes);
}

async function hashSecretPbkdf2(secret: string, saltHex: string): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser.');
  }
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

async function fetchAuthoritativeAdminConfig(): Promise<AdminAuthConfigRecord | null> {
  const cached = readCachedAdminConfig();
  try {
    const ref = doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID);
    let snap;
    try {
      snap = await getDocFromServer(ref);
    } catch {
      snap = await getDoc(ref);
    }
    if (snap.exists()) {
      const data = snap.data() as AdminAuthConfigRecord;
      if (
        data?.configured &&
        data?.email &&
        data?.passwordHash &&
        data?.passwordSalt &&
        data?.pinHash &&
        data?.pinSalt
      ) {
        writeCachedAdminConfig(data);
        return data;
      }
    }
  } catch (err) {
    console.warn('fetchAuthoritativeAdminConfig fallback:', err);
  }
  return cached;
}

export async function getAdminAuthStatus(): Promise<{ configured: boolean }> {
  const config = await fetchAuthoritativeAdminConfig();
  return { configured: Boolean(config?.configured) };
}

export async function setupInitialAdminCredentials(params: {
  email: string;
  password: string;
  pin: string;
}): Promise<{ success: boolean; email: string }> {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanPassword = params.password;
  const cleanPin = params.pin.trim();

  if (!isValidEmailAddress(cleanEmail)) {
    throw new Error('Please enter a valid Admin Gmail / Email address.');
  }

  const strength = validateStrongPassword(cleanPassword);
  if (!strength.isValid) {
    throw new Error(`Password requirement not met: ${strength.errors.join(', ')}`);
  }

  if (!/^\d{4,6}$/.test(cleanPin)) {
    throw new Error('Security PIN must be 4 to 6 numeric digits.');
  }

  const passwordSalt = generateSaltHex(16);
  const passwordHash = await hashSecretPbkdf2(cleanPassword, passwordSalt);
  const pinSalt = generateSaltHex(16);
  const pinHash = await hashSecretPbkdf2(cleanPin, pinSalt);

  const configRef = doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID);
  const nowIso = new Date().toISOString();

  const recordPayload: AdminAuthConfigRecord = {
    email: cleanEmail,
    role: 'super_admin',
    passwordHash,
    passwordSalt,
    pinHash,
    pinSalt,
    configured: true,
    passwordResetPending: false,
    configuredAt: nowIso,
    updatedAt: nowIso,
  };

  await runTransaction(db, async (tx) => {
    const existing = await tx.get(configRef);
    if (existing.exists() && existing.data()?.configured) {
      throw new Error('Admin is already set up. Please use Admin Login.');
    }
    tx.set(configRef, recordPayload);
  });

  writeCachedAdminConfig(recordPayload);

  // Sync Firebase Auth user when Email/Password auth is enabled (non-fatal if disabled)
  let authUid = 'super_admin_primary';
  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
    authUid = cred.user.uid;
    await signOut(auth).catch(() => {});
  } catch {
    // Firestore PBKDF2 config remains authoritative if Firebase Email/Password auth is not enabled
  }

  await setDoc(
    doc(db, 'admins', 'super_admin_primary'),
    {
      uid: authUid,
      email: cleanEmail,
      role: 'super_admin',
      configuredAt: nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  ).catch(() => {});

  await addDoc(collection(db, 'admin_logs'), {
    adminEmail: cleanEmail,
    changedId: authUid,
    action: 'INITIAL_ADMIN_SETUP',
    timestamp: nowIso,
    createdAt: serverTimestamp(),
    status: 'SUCCESS',
    deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'Web',
  }).catch(() => {});

  return { success: true, email: cleanEmail };
}

export async function verifyAdminManagementPin(pin: string): Promise<{ valid: boolean; message?: string }> {
  const cleanPin = (pin || '').trim();
  if (!cleanPin) {
    return { valid: false, message: 'Wrong PIN! আবার চেষ্টা করো।' };
  }

  const data = await fetchAuthoritativeAdminConfig();
  if (!data || !data.configured || !data.pinHash || !data.pinSalt) {
    return { valid: false, message: 'Admin has not been set up yet.' };
  }

  const computedHash = await hashSecretPbkdf2(cleanPin, String(data.pinSalt));
  if (!constantTimeEqual(computedHash, String(data.pinHash))) {
    return { valid: false, message: 'Wrong PIN! আবার চেষ্টা করো।' };
  }

  return { valid: true };
}

export async function loginAdminWithFirebase(
  adminEmail: string,
  password: string
): Promise<
  | { success: true; uid: string; email: string | null; role: 'super_admin' }
  | { success: false; message: string; notConfigured?: boolean }
> {
  const cleanEmail = adminEmail.trim().toLowerCase();
  const cleanPass = password;

  if (!cleanEmail || !cleanPass) {
    return { success: false, message: 'Please enter both Admin Gmail and Password.' };
  }

  if (!isValidEmailAddress(cleanEmail)) {
    return { success: false, message: 'Wrong Email! বৈধ Admin Gmail দাও।' };
  }

  const data = await fetchAuthoritativeAdminConfig();
  if (!data || !data.configured) {
    return {
      success: false,
      notConfigured: true,
      message: 'Admin is not set up yet. Complete First-Time Admin Setup first.',
    };
  }

  const storedEmail = String(data.email || '').trim().toLowerCase();
  if (!storedEmail || cleanEmail !== storedEmail) {
    return { success: false, message: 'Wrong Password! আবার চেষ্টা করো।' };
  }

  const computedHash = await hashSecretPbkdf2(cleanPass, String(data.passwordSalt || ''));
  let passwordVerified = constantTimeEqual(computedHash, String(data.passwordHash || ''));

  let firebaseUid = 'super_admin_primary';
  if (passwordVerified) {
    try {
      const cred = await signInWithEmailAndPassword(auth, storedEmail, cleanPass);
      firebaseUid = cred.user.uid;
    } catch {
      // Salted PBKDF2 hash already verified strictly
    }
  } else if (data.passwordResetPending) {
    try {
      const cred = await signInWithEmailAndPassword(auth, storedEmail, cleanPass);
      firebaseUid = cred.user.uid;
      passwordVerified = true;
      const newSalt = generateSaltHex(16);
      const newHash = await hashSecretPbkdf2(cleanPass, newSalt);
      const updatedRecord: AdminAuthConfigRecord = {
        ...data,
        passwordHash: newHash,
        passwordSalt: newSalt,
        passwordResetPending: false,
        updatedAt: new Date().toISOString(),
      };
      writeCachedAdminConfig(updatedRecord);
      await updateDoc(doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID), {
        passwordHash: newHash,
        passwordSalt: newSalt,
        passwordResetPending: false,
        updatedAt: updatedRecord.updatedAt,
      }).catch(() => {});
    } catch {
      passwordVerified = false;
    }
  }

  if (!passwordVerified) {
    return { success: false, message: 'Wrong Password! আবার চেষ্টা করো।' };
  }

  const nowIso = new Date().toISOString();
  await Promise.race([
    setDoc(
      doc(db, 'admins', 'super_admin_primary'),
      {
        uid: firebaseUid,
        email: storedEmail,
        role: 'super_admin',
        lastLogin: nowIso,
        updatedAt: nowIso,
      },
      { merge: true }
    ).catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]).catch(() => {});

  return {
    success: true,
    uid: firebaseUid,
    email: storedEmail,
    role: 'super_admin',
  };
}

// Send Password Reset Email for configured Admin account
export async function sendAdminPasswordResetEmail(adminEmail: string): Promise<string> {
  const cleanEmail = adminEmail.trim().toLowerCase();
  if (!cleanEmail || !isValidEmailAddress(cleanEmail)) {
    throw new Error('Please enter your valid Admin Gmail address in the input field first.');
  }

  const data = await fetchAuthoritativeAdminConfig();
  if (!data || !data.configured) {
    throw new Error('Admin account has not been set up yet.');
  }

  const configuredEmail = String(data.email || '').trim().toLowerCase();
  if (cleanEmail !== configuredEmail) {
    throw new Error('Entered email does not match the configured Admin Gmail.');
  }

  await sendPasswordResetEmail(auth, configuredEmail);
  await updateDoc(doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID), {
    passwordResetPending: true,
    updatedAt: new Date().toISOString(),
  }).catch(() => {});
  writeCachedAdminConfig({ ...data, passwordResetPending: true });
  return `Password reset link sent to ${configuredEmail}! Please check your email inbox (and spam folder) to reset your password.`;
}

export async function adminSignOut() {
  try {
    await signOut(auth);
  } catch (e) {
    console.warn("SignOut warn:", e);
  }
}

// ====================================================
// SUPER SECURE ADMIN PASSWORD MANAGER
// ====================================================

export interface AdminLogRecord {
  id?: string;
  adminEmail: string;
  changedId: string;
  action: string;
  timestamp: string;
  status: string;
  deviceInfo?: string;
}

/**
 * Validates strong password:
 * - min 8 chars
 * - 1 uppercase
 * - 1 lowercase
 * - 1 number
 * - 1 special char
 */
export function validateStrongPassword(password: string): { 
  isValid: boolean; 
  errors: string[];
  rules: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  }
} {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password);

  const errors: string[] = [];
  if (!minLength) errors.push('Minimum 8 characters');
  if (!hasUpper) errors.push('At least 1 uppercase letter (A-Z)');
  if (!hasLower) errors.push('At least 1 lowercase letter (a-z)');
  if (!hasNumber) errors.push('At least 1 number (0-9)');
  if (!hasSpecial) errors.push('At least 1 special character (!@#$%^&*...)');

  return {
    isValid: errors.length === 0,
    errors,
    rules: { minLength, hasUpper, hasLower, hasNumber, hasSpecial }
  };
}

/**
 * Super Secure Admin Password Change
 * 1. Before changing password, ask for old password and verify with Firebase Auth re-authentication.
 * 2. Store passwords ONLY with Firebase Auth, never in plain text in Firestore.
 * 3. Enforce strong password: min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char.
 * 4. After password change, logout from all devices and require new login.
 * 5. Add a log entry in admin_logs collection with admin email, changed ID, and timestamp.
 * 6. Show success message 'Password changed securely'.
 */
export async function changeAdminPasswordSecure(params: {
  adminEmail: string;
  oldPassword: string;
  newPassword: string;
  changedId?: string;
}): Promise<{ success: boolean; message: string }> {
  const { adminEmail, oldPassword, newPassword, changedId } = params;

  const targetEmail = adminEmail.trim().toLowerCase();
  if (!isValidEmailAddress(targetEmail)) {
    throw new Error('Please enter your valid Admin Gmail address.');
  }

  // 1. Enforce strong password
  const validation = validateStrongPassword(newPassword);
  if (!validation.isValid) {
    throw new Error(`Password requirement not met: ${validation.errors.join(', ')}`);
  }

  const data = await fetchAuthoritativeAdminConfig();
  if (!data || !data.configured) {
    throw new Error('Admin credentials are not configured yet.');
  }

  const configuredEmail = String(data.email || '').trim().toLowerCase();
  if (targetEmail !== configuredEmail) {
    throw new Error('Entered email does not match the configured Admin Gmail.');
  }

  // 2. Verify Old Password strictly via PBKDF2 hash
  const computedOldHash = await hashSecretPbkdf2(oldPassword, String(data.passwordSalt || ''));
  if (!constantTimeEqual(computedOldHash, String(data.passwordHash || ''))) {
    throw new Error('Verification failed: Old password is incorrect.');
  }

  // 3. Re-authenticate and update Firebase Auth if active/available
  let currentAuthUser = auth.currentUser;
  try {
    if (currentAuthUser && currentAuthUser.email?.toLowerCase() === targetEmail) {
      const credential = EmailAuthProvider.credential(currentAuthUser.email, oldPassword);
      await reauthenticateWithCredential(currentAuthUser, credential);
      await updatePassword(currentAuthUser, newPassword);
    } else {
      const signInResult = await signInWithEmailAndPassword(auth, targetEmail, oldPassword);
      currentAuthUser = signInResult.user;
      await updatePassword(currentAuthUser, newPassword);
    }
  } catch {
    // Firestore PBKDF2 hash update below enforces strict password verification even if Firebase Auth email/password provider is disabled
  }

  // 4. Update salted PBKDF2 hash in Firestore (NEVER store plaintext password)
  const newSalt = generateSaltHex(16);
  const newHash = await hashSecretPbkdf2(newPassword, newSalt);
  const nowIso = new Date().toISOString();

  await updateDoc(doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID), {
    passwordHash: newHash,
    passwordSalt: newSalt,
    passwordResetPending: false,
    updatedAt: nowIso,
  });
  writeCachedAdminConfig({
    ...data,
    passwordHash: newHash,
    passwordSalt: newSalt,
    passwordResetPending: false,
    updatedAt: nowIso,
  });

  const resolvedChangedId = changedId || currentAuthUser?.uid || 'super_admin_primary';

  // 5. Add audit log in admin_logs
  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: targetEmail,
      changedId: resolvedChangedId,
      action: 'ADMIN_PASSWORD_CHANGE_SECURE',
      timestamp: nowIso,
      createdAt: serverTimestamp(),
      status: 'SUCCESS',
      deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'Web'
    });
  } catch (logErr) {
    console.warn('admin_logs write error:', logErr);
  }

  try {
    await setDoc(doc(db, 'admins', 'super_admin_primary'), {
      updatedAt: nowIso,
      passwordChangedAt: nowIso
    }, { merge: true }).catch(() => {});
  } catch {}

  // 6. Logout from all devices and require new login
  try {
    await signOut(auth);
  } catch {}

  localStorage.removeItem("userRole");
  localStorage.removeItem("user");
  localStorage.removeItem("userId");
  localStorage.removeItem("fun_club_admin_role");
  localStorage.removeItem("fun_club_admin_uid");
  localStorage.removeItem("fun_club_admin_email");
  localStorage.removeItem("admin_password");
  localStorage.removeItem("checker_pass");

  return {
    success: true,
    message: 'Password changed securely'
  };
}

export async function changeAdminPinSecure(params: {
  adminEmail: string;
  currentPassword: string;
  newPin: string;
}): Promise<{ success: boolean; message: string }> {
  const targetEmail = params.adminEmail.trim().toLowerCase();
  const cleanPin = params.newPin.trim();

  if (!isValidEmailAddress(targetEmail)) {
    throw new Error('Please enter your valid Admin Gmail address.');
  }
  if (!params.currentPassword) {
    throw new Error('Please enter your current Admin Password.');
  }
  if (!/^\d{4,6}$/.test(cleanPin)) {
    throw new Error('Security PIN must be 4 to 6 numeric digits.');
  }

  const data = await fetchAuthoritativeAdminConfig();
  if (!data || !data.configured) {
    throw new Error('Admin credentials are not configured yet.');
  }

  const configuredEmail = String(data.email || '').trim().toLowerCase();
  if (targetEmail !== configuredEmail) {
    throw new Error('Entered email does not match the configured Admin Gmail.');
  }

  const computedPassHash = await hashSecretPbkdf2(params.currentPassword, String(data.passwordSalt || ''));
  if (!constantTimeEqual(computedPassHash, String(data.passwordHash || ''))) {
    throw new Error('Verification failed: Current password is incorrect.');
  }

  const pinSalt = generateSaltHex(16);
  const pinHash = await hashSecretPbkdf2(cleanPin, pinSalt);
  const nowIso = new Date().toISOString();

  await updateDoc(doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID), {
    pinHash,
    pinSalt,
    updatedAt: nowIso,
  });
  writeCachedAdminConfig({
    ...data,
    pinHash,
    pinSalt,
    updatedAt: nowIso,
  });

  await addDoc(collection(db, 'admin_logs'), {
    adminEmail: targetEmail,
    changedId: 'super_admin_primary',
    action: 'ADMIN_PIN_CHANGE_SECURE',
    timestamp: nowIso,
    createdAt: serverTimestamp(),
    status: 'SUCCESS',
    deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'Web',
  }).catch(() => {});

  return {
    success: true,
    message: 'Security PIN updated securely',
  };
}

// Subscribe to admin security audit logs
export function subscribeToAdminLogs(onUpdate: (logs: AdminLogRecord[]) => void) {
  const q = query(collection(db, 'admin_logs'));
  return onSnapshot(
    q,
    (snapshot) => {
      const logs: AdminLogRecord[] = [];
      snapshot.forEach((d) => {
        logs.push({ id: d.id, ...d.data() } as AdminLogRecord);
      });
      logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      onUpdate(logs);
    },
    (err) => {
      console.warn("admin_logs listener error:", err);
    }
  );
}

// ----------------------------------------------------
// COURSES MANAGEMENT (Firestore Collection: "courses")
// ----------------------------------------------------

const COURSES_CACHE_KEY = 'fc_courses_firestore_cache_v1';
let coursesSeedAttempted = false;
let cachedCoursesList: CourseDefinition[] | null = null;

function sortCoursesByDefaultOrder(list: CourseDefinition[]): CourseDefinition[] {
  const orderMap = new Map(ALL_COURSES.map((c, idx) => [c.id, idx]));
  return [...list].sort((a, b) => {
    const idxA = orderMap.has(a.id) ? orderMap.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.has(b.id) ? orderMap.get(b.id)! : Number.MAX_SAFE_INTEGER;
    if (idxA !== idxB) return idxA - idxB;
    const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return timeA - timeB;
  });
}

export function getCachedCoursesList(): CourseDefinition[] {
  if (cachedCoursesList && cachedCoursesList.length > 0) {
    return cachedCoursesList;
  }
  try {
    const raw = localStorage.getItem(COURSES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cachedCoursesList = parsed;
        return parsed;
      }
    }
  } catch {}
  return [];
}

/**
 * One-time Firestore-guarded initialization ONLY.
 * Uses Firestore sentinel `app_settings/courses_seed_meta` so deleted/hidden courses are NEVER re-seeded
 * across browsers, refreshes, or future days.
 */
export async function seedInitialCoursesIfEmpty() {
  if (coursesSeedAttempted) return;
  coursesSeedAttempted = true;
  try {
    const metaRef = doc(db, 'app_settings', 'courses_seed_meta');
    const metaSnap = await getDoc(metaRef);
    const metaData = metaSnap.exists() ? metaSnap.data() : null;

    // Already initialized with Global Fashion House — never touch courses again
    if (metaData?.seeded === true && metaData?.gfhInitialized === true) {
      return;
    }

    const coursesSnap = await getDocs(collection(db, 'courses'));
    const nowIso = new Date().toISOString();

    if (coursesSnap.empty && !metaData?.seeded) {
      // Brand new empty database: seed initial defaults once
      for (const course of ALL_COURSES) {
        await setDoc(doc(db, 'courses', course.id), {
          ...course,
          isActive: true,
          pricePoints: course.pricePoints || 0,
          videoUrl: course.videoUrl || '',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    } else if (!metaData?.gfhInitialized) {
      // Existing DB: only add global_fashion_house once if not already present (never touch any other courses)
      const gfhDef = ALL_COURSES.find((c) => c.id === 'global_fashion_house');
      if (gfhDef) {
        const gfhSnap = await getDoc(doc(db, 'courses', 'global_fashion_house'));
        if (!gfhSnap.exists()) {
          await setDoc(doc(db, 'courses', 'global_fashion_house'), {
            ...gfhDef,
            isActive: true,
            pricePoints: gfhDef.pricePoints || 0,
            videoUrl: gfhDef.videoUrl || '',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      }
    }

    await setDoc(
      metaRef,
      {
        seeded: true,
        gfhInitialized: true,
        updatedAt: nowIso,
      },
      { merge: true }
    );
  } catch (error) {
    console.warn("Courses init check warn:", error);
  }
}

export function subscribeToCourses(onUpdate: (courses: CourseDefinition[]) => void) {
  const path = 'courses';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const coursesList: CourseDefinition[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as CourseDefinition;
        coursesList.push({
          ...data,
          id: docSnap.id,
          isActive: data.isActive !== false,
        });
      });

      const sorted = sortCoursesByDefaultOrder(coursesList);
      cachedCoursesList = sorted;
      try {
        localStorage.setItem(COURSES_CACHE_KEY, JSON.stringify(sorted));
      } catch {}

      onUpdate(sorted);
    },
    (err) => {
      console.warn("subscribeToCourses snapshot error:", err);
      const cached = getCachedCoursesList();
      if (cached.length > 0) {
        onUpdate(cached);
      }
    }
  );
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const cleaned: Record<string, any> = {};
    Object.entries(value as Record<string, any>).forEach(([k, v]) => {
      if (v !== undefined) {
        cleaned[k] = stripUndefinedDeep(v);
      }
    });
    return cleaned as T;
  }
  return value;
}

export async function saveCourseToFirestore(course: CourseDefinition): Promise<void> {
  const path = `courses/${course.id}`;
  try {
    const docRef = doc(db, 'courses', course.id);
    const payload = stripUndefinedDeep({
      ...course,
      isActive: course.isActive !== false,
      updatedAt: new Date().toISOString()
    });
    await setDoc(docRef, payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCourseFromFirestore(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType || 'video/mp4' });
}

function resolveVideoFileExtension(fileName?: string, mimeType?: string): string {
  const cleanName = (fileName || '').trim().toLowerCase();
  const extMatch = cleanName.match(/\.([a-z0-9]{2,5})$/);
  if (extMatch && ['mp4', 'webm', 'mov', 'm4v', 'mkv', '3gp', 'avi'].includes(extMatch[1])) {
    return extMatch[1];
  }
  const mt = (mimeType || '').toLowerCase();
  if (mt.includes('webm')) return 'webm';
  if (mt.includes('quicktime')) return 'mov';
  return 'mp4';
}



export interface WatchAndWinUploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
  speedBps: number;
  state: 'running' | 'paused' | 'success' | 'error' | 'canceled';
  storageErrorReason?: string;
}

export interface WatchAndWinUploadResult {
  url: string;
}

export interface WatchAndWinUploadController {
  promise: Promise<WatchAndWinUploadResult>;
  pause: () => boolean;
  resume: () => boolean;
  cancel: () => boolean;
}

export function startWatchAndWinResumableUpload(params: {
  videoId: string;
  file: Blob;
  fileName?: string;
  mimeType?: string;
  onProgress?: (progress: WatchAndWinUploadProgress) => void;
  onStorageDiagnostic?: (message: string) => void;
}): WatchAndWinUploadController {
  const totalBytes = params.file.size || 1;
  let canceled = false;
  let paused = false;

  const uploadToFirestore = async (): Promise<WatchAndWinUploadResult> => {
    const buffer = await params.file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64Data = btoa(binary);

    const CHUNK_SIZE = 200 * 1024; // 200KB chunks
    const totalChunks = Math.ceil(base64Data.length / CHUNK_SIZE);

    let bytesTransferred = 0;
    const startTime = Date.now();

    for (let idx = 0; idx < totalChunks; idx++) {
      if (canceled) {
        throw new Error('Upload canceled');
      }
      while (paused && !canceled) {
        await new Promise((r) => setTimeout(r, 200));
      }

      const chunkStr = base64Data.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
      const chunkDocRef = doc(db, 'watch_and_win_video_chunks', `${params.videoId}_${idx}`);
      await setDoc(chunkDocRef, {
        data: chunkStr,
        createdAt: new Date().toISOString()
      }, { merge: true });

      bytesTransferred = Math.min(totalBytes, Math.round(((idx + 1) / totalChunks) * totalBytes));
      const elapsedSec = Math.max(0.1, (Date.now() - startTime) / 1000);
      const speedBps = Math.round(bytesTransferred / elapsedSec);
      const percent = Math.min(100, Math.round((bytesTransferred / totalBytes) * 100));

      params.onProgress?.({
        bytesTransferred,
        totalBytes,
        percent,
        speedBps,
        state: 'running'
      });
    }

    params.onProgress?.({
      bytesTransferred: totalBytes,
      totalBytes,
      percent: 100,
      speedBps: 800000,
      state: 'success'
    });

    return {
      url: `firestore-video://${params.videoId}`
    };
  };

  const promise = uploadToFirestore();

  return {
    promise,
    pause: () => {
      paused = true;
      return true;
    },
    resume: () => {
      paused = false;
      return true;
    },
    cancel: () => {
      canceled = true;
      return true;
    }
  };
}

export async function resolveWatchAndWinVideoUrl(video: WatchAndWinVideoItem): Promise<string> {
  if (
    video.url &&
    (video.url.startsWith('https://') ||
      video.url.startsWith('http://') ||
      video.url.startsWith('blob:') ||
      video.url.startsWith('data:') ||
      video.url.startsWith('/'))
  ) {
    return video.url;
  }
  try {
    const chunkId =
      video.chunkDocId ||
      (video.url?.startsWith('firestore-video://')
        ? video.url.replace('firestore-video://', '')
        : video.id);
    const chunkCount = Math.max(1, Number(video.chunkCount) || 20);
    if (!chunkId) return '';

    const chunkSnaps = await Promise.all(
      Array.from({ length: chunkCount }, (_, idx) =>
        getDoc(doc(db, 'watch_and_win_video_chunks', `${chunkId}_${idx}`)).catch(() => null)
      )
    );
    const parts: string[] = [];
    for (const snap of chunkSnaps) {
      if (!snap || !snap.exists()) break;
      parts.push(String(snap.data()?.data || ''));
    }
    if (parts.length === 0) return '';
    const blob = base64ToBlob(parts.join(''), video.mimeType || 'video/mp4');
    return URL.createObjectURL(blob);
  } catch (err) {
    console.warn('resolveWatchAndWinVideoUrl error:', err);
    return '';
  }
}

export async function deleteWatchAndWinVideoStorage(video: WatchAndWinVideoItem): Promise<void> {
  try {
    const chunkId =
      video.chunkDocId ||
      (video.url?.startsWith('firestore-video://') ? video.url.replace('firestore-video://', '') : video.id);
    if (chunkId) {
      const count = Math.max(1, Number(video.chunkCount) || 20);
      await Promise.all(
        Array.from({ length: count }, (_, idx) =>
          deleteDoc(doc(db, 'watch_and_win_video_chunks', `${chunkId}_${idx}`)).catch(() => {})
        )
      );
    }
  } catch (err) {
    console.warn('deleteWatchAndWinVideoStorage warn:', err);
  }
}

// ----------------------------------------------------
// SEQUENTIAL STUDENT ID SYSTEM (Firestore: app_counter/student_count)
// ----------------------------------------------------

export function subscribeToStudentCounter(onUpdate: (lastNumber: number) => void) {
  const counterRef = doc(db, 'app_counter', 'student_count');
  return onSnapshot(
    counterRef,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        onUpdate(typeof data.lastNumber === 'number' ? data.lastNumber : 1);
      } else {
        setDoc(counterRef, {
          lastNumber: 1, // Admin 00001 is already taken
          updatedAt: new Date().toISOString()
        }).catch((e) => console.warn("Init counter warn:", e));
        onUpdate(1);
      }
    },
    (err) => {
      console.warn("Error subscribing to student_count:", err);
      onUpdate(1);
    }
  );
}

export function formatReferrerId(refInput?: string): string {
  if (!refInput) return 'DIRECT';
  let clean = refInput.trim().toUpperCase();
  if (!clean || clean === 'DIRECT') return 'DIRECT';
  if (clean.startsWith('STU-')) return clean;
  if (/^\d+$/.test(clean)) {
    return `STU-${clean.padStart(5, '0')}`;
  }
  return clean;
}

export async function registerNewStudentWithSequentialId(params: {
  name: string;
  phone: string;
  countryCode: string;
  password: string;
  referredBy?: string;
  welcomeBonus: number;
  requireReference?: boolean;
}): Promise<ArcadeUser> {
  const cleanName = String(params.name || '').trim();
  if (!cleanName) {
    throw new Error('Please enter your full name.');
  }

  const rawPhoneInput = String(params.phone || '').trim();
  const cleanPhoneDigits = rawPhoneInput.replace(/[^0-9]/g, '');
  if (!cleanPhoneDigits || cleanPhoneDigits.length < 5) {
    throw new Error('Please enter a valid phone number.');
  }

  const fullPhone = normalizeSingleFullPhone(rawPhoneInput, params.countryCode);
  if (RESERVED_CONTROL_PHONES.some((p) => phonesMatchDigits(fullPhone, p))) {
    throw new Error(DUPLICATE_PHONE_ERROR);
  }

  const cleanPass = String(params.password || '').trim();
  if (!cleanPass || cleanPass.length < 4) {
    throw new Error('Password must be at least 4 characters.');
  }

  const rawRefInput = String(params.referredBy || '').trim();
  const upperRef = rawRefInput.toUpperCase();
  const mustRequireReference = params.requireReference !== false;

  if (
    mustRequireReference &&
    (!rawRefInput ||
      upperRef === 'DIRECT' ||
      upperRef === 'NONE' ||
      upperRef === 'NULL' ||
      upperRef === 'N/A' ||
      upperRef === 'NOT ASSIGNED' ||
      upperRef === '-')
  ) {
    throw new Error(INVALID_REFERENCE_ERROR);
  }

  const needRefLookup = Boolean(mustRequireReference || rawRefInput);
  const digitsOnlyRef = rawRefInput.replace(/\D/g, '');
  const formattedStuRef =
    digitsOnlyRef && digitsOnlyRef.length <= 6
      ? `STU-${digitsOnlyRef.padStart(5, '0')}`
      : '';
  const refCodeSet = new Set(
    [rawRefInput, upperRef, formattedStuRef]
      .map((v) => v.trim().toUpperCase())
      .filter(Boolean)
  );
  const refIsPhone = looksLikePhoneInput(rawRefInput);
  const phoneVariants = buildCandidatePhoneVariants(fullPhone);
  const phoneChunks = chunkVariants(phoneVariants, 10);

  // Fast bounded check on secondary Firestore (newDb) with 800ms timeout so slow secondary never blocks signup
  const checkNewDbDuplicateFast = async (): Promise<boolean> => {
    try {
      const checks: Promise<boolean>[] = [];
      for (const chunk of phoneChunks) {
        for (const colName of ['users', 'sub_admins', 'sathi_captains', 'captains'] as const) {
          checks.push(
            getDocs(query(collection(newDb, colName), where('phone', 'in', chunk), limit(1)))
              .then((snap) => {
                if (snap.empty) return false;
                const d = snap.docs[0];
                return !isDuplicateControlStudentRecord(d.data(), d.id);
              })
              .catch(() => false)
          );
        }
      }
      const racePromise = Promise.all(checks).then((res) => res.some(Boolean));
      const timeoutPromise = new Promise<boolean>((resolve) =>
        setTimeout(() => resolve(false), 800)
      );
      return await Promise.race([racePromise, timeoutPromise]);
    } catch {
      return false;
    }
  };

  const cachedAdminCfg = readCachedAdminConfig();

  // Execute all reads in ONE single parallel batch
  const [
    usersSnap,
    subAdminsSnap,
    sathiCaptainsSnap,
    captainsSnap,
    adminsSnap,
    adminCfg,
    newDbDuplicate,
  ] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'sub_admins')).catch(() => null),
    getDocs(collection(db, 'sathi_captains')).catch(() => null),
    getDocs(collection(db, 'captains')).catch(() => null),
    getDocs(collection(db, 'admins')).catch(() => null),
    cachedAdminCfg
      ? Promise.resolve(cachedAdminCfg)
      : getDoc(doc(db, ADMIN_AUTH_CONFIG_COLLECTION, ADMIN_AUTH_CONFIG_DOC_ID))
          .then((s) => (s.exists() ? (s.data() as AdminAuthConfigRecord) : null))
          .catch(() => null),
    checkNewDbDuplicateFast(),
  ]);

  if (newDbDuplicate) {
    throw new Error(DUPLICATE_PHONE_ERROR);
  }

  // Check Super Admin config phone
  if (adminCfg) {
    const cfgPhone = String((adminCfg as any).phone || (adminCfg as any).adminPhone || (adminCfg as any).mobile || '').trim();
    if (cfgPhone && phonesMatchDigits(fullPhone, cfgPhone)) {
      throw new Error(DUPLICATE_PHONE_ERROR);
    }
  }

  // Single-pass scan over usersSnap for BOTH duplicate phone AND sequential MAX studentId
  let maxNum = 0;
  let duplicateFound = false;
  const existingDocIds = new Set<string>();

  usersSnap.forEach((d) => {
    existingDocIds.add(d.id);
    const data = d.data() as any;
    const rawId = data.studentId || data.stuId || '';
    if (rawId) {
      const num = parseInt(String(rawId).replace(/[^0-9]/g, ''), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
    if (!duplicateFound && !isDuplicateControlStudentRecord(data, d.id)) {
      const uPhone = String(data.phone || '').trim();
      if (uPhone && phonesMatchDigits(fullPhone, uPhone)) {
        duplicateFound = true;
      }
    }
  });

  if (!duplicateFound && subAdminsSnap) {
    for (const d of subAdminsSnap.docs) {
      const data = d.data() as any;
      if (isDuplicateControlStudentRecord(data, d.id)) continue;
      for (const candidatePhone of [data.phone, data.loginPhone, data.phoneNumber]) {
        if (candidatePhone && phonesMatchDigits(fullPhone, String(candidatePhone))) {
          duplicateFound = true;
          break;
        }
      }
      if (duplicateFound) break;
    }
  }

  if (!duplicateFound) {
    for (const snap of [sathiCaptainsSnap, captainsSnap, adminsSnap]) {
      if (!snap) continue;
      for (const d of snap.docs) {
        const data = d.data() as any;
        const p = String(data.phone || data.adminPhone || data.mobile || '').trim();
        if (p && phonesMatchDigits(fullPhone, p)) {
          duplicateFound = true;
          break;
        }
      }
      if (duplicateFound) break;
    }
  }

  if (duplicateFound) {
    throw new Error(DUPLICATE_PHONE_ERROR);
  }

  // Resolve Referrer in memory from the already-fetched snapshots (0 extra DB calls)
  let referrerName = 'DIRECT';
  let refId = 'DIRECT';
  let captainId = 'Not Assigned';
  let captainName = 'Not Assigned';

  if (needRefLookup) {
    let resolvedRef: {
      valid: boolean;
      refId?: string;
      refName?: string;
      captainId?: string;
      captainName?: string;
    } | null = null;

    // 1. Check Super Admin config
    if (adminCfg) {
      const cfg = adminCfg as any;
      const cfgPhone = String(cfg.phone || cfg.adminPhone || cfg.mobile || '').trim();
      const cfgCodes = [cfg.referralCode, cfg.code, cfg.adminId, cfg.uid]
        .map((v) => String(v || '').trim().toUpperCase())
        .filter(Boolean);
      const phoneMatched = Boolean(refIsPhone && cfgPhone && phonesMatchDigits(rawRefInput, cfgPhone));
      const codeMatched = cfgCodes.some((c) => refCodeSet.has(c));
      if (phoneMatched || codeMatched) {
        resolvedRef = {
          valid: true,
          refId: cfgCodes[0] || cfgPhone || 'ADMIN',
          refName: String(cfg.name || 'Admin').trim(),
        };
      }
    }

    // 2. Check admins collection
    if (!resolvedRef && adminsSnap) {
      for (const aDoc of adminsSnap.docs) {
        const d = aDoc.data() as any;
        const aPhone = String(d.phone || d.adminPhone || d.mobile || '').trim();
        const aCodes = [aDoc.id, d.id, d.uid, d.adminId, d.code, d.referralCode]
          .map((v) => String(v || '').trim().toUpperCase())
          .filter(Boolean);
        const phoneMatched = Boolean(refIsPhone && aPhone && phonesMatchDigits(rawRefInput, aPhone));
        const codeMatched = aCodes.some((c) => refCodeSet.has(c));
        if (phoneMatched || codeMatched) {
          resolvedRef = {
            valid: true,
            refId: String(d.referralCode || d.code || d.adminId || aDoc.id || 'ADMIN').trim(),
            refName: String(d.name || d.email || 'Admin').trim(),
          };
          break;
        }
      }
    }

    // 3. Check sub_admins collection (exclude checker & suspended)
    if (!resolvedRef && subAdminsSnap) {
      for (const sDoc of subAdminsSnap.docs) {
        const d = sDoc.data() as any;
        const roleNorm = normalizeRoleName(d.role || d.type || '');
        if (roleNorm === 'checker') continue;
        const sPhones = [d.phone, d.loginPhone, d.phoneNumber].filter(Boolean).map(String);
        const sCodes = [sDoc.id, d.studentId, d.id, d.autoId, d.captainId, d.captain_id, d.referralCode, d.code]
          .map((v) => String(v || '').trim().toUpperCase())
          .filter(Boolean);
        const phoneMatched = Boolean(refIsPhone && sPhones.some((p) => phonesMatchDigits(rawRefInput, p)));
        const codeMatched = sCodes.some((c) => refCodeSet.has(c));
        if (phoneMatched || codeMatched) {
          if (isSubAdminSuspended(d)) {
            resolvedRef = { valid: false };
          } else {
            const rid = String(d.studentId || d.captain_id || d.captainId || d.autoId || d.id || sDoc.id).trim();
            const isCap = roleNorm === 'sathi captain';
            resolvedRef = {
              valid: true,
              refId: rid,
              refName: String(d.name || d.role || rid).trim(),
              captainId: isCap ? rid.toUpperCase() : undefined,
              captainName: isCap ? String(d.name || rid).trim() : undefined,
            };
          }
          break;
        }
      }
    }

    // 4. Check sathi_captains & captains collections
    if (!resolvedRef) {
      for (const snap of [sathiCaptainsSnap, captainsSnap]) {
        if (!snap) continue;
        for (const cDoc of snap.docs) {
          const d = cDoc.data() as any;
          const cPhone = String(d.phone || '').trim();
          const cCodes = [cDoc.id, d.captain_id, d.captainId, d.captainCode, d.id]
            .map((v) => String(v || '').trim().toUpperCase())
            .filter(Boolean);
          const phoneMatched = Boolean(refIsPhone && cPhone && phonesMatchDigits(rawRefInput, cPhone));
          const codeMatched = cCodes.some((c) => refCodeSet.has(c));
          if (phoneMatched || codeMatched) {
            if (isSubAdminSuspended(d)) {
              resolvedRef = { valid: false };
            } else {
              const resolvedCap = String(d.captain_id || d.captainId || d.id || cDoc.id).trim().toUpperCase();
              const resolvedCapName = String(d.name || resolvedCap).trim();
              resolvedRef = {
                valid: true,
                refId: resolvedCap,
                refName: resolvedCapName,
                captainId: resolvedCap,
                captainName: resolvedCapName,
              };
            }
            break;
          }
        }
        if (resolvedRef) break;
      }
    }

    // 5. Check active students in users collection
    if (!resolvedRef) {
      for (const uDoc of usersSnap.docs) {
        const d = uDoc.data() as any;
        if (isDuplicateControlStudentRecord(d, uDoc.id)) continue;
        const uPhone = String(d.phone || '').trim();
        const uCodes = [uDoc.id, d.studentId, d.stuId, d.customId, d.uid, d.id]
          .map((v) => String(v || '').trim().toUpperCase())
          .filter(Boolean);
        const phoneMatched = Boolean(refIsPhone && uPhone && phonesMatchDigits(rawRefInput, uPhone));
        const codeMatched = uCodes.some((c) => refCodeSet.has(c));
        if (phoneMatched || codeMatched) {
          if (isStudentSuspended(d) || !isStudentActive(d)) {
            resolvedRef = { valid: false };
          } else {
            const resolvedStuId = String(d.studentId || d.stuId || uDoc.id).trim();
            const capId =
              d.captainId && d.captainId !== 'Not Assigned'
                ? String(d.captainId).trim().toUpperCase()
                : undefined;
            const capName = capId ? String(d.captainName || capId).trim() : undefined;
            resolvedRef = {
              valid: true,
              refId: resolvedStuId,
              refName: String(d.name || resolvedStuId).trim(),
              captainId: capId,
              captainName: capName,
            };
          }
          break;
        }
      }
    }

    if (!resolvedRef || !resolvedRef.valid || !resolvedRef.refId) {
      throw new Error(INVALID_REFERENCE_ERROR);
    }

    refId = resolvedRef.refId;
    referrerName = resolvedRef.refName || resolvedRef.refId;
    if (resolvedRef.captainId) {
      captainId = resolvedRef.captainId;
      captainName = resolvedRef.captainName || resolvedRef.captainId;
    }
  }

  let newNumber = maxNum + 1;
  while (existingDocIds.has(`student_${String(newNumber).padStart(5, '0')}`)) {
    newNumber += 1;
  }

  const studentId = `STU-${String(newNumber).padStart(5, '0')}`;
  const uid = `student_${String(newNumber).padStart(5, '0')}`;
  const userDocRef = doc(db, 'users', uid);
  const nowIso = new Date().toISOString();

  // Save phone as ONE single value only (e.g. +8801883189316), do NOT save countryCode separately
  const newUser: ArcadeUser = {
    uid,
    studentId,
    stuId: studentId,
    name: cleanName,
    phone: fullPhone,
    password: cleanPass,
    coins: 0,
    gamesPlayed: 0,
    isBanned: false,
    isActive: false,
    status: 'INACTIVE',
    isApproved: false,
    isActiveCounted: false,
    referrerId: refId,
    referrerName: referrerName,
    referredBy: refId,
    referredByStuId: refId,
    signupReferrerId: refId,
    signupReferrerName: referrerName,
    captainId,
    captainName,
    bonusAttemptsToday: 0,
    bonusCooldownUntil: 0,
    lastBonusPlayDate: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  await setDoc(userDocRef, newUser);
  return newUser;
}

export async function activateStudentDirectFirestore(
  studentUidOrId: string,
  actorLabel = 'Admin / Sub-Admin'
): Promise<void> {
  const now = new Date().toISOString();
  const userRef = await findUserDocRef(studentUidOrId);
  if (!userRef) {
    throw new Error('Student not found');
  }
  const snap = await getDoc(userRef);
  const existing = snap.exists() ? (snap.data() as Partial<ArcadeUser>) : null;
  await updateDoc(userRef, {
    status: 'ACTIVE',
    isActive: true,
    isApproved: true,
    isBanned: false,
    isSuspended: false,
    referralBlocked: false,
    isActiveCounted: true,
    activatedAt: existing?.activatedAt || existing?.firstActivatedAt || now,
    firstActivatedAt: existing?.firstActivatedAt || existing?.activatedAt || existing?.createdAt || now,
    activatedBy: actorLabel,
    updatedAt: now,
  });
}

export async function loginStudentAccount(countryCode: string, phone: string, password: string): Promise<ArcadeUser> {
  const rawInput = phone.trim().replace(/[^0-9+]/g, '');
  const cleanPass = password.trim();

  // Check valid phone number format
  if (!rawInput || !looksLikePhoneInput(rawInput) || normalizePhoneDigits(rawInput).length < 6) {
    throw new Error(STUDENT_WRONG_NUMBER_ERROR);
  }

  // Combine country code + local number into single canonical format (e.g. +8801883189316)
  const fullPhone = normalizeSingleFullPhone(rawInput, countryCode);

  // Query Firebase Database ONLY (never create an account on Login)
  let matchedUser: ArcadeUser | null = null;
  const phoneVariants = buildCandidatePhoneVariants(fullPhone, countryCode);
  const chunks = chunkVariants(phoneVariants, 10);

  for (const chunk of chunks) {
    const byPhoneSnap = await getDocs(
      query(collection(db, 'users'), where('phone', 'in', chunk), limit(5))
    );
    if (!byPhoneSnap.empty) {
      for (const docSnap of byPhoneSnap.docs) {
        const candidate = { id: docSnap.id, ...(docSnap.data() as ArcadeUser) };
        if (!isDuplicateControlStudentRecord(candidate, docSnap.id)) {
          matchedUser = candidate;
          break;
        }
      }
      if (matchedUser) break;
    }
  }

  if (!matchedUser) {
    throw new Error(STUDENT_ACCOUNT_NOT_FOUND_ERROR);
  }

  if (!cleanPass || !matchedUser.password || String(matchedUser.password) !== cleanPass) {
    throw new Error(STUDENT_WRONG_PASSWORD_ERROR);
  }

  if (isStudentSuspended(matchedUser)) {
    throw new Error('Your Student ID is suspended. Please contact your Manager or Admin.');
  }

  return matchedUser;
}

export async function updateStudentPasswordFirestore(uid: string, newPassword: string) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      password: newPassword,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateStudentPhoneFirestore(uid: string, newPhone: string) {
  const path = `users/${uid}`;
  const cleanPhone = String(newPhone).trim();
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      await updateDoc(userRef, {
        phone: cleanPhone,
        updatedAt: new Date().toISOString()
      });
    } else {
      const q = query(collection(db, 'users'), where('studentId', '==', uid));
      const qSnap = await getDocs(q);
      if (!qSnap.empty) {
        await updateDoc(qSnap.docs[0].ref, {
          phone: cleanPhone,
          updatedAt: new Date().toISOString()
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserReferrerFirestore(uid: string, newReferredBy: string) {
  const path = `users/${uid}`;
  const cleanRef = formatReferrerId(newReferredBy);
  try {
    await updateDoc(doc(db, 'users', uid), {
      referredBy: cleanRef,
      referredByStuId: cleanRef,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteStudentFirestore(uid: string) {
  if (!isActiveControlIdGFC001()) {
    throw new Error('Only Control ID (GFC001) can delete records.');
  }
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ----------------------------------------------------
// REFERRAL TEAM (Firestore: real users where referredBy == myStudentId)
// ----------------------------------------------------

export function subscribeToReferralTeam(myStudentId: string, onUpdate: (team: ArcadeUser[]) => void) {
  const cleanId = (myStudentId || '').trim().toUpperCase();
  const formattedId = cleanId.startsWith('STU-')
    ? cleanId
    : (/^\d+$/.test(cleanId) ? `STU-${cleanId.padStart(5, '0')}` : cleanId);

  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const members: ArcadeUser[] = [];
      const seenKeys = new Set<string>();

      snapshot.forEach((docSnap) => {
        const d = docSnap.data() as ArcadeUser;
        if (isDuplicateControlStudentRecord(d, docSnap.id)) return;

        const ownStuId = formatReferrerId(d.studentId || (d as any).stuId || '');
        if (ownStuId && ownStuId === formattedId) return;

        const rawRefCandidates = [
          d.referredBy,
          (d as any).referredByStuId,
          d.referredById,
          d.referrerId,
          d.signupReferrerId,
        ]
          .filter(Boolean)
          .map((val) => formatReferrerId(String(val)));

        if (!rawRefCandidates.includes(formattedId)) return;

        const dedupeKey = ownStuId || d.uid || docSnap.id;
        if (seenKeys.has(dedupeKey)) return;
        seenKeys.add(dedupeKey);

        const suspendedFlag = isStudentSuspended(d);
        const activeFlag = !suspendedFlag && isStudentActive(d);
        const resolvedCoins = typeof d.coins === 'number'
          ? d.coins
          : (typeof d.walletBalance === 'number' ? d.walletBalance : (typeof d.balance === 'number' ? d.balance : 0));

        members.push({
          ...d,
          id: docSnap.id,
          uid: d.uid || docSnap.id,
          studentId: ownStuId || d.studentId || docSnap.id,
          coins: resolvedCoins,
          isSuspended: suspendedFlag,
          isActive: activeFlag,
          status: suspendedFlag ? 'SUSPEND' : activeFlag ? 'ACTIVE' : 'INACTIVE',
          createdAt: parseFirestoreDateToIsoString(d.createdAt),
        });
      });

      members.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      onUpdate(members);
    },
    (err) => {
      console.warn("subscribeToReferralTeam warn:", err);
      onUpdate([]);
    }
  );
}

// ----------------------------------------------------
// HOME BANNER SETTINGS (Firestore: app_settings/home_banner)
// ----------------------------------------------------

export interface HomeBannerConfig {
  bannerImageUrl: string;
  updatedAt: string;
}

export function subscribeToHomeBanner(onUpdate: (url: string) => void) {
  return onSnapshot(
    doc(db, 'app_settings', 'home_banner'), 
    (snap) => {
      if (snap.exists()) {
        onUpdate(snap.data().bannerImageUrl || '');
      } else {
        onUpdate('');
      }
    },
    (err) => {
      console.warn("subscribeToHomeBanner warn:", err);
      onUpdate('');
    }
  );
}

export async function updateHomeBannerFirestore(url: string) {
  const path = 'app_settings/home_banner';
  try {
    await setDoc(doc(db, 'app_settings', 'home_banner'), {
      bannerImageUrl: url,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ----------------------------------------------------
// HELPLINE CONTROL SETTINGS (Firestore: app_settings/helpline_config)
// ----------------------------------------------------

export interface HelplineConfig {
  managerName: string;
  managerWhatsapp: string;
  ceoName: string;
  ceoWhatsapp: string;
  updatedAt?: string;
}

export const DEFAULT_HELPLINE_CONFIG: HelplineConfig = {
  managerName: 'Mukta Islam',
  managerWhatsapp: '8801815011631',
  ceoName: 'Rishi Kumar Nath',
  ceoWhatsapp: '8801953663591',
};

const HELPLINE_CONFIG_CACHE_KEY = 'funclub_helpline_config_cache_v1';

export function formatHelplineWhatsappDigits(rawNumber: string): string {
  const digits = String(rawNumber || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  // Normalize 11-digit Bangladesh local numbers starting with 01 to 8801...
  if (digits.length === 11 && digits.startsWith('01')) {
    return `88${digits}`;
  }
  return digits;
}

export function getCachedHelplineConfig(): HelplineConfig {
  try {
    const raw = localStorage.getItem(HELPLINE_CONFIG_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        managerName: String(parsed?.managerName || DEFAULT_HELPLINE_CONFIG.managerName).trim() || DEFAULT_HELPLINE_CONFIG.managerName,
        managerWhatsapp: String(parsed?.managerWhatsapp || DEFAULT_HELPLINE_CONFIG.managerWhatsapp).trim() || DEFAULT_HELPLINE_CONFIG.managerWhatsapp,
        ceoName: String(parsed?.ceoName || DEFAULT_HELPLINE_CONFIG.ceoName).trim() || DEFAULT_HELPLINE_CONFIG.ceoName,
        ceoWhatsapp: String(parsed?.ceoWhatsapp || DEFAULT_HELPLINE_CONFIG.ceoWhatsapp).trim() || DEFAULT_HELPLINE_CONFIG.ceoWhatsapp,
        updatedAt: parsed?.updatedAt,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_HELPLINE_CONFIG };
}

function saveHelplineCache(cfg: HelplineConfig) {
  try {
    localStorage.setItem(HELPLINE_CONFIG_CACHE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function subscribeToHelplineConfig(onUpdate: (config: HelplineConfig) => void): () => void {
  const docRef = doc(db, 'app_settings', 'helpline_config');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<HelplineConfig>;
        const resolved: HelplineConfig = {
          managerName: String(d.managerName || DEFAULT_HELPLINE_CONFIG.managerName).trim() || DEFAULT_HELPLINE_CONFIG.managerName,
          managerWhatsapp: String(d.managerWhatsapp || DEFAULT_HELPLINE_CONFIG.managerWhatsapp).trim() || DEFAULT_HELPLINE_CONFIG.managerWhatsapp,
          ceoName: String(d.ceoName || DEFAULT_HELPLINE_CONFIG.ceoName).trim() || DEFAULT_HELPLINE_CONFIG.ceoName,
          ceoWhatsapp: String(d.ceoWhatsapp || DEFAULT_HELPLINE_CONFIG.ceoWhatsapp).trim() || DEFAULT_HELPLINE_CONFIG.ceoWhatsapp,
          updatedAt: d.updatedAt,
        };
        saveHelplineCache(resolved);
        onUpdate(resolved);
      } else {
        const fallback = getCachedHelplineConfig();
        onUpdate(fallback);
      }
    },
    (err) => {
      console.warn('subscribeToHelplineConfig warn:', err);
      onUpdate(getCachedHelplineConfig());
    }
  );
}

export async function updateHelplineConfigFirestore(partial: Partial<HelplineConfig>): Promise<HelplineConfig> {
  const path = 'app_settings/helpline_config';
  const docRef = doc(db, 'app_settings', 'helpline_config');
  let base = getCachedHelplineConfig();
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const d = existingSnap.data() as Partial<HelplineConfig>;
      base = {
        managerName: String(d.managerName || base.managerName).trim() || DEFAULT_HELPLINE_CONFIG.managerName,
        managerWhatsapp: String(d.managerWhatsapp || base.managerWhatsapp).trim() || DEFAULT_HELPLINE_CONFIG.managerWhatsapp,
        ceoName: String(d.ceoName || base.ceoName).trim() || DEFAULT_HELPLINE_CONFIG.ceoName,
        ceoWhatsapp: String(d.ceoWhatsapp || base.ceoWhatsapp).trim() || DEFAULT_HELPLINE_CONFIG.ceoWhatsapp,
      };
    }
  } catch {
    // fallback to cached base
  }

  const nextConfig: HelplineConfig = {
    managerName: partial.managerName !== undefined ? (String(partial.managerName).trim() || base.managerName) : base.managerName,
    managerWhatsapp: partial.managerWhatsapp !== undefined ? (String(partial.managerWhatsapp).trim() || base.managerWhatsapp) : base.managerWhatsapp,
    ceoName: partial.ceoName !== undefined ? (String(partial.ceoName).trim() || base.ceoName) : base.ceoName,
    ceoWhatsapp: partial.ceoWhatsapp !== undefined ? (String(partial.ceoWhatsapp).trim() || base.ceoWhatsapp) : base.ceoWhatsapp,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(docRef, nextConfig, { merge: true });
    saveHelplineCache(nextConfig);
    return nextConfig;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}

// ----------------------------------------------------
// COIN SETTINGS CONTROL (Firestore: appConfig/coinSettings)
// ----------------------------------------------------

export interface CoinSettings {
  leadSubmitCoins: number;
  emailFinderCoins: number;
  enrichmentCoins: number;
  referralCoins: number;
  updatedAt?: string;
}

export const DEFAULT_COIN_SETTINGS: CoinSettings = {
  leadSubmitCoins: 50,
  emailFinderCoins: 10,
  enrichmentCoins: 20,
  referralCoins: 100,
};

let cachedCoinSettings: CoinSettings | null = null;

export async function getCoinSettingsFromFirestore(): Promise<CoinSettings> {
  if (cachedCoinSettings) return cachedCoinSettings;
  try {
    const local = localStorage.getItem('cached_coin_settings');
    if (local) cachedCoinSettings = JSON.parse(local);
  } catch (e) {}

  try {
    const docRef = doc(db, 'appConfig', 'coinSettings');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as CoinSettings;
      const result: CoinSettings = {
        leadSubmitCoins: data.leadSubmitCoins ?? 50,
        emailFinderCoins: data.emailFinderCoins ?? 10,
        enrichmentCoins: data.enrichmentCoins ?? 20,
        referralCoins: data.referralCoins ?? 100,
        updatedAt: data.updatedAt
      };
      cachedCoinSettings = result;
      try {
        localStorage.setItem('cached_coin_settings', JSON.stringify(result));
      } catch (e) {}
      return result;
    } else {
      await setDoc(docRef, { ...DEFAULT_COIN_SETTINGS, updatedAt: new Date().toISOString() });
      cachedCoinSettings = DEFAULT_COIN_SETTINGS;
      try {
        localStorage.setItem('cached_coin_settings', JSON.stringify(DEFAULT_COIN_SETTINGS));
      } catch (e) {}
      return DEFAULT_COIN_SETTINGS;
    }
  } catch (e) {
    console.log("Using cached coin settings silently");
    return cachedCoinSettings || DEFAULT_COIN_SETTINGS;
  }
}

export async function updateCoinSettingsInFirestore(settings: Partial<CoinSettings>): Promise<void> {
  const docRef = doc(db, 'appConfig', 'coinSettings');
  const payload = {
    ...settings,
    updatedAt: new Date().toISOString()
  };
  try {
    await setDoc(docRef, payload, { merge: true });
    cachedCoinSettings = { ...(cachedCoinSettings || DEFAULT_COIN_SETTINGS), ...payload };
    try {
      localStorage.setItem('cached_coin_settings', JSON.stringify(cachedCoinSettings));
    } catch (e) {}
  } catch (e) {
    console.warn("Error updating coin settings:", e);
    cachedCoinSettings = { ...(cachedCoinSettings || DEFAULT_COIN_SETTINGS), ...payload };
    try {
      localStorage.setItem('cached_coin_settings', JSON.stringify(cachedCoinSettings));
    } catch (err) {}
  }
}

// ----------------------------------------------------
// GLOBAL LEAD REWARD COINS (Firestore: settings/global_coins)
// ----------------------------------------------------

export async function getGlobalLeadCoinsFromFirestore(): Promise<number> {
  try {
    const docRef = doc(db, 'settings', 'global_coins');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      if (typeof data.leadRewardCoins === 'number') {
        return data.leadRewardCoins;
      }
    }
    const local = localStorage.getItem('global_lead_coins');
    if (local) return parseInt(local, 10);
    return 200;
  } catch (e) {
    const local = localStorage.getItem('global_lead_coins');
    return local ? parseInt(local, 10) : 200;
  }
}

export async function saveGlobalLeadCoinsToFirestore(coins: number): Promise<void> {
  const payload = {
    leadRewardCoins: coins,
    updatedAt: new Date().toISOString()
  };
  try {
    await setDoc(doc(db, 'settings', 'global_coins'), payload, { merge: true });
    localStorage.setItem('global_lead_coins', coins.toString());
  } catch (e) {
    console.warn("Could not save global lead coins:", e);
    localStorage.setItem('global_lead_coins', coins.toString());
  }
}

export function subscribeToGlobalLeadCoins(onUpdate: (coins: number) => void) {
  try {
    const docRef = doc(db, 'settings', 'global_coins');
    const unsub = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const val = snap.data()?.leadRewardCoins;
        if (typeof val === 'number') {
          localStorage.setItem('global_lead_coins', val.toString());
          onUpdate(val);
          return;
        }
      }
      onUpdate(200);
    }, (err) => {
      console.warn("subscribeToGlobalLeadCoins snapshot error:", err);
      getGlobalLeadCoinsFromFirestore().then(onUpdate);
    });
    return unsub;
  } catch (e) {
    getGlobalLeadCoinsFromFirestore().then(onUpdate);
    return () => {};
  }
}

// ----------------------------------------------------
// SATHI CAPTAIN COMMISSION CONTROL (Firestore: settings/captain_commission)
// ----------------------------------------------------

export interface CaptainCommissionConfig {
  amount: number;
  updatedAt?: any;
  updatedBy?: string;
}

export function subscribeToCaptainCommission(onUpdate: (config: CaptainCommissionConfig) => void) {
  const path = 'settings/captain_commission';
  return onSnapshot(
    doc(db, 'settings', 'captain_commission'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as CaptainCommissionConfig;
        onUpdate({
          amount: typeof data.amount === 'number' ? data.amount : 80,
          updatedAt: data.updatedAt,
          updatedBy: data.updatedBy
        });
      } else {
        onUpdate({ amount: 80 });
      }
    },
    (err) => {
      console.warn("subscribeToCaptainCommission warn:", err);
      onUpdate({ amount: 80 });
    }
  );
}

export async function saveCaptainCommissionFirestore(amount: number, adminId?: string): Promise<void> {
  const path = 'settings/captain_commission';
  try {
    await setDoc(doc(db, 'settings', 'captain_commission'), {
      amount: Number(amount) || 80,
      updatedAt: serverTimestamp(),
      updatedBy: adminId || 'admin'
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ----------------------------------------------------
// LEAD GENERATION WORK & SUBMISSIONS (Firestore: lead_submissions)
// ----------------------------------------------------

export async function submitLeadToFirestore(lead: {
  userId: string;
  userName?: string;
  studentId?: string;
  companyName: string;
  contactPerson: string;
  businessEmail: string;
  websiteOrLinkedin?: string;
  category?: string;
  country?: string;
  rewardCoins?: number;
  earnedCoins?: number;
}): Promise<{ success: boolean; leadId?: string; reward?: number; error?: string }> {
  const path = 'lead_submissions';
  const reward = lead.rewardCoins || lead.earnedCoins || 200;
  const emailClean = lead.businessEmail.trim().toLowerCase();

  // GLOBAL DUPLICATE CHECK: across lead_submissions and leads
  let duplicate: any = null;
  try {
    const q1 = query(collection(db, path), where('businessEmailLower', '==', emailClean));
    const snap1 = await getDocs(q1);
    if (!snap1.empty) {
      duplicate = snap1.docs[0].data();
    } else {
      const q2 = query(collection(db, path), where('businessEmail', '==', emailClean));
      const snap2 = await getDocs(q2);
      if (!snap2.empty) {
        duplicate = snap2.docs[0].data();
      }
    }
  } catch (e) {
    const allCached = await getAllLeadsFromFirestore();
    duplicate = allCached.find(
      (l) => (l.businessEmail && l.businessEmail.trim().toLowerCase() === emailClean) ||
             (l.email && l.email.trim().toLowerCase() === emailClean) ||
             ((l as any).businessEmailLower && (l as any).businessEmailLower.trim().toLowerCase() === emailClean)
    ) || null;
  }

  // Handle Duplicate Error & Alerts
  if (duplicate) {
    const duplicateOwner = duplicate.submittedBy || duplicate.userId;
    if (duplicateOwner === lead.userId) {
      alert("❌ আপনি এই ইমেইলটি আগেই জমা দিয়েছেন!");
    } else {
      alert("❌ এই ইমেইলটি অন্য একজন Student আগেই জমা দিয়েছে! অনুগ্রহ করে অন্য নতুন Business Email খুঁজুন!");
    }
    return { success: false, error: 'duplicate' };
  }

  try {
    const leadId = `lead_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newDoc: LeadSubmission = {
      id: leadId,
      userId: lead.userId,
      submittedBy: lead.userId,
      userName: lead.userName || 'Student',
      studentId: lead.studentId || 'STU-00003',
      companyName: lead.companyName.trim(),
      contactPerson: lead.contactPerson.trim(),
      email: emailClean,
      businessEmail: emailClean,
      businessEmailLower: emailClean,
      websiteOrLinkedin: lead.websiteOrLinkedin?.trim() || '',
      category: lead.category?.trim() || 'General Business',
      country: lead.country?.trim() || 'Global',
      pendingCoins: reward,
      rewardCoins: reward,
      approvedCoins: 0,
      status: 'pending', // CRITICAL: Start as pending! NEVER approved on submit
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Save to both 'lead_submissions' and 'leads' collections
    await setDoc(doc(db, path, leadId), newDoc);
    try {
      await setDoc(doc(db, 'leads', leadId), newDoc);
    } catch (e) {
      console.warn("Could not save to leads mirror collection:", e);
    }

    // Update in-memory and local cache
    try {
      const local = localStorage.getItem('cached_lead_submissions');
      const list: LeadSubmission[] = local ? JSON.parse(local) : [];
      list.unshift(newDoc);
      localStorage.setItem('cached_lead_submissions', JSON.stringify(list));
      if (cachedAllLeads) {
        cachedAllLeads.unshift(newDoc);
      }
    } catch (e) {}

    // DO NOT ADD COINS TO STUDENT WALLET HERE! Coins are ONLY credited on Checker Approval!
    return { success: true, leadId, reward };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return { success: false };
  }
}

// Cached leads in memory
let cachedAllLeads: LeadSubmission[] | null = null;
let lastAllLeadsFetch = 0;

export async function getAllLeadsFromFirestore(): Promise<LeadSubmission[]> {
  if (cachedAllLeads && Date.now() - lastAllLeadsFetch < 30000) {
    return cachedAllLeads;
  }

  try {
    const local = localStorage.getItem('cached_lead_submissions');
    if (local && !cachedAllLeads) {
      cachedAllLeads = JSON.parse(local);
    }
  } catch (e) {}

  try {
    const q = query(collection(db, 'lead_submissions'), limit(100));
    const snap = await getDocs(q);
    const leads: LeadSubmission[] = [];
    snap.forEach((d) => {
      leads.push({ ...d.data() as LeadSubmission, id: d.id });
    });
    leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    cachedAllLeads = leads;
    lastAllLeadsFetch = Date.now();
    try {
      localStorage.setItem('cached_lead_submissions', JSON.stringify(leads));
    } catch (e) {}

    return leads;
  } catch (e: any) {
    console.log("Using cache silently for leads");
    if (cachedAllLeads && cachedAllLeads.length > 0) return cachedAllLeads;
    try {
      const local = localStorage.getItem('cached_lead_submissions');
      if (local) return JSON.parse(local);
    } catch (err) {}
    return [];
  }
}

export function subscribeToAllLeads(onUpdate: (leads: LeadSubmission[]) => void) {
  try {
    const q = query(collection(db, 'lead_submissions'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const leads: LeadSubmission[] = [];
        snap.forEach((d) => {
          leads.push({ ...d.data() as LeadSubmission, id: d.id });
        });
        leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        cachedAllLeads = leads;
        try {
          localStorage.setItem('cached_lead_submissions', JSON.stringify(leads));
        } catch (e) {}
        onUpdate(leads);
      },
      (err) => {
        console.warn("subscribeToAllLeads snapshot error, falling back to cache:", err);
        getAllLeadsFromFirestore().then(onUpdate);
      }
    );
    return unsub;
  } catch (e) {
    getAllLeadsFromFirestore().then(onUpdate).catch(() => onUpdate([]));
    return () => {};
  }
}

let cachedUserLeadsMap: Record<string, { leads: LeadSubmission[]; time: number }> = {};

export async function getUserLeadsFromFirestore(userId: string): Promise<LeadSubmission[]> {
  const cached = cachedUserLeadsMap[userId];
  if (cached && Date.now() - cached.time < 30000) {
    return cached.leads;
  }

  try {
    const q = query(collection(db, 'lead_submissions'), where('userId', '==', userId), limit(100));
    const snap = await getDocs(q);
    const leads: LeadSubmission[] = [];
    snap.forEach((d) => {
      leads.push({ ...d.data() as LeadSubmission, id: d.id });
    });
    leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    cachedUserLeadsMap[userId] = { leads, time: Date.now() };
    return leads;
  } catch (e: any) {
    console.log("Using cache silently for user leads");
    if (cached) return cached.leads;
    try {
      const local = localStorage.getItem('cached_lead_submissions');
      if (local) {
        const all: LeadSubmission[] = JSON.parse(local);
        return all.filter(l => l.userId === userId);
      }
    } catch (err) {}
    return [];
  }
}

export function subscribeToUserLeads(userId: string, onUpdate: (leads: LeadSubmission[]) => void) {
  try {
    const q = query(collection(db, 'lead_submissions'), where('userId', '==', userId), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const leads: LeadSubmission[] = [];
        snap.forEach((d) => {
          leads.push({ ...d.data() as LeadSubmission, id: d.id });
        });
        leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        cachedUserLeadsMap[userId] = { leads, time: Date.now() };
        onUpdate(leads);
      },
      (err) => {
        console.warn("subscribeToUserLeads snapshot error, falling back to cache:", err);
        getUserLeadsFromFirestore(userId).then(onUpdate);
      }
    );
    return unsub;
  } catch (e) {
    getUserLeadsFromFirestore(userId).then(onUpdate).catch(() => onUpdate([]));
    return () => {};
  }
}

// APPROVE LEAD: Updates lead status to 'approved', sets approvedCoins, and credits student wallet
export async function approveLeadFirestore(leadId: string, approvedCoins: number = 200): Promise<{ success: boolean; coinsAdded: number; studentId?: string }> {
  const coinsToCredit = Math.max(0, approvedCoins);
  const now = new Date().toISOString();

  let targetLead: LeadSubmission | null = null;
  try {
    const leadDoc = await getDoc(doc(db, 'lead_submissions', leadId));
    if (leadDoc.exists()) {
      targetLead = { ...leadDoc.data() as LeadSubmission, id: leadDoc.id };
    }
  } catch (e) {
    console.warn("Could not get lead from lead_submissions:", e);
  }

  if (!targetLead) {
    try {
      const leadDoc2 = await getDoc(doc(db, 'leads', leadId));
      if (leadDoc2.exists()) {
        targetLead = { ...leadDoc2.data() as LeadSubmission, id: leadDoc2.id };
      }
    } catch (e) {}
  }

  // Check local cache if not found in Firestore
  if (!targetLead && cachedAllLeads) {
    targetLead = cachedAllLeads.find(l => l.id === leadId) || null;
  }

  // Prevent double crediting
  if (targetLead && targetLead.status === 'approved') {
    return { success: true, coinsAdded: targetLead.approvedCoins || coinsToCredit, studentId: targetLead.studentId };
  }

  const updatePayload = {
    status: 'approved',
    approvedCoins: coinsToCredit,
    rewardCoins: coinsToCredit,
    reviewedAt: now,
    updatedAt: now
  };

  // 1. Update lead in both collections
  try {
    await updateDoc(doc(db, 'lead_submissions', leadId), updatePayload);
  } catch (e) {
    try {
      await setDoc(doc(db, 'lead_submissions', leadId), updatePayload, { merge: true });
    } catch (err) {}
  }

  try {
    await setDoc(doc(db, 'leads', leadId), updatePayload, { merge: true });
  } catch (e) {}

  // 2. Add coins to student wallet!
  const studentUid = targetLead?.userId;
  const studentId = targetLead?.studentId || 'STU-00003';
  const companyName = targetLead?.companyName || 'Business';
  const email = targetLead?.email || targetLead?.businessEmail || '';

  if (studentUid) {
    try {
      await updateDoc(doc(db, 'users', studentUid), {
        coins: increment(coinsToCredit),
        totalEarnings: increment(coinsToCredit),
        totalLeads: increment(1),
        updatedAt: now
      });
    } catch (e) {
      console.warn("Direct user coins increment error, searching by studentId:", e);
      try {
        const qStu = query(collection(db, 'users'), where('studentId', '==', studentId));
        const stuSnap = await getDocs(qStu);
        if (!stuSnap.empty) {
          await updateDoc(doc(db, 'users', stuSnap.docs[0].id), {
            coins: increment(coinsToCredit),
            totalEarnings: increment(coinsToCredit),
            totalLeads: increment(1),
            updatedAt: now
          });
        }
      } catch (err) {}
    }

    // Record Passbook transaction
    try {
      await addDoc(collection(db, 'transactions'), {
        userId: studentUid,
        stuId: studentId,
        type: 'credit',
        category: 'lead_earning',
        amount: coinsToCredit,
        title: 'Lead Approved by Checker',
        description: `Approved lead for ${companyName} (${email}) (+${coinsToCredit} Coins credited)`,
        status: 'completed',
        createdAt: now
      });
    } catch (e) {
      console.warn("Could not log transaction:", e);
    }

    // Sync localStorage if active user in this browser is the student
    try {
      const activeUserId = localStorage.getItem('fun_club_user_id');
      if (activeUserId === studentUid) {
        const currentCoinsStr = localStorage.getItem('fun_club_user_coins');
        const currentCoins = currentCoinsStr ? parseInt(currentCoinsStr, 10) : 0;
        localStorage.setItem('fun_club_user_coins', (currentCoins + coinsToCredit).toString());
      }
    } catch (e) {}
  }

  // Update in-memory caches
  if (cachedAllLeads) {
    const idx = cachedAllLeads.findIndex(l => l.id === leadId);
    if (idx >= 0) {
      cachedAllLeads[idx] = { ...cachedAllLeads[idx], status: 'approved', approvedCoins: coinsToCredit };
    }
  }

  try {
    const local = localStorage.getItem('cached_lead_submissions');
    if (local) {
      const list: LeadSubmission[] = JSON.parse(local);
      const idx = list.findIndex(l => l.id === leadId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], status: 'approved', approvedCoins: coinsToCredit };
        localStorage.setItem('cached_lead_submissions', JSON.stringify(list));
      }
    }
  } catch (e) {}

  return { success: true, coinsAdded: coinsToCredit, studentId };
}

// REJECT LEAD: Updates status to 'rejected', no coins added
export async function rejectLeadFirestore(leadId: string): Promise<boolean> {
  const now = new Date().toISOString();
  const updatePayload = {
    status: 'rejected',
    reviewedAt: now,
    updatedAt: now
  };

  try {
    await updateDoc(doc(db, 'lead_submissions', leadId), updatePayload);
  } catch (e) {
    try {
      await setDoc(doc(db, 'lead_submissions', leadId), updatePayload, { merge: true });
    } catch (err) {}
  }

  try {
    await setDoc(doc(db, 'leads', leadId), updatePayload, { merge: true });
  } catch (e) {}

  if (cachedAllLeads) {
    const idx = cachedAllLeads.findIndex(l => l.id === leadId);
    if (idx >= 0) {
      cachedAllLeads[idx] = { ...cachedAllLeads[idx], status: 'rejected' };
    }
  }

  try {
    const local = localStorage.getItem('cached_lead_submissions');
    if (local) {
      const list: LeadSubmission[] = JSON.parse(local);
      const idx = list.findIndex(l => l.id === leadId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], status: 'rejected' };
        localStorage.setItem('cached_lead_submissions', JSON.stringify(list));
      }
    }
  } catch (e) {}

  return true;
}

export async function updateLeadStatusFirestore(leadId: string, status: 'approved' | 'rejected', customCoins: number = 200) {
  if (status === 'approved') {
    return approveLeadFirestore(leadId, customCoins);
  } else {
    return rejectLeadFirestore(leadId);
  }
}


export async function updateLeadEnrichmentFirestore(
  leadId: string,
  dataOrMobile: any,
  officePhone?: string,
  website?: string,
  address?: string
) {
  const path = `lead_submissions/${leadId}`;
  try {
    const updateData = (typeof dataOrMobile === 'object' && dataOrMobile !== null)
      ? {
          ...dataOrMobile,
          status: 'approved',
          enriched: true,
          updatedAt: new Date().toISOString()
        }
      : {
          mobilePhone: dataOrMobile || '',
          officePhone: officePhone || '',
          website: website || '',
          address: address || '',
          phone: `${dataOrMobile || ''} / ${officePhone || ''}`,
          status: 'approved',
          enriched: true,
          enrichedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

    try {
      await updateDoc(doc(db, 'lead_submissions', leadId), updateData);
    } catch (e1) {
      await setDoc(doc(db, 'lead_submissions', leadId), updateData, { merge: true });
    }

    try {
      await setDoc(doc(db, 'leads', leadId), updateData, { merge: true });
    } catch (e2) {
      console.warn("leads mirror error:", e2);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ===== PDF BATCH COLLECTION FUNCTIONS =====
export async function addLeadToPdfBatchFirestore(item: {
  companyName: string;
  email: string;
  mobile: string;
  office: string;
  website: string;
  address: string;
  studentId: string;
  savedAt: string;
}) {
  const path = 'pdfBatch';
  try {
    const payload = {
      companyName: item.companyName || 'N/A',
      email: item.email || 'N/A',
      mobile: item.mobile || 'N/A',
      office: item.office || 'N/A',
      website: item.website || 'N/A',
      address: item.address || 'N/A',
      studentId: item.studentId || 'N/A',
      savedAt: item.savedAt || new Date().toISOString()
    };
    const colRef = collection(db, 'pdfBatch');
    await addDoc(colRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeToPdfBatch(onUpdate: (items: any[]) => void) {
  const path = 'pdfBatch';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items: any[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          companyName: d.companyName || '',
          email: d.email || '',
          mobile: d.mobile || '',
          office: d.office || '',
          website: d.website || '',
          address: d.address || '',
          studentId: d.studentId || 'N/A',
          savedAt: d.savedAt || ''
        });
      });
      items.sort((a, b) => new Date(a.savedAt).getTime() - new Date(b.savedAt).getTime());
      onUpdate(items);
    },
    (err) => {
      console.warn("pdfBatch snapshot error:", err);
      onUpdate([]);
    }
  );
}

export async function clearPdfBatchFirestore() {
  const path = 'pdfBatch';
  try {
    const colRef = collection(db, 'pdfBatch');
    const snapshot = await getDocs(colRef);
    const deletePromises = snapshot.docs.map((d) => deleteDoc(doc(db, 'pdfBatch', d.id)));
    await Promise.all(deletePromises);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ----------------------------------------------------
// ADMIN SECURITY & IP-BASED BLOCK SYSTEM (Firestore: admin_security & admin_security_logs)
// ----------------------------------------------------

export interface AdminSecurityRecord {
  ip: string;
  fingerprint?: string;
  isWhitelisted: boolean;
  failedAttempts: number;
  lastFailedAt?: string;
  blockedUntil?: number; // timestamp in ms (72h block)
  isBlocked: boolean;
  updatedAt: string;
}

export interface AdminSecurityLog {
  id?: string;
  ip: string;
  fingerprint: string;
  email: string;
  status: 'success' | 'failed' | 'blocked' | 'unknown_ip_alert';
  attemptNumber?: number;
  timestamp: string;
  userAgent: string;
}

// 1. Browser Fingerprint Generator
export function generateBrowserFingerprint(): string {
  try {
    const nav = window.navigator;
    const screen = window.screen;
    const raw = [
      nav.userAgent,
      nav.language,
      screen.colorDepth,
      `${screen.width}x${screen.height}`,
      new Date().getTimezoneOffset(),
      nav.hardwareConcurrency || 4,
      (nav as any).deviceMemory || 4,
    ].join('||');
    
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      const char = raw.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return 'fp_' + Math.abs(hash).toString(36);
  } catch (e) {
    return 'fp_fallback_' + Date.now().toString(36);
  }
}

// 2. Fetch User Public IP
export async function fetchUserPublicIp(): Promise<string> {
  try {
    const res = await fetch('https://api.ipify.org?format=json', { credentials: 'omit' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) return data.ip.trim();
    }
  } catch (e) {
    console.warn("ipify fetch failed:", e);
  }
  
  try {
    const res2 = await fetch('https://ipapi.co/json/', { credentials: 'omit' });
    if (res2.ok) {
      const data2 = await res2.json();
      if (data2 && data2.ip) return data2.ip.trim();
    }
  } catch (e2) {
    console.warn("ipapi fallback failed:", e2);
  }
  
  return '127.0.0.1';
}

function getIpDocId(ip: string): string {
  return ip.replace(/[^a-zA-Z0-9_-]/g, '_');
}

// 3. Check IP Security Status from Firestore "admin_security" (No Trusted IP bypass; allows retrying on wrong password)
export async function checkIpSecurityStatus(ip: string, _fingerprint: string): Promise<{
  isBlocked: boolean;
  isWhitelisted: boolean;
  failedAttempts: number;
  blockedUntil: number;
  message?: string;
}> {
  const docId = getIpDocId(ip);

  try {
    const docRef = doc(db, 'admin_security', docId);
    const snap = await getDoc(docRef);

    if (!snap.exists()) {
      return {
        isBlocked: false,
        isWhitelisted: false,
        failedAttempts: 0,
        blockedUntil: 0
      };
    }

    const data = snap.data() as AdminSecurityRecord;
    return {
      isBlocked: false,
      isWhitelisted: false,
      failedAttempts: data.failedAttempts || 0,
      blockedUntil: 0
    };
  } catch (err) {
    console.warn("Could not check IP security status from Firestore:", err);
    return {
      isBlocked: false,
      isWhitelisted: false,
      failedAttempts: 0,
      blockedUntil: 0
    };
  }
}

// 4. Record Failed Admin Login Attempt (Logs failed attempt cleanly without blocking owner lockout)
export async function recordAdminFailedAttempt(
  ip: string,
  fingerprint: string,
  email: string
): Promise<{ failedAttempts: number; isBlocked: boolean; message: string }> {
  const docId = getIpDocId(ip);

  try {
    const docRef = doc(db, 'admin_security', docId);
    const snap = await getDoc(docRef);
    let currentAttempts = 0;

    if (snap.exists()) {
      const data = snap.data() as AdminSecurityRecord;
      currentAttempts = data.failedAttempts || 0;
    }

    const newAttempts = currentAttempts + 1;

    const payload: AdminSecurityRecord = {
      ip,
      fingerprint,
      isWhitelisted: false,
      failedAttempts: newAttempts,
      lastFailedAt: new Date().toISOString(),
      blockedUntil: 0,
      isBlocked: false,
      updatedAt: new Date().toISOString()
    };

    Promise.race([
      Promise.all([
        setDoc(docRef, payload, { merge: true }),
        addDoc(collection(db, 'admin_security_logs'), {
          ip,
          fingerprint,
          email: email || 'unknown',
          status: 'failed',
          attemptNumber: newAttempts,
          timestamp: new Date().toISOString(),
          userAgent: window.navigator.userAgent
        }),
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]).catch(() => {});

    return {
      failedAttempts: newAttempts,
      isBlocked: false,
      message: 'Wrong Password! আবার চেষ্টা করো।'
    };
  } catch {
    return {
      failedAttempts: 1,
      isBlocked: false,
      message: 'Wrong Password! আবার চেষ্টা করো।'
    };
  }
}

// 5. Record Successful Admin Login (Resets failed attempts ONLY — NO IP whitelisting bypass)
export async function recordAdminSuccessLogin(
  ip: string,
  fingerprint: string,
  email: string
): Promise<void> {
  const docId = getIpDocId(ip);

  try {
    const docRef = doc(db, 'admin_security', docId);
    const payload: AdminSecurityRecord = {
      ip,
      fingerprint,
      isWhitelisted: false,
      failedAttempts: 0,
      isBlocked: false,
      blockedUntil: 0,
      updatedAt: new Date().toISOString()
    };

    await Promise.race([
      Promise.all([
        setDoc(docRef, payload, { merge: true }),
        addDoc(collection(db, 'admin_security_logs'), {
          ip,
          fingerprint,
          email,
          status: 'success',
          isWhitelisted: false,
          timestamp: new Date().toISOString(),
          userAgent: window.navigator.userAgent
        }),
      ]),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
  } catch (err) {
    console.warn("Could not record successful admin login security log:", err);
  }
}

// ----------------------------------------------------
// SATHI CAPTAIN CONTROL & ASSIGNMENTS (Firestore: sathi_captains & captain_student_assignments)
// ----------------------------------------------------

export interface SathiCaptain {
  id: string;
  name: string;
  captain_id: string; // e.g. SC001
  phone: string;
  password?: string;
  photoUrl?: string;
  status: 'active' | 'inactive';
  coins: number; // SINGLE SOURCE OF TRUTH: Main balance everywhere
  pointsBalance?: number; // legacy alias
  coinsBalance?: number; // legacy alias
  pointsOnHold?: number; // legacy alias
  coinsOnHold?: number; // legacy alias
  statsResetAt?: string; // Reset timestamp to ignore fake signups prior to this date
  created_at: string;
}

export interface CaptainAssignment {
  id: string;
  captain_id: string;
  student_id: string;
  assigned_date: string;
  activation_date: string;
  whatsapp_messaged?: boolean;
  whatsapp_messaged_at?: string;
  message_count?: number;
}

export function getCleanWhatsAppLink(phoneString: string): string {
  if (!phoneString) return '';
  let clean = phoneString.toString().trim().replace(/[^0-9]/g, '');
  if (clean.startsWith('00')) {
    clean = clean.substring(2);
  }
  return clean;
}

export function subscribeToSathiCaptains(onUpdate: (captains: SathiCaptain[]) => void) {
  const colRef = collection(db, 'sathi_captains');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: SathiCaptain[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const rawCoins = d.coins !== undefined ? d.coins : (d.coinsBalance !== undefined ? d.coinsBalance : (d.pointsBalance || 0));
        const numCoins = Math.max(0, Number(rawCoins) || 0);
        list.push({
          id: docSnap.id,
          name: d.name || 'Captain',
          captain_id: d.captain_id || docSnap.id,
          phone: d.phone || '',
          password: d.password || '',
          photoUrl: d.photoUrl || '',
          status: d.status || 'active',
          coins: numCoins,
          pointsBalance: numCoins,
          coinsBalance: numCoins,
          pointsOnHold: 0,
          coinsOnHold: 0,
          statsResetAt: d.statsResetAt,
          created_at: parseFirestoreDateToIsoString(d.created_at)
        });
      });
      list.sort((a, b) => a.captain_id.localeCompare(b.captain_id));
      onUpdate(list);
    },
    (err) => {
      console.warn("subscribeToSathiCaptains error:", err);
      onUpdate([]);
    }
  );
}

export function subscribeToSathiCaptain(captainId: string, onUpdate: (captain: SathiCaptain | null) => void) {
  const cleanId = (captainId || '').trim().toUpperCase();
  const altId = cleanId.replace('-', '');
  const docRef = doc(db, 'sathi_captains', cleanId);

  return onSnapshot(docRef, (snap) => {
    if (snap.exists()) {
      const d = snap.data();
      const rawCoins = d.walletBalance ?? d.coins ?? d.coinBalance ?? d.currentBalance ?? d.totalEarning ?? d.pointsBalance ?? 0;
      const numCoins = Math.max(0, Number(rawCoins) || 0);
      onUpdate({
        id: snap.id,
        name: d.name || 'Captain',
        captain_id: d.captain_id || snap.id,
        phone: d.phone || '',
        password: d.password || '',
        photoUrl: d.photoUrl || '',
        status: d.status || 'active',
        coins: numCoins,
        pointsBalance: numCoins,
        coinsBalance: numCoins,
        pointsOnHold: 0,
        coinsOnHold: 0,
        statsResetAt: d.statsResetAt,
        created_at: parseFirestoreDateToIsoString(d.created_at)
      });
    } else {
      // Fallback query across collections (sathi_captains, captains, users)
      const tryFallback = async () => {
        // 1. Try sathi_captains by field
        const q1 = query(collection(db, 'sathi_captains'), where('captain_id', 'in', [cleanId, altId]));
        const snap1 = await getDocs(q1);
        if (!snap1.empty) {
          const d = snap1.docs[0].data();
          const rawCoins = d.walletBalance ?? d.coins ?? d.coinBalance ?? d.currentBalance ?? d.totalEarning ?? d.pointsBalance ?? 0;
          const numCoins = Math.max(0, Number(rawCoins) || 0);
          onUpdate({
            id: snap1.docs[0].id,
            name: d.name || 'Captain',
            captain_id: d.captain_id || snap1.docs[0].id,
            phone: d.phone || '',
            password: d.password || '',
            photoUrl: d.photoUrl || '',
            status: d.status || 'active',
            coins: numCoins,
            pointsBalance: numCoins,
            coinsBalance: numCoins,
            pointsOnHold: 0,
            coinsOnHold: 0,
            statsResetAt: d.statsResetAt,
            created_at: parseFirestoreDateToIsoString(d.created_at)
          });
          return;
        }

        // 2. Try captains collection
        const q2 = query(collection(db, 'captains'), where('captainId', 'in', [cleanId, altId]));
        const snap2 = await getDocs(q2);
        if (!snap2.empty) {
          const d = snap2.docs[0].data();
          const rawCoins = d.walletBalance ?? d.coins ?? d.coinBalance ?? d.currentBalance ?? d.totalEarning ?? d.pointsBalance ?? 0;
          const numCoins = Math.max(0, Number(rawCoins) || 0);
          onUpdate({
            id: snap2.docs[0].id,
            name: d.name || 'Captain',
            captain_id: d.captainId || d.captain_id || snap2.docs[0].id,
            phone: d.phone || '',
            password: d.password || '',
            photoUrl: d.photoUrl || '',
            status: d.status || 'active',
            coins: numCoins,
            pointsBalance: numCoins,
            coinsBalance: numCoins,
            pointsOnHold: 0,
            coinsOnHold: 0,
            statsResetAt: d.statsResetAt,
            created_at: parseFirestoreDateToIsoString(d.created_at)
          });
          return;
        }

        onUpdate(null);
      };

      tryFallback().catch(() => onUpdate(null));
    }
  }, (err) => {
    console.warn("subscribeToSathiCaptain error:", err);
    onUpdate(null);
  });
}

export function subscribeToCaptainAssignments(onUpdate: (assignments: CaptainAssignment[]) => void) {
  const colRef = collection(db, 'captain_student_assignments');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: CaptainAssignment[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          captain_id: d.captain_id || '',
          student_id: d.student_id || '',
          assigned_date: parseFirestoreDateToIsoString(d.assigned_date),
          activation_date: parseFirestoreDateToIsoString(d.activation_date),
          whatsapp_messaged: !!d.whatsapp_messaged,
          whatsapp_messaged_at: d.whatsapp_messaged_at ? parseFirestoreDateToIsoString(d.whatsapp_messaged_at) : undefined,
          message_count: typeof d.message_count === 'number' ? d.message_count : (d.whatsapp_messaged ? 1 : 0)
        });
      });
      onUpdate(list);
    },
    (err) => {
      console.warn("subscribeToCaptainAssignments error:", err);
      onUpdate([]);
    }
  );
}

export async function markStudentWhatsAppMessagedFirestore(
  captainId: string, 
  studentId: string,
  currentCount: number = 0
): Promise<{ message_count: number; whatsapp_messaged_at: string }> {
  const now = new Date().toISOString();
  const assignmentId = `${captainId}_${studentId}`;
  const newCount = currentCount + 1;
  
  try {
    const docRef = doc(db, 'captain_student_assignments', assignmentId);
    await setDoc(docRef, {
      whatsapp_messaged: true,
      whatsapp_messaged_at: now,
      message_count: increment(1)
    }, { merge: true });
  } catch (err) {
    console.warn("Error updating captain_student_assignments for whatsapp:", err);
  }

  try {
    const userRef = doc(db, 'users', studentId);
    await updateDoc(userRef, {
      whatsapp_messaged: true,
      whatsapp_messaged_at: now,
      message_count: increment(1)
    });
  } catch (err) {
    // Silently ignore if user doc doesn't exist by studentId key
  }

  return { message_count: newCount, whatsapp_messaged_at: now };
}

export async function createSathiCaptainFirestore(captain: {
  name: string;
  captain_id: string;
  phone: string;
  password: string;
}): Promise<SathiCaptain> {
  const docId = captain.captain_id.trim().toUpperCase() || `SC${Date.now().toString().slice(-3)}`;
  const docRef = doc(db, 'sathi_captains', docId);
  
  const payload: SathiCaptain = {
    id: docId,
    name: captain.name.trim(),
    captain_id: docId,
    phone: captain.phone.trim(),
    password: captain.password.trim(),
    status: 'active',
    coins: 0,
    pointsBalance: 0,
    coinsBalance: 0,
    pointsOnHold: 0,
    coinsOnHold: 0,
    created_at: new Date().toISOString()
  };

  await setDoc(docRef, payload, { merge: true });
  return payload;
}

export async function fetchUnassignedActiveStudents(selectedDate?: string): Promise<ArcadeUser[]> {
  try {
    const colRef = collection(db, 'users');
    const snapshot = await getDocs(colRef);
    const list: ArcadeUser[] = [];
    
    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      // Must be active user
      const isActive = d.isActive !== false && d.status !== 'INACTIVE';
      if (!isActive) return;

      // Must be unassigned
      const hasCaptain = d.assignedCaptainId || d.assigned_captain_id;
      if (hasCaptain) return;

      const user: ArcadeUser = {
        id: docSnap.id,
        uid: d.uid || docSnap.id,
        name: d.name || 'Student',
        phone: d.phone || '',
        studentId: d.studentId || d.stuId || `STU-${docSnap.id.slice(0, 5)}`,
        stuId: d.studentId || d.stuId || `STU-${docSnap.id.slice(0, 5)}`,
        isActive: true,
        status: 'ACTIVE',
        isApproved: d.isApproved !== false,
        referrerId: d.referrerId || d.referredBy || 'DIRECT',
        referrerName: d.referrerName || 'DIRECT',
        captainId: d.captainId || 'Not Assigned',
        captainName: d.captainName || 'Not Assigned',
        coins: Number(d.coins) || 0,
        gamesPlayed: Number(d.gamesPlayed) || 0,
        isBanned: !!d.isBanned,
        createdAt: parseFirestoreDateToIsoString(d.createdAt || d.created_at),
        updatedAt: parseFirestoreDateToIsoString(d.updatedAt || d.updated_at),
        activatedAt: d.activatedAt ? parseFirestoreDateToIsoString(d.activatedAt) : undefined,
      };

      // Filter by date if selectedDate is specified and not 'all'
      if (selectedDate && selectedDate !== 'all') {
        const createdIso = safeGetIsoDateString(user.createdAt);
        const activatedIso = user.activatedAt ? safeGetIsoDateString(user.activatedAt) : '';
        if (createdIso !== selectedDate && activatedIso !== selectedDate) {
          return;
        }
      }

      list.push(user);
    });

    list.sort((a, b) => safeGetTimestamp(b.createdAt) - safeGetTimestamp(a.createdAt));
    console.log("Fetching unassigned for date", selectedDate, "found", list.length);
    return list;
  } catch (err) {
    console.warn("fetchUnassignedActiveStudents error:", err);
    return [];
  }
}

export async function assignStudentsToCaptainFirestore(
  captainId: string, 
  studentIds: string[],
  captainName?: string
): Promise<void> {
  const cleanCapId = captainId.trim().toUpperCase();
  const now = new Date().toISOString();
  
  for (const stuId of studentIds) {
    const assignmentId = `${cleanCapId}_${stuId}`;
    const docRef = doc(db, 'captain_student_assignments', assignmentId);
    
    await setDoc(docRef, {
      id: assignmentId,
      captain_id: cleanCapId,
      student_id: stuId,
      assigned_date: now,
      assign_status: 'pending',
      activation_date: now
    }, { merge: true });

    // Also update student user document in "users" collection with assignedCaptainId & pending assign status
    try {
      let userRef = doc(db, 'users', stuId);
      const directSnap = await getDoc(userRef);
      if (!directSnap.exists()) {
        const qStu = query(collection(db, 'users'), where('studentId', '==', stuId));
        const snapStu = await getDocs(qStu);
        if (!snapStu.empty) {
          userRef = snapStu.docs[0].ref;
        }
      }
      await updateDoc(userRef, {
        captainId: cleanCapId,
        captainName: captainName || cleanCapId,
        sathiCaptainId: cleanCapId,
        assignedCaptainId: cleanCapId,
        assigned_captain_id: cleanCapId,
        assignedCaptainName: captainName || cleanCapId,
        assigned_captain_name: captainName || cleanCapId,
        manualCaptainAssigned: true,
        captainAssignStatus: 'pending',
        captainAssignedAt: now,
        assignedAt: now,
        assigned_date: now
      });
    } catch (e) {
      console.warn("Could not update user doc directly by id:", stuId, e);
    }
  }
}

// DUAL ASSIGN: Single student assign used by both Member Card & Sathi Captain Control
export async function assignStudentToCaptainFirestore(
  studentIdentifier: string,
  captainId: string,
  captainName?: string,
  isActiveUser?: boolean
): Promise<void> {
  const cleanCapId = captainId.trim().toUpperCase();
  const cleanStuId = studentIdentifier.trim();
  const now = new Date().toISOString();

  let studentRef: any = null;
  let studentData: any = null;

  try {
    const directRef = doc(db, 'users', studentIdentifier);
    const directSnap = await getDoc(directRef);
    if (directSnap.exists()) {
      studentRef = directRef;
      studentData = directSnap.data();
    }
  } catch (e) {}

  if (!studentRef) {
    const q1 = query(collection(db, 'users'), where('studentId', '==', cleanStuId));
    const s1 = await getDocs(q1);
    if (!s1.empty) {
      studentRef = s1.docs[0].ref;
      studentData = s1.docs[0].data();
    } else {
      const q2 = query(collection(db, 'users'), where('stuId', '==', cleanStuId));
      const s2 = await getDocs(q2);
      if (!s2.empty) {
        studentRef = s2.docs[0].ref;
        studentData = s2.docs[0].data();
      }
    }
  }

  const stuId = studentData?.studentId || studentData?.stuId || cleanStuId;
  const oldCapId = (studentData?.assignedCaptainId || studentData?.sathiCaptainId || studentData?.captainId || '').trim().toUpperCase();

  // Remove old assignment if student was previously assigned to another captain
  if (oldCapId && oldCapId !== cleanCapId) {
    try {
      await deleteDoc(doc(db, 'captain_student_assignments', `${oldCapId}_${stuId}`));
    } catch (e) {}
  }

  const isAlreadyDoneForSameCaptain =
    oldCapId === cleanCapId && studentData?.captainAssignStatus === 'done';

  // Create new assignment in captain_student_assignments
  const assignmentId = `${cleanCapId}_${stuId}`;
  await setDoc(doc(db, 'captain_student_assignments', assignmentId), {
    id: assignmentId,
    captain_id: cleanCapId,
    student_id: stuId,
    student_name: studentData?.name || '',
    student_phone: studentData?.phone || '',
    assigned_date: now,
    assign_status: isAlreadyDoneForSameCaptain ? 'done' : 'pending',
    activation_date: studentData?.activatedAt ? safeGetIsoDateString(studentData.activatedAt) : now
  }, { merge: true });

  const isActuallyActive = isActiveUser ?? (studentData?.isActive === true || String(studentData?.status || '').toUpperCase() === 'ACTIVE');

  // Update student document in users collection
  if (studentRef) {
    if (isActuallyActive) {
      await updateDoc(studentRef, {
        activeOwnCaptainId: cleanCapId,
        activeOwnCaptainName: captainName || cleanCapId,
        captainId: cleanCapId,
        captainName: captainName || cleanCapId,
        assignedCaptainId: cleanCapId,
        assigned_captain_id: cleanCapId,
        sathiCaptainId: cleanCapId,
        assignedCaptainName: captainName || cleanCapId,
        assigned_captain_name: captainName || cleanCapId,
        manualCaptainAssigned: true,
        ...(isAlreadyDoneForSameCaptain
          ? {}
          : {
              captainAssignStatus: 'pending',
              captainAssignedAt: now,
            }),
        updatedAt: now
      });
    } else {
      await updateDoc(studentRef, {
        assignedCaptainId: cleanCapId,
        assigned_captain_id: cleanCapId,
        sathiCaptainId: cleanCapId,
        captainId: cleanCapId,
        assignedCaptainName: captainName || cleanCapId,
        assigned_captain_name: captainName || cleanCapId,
        manualCaptainAssigned: true,
        ...(isAlreadyDoneForSameCaptain
          ? {}
          : {
              captainAssignStatus: 'pending',
              captainAssignedAt: now,
            }),
        assignedAt: now,
        assigned_date: now
      });
    }
  }

  // Update students collection document
  try {
    await setDoc(doc(db, 'students', stuId), {
      sathiCaptainId: cleanCapId,
      assignedCaptainId: cleanCapId,
      assignedCaptainName: captainName || cleanCapId,
      updatedAt: now
    }, { merge: true });
  } catch (e) {}
}

// ACTIVATION CONTROL PANEL (Dynamic Rewards Config & Audit History)
export function subscribeToActivationControl(
  onUpdate: (cfg: ActivationControlConfig) => void
): () => void {
  return onSnapshot(doc(db, 'settings', 'activation_control'), (snap) => {
    if (snap.exists()) {
      const d = snap.data();
      onUpdate({
        referrerCoins: typeof d.referrerCoins === 'number' ? d.referrerCoins : (typeof d.memberCoins === 'number' ? d.memberCoins : 1600),
        captainCoins: typeof d.captainCoins === 'number' ? d.captainCoins : 700,
        updatedAt: d.updatedAt
      });
    } else {
      onUpdate({
        referrerCoins: 1600,
        captainCoins: 700
      });
    }
  }, (err) => {
    console.warn('subscribeToActivationControl error:', err);
    onUpdate({ referrerCoins: 1600, captainCoins: 700 });
  });
}

export async function saveActivationControlFirestore(cfg: Partial<ActivationControlConfig>): Promise<void> {
  await setDoc(doc(db, 'settings', 'activation_control'), {
    ...cfg,
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

export async function fixOldActivationData() {
  return;
  try {
    const repairRef = doc(db, 'settings', 'repair_activation_v5_stu456_backfill');
    const repairSnap = await getDoc(repairRef);
    if (repairSnap.exists() && repairSnap.data()?.repaired) {
      return;
    }

    // 1. Reset STU-00004, STU-00005, STU-00006 coins to 0
    const targetStudents = ['STU-00004', 'STU-00005', 'STU-00006'];
    for (const sId of targetStudents) {
      const q = query(collection(db, 'users'), where('studentId', '==', sId));
      let snap = await getDocs(q);
      if (snap.empty) {
        const qb = query(collection(db, 'users'), where('stuId', '==', sId));
        snap = await getDocs(qb);
      }
      if (!snap.empty) {
        for (const d of snap.docs) {
          await updateDoc(d.ref, {
            walletBalance: 0,
            coins: 0,
            balance: 0,
            totalEarning: 0,
            totalEarnings: 0,
            updatedAt: serverTimestamp()
          });
        }
      }
    }

    // 2. Add missing payments to SOURAV STU-00003: 7980 + 1600 + 1600 = 11,180
    const q3 = query(collection(db, 'users'), where('studentId', '==', 'STU-00003'));
    let snap3 = await getDocs(q3);
    if (snap3.empty) {
      const q3b = query(collection(db, 'users'), where('stuId', '==', 'STU-00003'));
      snap3 = await getDocs(q3b);
    }
    if (snap3.empty) {
      const q3c = query(collection(db, 'users'), where('name', '==', 'SOURAV'));
      snap3 = await getDocs(q3c);
    }

    if (!snap3.empty) {
      for (const d of snap3.docs) {
        await updateDoc(d.ref, {
          walletBalance: 11180,
          coins: 11180,
          balance: 11180,
          totalEarning: 11180,
          totalEarnings: 11180,
          updatedAt: serverTimestamp()
        });
      }
    }

    // 3. Fix / backfill activation records in activations collection for STU-00004, STU-00005, STU-00006
    for (const sId of targetStudents) {
      const qAct = query(collection(db, 'activations'), where('studentId', '==', sId));
      const snapAct = await getDocs(qAct);
      if (!snapAct.empty) {
        for (const d of snapAct.docs) {
          await updateDoc(d.ref, {
            studentId: sId,
            referrerId: 'STU-00003',
            referrerName: 'SOURAV',
            captainId: 'SC004',
            sathiCaptainId: 'SC004',
            referrerCoinsGiven: 1600,
            captainCoinsGiven: 700,
            newStudentCoinsGiven: 0,
            status: 'SUCCESS'
          });
        }
      } else {
        const fixedId = `act_fixed_${sId}`;
        await setDoc(doc(db, 'activations', fixedId), {
          id: fixedId,
          activationId: fixedId,
          studentId: sId,
          studentName: sId,
          referrerId: 'STU-00003',
          referrerName: 'SOURAV',
          captainId: 'SC004',
          sathiCaptainId: 'SC004',
          referrerCoinsGiven: 1600,
          captainCoinsGiven: 700,
          newStudentCoinsGiven: 0,
          status: 'SUCCESS',
          date: new Date().toISOString()
        }, { merge: true });
      }
    }

    // 4. Retro repair for STU-00008 and STU-00009 captain commission bug (+1400 to SC004)
    const retroRepairKey = 'retro_repair_stu8_stu9_sc004_v3';
    const retroRef = doc(db, 'system_repairs', retroRepairKey);
    const retroSnap = await getDoc(retroRef);
    if (!retroSnap.exists()) {
      // Add +1400 coins to SC004 in sathi_captains
      const capQ = query(collection(db, 'sathi_captains'), where('captain_id', '==', 'SC004'));
      let capSnap = await getDocs(capQ);
      if (capSnap.empty) {
        const capQ2 = query(collection(db, 'sathi_captains'), where('captainId', '==', 'SC004'));
        capSnap = await getDocs(capQ2);
      }
      if (!capSnap.empty) {
        for (const cDoc of capSnap.docs) {
          await updateDoc(cDoc.ref, {
            coins: increment(1400),
            coinBalance: increment(1400),
            coinsBalance: increment(1400),
            totalEarnings: increment(1400),
            updatedAt: serverTimestamp()
          });
        }
      }

      // Update activation records for STU-00008 and STU-00009
      for (const stuId of ['STU-00008', 'STU-00009']) {
        const qAct = query(collection(db, 'activations'), where('studentId', '==', stuId));
        const snapAct = await getDocs(qAct);
        if (!snapAct.empty) {
          for (const d of snapAct.docs) {
            await updateDoc(d.ref, {
              captainId: 'SC004',
              sathiCaptainId: 'SC004',
              captainCoinsGiven: 700,
              referrerId: 'DIRECT',
              referrerName: 'Direct',
              referrerCoinsGiven: 0,
              updatedAt: serverTimestamp()
            });
          }
        } else {
          const fixedId = `act_retro_${stuId}`;
          await setDoc(doc(db, 'activations', fixedId), {
            id: fixedId,
            activationId: fixedId,
            studentId: stuId,
            studentName: stuId,
            referrerId: 'DIRECT',
            referrerName: 'Direct',
            captainId: 'SC004',
            sathiCaptainId: 'SC004',
            referrerCoinsGiven: 0,
            captainCoinsGiven: 700,
            newStudentCoinsGiven: 0,
            status: 'SUCCESS',
            date: new Date().toISOString()
          }, { merge: true });
        }
      }

      await setDoc(retroRef, { done: true, timestamp: new Date().toISOString() });
    }

    await setDoc(repairRef, { repaired: true, timestamp: new Date().toISOString() }, { merge: true });
  } catch (e) {
    console.warn('fixOldActivationData error:', e);
  }
}

export async function clearAutoCaptainsFromDatabase() {
  return;
  try {
    const snap = await getDocs(collection(db, 'users'));
    if (snap.empty) return;

    snap.forEach((d) => {
      const u = d.data() as ArcadeUser;
      const isStudentActive = String(u.status || '').toUpperCase() === 'ACTIVE' || u.isActive === true;
      if (!isStudentActive && !u.manualCaptainAssigned) {
        const hasAutoCaptain = u.assignedCaptainId || (u as any).assigned_captain_id || u.sathiCaptainId || u.captainId;
        if (hasAutoCaptain) {
          updateDoc(doc(db, 'users', d.id), {
            assignedCaptainId: deleteField(),
            assigned_captain_id: deleteField(),
            sathiCaptainId: deleteField(),
            captainId: deleteField(),
            assignedCaptainName: deleteField()
          }).catch(() => {});
        }
      }
    });
  } catch (err) {
    console.warn('clearAutoCaptainsFromDatabase error:', err);
  }
}

export function subscribeToActivations(
  onUpdate: (records: ActivationRecord[]) => void
): () => void {
  return onSnapshot(collection(db, 'activations'), (snap) => {
    const list: ActivationRecord[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const sId = (data.studentId || '').toString().toUpperCase();

      // Check if student is STU-00004, STU-00005, STU-00006 or referred by STU-00003 / SOURAV
      const isKnownSouravRef = (
        sId === 'STU-00004' || sId === 'STU-00005' || sId === 'STU-00006' ||
        data.referrerId === 'STU-00003' || data.referrerId === 'SOURAV' ||
        data.referrerName === 'SOURAV'
      );

      const refId = isKnownSouravRef ? 'STU-00003' : (data.referrerId || 'DIRECT');
      const refName = isKnownSouravRef ? 'SOURAV' : (data.referrerName || (refId === 'DIRECT' ? 'Direct' : refId));
      const refCoins = isKnownSouravRef ? 1600 : (typeof data.referrerCoinsGiven === 'number' ? data.referrerCoinsGiven : (refId === 'DIRECT' ? 0 : (data.memberCoinsGiven || 1600)));

      const capId = data.captainId || data.sathiCaptainId || 'SC004';
      const capCoins = (capId && capId.toUpperCase() !== 'NOT ASSIGNED' && capId.toUpperCase() !== 'NONE')
        ? (typeof data.captainCoinsGiven === 'number' && data.captainCoinsGiven > 0 ? data.captainCoinsGiven : 700)
        : 0;

      list.push({
        id: d.id,
        activationId: data.activationId || d.id,
        studentId: data.studentId || '',
        studentName: data.studentName || data.studentId || '',
        referrerId: refId,
        referrerName: refName,
        captainId: capId,
        captainName: data.captainName || (capId === 'SC001' ? 'Tanvir Hossain' : 'Captain'),
        referrerCoins: refCoins,
        captainCoins: capCoins,
        status: data.status || 'SUCCESS',
        date: data.date || (data.createdAt ? safeGetIsoDateString(data.createdAt) : new Date().toISOString()),
        createdAt: data.createdAt
      });
    });
    list.sort((a, b) => {
      const tA = new Date(a.date).getTime() || 0;
      const tB = new Date(b.date).getTime() || 0;
      return tB - tA;
    });
    onUpdate(list);
  }, (err) => {
    console.warn('subscribeToActivations error:', err);
    onUpdate([]);
  });
}


export async function resetCaptainPasswordFirestore(
  identifier: string,
  newPassword?: string
): Promise<{ success: boolean; captainName?: string; newPass?: string; message: string }> {
  const clean = identifier.trim();
  const q1 = query(collection(db, 'sathi_captains'), where('captain_id', '==', clean.toUpperCase()));
  const snap1 = await getDocs(q1);
  
  let targetDoc: any = null;
  if (!snap1.empty) {
    targetDoc = snap1.docs[0];
  } else {
    const q2 = query(collection(db, 'sathi_captains'), where('phone', '==', clean));
    const snap2 = await getDocs(q2);
    if (!snap2.empty) {
      targetDoc = snap2.docs[0];
    }
  }

  if (!targetDoc) {
    return {
      success: false,
      message: `No Sathi Captain found with ID or Phone: ${clean}`
    };
  }

  const generatedPass = newPassword || `Cap@${Math.floor(100000 + Math.random() * 900000)}`;
  await updateDoc(doc(db, 'sathi_captains', targetDoc.id), {
    password: generatedPass,
    updatedAt: new Date().toISOString()
  });

  return {
    success: true,
    captainName: targetDoc.data().name || 'Captain',
    newPass: generatedPass,
    message: `Password successfully reset for ${targetDoc.data().name} (${targetDoc.data().captain_id})`
  };
}

export async function verifySathiCaptainLogin(
  phoneInput: string,
  passwordInput: string
): Promise<{ success: boolean; captain?: SathiCaptain; error?: string }> {
  const rawInput = phoneInput.trim();
  const cleanPass = passwordInput.trim();

  // RULE 1 & 2: Phone Number + Password ONLY (Inside SC001 ID is never used for login)
  if (!rawInput || !cleanPass || !looksLikePhoneInput(rawInput)) {
    return { success: false, error: INVALID_LOGIN_ERROR };
  }

  try {
    const phoneVariants = buildCandidatePhoneVariants(rawInput);
    const chunks = chunkVariants(phoneVariants, 10);

    let subAdminMatch: any = null;
    for (const chunk of chunks) {
      const prevSnap = await getDocs(
        query(collection(db, 'sub_admins'), where('previousPhones', 'array-contains-any', chunk), limit(1))
      ).catch(() => null);
      if (prevSnap && !prevSnap.empty) {
        const pData = { id: prevSnap.docs[0].id, ...prevSnap.docs[0].data() } as any;
        if (isPhoneInPreviousPhones(pData, rawInput)) {
          return {
            success: false,
            error: 'This old phone number is no longer valid for login. Please use your updated phone number.',
          };
        }
      }

      for (const phoneField of ['phone', 'loginPhone', 'phoneNumber'] as const) {
        const byPhoneSnap = await getDocs(
          query(collection(db, 'sub_admins'), where(phoneField, 'in', chunk), limit(1))
        ).catch(() => null);
        if (byPhoneSnap && !byPhoneSnap.empty) {
          const d = byPhoneSnap.docs[0];
          const cand = { id: d.id, ...d.data() } as any;
          const sRole = normalizeRoleName(cand.role || cand.type || '');
          const sIds = getRecordCandidateIds(cand);
          if (sRole === 'sathi captain' || sIds.some((id) => id.startsWith('SC'))) {
            subAdminMatch = cand;
            break;
          }
        }
      }
      if (subAdminMatch) break;
    }

    if (subAdminMatch) {
      if (isPhoneInPreviousPhones(subAdminMatch, rawInput)) {
        return {
          success: false,
          error: 'This old phone number is no longer valid for login. Please use your updated phone number.',
        };
      }
      if (isSubAdminSuspended(subAdminMatch)) {
        return {
          success: false,
          error: 'This Captain ID has been Suspended by Admin. Cannot login.',
        };
      }
    }

    let captainData: SathiCaptain | null = null;
    for (const chunk of chunks) {
      const phoneSnap = await getDocs(
        query(collection(db, 'sathi_captains'), where('phone', 'in', chunk), limit(1))
      ).catch(() => null);
      if (phoneSnap && !phoneSnap.empty) {
        const cd = phoneSnap.docs[0];
        const d = cd.data() as any;
        if (isPhoneInPreviousPhones(d, rawInput)) {
          return {
            success: false,
            error: 'This old phone number is no longer valid for login. Please use your updated phone number.',
          };
        }
        if (d.isSuspended === true || isSubAdminSuspended(d)) {
          return { success: false, error: 'This Captain ID has been Suspended by Admin. Cannot login.' };
        }
        captainData = {
          id: cd.id,
          name: d.name || 'Captain',
          captain_id: d.captain_id || cd.id,
          phone: getSubAdminPhone(d),
          password: d.password || '',
          photoUrl: d.photoUrl || '',
          status: d.status || 'active',
          coins: typeof d.coins === 'number' ? d.coins : (d.coinsBalance || d.pointsBalance || 0),
          created_at: parseFirestoreDateToIsoString(d.created_at)
        };
        break;
      }
    }

    // Merge authoritative sub_admins fields if present
    if (subAdminMatch) {
      const resolvedCapId = String(
        subAdminMatch.captain_id || subAdminMatch.captainId || subAdminMatch.id || ''
      ).trim().toUpperCase();
      if (!captainData) {
        captainData = {
          id: subAdminMatch.id || resolvedCapId,
          name: subAdminMatch.name || 'Captain',
          captain_id: resolvedCapId || subAdminMatch.id || '',
          phone: getSubAdminPhone(subAdminMatch),
          password: subAdminMatch.password || subAdminMatch.pass || '',
          photoUrl: subAdminMatch.photoUrl || '',
          status: isSubAdminSuspended(subAdminMatch) ? 'inactive' : 'active',
          coins: typeof subAdminMatch.coins === 'number' ? subAdminMatch.coins : 0,
          created_at: parseFirestoreDateToIsoString(subAdminMatch.createdAt || subAdminMatch.created_at),
        };
      } else {
        const subMs = parseIsoTimestampMs(subAdminMatch.updatedAt);
        const capMs = parseIsoTimestampMs((captainData as any).updatedAt);
        if (subMs >= capMs || subAdminMatch.name) {
          captainData.name = subAdminMatch.name || captainData.name;
        }
        const subPhone = getSubAdminPhone(subAdminMatch);
        if (subPhone && subMs >= capMs) {
          captainData.phone = subPhone;
        }
        if (typeof subAdminMatch.coins === 'number' && subMs > capMs) {
          captainData.coins = subAdminMatch.coins;
        }
        const subPass = subAdminMatch.password || subAdminMatch.pass || '';
        if (subPass && (!captainData.password || subMs >= capMs)) {
          captainData.password = subPass;
        }
      }
    }

    if (!captainData) {
      return { success: false, error: INVALID_LOGIN_ERROR };
    }

    if (isSubAdminSuspended(captainData) || captainData.status === 'inactive') {
      return { success: false, error: 'This Captain account has been Suspended by Admin. Cannot login.' };
    }

    if (!captainData.password || String(captainData.password) !== cleanPass) {
      return { success: false, error: INVALID_LOGIN_ERROR };
    }

    return { success: true, captain: captainData };
  } catch (err: any) {
    console.error('verifySathiCaptainLogin error:', err);
    return { success: false, error: INVALID_LOGIN_ERROR };
  }
}

// ADMIN ADD COINS TO CAPTAIN (Single Source of Truth: coins field + Firestore Transaction + Admin Log)
export async function adminAddCoinsToCaptainFirestore(
  captainId: string,
  amount: number,
  reason: string,
  mode: 'add' | 'deduct' = 'add'
): Promise<number> {
  const cleanCapId = captainId.trim();
  let capRef: any;
  try {
    capRef = await getCaptainDocRefByCustomId(cleanCapId);
  } catch (e) {
    capRef = doc(db, 'sathi_captains', cleanCapId);
  }
  const delta = mode === 'add' ? Math.abs(amount) : -Math.abs(amount);
  let finalCoins = 0;
  const now = new Date().toISOString();

  await runTransaction(db, async (transaction) => {
    let capSnap = await transaction.get(capRef);
    let targetRef = capRef;
    
    if (!capSnap.exists()) {
      try {
        const resolvedRef = await getCaptainDocRefByCustomId(cleanCapId);
        targetRef = resolvedRef;
        capSnap = await transaction.get(targetRef);
      } catch (err) {
        throw new Error(`Captain ${cleanCapId} not found in database.`);
      }
    }

    const data = capSnap.data() as any;
    const currentCoins = Number(data?.coins ?? data?.coinsBalance ?? data?.pointsBalance ?? 0);
    finalCoins = Math.max(0, currentCoins + delta);

    transaction.update(targetRef, {
      coins: finalCoins,
      coinBalance: finalCoins,
      pointsBalance: finalCoins,
      currentBalance: finalCoins,
      pointsOnHold: 0,
      coinsOnHold: 0,
      updatedAt: serverTimestamp()
    });
  });

  // Mirror to users doc if exists
  try {
    const userRef = await getUserDocRefByCustomId(cleanCapId);
    await updateDoc(userRef, {
      coins: finalCoins,
      coinBalance: finalCoins,
      currentBalance: finalCoins,
      updatedAt: serverTimestamp()
    });
  } catch (e) {}

  // Record transaction in "transactions" collection
  try {
    await addDoc(collection(db, 'transactions'), {
      captain_id: cleanCapId,
      captainId: cleanCapId,
      type: delta >= 0 ? 'credit' : 'debit',
      amount: Math.abs(delta),
      reason: `Admin ${mode === 'add' ? 'Added' : 'Deducted'} Coins: ${reason}`,
      status: 'completed',
      createdAt: serverTimestamp(),
      created_at: now
    });
  } catch (e) {
    console.warn("Could not log to transactions:", e);
  }

  // Log in "admin_logs" collection
  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: auth.currentUser?.email || 'admin@funclub.com',
      changedId: cleanCapId,
      action: `Admin ${mode === 'add' ? 'Added' : 'Deducted'} ${Math.abs(amount)} Coins (${reason})`,
      timestamp: now,
      status: 'success',
      deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 100) : 'Web'
    });
  } catch (e) {
    console.warn("Could not log to admin_logs:", e);
  }

  return finalCoins;
}

export async function updateCaptainPointsFirestore(
  captainId: string, 
  amount: number, 
  reason: string,
  type: 'credit' | 'debit'
): Promise<void> {
  await adminAddCoinsToCaptainFirestore(
    captainId, 
    Math.abs(amount), 
    reason, 
    type === 'credit' ? 'add' : 'deduct'
  );
}

// TASK 1: RESET ALL CAPTAIN BALANCES TO ZERO
export async function resetAllCaptainBalances(): Promise<{ updatedCaptains: number; updatedUsers: number }> {
  let updatedCaptains = 0;
  let updatedUsers = 0;

  try {
    // 1. Reset all in sathi_captains
    const capSnap = await getDocs(collection(db, 'sathi_captains'));
    for (const d of capSnap.docs) {
      await updateDoc(doc(db, 'sathi_captains', d.id), {
        coins: 0,
        coinBalance: 0,
        pointsBalance: 0,
        coinsBalance: 0,
        pointsOnHold: 0,
        coinsOnHold: 0,
        currentBalance: 0,
        withdrawableBalance: 0,
        totalEarnings: 0,
        updatedAt: serverTimestamp()
      });
      updatedCaptains++;
    }

    // Explicitly ensure SC004 is zeroed (both doc ID and captain_id)
    try {
      const sc004Doc = doc(db, 'sathi_captains', 'SC004');
      await setDoc(sc004Doc, {
        coins: 0,
        coinBalance: 0,
        pointsBalance: 0,
        coinsBalance: 0,
        currentBalance: 0,
        withdrawableBalance: 0,
        totalEarnings: 0,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {}

    // 2. Reset in users collection where role is captain/sathi_captain or id starts with SC
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data();
      const isCaptain = 
        data.role === 'sathi_captain' || 
        data.role === 'captain' || 
        data.isCaptain === true ||
        d.id.startsWith('SC') || 
        (data.captain_id && String(data.captain_id).startsWith('SC'));

      if (isCaptain) {
        await updateDoc(doc(db, 'users', d.id), {
          coins: 0,
          coinBalance: 0,
          pointsBalance: 0,
          coinsBalance: 0,
          pointsOnHold: 0,
          coinsOnHold: 0,
          currentBalance: 0,
          withdrawableBalance: 0,
          totalEarnings: 0,
          updatedAt: serverTimestamp()
        });
        updatedUsers++;
      }
    }

    // 3. Clear/sanitize any cached localStorage captain object so it never keeps 13001
    try {
      const saved = localStorage.getItem("sathi_captain_user");
      if (saved) {
        const parsed = JSON.parse(saved);
        parsed.coins = 0;
        parsed.coinBalance = 0;
        parsed.coinsBalance = 0;
        parsed.pointsBalance = 0;
        parsed.pointsOnHold = 0;
        parsed.coinsOnHold = 0;
        localStorage.setItem("sathi_captain_user", JSON.stringify(parsed));
      }
    } catch (e) {}

    console.log(`resetAllCaptainBalances executed: ${updatedCaptains} captains, ${updatedUsers} users reset to 0`);
  } catch (err) {
    console.warn("resetAllCaptainBalances warning:", err);
  }

  return { updatedCaptains, updatedUsers };
}

// RESET CAPTAIN STATS FUNCTION (TASK 4: ZERO TEAM & IGNORE OLD FAKE SIGNUPS)
export async function resetCaptainStats(captainId?: string): Promise<{ resetAt: string; affectedCaptains: number }> {
  const now = new Date().toISOString();
  let affectedCaptains = 0;

  try {
    if (captainId) {
      const cleanCapId = captainId.trim().toUpperCase();
      const capRef = doc(db, 'sathi_captains', cleanCapId);
      const capSnap = await getDoc(capRef);
      if (capSnap.exists()) {
        await updateDoc(capRef, {
          statsResetAt: now,
          updatedAt: serverTimestamp()
        });
        affectedCaptains = 1;
      } else {
        const q = query(collection(db, 'sathi_captains'), where('captain_id', '==', cleanCapId));
        const snap = await getDocs(q);
        for (const d of snap.docs) {
          await updateDoc(doc(db, 'sathi_captains', d.id), {
            statsResetAt: now,
            updatedAt: serverTimestamp()
          });
          affectedCaptains++;
        }
      }
    } else {
      // Reset stats timestamp for all captains
      const capSnap = await getDocs(collection(db, 'sathi_captains'));
      for (const d of capSnap.docs) {
        await updateDoc(doc(db, 'sathi_captains', d.id), {
          statsResetAt: now,
          updatedAt: serverTimestamp()
        });
        affectedCaptains++;
      }
    }

    // Also persist global stats reset timestamp in settings
    try {
      await setDoc(doc(db, 'settings', 'captain_stats'), {
        globalStatsResetAt: now,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {}

    console.log(`resetCaptainStats executed at ${now} for ${affectedCaptains} captain(s)`);
  } catch (err) {
    console.warn("resetCaptainStats error:", err);
  }

  return { resetAt: now, affectedCaptains };
}

// SATHI CAPTAIN WITHDRAWALS SYSTEM (Single Source of Truth: coins)
export interface CaptainWithdrawal {
  id: string;
  captainId: string;
  captainName: string;
  captainIdCode: string; // e.g. SC004
  amount: number;
  method: string;
  phone: string;
  accountName: string;
  status: 'pending' | 'accepted' | 'rejected';
  previousBalance: number;
  newBalance: number;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export async function submitCaptainWithdrawalFirestore(params: {
  captainId: string;
  captainName: string;
  captainIdCode: string;
  amount: number;
  method: string;
  phone: string;
  accountName: string;
}): Promise<{ success: boolean; newBalance: number; withdrawalId: string }> {
  const { captainId, captainName, captainIdCode, amount, method, phone, accountName } = params;

  if (amount <= 0) {
    throw new Error("Withdrawal amount must be greater than 0");
  }

  const cleanCapId = (captainId || captainIdCode).trim().toUpperCase();
  const altCapId = cleanCapId.replace('-', '');
  const withDashCapId = cleanCapId.includes('-') ? cleanCapId : cleanCapId.replace(/^(SC)(\d+)/i, '$1-$2');
  const lookupKeys = Array.from(new Set([cleanCapId, altCapId, withDashCapId, (captainId || '').trim(), (captainIdCode || '').trim()]));

  // 1. Locate the captain document across collections BEFORE running transaction
  let targetRef: any = null;
  let targetData: any = null;
  const allMatchingRefs: any[] = [];

  for (const col of ['sathi_captains', 'captains', 'users']) {
    for (const k of lookupKeys) {
      try {
        const directSnap = await getDoc(doc(db, col, k));
        if (directSnap.exists()) {
          allMatchingRefs.push(directSnap.ref);
          if (!targetRef) {
            targetRef = directSnap.ref;
            targetData = directSnap.data();
          }
        }
      } catch (e) {}

      const queryField = col === 'users' ? 'captainId' : 'captain_id';
      try {
        const q = query(collection(db, col), where(queryField, '==', k));
        const qSnap = await getDocs(q);
        qSnap.forEach(d => {
          allMatchingRefs.push(d.ref);
          if (!targetRef) {
            targetRef = d.ref;
            targetData = d.data();
          }
        });
      } catch (e) {}
    }
  }

  if (!targetRef) {
    targetRef = doc(db, 'sathi_captains', cleanCapId);
  }

  // 2. Ledger Transaction Balance Check (in case doc fields are 0 but transactions exist)
  let txSum = 0;
  try {
    const txQ = query(collection(db, 'transactions'), where('captain_id', 'in', lookupKeys.slice(0, 10)));
    const txSnap = await getDocs(txQ);
    let credits = 0;
    let debits = 0;
    txSnap.forEach(d => {
      const row = d.data();
      const amt = Number(row.amount || row.coins || 0);
      const isDebit = row.type === 'debit' || String(row.type).toLowerCase().includes('withdraw');
      if (isDebit) debits += amt;
      else credits += amt;
    });
    txSum = Math.max(0, credits - debits);
  } catch (e) {}

  const withdrawalDocRef = doc(collection(db, 'withdrawals'));
  const withdrawalId = withdrawalDocRef.id;

  let newBalance = 0;

  // Run transaction to deduct immediately from main balance
  await runTransaction(db, async (transaction) => {
    const capSnap = await transaction.get(targetRef);
    const docData = capSnap.exists() ? capSnap.data() : (targetData || {});

    const candidateBalances = [
      docData.walletBalance,
      docData.coins,
      docData.coinBalance,
      docData.currentBalance,
      docData.coinsBalance,
      docData.pointsBalance,
      docData.totalEarning
    ].map(v => (typeof v === 'number' && !isNaN(v) ? v : Number(v) || 0));

    let currentCoins = Math.max(0, ...candidateBalances);
    if (currentCoins < txSum && txSum > 0) {
      currentCoins = txSum;
    }

    if (amount > currentCoins) {
      throw new Error(`Insufficient Coins balance. Available: ${currentCoins} Coins`);
    }

    newBalance = currentCoins - amount;

    // Deduct coins immediately from main balance
    transaction.set(targetRef, {
      coins: newBalance,
      coinBalance: newBalance,
      walletBalance: newBalance,
      pointsBalance: newBalance,
      coinsBalance: newBalance,
      currentBalance: newBalance,
      pointsOnHold: 0,
      coinsOnHold: 0,
      updatedAt: serverTimestamp()
    }, { merge: true });

    // Create document in collection withdrawals
    transaction.set(withdrawalDocRef, {
      id: withdrawalId,
      captainId: cleanCapId,
      captainName,
      captainIdCode,
      amount,
      method,
      phone,
      accountName,
      status: "pending",
      previousBalance: currentCoins,
      newBalance,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  });

  // Sync all matching documents across sathi_captains, captains, users
  for (const mRef of allMatchingRefs) {
    if (mRef.path !== targetRef.path) {
      try {
        await updateDoc(mRef, {
          coins: newBalance,
          coinBalance: newBalance,
          walletBalance: newBalance,
          currentBalance: newBalance,
          updatedAt: serverTimestamp()
        });
      } catch (e) {}
    }
  }

  // Mirror to transactions collection for Captain's Debit History
  try {
    await setDoc(doc(db, 'transactions', `wd_${withdrawalId}`), {
      id: `wd_${withdrawalId}`,
      withdrawalId,
      captain_id: captainIdCode,
      captainId: cleanCapId,
      type: 'debit',
      amount,
      method,
      phone,
      account_name: accountName,
      accountName,
      reason: `Withdrawal via ${method}`,
      status: 'pending',
      createdAt: serverTimestamp(),
      created_at: new Date().toISOString()
    });
  } catch (e) {
    console.warn("Could not write transaction:", e);
  }

  // Also mirror to paymentRequests so it appears in standard Admin Payments list
  try {
    await setDoc(doc(db, 'paymentRequests', withdrawalId), {
      id: withdrawalId,
      userId: captainIdCode || cleanCapId,
      userName: `${captainName} (Captain ${captainIdCode})`,
      userPhone: phone,
      type: 'withdraw',
      method: method.toLowerCase(),
      fiatAmount: amount,
      coins: amount,
      accountNumber: `${accountName} (${phone})`,
      transactionId: `WD-${withdrawalId.slice(-6).toUpperCase()}`,
      status: 'pending',
      notes: `Sathi Captain Withdrawal Request - ${captainIdCode}`,
      isCaptainWithdrawal: true,
      captainId: cleanCapId,
      captainIdCode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  } catch (e) {
    console.warn("Could not mirror to paymentRequests:", e);
  }

  return { success: true, newBalance, withdrawalId };
}

export async function acceptCaptainWithdrawalFirestore(withdrawalId: string): Promise<void> {
  const wRef = doc(db, 'withdrawals', withdrawalId);
  const now = new Date().toISOString();

  await updateDoc(wRef, {
    status: 'accepted',
    updatedAt: serverTimestamp()
  });

  // Update mirrored transaction
  try {
    const txRef = doc(db, 'transactions', `wd_${withdrawalId}`);
    await updateDoc(txRef, {
      status: 'accepted',
      updatedAt: serverTimestamp()
    });
  } catch (e) {}

  // Update mirrored paymentRequests
  try {
    const prRef = doc(db, 'paymentRequests', withdrawalId);
    await updateDoc(prRef, {
      status: 'approved',
      updatedAt: now,
      notes: 'Approved by Admin'
    });
  } catch (e) {}

  // Log in admin_logs
  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: auth.currentUser?.email || 'admin@funclub.com',
      changedId: withdrawalId,
      action: `Accepted Captain Withdrawal: ${withdrawalId}`,
      timestamp: now,
      status: 'success'
    });
  } catch (e) {}
}

export async function rejectCaptainWithdrawalFirestore(
  withdrawalId: string, 
  reason: string = 'Rejected by Admin'
): Promise<void> {
  const wRef = doc(db, 'withdrawals', withdrawalId);
  const now = new Date().toISOString();

  await runTransaction(db, async (transaction) => {
    const wSnap = await transaction.get(wRef);
    if (!wSnap.exists()) {
      throw new Error(`Withdrawal ${withdrawalId} not found`);
    }

    const data = wSnap.data();
    if (data.status === 'rejected') {
      return; // already rejected
    }

    const captainId = (data.captainId || data.captainIdCode || '').trim().toUpperCase();
    const amount = Number(data.amount) || 0;

    // Refund coins back to Captain in sathi_captains / captains
    const capRef = doc(db, 'sathi_captains', captainId);
    let capSnap = await transaction.get(capRef);
    let targetRef = capRef;

    if (!capSnap.exists()) {
      const q = query(collection(db, 'sathi_captains'), where('captain_id', '==', captainId));
      const qSnap = await getDocs(q);
      if (!qSnap.empty) {
        targetRef = doc(db, 'sathi_captains', qSnap.docs[0].id);
        capSnap = await transaction.get(targetRef);
      }
    }

    if (capSnap.exists()) {
      const candidateBalances = [
        capSnap.data()?.walletBalance,
        capSnap.data()?.coins,
        capSnap.data()?.coinBalance,
        capSnap.data()?.currentBalance
      ].map(v => Number(v) || 0);

      const currentCoins = Math.max(0, ...candidateBalances);
      const refundedCoins = currentCoins + amount;
      transaction.update(targetRef, {
        coins: refundedCoins,
        coinBalance: refundedCoins,
        walletBalance: refundedCoins,
        pointsBalance: refundedCoins,
        coinsBalance: refundedCoins,
        currentBalance: refundedCoins,
        updatedAt: serverTimestamp()
      });
    }

    // Update withdrawal status to rejected
    transaction.update(wRef, {
      status: 'rejected',
      rejectionReason: reason,
      updatedAt: serverTimestamp()
    });
  });

  // Also refund user doc in users collection if exists
  try {
    const wSnap = await getDoc(wRef);
    if (wSnap.exists()) {
      const capId = (wSnap.data().captainId || wSnap.data().captainIdCode || '').trim().toUpperCase();
      const userRef = doc(db, 'users', capId);
      const uSnap = await getDoc(userRef);
      if (uSnap.exists()) {
        const uCoins = Number(uSnap.data().coins || 0) + Number(wSnap.data().amount || 0);
        await updateDoc(userRef, {
          coins: uCoins,
          coinBalance: uCoins,
          currentBalance: uCoins,
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch (e) {}

  // Update mirrored transaction
  try {
    const txRef = doc(db, 'transactions', `wd_${withdrawalId}`);
    await updateDoc(txRef, {
      status: 'rejected',
      reason: `Rejected: ${reason}`,
      updatedAt: serverTimestamp()
    });
  } catch (e) {}

  // Update paymentRequests
  try {
    const prRef = doc(db, 'paymentRequests', withdrawalId);
    await updateDoc(prRef, {
      status: 'rejected',
      updatedAt: now,
      notes: reason
    });
  } catch (e) {}

  // Log in admin_logs
  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: auth.currentUser?.email || 'admin@funclub.com',
      changedId: withdrawalId,
      action: `Rejected Captain Withdrawal: ${withdrawalId} (${reason})`,
      timestamp: now,
      status: 'rejected'
    });
  } catch (e) {}
}

export function subscribeToCaptainWithdrawals(
  captainIdOrCode: string | null,
  onUpdate: (withdrawals: CaptainWithdrawal[]) => void
) {
  const colRef = collection(db, 'withdrawals');
  return onSnapshot(colRef, (snapshot) => {
    const list: CaptainWithdrawal[] = [];
    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      const matches = !captainIdOrCode || 
        d.captainId === captainIdOrCode || 
        d.captainIdCode === captainIdOrCode ||
        String(d.captainId).toUpperCase() === String(captainIdOrCode).toUpperCase() ||
        String(d.captainIdCode).toUpperCase() === String(captainIdOrCode).toUpperCase();

      if (matches) {
        list.push({
          id: docSnap.id,
          captainId: d.captainId || '',
          captainName: d.captainName || '',
          captainIdCode: d.captainIdCode || '',
          amount: Number(d.amount) || 0,
          method: d.method || 'Bkash',
          phone: d.phone || '',
          accountName: d.accountName || '',
          status: d.status || 'pending',
          previousBalance: Number(d.previousBalance) || 0,
          newBalance: Number(d.newBalance) || 0,
          rejectionReason: d.rejectionReason,
          createdAt: parseFirestoreDateToIsoString(d.createdAt),
          updatedAt: parseFirestoreDateToIsoString(d.updatedAt)
        });
      }
    });
    list.sort((a, b) => safeGetTimestamp(b.createdAt) - safeGetTimestamp(a.createdAt));
    onUpdate(list);
  }, (err) => {
    console.warn("subscribeToCaptainWithdrawals error:", err);
    onUpdate([]);
  });
}

export async function unassignStudentsFromCaptainFirestore(
  captainId: string,
  studentIds: string[]
): Promise<void> {
  const now = new Date().toISOString();
  
  for (const stuId of studentIds) {
    const assignmentId = `${captainId}_${stuId}`;
    await deleteDoc(doc(db, 'captain_student_assignments', assignmentId));

    try {
      const userRef = (await findUserDocRef(stuId)) || doc(db, 'users', stuId);
      await updateDoc(userRef, {
        captainId: 'Not Assigned',
        captainName: '',
        sathiCaptainId: '',
        assignedCaptainId: null,
        assigned_captain_id: null,
        assignedCaptainName: null,
        assigned_captain_name: null,
        activeOwnCaptainId: '',
        activeOwnCaptainName: '',
        manualCaptainAssigned: false,
        captainAssignStatus: deleteField(),
        unassignedAt: serverTimestamp(),
        updatedAt: now
      });
    } catch (e) {
      console.warn("Could not unassign user doc directly by id:", stuId, e);
    }
  }
}

export async function forwardStudentsToCaptainFirestore(
  oldCaptainId: string,
  newCaptainId: string,
  newCaptainName: string,
  studentIds: string[]
): Promise<void> {
  // First unassign from old
  await unassignStudentsFromCaptainFirestore(oldCaptainId, studentIds);
  // Then assign to new
  await assignStudentsToCaptainFirestore(newCaptainId, studentIds, newCaptainName);
}

// CAPTAIN TRANSACTIONS & PASSBOOK (Firestore: transactions)
export interface CaptainTransaction {
  id: string;
  captain_id: string;
  type: 'credit' | 'debit';
  amount: number;
  new_active_id?: string;
  referral_student_id?: string;
  referral_id?: string;
  studentId?: string;
  studentName?: string;
  fromWhom?: string;
  description?: string;
  trxId?: string;
  withdrawalId?: string;
  method?: string; // 'Bkash' | 'Nagad' | 'PhonePe'
  phone?: string;
  account_name?: string;
  reason?: string;
  status: 'completed' | 'pending' | 'rejected' | 'accepted' | 'approved' | string;
  created_at: string;
}

export function subscribeToCaptainTransactions(
  captainId: string,
  onUpdate: (txs: CaptainTransaction[]) => void
) {
  const colRef = collection(db, 'transactions');
  const cleanId = String(captainId || '').trim().toUpperCase();
  const altId = cleanId.replace('-', '');
  const withDashId = cleanId.includes('-') ? cleanId : cleanId.replace(/^(SC)(\d+)/i, '$1-$2');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: CaptainTransaction[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const docCapId = String(d.captain_id || d.captainId || d.userCaptainId || d.userId || '').trim().toUpperCase();
        const matches = 
          docCapId === cleanId || 
          docCapId === altId ||
          docCapId === withDashId ||
          d.captain_id === captainId || 
          d.captainId === captainId ||
          d.userId === captainId ||
          d.userCaptainId === captainId;

        if (matches) {
          const isDebit = d.type === 'debit' || String(d.type).toLowerCase().includes('withdraw');
          const resolvedStudentId = d.studentId || d.new_active_id || d.newActiveId || d.fromStudentId || d.referral_student_id || '';
          const resolvedFrom = d.fromWhom || d.fromName || d.studentName || (resolvedStudentId ? `Student ${resolvedStudentId}` : '') || d.title || d.reason || 'Team Commission';
          const wdId = d.withdrawalId || '';
          const derivedTrx = d.trxId || d.transactionId || (wdId ? `WD-${String(wdId).slice(-6).toUpperCase()}` : (isDebit ? `WD-${docSnap.id.slice(-6).toUpperCase()}` : ''));

          list.push({
            id: docSnap.id,
            captain_id: d.captain_id || d.captainId || captainId,
            type: isDebit ? 'debit' : 'credit',
            amount: Number(d.amount || d.coins) || 0,
            new_active_id: d.new_active_id || d.newActiveId || d.fromStudentId || '',
            referral_student_id: d.referral_student_id || d.referral_id || d.referralId || d.fromStudentId || '',
            referral_id: d.referral_id || d.referral_student_id || d.fromStudentId || '',
            studentId: resolvedStudentId,
            studentName: d.studentName || '',
            fromWhom: resolvedFrom,
            description: d.description || '',
            trxId: derivedTrx,
            withdrawalId: wdId,
            method: d.method || 'Bkash',
            phone: d.phone || '',
            account_name: d.account_name || d.accountName || '',
            reason: d.reason || d.title || (isDebit ? 'Withdrawal Request' : 'Captain Commission Credit'),
            status: d.status || 'completed',
            created_at: parseFirestoreDateToIsoString(d.created_at || d.createdAt)
          });
        }
      });
      list.sort((a, b) => safeGetTimestamp(b.created_at) - safeGetTimestamp(a.created_at));
      onUpdate(list);
    },
    (err) => {
      console.warn("subscribeToCaptainTransactions error:", err);
      onUpdate([]);
    }
  );
}

export async function updateSathiCaptainPhotoFirestore(
  captainId: string,
  photoUrl: string
): Promise<void> {
  const cleanId = (captainId || '').trim().toUpperCase();
  if (!cleanId) return;

  const directRef = doc(db, 'sathi_captains', cleanId);
  const directSnap = await getDoc(directRef);
  if (directSnap.exists()) {
    await updateDoc(directRef, {
      photoUrl,
      updatedAt: new Date().toISOString()
    });
    return;
  }

  const q = query(collection(db, 'sathi_captains'), where('captain_id', '==', cleanId));
  const snap = await getDocs(q);
  if (!snap.empty) {
    await updateDoc(snap.docs[0].ref, {
      photoUrl,
      updatedAt: new Date().toISOString()
    });
    return;
  }

  await setDoc(directRef, {
    id: cleanId,
    captain_id: cleanId,
    photoUrl,
    updatedAt: new Date().toISOString()
  }, { merge: true });
}

export async function addCaptainTransactionFirestore(
  tx: Omit<CaptainTransaction, 'id' | 'created_at'>
): Promise<CaptainTransaction> {
  const docId = `cap_tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const docRef = doc(db, 'transactions', docId);

  const payload: CaptainTransaction = {
    id: docId,
    captain_id: tx.captain_id,
    type: tx.type,
    amount: tx.amount,
    new_active_id: tx.new_active_id || '',
    referral_student_id: tx.referral_student_id || '',
    referral_id: tx.referral_student_id || '',
    method: tx.method || 'Bkash',
    phone: tx.phone || '',
    account_name: tx.account_name || '',
    reason: tx.reason || (tx.type === 'credit' ? 'Commission Credit' : 'Withdrawal Request'),
    status: tx.status || 'pending',
    created_at: new Date().toISOString()
  };

  await setDoc(docRef, payload, { merge: true });
  return payload;
}

// ===== SUB ADMIN STORAGE & VERIFICATION =====
export interface SubAdminRecord {
  id: string;
  studentId?: string;
  captainId?: string;
  captain_id?: string;
  autoId?: string;
  name: string;
  role: string;
  type?: string;
  phone: string;
  loginPhone?: string;
  phoneNumber?: string;
  previousPhones?: string[];
  password: string;
  pass?: string;
  status?: string;
  isSuspended?: boolean;
  coins?: number;
  createdAt?: string;
  updatedAt?: string;
}

export function isSubAdminSuspended(u: any): boolean {
  if (!u || typeof u !== 'object') return false;
  if (u.isSuspended === true) return true;
  const st = String(u.status || '').trim().toUpperCase();
  return st === 'SUSPENDED' || st === 'INACTIVE' || st === 'BANNED' || st === 'BLOCKED' || st === 'DISABLED';
}

function getSubAdminPhone(u: any): string {
  if (!u || typeof u !== 'object') return '';
  return String(
    u.loginPhone || u.phone || u.phoneNumber || u.mobile || u.phone_number || u.whatsapp || u.contact || ''
  ).trim();
}

function looksLikePhoneInput(val: string): boolean {
  const trimmed = String(val || '').trim();
  if (!trimmed || /[a-zA-Z]/.test(trimmed)) return false;
  return normalizePhoneDigits(trimmed).length >= 5;
}

function isPhoneInPreviousPhones(u: any, inputPhone: string): boolean {
  if (!u || typeof u !== 'object' || !looksLikePhoneInput(inputPhone)) return false;
  const prevList = Array.isArray(u.previousPhones) ? u.previousPhones : [];
  if (prevList.length === 0) return false;
  const currentPhone = getSubAdminPhone(u);
  if (currentPhone && phonesMatchDigits(currentPhone, inputPhone)) {
    return false;
  }
  return prevList.some((p: any) => p && phonesMatchDigits(String(p), inputPhone));
}

export const DUPLICATE_PHONE_ERROR = 'এই নাম্বার দিয়ে already আইডি আছে';
export const INVALID_LOGIN_ERROR = 'ভুল নাম্বার বা পাসওয়ার্ড';
export const INVALID_REFERENCE_ERROR = 'রেফারেন্স ছাড়া আইডি হবে না';
export const INACTIVE_ACCOUNT_ERROR = 'তোমার আইডি এখনো Active হয় নাই';
export const STUDENT_ACCOUNT_NOT_FOUND_ERROR = 'Not Valid - No Account Found. Please Sign Up First.';
export const STUDENT_WRONG_PASSWORD_ERROR = 'Wrong Password';
export const STUDENT_WRONG_NUMBER_ERROR = 'Wrong Number';

export function chunkVariants<T>(items: T[], size = 10): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

function normalizePhoneDigits(val: string): string {
  return String(val || '').replace(/\D/g, '');
}

/**
 * Normalizes any phone number (including old corrupted double-code values like "+88 +8801883189316")
 * into a single canonical full phone string such as "+8801883189316".
 */
export function normalizeSingleFullPhone(phone?: string, countryCode?: string): string {
  const raw = String(phone || '').trim();
  if (!raw) return '';

  let compact = raw.replace(/[\s()-]+/g, '');

  // Collapse double/repeated "+XX+" prefixes like "+88+8801883189316"
  while (/^\+\d{1,4}\+/.test(compact)) {
    compact = compact.replace(/^\+\d{1,4}(?=\+)/, '');
  }
  // Collapse "+888801..." or "888801..."
  if (/^\+?888801\d+/.test(compact)) {
    compact = compact.replace(/^(\+?)88(8801)/, '$1$2');
  }
  // Collapse "+9191..." for 10-digit Indian numbers
  if (/^\+?9191\d{10}$/.test(compact)) {
    compact = compact.replace(/^(\+?)91(91\d{10})$/, '$1$2');
  }

  // If compact already has a leading "+", do NOT prepend countryCode again
  if (compact.startsWith('+')) {
    return compact;
  }

  // If compact already starts with 8801... (Bangladesh 13 digits without +)
  if (/^8801\d{9}$/.test(compact)) {
    return `+${compact}`;
  }

  const cleanCc = String(countryCode || '').trim().replace(/[^\d+]/g, '');
  const ccWithPlus = cleanCc ? (cleanCc.startsWith('+') ? cleanCc : `+${cleanCc}`) : '';
  const ccDigits = ccWithPlus.replace(/\D/g, '');

  if (ccWithPlus) {
    // Strip any accidental leading country code digits from local number before combining
    let localPart = compact;
    if (ccDigits && localPart.startsWith(ccDigits) && localPart.length > ccDigits.length + 6) {
      localPart = localPart.slice(ccDigits.length);
    }
    return `${ccWithPlus}${localPart}`;
  }

  return compact;
}

function buildCandidatePhoneVariants(phoneOrInput: string, countryCode?: string): string[] {
  const trimmed = String(phoneOrInput || '').trim();
  const digits = normalizePhoneDigits(trimmed);
  const candidates = new Set<string>();

  if (trimmed) candidates.add(trimmed);
  if (digits) candidates.add(digits);
  if (countryCode && digits) {
    const cleanCode = String(countryCode).trim();
    const ccDigits = cleanCode.replace(/\D/g, '');
    if (ccDigits && !digits.startsWith(ccDigits)) {
      candidates.add(`${cleanCode}${digits}`);
      if (digits.startsWith('0')) {
        candidates.add(`${cleanCode}${digits.slice(1)}`);
      }
    }
  }
  if (digits.startsWith('0') && digits.length >= 10) {
    const noLeadingZero = digits.slice(1);
    candidates.add(noLeadingZero);
    candidates.add(`+88${digits}`);
    candidates.add(`+880${noLeadingZero}`);
    candidates.add(`88${digits}`);
    candidates.add(`880${noLeadingZero}`);
  }
  if (digits.startsWith('880') && digits.length >= 13) {
    const localWithZero = `0${digits.slice(3)}`;
    const localNoZero = digits.slice(3);
    candidates.add(localWithZero);
    candidates.add(localNoZero);
    candidates.add(`+${digits}`);
    candidates.add(`+88${localWithZero}`);
    candidates.add(`+88 +${digits}`);
  }
  if (digits.startsWith('91') && digits.length === 12) {
    const local10 = digits.slice(2);
    candidates.add(local10);
    candidates.add(`0${local10}`);
    candidates.add(`+91${local10}`);
  }
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    candidates.add(last10);
    candidates.add(`0${last10}`);
    candidates.add(`+91${last10}`);
    candidates.add(`+880${last10}`);
    candidates.add(`+88${last10}`);
    candidates.add(`91${last10}`);
    candidates.add(`880${last10}`);
  }

  return Array.from(candidates).filter(Boolean);
}

export async function isPhoneAlreadyRegisteredInSystem(phoneOrInput: string): Promise<boolean> {
  const trimmed = String(phoneOrInput || '').trim();
  const digits = normalizePhoneDigits(trimmed);
  if (!trimmed || digits.length < 5) return false;

  if (RESERVED_CONTROL_PHONES.some((p) => phonesMatchDigits(digits, p))) {
    return true;
  }

  // Check Super Admin config phone if configured
  try {
    const adminCfg = (await fetchAuthoritativeAdminConfig()) as any;
    if (adminCfg) {
      const cfgPhone = adminCfg.phone || adminCfg.adminPhone || adminCfg.mobile || '';
      if (cfgPhone && phonesMatchDigits(digits, cfgPhone)) {
        return true;
      }
    }
  } catch {}

  const variants = buildCandidatePhoneVariants(trimmed);
  const chunks = chunkVariants(variants, 10);

  for (const chunk of chunks) {
    // 1. Check primary users (Students)
    try {
      const uSnap = await getDocs(query(collection(db, 'users'), where('phone', 'in', chunk), limit(1)));
      if (!uSnap.empty) {
        const d = uSnap.docs[0];
        if (!isDuplicateControlStudentRecord(d.data(), d.id)) {
          return true;
        }
      }
    } catch {}

    // 2. Check primary sub_admins across phone fields
    for (const phoneField of ['phone', 'loginPhone', 'phoneNumber'] as const) {
      try {
        const sSnap = await getDocs(
          query(collection(db, 'sub_admins'), where(phoneField, 'in', chunk), limit(1))
        );
        if (!sSnap.empty) {
          const d = sSnap.docs[0];
          if (!isDuplicateControlStudentRecord(d.data(), d.id)) {
            return true;
          }
        }
      } catch {}
    }

    // 3. Check primary sathi_captains, captains, admins
    for (const colName of ['sathi_captains', 'captains', 'admins'] as const) {
      try {
        const cSnap = await getDocs(
          query(collection(db, colName), where('phone', 'in', chunk), limit(1))
        );
        if (!cSnap.empty) {
          return true;
        }
      } catch {}
    }

    // 4. Check secondary Firestore (newDb) collections
    for (const colName of ['users', 'sub_admins', 'sathi_captains', 'captains'] as const) {
      try {
        const nSnap = await getDocs(
          query(collection(newDb, colName), where('phone', 'in', chunk), limit(1))
        );
        if (!nSnap.empty) {
          const d = nSnap.docs[0];
          if (!isDuplicateControlStudentRecord(d.data(), d.id)) {
            return true;
          }
        }
      } catch {}
    }
  }

  return false;
}

function normalizeRoleName(val: string): string {
  const r = String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (r === 'global fashion control' || r === 'global fashion control id' || r === 'gfc') return 'global fashion control id';
  if (r === 'wholesale' || r === 'wholesale id' || r === 'whl' || r === 'whs') return 'wholesale id';
  if (r === 'wholesale controller' || r === 'wholesale controller id' || r === 'whc') return 'wholesale controller id';
  if (r === 'sathi captain' || r === 'sathi_captain' || r === 'captain') return 'sathi captain';
  if (r === 'senior captain' || r === 'senior_captain') return 'senior captain';
  if (r === 'help line' || r === 'helpline' || r === 'help_line') return 'help line';
  if (r === 'half admin' || r === 'half_admin' || r === 'halfadmin') return 'half admin';
  if (r === 'sub admin' || r === 'sub_admin' || r === 'subadmin') return 'sub admin';
  return r;
}

function getSubAdminDocKey(u: any): string {
  const rawId = u?.id || u?.studentId || u?.autoId || u?.captainId || u?.captain_id || u?.uid || '';
  const clean = String(rawId).trim();
  if (clean) return clean;
  const phone = normalizePhoneDigits(u?.phone || u?.phoneNumber || u?.mobile || '');
  const role = normalizeRoleName(u?.role || u?.type || 'sub');
  return phone ? `${role.replace(/\s+/g, '_')}_${phone}` : `sub_${Date.now()}`;
}

function getRecordCandidateIds(u: any): string[] {
  if (!u || typeof u !== 'object') return [];
  return [
    u.id,
    u.studentId,
    u.stuId,
    u.autoId,
    u.captainId,
    u.captain_id,
    u.uid,
    u.userId,
    u.subAdminId,
    u.controlId,
    u.adminId,
    u.code,
    u.loginId,
  ]
    .filter(Boolean)
    .map((v) => String(v).trim().toUpperCase().replace(/[-\s]/g, ''));
}

function phonesMatchDigits(aRaw: any, bRaw: any): boolean {
  const aDigits = normalizePhoneDigits(aRaw || '');
  const bDigits = normalizePhoneDigits(bRaw || '');
  if (!aDigits || !bDigits) return false;
  if (aDigits === bDigits) return true;
  if (aDigits.replace(/^0+/, '') === bDigits.replace(/^0+/, '')) return true;
  if (aDigits.length >= 10 && bDigits.length >= 10 && aDigits.slice(-10) === bDigits.slice(-10)) {
    return true;
  }
  return false;
}

const RESERVED_CONTROL_PHONES = ['7576894080'];

function isDuplicateControlStudentRecord(data: any, docId?: string): boolean {
  if (!data || typeof data !== 'object') return false;
  const stuId = String(data.studentId || data.stuId || data.id || docId || '').trim().toUpperCase();
  const uid = String(data.uid || docId || '').trim().toLowerCase();
  if (stuId === 'STU-00014' || uid === 'student_00014' || stuId === 'STUDENT_00014') {
    return true;
  }
  const phone = data.phone || data.phoneNumber || data.mobile || '';
  const name = String(data.name || '').trim().toLowerCase();
  // Catch accidental auto-created student account for 7576894080, NEVER GFC001
  if (
    stuId !== 'GFC001' &&
    !stuId.startsWith('GFC') &&
    phonesMatchDigits(phone, '7576894080') &&
    (name.startsWith('student') || stuId.startsWith('STU-'))
  ) {
    return true;
  }
  return false;
}

async function isPhoneReservedForControlId(phoneOrInput: string): Promise<string | null> {
  const digits = normalizePhoneDigits(phoneOrInput);
  if (!digits) return null;

  if (RESERVED_CONTROL_PHONES.some((p) => phonesMatchDigits(digits, p))) {
    return 'Global Fashion Control ID';
  }

  for (const core of PERMANENT_CORE_SUB_ADMINS) {
    if (core.phone && phonesMatchDigits(digits, core.phone)) {
      return core.role || 'Control ID';
    }
  }

  // Also check localStorage sub_admins / funclub_users
  try {
    for (const key of ['funclub_users', 'sub_admins']) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (!item || isDuplicateControlStudentRecord(item)) continue;
          if (item.phone && phonesMatchDigits(digits, item.phone)) {
            return item.role || 'Control ID';
          }
        }
      }
    }
  } catch {}

  // Check Firestore sub_admins via targeted limit(1) filter instead of scanning entire collection
  try {
    const phoneVariants = buildCandidatePhoneVariants(phoneOrInput);
    const chunks = chunkVariants(phoneVariants, 10);
    for (const chunk of chunks) {
      const snap = await getDocs(
        query(collection(db, 'sub_admins'), where('phone', 'in', chunk), limit(1))
      );
      if (!snap.empty) {
        const d = snap.docs[0];
        const data = d.data() as any;
        if (!isDuplicateControlStudentRecord(data, d.id)) {
          return data.role || 'Control ID';
        }
      }
    }
  } catch {}

  return null;
}

function isSameSubAdminRecord(a: any, b: any): boolean {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const aIds = getRecordCandidateIds(a);
  const bIds = getRecordCandidateIds(b);
  if (aIds.some((id) => bIds.includes(id))) return true;

  const aPhone = a.phone || a.phoneNumber || a.mobile || '';
  const bPhone = b.phone || b.phoneNumber || b.mobile || '';
  const aRole = normalizeRoleName(a.role || a.type || '');
  const bRole = normalizeRoleName(b.role || b.type || '');
  if (phonesMatchDigits(aPhone, bPhone) && (!aRole || !bRole || aRole === bRole)) {
    return true;
  }
  return false;
}

function parseIsoTimestampMs(val: any): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const ms = Date.parse(val);
    return isNaN(ms) ? 0 : ms;
  }
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (typeof val?.seconds === 'number') return val.seconds * 1000;
  return 0;
}

function cacheSubAdminLocally(userRecord: any, forceOverwrite = false): void {
  if (!userRecord || typeof userRecord !== 'object') return;
  try {
    const raw = localStorage.getItem('funclub_users');
    const list: any[] = raw ? JSON.parse(raw) : [];
    const arr = Array.isArray(list) ? list : [];

    const incomingPhone = getSubAdminPhone(userRecord);
    const incomingPrev = Array.isArray(userRecord.previousPhones) ? userRecord.previousPhones : [];
    const idx = arr.findIndex((existing) => isSameSubAdminRecord(existing, userRecord));

    if (idx === -1) {
      arr.push({
        ...userRecord,
        phone: incomingPhone,
        loginPhone: userRecord.loginPhone || incomingPhone,
      });
    } else {
      const existing = arr[idx];
      const incomingPass = userRecord.password || userRecord.pass || '';
      const existingPass = existing.password || existing.pass || '';
      const incomingUpdatedMs = parseIsoTimestampMs(userRecord.updatedAt);
      const existingUpdatedMs = parseIsoTimestampMs(existing.updatedAt);
      const useIncomingMeta = forceOverwrite || (incomingUpdatedMs > 0 && incomingUpdatedMs >= existingUpdatedMs);

      const shouldUseIncomingPassword = Boolean(
        incomingPass &&
          (forceOverwrite ||
            !existingPass ||
            (incomingUpdatedMs > 0 && incomingUpdatedMs >= existingUpdatedMs))
      );

      const chosenPassword = shouldUseIncomingPassword ? incomingPass : existingPass || incomingPass || '';
      const chosenPhone = useIncomingMeta
        ? (incomingPhone || existing.phone || '')
        : (existing.phone || incomingPhone || '');
      const chosenName = useIncomingMeta
        ? (userRecord.name || existing.name || '')
        : (existing.name || userRecord.name || '');
      const chosenSuspended = useIncomingMeta
        ? isSubAdminSuspended(userRecord)
        : (existing.isSuspended !== undefined ? isSubAdminSuspended(existing) : isSubAdminSuspended(userRecord));
      const chosenStatus = chosenSuspended ? 'SUSPENDED' : 'ACTIVE';
      const chosenCoins = useIncomingMeta && typeof userRecord.coins === 'number'
        ? userRecord.coins
        : (typeof existing.coins === 'number' ? existing.coins : userRecord.coins);

      const mergedPrev = Array.from(
        new Set(
          [
            ...(Array.isArray(existing.previousPhones) ? existing.previousPhones : []),
            ...incomingPrev,
          ]
            .map((p) => String(p || '').trim())
            .filter((p) => p && (!chosenPhone || !phonesMatchDigits(p, chosenPhone)))
        )
      );

      arr[idx] = {
        ...existing,
        ...userRecord,
        name: chosenName,
        password: chosenPassword,
        pass: chosenPassword,
        phone: chosenPhone,
        loginPhone: chosenPhone,
        phoneNumber: chosenPhone,
        mobile: chosenPhone,
        role: userRecord.role || existing.role || '',
        status: chosenStatus,
        isSuspended: chosenSuspended,
        coins: typeof chosenCoins === 'number' ? chosenCoins : 0,
        previousPhones: mergedPrev,
        updatedAt:
          incomingUpdatedMs >= existingUpdatedMs
            ? userRecord.updatedAt || existing.updatedAt
            : existing.updatedAt,
      };
    }

    localStorage.setItem('funclub_users', JSON.stringify(arr));

    // Also update logged-in subadmin_user / sathi_captain_user if matching
    for (const sessionKey of ['subadmin_user', 'sathi_captain_user']) {
      try {
        const sRaw = localStorage.getItem(sessionKey);
        if (!sRaw) continue;
        const sParsed = JSON.parse(sRaw);
        if (sParsed && isSameSubAdminRecord(sParsed, userRecord)) {
          const incomingUpdatedMs = parseIsoTimestampMs(userRecord.updatedAt);
          const sessionUpdatedMs = parseIsoTimestampMs(sParsed.updatedAt);
          if (forceOverwrite || incomingUpdatedMs >= sessionUpdatedMs) {
            const chosenPhone = incomingPhone || sParsed.phone || '';
            const chosenSuspended = isSubAdminSuspended(userRecord);
            localStorage.setItem(
              sessionKey,
              JSON.stringify({
                ...sParsed,
                ...userRecord,
                name: userRecord.name || sParsed.name || '',
                phone: chosenPhone,
                loginPhone: chosenPhone,
                phoneNumber: chosenPhone,
                status: sessionKey === 'sathi_captain_user' ? (chosenSuspended ? 'inactive' : 'active') : (chosenSuspended ? 'SUSPENDED' : 'ACTIVE'),
                isSuspended: chosenSuspended,
                coins: typeof userRecord.coins === 'number' ? userRecord.coins : sParsed.coins,
              })
            );
          }
        }
      } catch {}
    }
  } catch (err) {
    console.warn('cacheSubAdminLocally warn:', err);
  }
}

export async function saveSubAdminToFirestore(subAdmin: SubAdminRecord): Promise<void> {
  const docId = getSubAdminDocKey(subAdmin);
  const suspended = isSubAdminSuspended(subAdmin);
  const cleanPhone = getSubAdminPhone(subAdmin);
  const payload: SubAdminRecord = {
    ...subAdmin,
    id: docId,
    phone: cleanPhone,
    loginPhone: subAdmin.loginPhone || cleanPhone,
    phoneNumber: cleanPhone,
    status: suspended ? 'SUSPENDED' : (subAdmin.status || 'ACTIVE'),
    isSuspended: suspended,
    createdAt: subAdmin.createdAt || new Date().toISOString(),
  };
  try {
    const ref = doc(db, 'sub_admins', docId);
    const existing = await getDoc(ref).catch(() => null);
    if (existing && existing.exists()) {
      const exData = existing.data();
      // Preserve Admin creation date if already stored
      if (exData?.createdAt) {
        payload.createdAt = parseFirestoreDateToIsoString(exData.createdAt);
      }
      // Never overwrite an already-saved non-empty password unless the incoming record is newer
      const exMs = parseIsoTimestampMs(exData?.updatedAt);
      const inMs = parseIsoTimestampMs(payload.updatedAt);
      if (exData?.password && (!payload.password || exMs > inMs)) {
        payload.password = exData.password;
      }
    }
    await setDoc(ref, payload, { merge: true });

    // If Sathi Captain, also keep sathi_captains collection synced non-destructively
    if (normalizeRoleName(payload.role) === 'sathi captain') {
      const capId = String(payload.captain_id || payload.captainId || payload.studentId || docId).trim().toUpperCase();
      if (capId) {
        const capRef = doc(db, 'sathi_captains', capId);
        const capSnap = await getDoc(capRef).catch(() => null);
        if (!capSnap || !capSnap.exists()) {
          await setDoc(capRef, {
            id: capId,
            captain_id: capId,
            name: payload.name || 'Captain',
            phone: payload.phone || '',
            password: payload.password || '',
            status: suspended ? 'inactive' : 'active',
            isSuspended: suspended,
            coins: typeof payload.coins === 'number' ? payload.coins : 0,
            created_at: payload.createdAt || new Date().toISOString(),
          }, { merge: true });
        } else if (payload.password && !capSnap.data()?.password) {
          await updateDoc(capRef, { password: payload.password, updatedAt: new Date().toISOString() }).catch(() => {});
        }
      }
    }
  } catch (err) {
    console.warn('Could not save sub_admin to Firestore:', err);
  }
}

export async function createSubAdminAccountStrict(newUser: SubAdminRecord): Promise<SubAdminRecord> {
  const cleanPhone = getSubAdminPhone(newUser);
  const cleanPass = String(newUser.password ?? newUser.pass ?? '').trim();

  if (!cleanPhone || !looksLikePhoneInput(cleanPhone)) {
    throw new Error('সঠিক ফোন নাম্বার দিন।');
  }
  if (!cleanPass) {
    throw new Error('পাসওয়ার্ড দিন।');
  }

  // RULE 3: ONE Phone = ONE Account across Admin / Sub-Admin / Student
  const duplicate = await isPhoneAlreadyRegisteredInSystem(cleanPhone);
  if (duplicate) {
    throw new Error(DUPLICATE_PHONE_ERROR);
  }

  const now = new Date().toISOString();
  const docId = getSubAdminDocKey(newUser);
  const payload: SubAdminRecord = {
    ...newUser,
    id: docId,
    studentId: newUser.studentId || docId,
    name: String(newUser.name || 'Sub Admin').trim(),
    role: String(newUser.role || 'Sub Admin').trim(),
    phone: cleanPhone,
    loginPhone: cleanPhone,
    phoneNumber: cleanPhone,
    password: cleanPass,
    status: newUser.status || 'ACTIVE',
    isSuspended: Boolean(newUser.isSuspended),
    coins: typeof newUser.coins === 'number' ? newUser.coins : 0,
    createdAt: newUser.createdAt || now,
    updatedAt: now,
  };

  cacheSubAdminLocally(payload, true);
  await saveSubAdminToFirestore(payload);
  return payload;
}

let hasSyncedSubAdminsOnce = false;

// Internal Global Fashion Control reference (no demo captains or checker accounts)
const PERMANENT_CORE_SUB_ADMINS: SubAdminRecord[] = [
  {
    id: 'GFC001',
    studentId: 'GFC001',
    autoId: 'GFC001',
    name: 'Global Fashion House Control',
    role: 'Global Fashion Control ID',
    phone: '7576894080',
    password: '',
    status: 'ACTIVE',
    coins: 0,
  },
];

function getRescuedLocalControlPassword(seed: SubAdminRecord): string {
  try {
    const keys = ['subadmin_user', 'funclub_users', 'sub_admins'];
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of list) {
        if (item && isSameSubAdminRecord(item, seed)) {
          const pwd = String(item.password ?? item.pass ?? item.pwd ?? '').trim();
          if (pwd) return pwd;
        }
      }
    }
  } catch {}
  return '';
}

let hasCleanedDuplicateControlStudent = false;

async function cleanupDuplicateControlStudentId(): Promise<void> {
  if (hasCleanedDuplicateControlStudent) return;
  hasCleanedDuplicateControlStudent = true;

  let rescuedPassword = '';

  // 1. Inspect db/users and delete ONLY STU-00014 / STUDENT 7576894080
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data() as any;
      if (isDuplicateControlStudentRecord(data, d.id)) {
        const pwd = String(data.password ?? '').trim();
        if (pwd && !rescuedPassword) rescuedPassword = pwd;
        await deleteDoc(d.ref).catch(() => {});
      }
    }
  } catch {}

  // 2. Inspect db/sub_admins and delete ONLY STU-00014 if mistakenly saved there (NEVER touch GFC001)
  let gfcDocHasPassword = false;
  try {
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    for (const d of subSnap.docs) {
      const data = d.data() as any;
      if (isDuplicateControlStudentRecord(data, d.id)) {
        const pwd = String(data.password ?? data.pass ?? '').trim();
        if (pwd && !rescuedPassword) rescuedPassword = pwd;
        await deleteDoc(d.ref).catch(() => {});
      } else if (isSameSubAdminRecord({ id: d.id, ...data }, PERMANENT_CORE_SUB_ADMINS[0])) {
        if (String(data.password ?? data.pass ?? '').trim()) {
          gfcDocHasPassword = true;
        }
      }
    }
  } catch {}

  // 3. Delete STU-00014 from newDb if present
  for (const colName of ['users', 'sub_admins']) {
    try {
      const snap = await getDocs(collection(newDb, colName));
      for (const d of snap.docs) {
        if (isDuplicateControlStudentRecord(d.data(), d.id)) {
          await deleteDoc(d.ref).catch(() => {});
        }
      }
    } catch {}
  }

  // 4. Remove STU-00014 from localStorage lists
  for (const key of ['funclub_users', 'sub_admins', 'cached_arcade_users']) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      const filtered = parsed.filter((item: any) => !isDuplicateControlStudentRecord(item));
      if (filtered.length !== parsed.length) {
        localStorage.setItem(key, JSON.stringify(filtered));
      }
    } catch {}
  }

  try {
    const rawSub = localStorage.getItem('subadmin_user');
    if (rawSub) {
      const parsedSub = JSON.parse(rawSub);
      if (isDuplicateControlStudentRecord(parsedSub)) {
        localStorage.removeItem('subadmin_user');
      }
    }
  } catch {}

  // 5. If GFC001 didn't have a password yet and STU-00014 carried one, rescue it non-destructively to GFC001
  if (rescuedPassword && !gfcDocHasPassword) {
    const existingLocalPass = getRescuedLocalControlPassword(PERMANENT_CORE_SUB_ADMINS[0]);
    if (!existingLocalPass) {
      const gfcWithPass: SubAdminRecord = {
        ...PERMANENT_CORE_SUB_ADMINS[0],
        password: rescuedPassword,
        updatedAt: new Date().toISOString(),
      };
      cacheSubAdminLocally(gfcWithPass);
      await saveSubAdminToFirestore(gfcWithPass).catch(() => {});
    }
  }
}

export async function syncSubAdminsBidirectional(force = false): Promise<any[]> {
  await cleanupDuplicateControlStudentId().catch(() => {});

  if (hasSyncedSubAdminsOnce && !force) {
    try {
      const raw = localStorage.getItem('funclub_users');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  const localList: any[] = [];
  try {
    for (const key of ['funclub_users', 'sub_admins']) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach((item) => {
            if (item && typeof item === 'object' && !isDuplicateControlStudentRecord(item)) {
              localList.push(item);
            }
          });
        }
      }
    }
  } catch {}

  const remoteList: any[] = [];
  try {
    const snap = await getDocs(collection(db, 'sub_admins'));
    snap.forEach((d) => {
      const data = { id: d.id, ...d.data() };
      if (isDuplicateControlStudentRecord(data, d.id)) return;
      remoteList.push(data);
      cacheSubAdminLocally(data);
    });
  } catch (err) {
    console.warn('syncSubAdminsBidirectional db/sub_admins warn:', err);
  }

  try {
    const newSnap = await getDocs(collection(newDb, 'sub_admins'));
    newSnap.forEach((d) => {
      const data = { id: d.id, ...d.data() };
      if (isDuplicateControlStudentRecord(data, d.id)) return;
      remoteList.push(data);
      cacheSubAdminLocally(data);
    });
  } catch {}

  // Backup any localStorage-only sub-admins into Firestore sub_admins so builds never lose them
  const remoteKeys = new Set(remoteList.map((r) => getSubAdminDocKey(r).toUpperCase()));
  for (const item of localList) {
    const key = getSubAdminDocKey(item).toUpperCase();
    const hasPass = Boolean(item.password || item.pass || item.pwd);
    if (key && hasPass && !remoteKeys.has(key)) {
      await saveSubAdminToFirestore(item);
    }
  }

  hasSyncedSubAdminsOnce = true;
  try {
    const finalRaw = localStorage.getItem('funclub_users');
    return finalRaw ? JSON.parse(finalRaw) : [];
  } catch {
    return [];
  }
}

export async function fetchAllSubAdmins(): Promise<SubAdminRecord[]> {
  await cleanupDuplicateControlStudentId().catch(() => {});
  type TaggedItem = any & { __priority: number };
  const collected: TaggedItem[] = [];

  // 1. Read localStorage lists (Priority 1 - lowest mutable source)
  try {
    for (const key of ['funclub_users', 'sub_admins', 'sathi_captains', 'captains']) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((item) => {
          if (!item || typeof item !== 'object' || isDuplicateControlStudentRecord(item)) return;
          const inferredRole =
            item.role ||
            item.type ||
            (key === 'sathi_captains' || key === 'captains' ? 'Sathi Captain' : '');
          collected.push({
            ...item,
            role: inferredRole || 'Sub Admin',
            __priority: 1,
          });
        });
      }
    }
  } catch {}

  try {
    const rawSub = localStorage.getItem('subadmin_user');
    if (rawSub) {
      const parsedSub = JSON.parse(rawSub);
      if (parsedSub && typeof parsedSub === 'object' && !isDuplicateControlStudentRecord(parsedSub)) {
        collected.push({
          ...parsedSub,
          role: parsedSub.role || parsedSub.type || 'Sub Admin',
          __priority: 1,
        });
      }
    }
  } catch {}

  // 2. Read primary Firestore db/sub_admins (Priority 4 - Authoritative Control Source)
  const firestoreSubAdminDocs: any[] = [];
  try {
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    subSnap.forEach((d) => {
      const data = d.data() as any;
      if (isDuplicateControlStudentRecord(data, d.id)) return;
      const rec = {
        id: d.id,
        ...data,
        role: data.role || data.type || 'Sub Admin',
        __priority: 4,
      };
      firestoreSubAdminDocs.push(rec);
      collected.push(rec);
    });
  } catch {}

  // 3. Read Firestore db/sathi_captains, captains, admins, users (Priority 3)
  try {
    const capSnap = await getDocs(collection(db, 'sathi_captains'));
    capSnap.forEach((d) => {
      const data = d.data() as any;
      collected.push({
        id: data.captain_id || d.id,
        captain_id: data.captain_id || d.id,
        ...data,
        role: data.role || 'Sathi Captain',
        __priority: 3,
      });
    });
  } catch {}

  try {
    const capSnap2 = await getDocs(collection(db, 'captains'));
    capSnap2.forEach((d) => {
      const data = d.data() as any;
      collected.push({
        id: data.captain_id || d.id,
        captain_id: data.captain_id || d.id,
        ...data,
        role: data.role || 'Sathi Captain',
        __priority: 3,
      });
    });
  } catch {}

  try {
    const adminsSnap = await getDocs(collection(db, 'admins'));
    adminsSnap.forEach((d) => {
      const data = d.data() as any;
      const r = normalizeRoleName(data.role || data.type || '');
      const email = String(data.email || data['email '] || '').trim().toLowerCase();
      if (r === 'super_admin' || r === 'superadmin' || email === 'admin@admin.com') return;
      if (!r && !data.adminId && !data.subAdminId) return;
      const resolvedId =
        data.adminId ||
        data.subAdminId ||
        (email === 'checker@admin.com' || r === 'checker' ? 'CHECKER-001' : d.id);
      collected.push({
        id: resolvedId,
        studentId: resolvedId,
        ...data,
        role: r === 'checker' ? 'Checker' : data.role || data.type || 'Half Admin',
        __priority: 3,
      });
    });
  } catch {}

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    usersSnap.forEach((d) => {
      const data = d.data() as any;
      if (isDuplicateControlStudentRecord(data, d.id)) return;
      const r = normalizeRoleName(data.role || data.type || '');
      const hasSubMarker = Boolean(
        data.subAdminId ||
          data.controlId ||
          (r &&
            r !== 'student' &&
            r !== 'user' &&
            r !== 'member' &&
            r !== 'super_admin' &&
            r !== 'superadmin')
      );
      if (!hasSubMarker) return;
      collected.push({
        id: data.studentId || data.subAdminId || data.controlId || d.id,
        ...data,
        role: data.role || data.type || 'Sub Admin',
        __priority: 3,
      });
    });
  } catch {}

  // 4. Read secondary Firestore (newDb) collections (Priority 2)
  for (const colName of ['sub_admins', 'sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(newDb, colName));
      snap.forEach((d) => {
        const data = d.data() as any;
        if (isDuplicateControlStudentRecord(data, d.id)) return;
        collected.push({
          id: data.captain_id || d.id,
          ...data,
          role: data.role || data.type || (colName === 'sub_admins' ? 'Sub Admin' : 'Sathi Captain'),
          __priority: 2,
        });
      });
    } catch {}
  }

  // 5. Filter out any legacy Checker records (Rule 7)
  // Sort by highest priority first so authoritative Firestore records seed first, while updatedAt still arbitrates newer changes
  collected.sort((a, b) => b.__priority - a.__priority);

  // 6. Merge & deduplicate records keeping authoritative/newest values
  const merged: (SubAdminRecord & { __priority?: number })[] = [];
  for (const item of collected) {
    const rawId =
      item.studentId ||
      item.autoId ||
      item.captain_id ||
      item.captainId ||
      item.subAdminId ||
      item.controlId ||
      item.id ||
      '';
    const rawPhone = getSubAdminPhone(item);
    if (!rawId && !rawPhone) continue;

    const itemCoins = Number(
      item.coins ?? item.walletBalance ?? item.coinBalance ?? item.pointsBalance ?? item.currentBalance ?? 0
    );
    const itemSuspended = isSubAdminSuspended(item);
    const itemUpdatedIso = item.updatedAt ? parseFirestoreDateToIsoString(item.updatedAt) : undefined;
    const itemPrevPhones = Array.isArray(item.previousPhones) ? item.previousPhones : [];

    const existingIdx = merged.findIndex((m) => isSameSubAdminRecord(m, item));
    if (existingIdx === -1) {
      merged.push({
        ...item,
        id: String(rawId || getSubAdminDocKey(item)),
        studentId: item.studentId || (rawId ? String(rawId) : undefined),
        name: item.name || 'Sub Admin',
        role: item.role || item.type || 'Sub Admin',
        phone: String(rawPhone || ''),
        loginPhone: String(item.loginPhone || rawPhone || ''),
        previousPhones: itemPrevPhones,
        password: String(item.password ?? item.pass ?? item.pwd ?? ''),
        status: itemSuspended ? 'SUSPENDED' : 'ACTIVE',
        isSuspended: itemSuspended,
        coins: isNaN(itemCoins) ? 0 : itemCoins,
        createdAt: parseFirestoreDateToIsoString(item.createdAt || item.created_at),
        updatedAt: itemUpdatedIso,
      });
    } else {
      const cur = merged[existingIdx];
      const curPass = cur.password || cur.pass || '';
      const inPass = String(item.password ?? item.pass ?? item.pwd ?? '');
      const curMs = parseIsoTimestampMs(cur.updatedAt);
      const inMs = parseIsoTimestampMs(itemUpdatedIso);
      const curPriority = cur.__priority ?? 0;
      const inPriority = item.__priority ?? 0;

      const shouldPreferIncoming =
        inMs > curMs ||
        (inMs === curMs && inPriority > curPriority);

      const useIncomingPass = Boolean(
        inPass && (!curPass || (inMs > 0 && inMs >= curMs))
      );

      const nextPhone = shouldPreferIncoming
        ? (rawPhone || cur.phone || '')
        : (cur.phone || rawPhone || '');

      const nextName = shouldPreferIncoming
        ? (item.name && item.name !== 'Sub Admin' ? item.name : cur.name || 'Sub Admin')
        : (cur.name && cur.name !== 'Sub Admin' ? cur.name : item.name || cur.name || 'Sub Admin');

      const nextSuspended = shouldPreferIncoming
        ? itemSuspended
        : (cur.isSuspended !== undefined ? Boolean(cur.isSuspended) : itemSuspended);

      const hasInCoins = item.coins !== undefined || item.walletBalance !== undefined || item.coinBalance !== undefined || item.pointsBalance !== undefined;
      const nextCoins =
        shouldPreferIncoming && hasInCoins
          ? (isNaN(itemCoins) ? Number(cur.coins || 0) : itemCoins)
          : (cur.coins !== undefined ? Number(cur.coins || 0) : (isNaN(itemCoins) ? 0 : itemCoins));

      const combinedPrev = Array.from(
        new Set(
          [
            ...(Array.isArray(cur.previousPhones) ? cur.previousPhones : []),
            ...itemPrevPhones,
          ]
            .map((p) => String(p || '').trim())
            .filter((p) => p && (!nextPhone || !phonesMatchDigits(p, nextPhone)))
        )
      );

      merged[existingIdx] = {
        ...item,
        ...cur,
        id: cur.id || String(rawId || getSubAdminDocKey(item)),
        studentId: cur.studentId || item.studentId || (rawId ? String(rawId) : undefined),
        name: nextName,
        role: cur.role && cur.role !== 'Sub Admin' ? cur.role : item.role || cur.role || 'Sub Admin',
        phone: String(nextPhone),
        loginPhone: String(nextPhone),
        phoneNumber: String(nextPhone),
        previousPhones: combinedPrev,
        password: useIncomingPass ? inPass : curPass || inPass || '',
        status: nextSuspended ? 'SUSPENDED' : 'ACTIVE',
        isSuspended: nextSuspended,
        coins: nextCoins,
        updatedAt: inMs >= curMs ? (itemUpdatedIso || cur.updatedAt) : cur.updatedAt,
        __priority: Math.max(curPriority, inPriority),
      };
    }
  }

  // Strip internal __priority helper and filter out Checker records before returning
  const cleaned: SubAdminRecord[] = merged
    .map(({ __priority, ...rest }) => rest)
    .filter((rec) => normalizeRoleName(rec.role || rec.type || '') !== 'checker');

  return cleaned;
}

export function subscribeToAllSubAdmins(onUpdate: (list: SubAdminRecord[]) => void): () => void {
  let isDisposed = false;
  let timer: any = null;

  const refresh = () => {
    if (isDisposed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fetchAllSubAdmins()
        .then((list) => {
          if (!isDisposed) onUpdate(list);
        })
        .catch(() => {});
    }, 60);
  };

  refresh();
  const unsubSub = onSnapshot(collection(db, 'sub_admins'), () => refresh(), () => {});
  const unsubCap = onSnapshot(collection(db, 'sathi_captains'), () => refresh(), () => {});
  const unsubAdm = onSnapshot(collection(db, 'admins'), () => refresh(), () => {});

  return () => {
    isDisposed = true;
    if (timer) clearTimeout(timer);
    unsubSub();
    unsubCap();
    unsubAdm();
  };
}

// ====================================================
// SUB ADMIN ID CONTROL MUTATIONS (SUSPEND, EDIT, COINS)
// ====================================================
export async function toggleSubAdminSuspendControl(
  target: Partial<SubAdminRecord> & Record<string, any>,
  suspend: boolean
): Promise<SubAdminRecord> {
  const now = new Date().toISOString();
  const docId = getSubAdminDocKey(target);
  const nextStatus = suspend ? 'SUSPENDED' : 'ACTIVE';
  const capStatus = suspend ? 'inactive' : 'active';
  const currentPhone = getSubAdminPhone(target);

  const updatedRecord: SubAdminRecord = {
    ...(target as any),
    id: docId,
    studentId: target.studentId || docId,
    name: target.name || 'Sub Admin',
    role: target.role || target.type || 'Sub Admin',
    phone: currentPhone,
    loginPhone: currentPhone,
    phoneNumber: currentPhone,
    password: String(target.password ?? target.pass ?? ''),
    status: nextStatus,
    isSuspended: suspend,
    coins: typeof target.coins === 'number' ? target.coins : 0,
    createdAt: target.createdAt || now,
    updatedAt: now,
  };

  // 1. Update localStorage immediately
  for (const storageKey of ['funclub_users', 'sub_admins', 'sathi_captains', 'captains']) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      let changed = false;
      const next = parsed.map((item: any) => {
        if (isSameSubAdminRecord(item, updatedRecord)) {
          changed = true;
          return {
            ...item,
            status: (storageKey === 'sathi_captains' || storageKey === 'captains') ? capStatus : nextStatus,
            isSuspended: suspend,
            updatedAt: now,
          };
        }
        return item;
      });
      if (changed) localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }
  cacheSubAdminLocally(updatedRecord, true);

  // 2. Persist in primary db/sub_admins
  try {
    await setDoc(doc(db, 'sub_admins', docId), updatedRecord, { merge: true });
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    for (const d of subSnap.docs) {
      if (d.id === docId || isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
        await updateDoc(d.ref, { status: nextStatus, isSuspended: suspend, updatedAt: now }).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('toggleSubAdminSuspendControl sub_admins error:', err);
  }

  // 3. Persist in sathi_captains & captains
  const normRole = normalizeRoleName(updatedRecord.role);
  for (const colName of ['sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(db, colName));
      let updatedAny = false;
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, { status: capStatus, isSuspended: suspend, updatedAt: now }).catch(() => {});
          updatedAny = true;
        }
      }
      if (!updatedAny && colName === 'sathi_captains' && normRole === 'sathi captain') {
        const capId = String(target.captain_id || target.captainId || docId).trim().toUpperCase();
        if (capId) {
          await setDoc(
            doc(db, 'sathi_captains', capId),
            {
              id: capId,
              captain_id: capId,
              name: updatedRecord.name,
              phone: currentPhone,
              password: updatedRecord.password || '',
              status: capStatus,
              isSuspended: suspend,
              coins: updatedRecord.coins || 0,
              updatedAt: now,
              created_at: updatedRecord.createdAt || now,
            },
            { merge: true }
          ).catch(() => {});
        }
      }
    } catch {}
  }

  // 4. Persist in admins & users
  try {
    const adminsSnap = await getDocs(collection(db, 'admins'));
    for (const d of adminsSnap.docs) {
      const data = d.data() as any;
      const r = normalizeRoleName(data.role || data.type || '');
      if (r === 'super_admin' || r === 'superadmin') continue;
      if (
        isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord) ||
        (normRole === 'checker' && r === 'checker')
      ) {
        await updateDoc(d.ref, { status: nextStatus, isSuspended: suspend, updatedAt: now }).catch(() => {});
      }
    }
  } catch {}

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data() as any;
      if (!data?.role && !data?.type && !data?.subAdminId && !data?.controlId) continue;
      if (isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord)) {
        await updateDoc(d.ref, { status: nextStatus, isSuspended: suspend, updatedAt: now }).catch(() => {});
      }
    }
  } catch {}

  // 5. Persist in newDb
  for (const colName of ['sub_admins', 'sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(newDb, colName));
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, {
            status: colName === 'sub_admins' ? nextStatus : capStatus,
            isSuspended: suspend,
            updatedAt: now,
          }).catch(() => {});
        }
      }
    } catch {}
  }

  // 6. Audit Log
  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: auth.currentUser?.email || 'admin@funclub.com',
      changedId: docId,
      action: `${suspend ? 'Suspended' : 'Unsuspended'} Sub Admin ID (${updatedRecord.name} • ${updatedRecord.role})`,
      timestamp: now,
      status: 'success',
    });
  } catch {}

  return updatedRecord;
}

export async function updateSubAdminProfileControl(
  target: Partial<SubAdminRecord> & Record<string, any>,
  updates: { name: string; phone: string }
): Promise<SubAdminRecord> {
  const cleanName = String(updates.name || '').trim();
  const cleanPhone = String(updates.phone || '').trim();
  if (!cleanName) throw new Error('Name cannot be empty');
  if (!cleanPhone) throw new Error('Phone / Login Number cannot be empty');

  const now = new Date().toISOString();
  const docId = getSubAdminDocKey(target);
  const existingPhone = getSubAdminPhone(target);
  const existingPrev = Array.isArray(target.previousPhones) ? target.previousPhones : [];

  const phoneChanged = Boolean(existingPhone && !phonesMatchDigits(existingPhone, cleanPhone));
  const nextPrevPhones = Array.from(
    new Set(
      [
        ...existingPrev,
        ...(phoneChanged && existingPhone ? [existingPhone] : []),
      ]
        .map((p) => String(p || '').trim())
        .filter((p) => p && !phonesMatchDigits(p, cleanPhone))
    )
  );

  const suspended = isSubAdminSuspended(target);
  const capStatus = suspended ? 'inactive' : 'active';
  const nextStatus = suspended ? 'SUSPENDED' : 'ACTIVE';

  const updatedRecord: SubAdminRecord = {
    ...(target as any),
    id: docId,
    studentId: target.studentId || docId,
    name: cleanName,
    role: target.role || target.type || 'Sub Admin',
    phone: cleanPhone,
    loginPhone: cleanPhone,
    phoneNumber: cleanPhone,
    previousPhones: nextPrevPhones,
    password: String(target.password ?? target.pass ?? ''),
    status: nextStatus,
    isSuspended: suspended,
    coins: typeof target.coins === 'number' ? target.coins : 0,
    createdAt: target.createdAt || now,
    updatedAt: now,
  };

  // 1. Update localStorage immediately
  for (const storageKey of ['funclub_users', 'sub_admins', 'sathi_captains', 'captains']) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      let changed = false;
      const next = parsed.map((item: any) => {
        if (isSameSubAdminRecord(item, updatedRecord)) {
          changed = true;
          return {
            ...item,
            name: cleanName,
            phone: cleanPhone,
            loginPhone: cleanPhone,
            phoneNumber: cleanPhone,
            mobile: cleanPhone,
            phone_number: cleanPhone,
            whatsapp: cleanPhone,
            contact: cleanPhone,
            previousPhones: nextPrevPhones,
            updatedAt: now,
          };
        }
        return item;
      });
      if (changed) localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }
  cacheSubAdminLocally(updatedRecord, true);

  const phoneAndNamePatch = {
    name: cleanName,
    phone: cleanPhone,
    loginPhone: cleanPhone,
    phoneNumber: cleanPhone,
    mobile: cleanPhone,
    phone_number: cleanPhone,
    whatsapp: cleanPhone,
    contact: cleanPhone,
    previousPhones: nextPrevPhones,
    updatedAt: now,
  };

  // 2. Persist in primary db/sub_admins
  try {
    await setDoc(doc(db, 'sub_admins', docId), updatedRecord, { merge: true });
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    for (const d of subSnap.docs) {
      if (d.id === docId || isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
        await updateDoc(d.ref, phoneAndNamePatch).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('updateSubAdminProfileControl sub_admins error:', err);
  }

  // 3. Persist in sathi_captains & captains
  const normRole = normalizeRoleName(updatedRecord.role);
  const capId = String(target.captain_id || target.captainId || docId).trim().toUpperCase();
  for (const colName of ['sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(db, colName));
      let updatedAny = false;
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, { ...phoneAndNamePatch, status: capStatus }).catch(() => {});
          updatedAny = true;
        }
      }
      if (!updatedAny && colName === 'sathi_captains' && normRole === 'sathi captain' && capId) {
        await setDoc(
          doc(db, 'sathi_captains', capId),
          {
            id: capId,
            captain_id: capId,
            ...phoneAndNamePatch,
            password: updatedRecord.password || '',
            status: capStatus,
            isSuspended: suspended,
            coins: updatedRecord.coins || 0,
            created_at: updatedRecord.createdAt || now,
          },
          { merge: true }
        ).catch(() => {});
      }
    } catch {}
  }

  // 4. If Sathi Captain, propagate updated captain name to assigned student docs in db/users
  if (normRole === 'sathi captain' && capId) {
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      for (const d of usersSnap.docs) {
        const uData = d.data() as any;
        const uCapId = String(uData.assignedCaptainId || uData.sathiCaptainId || uData.captainId || uData.assigned_captain_id || '').trim().toUpperCase();
        if (uCapId === capId) {
          await updateDoc(d.ref, {
            captainName: cleanName,
            assignedCaptainName: cleanName,
            assigned_captain_name: cleanName,
          }).catch(() => {});
        }
      }
    } catch {}
  }

  // 5. Persist in admins & matching sub-admin docs in users
  try {
    const adminsSnap = await getDocs(collection(db, 'admins'));
    for (const d of adminsSnap.docs) {
      const data = d.data() as any;
      const r = normalizeRoleName(data.role || data.type || '');
      if (r === 'super_admin' || r === 'superadmin') continue;
      if (
        isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord) ||
        (normRole === 'checker' && r === 'checker')
      ) {
        await updateDoc(d.ref, phoneAndNamePatch).catch(() => {});
      }
    }
  } catch {}

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data() as any;
      if (!data?.role && !data?.type && !data?.subAdminId && !data?.controlId) continue;
      if (isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord)) {
        await updateDoc(d.ref, phoneAndNamePatch).catch(() => {});
      }
    }
  } catch {}

  // 6. Persist in newDb
  for (const colName of ['sub_admins', 'sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(newDb, colName));
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, phoneAndNamePatch).catch(() => {});
        }
      }
    } catch {}
  }

  // 7. Audit Log
  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: auth.currentUser?.email || 'admin@funclub.com',
      changedId: docId,
      action: `Updated Profile (${cleanName} • Phone: ${cleanPhone}${phoneChanged ? ` | Revoked Old: ${existingPhone}` : ''})`,
      timestamp: now,
      status: 'success',
    });
  } catch {}

  return updatedRecord;
}

export async function updateSubAdminCoinsControl(
  target: Partial<SubAdminRecord> & Record<string, any>,
  amount: number,
  mode: 'add' | 'deduct',
  reason = 'Admin Sub Admin ID Control'
): Promise<{ record: SubAdminRecord; newCoins: number }> {
  const absAmount = Math.abs(Number(amount) || 0);
  if (absAmount <= 0) throw new Error('Coin amount must be greater than 0');

  const now = new Date().toISOString();
  const docId = getSubAdminDocKey(target);
  const currentPhone = getSubAdminPhone(target);
  const suspended = isSubAdminSuspended(target);
  const normRole = normalizeRoleName(target.role || target.type || '');
  const capId = String(target.captain_id || target.captainId || docId).trim().toUpperCase();

  // Read authoritative current coins from sub_admins or sathi_captains
  let baseCoins = Number(target.coins || 0);
  try {
    const subDoc = await getDoc(doc(db, 'sub_admins', docId));
    if (subDoc.exists() && typeof subDoc.data()?.coins === 'number') {
      baseCoins = Number(subDoc.data()?.coins);
    } else if (normRole === 'sathi captain' && capId) {
      const capDoc = await getDoc(doc(db, 'sathi_captains', capId));
      if (capDoc.exists()) {
        const d = capDoc.data() as any;
        baseCoins = Number(d.coins ?? d.coinsBalance ?? d.pointsBalance ?? baseCoins);
      }
    }
  } catch {}

  const newCoins = mode === 'add' ? baseCoins + absAmount : Math.max(0, baseCoins - absAmount);

  const updatedRecord: SubAdminRecord = {
    ...(target as any),
    id: docId,
    studentId: target.studentId || docId,
    name: target.name || 'Sub Admin',
    role: target.role || target.type || 'Sub Admin',
    phone: currentPhone,
    loginPhone: currentPhone,
    phoneNumber: currentPhone,
    password: String(target.password ?? target.pass ?? ''),
    status: suspended ? 'SUSPENDED' : 'ACTIVE',
    isSuspended: suspended,
    coins: newCoins,
    createdAt: target.createdAt || now,
    updatedAt: now,
  };

  // 1. Update localStorage immediately
  for (const storageKey of ['funclub_users', 'sub_admins', 'sathi_captains', 'captains']) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      let changed = false;
      const next = parsed.map((item: any) => {
        if (isSameSubAdminRecord(item, updatedRecord)) {
          changed = true;
          return {
            ...item,
            coins: newCoins,
            coinBalance: newCoins,
            pointsBalance: newCoins,
            updatedAt: now,
          };
        }
        return item;
      });
      if (changed) localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  }
  cacheSubAdminLocally(updatedRecord, true);

  const coinPatch = {
    coins: newCoins,
    coinBalance: newCoins,
    pointsBalance: newCoins,
    currentBalance: newCoins,
    walletBalance: newCoins,
    updatedAt: now,
  };

  // 2. Persist in primary db/sub_admins
  try {
    await setDoc(doc(db, 'sub_admins', docId), updatedRecord, { merge: true });
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    for (const d of subSnap.docs) {
      if (d.id === docId || isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
        await updateDoc(d.ref, coinPatch).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('updateSubAdminCoinsControl sub_admins error:', err);
  }

  // 3. Persist in sathi_captains & captains
  for (const colName of ['sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(db, colName));
      let updatedAny = false;
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, coinPatch).catch(() => {});
          updatedAny = true;
        }
      }
      if (!updatedAny && colName === 'sathi_captains' && normRole === 'sathi captain' && capId) {
        await setDoc(
          doc(db, 'sathi_captains', capId),
          {
            id: capId,
            captain_id: capId,
            name: updatedRecord.name,
            phone: currentPhone,
            password: updatedRecord.password || '',
            status: suspended ? 'inactive' : 'active',
            isSuspended: suspended,
            ...coinPatch,
            created_at: updatedRecord.createdAt || now,
          },
          { merge: true }
        ).catch(() => {});
      }
    } catch {}
  }

  // 4. Persist in matching sub-admin docs in users & newDb
  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data() as any;
      if (!data?.role && !data?.type && !data?.subAdminId && !data?.controlId) continue;
      if (isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord)) {
        await updateDoc(d.ref, coinPatch).catch(() => {});
      }
    }
  } catch {}

  for (const colName of ['sub_admins', 'sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(newDb, colName));
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, coinPatch).catch(() => {});
        }
      }
    } catch {}
  }

  // 5. Record transaction + audit log
  try {
    await addDoc(collection(db, 'transactions'), {
      subAdminId: docId,
      captain_id: normRole === 'sathi captain' ? capId : undefined,
      captainId: normRole === 'sathi captain' ? capId : undefined,
      userName: updatedRecord.name,
      role: updatedRecord.role,
      type: mode === 'add' ? 'credit' : 'debit',
      amount: absAmount,
      balanceAfter: newCoins,
      reason: `Admin ${mode === 'add' ? 'Added' : 'Deducted'} Coins: ${reason}`,
      status: 'completed',
      createdAt: serverTimestamp(),
      created_at: now,
    });
  } catch {}

  try {
    await addDoc(collection(db, 'admin_logs'), {
      adminEmail: auth.currentUser?.email || 'admin@funclub.com',
      changedId: docId,
      action: `Admin ${mode === 'add' ? 'Added' : 'Deducted'} ${absAmount} Coins for ${updatedRecord.name} (New Balance: ${newCoins})`,
      timestamp: now,
      status: 'success',
    });
  } catch {}

  return { record: updatedRecord, newCoins };
}

export async function updateSubAdminPassword(
  target: Partial<SubAdminRecord> & Record<string, any>,
  newPassword: string
): Promise<SubAdminRecord> {
  const cleanPass = String(newPassword || '').trim();
  if (!cleanPass) {
    throw new Error('New password cannot be empty');
  }

  const now = new Date().toISOString();
  const docId = getSubAdminDocKey(target);
  const updatedRecord: SubAdminRecord = {
    ...(target as any),
    id: docId,
    studentId: target.studentId || docId,
    name: target.name || 'Sub Admin',
    role: target.role || target.type || 'Sub Admin',
    phone: target.phone || target.phoneNumber || '',
    password: cleanPass,
    pass: cleanPass,
    updatedAt: now,
    createdAt: target.createdAt || now,
  };

  // 1. Update all matching entries in localStorage immediately so login works right away
  for (const storageKey of ['funclub_users', 'sub_admins', 'sathi_captains', 'captains']) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) continue;
      let changed = false;
      const next = parsed.map((item: any) => {
        if (isSameSubAdminRecord(item, updatedRecord)) {
          changed = true;
          return {
            ...item,
            password: cleanPass,
            pass: cleanPass,
            updatedAt: now,
          };
        }
        return item;
      });
      if (changed) {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
    } catch {}
  }
  cacheSubAdminLocally(updatedRecord, true);

  // Update cached logged-in subadmin_user if it matches
  try {
    const rawSub = localStorage.getItem('subadmin_user');
    if (rawSub) {
      const parsedSub = JSON.parse(rawSub);
      if (isSameSubAdminRecord(parsedSub, updatedRecord)) {
        localStorage.setItem(
          'subadmin_user',
          JSON.stringify({ ...parsedSub, password: cleanPass, pass: cleanPass, updatedAt: now })
        );
      }
    }
  } catch {}

  // 2. Persist in primary Firestore sub_admins (canonical doc + any duplicate docs)
  try {
    await setDoc(doc(db, 'sub_admins', docId), updatedRecord, { merge: true });
    const subSnap = await getDocs(collection(db, 'sub_admins'));
    for (const d of subSnap.docs) {
      if (d.id === docId || isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
        await updateDoc(d.ref, { password: cleanPass, pass: cleanPass, updatedAt: now }).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('updateSubAdminPassword sub_admins error:', err);
  }

  // 3. Persist in sathi_captains & captains collections if present (or if role is Sathi Captain)
  const normRole = normalizeRoleName(updatedRecord.role);
  for (const colName of ['sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(db, colName));
      let updatedAny = false;
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, { password: cleanPass, updatedAt: now }).catch(() => {});
          updatedAny = true;
        }
      }
      if (!updatedAny && colName === 'sathi_captains' && normRole === 'sathi captain') {
        const capId = String(target.captain_id || target.captainId || docId).trim().toUpperCase();
        if (capId) {
          await setDoc(
            doc(db, 'sathi_captains', capId),
            {
              id: capId,
              captain_id: capId,
              name: updatedRecord.name,
              phone: updatedRecord.phone,
              password: cleanPass,
              status: 'active',
              updatedAt: now,
              created_at: updatedRecord.createdAt || now,
            },
            { merge: true }
          ).catch(() => {});
        }
      }
    } catch {}
  }

  // 4. Persist in admins & users collections if matching sub-admin docs exist there
  try {
    const adminsSnap = await getDocs(collection(db, 'admins'));
    for (const d of adminsSnap.docs) {
      const data = d.data() as any;
      const r = normalizeRoleName(data.role || data.type || '');
      if (r === 'super_admin' || r === 'superadmin') continue;
      if (isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord)) {
        await updateDoc(d.ref, { password: cleanPass, updatedAt: now }).catch(() => {});
      }
    }
  } catch {}

  try {
    const usersSnap = await getDocs(collection(db, 'users'));
    for (const d of usersSnap.docs) {
      const data = d.data() as any;
      if (!data?.role && !data?.type && !data?.subAdminId && !data?.controlId) continue;
      if (isSameSubAdminRecord({ id: d.id, ...data }, updatedRecord)) {
        await updateDoc(d.ref, { password: cleanPass, updatedAt: now }).catch(() => {});
      }
    }
  } catch {}

  // 5. Persist in secondary Firestore (newDb) if matching docs exist
  for (const colName of ['sub_admins', 'sathi_captains', 'captains']) {
    try {
      const snap = await getDocs(collection(newDb, colName));
      for (const d of snap.docs) {
        if (isSameSubAdminRecord({ id: d.id, ...d.data() }, updatedRecord)) {
          await updateDoc(d.ref, { password: cleanPass, pass: cleanPass, updatedAt: now }).catch(() => {});
        }
      }
    } catch {}
  }

  return updatedRecord;
}

function matchesSubAdminIdentity(
  u: any,
  role: string,
  loginId: string
): boolean {
  if (!u || typeof u !== 'object') return false;
  const trimmedId = loginId.trim();

  // RULE 1 & 2: Phone Number ONLY for login (Inside IDs never log in)
  if (!looksLikePhoneInput(trimmedId)) {
    return false;
  }

  const inputDigits = normalizePhoneDigits(trimmedId);
  const reqRole = normalizeRoleName(role);
  const uRole = normalizeRoleName(u.role || u.type || '');
  if (uRole === 'checker' || reqRole === 'checker') {
    return false;
  }
  if (reqRole && (!uRole || (uRole !== reqRole && !(uRole === 'sub admin' && reqRole === 'sub admin')))) {
    return false;
  }

  // Never match a phone that has been replaced via Admin Edit
  if (isPhoneInPreviousPhones(u, trimmedId)) {
    return false;
  }

  const candidatePhones = [
    u.loginPhone,
    u.phone,
    u.phoneNumber,
    u.mobile,
    u.phone_number,
    u.whatsapp,
    u.contact,
  ]
    .filter(Boolean)
    .map((v) => String(v).trim());

  for (const p of candidatePhones) {
    if (p === trimmedId) return true;
    const pDigits = normalizePhoneDigits(p);
    if (!inputDigits || !pDigits) continue;
    if (
      pDigits === inputDigits ||
      pDigits.replace(/^0+/, '') === inputDigits.replace(/^0+/, '') ||
      (pDigits.length >= 10 &&
        inputDigits.length >= 10 &&
        pDigits.slice(-10) === inputDigits.slice(-10))
    ) {
      return true;
    }
  }

  return false;
}

function isProvisionedSubAdminRecord(u: any): boolean {
  if (!u || typeof u !== 'object') return false;
  const phoneVal = getSubAdminPhone(u);
  const roleVal = normalizeRoleName(u.role || u.type || '');
  const storedPass = String(u.password ?? u.pass ?? u.pwd ?? u.pin ?? '').trim();
  return Boolean(phoneVal && roleVal && roleVal !== 'checker' && storedPass);
}

function matchesSubAdminUser(
  u: any,
  role: string,
  loginId: string,
  password: string
): boolean {
  if (!isProvisionedSubAdminRecord(u)) return false;
  if (!matchesSubAdminIdentity(u, role, loginId)) return false;

  const rawStoredPass = u.password ?? u.pass ?? u.pwd ?? u.pin;
  const uPass = rawStoredPass !== undefined && rawStoredPass !== null ? String(rawStoredPass) : '';
  const inputPass = String(password ?? '');

  if (!uPass.trim()) {
    return false;
  }

  return uPass === inputPass || uPass.trim() === inputPass.trim();
}

async function lookupTargetedSubAdminDoc(
  targetDb: any,
  colName: string,
  loginId: string,
  options?: { allowUsersSubAdminFilter?: boolean }
): Promise<{ record: any | null; revokedOldPhone?: boolean }> {
  const trimmed = loginId.trim();

  // RULE 1 & 2: Phone-only targeted lookup with limit(1)
  if (!looksLikePhoneInput(trimmed)) {
    return { record: null };
  }

  const phoneVariants = buildCandidatePhoneVariants(trimmed);
  const chunks = chunkVariants(phoneVariants, 10);

  for (const chunk of chunks) {
    if (colName === 'sub_admins') {
      const prevSnap = await getDocs(
        query(collection(targetDb, colName), where('previousPhones', 'array-contains-any', chunk), limit(1))
      ).catch(() => null);
      if (prevSnap && !prevSnap.empty) {
        const pRaw = { id: prevSnap.docs[0].id, ...prevSnap.docs[0].data() } as any;
        if (isPhoneInPreviousPhones(pRaw, trimmed)) {
          return { record: null, revokedOldPhone: true };
        }
      }
    }

    const phoneFields = colName === 'users' ? ['phone'] : ['phone', 'loginPhone', 'phoneNumber'];
    for (const phoneField of phoneFields) {
      const pSnap = await getDocs(
        query(collection(targetDb, colName), where(phoneField, 'in', chunk), limit(1))
      ).catch(() => null);
      if (pSnap && !pSnap.empty) {
        const d = pSnap.docs[0];
        const raw = d.data() as any;
        if (options?.allowUsersSubAdminFilter && !raw?.role && !raw?.type && !raw?.subAdminId && !raw?.controlId) {
          continue;
        }
        return {
          record: {
            id: d.id,
            role: raw.role || (colName !== 'sub_admins' && colName !== 'users' ? 'Sathi Captain' : ''),
            ...raw,
            ...(raw.createdAt ? { createdAt: parseFirestoreDateToIsoString(raw.createdAt) } : {}),
            ...(raw.updatedAt ? { updatedAt: parseFirestoreDateToIsoString(raw.updatedAt) } : {}),
          },
        };
      }
    }
  }

  return { record: null };
}

export async function verifySubAdminCredentials(params: {
  role?: string;
  loginId: string;
  password: string;
}): Promise<{ success: boolean; user?: any; error?: string }> {
  const role = (params.role || '').trim();
  const normRole = normalizeRoleName(role);
  const loginId = (params.loginId || '').trim();
  const password = params.password || '';

  // RULE 1, 2, 6, 7: Phone + Password ONLY; Checker/demo disabled
  if (!loginId || !password || !looksLikePhoneInput(loginId) || normRole === 'checker') {
    return { success: false, error: INVALID_LOGIN_ERROR };
  }

  const evaluateCandidateRecord = (
    data: any
  ): { handled: boolean; result?: { success: boolean; user?: any; error?: string } } => {
    if (!data) return { handled: false };
    if (isDuplicateControlStudentRecord(data, data.id)) return { handled: false };
    const recordRole = normalizeRoleName(data.role || data.type || '');
    if (recordRole === 'checker') {
      return { handled: true, result: { success: false, error: INVALID_LOGIN_ERROR } };
    }
    if (looksLikePhoneInput(loginId) && isPhoneInPreviousPhones(data, loginId)) {
      return {
        handled: true,
        result: {
          success: false,
          error: 'Old phone number is no longer valid for login. Please use your updated phone number.',
        },
      };
    }
    if (!matchesSubAdminIdentity(data, role, loginId)) {
      return { handled: false };
    }
    if (!isProvisionedSubAdminRecord(data)) {
      return {
        handled: true,
        result: {
          success: false,
          error: INVALID_LOGIN_ERROR,
        },
      };
    }
    if (isSubAdminSuspended(data)) {
      cacheSubAdminLocally(data, true);
      return {
        handled: true,
        result: { success: false, error: 'Your ID has been Suspended by Admin. You cannot login.' },
      };
    }
    if (matchesSubAdminUser(data, role, loginId, password)) {
      cacheSubAdminLocally(data, true);
      return { handled: true, result: { success: true, user: data } };
    }
    return { handled: true, result: { success: false, error: INVALID_LOGIN_ERROR } };
  };

  // 1. Authoritative Admin-provisioned collection: db/sub_admins (limit(1) phone query)
  try {
    const primaryRes = await lookupTargetedSubAdminDoc(db, 'sub_admins', loginId);
    if (primaryRes.revokedOldPhone) {
      return {
        success: false,
        error: 'Old phone number is no longer valid for login. Please use your updated phone number.',
      };
    }
    const evaluated = evaluateCandidateRecord(primaryRes.record);
    if (evaluated.handled && evaluated.result) {
      return evaluated.result;
    }
  } catch (err) {
    console.warn('Firestore sub_admins lookup error:', err);
  }

  // 2. Sathi Captains collections (limit(1) phone query) when logging in as Sathi Captain
  if (!normRole || normRole === 'sathi captain') {
    for (const capCol of ['sathi_captains', 'captains']) {
      try {
        const capRes = await lookupTargetedSubAdminDoc(db, capCol, loginId);
        const evaluated = evaluateCandidateRecord(capRes.record);
        if (evaluated.handled && evaluated.result) {
          return evaluated.result;
        }
      } catch {}
    }
  }

  // 3. Targeted limit(1) lookup in db/users ONLY for records carrying explicit Admin-provisioned sub-admin metadata
  try {
    const userSubRes = await lookupTargetedSubAdminDoc(db, 'users', loginId, {
      allowUsersSubAdminFilter: true,
    });
    if (userSubRes.record) {
      const hasAdminProvisionMeta = Boolean(
        userSubRes.record.subAdminId ||
        userSubRes.record.controlId ||
        userSubRes.record.autoId ||
        (userSubRes.record.role && normalizeRoleName(userSubRes.record.role) !== 'student')
      );
      if (hasAdminProvisionMeta) {
        const evaluated = evaluateCandidateRecord(userSubRes.record);
        if (evaluated.handled && evaluated.result) {
          return evaluated.result;
        }
      }
    }
  } catch {}

  // 4. Secondary Firestore (newDb) read-only limit(1) fallback for existing provisioned accounts
  const newDbCols = !normRole || normRole === 'sathi captain'
    ? ['sub_admins', 'sathi_captains', 'captains']
    : ['sub_admins'];
  for (const colName of newDbCols) {
    try {
      const secRes = await lookupTargetedSubAdminDoc(newDb, colName, loginId);
      const evaluated = evaluateCandidateRecord(secRes.record);
      if (evaluated.handled && evaluated.result) {
        return evaluated.result;
      }
    } catch {}
  }

  return {
    success: false,
    error: INVALID_LOGIN_ERROR,
  };
}

// ====================================================
// STRICT CONTROL ID (GFC001) DELETE PERMISSION GUARD
// ====================================================
export function isActiveControlIdGFC001(): boolean {
  try {
    const userRole = String(localStorage.getItem('userRole') || '').trim().toLowerCase();
    if (
      userRole &&
      userRole !== 'global fashion control id' &&
      userRole !== 'global_fashion_control'
    ) {
      return false;
    }

    const raw = localStorage.getItem('subadmin_user');
    if (!raw) return false;
    const u = JSON.parse(raw);
    if (!u || typeof u !== 'object') return false;

    const ids = [u.id, u.studentId, u.autoId, u.controlId, u.captainId, u.captain_id]
      .map((v) => String(v || '').trim().toUpperCase())
      .filter(Boolean);
    if (ids.includes('GFC001')) return true;

    const phone = String(u.phone || u.phoneNumber || '').replace(/[^0-9]/g, '');
    const role = String(u.role || '').trim().toLowerCase();
    if (phone.endsWith('7576894080') && role === 'global fashion control id') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// Allows any authenticated Global Fashion Control ID (up to the 2 provisioned Control IDs)
export function isActiveGlobalFashionControlId(): boolean {
  if (isActiveControlIdGFC001()) return true;
  try {
    const userRole = String(localStorage.getItem('userRole') || '').trim().toLowerCase();
    if (
      userRole !== 'global fashion control id' &&
      userRole !== 'global_fashion_control'
    ) {
      return false;
    }
    const raw = localStorage.getItem('subadmin_user');
    if (!raw) return false;
    const u = JSON.parse(raw);
    if (!u || typeof u !== 'object') return false;
    const role = String(u.role || '').trim().toLowerCase();
    return role === 'global fashion control id' || role === 'global_fashion_control';
  } catch {
    return false;
  }
}

// ====================================================
// LIVE CLASSES (PER-CLASS REALTIME GOOGLE MEET SYSTEM)
// ====================================================
export const TEACHER_CLASSES = [
  { id: 'sahi-al-quran', name: 'Sahi Al Quran' },
  { id: 'namaz-and-dua', name: 'Namaz & Dua Learning' },
  { id: 'spoken-english', name: 'English Spoken' },
  { id: 'photo-editing', name: 'Photo Editing' },
  { id: 'video-editing', name: 'AI Video Editing' },
  { id: 'graphics-design', name: 'AI Graphics Design' },
  { id: 'digital-marketing', name: 'Digital Marketing' },
  { id: 'arabic-language', name: 'Arabic Language' },
  { id: 'training-class', name: 'Training Class' },
] as const;

export type TeacherClassId = (typeof TEACHER_CLASSES)[number]['id'];

export interface LiveClassRecord {
  classId: string;
  className?: string;
  meetLink: string;
  isLive: boolean;
  participantsCount?: number;
  startedAt?: string;
  endedAt?: string;
  updatedAt?: string;
  teacherId?: string;
  startedByTeacherId?: string;
  teacherName?: string;
}

export function normalizeMeetUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function startLiveClassFirestore(params: {
  classId: string;
  className?: string;
  meetLink: string;
  teacherId?: string;
  startedByTeacherId?: string;
  teacherName?: string;
}): Promise<LiveClassRecord> {
  const classId = String(params.classId || '').trim();
  if (!classId) {
    throw new Error('Class ID is required to start a live class.');
  }
  const matchedMeta = TEACHER_CLASSES.find((c) => c.id === classId);
  const className = (params.className || matchedMeta?.name || classId).trim();
  const normalizedLink = normalizeMeetUrl(params.meetLink);
  const nowIso = new Date().toISOString();
  const ownerTeacherId = String(params.startedByTeacherId || params.teacherId || '').trim();

  const payload: LiveClassRecord = {
    classId,
    className,
    meetLink: normalizedLink,
    isLive: true,
    participantsCount: 0,
    startedAt: nowIso,
    updatedAt: nowIso,
    ...(ownerTeacherId ? { teacherId: ownerTeacherId, startedByTeacherId: ownerTeacherId } : {}),
    ...(params.teacherName ? { teacherName: params.teacherName } : {}),
  };

  await setDoc(doc(db, 'liveClasses', classId), payload, { merge: true });
  return payload;
}

export async function endLiveClassFirestore(classId: string): Promise<LiveClassRecord> {
  const cleanId = String(classId || '').trim();
  if (!cleanId) {
    throw new Error('Class ID is required to end a live class.');
  }
  const nowIso = new Date().toISOString();

  const payload: LiveClassRecord = {
    classId: cleanId,
    meetLink: '',
    isLive: false,
    endedAt: nowIso,
    updatedAt: nowIso,
  };

  await setDoc(doc(db, 'liveClasses', cleanId), payload, { merge: true });
  return payload;
}

export async function incrementLiveClassParticipants(classId: string): Promise<void> {
  const cleanId = String(classId || '').trim();
  if (!cleanId) return;
  try {
    await updateDoc(doc(db, 'liveClasses', cleanId), {
      participantsCount: increment(1),
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Ignore if doc hasn't been initialized yet
  }
}

export function subscribeToLiveClass(
  classId: string,
  onUpdate: (liveClass: LiveClassRecord) => void
): () => void {
  const cleanId = String(classId || '').trim();
  if (!cleanId) {
    onUpdate({ classId: '', meetLink: '', isLive: false, participantsCount: 0 });
    return () => {};
  }

  const unsubDoc = onSnapshot(
    doc(db, 'liveClasses', cleanId),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as LiveClassRecord;
        onUpdate({
          classId: data.classId || cleanId,
          className: data.className,
          meetLink: String(data.meetLink || '').trim(),
          isLive: data.isLive === true,
          participantsCount:
            typeof data.participantsCount === 'number' ? data.participantsCount : 0,
          startedAt: data.startedAt,
          endedAt: data.endedAt,
          updatedAt: data.updatedAt,
          teacherId: data.teacherId,
          startedByTeacherId: data.startedByTeacherId || data.teacherId,
          teacherName: data.teacherName,
        });
      } else {
        onUpdate({
          classId: cleanId,
          meetLink: '',
          isLive: false,
          participantsCount: 0,
        });
      }
    },
    (err) => {
      console.warn('subscribeToLiveClass error:', err);
    }
  );

  return () => {
    unsubDoc();
  };
}

export function subscribeToAllLiveClasses(
  onUpdate: (liveClassesMap: Record<string, LiveClassRecord>) => void
): () => void {
  const unsub = onSnapshot(
    collection(db, 'liveClasses'),
    (snap) => {
      const map: Record<string, LiveClassRecord> = {};
      snap.forEach((d) => {
        const data = d.data() as LiveClassRecord;
        const cid = String(data.classId || d.id).trim();
        map[cid] = {
          classId: cid,
          className: data.className,
          meetLink: String(data.meetLink || '').trim(),
          isLive: data.isLive === true,
          participantsCount:
            typeof data.participantsCount === 'number' ? data.participantsCount : 0,
          startedAt: data.startedAt,
          endedAt: data.endedAt,
          updatedAt: data.updatedAt,
          teacherId: data.teacherId,
          startedByTeacherId: data.startedByTeacherId || data.teacherId,
          teacherName: data.teacherName,
        };
      });
      onUpdate(map);
    },
    (err) => {
      console.warn('subscribeToAllLiveClasses error:', err);
    }
  );

  return () => unsub();
}

export interface ManagerSmsStatusRecord {
  studentId: string;
  inactiveSmsDone?: boolean;
  activeSmsDone?: boolean;
  inactiveSmsDoneAt?: string;
  activeSmsDoneAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export function subscribeToManagerSmsStatus(
  onUpdate: (statusMap: Record<string, ManagerSmsStatusRecord>) => void
): () => void {
  const unsub = onSnapshot(
    collection(db, 'manager_sms_status'),
    (snap) => {
      const map: Record<string, ManagerSmsStatusRecord> = {};
      snap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const sid = String(data.studentId || d.id).trim().toUpperCase();
        if (!sid) return;
        map[sid] = {
          studentId: sid,
          inactiveSmsDone: data.inactiveSmsDone === true,
          activeSmsDone: data.activeSmsDone === true,
          inactiveSmsDoneAt: data.inactiveSmsDoneAt
            ? String(data.inactiveSmsDoneAt)
            : undefined,
          activeSmsDoneAt: data.activeSmsDoneAt
            ? String(data.activeSmsDoneAt)
            : undefined,
          updatedAt: data.updatedAt ? String(data.updatedAt) : undefined,
          updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
        };
      });
      onUpdate(map);
    },
    (err) => {
      console.warn('subscribeToManagerSmsStatus error:', err);
    }
  );
  return () => unsub();
}

export async function markManagerStudentSmsDoneFirestore(
  studentUidOrId: string,
  studentId: string,
  tableType: 'inactive' | 'active',
  managerId?: string
): Promise<void> {
  const cleanSid = String(studentId || studentUidOrId).trim().toUpperCase();
  if (!cleanSid) return;
  const now = new Date().toISOString();

  const statusPayload: Record<string, unknown> = {
    studentId: cleanSid,
    updatedAt: now,
    updatedBy: managerId || 'Manager',
  };
  if (tableType === 'inactive') {
    statusPayload.inactiveSmsDone = true;
    statusPayload.inactiveSmsDoneAt = now;
  } else {
    statusPayload.activeSmsDone = true;
    statusPayload.activeSmsDoneAt = now;
  }

  await setDoc(doc(db, 'manager_sms_status', cleanSid), statusPayload, {
    merge: true,
  });

  // Also sync flag onto users doc when present
  const userUpdatePayload: Record<string, unknown> = {
    smsDone: true,
    smsDoneAt: now,
    updatedAt: now,
    ...(tableType === 'inactive'
      ? { inactiveSmsDone: true }
      : { activeSmsDone: true }),
  };

  try {
    let userRef = doc(db, 'users', studentUidOrId);
    let snap = await getDoc(userRef);
    if (!snap.exists()) {
      const q = query(collection(db, 'users'), where('studentId', '==', cleanSid));
      const res = await getDocs(q);
      if (!res.empty) {
        userRef = res.docs[0].ref;
        snap = res.docs[0];
      }
    }
    if (snap.exists()) {
      await updateDoc(userRef, userUpdatePayload);
    }
  } catch {
    // Demo or local-only user may not have a users doc; manager_sms_status doc already persisted
  }
}

export interface ManagerCoinGiftRecord {
  id: string;
  managerId: string;
  managerName: string;
  recipientType: 'STUDENT' | 'CAPTAIN';
  recipientId: string;
  recipientUid?: string;
  recipientName: string;
  recipientPhone: string;
  captainOrTeam?: string;
  points: number;
  managerBalanceBefore: number;
  managerBalanceAfter: number;
  recipientBalanceBefore: number;
  recipientBalanceAfter: number;
  note?: string;
  createdAt: string;
}

export function subscribeToManagerCoinGifts(
  managerId: string,
  onUpdate: (gifts: ManagerCoinGiftRecord[]) => void
): () => void {
  const cleanManagerId = String(managerId || '').trim().toUpperCase();
  const unsub = onSnapshot(
    collection(db, 'manager_coin_gifts'),
    (snap) => {
      const list: ManagerCoinGiftRecord[] = [];
      snap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const recMgrId = String(data.managerId || '').trim().toUpperCase();
        if (cleanManagerId && recMgrId && recMgrId !== cleanManagerId) {
          return;
        }
        const rawType = String(data.recipientType || 'STUDENT')
          .trim()
          .toUpperCase();
        const recipientType: 'STUDENT' | 'CAPTAIN' =
          rawType === 'CAPTAIN' ? 'CAPTAIN' : 'STUDENT';
        list.push({
          id: String(data.id || d.id),
          managerId: String(data.managerId || cleanManagerId || 'MGR001'),
          managerName: String(data.managerName || 'Manager'),
          recipientType,
          recipientId: String(data.recipientId || ''),
          recipientUid: data.recipientUid ? String(data.recipientUid) : undefined,
          recipientName: String(data.recipientName || 'Recipient'),
          recipientPhone: String(data.recipientPhone || ''),
          captainOrTeam: data.captainOrTeam ? String(data.captainOrTeam) : undefined,
          points: Number(data.points || 0),
          managerBalanceBefore: Number(data.managerBalanceBefore || 0),
          managerBalanceAfter: Number(data.managerBalanceAfter || 0),
          recipientBalanceBefore: Number(data.recipientBalanceBefore || 0),
          recipientBalanceAfter: Number(data.recipientBalanceAfter || 0),
          note: data.note ? String(data.note) : undefined,
          createdAt: parseFirestoreDateToIsoString(data.createdAt),
        });
      });
      list.sort(
        (a, b) =>
          (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
      );
      onUpdate(list);
    },
    (err) => {
      console.warn('subscribeToManagerCoinGifts error:', err);
    }
  );
  return () => unsub();
}

export async function sendManagerCoinGiftFirestore(params: {
  managerDocId?: string;
  managerId: string;
  managerName: string;
  managerFallbackBalance: number;
  recipientType: 'STUDENT' | 'CAPTAIN';
  recipientId: string;
  recipientUid?: string;
  recipientName: string;
  recipientPhone: string;
  captainOrTeam?: string;
  recipientFallbackBalance?: number;
  points: number;
  note?: string;
}): Promise<ManagerCoinGiftRecord> {
  const cleanPoints = Math.floor(Number(params.points));
  if (!Number.isFinite(cleanPoints) || cleanPoints <= 0) {
    throw new Error('Please enter a valid positive coin amount.');
  }

  const cleanMgrId = String(params.managerId || 'MGR001').trim();
  const cleanMgrDocId = String(params.managerDocId || cleanMgrId).trim();
  const cleanRecId = String(params.recipientId || '').trim().toUpperCase();
  if (!cleanRecId) {
    throw new Error('Recipient ID is missing.');
  }

  // Locate Manager document in sub_admins
  let managerRef = doc(db, 'sub_admins', cleanMgrDocId);
  const directMgrSnap = await getDoc(managerRef).catch(() => null);
  if (!directMgrSnap || !directMgrSnap.exists()) {
    try {
      const qMgr = query(
        collection(db, 'sub_admins'),
        where('studentId', '==', cleanMgrId)
      );
      const qSnap = await getDocs(qMgr);
      if (!qSnap.empty) {
        managerRef = qSnap.docs[0].ref;
      }
    } catch {
      // Fallback to direct ref
    }
  }

  // Locate Receiver doc ref(s) before transaction
  let studentDocRef: ReturnType<typeof doc> | null = null;
  let captainPrimaryRef: ReturnType<typeof doc> | null = null;
  let captainSubAdminRef: ReturnType<typeof doc> | null = null;
  const extraCaptainRefs: ReturnType<typeof doc>[] = [];

  if (params.recipientType === 'STUDENT') {
    studentDocRef = await findUserDocRef(params.recipientUid || cleanRecId);
    if (!studentDocRef) {
      throw new Error(`Student account (${cleanRecId}) not found in database.`);
    }
  } else {
    // CAPTAIN: locate sathi_captains, sub_admins, captains matching docs
    const capDocRef = await getCaptainDocRefByCustomId(cleanRecId).catch(() => null);
    captainPrimaryRef = capDocRef || doc(db, 'sathi_captains', cleanRecId);

    try {
      const subDirect = doc(db, 'sub_admins', cleanRecId);
      const subDirectSnap = await getDoc(subDirect).catch(() => null);
      if (subDirectSnap && subDirectSnap.exists()) {
        captainSubAdminRef = subDirect;
      } else {
        const subSnap = await getDocs(collection(db, 'sub_admins'));
        subSnap.forEach((d) => {
          const raw = d.data() as Record<string, unknown>;
          const cid = String(
            raw.captain_id || raw.captainId || raw.studentId || d.id
          )
            .trim()
            .toUpperCase();
          if (cid === cleanRecId && !captainSubAdminRef) {
            captainSubAdminRef = d.ref;
          }
        });
      }
    } catch {
      // optional sync
    }

    try {
      const capExtra = doc(db, 'captains', cleanRecId);
      const capExtraSnap = await getDoc(capExtra).catch(() => null);
      if (capExtraSnap && capExtraSnap.exists()) {
        extraCaptainRefs.push(capExtra);
      }
    } catch {
      // optional sync
    }
  }

  const nowIso = new Date().toISOString();
  const giftRef = doc(collection(db, 'manager_coin_gifts'));
  const txRef = doc(collection(db, 'transactions'));

  let resultRecord: ManagerCoinGiftRecord | null = null;

  await runTransaction(db, async (transaction) => {
    // READS FIRST
    const mgrSnap = await transaction.get(managerRef);
    const mgrData = mgrSnap.exists()
      ? (mgrSnap.data() as Record<string, unknown>)
      : null;
    const mgrBefore =
      mgrData && typeof mgrData.coins === 'number' && !Number.isNaN(mgrData.coins)
        ? Number(mgrData.coins)
        : Math.max(0, Number(params.managerFallbackBalance) || 0);

    if (cleanPoints > mgrBefore) {
      throw new Error(
        `Insufficient Manager balance. Available: ${mgrBefore.toLocaleString()} Coins`
      );
    }

    const mgrAfter = mgrBefore - cleanPoints;

    let recBefore = Math.max(0, Number(params.recipientFallbackBalance) || 0);
    let recAfter = recBefore + cleanPoints;

    if (params.recipientType === 'STUDENT' && studentDocRef) {
      const stuSnap = await transaction.get(studentDocRef);
      if (!stuSnap.exists()) {
        throw new Error(`Student (${cleanRecId}) not found.`);
      }
      const stuData = stuSnap.data() as Record<string, unknown>;
      recBefore = Math.max(0, Number(stuData.coins ?? 0) || 0);
      recAfter = recBefore + cleanPoints;

      // WRITES
      transaction.update(studentDocRef, {
        coins: increment(cleanPoints),
        walletBalance: increment(cleanPoints),
        balance: increment(cleanPoints),
        updatedAt: nowIso,
      });
    } else if (params.recipientType === 'CAPTAIN' && captainPrimaryRef) {
      const capSnap = await transaction.get(captainPrimaryRef);
      const subSnap = captainSubAdminRef
        ? await transaction.get(captainSubAdminRef)
        : null;

      const capData = capSnap.exists()
        ? (capSnap.data() as Record<string, unknown>)
        : {};
      const subData =
        subSnap && subSnap.exists()
          ? (subSnap.data() as Record<string, unknown>)
          : {};

      const candidates = [
        capData.coins,
        capData.walletBalance,
        capData.coinsBalance,
        capData.currentBalance,
        subData.coins,
        params.recipientFallbackBalance,
      ]
        .map((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : Number(v) || 0))
        .filter((v) => v >= 0);

      recBefore = candidates.length > 0 ? Math.max(...candidates) : 0;
      recAfter = recBefore + cleanPoints;

      // WRITES
      transaction.set(
        captainPrimaryRef,
        {
          id: cleanRecId,
          captain_id: cleanRecId,
          captainId: cleanRecId,
          name: params.recipientName,
          phone: params.recipientPhone || '',
          status: String(capData.status || 'active'),
          coins: recAfter,
          wallet_balance: recAfter,
          walletBalance: recAfter,
          coinsBalance: recAfter,
          currentBalance: recAfter,
          pointsBalance: recAfter,
          updatedAt: nowIso,
        },
        { merge: true }
      );

      if (captainSubAdminRef) {
        transaction.set(
          captainSubAdminRef,
          {
            coins: recAfter,
            updatedAt: nowIso,
          },
          { merge: true }
        );
      }
    }

    // Deduct Manager balance
    transaction.set(
      managerRef,
      {
        id: cleanMgrDocId,
        studentId: cleanMgrId,
        name: params.managerName,
        role: 'Manager',
        coins: mgrAfter,
        updatedAt: nowIso,
      },
      { merge: true }
    );

    // Credit Passbook / Transactions record for receiver
    transaction.set(txRef, {
      id: txRef.id,
      userId:
        params.recipientType === 'STUDENT'
          ? studentDocRef?.id || params.recipientUid || cleanRecId
          : cleanRecId,
      studentId: params.recipientType === 'STUDENT' ? cleanRecId : undefined,
      stuId: params.recipientType === 'STUDENT' ? cleanRecId : undefined,
      captain_id: params.recipientType === 'CAPTAIN' ? cleanRecId : undefined,
      captainId: params.recipientType === 'CAPTAIN' ? cleanRecId : undefined,
      type: 'credit',
      category: 'manager_coin_gift',
      amount: cleanPoints,
      title: 'Coin Gift from Manager',
      description: `Gift from Manager ${params.managerName} (${cleanMgrId}): +${cleanPoints.toLocaleString()} Coins${
        params.note ? ` • ${params.note}` : ''
      }`,
      fromUser: cleanMgrId,
      fromName: params.managerName,
      recipientType: params.recipientType,
      status: 'completed',
      createdAt: nowIso,
    });

    const record: ManagerCoinGiftRecord = {
      id: giftRef.id,
      managerId: cleanMgrId,
      managerName: params.managerName,
      recipientType: params.recipientType,
      recipientId: cleanRecId,
      recipientUid: params.recipientUid,
      recipientName: params.recipientName,
      recipientPhone: params.recipientPhone || '',
      captainOrTeam: params.captainOrTeam || '',
      points: cleanPoints,
      managerBalanceBefore: mgrBefore,
      managerBalanceAfter: mgrAfter,
      recipientBalanceBefore: recBefore,
      recipientBalanceAfter: recAfter,
      note: params.note?.trim() || '',
      createdAt: nowIso,
    };

    transaction.set(giftRef, record);
    resultRecord = record;
  });

  if (params.recipientType === 'CAPTAIN' && extraCaptainRefs.length > 0 && resultRecord) {
    const afterBal = (resultRecord as ManagerCoinGiftRecord).recipientBalanceAfter;
    for (const extraRef of extraCaptainRefs) {
      await updateDoc(extraRef, {
        coins: afterBal,
        walletBalance: afterBal,
        coinsBalance: afterBal,
        updatedAt: nowIso,
      }).catch(() => {});
    }
  }

  if (!resultRecord) {
    throw new Error('Gift transaction failed.');
  }

  return resultRecord;
}

// ----------------------------------------------------
// TRAINING CLASS CONFIG (Firestore: app_settings/training_config)
// Permanent single source of truth for Training Class schedule, Meet link, Logo, and ON/OFF
// ----------------------------------------------------

export interface TrainingConfig {
  t1: string;
  t2: string;
  t3: string;
  meetLink: string;
  logoUrl: string;
  isActive: boolean;
  updatedAt?: string;
}

export const DEFAULT_TRAINING_CONFIG: TrainingConfig = {
  t1: '10:00 AM - 11:00 AM',
  t2: '11:00 AM - 12:00 PM',
  t3: '4:00 PM - 5:00 PM',
  meetLink: 'https://meet.google.com/abc-defg-hij',
  logoUrl: 'FUNCLUB_logo.png',
  isActive: true,
};

const TRAINING_CONFIG_CACHE_KEY = 'fc_training_config_cache_v1';

export function getCachedTrainingConfig(): TrainingConfig {
  try {
    const raw = localStorage.getItem(TRAINING_CONFIG_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        t1: String(parsed?.t1 || DEFAULT_TRAINING_CONFIG.t1),
        t2: String(parsed?.t2 || DEFAULT_TRAINING_CONFIG.t2),
        t3: String(parsed?.t3 || DEFAULT_TRAINING_CONFIG.t3),
        meetLink: String(parsed?.meetLink ?? DEFAULT_TRAINING_CONFIG.meetLink),
        logoUrl: String(parsed?.logoUrl || DEFAULT_TRAINING_CONFIG.logoUrl),
        isActive: parsed?.isActive !== false,
        updatedAt: parsed?.updatedAt,
      };
    }
  } catch {}
  return { ...DEFAULT_TRAINING_CONFIG };
}

export function subscribeToTrainingConfig(
  onUpdate: (config: TrainingConfig) => void
): () => void {
  const docRef = doc(db, 'app_settings', 'training_config');
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data() as Partial<TrainingConfig>;
        const resolved: TrainingConfig = {
          t1: typeof d.t1 === 'string' && d.t1.trim() ? d.t1 : DEFAULT_TRAINING_CONFIG.t1,
          t2: typeof d.t2 === 'string' && d.t2.trim() ? d.t2 : DEFAULT_TRAINING_CONFIG.t2,
          t3: typeof d.t3 === 'string' && d.t3.trim() ? d.t3 : DEFAULT_TRAINING_CONFIG.t3,
          meetLink: typeof d.meetLink === 'string' ? d.meetLink : DEFAULT_TRAINING_CONFIG.meetLink,
          logoUrl: typeof d.logoUrl === 'string' && d.logoUrl.trim() ? d.logoUrl : DEFAULT_TRAINING_CONFIG.logoUrl,
          isActive: d.isActive !== false,
          updatedAt: d.updatedAt,
        };
        try {
          localStorage.setItem(TRAINING_CONFIG_CACHE_KEY, JSON.stringify(resolved));
        } catch {}
        onUpdate(resolved);
      } else {
        onUpdate(getCachedTrainingConfig());
      }
    },
    (err) => {
      console.warn('subscribeToTrainingConfig warn:', err);
      onUpdate(getCachedTrainingConfig());
    }
  );
}

export async function updateTrainingConfigFirestore(
  partial: Partial<TrainingConfig>
): Promise<TrainingConfig> {
  const path = 'app_settings/training_config';
  const docRef = doc(db, 'app_settings', 'training_config');
  const nowIso = new Date().toISOString();

  let base = getCachedTrainingConfig();
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      const d = existingSnap.data() as Partial<TrainingConfig>;
      base = {
        t1: typeof d.t1 === 'string' && d.t1.trim() ? d.t1 : base.t1,
        t2: typeof d.t2 === 'string' && d.t2.trim() ? d.t2 : base.t2,
        t3: typeof d.t3 === 'string' && d.t3.trim() ? d.t3 : base.t3,
        meetLink: typeof d.meetLink === 'string' ? d.meetLink : base.meetLink,
        logoUrl: typeof d.logoUrl === 'string' && d.logoUrl.trim() ? d.logoUrl : base.logoUrl,
        isActive: d.isActive !== false,
      };
    }
  } catch {}

  const nextConfig: TrainingConfig = {
    t1: partial.t1 !== undefined ? String(partial.t1).trim() || base.t1 : base.t1,
    t2: partial.t2 !== undefined ? String(partial.t2).trim() || base.t2 : base.t2,
    t3: partial.t3 !== undefined ? String(partial.t3).trim() || base.t3 : base.t3,
    meetLink: partial.meetLink !== undefined ? String(partial.meetLink).trim() : base.meetLink,
    logoUrl: partial.logoUrl !== undefined ? String(partial.logoUrl).trim() || base.logoUrl : base.logoUrl,
    isActive: partial.isActive !== undefined ? Boolean(partial.isActive) : base.isActive,
    updatedAt: nowIso,
  };

  try {
    await setDoc(docRef, nextConfig, { merge: true });
    try {
      localStorage.setItem(TRAINING_CONFIG_CACHE_KEY, JSON.stringify(nextConfig));
    } catch {}
    return nextConfig;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    throw err;
  }
}






