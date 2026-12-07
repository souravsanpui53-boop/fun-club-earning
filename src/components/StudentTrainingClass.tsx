import React, { useState, useEffect } from 'react';
import { ArrowLeft, GraduationCap, Clock, Radio, Video, Sparkles } from 'lucide-react';
import {
  getCachedTrainingConfig,
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
  subscribeToTrainingConfig,
  TrainingConfig,
} from '../lib/firebase';
import { playSound } from '../lib/sound';

interface StudentTrainingClassProps {
  onBack: () => void;
}

export const StudentTrainingClass: React.FC<StudentTrainingClassProps> = ({ onBack }) => {
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'training-class',
    meetLink: '',
    isLive: false,
  });
  const [trainingConfig, setTrainingConfig] = useState<TrainingConfig>(() =>
    getCachedTrainingConfig()
  );

  useEffect(() => {
    const unsubLive = subscribeToLiveClass('training-class', (record) => {
      setLiveClass(record);
    });
    const unsubTraining = subscribeToTrainingConfig((cfg) => {
      setTrainingConfig(cfg);
    });

    return () => {
      unsubLive();
      unsubTraining();
    };
  }, []);

  const times = {
    t1: trainingConfig.t1,
    t2: trainingConfig.t2,
    t3: trainingConfig.t3,
  };

  const normalizedLink = normalizeMeetUrl(liveClass.meetLink);
  const isClassLive = Boolean(liveClass.isLive && normalizedLink);

  const handleJoinClick = () => {
    playSound('win');
    incrementLiveClassParticipants('training-class');
  };

  if (trainingConfig.isActive === false) {
    return (
      <div className="min-h-screen bg-[#0a0418] text-slate-100 flex flex-col font-sans">
        <div className="sticky top-0 z-40 bg-[#0a0418]/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3.5 flex items-center justify-between shadow-lg">
          <button
            onClick={() => {
              playSound('click');
              onBack();
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-amber-400 font-bold text-xs transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-amber-400" />
            <h1 className="font-extrabold text-sm sm:text-base text-white tracking-wide">
              Student Training Class
            </h1>
          </div>
          <div className="w-16" />
        </div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center space-y-3 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mx-auto text-2xl">
              ⏸️
            </div>
            <h2 className="text-lg font-black text-white">Training Class is Currently OFF</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Admin has turned off the 3 Day Training Period for now. It will reappear when Admin enables it again.
            </p>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              className="mt-2 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer transition"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0418] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950 pb-16">
      {/* Top Header Bar */}
      <div className="sticky top-0 z-40 bg-[#0a0418]/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3.5 flex items-center justify-between shadow-lg">
        <button
          onClick={() => {
            playSound('click');
            onBack();
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-amber-400 font-bold text-xs transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-amber-400" />
          <h1 className="font-extrabold text-sm sm:text-base text-white tracking-wide">
            Student Training Class
          </h1>
        </div>
        <div className="w-16" /> {/* spacer */}
      </div>

      <div className="max-w-2xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Hero Banner Card */}
        <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-amber-950/80 via-slate-900 to-purple-950/60 border border-amber-500/30 shadow-2xl overflow-hidden text-center">
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-500/30 text-xs font-black uppercase tracking-wider mb-3 shadow-sm">
            <span>⚡ FUN CLUB</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white mb-2 tracking-tight">
            3 Day Training Period
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto mb-6 leading-relaxed font-medium">
            Learn how website works, how to work, how to earn.
          </p>

          {isClassLive ? (
            <a
              href={normalizedLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleJoinClick}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#facc15] hover:bg-yellow-400 active:scale-98 text-slate-950 font-black text-sm sm:text-base transition shadow-xl shadow-amber-500/25 inline-flex items-center justify-center gap-2.5 mx-auto cursor-pointer"
            >
              <Radio className="w-5 h-5" />
              <span>Live Now - Join Training Class</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#facc15] text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2.5 mx-auto opacity-45 cursor-not-allowed"
            >
              <Video className="w-5 h-5" />
              <span>Join Class - Waiting for Teacher</span>
            </button>
          )}
        </div>

        {/* Class Time Schedule */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-5 h-5 text-amber-400" />
            <h2 className="font-black text-base sm:text-lg text-white">Class Time Schedule</h2>
          </div>

          <div className="space-y-2.5">
            {/* Morning Batch */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 shadow-lg flex items-center justify-between transition">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center text-xl shadow-md">
                  🌅
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-sm sm:text-base">Morning Batch</h3>
                  <p className="text-xs font-mono text-amber-300 mt-0.5">{times.t1}</p>
                </div>
              </div>
              {isClassLive ? (
                <a
                  href={normalizedLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleJoinClick}
                  className="px-4 py-2 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-slate-950 font-black text-xs transition shadow-md cursor-pointer active:scale-95"
                >
                  Join
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2 rounded-xl bg-[#facc15] text-slate-950 font-black text-xs opacity-45 cursor-not-allowed"
                >
                  Waiting
                </button>
              )}
            </div>

            {/* Day Batch */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 shadow-lg flex items-center justify-between transition">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center text-xl shadow-md">
                  ☀️
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-sm sm:text-base">Day Batch</h3>
                  <p className="text-xs font-mono text-blue-300 mt-0.5">{times.t2}</p>
                </div>
              </div>
              {isClassLive ? (
                <a
                  href={normalizedLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleJoinClick}
                  className="px-4 py-2 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-slate-950 font-black text-xs transition shadow-md cursor-pointer active:scale-95"
                >
                  Join
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2 rounded-xl bg-[#facc15] text-slate-950 font-black text-xs opacity-45 cursor-not-allowed"
                >
                  Waiting
                </button>
              )}
            </div>

            {/* Afternoon Batch */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/50 shadow-lg flex items-center justify-between transition">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center text-xl shadow-md">
                  🌇
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-sm sm:text-base">Afternoon Batch</h3>
                  <p className="text-xs font-mono text-purple-300 mt-0.5">{times.t3}</p>
                </div>
              </div>
              {isClassLive ? (
                <a
                  href={normalizedLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleJoinClick}
                  className="px-4 py-2 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-slate-950 font-black text-xs transition shadow-md cursor-pointer active:scale-95"
                >
                  Join
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-4 py-2 rounded-xl bg-[#facc15] text-slate-950 font-black text-xs opacity-45 cursor-not-allowed"
                >
                  Waiting
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Training Progress */}
        <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <h2 className="font-black text-base sm:text-lg text-white">Training Progress</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col items-center justify-center space-y-1">
              <span className="text-2xl">✅</span>
              <div className="font-extrabold text-white text-xs sm:text-sm">Day 1</div>
              <span className="text-[10px] font-bold text-emerald-400">Completed</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col items-center justify-center space-y-1">
              <span className="text-2xl">2️⃣</span>
              <div className="font-extrabold text-white text-xs sm:text-sm">Day 2</div>
              <span className="text-[10px] font-bold text-amber-400">In Progress</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex flex-col items-center justify-center space-y-1">
              <span className="text-2xl">✔️</span>
              <div className="font-extrabold text-white text-xs sm:text-sm">Day 3</div>
              <span className="text-[10px] font-bold text-blue-400">Open • Ready</span>
            </div>
          </div>
        </div>

        {/* What is this Training For */}
        <div className="space-y-3">
          <h2 className="font-black text-base sm:text-lg text-white">What is this Training For</h2>
          <p className="text-xs text-slate-400 leading-relaxed font-medium">
            Build your skills to navigate, work, and earn on the platform confidently.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/40 shadow-lg flex items-center gap-3.5 transition group">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center text-lg group-hover:scale-105 transition">
                💻
              </div>
              <span className="font-extrabold text-white text-xs sm:text-sm">How website works</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/40 shadow-lg flex items-center gap-3.5 transition group">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/30 flex items-center justify-center text-lg group-hover:scale-105 transition">
                💼
              </div>
              <span className="font-extrabold text-white text-xs sm:text-sm">How to work</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/40 shadow-lg flex items-center gap-3.5 transition group">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-lg group-hover:scale-105 transition">
                💰
              </div>
              <span className="font-extrabold text-white text-xs sm:text-sm">How to earn</span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400/40 shadow-lg flex items-center gap-3.5 transition group">
              <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center text-lg group-hover:scale-105 transition">
                👥
              </div>
              <span className="font-extrabold text-white text-xs sm:text-sm">How to build team</span>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="pt-2">
          {isClassLive ? (
            <a
              href={normalizedLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleJoinClick}
              className="w-full py-4 rounded-2xl bg-[#facc15] hover:bg-yellow-400 active:scale-98 text-slate-950 font-black text-base transition shadow-xl shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-slate-950" />
              <span>Live Now - Start Training</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-4 rounded-2xl bg-[#facc15] text-slate-950 font-black text-base flex items-center justify-center gap-2 opacity-45 cursor-not-allowed"
            >
              <Sparkles className="w-5 h-5 text-slate-950" />
              <span>Join Class - Waiting for Teacher</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

