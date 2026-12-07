import React, { useState, useRef } from 'react';
import { ArrowLeft, Camera, X } from 'lucide-react';
import { playSound } from '../lib/sound';
import tshirtImg from '../assets/images/offer_premium_tshirt_1794601396695.jpg';
import { isActiveGlobalFashionControlId } from '../lib/firebase';
import {
  BairerProduct,
  DeliveryAreasConfig,
  OUTER_STORAGE_KEYS,
  PANT_SIZE_OPTIONS,
  ProductSizeType,
  SHIRT_SIZE_OPTIONS,
  deleteBairerProductSafe,
  getDeliveryAreasConfig,
  parseNumericStock,
  saveDeliveryAreasConfig,
  upsertBairerProduct,
} from '../lib/outerStoreSync';

function resolveInitialSizeType(product?: BairerProduct | null): ProductSizeType {
  if (
    product?.sizeType === 'shirt' ||
    product?.sizeType === 'pant' ||
    product?.sizeType === 'none' ||
    product?.sizeType === 'combo'
  ) {
    return product.sizeType;
  }
  if (product?.noSize === true) return 'none';
  if (Array.isArray(product?.sizes)) {
    if (product.sizes.length === 0) return 'none';
    const hasShirt = product.sizes.some((s) => (SHIRT_SIZE_OPTIONS as readonly string[]).includes(s));
    const hasPant = product.sizes.some((s) => (PANT_SIZE_OPTIONS as readonly string[]).includes(s));
    if (hasShirt && hasPant) return 'combo';
    if (hasPant) {
      return 'pant';
    }
    return 'shirt';
  }
  return 'shirt';
}

export type { BairerProduct };
export const BAIRER_PRODUCTS_STORAGE_KEY = OUTER_STORAGE_KEYS.PRODUCTS;

interface AddProductPageProps {
  initialProduct?: BairerProduct | null;
  onBack: () => void;
  onSaved: (products: BairerProduct[]) => void;
}

function readAndCompressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Empty image'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AddProductPage: React.FC<AddProductPageProps> = ({
  initialProduct,
  onBack,
  onSaved,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initialAreas = getDeliveryAreasConfig();

  const [photos, setPhotos] = useState<string[]>(() => {
    if (initialProduct?.images && initialProduct.images.length > 0) {
      return initialProduct.images.slice(0, 8);
    }
    if (initialProduct?.image) {
      return [initialProduct.image];
    }
    return [];
  });

  const [category, setCategory] = useState<string>(
    initialProduct?.category || 'Electronics - Smart Tech'
  );
  const [name, setName] = useState<string>(initialProduct?.name || '');
  const [price, setPrice] = useState<string>(
    initialProduct?.price !== undefined ? String(initialProduct.price) : ''
  );
  const [oldPrice, setOldPrice] = useState<string>(
    initialProduct?.oldPrice !== undefined ? String(initialProduct.oldPrice) : ''
  );
  const [stock, setStock] = useState<string>(initialProduct?.stock || '40');
  const [rating, setRating] = useState<string>(initialProduct?.rating || '4.8');
  const [description, setDescription] = useState<string>(
    initialProduct?.description || ''
  );

  const [sizeType, setSizeType] = useState<ProductSizeType>(() =>
    resolveInitialSizeType(initialProduct)
  );

  const [selectedSizes, setSelectedSizes] = useState<string[]>(() => {
    const initType = resolveInitialSizeType(initialProduct);
    if (initType === 'none') return [];
    if (initType === 'combo') {
      const comboDefaults = [...SHIRT_SIZE_OPTIONS, ...PANT_SIZE_OPTIONS];
      const existingCombo = [
        ...(Array.isArray(initialProduct?.shirtSizes) ? initialProduct.shirtSizes : []),
        ...(Array.isArray(initialProduct?.pantSizes) ? initialProduct.pantSizes : []),
        ...(Array.isArray(initialProduct?.sizes) ? initialProduct.sizes : []),
      ].filter((s) => (comboDefaults as readonly string[]).includes(s));
      return existingCombo.length > 0 ? Array.from(new Set(existingCombo)) : [...comboDefaults];
    }
    const options: readonly string[] =
      initType === 'pant' ? PANT_SIZE_OPTIONS : SHIRT_SIZE_OPTIONS;
    if (Array.isArray(initialProduct?.sizes) && initialProduct.sizes.length > 0) {
      const filtered = initialProduct.sizes.filter((s) => options.includes(s));
      if (filtered.length > 0) return filtered;
    }
    return [...options];
  });

  const [quantity, setQuantity] = useState<string>(
    initialProduct?.quantity !== undefined ? String(initialProduct.quantity) : '1'
  );

  const [area1Name, setArea1Name] = useState<string>(initialAreas.area1Name);
  const [area1Charge, setArea1Charge] = useState<string>(String(initialAreas.area1Charge));
  const [area2Name, setArea2Name] = useState<string>(initialAreas.area2Name);
  const [area2Charge, setArea2Charge] = useState<string>(String(initialAreas.area2Charge));

  const [isVisible, setIsVisible] = useState<boolean>(
    initialProduct ? initialProduct.isVisible !== false : true
  );
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const canControlDelete = isActiveGlobalFashionControlId();

  const syncGlobalAreasLive = (next: Partial<DeliveryAreasConfig>) => {
    const a1N = (next.area1Name ?? area1Name).trim();
    const a2N = (next.area2Name ?? area2Name).trim();
    const a1C = next.area1Charge ?? (area1Charge.trim() !== '' ? Number(area1Charge) : NaN);
    const a2C = next.area2Charge ?? (area2Charge.trim() !== '' ? Number(area2Charge) : NaN);
    if (a1N && a2N && !isNaN(a1C) && a1C >= 0 && !isNaN(a2C) && a2C >= 0) {
      saveDeliveryAreasConfig({
        area1Name: a1N,
        area1Charge: a1C,
        area2Name: a2N,
        area2Charge: a2C,
      });
    }
  };

  const handleSelectSizeType = (nextType: ProductSizeType) => {
    playSound('click');
    setError(null);
    setSizeType(nextType);
    if (nextType === 'none') {
      setSelectedSizes([]);
    } else if (nextType === 'combo') {
      setSelectedSizes([...SHIRT_SIZE_OPTIONS, ...PANT_SIZE_OPTIONS]);
    } else if (nextType === 'pant') {
      setSelectedSizes([...PANT_SIZE_OPTIONS]);
    } else {
      setSelectedSizes([...SHIRT_SIZE_OPTIONS]);
    }
  };

  const handleToggleSize = (size: string) => {
    playSound('click');
    setError(null);
    if (sizeType === 'none') return;
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleUploadBoxClick = () => {
    if (photos.length >= 8) {
      setError('Maximum 8 photos allowed');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = Math.max(0, 8 - photos.length);
    const filesToRead = Array.from(files).slice(0, remainingSlots);
    const loaded: string[] = [];

    for (const f of filesToRead) {
      try {
        const compressed = await readAndCompressImage(f);
        loaded.push(compressed);
      } catch (err) {}
    }

    if (loaded.length > 0) {
      playSound('click');
      setPhotos((prev) => [...prev, ...loaded].slice(0, 8));
      setError(null);
    }

    // Reset input so clicking the same box again can re-select a file if needed
    e.target.value = '';
  };

  const handleRemovePhoto = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    playSound('click');
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setError(null);
  };

  const persistProduct = async (overrideVisible?: boolean) => {
    if (isSaving) return;
    const cleanName = name.trim();
    const numericPrice = Number(price);

    if (!cleanName || !price.trim() || isNaN(numericPrice) || numericPrice <= 0) {
      playSound('lose');
      setError('Product Name ar valid Price dao');
      return;
    }

    const cleanArea1Name = area1Name.trim() || 'Chittagong';
    const cleanArea2Name = area2Name.trim() || 'Outside Chittagong';
    const numericArea1Charge =
      area1Charge.trim() !== '' && !isNaN(Number(area1Charge))
        ? Math.max(0, Number(area1Charge))
        : 60;
    const numericArea2Charge =
      area2Charge.trim() !== '' && !isNaN(Number(area2Charge))
        ? Math.max(0, Number(area2Charge))
        : 120;

    saveDeliveryAreasConfig({
      area1Name: cleanArea1Name,
      area1Charge: numericArea1Charge,
      area2Name: cleanArea2Name,
      area2Charge: numericArea2Charge,
    });

    const effectiveNoSize = sizeType === 'none';
    const selectedShirtSizes = SHIRT_SIZE_OPTIONS.filter((s) => selectedSizes.includes(s));
    const selectedPantSizes = PANT_SIZE_OPTIONS.filter((s) => selectedSizes.includes(s));
    const finalShirtSizes =
      selectedShirtSizes.length > 0 ? selectedShirtSizes : [...SHIRT_SIZE_OPTIONS];
    const finalPantSizes =
      selectedPantSizes.length > 0 ? selectedPantSizes : [...PANT_SIZE_OPTIONS];

    const activeOptions: readonly string[] =
      sizeType === 'pant' ? PANT_SIZE_OPTIONS : sizeType === 'shirt' ? SHIRT_SIZE_OPTIONS : [];
    const orderedSelectedSizes = activeOptions.filter((s) => selectedSizes.includes(s));
    const finalSizes = effectiveNoSize
      ? []
      : sizeType === 'combo'
      ? [...finalShirtSizes, ...finalPantSizes]
      : orderedSelectedSizes.length > 0
      ? orderedSelectedSizes
      : [...activeOptions];

    const numericOldPrice =
      oldPrice.trim() && !isNaN(Number(oldPrice)) ? Number(oldPrice) : numericPrice;
    const numericQty =
      quantity.trim() && !isNaN(Number(quantity)) ? Number(quantity) : 1;

    const productImages = photos.length > 0 ? photos : [tshirtImg];
    const nextVisible = overrideVisible !== undefined ? overrideVisible : isVisible;

    const parsedStockNum = parseNumericStock(stock);
    const totalStock =
      parsedStockNum !== null
        ? Math.max(parsedStockNum, initialProduct?.totalStock || parsedStockNum)
        : initialProduct?.totalStock;

    const nowIso = new Date().toISOString();
    const savedRecord: BairerProduct = {
      id: initialProduct?.id || `bp_${Date.now()}`,
      name: cleanName,
      category: category.trim() || 'Electronics - Smart Tech',
      price: numericPrice,
      oldPrice: numericOldPrice,
      stock: stock.trim() || '40',
      totalStock,
      rating: rating.trim() || '4.8',
      description: description.trim(),
      sizeType,
      sizes: finalSizes,
      ...(sizeType === 'combo'
        ? { shirtSizes: finalShirtSizes, pantSizes: finalPantSizes }
        : {}),
      noSize: effectiveNoSize,
      quantity: numericQty,
      area1Name: cleanArea1Name,
      area1Charge: numericArea1Charge,
      area2Name: cleanArea2Name,
      area2Charge: numericArea2Charge,
      images: productImages,
      image: productImages[0],
      isVisible: nextVisible,
      createdAt: initialProduct?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    setIsSaving(true);
    setError(null);
    try {
      const updated = await upsertBairerProduct(savedRecord);
      playSound('win');
      onSaved(updated);
    } catch (err) {
      playSound('lose');
      setError(
        err instanceof Error && err.message
          ? `Failed to save product: ${err.message}`
          : 'Failed to save product to database. Please check connection and try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleHideProduct = () => {
    if (isSaving) return;
    if (initialProduct) {
      const nextVis = !isVisible;
      setIsVisible(nextVis);
      void persistProduct(nextVis);
    } else {
      void persistProduct(false);
    }
  };

  const handleDeleteProduct = () => {
    if (!initialProduct) {
      playSound('click');
      onBack();
      return;
    }
    if (!isActiveGlobalFashionControlId()) {
      playSound('lose');
      return;
    }
    playSound('click');
    setShowDeleteConfirm(true);
  };

  const handleConfirmDeleteProduct = async () => {
    if (!initialProduct || !isActiveGlobalFashionControlId() || isDeleting) return;
    setIsDeleting(true);
    playSound('click');
    try {
      const res = await deleteBairerProductSafe(initialProduct.id);
      if (res.success) {
        setShowDeleteConfirm(false);
        onSaved(res.products);
      } else {
        setError(res.error || 'Only Global Fashion Control ID can delete products.');
        setShowDeleteConfirm(false);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#f7eedc] text-[#3a2a1d] overflow-y-auto">
      {/* TOP HEADER */}
      <header className="sticky top-0 z-40 w-full bg-[#f7eedc]/95 backdrop-blur-xs border-b border-[#e5d5b7] px-4 sm:px-6 py-3.5">
        <div className="w-full max-w-3xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back to Outer Store Control"
            className="w-9 h-9 rounded-xl bg-white/80 hover:bg-white border border-[#decbb0] text-[#3a2a1d] flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base sm:text-xl font-extrabold text-[#3a2a1d] truncate">
            Product Details - Outer Store Control
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
        {/* TOP: SINGLE UPLOAD PRODUCT PHOTO BOX (Up to 8 photos) */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleUploadBoxClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleUploadBoxClick();
            }
          }}
          className="w-full border-2 border-dashed border-[#9a7b5c] rounded-2xl bg-[#fbf5e8] hover:bg-[#f6eddb] p-5 transition cursor-pointer select-none"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center text-center gap-1.5">
            <Camera className="w-9 h-9 text-[#7c5333]" />
            <p className="text-sm sm:text-base font-bold text-[#3a2a1d]">
              Upload Product Photo
            </p>
            <p className="text-[11px] font-semibold text-[#7c6650]">
              {photos.length}/8 photos selected
            </p>
          </div>

          {photos.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {photos.map((src, idx) => (
                <div
                  key={`${idx}-${src.slice(0, 24)}`}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white border border-[#cbb799] overflow-hidden shadow-xs shrink-0"
                >
                  <img
                    src={src}
                    alt={`Product photo ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {/* Number Badge */}
                  <span className="absolute bottom-1 left-1 min-w-[18px] h-[18px] px-1 rounded bg-[#231a14]/90 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  {/* Delete X Button */}
                  <button
                    type="button"
                    aria-label={`Remove photo ${idx + 1}`}
                    onClick={(e) => handleRemovePhoto(e, idx)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white/95 hover:bg-rose-600 text-[#231a14] hover:text-white border border-[#231a14]/30 flex items-center justify-center cursor-pointer transition"
                  >
                    <X className="w-3 h-3 stroke-[2.5]" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FORM CARD - 2-COLUMN GRID */}
        <section className="w-full bg-white rounded-3xl p-4 sm:p-5 border border-[#eadcc5] shadow-sm space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            {/* Row 1: Category | Product Name */}
            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                CATEGORY
              </label>
              <input
                type="text"
                list="bairer-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Electronics - Smart Tech"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-semibold text-[#2b2118] text-center focus:border-[#8c5a3c] focus:outline-none"
              />
              <datalist id="bairer-categories">
                <option value="Electronics - Smart Tech" />
                <option value="Fashion" />
                <option value="Beauty & Care" />
                <option value="Furniture" />
                <option value="Toys" />
                <option value="Health" />
              </datalist>
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                PRODUCT NAME
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="Enter product name"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-semibold text-[#2b2118] text-center placeholder:text-[#9c8e7c] focus:border-[#8c5a3c] focus:outline-none"
              />
            </div>

            {/* Row 2: Price | Old Price */}
            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                PRICE
              </label>
              <input
                type="number"
                min="1"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError(null);
                }}
                placeholder="850"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] text-center placeholder:text-[#9c8e7c] focus:border-[#8c5a3c] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                OLD PRICE
              </label>
              <input
                type="number"
                min="0"
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="1200"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] text-center placeholder:text-[#9c8e7c] focus:border-[#8c5a3c] focus:outline-none"
              />
            </div>

            {/* Row 3: Stock | Rating */}
            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                STOCK
              </label>
              <input
                type="text"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="40"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-semibold text-[#2b2118] text-center focus:border-[#8c5a3c] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                RATING
              </label>
              <input
                type="text"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="4.8"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] text-center focus:border-[#8c5a3c] focus:outline-none"
              />
            </div>

            {/* Row 4: Description full width */}
            <div className="col-span-2 space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                DESCRIPTION
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter product description..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm text-[#2b2118] placeholder:text-[#9c8e7c] focus:border-[#8c5a3c] focus:outline-none resize-y"
              />
            </div>

            {/* SIZE TYPE & AVAILABLE SIZES SECTION */}
            <div className="col-span-2 space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838]">
                  SIZE TYPE
                </span>
                <span className="text-[11px] font-bold text-[#7c6650]">
                  {sizeType === 'none'
                    ? 'No Size'
                    : sizeType === 'combo'
                    ? `Shirt: ${SHIRT_SIZE_OPTIONS.filter((s) => selectedSizes.includes(s)).join(', ') || SHIRT_SIZE_OPTIONS.join(', ')} | Pant: ${PANT_SIZE_OPTIONS.filter((s) => selectedSizes.includes(s)).join(', ') || PANT_SIZE_OPTIONS.join(', ')}`
                    : sizeType === 'pant'
                    ? `Pant: ${PANT_SIZE_OPTIONS.filter((s) => selectedSizes.includes(s)).join(', ') || PANT_SIZE_OPTIONS.join(', ')}`
                    : `Shirt: ${SHIRT_SIZE_OPTIONS.filter((s) => selectedSizes.includes(s)).join(', ') || SHIRT_SIZE_OPTIONS.join(', ')}`}
                </span>
              </div>

              <div className="rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] p-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'shirt', label: 'Shirt Size' },
                      { id: 'pant', label: 'Pant Size' },
                      { id: 'none', label: 'No Size' },
                      { id: 'combo', label: 'Combo - Shirt + Pant' },
                    ] as const
                  ).map((opt) => {
                    const active = sizeType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectSizeType(opt.id)}
                        className={`py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer transition ${
                          active
                            ? opt.id === 'none'
                              ? 'bg-[#22A55B] border-[#22A55B] text-white shadow-xs'
                              : 'bg-[#8c5a3c] border-[#8c5a3c] text-white shadow-xs'
                            : 'bg-white border-[#d6cbb7] text-[#3a2a1d] hover:border-[#8c5a3c]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {sizeType === 'combo' ? (
                  <div className="space-y-2.5 pt-1">
                    <div className="space-y-1">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5c4838]">
                        Shirt Size
                      </span>
                      <div className="grid grid-cols-5 gap-2">
                        {SHIRT_SIZE_OPTIONS.map((sz) => {
                          const checked = selectedSizes.includes(sz);
                          return (
                            <label
                              key={`combo-shirt-${sz}`}
                              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer select-none transition ${
                                checked
                                  ? 'bg-[#8c5a3c] border-[#8c5a3c] text-white shadow-xs'
                                  : 'bg-white border-[#d6cbb7] text-[#3a2a1d] hover:border-[#8c5a3c]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleSize(sz)}
                                className="accent-[#8c5a3c] w-3.5 h-3.5 cursor-pointer"
                              />
                              <span>{sz}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#5c4838]">
                        Pant Size
                      </span>
                      <div className="grid grid-cols-4 gap-2">
                        {PANT_SIZE_OPTIONS.map((sz) => {
                          const checked = selectedSizes.includes(sz);
                          return (
                            <label
                              key={`combo-pant-${sz}`}
                              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer select-none transition ${
                                checked
                                  ? 'bg-[#8c5a3c] border-[#8c5a3c] text-white shadow-xs'
                                  : 'bg-white border-[#d6cbb7] text-[#3a2a1d] hover:border-[#8c5a3c]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleSize(sz)}
                                className="accent-[#8c5a3c] w-3.5 h-3.5 cursor-pointer"
                              />
                              <span>{sz}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  sizeType !== 'none' && (
                    <div
                      className={`grid gap-2 ${
                        sizeType === 'pant' ? 'grid-cols-4' : 'grid-cols-5'
                      }`}
                    >
                      {(sizeType === 'pant' ? PANT_SIZE_OPTIONS : SHIRT_SIZE_OPTIONS).map((sz) => {
                        const checked = selectedSizes.includes(sz);
                        return (
                          <label
                            key={sz}
                            className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer select-none transition ${
                              checked
                                ? 'bg-[#8c5a3c] border-[#8c5a3c] text-white shadow-xs'
                                : 'bg-white border-[#d6cbb7] text-[#3a2a1d] hover:border-[#8c5a3c]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleSize(sz)}
                              className="accent-[#8c5a3c] w-3.5 h-3.5 cursor-pointer"
                            />
                            <span>{sz}</span>
                          </label>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* GLOBAL DELIVERY AREAS SECTION */}
            <div className="col-span-2 rounded-2xl bg-[#fbf5e8] border border-[#decbb0] p-3 sm:p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838]">
                  DELIVERY AREAS (GLOBAL)
                </span>
                <span className="text-[10px] font-bold text-[#7c6650]">
                  Auto-updates Product, Checkout &amp; Confirm
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[10px] font-extrabold tracking-wider uppercase text-[#5c4838]">
                    AREA 1 NAME
                  </label>
                  <input
                    type="text"
                    value={area1Name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setArea1Name(val);
                      syncGlobalAreasLive({ area1Name: val });
                    }}
                    placeholder="Chittagong"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] focus:border-[#8c5a3c] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-extrabold tracking-wider uppercase text-[#5c4838]">
                    AREA 1 CHARGE (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={area1Charge}
                    onChange={(e) => {
                      const val = e.target.value;
                      setArea1Charge(val);
                      if (val.trim() !== '' && !isNaN(Number(val))) {
                        syncGlobalAreasLive({ area1Charge: Math.max(0, Number(val)) });
                      }
                    }}
                    placeholder="60"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] text-center focus:border-[#8c5a3c] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-extrabold tracking-wider uppercase text-[#5c4838]">
                    AREA 2 NAME
                  </label>
                  <input
                    type="text"
                    value={area2Name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setArea2Name(val);
                      syncGlobalAreasLive({ area2Name: val });
                    }}
                    placeholder="Outside Chittagong"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] focus:border-[#8c5a3c] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-extrabold tracking-wider uppercase text-[#5c4838]">
                    AREA 2 CHARGE (৳)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={area2Charge}
                    onChange={(e) => {
                      const val = e.target.value;
                      setArea2Charge(val);
                      if (val.trim() !== '' && !isNaN(Number(val))) {
                        syncGlobalAreasLive({ area2Charge: Math.max(0, Number(val)) });
                      }
                    }}
                    placeholder="120"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] text-center focus:border-[#8c5a3c] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Row 6: Quantity | Visibility Status */}
            <div className="space-y-1">
              <label className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                QUANTITY
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="1"
                className="w-full px-3 py-2.5 rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] text-xs sm:text-sm font-bold text-[#2b2118] text-center focus:border-[#8c5a3c] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-[#5c4838] text-center">
                STORE STATUS
              </span>
              <div className="w-full h-[42px] rounded-xl bg-[#f7f2e7] border border-[#d6cbb7] flex items-center justify-center text-xs font-bold text-[#7c6650]">
                {isVisible ? 'Visible in Store' : 'Hidden from Store'}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold text-center">
              {error}
            </div>
          )}
        </section>

        {/* BOTTOM BUTTONS */}
        <div className="space-y-3 pb-4">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void persistProduct()}
            className="w-full py-3.5 rounded-xl bg-[#8c5a3c] hover:bg-[#764a30] disabled:opacity-60 text-white font-extrabold text-sm tracking-wider uppercase shadow-sm transition cursor-pointer active:scale-[0.99]"
          >
            {isSaving ? 'SAVING TO DATABASE...' : 'SAVE CHANGES'}
          </button>

          <div className={`grid gap-3 ${canControlDelete && initialProduct ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleHideProduct}
              className="w-full py-3 rounded-xl bg-white hover:bg-[#f9f3e8] disabled:opacity-60 border border-[#c9bba5] text-[#5c534a] font-extrabold text-xs sm:text-sm uppercase tracking-wide transition cursor-pointer active:scale-[0.98]"
            >
              {isVisible ? 'HIDE PRODUCT' : 'SHOW PRODUCT'}
            </button>

            {canControlDelete && initialProduct && (
              <button
                type="button"
                onClick={handleDeleteProduct}
                className="w-full py-3 rounded-xl bg-white hover:bg-rose-50 border-2 border-rose-600 text-rose-600 font-extrabold text-xs sm:text-sm uppercase tracking-wide transition cursor-pointer active:scale-[0.98]"
              >
                DELETE PRODUCT
              </button>
            )}
          </div>
        </div>
      </main>

      {showDeleteConfirm && initialProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#decbb0] p-5 shadow-2xl space-y-4 text-center">
            <h3 className="text-base font-extrabold text-[#2b2118]">
              Confirm Delete
            </h3>
            <p className="text-sm font-bold text-[#3a2a1d] leading-relaxed">
              Tumi ki sotti ei product ta delete korte chao?
            </p>
            <p className="text-xs font-semibold text-[#7c6650] truncate">
              {initialProduct.name}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  playSound('click');
                  setShowDeleteConfirm(false);
                }}
                className="py-2.5 rounded-xl bg-[#f5ead9] hover:bg-[#ead8be] border border-[#d6cbb7] text-[#3a2a1d] font-extrabold text-sm cursor-pointer transition"
              >
                NO
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteProduct}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm cursor-pointer transition disabled:opacity-60"
              >
                {isDeleting ? '...' : 'YES'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
