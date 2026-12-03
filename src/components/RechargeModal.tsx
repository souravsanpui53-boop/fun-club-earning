import React, { useState } from 'react';
import { X, Copy, Check, MessageCircle, AlertCircle, Coins } from 'lucide-react';
import { AppSettings, createPaymentRequest } from '../lib/firebase';
import { playSound } from '../lib/sound';

interface RechargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  userPhone: string;
  studentId?: string;
  currentCoins: number;
  settings: AppSettings;
}

export const RechargeModal: React.FC<RechargeModalProps> = ({
  isOpen,
  onClose,
  userId,
  userName,
  userPhone,
  studentId = 'STU-00003',
  currentCoins,
  settings,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<'bkash' | 'nagad' | 'phonepe' | 'upi'>('phonepe');
  const [fiatAmount, setFiatAmount] = useState<number>(100);
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [transactionId, setTransactionId] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  if (!isOpen) return null;

  const rate = settings.depositRate || 10;
  const coinsExpected = Math.round(fiatAmount * rate);

  const getMethodDetails = () => {
    switch (selectedMethod) {
      case 'bkash':
        return { name: 'bKash (Personal)', number: settings.bkashNumber || '01712345678' };
      case 'nagad':
        return { name: 'Nagad (Personal)', number: settings.nagadNumber || '01812345678' };
      case 'phonepe':
      case 'upi':
      default:
        return { name: 'PhonePe / Google Pay UPI', number: settings.phonePeUpi || '7439527089@ybl' };
    }
  };

  const handleCopy = (text: string, key: string) => {
    playSound('coin');
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSubmitRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!accountNumber.trim()) {
      setErrorMsg('Please enter your sender mobile / account number');
      return;
    }
    if (!transactionId.trim()) {
      setErrorMsg('Please enter the Transaction ID / UTR reference');
      return;
    }

    setSubmitting(true);
    try {
      playSound('click');
      const reqId = `dep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await createPaymentRequest({
        id: reqId,
        userId,
        userName,
        userPhone,
        type: 'deposit',
        method: selectedMethod,
        fiatAmount: Number(fiatAmount),
        coins: coinsExpected,
        accountNumber: accountNumber.trim(),
        transactionId: transactionId.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      playSound('jackpot');
      setSubmitted(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit recharge request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppRecharge = () => {
    playSound('click');
    const msg = encodeURIComponent(
      `Hello Admin! I want to recharge coins on my account.\n\nName: ${userName}\nStudent ID: ${studentId}\nPhone: ${userPhone}\nAmount: ${fiatAmount}\nCoins Expected: ${coinsExpected.toLocaleString()} coins`
    );
    window.open(`https://wa.me/917439527089?text=${msg}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white border border-gray-200 rounded-3xl p-5 sm:p-6 shadow-2xl text-black max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#facc15] text-black font-black flex items-center justify-center text-xl shadow-sm border border-yellow-500/20">
              🪙
            </div>
            <div>
              <h2 className="text-lg font-black text-black">Recharge Coins</h2>
              <p className="text-xs text-gray-500 font-medium">Balance: {currentCoins.toLocaleString()} coins</p>
            </div>
          </div>
          <button
            onClick={() => {
              playSound('click');
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 border border-gray-200 flex items-center justify-center text-gray-600 hover:text-black transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 border border-emerald-200 flex items-center justify-center text-3xl">
              ✓
            </div>
            <h3 className="text-xl font-black text-black">Recharge Request Submitted!</h3>
            <p className="text-xs text-gray-600 max-w-xs mx-auto">
              Your recharge request for <span className="font-bold text-black">+{coinsExpected.toLocaleString()} coins</span> has been sent. Admin will verify and approve your coins within minutes!
            </p>
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200 text-[11px] text-gray-600">
              Transaction ID: <span className="font-mono text-black font-bold">{transactionId}</span>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={handleWhatsAppRecharge}
                className="w-full py-3 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-black font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-md border border-yellow-500/20"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Notify Admin on WhatsApp</span>
              </button>
              <button
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs transition cursor-pointer border border-gray-200"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 mt-4">
            {/* WhatsApp Support Option */}
            <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#facc15] text-black flex items-center justify-center font-bold">
                  💬
                </div>
                <div>
                  <h4 className="text-xs font-black text-black">Instant WhatsApp Recharge</h4>
                  <p className="text-[10px] text-gray-600">Message admin for direct coin addition</p>
                </div>
              </div>
              <button
                onClick={handleWhatsAppRecharge}
                className="px-3 py-1.5 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-black font-black text-[11px] transition cursor-pointer shadow-sm border border-yellow-500/20"
              >
                Chat Admin
              </button>
            </div>

            {/* Select Method */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-2">Select Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'phonepe', label: 'UPI / PhonePe', icon: '🇮🇳' },
                  { id: 'bkash', label: 'bKash', icon: '🇧🇩' },
                  { id: 'nagad', label: 'Nagad', icon: '🇧🇩' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedMethod(m.id as any);
                    }}
                    className={`p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                      selectedMethod === m.id
                        ? 'bg-[#facc15]/20 border-[#facc15] text-black font-black shadow-sm ring-1 ring-yellow-400'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-base mb-1">{m.icon}</div>
                    <div className="text-[11px] leading-tight">{m.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Details */}
            <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>Send Money To:</span>
                <span className="font-bold text-black">{getMethodDetails().name}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-gray-200">
                <span className="font-mono text-sm font-bold text-black select-all truncate">
                  {getMethodDetails().number}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(getMethodDetails().number, 'number')}
                  className="px-3 py-1 rounded-lg bg-[#facc15] hover:bg-yellow-400 text-black font-black text-[10px] transition flex items-center gap-1 cursor-pointer shadow-sm"
                >
                  {copiedKey === 'number' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === 'number' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="text-[10px] text-gray-500">
                Exchange Rate: <span className="text-black font-bold">1 Unit = {rate} Coins</span>
              </div>
            </div>

            {/* Recharge Form */}
            <form onSubmit={handleSubmitRecharge} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Recharge Amount (Fiat)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="10"
                    step="10"
                    value={fiatAmount}
                    onChange={(e) => setFiatAmount(Math.max(10, parseInt(e.target.value) || 0))}
                    className="w-full bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 rounded-xl px-3.5 py-2.5 text-sm text-black font-mono focus:outline-none"
                    required
                  />
                  <div className="absolute right-3 top-2.5 text-xs text-black font-bold font-mono">
                    = +{coinsExpected.toLocaleString()} Coins
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Your Sender Account / Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 7439527089 or sender UPI ID"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 rounded-xl px-3.5 py-2.5 text-sm text-black focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Transaction ID / UTR / Reference
                </label>
                <input
                  type="text"
                  placeholder="Enter TrxID / 12-digit UTR"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full bg-white border border-gray-300 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 rounded-xl px-3.5 py-2.5 text-sm text-black font-mono focus:outline-none"
                  required
                />
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-500" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-black font-black text-sm transition cursor-pointer shadow-md disabled:opacity-50 border border-yellow-500/20 active:scale-98"
              >
                {submitting ? 'Submitting...' : `Submit Recharge (+${coinsExpected.toLocaleString()} Coins)`}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
