import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  ShieldCheck, 
  ShoppingBag, 
  Video, 
  Package, 
  Store, 
  X, 
  Phone, 
  Mail, 
  MapPin, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Users,
  Shield,
  Layers,
  Award,
  ArrowLeft,
  LogIn,
  Upload,
  Save,
  Trash2,
  Settings
} from 'lucide-react';
import { CommunityLandingConfig, DEFAULT_COMMUNITY_CONFIG } from '../types';
import { playSound } from '../lib/sound';
import { LogoDisplay } from './BrandLogo';
import { updateCommunityConfigFirestore } from '../lib/firebase';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';

interface FunClubCommunityLandingProps {
  config?: CommunityLandingConfig;
  onJoinClick: () => void;
  onLoginClick?: () => void;
  onAdminClick?: () => void;
  onBackToDashboard?: () => void;
  isLoggedIn?: boolean;
  onExploreProduct?: (productId: string) => void;
  onOpenStore?: () => void;
}

interface ProductDetails {
  id: string;
  emoji: string;
  name: string;
  tagline: string;
  badge: string;
  description: string;
  features: string[];
  perks: string;
  ctaText: string;
}

const PRODUCTS_DATA: ProductDetails[] = [
  {
    id: 'fashion',
    emoji: '👕',
    name: 'Fashion House',
    tagline: 'Trend পোশাক কালেকশন',
    badge: 'HOT TREND',
    description: 'লেটেস্ট ফ্যাশন ও স্ট্রিটওয়্যার কালেকশন। কলেজ ও ক্যাম্পাস রেডি ওভারসাইজড গ্রাফিক টি-শার্ট, প্রিমিয়াম জগার্স, ট্যাকটিক্যাল কার্গো এবং উইন্টার হুডি।',
    features: [
      '২৪০ জিএসএম প্রিমিয়াম কম্বড কটন ফেব্রিক',
      'ড্রপ শোল্ডার ও ট্রেন্ডি স্ট্রিটওয়্যার ফিটিং',
      'স্টুডেন্ট স্পেশাল মেম্বার ডিসকাউন্ট ও ক্যাশ অন ডেলিভারি',
      'সারা দেশে দ্রুত হোম ডেলিভারি সুবিধা'
    ],
    perks: 'মেম্বারদের জন্য সরাসরি ১৫% থেকে ৪০% স্পেশাল ছাড়!',
    ctaText: 'Fashion স্টোর দেখুন'
  },
  {
    id: 'mall',
    emoji: '🛍️',
    name: 'Fun Mall',
    tagline: 'বিভিন্ন পণ্য একসাথে',
    badge: 'MEMBER MALL',
    description: 'দৈনন্দিন লাইফস্টাইল পণ্য, মোবাইল অ্যাক্সেসরিজ, স্মার্ট গ্যাজেট এবং স্টুডেন্ট প্রয়োজনীয় সামগ্রী এক প্ল্যাটফর্মে সাশ্রয়ী মূল্যে।',
    features: [
      '১০০% জেনুইন কোয়ালিটি চেক করা প্রোডাক্টস',
      'কয়েন রিডিম করে অর্ডারে অতিরিক্ত ডিসকাউন্ট',
      'সহজ পেমেন্ট মেথড (bKash, Nagad, PhonePe, COD)',
      'ঝামেলাহীন ৭ দিনের রিটার্ন পলিসি'
    ],
    perks: 'আর্ন করা ভার্চুয়াল কয়েন ব্যবহার করে কেনাকাটার সুযোগ!',
    ctaText: 'Fun Mall ব্রাউজ করুন'
  },
  {
    id: 'aivideo',
    emoji: '✨',
    name: 'AI Video Editing',
    tagline: 'সহজে ভিডিও তৈরি',
    badge: 'AI SKILL EARNING',
    description: 'মোবাইল ও ল্যাপটপে আধুনিক AI টুলস ব্যবহার করে আকর্ষণীয় শর্টস, রিলস ও সোশ্যাল মিডিয়া কনটেন্ট তৈরি করে অনলাইন থেকে আয় করার সম্পূর্ণ গাইডলাইন।',
    features: [
      'ক্যাপকাট, ক্যানভা ও আধুনিক AI ভিডিও টুলস ট্রেইনিং',
      'অটো-ক্যাপশন, ভাইরাল হুকস ও ভয়েসওভার মেথড',
      'ইউটিউব শর্টস ও টিকটক মনিটাইজেশন স্ট্র্যাটেজি',
      'রিয়েল ক্লায়েন্ট লিড ও রেফারেল থেকে আয়ের সুযোগ'
    ],
    perks: 'কোনো পূর্ব অভিজ্ঞতা ছাড়াই প্রথম সপ্তাহ থেকেই কনটেন্ট তৈরি!',
    ctaText: 'কোর্স ও প্রজেক্ট দেখুন'
  },
  {
    id: 'wholesale',
    emoji: '📦',
    name: 'Wholesale',
    tagline: 'কম দামে বাল্ক প্রোডাক্ট',
    badge: 'BULK SUPPLY',
    description: 'কম পুঁজিতে ব্যবসা বা রিসেলিং শুরু করতে পাইকারি দরে সেরা মানের ফ্যাশন ও ট্রেন্ডিং গ্যাজেট সংগ্রহ করুন। উদ্যোক্তা হওয়ার সহজ উপায়।',
    features: [
      'সরাসরি ফ্যাক্টরি রেটে কোয়ালিটি পণ্য সরবরাহ',
      'জিরো রিস্কে রিসেলিং ড্রপশিপিং মডেল',
      'ফ্রি মার্কেটিং ম্যাটেরিয়াল ও ফটো প্যাক প্রদান',
      'স্টুডেন্টদের জন্য মিনিমাম অর্ডার লিমিট শিথিল'
    ],
    perks: 'স্বল্প পুঁজিতে ঘরে বসে নিজের বিজনেস শুরু করার সুবর্ণ সুযোগ!',
    ctaText: 'হোলসেল ক্যাটালগ দেখুন'
  }
];

export const FunClubCommunityLanding: React.FC<FunClubCommunityLandingProps> = ({
  config = DEFAULT_COMMUNITY_CONFIG,
  onJoinClick,
  onLoginClick,
  onAdminClick,
  onBackToDashboard,
  isLoggedIn = false,
  onExploreProduct,
  onOpenStore,
}) => {
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showProductGrid, setShowProductGrid] = useState<boolean>(true);
  
  // Check if URL has ?admin=true parameter (still requires PIN + Admin login)
  const [hasAdminQueryParam] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === 'true';
  });

  // Secret 5-Click on Logo State (opens AuthModal — never bypasses login)
  const logoClickTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const [logoClickCount, setLogoClickCount] = useState<number>(0);

  const handleSecretLogoClick = () => {
    playSound('click');
    setLogoClickCount((prev) => {
      const nextCount = prev + 1;
      if (nextCount >= 5) {
        if (logoClickTimerRef.current) clearTimeout(logoClickTimerRef.current);
        playSound('win');
        if (onAdminClick) {
          onAdminClick();
        }
        return 0;
      }
      return nextCount;
    });

    if (logoClickTimerRef.current) {
      clearTimeout(logoClickTimerRef.current);
    }
    logoClickTimerRef.current = setTimeout(() => {
      setLogoClickCount(0);
    }, 2500);
  };
  
  // ===== ADMIN DATA - LocalStorage ও Firestore এ Save হবে =====
  const [localConfig, setLocalConfig] = useState<CommunityLandingConfig>(() => {
    try {
      const saved = localStorage.getItem("FUN_CLUB_ADMIN");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_COMMUNITY_CONFIG,
          ...config,
          ...parsed,
          logoBase64: parsed.logoBase64 || config.logoBase64 || "",
          tagline: parsed.tagline || config.tagline || "OFFICIAL EARNING PLATFORM",
          companyName: parsed.companyName || config.companyName || "FUN CLUB",
          emotionalLine: parsed.emotional || parsed.emotionalLine || config.emotionalLine || "নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!",
          emotional: parsed.emotional || parsed.emotionalLine || config.emotional || "নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!",
          officeAddress: parsed.office || parsed.officeAddress || config.officeAddress || "Dhaka, Bangladesh",
          office: parsed.office || parsed.officeAddress || config.office || "Dhaka, Bangladesh",
          email: parsed.email || config.email || "support@funclubearning.com",
          phone: parsed.phone || config.phone || "+880 1XXX-XXXXXX",
          joinLink: parsed.joinLink || config.joinLink || "/login"
        };
      }
    } catch (e) {}
    return { ...DEFAULT_COMMUNITY_CONFIG, ...config };
  });

  // Sync when prop config updates (Firestore is authoritative source of truth)
  useEffect(() => {
    if (config) {
      setLocalConfig(prev => ({
        ...prev,
        ...config,
        logoBase64: config.logoBase64 ?? prev.logoBase64 ?? "",
        tagline: config.tagline || prev.tagline || "OFFICIAL EARNING PLATFORM"
      }));
    }
  }, [config]);

  // Load from LocalStorage on Start & listen for storage events
  useEffect(() => {
    const handleStorage = () => {
      try {
        const saved = localStorage.getItem("FUN_CLUB_ADMIN");
        if (saved) {
          const parsed = JSON.parse(saved);
          setLocalConfig(prev => ({ ...prev, ...parsed }));
        }
      } catch (e) {}
    };
    handleStorage();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleStorage);
    };
  }, []);

  // Save to LocalStorage and Firestore
  const saveConfig = async (newConfig: CommunityLandingConfig) => {
    setLocalConfig(newConfig);
    try {
      localStorage.setItem("FUN_CLUB_ADMIN", JSON.stringify(newConfig));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {}
    try {
      await updateCommunityConfigFirestore(newConfig);
    } catch (err) {
      console.warn("Could not save landing config to Firestore:", err);
    }
  };

  const [adminToast, setAdminToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setAdminToast(msg);
    setTimeout(() => setAdminToast(null), 2600);
  };

  // ===== GALLERY থেকে LOGO UPLOAD =====
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      const updated = { ...localConfig, logoBase64: base64 };
      saveConfig(updated);
      showToast("Logo Upload Done! এখন সব জায়গায় Change হয়ে গেছে!");
    };
    reader.readAsDataURL(file);
  };
  
  // Selected product for detailed modal popup
  const [selectedProduct, setSelectedProduct] = useState<ProductDetails | null>(null);

  // Legal Modals state
  const [legalModal, setLegalModal] = useState<'none' | 'terms' | 'privacy' | 'rules'>('none');

  usePhoneBackLayer(
    'landing-admin-panel',
    isAdmin,
    () => setIsAdmin(false),
    BACK_PRIORITY.SCREEN
  );

  usePhoneBackLayer(
    'landing-product-modal',
    Boolean(selectedProduct),
    () => setSelectedProduct(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'landing-legal-modal',
    legalModal !== 'none',
    () => setLegalModal('none'),
    BACK_PRIORITY.MODAL
  );

  const handleToggleProducts = () => {
    playSound('click');
    setShowProductGrid(prev => !prev);
  };

  const handleProductClick = (prod: ProductDetails) => {
    playSound('click');
    setSelectedProduct(prod);
  };

  const effectiveConfig = localConfig;

  // ================= ADMIN PANEL VIEW =================
  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[#0A0A14] text-white p-5 max-w-[500px] mx-auto selection:bg-[#FFD700] selection:text-black">
        <div className="flex justify-between items-center mb-6 pb-3 border-b border-[#D4AF37]/30">
          <div className="flex items-center gap-2.5">
            <LogoDisplay size="w-9 h-9" logoBase64={effectiveConfig.logoBase64} />
            <div>
              <h1 className="text-base font-extrabold text-[#D4AF37]">Admin Control - Landing Page</h1>
              <p className="text-[10px] text-slate-400">Settings live-sync across devices</p>
            </div>
          </div>
          <button 
            onClick={() => {
              playSound('click');
              setIsAdmin(false);
            }} 
            className="bg-gradient-to-r from-[#D4AF37] to-[#FFD700] text-black font-extrabold px-4 py-1.5 rounded-full text-xs shadow-md cursor-pointer hover:scale-105 active:scale-95"
          >
            Landing দেখুন
          </button>
        </div>

        {/* LOGO UPLOAD FROM GALLERY */}
        <div className="bg-[#151528] p-4 rounded-2xl border border-[#D4AF37]/40 mb-5 shadow-lg">
          <label className="block text-xs font-bold text-[#D4AF37] mb-2 flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>📱 Phone Gallery থেকে Logo Upload (PNG/JPG)</span>
          </label>
          <div className="flex items-center gap-4">
            <LogoDisplay size="w-16 h-16" textSize="text-2xl" logoBase64={effectiveConfig.logoBase64} />
            <div className="flex-1 space-y-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-[#D4AF37] to-[#FFD700] text-black text-xs font-extrabold rounded-xl cursor-pointer hover:scale-102 active:scale-98 shadow-md">
                <Upload className="w-4 h-4" />
                <span>Gallery থেকে Logo বাছুন</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleLogoUpload} 
                  className="hidden" 
                />
              </label>
              {effectiveConfig.logoBase64 && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = { ...effectiveConfig, logoBase64: "" };
                      saveConfig(updated);
                      showToast("Logo মুছে দেওয়া হয়েছে (Default ★ সক্রিয়)");
                    }}
                    className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Logo মুছুন (Default ★)</span>
                  </button>
                </div>
              )}
              {adminToast && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                  {adminToast}
                </div>
              )}
              <p className="text-[10px] text-slate-400 leading-tight">
                বস Logo Upload Done হলেই Header, Hero, সব জায়গায় Change হয়ে যাবে!
              </p>
            </div>
          </div>
        </div>

        {/* EDITABLE FORM FIELDS */}
        <div className="space-y-4 bg-[#151528] p-4 rounded-2xl border border-[#D4AF37]/20 shadow-lg">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Company Name / Header Name (কোম্পানির নাম)</label>
            <input 
              type="text" 
              value={effectiveConfig.headerName || effectiveConfig.companyName || "FUN CLUB"} 
              onChange={(e) => {
                const val = e.target.value;
                saveConfig({ 
                  ...effectiveConfig, 
                  headerName: val, 
                  companyName: val,
                  heroTitle1: val,
                  badgeName: `${val} EARNING COMMUNITY`
                });
              }}
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white font-bold focus:border-[#D4AF37] outline-none"
              placeholder="FUN CLUB"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Badge Name (মাঝের ছোট লেখা)</label>
            <input 
              type="text" 
              value={effectiveConfig.badgeName || "FUN CLUB EARNING COMMUNITY"} 
              onChange={(e) => setLocalConfig({ ...effectiveConfig, badgeName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-[#D4AF37] font-bold focus:border-[#D4AF37] outline-none"
              placeholder="FUN CLUB EARNING COMMUNITY"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Hero Title - Line 1</label>
              <input 
                type="text" 
                value={effectiveConfig.heroTitle1 || "FUN CLUB"} 
                onChange={(e) => setLocalConfig({ ...effectiveConfig, heroTitle1: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white font-bold focus:border-[#D4AF37] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Hero Title - Line 2</label>
              <input 
                type="text" 
                value={effectiveConfig.heroTitle2 || "EARNING COMMUNITY"} 
                onChange={(e) => setLocalConfig({ ...effectiveConfig, heroTitle2: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white font-bold focus:border-[#D4AF37] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Tagline (ট্যাগলাইন)</label>
            <input 
              type="text" 
              value={effectiveConfig.tagline || ""} 
              onChange={(e) => setLocalConfig({ ...effectiveConfig, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-[#D4AF37] font-semibold focus:border-[#D4AF37] outline-none uppercase"
              placeholder="OFFICIAL EARNING PLATFORM"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Emotional Message (আবেগপূর্ণ লাইন)</label>
            <textarea 
              rows={2}
              value={effectiveConfig.emotional || effectiveConfig.emotionalLine} 
              onChange={(e) => setLocalConfig({ 
                ...effectiveConfig, 
                emotional: e.target.value, 
                emotionalLine: e.target.value 
              })}
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white focus:border-[#D4AF37] outline-none leading-relaxed"
              placeholder="নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Office Address (অফিস ঠিকানা)</label>
            <input 
              type="text" 
              value={effectiveConfig.office || effectiveConfig.officeAddress} 
              onChange={(e) => setLocalConfig({ 
                ...effectiveConfig, 
                office: e.target.value, 
                officeAddress: e.target.value 
              })}
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white focus:border-[#D4AF37] outline-none"
              placeholder="Dhaka, Bangladesh"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Support Email</label>
              <input 
                type="email" 
                value={effectiveConfig.email} 
                onChange={(e) => setLocalConfig({ ...effectiveConfig, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white focus:border-[#D4AF37] outline-none"
                placeholder="support@funclubearning.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Contact Phone</label>
              <input 
                type="text" 
                value={effectiveConfig.phone} 
                onChange={(e) => setLocalConfig({ ...effectiveConfig, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-white focus:border-[#D4AF37] outline-none"
                placeholder="+880 1XXX-XXXXXX"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Join Button Link / Action</label>
            <input 
              type="text" 
              value={effectiveConfig.joinLink} 
              onChange={(e) => setLocalConfig({ ...effectiveConfig, joinLink: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-slate-700 text-xs text-amber-300 font-mono focus:border-[#D4AF37] outline-none"
              placeholder="/login"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              saveConfig(effectiveConfig);
              setIsAdmin(false);
            }}
            className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#FFD700] text-black font-extrabold text-sm shadow-[0_0_15px_rgba(212,175,55,0.4)] hover:scale-102 active:scale-98 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes (সব সেভ করুন)</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen text-white overflow-x-hidden selection:bg-[#FFD700] selection:text-black"
      style={{
        backgroundColor: '#05050A',
        fontFamily: "'Hind Siliguri', sans-serif"
      }}
    >
      {/* ======================================================== */}
      {/* TOP NAVIGATION BAR                                       */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-40 bg-[#08081A]/95 backdrop-blur-md border-b border-[#D4AF37]/20 px-4 py-3 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          
          {/* Logo / Brand Name with Uploaded Base64 Logo Support + Secret 5-Click Admin Trigger */}
          <div 
            onClick={handleSecretLogoClick}
            className="flex items-center gap-3 cursor-pointer select-none active:scale-95 transition-transform group py-0.5"
            title="FUN CLUB"
          >
            <LogoDisplay size="w-11 h-11 sm:w-12 sm:h-12" textSize="text-xl" logoBase64={effectiveConfig.logoBase64} />
            <div className="flex flex-col justify-center min-w-0">
              <div className="font-extrabold text-sm sm:text-base tracking-wide text-white flex items-center gap-1.5 leading-snug">
                <span>{effectiveConfig.headerName || effectiveConfig.companyName || 'FUN CLUB'}</span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-[#D4AF37] font-semibold tracking-wider uppercase leading-tight mt-0.5">
                {effectiveConfig.tagline || 'Official Earning Platform'}
              </p>
            </div>
          </div>

          {/* Action Buttons (Public users only see "লগইন" and "Join করুন") */}
          <div className="flex items-center gap-2 sm:gap-3">
            {isLoggedIn && onBackToDashboard ? (
              <button
                onClick={() => {
                  playSound('click');
                  onBackToDashboard();
                }}
                className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#FFD700] text-black text-xs font-bold transition shadow-md hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Dashboard এ ফিরুন</span>
              </button>
            ) : (
              <>
                {onLoginClick && (
                  <button
                    onClick={() => {
                      playSound('click');
                      onLoginClick();
                    }}
                    className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-[#D4AF37] hover:text-[#FFD700] border border-[#D4AF37]/40 text-xs font-bold transition cursor-pointer flex items-center gap-1"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>লগইন</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    playSound('click');
                    onJoinClick();
                  }}
                  className="px-3.5 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#FFD700] text-black text-xs sm:text-sm font-extrabold transition shadow-[0_0_15px_rgba(212,175,55,0.4)] hover:scale-105 active:scale-95 cursor-pointer"
                >
                  Join করুন
                </button>

                {/* SECRET ADMIN BUTTON: Only visible if ?admin=true is present in URL */}
                {hasAdminQueryParam && (
                  <button
                    onClick={() => {
                      playSound('click');
                      if (onAdminClick) onAdminClick();
                      else setIsAdmin(true);
                    }}
                    onDoubleClick={() => setIsAdmin(true)}
                    className="px-2.5 py-1.5 rounded-full bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800 text-[11px] font-semibold transition cursor-pointer flex items-center gap-1"
                    title="Admin Portal"
                  >
                    <Settings className="w-3 h-3 text-[#D4AF37]" />
                    <span>Admin</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* HERO SECTION — Gold Sparkle Background with Stardust     */}
      {/* ======================================================== */}
      <section 
        className="text-center px-4 relative overflow-hidden select-none"
        style={{
          padding: 'clamp(48px, 8vh, 90px) 16px clamp(44px, 7vh, 70px)',
          backgroundColor: '#0A0A1A',
          backgroundImage: `
            radial-gradient(circle at 20% 30%, rgba(212,175,55,0.15) 0%, transparent 50%),
            radial-gradient(circle at 80% 70%, rgba(255,215,0,0.12) 0%, transparent 50%),
            radial-gradient(circle at 50% 50%, rgba(212,175,55,0.08) 0%, transparent 70%)
          `
        }}
      >
        {/* ঝকঝক করা Stars (Stardust pattern texture) */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: "url('https://www.transparenttextures.com/patterns/stardust.png')",
            opacity: 0.6,
            zIndex: 1
          }}
        />

        {/* Golden Lines (Crossing Beams) */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `
              linear-gradient(45deg, transparent 48%, rgba(212,175,55,0.1) 50%, transparent 52%),
              linear-gradient(-45deg, transparent 48%, rgba(212,175,55,0.07) 50%, transparent 52%)
            `,
            zIndex: 1
          }}
        />

        {/* Hero Content (z-index: 2) */}
        <div className="max-w-3xl mx-auto relative z-10">
          
          {/* Badge as specified with mini LogoDisplay */}
          <div 
            style={{
              background: 'linear-gradient(90deg, #D4AF37, #FFD700)',
              color: 'black',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '11px',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              marginBottom: '15px',
              letterSpacing: '0.5px'
            }}
            className="shadow-md max-w-full"
          >
            <LogoDisplay size="w-4 h-4 rounded-full" textSize="text-[8px]" logoBase64={effectiveConfig.logoBase64} />
            <span>★ {effectiveConfig.badgeName || 'FUN CLUB EARNING COMMUNITY'}</span>
          </div>

          {/* Heading with Gold Gradient text-fill and glow */}
          <h1 
            style={{
              fontSize: 'clamp(30px, 6vw, 44px)',
              fontWeight: 900,
              lineHeight: 0.98,
              margin: 0,
              textShadow: '0 0 30px rgba(212,175,55,0.5)'
            }}
            className="text-white break-words"
          >
            {effectiveConfig.heroTitle1 || 'FUN CLUB'}{' '}
            <span 
              style={{
                color: '#D4AF37',
                display: 'block',
                fontSize: 'clamp(22px, 4.8vw, 38px)',
                letterSpacing: '1.5px',
                background: 'linear-gradient(90deg, #D4AF37, #FFD700, #D4AF37)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}
              className="mt-1"
            >
              {effectiveConfig.heroTitle2 || 'EARNING COMMUNITY'}
            </span>
          </h1>

          {/* Emotional Line from ADMIN_CONFIG */}
          <div 
            style={{
              marginTop: '16px',
              fontSize: 'clamp(16px, 2.5vw, 19px)',
              color: '#EAEAEA',
              lineHeight: 1.5
            }}
            className="font-medium max-w-2xl mx-auto drop-shadow-sm px-2"
          >
            {effectiveConfig.emotional || effectiveConfig.emotionalLine || "নিজের বলার মতো একটা গল্প তৈরি করুন, আজ থেকেই!"}
          </div>

          {/* Hero Action Buttons */}
          <div className="mt-7 flex flex-col items-center justify-center gap-6 w-full max-w-sm mx-auto">
            {/* Uporer Button: এখনই Join করুন → */}
            <button 
              onClick={() => {
                playSound('coin');
                onJoinClick();
              }}
              style={{
                width: '100%',
                maxWidth: '320px',
                background: 'linear-gradient(90deg, #C9A227 0%, #D4AF37 25%, #FFD700 50%, #D4AF37 75%, #C9A227 100%)',
                color: 'black',
                border: 'none',
                padding: '16px 24px',
                borderRadius: '50px',
                fontSize: '18px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 0 25px rgba(212,175,55,0.6), inset 0 1px 1px rgba(255,255,255,0.4)',
                transition: '0.3s',
                textAlign: 'center'
              }}
              className="hover:scale-105 active:scale-95 hover:shadow-[0_0_35px_rgba(212,175,55,0.8)]"
            >
              এখনই Join করুন →
            </button>

            {/* Nicher Button: 🛍️ প্রোডাক্ট স্টোর */}
            {onOpenStore && (
              <button
                type="button"
                onClick={() => {
                  playSound('coin');
                  onOpenStore();
                }}
                style={{
                  width: '100%',
                  maxWidth: '320px',
                  background: 'linear-gradient(90deg, #2563EB 0%, #0284C7 50%, #06B6D4 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '16px 24px',
                  borderRadius: '50px',
                  fontSize: '18px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 0 25px rgba(2,132,199,0.5), inset 0 1px 1px rgba(255,255,255,0.3)',
                  transition: '0.3s',
                  textAlign: 'center'
                }}
                className="hover:scale-105 active:scale-95 hover:shadow-[0_0_35px_rgba(2,132,199,0.7)] flex items-center justify-center gap-2"
              >
                <span>🛍️ প্রোডাক্ট স্টোর</span>
              </button>
            )}

            {isLoggedIn && onBackToDashboard && (
              <button
                onClick={() => {
                  playSound('click');
                  onBackToDashboard();
                }}
                style={{
                  width: '100%',
                  maxWidth: '320px',
                  padding: '16px 24px',
                  borderRadius: '50px',
                  fontSize: '16px',
                  fontWeight: 700
                }}
                className="bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700 transition cursor-pointer text-center"
              >
                ড্যাশবোর্ডে প্রবেশ করুন
              </button>
            )}
          </div>

          {/* Quick Perks Bar */}
          <div className="mt-10 grid grid-cols-3 gap-2 sm:gap-4 max-w-xl mx-auto pt-6 border-t border-[#D4AF37]/20 text-slate-300 text-xs sm:text-sm">
            <div className="flex flex-col items-center">
              <span className="text-lg mb-1">⚡</span>
              <span className="font-bold text-white">সহজ জয়েনিং</span>
              <span className="text-[11px] text-slate-400">মিনিটেই রেজিস্ট্রেশন</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-lg mb-1">৳</span>
              <span className="font-bold text-white">দৈনিক ইনকাম</span>
              <span className="text-[11px] text-slate-400">কাজ ও রেফারেল</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-lg mb-1">🛡️</span>
              <span className="font-bold text-white">নিরাপদ পেমেন্ট</span>
              <span className="text-[11px] text-slate-400">বিকাশ / নগদ / ওয়ালেট</span>
            </div>
          </div>

        </div>
      </section>


      {/* ======================================================== */}
      {/* SECTION 1: আমাদের সম্পর্কে (ABOUT US)                    */}
      {/* ======================================================== */}
      <section 
        className="px-4 text-center border-t relative"
        style={{
          padding: '45px 20px',
          background: '#0F0F1E',
          borderColor: 'rgba(212,175,55,0.15)'
        }}
      >
        <div className="max-w-3xl mx-auto">
          <h2 
            className="font-extrabold flex items-center justify-center gap-2"
            style={{ 
              color: '#D4AF37',
              fontSize: '26px',
              marginBottom: '12px'
            }}
          >
            <span>আমাদের সম্পর্কে</span>
          </h2>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl mx-auto">
            আজই যুক্ত হোন, আপনার গল্প শুরু করুন, আপনার পরিচয় গড়ার যাত্রা এখান থেকেই শুরু। আমরা একটি প্রাণবন্ত কমিউনিটি যেখানে আপনি শিখবেন, বেড়ে উঠবেন।
          </p>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-left">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-[#D4AF37]/20">
              <div className="text-xl mb-1">🏆</div>
              <h4 className="font-bold text-white text-xs sm:text-sm">সফল মেম্বার</h4>
              <p className="text-[11px] text-slate-400 mt-1">হাজারো শিক্ষার্থী ও সক্রিয় ফ্রিল্যান্সার</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-[#D4AF37]/20">
              <div className="text-xl mb-1">💼</div>
              <h4 className="font-bold text-white text-xs sm:text-sm">লাইভ প্রজেক্ট</h4>
              <p className="text-[11px] text-slate-400 mt-1">বাস্তব অভিজ্ঞতা ও স্কিল ভিত্তিক আয়</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-[#D4AF37]/20">
              <div className="text-xl mb-1">🤝</div>
              <h4 className="font-bold text-white text-xs sm:text-sm">২৪/৭ সাপোর্ট</h4>
              <p className="text-[11px] text-slate-400 mt-1">অ্যাডমিন টিম ও গ্রুপ ডিসকাশন</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-[#D4AF37]/20">
              <div className="text-xl mb-1">📱</div>
              <h4 className="font-bold text-white text-xs sm:text-sm">মোবাইল ফ্রেন্ডলি</h4>
              <p className="text-[11px] text-slate-400 mt-1">যে কোনো স্মার্টফোন থেকেই অপারেট করুন</p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 2: আমাদের Product সমূহ (OUR PRODUCTS & EVENTS)   */}
      {/* ======================================================== */}
      <section 
        className="px-4 text-center border-t relative"
        style={{
          padding: '45px 20px',
          background: '#0F0F1E',
          borderColor: 'rgba(212,175,55,0.15)'
        }}
      >
        <div className="max-w-3xl mx-auto">
          <h2 
            className="font-extrabold"
            style={{ 
              color: '#D4AF37',
              fontSize: '26px',
              marginBottom: '12px'
            }}
          >
            আমাদের Product সমূহ
          </h2>

          {/* Toggle Button matching user HTML specification */}
          <button 
            onClick={handleToggleProducts}
            className="px-6 py-3 rounded-full text-black font-extrabold text-sm sm:text-base transition cursor-pointer hover:scale-105 active:scale-95 shadow-md flex items-center justify-center gap-2 mx-auto"
            style={{
              background: 'linear-gradient(90deg, #D4AF37, #FFD700)',
              border: 'none'
            }}
          >
            <span>All Events দেখুন - Click করুন ⧉</span>
          </button>

          {/* Product Grid - 2 columns layout as requested */}
          {showProductGrid && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 animate-in fade-in duration-300">
              {PRODUCTS_DATA.map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => handleProductClick(prod)}
                  className="rounded-2xl text-center transition-all duration-200 cursor-pointer hover:-translate-y-1 hover:border-[#FFD700] hover:shadow-[0_0_20px_rgba(212,175,55,0.3)] group flex flex-col justify-between"
                  style={{
                    border: '1px solid #D4AF37',
                    padding: '15px',
                    borderRadius: '12px',
                    background: 'linear-gradient(180deg, rgba(212,175,55,0.08), rgba(255,255,255,0.02))'
                  }}
                >
                  <div>
                    <div className="text-3xl sm:text-4xl mb-2 group-hover:scale-110 transition-transform">
                      {prod.emoji}
                    </div>
                    <h3 className="font-bold text-white text-sm sm:text-base group-hover:text-[#FFD700] transition-colors">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      {prod.tagline}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-center gap-1 text-[11px] font-semibold text-[#D4AF37] group-hover:text-white">
                    <span>বিস্তারিত দেখুন</span>
                    <span>→</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-slate-400 mt-4 italic">
            *বাটনে ক্লিক করলে পপআপে বিস্তারিত খুলবে
          </p>
        </div>
      </section>

      {/* ======================================================== */}
      {/* SECTION 3: কেন Join করবেন? (WHY JOIN?)                  */}
      {/* ======================================================== */}
      <section 
        className="px-4 text-center border-t relative"
        style={{
          padding: '45px 20px',
          background: '#0F0F1E',
          borderColor: 'rgba(212,175,55,0.15)'
        }}
      >
        <div className="max-w-2xl mx-auto">
          <h2 
            className="font-extrabold"
            style={{ 
              color: '#D4AF37',
              fontSize: '26px',
              marginBottom: '15px'
            }}
          >
            কেন Join করবেন?
          </h2>

          <div className="space-y-3">
            {/* Feature 1 */}
            <div 
              className="p-4 rounded-xl text-left flex items-center gap-3.5 transition-all hover:bg-slate-900/80"
              style={{
                border: '1px solid rgba(212, 175, 55, 0.3)',
                background: 'rgba(255, 255, 255, 0.02)'
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-[#D4AF37]/30 flex items-center justify-center text-xl shrink-0">
                📈
              </div>
              <div>
                <b className="text-white text-sm sm:text-base block">নিজের আয় বাড়ান</b>
                <span className="text-xs text-slate-400">আপনার দক্ষতা থেকে আয় করার সুযোগ</span>
              </div>
            </div>

            {/* Feature 2 */}
            <div 
              className="p-4 rounded-xl text-left flex items-center gap-3.5 transition-all hover:bg-slate-900/80"
              style={{
                border: '1px solid rgba(212, 175, 55, 0.3)',
                background: 'rgba(255, 255, 255, 0.02)'
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-[#D4AF37]/30 flex items-center justify-center text-xl shrink-0">
                👥
              </div>
              <div>
                <b className="text-white text-sm sm:text-base block">শিখুন ও বেড়ে উঠুন</b>
                <span className="text-xs text-slate-400">এক্সপার্ট গাইডলাইন ও AI টুলস</span>
              </div>
            </div>

            {/* Feature 3 */}
            <div 
              className="p-4 rounded-xl text-left flex items-center gap-3.5 transition-all hover:bg-slate-900/80"
              style={{
                border: '1px solid rgba(212, 175, 55, 0.3)',
                background: 'rgba(255, 255, 255, 0.02)'
              }}
            >
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-[#D4AF37]/30 flex items-center justify-center text-xl shrink-0">
                🛡️
              </div>
              <div>
                <b className="text-white text-sm sm:text-base block">নিরাপদ ও বিশ্বাসযোগ্য</b>
                <span className="text-xs text-slate-400">100% নিরাপদ প্ল্যাটফর্ম</span>
              </div>
            </div>
          </div>

          {/* Join Call to Action in section */}
          <div className="mt-8">
            <button
              onClick={() => {
                playSound('coin');
                onJoinClick();
              }}
              className="px-8 py-3.5 rounded-full text-black font-extrabold text-sm sm:text-base transition cursor-pointer hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(212,175,55,0.4)]"
              style={{
                background: 'linear-gradient(90deg, #D4AF37, #FFD700)',
                border: 'none'
              }}
            >
              আজই আমাদের মেম্বার হোন →
            </button>
          </div>

        </div>
      </section>

      {/* ======================================================== */}
      {/* FOOTER SECTION (AS SPECIFIED IN USER HTML)               */}
      {/* ======================================================== */}
      <footer 
        className="px-4 text-xs text-slate-300"
        style={{
          padding: '30px 20px',
          background: '#05050A',
          borderTop: '1px solid #D4AF37'
        }}
      >

        <div className="max-w-4xl mx-auto">
          
          {/* Header with Logo */}
          <div className="flex items-center justify-center gap-2.5 mb-6">
            <LogoDisplay size="w-8 h-8" textSize="text-sm" logoBase64={effectiveConfig.logoBase64} />
            <div 
              className="text-center font-bold text-base sm:text-lg tracking-wide"
              style={{ color: '#D4AF37' }}
            >
              {effectiveConfig.companyName || effectiveConfig.headerName || "FUN CLUB"} {String(effectiveConfig.companyName || effectiveConfig.headerName || '').toUpperCase().includes('EARNING') ? '' : 'EARNING COMMUNITY'}
            </div>
          </div>

          {/* 2-Column Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
            {/* Left: Office Address & Contact */}
            <div className="space-y-1.5">
              <b className="block text-sm mb-1" style={{ color: '#D4AF37' }}>
                Office Address
              </b>
              <div className="text-slate-300">
                {effectiveConfig.office || effectiveConfig.officeAddress || "Dhaka, Bangladesh"}
              </div>
              <div className="text-slate-400">
                Email: <span className="text-slate-200">{effectiveConfig.email || "support@funclubearning.com"}</span>
              </div>
              <div className="text-slate-400">
                Contact: <span className="text-slate-200">{effectiveConfig.phone || "+880 1XXX-XXXXXX"}</span>
              </div>
            </div>

            {/* Right: Legal Links */}
            <div className="space-y-1.5">
              <b className="block text-sm mb-1" style={{ color: '#D4AF37' }}>
                Legal
              </b>
              <button 
                onClick={() => setLegalModal('terms')}
                className="text-slate-400 hover:text-white transition block text-left cursor-pointer"
              >
                • Terms & Conditions
              </button>
              <button 
                onClick={() => setLegalModal('privacy')}
                className="text-slate-400 hover:text-white transition block text-left cursor-pointer"
              >
                • Privacy Policy
              </button>
              <button 
                onClick={() => setLegalModal('rules')}
                className="text-slate-400 hover:text-white transition block text-left cursor-pointer"
              >
                • Company Rules
              </button>
            </div>
          </div>

          {/* Copyright */}
          <div className="text-center mt-8 pt-4 border-t border-slate-800 text-[11px] text-slate-400">
            © 2024 {effectiveConfig.companyName || effectiveConfig.headerName || "FUN CLUB"} {String(effectiveConfig.companyName || effectiveConfig.headerName || '').toUpperCase().includes('EARNING') ? '' : 'EARNING COMMUNITY'}. All Rights Reserved.
          </div>

        </div>
      </footer>

      {/* ======================================================== */}
      {/* INTERACTIVE PRODUCT POPUP MODAL                          */}
      {/* (*বাটনে ক্লিক করলে পপআপে বিস্তারিত খুলবে)                 */}
      {/* ======================================================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-[#0F0F1A] border-2 border-[#D4AF37] rounded-3xl p-6 text-white shadow-2xl animate-in zoom-in-95 duration-200">
            
            {/* Close button */}
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header info */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-[#D4AF37]/50 flex items-center justify-center text-3xl shadow-inner">
                {selectedProduct.emoji}
              </div>
              <div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#D4AF37]/20 text-[#FFD700] border border-[#D4AF37]/40">
                  {selectedProduct.badge}
                </span>
                <h3 className="font-extrabold text-xl text-white mt-1">
                  {selectedProduct.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedProduct.tagline}
                </p>
              </div>
            </div>

            {/* Description */}
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4 p-3 rounded-xl bg-slate-900/80 border border-slate-800">
              {selectedProduct.description}
            </p>

            {/* Features list */}
            <div className="space-y-2 mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D4AF37] block">
                মূল সুবিধাসমূহ:
              </span>
              {selectedProduct.features.map((feat, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FFD700] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>

            {/* Special perk notice */}
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37]/20 to-amber-500/10 border border-[#D4AF37]/40 text-xs text-[#FFD700] font-semibold mb-5 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FFD700] shrink-0" />
              <span>{selectedProduct.perks}</span>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedProduct(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
              
              <button
                onClick={() => {
                  setSelectedProduct(null);
                  if (onExploreProduct) {
                    onExploreProduct(selectedProduct.id);
                  } else {
                    onJoinClick();
                  }
                }}
                className="flex-1 py-2.5 rounded-xl text-black font-extrabold text-xs transition shadow-md hover:scale-102 active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
                style={{
                  background: 'linear-gradient(90deg, #D4AF37, #FFD700)'
                }}
              >
                <span>{selectedProduct.ctaText}</span>
                <span>→</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* LEGAL POLICIES POPUP MODALS                              */}
      {/* ======================================================== */}
      {legalModal !== 'none' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#0F0F1A] border border-[#D4AF37] rounded-3xl p-6 text-white shadow-2xl max-h-[85vh] flex flex-col">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h3 className="font-extrabold text-base text-[#D4AF37] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#FFD700]" />
                <span>
                  {legalModal === 'terms' && 'Terms & Conditions'}
                  {legalModal === 'privacy' && 'Privacy Policy'}
                  {legalModal === 'rules' && 'Company Rules & Guidelines'}
                </span>
              </h3>
              <button
                onClick={() => setLegalModal('none')}
                className="w-7 h-7 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto text-xs text-slate-300 space-y-3 pr-1">
              {legalModal === 'terms' && (
                <>
                  <p>স্বাগতম {effectiveConfig.companyName || effectiveConfig.headerName || "FUN CLUB"} {String(effectiveConfig.companyName || effectiveConfig.headerName || '').toUpperCase().includes('EARNING') ? '' : 'EARNING COMMUNITY'}-তে। আমাদের প্ল্যাটফর্ম ব্যবহার করার মাধ্যমে আপনি নিম্নলিখিত নিয়মাবলী মেনে নিতে সম্মত হচ্ছেন:</p>
                  <ul className="list-disc pl-4 space-y-1.5 text-slate-400">
                    <li>প্ল্যাটফর্মে প্রতিটি ব্যবহারকারী একটি বৈধ ফোন নম্বর দিয়ে একাউন্ট তৈরি করতে পারবেন।</li>
                    <li>অ্যাকাউন্ট অ্যাক্টিভেশন ও যাচাইকরণ এডমিন টিম দ্বারা অনুমোদিত হবে।</li>
                    <li>ভার্চুয়াল কয়েন ও রিওয়ার্ড শুধুমাত্র প্ল্যাটফর্মের নির্ধারিত নিয়মে উত্তোলনের জন্য প্রযোজ্য।</li>
                    <li>কোনো ধরনের ভুয়া তথ্য, ফেক রেফারেল বা স্প্যামিং সম্পূর্ণ নিষিদ্ধ।</li>
                  </ul>
                </>
              )}

              {legalModal === 'privacy' && (
                <>
                  <p>আপনার ব্যক্তিগত তথ্যের নিরাপত্তা আমাদের সর্বোচ্চ অগ্রাধিকার:</p>
                  <ul className="list-disc pl-4 space-y-1.5 text-slate-400">
                    <li>আমরা আপনার নাম, ফোন নম্বর এবং ইউজার আইডি সুরক্ষিত ডাটাবেসে নিরাপদে সংরক্ষণ করি।</li>
                    <li>আপনার আর্থিক ও পেমেন্ট নম্বর শুধুমাত্র ভেরিফিকেশন ও পে-আউট প্রেরণে ব্যবহৃত হয়।</li>
                    <li>তৃতীয় কোনো পক্ষের কাছে কোনো ব্যক্তিগত তথ্য বিক্রি বা হস্তান্তর করা হয় না।</li>
                  </ul>
                </>
              )}

              {legalModal === 'rules' && (
                <>
                  <p>কমিউনিটির সুস্থ পরিবেশ বজায় রাখতে সকল মেম্বারকে নিম্নলিখিত নিয়ম মেনে চলতে হবে:</p>
                  <ul className="list-disc pl-4 space-y-1.5 text-slate-400">
                    <li>কমিউনিটির অন্য মেম্বারদের প্রতি সম্মান প্রদর্শন করুন।</li>
                    <li>কাজ ও অ্যাসাইনমেন্ট জমা দেওয়ার ক্ষেত্রে সঠিক তথ্য দিন।</li>
                    <li>অ্যাডমিন নির্দেশিত পে-আউট ও উইথড্রয়াল সময়সীমা মেনে চলুন।</li>
                    <li>যেকোনো সহায়তায় হেল্পলাইন ও অফিসিয়াল হোয়াটসঅ্যাপে যোগাযোগ করুন।</li>
                  </ul>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 mt-4 text-right">
              <button
                onClick={() => setLegalModal('none')}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#FFD700] text-black font-bold text-xs cursor-pointer shadow-md"
              >
                সম্মত আছি
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default FunClubCommunityLanding;
