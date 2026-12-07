import React from 'react';
import { BookOpen, Sparkles, GraduationCap } from 'lucide-react';
import { CourseDefinition } from '../data/courses';
import { playSound } from '../lib/sound';

interface CourseCardProps {
  course: CourseDefinition;
  onSelect: (course: CourseDefinition) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, onSelect }) => {
  const isLeadWork = course.id === 'lead_generation_work';
  const isArabic = course.id === 'arabic_language';
  const isGlobalFashion = course.id === 'global_fashion_house';

  if (isGlobalFashion) {
    return (
      <div
        onClick={() => {
          playSound('click');
          onSelect(course);
        }}
        className="event-card group relative rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-purple-950/95 via-pink-950/80 to-slate-900 border-2 border-pink-500/60 shadow-xl shadow-pink-500/20 hover:shadow-2xl hover:shadow-pink-500/40 hover:border-pink-400 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between overflow-hidden select-none"
      >
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-pink-500/20 rounded-full blur-2xl group-hover:bg-pink-400/35 transition-all duration-500 pointer-events-none" />

        <div className="flex items-start justify-between gap-2 mb-3.5 relative z-10">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-pink-600 via-purple-600 to-indigo-600 border border-pink-400/60 flex items-center justify-center text-2xl sm:text-3xl shadow-lg shadow-pink-500/30 group-hover:scale-110 transition-transform overflow-hidden">
            {course.imageUrl ? (
              <img src={course.imageUrl} alt={course.name} className="w-full h-full object-cover" />
            ) : (
              <span>{course.emoji || '👗'}</span>
            )}
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-white bg-gradient-to-r from-pink-500 to-rose-600 shadow-md shadow-pink-500/30 flex items-center gap-1 animate-pulse">
            <Sparkles className="w-3 h-3 text-yellow-300" />
            <span>{course.tag || 'FASHION'}</span>
          </span>
        </div>

        <div className="relative z-10 mb-3.5">
          <div className="flex items-center gap-1.5 mb-1">
            <h3 className="font-extrabold text-sm sm:text-base text-white group-hover:text-pink-300 transition-colors font-display leading-tight">
              {course.name || 'Global Fashion House'}
            </h3>
            <Sparkles className="w-3.5 h-3.5 text-pink-400 flex-shrink-0" />
          </div>
          <p className="text-xs text-pink-100/80 leading-normal font-medium">
            {course.subtitle || 'Buy trendy clothes with student discount'}
          </p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-pink-500/30 relative z-10">
          <span className="text-[11px] font-bold text-pink-300 font-mono">
            Event
          </span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 group-hover:from-pink-400 group-hover:to-purple-500 text-white text-xs font-black transition-all shadow-md group-hover:shadow-pink-500/40">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>ENTRY</span>
          </div>
        </div>
      </div>
    );
  }

  if (isArabic) {
    return (
      <div
        onClick={() => {
          playSound('click');
          onSelect(course);
        }}
        className="card group relative rounded-[20px] p-[18px] bg-[#1a2347] border border-sky-500/30 hover:border-sky-400/70 shadow-xl hover:shadow-2xl hover:shadow-sky-500/10 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between overflow-hidden select-none"
        style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
      >
        <div className="absolute -top-12 -right-12 w-28 h-28 bg-sky-500/10 rounded-full blur-2xl group-hover:bg-sky-400/20 transition-all duration-500 pointer-events-none" />
        
        <div className="top flex items-center gap-[12px] relative z-10">
          <span className="text-[28px] select-none flex-shrink-0">{course.emoji || '🌍'}</span>
          <div>
            <span className="badge text-[12px] bg-[#00c2ff] text-black px-[10px] py-[3px] rounded-[20px] font-bold inline-block mb-1">
              {course.tag || 'LANGUAGE • 4 Levels'}
            </span>
            <h2 className="text-[17px] sm:text-[19px] font-bold text-white group-hover:text-amber-300 transition-colors leading-tight">
              {course.name || 'Arabic Language - Fun Club Family'}
            </h2>
            <p className="text-[13px] text-white/70 font-normal mt-0.5">
              {course.subtitle || 'Conversational & Quranic Arabic'}
            </p>
          </div>
        </div>

        <button 
          className="yellow w-full bg-[#ffc800] text-black border-none p-[12px] sm:p-[14px] rounded-[12px] text-[15px] sm:text-[16px] font-extrabold cursor-pointer mt-[14px] hover:bg-[#ffcf1a] active:scale-98 transition shadow-lg flex items-center justify-center gap-2"
          onClick={(e) => {
            e.stopPropagation();
            playSound('click');
            onSelect(course);
          }}
        >
          <span>Start Learning Lesson 1 →</span>
        </button>
      </div>
    );
  }

  return (
    <div
      onClick={() => {
        playSound('click');
        onSelect(course);
      }}
      className={`event-card group relative rounded-3xl p-4 sm:p-5 bg-gradient-to-br ${course.gradient} ${
        isLeadWork 
          ? 'border-2 border-[#facc15] shadow-amber-400/20 ring-1 ring-[#facc15]/40' 
          : 'border border-slate-800/80 hover:border-amber-400/60'
      } shadow-xl hover:shadow-2xl hover:shadow-amber-500/10 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between overflow-hidden select-none`}
    >
      {/* Background Accent glow */}
      <div className="absolute -top-12 -right-12 w-28 h-28 bg-white/5 rounded-full blur-2xl group-hover:bg-amber-400/15 transition-all duration-500 pointer-events-none" />

      {/* Top Card Bar: Emoji Box / Image + Tag */}
      <div className="flex items-start justify-between gap-2 mb-3.5 relative z-10">
        <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-900/90 border ${isLeadWork ? 'border-[#facc15]' : 'border-slate-700/80'} group-hover:border-amber-400/50 flex items-center justify-center text-2xl sm:text-3xl shadow-lg transition-transform group-hover:scale-110 overflow-hidden`}>
          {course.imageUrl ? (
            <img src={course.imageUrl} alt={course.name} className="w-full h-full object-cover" />
          ) : (
            <span>{course.emoji || '📖'}</span>
          )}
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider ${
            course.tag === 'EARNING' 
              ? 'bg-[#facc15] text-slate-950 shadow-md' 
              : course.tag === 'EDITING'
              ? 'bg-blue-500 text-white shadow-md'
              : `text-white bg-gradient-to-r ${course.badgeColor}`
          } shadow-md`}
        >
          {course.tag}
        </span>
      </div>

      {/* Card Info: Name + Subtitle */}
      <div className="relative z-10 mb-3.5">
        <div className="flex items-center gap-1.5 mb-1">
          <h3 className="font-extrabold text-sm sm:text-base text-white group-hover:text-amber-300 transition-colors font-display leading-tight">
            {course.name}
          </h3>
          <Sparkles className="w-3.5 h-3.5 text-amber-400/0 group-hover:text-amber-400 transition-colors flex-shrink-0" />
        </div>
        <p className="text-xs text-slate-300 leading-normal font-medium">
          {course.subtitle}
        </p>
      </div>

      {/* Card Action Footer: "Course" label + "ENTRY" button */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 relative z-10">
        <span className="text-[11px] font-bold text-amber-400/90 font-mono">
          Event
        </span>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 group-hover:bg-amber-300 text-slate-950 text-xs font-black transition-all shadow-md group-hover:shadow-amber-400/30">
          <BookOpen className="w-3.5 h-3.5" />
          <span>ENTRY</span>
        </div>
      </div>
    </div>
  );
};
