export interface WatchAndWinVideoItem {
  id: string;
  name: string;
  url: string;
  chunkDocId?: string;
  chunkCount?: number;
  mimeType?: string;
  sizeBytes: number;
  durationSeconds: number;
  uploadedAt: string;
}

export interface CourseDefinition {
  id: string;
  name: string;
  emoji?: string;
  imageUrl?: string;
  tag: string;
  badgeColor?: string;
  gradient?: string;
  subtitle: string;
  category: 'all' | 'islamic' | 'freelancing' | 'language' | 'earning';
  lessonsCount?: number;
  duration?: string;
  instructor?: string;
  modules?: string[];
  overview?: string;
  videoUrl?: string;
  whatsappNumber?: string;
  pricePoints?: number;
  pointsPerVideo?: number;
  minRedeemPoints?: number;
  watchWinVideos?: WatchAndWinVideoItem[];
  todayMixVideoIds?: string[];
  todayMixDate?: string;
  dailyVideoCount?: number;
  perVideoPoints?: number[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const ALL_COURSES: CourseDefinition[] = [
  {
    id: 'global_fashion_house',
    name: 'Global Fashion House',
    emoji: '👗',
    tag: 'FASHION',
    badgeColor: 'from-pink-500 to-rose-600',
    gradient: 'from-purple-950/95 via-pink-950/80 to-slate-900',
    subtitle: 'Buy trendy clothes with student discount',
    category: 'earning',
    lessonsCount: 1,
    duration: 'Ongoing',
    instructor: 'Global Fashion House Team',
    modules: ['Member Store Access', 'Student Discount & Reseller Commission'],
    overview: 'Shop trendy fashion products with exclusive Fun Club student discounts and reseller commissions.'
  },
  {
    id: 'offer_of_the_week',
    name: 'Offer Of The Week',
    emoji: '🎁',
    tag: 'OFFER',
    badgeColor: 'from-amber-500 to-orange-600',
    gradient: 'from-amber-950/80 via-orange-950/50 to-slate-900/90',
    subtitle: 'Special discount & bonus offer',
    category: 'earning',
    lessonsCount: 10,
    duration: 'Weekly',
    instructor: 'Fun Club Offer Team',
    modules: ['Weekly Special Offer Details', 'Claim Bonus & Rewards'],
    overview: 'Offer Of The Week - Special weekly discounts and bonus rewards for active students.'
  },
  {
    id: 'eid_mega_sale',
    name: 'Eid Mega Sale',
    emoji: '🌙',
    tag: 'SALE',
    badgeColor: 'from-emerald-500 to-teal-600',
    gradient: 'from-emerald-950/80 via-teal-950/50 to-slate-900/90',
    subtitle: 'Grand celebration sale & rewards',
    category: 'earning',
    lessonsCount: 15,
    duration: 'Limited Time',
    instructor: 'Fun Club Celebration Team',
    modules: ['Eid Mega Sale Catalog', 'Special Festival Discounts', 'Gift Hampers & Rewards'],
    overview: 'Eid Mega Sale - Grand festival celebration offering massive discounts, special gifts, and rewards.'
  },
  {
    id: 'wholesaler_partner',
    name: 'Wholesaler Partner',
    emoji: '🤝',
    tag: 'PARTNER',
    badgeColor: 'from-blue-500 to-indigo-600',
    gradient: 'from-blue-950/80 via-indigo-950/50 to-slate-900/90',
    subtitle: 'Join & Earn More',
    category: 'earning',
    lessonsCount: 12,
    duration: 'Ongoing',
    instructor: 'Wholesale Partnership Team',
    modules: ['Wholesale Partnership Benefits', 'Bulk Order Commission System', 'Direct Supply & Earnings'],
    overview: 'Join as a Wholesaler Partner to access bulk products, wholesale pricing, and earn higher commissions.'
  },
  {
    id: 'social_growth_earning',
    name: 'Social Growth Earning',
    emoji: '📈',
    tag: 'EARNING',
    badgeColor: 'from-purple-500 to-pink-600',
    gradient: 'from-purple-950/80 via-pink-950/50 to-slate-900/90',
    subtitle: 'Follower Bariye Commission Nao',
    category: 'earning',
    lessonsCount: 14,
    duration: 'Ongoing',
    instructor: 'Social Growth Team',
    modules: ['Social Media Growth Strategies', 'Follower Engagement & Tracking', 'Commission & Payout System'],
    overview: 'Increase followers and engagement across social channels to earn commissions and rewards.'
  },
  {
    id: 'sahi_al_quran',
    name: 'Sahi Al Quran',
    emoji: '📖',
    tag: 'ISLAMIC',
    badgeColor: 'from-emerald-500 to-teal-600',
    gradient: 'from-emerald-950/80 via-teal-950/50 to-slate-900/90',
    subtitle: 'Learn pure Quran with Tajweed',
    category: 'islamic',
    lessonsCount: 42,
    duration: '24 Hours',
    instructor: 'Mawlana Hafiz Ahmed',
    modules: [
      'Arabic Alphabet & Makhraj',
      'Rules of Nun Sakin & Tanween',
      'Rules of Meem Sakin & Madd',
      'Tajweed Recitation Practice & Surah Memorization',
    ],
    overview: 'Master pure Quranic recitation with correct Makhraj and authentic Tajweed rules step-by-step from beginner to advanced.'
  },
  {
    id: 'namaz_and_dua',
    name: 'Namaz & Dua Learning',
    emoji: '🤲',
    tag: 'ISLAMIC',
    badgeColor: 'from-emerald-600 to-green-700',
    gradient: 'from-emerald-950/80 via-teal-950/60 to-slate-900/90',
    subtitle: 'Step-by-step Namaz & essential Duas',
    category: 'islamic',
    lessonsCount: 20,
    duration: '12 Hours',
    instructor: 'Mufti Salman',
    modules: [
      'Wudu & Purification Rules',
      'Five Daily Prayers Step-by-Step',
      'Important Surahs for Namaz',
      'Daily Masnoon Duas & Supplications'
    ],
    overview: 'Complete practical guide to learning daily Namaz correctly with proper postures, recitations, and daily essential Islamic duas.'
  },
  {
    id: 'freelancing_basic',
    name: 'Freelancing Basic',
    emoji: '💻',
    tag: 'FREELANCING',
    badgeColor: 'from-sky-500 to-indigo-600',
    gradient: 'from-sky-950/80 via-slate-900/70 to-indigo-950/80',
    subtitle: 'Start your freelancing career',
    category: 'freelancing',
    lessonsCount: 25,
    duration: '15 Hours',
    instructor: 'Zubair Hossain',
    modules: [
      'Marketplace Overview: Fiverr, Upwork & Freelancer',
      '100% Optimized Profile & Portfolio Setup',
      'Winning Proposal & Cover Letter Writing',
      'International Payment Methods & Client Handling',
    ],
    overview: 'A step-by-step roadmap for beginners to set up marketplace accounts, bid successfully, and receive payments safely.'
  },
  {
    id: 'spoken_english',
    name: 'English Spoken',
    emoji: '🗣️',
    tag: 'LANGUAGE',
    badgeColor: 'from-cyan-500 to-blue-600',
    gradient: 'from-cyan-950/80 via-sky-950/50 to-slate-900/90',
    subtitle: 'Fluent English speaking mastery',
    category: 'language',
    lessonsCount: 40,
    duration: '28 Hours',
    instructor: 'David Roberts & Nazmul',
    modules: [
      'Pronunciation, Accent Training & Phonics',
      'Daily Conversation & Ice-Breaking Dialogues',
      'Client Communication & Freelance Interview Prep',
      'Public Speaking, Fluency Drills & Debates',
    ],
    overview: 'Break speaking hesitation and speak natural, fluent English with international clients, job interviews, and presentations.'
  },
  {
    id: 'photo_editing',
    name: 'Photo Editing',
    emoji: '🖼️',
    tag: 'EDITING',
    badgeColor: 'from-blue-500 to-indigo-600',
    gradient: 'from-blue-950/80 via-indigo-950/50 to-slate-900/90',
    subtitle: 'Professional photo editing mastery',
    category: 'freelancing',
    lessonsCount: 30,
    duration: '18 Hours',
    instructor: 'Tanvir Hossain',
    modules: [
      'Photoshop & Lightroom Fundamentals',
      'Color Grading & Exposure Adjustment',
      'Background Removal & Clipping Path',
      'Skin Retouching & Commercial Product Editing',
    ],
    overview: 'Learn professional retouching, color grading, clipping path, and commercial product photo editing for international freelance clients.'
  },
  {
    id: 'video_editing',
    name: 'AI Video Editing',
    emoji: '🎬',
    tag: 'EDITING',
    badgeColor: 'from-rose-500 to-pink-600',
    gradient: 'from-rose-950/80 via-pink-950/50 to-slate-900/90',
    subtitle: 'Create viral videos with AI - 10x faster',
    category: 'freelancing',
    lessonsCount: 36,
    duration: '22 Hours',
    instructor: 'Sakib Al Hasan',
    modules: [
      'AI Auto Editing & Captions',
      'AI Voiceover & Script',
      'AI Reels Shorts & YouTube',
      'AI Effects & Trending Templates',
    ],
    overview: 'Create viral videos, Reels, Shorts, and YouTube productions 10x faster using modern AI video editing workflows.'
  },
  {
    id: 'graphics_design',
    name: 'AI Graphics Design',
    emoji: '🎨',
    tag: 'DESIGN',
    badgeColor: 'from-purple-500 to-violet-600',
    gradient: 'from-purple-950/80 via-violet-950/50 to-slate-900/90',
    subtitle: 'Design logos, brands & viral creatives with AI like a pro',
    category: 'freelancing',
    lessonsCount: 38,
    duration: '25 Hours',
    instructor: 'Nusrat Jahan',
    modules: [
      'AI Logo Design & Branding',
      'AI Photoshop & Illustrator Mastery',
      'AI Social Media Posters & Banners',
      'AI Color Theory & Typography',
    ],
    overview: 'Design logos, brands, social media posters, and viral creatives with AI like a pro.'
  },
  {
    id: 'digital_marketing',
    name: 'Digital Marketing',
    emoji: '📈',
    tag: 'MARKETING',
    badgeColor: 'from-orange-500 to-amber-600',
    gradient: 'from-orange-950/80 via-amber-950/50 to-slate-900/90',
    subtitle: 'Digital marketing & social growth',
    category: 'freelancing',
    lessonsCount: 32,
    duration: '20 Hours',
    instructor: 'Arif Chowdhury',
    modules: [
      'Social Media Marketing (Facebook, Instagram, LinkedIn)',
      'Search Engine Optimization (SEO) Fundamentals',
      'Meta Ads & Google Ads Paid Campaigns',
      'Email Marketing & Funnel Automation',
    ],
    overview: 'Run high-ROI advertising campaigns, master organic social media growth, and manage brand awareness for businesses worldwide.'
  },
  {
    id: 'data_entry',
    name: 'Data Entry',
    emoji: '⌨️',
    tag: 'FREELANCING',
    badgeColor: 'from-teal-500 to-emerald-600',
    gradient: 'from-teal-950/80 via-slate-900/70 to-emerald-950/80',
    subtitle: 'Master data entry & spreadsheets',
    category: 'freelancing',
    lessonsCount: 20,
    duration: '12 Hours',
    instructor: 'Rashid Khan',
    modules: [
      'Microsoft Excel & Google Sheets Formulas',
      'Web Research & Lead Generation Techniques',
      'Copy-Paste, PDF to Word/Excel Conversion',
      'Upwork & Fiverr Data Entry Gigs Mastery',
    ],
    overview: 'Perfect entry-level freelancing course covering data cleaning, Excel formulas, web research, and client deliverables.'
  },
  {
    id: 'lead_generation_work',
    name: 'Lead Generation Work',
    emoji: '🎯',
    tag: 'EARNING',
    badgeColor: 'from-amber-400 to-yellow-500',
    gradient: 'from-amber-950/90 via-yellow-950/60 to-slate-900/90',
    subtitle: 'Earn by finding business emails',
    category: 'earning',
    lessonsCount: 18,
    duration: '14 Hours',
    instructor: 'Sourav Sanpui',
    modules: [
      '📹 How to find business emails using Google search & Dorks',
      'Finding Decision Maker Emails: LinkedIn, Apollo & Web Tools',
      'Email Syntax Verification & Domain MX Check',
      'Daily Email Finding Work & Submissions (+50 Points/lead)',
    ],
    overview: 'Earn points by searching and submitting verified business emails for companies, founders, and marketing agencies worldwide.'
  },
  {
    id: 'reference_earning',
    name: 'Reference Earning',
    emoji: '💰',
    tag: 'EARNING',
    badgeColor: 'from-amber-400 to-yellow-600',
    gradient: 'from-amber-950/80 via-yellow-950/50 to-stone-900/90',
    subtitle: 'Earn by referring students',
    category: 'earning',
    lessonsCount: 15,
    duration: '10 Hours',
    instructor: 'Community Lead Farhan',
    modules: [
      'Understanding the Referral & Affiliate System',
      'Building High-Converting Social Campaigns',
      'Organic Outreach on Facebook & WhatsApp Groups',
      'Tracking Commissions, Payouts & Scaling',
    ],
    overview: 'Discover proven techniques to earn passive income by inviting friends, colleagues, and students to join FUN CLUB Earning Community.'
  },
  {
    id: 'watch_and_win',
    name: 'Watch & Win',
    emoji: '📺',
    tag: 'EARNING',
    badgeColor: 'from-amber-400 to-yellow-500',
    gradient: 'from-amber-950/80 via-slate-900/80 to-indigo-950/70',
    subtitle: 'Watch & earn daily rewards',
    category: 'earning',
    lessonsCount: 10,
    duration: 'Daily',
    instructor: 'Fun Club Team',
    videoUrl: '',
    pointsPerVideo: 10,
    minRedeemPoints: 5000,
    dailyVideoCount: 7,
    perVideoPoints: [2, 5, 10, 12, 15, 10, 10],
    watchWinVideos: [],
    todayMixVideoIds: [],
    modules: [],
    overview: 'Watch and win rewards.'
  },
  {
    id: 'arabic_language',
    name: 'Arabic Language - Fun Club Family',
    emoji: '🌍',
    tag: 'LANGUAGE • 4 Levels',
    badgeColor: 'from-sky-500 to-teal-600',
    gradient: 'from-[#1a2347] via-[#0e8a6d]/20 to-[#0a1030]',
    subtitle: 'Conversational & Quranic Arabic',
    category: 'language',
    lessonsCount: 48,
    duration: '4 Levels • 12 Seasons',
    instructor: 'Fun Club Family - Arabic Team',
    modules: [
      'LEVEL 1 - আরবি Grammar & Sentence Structure',
      'LEVEL 2 - Daily Conversation & Vocabulary',
      'LEVEL 3 - Quranic Vocabulary & Meaning',
      'LEVEL 4 - Reading & Writing Arabic Script'
    ],
    overview: 'Arabic Language - Fun Club Family: Conversational & Quranic Arabic in 4 structured levels with season lessons, Boss PDF auto-quiz generation, individualized student ID question randomized testing, and certificate.'
  },
  {
    id: 'all_courses_combo',
    name: 'All Events Combo',
    emoji: '🎓',
    tag: 'COMBO',
    badgeColor: 'from-fuchsia-500 to-pink-600',
    gradient: 'from-purple-950/80 via-pink-950/50 to-slate-900/90',
    subtitle: 'Get access to all events',
    category: 'all',
    lessonsCount: 280,
    duration: '180+ Hours',
    instructor: 'Master Instructor Panel',
    modules: [
      'Full Access to Sahi Al Quran & Islamic Studies',
      'All Freelancing & Digital Media Programs',
      'Complete English Spoken Fluency Suite',
      'Exclusive Mentorship, Weekly Live Q&A & Certificate',
    ],
    overview: 'All-in-one VIP bundle unlocking lifetime access to every single course, mentorship session, and certification.'
  }
];
