import React, { useState, useEffect, useRef } from 'react';
import { 
  Menu, 
  Phone, 
  Lock, 
  User, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle,
  CheckCircle,
  X,
  Shield,
  Eye,
  EyeOff,
  UserPlus,
  UserCheck,
  Gift,
  Check,
  GraduationCap,
  Calendar
} from 'lucide-react';
import { COUNTRY_CODES, CountryCodeOption } from '../types';
import { 
  ArcadeUser, 
  SathiCaptain,
  verifySathiCaptainLogin,
  loginAdminWithFirebase,
  sendAdminPasswordResetEmail,
  loginStudentAccount,
  registerNewStudentWithSequentialId,
  normalizeSingleFullPhone,
  fetchUserPublicIp,
  generateBrowserFingerprint,
  checkIpSecurityStatus,
  recordAdminFailedAttempt,
  recordAdminSuccessLogin,
  getAdminAuthStatus,
  hasLocalAdminAuthConfig,
  setupInitialAdminCredentials,
  verifyAdminManagementPin,
  validateStrongPassword,
  verifySubAdminCredentials,
  INVALID_LOGIN_ERROR,
  INVALID_REFERENCE_ERROR,
  STUDENT_ACCOUNT_NOT_FOUND_ERROR,
  STUDENT_WRONG_PASSWORD_ERROR,
  STUDENT_WRONG_NUMBER_ERROR
} from '../lib/firebase';
import { playSound } from '../lib/sound';
import { LogoDisplay } from './BrandLogo';
import bokehBg from '../assets/dark_bokeh_lights.jpg';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import {
  consumeLoginToken,
  hasAvailableLoginToken,
  LOGIN_ERROR_440,
} from '../lib/loginRateLimiter';

export const REFERRAL_STORAGE_KEY = 'funclub_referral_code';

export function extractReferralFromUrl(): string {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const direct =
      searchParams.get('ref') ||
      searchParams.get('referral') ||
      searchParams.get('referrer') ||
      '';
    if (direct.trim()) return direct.trim();

    for (const [k, v] of searchParams.entries()) {
      const lower = k.toLowerCase();
      if ((lower === 'ref' || lower === 'referral' || lower === 'referrer') && v.trim()) {
        return v.trim();
      }
    }

    const hash = window.location.hash || '';
    const qIdx = hash.indexOf('?');
    if (qIdx !== -1) {
      const hashParams = new URLSearchParams(hash.slice(qIdx + 1));
      const fromHash =
        hashParams.get('ref') ||
        hashParams.get('referral') ||
        hashParams.get('referrer') ||
        '';
      if (fromHash.trim()) return fromHash.trim();
    }
  } catch {
    // ignore URL parse errors
  }
  return '';
}

export function getActiveReferralCode(propRef?: string): string {
  const fromUrl = extractReferralFromUrl();
  if (fromUrl) {
    try {
      sessionStorage.setItem(REFERRAL_STORAGE_KEY, fromUrl);
      localStorage.setItem(REFERRAL_STORAGE_KEY, fromUrl);
    } catch {
      // ignore storage errors
    }
    return fromUrl;
  }

  const trimmedProp = String(propRef || '').trim();
  if (trimmedProp) {
    try {
      sessionStorage.setItem(REFERRAL_STORAGE_KEY, trimmedProp);
      localStorage.setItem(REFERRAL_STORAGE_KEY, trimmedProp);
    } catch {
      // ignore storage errors
    }
    return trimmedProp;
  }

  try {
    const fromSession = sessionStorage.getItem(REFERRAL_STORAGE_KEY) || '';
    if (fromSession.trim()) return fromSession.trim();
    const fromLocal = localStorage.getItem(REFERRAL_STORAGE_KEY) || '';
    if (fromLocal.trim()) return fromLocal.trim();
  } catch {
    // ignore storage errors
  }
  return '';
}

export function clearStoredReferralCode(): void {
  try {
    sessionStorage.removeItem(REFERRAL_STORAGE_KEY);
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

interface AuthModalProps {
  isOpen: boolean;
  onStudentLoginSuccess: (user: ArcadeUser) => void;
  onAdminLoginSuccess: (admin: { uid: string; email: string | null; role: 'super_admin' }) => void;
  onSathiCaptainLoginSuccess?: (captain: SathiCaptain) => void;
  onControlLoginSuccess?: (subAdmin: any) => void;
  welcomeBonus?: number;
  onClose?: () => void;
  initialScreen?: 'student' | 'admin' | 'hub' | 'pin_prompt' | 'sathi_captain' | 'sub_admin';
  initialStudentMode?: 'login' | 'signup';
  initialRefId?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onStudentLoginSuccess,
  onAdminLoginSuccess,
  onSathiCaptainLoginSuccess,
  onControlLoginSuccess,
  welcomeBonus = 50,
  onClose,
  initialScreen = 'student',
  initialStudentMode = 'login',
  initialRefId = '',
}) => {
  // Screen mode: 'student', 'admin', 'hub' (Access Hub), 'pin_prompt', 'sathi_captain', or 'sub_admin'
  const [activeScreen, setActiveScreen] = useState<'student' | 'admin' | 'hub' | 'pin_prompt' | 'sathi_captain' | 'sub_admin'>(initialScreen);
  
  // Portal Toggle State (Learner + Promotion + Sub Admin)
  const [isPortalListOpen, setIsPortalListOpen] = useState(false);
  const togglePortal = () => {
    setIsPortalListOpen(prev => {
      const next = !prev;
      const p = document.getElementById("portalList");
      if (p) p.style.display = next ? "block" : "none";
      return next;
    });
  };

  const openSathi = () => {
    setActiveScreen('sathi_captain');
    setSathiCaptainError(null);
  };

  // Sub Admin Form State & Handlers
  const [subAdminRole, setSubAdminRole] = useState('');
  const [subAdminLoginId, setSubAdminLoginId] = useState('');
  const [subAdminPassword, setSubAdminPassword] = useState('');
  const [subAdminError, setSubAdminError] = useState<string | null>(null);
  const [isSubAdminSubmitting, setIsSubAdminSubmitting] = useState(false);

  const openSubAdmin = () => {
    setSubAdminRole('');
    setSubAdminLoginId('');
    setSubAdminPassword('');
    setSubAdminError(null);
    setActiveScreen('sub_admin');
    const el = document.getElementById("subAdmin");
    if (el) el.style.display = "block";
  };

  // Sub Admin Login - Phone OR ID (Never close modal on empty or failed login)
  const loginSub = async () => {
    const roleElem = document.getElementById("roleSelect") as HTMLSelectElement | null;
    const loginIdElem = document.getElementById("loginId") as HTMLInputElement | null;
    const passElem = document.getElementById("pass") as HTMLInputElement | null;

    const role = (roleElem?.value ?? subAdminRole).trim();
    const loginId = (loginIdElem?.value ?? subAdminLoginId).trim();
    const pass = passElem?.value ?? subAdminPassword;

    if (!loginId || !pass) {
      playSound('lose');
      setSubAdminError("Phone ar Password 2 tai dao");
      return;
    }

    if (!role) {
      playSound('lose');
      setSubAdminError("Please Select a Role");
      return;
    }

    const tokenCheck = consumeLoginToken();
    if (!tokenCheck.allowed) {
      playSound('lose');
      setSubAdminError(LOGIN_ERROR_440);
      return;
    }

    setSubAdminError(null);
    setIsSubAdminSubmitting(true);

    try {
      const result = await verifySubAdminCredentials({
        role,
        loginId,
        password: pass,
      });

      if (!result.success || !result.user) {
        playSound('lose');
        setSubAdminError(result.error || INVALID_LOGIN_ERROR);
        return;
      }

      const found = result.user;
      playSound('win');
      try {
        localStorage.setItem("subadmin_user", JSON.stringify(found));
        localStorage.setItem("userRole", role);
      } catch (e) {}

      if (role === 'Sathi Captain' && onSathiCaptainLoginSuccess) {
        onSathiCaptainLoginSuccess({
          id: found.id || found.captainId || found.captain_id || '',
          name: found.name || 'Sathi Captain',
          captain_id: found.captain_id || found.id || '',
          phone: found.phone || loginId,
          status: 'active',
          coins: typeof found.coins === 'number' ? found.coins : 0
        } as any);
        if (onClose) onClose();
      } else if ((role === 'Senior Captain' || role === 'Controller' || role === 'Accountant') && onAdminLoginSuccess) {
        onAdminLoginSuccess({
          uid: found.uid || found.id || 'admin',
          email: found.email || null,
          role: 'super_admin'
        });
        if (onClose) onClose();
      } else if (onControlLoginSuccess) {
        onControlLoginSuccess(found);
        if (onClose) onClose();
      } else {
        setSubAdminError("Role is not configured for dashboard access.");
      }
    } catch (err: any) {
      playSound('lose');
      setSubAdminError(err?.message || INVALID_LOGIN_ERROR);
    } finally {
      setIsSubAdminSubmitting(false);
    }
  };

  useEffect(() => {
    (window as any).openSathi = openSathi;
    (window as any).togglePortal = togglePortal;
    (window as any).openSubAdmin = openSubAdmin;
    (window as any).loginSub = loginSub;
    return () => {
      delete (window as any).openSathi;
      delete (window as any).togglePortal;
      delete (window as any).openSubAdmin;
      delete (window as any).loginSub;
    };
  }, [subAdminRole, subAdminLoginId, subAdminPassword, isPortalListOpen]);

  // Sathi Captain Form State
  const [sathiCaptainId, setSathiCaptainId] = useState('');
  const [sathiCaptainPassword, setSathiCaptainPassword] = useState('');
  const [showSathiCaptainPassword, setShowSathiCaptainPassword] = useState(false);
  const [sathiCaptainError, setSathiCaptainError] = useState<string | null>(null);
  const [isSathiCaptainLoggingIn, setIsSathiCaptainLoggingIn] = useState(false);

  // Security PIN & Admin Setup State for Management Console (Zero hardcoded PIN/Password)
  const [securityPin, setSecurityPin] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [isVerifyingPin, setIsVerifyingPin] = useState<boolean>(false);
  const [pinVerifiedForSession, setPinVerifiedForSession] = useState<boolean>(false);
  const [isAdminConfigured, setIsAdminConfigured] = useState<boolean | null>(() =>
    hasLocalAdminAuthConfig() ? true : null
  );
  const [isAdminAuthLoading, setIsAdminAuthLoading] = useState<boolean>(false);

  // First-Time Admin Setup Form State
  const [setupAdminEmail, setSetupAdminEmail] = useState<string>('');
  const [setupAdminPassword, setSetupAdminPassword] = useState<string>('');
  const [setupAdminConfirmPassword, setSetupAdminConfirmPassword] = useState<string>('');
  const [setupAdminPin, setSetupAdminPin] = useState<string>('');
  const [setupAdminConfirmPin, setSetupAdminConfirmPin] = useState<string>('');
  const [showSetupPass, setShowSetupPass] = useState<boolean>(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupSuccess, setSetupSuccess] = useState<string | null>(null);
  const [isSettingUpAdmin, setIsSettingUpAdmin] = useState<boolean>(false);

  // Admin IP Security State (No Trusted IP bypass, no 72h lockout on wrong password)
  const [userIp, setUserIp] = useState<string>('Detecting IP...');
  const [userFingerprint, setUserFingerprint] = useState<string>('');
  const [isIpBlocked, setIsIpBlocked] = useState<boolean>(false);
  const [ipFailedAttempts, setIpFailedAttempts] = useState<number>(0);
  const [isCheckingIp, setIsCheckingIp] = useState<boolean>(false);

  // Reset PIN verification when modal closes or switches away from admin flow
  useEffect(() => {
    if (!isOpen || (activeScreen !== 'admin' && activeScreen !== 'pin_prompt')) {
      setPinVerifiedForSession(false);
      setSecurityPin('');
      setPinError(null);
    }
  }, [isOpen, activeScreen]);

  // Guard: never allow entering 'admin' login screen unless PIN is verified in-memory
  useEffect(() => {
    if (isOpen && activeScreen === 'admin' && isAdminConfigured === true && !pinVerifiedForSession) {
      setActiveScreen('pin_prompt');
    }
  }, [isOpen, activeScreen, isAdminConfigured, pinVerifiedForSession]);

  // Initialize Admin Auth Config Status & IP Security check on Management Console screens
  useEffect(() => {
    if ((activeScreen === 'admin' || activeScreen === 'pin_prompt') && isOpen) {
      let cancelled = false;
      const initSecurity = async () => {
        setIsCheckingIp(true);
        if (isAdminConfigured === null) {
          setIsAdminAuthLoading(true);
        }
        try {
          const fp = generateBrowserFingerprint();
          if (!cancelled) setUserFingerprint(fp);
          const [ip, configStatus] = await Promise.all([
            fetchUserPublicIp(),
            getAdminAuthStatus(),
          ]);
          if (cancelled) return;
          setUserIp(ip);
          // Once configured, NEVER fall back to Setup again
          if (configStatus.configured || hasLocalAdminAuthConfig()) {
            setIsAdminConfigured(true);
          } else {
            setIsAdminConfigured(false);
          }

          const status = await checkIpSecurityStatus(ip, fp);
          if (cancelled) return;
          setIsIpBlocked(false);
          setIpFailedAttempts(status.failedAttempts);
        } finally {
          if (!cancelled) {
            setIsCheckingIp(false);
            setIsAdminAuthLoading(false);
          }
        }
      };
      initSecurity();
      return () => {
        cancelled = true;
      };
    }
  }, [activeScreen, isOpen]);

  useEffect(() => {
    if (initialScreen) {
      setActiveScreen(initialScreen);
    }
  }, [initialScreen]);

  const [studentMode, setStudentMode] = useState<'login' | 'signup'>(initialStudentMode);
  const [selectedCountry, setSelectedCountry] = useState<CountryCodeOption | null>(null);
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentRefId, setStudentRefId] = useState(() => getActiveReferralCode(initialRefId));
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);

  const [studentError, setStudentError] = useState<string | null>(null);
  const [loginAccountNotFound, setLoginAccountNotFound] = useState(false);
  const [isStudentSubmitting, setIsStudentSubmitting] = useState(false);
  const studentSubmitLockRef = useRef(false);
  const [signupSuccessUser, setSignupSuccessUser] = useState<ArcadeUser | null>(null);
  const [signupSuccessPassword, setSignupSuccessPassword] = useState<string>('');

  const sanitizeLocalPhoneInput = (raw: string, countryCode?: string): string => {
    let val = String(raw || '').trim();
    if (countryCode && val.startsWith(countryCode)) {
      val = val.slice(countryCode.length);
    }
    let digits = val.replace(/\D/g, '');
    // Automatically remove +88 / 880 / 88 at the start so only 01XXXXXXXXX remains
    while (digits.startsWith('88')) {
      digits = digits.slice(2);
    }
    if (countryCode && countryCode !== '+88') {
      const ccDigits = countryCode.replace(/\D/g, '');
      if (ccDigits && digits.startsWith(ccDigits) && digits.length > 10) {
        digits = digits.slice(ccDigits.length);
      }
    }
    return digits.slice(0, 11);
  };

  useEffect(() => {
    if (isOpen) {
      const activeRef = getActiveReferralCode(initialRefId);
      setStudentMode(initialStudentMode);
      setSelectedCountry(null);
      setStudentName('');
      setStudentPhone('');
      setStudentRefId(activeRef);
      setStudentPassword('');
      setSignupSuccessUser(null);
      setSignupSuccessPassword('');
      setLoginAccountNotFound(false);
      setStudentError(null);
      setSubAdminRole('');
      setSubAdminLoginId('');
      setSubAdminPassword('');
      setSubAdminError(null);
    }
  }, [isOpen, initialStudentMode, initialRefId]);

  // Admin Form State (Empty by default, no demo credentials)
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminResetSuccess, setAdminResetSuccess] = useState<string | null>(null);
  const [isAdminResetting, setIsAdminResetting] = useState(false);
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);

  const clearFormErrorOnChange = (setter: React.Dispatch<React.SetStateAction<string | null>>) => {
    setter((prev) => (prev === LOGIN_ERROR_440 && !hasAvailableLoginToken() ? prev : null));
  };

  // Clear admin credentials when opening or switching to admin tab
  useEffect(() => {
    if (activeScreen === 'admin') {
      setAdminIdInput('');
      setAdminPasswordInput('');
      setAdminError((prev) => (prev === LOGIN_ERROR_440 && !hasAvailableLoginToken() ? prev : null));
      setAdminResetSuccess(null);
    }
  }, [activeScreen, isOpen]);

  usePhoneBackLayer(
    'auth-modal-hub-back',
    isOpen && initialScreen === 'hub' && activeScreen !== 'hub',
    () => {
      playSound('click');
      setActiveScreen('hub');
    },
    BACK_PRIORITY.MEDIA
  );

  if (!isOpen) return null;

  // Student Login & Reference-Based Signup Submission
  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (studentSubmitLockRef.current || isStudentSubmitting) return;
    clearFormErrorOnChange(setStudentError);

    const cleanPhone = sanitizeLocalPhoneInput(studentPhone, selectedCountry?.code);

    if (studentMode === 'signup') {
      const cleanName = studentName.trim();
      const cleanRef = studentRefId.trim();

      if (!cleanName) {
        playSound('lose');
        setStudentError('Please enter your full name');
        return;
      }
      if (!selectedCountry) {
        playSound('lose');
        setStudentError('Please select Country');
        return;
      }
      if (selectedCountry.code === '+88' && !/^01\d{9}$/.test(cleanPhone)) {
        playSound('lose');
        setStudentError('Please enter 11-digit number starting with 01 (01XXXXXXXXX)');
        return;
      }
      if (!cleanPhone || cleanPhone.length < 6) {
        playSound('lose');
        setStudentError('Please enter a valid WhatsApp Number');
        return;
      }
      if (!cleanRef) {
        playSound('lose');
        setStudentError(INVALID_REFERENCE_ERROR);
        return;
      }
      if (!studentPassword.trim() || studentPassword.trim().length < 4) {
        playSound('lose');
        setStudentError('Password must be at least 4 characters');
        return;
      }

      studentSubmitLockRef.current = true;
      setStudentError(null);
      setIsStudentSubmitting(true);
      playSound('click');

      try {
        const submittedPassword = studentPassword;
        const createdUser = await registerNewStudentWithSequentialId({
          name: cleanName,
          phone: cleanPhone,
          countryCode: selectedCountry.code,
          password: submittedPassword,
          referredBy: cleanRef,
          welcomeBonus,
          requireReference: true,
        });
        playSound('win');
        setStudentPassword('');
        setSignupSuccessPassword(createdUser.password || submittedPassword);
        setSignupSuccessUser(createdUser);
      } catch (err: any) {
        playSound('lose');
        setStudentError(err?.message || INVALID_REFERENCE_ERROR);
      } finally {
        studentSubmitLockRef.current = false;
        setIsStudentSubmitting(false);
      }
      return;
    }

    // Student Login (Check Firebase Database ONLY - never create an account)
    if (!selectedCountry) {
      playSound('lose');
      setLoginAccountNotFound(false);
      setStudentError('Please select Country');
      return;
    }
    if (selectedCountry.code === '+88' && !/^01\d{9}$/.test(cleanPhone)) {
      playSound('lose');
      setLoginAccountNotFound(false);
      setStudentError(STUDENT_WRONG_NUMBER_ERROR);
      return;
    }
    if (!cleanPhone || cleanPhone.length < 6) {
      playSound('lose');
      setLoginAccountNotFound(false);
      setStudentError(STUDENT_WRONG_NUMBER_ERROR);
      return;
    }

    studentSubmitLockRef.current = true;
    setStudentError(null);
    setLoginAccountNotFound(false);
    setIsStudentSubmitting(true);
    playSound('click');

    try {
      const user = await loginStudentAccount(selectedCountry.code, cleanPhone, studentPassword);
      playSound('win');
      onStudentLoginSuccess(user);
    } catch (err: any) {
      playSound('lose');
      const errMsg = err?.message || STUDENT_WRONG_NUMBER_ERROR;
      setLoginAccountNotFound(errMsg === STUDENT_ACCOUNT_NOT_FOUND_ERROR);
      setStudentError(errMsg);
    } finally {
      studentSubmitLockRef.current = false;
      setIsStudentSubmitting(false);
    }
  };

  // First-Time Admin Setup Submission
  const handleInitialAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    setSetupSuccess(null);

    const cleanEmail = setupAdminEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSetupError('Please enter a valid Admin Gmail / Email address.');
      return;
    }

    const strength = validateStrongPassword(setupAdminPassword);
    if (!strength.isValid) {
      setSetupError(`Password requirement not met: ${strength.errors.join(', ')}`);
      return;
    }

    if (setupAdminPassword !== setupAdminConfirmPassword) {
      setSetupError('Password and Confirm Password do not match.');
      return;
    }

    const cleanPin = setupAdminPin.trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      setSetupError('Security PIN must be 4 to 6 numeric digits.');
      return;
    }

    if (cleanPin !== setupAdminConfirmPin.trim()) {
      setSetupError('Security PIN and Confirm PIN do not match.');
      return;
    }

    setIsSettingUpAdmin(true);
    playSound('click');

    try {
      await setupInitialAdminCredentials({
        email: cleanEmail,
        password: setupAdminPassword,
        pin: cleanPin,
      });

      playSound('win');
      setSetupAdminEmail('');
      setSetupAdminPassword('');
      setSetupAdminConfirmPassword('');
      setSetupAdminPin('');
      setSetupAdminConfirmPin('');
      setIsAdminConfigured(true);
      setPinVerifiedForSession(false);
      setSecurityPin('');
      setPinError(null);
      setSetupSuccess('Admin Gmail, Password & PIN set securely! Enter your PIN to log in.');
      setActiveScreen('pin_prompt');
    } catch (err: any) {
      playSound('lose');
      setSetupError(err?.message || 'Failed to configure Admin credentials.');
    } finally {
      setIsSettingUpAdmin(false);
    }
  };

  // Strict Management Security PIN Verification (Zero hardcoded PIN)
  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFormErrorOnChange(setPinError);

    const cleanPin = securityPin.trim();
    if (!cleanPin) {
      setPinError('Wrong PIN! আবার চেষ্টা করো।');
      playSound('lose');
      return;
    }

    const tokenCheck = consumeLoginToken();
    if (!tokenCheck.allowed) {
      playSound('lose');
      setPinError(LOGIN_ERROR_440);
      return;
    }

    setPinError(null);
    setIsVerifyingPin(true);
    try {
      const result = await verifyAdminManagementPin(cleanPin);
      if (result.valid) {
        playSound('win');
        setPinError(null);
        setSecurityPin('');
        setPinVerifiedForSession(true);
        setActiveScreen('admin');
      } else {
        playSound('lose');
        recordAdminFailedAttempt(userIp, userFingerprint, 'pin_verification')
          .then((attemptRes) => setIpFailedAttempts(attemptRes.failedAttempts))
          .catch(() => {});
        setPinError(result.message || 'Wrong PIN! আবার চেষ্টা করো।');
      }
    } finally {
      setIsVerifyingPin(false);
    }
  };

  // Admin Login Submission with Strict Gmail + Password (Zero Bypass, Wrong Password = Only Red Text)
  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFormErrorOnChange(setAdminError);

    if (!pinVerifiedForSession) {
      setActiveScreen('pin_prompt');
      return;
    }

    const cleanEmail = adminIdInput.trim().toLowerCase();
    const cleanPass = adminPasswordInput;

    if (!cleanEmail || !cleanPass) {
      setAdminError('Please enter both Admin Gmail and Password.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAdminError('Wrong Email! বৈধ Admin Gmail দাও।');
      return;
    }

    const tokenCheck = consumeLoginToken();
    if (!tokenCheck.allowed) {
      playSound('lose');
      setAdminError(LOGIN_ERROR_440);
      return;
    }

    setAdminError(null);
    setIsAdminSubmitting(true);
    playSound('click');

    let isTimedOut = false;
    const timeoutTimer = setTimeout(() => {
      isTimedOut = true;
      setIsAdminSubmitting(false);
      setAdminError('Login timed out. Please try again.');
      playSound('lose');
    }, 5000);

    try {
      const res = await loginAdminWithFirebase(cleanEmail, cleanPass);

      if (isTimedOut) return;
      clearTimeout(timeoutTimer);

      if (!res.success) {
        playSound('lose');
        if (res.notConfigured && !hasLocalAdminAuthConfig()) {
          setIsAdminConfigured(false);
          setActiveScreen('pin_prompt');
          return;
        }
        recordAdminFailedAttempt(userIp, userFingerprint, cleanEmail)
          .then((attemptRes) => setIpFailedAttempts(attemptRes.failedAttempts))
          .catch(() => {});
        setAdminError(res.message || 'Wrong Password! আবার চেষ্টা করো।');
        return;
      }

      // Reset failed attempt counter on verified login (NO IP whitelisting)
      try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500));
        await Promise.race([
          recordAdminSuccessLogin(userIp, userFingerprint, res.email || cleanEmail),
          timeoutPromise
        ]);
        setIpFailedAttempts(0);
        setIsIpBlocked(false);
      } catch {
        // Ignore quota / timeout errors
      }

      setAdminIdInput('');
      setAdminPasswordInput('');
      setPinVerifiedForSession(false);
      playSound('win');
      onAdminLoginSuccess({ uid: res.uid, email: res.email, role: res.role });
    } finally {
      if (!isTimedOut) {
        setIsAdminSubmitting(false);
      }
    }
  };

  // Handle Admin Password Reset Email
  const handleAdminPasswordReset = async () => {
    const cleanId = adminIdInput.trim();
    if (!cleanId) {
      setAdminError('Please enter your Admin Email or ID in the field above first.');
      return;
    }
    setAdminError(null);
    setAdminResetSuccess(null);
    setIsAdminResetting(true);
    playSound('click');

    try {
      const msg = await sendAdminPasswordResetEmail(cleanId);
      playSound('win');
      setAdminResetSuccess(msg);
    } catch (err: any) {
      playSound('lose');
      setAdminError(err?.message || 'Failed to send password reset email.');
    } finally {
      setIsAdminResetting(false);
    }
  };

  // Handle Sathi Captain Login Submit (Phone + Password ONLY)
  const handleSathiCaptainLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFormErrorOnChange(setSathiCaptainError);

    if (!sathiCaptainId.trim() || !sathiCaptainPassword.trim()) {
      setSathiCaptainError('Phone ar Password 2 tai dao');
      return;
    }

    const tokenCheck = consumeLoginToken();
    if (!tokenCheck.allowed) {
      playSound('lose');
      setSathiCaptainError(LOGIN_ERROR_440);
      return;
    }

    setSathiCaptainError(null);
    setIsSathiCaptainLoggingIn(true);
    try {
      playSound('click');
      const res = await verifySathiCaptainLogin(sathiCaptainId, sathiCaptainPassword);
      if (res.success && res.captain) {
        playSound('win');
        if (onSathiCaptainLoginSuccess) {
          onSathiCaptainLoginSuccess(res.captain);
        }
        if (onClose) onClose();
      } else {
        playSound('lose');
        setSathiCaptainError(res.error || INVALID_LOGIN_ERROR);
      }
    } catch {
      playSound('lose');
      setSathiCaptainError(INVALID_LOGIN_ERROR);
    } finally {
      setIsSathiCaptainLoggingIn(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-cover bg-fixed bg-center"
      style={{
        backgroundImage: `url(${bokehBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {activeScreen === 'student' && signupSuccessUser ? (
        (() => {
          const joinDateObj = signupSuccessUser.createdAt
            ? new Date(signupSuccessUser.createdAt)
            : new Date();
          const validDate = isNaN(joinDateObj.getTime()) ? new Date() : joinDateObj;
          const formattedJoinDate = `${String(validDate.getDate()).padStart(2, '0')}/${String(validDate.getMonth() + 1).padStart(2, '0')}/${validDate.getFullYear()}`;
          const formattedSinglePhone = normalizeSingleFullPhone(
            signupSuccessUser.phone,
            signupSuccessUser.countryCode
          );
          const displayPassword = signupSuccessPassword || signupSuccessUser.password || '';

          return (
            <div className="relative w-full max-w-[360px] mx-auto my-auto rounded-[28px] border-2 border-white bg-gradient-to-b from-[#9152f8] via-[#b845d9] to-[#ef42b5] px-5 py-6 text-white shadow-[0_20px_60px_rgba(0,0,0,0.65)] animate-in fade-in zoom-in-95 duration-200">
              {/* Top: Fun Club Logo in White Box */}
              <div className="w-14 h-14 bg-white rounded-md p-1 mx-auto mb-4 shadow-md flex items-center justify-center overflow-hidden">
                <LogoDisplay size="w-full h-full" textSize="text-2xl" />
              </div>

              {/* Title & Student Name */}
              <div className="text-center">
                <h2 className="text-base sm:text-[17px] font-bold text-white tracking-wide">
                  Fun Club Earning Community
                </h2>
                <p className="mt-2 text-lg sm:text-xl font-extrabold text-white leading-tight">
                  {signupSuccessUser.name}
                </p>

                {/* Green Tick + Successful! */}
                <div className="mt-3.5 mb-5 flex items-center justify-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1cc872] flex items-center justify-center shadow-sm">
                    <Check className="w-3.5 h-3.5 text-white stroke-[3.5]" />
                  </span>
                  <span className="text-base font-bold text-white">Successful!</span>
                </div>
              </div>

              {/* Light Transparent Details Box */}
              <div className="rounded-2xl bg-white/12 border border-white/25 px-4 py-4 space-y-3.5 text-xs sm:text-[13px] text-white">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-white/95">
                    <User className="w-4 h-4 shrink-0" />
                    <span>Student ID:</span>
                  </span>
                  <span className="font-semibold text-white text-right">
                    {signupSuccessUser.studentId}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-white/95">
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>Role:</span>
                  </span>
                  <span className="font-semibold text-white text-right">Student</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-white/95">
                    <Calendar className="w-4 h-4 shrink-0" />
                    <span>Join Date:</span>
                  </span>
                  <span className="font-semibold text-white text-right">
                    {formattedJoinDate}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-white/95">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>WhatsApp Number:</span>
                  </span>
                  <span className="font-semibold text-white text-right">
                    {formattedSinglePhone}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 text-white/95">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Password:</span>
                  </span>
                  <span className="font-semibold text-white text-right break-all">
                    {displayPassword}
                  </span>
                </div>
              </div>

              {/* Bottom Big Pink Gradient Button */}
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setSignupSuccessUser(null);
                  setSignupSuccessPassword('');
                  setStudentMode('login');
                  setStudentError(null);
                }}
                className="mt-5 w-full py-3.5 rounded-2xl border border-white/55 bg-gradient-to-r from-[#d272e3]/80 via-[#e879c6]/80 to-[#f070bd]/80 hover:from-[#db82eb] hover:to-[#f482c8] text-white font-extrabold text-sm tracking-wide shadow-[0_6px_20px_rgba(0,0,0,0.2)] flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
              >
                <span>BEST OF LUCK! ✨</span>
              </button>
            </div>
          );
        })()
      ) : (
        /* Slightly transparent card (dynamic width: max-w-lg in Hub mode for 2x2 grid) */
        <div className={`relative w-full ${activeScreen === 'hub' ? 'max-w-lg sm:max-w-xl' : 'max-w-[340px]'} bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 overflow-visible my-auto transition-all duration-300`}>
        
        {/* Glow decoration */}
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* TOP-LEFT CORNER: CLOSE BUTTON IF ONCLOSE PROVIDED */}
        {onClose && (
          <div className="absolute top-4 left-4 z-20">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onClose();
              }}
              className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center border border-slate-700 shadow-md cursor-pointer transition active:scale-95"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TOP-RIGHT CORNER: HAMBURGER MENU (3 LINES) - OPENS ACCESS HUB */}
        <div className="absolute top-4 right-4 z-20">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              if (activeScreen === 'hub') {
                setActiveScreen('student');
              } else {
                setActiveScreen('hub');
              }
            }}
            className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center border border-slate-700 shadow-md cursor-pointer transition active:scale-95"
            title="FUN CLUB Access Hub"
          >
            {activeScreen === 'hub' ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4 stroke-[2.5]" />}
          </button>
        </div>

        {/* ======================================================== */}
        {/* SCREEN 0: NEW SECURE ACCESS HUB DASHBOARD (2x2 GRID)     */}
        {/* ======================================================== */}
        {activeScreen === 'hub' && (
          <div className="animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center mb-5">
              <LogoDisplay size="w-12 h-12" textSize="text-2xl" className="mx-auto mb-2" />
              <h2 className="text-lg sm:text-xl font-black tracking-wide text-white font-display">
                FUN CLUB Access Hub
              </h2>
              <p className="text-xs text-amber-300/90 mt-0.5 font-semibold">
                Select your designated portal to proceed
              </p>
            </div>

            {/* ===== 1. Select Portal এর ভিতরে এখন এই 3টা থাকবে ===== */}
            <div className="mb-3">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  togglePortal();
                }}
                className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-slate-900 border border-amber-500/40 hover:border-amber-400 text-white font-bold text-sm transition-all cursor-pointer shadow-md flex items-center justify-between group active:scale-[0.99]"
                style={{ width: '100%', padding: '14px', borderRadius: '12px', fontWeight: 'bold' }}
              >
                <span>Select Portal ▼</span>
                <span className="text-amber-400 text-xs font-mono">{isPortalListOpen ? '▲ Hide' : '▼ Expand'}</span>
              </button>

              <div
                id="portalList"
                style={{ display: isPortalListOpen ? 'block' : 'none' }}
                className="mt-3 space-y-3 animate-in fade-in duration-200"
              >
                {/* 1. Learner Portal - Login Only */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActiveScreen('student');
                    setStudentError(null);
                  }}
                  className="card w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-slate-900 border border-amber-500/30 hover:border-amber-400 text-left transition-all cursor-pointer group hover:scale-[1.02] active:scale-[0.98] shadow-md flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-lg group-hover:scale-110 transition shrink-0">
                      🎓
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-white group-hover:text-amber-300 transition">
                        Learner Portal
                      </h3>
                      <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                        Student Login &amp; Sign Up • Phone &amp; Password
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1 transition shrink-0" />
                </button>

                {/* 2. Sathi Captain Portal - Phone & Password Login */}
                <div
                  className="card w-full p-3.5 rounded-2xl bg-gradient-to-r from-teal-500/10 via-emerald-500/5 to-slate-900 border border-teal-500/30 hover:border-teal-400 text-left transition-all cursor-pointer group hover:scale-[1.02] active:scale-[0.98] shadow-md flex items-center justify-between"
                  onClick={() => {
                    playSound('click');
                    openSathi();
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/40 text-teal-300 flex items-center justify-center font-bold text-lg group-hover:scale-110 transition shrink-0">
                      🧢
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-white group-hover:text-teal-300 transition">
                        Sathi Captain Portal
                      </h3>
                      <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                        Sathi Captain Login • Phone &amp; Password
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-teal-400 group-hover:translate-x-1 transition shrink-0" />
                </div>
              </div>
            </div>

            {/* ===== 2. Sub Admin ID ডাইরেক্ট ===== */}
            <div
              className="card active mb-3 w-full p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-slate-900 border border-amber-500/30 hover:border-amber-400 text-left transition-all cursor-pointer group hover:scale-[1.02] active:scale-[0.98] shadow-md flex items-center justify-between"
              onClick={() => {
                playSound('click');
                openSubAdmin();
              }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-lg group-hover:scale-110 transition shrink-0">
                  ⭐
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white group-hover:text-amber-300 transition">
                    ⭐ Sub Admin ID
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                    Choose Sub-admin Role • Phone &amp; Password Login
                  </p>
                </div>
              </div>
              <div className="text-amber-400 font-bold group-hover:translate-x-1 transition shrink-0 text-base">→</div>
            </div>

            {/* ===== 3. Management Console - এইটায় হাত দিবে না ===== */}
            {/* যেমন আছে তেমনই থাকবে */}
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setSecurityPin('');
                setPinError(null);
                setActiveScreen('pin_prompt');
              }}
              className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-slate-900 border border-purple-500/30 hover:border-purple-400 text-left transition-all cursor-pointer group hover:scale-[1.02] active:scale-[0.98] shadow-md flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center font-bold text-lg group-hover:scale-110 transition shrink-0">
                  🔒
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white group-hover:text-purple-300 transition flex items-center gap-1.5">
                    <span>Management Console</span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      PIN Protected
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                    Authorized Management Only
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-purple-400 group-hover:translate-x-1 transition shrink-0" />
            </button>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveScreen('student');
                }}
                className="text-xs text-slate-400 hover:text-white font-medium cursor-pointer transition underline underline-offset-2"
              >
                ← Return to Student Login
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SCREEN 0.5: MANAGEMENT PIN VERIFICATION / 1ST-TIME SETUP */}
        {/* ======================================================== */}
        {activeScreen === 'pin_prompt' && (
          <div className="animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 p-[2px] mx-auto mb-3 shadow-lg shadow-purple-500/20">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-purple-400">
                  <Lock className="w-6 h-6" />
                </div>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-wide text-white font-display">
                {isAdminConfigured === false ? 'First-Time Admin Setup' : 'Management Security PIN'}
              </h2>
              <p className="text-xs text-slate-400 mt-1 font-medium">
                {isAdminAuthLoading || isAdminConfigured === null
                  ? 'Verifying security configuration...'
                  : isAdminConfigured === false
                    ? 'Set your permanent Admin Gmail, Password & PIN once'
                    : 'Enter your Security PIN to unlock Admin Login'}
              </p>
            </div>

            {isAdminAuthLoading || isAdminConfigured === null ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
                <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                <span>Checking admin security state...</span>
              </div>
            ) : isAdminConfigured === false ? (
              <form onSubmit={handleInitialAdminSetup} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Admin Gmail / Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="owner@gmail.com"
                    value={setupAdminEmail}
                    autoComplete="off"
                    onChange={(e) => {
                      setSetupAdminEmail(e.target.value);
                      setSetupError(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs sm:text-sm font-mono text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Admin Password (Strong)
                  </label>
                  <div className="relative">
                    <input
                      type={showSetupPass ? 'text' : 'password'}
                      required
                      placeholder="Min 8 chars, A-Z, a-z, 0-9, symbol"
                      value={setupAdminPassword}
                      autoComplete="new-password"
                      onChange={(e) => {
                        setSetupAdminPassword(e.target.value);
                        setSetupError(null);
                      }}
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs sm:text-sm text-white focus:border-purple-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSetupPass(!showSetupPass)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {showSetupPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Confirm Admin Password
                  </label>
                  <input
                    type={showSetupPass ? 'text' : 'password'}
                    required
                    placeholder="Re-enter password"
                    value={setupAdminConfirmPassword}
                    autoComplete="new-password"
                    onChange={(e) => {
                      setSetupAdminConfirmPassword(e.target.value);
                      setSetupError(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs sm:text-sm text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1 uppercase tracking-wider">
                      Security PIN
                    </label>
                    <input
                      type="password"
                      maxLength={6}
                      required
                      placeholder="4-6 digits"
                      value={setupAdminPin}
                      onChange={(e) => {
                        setSetupAdminPin(e.target.value.replace(/[^0-9]/g, ''));
                        setSetupError(null);
                      }}
                      className="w-full text-center text-sm font-mono tracking-[0.25em] py-2.5 rounded-xl bg-slate-950 border border-purple-500/40 text-purple-300 focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1 uppercase tracking-wider">
                      Confirm PIN
                    </label>
                    <input
                      type="password"
                      maxLength={6}
                      required
                      placeholder="Re-enter"
                      value={setupAdminConfirmPin}
                      onChange={(e) => {
                        setSetupAdminConfirmPin(e.target.value.replace(/[^0-9]/g, ''));
                        setSetupError(null);
                      }}
                      className="w-full text-center text-sm font-mono tracking-[0.25em] py-2.5 rounded-xl bg-slate-950 border border-purple-500/40 text-purple-300 focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                </div>

                {setupError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{setupError}</span>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <button
                    type="submit"
                    disabled={isSettingUpAdmin}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg transition active:scale-98 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Shield className="w-4 h-4" />
                    <span>{isSettingUpAdmin ? 'Securing Admin...' : 'Save Admin Credentials'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setActiveScreen('hub');
                      setSetupError(null);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-950/90 text-slate-400 hover:text-slate-200 text-xs font-semibold border border-slate-800 transition cursor-pointer"
                  >
                    ← Back to Access Hub
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePinSubmit} className="space-y-4">
                {setupSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>{setupSuccess}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider text-center">
                    Security PIN
                  </label>
                  <div className="relative max-w-[200px] mx-auto">
                    <input
                      type="password"
                      maxLength={6}
                      autoFocus
                      required
                      disabled={isIpBlocked}
                      placeholder="••••••"
                      value={securityPin}
                      onChange={(e) => {
                        setSecurityPin(e.target.value.replace(/[^0-9]/g, ''));
                        clearFormErrorOnChange(setPinError);
                      }}
                      className="w-full text-center text-xl font-mono tracking-[0.5em] py-2.5 rounded-2xl bg-slate-950 border border-purple-500/50 text-purple-300 focus:border-purple-400 focus:outline-none shadow-inner disabled:opacity-50"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 text-center mt-1">
                    {ipFailedAttempts > 0
                      ? `Failed attempts: ${ipFailedAttempts}/3`
                      : 'Strict cryptographic PIN verification'}
                  </p>
                </div>

                {pinError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 animate-in shake">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{pinError}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <button
                    type="submit"
                    disabled={isVerifyingPin || isIpBlocked}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-sm uppercase tracking-wider shadow-lg transition active:scale-98 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <Shield className="w-4 h-4" />
                    <span>
                      {isIpBlocked
                        ? '🚫 IP BLOCKED'
                        : isVerifyingPin
                          ? 'Verifying PIN...'
                          : 'Verify PIN & Open Console'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setActiveScreen('hub');
                      setPinError(null);
                    }}
                    className="w-full py-2 rounded-xl bg-slate-950/90 text-slate-400 hover:text-slate-200 text-xs font-semibold border border-slate-800 transition cursor-pointer"
                  >
                    ← Back to Access Hub
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* SCREEN 1: STUDENT LOGIN & REFERENCE-BASED SIGNUP */}
        {activeScreen === 'student' && (
          <div>
            {/* Brand Header */}
            <div className="text-center mb-4">
              <LogoDisplay size="w-12 h-12" textSize="text-2xl" className="mx-auto mb-2" />
              <h2 className="text-xl font-black tracking-wider bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 bg-clip-text text-transparent font-display">
                FUN CLUB
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
                {studentMode === 'signup'
                  ? 'Reference-Based Student Sign Up'
                  : 'Student Login • Phone Number & Password'}
              </p>
            </div>

            {/* Login / Sign Up Mode Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-950/90 border border-slate-800 mb-4">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setStudentMode('login');
                  setSelectedCountry(null);
                  setStudentName('');
                  setStudentPhone('');
                  setStudentRefId((prev) => prev || getActiveReferralCode(initialRefId));
                  setStudentPassword('');
                  setStudentError(null);
                  setLoginAccountNotFound(false);
                }}
                className={`py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  studentMode === 'login'
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Student Login</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setStudentMode('signup');
                  setSelectedCountry(null);
                  setStudentName('');
                  setStudentPhone('');
                  setStudentRefId((prev) => prev || getActiveReferralCode(initialRefId));
                  setStudentPassword('');
                  setStudentError(null);
                  setLoginAccountNotFound(false);
                }}
                className={`py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  studentMode === 'signup'
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Student Sign Up</span>
              </button>
            </div>

            {/* Student Login / Reference Signup Form */}
            <form onSubmit={handleStudentSubmit} autoComplete="on" noValidate={studentMode === 'login'} className="space-y-3">
                {studentMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Student Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        name="student_full_name"
                        autoComplete="off"
                        required
                        placeholder="Enter your full name"
                        value={studentName}
                        onChange={(e) => {
                          setStudentName(e.target.value);
                          setStudentError(null);
                        }}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-sm focus:border-emerald-400 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {studentMode === 'signup' ? 'WhatsApp Number' : 'Phone Number'}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative w-32 shrink-0">
                      <select
                        value={selectedCountry ? selectedCountry.code : ''}
                        onChange={(e) => {
                          const found = COUNTRY_CODES.find((c) => c.code === e.target.value) || null;
                          setSelectedCountry(found);
                          setStudentPhone((prev) => sanitizeLocalPhoneInput(prev, found?.code));
                          setStudentError(null);
                          setLoginAccountNotFound(false);
                        }}
                        className="w-full appearance-none pl-2.5 pr-6 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-semibold focus:border-amber-400 focus:outline-none cursor-pointer"
                      >
                        <option value="" className="bg-slate-900 text-slate-400">
                          Select Country
                        </option>
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code} className="bg-slate-900 text-slate-100">
                            {c.flag} {c.code} ({c.country})
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-2 top-3 pointer-events-none text-slate-400 text-xs">
                        ▼
                      </div>
                    </div>

                    <div className="relative flex-1">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="tel"
                        name="username"
                        autoComplete="username"
                        required
                        maxLength={16}
                        placeholder="Enter Phone Number"
                        value={studentPhone}
                        onChange={(e) => {
                          const val = sanitizeLocalPhoneInput(e.target.value, selectedCountry?.code);
                          setStudentPhone(val);
                          setStudentError(null);
                          setLoginAccountNotFound(false);
                        }}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-sm font-mono focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {studentMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-bold text-emerald-300 mb-1">
                      Referred By (Required)
                    </label>
                    <div className="relative">
                      <Gift className="w-4 h-4 text-emerald-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        name="student_referred_by"
                        autoComplete="off"
                        required
                        placeholder="Referrer Phone or Code"
                        value={studentRefId}
                        onChange={(e) => {
                          setStudentRefId(e.target.value);
                          setStudentError(null);
                        }}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/40 text-sm font-mono focus:border-emerald-400 focus:outline-none"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Referred By Sign Up
                    </p>
                  </div>
                )}

                {/* Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showStudentPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      required
                      placeholder="Enter Password"
                      value={studentPassword}
                      onChange={(e) => {
                        setStudentPassword(e.target.value);
                        setStudentError(null);
                        setLoginAccountNotFound(false);
                      }}
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-sm focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStudentPassword(!showStudentPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                      title={showStudentPassword ? "Hide password" : "Show password"}
                    >
                      {showStudentPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {studentMode === 'signup' && studentError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2 animate-in shake">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{studentError}</span>
                  </div>
                )}

                {/* Student Submit Button */}
                <button
                  type="submit"
                  disabled={isStudentSubmitting}
                  className={`w-full py-3 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg transition active:scale-98 cursor-pointer flex items-center justify-center gap-2 mt-4 ${
                    studentMode === 'signup'
                      ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500 hover:from-emerald-300 hover:to-teal-300 text-slate-950'
                      : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950'
                  }`}
                >
                  <span>
                    {isStudentSubmitting
                      ? 'Processing...'
                      : studentMode === 'signup'
                        ? 'SIGN UP'
                        : 'ENTER STUDENT DASHBOARD'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

            {/* Login Error & Go to Sign Up button below the form */}
            {studentMode === 'login' && studentError && (
              <div className="mt-3 space-y-2 animate-in shake">
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/50 text-red-400 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
                  <span>{studentError}</span>
                </div>
                {loginAccountNotFound && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setStudentMode('signup');
                      setSelectedCountry(null);
                      setStudentName('');
                      setStudentPhone('');
                      setStudentRefId((prev) => prev || getActiveReferralCode(initialRefId));
                      setStudentPassword('');
                      setStudentError(null);
                      setLoginAccountNotFound(false);
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Go to Sign Up</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* SCREEN 3: SEPARATE ADMIN LOGIN PAGE */}
        {activeScreen === 'admin' && (
          <div className="animate-in fade-in duration-200">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-600 p-[2px] mx-auto mb-3 shadow-lg shadow-purple-500/20">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-purple-400">
                  <ShieldCheck className="w-6 h-6" />
                </div>
              </div>
              <h2 className="text-xl font-black tracking-wide text-white font-display">
                Admin Control Login
              </h2>
              <p className="text-xs text-slate-400 mt-1 font-medium">
                Authorized operators only • ID & Password required
              </p>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-4">
              {/* IP SECURITY STATUS BADGE (NO Trusted IP bypass) */}
              {isIpBlocked ? (
                <div className="p-3 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-rose-300 text-xs font-black mb-3 flex items-start gap-2.5 animate-in shake">
                  <span className="text-lg leading-none shrink-0">🚫</span>
                  <div>
                    <span className="block font-black text-rose-200 uppercase tracking-wide">IP Blocked ({userIp})</span>
                    <span className="text-[11px] font-medium leading-tight text-rose-300 block mt-0.5">
                      This IP is blocked due to 3 failed attempts. Contact owner.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 text-[11px] font-bold flex items-center justify-between mb-2 font-mono">
                  <span>🌐 IP: {isCheckingIp ? 'Checking...' : userIp}</span>
                  <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.2 rounded ${
                    ipFailedAttempts > 0 
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 font-black' 
                      : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {ipFailedAttempts > 0 ? `Attempts: ${ipFailedAttempts}/3` : 'Strict Auth Active'}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Admin Gmail / Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    disabled={isIpBlocked}
                    placeholder="Enter Admin Gmail (e.g. owner@gmail.com)"
                    value={adminIdInput}
                    autoComplete="off"
                    onChange={(e) => {
                      setAdminIdInput(e.target.value);
                      clearFormErrorOnChange(setAdminError);
                    }}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-sm focus:border-purple-500 focus:outline-none font-mono disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Admin Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    required
                    disabled={isIpBlocked}
                    placeholder="Enter Admin Password"
                    value={adminPasswordInput}
                    autoComplete="new-password"
                    onChange={(e) => {
                      setAdminPasswordInput(e.target.value);
                      clearFormErrorOnChange(setAdminError);
                    }}
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-sm focus:border-purple-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                    title={showAdminPassword ? "Hide password" : "Show password"}
                  >
                    {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={handleAdminPasswordReset}
                    disabled={isAdminResetting || isIpBlocked}
                    className="text-[11px] text-purple-400 hover:text-purple-300 transition cursor-pointer underline underline-offset-2 disabled:opacity-50"
                  >
                    {isAdminResetting ? 'Sending Reset Link...' : 'Forgot Password? Send Reset Link'}
                  </button>
                </div>
              </div>

              {adminResetSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span className="leading-tight">{adminResetSuccess}</span>
                </div>
              )}

              {adminError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/60 text-red-400 text-xs font-bold flex items-center gap-2 animate-in shake">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
                  <span className="leading-tight">{adminError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isAdminSubmitting || isIpBlocked}
                className={`w-full py-3 rounded-2xl text-white font-black text-sm uppercase tracking-wider shadow-lg transition flex items-center justify-center gap-2 mt-4 ${
                  isIpBlocked 
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60' 
                    : 'bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 cursor-pointer active:scale-98'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isIpBlocked 
                    ? '🚫 IP BLOCKED (Access Denied)' 
                    : isAdminSubmitting 
                      ? 'Verifying...' 
                      : 'Login as Admin'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveScreen('student');
                  setAdminError(null);
                }}
                className="w-full py-2 rounded-xl bg-slate-950/90 text-slate-400 hover:text-slate-200 text-xs font-semibold border border-slate-800 transition cursor-pointer"
              >
                ← Back to Student Login
              </button>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* SCREEN 4: SATHI CAPTAIN LOGIN                            */}
        {/* ======================================================== */}
        {activeScreen === 'sathi_captain' && (
          <div className="animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-500 via-emerald-400 to-teal-300 p-[2px] mx-auto mb-2 shadow-lg shadow-teal-500/20">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-teal-300 text-xl font-bold">
                  🧢
                </div>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-wide text-white font-display">
                Sathi Captain Login
              </h2>
              <p className="text-xs text-teal-300/90 mt-0.5 font-medium">
                Sathi Captain Portal • Phone Number &amp; Password
              </p>
            </div>

            <form onSubmit={handleSathiCaptainLoginSubmit} className="space-y-4">
              {/* Phone Number (Login ID) */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Phone Number (ফোন নাম্বার)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    maxLength={15}
                    required
                    placeholder="01815011631"
                    value={sathiCaptainId}
                    onChange={(e) => {
                      setSathiCaptainId(e.target.value.replace(/[^0-9+]/g, ''));
                      clearFormErrorOnChange(setSathiCaptainError);
                    }}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-amber-300 focus:border-teal-400 focus:outline-none tracking-wider"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Password (পাসওয়ার্ড)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showSathiCaptainPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={sathiCaptainPassword}
                    onChange={(e) => setSathiCaptainPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-teal-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSathiCaptainPassword(!showSathiCaptainPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showSathiCaptainPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {sathiCaptainError && (
                <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold animate-in shake flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{sathiCaptainError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSathiCaptainLoggingIn}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-400 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-teal-500/20 transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{isSathiCaptainLoggingIn ? 'Verifying Credentials...' : 'Login as Captain'}</span>
                <ArrowRight className="w-4 h-4 stroke-[3]" />
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveScreen('hub');
                }}
                className="text-xs text-slate-400 hover:text-white font-medium cursor-pointer transition underline underline-offset-2"
              >
                ← Return to Access Hub
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. একদম নিচে, নতুন একটা Page ADD করো - Sub Admin Login     */}
        {/* ======================================================== */}
        <div
          id="subAdmin"
          className="page animate-in fade-in zoom-in-95 duration-200"
          style={{ display: activeScreen === 'sub_admin' ? 'block' : 'none' }}
        >
          <div className="text-center mb-5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center font-bold text-2xl mx-auto mb-2 shadow-lg shadow-amber-500/10">
              ⭐
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-wide text-white font-display">
              Sub Admin Login
            </h2>
            <p className="text-xs text-amber-300/90 mt-0.5 font-semibold">
              Choose Sub-admin Role • Phone &amp; Password Login
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loginSub();
            }}
            autoComplete="on"
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Choose Sub-admin Type
              </label>
              <select
                id="roleSelect"
                value={subAdminRole}
                onChange={(e) => {
                  setSubAdminRole(e.target.value);
                  clearFormErrorOnChange(setSubAdminError);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-400 focus:outline-none"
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
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                id="loginId"
                name="username"
                type="tel"
                maxLength={15}
                autoComplete="username"
                placeholder="Enter Phone Number"
                value={subAdminLoginId}
                onChange={(e) => {
                  setSubAdminLoginId(e.target.value.replace(/[^0-9+]/g, ''));
                  clearFormErrorOnChange(setSubAdminError);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Password
              </label>
              <input
                id="pass"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter Your Password"
                value={subAdminPassword}
                onChange={(e) => {
                  setSubAdminPassword(e.target.value);
                  clearFormErrorOnChange(setSubAdminError);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            {subAdminError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{subAdminError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubAdminSubmitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:opacity-60 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-amber-500/20 transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubAdminSubmitting ? 'Checking...' : 'LOGIN'}
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setSubAdminError(null);
                setActiveScreen('hub');
              }}
              className="text-xs text-slate-400 hover:text-white font-medium cursor-pointer transition underline underline-offset-2"
            >
              ← Return to Access Hub
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
};
