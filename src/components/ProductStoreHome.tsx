import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Search,
  X,
  Home,
  LayoutGrid,
  ShoppingBag,
  Trophy,
  ClipboardList,
  Scan,
  Shirt,
  Plus,
  Minus,
  Trash2,
  Gift,
  CheckCircle2,
  ChevronRight,
  Star,
  Camera,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import {
  matchOuterStoreProductByImage,
  prewarmOuterStoreVisualCatalog,
} from '../lib/outerStoreVisualSearch';
import {
  DeliveryAreasConfig,
  OUTER_STORE_EVENTS,
  OuterStoreOrder,
  PopularCategoryConfig,
  ProductSizeType,
  StoreBannerConfig,
  formatOrderTimelineTime,
  generateNextOrderNumber,
  getBairerProducts,
  getDeliveryAreasConfig,
  getOuterStoreOrders,
  getPopularCategories,
  getStoreBanners,
  isProductOutOfStock,
  parseNumericStock,
  recordProductView,
  recordStoreVisit,
  saveOuterStoreOrders,
  subscribeToOuterStoreProducts,
  syncOuterStoreOrdersFromFirestore,
} from '../lib/outerStoreSync';
import {
  AddressPageView,
  type AddressCheckoutItem,
  type AddressDetailsPayload,
} from './AddressPageView';
import { DeliveryAdvanceChargeView } from './DeliveryAdvanceChargeView';
import { ProductDetailsView, getProductSizeType, productRequiresSize } from './ProductDetailsView';
import { PayDeliveryChargeView } from './PayDeliveryChargeView';
import { OrderConfirmedView, type ConfirmedOrderData } from './OrderConfirmedView';
import { TrackOrderView } from './TrackOrderView';
import { HelpLineWidget } from './HelpLineWidget';
import techplusHubImg from '../assets/images/product_techplus_hub_1794601395657.jpg';
import techplusHubSideImg from '../assets/images/product_techplus_hub_side_1794604471058.jpg';
import arganOilImg from '../assets/images/product_argan_oil_1794601396442.jpg';
import arganOilCloseupImg from '../assets/images/product_argan_oil_closeup_1794604471781.jpg';
import premiumTshirtImg from '../assets/images/offer_premium_tshirt_1794601396695.jpg';

export interface StoreProduct {
  id: string;
  name: string;
  price: number;
  oldPrice: number;
  rating: string;
  soldText: string;
  category: 'Toys' | 'Fashion' | 'Furniture' | 'Health' | 'Beauty' | 'Electronics';
  subtitle: string;
  image: string;
  images: string[];
  description: string;
  sizeType?: ProductSizeType;
  sizes?: string[];
  shirtSizes?: string[];
  pantSizes?: string[];
  noSize?: boolean;
  stock?: string;
}

interface CartEntry {
  product: StoreProduct;
  quantity: number;
  size?: string;
}

interface ProductStoreHomeProps {
  onBack: () => void;
  studentId: string;
  studentName: string;
  studentPhone?: string;
}

type BottomTab = 'home' | 'category' | 'cart' | 'winner' | 'orders';
type CategoryName = string;

const BANNER_SLIDES = [
  {
    id: 'lucky-winner',
    title: 'Lucky Winner - Premium T-Shirt FREE Offer',
    subtitle: 'All Time Offer • Sobar Jonno',
    image: premiumTshirtImg,
    alt: 'Lucky Winner Premium T-Shirt FREE Offer',
  },
  {
    id: 'order-3000',
    title: '3000 Taka Ekshathe Kinle - Premium T-Shirt FREE',
    subtitle: 'All Time Offer • Sobar Jonno',
    image: premiumTshirtImg,
    alt: '3000 Taka Order Premium T-Shirt FREE Offer',
  },
  {
    id: 'order-5-times',
    title: '5 Bar Order Korle - T-Shirt GIFT',
    subtitle: 'All Time Offer • Sobar Jonno',
    image: premiumTshirtImg,
    alt: '5 Bar Order T-Shirt Gift Offer',
  },
];

interface SubCatEntry {
  name: string;
  image: string;
}

interface StoreCatEntry {
  id: string;
  name: string;
  emoji: string;
  image: string;
  subcategories: SubCatEntry[];
}

const STORE_CATEGORIES: StoreCatEntry[] = [
  {
    id: 'electronics',
    name: 'Electronics',
    emoji: '⚡',
    image: techplusHubImg,
    subcategories: [
      { name: 'Computer & Gadgets', image: techplusHubImg },
      { name: 'Gadgets & Smart...', image: techplusHubImg },
      { name: 'Mobile & Accessories', image: techplusHubImg },
      { name: 'Gaming Console', image: techplusHubImg },
      { name: 'Smart Devices', image: techplusHubImg },
    ]
  },
  {
    id: 'boys_fashion',
    name: 'Boys Fashion / Cheleder Fashion 👦',
    emoji: '👦',
    image: premiumTshirtImg,
    subcategories: [
      { name: 'T-Shirt & Polo', image: premiumTshirtImg },
      { name: 'Shirt & Panjabi', image: premiumTshirtImg },
      { name: 'Pant & Jeans', image: premiumTshirtImg },
      { name: 'Hoodie & Jacket', image: premiumTshirtImg },
      { name: 'Shoes & Sneakers', image: premiumTshirtImg },
    ]
  },
  {
    id: 'girls_fashion',
    name: 'Girls Fashion / Meyeder Fashion 👧',
    emoji: '👧',
    image: premiumTshirtImg,
    subcategories: [
      { name: 'Saree & Three Piece', image: premiumTshirtImg },
      { name: 'Kurti & Tops', image: premiumTshirtImg },
      { name: 'Lehenga & Gown', image: premiumTshirtImg },
      { name: 'Hijab & Dupatta', image: premiumTshirtImg },
      { name: 'Shoes & Sandals', image: premiumTshirtImg },
      { name: 'Bag & Purse', image: premiumTshirtImg },
    ]
  },
  {
    id: 'cosmetics',
    name: 'Cosmetics / Beauty 💄',
    emoji: '💄',
    image: arganOilImg,
    subcategories: [
      { name: 'Skin Care - Face Wash, Cream, Serum', image: arganOilImg },
      { name: 'Makeup - Lipstick, Foundation, Eyeshadow', image: arganOilImg },
      { name: 'Hair Care - Shampoo, Oil, Argan Oil', image: arganOilImg },
      { name: 'Perfume & Body Spray', image: arganOilImg },
      { name: 'Nail & Beauty Tools', image: arganOilImg },
    ]
  },
  {
    id: 'daily',
    name: 'Daily & Groceries',
    emoji: '🛒',
    image: arganOilImg,
    subcategories: [
      { name: 'Fresh Rice & Lentils', image: arganOilImg },
      { name: 'Cooking Oils & Spices', image: arganOilImg },
      { name: 'Snacks & Biscuits', image: arganOilImg },
      { name: 'Beverages & Tea', image: arganOilImg },
    ]
  },
  {
    id: 'beauty_care',
    name: 'Beauty & Care',
    emoji: '✨',
    image: arganOilImg,
    subcategories: [
      { name: 'Facial Cleansers', image: arganOilImg },
      { name: 'Moisturizers & Lotions', image: arganOilImg },
      { name: 'Sunscreen & Protection', image: arganOilImg },
      { name: 'Face Masks & Scrubs', image: arganOilImg },
    ]
  },
  {
    id: 'baby_kids',
    name: 'Baby & Kids',
    emoji: '🧸',
    image: techplusHubImg,
    subcategories: [
      { name: 'Baby Diapers & Wipes', image: techplusHubImg },
      { name: 'Kids Clothing & Toys', image: techplusHubImg },
      { name: 'Baby Food & Formula', image: techplusHubImg },
      { name: 'Bath & Skin Care', image: techplusHubImg },
    ]
  },
  {
    id: 'safety',
    name: 'Safety & Security',
    emoji: '🛡️',
    image: techplusHubImg,
    subcategories: [
      { name: 'Security Cameras', image: techplusHubImg },
      { name: 'Smart Locks & Alarms', image: techplusHubImg },
      { name: 'First Aid Kits', image: techplusHubImg },
      { name: 'Fire Safety Equipment', image: techplusHubImg },
    ]
  },
  {
    id: 'gadgets',
    name: 'Gadgets & Smart',
    emoji: '⌚',
    image: techplusHubImg,
    subcategories: [
      { name: 'Smartwatches & Bands', image: techplusHubImg },
      { name: 'Wireless Earbuds', image: techplusHubImg },
      { name: 'Power Banks & Chargers', image: techplusHubImg },
      { name: 'Ring Lights & Stands', image: techplusHubImg },
    ]
  },
  {
    id: 'health',
    name: 'Health & Wellness',
    emoji: '💊',
    image: arganOilImg,
    subcategories: [
      { name: 'Vitamins & Supplements', image: arganOilImg },
      { name: 'Blood Pressure Monitors', image: arganOilImg },
      { name: 'Digital Thermometers', image: arganOilImg },
      { name: 'Fitness Equipment', image: arganOilImg },
    ]
  },
  {
    id: 'mobile',
    name: 'Mobile Accessories',
    emoji: '📱',
    image: techplusHubImg,
    subcategories: [
      { name: 'Phone Cases & Covers', image: techplusHubImg },
      { name: 'Tempered Glass & Protectors', image: techplusHubImg },
      { name: 'Fast Charging Cables', image: techplusHubImg },
      { name: 'Bluetooth Speakers', image: techplusHubImg },
    ]
  },
  {
    id: 'home',
    name: 'Home & Living',
    emoji: '🏠',
    image: premiumTshirtImg,
    subcategories: [
      { name: 'Bed Sheets & Pillows', image: premiumTshirtImg },
      { name: 'Kitchen Cookware', image: premiumTshirtImg },
      { name: 'LED Lights & Decor', image: premiumTshirtImg },
      { name: 'Storage Organizers', image: premiumTshirtImg },
    ]
  },
];

const TOP_SELLING_PRODUCTS: StoreProduct[] = [
  {
    id: 'techplus-hub',
    name: 'Techplus Hub',
    price: 850,
    oldPrice: 1200,
    rating: '4.8',
    soldText: '1.2k sold',
    category: 'Electronics',
    subtitle: 'Smart Tech',
    image: techplusHubImg,
    images: [techplusHubImg, techplusHubSideImg],
    sizes: [],
    noSize: true,
    description:
      'Techplus Hub hocche high-speed multiport USB-C & USB smart hub, ja laptop, mobile ebong workstation-er sathe ekdom smoothly kaj kore. Durable aluminum body, fast data transfer ebong plug-and-play support thakay daily study ba office kaj hoy aro easy. Quality check kore 100% authentic product delivery kora hoy.',
  },
  {
    id: 'argan-oil',
    name: 'Argan Oil',
    price: 620,
    oldPrice: 900,
    rating: '4.9',
    soldText: '890 sold',
    category: 'Beauty',
    subtitle: 'Beauty & Care',
    image: arganOilImg,
    images: [arganOilImg, arganOilCloseupImg],
    sizes: [],
    noSize: true,
    description:
      '100% pure cold-pressed Moroccan Argan Oil, ja hair fall komate ebong skin natural glow dhore rakhte sahajjo kore. Vitamin E ebong essential fatty acid-somriddho ei oil sticky na, druto absorb hoy. Hair care ebong daily skincare-er jonno ekdom best natural choice.',
  },
  {
    id: 'fashion-house-premium-tshirt',
    name: 'Fashion House - Premium T-Shirt',
    price: 450,
    oldPrice: 650,
    rating: '4.9',
    soldText: '2.5k sold',
    category: 'Fashion',
    subtitle: 'Boys Fashion',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    noSize: false,
    description: '100% Cotton premium comfort fit T-shirt for daily wear and stylish casual outings. Soft fabric and durable print.',
  },
  {
    id: 'fashion-house-stylish-hoodie',
    name: 'Fashion House - Stylish Hoodie',
    price: 950,
    oldPrice: 1350,
    rating: '4.8',
    soldText: '1.8k sold',
    category: 'Fashion',
    subtitle: 'Boys & Girls Fashion',
    image: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    noSize: false,
    description: 'Warm, cozy fleece stylish hoodie designed for winter comfort and modern streetwear fashion style.',
  },
  {
    id: 'fun-mall-smart-watch-pro',
    name: 'Fun Mall - Smart Watch Pro',
    price: 1850,
    oldPrice: 2500,
    rating: '4.9',
    soldText: '3.1k sold',
    category: 'Electronics',
    subtitle: 'Smart Tech',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'],
    sizes: [],
    noSize: true,
    description: 'Advanced fitness tracking, heart rate monitor, Bluetooth calling, and crisp AMOLED touchscreen display.',
  },
  {
    id: 'fun-mall-wireless-earbuds',
    name: 'Fun Mall - Wireless Earbuds',
    price: 1250,
    oldPrice: 1800,
    rating: '4.7',
    soldText: '2.2k sold',
    category: 'Electronics',
    subtitle: 'Audio Gadgets',
    image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80'],
    sizes: [],
    noSize: true,
    description: 'Deep bass, crystal clear stereo sound, active noise cancellation, and long-lasting charging case battery.',
  },
  {
    id: 'beauty-vitamin-c-serum',
    name: 'Beauty - Vitamin C Face Serum',
    price: 780,
    oldPrice: 1100,
    rating: '4.8',
    soldText: '1.5k sold',
    category: 'Beauty',
    subtitle: 'Skin Care',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80'],
    sizes: [],
    noSize: true,
    description: 'Brightening Vitamin C serum with hyaluronic acid for radiant, glowing, and youthful skin texture.',
  },
  {
    id: 'beauty-matte-lipstick-set',
    name: 'Beauty - Matte Lipstick Set (6pcs)',
    price: 680,
    oldPrice: 950,
    rating: '4.9',
    soldText: '980 sold',
    category: 'Beauty',
    subtitle: 'Makeup',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=600&q=80'],
    sizes: [],
    noSize: true,
    description: 'Long-lasting waterproof velvet matte liquid lipstick set featuring 6 gorgeous trendy shades.',
  },
  {
    id: 'home-premium-coffee-mug-set',
    name: 'Home - Premium Coffee Mug Set',
    price: 550,
    oldPrice: 800,
    rating: '4.7',
    soldText: '1.1k sold',
    category: 'Furniture',
    subtitle: 'Home & Living',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80'],
    sizes: [],
    noSize: true,
    description: 'Elegant ceramic coffee mugs set with comfortable handle, microwave and dishwasher safe.',
  },
  {
    id: 'toys-kids-remote-car',
    name: 'Toys - Kids Remote Car',
    price: 1450,
    oldPrice: 1950,
    rating: '4.8',
    soldText: '760 sold',
    category: 'Toys',
    subtitle: 'Kids Toys',
    image: 'https://images.unsplash.com/photo-1594787318289-c2935ccc9e79?auto=format&fit=crop&w=600&q=80',
    images: ['https://images.unsplash.com/photo-1594787318289-c2935ccc9e79?auto=format&fit=crop&w=600&q=80'],
    sizes: [],
    noSize: true,
    description: 'High-speed rechargeable RC stunt car with LED lights and durable shock-proof rubber tires.',
  },
];

export const ProductStoreHome: React.FC<ProductStoreHomeProps> = ({
  onBack,
  studentId,
  studentName,
  studentPhone,
}) => {
  const [activeTab, setActiveTab] = useState<BottomTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryName | null>(null);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedProductForDetails, setSelectedProductForDetails] = useState<StoreProduct | null>(null);
  const [initialDetailSizeError, setInitialDetailSizeError] = useState<string | null>(null);
  const [selectedProductForDelivery, setSelectedProductForDelivery] = useState<StoreProduct | null>(null);
  const [selectedProductForDeliveryInfo, setSelectedProductForDeliveryInfo] = useState<StoreProduct | null>(null);
  const [selectedProductForPay, setSelectedProductForPay] = useState<StoreProduct | null>(null);
  const [selectedOrderMeta, setSelectedOrderMeta] = useState<{ quantity: number; size?: string } | null>(null);
  const [checkoutCartEntries, setCheckoutCartEntries] = useState<CartEntry[] | null>(null);
  const [checkoutAddressDetails, setCheckoutAddressDetails] = useState<AddressDetailsPayload | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderData | null>(null);
  const [bannerStep, setBannerStep] = useState(0);
  const [bannerAnimate, setBannerAnimate] = useState(true);
  const [ordersSearchQuery, setOrdersSearchQuery] = useState('');
  const [trackingOrder, setTrackingOrder] = useState<OuterStoreOrder | null>(null);
  const [detailsOrder, setDetailsOrder] = useState<OuterStoreOrder | null>(null);
  const [selectedCatId, setSelectedCatId] = useState<string>('electronics');
  const [selectedSubCategoryFilter, setSelectedSubCategoryFilter] = useState<string | null>(null);
  const [storeBanners, setStoreBanners] = useState<StoreBannerConfig[]>(() => getStoreBanners());
  const [popularCategories, setPopularCategories] = useState<PopularCategoryConfig[]>(() =>
    getPopularCategories()
  );

  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryAreasConfig>(() =>
    getDeliveryAreasConfig()
  );

  // OUTER Store Visual Photo / Facebook Screenshot Scanner State
  const scannerCameraInputRef = useRef<HTMLInputElement | null>(null);
  const scannerGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const isScanningRef = useRef<boolean>(false);
  const [isScannerOptionsOpen, setIsScannerOptionsOpen] = useState(false);
  const [scannerPreviewUrl, setScannerPreviewUrl] = useState<string>('');
  const [scannerMatchedProducts, setScannerMatchedProducts] = useState<StoreProduct[]>([]);
  const [scannerNoMatchOpen, setScannerNoMatchOpen] = useState(false);
  const [scannerReason, setScannerReason] = useState<string>('');
  const storeHomeScrollYRef = useRef<number>(0);
  const shouldRestoreStoreScrollRef = useRef<boolean>(false);

  const isStoreRootVisible =
    activeTab === 'home' &&
    !selectedCategory &&
    !selectedProductForDetails &&
    !selectedProductForDelivery &&
    !selectedProductForDeliveryInfo &&
    !selectedProductForPay &&
    !confirmedOrder &&
    !trackingOrder &&
    !detailsOrder;

  useEffect(() => {
    if (!isStoreRootVisible) return;
    if (shouldRestoreStoreScrollRef.current) {
      shouldRestoreStoreScrollRef.current = false;
      const savedY = storeHomeScrollYRef.current;
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'auto' });
      });
    }
    const onScroll = () => {
      if (shouldRestoreStoreScrollRef.current) return;
      storeHomeScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isStoreRootVisible]);

  usePhoneBackLayer(
    'outer-store-tab',
    activeTab !== 'home',
    () => {
      shouldRestoreStoreScrollRef.current = true;
      setActiveTab('home');
    },
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'outer-store-category',
    Boolean(selectedCategory),
    () => {
      shouldRestoreStoreScrollRef.current = true;
      setSelectedCategory(null);
    },
    BACK_PRIORITY.SUB_SCREEN + 1
  );

  usePhoneBackLayer(
    'outer-store-order-details',
    Boolean(detailsOrder),
    () => setDetailsOrder(null),
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'outer-store-track-order',
    Boolean(trackingOrder),
    () => setTrackingOrder(null),
    BACK_PRIORITY.DETAIL + 1
  );

  usePhoneBackLayer(
    'outer-store-product-details',
    Boolean(selectedProductForDetails),
    () => {
      shouldRestoreStoreScrollRef.current = true;
      setInitialDetailSizeError(null);
      setSelectedProductForDetails(null);
    },
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'outer-store-delivery-address',
    Boolean(selectedProductForDelivery),
    () => setSelectedProductForDelivery(null),
    BACK_PRIORITY.CHECKOUT
  );

  usePhoneBackLayer(
    'outer-store-delivery-advance',
    Boolean(selectedProductForDeliveryInfo),
    () => setSelectedProductForDeliveryInfo(null),
    BACK_PRIORITY.CHECKOUT + 2
  );

  usePhoneBackLayer(
    'outer-store-pay',
    Boolean(selectedProductForPay && checkoutAddressDetails),
    () => setSelectedProductForPay(null),
    BACK_PRIORITY.CHECKOUT + 4
  );

  usePhoneBackLayer(
    'outer-store-confirmed',
    Boolean(confirmedOrder),
    () => {
      shouldRestoreStoreScrollRef.current = true;
      setConfirmedOrder(null);
      setSelectedProductForPay(null);
      setSelectedProductForDeliveryInfo(null);
      setSelectedProductForDelivery(null);
      setSelectedProductForDetails(null);
      setCheckoutAddressDetails(null);
      setActiveTab('home');
    },
    BACK_PRIORITY.CHECKOUT + 6
  );

  usePhoneBackLayer(
    'outer-store-scanner-options',
    isScannerOptionsOpen,
    () => setIsScannerOptionsOpen(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'outer-store-scanner-matched',
    scannerMatchedProducts.length > 0,
    () => setScannerMatchedProducts([]),
    BACK_PRIORITY.MODAL + 1
  );

  usePhoneBackLayer(
    'outer-store-scanner-nomatch',
    scannerNoMatchOpen,
    () => setScannerNoMatchOpen(false),
    BACK_PRIORITY.MODAL + 2
  );

  const mapBairerToStoreProducts = (): StoreProduct[] => {
    return getBairerProducts()
      .filter((p) => p && p.isVisible !== false)
      .map((p): StoreProduct => {
        const catRaw = String(p.category || 'Fashion');
        const catLower = catRaw.toLowerCase();
        let mappedCat: StoreProduct['category'] = 'Fashion';
        if (catLower.includes('elec') || catLower.includes('tech')) mappedCat = 'Electronics';
        else if (catLower.includes('beauty') || catLower.includes('perfume')) mappedCat = 'Beauty';
        else if (catLower.includes('toy')) mappedCat = 'Toys';
        else if (catLower.includes('furn')) mappedCat = 'Furniture';
        else if (catLower.includes('health')) mappedCat = 'Health';

        const imgs =
          Array.isArray(p.images) && p.images.length > 0
            ? p.images
            : p.image
            ? [p.image]
            : [premiumTshirtImg];
        const stockNum = parseNumericStock(p.stock);
        const out = isProductOutOfStock(p);
        const stockLabel = out
          ? 'Out of Stock'
          : stockNum !== null
          ? `Stock: ${stockNum}/${p.totalStock || stockNum} Live`
          : p.stock || 'In Stock';

        return {
          id: String(p.id),
          name: String(p.name || 'Product'),
          price: Number(p.price) || 0,
          oldPrice: Number(p.oldPrice) || Number(p.price) || 0,
          rating: String(p.rating || '4.8'),
          soldText: stockLabel,
          category: mappedCat,
          subtitle: catRaw,
          image: imgs[0],
          images: imgs,
          description: String(
            p.description || `${p.name} - Quality checked product from FUN CLUB Outer Store.`
          ),
          sizeType: p.sizeType,
          sizes: Array.isArray(p.sizes) ? p.sizes : undefined,
          shirtSizes: Array.isArray(p.shirtSizes) ? p.shirtSizes : undefined,
          pantSizes: Array.isArray(p.pantSizes) ? p.pantSizes : undefined,
          noSize: p.noSize === true,
          stock: stockLabel,
        };
      });
  };

  const [bairerStoredProducts, setBairerStoredProducts] = useState<StoreProduct[]>(() =>
    mapBairerToStoreProducts()
  );
  const [storedOrders, setStoredOrders] = useState<OuterStoreOrder[]>(() => getOuterStoreOrders());

  useEffect(() => {
    recordStoreVisit();
  }, []);

  useEffect(() => {
    const syncBairerProducts = () => setBairerStoredProducts(mapBairerToStoreProducts());
    const syncBanners = () => setStoreBanners(getStoreBanners());
    const syncCats = () => setPopularCategories(getPopularCategories());
    const syncAreas = () => setDeliveryAreas(getDeliveryAreasConfig());
    const syncOrders = () => {
      const fresh = getOuterStoreOrders();
      setStoredOrders(fresh);
      setTrackingOrder((prev) =>
        prev ? fresh.find((o) => o.orderId === prev.orderId) || prev : null
      );
      setDetailsOrder((prev) =>
        prev ? fresh.find((o) => o.orderId === prev.orderId) || prev : null
      );
    };
    const syncAll = () => {
      syncBairerProducts();
      syncBanners();
      syncCats();
      syncAreas();
      syncOrders();
    };
    const unsubFirestoreProducts = subscribeToOuterStoreProducts(() => {
      syncBairerProducts();
    });
    void syncOuterStoreOrdersFromFirestore().then(() => {
      syncOrders();
    });
    window.addEventListener('storage', syncAll);
    window.addEventListener(OUTER_STORE_EVENTS.PRODUCTS, syncBairerProducts);
    window.addEventListener(OUTER_STORE_EVENTS.BANNERS, syncBanners);
    window.addEventListener(OUTER_STORE_EVENTS.CATEGORIES, syncCats);
    window.addEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    window.addEventListener(OUTER_STORE_EVENTS.ORDERS, syncOrders);
    return () => {
      unsubFirestoreProducts();
      window.removeEventListener('storage', syncAll);
      window.removeEventListener(OUTER_STORE_EVENTS.PRODUCTS, syncBairerProducts);
      window.removeEventListener(OUTER_STORE_EVENTS.BANNERS, syncBanners);
      window.removeEventListener(OUTER_STORE_EVENTS.CATEGORIES, syncCats);
      window.removeEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      window.removeEventListener(OUTER_STORE_EVENTS.ORDERS, syncOrders);
    };
  }, []);

  const filteredOrders = storedOrders.filter((o: any) => {
    const q = ordersSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.orderId || '').toLowerCase().includes(q) ||
      String(o.mobileNumber || '').toLowerCase().includes(q) ||
      String(o.trxId || '').toLowerCase().includes(q)
    );
  });

  const bannerTouchStartXRef = useRef<number | null>(null);
  const bannerPausedUntilRef = useRef<number>(0);
  const categoriesSectionRef = useRef<HTMLElement | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  const openScannerModal = () => {
    playSound('click');
    setScannerNoMatchOpen(false);
    setScannerMatchedProducts([]);
    if (scannerCameraInputRef.current) scannerCameraInputRef.current.value = '';
    if (scannerGalleryInputRef.current) scannerGalleryInputRef.current.value = '';
    setIsScannerOptionsOpen(true);
  };

  const handleScannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isScanningRef.current) return;

    isScanningRef.current = true;
    playSound('click');
    setIsScannerOptionsOpen(false);
    setScannerNoMatchOpen(false);
    setScannerMatchedProducts([]);
    setScannerReason('');

    const instantPreviewUrl = URL.createObjectURL(file);
    setScannerPreviewUrl(instantPreviewUrl);

    try {
      const result = await matchOuterStoreProductByImage(
        file,
        combinedProducts.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.subtitle || p.category,
          image: p.image,
          images: p.images,
        }))
      );

      if (result.previewDataUrl) {
        setScannerPreviewUrl(result.previewDataUrl);
      }

      const matchedList = result.matchedIds
        .map((id) => combinedProducts.find((p) => p.id === id))
        .filter((p): p is StoreProduct => Boolean(p));

      if (matchedList.length > 0) {
        playSound('coin');
        setScannerReason(result.reason || '');
        setScannerMatchedProducts(matchedList);
      } else {
        setScannerNoMatchOpen(true);
      }
    } catch {
      setScannerNoMatchOpen(true);
    } finally {
      isScanningRef.current = false;
      URL.revokeObjectURL(instantPreviewUrl);
    }
  };

  const activeStoreBanners: StoreBannerConfig[] = (() => {
    const enabled = storeBanners.filter((b) => b.active !== false);
    if (enabled.length > 0) return enabled;
    return storeBanners.length > 0 ? storeBanners : BANNER_SLIDES;
  })();

  // Seamless forward-only auto-slide every 3s: Banner 1 -> Banner 2 -> Banner 3 -> Banner 1 (never reverses)
  useEffect(() => {
    if (activeTab !== 'home' && activeTab !== 'category') return;
    if (activeStoreBanners.length <= 1) return;

    const intervalId = window.setInterval(() => {
      if (Date.now() < bannerPausedUntilRef.current) return;
      setBannerAnimate(true);
      setBannerStep((prev) => (prev >= activeStoreBanners.length ? 1 : prev + 1));
    }, 3000);

    return () => window.clearInterval(intervalId);
  }, [activeTab, activeStoreBanners.length]);

  const handleBannerTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== 'transform') return;
    if (bannerStep >= activeStoreBanners.length) {
      setBannerAnimate(false);
      setBannerStep(0);
    }
  };

  const pauseBannerAutoScroll = (ms = 4500) => {
    bannerPausedUntilRef.current = Date.now() + ms;
  };

  const scrollToBannerSlide = (idx: number) => {
    pauseBannerAutoScroll(4500);
    setBannerAnimate(true);
    setBannerStep(idx);
  };

  const handleBannerTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    bannerTouchStartXRef.current = e.touches[0]?.clientX ?? null;
    pauseBannerAutoScroll(4500);
  };

  const handleBannerTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (bannerTouchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? bannerTouchStartXRef.current;
    const diff = bannerTouchStartXRef.current - endX;
    bannerTouchStartXRef.current = null;
    if (Math.abs(diff) > 36) {
      setBannerAnimate(true);
      if (diff > 0) {
        setBannerStep((prev) => (prev >= activeStoreBanners.length ? 1 : prev + 1));
      } else {
        setBannerStep((prev) => (prev <= 0 ? activeStoreBanners.length - 1 : prev - 1));
      }
    }
  };

  const handleAddToCart = (product: StoreProduct, qty = 1, size?: string) => {
    if (productRequiresSize(product) && !size) {
      playSound('click');
      const msg =
        getProductSizeType(product) === 'combo'
          ? 'Please select Shirt Size and Pant Size'
          : 'Please select size';
      setInitialDetailSizeError(msg);
      setConfirmedOrder(null);
      setSelectedProductForPay(null);
      setSelectedProductForDelivery(null);
      setSelectedProductForDetails(product);
      showToast(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    playSound('coin');
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) => c.product.id === product.id && (c.size || '') === (size || '')
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { product, quantity: qty, size }];
    });
    showToast(
      `${product.name}${size ? ` (Size: ${size})` : ''}${qty > 1 ? ` (${qty}x)` : ''} added to cart`
    );
  };

  const handleUpdateQty = (id: string, size: string | undefined, delta: number) => {
    playSound('click');
    setCart((prev) =>
      prev
        .map((c) =>
          c.product.id === id && (c.size || '') === (size || '')
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveFromCart = (id: string, size?: string) => {
    playSound('click');
    setCart((prev) =>
      prev.filter((c) => !(c.product.id === id && (c.size || '') === (size || '')))
    );
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const combinedProducts = [
    ...bairerStoredProducts,
    ...TOP_SELLING_PRODUCTS.filter((tp) => !bairerStoredProducts.some((bp) => bp.id === tp.id)),
  ];

  useEffect(() => {
    prewarmOuterStoreVisualCatalog(
      combinedProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.subtitle || p.category,
        image: p.image,
        images: p.images,
      }))
    );
  }, [bairerStoredProducts]);

  const filteredProducts = combinedProducts.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.subtitle.toLowerCase().includes(q);

    const matchesCategory =
      !selectedCategory ||
      p.category === selectedCategory ||
      (selectedCategory === 'Health' && p.id === 'argan-oil');

    return matchesSearch && matchesCategory;
  });

  const handleOpenProductDetails = (product: StoreProduct) => {
    playSound('click');
    if (isStoreRootVisible) {
      storeHomeScrollYRef.current =
        window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    }
    recordProductView(product.id, product.name);
    setInitialDetailSizeError(null);
    setConfirmedOrder(null);
    setSelectedProductForPay(null);
    setSelectedProductForDeliveryInfo(null);
    setSelectedProductForDelivery(null);
    setSelectedProductForDetails(product);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleProceedToDelivery = (product: StoreProduct, qty: number, size?: string) => {
    playSound('click');
    setCheckoutCartEntries(null);
    setSelectedOrderMeta({ quantity: Math.max(1, qty || 1), size });
    setConfirmedOrder(null);
    setSelectedProductForPay(null);
    setSelectedProductForDeliveryInfo(null);
    setSelectedProductForDetails(product);
    setSelectedProductForDelivery(product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCheckoutCart = () => {
    if (cart.length === 0) return;
    playSound('click');
    const first = cart[0];
    setCheckoutCartEntries([...cart]);
    setSelectedOrderMeta({ quantity: first.quantity, size: first.size });
    setConfirmedOrder(null);
    setSelectedProductForPay(null);
    setSelectedProductForDeliveryInfo(null);
    setSelectedProductForDetails(null);
    setSelectedProductForDelivery(first.product);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectBottomTab = (tab: BottomTab) => {
    playSound('click');
    setConfirmedOrder(null);
    setSelectedProductForPay(null);
    setSelectedProductForDeliveryInfo(null);
    setSelectedProductForDelivery(null);
    setSelectedProductForDetails(null);
    setActiveTab(tab);
    if (tab === 'category') {
      setTimeout(() => {
        categoriesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      className={`min-h-screen bg-[#FFF8E7] text-[#1C241E] flex flex-col ${
        selectedProductForDelivery || selectedProductForDeliveryInfo || selectedProductForPay || trackingOrder
          ? 'pb-0'
          : 'pb-24'
      }`}
      style={{ fontFamily: "'Plus Jakarta Sans', 'Hind Siliguri', sans-serif" }}
    >
      {/* Subtle Cart Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 px-4 py-2.5 rounded-xl bg-[#15803D] text-[#FFF8E7] text-xs font-semibold shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {trackingOrder ? (
        <TrackOrderView
          order={trackingOrder}
          onBack={() => {
            setTrackingOrder(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onViewDetails={() => {
            const ord = trackingOrder;
            setTrackingOrder(null);
            setActiveTab('orders');
            setDetailsOrder(ord);
          }}
        />
      ) : confirmedOrder ? (
        <OrderConfirmedView
          order={confirmedOrder}
          onTrackOrder={() => {
            const latestOrders = getOuterStoreOrders();
            const found =
              latestOrders.find((o) => o.orderId === confirmedOrder.orderId) ||
              ({
                orderId: confirmedOrder.orderId,
                product: confirmedOrder.product,
                quantity: confirmedOrder.quantity || 1,
                size: confirmedOrder.size,
                trxId: confirmedOrder.trxId,
                mobileNumber: confirmedOrder.mobileNumber,
                customerName: confirmedOrder.customerName || studentName || 'Guest Shopper',
                address: confirmedOrder.customerAddress,
                deliveryCharge:
                  typeof confirmedOrder.deliveryCharge === 'number'
                    ? confirmedOrder.deliveryCharge
                    : deliveryAreas.area1Charge,
                deliveryArea: confirmedOrder.deliveryArea || deliveryAreas.area1Name,
                paymentMethod: confirmedOrder.paymentMethod,
                paymentType: confirmedOrder.paymentType || 'Cash on Delivery',
                status: 'Pending',
                createdAt: new Date().toISOString(),
              } as OuterStoreOrder);
            setConfirmedOrder(null);
            setSelectedProductForPay(null);
            setSelectedProductForDeliveryInfo(null);
            setSelectedProductForDelivery(null);
            setSelectedProductForDetails(null);
            setCheckoutAddressDetails(null);
            setActiveTab('orders');
            setTrackingOrder(found);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onBackToHome={() => {
            setConfirmedOrder(null);
            setSelectedProductForPay(null);
            setSelectedProductForDeliveryInfo(null);
            setSelectedProductForDelivery(null);
            setSelectedProductForDetails(null);
            setCheckoutAddressDetails(null);
            setActiveTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : selectedProductForPay && checkoutAddressDetails ? (
        <PayDeliveryChargeView
          product={selectedProductForPay}
          items={
            checkoutCartEntries && checkoutCartEntries.length > 0
              ? checkoutCartEntries.map((entry) => ({
                  product: entry.product,
                  quantity: Math.max(1, entry.quantity || 1),
                  size: entry.size,
                }))
              : [
                  {
                    product: selectedProductForPay,
                    quantity: Math.max(1, selectedOrderMeta?.quantity || 1),
                    size: selectedOrderMeta?.size,
                  },
                ]
          }
          addressDetails={checkoutAddressDetails}
          size={selectedOrderMeta?.size}
          quantity={selectedOrderMeta?.quantity || 1}
          onBack={() => {
            setSelectedProductForPay(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onConfirmOrder={({
            paymentMethod,
            trxId,
            mobileNumber,
            deliveryArea,
            deliveryCharge,
            screenshotName,
            screenshotDataUrl,
          }) => {
            const nowLabel = formatOrderTimelineTime();
            const orderQty = Math.max(1, selectedOrderMeta?.quantity || 1);
            const orderSize = selectedOrderMeta?.size;
            const orderId = generateNextOrderNumber();
            const deliveryFee =
              typeof deliveryCharge === 'number' ? deliveryCharge : deliveryAreas.area1Charge;
            const resolvedDeliveryArea = deliveryArea || deliveryAreas.area1Name;
            const customerDisplayName =
              checkoutAddressDetails.customerName || studentName || 'Guest Shopper';
            const customerDisplayPhone =
              checkoutAddressDetails.customerPhone || mobileNumber;
            const customerDisplayAddress = checkoutAddressDetails.address || '';

            const orderedItems: AddressCheckoutItem[] =
              checkoutCartEntries && checkoutCartEntries.length > 0
                ? checkoutCartEntries.map((entry) => ({
                    product: entry.product,
                    quantity: Math.max(1, entry.quantity || 1),
                    size: entry.size,
                  }))
                : [
                    {
                      product: selectedProductForPay,
                      quantity: orderQty,
                      size: orderSize,
                    },
                  ];

            const resolvedPaymentType: 'Cash on Delivery' | 'Advance Paid' =
              checkoutAddressDetails.paymentType || 'Cash on Delivery';

            const createdOrders: OuterStoreOrder[] = orderedItems.map((entry, idx) => ({
              orderId: idx === 0 ? orderId : `${orderId}-${idx + 1}`,
              product: entry.product,
              quantity: entry.quantity,
              size: entry.size,
              trxId,
              mobileNumber: mobileNumber || customerDisplayPhone,
              customerName: customerDisplayName,
              address: customerDisplayAddress,
              deliveryCharge: deliveryFee,
              deliveryArea: resolvedDeliveryArea,
              area: resolvedDeliveryArea,
              paymentMethod,
              paymentType: resolvedPaymentType,
              status: 'Pending',
              createdAt: new Date().toISOString(),
              ...(screenshotName ? { screenshotName } : {}),
              ...(screenshotDataUrl ? { screenshotDataUrl } : {}),
              timeline: {
                confirmed: false,
                confirmedAt: 'Pending',
                payment: true,
                paymentAt: nowLabel,
                shipment: false,
                shipmentAt: 'Pending',
              },
            }));

            setConfirmedOrder({
              orderId,
              product: selectedProductForPay,
              items: orderedItems,
              size: orderSize,
              quantity: orderQty,
              customerName: customerDisplayName,
              customerPhone: customerDisplayPhone,
              customerAddress: customerDisplayAddress,
              deliveryArea: resolvedDeliveryArea,
              deliveryCharge: deliveryFee,
              paymentMethod,
              paymentType: resolvedPaymentType,
              trxId,
              mobileNumber: mobileNumber || customerDisplayPhone,
            });

            try {
              const existing = getOuterStoreOrders();
              saveOuterStoreOrders([...createdOrders, ...existing]);
            } catch (e) {}

            // Clear cart if order came from Cart Checkout
            if (checkoutCartEntries && checkoutCartEntries.length > 0) {
              setCart([]);
              setCheckoutCartEntries(null);
            }

            setSelectedProductForPay(null);
            setSelectedProductForDeliveryInfo(null);
            setSelectedProductForDelivery(null);
            setSelectedProductForDetails(null);
            setCheckoutAddressDetails(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : selectedProductForDeliveryInfo ? (
        <DeliveryAdvanceChargeView
          product={selectedProductForDeliveryInfo}
          onBack={() => {
            setSelectedProductForDeliveryInfo(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onPayDeliveryCharge={() => {
            setSelectedProductForPay(selectedProductForDeliveryInfo);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : selectedProductForDelivery ? (
        <AddressPageView
          items={
            checkoutCartEntries && checkoutCartEntries.length > 0
              ? checkoutCartEntries.map((entry) => ({
                  product: entry.product,
                  quantity: Math.max(1, entry.quantity || 1),
                  size: entry.size,
                }))
              : [
                  {
                    product: selectedProductForDelivery,
                    quantity: Math.max(1, selectedOrderMeta?.quantity || 1),
                    size: selectedOrderMeta?.size,
                  },
                ]
          }
          initialData={
            checkoutAddressDetails || {
              customerName: studentName && studentName !== 'Guest' ? studentName : '',
              customerPhone: studentPhone || '',
            }
          }
          onBack={() => {
            setSelectedProductForDelivery(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onConfirmAddress={(addrPayload) => {
            setCheckoutAddressDetails(addrPayload);
            setSelectedProductForDeliveryInfo(selectedProductForDelivery);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : selectedProductForDetails ? (
        <ProductDetailsView
          key={selectedProductForDetails.id}
          product={selectedProductForDetails}
          initialSizeError={initialDetailSizeError}
          allProducts={mapBairerToStoreProducts()}
          onBack={() => {
            shouldRestoreStoreScrollRef.current = true;
            setInitialDetailSizeError(null);
            setSelectedProductForDetails(null);
          }}
          onAddToCart={(prod, qty, size) => handleAddToCart(prod, qty, size)}
          onBuyNow={handleProceedToDelivery}
          onSelectProduct={(prod) => {
            setSelectedProductForDetails(prod);
            setInitialDetailSizeError(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <>
          {/* TOP BAR: Back + FUN CLUB Logo + Search Bar */}
          <header className="sticky top-0 z-40 bg-[#FFF8E7]/95 backdrop-blur-md border-b border-[#E9DFC6]">
            <div className="max-w-5xl mx-auto px-3 sm:px-4 py-3 flex items-center gap-2.5 sm:gap-5">
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    onBack();
                  }}
                  aria-label="Back to Home"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#E6DEC8] hover:border-[#15803D] text-[#1C241E] flex items-center justify-center transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectBottomTab('home')}
                  className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#15803D] text-[#FFF8E7] flex items-center justify-center font-extrabold text-xs sm:text-sm shadow-sm">
                    FC
                  </div>
                  <span
                    className="text-base sm:text-xl font-extrabold tracking-tight text-[#15803D] whitespace-nowrap"
                    style={{ fontFamily: "'Outfit', sans-serif" }}
                  >
                    FUN CLUB
                  </span>
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative flex-1 min-w-0 flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#6B7264] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (activeTab !== 'home' && activeTab !== 'category') {
                        setActiveTab('home');
                      }
                    }}
                    placeholder="Search for category, product..."
                    aria-label="Search for category, product"
                    className="w-full h-10 sm:h-11 pl-9 pr-8 rounded-xl bg-white border border-[#E4DAC0] focus:border-[#15803D] focus:outline-none text-xs sm:text-sm text-[#1C241E] placeholder:text-[#7A8273] shadow-xs transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-[#FFF8E7] text-[#6B7264] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Scan Icon Button (Active Image / Facebook Screenshot Search) */}
                <button
                  type="button"
                  onClick={openScannerModal}
                  aria-label="Scan Product or Upload Screenshot"
                  title="Camera / Screenshot Scan"
                  className="w-10 h-10 sm:h-11 px-2.5 rounded-xl bg-white border border-[#E4DAC0] hover:border-[#15803D] hover:bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0 cursor-pointer transition active:scale-95"
                >
                  <Scan className="w-4 h-4" />
                </button>

                {/* Green Search Button */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    showToast(`Searching for "${searchQuery || 'all'}"`);
                  }}
                  aria-label="Search button"
                  className="h-10 sm:h-11 px-3.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
                >
                  <Search className="w-4 h-4" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </div>
            </div>
          </header>

          {/* MAIN CONTENT */}
          <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 pt-4 sm:pt-5 space-y-5">
        {activeTab === 'category' ? (
          /* CODE 7 - CATEGORY PAGE FULL */
          <div className="flex gap-3 sm:gap-4 items-start pb-6">
            {/* BAM DIKE: Chikon Sidebar - Category List - Upor theke niche scroll hobe */}
            <aside className="w-36 sm:w-48 shrink-0 overflow-y-auto max-h-[calc(100vh-140px)] space-y-1.5 pr-1 border-r border-[#E6DEC8]">
              {STORE_CATEGORIES.map((cat) => {
                const isActive = selectedCatId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedCatId(cat.id);
                      setSelectedSubCategoryFilter(null);
                    }}
                    className={`w-full flex items-center gap-2 p-2 sm:p-2.5 rounded-xl text-left transition cursor-pointer ${
                      isActive
                        ? 'bg-[#15803D] text-white font-bold shadow-sm'
                        : 'bg-white text-[#1C241E] hover:bg-[#FFF8E7] border border-[#E6DEC8]'
                    }`}
                  >
                    <img
                      src={cat.image}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover shrink-0 border border-white/40 shadow-xs"
                    />
                    <span className="text-xs sm:text-sm font-semibold truncate leading-tight">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* DAN DIKE: Boro Jayga - Sub-Category Grid or Product List */}
            <div className="flex-1 overflow-y-auto max-h-[calc(100vh-140px)] space-y-4 pl-1 sm:pl-2">
              {selectedSubCategoryFilter ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-white border border-[#E6DEC8] p-3.5 rounded-2xl">
                    <h3 className="text-sm sm:text-base font-extrabold text-[#15803D]">
                      Sub-Category: {selectedSubCategoryFilter}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedSubCategoryFilter(null)}
                      className="px-3 py-1.5 rounded-xl bg-[#FFF8E7] hover:bg-[#FDF2D6] border border-[#E6DEC8] text-[#15803D] text-xs font-bold transition cursor-pointer"
                    >
                      ← Back to Sub-Categories
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {combinedProducts.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => handleOpenProductDetails(product)}
                        className="rounded-2xl bg-white border border-[#E6DEC8] p-4 flex gap-4 items-center hover:border-[#15803D] cursor-pointer transition shadow-xs"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 rounded-xl object-cover border border-[#E6DEC8]"
                        />
                        <div className="space-y-1 min-w-0">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#15803D]/10 text-[#15803D]">
                            {selectedSubCategoryFilter}
                          </span>
                          <h4 className="text-sm font-bold text-[#1C241E] truncate">{product.name}</h4>
                          <div className="flex items-baseline gap-2">
                            <span className="text-xs font-extrabold text-[#15803D]">৳{product.price.toLocaleString()}</span>
                            <span className="text-[11px] text-[#8C9486] line-through">৳{product.oldPrice.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="bg-[#F0FDF4] border border-[#DCFCE7] rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-[#15803D]">
                        {STORE_CATEGORIES.find(c => c.id === selectedCatId)?.name || 'Category'}
                      </h3>
                      <p className="text-xs text-[#6B7264]">Select a sub-category to view products</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {(STORE_CATEGORIES.find(c => c.id === selectedCatId)?.subcategories || []).map((sub, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          playSound('click');
                          setSelectedSubCategoryFilter(sub.name);
                        }}
                        className="rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] p-3.5 sm:p-4 flex flex-col items-center text-center gap-2.5 hover:border-[#15803D] cursor-pointer transition shadow-xs group"
                      >
                        <img
                          src={sub.image}
                          alt={sub.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-[#15803D]/30 group-hover:scale-105 transition shadow-sm"
                        />
                        <span className="text-xs sm:text-sm font-bold text-[#1C241E] group-hover:text-[#15803D] transition line-clamp-2">
                          {sub.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'home' && (
          <>
            {/* RED + GOLD ORNATE INFINITE FORWARD BANNER (1 -> 2 -> 3 -> 1, never reverses) */}
            <section aria-label="Featured T-Shirt Offers" className="space-y-2">
              <div
                onTouchStart={handleBannerTouchStart}
                onTouchEnd={handleBannerTouchEnd}
                onMouseEnter={() => pauseBannerAutoScroll(4500)}
                onMouseLeave={() => pauseBannerAutoScroll(1200)}
                className="overflow-hidden rounded-2xl"
              >
                <div
                  onTransitionEnd={handleBannerTransitionEnd}
                  style={{
                    transform: `translateX(-${bannerStep * 100}%)`,
                    transition: bannerAnimate
                      ? 'transform 550ms cubic-bezier(0.22, 1, 0.36, 1)'
                      : 'none',
                  }}
                  className="flex will-change-transform"
                >
                  {[
                    ...activeStoreBanners,
                    activeStoreBanners[0],
                  ].map((slide, slideIdx) => (
                    <div key={`${slide.id}-${slideIdx}`} className="min-w-full w-full shrink-0">
                      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#7F1D1D] border-2 border-[#D4AF37] px-4 py-4 sm:px-7 sm:py-6 shadow-md">
                        {/* Ornate Inner Gold Filigree Frame */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1.5 sm:inset-2 rounded-xl border border-[#FDE047]/50"
                        />
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 60 60"
                          className="pointer-events-none absolute top-1.5 left-1.5 w-7 h-7 sm:w-8 sm:h-8 text-[#FDE047]/75"
                          fill="none"
                        >
                          <path
                            d="M4 28V6C4 4.9 4.9 4 6 4H28"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="10" cy="10" r="2" fill="currentColor" />
                        </svg>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 60 60"
                          className="pointer-events-none absolute top-1.5 right-1.5 w-7 h-7 sm:w-8 sm:h-8 text-[#FDE047]/75 rotate-90"
                          fill="none"
                        >
                          <path
                            d="M4 28V6C4 4.9 4.9 4 6 4H28"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="10" cy="10" r="2" fill="currentColor" />
                        </svg>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 60 60"
                          className="pointer-events-none absolute bottom-1.5 left-1.5 w-7 h-7 sm:w-8 sm:h-8 text-[#FDE047]/75 -rotate-90"
                          fill="none"
                        >
                          <path
                            d="M4 28V6C4 4.9 4.9 4 6 4H28"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="10" cy="10" r="2" fill="currentColor" />
                        </svg>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 60 60"
                          className="pointer-events-none absolute bottom-1.5 right-1.5 w-7 h-7 sm:w-8 sm:h-8 text-[#FDE047]/75 rotate-180"
                          fill="none"
                        >
                          <path
                            d="M4 28V6C4 4.9 4.9 4 6 4H28"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="10" cy="10" r="2" fill="currentColor" />
                        </svg>

                        <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-6">
                          <div className="space-y-1.5 max-w-xl min-w-0">
                            <h1
                              className="text-lg sm:text-3xl font-extrabold text-[#FFF8E7] leading-snug"
                              style={{ fontFamily: "'Outfit', sans-serif", textWrap: 'balance' }}
                            >
                              {slide.title}
                            </h1>
                            <p className="text-xs sm:text-base font-semibold text-[#FDE047]">
                              {slide.subtitle}
                            </p>
                          </div>

                          {/* Right Side Premium T-Shirt / Custom Banner Photo */}
                          <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-xl overflow-hidden border-2 border-[#FDE047]/80 bg-[#FFF8E7] shrink-0 shadow-md">
                            {!failedImages[`banner-${slide.id}-${slideIdx}`] ? (
                              <img
                                src={slide.image || premiumTshirtImg}
                                alt={slide.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({
                                    ...prev,
                                    [`banner-${slide.id}-${slideIdx}`]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-[#FFF8E7] flex flex-col items-center justify-center text-[#991B1B] p-2 text-center">
                                <Shirt className="w-7 h-7 mb-1" />
                                <span className="text-[10px] font-bold">FREE T-Shirt</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Carousel Slide Dots */}
              <div className="flex items-center justify-center gap-1.5">
                {activeStoreBanners.map((slide, idx) => {
                  const isActiveDot = bannerStep % activeStoreBanners.length === idx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      aria-label={`Show banner ${idx + 1}`}
                      onClick={() => scrollToBannerSlide(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        isActiveDot
                          ? 'w-5 bg-[#991B1B]'
                          : 'w-1.5 bg-[#D6CCB2] hover:bg-[#B8AC8E]'
                      }`}
                    />
                  );
                })}
              </div>
            </section>

            {/* 2 OFFER BOXES SIDE-BY-SIDE (Equal Height 2-Column Grid, max 90px) */}
            <section
              aria-label="Offer Highlights"
              className="grid grid-cols-2 gap-2.5 sm:gap-4 items-stretch"
            >
              {/* LEFT Green Box */}
              <div className="rounded-2xl bg-[#15803D] border border-[#166534] p-2.5 sm:p-3.5 text-[#FFF8E7] shadow-sm flex items-center gap-2 sm:gap-3 max-h-[90px]">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Shirt className="w-4 h-4 text-[#FEF08A]" />
                </div>
                <p className="text-[11px] sm:text-xs font-bold leading-snug line-clamp-2">
                  3000 Taka Ekshathe Kinle - Premium T-Shirt FREE
                </p>
              </div>

              {/* RIGHT Yellow Box */}
              <div className="rounded-2xl bg-[#FDE047] border border-[#EAB308] p-2.5 sm:p-3.5 text-[#3F2A04] shadow-sm flex items-center gap-2 sm:gap-3 max-h-[90px]">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#3F2A04]/10 flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4 text-[#713F12]" />
                </div>
                <p className="text-[11px] sm:text-xs font-bold leading-snug line-clamp-2">
                  5 Bar Order Korle - T-Shirt GIFT
                </p>
              </div>
            </section>

            {/* POPULAR CATEGORIES: True Infinite Marquee Loop (15s linear infinite, duplicated 2x) */}
            <section ref={categoriesSectionRef} className="space-y-2.5 pt-0.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-[#1C241E]">
                  Popular Categories
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSelectedCategory(null);
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold text-[#15803D] hover:text-[#166534] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{selectedCategory ? 'Show All' : 'See All'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-hidden pb-0.5">
                <div className="animate-marquee">
                  {[...popularCategories, ...popularCategories].map((cat, idx) => {
                    const isSelected = selectedCategory === cat.name;
                    return (
                      <button
                        key={`${cat.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedCategory((prev) => (prev === cat.name ? null : cat.name));
                        }}
                        className={`group shrink-0 mr-2.5 sm:mr-3.5 min-w-[130px] sm:min-w-[190px] rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 border flex items-center gap-2.5 sm:gap-3 transition cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#15803D] border-[#15803D] text-[#FFF8E7] shadow-sm'
                            : 'bg-white border-[#E6DEC8] hover:border-[#15803D]/60 text-[#1C241E]'
                        }`}
                      >
                        <img
                          src={cat.image}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover shrink-0 border border-[#E6DEC8]"
                        />
                        <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* TOP SELLINGS: 2-Column Grid (Product click disabled until CODE 3) */}
            <section className="space-y-3 pt-0.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-[#1C241E]">
                  Top Sellings
                </h2>
                <span className="text-xs text-[#6B7264] tabular-nums">
                  {selectedCategory ? `${selectedCategory} · ` : ''}
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'}
                </span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E6DEC8] p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#1C241E]">
                    No matching products found
                    {selectedCategory ? ` in ${selectedCategory}` : ''}
                    {searchQuery ? ` for "${searchQuery}"` : ''}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedCategory(null);
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#15803D] text-[#FFF8E7] text-xs font-semibold hover:bg-[#166534] transition cursor-pointer"
                  >
                    View All Top Sellings
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  {filteredProducts.map((product) => {
                    const hasFailed = !!failedImages[product.id];
                    return (
                      <article
                        key={product.id}
                        onClick={() => handleOpenProductDetails(product)}
                        className="group rounded-2xl bg-white border border-[#E6DEC8] hover:border-[#15803D]/60 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full bg-[#F6EFE0] overflow-hidden">
                          {!hasFailed ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                              }
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-[#15803D] p-4">
                              <ShoppingBag className="w-8 h-8 mb-1.5" />
                              <span className="text-xs font-semibold text-center">
                                {product.name}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                          <div className="space-y-1">
                            <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-[#6B7264] font-medium">
                              {product.subtitle}
                            </p>
                            <h3 className="text-sm sm:text-base font-bold text-[#1C241E] leading-snug">
                              {product.name}
                            </h3>

                            {/* Rating & Sold Count */}
                            <div className="flex items-center gap-1 text-[11px] sm:text-xs text-[#4A554C] tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-[#EAB308] text-[#EAB308] shrink-0" />
                              <span className="font-bold text-[#1C241E]">{product.rating}</span>
                              <span className="text-[#6B7264]">({product.soldText})</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1EAD8]">
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-sm sm:text-lg font-extrabold text-[#15803D] tabular-nums">
                                ৳{product.price.toLocaleString()}
                              </span>
                              <span className="text-[11px] sm:text-xs text-[#8C9486] line-through tabular-nums">
                                ৳{product.oldPrice.toLocaleString()}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToCart(product);
                              }}
                              className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
                            >
                              + Cart
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* LIGHTWEIGHT CART TAB VIEW (No Delivery / Payment / Confirm pages in Code 2) */}
        {activeTab === 'cart' && (
          <section className="rounded-2xl bg-white border border-[#E6DEC8] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F1EAD8] pb-3">
              <h2 className="text-lg font-bold text-[#1C241E]">Your Cart</h2>
              <span className="text-xs font-semibold text-[#6B7264] tabular-nums">
                {totalCartItems} {totalCartItems === 1 ? 'item' : 'items'}
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <ShoppingBag className="w-10 h-10 text-[#9CA396] mx-auto" />
                <p className="text-sm font-semibold text-[#1C241E]">Your cart is empty</p>
                <button
                  type="button"
                  onClick={() => handleSelectBottomTab('home')}
                  className="px-4 py-2 rounded-xl bg-[#15803D] text-[#FFF8E7] text-xs font-bold cursor-pointer"
                >
                  Browse Products
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map(({ product, quantity, size }) => (
                  <div
                    key={`${product.id}-${size || 'default'}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FFF8E7] border border-[#E6DEC8]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-lg object-cover shrink-0 border border-[#E6DEC8]"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#1C241E] truncate">
                          {product.name}
                        </h3>
                        {size && (
                          <span className="inline-block text-[11px] font-extrabold text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-md mt-0.5">
                            Size: {size}
                          </span>
                        )}
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <p className="text-xs font-bold text-[#15803D] tabular-nums">
                            ৳{product.price.toLocaleString()}
                          </p>
                          <p className="text-[11px] text-[#8C9486] line-through tabular-nums">
                            ৳{product.oldPrice.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${product.name}`}
                        onClick={() => handleUpdateQty(product.id, size, -1)}
                        className="w-7 h-7 rounded-lg bg-white border border-[#E6DEC8] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${product.name}`}
                        onClick={() => handleUpdateQty(product.id, size, 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-[#E6DEC8] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${product.name}`}
                        onClick={() => handleRemoveFromCart(product.id, size)}
                        className="w-7 h-7 rounded-lg bg-white border border-[#E6DEC8] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-3 border-t border-[#F1EAD8]">
                  <span className="text-sm font-semibold text-[#6B7264]">Subtotal</span>
                  <span className="text-lg font-extrabold text-[#15803D] tabular-nums">
                    ৳{totalCartAmount.toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckoutCart}
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-sm sm:text-base font-extrabold shadow-md transition cursor-pointer active:scale-[0.99]"
                >
                  Buy Now / Order Korun
                </button>
              </div>
            )}
          </section>
        )}

        {/* LIGHTWEIGHT WINNER TAB VIEW */}
        {activeTab === 'winner' && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-[#991B1B] via-[#B91C1C] to-[#7F1D1D] border-2 border-[#D4AF37] p-6 text-[#FFF8E7] space-y-2">
              <h2 className="text-xl font-extrabold">
                Lucky Winner - Premium T-Shirt FREE Offer
              </h2>
              <p className="text-sm font-semibold text-[#FDE047]">
                All Time Offer • Sobar Jonno
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 items-stretch">
              <div className="rounded-2xl bg-[#15803D] border border-[#166534] p-3 text-[#FFF8E7] max-h-[90px] flex flex-col justify-center">
                <span className="text-[11px] font-semibold text-[#FEF08A]">Offer 1</span>
                <p className="text-xs sm:text-sm font-bold leading-tight line-clamp-2">
                  3000 Taka Ekshathe Kinle - Premium T-Shirt FREE
                </p>
              </div>
              <div className="rounded-2xl bg-[#FDE047] border border-[#EAB308] p-3 text-[#3F2A04] max-h-[90px] flex flex-col justify-center">
                <span className="text-[11px] font-semibold text-[#713F12]">Offer 2</span>
                <p className="text-xs sm:text-sm font-bold leading-tight line-clamp-2">5 Bar Order Korle - T-Shirt GIFT</p>
              </div>
            </div>
          </section>
        )}

        {/* LIGHTWEIGHT ORDERS TAB VIEW */}
        {activeTab === 'orders' && (
          <section className="space-y-4">
            {/* Top: Title "My Orders" + Search Box */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-[#E6DEC8] p-4 sm:p-5 rounded-2xl shadow-sm">
              <h2 className="text-lg font-extrabold text-[#1C241E]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                My Orders
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#6B7264] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={ordersSearchQuery}
                  onChange={(e) => setOrdersSearchQuery(e.target.value)}
                  placeholder="Order ID / Mobile Number diye khujo"
                  aria-label="Search orders by Order ID or Mobile Number"
                  className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#FFF8E7] border border-[#E4DAC0] focus:border-[#15803D] focus:outline-none text-xs sm:text-sm text-[#1C241E] placeholder:text-[#7A8273] shadow-xs transition"
                />
                {ordersSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setOrdersSearchQuery('')}
                    aria-label="Clear orders search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-white text-[#6B7264] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Orders List or Empty Box */}
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E6DEC8] p-10 text-center space-y-4 shadow-sm">
                <div className="w-16 h-16 rounded-full bg-[#FFF8E7] border border-[#E6DEC8] flex items-center justify-center mx-auto text-[#6B7264]">
                  <ClipboardList className="w-8 h-8 text-[#15803D]" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-[#1C241E]" style={{ fontFamily: "'Hind Siliguri', sans-serif" }}>
                    Ekhono kono order nai
                  </p>
                  <p className="text-xs text-[#6B7264]">
                    You haven't placed any orders yet. Explore our store and order your favorite products!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectBottomTab('home')}
                  className="px-6 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  Shop Now
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredOrders.map((ord: any, idx: number) => {
                  const prodTitle = ord.product?.id === 'argan-oil' ? 'Argan Oil 50ml Hair Treatment' : (ord.product?.name || 'Product');
                  const prodImg = ord.product?.image || arganOilImg;
                  const status = ord.status || 'Confirmed';
                  
                  let badgeBg = 'bg-yellow-100 text-yellow-800 border-yellow-200';
                  if (status === 'Shipped') {
                    badgeBg = 'bg-blue-100 text-blue-800 border-blue-200';
                  } else if (status === 'Delivered') {
                    badgeBg = 'bg-green-100 text-green-800 border-green-200';
                  }

                  return (
                    <div
                      key={ord.orderId || idx}
                      className="rounded-2xl bg-white border border-[#E6DEC8] p-4 sm:p-5 shadow-sm space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-[#F1EAD8] pb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-[#15803D] tabular-nums">
                            {ord.orderId}
                          </span>
                          <span className="text-[11px] text-[#6B7264]">
                            ({new Date(ord.createdAt || Date.now()).toLocaleDateString()})
                          </span>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${badgeBg}`}>
                          {status}
                        </span>
                      </div>

                      <div className="flex items-center gap-3.5">
                        <img
                          src={prodImg}
                          alt={prodTitle}
                          referrerPolicy="no-referrer"
                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover shrink-0 border border-[#E6DEC8]"
                        />
                          <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="text-sm sm:text-base font-bold text-[#1C241E] truncate">
                            {prodTitle}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7264]">
                            {ord.size && (
                              <span>Size: <strong className="text-[#15803D]">{ord.size}</strong></span>
                            )}
                            <span>Qty: <strong className="text-[#1C241E]">{ord.quantity || 1}</strong></span>
                            <span>
                              Delivery Charge:{' '}
                              <strong className="text-[#1C241E]">
                                {ord.deliveryCharge ?? deliveryAreas.area1Charge} Taka
                                {ord.deliveryArea || ord.area ? ` (${ord.deliveryArea || ord.area})` : ''}
                              </strong>{' '}
                              - Paid <span className="text-[#15803D]">✅</span>
                            </span>
                            <span>TrxID: <strong className="font-mono text-[#1C241E]">{ord.trxId}</strong></span>
                            <span>Mobile: <strong className="font-mono text-[#1C241E]">{ord.mobileNumber}</strong></span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#F1EAD8]">
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setTrackingOrder(ord);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#FFF8E7] hover:bg-[#FDF2D6] border border-[#E6DEC8] text-[#15803D] text-xs font-bold transition cursor-pointer"
                        >
                          Track Order
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setDetailsOrder(ord);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-xs font-bold transition cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* View Details Modal */}
            {detailsOrder && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-[#E6DEC8]">
                  <div className="flex items-center justify-between border-b border-[#F1EAD8] pb-3">
                    <h3 className="text-base font-bold text-[#1C241E]">
                      Order Details: <span className="text-[#15803D]">{detailsOrder.orderId}</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setDetailsOrder(null)}
                      className="w-8 h-8 rounded-full bg-[#FFF8E7] text-[#6B7264] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs text-[#4A5568]">
                    <p><strong>Product:</strong> {detailsOrder.product?.name}</p>
                    {detailsOrder.size && (
                      <p><strong>Size:</strong> <span className="font-bold text-[#15803D]">{detailsOrder.size}</span></p>
                    )}
                    <p><strong>Quantity:</strong> {detailsOrder.quantity || 1}</p>
                    <p><strong>Price:</strong> ৳{detailsOrder.product?.price?.toLocaleString()}</p>
                    <p>
                      <strong>Delivery Charge:</strong> ৳
                      {detailsOrder.deliveryCharge ?? deliveryAreas.area1Charge}
                      {detailsOrder.deliveryArea || detailsOrder.area
                        ? ` (${detailsOrder.deliveryArea || detailsOrder.area})`
                        : ''}{' '}
                      (Paid ✅)
                    </p>
                    <p><strong>TrxID:</strong> <span className="font-mono">{detailsOrder.trxId}</span></p>
                    {detailsOrder.paymentMethod && (
                      <p><strong>Method:</strong> {detailsOrder.paymentMethod}</p>
                    )}
                    <p><strong>Mobile Number:</strong> <span className="font-mono">{detailsOrder.mobileNumber}</span></p>
                    {detailsOrder.address && (
                      <p><strong>Address:</strong> {detailsOrder.address}</p>
                    )}
                    <p><strong>Status:</strong> <span className="font-semibold text-[#15803D]">{detailsOrder.status || 'Confirmed'}</span></p>
                    <p><strong>Date:</strong> {new Date(detailsOrder.createdAt || Date.now()).toLocaleString()}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetailsOrder(null)}
                    className="w-full py-2.5 rounded-xl bg-[#15803D] text-[#FFF8E7] text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
          </main>
        </>
      )}

      {/* BOTTOM NAV: Home, Category, Cart, Winner, Orders */}
      {!selectedProductForDelivery && !selectedProductForDeliveryInfo && !selectedProductForPay && (
      <nav
        aria-label="Store Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#FFFDF7]/95 backdrop-blur-md border-t border-[#E6DEC8]"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-5 h-16">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'category', label: 'Category', icon: LayoutGrid },
              { id: 'cart', label: 'Cart', icon: ShoppingBag, badge: totalCartItems },
              { id: 'winner', label: 'Winner', icon: Trophy },
              { id: 'orders', label: 'Orders', icon: ClipboardList },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const isActive =
              confirmedOrder || selectedProductForDelivery || selectedProductForDetails
                ? item.id === 'home'
                : activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectBottomTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  isActive ? 'text-[#15803D]' : 'text-[#6B7264] hover:text-[#1C241E]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {'badge' in item && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-[#FFF8E7] text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      )}
      {/* Floating HelpLine Chat Button + Modal across all customer pages */}
      <HelpLineWidget
        customerName={studentName}
        customerPhone={studentPhone}
        hasBottomNav={
          !selectedProductForDelivery &&
          !selectedProductForDeliveryInfo &&
          !selectedProductForPay &&
          !trackingOrder
        }
      />

      {/* Hidden Camera & Gallery Inputs for OUTER Store Image Search */}
      <input
        ref={scannerCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleScannerFileChange}
        className="hidden"
      />
      <input
        ref={scannerGalleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleScannerFileChange}
        className="hidden"
      />

      {/* OUTER STORE SCANNER OPTIONS MODAL (2 Options: Camera & Gallery Screenshot) */}
      {isScannerOptionsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product Image Scanner Options"
          onClick={() => setIsScannerOptionsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFFDF7] border-2 border-[#E6DEC8] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6CE]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#15803D]/10 border border-[#15803D]/25 text-[#15803D] flex items-center justify-center">
                  <Scan className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#1C241E]">
                    Photo / Screenshot Scan
                  </h3>
                  <p className="text-[11px] text-[#6B7264] font-medium">
                    Facebook post er screenshot ba photo diye khujo
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close scanner options"
                onClick={() => setIsScannerOptionsOpen(false)}
                className="w-8 h-8 rounded-full bg-[#FFF8E7] border border-[#E6DEC8] text-[#6B7264] hover:text-[#1C241E] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Option A: Camera diye Scan */}
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  scannerCameraInputRef.current?.click();
                }}
                className="w-full p-3.5 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] flex items-center gap-3 shadow-md transition cursor-pointer active:scale-[0.99] text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold">Camera diye Scan</p>
                  <p className="text-[11px] text-[#DCFCE7]/90">
                    Camera diye product ba screen er photo tulun
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-85" />
              </button>

              {/* Option B: Gallery theke Screenshot / Photo Upload */}
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  scannerGalleryInputRef.current?.click();
                }}
                className="w-full p-3.5 rounded-2xl bg-white hover:bg-[#F0FDF4] border-2 border-[#15803D]/35 text-[#1C241E] flex items-center gap-3 shadow-xs transition cursor-pointer active:scale-[0.99] text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-[#15803D]/10 text-[#15803D] flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#15803D]">
                    Gallery theke Screenshot / Photo Upload
                  </p>
                  <p className="text-[11px] text-[#6B7264]">
                    Facebook post screenshot ba gallery photo din
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 text-[#15803D]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCHED PRODUCT RESULT MODAL (Name, Price, Stock, Cart button) */}
      {scannerMatchedProducts.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Matched Products Found"
          onClick={() => setScannerMatchedProducts([])}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#FFFDF7] border-2 border-[#15803D]/40 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EFE6CE]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#15803D] text-[#FFF8E7] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-[#15803D]">
                    Product Match Pawa Geche!
                  </h3>
                  <p className="text-[11px] text-[#6B7264] truncate">
                    {scannerMatchedProducts.length} matched{' '}
                    {scannerMatchedProducts.length === 1 ? 'product' : 'products'} in OUTER Store
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close matched results"
                onClick={() => setScannerMatchedProducts([])}
                className="w-8 h-8 rounded-full bg-[#FFF8E7] border border-[#E6DEC8] text-[#6B7264] hover:text-[#1C241E] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {scannerPreviewUrl && (
              <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FFF8E7] border border-[#E6DEC8]">
                <img
                  src={scannerPreviewUrl}
                  alt="Scanned screenshot"
                  className="w-12 h-12 rounded-xl object-cover border border-[#E6DEC8] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-[#15803D] uppercase tracking-wide">
                    Uploaded Screenshot / Photo
                  </p>
                  <p className="text-xs text-[#4A554C] line-clamp-2">
                    {scannerReason || 'Screenshot er sathe OUTER Store er product mile geche'}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {scannerMatchedProducts.map((product) => {
                const stockText =
                  product.stock ||
                  (product.soldText && product.soldText.toLowerCase().includes('stock')
                    ? product.soldText
                    : 'In Stock');
                const isOut = stockText.toLowerCase().includes('out of stock');
                const isInCart = cart.some((c) => c.product.id === product.id);

                return (
                  <div
                    key={product.id}
                    className="rounded-2xl bg-white border border-[#E6DEC8] p-3.5 shadow-xs space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 rounded-xl object-cover border border-[#E6DEC8] shrink-0 bg-[#F6EFE0]"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FFF8E7] border border-[#E6DEC8] text-[#6B7264]">
                          {product.subtitle || product.category}
                        </span>
                        <h4 className="text-sm sm:text-base font-extrabold text-[#1C241E] leading-snug">
                          {product.name}
                        </h4>

                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-base sm:text-lg font-extrabold text-[#15803D] tabular-nums">
                            ৳{product.price.toLocaleString()}
                          </span>
                          {product.oldPrice > product.price && (
                            <span className="text-xs text-[#8C9486] line-through tabular-nums">
                              ৳{product.oldPrice.toLocaleString()}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                              isOut
                                ? 'bg-red-50 text-[#B91C1C] border border-red-200'
                                : 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                            }`}
                          >
                            {stockText}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#F1EAD8]">
                      <button
                        type="button"
                        onClick={() => {
                          setScannerMatchedProducts([]);
                          handleOpenProductDetails(product);
                        }}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#FFF8E7] hover:bg-[#FDF2D6] border border-[#E6DEC8] text-[#1C241E] text-xs font-bold transition cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        disabled={isOut}
                        onClick={() => {
                          if (productRequiresSize(product)) {
                            setScannerMatchedProducts([]);
                            handleAddToCart(product);
                          } else {
                            handleAddToCart(product);
                          }
                        }}
                        className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 ${
                          isOut
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] shadow-sm'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{isOut ? 'Out of Stock' : isInCart ? '+ Add More' : '+ Cart'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={openScannerModal}
                className="flex-1 py-2.5 rounded-xl bg-[#FFF8E7] hover:bg-[#FDF2D6] border border-[#E6DEC8] text-[#15803D] text-xs font-bold cursor-pointer"
              >
                Scan Another
              </button>
              <button
                type="button"
                onClick={() => setScannerMatchedProducts([])}
                className="flex-1 py-2.5 rounded-xl bg-[#1C241E] text-[#FFF8E7] text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NO MATCH / ERROR MODAL */}
      {scannerNoMatchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="No Matching Product Found"
          onClick={() => setScannerNoMatchOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#FFFDF7] border-2 border-[#E6DEC8] p-6 shadow-2xl text-center space-y-4"
          >
            {scannerPreviewUrl ? (
              <img
                src={scannerPreviewUrl}
                alt="Scanned preview"
                className="w-24 h-24 rounded-2xl object-cover mx-auto border border-[#E6DEC8]"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto">
                <Scan className="w-6 h-6" />
              </div>
            )}

            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-[#1C241E]">
                Product Paoa Jai Ni
              </h3>
              <p className="text-xs text-[#6B7264] leading-relaxed">
                Ei screenshot ba photo-r sathe OUTER Store er kono product mil pawa jayni. Facebook post er product photo ta clear vabe upload kore abar try korun.
              </p>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setScannerNoMatchOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#FFF8E7] border border-[#E6DEC8] text-[#1C241E] text-xs font-bold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={openScannerModal}
                className="flex-1 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-xs font-extrabold cursor-pointer"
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

export default ProductStoreHome;
