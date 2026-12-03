import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  CheckCircle2,
} from 'lucide-react';
import { playSound } from '../lib/sound';
import {
  DeliveryAreasConfig,
  OUTER_STORE_EVENTS,
  PANT_SIZE_OPTIONS,
  ProductSizeType,
  SHIRT_SIZE_OPTIONS,
  getDeliveryAreasConfig,
  DEFAULT_BAIRER_PRODUCTS,
} from '../lib/outerStoreSync';
import type { StoreProduct } from './ProductStoreHome';

export function getProductSizeType(
  product: Pick<
    StoreProduct,
    'id' | 'name' | 'category' | 'subtitle' | 'sizes' | 'noSize' | 'sizeType'
  >
): ProductSizeType {
  if (product.sizeType === 'none' || product.noSize === true) return 'none';
  if (product.sizeType === 'combo') return 'combo';
  if (product.sizeType === 'pant') return 'pant';
  if (product.sizeType === 'shirt') return 'shirt';
  if (Array.isArray(product.sizes)) {
    if (product.sizes.length === 0) return 'none';
    const hasShirt = product.sizes.some((s) => (SHIRT_SIZE_OPTIONS as readonly string[]).includes(s));
    const hasPant = product.sizes.some((s) => (PANT_SIZE_OPTIONS as readonly string[]).includes(s));
    if (hasShirt && hasPant) return 'combo';
    if (hasPant) {
      return 'pant';
    }
    return 'shirt';
  }
  const isFashion =
    product.category === 'Fashion' ||
    /t-?shirt|shirt|hoodie|kurti|jacket|saree|pant|jeans|polo|dress|fashion/i.test(
      `${product.name} ${product.subtitle} ${product.category}`
    );
  return isFashion ? 'shirt' : 'none';
}

export function productRequiresSize(
  product: Pick<
    StoreProduct,
    'id' | 'name' | 'category' | 'subtitle' | 'sizes' | 'noSize' | 'sizeType'
  >
): boolean {
  return getProductSizeType(product) !== 'none';
}

interface ProductReview {
  id: string;
  name: string;
  star: number;
  message: string;
  date: string;
}

const DEFAULT_REVIEWS: ProductReview[] = [
  {
    id: 'rev_1',
    name: 'Rahim Ahmed',
    star: 5,
    message: 'Awesome quality product! Same as picture. Fast delivery.',
    date: '14 Nov 2026',
  },
  {
    id: 'rev_2',
    name: 'Fatema Akter',
    star: 5,
    message: 'Very comfortable and premium finish. Loved it!',
    date: '12 Nov 2026',
  },
];

interface ProductDetailsViewProps {
  product: StoreProduct;
  onBack: () => void;
  onAddToCart: (product: StoreProduct, quantity: number, size?: string) => void;
  onBuyNow: (product: StoreProduct, quantity: number, size?: string) => void;
  initialSizeError?: string | null;
  allProducts?: StoreProduct[];
  onSelectProduct?: (product: StoreProduct) => void;
}

export const ProductDetailsView: React.FC<ProductDetailsViewProps> = ({
  product,
  onBack,
  onAddToCart,
  onBuyNow,
  initialSizeError = null,
  allProducts,
  onSelectProduct,
}) => {
  const gallery = product.images && product.images.length > 0 ? product.images : [product.image];
  const sizeType = getProductSizeType(product);
  const needsSize = sizeType !== 'none';
  const sizeOptions: string[] =
    sizeType === 'pant'
      ? [...PANT_SIZE_OPTIONS]
      : sizeType === 'shirt'
      ? [...SHIRT_SIZE_OPTIONS]
      : [];
  const availableSizes: string[] = !needsSize
    ? []
    : sizeType === 'combo'
    ? []
    : Array.isArray(product.sizes) && product.sizes.length > 0
    ? product.sizes
    : sizeOptions;

  const availableShirtSizes: string[] =
    sizeType !== 'combo'
      ? []
      : Array.isArray(product.shirtSizes) && product.shirtSizes.length > 0
      ? product.shirtSizes
      : Array.isArray(product.sizes) &&
        product.sizes.some((s) => (SHIRT_SIZE_OPTIONS as readonly string[]).includes(s))
      ? product.sizes.filter((s) => (SHIRT_SIZE_OPTIONS as readonly string[]).includes(s))
      : [...SHIRT_SIZE_OPTIONS];

  const availablePantSizes: string[] =
    sizeType !== 'combo'
      ? []
      : Array.isArray(product.pantSizes) && product.pantSizes.length > 0
      ? product.pantSizes
      : Array.isArray(product.sizes) &&
        product.sizes.some((s) => (PANT_SIZE_OPTIONS as readonly string[]).includes(s))
      ? product.sizes.filter((s) => (PANT_SIZE_OPTIONS as readonly string[]).includes(s))
      : [...PANT_SIZE_OPTIONS];

  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryAreasConfig>(() =>
    getDeliveryAreasConfig()
  );
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedShirtSize, setSelectedShirtSize] = useState<string>('');
  const [selectedPantSize, setSelectedPantSize] = useState<string>('');
  const [sizeError, setSizeError] = useState<string | null>(initialSizeError);
  const [quantity, setQuantity] = useState(1);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const sizeSectionRef = useRef<HTMLDivElement | null>(null);

  // Reviews State
  const [reviews, setReviews] = useState<ProductReview[]>(() => {
    try {
      const saved = localStorage.getItem(`fc_product_reviews_${product.id}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_REVIEWS;
  });
  const [isWritingReview, setIsWritingReview] = useState(false);
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewStar, setNewReviewStar] = useState(5);
  const [newReviewMessage, setNewReviewMessage] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`fc_product_reviews_${product.id}`);
      if (saved) {
        setReviews(JSON.parse(saved));
      } else {
        setReviews(DEFAULT_REVIEWS);
      }
    } catch {
      setReviews(DEFAULT_REVIEWS);
    }
    setIsWritingReview(false);
    setNewReviewName('');
    setNewReviewStar(5);
    setNewReviewMessage('');
    setReviewError(null);
  }, [product.id]);

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewName.trim()) {
      setReviewError('Please enter your name');
      return;
    }
    if (!newReviewMessage.trim()) {
      setReviewError('Please write your review message');
      return;
    }
    playSound('click');
    const newRev: ProductReview = {
      id: `rev_${Date.now()}`,
      name: newReviewName.trim(),
      star: newReviewStar,
      message: newReviewMessage.trim(),
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    const updated = [newRev, ...reviews];
    setReviews(updated);
    try {
      localStorage.setItem(`fc_product_reviews_${product.id}`, JSON.stringify(updated));
    } catch {}
    setIsWritingReview(false);
    setNewReviewName('');
    setNewReviewStar(5);
    setNewReviewMessage('');
    setReviewError(null);
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.star, 0) / reviews.length).toFixed(1)
    : product.rating;

  const fallbackStoreProducts: StoreProduct[] = DEFAULT_BAIRER_PRODUCTS.map((p) => ({
    id: String(p.id),
    name: String(p.name || 'Product'),
    price: Number(p.price) || 0,
    oldPrice: Number(p.oldPrice) || Number(p.price) || 0,
    rating: String(p.rating || '4.8'),
    soldText: p.stock || 'In Stock',
    category: (p.category as any) || 'Fashion',
    subtitle: p.category || 'Fashion',
    image: p.image || '',
    images: p.images || [p.image],
    description: p.description || '',
    sizeType: p.sizeType,
    sizes: p.sizes,
    shirtSizes: p.shirtSizes,
    pantSizes: p.pantSizes,
    noSize: p.noSize,
    stock: p.stock,
  }));

  const allProds = allProducts && allProducts.length > 0 ? allProducts : fallbackStoreProducts;
  const relatedProducts = allProds
    .filter((p) => p.id !== product.id && (p.category === product.category || p.category === 'Fashion'))
    .slice(0, 4);
  const finalRelatedProducts = relatedProducts.length > 0 ? relatedProducts : allProds.filter((p) => p.id !== product.id).slice(0, 4);

  const resolvedSelectedSize =
    sizeType === 'combo'
      ? selectedShirtSize && selectedPantSize
        ? `Shirt - ${selectedShirtSize}, Pant - ${selectedPantSize}`
        : ''
      : selectedSize;

  const validateSizeSelection = (): boolean => {
    if (sizeType === 'combo') {
      const shirtValid = !!selectedShirtSize && availableShirtSizes.includes(selectedShirtSize);
      const pantValid = !!selectedPantSize && availablePantSizes.includes(selectedPantSize);
      if (!shirtValid || !pantValid) {
        playSound('click');
        if (!shirtValid && !pantValid) {
          setSizeError('Please select Shirt Size and Pant Size');
        } else if (!shirtValid) {
          setSizeError('Please select Shirt Size');
        } else {
          setSizeError('Please select Pant Size');
        }
        sizeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
      }
      setSizeError(null);
      return true;
    }

    if (needsSize && (!selectedSize || !availableSizes.includes(selectedSize))) {
      playSound('click');
      setSizeError('Please select size');
      sizeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    setSizeError(null);
    return true;
  };

  const discountPct =
    product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  const scrollToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(gallery.length - 1, idx));
    setActiveImageIdx(clamped);
    const el = carouselRef.current;
    if (el) {
      el.scrollTo({
        left: clamped * el.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeImageIdx && idx >= 0 && idx < gallery.length) {
      setActiveImageIdx(idx);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* TOP BAR: Back Arrow + Product Name */}
      <header className="sticky top-0 z-40 bg-[#FFF8E7]/95 backdrop-blur-md border-b border-[#E9DFC6]">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Store"
            className="w-10 h-10 rounded-xl bg-white border border-[#E6DEC8] hover:border-[#15803D] text-[#1C241E] flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <h1
            className="text-base sm:text-lg font-extrabold text-[#1C241E] truncate"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            {product.name}
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-3.5 sm:px-5 pt-4 pb-8 space-y-5">
        {/* LARGE SWIPEABLE PRODUCT IMAGE CAROUSEL (Left <-> Right) */}
        <section aria-label="Product Gallery" className="space-y-2.5">
          <div className="relative rounded-2xl bg-white border border-[#E6DEC8] overflow-hidden shadow-xs">
            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden touch-pan-x"
            >
              {gallery.map((imgSrc, idx) => (
                <div
                  key={`${product.id}-slide-${idx}`}
                  className="min-w-full w-full shrink-0 snap-start aspect-[4/3] bg-[#F6EFE0]"
                >
                  {!failedSlides[idx] ? (
                    <img
                      src={imgSrc}
                      alt={`${product.name} view ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedSlides((prev) => ({ ...prev, [idx]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#15803D] p-6">
                      <ShoppingBag className="w-12 h-12 mb-2" />
                      <span className="text-sm font-bold">{product.name}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => {
                    playSound('click');
                    scrollToSlide(
                      activeImageIdx === 0 ? gallery.length - 1 : activeImageIdx - 1
                    );
                  }}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#E6DEC8] text-[#1C241E] flex items-center justify-center shadow-sm cursor-pointer transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => {
                    playSound('click');
                    scrollToSlide((activeImageIdx + 1) % gallery.length);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-[#E6DEC8] text-[#1C241E] flex items-center justify-center shadow-sm cursor-pointer transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-[#1C241E]/75 text-[#FFF8E7] text-[11px] font-semibold tabular-nums">
              {activeImageIdx + 1} / {gallery.length}
            </div>
          </div>

          {/* Carousel Thumbnails / Dots */}
          {gallery.length > 1 && (
            <div className="flex items-center justify-center gap-2">
              {gallery.map((imgSrc, idx) => (
                <button
                  key={`${product.id}-thumb-${idx}`}
                  type="button"
                  aria-label={`View photo ${idx + 1}`}
                  onClick={() => {
                    playSound('click');
                    scrollToSlide(idx);
                  }}
                  className={`w-14 h-11 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-[#15803D] shadow-xs'
                      : 'border-[#E6DEC8] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgSrc}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* PRODUCT INFO CARD */}
        <section className="rounded-2xl bg-white border border-[#E6DEC8] p-4 sm:p-6 space-y-4 shadow-xs">
          {/* Name + Price + Discount + Rating + Stock */}
          <div className="space-y-2.5">
            <p className="text-xs uppercase tracking-wider text-[#6B7264] font-semibold">
              {product.category} · {product.subtitle}
            </p>
            <h2
              className="text-xl sm:text-2xl font-extrabold text-[#1C241E] leading-snug"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              {product.name}
            </h2>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#15803D] tabular-nums">
                ৳{product.price.toLocaleString()}
              </span>
              <span className="text-sm sm:text-base text-[#8C9486] line-through tabular-nums">
                ৳{product.oldPrice.toLocaleString()}
              </span>
              {discountPct > 0 && (
                <span className="px-2.5 py-0.5 rounded-md bg-[#FEE2E2] text-[#B91C1C] text-xs font-extrabold tabular-nums">
                  {discountPct}% OFF
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap pt-1 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-4 h-4 fill-[#EAB308] text-[#EAB308] shrink-0" />
                <strong className="text-[#1C241E]">{product.rating}</strong>
                <span className="text-[#6B7264]">({product.soldText})</span>
              </span>
              <span className="text-[#D6CCB2]" aria-hidden="true">
                |
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{product.stock || 'In Stock'}</span>
              </span>
            </div>
          </div>

          {/* Description (3-4 clean lines) */}
          <div className="pt-3 border-t border-[#F1EAD8] space-y-1.5">
            <h3 className="text-xs uppercase tracking-wider font-bold text-[#6B7264]">
              Product Details
            </h3>
            <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Size Selector (Shirt: S/M/L/XL/XXL, Pant: 28/30/32/34, Combo: Shirt + Pant, No Size: hidden) BEFORE Quantity */}
          {needsSize && (
            <div ref={sizeSectionRef} className="pt-3 border-t border-[#F1EAD8] space-y-3">
              {sizeType === 'combo' ? (
                <>
                  {/* 1. Shirt Size */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1C241E]">
                        Shirt Size <span className="text-[#B91C1C]">*</span>
                      </span>
                      <span
                        className={`text-xs font-extrabold ${
                          selectedShirtSize ? 'text-[#15803D]' : 'text-[#6B7264]'
                        }`}
                      >
                        {selectedShirtSize ? `Selected: ${selectedShirtSize}` : 'Select Shirt Size'}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      {SHIRT_SIZE_OPTIONS.map((sz) => {
                        const isAvailable = availableShirtSizes.includes(sz);
                        const isSelected = isAvailable && selectedShirtSize === sz;
                        return (
                          <button
                            key={`shirt-${sz}`}
                            type="button"
                            disabled={!isAvailable}
                            aria-pressed={isSelected}
                            aria-disabled={!isAvailable}
                            onClick={() => {
                              if (!isAvailable) return;
                              playSound('click');
                              setSelectedShirtSize(sz);
                              if (sizeError && selectedPantSize) setSizeError(null);
                            }}
                            className={`py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition ${
                              !isAvailable
                                ? 'bg-slate-100 border-slate-200 text-slate-400 line-through opacity-50 cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#15803D] border-[#15803D] text-white shadow-xs cursor-pointer'
                                : sizeError && !selectedShirtSize
                                ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#1C241E] hover:border-[#15803D] cursor-pointer'
                                : 'bg-[#FFF8E7] border-[#E6DEC8] text-[#1C241E] hover:border-[#15803D] cursor-pointer'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Pant Size */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1C241E]">
                        Pant Size <span className="text-[#B91C1C]">*</span>
                      </span>
                      <span
                        className={`text-xs font-extrabold ${
                          selectedPantSize ? 'text-[#15803D]' : 'text-[#6B7264]'
                        }`}
                      >
                        {selectedPantSize ? `Selected: ${selectedPantSize}` : 'Select Pant Size'}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {PANT_SIZE_OPTIONS.map((sz) => {
                        const isAvailable = availablePantSizes.includes(sz);
                        const isSelected = isAvailable && selectedPantSize === sz;
                        return (
                          <button
                            key={`pant-${sz}`}
                            type="button"
                            disabled={!isAvailable}
                            aria-pressed={isSelected}
                            aria-disabled={!isAvailable}
                            onClick={() => {
                              if (!isAvailable) return;
                              playSound('click');
                              setSelectedPantSize(sz);
                              if (sizeError && selectedShirtSize) setSizeError(null);
                            }}
                            className={`py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition ${
                              !isAvailable
                                ? 'bg-slate-100 border-slate-200 text-slate-400 line-through opacity-50 cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#15803D] border-[#15803D] text-white shadow-xs cursor-pointer'
                                : sizeError && !selectedPantSize
                                ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#1C241E] hover:border-[#15803D] cursor-pointer'
                                : 'bg-[#FFF8E7] border-[#E6DEC8] text-[#1C241E] hover:border-[#15803D] cursor-pointer'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1C241E]">
                      Size <span className="text-[#B91C1C]">*</span>
                    </span>
                    <span
                      className={`text-xs font-extrabold ${
                        selectedSize ? 'text-[#15803D]' : 'text-[#6B7264]'
                      }`}
                    >
                      {selectedSize ? `Selected: ${selectedSize}` : 'Select Size'}
                    </span>
                  </div>

                  <div
                    className={`grid gap-2 ${
                      sizeType === 'pant' ? 'grid-cols-4' : 'grid-cols-5'
                    }`}
                  >
                    {sizeOptions.map((sz) => {
                      const isAvailable = availableSizes.includes(sz);
                      const isSelected = isAvailable && selectedSize === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          disabled={!isAvailable}
                          aria-pressed={isSelected}
                          aria-disabled={!isAvailable}
                          onClick={() => {
                            if (!isAvailable) return;
                            playSound('click');
                            setSelectedSize(sz);
                            if (sizeError) setSizeError(null);
                          }}
                          className={`py-2.5 rounded-xl border-2 text-xs sm:text-sm font-extrabold transition ${
                            !isAvailable
                              ? 'bg-slate-100 border-slate-200 text-slate-400 line-through opacity-50 cursor-not-allowed'
                              : isSelected
                              ? 'bg-[#15803D] border-[#15803D] text-white shadow-xs cursor-pointer'
                              : sizeError
                              ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#1C241E] hover:border-[#15803D] cursor-pointer'
                              : 'bg-[#FFF8E7] border-[#E6DEC8] text-[#1C241E] hover:border-[#15803D] cursor-pointer'
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {sizeError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs sm:text-sm font-bold text-[#B91C1C]"
                >
                  {sizeError}
                </div>
              )}
            </div>
          )}

          {/* Quantity Stepper (- 1 +) */}
          <div className="pt-3 border-t border-[#F1EAD8] flex items-center justify-between gap-4">
            <span className="text-sm font-bold text-[#1C241E]">Quantity</span>
            <div className="inline-flex items-center gap-2 bg-[#FFF8E7] border border-[#E6DEC8] rounded-xl p-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => {
                  playSound('click');
                  setQuantity((q) => Math.max(1, q - 1));
                }}
                disabled={quantity <= 1}
                className="w-9 h-9 rounded-lg bg-white border border-[#E6DEC8] text-[#1C241E] disabled:opacity-45 flex items-center justify-center cursor-pointer transition"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-9 text-center text-sm sm:text-base font-extrabold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => {
                  playSound('click');
                  setQuantity((q) => q + 1);
                }}
                className="w-9 h-9 rounded-lg bg-white border border-[#E6DEC8] text-[#1C241E] flex items-center justify-center cursor-pointer transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Delivery Charge Info (Global Single Source) */}
          <div className="pt-3 border-t border-[#F1EAD8] flex items-center gap-2.5 text-xs sm:text-sm text-[#1C241E]">
            <Truck className="w-4 h-4 text-[#15803D] shrink-0" />
            <span>
              <strong>Delivery:</strong> {deliveryAreas.area1Name}{' '}
              <span className="font-bold text-[#15803D] tabular-nums">
                ৳{deliveryAreas.area1Charge}
              </span>{' '}
              / {deliveryAreas.area2Name}{' '}
              <span className="font-bold text-[#15803D] tabular-nums">
                ৳{deliveryAreas.area2Charge}
              </span>
            </span>
          </div>
        </section>

        {/* 2 ACTION BUTTONS SIDE-BY-SIDE: Add to Cart (White) & Buy Now / Order Korun (Green) */}
        <section className="space-y-3 pt-1">
          {sizeError && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#B91C1C] text-center"
            >
              {sizeError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                if (!validateSizeSelection()) return;
                onAddToCart(product, quantity, resolvedSelectedSize || undefined);
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-[#ECFDF5] border-2 border-[#15803D] text-[#15803D] text-sm sm:text-base font-extrabold shadow-xs transition cursor-pointer active:scale-[0.99] whitespace-nowrap"
            >
              Add to Cart
            </button>

            <button
              type="button"
              onClick={() => {
                if (!validateSizeSelection()) return;
                onBuyNow(product, quantity, resolvedSelectedSize || undefined);
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-sm sm:text-base font-extrabold shadow-md transition cursor-pointer active:scale-[0.99] whitespace-nowrap"
            >
              Buy Now / Order Korun
            </button>
          </div>
        </section>

        {/* 1. REVIEWS SECTION */}
        <section className="rounded-2xl bg-white border border-[#E6DEC8] p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#F1EAD8] pb-3">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1C241E]" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Reviews
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-[#6B7264] mt-0.5">
                <div className="flex items-center gap-0.5">
                  <Star className="w-3.5 h-3.5 fill-[#EAB308] text-[#EAB308]" />
                  <strong className="text-[#1C241E]">{avgRating}</strong>
                </div>
                <span>({reviews.length} {reviews.length === 1 ? 'review' : 'reviews'})</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsWritingReview(!isWritingReview);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-xs font-bold transition cursor-pointer shadow-xs whitespace-nowrap"
            >
              Write a Review / Review Joma Din
            </button>
          </div>

          {/* Write Review Form */}
          {isWritingReview && (
            <form onSubmit={handleSaveReview} className="p-4 rounded-xl bg-[#FFF8E7] border border-[#E6DEC8] space-y-3">
              <h4 className="text-sm font-bold text-[#1C241E]">Write Your Review</h4>
              
              {reviewError && (
                <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs font-bold text-[#B91C1C]">
                  {reviewError}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#1C241E]">Your Name *</label>
                <input
                  type="text"
                  value={newReviewName}
                  onChange={(e) => {
                    setNewReviewName(e.target.value);
                    if (reviewError) setReviewError(null);
                  }}
                  placeholder="Enter your name"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E6DEC8] text-xs sm:text-sm text-[#1C241E] focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#1C241E]">Rating (1 to 5 Stars) *</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setNewReviewStar(starVal);
                      }}
                      className="p-1 cursor-pointer focus:outline-none"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          starVal <= newReviewStar
                            ? 'fill-[#EAB308] text-[#EAB308]'
                            : 'text-[#D6CCB2]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-[#15803D] ml-2">{newReviewStar} / 5 Stars</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#1C241E]">Review Message *</label>
                <textarea
                  rows={3}
                  value={newReviewMessage}
                  onChange={(e) => {
                    setNewReviewMessage(e.target.value);
                    if (reviewError) setReviewError(null);
                  }}
                  placeholder="Write what you liked or experienced about this product..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E6DEC8] text-xs sm:text-sm text-[#1C241E] focus:outline-none focus:border-[#15803D]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsWritingReview(false)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#E6DEC8] text-[#1C241E] text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-[#15803D] text-[#FFF8E7] text-xs font-bold hover:bg-[#166534] cursor-pointer"
                >
                  Submit Review / Joma Din
                </button>
              </div>
            </form>
          )}

          {/* Reviews List */}
          <div className="space-y-3 pt-1">
            {reviews.length === 0 ? (
              <p className="text-xs text-[#6B7264] text-center py-4">No reviews yet. Be the first to write a review!</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-3.5 rounded-xl bg-[#FFF8E7]/60 border border-[#E6DEC8]/70 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-[#15803D] text-[#FFF8E7] flex items-center justify-center text-xs font-extrabold">
                        {rev.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-[#1C241E]">{rev.name}</span>
                    </div>
                    <span className="text-[11px] text-[#8C9486] tabular-nums">{rev.date}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.star ? 'fill-[#EAB308] text-[#EAB308]' : 'text-[#D6CCB2]'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">{rev.message}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 2. RELATED PRODUCTS SECTION */}
        <section className="rounded-2xl bg-white border border-[#E6DEC8] p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="border-b border-[#F1EAD8] pb-3">
            <h3 className="text-base sm:text-lg font-extrabold text-[#1C241E]" style={{ fontFamily: "'Outfit', sans-serif" }}>
              You May Also Like / More Products
            </h3>
            <p className="text-xs text-[#6B7264]">Explore related fashion and store items</p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {finalRelatedProducts.map((relProduct) => (
              <article
                key={relProduct.id}
                onClick={() => {
                  playSound('click');
                  onSelectProduct?.(relProduct);
                }}
                className="group rounded-2xl bg-white border border-[#E6DEC8] hover:border-[#15803D]/60 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full bg-[#F6EFE0] overflow-hidden">
                  <img
                    src={relProduct.image}
                    alt={relProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#6B7264] font-medium truncate">
                      {relProduct.subtitle || relProduct.category}
                    </p>
                    <h4 className="text-xs sm:text-sm font-bold text-[#1C241E] leading-snug line-clamp-1">
                      {relProduct.name}
                    </h4>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1EAD8]">
                    <span className="text-xs sm:text-base font-extrabold text-[#15803D] tabular-nums">
                      ৳{relProduct.price.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playSound('click');
                        onAddToCart(relProduct, 1);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] text-[11px] font-bold transition cursor-pointer whitespace-nowrap active:scale-95"
                    >
                      + Cart
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default ProductDetailsView;
