import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Pencil,
} from "lucide-react";
import {
  addDebit,
  addTransaction,
  createPaymentRequest,
  getCachedAppSettings,
  subscribeToSettings,
  updateUserCoinsFirestore,
} from "../lib/firebase";
import { playSound } from "../lib/sound";

export interface StudentWithdrawalCleanProps {
  available?: number;
  userId?: string;
  userName?: string;
  userPhone?: string;
  studentId?: string;
  depositRate?: number;
  onCoinsDeducted?: (newCoins: number) => void;
  onClose?: () => void;
  onSuccess?: () => void;
}

interface PaymentOption {
  name: "bKash" | "Nagad" | "Rocket" | "PhonePe" | "Google Pay" | "Paytm";
  logoSrc: string;
}

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    name: "bKash",
    logoSrc: "/assets/payments/bkash.png",
  },
  {
    name: "Nagad",
    logoSrc: "/assets/payments/nagad.png",
  },
  {
    name: "Rocket",
    logoSrc: "/assets/payments/rocket.png",
  },
  {
    name: "PhonePe",
    logoSrc: "/assets/payments/phonepe.png",
  },
  {
    name: "Google Pay",
    logoSrc: "/assets/payments/gpay.png",
  },
  {
    name: "Paytm",
    logoSrc: "/assets/payments/paytm.png",
  },
];

const QUICK_AMOUNTS = [1000, 2500, 5000];
const MIN_WITHDRAW_COINS = 1000;

export default function StudentWithdrawalClean({
  available = 0,
  userId,
  userName = "Student",
  userPhone = "",
  studentId,
  onCoinsDeducted,
  onClose,
  onSuccess,
}: StudentWithdrawalCleanProps) {
  const resolvedStudentId =
    studentId ||
    localStorage.getItem("fun_club_student_id") ||
    (userId?.startsWith("STU-") ? userId : "");

  const [coinsInput, setCoinsInput] = useState<string>("1000");
  const [method, setMethod] = useState<string>("");
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [accountHolder, setAccountHolder] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const [withdrawConfig, setWithdrawConfig] = useState(() => {
    const cached = getCachedAppSettings().withdrawConfig;
    if (cached) return cached;
    try {
      const saved = localStorage.getItem("withdrawConfig");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return { enable: true };
  });

  useEffect(() => {
    const unsub = subscribeToSettings((settings) => {
      if (settings.withdrawConfig) {
        setWithdrawConfig(settings.withdrawConfig);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const numericCoins =
    coinsInput.trim() === "" ? 0 : Math.max(0, Math.floor(Number(coinsInput) || 0));
  const takaAmount = Math.floor(numericCoins / 10);
  const isBelowMinimum = numericCoins < MIN_WITHDRAW_COINS;
  const isInsufficientBalance = numericCoins > available;
  const selectedPayment = PAYMENT_OPTIONS.find((item) => item.name === method);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (withdrawConfig && withdrawConfig.enable === false) {
      setError("Withdrawals are currently paused by Admin. Please try again later.");
      return;
    }
    if (isBelowMinimum) {
      setError("Minimum 1000 Coin Required");
      return;
    }
    if (isInsufficientBalance) {
      setError(
        `Insufficient balance. You currently have ${available.toLocaleString()} coins.`
      );
      return;
    }
    if (!method) {
      setError("Please select a payment method.");
      return;
    }
    if (!accountNumber.trim()) {
      setError("Please enter your Account Number.");
      return;
    }
    if (!accountHolder.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setIsSubmitting(true);
    playSound("coin");

    try {
      if (userId) {
        const estimatedFiat = Math.floor(numericCoins / 10);
        const requestId = `wd_${Date.now()}_${Math.random()
          .toString(36)
          .substring(2, 6)}`;
        const remaining = Math.max(0, available - numericCoins);

        if (onCoinsDeducted) {
          onCoinsDeducted(remaining);
        }
        await updateUserCoinsFirestore(userId, remaining);

        const accountName = accountHolder.trim() || userName;
        const phoneNumber = accountNumber.trim() || userPhone;

        await createPaymentRequest({
          id: requestId,
          userId,
          userName,
          userPhone,
          type: "withdraw",
          method: method.toLowerCase() as any,
          fiatAmount: estimatedFiat,
          coins: numericCoins,
          accountNumber: accountNumber.trim(),
          transactionId: `WD-${Date.now().toString().slice(-6)}`,
          status: "pending",
          notes: `Withdrawal to ${accountName}`,
          createdAt: new Date().toISOString(),
        });

        await addTransaction({
          id: `tx_${requestId}`,
          userId,
          stuId: resolvedStudentId,
          type: "debit",
          category: "withdraw",
          amount: numericCoins,
          fiatAmount: estimatedFiat,
          title: `Withdrawal to ${method.toUpperCase()} (Pending Review)`,
          description: `Requested ${estimatedFiat} Taka. Student ID: ${resolvedStudentId}. Account: ${accountName}`,
          status: "pending",
          createdAt: new Date().toISOString(),
        });

        await addDebit(
          userId,
          numericCoins,
          `Withdrawal to ${method.toUpperCase()}`,
          `Requested ${estimatedFiat} Taka. Student ID: ${resolvedStudentId}. Account: ${accountName}`,
          "Pending",
          {
            phoneNumber,
            studentId: resolvedStudentId,
            accountName,
          }
        );
      }

      playSound("win");
      setSuccessMessage(
        `Withdrawal request for ${numericCoins.toLocaleString()} coins (${takaAmount.toLocaleString()} Taka) sent successfully!`
      );
      setTimeout(() => {
        setSuccessMessage(null);
        if (onSuccess) onSuccess();
        else if (onClose) onClose();
      }, 1800);
    } catch (err) {
      console.error(err);
      setError("Failed to send withdrawal request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Go back"
          className="w-11 h-11 -ml-2 rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-100 active:scale-95 transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
          Withdrawal Request
        </h1>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 pb-10">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Top Blue Balance Card + Overlapping Amount Card */}
          <div>
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-3xl px-5 pt-5 pb-10 shadow-md">
              <p className="text-sm font-medium text-blue-100">Total Coin:</p>
              <p className="text-4xl font-extrabold tracking-tight tabular-nums mt-1">
                {available.toLocaleString()}
              </p>
              <p className="text-xs font-medium text-blue-100 mt-2">
                1000 Coin = 100 Taka • Minimum Withdraw 1000 Coin
              </p>
            </div>

            {/* Step 1: Amount Card */}
            <div className="relative z-10 -mt-5 mx-1 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <label
                htmlFor="withdraw-coins-input"
                className="block text-sm font-bold text-slate-800 mb-2.5"
              >
                How Many Coins Do You Want To Withdraw?
              </label>

              <div className="relative flex items-center">
                <input
                  id="withdraw-coins-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={coinsInput}
                  onChange={(e) => {
                    setCoinsInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="1000"
                  className="w-full h-12 pl-4 pr-11 rounded-xl border border-slate-300 bg-white text-slate-900 font-bold text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
                />
                <Pencil className="w-4 h-4 text-slate-400 absolute right-3.5 pointer-events-none" />
              </div>

              {/* Quick Select Buttons */}
              <div className="grid grid-cols-3 gap-2.5 mt-3">
                {QUICK_AMOUNTS.map((amount) => {
                  const isSelected = numericCoins === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => {
                        setCoinsInput(String(amount));
                        if (error) setError(null);
                      }}
                      className={`h-11 rounded-xl font-bold text-sm tabular-nums transition cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200/70"
                      }`}
                    >
                      {amount}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-700">
                  You Will Get:{" "}
                  <span className="font-extrabold text-blue-900 tabular-nums">
                    {takaAmount.toLocaleString()} Taka
                  </span>
                </p>
              </div>

              {isBelowMinimum && (
                <p className="mt-2 text-xs font-semibold text-red-600">
                  Minimum 1000 Coin Required
                </p>
              )}

              {!isBelowMinimum && isInsufficientBalance && (
                <p className="mt-2 text-xs font-semibold text-red-600">
                  Insufficient balance. Available: {available.toLocaleString()} Coin
                </p>
              )}
            </div>
          </div>

          {/* Step 2: Payment Method Dropdown */}
          <div ref={dropdownRef} className="relative">
            <label className="block text-sm font-bold text-slate-900 mb-2">
              Payment Method
            </label>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isDropdownOpen}
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-left flex items-center justify-between gap-3 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition cursor-pointer"
            >
              {selectedPayment ? (
                <span className="flex items-center gap-3 font-semibold text-slate-900 text-sm">
                  <img
                    src={selectedPayment.logoSrc}
                    alt={selectedPayment.name}
                    className="w-8 h-8 rounded-[8px] bg-white object-contain border border-slate-200 flex-shrink-0"
                  />
                  <span>{selectedPayment.name}</span>
                </span>
              ) : (
                <span className="text-sm font-medium text-slate-600">
                  Select Payment Method
                </span>
              )}
              <ChevronDown
                className={`w-5 h-5 text-slate-500 transition-transform ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div
                role="listbox"
                aria-label="Payment Method"
                className="mt-2 w-full bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden divide-y divide-slate-100"
              >
                {PAYMENT_OPTIONS.map((option) => {
                  const isActiveOption = method === option.name;
                  return (
                    <button
                      key={option.name}
                      type="button"
                      role="option"
                      aria-selected={isActiveOption}
                      onClick={() => {
                        setMethod(option.name);
                        setIsDropdownOpen(false);
                        if (error) setError(null);
                      }}
                      className={`w-full min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        isActiveOption
                          ? "bg-blue-50 text-blue-700 font-bold"
                          : "bg-white text-slate-800 hover:bg-slate-50 font-medium"
                      }`}
                    >
                      <span className="flex items-center gap-3 text-sm">
                        <img
                          src={option.logoSrc}
                          alt={option.name}
                          className="w-8 h-8 rounded-[8px] bg-white object-contain border border-slate-200 flex-shrink-0"
                        />
                        <span>{option.name}</span>
                      </span>
                      {isActiveOption && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Account Details */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="withdraw-account-number"
                className="block text-sm font-bold text-slate-900 mb-1.5"
              >
                Account Number
              </label>
              <input
                id="withdraw-account-number"
                type="text"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="01XXXXXXXXX / UPI Number"
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
              />
            </div>

            <div>
              <label
                htmlFor="withdraw-full-name"
                className="block text-sm font-bold text-slate-900 mb-1.5"
              >
                Your Full Name
              </label>
              <input
                id="withdraw-full-name"
                type="text"
                value={accountHolder}
                onChange={(e) => {
                  setAccountHolder(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter your full name"
                className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition"
              />
            </div>

            {/* Yellow Warning Box */}
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-amber-950 leading-relaxed">
                Please check Name and Number twice, wrong details will block payment.
              </p>
            </div>
          </div>

          {/* Error / Success Messages */}
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Step 4: Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || isBelowMinimum || isInsufficientBalance}
            className="w-full h-13 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-base rounded-xl shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? "Sending Withdrawal Request..." : "Send Withdrawal Request"}
          </button>
        </form>
      </main>
    </div>
  );
}
