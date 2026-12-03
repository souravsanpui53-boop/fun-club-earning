import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  KeyRound, 
  Eye, 
  EyeOff, 
  Check, 
  X, 
  AlertTriangle, 
  History, 
  LogOut, 
  Sparkles,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { 
  auth, 
  changeAdminPasswordSecure, 
  changeAdminPinSecure,
  validateStrongPassword, 
  subscribeToAdminLogs, 
  AdminLogRecord 
} from '../lib/firebase';

interface AdminPasswordManagerProps {
  currentAdminEmail?: string;
  onLogoutRequired: () => void;
}

export default function AdminPasswordManager({
  currentAdminEmail = '',
  onLogoutRequired,
}: AdminPasswordManagerProps) {
  const [adminEmail, setAdminEmail] = useState<string>(() => {
    return auth.currentUser?.email || localStorage.getItem('fun_club_admin_email') || currentAdminEmail;
  });

  const [oldPassword, setOldPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  const [showOldPass, setShowOldPass] = useState<boolean>(false);
  const [showNewPass, setShowNewPass] = useState<boolean>(false);
  const [showConfirmPass, setShowConfirmPass] = useState<boolean>(false);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Security PIN Change State
  const [pinCurrentPassword, setPinCurrentPassword] = useState<string>('');
  const [newSecurityPin, setNewSecurityPin] = useState<string>('');
  const [confirmSecurityPin, setConfirmSecurityPin] = useState<string>('');
  const [isPinSubmitting, setIsPinSubmitting] = useState<boolean>(false);
  const [pinChangeError, setPinChangeError] = useState<string | null>(null);
  const [pinChangeSuccess, setPinChangeSuccess] = useState<string | null>(null);

  const [auditLogs, setAuditLogs] = useState<AdminLogRecord[]>([]);

  // Real-time audit logs subscription
  useEffect(() => {
    const unsub = subscribeToAdminLogs((logs) => {
      setAuditLogs(logs);
    });
    return () => unsub();
  }, []);

  // Validation rules evaluation
  const validation = validateStrongPassword(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = Boolean(
    oldPassword.trim() &&
    validation.isValid &&
    passwordsMatch &&
    !isSubmitting
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!oldPassword.trim()) {
      setErrorMsg('Please enter your current old password.');
      return;
    }

    if (!validation.isValid) {
      setErrorMsg(`Password requirements not satisfied: ${validation.errors.join(', ')}`);
      return;
    }

    if (!passwordsMatch) {
      setErrorMsg('New password and confirmation password do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Verify old password via Firebase Auth re-authentication
      // 2. Store only with Firebase Auth (NEVER in plain text in Firestore)
      // 3. Enforce strong password
      // 4. Log audit entry in admin_logs
      // 5. Logout from all devices
      // 6. Return 'Password changed securely'
      const result = await changeAdminPasswordSecure({
        adminEmail,
        oldPassword: oldPassword.trim(),
        newPassword: newPassword.trim(),
        changedId: auth.currentUser?.uid || adminEmail
      });

      // Requirement 6: Show success message 'Password changed securely'
      setSuccessMsg(result.message || 'Password changed securely');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Requirement 4: After password change, logout from all devices and require new login
      setTimeout(() => {
        onLogoutRequired();
      }, 2500);
    } catch (err: any) {
      console.error('Password change error:', err);
      setErrorMsg(err?.message || 'Failed to update password. Please check your old password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePinChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinChangeError(null);
    setPinChangeSuccess(null);

    if (!pinCurrentPassword) {
      setPinChangeError('Please enter your current Admin Password.');
      return;
    }
    if (!/^\d{4,6}$/.test(newSecurityPin.trim())) {
      setPinChangeError('New Security PIN must be 4 to 6 numeric digits.');
      return;
    }
    if (newSecurityPin.trim() !== confirmSecurityPin.trim()) {
      setPinChangeError('New PIN and Confirm PIN do not match.');
      return;
    }

    setIsPinSubmitting(true);
    try {
      const res = await changeAdminPinSecure({
        adminEmail,
        currentPassword: pinCurrentPassword,
        newPin: newSecurityPin.trim(),
      });
      setPinChangeSuccess(res.message || 'Security PIN updated securely');
      setPinCurrentPassword('');
      setNewSecurityPin('');
      setConfirmSecurityPin('');
    } catch (err: any) {
      setPinChangeError(err?.message || 'Failed to update Security PIN.');
    } finally {
      setIsPinSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-in fade-in duration-300">
      
      {/* Header Banner */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-amber-500/20">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white font-display flex items-center gap-2">
                <span>Admin Password Manager</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  SUPER SECURE
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Zero plain-text storage • Firebase Auth re-authentication & audit trail
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Strict Auth</span>
            </span>
          </div>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 flex items-start gap-3 animate-in fade-in duration-200">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-sm">{successMsg}</p>
              <p className="text-xs text-emerald-200/80 mt-0.5">
                Logged out from all devices. Redirecting to login in 2 seconds...
              </p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-500/20 border border-rose-500/50 text-rose-300 flex items-start gap-3 animate-in fade-in duration-200">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Password Change Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          
          {/* Admin Email */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Admin Account Email / ID
            </label>
            <input
              type="text"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs sm:text-sm text-slate-300 focus:outline-none focus:border-amber-400/50 transition font-mono"
              placeholder="Enter Admin Email or ID"
              required
            />
          </div>

          {/* 1. Old Password Input (Requirement 1) */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Old Password (Current)</span>
              </label>
              <span className="text-[10px] text-amber-400 font-mono">
                *Verified with Firebase Auth
              </span>
            </div>
            <div className="relative">
              <input
                type={showOldPass ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 pr-11 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400/50 transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowOldPass(!showOldPass)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition cursor-pointer"
              >
                {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 2. New Password Input (Requirement 3) */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPass ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new strong password"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 pr-11 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400/50 transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPass(!showNewPass)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition cursor-pointer"
              >
                {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Requirement 3: Live Strong Password Checklist */}
            <div className="mt-3 p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800/80 space-y-2 text-xs">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Password Strength Requirements:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className={`flex items-center gap-1.5 font-medium ${validation.rules.minLength ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {validation.rules.minLength ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
                  <span>Minimum 8 characters</span>
                </div>
                <div className={`flex items-center gap-1.5 font-medium ${validation.rules.hasUpper ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {validation.rules.hasUpper ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
                  <span>1 Uppercase letter (A-Z)</span>
                </div>
                <div className={`flex items-center gap-1.5 font-medium ${validation.rules.hasLower ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {validation.rules.hasLower ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
                  <span>1 Lowercase letter (a-z)</span>
                </div>
                <div className={`flex items-center gap-1.5 font-medium ${validation.rules.hasNumber ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {validation.rules.hasNumber ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
                  <span>1 Number (0-9)</span>
                </div>
                <div className={`flex items-center gap-1.5 font-medium ${validation.rules.hasSpecial ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {validation.rules.hasSpecial ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
                  <span>1 Special character (!@#$%...)</span>
                </div>
                <div className={`flex items-center gap-1.5 font-medium ${passwordsMatch ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {passwordsMatch ? <Check className="w-3.5 h-3.5 shrink-0" /> : <X className="w-3.5 h-3.5 shrink-0 text-slate-600" />}
                  <span>Passwords match</span>
                </div>
              </div>
            </div>
          </div>

          {/* Confirm New Password */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPass ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 pr-11 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-400/50 transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPass(!showConfirmPass)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition cursor-pointer"
              >
                {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={!canSubmit || isSubmitting}
              className="w-full py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider transition shadow-xl shadow-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Verifying & Updating...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Change Password & Enforce Global Sign Out</span>
                </>
              )}
            </button>
            <p className="text-[10px] text-center text-slate-500 mt-2.5">
              🔒 Note: Passwords and PINs are hashed with salted PBKDF2 / Firebase Auth. Plaintext credentials are never saved.
            </p>
          </div>
        </form>
      </div>

      {/* Security PIN Change Card */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 sm:p-8 shadow-xl space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-500/40 text-purple-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Change Management Security PIN</h3>
              <p className="text-xs text-slate-400">Requires current Admin Password verification</p>
            </div>
          </div>
        </div>

        {pinChangeSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pinChangeSuccess}</span>
          </div>
        )}

        {pinChangeError && (
          <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{pinChangeError}</span>
          </div>
        )}

        <form onSubmit={handlePinChangeSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Current Admin Password
            </label>
            <input
              type="password"
              value={pinCurrentPassword}
              onChange={(e) => {
                setPinCurrentPassword(e.target.value);
                setPinChangeError(null);
              }}
              placeholder="Verify current Admin password"
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white focus:outline-none focus:border-purple-400/60"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                New Security PIN (4–6 digits)
              </label>
              <input
                type="password"
                maxLength={6}
                value={newSecurityPin}
                onChange={(e) => {
                  setNewSecurityPin(e.target.value.replace(/[^0-9]/g, ''));
                  setPinChangeError(null);
                }}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-center text-base font-mono tracking-[0.4em] text-purple-300 focus:outline-none focus:border-purple-400/60"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Confirm New Security PIN
              </label>
              <input
                type="password"
                maxLength={6}
                value={confirmSecurityPin}
                onChange={(e) => {
                  setConfirmSecurityPin(e.target.value.replace(/[^0-9]/g, ''));
                  setPinChangeError(null);
                }}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-center text-base font-mono tracking-[0.4em] text-purple-300 focus:outline-none focus:border-purple-400/60"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPinSubmitting}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg transition cursor-pointer disabled:opacity-50"
          >
            {isPinSubmitting ? 'Updating Security PIN...' : 'Update Management Security PIN'}
          </button>
        </form>
      </div>

      {/* Requirement 5: Security Audit Logs (admin_logs) */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-amber-400" />
            <h3 className="font-extrabold text-sm text-white">
              Security Audit Logs (admin_logs)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {auditLogs.length} Records
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No password change logs recorded yet. Changes will be logged here in real-time.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
            {auditLogs.map((log, idx) => {
              const logDate = log.timestamp ? new Date(log.timestamp) : new Date();
              return (
                <div 
                  key={log.id || idx} 
                  className="p-3 bg-slate-950 rounded-2xl border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white font-mono">{log.adminEmail}</span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        {log.status || 'SUCCESS'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Target ID: <span className="text-amber-300">{log.changedId}</span> • Action: {log.action}
                    </p>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    <span>
                      {logDate.toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
