import React, { useState, useEffect } from "react";
import { getCachedAppSettings, subscribeToSettings, updateSettingsFirestore } from "../lib/firebase";

export interface WithdrawalSystemConfig {
  enable: boolean;
  minWithdrawal: number;
  pendingFee: number;
  feeType: string;
  feeText: string;
  dailyLimit: number;
}

export const DEFAULT_WITHDRAW_CONFIG: WithdrawalSystemConfig = {
  enable: true,
  minWithdrawal: 1000,
  pendingFee: 200,
  feeType: "Fixed",
  feeText: "Pending Fee",
  dailyLimit: 5000,
};

export default function StudentWithdrawalSystem({ onSave }: { onSave?: (config: WithdrawalSystemConfig) => void }) {
  const [config, setConfig] = useState<WithdrawalSystemConfig>(() => {
    const cached = getCachedAppSettings().withdrawConfig;
    if (cached) {
      return { ...DEFAULT_WITHDRAW_CONFIG, ...cached };
    }
    try {
      const saved = localStorage.getItem("withdrawConfig");
      if (saved) {
        return { ...DEFAULT_WITHDRAW_CONFIG, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_WITHDRAW_CONFIG;
  });

  useEffect(() => {
    const unsub = subscribeToSettings((settings) => {
      if (settings.withdrawConfig) {
        const merged = { ...DEFAULT_WITHDRAW_CONFIG, ...settings.withdrawConfig };
        setConfig(merged);
        try {
          localStorage.setItem("withdrawConfig", JSON.stringify(merged));
        } catch {}
      }
    });
    return () => unsub();
  }, []);

  const [savedSuccess, setSavedSuccess] = useState(false);

  const save = async () => {
    localStorage.setItem("withdrawConfig", JSON.stringify(config));
    try {
      await updateSettingsFirestore({
        withdrawConfig: config,
      });
    } catch (err) {
      console.warn("Firestore sync warn:", err);
    }

    if (onSave) {
      onSave(config);
    }
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="bg-[#121a2e] p-5 rounded-2xl border border-gray-800 shadow-xl">
      <h2 className="text-white font-bold flex items-center gap-2.5 text-lg">
        <div className="w-7 h-7 bg-yellow-500 rounded-full flex items-center justify-center shrink-0 shadow-sm">
          <span className="text-black font-black text-sm leading-none">$</span>
        </div>
        <span>Student Withdrawal System</span>
      </h2>
      <p className="text-gray-400 text-xs mt-1">Minimum, pending fee, daily limits</p>

      {/* Enable */}
      <div className="flex justify-between items-center mt-5 p-3 rounded-xl bg-[#0f172a] border border-gray-800">
        <div>
          <span className="text-white font-bold text-sm block">Enable Withdrawal</span>
          <span className="text-xs text-gray-400">Allow students to submit cashout requests</span>
        </div>
        <button
          type="button"
          onClick={() => setConfig({ ...config, enable: !config.enable })}
          className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
            config.enable ? "bg-yellow-500" : "bg-gray-600"
          }`}
        >
          <div
            className={`w-5 h-5 bg-white rounded-full transition-all duration-200 ${
              config.enable ? "ml-6" : "ml-1"
            }`}
          />
        </button>
      </div>

      {/* 1. Minimum */}
      <div className="mt-4">
        <label className="text-gray-300 text-sm bg-gray-700 px-2 py-1 rounded inline-block">
          Minimum Withdrawal Coins
        </label>
        <div className="flex items-center mt-2 bg-[#0f172a] border border-gray-600 rounded-xl px-3 py-2">
          <input
            type="number"
            value={config.minWithdrawal}
            onChange={(e) => setConfig({ ...config, minWithdrawal: Number(e.target.value) })}
            className="bg-transparent text-white w-full outline-none font-bold"
          />
          <span className="text-white font-bold shrink-0 ml-2">Coins</span>
        </div>
      </div>

      {/* 2. Pending Fee */}
      <div className="mt-4">
        <label className="text-white text-sm font-bold">Pending Fee Amount</label>
        <div className="flex items-center mt-2 bg-[#0f172a] border border-gray-600 rounded-xl px-3 py-2">
          <input
            type="number"
            value={config.pendingFee}
            onChange={(e) => setConfig({ ...config, pendingFee: Number(e.target.value) })}
            className="bg-transparent text-white w-full outline-none font-bold"
          />
          <span className="text-white font-bold shrink-0 ml-2">Taka</span>
        </div>
      </div>

      {/* 3. Fee Type */}
      <div className="mt-4">
        <label className="text-white text-sm font-bold">Withdrawal Fee Type</label>
        <div className="mt-2 bg-[#0f172a] border border-gray-600 rounded-xl px-3 py-2 flex justify-between items-center">
          <select
            value={config.feeType}
            onChange={(e) => setConfig({ ...config, feeType: e.target.value })}
            className="bg-transparent text-white w-full outline-none cursor-pointer"
          >
            <option value="Fixed" className="bg-[#0f172a] text-white">Fixed</option>
            <option value="Percentage" className="bg-[#0f172a] text-white">Percentage</option>
          </select>
        </div>
      </div>

      {/* 4. Fee Display Text */}
      <div className="mt-4">
        <label className="text-white text-sm font-bold">Fee Display Text</label>
        <div className="mt-2 bg-[#0f172a] border border-gray-600 rounded-xl px-3 py-2">
          <input
            value={config.feeText}
            onChange={(e) => setConfig({ ...config, feeText: e.target.value })}
            className="bg-transparent text-white w-full outline-none font-bold"
          />
        </div>
      </div>

      {/* 5. Daily Limit */}
      <div className="mt-4">
        <label className="text-white text-sm font-bold">Daily Withdrawal Limit</label>
        <div className="flex items-center mt-2 bg-[#0f172a] border border-gray-600 rounded-xl px-3 py-2">
          <input
            type="number"
            value={config.dailyLimit}
            onChange={(e) => setConfig({ ...config, dailyLimit: Number(e.target.value) })}
            className="bg-transparent text-white w-full outline-none font-bold"
          />
          <span className="text-white font-bold shrink-0 ml-2">Coins</span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-800">
        {savedSuccess ? (
          <span className="text-xs font-bold text-emerald-400">
            ✅ Saved! Pending Fee: {config.pendingFee} Taka
          </span>
        ) : <span />}

        <button
          type="button"
          onClick={save}
          className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-xl transition cursor-pointer active:scale-95 shadow-md flex items-center gap-1.5"
        >
          <span>💾 Save Configuration</span>
        </button>
      </div>
    </div>
  );
}
