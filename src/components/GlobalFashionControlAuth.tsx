import React, { useState, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { playSound } from '../lib/sound';
import { verifySubAdminCredentials, INVALID_LOGIN_ERROR } from '../lib/firebase';
import {
  consumeLoginToken,
  hasAvailableLoginToken,
  LOGIN_ERROR_440,
} from '../lib/loginRateLimiter';

interface GlobalFashionControlAuthProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
}

export const GlobalFashionControlAuth: React.FC<GlobalFashionControlAuthProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [selectedRole, setSelectedRole] = useState<string>('Global Fashion Control ID');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const clearErrorOnEdit = () => {
    setError((prev) => (prev === LOGIN_ERROR_440 && !hasAvailableLoginToken() ? prev : null));
  };

  useEffect(() => {
    if (isOpen) {
      setError((prev) => (prev === LOGIN_ERROR_440 && !hasAvailableLoginToken() ? prev : null));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const doLogin = async () => {
    playSound('click');
    const cleanPhone = phone.trim();
    const cleanPassword = password;

    if (!cleanPhone || !cleanPassword) {
      playSound('lose');
      setError('Phone ar Password 2 tai dao');
      return;
    }

    const tokenCheck = consumeLoginToken();
    if (!tokenCheck.allowed) {
      playSound('lose');
      setError(LOGIN_ERROR_440);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await verifySubAdminCredentials({
        role: selectedRole,
        loginId: cleanPhone,
        password: cleanPassword,
      });

      if (!res.success || !res.user) {
        playSound('lose');
        setError(res.error || INVALID_LOGIN_ERROR);
        return;
      }

      playSound('win');
      try {
        localStorage.setItem('subadmin_user', JSON.stringify(res.user));
        localStorage.setItem('userRole', selectedRole);
      } catch (e) {}

      onLoginSuccess();
      onClose();
    } catch (err: any) {
      playSound('lose');
      setError(err?.message || INVALID_LOGIN_ERROR);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-[420px] bg-[#151a2a] p-6 sm:p-7 rounded-3xl text-white shadow-2xl border border-slate-800 relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer font-bold"
        >
          ✕
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            doLogin();
          }}
          className="space-y-4"
        >
          <h1 className="text-2xl font-extrabold text-center tracking-wide font-display mt-2">
            GLOBAL FASHION
          </h1>
          <p className="text-center text-[#9aa0b0] text-sm mb-6">
            Phone &amp; Password Login
          </p>

          <div>
            <label className="block text-sm text-[#cbd0dc] mb-1.5 font-bold">
              Select a role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                clearErrorOnEdit();
              }}
              className="w-full p-3.5 rounded-xl border border-slate-700 bg-[#0b0e18] text-white text-sm outline-none focus:border-[#d92a6a]"
            >
              <option>Sathi Captain</option>
              <option>Senior Captain</option>
              <option>Teacher</option>
              <option>Manager</option>
              <option>Controller</option>
              <option>Accountant</option>
              <option>Help Line</option>
              <option>Global Fashion Control ID</option>
              <option>Wholesale ID</option>
              <option>Wholesale Controller ID</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-[#cbd0dc] mb-1.5 font-bold">
              Phone Number
            </label>
            <input
              type="tel"
              maxLength={15}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/[^0-9+]/g, ''));
                clearErrorOnEdit();
              }}
              placeholder="01815011631"
              className="w-full p-3.5 rounded-xl border border-slate-700 bg-[#0b0e18] text-white text-sm outline-none focus:border-[#d92a6a]"
            />
          </div>

          <div>
            <label className="block text-sm text-[#cbd0dc] mb-1.5 font-bold">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearErrorOnEdit();
              }}
              placeholder="Enter password"
              className="w-full p-3.5 rounded-xl border border-slate-700 bg-[#0b0e18] text-white text-sm outline-none focus:border-[#d92a6a]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 border-none rounded-xl bg-[#d92a6a] hover:bg-[#c2245d] disabled:opacity-60 text-white text-base font-bold mt-5 cursor-pointer shadow-lg active:scale-98 transition"
          >
            {isSubmitting ? 'Checking...' : 'LOGIN / ভিতরে ঢুকুন'}
          </button>

          <p className="text-center text-[#777] text-xs mt-4">
            RULE: Global Fashion Control ID - Limit 2 ta, Unlimited Na
          </p>
        </form>

      </div>
    </div>
  );
};

