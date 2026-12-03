export type GameCategory = 'board' | 'spin' | 'fishing' | 'extra';

export interface GameDefinition {
  id: string;
  name: string;
  category: GameCategory;
  tagline: string;
  badge: string;
  badgeColor: string;
  gradient: string;
  iconName: string;
  emoji: string;
  bannerImage?: string;
  maxMultiplier: string;
}

export type NavTab = 'home' | 'explore' | 'raffle' | 'quest';

export interface BetOption {
  value: number;
  label: string;
}

export interface MiniGameResult {
  won: boolean;
  payout: number;
  multiplier: number;
  message: string;
  details?: Record<string, unknown>;
}

export interface Quest {
  id: string;
  title: string;
  desc: string;
  reward: number;
  progress: number;
  maxProgress: number;
  claimed: boolean;
}

export interface CountryCodeOption {
  code: string;
  country: string;
  flag: string;
  currency: string;
}

export const COUNTRY_CODES: CountryCodeOption[] = [
  { code: '+91', country: 'India', flag: '🇮🇳', currency: 'INR (₹)' },
  { code: '+88', country: 'Bangladesh', flag: '🇧🇩', currency: 'BDT (৳)' },
  { code: '+92', country: 'Pakistan', flag: '🇵🇰', currency: 'PKR' },
  { code: '+977', country: 'Nepal', flag: '🇳🇵', currency: 'NPR' },
  { code: '+1', country: 'USA', flag: '🇺🇸', currency: 'USD ($)' },
  { code: '+44', country: 'UK', flag: '🇬🇧', currency: 'GBP (£)' },
  { code: '+966', country: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR' },
];

export const CANONICAL_APP_URL = 'https://fun-club-arcade-collection-1.ai.studio';

export interface LeadSubmission {
  id: string;
  userId: string;
  submittedBy?: string;
  userName?: string;
  studentId?: string;
  companyName: string;
  contactPerson: string;
  email?: string;
  businessEmail: string;
  businessEmailLower?: string;
  websiteOrLinkedin?: string;
  category?: string;
  country?: string;
  pendingCoins?: number;
  approvedCoins?: number;
  rewardCoins: number;
  earnedCoins?: number;
  status: 'approved' | 'pending' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  updatedAt?: string;
  mobilePhone?: string;
  officePhone?: string;
  enrichedWebsite?: string;
  enrichedAddress?: string;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  stuId?: string;
  fromUser?: string;
  fromName?: string;
  type: 'credit' | 'debit';
  category: 'deposit' | 'withdraw' | 'game_win' | 'game_bet' | 'daily_bonus' | 'quest_reward' | 'admin_adjust' | 'referral_reward' | 'lead_earning';
  amount: number; // in virtual coins
  fiatAmount?: number;
  title: string;
  description: string;
  status: 'completed' | 'pending' | 'rejected';
  createdAt: string;
}

export interface PaymentRequestRecord {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  type: 'deposit' | 'withdraw';
  method: 'bkash' | 'nagad' | 'phonepe' | 'bank' | 'upi';
  fiatAmount: number;
  coins: number;
  accountNumber: string;
  transactionId: string;
  status: 'pending' | 'approved' | 'rejected';
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ReferralConfig {
  rewardCoins: number;
  rewardTaka: number;
  instantSignupCoins: number;
  rewardText: string;
  updatedAt: string;
}

export const DEFAULT_REFERRAL_CONFIG: ReferralConfig = {
  rewardCoins: 1600,
  rewardTaka: 160,
  instantSignupCoins: 10,
  rewardText: "Referral Bonus",
  updatedAt: new Date().toISOString(),
};

export interface PdfBatchItem {
  id?: string;
  companyName: string;
  email: string;
  mobile: string;
  office: string;
  website: string;
  address: string;
  studentId?: string;
  savedAt?: string;
}

export interface CommunityLandingConfig {
  companyName: string;
  headerName?: string;
  badgeName?: string;
  heroTitle1?: string;
  heroTitle2?: string;
  tagline?: string;
  emotionalLine: string;
  emotional?: string;
  officeAddress: string;
  office?: string;
  email: string;
  phone: string;
  joinLink: string;
  logoBase64?: string;
  updatedAt?: string;
}

export const DEFAULT_COMMUNITY_CONFIG: CommunityLandingConfig = {
  companyName: "FUN CLUB",
  headerName: "FUN CLUB",
  badgeName: "FUN CLUB EARNING COMMUNITY",
  heroTitle1: "FUN CLUB",
  heroTitle2: "EARNING COMMUNITY",
  tagline: "OFFICIAL EARNING PLATFORM",
  emotionalLine: "নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!",
  emotional: "নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!",
  officeAddress: "Dhaka, Bangladesh",
  office: "Dhaka, Bangladesh",
  email: "support@funclubearning.com",
  phone: "+880 1XXX-XXXXXX",
  joinLink: "/login",
  logoBase64: "",
  updatedAt: new Date().toISOString(),
};


export interface WhatsAppLog {
  id?: string;
  to: string;
  name: string;
  studentId: string;
  message: string;
  status: 'pending' | 'sent' | 'failed';
  response?: any;
  error?: string;
  createdAt: any;
}

export interface ActivationRecord {
  id: string;
  activationId?: string; // Legacy ID
  studentId: string;
  studentName?: string;
  sathiCaptainId?: string;
  captainId?: string;
  captainName?: string;
  referrerId?: string;
  referrerName?: string;
  studentCoins?: number;
  captainCoins?: number;
  referrerCoins?: number;
  status: 'SUCCESS' | 'FAILED' | string;
  date: string;
  time?: string;
  destination?: string;
  createdAt?: any;
  timestamp?: number;
}

export interface ActivationControlConfig {
  studentCoins?: number;
  captainCoins?: number;
  referrerCoins?: number;
  updatedAt?: string;
}

