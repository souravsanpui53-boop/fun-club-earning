import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface ArabicStudyItem {
  num?: string;
  ar: string;
  bn: string;
  meaning?: string;
}

export interface ArabicSeason {
  title: string;
  pdf: string;
  photo?: string;
  hasPhoto?: boolean;
  studyItems?: ArabicStudyItem[];
}

export interface ArabicLevelItem {
  id: number;
  title: string;
  desc: string;
  photo?: string;
  hasPhoto?: boolean;
  seasons: ArabicSeason[];
}

export interface ArabicQuestionItem {
  q: string;
  correct: string;
  options?: string[];
  answerIndex?: number;
}

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export function toBanglaNumber(num: number): string {
  return String(num)
    .split('')
    .map((d) => BANGLA_DIGITS[Number(d)] ?? d)
    .join('');
}

// 28 Arabic Letters preloaded in Level 1 Season 1
const LEVEL_1_SEASON_1_ITEMS: ArabicStudyItem[] = [
  { num: '১', ar: 'ا', bn: 'আলিফ' },
  { num: '২', ar: 'ب', bn: 'বা' },
  { num: '৩', ar: 'ت', bn: 'তা' },
  { num: '৪', ar: 'ث', bn: 'ছা' },
  { num: '৫', ar: 'ج', bn: 'জীম' },
  { num: '৬', ar: 'ح', bn: 'হা' },
  { num: '৭', ar: 'خ', bn: 'খা' },
  { num: '৮', ar: 'د', bn: 'দাল' },
  { num: '৯', ar: 'ذ', bn: 'জাল' },
  { num: '১০', ar: 'ر', bn: 'রা' },
  { num: '১১', ar: 'ز', bn: 'যা' },
  { num: '১২', ar: 'س', bn: 'সিন' },
  { num: '১৩', ar: 'ش', bn: 'শিন' },
  { num: '১৪', ar: 'ص', bn: 'সোয়াদ' },
  { num: '১৫', ar: 'ض', bn: 'দোয়াদ' },
  { num: '১৬', ar: 'ط', bn: 'তোয়া' },
  { num: '১৭', ar: 'ظ', bn: 'জোয়া' },
  { num: '১৮', ar: 'ع', bn: 'আইন' },
  { num: '১৯', ar: 'غ', bn: 'গাইন' },
  { num: '২০', ar: 'ف', bn: 'ফা' },
  { num: '২১', ar: 'ق', bn: 'ক্বাফ' },
  { num: '২২', ar: 'ك', bn: 'কাফ' },
  { num: '২৩', ar: 'ل', bn: 'লাম' },
  { num: '২৪', ar: 'م', bn: 'মীম' },
  { num: '২৫', ar: 'ن', bn: 'নূন' },
  { num: '২৬', ar: 'هـ', bn: 'হা' },
  { num: '২৭', ar: 'و', bn: 'ওয়াও' },
  { num: '২৮', ar: 'ي', bn: 'ইয়া' },
];

// 5 Levels: 4 study levels + 1 Certificate level
export const DEFAULT_ARABIC_LEVELS: ArabicLevelItem[] = [
  {
    id: 1,
    title: 'LEVEL 1 - আরবি Grammar & Sentence Structure',
    desc: 'এইটা সবার আগে, একদম প্রথম থেকে',
    hasPhoto: false,
    seasons: [
      {
        title: 'সিজন ১ - আরবি হরফ চেনা + বাংলা উচ্চারণ সহ',
        pdf: '',
        studyItems: LEVEL_1_SEASON_1_ITEMS,
      },
      { title: 'সিজন ২ - আমি, তুমি, সে - এইগুলো আরবিতে কি বলে', pdf: '', studyItems: [] },
      { title: 'সিজন ৩ - ছোট বাক্য বানানো: আনা মুসলিম - আমি মুসলিম', pdf: '', studyItems: [] },
    ],
  },
  {
    id: 2,
    title: 'LEVEL 2 - Daily Conversation & Vocabulary',
    desc: '১ নম্বর পাশ করলেই এই তালা খুলবে',
    hasPhoto: false,
    seasons: [
      { title: 'সিজন ১ - সালাম, কেমন আছো, ধন্যবাদ', pdf: '', studyItems: [] },
      { title: 'সিজন ২ - আরবি + বাংলা উচ্চারণ + মানে', pdf: '', studyItems: [] },
      { title: 'সিজন ৩ - দোকানে, বাসায়, মসজিদে কি বলতে হয়', pdf: '', studyItems: [] },
    ],
  },
  {
    id: 3,
    title: 'LEVEL 3 - Quranic Vocabulary & Meaning',
    desc: '২ নম্বর শেষ হলে এইটা খুলবে',
    hasPhoto: false,
    seasons: [
      { title: 'সিজন ১ - কুরআনের ছোট ছোট শব্দ', pdf: '', studyItems: [] },
      { title: 'সিজন ২ - সূরা ফাতিহার প্রতিটা শব্দের মানে', pdf: '', studyItems: [] },
      { title: 'সিজন ৩ - নামাজে আমরা যা পড়ি, তার মানে কি', pdf: '', studyItems: [] },
    ],
  },
  {
    id: 4,
    title: 'LEVEL 4 - Reading & Writing Arabic Script',
    desc: 'সবচেয়ে লাস্ট, সবচেয়ে বড় লেভেল',
    hasPhoto: false,
    seasons: [
      { title: 'সিজন ১ - আরবি লিখতে শেখা', pdf: '', studyItems: [] },
      { title: 'সিজন ২ - নিজে নিজে এক লাইন আরবি পড়তে পারা', pdf: '', studyItems: [] },
      { title: 'সিজন ৩ - ফাইনাল পরীক্ষা + সার্টিফিকেট', pdf: '', studyItems: [] },
    ],
  },
  {
    id: 5,
    title: 'LEVEL 5 - Certificate',
    desc: 'সব লেভেল শেষ করলে সার্টিফিকেট',
    hasPhoto: false,
    seasons: [
      { title: 'সিজন ১ - ফাইনাল রিভিউ', pdf: '', studyItems: [] },
      { title: 'সিজন ২ - সার্টিফিকেট পরীক্ষা', pdf: '', studyItems: [] },
      { title: 'সিজন ৩ - সার্টিফিকেট ডাউনলোড', pdf: '', studyItems: [] },
    ],
  },
];

// Built-in default question banks so quizzes work immediately even before PDF upload
export const DEFAULT_ARABIC_QUESTION_BANKS: Record<number, ArabicQuestionItem[]> = {
  1: [
    { q: 'ا (আলিফ) হরফটির বাংলা উচ্চারণ কি?', correct: 'আলিফ' },
    { q: 'ب (বা) হরফটির মাখরাজ কি?', correct: 'দুই ঠোঁটের ভেজা অংশ মিলিত হয়ে' },
    { q: 'আরবিতে "আমি" কি বলে?', correct: 'আনা (أَنَا)' },
    { q: 'আরবিতে "তুমি (পুরুষ)" কি বলে?', correct: 'আনতা (أَنْتَ)' },
    { q: 'আরবিতে "সে (পুরুষ)" কি বলে?', correct: 'হুয়া (هُوَ)' },
    { q: 'আরবিতে "আমরা" কি বলে?', correct: 'নাহনু (نَحْنُ)' },
    { q: '"আনা মুসলিমুন" (أَنَا مُسْلِمٌ) এর বাংলা অর্থ কি?', correct: 'আমি একজন মুসলিম' },
    { q: '"হুয়া ত্বালিবুন" (هُوَ طَالِبٌ) এর বাংলা অর্থ কি?', correct: 'সে একজন ছাত্র' },
    { q: '"আল্লাহু রাব্বুনা" (اللّٰهُ رَبُّنَا) এর অর্থ কি?', correct: 'আল্লাহ আমাদের রব' },
    { q: '"আল-কুরআনু কিতাবুনা" এর অর্থ কি?', correct: 'কুরআন আমাদের কিতাব' },
    { q: 'আরবি হরফ মোট কয়টি?', correct: '২৮টি' },
    { q: 'ك (কাফ) ও ق (ক্বাফ) এর মধ্যে পার্থক্য কি?', correct: 'ক্বাফ জিহ্বার গোড়া থেকে ভারী এবং কাফ হালকা' },
    { q: 'আরবিতে "আমার নাম" কি বলে?', correct: 'ইসমী (اِسْمِي)' },
    { q: 'আরবিতে "আমার বই" কি বলে?', correct: 'কিতাবী (كِتَابِي)' },
    { q: '"হাযা" (هٰذَا) শব্দের অর্থ কি?', correct: 'এই / এটি (কাছের বস্তু)' },
  ],
  2: [
    { q: 'আরবিতে "কেমন আছেন / আছো" কি বলে?', correct: 'কাইফা হালুকা? (كَيْفَ حَالُكَ؟)' },
    { q: '"আমি ভালো আছি আলহামদুলিল্লাহ" এর আরবি কি?', correct: 'আনা বিখাইরিন আলহামদুলিল্লাহ' },
    { q: 'আরবিতে "ধন্যবাদ" কি বলে?', correct: 'শুকরান (شُكْرًا)' },
    { q: 'শুকরান বললে উত্তরে কি বলতে হয়?', correct: 'আফওয়ান (عَفْوًا)' },
    { q: 'আরবিতে "সুপ্রভাত / শুভ সকাল" কি বলে?', correct: 'সাবাহুল খাইর (صَبَاحُ الخَيْر)' },
    { q: 'সাবাহুল খাইর এর উত্তরে কি বলা হয়?', correct: 'সাবাহুন নূর (صَبَاحُ النُّور)' },
    { q: 'আরবিতে "শুভ সন্ধ্যা" কি বলে?', correct: 'মাসাআল খাইর (مَسَاءُ الخَيْر)' },
    { q: 'বিদায় জানানোর সময় কি বলা হয়?', correct: 'মা’আস সালামাহ (مَعَ السَّلَامَة)' },
    { q: '"স্বাগতম / Welcome" এর আরবি কি?', correct: 'আহলান ওয়া সাহলান (أَهْلًا وَسَهْلًا)' },
    { q: 'দোকানে "কত দাম?" জিজ্ঞেস করতে কি বলে?', correct: 'বিকাম হাযা? (بِكَمْ هٰذَا؟)' },
    { q: '"মসজিদ কোথায়?" এর আরবি কি?', correct: 'আইনাল মাসজিদ? (أَيْنَ الْمَسْجِدُ؟)' },
    { q: 'আরবিতে "পানি" কে কি বলে?', correct: 'মাউন / ময়াহ (مَاءٌ)' },
    { q: 'আরবিতে "খাবার" কে কি বলে?', correct: 'ত্বাআম (طَعَام)' },
    { q: '"আইনা তাযহাব?" এর অর্থ কি?', correct: 'তুমি কোথায় যাচ্ছ?' },
  ],
  3: [
    { q: 'কুরআনের "রব" (رَبّ) শব্দের অর্থ কি?', correct: 'প্রতিপালক ও স্রষ্টা' },
    { q: 'কুরআনের "নূর" (نُور) শব্দের অর্থ কি?', correct: 'আলো বা জ্যোতি' },
    { q: '"জান্নাত" (جَنَّة) শব্দের মূল অর্থ কি?', correct: 'বাগান বা চিরসুখের বাসস্থান' },
    { q: '"রহমত" (رَحْمَة) শব্দের অর্থ কি?', correct: 'দয়া ও অনুগ্রহ' },
    { q: 'সূরা ফাতিহার "আলহামদু লিল্লাহ" এর অর্থ কি?', correct: 'সমস্ত প্রশংসা একমাত্র আল্লাহর জন্য' },
    { q: '"মালিকি ইয়াওমিদ্দীন" (مَالِكِ يَوْمِ الدِّينِ) এর অর্থ কি?', correct: 'বিচার দিবসের একমাত্র মালিক' },
    { q: '"ইয়্যাকা না’বুদু" (إِيَّاكَ نَعْبُدُ) এর অর্থ কি?', correct: 'আমরা কেবল আপনারই ইবাদত করি' },
    { q: '"ইহদিনাস সিরাতাল মুস্তাকীম" এর অর্থ কি?', correct: 'আমাদের সরল-সঠিক পথ প্রদর্শন করুন' },
    { q: 'রুকুতে "সুবহানা রাব্বিয়াল আজীম" এর অর্থ কি?', correct: 'আমার মহান প্রতিপালকের পবিত্রতা ঘোষণা করছি' },
    { q: 'সিজদায় "সুবহানা রাব্বিয়াল আ’লা" এর অর্থ কি?', correct: 'আমার সর্বোচ্চ প্রতিপালকের পবিত্রতা ঘোষণা করছি' },
    { q: '"তাকওয়া" (تَقْوَى) শব্দের অর্থ কি?', correct: 'আল্লাহভীতি ও পরহেজগারি' },
    { q: '"মুত্তাকীন" কাদের বলা হয়?', correct: 'যারা আল্লাহকে ভয় করে সৎপথে চলে' },
    { q: '"আস-সালাত" (الصَّلَاة) শব্দের শাব্দিক অর্থ কি?', correct: 'দুআ, রহমত ও সংযোগ' },
  ],
  4: [
    { q: 'আরবি হরফ যুক্ত হওয়ার সময় কয়টি রূপ নেয়?', correct: '৩টি: শুরুতে, মাঝে ও শেষে' },
    { q: 'কোন ৬টি হরফ বামের হরফের সাথে জোড়া লাগে না?', correct: 'ا, د, ذ, ر, ز, ও و' },
    { q: 'আরবিতে যের (Kasrah) এর উচ্চারণ কি প্রকাশ করে?', correct: 'ই-কার (i সাউন্ড)' },
    { q: 'আরবিতে যবর (Fathah) এর উচ্চারণ কি প্রকাশ করে?', correct: 'আ-কার (a সাউন্ড)' },
    { q: 'আরবিতে পেশ (Dammah) এর উচ্চারণ কি প্রকাশ করে?', correct: 'উ-কার (u সাউন্ড)' },
    { q: 'সাকিন বা জযম (ْ) এর কাজ কি?', correct: 'হরফকে থামানো বা হসন্তযুক্ত করা' },
    { q: 'তাশদীদ (ّ) যুক্ত হরফ কয়বার উচ্চারিত হয়?', correct: 'দুইবার (প্রথমবার সাকিন, পরের বার হরকত)' },
    { q: 'তানবীন (ً ٍ ٌ) এর মূল শব্দ কি?', correct: 'নূন সাকিনের ধ্বনি (আন, ইন, উন)' },
    { q: '"বিসমিল্লাহির রাহমানির রাহীম" এর অর্থ কি?', correct: 'পরম করুণাময় অসীম দয়ালু আল্লাহর নামে' },
    { q: 'কুরআন পড়ার মূল নিয়মাবলীকে কি বলা হয়?', correct: 'ইলমে তাজবীদ' },
    { q: 'মাদ্দ (طَبِيعِي) কত আলিফ পরিমাণ টানতে হয়?', correct: '১ আলিফ পরিমাণ' },
    { q: 'ওয়াকফ (وقف) চিহ্নের অর্থ কি?', correct: 'আয়াত বা শব্দে থামা' },
  ],
};

// Local storage helpers
export function getLocalArabicLevels(): ArabicLevelItem[] {
  try {
    const saved = localStorage.getItem('LEVELS_DATA');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length >= 4) {
        return parsed.map((lvl: ArabicLevelItem) => {
          const defLvl = DEFAULT_ARABIC_LEVELS.find((d) => d.id === lvl.id);
          return {
            ...lvl,
            seasons: lvl.seasons.map((s, idx) => ({
              ...s,
              studyItems:
                s.studyItems && s.studyItems.length > 0
                  ? s.studyItems
                  : defLvl?.seasons[idx]?.studyItems || [],
            })),
          };
        });
      }
    }
  } catch {}
  return DEFAULT_ARABIC_LEVELS;
}

export function getLocalQuizBank(levelId: number): ArabicQuestionItem[] {
  try {
    const saved = localStorage.getItem(`qb_${levelId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_ARABIC_QUESTION_BANKS[levelId] || DEFAULT_ARABIC_QUESTION_BANKS[1] || [];
}

export function getLocalLevelPhoto(levelId: number): string {
  try {
    return localStorage.getItem(`arabic_photo_${levelId}`) || '';
  } catch {
    return '';
  }
}

export function getLocalSeasonPhoto(levelId: number, seasonIdx: number): string {
  try {
    const key = `arabic_photo_${levelId}_s${seasonIdx}`;
    const specific = localStorage.getItem(key);
    if (specific !== null) {
      return specific;
    }
    // Legacy level photo fallback ONLY for Season 1 (index 0) when _s0 has not been set yet
    if (seasonIdx === 0) {
      return localStorage.getItem(`arabic_photo_${levelId}`) || '';
    }
    return '';
  } catch {
    return '';
  }
}

export function getLocalSeasonPhotoTimestamp(levelId: number, seasonIdx: number): number {
  try {
    const raw = localStorage.getItem(`arabic_photo_ts_${levelId}_s${seasonIdx}`);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? num : Date.now();
  } catch {
    return Date.now();
  }
}

export function applyPhotoCacheBust(src: string, timestamp?: number): string {
  if (!src) return '';
  if (src.startsWith('data:')) return src;
  const ts = timestamp || Date.now();
  const clean = src.replace(/([?&])t=\d+/g, '$1').replace(/[?&]$/, '');
  const sep = clean.includes('?') ? '&' : '?';
  return `${clean}${sep}t=${ts}`;
}

// Convert and compress uploaded JPG/PNG image cleanly into base64 JPG for Firestore + localStorage
export async function compressImageToDataUrl(file: File, maxWidth = 1400): Promise<string> {
  if (file.type.includes('svg') || file.name.toLowerCase().endsWith('.svg')) {
    throw new Error('SVG ফাইল অনুমোদিত নয়। শুধুমাত্র JPG বা PNG ছবি দিন।');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ফটো পড়তে সমস্যা হয়েছে'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('ছবি লোড করতে সমস্যা হয়েছে'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        const scale = Math.min(1, maxWidth / Math.max(1, width));
        width = Math.round(width * scale);
        height = Math.round(height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        // Fill white backdrop so transparent PNGs convert cleanly to JPG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.92;
        let jpgDataUrl = canvas.toDataURL('image/jpeg', quality);
        // Ensure well within Firestore 1MB limit (~750KB max)
        while (jpgDataUrl.length > 750 * 1024 && quality > 0.5) {
          quality -= 0.1;
          jpgDataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(jpgDataUrl);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

// Firestore real-time subscriptions
export function subscribeToArabicLevels(onUpdate: (levels: ArabicLevelItem[]) => void) {
  const ref = doc(db, 'app_settings', 'arabic_course_levels');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.levels) && data.levels.length >= 4) {
          const merged = data.levels.map((lvl: ArabicLevelItem) => {
            const defLvl = DEFAULT_ARABIC_LEVELS.find((d) => d.id === lvl.id);
            return {
              ...lvl,
              seasons: (lvl.seasons || []).map((s, idx) => ({
                ...s,
                studyItems:
                  s.studyItems && s.studyItems.length > 0
                    ? s.studyItems
                    : defLvl?.seasons[idx]?.studyItems || [],
              })),
            };
          });
          try {
            localStorage.setItem('LEVELS_DATA', JSON.stringify(merged));
          } catch {}
          onUpdate(merged);
          return;
        }
      }
      onUpdate(getLocalArabicLevels());
    },
    (err) => {
      console.warn('subscribeToArabicLevels fallback:', err);
      onUpdate(getLocalArabicLevels());
    }
  );
}

export async function saveArabicLevelsToFirestore(levels: ArabicLevelItem[]): Promise<void> {
  const sanitizedLevels = levels.map(({ photo, ...rest }) => ({
    ...rest,
    hasPhoto: rest.hasPhoto || Boolean(photo),
    seasons: (rest.seasons || []).map(({ photo: sPhoto, ...sRest }) => ({
      ...sRest,
      hasPhoto: sRest.hasPhoto || Boolean(sPhoto),
    })),
  }));
  try {
    localStorage.setItem('LEVELS_DATA', JSON.stringify(sanitizedLevels));
  } catch {}
  const path = 'app_settings/arabic_course_levels';
  try {
    await setDoc(
      doc(db, 'app_settings', 'arabic_course_levels'),
      {
        levels: sanitizedLevels,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeToArabicLevelPhoto(levelId: number, onUpdate: (photoUrl: string) => void) {
  const ref = doc(db, 'app_settings', `arabic_photo_${levelId}`);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const remotePhoto = typeof data.photo === 'string' ? data.photo : '';
        try {
          if (remotePhoto) {
            localStorage.setItem(`arabic_photo_${levelId}`, remotePhoto);
          } else {
            localStorage.removeItem(`arabic_photo_${levelId}`);
          }
        } catch {}
        onUpdate(remotePhoto);
        return;
      }
      onUpdate(getLocalLevelPhoto(levelId));
    },
    (err) => {
      console.warn(`subscribeToArabicLevelPhoto (${levelId}) fallback:`, err);
      onUpdate(getLocalLevelPhoto(levelId));
    }
  );
}

export async function saveArabicLevelPhotoToFirestore(levelId: number, photo: string): Promise<void> {
  try {
    localStorage.setItem(`arabic_photo_${levelId}`, photo);
  } catch {}
  const path = `app_settings/arabic_photo_${levelId}`;
  try {
    await setDoc(
      doc(db, 'app_settings', `arabic_photo_${levelId}`),
      {
        levelId,
        photo,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeToArabicSeasonPhoto(
  levelId: number,
  seasonIdx: number,
  onUpdate: (photoUrl: string, updatedAt?: number) => void
) {
  const docId = `arabic_photo_${levelId}_s${seasonIdx}`;
  const tsKey = `arabic_photo_ts_${levelId}_s${seasonIdx}`;
  const ref = doc(db, 'app_settings', docId);
  let cancelled = false;

  const unsubscribe = onSnapshot(
    ref,
    async (snap) => {
      if (cancelled) return;
      if (snap.exists()) {
        const data = snap.data();
        const remotePhoto = typeof data.photo === 'string' ? data.photo : '';
        const ts =
          typeof data.updatedTimestamp === 'number'
            ? data.updatedTimestamp
            : Date.now();
        try {
          localStorage.setItem(docId, remotePhoto);
          localStorage.setItem(tsKey, String(ts));
          if (seasonIdx === 0) {
            if (remotePhoto) {
              localStorage.setItem(`arabic_photo_${levelId}`, remotePhoto);
            } else {
              localStorage.removeItem(`arabic_photo_${levelId}`);
            }
          }
        } catch {}
        onUpdate(remotePhoto, ts);
        return;
      }

      // Only Season 1 (seasonIdx === 0) checks legacy level photo if _s0 does not exist yet
      if (seasonIdx === 0) {
        try {
          const legacySnap = await getDoc(doc(db, 'app_settings', `arabic_photo_${levelId}`));
          if (!cancelled && legacySnap.exists()) {
            const legacyPhoto =
              typeof legacySnap.data()?.photo === 'string' ? legacySnap.data().photo : '';
            if (legacyPhoto) {
              const ts = Date.now();
              try {
                localStorage.setItem(docId, legacyPhoto);
                localStorage.setItem(tsKey, String(ts));
              } catch {}
              onUpdate(legacyPhoto, ts);
              return;
            }
          }
        } catch {}
      }

      if (!cancelled) {
        onUpdate(
          getLocalSeasonPhoto(levelId, seasonIdx),
          getLocalSeasonPhotoTimestamp(levelId, seasonIdx)
        );
      }
    },
    (err) => {
      console.warn(`subscribeToArabicSeasonPhoto (${levelId}, s${seasonIdx}) fallback:`, err);
      if (!cancelled) {
        onUpdate(
          getLocalSeasonPhoto(levelId, seasonIdx),
          getLocalSeasonPhotoTimestamp(levelId, seasonIdx)
        );
      }
    }
  );

  return () => {
    cancelled = true;
    unsubscribe();
  };
}

export async function saveArabicSeasonPhotoToFirestore(
  levelId: number,
  seasonIdx: number,
  photo: string
): Promise<number> {
  const docId = `arabic_photo_${levelId}_s${seasonIdx}`;
  const ts = Date.now();
  try {
    localStorage.setItem(docId, photo);
    localStorage.setItem(`arabic_photo_ts_${levelId}_s${seasonIdx}`, String(ts));
    if (seasonIdx === 0) {
      if (photo) {
        localStorage.setItem(`arabic_photo_${levelId}`, photo);
      } else {
        localStorage.removeItem(`arabic_photo_${levelId}`);
      }
    }
  } catch {}
  const path = `app_settings/${docId}`;
  try {
    await setDoc(doc(db, 'app_settings', docId), {
      levelId,
      seasonIdx,
      photo,
      updatedTimestamp: ts,
      updatedAt: new Date(ts).toISOString(),
    });
    if (seasonIdx === 0) {
      await setDoc(doc(db, 'app_settings', `arabic_photo_${levelId}`), {
        levelId,
        photo,
        updatedTimestamp: ts,
        updatedAt: new Date(ts).toISOString(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
  return ts;
}

export function subscribeToArabicQuizBank(levelId: number, onUpdate: (questions: ArabicQuestionItem[]) => void) {
  const ref = doc(db, 'app_settings', `arabic_qb_${levelId}`);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          try {
            localStorage.setItem(`qb_${levelId}`, JSON.stringify(data.questions));
          } catch {}
          onUpdate(data.questions);
          return;
        }
      }
      onUpdate(getLocalQuizBank(levelId));
    },
    (err) => {
      console.warn(`subscribeToArabicQuizBank (${levelId}) fallback:`, err);
      onUpdate(getLocalQuizBank(levelId));
    }
  );
}

export async function saveArabicQuizBankToFirestore(levelId: number, questions: ArabicQuestionItem[]): Promise<void> {
  try {
    localStorage.setItem(`qb_${levelId}`, JSON.stringify(questions));
  } catch {}
  const path = `app_settings/arabic_qb_${levelId}`;
  try {
    await setDoc(
      doc(db, 'app_settings', `arabic_qb_${levelId}`),
      {
        levelId,
        questions,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Parse PDF or TXT file into quiz questions & PDF study rows
export async function parseArabicLessonFile(file: File): Promise<{
  questions: ArabicQuestionItem[];
  studyItems: ArabicStudyItem[];
}> {
  let text = '';
  if (file.name.toLowerCase().endsWith('.txt')) {
    text = await file.text();
  } else {
    const win = window as any;
    if (!win.pdfjsLib) {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
        script.onload = () => {
          if (win.pdfjsLib) {
            win.pdfjsLib.GlobalWorkerOptions.workerSrc =
              'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          }
          resolve();
        };
        script.onerror = () => reject(new Error('Failed to load PDF reader library'));
        document.head.appendChild(script);
      });
    }

    if (win.pdfjsLib) {
      const buf = await file.arrayBuffer();
      const pdf = await win.pdfjsLib.getDocument({ data: buf }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const p = await pdf.getPage(i);
        const c = await p.getTextContent();
        text += c.items.map((it: any) => it.str).join('\n') + '\n';
      }
    } else {
      const buf = await file.arrayBuffer();
      text = new TextDecoder('utf-8').decode(buf);
    }
  }

  const parsedQs: ArabicQuestionItem[] = [];
  const parsedStudy: ArabicStudyItem[] = [];

  text.split(/\r?\n/).forEach((line) => {
    const parts = line.split(/[-:=–—]/);
    if (parts.length >= 2) {
      const q = parts[0].trim();
      const a = parts.slice(1).join(' - ').trim();
      if (q.length > 0 && a.length > 0 && q.length < 75) {
        parsedQs.push({ q, correct: a });
        if (parsedStudy.length < 100) {
          parsedStudy.push({
            num: toBanglaNumber(parsedStudy.length + 1),
            ar: q,
            bn: a,
          });
        }
      }
    }
  });

  // Build 4-option MCQs for each parsed question
  const optionPool = Array.from(new Set(parsedQs.map((x) => x.correct)));
  parsedQs.forEach((it) => {
    const distractors = optionPool
      .filter((ans) => ans !== it.correct)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const opts = [...distractors, it.correct].sort(() => Math.random() - 0.5);
    it.options = opts;
    it.answerIndex = opts.indexOf(it.correct);
  });

  return { questions: parsedQs, studyItems: parsedStudy };
}
