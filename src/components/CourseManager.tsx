import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  Plus, 
  Edit3, 
  Trash2, 
  Upload, 
  Image as ImageIcon, 
  Video, 
  DollarSign, 
  Tag, 
  Check, 
  X, 
  Search, 
  Sparkles, 
  Eye, 
  EyeOff, 
  Play,
  Layers,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';
import { CourseDefinition } from '../data/courses';
import { playSound } from '../lib/sound';
import { ArabicCourseAdminModal } from './ArabicCourseAdminModal';
import { WatchAndWinControlPage } from './WatchAndWinControlPage';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import {
  DEFAULT_TRAINING_CONFIG,
  getCachedTrainingConfig,
  subscribeToTrainingConfig,
  updateTrainingConfigFirestore,
} from '../lib/firebase';
import { compressImageToDataUrl } from '../lib/arabicCourse';

interface CourseManagerProps {
  courses: CourseDefinition[];
  onSaveCourse: (course: CourseDefinition) => Promise<void>;
  onDeleteCourse: (courseId: string) => Promise<void>;
  isAdmin?: boolean;
  adminName?: string;
}

const PRESET_EMOJIS = ['📖', '🖼️', '💰', '🎬', '🎨', '🗣️', '📈', '⌨️', '💻', '🎓', '🚀', '⭐', '🤖', '📱', '🧠'];

const CATEGORY_TAGS = [
  'ISLAMIC',
  'EDITING',
  'EARNING',
  'DESIGN',
  'LANGUAGE',
  'MARKETING',
  'FREELANCING',
  'COMBO',
  'TECH',
  'BUSINESS'
];

export const CourseManager: React.FC<CourseManagerProps> = ({
  courses,
  onSaveCourse,
  onDeleteCourse,
  isAdmin = false,
  adminName = 'Admin',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTag, setFilterTag] = useState('ALL');
  
  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isArabicAdminOpen, setIsArabicAdminOpen] = useState(false);
  const [isWatchWinControlOpen, setIsWatchWinControlOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Delete Confirmation state
  const [courseToDelete, setCourseToDelete] = useState<CourseDefinition | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  usePhoneBackLayer(
    'course-mgr-arabic',
    isArabicAdminOpen,
    () => setIsArabicAdminOpen(false),
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'course-mgr-watch-win',
    isWatchWinControlOpen,
    () => setIsWatchWinControlOpen(false),
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'course-mgr-modal',
    isModalOpen,
    () => setIsModalOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'course-mgr-delete',
    Boolean(courseToDelete),
    () => setCourseToDelete(null),
    BACK_PRIORITY.MODAL + 1
  );

  // Admin Training Setup State (Firestore-backed single source of truth)
  const initialTraining = getCachedTrainingConfig();
  const [trainingT1, setTrainingT1] = useState(initialTraining.t1);
  const [trainingT2, setTrainingT2] = useState(initialTraining.t2);
  const [trainingT3, setTrainingT3] = useState(initialTraining.t3);
  const [trainingMeetLink, setTrainingMeetLink] = useState(initialTraining.meetLink);
  const [logoPreviewSrc, setLogoPreviewSrc] = useState(initialTraining.logoUrl || 'FUNCLUB_logo.png');
  const [trainingIsActive, setTrainingIsActive] = useState<boolean>(initialTraining.isActive !== false);
  const [isSavingTraining, setIsSavingTraining] = useState<boolean>(false);
  const [trainingNotice, setTrainingNotice] = useState<string | null>(null);

  const showTrainingNotice = (msg: string) => {
    setTrainingNotice(msg);
    setTimeout(() => setTrainingNotice(null), 3000);
  };

  useEffect(() => {
    const unsub = subscribeToTrainingConfig((cfg) => {
      setTrainingT1(cfg.t1 || DEFAULT_TRAINING_CONFIG.t1);
      setTrainingT2(cfg.t2 || DEFAULT_TRAINING_CONFIG.t2);
      setTrainingT3(cfg.t3 || DEFAULT_TRAINING_CONFIG.t3);
      setTrainingMeetLink(cfg.meetLink ?? DEFAULT_TRAINING_CONFIG.meetLink);
      setLogoPreviewSrc(cfg.logoUrl || 'FUNCLUB_logo.png');
      setTrainingIsActive(cfg.isActive !== false);
    });
    return () => unsub();
  }, []);

  const handleToggleTrainingActive = async () => {
    const nextActive = !trainingIsActive;
    playSound('click');
    setTrainingIsActive(nextActive);
    try {
      await updateTrainingConfigFirestore({ isActive: nextActive });
      showTrainingNotice(
        nextActive
          ? '✅ Training Class is now ACTIVE for all Students.'
          : '✅ Training Class turned OFF permanently for all Students.'
      );
    } catch (err: any) {
      setTrainingIsActive(!nextActive);
      showTrainingNotice(err?.message || 'Failed to update Training Class status.');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 600);
      setLogoPreviewSrc(compressed);
      await updateTrainingConfigFirestore({ logoUrl: compressed });
      showTrainingNotice('✅ Training Logo updated in Firestore!');
    } catch {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          setLogoPreviewSrc(reader.result);
          try {
            await updateTrainingConfigFirestore({ logoUrl: reader.result });
            showTrainingNotice('✅ Training Logo updated in Firestore!');
          } catch {}
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const [showEditModal, setShowEditModal] = useState(false);

  usePhoneBackLayer(
    'course-mgr-edit-training',
    showEditModal,
    () => setShowEditModal(false),
    BACK_PRIORITY.MODAL
  );

  useEffect(() => {
    if (showEditModal) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }
    return () => {
      document.body.classList.remove('modal-open');
    };
  }, [showEditModal]);

  const onEditTraining = (_item: any) => {
    playSound('click');
    setShowEditModal(true);
  };

  const saveAdmin = async () => {
    if (isSavingTraining) return;
    setIsSavingTraining(true);
    try {
      await updateTrainingConfigFirestore({
        t1: trainingT1.trim() || DEFAULT_TRAINING_CONFIG.t1,
        t2: trainingT2.trim() || DEFAULT_TRAINING_CONFIG.t2,
        t3: trainingT3.trim() || DEFAULT_TRAINING_CONFIG.t3,
        meetLink: trainingMeetLink.trim(),
        logoUrl: logoPreviewSrc || 'FUNCLUB_logo.png',
        isActive: trainingIsActive,
      });
      playSound('win');
      setShowEditModal(false);
      showTrainingNotice('✅ Training Schedule & Settings saved permanently to Firestore!');
    } catch (err: any) {
      showTrainingNotice(err?.message || 'Failed to save Training Schedule to Firestore.');
    } finally {
      setIsSavingTraining(false);
    }
  };

  const deleteEvent = (id: number) => {
    playSound('click');
    if (id === 14) {
      showTrainingNotice('Training Period cannot be deleted — use the Active / Hidden toggle to turn it OFF.');
      return;
    }
  };

  // Form Fields
  const [name, setName] = useState('');
  const [tag, setTag] = useState('ISLAMIC');
  const [category, setCategory] = useState<'all' | 'islamic' | 'freelancing' | 'language' | 'earning'>('islamic');
  const [subtitle, setSubtitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('8801837811419');
  const [pricePoints, setPricePoints] = useState<number>(0);
  const [pointsPerVideo, setPointsPerVideo] = useState<number>(10);
  const [minRedeemPoints, setMinRedeemPoints] = useState<number>(5000);
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [emoji, setEmoji] = useState('📖');
  const [badgeColor, setBadgeColor] = useState('from-amber-500 to-yellow-600');
  const [gradient, setGradient] = useState('from-slate-900/90 via-slate-900/70 to-slate-950');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Open Form for "ADD NEW COURSE"
  const handleOpenAddModal = () => {
    playSound('click');
    setEditingCourseId(null);
    setName('');
    setTag('FREELANCING');
    setCategory('freelancing');
    setSubtitle('');
    setVideoUrl('');
    setWhatsappNumber('8801837811419');
    setPricePoints(0);
    setIsActive(true);
    setImageUrl('');
    setEmoji('💻');
    setBadgeColor('from-blue-500 to-indigo-600');
    setGradient('from-blue-950/80 via-indigo-950/50 to-slate-900/90');
    setIsModalOpen(true);
  };

  // Open Form for "EDIT"
  const handleOpenBasicEditModal = (course: CourseDefinition) => {
    setEditingCourseId(course.id);
    setName(course.name || '');
    setTag(course.tag || 'ISLAMIC');
    setCategory(course.category || 'islamic');
    setSubtitle(course.subtitle || '');
    setVideoUrl(course.videoUrl || '');
    setWhatsappNumber(String(course.whatsappNumber || '').replace(/\D/g, '').trim() || '8801837811419');
    setPricePoints(course.pricePoints || 0);
    setPointsPerVideo(typeof course.pointsPerVideo === 'number' ? course.pointsPerVideo : 10);
    setMinRedeemPoints(typeof course.minRedeemPoints === 'number' ? course.minRedeemPoints : 5000);
    setIsActive(course.isActive !== false);
    setImageUrl(course.imageUrl || '');
    setEmoji(course.emoji || '📖');
    setBadgeColor(course.badgeColor || 'from-amber-500 to-yellow-600');
    setGradient(course.gradient || 'from-slate-900/90 via-slate-900/70 to-slate-950');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (course: CourseDefinition) => {
    playSound('click');
    if (
      course.id === 'watch_and_win' ||
      (course.name || '').trim().toLowerCase() === 'watch & win'
    ) {
      setIsWatchWinControlOpen(true);
      return;
    }
    if (course.id === 'arabic_language') {
      setIsArabicAdminOpen(true);
      return;
    }
    handleOpenBasicEditModal(course);
  };

  // Handle Image File Upload (converts to base64 data URL for instant storage & preview)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Image is too large. Please select an image smaller than 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Sync Category with Tag
  const handleTagChange = (selectedTag: string) => {
    setTag(selectedTag.toUpperCase());
    const upper = selectedTag.toUpperCase();
    if (upper.includes('ISLAM')) {
      setCategory('islamic');
      setBadgeColor('from-emerald-500 to-teal-600');
      setGradient('from-emerald-950/80 via-teal-950/50 to-slate-900/90');
    } else if (upper.includes('EARN')) {
      setCategory('earning');
      setBadgeColor('from-amber-400 to-yellow-500');
      setGradient('from-amber-950/80 via-slate-900/80 to-indigo-950/70');
    } else if (upper.includes('LANG') || upper.includes('ENG')) {
      setCategory('language');
      setBadgeColor('from-cyan-500 to-blue-600');
      setGradient('from-cyan-950/80 via-sky-950/50 to-slate-900/90');
    } else if (upper.includes('COMBO') || upper.includes('ALL')) {
      setCategory('all');
      setBadgeColor('from-fuchsia-500 to-pink-600');
      setGradient('from-purple-950/80 via-pink-950/50 to-slate-900/90');
    } else {
      setCategory('freelancing');
      setBadgeColor('from-blue-500 to-indigo-600');
      setGradient('from-blue-950/80 via-indigo-950/50 to-slate-900/90');
    }
  };

  // Submit Save
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Course Name is required.");
      return;
    }

    setIsSaving(true);
    try {
      const courseId = editingCourseId || `course_${Date.now()}`;
      const existing = courses.find(c => c.id === courseId);

      const cleanWhatsappNumber = String(whatsappNumber || '').replace(/\D/g, '').trim() || '8801837811419';

      const courseToSave: CourseDefinition = {
        id: courseId,
        name: name.trim(),
        tag: tag.trim().toUpperCase() || 'GENERAL',
        category,
        subtitle: subtitle.trim() || 'Comprehensive course program',
        videoUrl: videoUrl.trim(),
        whatsappNumber: cleanWhatsappNumber,
        pricePoints: Number(pricePoints) || 0,
        pointsPerVideo: courseId === 'watch_and_win' ? Math.max(1, Number(pointsPerVideo) || 10) : existing?.pointsPerVideo,
        minRedeemPoints: courseId === 'watch_and_win' ? Math.max(100, Number(minRedeemPoints) || 5000) : existing?.minRedeemPoints,
        isActive,
        imageUrl: imageUrl.trim() || undefined,
        emoji: emoji || '📚',
        badgeColor: badgeColor || 'from-amber-500 to-yellow-600',
        gradient: gradient || 'from-slate-900/90 via-slate-900/70 to-slate-950',
        lessonsCount: existing?.lessonsCount || 20,
        duration: existing?.duration || '15 Hours',
        instructor: existing?.instructor || 'Senior Mentor',
        modules: existing?.modules || [
          'Course Overview & Fundamentals',
          'Practical Tools & Step-by-Step Training',
          'Hands-on Projects & Workflow',
          'Marketplace & Career Opportunities'
        ],
        overview: existing?.overview || subtitle.trim() || 'Learn high-demand skills with our comprehensive curriculum.',
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await onSaveCourse(courseToSave);
      playSound('coin');
      setIsModalOpen(false);
    } catch (err: any) {
      console.error("Save course error:", err);
      alert(err.message || "Failed to save course to Firestore.");
    } finally {
      setIsSaving(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!courseToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteCourse(courseToDelete.id);
      playSound('click');
      setCourseToDelete(null);
    } catch (err: any) {
      console.error("Delete course error:", err);
      alert(err.message || "Failed to delete course from Firestore.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Filter list
  const filteredCourses = courses.filter((c) => {
    const search = searchQuery.toLowerCase();
    const matchesSearch = 
      (c.name || '').toLowerCase().includes(search) ||
      (c.tag || '').toLowerCase().includes(search) ||
      (c.subtitle && c.subtitle.toLowerCase().includes(search));

    const matchesTag = filterTag === 'ALL' || (c.tag && c.tag.toUpperCase() === filterTag.toUpperCase());
    return matchesSearch && matchesTag;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-400 flex items-center justify-center text-lg">
                📚
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white font-display">
                Course Manager
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 font-mono">
                {courses.length} Courses
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400">
              Manage courses, syllabus, YouTube video links, tags & logos. Live synced with student home screen.
            </p>
          </div>

          {/* Big Add Course Button */}
          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/20 hover:shadow-amber-500/30 transition-all active:scale-95 cursor-pointer flex-shrink-0"
          >
            <Plus className="w-5 h-5 stroke-[3]" />
            <span>+ ADD NEW COURSE</span>
          </button>
        </div>

        {/* Search & Tag Filters */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 relative z-10">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by course name, category, or tag..."
              className="w-full pl-9 pr-4 py-2 bg-slate-950/80 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 transition"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
            {['ALL', 'EARNING', 'ISLAMIC', 'EDITING', 'FREELANCING', 'LANGUAGE', 'DESIGN', 'MARKETING'].map((t) => (
              <button
                key={t}
                onClick={() => setFilterTag(t)}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                  filterTag === t
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TRAINING EDIT MODAL (FIX 2: Edit opens modal, not top page) */}
      {/* ========================================================= */}
      {showEditModal && (
        <div className="edit-modal-overlay flex items-center justify-center p-4">
          <div className="edit-modal w-full max-w-lg p-6 sm:p-8 text-slate-100 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <span>⚡ Edit Course Details</span>
              </h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Course Name</label>
                <input
                  type="text"
                  disabled
                  value="3 Day Training Period"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Course Logo / Image Upload</label>
                <label className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md">
                  <Upload className="w-4 h-4" />
                  <span>Upload Image from Gallery</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block font-bold text-amber-400 tracking-wider font-mono">CLASS TIME SCHEDULE</label>
                <div className="space-y-2">
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1">Morning Batch</span>
                    <input
                      id="a_t1"
                      type="text"
                      value={trainingT1}
                      onChange={(e) => setTrainingT1(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1">Day Batch</span>
                    <input
                      id="a_t2"
                      type="text"
                      value={trainingT2}
                      onChange={(e) => setTrainingT2(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1">Afternoon Batch</span>
                    <input
                      id="a_t3"
                      type="text"
                      value={trainingT3}
                      onChange={(e) => setTrainingT3(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block font-bold text-amber-400 tracking-wider font-mono">LOGO CHANGE</label>
                <div className="flex items-center gap-3">
                  <input type="file" id="logoInput" accept="image/*" onChange={handleLogoUpload} className="text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-amber-400 file:text-slate-950 hover:file:bg-amber-300 cursor-pointer" />
                  <img id="logoPreview" src={logoPreviewSrc} width="60" alt="Preview" className="w-12 h-12 object-cover rounded-xl border border-slate-700" />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block font-bold text-amber-400 tracking-wider font-mono">GOOGLE MEET LINK - TEACHER</label>
                <input
                  id="meetInput"
                  type="url"
                  value={trainingMeetLink}
                  onChange={(e) => setTrainingMeetLink(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block font-bold text-amber-400 tracking-wider font-mono">TRAINING VISIBILITY (ON / OFF)</label>
                <div className="flex items-center gap-3 p-2.5 bg-slate-950 rounded-xl border border-slate-700">
                  <input
                    type="checkbox"
                    id="trainingIsActiveToggle"
                    checked={trainingIsActive}
                    onChange={(e) => setTrainingIsActive(e.target.checked)}
                    className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
                  />
                  <label htmlFor="trainingIsActiveToggle" className="text-xs font-bold text-slate-200 cursor-pointer">
                    {trainingIsActive ? 'Active (Visible to Students)' : 'Hidden (Turned OFF for Students)'}
                  </label>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="block font-bold text-amber-400 tracking-wider font-mono">TRAINING PROGRESS PREVIEW</label>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-center font-medium">
                  Day 1 - Completed | Day 2 - In Progress | Day 3 - Open
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveAdmin}
                disabled={isSavingTraining}
                className="px-6 py-2.5 rounded-xl bg-[#facc15] hover:bg-yellow-400 text-slate-950 font-black text-xs transition shadow-lg shadow-amber-500/20 cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isSavingTraining ? 'SAVING...' : 'SAVE COURSE'}
              </button>
            </div>
          </div>
        </div>
      )}

      {trainingNotice && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-lg">
          {trainingNotice}
        </div>
      )}

      {/* Courses Table / List */}
      <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>All Events List ({filteredCourses.length + 1})</span>
          </h3>
          <span className="text-[11px] text-slate-400 font-mono">
            Active in Student App: {filteredCourses.filter((c) => c.isActive !== false).length + (trainingIsActive ? 1 : 0)} / {filteredCourses.length + 1}
          </span>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <BookOpen className="w-10 h-10 mx-auto text-slate-600 mb-2" />
            <p className="text-sm font-medium">No courses found matching your filter.</p>
            <button
              onClick={handleOpenAddModal}
              className="mt-3 px-4 py-1.5 rounded-xl bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 text-xs font-bold transition inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Course Now</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 text-slate-400 uppercase tracking-wider font-mono text-[10px] border-b border-slate-800">
                  <th className="py-3.5 px-4 font-bold">Logo</th>
                  <th className="py-3.5 px-4 font-bold">Course Name & Details</th>
                  <th className="py-3.5 px-4 font-bold">Category Tag</th>
                  <th className="py-3.5 px-4 font-bold">Video Link</th>
                  <th className="py-3.5 px-4 font-bold">Status</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {/* 14th Item - Training Period */}
                <tr className="hover:bg-slate-800/40 transition group bg-amber-500/10 border-b border-amber-500/30">
                  <td className="py-3.5 px-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-2xl shadow-sm overflow-hidden flex-shrink-0">
                      <img src={logoPreviewSrc || 'FUNCLUB_logo.png'} alt="Training Logo" className="w-full h-full object-cover" />
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors flex items-center gap-2">
                      <span>3 Day Training Period (Item #14)</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                        TRAINING
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                      {trainingT1} &bull; {trainingT2} &bull; {trainingT3}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-slate-950 bg-amber-400 shadow-sm">
                      TRAINING
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className="text-slate-400 text-[11px] font-mono">
                      No Video Set
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={handleToggleTrainingActive}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        trainingIsActive
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                          : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {trainingIsActive ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onEditTraining({ id: 14, name: '3 Day Training Period' })}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-400 text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>EDIT</span>
                      </button>
                      <button
                        onClick={() => deleteEvent(14)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>DELETE</span>
                      </button>
                    </div>
                  </td>
                </tr>
                {filteredCourses.map((course) => {
                  const active = course.isActive !== false;
                  return (
                    <tr 
                      key={course.id}
                      className="hover:bg-slate-800/40 transition group"
                    >
                      {/* Logo / Image */}
                      <td className="py-3.5 px-4">
                        <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-2xl shadow-sm overflow-hidden flex-shrink-0">
                          {course.imageUrl ? (
                            <img 
                              src={course.imageUrl} 
                              alt={course.name || 'Course'} 
                              className="w-full h-full object-cover" 
                            />
                          ) : course.emoji ? (
                            <span>{course.emoji}</span>
                          ) : (
                            <BookOpen className="w-6 h-6 text-slate-500" />
                          )}
                        </div>
                      </td>

                      {/* Name & Subtitle */}
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors flex items-center gap-2">
                          <span>{course.name}</span>
                          {course.pricePoints ? (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-400/20">
                              {course.pricePoints} Coins
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Free
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5 max-w-sm">
                          {course.subtitle || 'Learn step-by-step from beginner to pro.'}
                        </p>
                      </td>

                      {/* Tag */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white bg-gradient-to-r ${course.badgeColor || 'from-amber-500 to-yellow-600'} shadow-sm`}>
                          {course.tag}
                        </span>
                      </td>

                      {/* Video Link */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {course.videoUrl ? (
                          <a
                            href={course.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 transition text-[11px] font-semibold"
                          >
                            <Video className="w-3.5 h-3.5 text-rose-400" />
                            <span>Watch Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-500 text-[11px] font-mono">
                            No Video Set
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          onClick={() => {
                            onSaveCourse({
                              ...course,
                              isActive: !active
                            });
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                            active
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                              : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
                          }`}
                        >
                          {active ? (
                            <>
                              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>Hidden</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Action Buttons: EDIT & DELETE */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEditModal(course)}
                            className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>EDIT</span>
                          </button>

                          <button
                            onClick={() => setCourseToDelete(course)}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>DELETE</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* ADD / EDIT COURSE FORM MODAL                             */}
      {/* ========================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center text-lg">
                  {editingCourseId ? '✏️' : '✨'}
                </span>
                <div>
                  <h3 className="text-lg font-black text-white font-display">
                    {editingCourseId ? 'Edit Course Details' : 'Add New Course'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Saves to Firestore collection <code className="text-amber-400">courses</code>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form Scrollable Body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto space-y-4 py-4 pr-1 text-xs">
              
              {/* Course Name */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Course Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sahi Al Quran, Video Editing, Spoken English"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs font-semibold"
                />
              </div>

              {/* Course Logo Upload & Emoji Preset */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Course Logo / Image Upload
                </label>
                
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
                  {/* Preview Box */}
                  <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-amber-400/60 flex items-center justify-center text-3xl shadow-inner overflow-hidden flex-shrink-0">
                    {imageUrl ? (
                      <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span>{emoji || '📖'}</span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2 text-center sm:text-left w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs hover:bg-amber-300 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Image from Gallery</span>
                      </button>

                      {imageUrl && (
                        <button
                          type="button"
                          onClick={() => setImageUrl('')}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-xs font-bold transition cursor-pointer"
                        >
                          Remove Image
                        </button>
                      )}
                    </div>
                    
                    <p className="text-[11px] text-slate-400">
                      Or select an Emoji icon below if no photo is uploaded:
                    </p>

                    {/* Emoji Selectors */}
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_EMOJIS.map((e) => (
                        <button
                          key={e}
                          type="button"
                          onClick={() => {
                            setEmoji(e);
                            if (imageUrl) setImageUrl('');
                          }}
                          className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition cursor-pointer ${
                            emoji === e && !imageUrl
                              ? 'bg-amber-400/30 border border-amber-400 scale-110'
                              : 'bg-slate-800 hover:bg-slate-700'
                          }`}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* WhatsApp Apply Number */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  WhatsApp Apply Number
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="8801XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs font-mono"
                />
              </div>

              {/* Category Tag Input & Group */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Category Tag <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={tag}
                    onChange={(e) => handleTagChange(e.target.value)}
                    placeholder="e.g. ISLAMIC, EDITING, DESIGN"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs font-semibold uppercase"
                  />
                  {/* Preset quick buttons */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {CATEGORY_TAGS.slice(0, 6).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleTagChange(preset)}
                        className={`text-[10px] px-2 py-0.5 rounded-md font-bold transition cursor-pointer ${
                          tag === preset
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Filter Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-amber-400 text-xs font-semibold"
                  >
                    <option value="islamic">📖 Islamic</option>
                    <option value="earning">🎯 Earning Work</option>
                    <option value="freelancing">💻 Freelancing &amp; Skills</option>
                    <option value="language">🗣️ Language</option>
                    <option value="all">🎓 All / Combo</option>
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Controls which student home category tab this course appears under.
                  </p>
                </div>
              </div>

              {/* Short Description */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Learn pure Quran with Tajweed step by step"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs leading-relaxed"
                />
              </div>

              {/* Course Video Link / YouTube Link */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-rose-400" />
                  <span>Course Video Link / YouTube Link</span>
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs font-mono"
                />
              </div>

              {/* Price / Points & Status Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-amber-400" />
                    <span>Price / Coin (Optional)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pricePoints}
                    onChange={(e) => setPricePoints(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    placeholder="0 for Free"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">0 = Free enrollment for students</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Course Visibility (isActive)
                  </label>
                  <div className="flex items-center gap-3 p-2 bg-slate-950 rounded-xl border border-slate-700">
                    <input
                      type="checkbox"
                      id="isActiveToggle"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 accent-amber-400 rounded cursor-pointer"
                    />
                    <label htmlFor="isActiveToggle" className="text-xs font-bold text-slate-200 cursor-pointer">
                      {isActive ? 'Active (Visible to Students)' : 'Hidden (Draft Mode)'}
                    </label>
                  </div>
                </div>
              </div>

              {editingCourseId === 'watch_and_win' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30">
                  <div>
                    <label className="block text-xs font-bold text-amber-300 mb-1.5">
                      Coin Per Video (Reward)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={pointsPerVideo}
                      onChange={(e) => setPointsPerVideo(Math.max(1, parseInt(e.target.value, 10) || 10))}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-400/40 text-white focus:outline-none focus:border-amber-400 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-amber-300 mb-1.5">
                      Min Redeem Coin
                    </label>
                    <input
                      type="number"
                      min="100"
                      step="100"
                      value={minRedeemPoints}
                      onChange={(e) => setMinRedeemPoints(Math.max(100, parseInt(e.target.value, 10) || 5000))}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-amber-400/40 text-white focus:outline-none focus:border-amber-400 text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isSaving ? (
                    <span>Saving to Firestore...</span>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>SAVE COURSE</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DELETE CONFIRMATION MODAL                                */}
      {/* ========================================================= */}
      {courseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-rose-500/50 rounded-3xl p-6 shadow-2xl text-slate-100 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-white mb-1">
              Delete Course?
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Are you sure you want to permanently delete <strong>{courseToDelete.name}</strong> from Firestore?
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setCourseToDelete(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================= */}
      {/* ARABIC COURSE 5-LEVELS & SEASON PDF ADMIN EDITOR          */}
      {/* ========================================================= */}
      <ArabicCourseAdminModal
        isOpen={isArabicAdminOpen}
        onClose={() => setIsArabicAdminOpen(false)}
        onOpenBasicCourseEdit={() => {
          const arabicCourse = courses.find((c) => c.id === 'arabic_language');
          if (arabicCourse) {
            handleOpenBasicEditModal(arabicCourse);
          }
        }}
      />

      {isWatchWinControlOpen && (() => {
        const watchWinCourse = courses.find(
          (c) =>
            c.id === 'watch_and_win' ||
            (c.name || '').trim().toLowerCase() === 'watch & win'
        );
        if (!watchWinCourse) return null;
        return (
          <WatchAndWinControlPage
            course={watchWinCourse}
            onSaveCourse={onSaveCourse}
            onBack={() => setIsWatchWinControlOpen(false)}
            isAdmin={isAdmin}
            adminName={adminName}
          />
        );
      })()}
    </div>
  );
};
