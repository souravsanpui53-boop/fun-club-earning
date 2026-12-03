import React, { useState, useEffect } from 'react';
import { X, Award, Sparkles, Radio } from 'lucide-react';
import confetti from 'canvas-confetti';
import { playSound } from '../lib/sound';
import {
  incrementLiveClassParticipants,
  LiveClassRecord,
  normalizeMeetUrl,
  subscribeToLiveClass,
} from '../lib/firebase';
import {
  ArabicLevelItem,
  ArabicQuestionItem,
  applyPhotoCacheBust,
  getLocalArabicLevels,
  getLocalQuizBank,
  getLocalSeasonPhoto,
  getLocalSeasonPhotoTimestamp,
  subscribeToArabicLevels,
  subscribeToArabicQuizBank,
  subscribeToArabicSeasonPhoto,
  toBanglaNumber,
} from '../lib/arabicCourse';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface ArabicLanguageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardCoins?: (amount: number, reason: string) => void;
  studentId?: string;
}

export const ArabicLanguageModal: React.FC<ArabicLanguageModalProps> = ({
  isOpen,
  onClose,
  onRewardCoins,
  studentId,
}) => {
  // Levels & level photo synced live from Firestore
  const [levels, setLevels] = useState<ArabicLevelItem[]>(getLocalArabicLevels);
  const [questionBank, setQuestionBank] = useState<ArabicQuestionItem[]>(() => getLocalQuizBank(1));
  const [seasonPhoto, setSeasonPhoto] = useState<string>(() => getLocalSeasonPhoto(1, 0));
  const [seasonPhotoVersion, setSeasonPhotoVersion] = useState<number>(() =>
    getLocalSeasonPhotoTimestamp(1, 0)
  );

  // Screens: 'home' | 'levels' | 'levelDetail' | 'seasonDetail'
  const [screen, setScreen] = useState<'home' | 'levels' | 'levelDetail' | 'seasonDetail'>('home');
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [currentSeasonIndex, setCurrentSeasonIndex] = useState<number>(0);
  const [isPhotoViewerOpen, setIsPhotoViewerOpen] = useState<boolean>(false);

  // Student ID
  const [userId] = useState<string>(() => {
    if (studentId && studentId.trim()) return studentId.trim();
    try {
      let uid = localStorage.getItem('userId');
      if (!uid) {
        uid = 'FC' + Math.floor(Math.random() * 100000);
        localStorage.setItem('userId', uid);
      }
      return uid;
    } catch {
      return 'FC' + Math.floor(Math.random() * 100000);
    }
  });

  const unlockedStorageKey = `unlocked_${userId}`;

  // Unlocked level state
  const [unlocked, setUnlocked] = useState<number>(() => {
    try {
      const perUser = localStorage.getItem(unlockedStorageKey);
      const legacy = localStorage.getItem('unlocked');
      return parseInt(perUser || legacy || '1', 10);
    } catch {
      return 1;
    }
  });

  // Quiz States
  const [isQuizActive, setIsQuizActive] = useState<boolean>(false);
  const [quizQuestions, setQuizQuestions] = useState<ArabicQuestionItem[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState<number>(0);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizAttempt, setQuizAttempt] = useState<number>(1);
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState<boolean>(false);
  const [showCertificate, setShowCertificate] = useState<boolean>(false);
  const [liveClass, setLiveClass] = useState<LiveClassRecord>({
    classId: 'arabic-language',
    meetLink: '',
    isLive: false,
  });

  // Subscribe to Arabic Language live class Meet link
  useEffect(() => {
    if (!isOpen) return;
    const unsubLive = subscribeToLiveClass('arabic-language', (record) => {
      setLiveClass(record);
    });
    return () => unsubLive();
  }, [isOpen]);

  // Subscribe to Admin's level & season updates
  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToArabicLevels((remoteLevels) => {
      setLevels(remoteLevels);
    });
    return () => unsub();
  }, [isOpen]);

  // Subscribe to the active level's quiz bank
  useEffect(() => {
    if (!isOpen) return;
    const unsubQuiz = subscribeToArabicQuizBank(currentLevel, (qs) => {
      setQuestionBank(qs);
    });
    return () => {
      unsubQuiz();
    };
  }, [isOpen, currentLevel]);

  // Subscribe strictly to the active season's photo (PER-SEASON, never shared across seasons)
  useEffect(() => {
    if (!isOpen) return;
    setSeasonPhoto(getLocalSeasonPhoto(currentLevel, currentSeasonIndex));
    setSeasonPhotoVersion(getLocalSeasonPhotoTimestamp(currentLevel, currentSeasonIndex));
    const unsubPhoto = subscribeToArabicSeasonPhoto(
      currentLevel,
      currentSeasonIndex,
      (photoUrl, updatedAt) => {
        setSeasonPhoto(photoUrl);
        setSeasonPhotoVersion(updatedAt || Date.now());
      }
    );
    return () => {
      unsubPhoto();
    };
  }, [isOpen, currentLevel, currentSeasonIndex]);

  useEffect(() => {
    if (isOpen) {
      setIsQuizActive(false);
      setIsPhotoViewerOpen(false);
    }
  }, [isOpen]);

  usePhoneBackLayer(
    'arabic-screen',
    isOpen && screen !== 'home',
    () => {
      playSound('click');
      if (screen === 'seasonDetail') {
        setScreen('levelDetail');
      } else if (screen === 'levelDetail') {
        setIsQuizActive(false);
        setScreen('levels');
      } else {
        setScreen('home');
      }
    },
    BACK_PRIORITY.CHECKOUT
  );

  usePhoneBackLayer(
    'arabic-quiz',
    isOpen && screen === 'levelDetail' && isQuizActive,
    () => {
      playSound('click');
      setIsQuizActive(false);
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'arabic-photo',
    isOpen && isPhotoViewerOpen,
    () => {
      playSound('click');
      setIsPhotoViewerOpen(false);
    },
    BACK_PRIORITY.MEDIA
  );

  usePhoneBackLayer(
    'arabic-cert',
    isOpen && showCertificate,
    () => {
      playSound('click');
      setShowCertificate(false);
    },
    BACK_PRIORITY.MEDIA
  );

  if (!isOpen) return null;

  // Speak Arabic helper
  const handleSpeakArabic = (text: string) => {
    playSound('click');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        utterance.rate = 0.85;
        window.speechSynthesis.speak(utterance);
      } catch {
        playSound('reel');
      }
    }
  };

  // Level selector
  const handleOpenLevel = (id: number) => {
    if (id > unlocked) {
      playSound('lose');
      alert('আগের লেভেল শেষ না করলে এইটা খুলবে না বস');
      return;
    }
    playSound('click');
    setCurrentLevel(id);
    setCurrentSeasonIndex(0);
    setQuestionBank(getLocalQuizBank(id));
    setSeasonPhoto(getLocalSeasonPhoto(id, 0));
    setSeasonPhotoVersion(getLocalSeasonPhotoTimestamp(id, 0));
    setIsQuizActive(false);
    setScreen('levelDetail');
  };

  const handleOpenSeason = (seasonIdx: number) => {
    playSound('click');
    setCurrentSeasonIndex(seasonIdx);
    setSeasonPhoto(getLocalSeasonPhoto(currentLevel, seasonIdx));
    setSeasonPhotoVersion(getLocalSeasonPhotoTimestamp(currentLevel, seasonIdx));
    setIsPhotoViewerOpen(false);
    setScreen('seasonDetail');
  };

  // Photo Viewer handlers (strictly PER-SEASON: seasons[currentSeasonIndex].photo)
  const activeLevel = levels.find((x) => x.id === currentLevel) || levels[0];
  const activeSeason = activeLevel.seasons[currentSeasonIndex] || activeLevel.seasons[0];
  const rawSeasonPhoto = seasonPhoto || activeSeason?.photo || '';
  const sanitizedSeasonPhoto =
    rawSeasonPhoto && !rawSeasonPhoto.startsWith('data:image/svg') ? rawSeasonPhoto : '';
  const currentPhotoSrc = applyPhotoCacheBust(sanitizedSeasonPhoto, seasonPhotoVersion);

  const handleOpenPhoto = () => {
    playSound('click');
    setSeasonPhotoVersion(Date.now());
    setIsPhotoViewerOpen(true);
  };

  const savePhotoToGallery = async () => {
    if (!currentPhotoSrc) {
      alert('Ei season er photo ekhono deya hoy nai');
      return;
    }
    playSound('coin');
    try {
      const res = await fetch(currentPhotoSrc);
      let blob = await res.blob();
      if (blob.type.includes('svg') || blob.type !== 'image/jpeg') {
        const img = new Image();
        img.src = currentPhotoSrc;
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Image load failed'));
        });
        const canvas = document.createElement('canvas');
        canvas.width = img.width || 1200;
        canvas.height = img.height || 1600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          const converted = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95)
          );
          if (converted) {
            blob = converted;
          }
        }
      }
      const fileName = `Level${currentLevel}-Season${currentSeasonIndex + 1}-Horof.jpg`;
      const shareTitle =
        currentLevel === 1 && currentSeasonIndex === 0
          ? 'Level 1 - Season 1 - Arabic Horof'
          : `Level ${currentLevel} - Season ${currentSeasonIndex + 1} - Arabic Horof`;
      const shareText =
        currentLevel === 1 && currentSeasonIndex === 0
          ? "SOURAV's Arabic Family - 28 Ti Arabic Horof"
          : `${activeSeason?.title || activeLevel.title} - ${activeLevel.desc}`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text: shareText,
        });
        alert(
          '✅ Share sheet khuleche! Ekhon "Save to Gallery / Save Image" select koro, tahole gallery te save hoye jabe.'
        );
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        alert('✅ Photo download hoye geche! Notification theke khule Save to Gallery koro.');
      }
    } catch {
      alert('Share cancel korecho. Abar Save chaple hobe.');
    }
  };

  // Start Quiz with seeded PRNG (unique to userId, currentLevel, attempt)
  const handleStartQuiz = () => {
    playSound('click');
    const bank = questionBank.length >= 5 ? questionBank : getLocalQuizBank(currentLevel);

    if (bank.length < 5) {
      alert('বস এখনো এই লেভেলের PDF আপলোড করেনি।');
      return;
    }

    const seed = `${userId}_L${currentLevel}_try${quizAttempt}_${Date.now()}`;
    let x = 0;
    for (let i = 0; i < seed.length; i++) {
      x += seed.charCodeAt(i) * (i + 1);
    }
    const rand = () => {
      x = (x * 9301 + 49297) % 233280;
      return x / 233280;
    };

    const preparedQuestions = [...bank]
      .sort(() => rand() - 0.5)
      .slice(0, 5)
      .map((q) => {
        if (!q.options || q.options.length < 2) {
          const distractors = bank
            .filter((o) => o.correct !== q.correct)
            .map((o) => o.correct)
            .sort(() => rand() - 0.5)
            .slice(0, 3);
          const opts = [...distractors, q.correct].sort(() => rand() - 0.5);
          return {
            ...q,
            options: opts,
            answerIndex: opts.indexOf(q.correct),
          };
        }
        return q;
      });

    setQuizQuestions(preparedQuestions);
    setCurrentQIndex(0);
    setQuizScore(0);
    setSelectedAnswerIndex(null);
    setIsAnswerChecked(false);
    setIsQuizActive(true);
  };

  const handleCheckAnswer = (optIndex: number) => {
    if (isAnswerChecked) return;
    const currentQ = quizQuestions[currentQIndex];
    setSelectedAnswerIndex(optIndex);
    setIsAnswerChecked(true);

    if (optIndex === currentQ.answerIndex) {
      playSound('coin');
      setQuizScore((prev) => prev + 1);
    } else {
      playSound('lose');
    }
  };

  const handleNextQuestion = () => {
    playSound('click');
    if (currentQIndex < 4) {
      setCurrentQIndex((prev) => prev + 1);
      setSelectedAnswerIndex(null);
      setIsAnswerChecked(false);
    } else {
      const finalScore = quizScore;
      if (finalScore >= 3) {
        playSound('jackpot');
        confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
        alert(`🎉 পাশ! তুমি ${finalScore}/5 পেয়েছো। Next Level খুলে গেছে!`);

        if (currentLevel === unlocked && unlocked < 5) {
          const newUnlocked = unlocked + 1;
          setUnlocked(newUnlocked);
          try {
            localStorage.setItem(unlockedStorageKey, newUnlocked.toString());
            localStorage.setItem('unlocked', newUnlocked.toString());
          } catch {}
        }

        if (onRewardCoins) {
          onRewardCoins(100, `Arabic Language Level ${currentLevel} Quiz Pass (+100 Coins)`);
        }

        if (currentLevel === 4) {
          setShowCertificate(true);
          alert('🏆 তুমি সব লেভেল শেষ করেছো! সার্টিফিকেট পাবে!');
        }

        setIsQuizActive(false);
        setScreen('levels');
      } else {
        playSound('lose');
        alert(
          `❌ ফেল। তুমি ${finalScore}/5 পেয়েছো। সঠিক উত্তর দেখে নিয়েছো, এবার আবার নতুন ৫টা প্রশ্ন আসবে।`
        );
        setQuizAttempt((prev) => prev + 1);
        setIsQuizActive(false);
        setTimeout(() => {
          handleStartQuiz();
        }, 250);
      }
    }
  };

  const studyLevels = levels.slice(0, 4);
  const certificateLevel = levels[4];
  const activeSeasonItems = activeSeason?.studyItems || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-[#0a1030] text-white rounded-3xl p-4 sm:p-6 shadow-2xl border border-slate-800/90 max-h-[94vh] flex flex-col overflow-hidden"
        style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
      >
        {/* Glow Accents */}
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Topbar */}
        <div className="topbar flex items-center justify-between pb-3 mb-2 border-b border-slate-800/80 relative z-10">
          <div className="flex items-center gap-2">
            <b className="text-sm sm:text-base font-extrabold text-white">Fun Club Family</b>
            <span className="text-[11px] bg-[#ffc800] text-black px-2.5 py-0.5 rounded-full font-extrabold">
              👤 STUDENT • {userId}
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition shadow-md"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {/* ========================================================
              SCREEN 1: HOME
             ======================================================== */}
          {screen === 'home' && (
            <div id="home" className="space-y-4 pt-1">
              <div
                className="card bg-[#1a2347] rounded-[18px] p-[16px] mb-[12px] cursor-pointer hover:border hover:border-sky-400/50 transition-all shadow-xl"
                onClick={() => {
                  playSound('click');
                  setScreen('levels');
                }}
              >
                <span className="badge text-[12px] bg-[#00c2ff] text-black px-[10px] py-[3px] rounded-[20px] font-bold inline-block mb-1">
                  LANGUAGE • 4 Levels
                </span>
                <h2 className="text-[19px] font-bold text-white leading-tight my-[6px]">
                  Arabic Language - Fun Club Family
                </h2>
                <p className="text-[13px] text-white/70 font-normal">
                  Conversational & Quranic Arabic
                </p>
                <button
                  className="yellow w-full bg-[#ffc800] text-black border-none p-[13px] rounded-[12px] text-[15px] font-extrabold cursor-pointer mt-[10px] hover:bg-[#ffcf1a] active:scale-98 transition shadow-lg flex items-center justify-center gap-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    playSound('click');
                    setScreen('levels');
                  }}
                >
                  Start Learning Lesson 1 →
                </button>
              </div>

              {/* Realtime Live Class Join CTA for Arabic Language */}
              {Boolean(liveClass.isLive && normalizeMeetUrl(liveClass.meetLink)) ? (
                <a
                  href={normalizeMeetUrl(liveClass.meetLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    playSound('win');
                    incrementLiveClassParticipants('arabic-language');
                  }}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#D4AF37] via-[#F2D57E] to-[#D4AF37] text-[#070B18] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_0_24px_rgba(212,175,55,0.6)] hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
                >
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-800 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-900" />
                  </span>
                  <Radio className="w-4 h-4" />
                  <span>Live Now - Join Arabic Class</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 px-4 rounded-2xl bg-[#1a2347] border border-slate-700/70 text-slate-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 opacity-50 cursor-not-allowed"
                >
                  <Radio className="w-4 h-4" />
                  <span>Join Class - Waiting for Teacher</span>
                </button>
              )}

              <div className="p-4 rounded-2xl bg-[#1a2347]/80 border border-slate-700/60 text-xs text-slate-300 space-y-2">
                <div className="flex items-center gap-2 text-sky-300 font-bold">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  <span>৪টি ধাপে আরবি ভাষা শিক্ষা ও সার্টিফিকেট:</span>
                </div>
                <div className="space-y-1 text-[12px] text-slate-300/90">
                  {studyLevels.map((lvl) => (
                    <p key={lvl.id}>
                      • <strong>Level {lvl.id}:</strong> {lvl.title.replace(/^LEVEL \d+ - /i, '')}
                    </p>
                  ))}
                  {certificateLevel && (
                    <p>
                      • <strong>Level 5:</strong> {certificateLevel.desc}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================
              SCREEN 2: STUDENT 4 LEVELS LIST
             ======================================================== */}
          {screen === 'levels' && (
            <div id="levels" className="space-y-3 pt-1">
              <span
                className="back cursor-pointer text-[20px] mb-[10px] inline-flex items-center gap-1 text-slate-300 hover:text-white transition"
                onClick={() => {
                  playSound('click');
                  setScreen('home');
                }}
              >
                ← Back
              </span>

              <h2 className="text-[19px] font-bold text-white leading-tight mb-[12px]">
                Arabic Language - Fun Club Family<br />
                <span className="text-[13px] text-[#7dd3ff] font-medium">মোট ৪টা লেভেল</span>
              </h2>

              <div id="levelList" className="space-y-3">
                {studyLevels.map((L) => {
                  const isDone = L.id < unlocked;
                  const isOpen = L.id <= unlocked;
                  const st = isDone ? '✅ COMPLETED' : isOpen ? '✅ UNLOCKED' : '🔒 LOCKED';

                  return (
                    <div
                      key={L.id}
                      style={isDone ? { border: '2px solid #2ecc71' } : undefined}
                      className={`card rounded-[18px] p-[16px] mb-[12px] transition shadow-lg ${
                        isOpen ? 'bg-[#1a2347] border border-sky-500/40' : 'bg-[#1a2347] opacity-80'
                      }`}
                    >
                      <div className="flex justify-between items-center gap-2">
                        <h3 className="text-sm sm:text-base font-bold text-white">{L.title}</h3>
                        <span
                          className={`text-[12px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ${
                            isDone
                              ? 'bg-emerald-400 text-slate-950'
                              : isOpen
                              ? 'bg-[#2ecc71] text-slate-950'
                              : 'bg-slate-700 text-slate-300'
                          }`}
                        >
                          {st}
                        </span>
                      </div>
                      <p className="text-[13px] text-white/80 mt-[5px]">{L.desc}</p>
                      <button
                        className="yellow w-full bg-[#ffc800] text-black border-none p-[13px] rounded-[12px] text-[15px] font-extrabold cursor-pointer mt-[10px] hover:bg-[#ffcf1a] active:scale-98 transition shadow-md"
                        onClick={() => handleOpenLevel(L.id)}
                      >
                        {isDone ? 'আবার দেখো →' : '▶ Start →'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="text-center text-[13px] text-[#ffd93d] mt-[8px] font-medium">
                ১ নম্বর শেষ না করলে ২ নম্বর খুলবে না ⓘ
              </p>

              {/* Show Final Certificate Card once Level 4 is completed */}
              {unlocked >= 5 && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/75 via-yellow-950/50 to-slate-900 border-2 border-amber-400 text-center space-y-2 mt-4 shadow-xl">
                  <Award className="w-9 h-9 text-amber-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">
                    {certificateLevel?.title || 'LEVEL 5 - Certificate'}
                  </h4>
                  <p className="text-xs text-amber-200">
                    অভিনন্দন! আপনি ৪টি লেভেল সম্পন্ন করেছেন এবং সার্টিফিকেট অর্জন করেছেন!
                  </p>
                  <button
                    onClick={() => {
                      playSound('win');
                      setShowCertificate(true);
                    }}
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-xs rounded-xl shadow-md cursor-pointer hover:brightness-105"
                  >
                    সার্টিফিকেট দেখুন 📜
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              SCREEN 3 (STEP 1): LEVEL PAGE - ONLY 3 SEASON CARDS + QUIZ
             ======================================================== */}
          {screen === 'levelDetail' && (
            <div id="levelDetail" className="space-y-3 pt-1">
              <span
                className="back cursor-pointer text-[20px] mb-[10px] inline-flex items-center gap-1 text-slate-300 hover:text-white transition"
                onClick={() => {
                  playSound('click');
                  setIsQuizActive(false);
                  setScreen('levels');
                }}
              >
                ← Back
              </span>

              <div className="bg-[#1a2347] p-[14px] rounded-[16px] mb-[10px] border border-slate-700/60 shadow-lg">
                <h2 id="levelTitle" className="text-[17px] sm:text-[19px] font-bold text-white leading-snug">
                  {activeLevel.title}
                </h2>
                <p id="levelDesc" className="text-[13px] text-[#7dd3ff] mt-1 font-medium">
                  {activeLevel.desc}
                </p>
              </div>

              {/* 3 Season Cards */}
              <div id="seasonList" className="space-y-3">
                {activeLevel.seasons.map((s, sIdx) => {
                  const itemCount = s.studyItems ? s.studyItems.length : 0;
                  return (
                    <div
                      key={sIdx}
                      className="season rounded-[16px] p-[16px] shadow-lg border border-white/10"
                      style={{ background: 'linear-gradient(90deg, #0e8a6d, #1a5fb0)' }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider bg-black/30 text-amber-300 px-2.5 py-0.5 rounded-full">
                          Season {sIdx + 1} • সিজন {toBanglaNumber(sIdx + 1)}
                        </span>
                        {s.pdf && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-black/30 text-emerald-200 font-bold whitespace-nowrap">
                            📄 {s.pdf}
                          </span>
                        )}
                      </div>

                      <h3 className="text-[16px] sm:text-[17px] font-bold text-white leading-snug mt-1">
                        {s.title}
                      </h3>

                      <p className="text-[12px] text-white/85 mt-1">
                        {itemCount > 0
                          ? `মোট ${toBanglaNumber(itemCount)}টি পড়া আছে`
                          : 'ভিতরে গিয়ে পড়া দেখো'}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleOpenSeason(sIdx)}
                        className="yellow w-full bg-[#ffc800] text-black border-none p-[12px] rounded-[12px] text-[15px] font-extrabold cursor-pointer mt-[10px] hover:bg-[#ffcf1a] active:scale-98 transition shadow-md"
                      >
                        ▶ শুরু করো →
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* STUDENT QUIZ CARD */}
              <div className="card bg-[#1a2347] rounded-[18px] p-[16px] mb-[12px] text-center border border-amber-500/30">
                <h3 className="text-base font-bold text-white">🎯 এই লেভেলের ফাইনাল কুইজ</h3>
                <p className="text-[13px] opacity-80 my-1 text-slate-300">
                  ৩টা সিজন মিলে ৫টা প্রশ্ন • সবার আইডিতে আলাদা
                </p>
                <button
                  className="yellow w-full bg-[#ffc800] text-black border-none p-[13px] rounded-[12px] text-[15px] font-extrabold cursor-pointer mt-[10px] hover:bg-[#ffcf1a] active:scale-98 transition shadow-lg"
                  onClick={handleStartQuiz}
                >
                  কুইজ শুরু করো →
                </button>
              </div>

              {/* QUIZ BOX */}
              {isQuizActive && quizQuestions.length > 0 && (
                <div
                  id="quizBox"
                  className="qbox bg-white text-black p-[16px] rounded-[16px] mt-[14px] shadow-2xl animate-in fade-in duration-200"
                >
                  <div className="flex justify-between items-center text-xs font-bold text-slate-600 border-b pb-2 mb-2">
                    <h3 id="qTitle" className="text-xs sm:text-sm font-bold text-slate-900">
                      প্রশ্ন {currentQIndex + 1} / ৫ - আইডি: {userId} - চেষ্টা: {quizAttempt}
                    </h3>
                    <span className="text-emerald-700 font-mono">
                      স্কোর: {quizScore} / {currentQIndex + (isAnswerChecked ? 1 : 0)}
                    </span>
                  </div>

                  <p id="qText" className="font-extrabold text-[16px] sm:text-[17px] my-[10px] text-slate-950">
                    {quizQuestions[currentQIndex]?.q}
                  </p>

                  <div id="options" className="space-y-1.5 my-2">
                    {quizQuestions[currentQIndex]?.options?.map((opt, i) => {
                      const isSelected = selectedAnswerIndex === i;
                      const isCorrect = i === quizQuestions[currentQIndex]?.answerIndex;

                      let btnBg = '#f5f5f5';
                      let btnColor = '#000';

                      if (isAnswerChecked) {
                        if (isCorrect) {
                          btnBg = '#2ecc71';
                          btnColor = '#fff';
                        } else if (isSelected) {
                          btnBg = '#ff4d4d';
                          btnColor = '#fff';
                        }
                      }

                      return (
                        <button
                          key={i}
                          disabled={isAnswerChecked}
                          onClick={() => handleCheckAnswer(i)}
                          style={{
                            background: btnBg,
                            color: btnColor,
                          }}
                          className="opt block w-full p-[11px] my-[6px] border border-[#ddd] rounded-[10px] text-left cursor-pointer font-medium text-sm transition-all hover:border-sky-500"
                        >
                          <span className="font-mono mr-2 font-bold opacity-70">
                            {['A', 'B', 'C', 'D'][i] || i + 1}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isAnswerChecked &&
                    selectedAnswerIndex !== quizQuestions[currentQIndex]?.answerIndex && (
                      <p
                        id="correctAns"
                        className="block bg-[#e8ffe8] text-emerald-950 p-[10px] rounded-[10px] font-bold text-xs mt-[8px] border border-emerald-300"
                      >
                        ❌ ভুল হয়েছে। সঠিক উত্তর: {quizQuestions[currentQIndex]?.correct}
                      </p>
                    )}

                  {isAnswerChecked && (
                    <button
                      onClick={handleNextQuestion}
                      style={{
                        background: '#0a1030',
                        color: '#fff',
                        width: '100%',
                        padding: '12px',
                        borderRadius: '10px',
                        marginTop: '10px',
                        fontWeight: 700,
                      }}
                      className="cursor-pointer hover:bg-slate-900 transition flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <span>{currentQIndex === 4 ? 'ফলাফল দেখুন →' : 'পরের প্রশ্ন →'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ========================================================
              SCREEN 4 (STEP 2): SEASON DETAIL - PHOTO DEKHO + SELECTED SEASON PDF LIST ONLY
             ======================================================== */}
          {screen === 'seasonDetail' && activeSeason && (
            <div id="seasonDetail" className="space-y-3 pt-1">
              <span
                className="back cursor-pointer text-[20px] mb-[10px] inline-flex items-center gap-1 text-slate-300 hover:text-white transition"
                onClick={() => {
                  playSound('click');
                  setScreen('levelDetail');
                }}
              >
                ← Back
              </span>

              {/* উপরে: Season Title + 📷 Photo Dekho button */}
              <div className="flex justify-between items-center gap-3 bg-[#1a2347] p-[14px] rounded-[16px] mb-[12px] border border-slate-700/60 shadow-lg">
                <div>
                  <span className="text-[11px] font-bold text-[#7dd3ff] uppercase tracking-wider block">
                    {activeLevel.title}
                  </span>
                  <h2 id="seasonTitle" className="text-[16px] sm:text-[18px] font-bold text-white leading-snug mt-0.5">
                    {activeSeason.title}
                  </h2>
                </div>
                <button
                  onClick={handleOpenPhoto}
                  className="photoBtn bg-white text-[#0a1030] border-none px-[14px] py-[8px] rounded-[20px] font-extrabold cursor-pointer text-[13px] whitespace-nowrap hover:bg-slate-100 active:scale-95 transition shadow-md flex-shrink-0"
                >
                  📷 Photo Dekho
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 mb-[8px]">
                <p className="text-[13px] text-[#aab8ff] font-semibold">
                  PDF • <span id="pdfCount">{toBanglaNumber(activeSeasonItems.length)}টি পড়া</span> • Student View Only
                </p>
                {activeSeason.pdf && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold whitespace-nowrap">
                    📄 {activeSeason.pdf}
                  </span>
                )}
              </div>

              {/* শুধুমাত্র এই সিজনের PDF লিস্ট */}
              {activeSeasonItems.length > 0 ? (
                <div>
                  {activeSeasonItems.map((it, idx) => {
                    const numLabel = it.num || toBanglaNumber(idx + 1);
                    const rightText = it.bn || it.meaning || '';
                    return (
                      <div
                        key={idx}
                        onClick={() => handleSpeakArabic(it.ar)}
                        className="pdfRow flex justify-between items-center bg-[#1e2a5a] hover:bg-[#25346d] px-[14px] py-[12px] rounded-[12px] mb-[8px] cursor-pointer transition border border-slate-700/40"
                      >
                        <span className="flex items-center gap-2">
                          <span className="bg-[#2f6bff] text-white w-7 h-7 rounded-full text-[13px] font-bold inline-flex items-center justify-center flex-shrink-0">
                            {numLabel}
                          </span>
                          <b className="text-[17px] text-white font-bold">
                            <span className="font-serif text-amber-300 text-[20px] mr-2">
                              {it.ar}
                            </span>
                            {rightText}
                          </b>
                        </span>
                        <span
                          className="text-[20px] select-none flex-shrink-0"
                          title="উচ্চারণ শুনুন"
                        >
                          🔊
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-[14px] text-white/75 bg-[#1a2347]/70 p-6 rounded-2xl border border-slate-800">
                  এই সিজনের পড়া শীঘ্রই আসছে
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================================
            PHOTO VIEWER MODAL - ফটোর ভিতরে Save & Download
           ======================================================== */}
        {isPhotoViewerOpen && (
          <div
            id="photoViewer"
            className="fixed inset-0 z-[99] bg-black/95 p-[18px] flex flex-col justify-between text-center animate-in fade-in duration-150"
          >
            <div className="flex justify-between items-center max-w-xl w-full mx-auto">
              <h3 id="photoTitle" className="text-left text-base sm:text-lg font-bold text-white leading-tight">
                {activeSeason?.title || activeLevel.title}
                <br />
                <span className="text-[12px] text-[#7dd3ff] font-medium">
                  Level {currentLevel} • Season {currentSeasonIndex + 1} • Photo Viewer
                </span>
              </h3>
              <button
                onClick={() => {
                  playSound('click');
                  setIsPhotoViewerOpen(false);
                }}
                className="bg-white text-[#0a1030] border-none w-[36px] h-[36px] rounded-full text-[18px] font-bold cursor-pointer flex items-center justify-center shadow-lg hover:bg-slate-200 transition"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 flex items-center justify-center my-3 overflow-hidden">
              {currentPhotoSrc ? (
                <img
                  key={`${currentLevel}_${currentSeasonIndex}_${seasonPhotoVersion}`}
                  id="seasonPhoto"
                  src={currentPhotoSrc}
                  alt={activeSeason?.title || activeLevel.title}
                  className="w-full max-w-xl max-h-[68vh] object-contain rounded-[16px] bg-white shadow-2xl"
                />
              ) : (
                <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#1a2347] p-8 text-center shadow-2xl">
                  <p className="text-lg font-bold text-amber-300">
                    Ei season er photo ekhono deya hoy nai
                  </p>
                  <p className="mt-2 text-xs text-slate-300">
                    Admin সিজন {toBanglaNumber(currentSeasonIndex + 1)}-এর জন্য JPG বা PNG ফটো আপলোড করলে এখানে দেখাবে।
                  </p>
                </div>
              )}
            </div>

            {currentPhotoSrc && (
              <div className="max-w-xl w-full mx-auto">
                <button
                  onClick={savePhotoToGallery}
                  className="w-full bg-[#2f6bff] text-white p-[13px] rounded-[12px] font-extrabold border-none cursor-pointer hover:bg-blue-500 transition shadow-md"
                >
                  🖼️ Save to Gallery
                </button>
                <p className="text-[12px] text-white/70 mt-[10px]">
                  Save করলে ফটোটা তোমার গ্যালারিতে সেভ হয়ে যাবে
                </p>
              </div>
            )}
          </div>
        )}

        {/* Certificate View Modal */}
        {showCertificate && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-3 bg-black/90">
            <div className="relative w-full max-w-md bg-gradient-to-br from-amber-950/95 via-slate-900 to-indigo-950 border-2 border-amber-400 rounded-3xl p-6 text-center text-white shadow-2xl space-y-3">
              <button
                onClick={() => setShowCertificate(false)}
                className="absolute top-3 right-3 text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
              <Award className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 block">
                FUN CLUB FAMILY • OFFICIAL CERTIFICATE
              </span>
              <h3 className="text-xl font-black text-amber-400 font-display">
                সার্টিফিকেট অফ কমপ্লিশন
              </h3>
              <p className="text-xs text-slate-300">এই সনদ প্রদান করা হচ্ছে শিক্ষার্থী আইডি:</p>
              <div className="p-2 rounded-xl bg-slate-950 border border-amber-500/40 text-amber-300 font-mono font-bold text-sm">
                ID: {userId}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                সফলভাবে <strong>Arabic Language - 4 Levels</strong> (Grammar, Daily Conversation,
                Quranic Vocabulary & Script Reading) সম্পন্ন করার জন্য সম্মানিত করা হলো।
              </p>
              <button
                onClick={() => setShowCertificate(false)}
                className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs hover:bg-amber-300 transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
