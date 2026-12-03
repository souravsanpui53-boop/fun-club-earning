import React, { useState } from 'react';
import { 
  X, 
  BookOpen, 
  Clock, 
  UserCheck, 
  CheckCircle2, 
  PlayCircle, 
  Award, 
  Sparkles, 
  ArrowRight,
  FileText
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { CourseDefinition } from '../data/courses';
import { playSound } from '../lib/sound';
import { ArabicLanguageModal } from './ArabicLanguageModal';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface CourseModalProps {
  course: CourseDefinition | null;
  isOpen: boolean;
  onClose: () => void;
  onRewardCoins?: (amount: number, reason: string) => void;
  studentId?: string;
}

export const CourseModal: React.FC<CourseModalProps> = ({
  course,
  isOpen,
  onClose,
  onRewardCoins,
  studentId,
}) => {
  const [activeTab, setActiveTab] = useState<'syllabus' | 'lesson'>('syllabus');
  const [completedLesson, setCompletedLesson] = useState<boolean>(false);
  const [claimedReward, setClaimedReward] = useState<boolean>(false);

  usePhoneBackLayer(
    'course-modal-lesson',
    isOpen && course !== null && course.id !== 'arabic_language' && activeTab === 'lesson',
    () => setActiveTab('syllabus'),
    BACK_PRIORITY.CHECKOUT
  );

  if (!isOpen || !course) return null;

  if (course.id === 'arabic_language') {
    return (
      <ArabicLanguageModal
        isOpen={isOpen}
        onClose={onClose}
        onRewardCoins={onRewardCoins}
        studentId={studentId}
      />
    );
  }

  const handleStartLesson = () => {
    playSound('click');
    setActiveTab('lesson');
  };

  const handleFinishLesson = () => {
    playSound('win');
    setCompletedLesson(true);
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Glow backdrop */}
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-800/90 border border-slate-700 flex items-center justify-center text-3xl shadow-lg overflow-hidden flex-shrink-0">
              {course.imageUrl ? (
                <img src={course.imageUrl} alt={course.name} className="w-full h-full object-cover" />
              ) : (
                <span>{course.emoji || '📖'}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-white bg-gradient-to-r ${course.badgeColor || 'from-amber-500 to-yellow-600'}`}>
                  {course.tag}
                </span>
                <span className="text-xs text-amber-400 font-mono font-bold">
                  {course.lessonsCount} Lessons
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white font-display mt-0.5">
                {course.name}
              </h2>
              <p className="text-xs text-slate-400 font-medium line-clamp-1">
                {course.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Course Quick Stats */}
        <div className="grid grid-cols-3 gap-2 my-3.5 relative z-10">
          <div className="bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800 text-center">
            <Clock className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-400 block font-medium">Duration</span>
            <span className="text-xs font-bold text-slate-200">{course.duration}</span>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800 text-center">
            <UserCheck className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-400 block font-medium">Instructor</span>
            <span className="text-xs font-bold text-slate-200 truncate block">{course.instructor}</span>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800 text-center">
            <Award className="w-4 h-4 text-purple-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-400 block font-medium">Certificate</span>
            <span className="text-xs font-bold text-slate-200">Verified</span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 mb-3 relative z-10">
          <button
            onClick={() => setActiveTab('syllabus')}
            className={`pb-2 px-3 text-xs font-bold transition cursor-pointer border-b-2 flex items-center gap-1.5 ${
              activeTab === 'syllabus'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Course Syllabus</span>
          </button>
          <button
            onClick={() => setActiveTab('lesson')}
            className={`pb-2 px-3 text-xs font-bold transition cursor-pointer border-b-2 flex items-center gap-1.5 ${
              activeTab === 'lesson'
                ? 'border-amber-400 text-amber-300'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <PlayCircle className="w-3.5 h-3.5" />
            <span>Interactive Lesson 1</span>
          </button>
        </div>

        {/* Tab 1: Syllabus */}
        {activeTab === 'syllabus' && (
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-slate-300 text-xs relative z-10">
            {/* YouTube / Video Lesson Banner if set */}
            {course.videoUrl && (
              <a
                href={course.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-2xl bg-gradient-to-r from-rose-950/60 via-slate-950 to-rose-950/40 border border-rose-500/30 hover:border-rose-400/60 flex items-center justify-between gap-3 transition group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center flex-shrink-0 shadow-md group-hover:scale-105 transition-transform">
                    <PlayCircle className="w-5 h-5 fill-white/20" />
                  </div>
                  <div>
                    <h5 className="font-bold text-white text-xs flex items-center gap-1.5">
                      <span>Watch Full Course Video Lesson</span>
                      <span className="text-[10px] text-rose-400 font-mono">YouTube</span>
                    </h5>
                    <p className="text-[11px] text-slate-400 line-clamp-1">
                      {course.videoUrl}
                    </p>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-rose-600 group-hover:bg-rose-500 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 flex-shrink-0">
                  <span>Watch</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </a>
            )}

            <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800/80">
              <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-1">
                Course Overview
              </h4>
              <p className="leading-relaxed text-slate-300">
                {course.overview}
              </p>
            </div>

            <div>
              {(() => {
                const modules = (course.modules && course.modules.length > 0) 
                  ? course.modules 
                  : [
                      'Introduction & Essential Concepts',
                      'Step-by-Step Hands-On Practice',
                      'Real-World Case Studies & Assignment',
                      'Career & Professional Implementation'
                    ];
                return (
                  <>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <span>Curriculum Modules</span>
                      <span className="text-[10px] text-amber-400 font-mono">({modules.length} Modules)</span>
                    </h4>
                    <div className="space-y-2">
                      {modules.map((mod, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-lg bg-amber-400/15 text-amber-400 font-mono font-bold text-[11px] flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="font-semibold text-slate-200">{mod}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-500">Video + PDF</span>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Tab 2: Interactive Lesson */}
        {activeTab === 'lesson' && (
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 relative z-10">
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-slate-950 to-indigo-950/40 border border-amber-500/20">
              <div className="flex items-center gap-2 mb-1.5 text-amber-300 font-bold text-xs">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Lesson 1: Foundations & Overview</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Welcome to <strong>{course.name}</strong>. In this introductory lesson, you will master the key terminology, workspace setup, and fundamental techniques to excel in this field.
              </p>
            </div>

            {/* Quick Practice Knowledge Check */}
            <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800">
              <h4 className="text-xs font-black text-white mb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span>Student Checkpoint Quiz</span>
              </h4>
              <p className="text-xs text-slate-300 mb-3">
                Question: What is the primary key to achieving success in {course.name}?
              </p>

              <div className="space-y-1.5 mb-3">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-medium text-slate-200 flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center">A</span>
                  <span>Consistent daily practice and applying authentic principles</span>
                </div>
              </div>

              {!completedLesson ? (
                <button
                  onClick={handleFinishLesson}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit Answer & Complete Lesson</span>
                </button>
              ) : (
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Lesson Successfully Completed!</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="pt-3 mt-2 border-t border-slate-800 flex items-center justify-between gap-3 relative z-10">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
          >
            Close
          </button>

          {activeTab === 'syllabus' ? (
            <button
              onClick={handleStartLesson}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs shadow-lg transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Start Learning Lesson 1</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('syllabus')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <BookOpen className="w-4 h-4" />
              <span>Back to Syllabus</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
