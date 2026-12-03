import React, { useState, useEffect, useRef } from 'react';
import { 
  ShoppingBag, 
  Sparkles, 
  ArrowLeft, 
  Check, 
  Trash2, 
  Plus, 
  Minus, 
  X, 
  CheckCircle2, 
  Truck, 
  ShieldCheck, 
  Tag, 
  CreditCard,
  Phone,
  MapPin,
  User,
  BadgePercent,
  Search,
  Home,
  UserCheck,
  Package,
  Clock,
  ChevronRight,
  ChevronLeft,
  Camera,
  Calendar,
  Gift,
  Image as ImageIcon,
  Loader2,
  PartyPopper,
  RotateCcw,
  Trophy,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import { collection, doc, setDoc } from 'firebase/firestore';
import { db, newDb } from '../lib/firebase';
import {
  BHITORER_CATEGORY_MAP,
  BhitorerDeliveryAreasConfig,
  BhitorerGiftConfig,
  BhitorerGiftLeaderboardEntry,
  BhitorerOffer,
  BhitorerOrder,
  BhitorerProduct,
  BhitorerStudentProfileLite,
  DEFAULT_DEMO_OFFERS,
  INNER_STORE_EVENTS,
  buildMonthlyGiftLeaderboard,
  fetchStudentProfilesForLeaderboard,
  getBhitorerGiftConfig,
  getBhitorerGiftTargetEnabled,
  getBhitorerOfferBannerEnabled,
  getBhitorerOffers,
  getBhitorerOrders,
  getBhitorerProducts,
  getGiftRewardPoints,
  getInnerDeliveryAreasConfig,
  isBhitorerOfferExpired,
  requestBhitorerOrderReturn,
  subscribeToGiftTargetEnabled,
  subscribeToInnerStoreGiftConfig,
  subscribeToInnerStoreOffers,
  subscribeToInnerStoreOrders,
  subscribeToInnerStoreProducts,
  subscribeToOfferBannerEnabled,
  subscribeToStudentBhitorerOrders,
} from '../lib/innerStoreSync';
import blueCheckBlazerImg from '../assets/images/blue_check_blazer_1795560453191.jpg';
import blueCheckShirtImg from '../assets/images/blue_check_shirt_1795560453948.jpg';
import blueCheckPantsImg from '../assets/images/blue_check_pants_1795560453772.jpg';
import navyCheckBlazerImg from '../assets/images/navy_check_blazer_1795560454318.jpg';

export interface ProductItem {
  id: string;
  name: string;
  category: 'tshirts' | 'pants' | 'watches' | 'jackets' | 'combo' | 'women' | 'cosmetics';
  originalPrice: number;
  discountPrice: number;
  discountPercent: number;
  image: string;
  images?: string[];
  description: string;
  badge?: string;
  sizes: string[];
  commissionPercent?: number;
  color?: string;
  design?: string;
  area1Name?: string;
  area1Charge?: number;
  area2Name?: string;
  area2Charge?: number;
}

export interface CartItem {
  product: ProductItem;
  size: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  orderId?: string;
  customer: string;
  studentId: string;
  phone?: string;
  address?: string;
  amount: string | number;
  subtotal?: number;
  deliveryCharge?: number;
  deliveryArea?: string;
  paymentMethod?: string;
  status: 'Pending' | 'Confirmed' | 'Shipping' | 'Delivered' | 'Returned' | string;
  items?: {
    productId?: string;
    image?: string;
    name: string;
    size: string;
    price: number;
    quantity: number;
    commissionPercent?: number;
    commissionTaka?: number;
  }[];
  date: string;
  deliveredAt?: string;
  returnStatus?: 'Pending Return' | 'Approved' | 'Rejected' | '';
  returnReason?: string;
  returnRequestedAt?: string;
  returnResolvedAt?: string;
  commissionCancelled?: boolean;
  commissionSent?: boolean;
  commissionSentAt?: string;
  commissionSentDateLabel?: string;
  commissionSentTaka?: number;
  commissionSentCoins?: number;
  commissionSentToStudentId?: string;
  commissionDeducted?: boolean;
  commissionDeductedAt?: string;
}

interface GlobalFashionStudentStoreProps {
  onBack: () => void;
  studentId: string;
  studentName: string;
  studentPhone?: string;
  coins?: number;
  onUpdateCoins?: (newCoins: number) => void;
}

const PRODUCTS: ProductItem[] = [
  {
    id: 'gfh-1',
    name: 'Classic Cotton T-Shirt',
    category: 'tshirts',
    originalPrice: 900,
    discountPrice: 550,
    discountPercent: 39,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&auto=format&fit=crop&q=80',
    description: 'Soft 100% premium cotton. Breathable, comfortable, everyday wear. Machine washable. Designed for durability & style.',
    badge: '39% OFF',
    sizes: ['S', 'M', 'L', 'XL'],
    commissionPercent: 10,
    color: 'White',
    design: 'Solid',
  },
  {
    id: 'gfh-2',
    name: 'Analog Leather Watch',
    category: 'watches',
    originalPrice: 1600,
    discountPrice: 1200,
    discountPercent: 25,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&auto=format&fit=crop&q=80',
    description: 'Genuine leather strap with classic analog dial. Quartz movement, water-resistant up to 30m.',
    badge: '25% OFF',
    sizes: ['Free Size'],
    commissionPercent: 15,
    color: 'Black',
    design: 'Analog',
  },
  {
    id: 'gfh-3',
    name: 'Slim Fit Pants',
    category: 'pants',
    originalPrice: 1100,
    discountPrice: 899,
    discountPercent: 18,
    image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=700&auto=format&fit=crop&q=80',
    description: 'Stretchable cotton blend slim-fit trousers. Perfect balance of casual comfort & formal look.',
    badge: '18% OFF',
    sizes: ['28', '30', '32', '34'],
    commissionPercent: 12,
    color: 'Black',
    design: 'Solid',
  },
  {
    id: 'gfh-4',
    name: 'Premium Jacket',
    category: 'jackets',
    originalPrice: 1999,
    discountPrice: 1499,
    discountPercent: 25,
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=700&auto=format&fit=crop&q=80',
    description: 'Heavyweight windproof jacket with zip pockets & thermal lining for winter campus drip.',
    badge: 'HOT DROP',
    sizes: ['M', 'L', 'XL', 'XXL'],
    commissionPercent: 20,
    color: 'Black',
    design: 'Leather',
  },
  {
    id: 'gfh-5',
    name: 'Oversized Acid-Wash Tee',
    category: 'tshirts',
    originalPrice: 899,
    discountPrice: 599,
    discountPercent: 33,
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=700&auto=format&fit=crop&q=80',
    description: '240 GSM heavy combed cotton, dropped shoulders, relaxed streetwear acid wash aesthetic.',
    badge: 'TRENDING',
    sizes: ['S', 'M', 'L', 'XL'],
    commissionPercent: 10,
    color: 'Grey',
    design: 'Solid',
  },
  {
    id: 'gfh-6',
    name: 'Campus Essential White Tee',
    category: 'tshirts',
    originalPrice: 699,
    discountPrice: 449,
    discountPercent: 35,
    image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=700&auto=format&fit=crop&q=80',
    description: 'Minimalist embroidered emblem, breathable organic cotton for daily college wear.',
    badge: 'BESTSELLER',
    sizes: ['S', 'M', 'L', 'XL'],
    commissionPercent: 15,
    color: 'White',
    design: 'Solid',
  },
  {
    id: 'gfh-7',
    name: 'Multi-Pocket Tactical Cargo Pants',
    category: 'pants',
    originalPrice: 1799,
    discountPrice: 1199,
    discountPercent: 33,
    image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=700&auto=format&fit=crop&q=80',
    description: '6 deep utility pockets, ankle cinch bungee drawstrings, ripstop cotton.',
    badge: 'STUDENT PICK',
    sizes: ['28', '30', '32', '34', '36'],
    commissionPercent: 18,
    color: 'Olive',
    design: 'Cargo',
  },
  {
    id: 'gfh-8',
    name: 'Campus Duo Combo: Graphic Tee + Cargo Pants',
    category: 'combo',
    originalPrice: 2698,
    discountPrice: 1599,
    discountPercent: 41,
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=700&auto=format&fit=crop&q=80',
    description: 'Complete everyday drip bundle! 1 Oversized Graphic Tee + 1 Tactical Cargo.',
    badge: '41% OFF COMBO',
    sizes: ['M', 'L', 'XL'],
    commissionPercent: 20,
    color: 'Black',
    design: 'Combo',
  },
  {
    id: 'gfh-9',
    name: 'Blue Check Blazer',
    category: 'jackets',
    originalPrice: 2299,
    discountPrice: 1499,
    discountPercent: 35,
    image: blueCheckBlazerImg,
    description: 'Tailored royal blue plaid check blazer crafted for formal campus events and executive meetings.',
    badge: '35% OFF',
    sizes: ['M', 'L', 'XL', 'XXL'],
    commissionPercent: 15,
    color: 'Blue',
    design: 'Check',
  },
  {
    id: 'gfh-10',
    name: 'Blue Check Shirt',
    category: 'tshirts',
    originalPrice: 1199,
    discountPrice: 749,
    discountPercent: 38,
    image: blueCheckShirtImg,
    description: 'Classic blue tartan check button-down shirt with soft breathable woven cotton finish.',
    badge: '38% OFF',
    sizes: ['S', 'M', 'L', 'XL'],
    commissionPercent: 12,
    color: 'Blue',
    design: 'Check',
  },
  {
    id: 'gfh-11',
    name: 'Blue Check Pants',
    category: 'pants',
    originalPrice: 1399,
    discountPrice: 899,
    discountPercent: 36,
    image: blueCheckPantsImg,
    description: 'Slim-fit blue check tailored trousers with comfortable stretch waist and crisp front crease.',
    badge: '36% OFF',
    sizes: ['28', '30', '32', '34'],
    commissionPercent: 12,
    color: 'Blue',
    design: 'Check',
  },
  {
    id: 'gfh-12',
    name: 'Navy Check Blazer',
    category: 'jackets',
    originalPrice: 1999,
    discountPrice: 1299,
    discountPercent: 35,
    image: navyCheckBlazerImg,
    description: 'Sharp navy windowpane check single-breasted blazer with structured shoulders and slim silhouette.',
    badge: '35% OFF',
    sizes: ['M', 'L', 'XL', 'XXL'],
    commissionPercent: 15,
    color: 'Navy',
    design: 'Check',
  },
];

function getProductImages(product: ProductItem): string[] {
  const list = Array.isArray(product.images)
    ? product.images.filter((src) => typeof src === 'string' && src.trim().length > 0)
    : [];
  if (list.length > 0) return list;
  return product.image ? [product.image] : [];
}

interface ImagePixelSignature {
  fullPixels: Uint8ClampedArray;
  stdDev: number;
  aspect: number;
}

function computeRgbStdDev(pixels: Uint8ClampedArray): number {
  const totalChannels = (pixels.length / 4) * 3;
  let sum = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
  }
  const mean = sum / Math.max(1, totalChannels);
  let varSum = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const dr = pixels[i] - mean;
    const dg = pixels[i + 1] - mean;
    const db = pixels[i + 2] - mean;
    varSum += dr * dr + dg * dg + db * db;
  }
  return Math.sqrt(varSum / Math.max(1, totalChannels));
}

function extractCanvasSignature(
  img: HTMLImageElement,
  cropRatio: number = 1
): ImagePixelSignature | null {
  try {
    const size = 16;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const nw = img.naturalWidth || img.width || 1;
    const nh = img.naturalHeight || img.height || 1;
    const sw = nw * cropRatio;
    const sh = nh * cropRatio;
    const sx = (nw - sw) / 2;
    const sy = (nh - sh) / 2;

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
    const fullPixels = ctx.getImageData(0, 0, size, size).data;
    return {
      fullPixels,
      stdDev: computeRgbStdDev(fullPixels),
      aspect: nw / Math.max(1, nh),
    };
  } catch {
    return null;
  }
}

function getCorsComparisonUrl(src: string): string {
  if (!src.startsWith('http://') && !src.startsWith('https://')) {
    return src;
  }
  if (src.includes('images.unsplash.com') && src.includes('w=700')) {
    return src.replace('w=700', 'w=160');
  }
  return `${src}${src.includes('?') ? '&' : '?'}gfh_cors=1`;
}

function loadExactSignature(
  src: string,
  allowProxyFallback: boolean = true
): Promise<ImagePixelSignature | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val: ImagePixelSignature | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const timer = setTimeout(() => finish(null), 1600);
    const img = new Image();
    const isRemote = src.startsWith('http://') || src.startsWith('https://');
    if (isRemote) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      clearTimeout(timer);
      const sig = extractCanvasSignature(img, 1);
      if (sig) {
        finish(sig);
      } else if (allowProxyFallback && src.startsWith('https://')) {
        loadExactSignature(`/api/image-proxy?url=${encodeURIComponent(src)}`, false).then(finish);
      } else {
        finish(null);
      }
    };

    img.onerror = () => {
      clearTimeout(timer);
      if (allowProxyFallback && src.startsWith('https://')) {
        loadExactSignature(`/api/image-proxy?url=${encodeURIComponent(src)}`, false).then(finish);
      } else {
        finish(null);
      }
    };

    img.src = isRemote ? getCorsComparisonUrl(src) : src;
  });
}

function compareExactSignatures(
  scanSig: ImagePixelSignature,
  prodSig: ImagePixelSignature
): { mae: number; pearsonR: number } {
  const a = scanSig.fullPixels;
  const b = prodSig.fullPixels;
  const n = (a.length / 4) * 3;
  let sumA = 0;
  let sumB = 0;
  let absDiff = 0;

  for (let i = 0; i < a.length; i += 4) {
    sumA += a[i] + a[i + 1] + a[i + 2];
    sumB += b[i] + b[i + 1] + b[i + 2];
    absDiff +=
      Math.abs(a[i] - b[i]) +
      Math.abs(a[i + 1] - b[i + 1]) +
      Math.abs(a[i + 2] - b[i + 2]);
  }

  const meanA = sumA / n;
  const meanB = sumB / n;
  let cov = 0;
  let varA = 0;
  let varB = 0;

  for (let i = 0; i < a.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const da = a[i + c] - meanA;
      const db = b[i + c] - meanB;
      cov += da * db;
      varA += da * da;
      varB += db * db;
    }
  }

  const denom = Math.sqrt(varA * varB);
  const pearsonR = denom > 0 ? cov / denom : 0;
  const mae = absDiff / n;
  return { mae, pearsonR };
}

const mapBhitorerToStudentItem = (bp: BhitorerProduct): ProductItem => {
  const catMap: Record<BhitorerProduct['category'], ProductItem['category']> = {
    jama: 'tshirts',
    pant: 'pants',
    watch: 'watches',
    women: 'women',
    cosmetics: 'cosmetics',
  };
  const catMeta = BHITORER_CATEGORY_MAP[bp.category];
  const imgList = bp.images && bp.images.length > 0 ? bp.images : bp.image ? [bp.image] : [];
  return {
    id: bp.id,
    name: bp.name,
    category: catMap[bp.category] || 'tshirts',
    originalPrice:
      bp.oldPrice && bp.oldPrice > bp.regularPrice
        ? bp.oldPrice
        : bp.regularPrice || bp.oldPrice || bp.memberPrice,
    discountPrice: bp.memberPrice,
    discountPercent: bp.discountPercent,
    image: imgList[0] || '',
    images: imgList,
    description:
      bp.description ||
      `Exclusive ${catMeta?.label || 'Member'} product from Global Fashion Bhitorer Store.`,
    badge: bp.discountPercent > 0 ? `${bp.discountPercent}% OFF` : 'MEMBER',
    sizes: bp.noSize ? ['Free Size'] : bp.sizes && bp.sizes.length > 0 ? bp.sizes : ['Free Size'],
    commissionPercent: bp.commissionPercent,
    area1Name: bp.area1Name,
    area1Charge: bp.area1Charge,
    area2Name: bp.area2Name,
    area2Charge: bp.area2Charge,
  };
};

export const GlobalFashionStudentStore: React.FC<GlobalFashionStudentStoreProps> = ({
  onBack,
  studentId,
  studentName,
  studentPhone = '',
}) => {
  const [activeScreen, setActiveScreen] = useState<
    'shop' | 'orders' | 'target' | 'profile' | 'offer_gift' | 'offer_detail'
  >('shop');
  const [offerGiftTab, setOfferGiftTab] = useState<'offer' | 'gift'>('gift');
  const [selectedOfferDetail, setSelectedOfferDetail] = useState<BhitorerOffer | null>(null);
  const [offerSlideIndex, setOfferSlideIndex] = useState<number>(0);
  const bannerTouchStartXRef = useRef<number | null>(null);
  const bannerDidSwipeRef = useRef<boolean>(false);
  const [storeOffers, setStoreOffers] = useState<BhitorerOffer[]>(() => getBhitorerOffers());
  const [offerBannerEnabled, setOfferBannerEnabled] = useState<boolean>(() =>
    getBhitorerOfferBannerEnabled()
  );
  const [giftTargetEnabled, setGiftTargetEnabled] = useState<boolean>(() =>
    getBhitorerGiftTargetEnabled()
  );
  const [giftConfig, setGiftConfig] = useState<BhitorerGiftConfig>(() => getBhitorerGiftConfig());
  const [allStoreOrders, setAllStoreOrders] = useState<BhitorerOrder[]>(() => getBhitorerOrders());
  const [studentProfilesMap, setStudentProfilesMap] = useState<
    Record<string, BhitorerStudentProfileLite>
  >({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'tshirts' | 'pants' | 'watches' | 'jackets' | 'combo' | 'women' | 'cosmetics'>('all');
  const [bhitorerItems, setBhitorerItems] = useState<ProductItem[]>(() =>
    getBhitorerProducts()
      .filter((p) => p.isVisible !== false)
      .map(mapBhitorerToStudentItem)
  );
  const [selectedProductDetail, setSelectedProductDetail] = useState<ProductItem | null>(null);
  const [detailSelectedSize, setDetailSelectedSize] = useState<string>('L');
  const [detailQuantity, setDetailQuantity] = useState<number>(1);
  const [detailImageIndex, setDetailImageIndex] = useState<number>(0);
  const [isFullscreenImageOpen, setIsFullscreenImageOpen] = useState(false);
  const [fullscreenImageIndex, setFullscreenImageIndex] = useState(0);
  const [viewerScale, setViewerScale] = useState(1);
  const [viewerOffset, setViewerOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const viewerTouchRef = useRef<{
    initialDist: number | null;
    initialScale: number;
    startX: number;
    startY: number;
    startOffsetX: number;
    startOffsetY: number;
    lastTap: number;
  }>({
    initialDist: null,
    initialScale: 1,
    startX: 0,
    startY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
    lastTap: 0,
  });
  const [isVirtualTrialOpen, setIsVirtualTrialOpen] = useState(false);

  // Exact Image Scanner State (search-only, never persisted)
  const [isScannerOptionsOpen, setIsScannerOptionsOpen] = useState(false);
  const [isScanningPhoto, setIsScanningPhoto] = useState(false);
  const [isProductNotFoundOpen, setIsProductNotFoundOpen] = useState(false);
  const catalogSigCacheRef = useRef<Map<string, ImagePixelSignature>>(new Map());
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = subscribeToInnerStoreProducts((list) => {
      setBhitorerItems(
        list.filter((p) => p.isVisible !== false).map(mapBhitorerToStudentItem)
      );
    });
    return () => unsub();
  }, []);

  const [selectedSizes, setSelectedSizes] = useState<{ [productId: string]: string }>({
    'gfh-1': 'L',
    'gfh-2': 'Free Size',
    'gfh-3': '32',
    'gfh-4': 'L',
    'gfh-5': 'L',
    'gfh-6': 'M',
    'gfh-7': '32',
    'gfh-8': 'L',
    'gfh-9': 'M',
    'gfh-10': 'M',
    'gfh-11': '30',
    'gfh-12': 'M'
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // User order history & selected Order Details view
  const [userOrders, setUserOrders] = useState<OrderRecord[]>([]);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderRecord | null>(null);
  const [isReturnFormOpen, setIsReturnFormOpen] = useState(false);
  const [returnReasonInput, setReturnReasonInput] = useState('Wrong Size');
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);

  // Checkout form fields
  const [shippingName, setShippingName] = useState(studentName || 'Rahul');
  const [shippingPhone, setShippingPhone] = useState(studentPhone || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'coins' | 'upi'>('cod');
  const [deliveryAreaChoice, setDeliveryAreaChoice] = useState<'area1' | 'area2'>('area1');
  const [deliveryAreasConfig, setDeliveryAreasConfig] = useState<BhitorerDeliveryAreasConfig>(() =>
    getInnerDeliveryAreasConfig()
  );
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const shopScrollYRef = useRef<number>(0);
  const shouldRestoreShopScrollRef = useRef<boolean>(false);

  const isShopRootVisible =
    activeScreen === 'shop' &&
    !selectedProductDetail &&
    !isCartOpen &&
    !isCheckoutOpen;

  useEffect(() => {
    if (!isShopRootVisible) return;
    if (shouldRestoreShopScrollRef.current) {
      shouldRestoreShopScrollRef.current = false;
      const savedY = shopScrollYRef.current;
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    }
    const onScroll = () => {
      if (shouldRestoreShopScrollRef.current) return;
      shopScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isShopRootVisible]);

  const [completedOrder, setCompletedOrder] = useState<{
    orderId: string;
    amount: number;
    subtotal: number;
    deliveryCharge: number;
    paymentMethod: string;
    customerName: string;
    phone: string;
    address: string;
    city: string;
    itemsCount: number;
    items: {
      productId?: string;
      image?: string;
      name: string;
      size: string;
      price: number;
      quantity: number;
      commissionPercent: number;
      commissionTaka: number;
    }[];
    date: string;
  } | null>(null);

  usePhoneBackLayer(
    'gfh-sub-screen',
    activeScreen !== 'shop',
    () => {
      shouldRestoreShopScrollRef.current = true;
      setSelectedOrderDetail(null);
      setIsReturnFormOpen(false);
      if (activeScreen === 'offer_detail') {
        setSelectedOfferDetail(null);
        setActiveScreen('shop');
      } else {
        setActiveScreen('shop');
      }
    },
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'gfh-product-detail',
    Boolean(selectedProductDetail),
    () => {
      shouldRestoreShopScrollRef.current = true;
      setSelectedProductDetail(null);
    },
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'gfh-order-detail',
    Boolean(selectedOrderDetail),
    () => {
      setIsReturnFormOpen(false);
      setSelectedOrderDetail(null);
    },
    BACK_PRIORITY.DETAIL + 1
  );

  usePhoneBackLayer(
    'gfh-cart',
    isCartOpen,
    () => setIsCartOpen(false),
    BACK_PRIORITY.CHECKOUT - 5
  );

  usePhoneBackLayer(
    'gfh-return-form',
    isReturnFormOpen,
    () => setIsReturnFormOpen(false),
    BACK_PRIORITY.CHECKOUT
  );

  usePhoneBackLayer(
    'gfh-checkout',
    isCheckoutOpen,
    () => setIsCheckoutOpen(false),
    BACK_PRIORITY.CHECKOUT + 2
  );

  usePhoneBackLayer(
    'gfh-completed-order',
    Boolean(completedOrder),
    () => setCompletedOrder(null),
    BACK_PRIORITY.CHECKOUT + 5
  );

  usePhoneBackLayer(
    'gfh-fullscreen-image',
    isFullscreenImageOpen,
    () => {
      setIsFullscreenImageOpen(false);
      setViewerScale(1);
      setViewerOffset({ x: 0, y: 0 });
    },
    BACK_PRIORITY.MEDIA
  );

  const displayName = studentName || 'Rahul';
  const displayId = studentId || 'GFH-1024';
  const userAvatarInitial = displayName.charAt(0).toUpperCase();

  // Load & subscribe to Order History in real-time for student
  useEffect(() => {
    const syncAreas = () => setDeliveryAreasConfig(getInnerDeliveryAreasConfig());
    window.addEventListener(INNER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    const unsub = subscribeToStudentBhitorerOrders(displayId, (syncedOrders) => {
      if (syncedOrders.length > 0) {
        setUserOrders(
          syncedOrders.map((o) => ({
            id: o.id,
            orderId: o.orderId,
            customer: o.customer,
            studentId: o.studentId || displayId,
            phone: o.phone,
            address: o.address,
            amount: o.amount,
            subtotal: o.subtotal,
            deliveryCharge: o.deliveryCharge,
            deliveryArea: o.deliveryArea,
            paymentMethod: o.paymentMethod,
            status: o.status,
            items: o.items,
            date: o.date,
            deliveredAt: o.deliveredAt,
            returnStatus: o.returnStatus,
            returnReason: o.returnReason,
            returnRequestedAt: o.returnRequestedAt,
            returnResolvedAt: o.returnResolvedAt,
            commissionCancelled: o.commissionCancelled,
            commissionSent: o.commissionSent,
            commissionSentAt: o.commissionSentAt,
            commissionSentDateLabel: o.commissionSentDateLabel,
            commissionSentTaka: o.commissionSentTaka,
            commissionSentCoins: o.commissionSentCoins,
            commissionSentToStudentId: o.commissionSentToStudentId,
            commissionDeducted: o.commissionDeducted,
            commissionDeductedAt: o.commissionDeductedAt,
          }))
        );
      } else {
        setUserOrders([]);
      }
    });

    return () => {
      window.removeEventListener(INNER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      unsub();
    };
  }, [displayId]);

  useEffect(() => {
    const unsubOffers = subscribeToInnerStoreOffers((offerList) => {
      setStoreOffers(offerList);
    });
    const unsubGiftCfg = subscribeToInnerStoreGiftConfig((cfg) => {
      setGiftConfig(cfg);
    });
    const unsubAllOrders = subscribeToInnerStoreOrders((allOrd) => {
      setAllStoreOrders(allOrd);
    });
    const unsubOfferToggle = subscribeToOfferBannerEnabled((enabled) => {
      setOfferBannerEnabled(enabled);
    });
    const unsubGiftToggle = subscribeToGiftTargetEnabled((enabled) => {
      setGiftTargetEnabled(enabled);
    });
    void fetchStudentProfilesForLeaderboard().then((map) => {
      setStudentProfilesMap(map);
    });
    return () => {
      unsubOffers();
      unsubGiftCfg();
      unsubAllOrders();
      unsubOfferToggle();
      unsubGiftToggle();
    };
  }, []);

  useEffect(() => {
    if (!giftTargetEnabled && activeScreen === 'target') {
      setActiveScreen('shop');
    }
    if (!giftTargetEnabled && activeScreen === 'offer_gift' && offerGiftTab === 'gift') {
      setOfferGiftTab('offer');
    }
    if (!offerBannerEnabled && activeScreen === 'offer_detail') {
      setSelectedOfferDetail(null);
      setActiveScreen('shop');
    }
  }, [giftTargetEnabled, offerBannerEnabled, activeScreen, offerGiftTab]);

  const activeAdminOffers = storeOffers.filter(
    (o) => o.isActive === true && !isBhitorerOfferExpired(o)
  );
  const bannerOffers = activeAdminOffers.length > 0 ? activeAdminOffers : DEFAULT_DEMO_OFFERS;

  useEffect(() => {
    if (!offerBannerEnabled || bannerOffers.length <= 1) {
      setOfferSlideIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setOfferSlideIndex((prev) => (prev + 1) % bannerOffers.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [offerBannerEnabled, bannerOffers.length]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleSizeChange = (productId: string, size: string) => {
    playSound('click');
    setSelectedSizes(prev => ({ ...prev, [productId]: size }));
  };

  const handleAddToCart = (product: ProductItem, sizeOverride?: string, qtyOverride: number = 1) => {
    playSound('coin');
    const size = sizeOverride || selectedSizes[product.id] || product.sizes[0] || 'L';
    
    setCart(prev => {
      const existingIndex = prev.findIndex(item => item.product.id === product.id && item.size === size);
      if (existingIndex > -1) {
        const next = [...prev];
        next[existingIndex] = { ...next[existingIndex], quantity: next[existingIndex].quantity + qtyOverride };
        return next;
      }
      return [...prev, { product, size, quantity: qtyOverride }];
    });

    showToast(`🛍️ Added "${product.name} (${size})" to cart!`);
  };

  const handleUpdateQuantity = (productId: string, size: string, delta: number) => {
    playSound('click');
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId && item.size === size) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean) as CartItem[];
    });
  };

  const handleRemoveItem = (productId: string, size: string) => {
    playSound('click');
    setCart(prev => prev.filter(item => !(item.product.id === productId && item.size === size)));
  };

  const handleQuickOrder = (product: ProductItem, sizeOverride?: string, qtyOverride: number = 1) => {
    playSound('click');
    const size = sizeOverride || selectedSizes[product.id] || product.sizes[0] || 'L';
    setCart([{ product, size, quantity: qtyOverride }]);
    setIsCheckoutOpen(true);
  };

  const handleBuyNow = (product: ProductItem) => {
    playSound('click');
    const size = selectedSizes[product.id] || product.sizes[0] || 'L';
    setCart([{ product, size, quantity: 1 }]);
    setIsCheckoutOpen(true);
  };

  const openProductDetail = (product: ProductItem) => {
    playSound('click');
    if (isShopRootVisible) {
      shopScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    }
    setSelectedProductDetail(product);
    setDetailSelectedSize(selectedSizes[product.id] || product.sizes[0] || 'L');
    setDetailQuantity(1);
    setDetailImageIndex(0);
    setIsFullscreenImageOpen(false);
    setViewerScale(1);
    setViewerOffset({ x: 0, y: 0 });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openFullscreenViewer = (index: number) => {
    playSound('click');
    setFullscreenImageIndex(index);
    setViewerScale(1);
    setViewerOffset({ x: 0, y: 0 });
    setIsFullscreenImageOpen(true);
  };

  // Cart calculations
  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + (item.product.originalPrice * item.quantity), 0);
  const itemsPayable = cart.reduce((acc, item) => acc + (item.product.discountPrice * item.quantity), 0);
  const activeArea1Name = cart[0]?.product.area1Name || deliveryAreasConfig.area1Name;
  const activeArea1Charge =
    cart[0]?.product.area1Charge !== undefined
      ? cart[0].product.area1Charge
      : deliveryAreasConfig.area1Charge;
  const activeArea2Name = cart[0]?.product.area2Name || deliveryAreasConfig.area2Name;
  const activeArea2Charge =
    cart[0]?.product.area2Charge !== undefined
      ? cart[0].product.area2Charge
      : deliveryAreasConfig.area2Charge;
  const checkoutDeliveryCharge =
    cart.length === 0 ? 0 : deliveryAreaChoice === 'area2' ? activeArea2Charge : activeArea1Charge;
  const checkoutDeliveryArea =
    deliveryAreaChoice === 'area2' ? activeArea2Name : activeArea1Name;
  const totalPayable = itemsPayable + checkoutDeliveryCharge;
  const totalSavings = Math.max(0, subtotal - itemsPayable);

  const allCatalogProducts = React.useMemo(() => {
    const map = new Map<string, ProductItem>();
    bhitorerItems.forEach((p) => map.set(p.id, p));
    PRODUCTS.forEach((p) => {
      if (!map.has(p.id)) map.set(p.id, p);
    });
    return Array.from(map.values());
  }, [bhitorerItems]);

  const findExactProductMatch = async (file: File): Promise<ProductItem | null> => {
    const objectUrl = URL.createObjectURL(file);
    try {
      const uploadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = objectUrl;
      });
      if (!uploadedImg) return null;

      const scanFullSig = extractCanvasSignature(uploadedImg, 1);
      const scanCropSig = extractCanvasSignature(uploadedImg, 0.85);
      if (!scanFullSig) return null;

      // Collect all candidate images across every store product in parallel
      const entries: { product: ProductItem; imgSrc: string }[] = [];
      allCatalogProducts.forEach((p) => {
        getProductImages(p).forEach((imgSrc) => {
          entries.push({ product: p, imgSrc });
        });
      });

      const resolvedSigs = await Promise.all(
        entries.map(async ({ product, imgSrc }) => {
          let sig = catalogSigCacheRef.current.get(imgSrc) || null;
          if (!sig) {
            sig = await loadExactSignature(imgSrc, true);
            if (sig) {
              catalogSigCacheRef.current.set(imgSrc, sig);
            }
          }
          return { product, sig };
        })
      );

      let bestMatch: ProductItem | null = null;
      let bestScore = -Infinity;

      for (const { product, sig } of resolvedSigs) {
        if (!sig) continue;

        const fullCmp = compareExactSignatures(scanFullSig, sig);
        const fullAspectDiff = Math.abs(scanFullSig.aspect - sig.aspect);
        const isSolid = sig.stdDev < 14 || scanFullSig.stdDev < 14;

        const fullMatched = isSolid
          ? fullCmp.mae <= 10 && fullAspectDiff <= 0.3
          : fullCmp.pearsonR >= 0.88 && fullCmp.mae <= 24 && fullAspectDiff <= 0.35;

        let cropMatched = false;
        let cropScore = -Infinity;
        if (scanCropSig) {
          const cropCmp = compareExactSignatures(scanCropSig, sig);
          cropMatched = isSolid
            ? cropCmp.mae <= 9
            : cropCmp.pearsonR >= 0.91 && cropCmp.mae <= 20;
          if (cropMatched) {
            cropScore = cropCmp.pearsonR * 100 - cropCmp.mae * 0.4;
          }
        }

        if (fullMatched || cropMatched) {
          const fullScore = fullMatched ? fullCmp.pearsonR * 100 - fullCmp.mae * 0.4 : -Infinity;
          const candidateScore = Math.max(fullScore, cropScore);
          if (candidateScore > bestScore) {
            bestScore = candidateScore;
            bestMatch = product;
          }
        }
      }

      return bestMatch;
    } finally {
      // Search-only: immediately revoke temporary object URL from memory
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleScannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    playSound('click');
    setIsScannerOptionsOpen(false);
    setIsProductNotFoundOpen(false);
    setIsScanningPhoto(true);

    try {
      const matchedProduct = await findExactProductMatch(file);
      setIsScanningPhoto(false);

      if (matchedProduct) {
        setActiveScreen('shop');
        openProductDetail(matchedProduct);
      } else {
        setIsProductNotFoundOpen(true);
      }
    } catch {
      setIsScanningPhoto(false);
      setIsProductNotFoundOpen(true);
    }
  };

  const openScannerModal = () => {
    playSound('click');
    setIsProductNotFoundOpen(false);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    setIsScannerOptionsOpen(true);
  };

  usePhoneBackLayer(
    'gfh-scanner-options',
    isScannerOptionsOpen,
    () => setIsScannerOptionsOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'gfh-scanner-not-found',
    isProductNotFoundOpen,
    () => setIsProductNotFoundOpen(false),
    BACK_PRIORITY.MODAL + 1
  );

  // Filtered Products
  const filteredProducts = allCatalogProducts.filter(p => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch = searchQuery.trim() === '' || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Submit Order
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!shippingAddress.trim() || !shippingPhone.trim()) {
      showToast('⚠️ Please provide delivery address and phone number.');
      return;
    }

    setIsSubmittingOrder(true);
    playSound('click');

    const paymentLabel =
      paymentMethod === 'upi'
        ? 'bKash / UPI'
        : paymentMethod === 'coins'
        ? 'Coins Discount'
        : 'Cash on Delivery';

    const orderId = `#GFH-${Math.floor(1024 + Math.random() * 8900)}`;
    const newOrder: OrderRecord = {
      id: orderId,
      orderId,
      customer: shippingName,
      studentId: displayId,
      phone: shippingPhone,
      address: shippingCity.trim() ? `${shippingAddress.trim()}, ${shippingCity.trim()}` : shippingAddress.trim(),
      amount: `৳${totalPayable.toLocaleString()}`,
      subtotal: itemsPayable,
      deliveryCharge: checkoutDeliveryCharge,
      deliveryArea: checkoutDeliveryArea,
      paymentMethod: paymentLabel,
      status: 'Pending',
      items: cart.map((i) => {
        const commPct = i.product.commissionPercent ?? 10;
        const commTaka = Math.round(((i.product.discountPrice * commPct) / 100) * i.quantity);
        return {
          productId: i.product.id,
          image: i.product.image,
          name: i.product.name,
          size: i.size,
          price: i.product.discountPrice,
          quantity: i.quantity,
          commissionPercent: commPct,
          commissionTaka: commTaka,
        };
      }),
      date: 'Today'
    };

    const createdAtIso = new Date().toISOString();
    const safeOrderDocId = orderId.replace(/[^a-zA-Z0-9_-]/g, '');

    try {
      for (const targetDb of [db, newDb]) {
        try {
          await setDoc(doc(targetDb, 'global_fashion_orders', safeOrderDocId), {
            ...newOrder,
            createdAt: createdAtIso,
            updatedAt: createdAtIso,
          });
        } catch (err) {
          console.warn('Firestore direct write fallback to localStorage', err);
        }
      }

      try {
        const storedOrders = JSON.parse(localStorage.getItem('gfh_recent_orders') || '[]');
        storedOrders.unshift({
          ...newOrder,
          createdAt: createdAtIso,
          updatedAt: createdAtIso,
        });
        localStorage.setItem('gfh_recent_orders', JSON.stringify(storedOrders));
        window.dispatchEvent(new Event(INNER_STORE_EVENTS.ORDERS));
      } catch (err) {}

      // Update state order history instantly
      setUserOrders(prev => [newOrder, ...prev]);

      playSound('win');
      setCompletedOrder({
        orderId,
        amount: totalPayable,
        subtotal: itemsPayable,
        deliveryCharge: checkoutDeliveryCharge,
        paymentMethod: paymentLabel,
        customerName: shippingName.trim() || displayName,
        phone: shippingPhone.trim(),
        address: shippingAddress.trim(),
        city: shippingCity.trim() || checkoutDeliveryArea || 'Dhaka',
        itemsCount: totalItemsCount,
        items: (newOrder.items || []).map((it) => ({
          productId: it.productId,
          image: it.image,
          name: it.name,
          size: it.size,
          price: it.price,
          quantity: it.quantity,
          commissionPercent: it.commissionPercent ?? 10,
          commissionTaka: it.commissionTaka ?? 0,
        })),
        date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      });
      setCart([]);
      setIsCheckoutOpen(false);
      setIsCartOpen(false);
    } catch (e: any) {
      showToast('Failed to place order. Please try again.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col font-sans pb-20">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-[#FFD580] text-black px-4 py-2.5 rounded-xl shadow-2xl text-xs font-black flex items-center gap-2 animate-in slide-in-from-top-3">
          <Sparkles className="w-4 h-4 text-amber-900" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner Bar */}
      <div className="bg-gradient-to-r from-purple-950 via-black to-slate-950 border-b border-purple-500/30 py-3 px-4 text-center">
        <div className="flex items-center justify-between mb-1">
          <button
            onClick={() => {
              playSound('click');
              onBack();
            }}
            className="text-gray-400 hover:text-white flex items-center gap-1 text-xs transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <span className="text-[10px] text-amber-300 font-mono">Student ID: {displayId}</span>
        </div>
        <h1 className="text-base sm:text-lg font-black text-white tracking-wide" style={{ fontFamily: "'Outfit', sans-serif" }}>
          Global Fashion House - Member Store
        </h1>
        <p className="text-xs text-[#FFD580] font-bold mt-0.5 tracking-wide">
          Only For Active Members - Special Member Price
        </p>
      </div>

      {/* HEADER - TOMAR NAM + ID EKHANE */}
      <div className="p-3.5 sm:p-4 flex justify-between items-center bg-[#0f0f0f] border-b border-gray-800/80">
        <div className="flex gap-2.5 items-center">
          <div className="w-10 h-10 sm:w-11 sm:h-11 bg-[#FFD580] text-black rounded-full flex items-center justify-center font-bold text-lg shadow-md shrink-0">
            {userAvatarInitial}
          </div>
          <div>
            <div className="text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
              <span>{displayName} - Global Fashion House</span>
            </div>
            <div className="text-[11px] text-[#FFD580] font-mono">
              Student ID: {displayId} | Customer View
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {(offerBannerEnabled || giftTargetEnabled) && (
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setOfferGiftTab(giftTargetEnabled ? 'gift' : 'offer');
                setSelectedProductDetail(null);
                setSelectedOrderDetail(null);
                setActiveScreen('offer_gift');
              }}
              aria-label="Offer and Gift"
              title={
                giftTargetEnabled && offerBannerEnabled
                  ? 'Offer & Gift'
                  : giftTargetEnabled
                  ? 'Gift & Target'
                  : 'Offers'
              }
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0 border ${
                activeScreen === 'offer_gift'
                  ? 'bg-[#FFD580] text-black border-[#FFD580]'
                  : 'bg-[#FFD580]/15 hover:bg-[#FFD580]/25 border-[#FFD580]/50 text-[#FFD580]'
              }`}
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline sm:inline">
                {giftTargetEnabled && offerBannerEnabled
                  ? 'Offer & Gift'
                  : giftTargetEnabled
                  ? 'Gift & Target'
                  : 'Offers'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={openScannerModal}
            aria-label="Photo Scanner Visual Search"
            title="Photo Scanner / Visual Search"
            className="bg-[#FFD580]/15 hover:bg-[#FFD580]/25 border border-[#FFD580]/50 text-[#FFD580] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Camera className="w-4 h-4 shrink-0" />
            <span>Scan</span>
          </button>

          <button
            onClick={() => {
              playSound('click');
              setIsCartOpen(true);
            }}
            className="relative bg-[#222] hover:bg-[#333] border border-gray-800 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <span>🛍️</span>
            <span className="font-mono">{totalItemsCount}</span>
          </button>
        </div>
      </div>

      {/* OFFER DETAILS PAGE (Opened when clicking Offer Banner Slider) */}
      {activeScreen === 'offer_detail' && offerBannerEnabled && selectedOfferDetail ? (() => {
        const expired = isBhitorerOfferExpired(selectedOfferDetail);
        return (
          <div className="max-w-3xl mx-auto px-4 py-5 w-full animate-in fade-in duration-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setSelectedOfferDetail(null);
                  setActiveScreen('shop');
                }}
                className="text-[#FFD580] hover:underline inline-flex items-center gap-1 font-bold text-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Home</span>
              </button>

              <span
                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                  expired
                    ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                    : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                }`}
              >
                {expired ? 'Expired' : 'Active Offer'}
              </span>
            </div>

            <div className="bg-[#1c1c1c] border-2 border-[#FFD580]/60 rounded-2xl overflow-hidden shadow-2xl">
              {selectedOfferDetail.image && (
                <div className="w-full bg-black border-b border-gray-800">
                  <img
                    src={selectedOfferDetail.image}
                    alt={selectedOfferDetail.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-[420px] object-contain mx-auto block"
                  />
                </div>
              )}

              <div className="p-5 space-y-3.5">
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {selectedOfferDetail.title}
                </h2>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/70 border border-gray-800 text-[#FFD580] font-mono font-bold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {selectedOfferDetail.startDate} → {selectedOfferDetail.endDate}
                    </span>
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-[#FFD580]/15 border border-[#FFD580]/40 text-[#FFD580] font-bold">
                    Offer For: {selectedOfferDetail.offerFor}
                  </span>
                </div>

                {selectedOfferDetail.description ? (
                  <div className="bg-black/50 border border-gray-800 rounded-xl p-4 text-xs sm:text-sm text-gray-200 leading-relaxed whitespace-pre-line">
                    {selectedOfferDetail.description}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">
                    Explore our store products now to enjoy this special offer!
                  </p>
                )}

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedOfferDetail(null);
                      setActiveScreen('shop');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#FFD580] hover:bg-amber-300 text-black font-black text-sm transition cursor-pointer shadow-lg"
                  >
                    Shop Now →
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })() : /* TARGET PAGE (My Target - This Month + Gift Progress + Leaderboard Rank) */
      activeScreen === 'target' && giftTargetEnabled ? (() => {
        const targetVal = Math.max(1, giftConfig.monthlyTarget);
        const rewardPoints = getGiftRewardPoints(giftConfig);
        const cleanCurrentId = displayId.trim().toUpperCase();
        const now = new Date();
        const targetYear = now.getFullYear();
        const targetMonth = now.getMonth();

        // ---------------------------------------------------------------------
        // NEW TARGET COUNT LOGIC:
        // 1. COUNT ONLY:
        //    - Order Status = Delivered / Completed / Success
        //    - AND Commission oi Student ID te add hoyeche (commissionSent === true)
        //    - Tokhon e 1 Count hobe (1 order = 1 count)
        // 2. DO NOT COUNT:
        //    - Order Status = Rejected / Return / Cancelled / Pending / Failed
        //    - Return hoye gele count theke minus hoye jabe
        //    - Jodi order pore Return hoy, tahole Completed theke 1 kome jabe
        // ---------------------------------------------------------------------
        interface TargetStudentAgg {
          studentKey: string;
          studentId: string;
          studentName: string;
          studentPhoto: string;
          monthlySold: number;
          lastOrderTimeMs: number;
        }

        const byStudent = new Map<string, TargetStudentAgg>();

        allStoreOrders.forEach((ord) => {
          const statusLower = String(ord.status || '').trim().toLowerCase();
          const returnStatusLower = String(ord.returnStatus || '').trim().toLowerCase();

          // DO NOT COUNT: Rejected / Return / Cancelled / Pending / Failed
          // or Approved Return or commission cancelled / deducted
          if (
            statusLower.includes('reject') ||
            statusLower.includes('return') ||
            statusLower.includes('cancel') ||
            statusLower.includes('pending') ||
            statusLower.includes('fail') ||
            statusLower.includes('shipping') ||
            statusLower.includes('confirmed') ||
            statusLower.includes('process') ||
            returnStatusLower === 'approved' ||
            returnStatusLower.includes('return') ||
            ord.commissionCancelled === true ||
            ord.commissionDeducted === true
          ) {
            return;
          }

          // COUNT ONLY: Order Status = Delivered / Completed / Success
          const isDeliveredOrCompleted =
            statusLower === 'delivered' ||
            statusLower === 'completed' ||
            statusLower === 'success' ||
            statusLower.includes('delivered') ||
            statusLower.includes('completed') ||
            statusLower.includes('success');

          if (!isDeliveredOrCompleted) {
            return;
          }

          // COUNT ONLY: AND Commission oi Student ID te add hoyeche
          if (ord.commissionSent !== true) {
            return;
          }

          // Belong to This Month
          const orderDate = (() => {
            const ts = ord.commissionSentAt || ord.deliveredAt || ord.createdAt;
            if (ts) {
              const parsed = new Date(ts);
              if (!isNaN(parsed.getTime())) return parsed;
            }
            const rawDate = String(ord.date || '').trim();
            const lower = rawDate.toLowerCase();
            if (!rawDate || lower === 'today') return now;
            if (lower === 'yesterday') {
              const yest = new Date(now);
              yest.setDate(now.getDate() - 1);
              return yest;
            }
            const parsedLabel = new Date(rawDate);
            if (!isNaN(parsedLabel.getTime())) return parsedLabel;
            return now;
          })();

          if (orderDate.getFullYear() !== targetYear || orderDate.getMonth() !== targetMonth) {
            return;
          }

          const rawStuId = String(
            ord.commissionSentToStudentId || ord.studentId || ord.customer || ''
          ).trim();
          const stuKey = (rawStuId || 'STUDENT').toUpperCase();
          const displayStuId = rawStuId || 'Student';

          const orderTimeMs = orderDate.getTime();
          const profileMatch = studentProfilesMap?.[stuKey];
          const resolvedName = profileMatch?.name || ord.customer || displayStuId;
          const resolvedPhoto = profileMatch?.photo || '';

          const prev = byStudent.get(stuKey);
          if (!prev) {
            byStudent.set(stuKey, {
              studentKey: stuKey,
              studentId: displayStuId,
              studentName: resolvedName,
              studentPhoto: resolvedPhoto,
              monthlySold: 1, // 1 Count
              lastOrderTimeMs: orderTimeMs,
            });
          } else {
            byStudent.set(stuKey, {
              ...prev,
              studentName: prev.studentName || resolvedName,
              studentPhoto: prev.studentPhoto || resolvedPhoto,
              monthlySold: prev.monthlySold + 1, // +1 Count
              lastOrderTimeMs: Math.max(prev.lastOrderTimeMs, orderTimeMs),
            });
          }
        });

        // Sort descending by monthly delivered count
        const sorted = Array.from(byStudent.values()).sort((a, b) => {
          if (b.monthlySold !== a.monthlySold) {
            return b.monthlySold - a.monthlySold;
          }
          if (b.lastOrderTimeMs !== a.lastOrderTimeMs) {
            return b.lastOrderTimeMs - a.lastOrderTimeMs;
          }
          return a.studentName.localeCompare(b.studentName);
        });

        const anyoneReachedTarget = sorted.some((s) => s.monthlySold >= targetVal);

        const leaderboard: BhitorerGiftLeaderboardEntry[] = sorted.map((item, idx) => {
          const reachedTarget = item.monthlySold >= targetVal;
          let badgeType: BhitorerGiftLeaderboardEntry['badgeType'] = 'not_reached';
          let badgeLabel: BhitorerGiftLeaderboardEntry['badgeLabel'] = 'Target Not Reached';

          if (reachedTarget) {
            badgeType = 'gift_unlocked';
            badgeLabel = '🎁 Gift Unlocked';
          } else if (!anyoneReachedTarget && idx === 0 && item.monthlySold > 0) {
            badgeType = 'top_seller_winner';
            badgeLabel = '🏆 Top Seller - Gift Winner';
          } else {
            badgeType = 'not_reached';
            badgeLabel = 'Target Not Reached';
          }

          const progressPercent = Math.min(100, Math.round((item.monthlySold / targetVal) * 100));

          return {
            rank: idx + 1,
            studentKey: item.studentKey,
            studentId: item.studentId,
            studentName: item.studentName,
            studentPhoto: item.studentPhoto,
            monthlySold: item.monthlySold,
            target: targetVal,
            progressPercent,
            badgeType,
            badgeLabel,
            isFirstPlace: idx === 0 && item.monthlySold > 0,
            isWinner: badgeType === 'gift_unlocked' || badgeType === 'top_seller_winner',
            lastOrderTimeMs: item.lastOrderTimeMs,
          };
        });

        const myEntry = leaderboard.find((e) => e.studentKey === cleanCurrentId) || null;
        const completedCount = myEntry?.monthlySold || 0;
        const leftCount = Math.max(0, targetVal - completedCount);
        const myProgressPct = Math.min(100, Math.round((completedCount / targetVal) * 100));
        const myRank = myEntry?.rank || null;
        const isGiftUnlocked = completedCount >= targetVal;
        const isTopSellerWinner = !anyoneReachedTarget && myRank === 1 && completedCount > 0;
        const monthYearUpper = new Date()
          .toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          })
          .toUpperCase();

        return (
          <div className="max-w-3xl mx-auto px-4 py-5 w-full animate-in fade-in duration-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveScreen('shop');
                }}
                className="text-[#FFD580] hover:underline inline-flex items-center gap-1 font-bold text-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Home</span>
              </button>

              <h2 className="text-base sm:text-lg font-black text-[#FFD580] flex items-center gap-1.5">
                <Trophy className="w-5 h-5" />
                <span>My Target - This Month</span>
              </h2>
            </div>

            {/* 1. TARGET CARD WITH LINKED BIG GOLD GIFT REWARD BOX */}
            <div className="rounded-2xl bg-gradient-to-br from-[#211906] via-[#121212] to-[#0c1d13] border-2 border-[#FFD580]/75 p-4 sm:p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <span className="text-[11px] uppercase tracking-wider font-extrabold text-[#FFD580]">
                    {monthYearUpper} MONTHLY TARGET
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                    Target: {targetVal} Products
                  </h3>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-black/70 border border-[#FFD580]/40 text-right">
                  <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                    My Rank
                  </span>
                  <span className="text-base font-black font-mono text-[#FFD580]">
                    {myRank ? `#${myRank}` : 'Not Ranked'}
                  </span>
                </div>
              </div>

              {/* 3 Stat Tiles: [TARGET 50] [COMPLETED 6] [LEFT 44] */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-black/65 border border-[#FFD580]/30 rounded-xl p-3 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                    TARGET
                  </span>
                  <b className="text-lg sm:text-xl font-black font-mono text-[#FFD580] tabular-nums">
                    {targetVal}
                  </b>
                </div>
                <div className="bg-black/65 border border-emerald-500/40 rounded-xl p-3 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-emerald-300 font-bold">
                    COMPLETED
                  </span>
                  <b className="text-lg sm:text-xl font-black font-mono text-emerald-400 tabular-nums">
                    {completedCount}
                  </b>
                </div>
                <div className="bg-black/65 border border-gray-800 rounded-xl p-3 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                    LEFT
                  </span>
                  <b className="text-lg sm:text-xl font-black font-mono text-white tabular-nums">
                    {leftCount}
                  </b>
                </div>
              </div>

              {/* Progress Bar: X% */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-gray-200">
                    Progress Bar: <span className="text-[#FFD580] font-mono">{myProgressPct}%</span>
                  </span>
                  <span className="text-emerald-300 font-mono tabular-nums">
                    {completedCount} / {targetVal} Products
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-black/80 border border-gray-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isGiftUnlocked
                        ? 'bg-emerald-400'
                        : 'bg-gradient-to-r from-emerald-500 via-[#FFD580] to-amber-400'
                    }`}
                    style={{ width: `${myProgressPct}%` }}
                  />
                </div>
              </div>

              {/* 2. BIG GOLD GIFT BOX - FOR THIS TARGET */}
              <div className="rounded-2xl bg-gradient-to-br from-[#FFD580] via-[#f5c438] to-[#eab308] text-black p-4 sm:p-5 shadow-xl border-2 border-amber-200 text-center space-y-2">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-black/85">
                    🎁 TARGET REWARD - FOR THIS TARGET
                  </span>
                  {(isGiftUnlocked || isTopSellerWinner) && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-black text-[#FFD580]">
                      {isGiftUnlocked ? '🎁 Gift Unlocked' : '🏆 #1 Top Seller'}
                    </span>
                  )}
                </div>

                <div className="text-3xl sm:text-4xl font-black tracking-tight text-black font-mono tabular-nums">
                  {rewardPoints.toLocaleString()} Coin
                </div>

                <p className="text-xs sm:text-sm font-bold text-black/90">
                  এই {targetVal} Products টার্গেট পূরণ করলেই তুমি পাবে {rewardPoints.toLocaleString()} Coin
                </p>

                <div className="pt-2 mt-1 border-t border-black/20 text-xs sm:text-sm font-black text-black">
                  Target: {targetVal} Products = Reward: {rewardPoints.toLocaleString()} Coin
                </div>
              </div>

              {/* NOTE BELOW YELLOW BOX: DELIVERED ONLY COUNT */}
              <div className="rounded-xl bg-amber-400/10 border border-[#FFD580]/40 px-3.5 py-2.5 text-center shadow-xs">
                <p className="text-xs sm:text-[13px] font-extrabold text-[#FFD580] leading-snug">
                  Shudhu Delivered Order Count Hobe. Return / Reject / Cancel Count Hobe Na.
                </p>
              </div>

              {/* 3. RULE TEXT */}
              <div className="rounded-xl bg-black/75 border border-[#FFD580]/35 p-3.5 space-y-1.5 text-xs text-gray-200">
                <p className="font-semibold flex items-start gap-2">
                  <span className="text-emerald-400 font-black shrink-0">✓</span>
                  <span>
                    {targetVal} টা Complete করলে{' '}
                    <b className="text-[#FFD580]">{rewardPoints.toLocaleString()} Coin</b> তোমার
                    Wallet এ Add হবে
                  </span>
                </p>
                <p className="font-semibold flex items-start gap-2">
                  <span className="text-emerald-400 font-black shrink-0">✓</span>
                  <span>
                    তুমি যদি {targetVal} টা পূরণ করতে পারো,{' '}
                    <b className="text-[#FFD580]">{rewardPoints.toLocaleString()} Coin</b> Add হবে
                  </span>
                </p>
              </div>
            </div>

            {/* MY RANK IN LEADERBOARD */}
            <div className="flex items-center justify-between px-1 pt-1">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <span>🏆</span>
                <span>My Rank in Leaderboard</span>
              </h3>
              <span className="text-xs font-mono font-bold text-[#FFD580]">
                {myRank
                  ? `Your Rank: #${myRank} of ${Math.max(leaderboard.length, 1)}`
                  : `Your Rank: #${leaderboard.length + 1} of ${leaderboard.length + 1}`}
              </span>
            </div>

            {/* ONLY CURRENT USER'S CARD (PRIVACY PROTECTED - ALL OTHER STUDENTS HIDDEN) */}
            {(() => {
              const myCardEntry: BhitorerGiftLeaderboardEntry = myEntry || {
                rank: myRank || (leaderboard.length + 1),
                studentKey: cleanCurrentId,
                studentId: displayId || 'Student',
                studentName: displayName || displayId || 'You',
                studentPhoto: '',
                monthlySold: 0,
                target: targetVal,
                progressPercent: 0,
                badgeType: 'not_reached',
                badgeLabel: 'Target Not Reached',
                isFirstPlace: false,
                isWinner: false,
                lastOrderTimeMs: 0,
              };

              const resolvedName = displayName || myCardEntry.studentName || displayId || 'You';
              const initial = resolvedName.charAt(0).toUpperCase();
              const isFirst = myCardEntry.rank === 1 && myCardEntry.monthlySold > 0;
              const rankOrdinal =
                myCardEntry.rank === 1
                  ? '1st'
                  : myCardEntry.rank === 2
                  ? '2nd'
                  : myCardEntry.rank === 3
                  ? '3rd'
                  : `${myCardEntry.rank}th`;

              return (
                <div className="space-y-3">
                  <div
                    key={`target-lb-${myCardEntry.studentKey}`}
                    className={`rounded-2xl p-4 shadow-xl space-y-2.5 border-2 ${
                      isFirst
                        ? 'bg-gradient-to-br from-[#211906] via-[#151515] to-[#0f1c14] border-[#FFD580]'
                        : 'bg-[#1c1c1c] border-emerald-500/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 font-black ${
                            isFirst
                              ? 'bg-[#FFD580] text-black'
                              : 'bg-black/80 text-gray-200 border border-gray-700'
                          }`}
                        >
                          {isFirst && (
                            <span className="text-base leading-none">👑</span>
                          )}
                          <span className="text-[11px] leading-tight font-mono">
                            {rankOrdinal}
                          </span>
                        </div>

                        {myCardEntry.studentPhoto ? (
                          <img
                            src={myCardEntry.studentPhoto}
                            alt={resolvedName}
                            referrerPolicy="no-referrer"
                            className={`w-10 h-10 rounded-full object-cover shrink-0 border-2 ${
                              isFirst ? 'border-[#FFD580]' : 'border-gray-700'
                            }`}
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 border-2 ${
                              isFirst
                                ? 'bg-[#FFD580]/20 border-[#FFD580] text-[#FFD580]'
                                : 'bg-[#222] border-gray-700 text-white'
                            }`}
                          >
                            {initial}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isFirst && <span className="text-sm">👑</span>}
                            <b className="text-sm font-extrabold text-white truncate">
                              {resolvedName}
                            </b>
                            <span className="text-xs font-mono font-extrabold text-emerald-400">
                              • {myCardEntry.monthlySold} / {myCardEntry.target}
                            </span>
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                              You
                            </span>
                          </div>
                          <span className="block text-[11px] font-mono text-gray-400 font-bold">
                            ID: {myCardEntry.studentId}
                          </span>
                          <span className="block text-xs font-extrabold text-[#FFD580] mt-0.5">
                            🎁 Reward: {rewardPoints.toLocaleString()} Coin
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="block text-[10px] uppercase text-gray-400 font-bold">
                          Sold
                        </span>
                        <b className="text-xl font-black font-mono text-emerald-400 tabular-nums">
                          {myCardEntry.monthlySold} / {myCardEntry.target}
                        </b>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                          myCardEntry.badgeType === 'gift_unlocked'
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                            : myCardEntry.badgeType === 'top_seller_winner'
                            ? 'bg-[#FFD580]/20 border-[#FFD580] text-[#FFD580]'
                            : 'bg-gray-900 border-gray-700 text-gray-400'
                        }`}
                      >
                        {myCardEntry.badgeLabel}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">
                        {myCardEntry.progressPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        );
      })() : /* OFFER & GIFT SCREEN (Read-Only Offers + Monthly Gift Leaderboard, Default Tab = Gift) */
      activeScreen === 'offer_gift' ? (() => {
        const leaderboard = buildMonthlyGiftLeaderboard(
          allStoreOrders,
          giftConfig.monthlyTarget,
          studentProfilesMap
        );
        const totalMonthlySold = leaderboard.reduce((s, e) => s + e.monthlySold, 0);
        const giftTargetVal = Math.max(1, giftConfig.monthlyTarget);
        const giftRewardPoints = getGiftRewardPoints(giftConfig);
        const bannerPct = Math.min(
          100,
          Math.round((totalMonthlySold / giftTargetVal) * 100)
        );
        const activeOfferBadgeCount = offerBannerEnabled
          ? storeOffers.filter((o) => !isBhitorerOfferExpired(o)).length
          : 0;
        const cleanCurrentId = displayId.trim().toUpperCase();
        const giftMonthYearUpper = new Date()
          .toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          })
          .toUpperCase();
        const resolvedOfferGiftTab: 'offer' | 'gift' = !giftTargetEnabled ? 'offer' : offerGiftTab;

        return (
          <div className="max-w-3xl mx-auto px-4 py-5 w-full animate-in fade-in duration-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveScreen('shop');
                }}
                className="text-[#FFD580] hover:underline inline-flex items-center gap-1 font-bold text-sm cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Shop</span>
              </button>

              <h2 className="text-base sm:text-lg font-black text-[#FFD580] flex items-center gap-1.5">
                <Gift className="w-5 h-5" />
                <span>{giftTargetEnabled ? 'Offer & Gift' : 'Offers'}</span>
              </h2>
            </div>

            {/* 2 TABS ON TOP: Hide Gift Tab completely when giftTargetEnabled is OFF */}
            <div
              className={`grid ${
                giftTargetEnabled ? 'grid-cols-2' : 'grid-cols-1'
              } gap-2.5 bg-[#1c1c1c] border border-gray-800 p-1.5 rounded-2xl`}
            >
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setOfferGiftTab('offer');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  resolvedOfferGiftTab === 'offer'
                    ? 'bg-[#FFD580] text-black shadow-md'
                    : 'text-gray-300 hover:text-white hover:bg-black/50'
                }`}
              >
                <span>🎉</span>
                <span>Offer</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                    resolvedOfferGiftTab === 'offer'
                      ? 'bg-black/20 text-black'
                      : 'bg-gray-800 text-[#FFD580]'
                  }`}
                >
                  {activeOfferBadgeCount}
                </span>
              </button>

              {giftTargetEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setOfferGiftTab('gift');
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    resolvedOfferGiftTab === 'gift'
                      ? 'bg-[#FFD580] text-black shadow-md'
                      : 'text-gray-300 hover:text-white hover:bg-black/50'
                  }`}
                >
                  <span>🎁</span>
                  <span>Gift</span>
                </button>
              )}
            </div>

            {resolvedOfferGiftTab === 'offer' ? (
              /* STUDENT READ-ONLY OFFER LIST (No Create / Edit / Delete) */
              <div className="space-y-3">
                {!offerBannerEnabled ? (
                  <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-8 text-center space-y-2">
                    <PartyPopper className="w-8 h-8 text-[#FFD580] mx-auto" />
                    <p className="text-base font-extrabold text-white">কোনো Offer নেই</p>
                    <p className="text-xs text-gray-400">
                      বর্তমানে কোনো Offer চালু নেই। নতুন Offer এলে এখানে দেখতে পাবেন।
                    </p>
                  </div>
                ) : storeOffers.length === 0 ? (
                  <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-8 text-center space-y-2">
                    <PartyPopper className="w-8 h-8 text-[#FFD580] mx-auto" />
                    <p className="text-sm font-bold text-white">কোনো Offer নেই</p>
                    <p className="text-xs text-gray-400">
                      Check back soon for new student offers and mega bonuses.
                    </p>
                  </div>
                ) : (
                  storeOffers.map((offer, idx) => {
                    const expired = isBhitorerOfferExpired(offer);
                    return (
                      <div
                        key={`offer-${offer.id || idx}-${idx}`}
                        className="bg-[#1c1c1c] border border-gray-800 hover:border-[#FFD580]/50 rounded-2xl overflow-hidden shadow-xl"
                      >
                        {offer.image && (
                          <div className="w-full bg-black border-b border-gray-800">
                            <img
                              src={offer.image}
                              alt={offer.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-auto max-h-72 object-contain mx-auto block"
                            />
                          </div>
                        )}
                        <div className="p-4 space-y-2">
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <h3 className="text-base font-extrabold text-white">{offer.title}</h3>
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${
                                expired
                                  ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                                  : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                              }`}
                            >
                              {expired ? 'Expired' : 'Active'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-black/70 border border-gray-800 text-[#FFD580] font-mono font-bold">
                              <Calendar className="w-3 h-3" />
                              {offer.startDate} → {offer.endDate}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-[#FFD580]/15 border border-[#FFD580]/40 text-[#FFD580] font-bold">
                              For: {offer.offerFor}
                            </span>
                          </div>

                          {offer.description && (
                            <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-line">
                              {offer.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : giftTargetEnabled ? (
              /* TAB 2: GIFT PAGE (Monthly Target Banner + Sorted Student Leaderboard) */
              <div className="space-y-4">
                <div className="rounded-2xl bg-gradient-to-br from-[#211906] via-[#121212] to-[#0c1d13] border-2 border-[#FFD580]/70 p-4 sm:p-5 shadow-2xl space-y-3.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#FFD580]">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{giftMonthYearUpper} MONTHLY TARGET</span>
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    Target: {giftTargetVal} Products
                  </h3>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-emerald-300">
                        Total Sale / Target: {totalMonthlySold} / {giftTargetVal}
                      </span>
                      <span className="text-[#FFD580] font-mono tabular-nums">{bannerPct}%</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-black/80 border border-gray-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-[#FFD580] to-amber-400 transition-all duration-500"
                        style={{ width: `${bannerPct}%` }}
                      />
                    </div>
                  </div>

                  {/* BIG GOLD GIFT BOX - FOR THIS TARGET */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#FFD580] via-[#f5c438] to-[#eab308] text-black p-4 shadow-xl border border-amber-200 text-center space-y-1.5">
                    <span className="block text-[11px] font-black uppercase tracking-wider text-black/85">
                      🎁 TARGET REWARD - FOR THIS TARGET
                    </span>
                    <div className="text-2xl sm:text-3xl font-black tracking-tight text-black font-mono tabular-nums">
                      {giftRewardPoints.toLocaleString()} Coin
                    </div>
                    <p className="text-xs font-bold text-black/90">
                      এই {giftTargetVal} Products টার্গেট পূরণ করলেই তুমি পাবে {giftRewardPoints.toLocaleString()} Coin
                    </p>
                    <div className="pt-1.5 mt-1 border-t border-black/20 text-xs font-black text-black">
                      Target: {giftTargetVal} Products = Reward: {giftRewardPoints.toLocaleString()} Coin
                    </div>
                  </div>

                  {/* RULE TEXT */}
                  <div className="rounded-xl bg-black/75 border border-[#FFD580]/35 p-3 space-y-1 text-xs text-gray-200">
                    <p className="font-semibold flex items-start gap-2">
                      <span className="text-emerald-400 font-black shrink-0">✓</span>
                      <span>
                        {giftTargetVal} টা Complete করলে{' '}
                        <b className="text-[#FFD580]">{giftRewardPoints.toLocaleString()} Coin</b>{' '}
                        তোমার Wallet এ Add হবে
                      </span>
                    </p>
                    <p className="font-semibold flex items-start gap-2">
                      <span className="text-[#FFD580] shrink-0">🏆</span>
                      <span>
                        যদি কেউ {giftTargetVal} টা পূরণ করতে না পারে, তাহলে যে 1st হবে, শুধু সে একা এই{' '}
                        <b className="text-[#FFD580]">{giftRewardPoints.toLocaleString()} Coin</b> পাবে
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                    <span>🏆</span>
                    <span>This Month Leaderboard</span>
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#FFD580]">
                    {leaderboard.length} Sellers
                  </span>
                </div>

                {leaderboard.length === 0 ? (
                  <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-8 text-center space-y-2">
                    <Gift className="w-8 h-8 text-[#FFD580] mx-auto" />
                    <p className="text-sm font-bold text-white">No Sales This Month Yet</p>
                    <p className="text-xs text-gray-400">
                      Place an order this month to enter the Gift Leaderboard!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {leaderboard.map((entry, idx) => {
                      const initial = (entry.studentName || entry.studentId || 'S')
                        .charAt(0)
                        .toUpperCase();
                      const isMe = entry.studentKey === cleanCurrentId;
                      const rankOrdinal =
                        entry.rank === 1
                          ? '1st'
                          : entry.rank === 2
                          ? '2nd'
                          : entry.rank === 3
                          ? '3rd'
                          : `${entry.rank}th`;

                      return (
                        <div
                          key={`gift-lb-${entry.studentKey || idx}-${entry.rank}-${idx}`}
                          className={`rounded-2xl p-4 shadow-xl space-y-3 border-2 ${
                            entry.isFirstPlace
                              ? 'bg-gradient-to-br from-[#211906] via-[#151515] to-[#0f1c14] border-[#FFD580] shadow-[0_0_24px_rgba(255,213,128,0.18)]'
                              : isMe
                              ? 'bg-[#1c1c1c] border-emerald-500/60'
                              : 'bg-[#1c1c1c] border-gray-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 font-black ${
                                  entry.isFirstPlace
                                    ? 'bg-[#FFD580] text-black shadow-md'
                                    : 'bg-black/80 text-gray-200 border border-gray-700'
                                }`}
                              >
                                {entry.isFirstPlace && (
                                  <span className="text-base leading-none">👑</span>
                                )}
                                <span className="text-[11px] leading-tight font-mono">
                                  {rankOrdinal}
                                </span>
                              </div>

                              {entry.studentPhoto ? (
                                <img
                                  src={entry.studentPhoto}
                                  alt={entry.studentName}
                                  referrerPolicy="no-referrer"
                                  className={`w-11 h-11 rounded-full object-cover shrink-0 border-2 ${
                                    entry.isFirstPlace ? 'border-[#FFD580]' : 'border-gray-700'
                                  }`}
                                />
                              ) : (
                                <div
                                  className={`w-11 h-11 rounded-full flex items-center justify-center font-black text-base shrink-0 border-2 ${
                                    entry.isFirstPlace
                                      ? 'bg-[#FFD580]/20 border-[#FFD580] text-[#FFD580]'
                                      : 'bg-[#222] border-gray-700 text-white'
                                  }`}
                                >
                                  {initial}
                                </div>
                              )}

                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {entry.isFirstPlace && <span className="text-sm">👑</span>}
                                  <b className="text-sm sm:text-base font-extrabold text-white truncate">
                                    {entry.studentName}
                                  </b>
                                  <span className="text-xs font-mono font-extrabold text-emerald-400">
                                    • {entry.monthlySold} / {entry.target}
                                  </span>
                                  {isMe && (
                                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                                      You
                                    </span>
                                  )}
                                </div>
                                <span className="block text-[11px] font-mono text-gray-400 font-bold">
                                  ID: {entry.studentId}
                                </span>
                                <span className="block text-xs font-extrabold text-[#FFD580] mt-0.5">
                                  🎁 Reward: {giftRewardPoints.toLocaleString()} Coin
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                                This Month Sell
                              </span>
                              <b className="text-2xl font-black font-mono text-emerald-400 tabular-nums">
                                {entry.monthlySold}
                              </b>
                            </div>
                          </div>

                          <div className="space-y-1.5 bg-black/60 border border-gray-800 rounded-xl p-3">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="text-gray-300 font-bold">
                                Total Count:{' '}
                                <b className="text-white font-mono">{entry.monthlySold}</b> Products
                              </span>
                              <span className="font-mono font-extrabold text-[#FFD580] tabular-nums">
                                {entry.monthlySold} / {entry.target}
                              </span>
                            </div>

                            <div className="w-full h-2.5 rounded-full bg-gray-900 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  entry.badgeType === 'gift_unlocked'
                                    ? 'bg-emerald-400'
                                    : entry.badgeType === 'top_seller_winner'
                                    ? 'bg-[#FFD580]'
                                    : 'bg-emerald-500/70'
                                }`}
                                style={{ width: `${entry.progressPercent}%` }}
                              />
                            </div>

                            <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold border ${
                                  entry.badgeType === 'gift_unlocked'
                                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                                    : entry.badgeType === 'top_seller_winner'
                                    ? 'bg-[#FFD580]/20 border-[#FFD580] text-[#FFD580]'
                                    : 'bg-gray-900 border-gray-700 text-gray-400'
                                }`}
                              >
                                {entry.badgeLabel}
                              </span>

                              <span className="text-[11px] font-mono text-gray-400">
                                {entry.progressPercent}% Completed
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        );
      })() : /* ORDER HISTORY / ORDER DETAILS SCREEN (From Bottom Nav -> Order) & PROFILE SCREEN */
      activeScreen === 'orders' || activeScreen === 'profile' ? (() => {
        const resolveProductForOrderItem = (it: NonNullable<OrderRecord['items']>[number]): ProductItem => {
          const byId = it.productId
            ? allCatalogProducts.find((p) => p.id === it.productId)
            : undefined;
          if (byId) return byId;
          const byName = allCatalogProducts.find(
            (p) => p.name.trim().toLowerCase() === (it.name || '').trim().toLowerCase()
          );
          if (byName) return byName;
          return {
            id: it.productId || `order-item-${it.name.toLowerCase().replace(/\s+/g, '-')}`,
            name: it.name,
            category: 'tshirts',
            originalPrice: it.price,
            discountPrice: it.price,
            discountPercent: 0,
            image:
              it.image ||
              'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&auto=format&fit=crop&q=80',
            images: it.image ? [it.image] : [],
            description: `${it.name} ordered from Global Fashion House.`,
            sizes: [it.size || 'Free Size'],
            commissionPercent: it.commissionPercent ?? 10,
          };
        };

        const computeOrderSummary = (ord: OrderRecord) => {
          const items = Array.isArray(ord.items) ? ord.items : [];
          const firstItem = items[0];
          const matchedProd = firstItem
            ? resolveProductForOrderItem(firstItem)
            : undefined;

          const itemsPriceTotal =
            items.length > 0
              ? items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1), 0)
              : typeof ord.subtotal === 'number' && ord.subtotal > 0
              ? ord.subtotal
              : Number(String(ord.amount || '0').replace(/[^0-9.]/g, '')) || 0;

          let totalCommTaka = 0;
          if (items.length > 0) {
            totalCommTaka = items.reduce((sum, it) => {
              const prod = resolveProductForOrderItem(it);
              const pct = it.commissionPercent ?? prod.commissionPercent ?? 10;
              const taka =
                typeof it.commissionTaka === 'number'
                  ? it.commissionTaka
                  : Math.round(((Number(it.price || 0) * pct) / 100) * Number(it.quantity || 1));
              return sum + taka;
            }, 0);
          } else {
            totalCommTaka = Math.round((itemsPriceTotal * 12) / 100);
          }

          const commPct =
            firstItem?.commissionPercent ??
            matchedProd?.commissionPercent ??
            (itemsPriceTotal > 0 ? Math.round((totalCommTaka / itemsPriceTotal) * 100) : 12);
          const coinEarned = totalCommTaka * 10;

          return {
            items,
            firstItem,
            matchedProd,
            itemsPriceTotal,
            commPct,
            totalCommTaka,
            coinEarned,
          };
        };

        // Keep selectedOrderDetail live-synced with real-time order updates
        const activeOrderDetail = selectedOrderDetail
          ? userOrders.find(
              (o) => (o.orderId || o.id) === (selectedOrderDetail.orderId || selectedOrderDetail.id)
            ) || selectedOrderDetail
          : null;

        if (activeOrderDetail) {
          const summary = computeOrderSummary(activeOrderDetail);
          const statusLower = String(activeOrderDetail.status || '').toLowerCase();
          const isReturned =
            statusLower.includes('returned') ||
            activeOrderDetail.returnStatus === 'Approved' ||
            activeOrderDetail.commissionCancelled === true;
          const isPendingReturn =
            !isReturned &&
            (activeOrderDetail.returnStatus === 'Pending Return' ||
              statusLower.includes('return requested'));
          const isDelivered = !isReturned && !isPendingReturn && statusLower.includes('delivered');
          const isOutForDelivery =
            !isReturned && !isPendingReturn && !isDelivered && statusLower.includes('out for delivery');
          const isConfirmed =
            !isReturned &&
            !isPendingReturn &&
            !isDelivered &&
            !isOutForDelivery &&
            statusLower.includes('confirmed');
          const isShipping =
            !isReturned &&
            !isPendingReturn &&
            !isDelivered &&
            !isOutForDelivery &&
            statusLower.includes('shipping');
          const isPending =
            !isReturned &&
            !isPendingReturn &&
            !isConfirmed &&
            !isOutForDelivery &&
            !isShipping &&
            !isDelivered;
          const isRejectedReturn =
            !isReturned && activeOrderDetail.returnStatus === 'Rejected';
          const displayStatus = isReturned
            ? 'Return'
            : isPendingReturn
            ? 'Return Requested'
            : isPending
            ? 'Pending'
            : isDelivered
            ? 'Delivered'
            : isOutForDelivery
            ? 'Out For Delivery'
            : isConfirmed
            ? 'Confirmed'
            : activeOrderDetail.status;

          const rawAddr = (activeOrderDetail.address || '').trim();
          const addrParts = rawAddr.split(',').map((s) => s.trim()).filter(Boolean);
          const extractedCity = addrParts.length > 1 ? addrParts[addrParts.length - 1] : '';
          const cityAreaDisplay =
            activeOrderDetail.deliveryArea && extractedCity && !activeOrderDetail.deliveryArea.toLowerCase().includes(extractedCity.toLowerCase())
              ? `${extractedCity} / ${activeOrderDetail.deliveryArea}`
              : activeOrderDetail.deliveryArea || extractedCity || 'N/A';

          const openItemProduct = (it: NonNullable<OrderRecord['items']>[number]) => {
            const product = resolveProductForOrderItem(it);
            setSelectedOrderDetail(null);
            setIsReturnFormOpen(false);
            setActiveScreen('shop');
            openProductDetail(product);
          };

          const handleSubmitStudentReturn = async () => {
            if (!returnReasonInput.trim()) {
              showToast('Please enter a return reason.');
              return;
            }
            setIsSubmittingReturn(true);
            try {
              const ordPayload: BhitorerOrder = {
                id: activeOrderDetail.id,
                orderId: activeOrderDetail.orderId || activeOrderDetail.id,
                customer: activeOrderDetail.customer || displayName,
                studentId: activeOrderDetail.studentId || displayId,
                phone: activeOrderDetail.phone || shippingPhone || studentPhone || '',
                address: activeOrderDetail.address || '',
                amount: String(activeOrderDetail.amount || '৳0'),
                subtotal: activeOrderDetail.subtotal,
                deliveryCharge: activeOrderDetail.deliveryCharge,
                deliveryArea: activeOrderDetail.deliveryArea,
                paymentMethod: activeOrderDetail.paymentMethod,
                status: activeOrderDetail.status || 'Delivered',
                items: activeOrderDetail.items || [],
                date: activeOrderDetail.date || 'Today',
                deliveredAt: activeOrderDetail.deliveredAt,
              };
              await requestBhitorerOrderReturn(ordPayload, returnReasonInput);
              setIsReturnFormOpen(false);
              playSound('win');
              showToast('Return request submitted to store!');
            } finally {
              setIsSubmittingReturn(false);
            }
          };

          return (
            <div className="max-w-2xl mx-auto px-4 py-5 w-full animate-in fade-in duration-200 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsReturnFormOpen(false);
                    setSelectedOrderDetail(null);
                  }}
                  className="text-[#FFD580] hover:underline inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to My Order History</span>
                </button>
              </div>

              <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
                {/* Order Header: Order ID, Status, Date */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-800">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-gray-400 font-bold">
                      Order ID
                    </p>
                    <h2 className="text-lg font-extrabold text-[#FFD580] font-mono">
                      {activeOrderDetail.orderId || activeOrderDetail.id}
                    </h2>
                  </div>

                  <div className="text-right space-y-1">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${
                        isReturned
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : isPendingReturn
                          ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                          : isOutForDelivery
                          ? 'bg-[#FFD580]/20 text-[#FFD580] border-[#FFD580]/50'
                          : isConfirmed || isDelivered
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {displayStatus}
                    </span>
                    <p className="text-xs text-gray-400 font-mono">
                      Date: <span className="text-white">{activeOrderDetail.date}</span>
                    </p>
                  </div>
                </div>

                {/* Ordered Product(s) - Full Uncropped Image + Clickable to Product Details */}
                <div className="space-y-4">
                  {(summary.items.length > 0
                    ? summary.items
                    : [
                        {
                          productId: summary.matchedProd?.id,
                          image: summary.matchedProd?.image,
                          name: 'Global Fashion Product',
                          size: 'Standard',
                          price: summary.itemsPriceTotal,
                          quantity: 1,
                          commissionPercent: summary.commPct,
                          commissionTaka: summary.totalCommTaka,
                        },
                      ]
                  ).map((item, idx) => {
                    const resolvedProd = resolveProductForOrderItem(item);
                    const fullImage = item.image || resolvedProd.image;
                    const itemTotal = Number(item.price || 0) * Number(item.quantity || 1);
                    return (
                      <div
                        key={`od-item-${idx}`}
                        className="bg-[#141414] border border-gray-800 rounded-xl p-3 space-y-3"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => openItemProduct(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openItemProduct(item);
                            }
                          }}
                          className="w-full rounded-xl overflow-hidden bg-black border border-gray-800 cursor-pointer hover:border-[#FFD580]/70 transition"
                        >
                          <img
                            src={fullImage}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-auto max-h-[380px] object-contain mx-auto block"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => openItemProduct(item)}
                              className="text-left text-base font-extrabold text-white hover:text-[#FFD580] transition cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <span>{item.name}</span>
                              <ChevronRight className="w-4 h-4 text-[#FFD580]" />
                            </button>

                            {(isDelivered || isReturned) && (
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                                  isReturned
                                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                }`}
                              >
                                {isReturned ? 'Return' : 'Delivered'}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-gray-300">
                            <span>
                              Size: <strong className="text-[#FFD580] font-mono">{item.size || 'Standard'}</strong>
                            </span>
                            <span>
                              Quantity x <strong className="text-white font-mono">{item.quantity || 1}</strong>
                            </span>
                          </div>

                          <p className="text-sm font-extrabold text-[#FFD580] font-mono tabular-nums pt-0.5">
                            Product Price: {itemTotal.toLocaleString()} Taka
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Delivery Details Section */}
                <div className="bg-[#141414] border border-gray-800 rounded-xl p-3.5 space-y-2.5">
                  <h3 className="text-sm font-extrabold text-[#FFD580] flex items-center gap-1.5">
                    <Truck className="w-4 h-4" />
                    <span>Delivery Details</span>
                  </h3>
                  <div className="grid grid-cols-1 gap-2 text-xs">
                    <div className="flex justify-between gap-2 border-b border-gray-800/80 pb-1.5">
                      <span className="text-gray-400 flex items-center gap-1.5 shrink-0">
                        <User className="w-3.5 h-3.5 text-[#FFD580]" />
                        Customer Name
                      </span>
                      <span className="text-white font-bold text-right">
                        {activeOrderDetail.customer || displayName}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2 border-b border-gray-800/80 pb-1.5">
                      <span className="text-gray-400 flex items-center gap-1.5 shrink-0">
                        <Phone className="w-3.5 h-3.5 text-[#FFD580]" />
                        Phone Number
                      </span>
                      <span className="text-white font-mono font-bold text-right">
                        {activeOrderDetail.phone || shippingPhone || studentPhone || 'N/A'}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2 border-b border-gray-800/80 pb-1.5">
                      <span className="text-gray-400 flex items-center gap-1.5 shrink-0">
                        <MapPin className="w-3.5 h-3.5 text-[#FFD580]" />
                        Full Address
                      </span>
                      <span className="text-white font-semibold text-right break-words max-w-[65%]">
                        {activeOrderDetail.address || 'N/A'}
                      </span>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-gray-400 flex items-center gap-1.5 shrink-0">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        City / Area
                      </span>
                      <span className="text-emerald-400 font-bold text-right">
                        {cityAreaDisplay}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Earning Details Section */}
                <div
                  className={`bg-[#141414] rounded-xl p-3.5 space-y-2.5 border ${
                    isReturned ? 'border-rose-500/40' : 'border-emerald-500/30'
                  }`}
                >
                  <h3
                    className={`text-sm font-extrabold flex items-center gap-1.5 ${
                      isReturned ? 'text-rose-300' : 'text-emerald-400'
                    }`}
                  >
                    <BadgePercent className="w-4 h-4" />
                    <span>Earning Details</span>
                  </h3>

                  {isReturned ? (
                    <>
                      <div className="grid grid-cols-1 gap-2 text-xs">
                        <div className="flex justify-between items-center border-b border-gray-800/80 pb-1.5">
                          <span className="text-gray-400">Commission %</span>
                          <span className="font-mono font-bold text-rose-300">
                            0% ({summary.commPct}% Cancelled)
                          </span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-800/80 pb-1.5">
                          <span className="text-gray-400">Commission Taka</span>
                          <span className="font-mono font-bold text-rose-300">
                            0 Taka (-{summary.totalCommTaka} Taka)
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Coin Earned</span>
                          <span className="font-mono font-bold text-rose-300">
                            0 Coin (-{summary.coinEarned} Coin)
                          </span>
                        </div>
                      </div>

                      <div className="mt-1 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-extrabold text-center font-mono">
                        {activeOrderDetail.commissionDeducted
                          ? `Return • Minus -${activeOrderDetail.commissionSentTaka ?? summary.totalCommTaka} Taka & -${activeOrderDetail.commissionSentCoins ?? summary.coinEarned} Coin from Main Balance`
                          : 'Return • No Point / Commission Added (0 Taka, 0 Coin)'}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-2 text-xs">
                        <div className="flex justify-between items-center border-b border-gray-800/80 pb-1.5">
                          <span className="text-gray-400">Commission %</span>
                          <span className="font-mono font-bold text-emerald-400">
                            {summary.commPct}%
                          </span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-800/80 pb-1.5">
                          <span className="text-gray-400">Commission Taka</span>
                          <span className="font-mono font-bold text-emerald-400">
                            {activeOrderDetail.commissionSentTaka ?? summary.totalCommTaka} Taka
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-400">Coin</span>
                          <span className="font-mono font-bold text-[#FFD580]">
                            {activeOrderDetail.commissionSentCoins ?? summary.coinEarned} Coin
                          </span>
                        </div>
                      </div>

                      {activeOrderDetail.commissionSent ? (
                        <div className="mt-1 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 text-xs font-extrabold text-center font-mono space-y-0.5">
                          <div>
                            Commission Successful • +{activeOrderDetail.commissionSentTaka ?? summary.totalCommTaka} Taka &amp; 🪙 +{activeOrderDetail.commissionSentCoins ?? summary.coinEarned} Coin Added to Main Balance
                          </div>
                          {activeOrderDetail.commissionSentDateLabel && (
                            <div className="text-[11px] text-[#FFD580] font-semibold">
                              Sent on {activeOrderDetail.commissionSentDateLabel} to {activeOrderDetail.commissionSentToStudentId || activeOrderDetail.studentId || displayId}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-1 px-3 py-2 rounded-xl bg-black/60 border border-gray-700 text-gray-300 text-xs font-bold text-center font-mono">
                          Pending Admin SEND • Not added to Main Balance yet
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Return Request Status / Action for Delivered Orders */}
                {(isPendingReturn || isRejectedReturn || isReturned) && (
                  <div className="bg-[#141414] border border-gray-800 rounded-xl p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#FFD580] flex items-center gap-1.5">
                        <RotateCcw className="w-4 h-4" />
                        <span>Return Status</span>
                      </span>
                      <span
                        className={`font-extrabold px-2.5 py-0.5 rounded-full border text-[11px] ${
                          isReturned
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : isPendingReturn
                            ? 'bg-amber-500/15 text-[#FFD580] border-amber-500/40'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                        }`}
                      >
                        {isReturned
                          ? 'Approved • Returned'
                          : isPendingReturn
                          ? 'Pending Return'
                          : 'Rejected • Delivered'}
                      </span>
                    </div>
                    {activeOrderDetail.returnReason && (
                      <p className="text-gray-300">
                        Reason: <strong className="text-white">{activeOrderDetail.returnReason}</strong>
                      </p>
                    )}
                  </div>
                )}

                {isDelivered && !isPendingReturn && !isRejectedReturn && (
                  <div className="bg-[#141414] border border-[#FFD580]/30 rounded-xl p-3.5 space-y-2.5">
                    {!isReturnFormOpen ? (
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setIsReturnFormOpen(true);
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-[#1c1c1c] hover:bg-[#252525] border border-[#FFD580]/50 text-[#FFD580] text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Request Return</span>
                      </button>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-[#FFD580]">
                            Select Return Reason
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsReturnFormOpen(false)}
                            className="text-xs text-gray-400 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            'Wrong Size',
                            'Damaged Product',
                            'Wrong Item Received',
                            'Quality Not Matched',
                          ].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setReturnReasonInput(preset)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                                returnReasonInput === preset
                                  ? 'bg-[#FFD580] text-black'
                                  : 'bg-[#1c1c1c] text-gray-300 border border-gray-800'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={returnReasonInput}
                          onChange={(e) => setReturnReasonInput(e.target.value)}
                          placeholder="Enter return reason..."
                          className="w-full px-3 py-2 rounded-xl bg-black border border-gray-700 text-white text-xs focus:outline-none focus:border-[#FFD580]"
                        />
                        <button
                          type="button"
                          disabled={isSubmittingReturn}
                          onClick={() => void handleSubmitStudentReturn()}
                          className="w-full py-2.5 px-4 rounded-xl bg-[#FFD580] hover:bg-amber-300 disabled:opacity-60 text-black text-xs font-extrabold cursor-pointer transition"
                        >
                          {isSubmittingReturn ? 'Submitting...' : 'Submit Return Request'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        }

        // Total Sent - Total Returned wallet tally for this student
        let totalSentTakaForStu = 0;
        let totalReturnedTakaForStu = 0;
        let totalSentCoinsForStu = 0;
        let totalReturnedCoinsForStu = 0;
        userOrders.forEach((o) => {
          if (o.commissionSent === true) {
            const s = computeOrderSummary(o);
            const tAmt = Number(o.commissionSentTaka ?? s.totalCommTaka) || 0;
            const cAmt = Number(o.commissionSentCoins ?? s.coinEarned) || 0;
            totalSentTakaForStu += tAmt;
            totalSentCoinsForStu += cAmt;
            const st = String(o.status || '').toLowerCase();
            const isRet =
              st.includes('returned') ||
              o.returnStatus === 'Approved' ||
              o.commissionCancelled === true ||
              o.commissionDeducted === true;
            if (isRet) {
              totalReturnedTakaForStu += tAmt;
              totalReturnedCoinsForStu += cAmt;
            }
          }
        });
        const netCommissionTakaForStu = Math.max(0, totalSentTakaForStu - totalReturnedTakaForStu);
        const netCommissionCoinsForStu = Math.max(0, totalSentCoinsForStu - totalReturnedCoinsForStu);

        return (
          <div className="max-w-3xl mx-auto px-4 py-5 w-full animate-in fade-in duration-200">
            {activeScreen === 'profile' ? (
              <>
                {/* User Profile Card */}
                <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-5 mb-4 shadow-2xl flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#FFD580] text-black rounded-full flex items-center justify-center font-black text-2xl shadow-lg shrink-0">
                    {userAvatarInitial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-bold text-white truncate">{displayName}</h2>
                    <p className="text-xs text-[#FFD580] font-mono">Student ID: {displayId}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{shippingPhone || studentPhone || '+880 1711223344'}</p>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold shrink-0 hidden sm:block">
                    ✓ Verified Member
                  </div>
                </div>

                {/* Commission Count Summary Card (Total Sent - Total Returned) */}
                <div className="bg-gradient-to-r from-[#112419] via-[#151515] to-[#231d0c] border border-emerald-500/35 rounded-2xl p-4 mb-5 shadow-xl">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-400">
                        My Commission Count (Wallet Credited)
                      </p>
                      <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                        <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tabular-nums">
                          {netCommissionTakaForStu.toLocaleString()} Taka
                        </span>
                        <span className="text-sm font-black text-[#FFD580] font-mono tabular-nums">
                          • 🪙 {netCommissionCoinsForStu.toLocaleString()} Coin
                        </span>
                      </div>
                    </div>
                    {totalReturnedTakaForStu > 0 && (
                      <div className="text-right text-[11px] font-mono">
                        <div className="text-emerald-300">
                          Sent: +{totalSentTakaForStu.toLocaleString()} Taka
                        </div>
                        <div className="text-rose-300">
                          Returned: -{totalReturnedTakaForStu.toLocaleString()} Taka
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick Profile Shortcuts */}
                <div className={`grid ${giftTargetEnabled ? 'grid-cols-2' : 'grid-cols-1'} gap-3 mb-2`}>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedOrderDetail(null);
                      setActiveScreen('orders');
                    }}
                    className="bg-[#1c1c1c] hover:border-[#FFD580]/60 border border-gray-800 rounded-2xl p-4 text-left space-y-1 cursor-pointer transition"
                  >
                    <Package className="w-5 h-5 text-[#FFD580]" />
                    <p className="text-sm font-extrabold text-white">My Orders</p>
                    <p className="text-xs text-gray-400 font-mono">{userOrders.length} total orders</p>
                  </button>

                  {giftTargetEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setActiveScreen('target');
                      }}
                      className="bg-[#1c1c1c] hover:border-[#FFD580]/60 border border-gray-800 rounded-2xl p-4 text-left space-y-1 cursor-pointer transition"
                    >
                      <Trophy className="w-5 h-5 text-[#FFD580]" />
                      <p className="text-sm font-extrabold text-white">My Target</p>
                      <p className="text-xs text-gray-400 font-mono">
                        Goal: {giftConfig.monthlyTarget} products
                      </p>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Commission Count Summary Banner inside My Orders */}
                <div className="bg-gradient-to-r from-[#112419] via-[#151515] to-[#231d0c] border border-emerald-500/35 rounded-2xl p-4 mb-4 shadow-xl">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-400">
                        My Commission Count (Wallet Credited)
                      </p>
                      <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                        <span className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tabular-nums">
                          {netCommissionTakaForStu.toLocaleString()} Taka
                        </span>
                        <span className="text-sm font-black text-[#FFD580] font-mono tabular-nums">
                          • 🪙 {netCommissionCoinsForStu.toLocaleString()} Coin
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Order History Header */}
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#FFD580]" />
                    <span>My Order History</span>
                  </h3>
                  <span className="text-xs text-gray-400 font-mono">({userOrders.length} orders)</span>
                </div>

            {/* Order Cards List (Shown on Order History Page) */}
            {activeScreen === 'orders' && (
            <div className="space-y-3">
              {userOrders.length === 0 ? (
                <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-8 text-center text-gray-400">
                  <p className="text-3xl mb-2">🛍️</p>
                  <p className="font-bold text-white">No orders placed yet</p>
                  <p className="text-xs text-gray-500 mt-1">Your Global Fashion House orders will appear here.</p>
                  <button
                    onClick={() => setActiveScreen('shop')}
                    className="mt-4 px-4 py-2 bg-[#FFD580] text-black font-bold text-xs rounded-xl hover:bg-amber-300 transition cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                userOrders.map((ord, idx) => {
                  const statusLower = String(ord.status || '').toLowerCase();
                  const isReturned =
                    statusLower.includes('returned') ||
                    ord.returnStatus === 'Approved' ||
                    ord.commissionCancelled === true;
                  const isPendingReturn =
                    !isReturned &&
                    (ord.returnStatus === 'Pending Return' ||
                      statusLower.includes('return requested'));
                  const isDelivered = !isReturned && !isPendingReturn && statusLower.includes('delivered');
                  const isOutForDelivery =
                    !isReturned &&
                    !isPendingReturn &&
                    !isDelivered &&
                    statusLower.includes('out for delivery');
                  const isConfirmed =
                    !isReturned &&
                    !isPendingReturn &&
                    !isDelivered &&
                    !isOutForDelivery &&
                    statusLower.includes('confirmed');
                  const isShipping =
                    !isReturned &&
                    !isPendingReturn &&
                    !isDelivered &&
                    !isOutForDelivery &&
                    statusLower.includes('shipping');
                  const isPending =
                    !isReturned &&
                    !isPendingReturn &&
                    !isConfirmed &&
                    !isOutForDelivery &&
                    !isShipping &&
                    !isDelivered;
                  const summary = computeOrderSummary(ord);
                  const sentTaka = ord.commissionSentTaka ?? summary.totalCommTaka;
                  const sentCoins = ord.commissionSentCoins ?? summary.coinEarned;

                  return (
                    <div
                      key={`user-ord-${ord.orderId || ord.id || idx}-${idx}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        playSound('click');
                        setIsReturnFormOpen(false);
                        setSelectedOrderDetail(ord);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          playSound('click');
                          setIsReturnFormOpen(false);
                          setSelectedOrderDetail(ord);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      }}
                      className="bg-[#1c1c1c] border border-gray-800 hover:border-[#FFD580]/60 rounded-xl p-3.5 flex gap-3 items-start transition cursor-pointer"
                    >
                      <img
                        src={
                          ord.items?.[0]?.image ||
                          summary.matchedProd?.image ||
                          'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=150&auto=format&fit=crop&q=80'
                        }
                        alt={ord.items?.[0]?.name || 'Product'}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 object-contain bg-black rounded-lg shrink-0 border border-gray-800 mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center gap-2">
                          <h4 className="font-bold text-xs sm:text-sm text-white truncate">
                            Order {ord.orderId || ord.id}
                          </h4>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap border ${
                              isReturned
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : isPendingReturn
                                ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                                : isOutForDelivery
                                ? 'bg-[#FFD580]/20 text-[#FFD580] border-[#FFD580]/50'
                                : isConfirmed || isDelivered
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                : isShipping
                                ? 'bg-amber-500/20 text-[#FFD580] border-amber-500/40'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            }`}
                          >
                            {isReturned
                              ? 'Return'
                              : isPendingReturn
                              ? 'Return Requested'
                              : isPending
                              ? 'Pending'
                              : isDelivered
                              ? 'Delivered'
                              : isOutForDelivery
                              ? 'Out For Delivery'
                              : isConfirmed
                              ? 'Confirmed'
                              : ord.status}
                          </span>
                        </div>

                        {ord.items && ord.items.length > 0 && (
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-gray-300 truncate">
                              {ord.items.map((it) => `${it.name} (${it.size}) × ${it.quantity}`).join(', ')}
                            </p>
                            {(isDelivered || isReturned) && (
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md shrink-0 border ${
                                  isReturned
                                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                }`}
                              >
                                {isReturned ? 'Return' : 'Delivered'}
                              </span>
                            )}
                          </div>
                        )}

                        <p
                          className={`text-[11px] font-semibold mt-1 ${
                            isReturned
                              ? 'text-rose-300'
                              : isPendingReturn
                              ? 'text-orange-300'
                              : isOutForDelivery
                              ? 'text-[#FFD580]'
                              : isConfirmed || isDelivered
                              ? 'text-emerald-400'
                              : 'text-amber-300'
                          }`}
                        >
                          {isReturned
                            ? ord.commissionDeducted
                              ? 'Return • Sent Commission & Coin deducted from Main Balance'
                              : 'Return • No Point Added'
                            : isPendingReturn
                            ? 'Return request submitted — in Return Order review'
                            : isPending
                            ? 'Waiting for store to confirm'
                            : isDelivered
                            ? 'Delivered'
                            : isOutForDelivery
                            ? 'Order is out for delivery'
                            : isConfirmed
                            ? 'Your order is confirmed, Preparing for delivery'
                            : ord.status}
                        </p>

                        {/* Price + Commission Together */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-xs text-[#FFD580] font-mono font-extrabold">
                            Price: {summary.itemsPriceTotal.toLocaleString()} Taka
                          </span>
                          {isReturned ? (
                            <span className="text-[11px] font-mono font-bold text-rose-300 bg-rose-500/15 border border-rose-500/35 px-2 py-0.5 rounded-md">
                              {ord.commissionDeducted
                                ? `Minus: -${sentTaka} Taka | -${sentCoins} Coin`
                                : 'No Point Added (0 Taka | 0 Coin)'}
                            </span>
                          ) : ord.commissionSent ? (
                            <span className="text-[11px] font-mono font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/45 px-2 py-0.5 rounded-md">
                              Commission Successful • +{sentTaka} Taka | 🪙 +{sentCoins} Coin
                            </span>
                          ) : (
                            <span className="text-[11px] font-mono font-bold text-gray-300 bg-black/60 border border-gray-700 px-2 py-0.5 rounded-md">
                              Commission: {summary.commPct}% | {summary.totalCommTaka} Taka | 🪙 {summary.coinEarned} Coin (Not Sent Yet)
                            </span>
                          )}
                        </div>

                        {ord.commissionSent && !isReturned && ord.commissionSentDateLabel && (
                          <p className="text-[10px] text-emerald-300/90 font-mono mt-1">
                            Commission Successful • Sent on {ord.commissionSentDateLabel} to {ord.commissionSentToStudentId || ord.studentId || displayId}
                          </p>
                        )}

                        <div className="flex justify-between items-center mt-1.5 text-[11px] text-gray-400">
                          <span>Customer: {ord.customer || displayName}</span>
                          <span className="font-mono">{ord.date}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            )}
              </>
            )}
          </div>
        );
      })() : selectedProductDetail ? (
        /* SCREEN 2 - PRODUCT DETAIL */
        <div className="max-w-2xl mx-auto px-4 py-5 w-full animate-in fade-in duration-200">
          <button 
            onClick={() => {
              playSound('click');
              setSelectedProductDetail(null);
            }} 
            className="text-[#FFD580] hover:underline mb-4 inline-flex items-center gap-1 font-bold text-sm cursor-pointer"
          >
            ← Back
          </button>
          
          <h2 className="text-xl font-bold text-center mb-4 text-white flex items-center justify-center gap-2">
            <span>Product Details</span>
            <span className="text-rose-500">❤️</span>
          </h2>

          <div className="bg-[#1c1c1c] border border-gray-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
            {(() => {
              const detailImages = getProductImages(selectedProductDetail);
              const safeIdx = Math.min(detailImageIndex, Math.max(0, detailImages.length - 1));
              const activeImg = detailImages[safeIdx] || selectedProductDetail.image;
              return (
                <div className="space-y-2.5">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => openFullscreenViewer(safeIdx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openFullscreenViewer(safeIdx);
                      }
                    }}
                    className="relative w-full rounded-xl overflow-hidden bg-black border border-gray-800/80 cursor-zoom-in group"
                  >
                    <img
                      src={activeImg}
                      alt={selectedProductDetail.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto max-h-[540px] object-contain mx-auto block"
                    />
                    {selectedProductDetail.discountPercent > 0 && (
                      <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-md shadow">
                        {selectedProductDetail.discountPercent}% OFF
                      </span>
                    )}
                    <span className="absolute bottom-3 right-3 bg-black/80 border border-gray-700 text-[#FFD580] text-[11px] font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1 shadow">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Tap to Zoom</span>
                    </span>
                  </div>

                  {detailImages.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {detailImages.map((imgUrl, idx) => (
                        <button
                          key={`detail-thumb-${idx}`}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setDetailImageIndex(idx);
                          }}
                          className={`w-14 h-14 rounded-lg overflow-hidden bg-black border-2 shrink-0 cursor-pointer transition ${
                            safeIdx === idx
                              ? 'border-[#FFD580]'
                              : 'border-gray-800 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`${selectedProductDetail.name} view ${idx + 1}`}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {selectedProductDetail.name} - Global Fashion House
              </h2>
              <div className="flex items-center justify-between gap-3 mt-2 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[#FFD580] text-2xl font-black font-mono">
                    ৳{selectedProductDetail.discountPrice}
                  </span>
                  <span className="bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-md">
                    {selectedProductDetail.discountPercent}% OFF
                  </span>
                  <s className="text-gray-500 text-sm font-mono">
                    ৳{selectedProductDetail.originalPrice}
                  </s>
                </div>

                {(() => {
                  const comm = selectedProductDetail.commissionPercent || 10;
                  const earn = Math.round((selectedProductDetail.discountPrice * comm) / 100);
                  const coinEarn = earn * 10;
                  return (
                    <div className="flex flex-col items-start sm:items-end gap-1.5">
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl font-mono">
                        Commission: {comm}% | You Earn: {earn} Taka
                      </span>
                      <span className="bg-[#FFD580]/15 text-[#FFD580] border border-[#FFD580]/50 text-xs sm:text-sm font-bold px-3 py-1 rounded-xl font-mono inline-flex items-center gap-1.5 shadow-sm">
                        <span>🪙</span>
                        <span>You will get {coinEarn} Coin</span>
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Size Buttons */}
            <div>
              <p className="text-sm font-bold text-gray-300 mb-2">Size</p>
              <div className="flex gap-2 flex-wrap">
                {Array.from(new Set(selectedProductDetail.sizes || [])).map((sz, idx) => (
                  <button
                    key={`size-${sz}-${idx}`}
                    onClick={() => {
                      playSound('click');
                      setDetailSelectedSize(sz);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      detailSelectedSize === sz
                        ? 'bg-[#FFD580] text-black font-extrabold shadow-md'
                        : 'bg-[#333] text-white hover:bg-gray-700'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div className="flex items-center gap-4 py-2 border-y border-gray-800">
              <span className="text-sm font-bold text-gray-300">Quantity</span>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    playSound('click');
                    setDetailQuantity(Math.max(1, detailQuantity - 1));
                  }}
                  className="bg-[#FFD580] text-black w-8 h-8 rounded-lg font-bold flex items-center justify-center hover:bg-amber-300 transition cursor-pointer text-base"
                >
                  -
                </button>
                <span className="font-mono text-base font-bold w-6 text-center text-white">
                  {detailQuantity}
                </span>
                <button 
                  onClick={() => {
                    playSound('click');
                    setDetailQuantity(detailQuantity + 1);
                  }}
                  className="bg-[#FFD580] text-black w-8 h-8 rounded-lg font-bold flex items-center justify-center hover:bg-amber-300 transition cursor-pointer text-base"
                >
                  +
                </button>
              </div>
            </div>

            {/* Description */}
            <div>
              <p className="text-sm font-bold text-white mb-1">Description</p>
              <p className="text-xs text-gray-400 leading-relaxed">
                {selectedProductDetail.description}
              </p>
            </div>

            {/* Reviews */}
            <div className="pt-2 border-t border-gray-800/80">
              <p className="text-xs font-bold text-white">Customer Reviews</p>
              <p className="text-xs text-amber-400 font-bold mt-1 flex items-center gap-1">
                <span>⭐⭐⭐⭐☆</span>
                <span className="text-white">4.5</span>
                <span className="text-gray-400 font-normal">(128 reviews)</span>
              </p>
            </div>

            {/* Seller Info Card */}
            <div className="bg-[#222] p-3 rounded-xl border border-gray-800 text-xs">
              <p className="font-bold text-white">👤 Sold by Global Fashion House</p>
              <p className="text-gray-400 text-[11px] mt-0.5">
                Nearby Seller, Dhaka / Kolkata - Delivery in 24hrs
              </p>
            </div>

            {/* Action Row */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  playSound('click');
                  setIsVirtualTrialOpen(true);
                }}
                className="bg-[#222] text-white border border-gray-600 hover:border-[#FFD580] p-3 flex-1 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>🛍️</span>
                <span>Virtual Trial System</span>
              </button>

              <button
                onClick={() => {
                  handleQuickOrder(selectedProductDetail, detailSelectedSize, detailQuantity);
                }}
                className="bg-[#FFD580] text-black hover:bg-amber-300 p-3 flex-1 rounded-xl font-bold text-xs transition shadow-lg cursor-pointer"
              >
                Buy Now
              </button>
            </div>

          </div>

          {/* YOU MAY ALSO LIKE - Horizontal Scroll */}
          {(() => {
            const relatedProducts = allCatalogProducts.filter(
              (p) => p.id !== selectedProductDetail.id
            );
            if (relatedProducts.length === 0) return null;
            return (
              <section className="mt-6 space-y-3">
                <div className="flex items-center justify-between px-0.5">
                  <h3 className="text-base font-bold text-white">You May Also Like</h3>
                  <span className="text-[11px] text-gray-400">Swipe left / right</span>
                </div>

                <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-none">
                  {relatedProducts.map((item, idx) => {
                    const itemComm = item.commissionPercent || 10;
                    const itemEarn = Math.round((item.discountPrice * itemComm) / 100);
                    return (
                      <div
                        key={`also-like-${item.id || idx}-${idx}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => openProductDetail(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProductDetail(item);
                          }
                        }}
                        className="w-[156px] sm:w-[176px] shrink-0 snap-start bg-[#1c1c1c] border border-gray-800 hover:border-[#FFD580]/60 rounded-xl p-2.5 cursor-pointer transition flex flex-col justify-between group shadow-md"
                      >
                        <div>
                          <div className="relative w-full h-[112px] sm:h-[124px] rounded-lg overflow-hidden bg-black mb-2">
                            <img
                              src={item.image}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              loading="lazy"
                            />
                            {item.discountPercent > 0 && (
                              <span className="absolute top-1.5 left-1.5 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                                {item.discountPercent}% OFF
                              </span>
                            )}
                          </div>

                          <h4 className="text-xs font-bold text-white line-clamp-1 group-hover:text-[#FFD580] transition">
                            {item.name}
                          </h4>
                        </div>

                        <div className="mt-1.5 space-y-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[#FFD580] font-bold text-xs sm:text-sm font-mono tabular-nums">
                              ৳{item.discountPrice}
                            </span>
                            <s className="text-gray-500 text-[10px] font-mono tabular-nums">
                              ৳{item.originalPrice}
                            </s>
                          </div>
                          <div className="text-[10px] text-[#FFD580]/90 font-mono truncate">
                            🪙 {itemEarn * 10} Coin
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}
        </div>
      ) : (
        /* SCREEN 1 - LISTING VIEW */
        <main className="max-w-4xl mx-auto px-4 py-3 flex-1 w-full">
          
          {/* Search Bar */}
          <div className="bg-[#222] p-3 rounded-xl text-sm flex items-center gap-2 mb-3 border border-gray-800">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input 
              id="searchInput"
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search products... T-shirts, watches, pants"
              className="bg-transparent border-none outline-none text-white w-full text-xs sm:text-sm placeholder-gray-500"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="text-gray-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* OFFER BANNER SLIDER - Controlled Independently by System 1 (Offer Banner ON/OFF) */}
          {offerBannerEnabled && (() => {
            const safeSlideIdx = offerSlideIndex % bannerOffers.length;
            return (
              <div className="mb-3.5">
                <div
                  onTouchStart={(e) => {
                    bannerTouchStartXRef.current = e.touches[0]?.clientX ?? null;
                    bannerDidSwipeRef.current = false;
                  }}
                  onTouchEnd={(e) => {
                    const startX = bannerTouchStartXRef.current;
                    const endX = e.changedTouches[0]?.clientX;
                    bannerTouchStartXRef.current = null;
                    if (startX === null || endX === undefined) return;
                    const deltaX = endX - startX;
                    if (Math.abs(deltaX) > 35 && bannerOffers.length > 1) {
                      bannerDidSwipeRef.current = true;
                      playSound('click');
                      if (deltaX < 0) {
                        setOfferSlideIndex((prev) => (prev + 1) % bannerOffers.length);
                      } else {
                        setOfferSlideIndex(
                          (prev) => (prev - 1 + bannerOffers.length) % bannerOffers.length
                        );
                      }
                    }
                  }}
                  className="relative w-full h-[150px] overflow-hidden rounded-[16px] border-2 border-[#FFD580] bg-black shadow-[0_0_24px_rgba(255,213,128,0.2)]"
                >
                  <div
                    className="flex h-full transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${safeSlideIdx * 100}%)` }}
                  >
                    {bannerOffers.map((offer, idx) => (
                      <div
                        key={`banner-offer-${offer.id || idx}-${idx}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (bannerDidSwipeRef.current) {
                            bannerDidSwipeRef.current = false;
                            return;
                          }
                          playSound('click');
                          setSelectedOfferDetail(offer);
                          setActiveScreen('offer_detail');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            playSound('click');
                            setSelectedOfferDetail(offer);
                            setActiveScreen('offer_detail');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className="w-full h-[150px] shrink-0 cursor-pointer flex items-center justify-between gap-3 px-3 sm:px-4 bg-gradient-to-r from-[#1a1304] via-[#0e0e0e] to-[#0a1911]"
                      >
                        {/* Offer Image */}
                        {offer.image ? (
                          <div className="w-[106px] sm:w-[138px] h-[126px] rounded-[12px] overflow-hidden bg-black border border-[#FFD580]/40 shrink-0 flex items-center justify-center">
                            <img
                              src={offer.image}
                              alt={offer.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-[96px] sm:w-[124px] h-[126px] rounded-[12px] bg-[#211906] border border-[#FFD580]/40 shrink-0 flex flex-col items-center justify-center text-center px-2">
                            <span className="text-3xl">🎉</span>
                            <span className="text-[10px] font-extrabold text-[#FFD580] mt-1">
                              OFFER
                            </span>
                          </div>
                        )}

                        {/* Title + Meta + Shop Now */}
                        <div className="min-w-0 flex-1 flex flex-col justify-between h-[122px] py-0.5">
                          <div className="space-y-1">
                            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              {offer.offerFor || 'Special Offer'}
                            </span>
                            <h3 className="text-sm sm:text-base font-black text-white leading-snug line-clamp-2">
                              {offer.title}
                            </h3>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] sm:text-[11px] text-[#FFD580]/90 font-mono truncate">
                              {offer.startDate} → {offer.endDate}
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-[#FFD580] hover:bg-amber-300 text-black text-xs font-black shrink-0 shadow-md whitespace-nowrap">
                              Shop Now →
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Slider Dots */}
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  {bannerOffers.map((offer, idx) => (
                    <button
                      key={`banner-dot-${offer.id || idx}-${idx}`}
                      type="button"
                      aria-label={`View offer ${idx + 1}: ${offer.title}`}
                      onClick={() => {
                        playSound('click');
                        setOfferSlideIndex(idx);
                      }}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        safeSlideIdx === idx
                          ? 'w-5 bg-[#FFD580]'
                          : 'w-2 bg-gray-600 hover:bg-gray-400'
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Categories Horizontal Scroll */}
          <div className="flex gap-2 pb-3 mb-2 overflow-x-auto whitespace-nowrap scrollbar-none">
            {[
              { id: 'all', label: 'All Products' },
              { id: 'tshirts', label: 'T-Shirts' },
              { id: 'pants', label: 'Pants' },
              { id: 'watches', label: 'Watches' },
              { id: 'women', label: 'Women' },
              { id: 'cosmetics', label: 'Cosmetics' },
              { id: 'jackets', label: 'Jackets' },
              { id: 'combo', label: 'Combos' }
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  playSound('click');
                  setSelectedCategory(cat.id as any);
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#FFD580] text-black shadow-md font-extrabold'
                    : 'bg-[#222] text-gray-300 hover:bg-gray-800 border border-gray-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
            {filteredProducts.map((p, idx) => {
              const commVal = p.commissionPercent || 10;
              return (
                <div 
                  key={`prod-${p.id || idx}-${idx}`}
                  onClick={() => openProductDetail(p)}
                  className="bg-[#1c1c1c] border border-gray-800 rounded-xl p-2 sm:p-2.5 cursor-pointer hover:border-[#FFD580]/60 transition flex flex-col justify-between group shadow-md"
                >
                  <div>
                    {/* Top Badges: Discount/Tag + Green Commission Badge */}
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="bg-red-600 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded inline-block">
                        {p.badge || `${p.discountPercent}% OFF`}
                      </span>
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded font-mono">
                        Commission: {commVal}%
                      </span>
                    </div>

                    <div className="w-full h-[120px] sm:h-[140px] rounded-lg overflow-hidden bg-black mb-1.5">
                      <img 
                        src={p.image} 
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                        loading="lazy"
                      />
                    </div>
                    
                    <h4 className="text-xs sm:text-sm font-bold text-white line-clamp-1 mb-1 group-hover:text-[#FFD580] transition">
                      {p.name}
                    </h4>
                    
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-[#FFD580] font-bold text-xs sm:text-sm font-mono">
                        ৳{p.discountPrice}
                      </div>
                      <s className="text-gray-500 text-[10px] sm:text-xs font-mono">
                        ৳{p.originalPrice}
                      </s>
                    </div>
                  </div>

                  {/* Two Buttons Side by Side */}
                  <div className="grid grid-cols-2 gap-1 pt-1.5 border-t border-gray-800/80">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddToCart(p);
                      }}
                      className="bg-[#FFD580] hover:bg-amber-300 text-black py-1.5 px-1 rounded-lg font-bold text-[10px] sm:text-[11px] cursor-pointer transition shadow text-center truncate"
                    >
                      + Add
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBuyNow(p);
                      }}
                      className="bg-rose-600 hover:bg-rose-500 text-white py-1.5 px-1 rounded-lg font-bold text-[10px] sm:text-[11px] cursor-pointer transition shadow text-center truncate"
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

        </main>
      )}

      {/* VIRTUAL TRIAL SYSTEM MODAL */}
      {isVirtualTrialOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm bg-[#1c1c1c] border border-gray-700 rounded-2xl p-5 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 bg-[#FFD580] text-black rounded-full flex items-center justify-center mx-auto text-2xl shadow-lg">
              📸
            </div>
            <h3 className="text-base font-bold text-white">Virtual Trial System</h3>
            <div className="bg-[#222] p-3 rounded-xl border border-gray-800 text-xs text-amber-300 leading-relaxed font-semibold">
              "Virtual Trial System - Coming Soon! Setup holei ekhan theke chobi diye try korte parbe!"
            </div>
            <p className="text-[11px] text-gray-400">
              Upload your photo or use live camera fitting preview when feature launches.
            </p>
            <button
              onClick={() => setIsVirtualTrialOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#FFD580] text-black font-bold text-xs transition cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM STICKY NAVIGATION BAR - Hide Target Option when Gift / Target System is OFF */}
      <div
        className={`fixed bottom-0 left-0 right-0 bg-[#1c1c1c] border-t border-gray-800 grid ${
          giftTargetEnabled ? 'grid-cols-5' : 'grid-cols-4'
        } items-center py-2.5 text-[11px] sm:text-xs text-gray-400 z-40 backdrop-blur-md`}
      >
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setActiveScreen('shop');
            setSelectedProductDetail(null);
            setSelectedOfferDetail(null);
          }}
          className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition cursor-pointer ${
            activeScreen === 'shop' && !selectedProductDetail
              ? 'text-[#FFD580] font-bold'
              : 'hover:text-white'
          }`}
        >
          <span>🏠</span>
          <span>Home</span>
        </button>

        {/* 2. Cart */}
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setIsCartOpen(true);
          }}
          className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 hover:text-white transition relative cursor-pointer"
        >
          <span className="relative inline-flex items-center">
            <span>🛒</span>
            {totalItemsCount > 0 && (
              <span className="w-4 h-4 bg-amber-400 text-black rounded-full font-mono font-black text-[9px] inline-flex items-center justify-center ml-0.5">
                {totalItemsCount}
              </span>
            )}
          </span>
          <span>Cart</span>
        </button>

        {/* 3. Order (My Order History Page) */}
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setActiveScreen('orders');
            setSelectedOrderDetail(null);
            setSelectedProductDetail(null);
            setSelectedOfferDetail(null);
          }}
          className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition cursor-pointer ${
            activeScreen === 'orders' ? 'text-[#FFD580] font-bold' : 'hover:text-white'
          }`}
        >
          <span>📦</span>
          <span>Order</span>
        </button>

        {/* 4. Target (Trophy 🏆 -> Target Page — Hidden when Gift/Target is OFF) */}
        {giftTargetEnabled && (
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setActiveScreen('target');
              setSelectedOrderDetail(null);
              setSelectedProductDetail(null);
              setSelectedOfferDetail(null);
            }}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition cursor-pointer ${
              activeScreen === 'target' ? 'text-[#FFD580] font-bold' : 'hover:text-[#FFD580]'
            }`}
          >
            <span>🏆</span>
            <span>Target</span>
          </button>
        )}

        {/* 5. Profile (Moved to Last) */}
        <button
          type="button"
          onClick={() => {
            playSound('click');
            setActiveScreen('profile');
            setSelectedOrderDetail(null);
            setSelectedProductDetail(null);
            setSelectedOfferDetail(null);
          }}
          className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition cursor-pointer ${
            activeScreen === 'profile' ? 'text-[#FFD580] font-bold' : 'hover:text-white'
          }`}
        >
          <span>👤</span>
          <span>Profile</span>
        </button>
      </div>

      {/* CART MODAL */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-[#1c1c1c] border border-gray-800 rounded-2xl p-5 shadow-2xl text-white flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#FFD580]" />
                <h3 className="font-bold text-base">Your Fashion Cart</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-mono text-xs font-bold">
                  {totalItemsCount} items
                </span>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 py-1">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  <p className="text-3xl mb-2">🛍️</p>
                  <p className="font-bold text-gray-300">Your cart is empty</p>
                  <p className="text-xs text-gray-500 mt-1">Browse our student collection and add items to your cart.</p>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div
                    key={`${item.product.id}-${item.size}-${idx}`}
                    className="p-3 bg-[#222] border border-gray-800 rounded-xl flex items-center gap-3"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-14 h-14 rounded-lg object-cover shrink-0 border border-gray-800"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs text-white truncate">{item.product.name}</h4>
                      <p className="text-[11px] text-gray-400">
                        Size: <span className="font-bold text-[#FFD580] font-mono">{item.size}</span>
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-xs font-bold text-[#FFD580]">
                          ৳{(item.product.discountPrice * item.quantity).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-gray-500 line-through font-mono">
                          ৳{(item.product.originalPrice * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 bg-[#111] border border-gray-800 rounded-lg p-1">
                      <button
                        onClick={() => handleUpdateQuantity(item.product.id, item.size, -1)}
                        className="w-6 h-6 rounded bg-gray-800 text-gray-300 hover:text-white flex items-center justify-center transition cursor-pointer text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="font-mono text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        onClick={() => handleUpdateQuantity(item.product.id, item.size, 1)}
                        className="w-6 h-6 rounded bg-gray-800 text-gray-300 hover:text-white flex items-center justify-center transition cursor-pointer text-xs font-bold"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => handleRemoveItem(item.product.id, item.size)}
                      className="text-gray-500 hover:text-red-400 p-1.5 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="pt-3 border-t border-gray-800 mt-2 space-y-2 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span className="font-mono line-through">৳{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>Student Savings</span>
                  <span className="font-mono">-৳{totalSavings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-white font-extrabold text-sm pt-2 border-t border-gray-800">
                  <span>Total Payable</span>
                  <span className="font-mono text-[#FFD580] text-base">৳{totalPayable.toLocaleString()}</span>
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs transition cursor-pointer"
                  >
                    Keep Shopping
                  </button>
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      setIsCheckoutOpen(true);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#FFD580] hover:bg-amber-300 text-black font-extrabold text-xs transition shadow-lg cursor-pointer"
                  >
                    Proceed to Order →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-[#1c1c1c] border border-gray-800 rounded-2xl p-5 shadow-2xl text-white flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <span>🛍️</span>
                  <span>Confirm Global Fashion Order</span>
                </h3>
                <p className="text-[11px] text-gray-400">Direct courier shipping with Student Discount</p>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="flex-1 overflow-y-auto space-y-4 pr-1">
              <div className="p-3 rounded-xl bg-[#222] border border-amber-500/30 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Applied Student ID</span>
                  <p className="font-mono font-bold text-[#FFD580] text-xs sm:text-sm">{displayId}</p>
                </div>
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#222] border border-gray-800">
                <span className="text-[11px] font-bold text-gray-400 mb-2 block">Order Items ({totalItemsCount})</span>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {cart.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs py-1 border-b border-gray-800/60 last:border-none">
                      <span className="text-gray-300 truncate max-w-[220px]">
                        {item.quantity}x {item.product.name} ({item.size})
                      </span>
                      <span className="font-mono font-bold text-[#FFD580]">
                        ৳{(item.product.discountPrice * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Customer Name</label>
                  <input
                    type="text"
                    required
                    value={shippingName}
                    onChange={e => setShippingName(e.target.value)}
                    placeholder="Full recipient name"
                    className="w-full px-3 py-2 rounded-xl bg-[#222] border border-gray-700 text-white text-xs focus:outline-none focus:border-[#FFD580]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Phone Number (Courier Contact)</label>
                  <input
                    type="tel"
                    required
                    value={shippingPhone}
                    onChange={e => setShippingPhone(e.target.value)}
                    placeholder="e.g. +880 1711223344"
                    className="w-full px-3 py-2 rounded-xl bg-[#222] border border-gray-700 text-white text-xs font-mono focus:outline-none focus:border-[#FFD580]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">Delivery Address</label>
                  <textarea
                    rows={2}
                    required
                    value={shippingAddress}
                    onChange={e => setShippingAddress(e.target.value)}
                    placeholder="House/Room No, Street, Landmark"
                    className="w-full px-3 py-2 rounded-xl bg-[#222] border border-gray-700 text-white text-xs focus:outline-none focus:border-[#FFD580]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1">City / District</label>
                  <input
                    type="text"
                    required
                    value={shippingCity}
                    onChange={e => setShippingCity(e.target.value)}
                    placeholder="e.g. Dhaka / Kolkata"
                    className="w-full px-3 py-2 rounded-xl bg-[#222] border border-gray-700 text-white text-xs focus:outline-none focus:border-[#FFD580]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1.5">Delivery Area</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setDeliveryAreaChoice('area1');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        deliveryAreaChoice === 'area1'
                          ? 'bg-[#FFD580] text-black border-[#FFD580] font-bold shadow-md'
                          : 'bg-[#222] border-gray-800 text-gray-300 hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{activeArea1Name}</div>
                      <div className="text-[10px] font-mono mt-0.5">৳{activeArea1Charge}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setDeliveryAreaChoice('area2');
                      }}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        deliveryAreaChoice === 'area2'
                          ? 'bg-[#FFD580] text-black border-[#FFD580] font-bold shadow-md'
                          : 'bg-[#222] border-gray-800 text-gray-300 hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{activeArea2Name}</div>
                      <div className="text-[10px] font-mono mt-0.5">৳{activeArea2Charge}</div>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 mb-1.5">Payment Option</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cod', label: 'Cash on Delivery', icon: '💵' },
                      { id: 'upi', label: 'bKash / UPI', icon: '⚡' },
                      { id: 'coins', label: 'Coins Discount', icon: '🪙' },
                    ].map(method => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setPaymentMethod(method.id as any);
                        }}
                        className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                          paymentMethod === method.id
                            ? 'bg-[#FFD580] text-black border-[#FFD580] font-bold shadow-md'
                            : 'bg-[#222] border-gray-800 text-gray-400 hover:text-white'
                        }`}
                      >
                        <div className="text-sm">{method.icon}</div>
                        <div className="text-[10px] mt-1">{method.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-800 space-y-1.5">
                <div className="flex justify-between items-center text-xs text-gray-400">
                  <span>Items Subtotal:</span>
                  <span className="font-mono font-semibold text-white">৳{itemsPayable.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-gray-400">
                  <span>Delivery Charge ({checkoutDeliveryArea}):</span>
                  <span className="font-mono font-semibold text-white">৳{checkoutDeliveryCharge.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-baseline pt-1.5 pb-2 border-t border-gray-800/70">
                  <span className="text-xs font-bold text-gray-300">Total Payable Amount:</span>
                  <span className="text-lg font-bold text-[#FFD580] font-mono">৳{totalPayable.toLocaleString()}</span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCheckoutOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-bold transition cursor-pointer"
                  >
                    Back to Cart
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingOrder}
                    className="flex-2 py-2.5 rounded-xl bg-[#FFD580] hover:bg-amber-300 text-black font-extrabold text-xs transition shadow-lg disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isSubmittingOrder ? (
                      <span>Placing Order...</span>
                    ) : (
                      <span>Buy Now</span>
                    )}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ORDER CONFIRMATION SCREEN */}
      {completedOrder && (
        <div className="fixed inset-0 z-50 bg-black overflow-y-auto flex justify-center animate-in fade-in duration-200">
          <div className="w-full max-w-[420px] min-h-screen bg-[#0a0a0a] px-4 pt-5 pb-8 relative overflow-hidden text-white">
            {/* Ambient Gold Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[300px] h-[300px] top-0 -right-[100px] rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.28),transparent_70%)]"
            />

            {/* SUCCESS HEADER */}
            <div className="text-center mt-4 relative">
              <div className="w-[92px] h-[92px] mx-auto bg-[#1db954] rounded-full flex items-center justify-center text-[44px] font-black text-white border-[3px] border-[#d4af37] shadow-[0_0_0_8px_rgba(212,175,55,0.15),0_0_40px_rgba(212,175,55,0.6)]">
                ✓
              </div>
              <h1 className="text-[32px] leading-[1.15] mt-[18px] font-extrabold text-white tracking-tight">
                Order Placed
                <br />
                Successfully!
              </h1>
              <div className="inline-block mt-[14px] bg-[#d4af37] text-black font-bold px-[18px] py-2 rounded-[20px] text-[15px] font-mono tabular-nums shadow-md">
                Order ID {completedOrder.orderId}
              </div>
            </div>

            {/* PRODUCT CARD(S) */}
            <div className="bg-[#161616] border border-[#2a2a2a] rounded-[16px] p-4 mt-[18px] space-y-3.5">
              {completedOrder.items.map((item, idx) => {
                const itemPriceTotal = item.price * item.quantity;
                const itemCommTaka = item.commissionTaka;
                const itemCommCoins = itemCommTaka * 10;
                return (
                  <div
                    key={`conf-item-${idx}`}
                    className={`flex gap-3.5 items-center ${
                      idx > 0 ? 'pt-3.5 border-t border-[#2a2a2a]' : ''
                    }`}
                  >
                    <img
                      src={
                        item.image ||
                        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400'
                      }
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-[105px] h-[125px] object-contain rounded-[12px] bg-[#141414] border border-[#2a2a2a] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-[18px] sm:text-[20px] font-bold text-white leading-snug break-words">
                        {item.name}
                      </h2>
                      <p className="text-[#aaa] text-[13px] my-1 font-mono">
                        Size: {item.size || 'L'} • Quantity: x{item.quantity}
                      </p>
                      <div className="text-[#d4af37] text-[18px] font-extrabold my-1.5 tabular-nums">
                        Price {itemPriceTotal.toLocaleString()} Taka
                      </div>
                      <div className="bg-gradient-to-r from-[#d4af37] via-[#f1d176] to-[#d4af37] text-black text-[12px] font-bold px-2.5 py-2 rounded-[10px] flex items-center gap-1.5 leading-tight shadow-sm">
                        <span className="text-sm shrink-0">🪙</span>
                        <span>
                          Commission
                          <br />
                          {itemCommTaka.toLocaleString()} Taka + {itemCommCoins.toLocaleString()} Coin
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DELIVERY DETAILS */}
            <div className="bg-[#161616] border border-[#2a2a2a] rounded-[16px] p-4 mt-[18px]">
              <h3 className="text-[18px] font-bold text-white mb-3 flex items-center gap-2">
                <span>📍</span>
                <span>Delivery Details</span>
              </h3>
              <div className="divide-y divide-[#242424]">
                <div className="flex justify-between gap-3 py-2 text-[14px]">
                  <span className="text-[#aaa] shrink-0">Customer Name:</span>
                  <span className="font-semibold text-white text-right break-words">
                    {completedOrder.customerName}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2 text-[14px]">
                  <span className="text-[#aaa] shrink-0">Phone Number:</span>
                  <span className="font-semibold text-white text-right font-mono tabular-nums">
                    {completedOrder.phone}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2 text-[14px]">
                  <span className="text-[#aaa] shrink-0">Delivery Address:</span>
                  <span className="font-semibold text-white text-right break-words">
                    {completedOrder.address}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2 text-[14px]">
                  <span className="text-[#aaa] shrink-0">City:</span>
                  <span className="font-semibold text-white text-right break-words">
                    {completedOrder.city}
                  </span>
                </div>
              </div>
            </div>

            {/* PAYMENT SUMMARY */}
            <div className="bg-[#161616] border border-[#2a2a2a] rounded-[16px] p-4 mt-[18px]">
              <h3 className="text-[18px] font-bold text-white mb-2 flex items-center gap-2">
                <span>🧾</span>
                <span>Payment Summary</span>
              </h3>
              <div className="text-center text-[36px] sm:text-[38px] font-extrabold text-[#d4af37] my-2.5 tabular-nums">
                {completedOrder.amount.toLocaleString()} Taka
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[14px] py-1.5 text-[#ddd]">
                  <span className="text-[#aaa]">Product Price</span>
                  <span className="font-semibold tabular-nums">
                    {completedOrder.subtotal.toLocaleString()} Taka
                  </span>
                </div>
                <div className="flex justify-between text-[14px] py-1.5 text-[#ddd]">
                  <span className="text-[#aaa]">Delivery Charge</span>
                  {completedOrder.deliveryCharge <= 0 ? (
                    <span className="text-[#1db954] font-bold">FREE</span>
                  ) : (
                    <span className="font-semibold tabular-nums">
                      {completedOrder.deliveryCharge.toLocaleString()} Taka
                    </span>
                  )}
                </div>
                <div className="flex justify-between text-[14px] py-1.5 text-[#ddd]">
                  <span className="text-[#aaa]">Payment Method</span>
                  <span className="font-semibold">{completedOrder.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center text-[14px] py-1.5 text-[#ddd] gap-2">
                  <span className="text-[#aaa]">Status</span>
                  <span className="inline-block bg-[#1db954] text-white text-[12px] font-bold px-3 py-1.5 rounded-[20px]">
                    Order Confirmed - Processing
                  </span>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex gap-3 mt-5">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setCompletedOrder(null);
                  setSelectedProductDetail(null);
                  setActiveScreen('orders');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 py-3.5 px-3 rounded-[12px] text-[15px] font-bold bg-[#d4af37] hover:bg-[#e5c14b] text-black cursor-pointer transition shadow-lg"
              >
                View Order History
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setCompletedOrder(null);
                  setSelectedProductDetail(null);
                  setActiveScreen('shop');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 py-3.5 px-3 rounded-[12px] text-[15px] font-bold bg-transparent text-[#d4af37] border-[1.5px] border-[#d4af37] hover:bg-[#d4af37]/10 cursor-pointer transition"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HIDDEN CAMERA & GALLERY INPUTS FOR PHOTO SCANNER */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleScannerFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleScannerFileChange}
        className="hidden"
      />

      {/* PHOTO SCANNER OPTIONS MODAL */}
      {isScannerOptionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo Scanner Options"
          onClick={() => setIsScannerOptionsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#1c1c1c] border border-[#FFD580]/40 rounded-2xl p-5 shadow-2xl text-white space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#FFD580]/15 border border-[#FFD580]/40 text-[#FFD580] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Photo Scanner</h3>
                  <p className="text-[11px] text-gray-400">Find matching styles in Member Store</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close scanner options"
                onClick={() => setIsScannerOptionsOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-800 text-gray-400 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  cameraInputRef.current?.click();
                }}
                className="w-full py-3.5 px-4 rounded-xl bg-[#FFD580] hover:bg-amber-300 text-black font-extrabold text-sm flex items-center justify-center gap-2.5 transition shadow-lg cursor-pointer"
              >
                <Camera className="w-5 h-5 shrink-0" />
                <span>Take Photo with Camera</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  galleryInputRef.current?.click();
                }}
                className="w-full py-3.5 px-4 rounded-xl bg-[#222] hover:bg-[#2a2a2a] border border-emerald-500/40 text-emerald-400 font-bold text-sm flex items-center justify-center gap-2.5 transition cursor-pointer"
              >
                <ImageIcon className="w-5 h-5 shrink-0" />
                <span>Choose from Gallery</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL SCREEN PRODUCT IMAGE VIEWER (Pinch-to-Zoom + Swipe Left/Right) */}
      {isFullscreenImageOpen && selectedProductDetail && (() => {
        const viewerImages = getProductImages(selectedProductDetail);
        const safeIndex = Math.min(fullscreenImageIndex, Math.max(0, viewerImages.length - 1));
        const activeSrc = viewerImages[safeIndex] || selectedProductDetail.image;

        const goPrevImage = () => {
          if (safeIndex > 0) {
            playSound('click');
            setFullscreenImageIndex(safeIndex - 1);
            setViewerScale(1);
            setViewerOffset({ x: 0, y: 0 });
          }
        };

        const goNextImage = () => {
          if (safeIndex < viewerImages.length - 1) {
            playSound('click');
            setFullscreenImageIndex(safeIndex + 1);
            setViewerScale(1);
            setViewerOffset({ x: 0, y: 0 });
          }
        };

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full Screen Product Image Viewer"
            className="fixed inset-0 z-[60] bg-black text-white flex flex-col select-none"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-900 bg-black/90 z-20">
              <span className="text-xs sm:text-sm font-mono font-bold text-[#FFD580]">
                {safeIndex + 1} / {viewerImages.length}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => {
                    const next = Math.max(1, Number((viewerScale - 0.5).toFixed(2)));
                    setViewerScale(next);
                    if (next <= 1) setViewerOffset({ x: 0, y: 0 });
                  }}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono w-11 text-center text-gray-300">
                  {Math.round(viewerScale * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => {
                    setViewerScale((prev) => Math.min(4, Number((prev + 0.5).toFixed(2))));
                  }}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  aria-label="Close full screen viewer"
                  onClick={() => {
                    playSound('click');
                    setIsFullscreenImageOpen(false);
                    setViewerScale(1);
                    setViewerOffset({ x: 0, y: 0 });
                  }}
                  className="ml-2 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Interactive Image Canvas */}
            <div
              className="relative flex-1 flex items-center justify-center overflow-hidden bg-black"
              style={{ touchAction: 'none' }}
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  viewerTouchRef.current.initialDist = Math.hypot(dx, dy);
                  viewerTouchRef.current.initialScale = viewerScale;
                } else if (e.touches.length === 1) {
                  const now = Date.now();
                  if (now - viewerTouchRef.current.lastTap < 280) {
                    if (viewerScale > 1.1) {
                      setViewerScale(1);
                      setViewerOffset({ x: 0, y: 0 });
                    } else {
                      setViewerScale(2.2);
                    }
                    viewerTouchRef.current.lastTap = 0;
                    return;
                  }
                  viewerTouchRef.current.lastTap = now;
                  viewerTouchRef.current.startX = e.touches[0].clientX;
                  viewerTouchRef.current.startY = e.touches[0].clientY;
                  viewerTouchRef.current.startOffsetX = viewerOffset.x;
                  viewerTouchRef.current.startOffsetY = viewerOffset.y;
                }
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 2 && viewerTouchRef.current.initialDist) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  const dist = Math.hypot(dx, dy);
                  const nextScale = Math.min(
                    4,
                    Math.max(1, viewerTouchRef.current.initialScale * (dist / viewerTouchRef.current.initialDist))
                  );
                  setViewerScale(nextScale);
                  if (nextScale <= 1.02) {
                    setViewerOffset({ x: 0, y: 0 });
                  }
                } else if (e.touches.length === 1 && viewerScale > 1.05) {
                  const dx = e.touches[0].clientX - viewerTouchRef.current.startX;
                  const dy = e.touches[0].clientY - viewerTouchRef.current.startY;
                  setViewerOffset({
                    x: viewerTouchRef.current.startOffsetX + dx,
                    y: viewerTouchRef.current.startOffsetY + dy,
                  });
                }
              }}
              onTouchEnd={(e) => {
                if (
                  viewerTouchRef.current.initialDist === null &&
                  viewerScale <= 1.05 &&
                  e.changedTouches.length === 1
                ) {
                  const dx = e.changedTouches[0].clientX - viewerTouchRef.current.startX;
                  const dy = e.changedTouches[0].clientY - viewerTouchRef.current.startY;
                  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                    if (dx < 0) goNextImage();
                    else goPrevImage();
                  }
                }
                viewerTouchRef.current.initialDist = null;
              }}
            >
              <img
                src={activeSrc}
                alt={`${selectedProductDetail.name} ${safeIndex + 1}`}
                draggable={false}
                className="w-full h-full object-contain transition-transform duration-100 ease-out"
                style={{
                  transform: `translate3d(${viewerOffset.x}px, ${viewerOffset.y}px, 0) scale(${viewerScale})`,
                }}
              />

              {viewerImages.length > 1 && safeIndex > 0 && (
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={goPrevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 border border-gray-700 text-white hover:border-[#FFD580] flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {viewerImages.length > 1 && safeIndex < viewerImages.length - 1 && (
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={goNextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 border border-gray-700 text-white hover:border-[#FFD580] flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Bottom Controls / Dots */}
            <div className="px-4 py-3 bg-black/90 border-t border-gray-900 flex flex-col items-center gap-2">
              {viewerImages.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto max-w-full">
                  {viewerImages.map((imgUrl, idx) => (
                    <button
                      key={`fs-thumb-${idx}`}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setFullscreenImageIndex(idx);
                        setViewerScale(1);
                        setViewerOffset({ x: 0, y: 0 });
                      }}
                      className={`w-11 h-11 rounded-lg overflow-hidden border-2 bg-black shrink-0 cursor-pointer transition ${
                        safeIndex === idx ? 'border-[#FFD580]' : 'border-gray-800 opacity-60'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="w-full h-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-gray-400">
                Pinch or double-tap to zoom • Swipe left/right for all photos
              </p>
            </div>
          </div>
        );
      })()}

      {/* FAST EXACT SCANNING OVERLAY */}
      {isScanningPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Matching Product Image"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in"
        >
          <div className="w-full max-w-xs bg-[#1c1c1c] border border-[#FFD580]/50 rounded-2xl p-6 shadow-2xl text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFD580]/15 border border-[#FFD580]/40 text-[#FFD580] flex items-center justify-center mx-auto">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
            <p className="text-sm font-bold text-white">Matching Store Product...</p>
          </div>
        </div>
      )}

      {/* PRODUCT NOT FOUND IN STORE MODAL */}
      {isProductNotFoundOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product Not Found In Store"
          onClick={() => setIsProductNotFoundOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#1c1c1c] border border-gray-800 rounded-2xl p-6 shadow-2xl text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FFD580]/15 border border-[#FFD580]/40 text-[#FFD580] flex items-center justify-center mx-auto">
              <Camera className="w-6 h-6" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              Product Not Found In Store
            </h3>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsProductNotFoundOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#222] hover:bg-gray-800 border border-gray-700 text-gray-300 font-bold text-xs transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={openScannerModal}
                className="flex-1 py-2.5 rounded-xl bg-[#FFD580] hover:bg-amber-300 text-black font-extrabold text-xs transition cursor-pointer"
              >
                Scan Again
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default GlobalFashionStudentStore;
