import React, { useState, useEffect, useRef } from 'react';
import { X, Upload, Check, Trash2, Settings } from 'lucide-react';
import { playSound } from '../lib/sound';
import {
  ArabicLevelItem,
  ArabicQuestionItem,
  applyPhotoCacheBust,
  compressImageToDataUrl,
  getLocalArabicLevels,
  getLocalQuizBank,
  getLocalSeasonPhoto,
  getLocalSeasonPhotoTimestamp,
  parseArabicLessonFile,
  saveArabicLevelsToFirestore,
  saveArabicQuizBankToFirestore,
  saveArabicSeasonPhotoToFirestore,
  subscribeToArabicLevels,
  subscribeToArabicSeasonPhoto,
} from '../lib/arabicCourse';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface ArabicCourseAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBasicCourseEdit?: () => void;
}

export const ArabicCourseAdminModal: React.FC<ArabicCourseAdminModalProps> = ({
  isOpen,
  onClose,
  onOpenBasicCourseEdit,
}) => {
  const [levels, setLevels] = useState<ArabicLevelItem[]>(getLocalArabicLevels);
  const [editingLevelId, setEditingLevelId] = useState<number | null>(null);
  const [editLevelName, setEditLevelName] = useState<string>('');
  const [editLevelDesc, setEditLevelDesc] = useState<string>('');
  const [seasonTitles, setSeasonTitles] = useState<string[]>([]);
  const [seasonPhotoFiles, setSeasonPhotoFiles] = useState<Record<number, File | null>>({});
  const [seasonPdfFiles, setSeasonPdfFiles] = useState<Record<number, File | null>>({});
  const [seasonPhotoPreviews, setSeasonPhotoPreviews] = useState<Record<number, string>>({});
  const [seasonPhotoTimestamps, setSeasonPhotoTimestamps] = useState<Record<number, number>>({});
  const [seasonPhotoStatus, setSeasonPhotoStatus] = useState<Record<number, string>>({});
  const [uploadingSeasonIdx, setUploadingSeasonIdx] = useState<number | null>(null);
  const [saveMsg, setSaveMsg] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [levelQuizCount, setLevelQuizCount] = useState<number>(0);
  const photoInputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    const unsub = subscribeToArabicLevels((remoteLevels) => {
      setLevels(remoteLevels);
    });
    return () => unsub();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || editingLevelId === null) return;
    const lvl = levels.find((l) => l.id === editingLevelId);
    const seasonCount = lvl?.seasons?.length || 3;
    const unsubs: (() => void)[] = [];
    for (let sIdx = 0; sIdx < seasonCount; sIdx++) {
      const idx = sIdx;
      unsubs.push(
        subscribeToArabicSeasonPhoto(editingLevelId, idx, (photoUrl, updatedAt) => {
          setSeasonPhotoPreviews((prev) => ({ ...prev, [idx]: photoUrl }));
          if (updatedAt) {
            setSeasonPhotoTimestamps((prev) => ({ ...prev, [idx]: updatedAt }));
          }
        })
      );
    }
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isOpen, editingLevelId]);

  usePhoneBackLayer(
    'arabic-admin-edit-level',
    isOpen && editingLevelId !== null,
    () => {
      playSound('click');
      setEditingLevelId(null);
    },
    BACK_PRIORITY.DETAIL
  );

  if (!isOpen) return null;

  const activeLevel = editingLevelId !== null ? levels.find((l) => l.id === editingLevelId) : null;

  const handleOpenEditLevel = (lvl: ArabicLevelItem) => {
    playSound('click');
    setEditingLevelId(lvl.id);
    setEditLevelName(lvl.title);
    setEditLevelDesc(lvl.desc);
    setSeasonTitles(lvl.seasons.map((s) => s.title));
    setSeasonPhotoFiles({});
    setSeasonPdfFiles({});
    setSeasonPhotoStatus({});
    setSaveMsg('');
    const initialPreviews: Record<number, string> = {};
    const initialTs: Record<number, number> = {};
    lvl.seasons.forEach((_, idx) => {
      initialPreviews[idx] = getLocalSeasonPhoto(lvl.id, idx);
      initialTs[idx] = getLocalSeasonPhotoTimestamp(lvl.id, idx);
    });
    setSeasonPhotoPreviews(initialPreviews);
    setSeasonPhotoTimestamps(initialTs);
    setLevelQuizCount(getLocalQuizBank(lvl.id).length);
  };

  // Immediately overwrite & save new photo when picked via Choose File / Photo Change Koro
  const handleSelectAndSaveSeasonPhoto = async (
    seasonIdx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    if (!file || editingLevelId === null) return;

    if (file.type.includes('svg') || file.name.toLowerCase().endsWith('.svg')) {
      alert('SVG ফাইল অনুমোদিত নয়। শুধুমাত্র JPG বা PNG ছবি দিন।');
      setSeasonPhotoFiles((prev) => ({ ...prev, [seasonIdx]: null }));
      return;
    }

    setUploadingSeasonIdx(seasonIdx);
    setSaveMsg('');
    try {
      const newPhoto = await compressImageToDataUrl(file);
      const ts = await saveArabicSeasonPhotoToFirestore(editingLevelId, seasonIdx, newPhoto);

      setSeasonPhotoPreviews((prev) => ({ ...prev, [seasonIdx]: newPhoto }));
      setSeasonPhotoTimestamps((prev) => ({ ...prev, [seasonIdx]: ts }));
      setSeasonPhotoStatus((prev) => ({
        ...prev,
        [seasonIdx]: '✅ Notun photo save hoye geche',
      }));
      setSeasonPhotoFiles((prev) => ({ ...prev, [seasonIdx]: null }));

      const updatedLevels = levels.map((L) =>
        L.id === editingLevelId
          ? {
              ...L,
              title: editLevelName.trim() || L.title,
              desc: editLevelDesc.trim() || L.desc,
              seasons: L.seasons.map((s, idx) =>
                idx === seasonIdx
                  ? {
                      ...s,
                      title: seasonTitles[idx] ?? s.title,
                      hasPhoto: true,
                    }
                  : {
                      ...s,
                      title: seasonTitles[idx] ?? s.title,
                    }
              ),
            }
          : L
      );
      setLevels(updatedLevels);
      await saveArabicLevelsToFirestore(updatedLevels);
      playSound('coin');
    } catch (err: any) {
      console.error('Season photo change error:', err);
      playSound('lose');
      alert(`ফটো সেভ করতে সমস্যা হয়েছে: ${err?.message || 'Unknown error'}`);
    } finally {
      setUploadingSeasonIdx(null);
    }
  };

  const handleDeleteSeasonPhoto = async (seasonIdx: number) => {
    if (editingLevelId === null) return;
    setUploadingSeasonIdx(seasonIdx);
    setSaveMsg('');
    try {
      const ts = await saveArabicSeasonPhotoToFirestore(editingLevelId, seasonIdx, '');
      setSeasonPhotoPreviews((prev) => ({ ...prev, [seasonIdx]: '' }));
      setSeasonPhotoTimestamps((prev) => ({ ...prev, [seasonIdx]: ts }));
      setSeasonPhotoStatus((prev) => ({ ...prev, [seasonIdx]: '' }));
      setSeasonPhotoFiles((prev) => ({ ...prev, [seasonIdx]: null }));
      if (photoInputRefs.current[seasonIdx]) {
        photoInputRefs.current[seasonIdx]!.value = '';
      }

      const updatedLevels = levels.map((L) =>
        L.id === editingLevelId
          ? {
              ...L,
              seasons: L.seasons.map((s, idx) =>
                idx === seasonIdx
                  ? { ...s, hasPhoto: false, photo: '' }
                  : s
              ),
            }
          : L
      );
      setLevels(updatedLevels);
      await saveArabicLevelsToFirestore(updatedLevels);
      playSound('click');
    } catch (err: any) {
      console.error('Season photo delete error:', err);
      alert(`ফটো ডিলিট করতে সমস্যা হয়েছে: ${err?.message || 'Unknown error'}`);
    } finally {
      setUploadingSeasonIdx(null);
    }
  };

  // Upload Photo + PDF for a season
  const handleUploadSeason = async (seasonIdx: number) => {
    if (editingLevelId === null) return;
    const photoFile = seasonPhotoFiles[seasonIdx];
    const pdfFile = seasonPdfFiles[seasonIdx];

    if (!photoFile && !pdfFile) {
      alert('ফটো বা PDF একটা সিলেক্ট করো বস');
      return;
    }

    setUploadingSeasonIdx(seasonIdx);
    setSaveMsg('');

    try {
      let didUploadPhoto = false;
      let updatedLevels = levels;

      // 1. Photo upload (PER-SEASON: seasons[seasonIdx])
      if (photoFile) {
        if (photoFile.type.includes('svg') || photoFile.name.toLowerCase().endsWith('.svg')) {
          alert('SVG ফাইল অনুমোদিত নয়। শুধুমাত্র JPG বা PNG ছবি দিন।');
          setUploadingSeasonIdx(null);
          return;
        }
        const compressedPhoto = await compressImageToDataUrl(photoFile);
        const ts = await saveArabicSeasonPhotoToFirestore(editingLevelId, seasonIdx, compressedPhoto);
        setSeasonPhotoPreviews((prev) => ({ ...prev, [seasonIdx]: compressedPhoto }));
        setSeasonPhotoTimestamps((prev) => ({ ...prev, [seasonIdx]: ts }));
        setSeasonPhotoStatus((prev) => ({
          ...prev,
          [seasonIdx]: '✅ Notun photo save hoye geche',
        }));
        didUploadPhoto = true;

        updatedLevels = updatedLevels.map((L) =>
          L.id === editingLevelId
            ? {
                ...L,
                title: editLevelName.trim() || L.title,
                desc: editLevelDesc.trim() || L.desc,
                seasons: L.seasons.map((s, idx) =>
                  idx === seasonIdx
                    ? {
                        ...s,
                        title: seasonTitles[idx] ?? s.title,
                        hasPhoto: true,
                      }
                    : {
                        ...s,
                        title: seasonTitles[idx] ?? s.title,
                      }
                ),
              }
            : L
        );
        await saveArabicLevelsToFirestore(updatedLevels);
        setLevels(updatedLevels);
        playSound('coin');
        alert(
          `✅ সিজন ${seasonIdx + 1}-এর ফটো সেভ হয়ে গেছে বস! স্টুডেন্ট এখন এই সিজনের Photo Dekho তে দেখতে পারবে।`
        );
      }

      // 2. PDF upload (parses PDF rows for Student View + builds Quiz bank)
      if (pdfFile) {
        const { questions: newQs, studyItems } = await parseArabicLessonFile(pdfFile);

        if (newQs.length === 0) {
          alert(
            'PDF ফাইলে প্রশ্ন-উত্তর ফরম্যাট (যেমন: আলিফ - আ অথবা আনা : আমি) পাওয়া যায়নি। লাইনগুলো "প্রশ্ন - উত্তর" ফরম্যাটে দিন।'
          );
        } else {
          let existingRaw: ArabicQuestionItem[] = [];
          try {
            const savedStr = localStorage.getItem(`qb_${editingLevelId}`);
            if (savedStr) {
              existingRaw = JSON.parse(savedStr);
            }
          } catch {}

          const merged = [...existingRaw, ...newQs];
          const allCorrectAnswers = Array.from(new Set(merged.map((x) => x.correct)));
          const normalizedMerged = merged.map((item) => {
            const distractors = allCorrectAnswers
              .filter((ans) => ans !== item.correct)
              .sort(() => Math.random() - 0.5)
              .slice(0, 3);
            const opts = [...distractors, item.correct].sort(() => Math.random() - 0.5);
            return {
              ...item,
              options: opts,
              answerIndex: opts.indexOf(item.correct),
            };
          });

          await saveArabicQuizBankToFirestore(editingLevelId, normalizedMerged);
          setLevelQuizCount(normalizedMerged.length);

          updatedLevels = updatedLevels.map((L) => {
            if (L.id !== editingLevelId) return L;
            return {
              ...L,
              title: editLevelName.trim() || L.title,
              desc: editLevelDesc.trim() || L.desc,
              seasons: L.seasons.map((s, idx) =>
                idx === seasonIdx
                  ? {
                      ...s,
                      title: seasonTitles[idx] ?? s.title,
                      hasPhoto: didUploadPhoto || s.hasPhoto,
                      pdf: pdfFile.name,
                      studyItems: studyItems.length > 0 ? studyItems : s.studyItems,
                    }
                  : {
                      ...s,
                      title: seasonTitles[idx] ?? s.title,
                    }
              ),
            };
          });

          setLevels(updatedLevels);
          await saveArabicLevelsToFirestore(updatedLevels);
          playSound('win');
          alert(`✅ PDF থেকে ${newQs.length}টা প্রশ্ন বানানো হয়েছে। মোট ${normalizedMerged.length}টা প্রশ্ন।`);
        }
      }

      setSeasonPhotoFiles((prev) => ({ ...prev, [seasonIdx]: null }));
      setSeasonPdfFiles((prev) => ({ ...prev, [seasonIdx]: null }));
    } catch (err: any) {
      console.error('Upload season error:', err);
      playSound('lose');
      alert(`আপলোড সমস্যা হয়েছে: ${err?.message || 'Unknown error'}`);
    } finally {
      setUploadingSeasonIdx(null);
    }
  };

  const handleResetLevelQuiz = async () => {
    if (editingLevelId === null) return;
    if (!window.confirm('আপনি কি এই লেভেলের কাস্টম PDF কুইজ ও ফটো রিসেট করতে চান?')) return;
    localStorage.removeItem(`qb_${editingLevelId}`);
    await saveArabicQuizBankToFirestore(editingLevelId, []);

    const seasonCount = activeLevel?.seasons.length || 3;
    for (let idx = 0; idx < seasonCount; idx++) {
      await saveArabicSeasonPhotoToFirestore(editingLevelId, idx, '');
    }
    setSeasonPhotoPreviews({});

    const updatedLevels = levels.map((L) =>
      L.id === editingLevelId
        ? {
            ...L,
            hasPhoto: false,
            seasons: L.seasons.map((s) => ({ ...s, hasPhoto: false, photo: '', pdf: '' })),
          }
        : L
    );
    setLevels(updatedLevels);
    await saveArabicLevelsToFirestore(updatedLevels);
    setLevelQuizCount(getLocalQuizBank(editingLevelId).length);
    playSound('click');
    setSaveMsg('🗑️ কুইজ ও ফটো রিসেট করা হয়েছে।');
  };

  const handleSaveAdmin = async () => {
    if (editingLevelId === null) return;
    setIsSaving(true);
    try {
      const updatedLevels = levels.map((L) => {
        if (L.id !== editingLevelId) return L;
        return {
          ...L,
          title: editLevelName.trim() || L.title,
          desc: editLevelDesc.trim() || L.desc,
          seasons: L.seasons.map((s, idx) => ({
            ...s,
            title: (seasonTitles[idx] ?? s.title).trim() || s.title,
          })),
        };
      });

      setLevels(updatedLevels);
      await saveArabicLevelsToFirestore(updatedLevels);
      playSound('coin');
      setSaveMsg('✅ Save হয়ে গেছে বস! স্টুডেন্টরা এখন নতুন পড়া + ফটো দেখতে পাবে।');
    } catch (err: any) {
      console.error('Save Arabic levels error:', err);
      alert(err?.message || 'Save করতে সমস্যা হয়েছে।');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-[#0a1030] text-white rounded-3xl p-4 sm:p-6 shadow-2xl border border-slate-700/80 max-h-[94vh] flex flex-col overflow-hidden"
        style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Topbar */}
        <div className="flex items-center justify-between pr-10 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌍</span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white leading-tight">
                  Edit Course Details - Arabic Language
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-[#ffc800] text-black">
                  ADMIN
                </span>
              </div>
              <p className="text-xs text-[#7dd3ff] mt-0.5">
                মোট ৫টা লেভেল • লেভেলে ক্লিক করলে সব এডিট করতে পারবা
              </p>
            </div>
          </div>

          {onOpenBasicCourseEdit && editingLevelId === null && (
            <button
              onClick={() => {
                playSound('click');
                onClose();
                onOpenBasicCourseEdit();
              }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer transition"
            >
              <Settings className="w-3.5 h-3.5 text-amber-400" />
              <span>Card Logo/Tag</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pt-4 pr-1 space-y-3">
          {/* ========================================================
              ADMIN VIEW 1: 5 LEVELS LIST
             ======================================================== */}
          {editingLevelId === null && (
            <div id="adminLevels" className="space-y-3">
              {levels.map((L) => {
                const pdfCount = L.seasons.filter((s) => Boolean(s.pdf)).length;
                const photoCount = L.seasons.filter((s, idx) =>
                  Boolean(s.hasPhoto || s.photo || getLocalSeasonPhoto(L.id, idx))
                ).length;
                return (
                  <div
                    key={L.id}
                    className="card bg-[#1a2347] rounded-[18px] p-[16px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-700/60 hover:border-sky-500/60 transition"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-white">{L.title}</h3>
                        {photoCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                            📷 {photoCount}/{L.seasons.length} ফটো
                          </span>
                        )}
                        {pdfCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            📄 {pdfCount}/{L.seasons.length} PDF
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-white/80 mt-0.5">
                        {L.desc} • {L.seasons.length}টা সিজন
                        {photoCount > 0 ? ` • 📷 ${photoCount}টা ফটো` : ''}
                      </p>
                    </div>

                    <button
                      onClick={() => handleOpenEditLevel(L)}
                      className="blue bg-[#2f6bff] hover:bg-blue-500 text-white border-none px-[18px] py-[10px] rounded-[10px] font-bold text-xs cursor-pointer transition shadow-md active:scale-95 flex-shrink-0"
                    >
                      ✏️ EDIT
                    </button>
                  </div>
                );
              })}

              {onOpenBasicCourseEdit && (
                <button
                  onClick={() => {
                    playSound('click');
                    onClose();
                    onOpenBasicCourseEdit();
                  }}
                  className="sm:hidden w-full py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-amber-400" />
                  <span>Edit Course Card Logo & Visibility</span>
                </button>
              )}
            </div>
          )}

          {/* ========================================================
              ADMIN VIEW 2: EDIT 1 LEVEL & ITS 3 SEASONS + PHOTO + PDF
             ======================================================== */}
          {editingLevelId !== null && activeLevel && (
            <div id="adminEdit" className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span
                  className="back cursor-pointer text-[18px] inline-flex items-center gap-1 text-slate-300 hover:text-white transition"
                  onClick={() => {
                    playSound('click');
                    setEditingLevelId(null);
                    setSaveMsg('');
                  }}
                >
                  ← Back to Levels
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold">
                    প্রশ্ন ব্যাংক: {levelQuizCount}টি
                  </span>
                  <button
                    onClick={handleResetLevelQuiz}
                    className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold cursor-pointer flex items-center gap-1"
                    title="Reset custom photo and PDF quiz"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>রিসেট</span>
                  </button>
                </div>
              </div>

              <div>
                <h2 className="text-lg sm:text-xl font-bold text-white">Edit {activeLevel.title}</h2>
                <p className="text-[13px] text-[#ffd93d] mt-1">
                  ৩টা সিজন শো করবে, প্রতিটার পাশে PDF + ফটো দিতে পারবা
                </p>
              </div>

              {/* Level Title & Photo Preview */}
              <div className="card bg-[#1a2347] rounded-[18px] p-[16px] space-y-3 border border-slate-700/60">
                <div>
                  <label className="text-xs font-bold text-slate-300 block">
                    Level Name • লেভেলের নাম
                  </label>
                  <input
                    type="text"
                    value={editLevelName}
                    onChange={(e) => setEditLevelName(e.target.value)}
                    className="w-full p-[11px] rounded-[10px] border border-[#444] bg-[#0f1730] text-white mt-[5px] text-sm focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block">
                    Level Description • লেভেলের বিবরণ
                  </label>
                  <input
                    type="text"
                    value={editLevelDesc}
                    onChange={(e) => setEditLevelDesc(e.target.value)}
                    className="w-full p-[11px] rounded-[10px] border border-[#444] bg-[#0f1730] text-white mt-[5px] text-sm focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-[#0f1730] border border-sky-500/30 text-xs">
                  <span className="text-sky-300 font-bold block">
                    📷 প্রতি সিজনের ফটো আলাদা আলাদা ({Object.values(seasonPhotoPreviews).filter(Boolean).length}/{activeLevel.seasons.length} সিজনে ফটো আছে)
                  </span>
                  <span className="text-slate-400">
                    নিচে প্রতিটা সিজনের কার্ডে আলাদা আলাদা ফটো ও PDF আপলোড করুন।
                  </span>
                </div>
              </div>

              {/* 3 Seasons Editor with Photo + PDF Upload */}
              <div id="adminSeasons" className="space-y-3">
                {activeLevel.seasons.map((s, i) => (
                  <div
                    key={i}
                    className="seasonEdit bg-[#1a2347] border border-[#3a4a8a] rounded-[14px] p-[14px] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <b className="text-sm text-sky-300">সিজন {i + 1} • Season {i + 1}</b>
                      {s.pdf && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                          📄 {s.pdf}
                        </span>
                      )}
                    </div>

                    <input
                      type="text"
                      value={seasonTitles[i] ?? s.title}
                      onChange={(e) => {
                        const updated = [...seasonTitles];
                        updated[i] = e.target.value;
                        setSeasonTitles(updated);
                      }}
                      className="w-full p-[11px] rounded-[10px] border border-[#444] bg-[#0f1730] text-white text-sm focus:outline-none focus:border-amber-400"
                    />

                    {/* Photo Upload */}
                    <div className="pt-1 border-t border-slate-700/60">
                      <label className="text-[13px] text-slate-200 font-semibold block">
                        📷 এই সিজনের ফটো • Photo Upload - উপরে Photo Dekho তে দেখাবে
                      </label>
                      <input
                        ref={(el) => {
                          photoInputRefs.current[i] = el;
                        }}
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        onClick={(e) => {
                          e.currentTarget.value = '';
                        }}
                        onChange={(e) => handleSelectAndSaveSeasonPhoto(i, e)}
                        className="w-full my-[6px] text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 hover:file:bg-amber-300 cursor-pointer"
                      />

                      {seasonPhotoPreviews[i] ? (
                        <div className="mt-2 space-y-2">
                          <img
                            key={`${editingLevelId}_${i}_${seasonPhotoTimestamps[i] || 0}`}
                            src={applyPhotoCacheBust(
                              seasonPhotoPreviews[i],
                              seasonPhotoTimestamps[i]
                            )}
                            alt={`Season ${i + 1} preview`}
                            className="h-24 w-auto rounded-lg border border-slate-600 object-contain bg-white"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={uploadingSeasonIdx === i}
                              onClick={() => {
                                const input = photoInputRefs.current[i];
                                if (input) {
                                  input.value = '';
                                  input.click();
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer transition shadow-sm disabled:opacity-50"
                            >
                              🔄 Photo Change Koro
                            </button>
                            <button
                              type="button"
                              disabled={uploadingSeasonIdx === i}
                              onClick={() => handleDeleteSeasonPhoto(i)}
                              className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-500/40 text-rose-200 font-bold text-xs cursor-pointer transition disabled:opacity-50"
                            >
                              🗑️ Photo Delete Koro
                            </button>
                          </div>
                          <p className="text-[12px] text-[#2ecc71] font-semibold">
                            {seasonPhotoStatus[i] || `✅ সিজন ${i + 1}-এ ফটো দেওয়া আছে`}
                          </p>
                        </div>
                      ) : (
                        <p className="text-[12px] text-amber-300 mt-1 font-medium">
                          Ei season e ekhono photo deya hoy nai
                        </p>
                      )}
                    </div>

                    {/* PDF Upload */}
                    <div className="pt-1 border-t border-slate-700/60">
                      <label className="text-[13px] text-slate-200 font-semibold block">
                        📄 এই সিজনের PDF • PDF Upload - নিচে লেখা + কুইজের জন্য
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.txt"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setSeasonPdfFiles((prev) => ({ ...prev, [i]: file }));
                        }}
                        className="w-full my-[6px] text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-sky-600 file:text-white hover:file:bg-sky-500 cursor-pointer"
                      />
                      <p className="text-[12px] text-[#2ecc71] mb-2">
                        {s.pdf ? `✅ PDF দেওয়া আছে: ${s.pdf}` : 'কোনো ফাইল নেই'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={uploadingSeasonIdx === i}
                      onClick={() => handleUploadSeason(i)}
                      className="blue bg-[#2f6bff] hover:bg-blue-500 text-white border-none px-[18px] py-[10px] rounded-[10px] font-bold text-xs cursor-pointer transition shadow-md active:scale-95 disabled:opacity-50 inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingSeasonIdx === i ? 'সেভ হচ্ছে...' : 'ফটো + PDF সেভ করো →'}
                      </span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Save Button */}
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveAdmin}
                className="yellow w-full bg-[#ffc800] text-black border-none p-[13px] rounded-[12px] font-extrabold text-[15px] cursor-pointer mt-[10px] hover:bg-[#ffcf1a] active:scale-98 transition shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : '✅ Save • সংরক্ষণ করো'}</span>
              </button>

              {saveMsg && (
                <p id="saveMsg" className="text-[#2ecc71] text-center mt-[8px] text-sm font-bold">
                  {saveMsg}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
