import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  X,
  Phone,
  Lock,
  User,
  Gift,
  Eye,
  EyeOff,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import {
  registerNewStudentWithSequentialId,
  activateStudentDirectFirestore,
  ArcadeUser,
} from '../lib/firebase';

const COUNTRY_CODES = [
  { code: '+88', country: 'BD (+88)' },
  { code: '+91', country: 'IN (+91)' },
  { code: '+966', country: 'SA (+966)' },
  { code: '+971', country: 'AE (+971)' },
  { code: '+60', country: 'MY (+60)' },
  { code: '+65', country: 'SG (+65)' },
  { code: '+44', country: 'UK (+44)' },
  { code: '+1', country: 'US (+1)' },
];

interface CreateStudentIdModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultReferrerId?: string;
  welcomeBonus?: number;
  createdByLabel?: string;
  onCreated?: (user: ArcadeUser) => void;
}

export const CreateStudentIdModal: React.FC<CreateStudentIdModalProps> = ({
  isOpen,
  onClose,
  defaultReferrerId = '',
  welcomeBonus = 50,
  createdByLabel = 'Admin / Sub-Admin',
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+88');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [referredBy, setReferredBy] = useState(defaultReferrerId);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdUser, setCreatedUser] = useState<ArcadeUser | null>(null);
  const [copied, setCopied] = useState(false);
  const [activatingNow, setActivatingNow] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setCreatedUser(null);
      setCopied(false);
      setName('');
      setPhone('');
      setPassword('');
      setReferredBy(defaultReferrerId || '');
    }
  }, [isOpen, defaultReferrerId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanPass = password.trim();

    if (!cleanName) {
      setError('Student এর নাম লিখুন।');
      return;
    }
    if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 5) {
      setError('সঠিক ফোন নাম্বার দিন (যেমন: 01815011631)।');
      return;
    }
    if (!cleanPass || cleanPass.length < 4) {
      setError('কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন।');
      return;
    }

    setLoading(true);
    try {
      const user = await registerNewStudentWithSequentialId({
        name: cleanName,
        phone: cleanPhone,
        countryCode,
        password: cleanPass,
        referredBy: referredBy.trim() || undefined,
        welcomeBonus,
        requireReference: false,
      });
      setCreatedUser(user);
      if (onCreated) onCreated(user);
    } catch (err: any) {
      setError(err?.message || 'Student ID তৈরি করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdUser) return;
    const text = `Student Login Details:\nName: ${createdUser.name}\nID (Display): ${createdUser.studentId}\nLogin Phone: ${createdUser.phone}\nPassword: ${createdUser.password}`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const handleActivateNow = async () => {
    if (!createdUser) return;
    setActivatingNow(true);
    setError(null);
    try {
      await activateStudentDirectFirestore(createdUser.uid || createdUser.studentId, createdByLabel);
      setCreatedUser((prev) =>
        prev ? { ...prev, status: 'ACTIVE', isActive: true, isApproved: true } : prev
      );
    } catch (err: any) {
      setError(err?.message || 'Activate করা যায়নি।');
    } finally {
      setActivatingNow(false);
    }
  };

  const handleCreateAnother = () => {
    setCreatedUser(null);
    setError(null);
    setName('');
    setPhone('');
    setPassword('');
    setReferredBy(defaultReferrerId || '');
  };

  return (
    <div
      className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-md bg-[#111827] border border-amber-500/30 rounded-2xl shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-transparent border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Create Student ID</h3>
              <p className="text-xs text-slate-400">
                Created inside {createdByLabel} • Login via Phone &amp; Password
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {createdUser ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-emerald-300 text-sm">
                    Student ID সফলভাবে তৈরি হয়েছে!
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    {createdUser.isActive
                      ? 'Account এখন ACTIVE — Student ফোন নাম্বার ও পাসওয়ার্ড দিয়ে লগইন করতে পারবে।'
                      : 'বর্তমান Status: INACTIVE। স্টুডেন্ট লগইন করার আগে নিচে Activate বাটন চাপুন অথবা Dashboard থেকে Active করুন।'}
                  </p>
                </div>
              </div>

              <div className="bg-black/40 border border-white/10 rounded-xl p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Student Name:</span>
                  <span className="font-bold text-white">{createdUser.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Display ID:</span>
                  <span className="font-black text-amber-400">{createdUser.studentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Login Phone:</span>
                  <span className="font-bold text-emerald-300">{createdUser.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Password:</span>
                  <span className="font-bold text-white">{createdUser.password}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Status:</span>
                  <span
                    className={`font-black text-xs px-2 py-0.5 rounded-full ${
                      createdUser.isActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                    }`}
                  >
                    {createdUser.isActive ? 'ACTIVE' : 'INACTIVE (Pending)'}
                  </span>
                </div>
              </div>

              {!createdUser.isActive && (
                <button
                  type="button"
                  disabled={activatingNow}
                  onClick={handleActivateNow}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{activatingNow ? 'Activating...' : 'Activate Student ID Now'}</span>
                </button>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Copy Login Details'}
                </button>
                <button
                  type="button"
                  onClick={handleCreateAnother}
                  className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition"
                >
                  New ID
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Student Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahim Uddin"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Phone Number (Login ID) *
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="px-2.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code} className="bg-slate-900">
                        {c.country}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      maxLength={15}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^0-9+]/g, ''))}
                      placeholder="01815011631"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                      required
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  ১টি নাম্বার দিয়ে মাত্র ১টি অ্যাকাউন্ট তৈরি করা যাবে।
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter login password"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Referred By ID (Optional)
                </label>
                <div className="relative">
                  <Gift className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={referredBy}
                    onChange={(e) => setReferredBy(e.target.value.toUpperCase())}
                    placeholder="e.g. STU-00001 (Optional)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-black text-sm shadow-lg disabled:opacity-60 transition"
                >
                  {loading ? 'Creating...' : 'Create Student ID'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
