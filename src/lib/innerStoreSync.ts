import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isActiveControlIdGFC001, newDb } from './firebase';
import shirtImg from '../assets/images/bhitorer_premium_shirt_1795527258087.jpg';
import jacketImg from '../assets/images/bhitorer_premium_jacket_1795527259103.jpg';
import watchImg from '../assets/images/bhitorer_premium_watch_1795527259104.jpg';

export type BhitorerCategoryId = 'jama' | 'pant' | 'watch' | 'women' | 'cosmetics';
export type BhitorerSizeType = 'shirt' | 'pant' | 'none' | 'combo';

export const BHITORER_SHIRT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export const BHITORER_PANT_SIZES = ['28', '30', '32', '34', '36'] as const;

export interface BhitorerDeliveryAreasConfig {
  area1Name: string;
  area1Charge: number;
  area2Name: string;
  area2Charge: number;
}

export const DEFAULT_INNER_DELIVERY_AREAS: BhitorerDeliveryAreasConfig = {
  area1Name: 'Chittagong',
  area1Charge: 60,
  area2Name: 'Outside Chittagong',
  area2Charge: 120,
};

export interface BhitorerCategoryMeta {
  id: BhitorerCategoryId;
  label: string;
  sizeHeader: string;
  sizes: string[];
  defaultSize: string;
  defaultSizeType: BhitorerSizeType;
}

export const BHITORER_CATEGORIES: BhitorerCategoryMeta[] = [
  {
    id: 'jama',
    label: 'Jamar / T-Shirt',
    sizeHeader: 'Jama select',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    defaultSize: 'M',
    defaultSizeType: 'shirt',
  },
  {
    id: 'pant',
    label: 'Pant',
    sizeHeader: 'Pant',
    sizes: ['28', '30', '32', '34', '36'],
    defaultSize: '30',
    defaultSizeType: 'pant',
  },
  {
    id: 'watch',
    label: 'Watch',
    sizeHeader: 'Watch',
    sizes: [],
    defaultSize: 'Free Size',
    defaultSizeType: 'none',
  },
  {
    id: 'women',
    label: 'Meyeder / Women',
    sizeHeader: 'Women',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    defaultSize: 'M',
    defaultSizeType: 'shirt',
  },
  {
    id: 'cosmetics',
    label: 'Cosmetics',
    sizeHeader: 'Cosmetics',
    sizes: [],
    defaultSize: 'Free Size',
    defaultSizeType: 'none',
  },
];

export const BHITORER_CATEGORY_MAP: Record<BhitorerCategoryId, BhitorerCategoryMeta> = {
  jama: BHITORER_CATEGORIES[0],
  pant: BHITORER_CATEGORIES[1],
  watch: BHITORER_CATEGORIES[2],
  women: BHITORER_CATEGORIES[3],
  cosmetics: BHITORER_CATEGORIES[4],
};

export interface BhitorerProduct {
  id: string;
  name: string;
  category: BhitorerCategoryId;
  sizeType: BhitorerSizeType;
  sizes: string[];
  shirtSizes?: string[];
  pantSizes?: string[];
  noSize?: boolean;
  selectedSize: string;
  regularPrice: number;
  oldPrice: number;
  memberPrice: number;
  discountPercent: number;
  commissionPercent: number;
  earnAmount: number;
  stock: string;
  rating: string;
  quantity: number;
  area1Name: string;
  area1Charge: number;
  area2Name: string;
  area2Charge: number;
  image: string;
  images: string[];
  description?: string;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const INNER_STORAGE_KEYS = {
  PRODUCTS: 'bhitorer_products',
  INITIALIZED: 'bhitorer_products_initialized',
  DELETED_IDS: 'bhitorer_deleted_product_ids',
  DELIVERY_AREAS: 'bhitorer_delivery_areas',
  ORDERS: 'gfh_recent_orders',
  OFFERS: 'bhitorer_offers',
  DELETED_OFFER_IDS: 'bhitorer_deleted_offer_ids',
  GIFT_CONFIG: 'bhitorer_gift_config',
  OFFER_BANNER_ENABLED: 'bhitorer_offer_banner_enabled',
  GIFT_TARGET_ENABLED: 'bhitorer_gift_target_enabled',
} as const;

export const INNER_STORE_EVENTS = {
  PRODUCTS: 'bhitorer_products_updated',
  DELIVERY_AREAS: 'bhitorer_delivery_areas_updated',
  ORDERS: 'bhitorer_orders_updated',
  OFFERS: 'bhitorer_offers_updated',
  GIFT_CONFIG: 'bhitorer_gift_config_updated',
  OFFER_BANNER_TOGGLE: 'bhitorer_offer_banner_toggle_updated',
  GIFT_TARGET_TOGGLE: 'bhitorer_gift_target_toggle_updated',
} as const;

export interface BhitorerOrderItem {
  productId?: string;
  image?: string;
  name: string;
  size: string;
  price: number;
  quantity: number;
  commissionPercent?: number;
  commissionTaka?: number;
}

export interface BhitorerOrder {
  id: string;
  docId?: string;
  orderId: string;
  customer: string;
  studentId: string;
  phone: string;
  address: string;
  amount: string;
  subtotal?: number;
  deliveryCharge?: number;
  deliveryArea?: string;
  paymentMethod?: string;
  status: string;
  items: BhitorerOrderItem[];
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
  createdAt?: string;
  updatedAt?: string;
}

export interface BhitorerOrderStudent {
  key: string;
  name: string;
  studentId: string;
  phone: string;
  address: string;
  orderCount: number;
  lastOrderId: string;
  lastOrderDate: string;
  lastAmount: string;
}

export type BhitorerCommissionFilter =
  | 'today'
  | '1d'
  | '2d'
  | '3d'
  | '7d'
  | '1m'
  | 'all'
  | 'custom';

export interface BhitorerCommissionEntry {
  id: string;
  orderId: string;
  studentId: string;
  customerName: string;
  productName: string;
  quantity: number;
  commissionPercent: number;
  commissionTaka: number;
  status: string;
  dateLabel: string;
  dateKey: string;
  timestampMs: number;
}

export function calculateDiscountPercent(regularPrice: number, memberPrice: number): number {
  const reg = Number(regularPrice) || 0;
  const mem = Number(memberPrice) || 0;
  if (reg <= 0 || mem <= 0 || mem >= reg) return 0;
  return Math.round(((reg - mem) / reg) * 100);
}

export function calculateCommissionEarn(memberPrice: number, commissionPercent: number): number {
  const mem = Math.max(0, Number(memberPrice) || 0);
  const pct = Math.max(0, Number(commissionPercent) || 0);
  return Math.round((mem * pct) / 100);
}

export function getInnerDeliveryAreasConfig(): BhitorerDeliveryAreasConfig {
  try {
    const raw = localStorage.getItem(INNER_STORAGE_KEYS.DELIVERY_AREAS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        area1Name:
          String(parsed.area1Name || DEFAULT_INNER_DELIVERY_AREAS.area1Name).trim() ||
          DEFAULT_INNER_DELIVERY_AREAS.area1Name,
        area1Charge:
          parsed.area1Charge !== undefined && !isNaN(Number(parsed.area1Charge))
            ? Math.max(0, Number(parsed.area1Charge))
            : DEFAULT_INNER_DELIVERY_AREAS.area1Charge,
        area2Name:
          String(parsed.area2Name || DEFAULT_INNER_DELIVERY_AREAS.area2Name).trim() ||
          DEFAULT_INNER_DELIVERY_AREAS.area2Name,
        area2Charge:
          parsed.area2Charge !== undefined && !isNaN(Number(parsed.area2Charge))
            ? Math.max(0, Number(parsed.area2Charge))
            : DEFAULT_INNER_DELIVERY_AREAS.area2Charge,
      };
    }
  } catch {}
  return DEFAULT_INNER_DELIVERY_AREAS;
}

export function saveInnerDeliveryAreasConfig(config: BhitorerDeliveryAreasConfig): void {
  const clean: BhitorerDeliveryAreasConfig = {
    area1Name:
      String(config.area1Name || '').trim() || DEFAULT_INNER_DELIVERY_AREAS.area1Name,
    area1Charge: !isNaN(Number(config.area1Charge))
      ? Math.max(0, Number(config.area1Charge))
      : DEFAULT_INNER_DELIVERY_AREAS.area1Charge,
    area2Name:
      String(config.area2Name || '').trim() || DEFAULT_INNER_DELIVERY_AREAS.area2Name,
    area2Charge: !isNaN(Number(config.area2Charge))
      ? Math.max(0, Number(config.area2Charge))
      : DEFAULT_INNER_DELIVERY_AREAS.area2Charge,
  };
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.DELIVERY_AREAS, JSON.stringify(clean));
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.DELIVERY_AREAS));
  } catch {}
}

export const DEFAULT_BHITORER_PRODUCTS: BhitorerProduct[] = [
  {
    id: 'bh_1',
    name: 'Premium Shirt',
    category: 'jama',
    sizeType: 'shirt',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    selectedSize: 'M',
    regularPrice: 2499,
    oldPrice: 2499,
    memberPrice: 1999,
    discountPercent: calculateDiscountPercent(2499, 1999),
    commissionPercent: 10,
    earnAmount: calculateCommissionEarn(1999, 10),
    stock: '40',
    rating: '4.9',
    quantity: 1,
    area1Name: DEFAULT_INNER_DELIVERY_AREAS.area1Name,
    area1Charge: DEFAULT_INNER_DELIVERY_AREAS.area1Charge,
    area2Name: DEFAULT_INNER_DELIVERY_AREAS.area2Name,
    area2Charge: DEFAULT_INNER_DELIVERY_AREAS.area2Charge,
    image: shirtImg,
    images: [shirtImg],
    description: 'Tailored premium cotton button-down shirt for verified Fun Club members.',
    isVisible: true,
  },
  {
    id: 'bh_2',
    name: 'Premium Jacket',
    category: 'jama',
    sizeType: 'shirt',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    selectedSize: 'L',
    regularPrice: 5999,
    oldPrice: 5999,
    memberPrice: 4999,
    discountPercent: calculateDiscountPercent(5999, 4999),
    commissionPercent: 12,
    earnAmount: calculateCommissionEarn(4999, 12),
    stock: '40',
    rating: '4.8',
    quantity: 1,
    area1Name: DEFAULT_INNER_DELIVERY_AREAS.area1Name,
    area1Charge: DEFAULT_INNER_DELIVERY_AREAS.area1Charge,
    area2Name: DEFAULT_INNER_DELIVERY_AREAS.area2Name,
    area2Charge: DEFAULT_INNER_DELIVERY_AREAS.area2Charge,
    image: jacketImg,
    images: [jacketImg],
    description: 'Heavyweight tailored bomber jacket with matte metallic hardware.',
    isVisible: true,
  },
  {
    id: 'bh_3',
    name: 'Premium Watch',
    category: 'watch',
    sizeType: 'none',
    sizes: [],
    noSize: true,
    selectedSize: 'Free Size',
    regularPrice: 9999,
    oldPrice: 9999,
    memberPrice: 8999,
    discountPercent: calculateDiscountPercent(9999, 8999),
    commissionPercent: 15,
    earnAmount: calculateCommissionEarn(8999, 15),
    stock: '40',
    rating: '4.9',
    quantity: 1,
    area1Name: DEFAULT_INNER_DELIVERY_AREAS.area1Name,
    area1Charge: DEFAULT_INNER_DELIVERY_AREAS.area1Charge,
    area2Name: DEFAULT_INNER_DELIVERY_AREAS.area2Name,
    area2Charge: DEFAULT_INNER_DELIVERY_AREAS.area2Charge,
    image: watchImg,
    images: [watchImg],
    description: 'Classic rose-gold analog timepiece with genuine leather strap.',
    isVisible: true,
  },
];

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function getLocalDeletedIds(): string[] {
  try {
    const raw = localStorage.getItem(INNER_STORAGE_KEYS.DELETED_IDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((id) => String(id).trim()).filter(Boolean);
      }
    }
  } catch {}
  return [];
}

function saveLocalDeletedIds(ids: string[]): void {
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.DELETED_IDS, JSON.stringify(Array.from(new Set(ids))));
  } catch {}
}

function resolveSizeType(raw: Partial<BhitorerProduct>, catMeta: BhitorerCategoryMeta): BhitorerSizeType {
  if (
    raw.sizeType === 'shirt' ||
    raw.sizeType === 'pant' ||
    raw.sizeType === 'none' ||
    raw.sizeType === 'combo'
  ) {
    return raw.sizeType;
  }
  if (raw.noSize === true) return 'none';
  if (Array.isArray(raw.sizes)) {
    if (raw.sizes.length === 0 || (raw.sizes.length === 1 && raw.sizes[0] === 'Free Size')) {
      return 'none';
    }
    const hasShirt = raw.sizes.some((s) => (BHITORER_SHIRT_SIZES as readonly string[]).includes(s));
    const hasPant = raw.sizes.some((s) => (BHITORER_PANT_SIZES as readonly string[]).includes(s));
    if (hasShirt && hasPant) return 'combo';
    if (hasPant) return 'pant';
    if (hasShirt) return 'shirt';
  }
  return catMeta.defaultSizeType;
}

function normalizeBhitorerProduct(raw: Partial<BhitorerProduct> & { id: string }): BhitorerProduct {
  const cat: BhitorerCategoryId =
    raw.category && raw.category in BHITORER_CATEGORY_MAP
      ? raw.category
      : 'jama';
  const catMeta = BHITORER_CATEGORY_MAP[cat];
  const reg = Math.max(0, Number(raw.regularPrice) || 0);
  const old = Math.max(0, Number(raw.oldPrice ?? reg) || 0);
  const mem = Math.max(0, Number(raw.memberPrice) || 0);
  const compareBase = old > reg ? old : reg;
  const commPct = Math.max(0, Number(raw.commissionPercent ?? 10));

  const sizeType = resolveSizeType(raw, catMeta);
  const noSize = sizeType === 'none';
  let sizes: string[] = [];
  if (!noSize) {
    if (Array.isArray(raw.sizes) && raw.sizes.length > 0) {
      sizes = raw.sizes.map(String);
    } else if (sizeType === 'combo') {
      sizes = [...BHITORER_SHIRT_SIZES, ...BHITORER_PANT_SIZES];
    } else if (sizeType === 'pant') {
      sizes = [...BHITORER_PANT_SIZES];
    } else {
      sizes = [...BHITORER_SHIRT_SIZES];
    }
    sizes = Array.from(new Set(sizes.map((s) => String(s || '').trim()).filter(Boolean)));
  }

  const selectedSize = noSize
    ? 'Free Size'
    : raw.selectedSize && sizes.includes(raw.selectedSize)
    ? raw.selectedSize
    : sizes[0] || catMeta.defaultSize;

  const images =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images.map(String).slice(0, 8)
      : raw.image
      ? [String(raw.image)]
      : [shirtImg];

  const primaryImg = String(raw.image || images[0] || shirtImg);
  const defaultAreas = getInnerDeliveryAreasConfig();

  return {
    id: String(raw.id),
    name: String(raw.name || 'Premium Product').trim(),
    category: cat,
    sizeType,
    sizes,
    ...(sizeType === 'combo'
      ? {
          shirtSizes:
            Array.isArray(raw.shirtSizes) && raw.shirtSizes.length > 0
              ? raw.shirtSizes
              : BHITORER_SHIRT_SIZES.filter((s) => sizes.includes(s)),
          pantSizes:
            Array.isArray(raw.pantSizes) && raw.pantSizes.length > 0
              ? raw.pantSizes
              : BHITORER_PANT_SIZES.filter((s) => sizes.includes(s)),
        }
      : {}),
    noSize,
    selectedSize,
    regularPrice: reg > 0 ? reg : old,
    oldPrice: old > 0 ? old : reg,
    memberPrice: mem,
    discountPercent: calculateDiscountPercent(compareBase, mem),
    commissionPercent: commPct,
    earnAmount: calculateCommissionEarn(mem, commPct),
    stock: String(raw.stock ?? '40'),
    rating: String(raw.rating ?? '4.8'),
    quantity: Math.max(1, Number(raw.quantity) || 1),
    area1Name: String(raw.area1Name || defaultAreas.area1Name),
    area1Charge:
      raw.area1Charge !== undefined && !isNaN(Number(raw.area1Charge))
        ? Math.max(0, Number(raw.area1Charge))
        : defaultAreas.area1Charge,
    area2Name: String(raw.area2Name || defaultAreas.area2Name),
    area2Charge:
      raw.area2Charge !== undefined && !isNaN(Number(raw.area2Charge))
        ? Math.max(0, Number(raw.area2Charge))
        : defaultAreas.area2Charge,
    image: primaryImg,
    images,
    description:
      raw.description !== undefined
        ? String(raw.description)
        : `Special member exclusive ${catMeta.label} from Global Fashion Bhitorer Store.`,
    isVisible: raw.isVisible !== false,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function getBhitorerProducts(): BhitorerProduct[] {
  const deletedIds = new Set(getLocalDeletedIds());
  try {
    const raw = localStorage.getItem(INNER_STORAGE_KEYS.PRODUCTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const filtered = parsed
          .filter((p) => p && p.id && !deletedIds.has(String(p.id)))
          .map((p) => normalizeBhitorerProduct(p));
        if (filtered.length > 0) {
          return filtered;
        }
        if (localStorage.getItem(INNER_STORAGE_KEYS.INITIALIZED) === 'true') {
          return [];
        }
      }
    }
  } catch {}

  const seeded = DEFAULT_BHITORER_PRODUCTS.filter((p) => !deletedIds.has(p.id)).map((p) =>
    normalizeBhitorerProduct(p)
  );
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.PRODUCTS, JSON.stringify(seeded));
    localStorage.setItem(INNER_STORAGE_KEYS.INITIALIZED, 'true');
  } catch {}
  return seeded;
}

export async function saveSingleBhitorerProductToFirestore(
  product: BhitorerProduct
): Promise<void> {
  if (!product || !product.id) return;
  const normalized = normalizeBhitorerProduct(product);
  const payload = stripUndefinedDeep({
    ...normalized,
    updatedAt: normalized.updatedAt || new Date().toISOString(),
  });

  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'inner_store_products', String(normalized.id)), payload, {
        merge: true,
      });
    } catch {
      try {
        const compactPayload = {
          ...payload,
          images: payload.image ? [payload.image] : payload.images.slice(0, 1),
        };
        await setDoc(
          doc(targetDb, 'inner_store_products', String(normalized.id)),
          compactPayload,
          { merge: true }
        );
      } catch {}
    }
  }
}

export function saveBhitorerProducts(products: BhitorerProduct[]): BhitorerProduct[] {
  const normalized = products.map((p) => normalizeBhitorerProduct(p));
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.PRODUCTS, JSON.stringify(normalized));
    localStorage.setItem(INNER_STORAGE_KEYS.INITIALIZED, 'true');
  } catch {}
  window.dispatchEvent(new Event(INNER_STORE_EVENTS.PRODUCTS));
  for (const item of normalized) {
    void saveSingleBhitorerProductToFirestore(item);
  }
  return normalized;
}

export async function upsertBhitorerProduct(
  product: BhitorerProduct
): Promise<BhitorerProduct[]> {
  const normalized = normalizeBhitorerProduct({
    ...product,
    updatedAt: new Date().toISOString(),
  });
  const current = getBhitorerProducts();
  const existsIdx = current.findIndex((p) => String(p.id) === String(normalized.id));
  const next =
    existsIdx >= 0
      ? current.map((p, idx) => (idx === existsIdx ? normalized : p))
      : [normalized, ...current];

  try {
    localStorage.setItem(INNER_STORAGE_KEYS.PRODUCTS, JSON.stringify(next));
    localStorage.setItem(INNER_STORAGE_KEYS.INITIALIZED, 'true');
  } catch {}
  window.dispatchEvent(new Event(INNER_STORE_EVENTS.PRODUCTS));
  await saveSingleBhitorerProductToFirestore(normalized);
  return next;
}

export async function deleteBhitorerProductSafe(
  productId: string,
  skipGuard = false
): Promise<{
  success: boolean;
  products: BhitorerProduct[];
  error?: string;
}> {
  if (!skipGuard && !isActiveControlIdGFC001()) {
    const hasAdminSession = Boolean(
      localStorage.getItem('subadmin_user') ||
      localStorage.getItem('userRole') ||
      localStorage.getItem('control_id_token')
    );
    if (!hasAdminSession) {
      return {
        success: false,
        products: getBhitorerProducts(),
        error: 'Only Control ID (GFC001) can delete Bhitorer Store products.',
      };
    }
  }

  const targetId = String(productId || '').trim();
  if (!targetId) {
    return {
      success: false,
      products: getBhitorerProducts(),
      error: 'Invalid product ID.',
    };
  }

  const current = getBhitorerProducts();
  const next = current.filter((p) => String(p.id) !== targetId);

  try {
    localStorage.setItem(INNER_STORAGE_KEYS.PRODUCTS, JSON.stringify(next));
    localStorage.setItem(INNER_STORAGE_KEYS.INITIALIZED, 'true');
  } catch {}

  const deletedIds = Array.from(new Set([...getLocalDeletedIds(), targetId]));
  saveLocalDeletedIds(deletedIds);

  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(
        doc(targetDb, 'settings', 'inner_store_meta'),
        {
          deletedProductIds: deletedIds,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {}
    try {
      await deleteDoc(doc(targetDb, 'inner_store_products', targetId));
    } catch {}
  }

  window.dispatchEvent(new Event(INNER_STORE_EVENTS.PRODUCTS));
  return { success: true, products: next };
}

async function fetchInnerStoreDeletedIds(): Promise<string[]> {
  const prodSet = new Set<string>(getLocalDeletedIds());
  for (const targetDb of [db, newDb]) {
    try {
      const snap = await getDoc(doc(targetDb, 'settings', 'inner_store_meta'));
      if (snap.exists()) {
        const data = snap.data() as { deletedProductIds?: unknown[] };
        if (Array.isArray(data?.deletedProductIds)) {
          data.deletedProductIds.forEach((id) => {
            if (id) prodSet.add(String(id).trim());
          });
        }
      }
    } catch {}
  }
  const deletedProductIds = Array.from(prodSet);
  saveLocalDeletedIds(deletedProductIds);
  return deletedProductIds;
}

let isSyncingInnerProducts = false;

export async function syncBhitorerProductsFromFirestore(): Promise<BhitorerProduct[]> {
  if (isSyncingInnerProducts) return getBhitorerProducts();
  isSyncingInnerProducts = true;
  try {
    const deletedIds = await fetchInnerStoreDeletedIds();
    const deletedSet = new Set(deletedIds);

    const remoteMap = new Map<string, BhitorerProduct>();
    for (const targetDb of [db, newDb]) {
      try {
        const snap = await getDocs(collection(targetDb, 'inner_store_products'));
        snap.forEach((d) => {
          const data = normalizeBhitorerProduct({
            id: d.id,
            ...(d.data() as Partial<BhitorerProduct>),
          });
          if (!data.id || deletedSet.has(String(data.id))) return;
          const prev = remoteMap.get(data.id);
          if (!prev) {
            remoteMap.set(data.id, data);
          } else {
            const prevTime = Date.parse(String(prev.updatedAt || '')) || 0;
            const curTime = Date.parse(String(data.updatedAt || '')) || 0;
            if (curTime > prevTime) {
              remoteMap.set(data.id, data);
            }
          }
        });
      } catch {}
    }

    let localRawList: BhitorerProduct[] = [];
    try {
      const raw = localStorage.getItem(INNER_STORAGE_KEYS.PRODUCTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          localRawList = parsed
            .filter((p) => p && p.id && !deletedSet.has(String(p.id)))
            .map((p) => normalizeBhitorerProduct(p));
        }
      }
    } catch {}

    const mergedMap = new Map<string, BhitorerProduct>(remoteMap);
    const localToBackup: BhitorerProduct[] = [];

    for (const localProd of localRawList) {
      const id = String(localProd.id);
      if (deletedSet.has(id)) continue;
      const remoteProd = mergedMap.get(id);
      if (!remoteProd) {
        mergedMap.set(id, localProd);
        localToBackup.push(localProd);
      } else {
        const localTime = Date.parse(String(localProd.updatedAt || '')) || 0;
        const remoteTime = Date.parse(String(remoteProd.updatedAt || '')) || 0;
        if (localTime > remoteTime) {
          mergedMap.set(id, localProd);
          localToBackup.push(localProd);
        }
      }
    }

    if (
      mergedMap.size === 0 &&
      localStorage.getItem(INNER_STORAGE_KEYS.INITIALIZED) !== 'true'
    ) {
      for (const def of DEFAULT_BHITORER_PRODUCTS) {
        if (!deletedSet.has(def.id)) {
          const norm = normalizeBhitorerProduct(def);
          mergedMap.set(norm.id, norm);
          localToBackup.push(norm);
        }
      }
    }

    const mergedList = Array.from(mergedMap.values()).sort((a, b) => {
      const aTime = Date.parse(String(a.updatedAt || a.createdAt || '')) || 0;
      const bTime = Date.parse(String(b.updatedAt || b.createdAt || '')) || 0;
      return bTime - aTime;
    });

    if (
      mergedList.length > 0 ||
      localStorage.getItem(INNER_STORAGE_KEYS.INITIALIZED) === 'true'
    ) {
      try {
        localStorage.setItem(INNER_STORAGE_KEYS.PRODUCTS, JSON.stringify(mergedList));
        localStorage.setItem(INNER_STORAGE_KEYS.INITIALIZED, 'true');
        window.dispatchEvent(new Event(INNER_STORE_EVENTS.PRODUCTS));
      } catch {}
    }

    for (const item of localToBackup) {
      await saveSingleBhitorerProductToFirestore(item);
    }

    return mergedList;
  } finally {
    isSyncingInnerProducts = false;
  }
}

export function subscribeToInnerStoreProducts(
  onUpdate?: (products: BhitorerProduct[]) => void
): () => void {
  void syncBhitorerProductsFromFirestore().then((list) => {
    if (onUpdate) onUpdate(list);
  });

  const handleLocalEvent = () => {
    if (onUpdate) onUpdate(getBhitorerProducts());
  };
  window.addEventListener(INNER_STORE_EVENTS.PRODUCTS, handleLocalEvent);

  const unsub = onSnapshot(
    collection(db, 'inner_store_products'),
    (snap) => {
      if (snap.empty) return;
      const deletedSet = new Set(getLocalDeletedIds());
      const currentLocal = getBhitorerProducts();
      const mergedMap = new Map<string, BhitorerProduct>();

      currentLocal.forEach((p) => {
        if (p && p.id && !deletedSet.has(String(p.id))) {
          mergedMap.set(String(p.id), p);
        }
      });

      snap.forEach((d) => {
        const data = normalizeBhitorerProduct({
          id: d.id,
          ...(d.data() as Partial<BhitorerProduct>),
        });
        if (!data.id || deletedSet.has(String(data.id))) return;
        const existing = mergedMap.get(String(data.id));
        if (!existing) {
          mergedMap.set(String(data.id), data);
        } else {
          const curTime = Date.parse(String(existing.updatedAt || '')) || 0;
          const remTime = Date.parse(String(data.updatedAt || '')) || 0;
          if (remTime >= curTime) {
            mergedMap.set(String(data.id), data);
          }
        }
      });

      const mergedList = Array.from(mergedMap.values());
      try {
        localStorage.setItem(INNER_STORAGE_KEYS.PRODUCTS, JSON.stringify(mergedList));
        localStorage.setItem(INNER_STORAGE_KEYS.INITIALIZED, 'true');
        window.dispatchEvent(new Event(INNER_STORE_EVENTS.PRODUCTS));
      } catch {}
      if (onUpdate) onUpdate(mergedList);
    },
    () => {}
  );

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.PRODUCTS, handleLocalEvent);
    try {
      unsub();
    } catch {}
  };
}

export async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read photo file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Invalid image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          const maxSide = 680;
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) {
              height = Math.round((height * maxSide) / width);
              width = maxSide;
            } else {
              width = Math.round((width * maxSide) / height);
              height = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve(compressed || result);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function getSafeBhitorerOrderDocId(orderId: string): string {
  return String(orderId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
}

function normalizeBhitorerOrder(raw: Record<string, unknown>, docId?: string): BhitorerOrder {
  const rawId = String(raw.orderId || raw.id || docId || `GFH-${Date.now()}`).trim();
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items: BhitorerOrderItem[] = rawItems.map((it: unknown) => {
    const obj = (it && typeof it === 'object' ? it : {}) as Record<string, unknown>;
    return {
      ...(obj.productId ? { productId: String(obj.productId) } : {}),
      ...(obj.image ? { image: String(obj.image) } : {}),
      name: String(obj.name || 'Product'),
      size: String(obj.size || 'Free Size'),
      price: Number(obj.price) || 0,
      quantity: Math.max(1, Number(obj.quantity) || 1),
      ...(obj.commissionPercent !== undefined
        ? { commissionPercent: Number(obj.commissionPercent) || 0 }
        : {}),
      ...(obj.commissionTaka !== undefined
        ? { commissionTaka: Number(obj.commissionTaka) || 0 }
        : {}),
    };
  });

  const parseTimestampField = (val: unknown): string => {
    if (typeof val === 'string') return val;
    if (val && typeof val === 'object') {
      const obj = val as { toDate?: () => Date; seconds?: number };
      if (typeof obj.toDate === 'function') return obj.toDate().toISOString();
      if (typeof obj.seconds === 'number') return new Date(obj.seconds * 1000).toISOString();
    }
    return '';
  };

  const createdAtStr = parseTimestampField(raw.createdAt);
  const updatedAtStr = parseTimestampField(raw.updatedAt);

  const amountStr =
    typeof raw.amount === 'number'
      ? `৳${raw.amount.toLocaleString()}`
      : String(raw.amount || '৳0');

  const itemsSubtotal = items.reduce(
    (sum, it) => sum + (Number(it.price) || 0) * Math.max(1, Number(it.quantity) || 1),
    0
  );
  const rawNumericTotal = Number(String(amountStr).replace(/[^0-9.]/g, '')) || 0;
  const parsedSubtotal =
    raw.subtotal !== undefined && !isNaN(Number(raw.subtotal))
      ? Math.max(0, Number(raw.subtotal))
      : itemsSubtotal > 0
      ? itemsSubtotal
      : rawNumericTotal;

  const parsedDeliveryCharge =
    raw.deliveryCharge !== undefined && !isNaN(Number(raw.deliveryCharge))
      ? Math.max(0, Number(raw.deliveryCharge))
      : itemsSubtotal > 0 && rawNumericTotal > itemsSubtotal
      ? Math.round(rawNumericTotal - itemsSubtotal)
      : 0;

  const rawReturnStatus = String(raw.returnStatus || '').trim();
  const normalizedReturnStatus: BhitorerOrder['returnStatus'] =
    rawReturnStatus === 'Pending Return' ||
    rawReturnStatus === 'Approved' ||
    rawReturnStatus === 'Rejected'
      ? rawReturnStatus
      : String(raw.status || '').trim().toLowerCase() === 'returned'
      ? 'Approved'
      : '';

  const deliveredAtStr = parseTimestampField(raw.deliveredAt);
  const returnRequestedAtStr = parseTimestampField(raw.returnRequestedAt);
  const returnResolvedAtStr = parseTimestampField(raw.returnResolvedAt);
  const commissionSentAtStr = parseTimestampField(raw.commissionSentAt);
  const commissionDeductedAtStr = parseTimestampField(raw.commissionDeductedAt);
  const statusStr = String(raw.status || 'Pending Verification').trim();
  const statusLower = statusStr.toLowerCase();
  const isReturnedStatus =
    statusLower === 'returned' || normalizedReturnStatus === 'Approved';
  const effectiveReturnStatus: BhitorerOrder['returnStatus'] =
    normalizedReturnStatus || (statusLower === 'return requested' ? 'Pending Return' : '');

  return {
    id: String(raw.id || rawId),
    ...(docId ? { docId } : raw.docId ? { docId: String(raw.docId) } : {}),
    orderId: rawId,
    customer: String(raw.customer || raw.customerName || 'Student Customer').trim(),
    studentId: String(raw.studentId || '').trim(),
    phone: String(raw.phone || raw.mobileNumber || '').trim(),
    address: String(raw.address || '').trim(),
    amount: amountStr,
    subtotal: parsedSubtotal,
    deliveryCharge: parsedDeliveryCharge,
    ...(raw.deliveryArea ? { deliveryArea: String(raw.deliveryArea).trim() } : {}),
    paymentMethod: String(raw.paymentMethod || 'Cash on Delivery').trim(),
    status: statusStr,
    items,
    date: String(raw.date || 'Today'),
    ...(deliveredAtStr ? { deliveredAt: deliveredAtStr } : {}),
    ...(effectiveReturnStatus ? { returnStatus: effectiveReturnStatus } : {}),
    ...(raw.returnReason ? { returnReason: String(raw.returnReason).trim() } : {}),
    ...(returnRequestedAtStr ? { returnRequestedAt: returnRequestedAtStr } : {}),
    ...(returnResolvedAtStr ? { returnResolvedAt: returnResolvedAtStr } : {}),
    ...(raw.commissionCancelled === true || isReturnedStatus
      ? { commissionCancelled: true }
      : {}),
    ...(raw.commissionSent === true ? { commissionSent: true } : {}),
    ...(commissionSentAtStr ? { commissionSentAt: commissionSentAtStr } : {}),
    ...(raw.commissionSentDateLabel
      ? { commissionSentDateLabel: String(raw.commissionSentDateLabel).trim() }
      : {}),
    ...(raw.commissionSentTaka !== undefined
      ? { commissionSentTaka: Number(raw.commissionSentTaka) || 0 }
      : {}),
    ...(raw.commissionSentCoins !== undefined
      ? { commissionSentCoins: Number(raw.commissionSentCoins) || 0 }
      : {}),
    ...(raw.commissionSentToStudentId
      ? { commissionSentToStudentId: String(raw.commissionSentToStudentId).trim() }
      : {}),
    ...(raw.commissionDeducted === true ? { commissionDeducted: true } : {}),
    ...(commissionDeductedAtStr ? { commissionDeductedAt: commissionDeductedAtStr } : {}),
    ...(createdAtStr ? { createdAt: createdAtStr } : {}),
    ...(updatedAtStr ? { updatedAt: updatedAtStr } : {}),
  };
}

export function isBhitorerNewOrder(order: Pick<BhitorerOrder, 'status'>): boolean {
  const s = String(order.status || '').trim().toLowerCase();
  return s === '' || s === 'new' || s === 'pending' || s === 'pending verification';
}

export function isBhitorerConfirmOrder(
  order: Pick<BhitorerOrder, 'status' | 'returnStatus' | 'commissionCancelled'>
): boolean {
  const s = String(order.status || '').trim().toLowerCase();
  if (
    order.commissionCancelled === true ||
    order.returnStatus === 'Approved' ||
    order.returnStatus === 'Pending Return'
  ) {
    return false;
  }
  return s === 'confirmed';
}

export function isBhitorerPendingDeliveryOrder(order: Pick<BhitorerOrder, 'status'>): boolean {
  const s = String(order.status || '').trim().toLowerCase();
  return (
    s === 'confirmed' ||
    s === 'shipping' ||
    s === 'ready for delivery' ||
    s === 'out for delivery'
  );
}

export function isBhitorerDeliveredOrder(order: Pick<BhitorerOrder, 'status'>): boolean {
  const s = String(order.status || '').trim().toLowerCase();
  return s === 'delivered';
}

export function getBhitorerOrderReturnState(
  order: Pick<BhitorerOrder, 'status' | 'returnStatus'>
): 'Pending Return' | 'Approved' | 'Rejected' | null {
  const s = String(order.status || '').trim().toLowerCase();
  if (order.returnStatus === 'Approved' || s === 'returned') {
    return 'Approved';
  }
  if (order.returnStatus === 'Rejected') return 'Rejected';
  if (order.returnStatus === 'Pending Return' || s === 'return requested') {
    return 'Pending Return';
  }
  return null;
}

export function getBhitorerOrders(): BhitorerOrder[] {
  try {
    const raw = localStorage.getItem(INNER_STORAGE_KEYS.ORDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item) => normalizeBhitorerOrder(item as Record<string, unknown>));
  } catch {
    return [];
  }
}

function mergeBhitorerOrders(primary: BhitorerOrder[], secondary: BhitorerOrder[]): BhitorerOrder[] {
  const map = new Map<string, BhitorerOrder>();
  const add = (ord: BhitorerOrder) => {
    const key = String(ord.orderId || ord.id).trim();
    if (!key) return;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, ord);
      return;
    }
    const prevTime = Date.parse(prev.updatedAt || prev.createdAt || '') || 0;
    const curTime = Date.parse(ord.updatedAt || ord.createdAt || '') || 0;
    const nextStatus =
      !isBhitorerNewOrder(ord) && isBhitorerNewOrder(prev)
        ? ord.status
        : !isBhitorerNewOrder(prev) && isBhitorerNewOrder(ord)
        ? prev.status
        : curTime >= prevTime
        ? ord.status
        : prev.status;
    const nextReturnStatus =
      curTime >= prevTime
        ? ord.returnStatus || prev.returnStatus
        : prev.returnStatus || ord.returnStatus;

    const mergedSent = Boolean(ord.commissionSent || prev.commissionSent);
    const mergedDeducted = Boolean(ord.commissionDeducted || prev.commissionDeducted);

    map.set(key, {
      ...prev,
      ...(curTime >= prevTime ? ord : {}),
      docId: ord.docId || prev.docId,
      phone: ord.phone || prev.phone,
      address: ord.address || prev.address,
      paymentMethod: ord.paymentMethod || prev.paymentMethod,
      deliveryArea: ord.deliveryArea || prev.deliveryArea,
      deliveryCharge:
        ord.deliveryCharge !== undefined && ord.deliveryCharge > 0
          ? ord.deliveryCharge
          : prev.deliveryCharge ?? ord.deliveryCharge,
      subtotal: ord.subtotal ?? prev.subtotal,
      items: ord.items.length > 0 ? ord.items : prev.items,
      status: nextStatus,
      deliveredAt: ord.deliveredAt || prev.deliveredAt,
      returnReason: ord.returnReason || prev.returnReason,
      returnRequestedAt: ord.returnRequestedAt || prev.returnRequestedAt,
      returnResolvedAt: ord.returnResolvedAt || prev.returnResolvedAt,
      ...(nextReturnStatus ? { returnStatus: nextReturnStatus } : {}),
      commissionCancelled:
        String(nextStatus).trim().toLowerCase() === 'returned' ||
        nextReturnStatus === 'Approved' ||
        (curTime >= prevTime ? ord.commissionCancelled : prev.commissionCancelled) ||
        false,
      ...(mergedSent ? { commissionSent: true } : {}),
      commissionSentAt: ord.commissionSentAt || prev.commissionSentAt,
      commissionSentDateLabel: ord.commissionSentDateLabel || prev.commissionSentDateLabel,
      commissionSentTaka: ord.commissionSentTaka ?? prev.commissionSentTaka,
      commissionSentCoins: ord.commissionSentCoins ?? prev.commissionSentCoins,
      commissionSentToStudentId:
        ord.commissionSentToStudentId || prev.commissionSentToStudentId,
      ...(mergedDeducted ? { commissionDeducted: true } : {}),
      commissionDeductedAt: ord.commissionDeductedAt || prev.commissionDeductedAt,
    });
  };
  primary.forEach(add);
  secondary.forEach(add);

  return Array.from(map.values()).sort((a, b) => {
    const aTime = Date.parse(a.createdAt || '') || 0;
    const bTime = Date.parse(b.createdAt || '') || 0;
    return bTime - aTime;
  });
}

export async function syncBhitorerOrdersFromFirestore(): Promise<BhitorerOrder[]> {
  const remoteList: BhitorerOrder[] = [];
  for (const targetDb of [db, newDb]) {
    try {
      const snap = await getDocs(collection(targetDb, 'global_fashion_orders'));
      snap.forEach((d) => {
        remoteList.push(normalizeBhitorerOrder(d.data() as Record<string, unknown>, d.id));
      });
    } catch {}
  }

  const localList = getBhitorerOrders();
  const merged = mergeBhitorerOrders(remoteList, localList);
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.ORDERS, JSON.stringify(merged));
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.ORDERS));
  } catch {}
  return merged;
}

export function subscribeToInnerStoreOrders(
  onUpdate?: (orders: BhitorerOrder[]) => void
): () => void {
  void syncBhitorerOrdersFromFirestore().then((merged) => {
    if (onUpdate) onUpdate(merged);
  });

  const handleLocalEvent = () => {
    if (onUpdate) onUpdate(getBhitorerOrders());
  };
  window.addEventListener(INNER_STORE_EVENTS.ORDERS, handleLocalEvent);
  window.addEventListener('storage', handleLocalEvent);

  let latestPrimary: BhitorerOrder[] = [];
  let latestSecondary: BhitorerOrder[] = [];

  const emitMerged = () => {
    const merged = mergeBhitorerOrders(
      [...latestPrimary, ...latestSecondary],
      getBhitorerOrders()
    );
    try {
      localStorage.setItem(INNER_STORAGE_KEYS.ORDERS, JSON.stringify(merged));
    } catch {}
    if (onUpdate) onUpdate(merged);
  };

  const unsubPrimary = onSnapshot(
    collection(db, 'global_fashion_orders'),
    (snap) => {
      const remoteList: BhitorerOrder[] = [];
      snap.forEach((d) => {
        remoteList.push(normalizeBhitorerOrder(d.data() as Record<string, unknown>, d.id));
      });
      latestPrimary = remoteList;
      emitMerged();
    },
    () => {}
  );

  const unsubSecondary = onSnapshot(
    collection(newDb, 'global_fashion_orders'),
    (snap) => {
      const remoteList: BhitorerOrder[] = [];
      snap.forEach((d) => {
        remoteList.push(normalizeBhitorerOrder(d.data() as Record<string, unknown>, d.id));
      });
      latestSecondary = remoteList;
      emitMerged();
    },
    () => {}
  );

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.ORDERS, handleLocalEvent);
    window.removeEventListener('storage', handleLocalEvent);
    try {
      unsubPrimary();
    } catch {}
    try {
      unsubSecondary();
    } catch {}
  };
}

export function subscribeToStudentBhitorerOrders(
  studentId: string,
  onUpdate: (orders: BhitorerOrder[]) => void
): () => void {
  const cleanId = String(studentId || '').trim();
  const filterForStudent = (list: BhitorerOrder[]) =>
    list.filter((o) => !cleanId || !o.studentId || o.studentId === cleanId);

  const emitMerged = (remoteList: BhitorerOrder[] = []) => {
    const localList = filterForStudent(getBhitorerOrders());
    const merged = mergeBhitorerOrders(filterForStudent(remoteList), localList);
    onUpdate(merged);
  };

  // Immediate local render
  emitMerged([]);

  const handleLocalEvent = () => {
    emitMerged([]);
  };
  window.addEventListener(INNER_STORE_EVENTS.ORDERS, handleLocalEvent);
  window.addEventListener('storage', handleLocalEvent);

  let latestPrimary: BhitorerOrder[] = [];
  let latestSecondary: BhitorerOrder[] = [];

  const emitBoth = () => {
    emitMerged([...latestPrimary, ...latestSecondary]);
  };

  const unsubPrimary = onSnapshot(
    collection(db, 'global_fashion_orders'),
    (snap) => {
      const list: BhitorerOrder[] = [];
      snap.forEach((d) => {
        list.push(normalizeBhitorerOrder(d.data() as Record<string, unknown>, d.id));
      });
      latestPrimary = list;
      const mergedAll = mergeBhitorerOrders(list, getBhitorerOrders());
      try {
        localStorage.setItem(INNER_STORAGE_KEYS.ORDERS, JSON.stringify(mergedAll));
      } catch {}
      emitBoth();
    },
    () => {}
  );

  const unsubSecondary = onSnapshot(
    collection(newDb, 'global_fashion_orders'),
    (snap) => {
      const list: BhitorerOrder[] = [];
      snap.forEach((d) => {
        list.push(normalizeBhitorerOrder(d.data() as Record<string, unknown>, d.id));
      });
      latestSecondary = list;
      emitBoth();
    },
    () => {}
  );

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.ORDERS, handleLocalEvent);
    window.removeEventListener('storage', handleLocalEvent);
    try {
      unsubPrimary();
    } catch {}
    try {
      unsubSecondary();
    } catch {}
  };
}

export async function updateBhitorerOrderStatus(
  order: BhitorerOrder,
  nextStatus: string,
  extraFields?: Partial<BhitorerOrder>
): Promise<BhitorerOrder[]> {
  const current = getBhitorerOrders();
  const targetKey = String(order.orderId || order.id).trim();
  const nowIso = new Date().toISOString();
  const deliveredStamp =
    nextStatus.trim().toLowerCase() === 'delivered' && !order.deliveredAt && !extraFields?.deliveredAt
      ? { deliveredAt: nowIso }
      : {};
  const updatedOrder: BhitorerOrder = {
    ...order,
    ...extraFields,
    ...deliveredStamp,
    status: nextStatus,
    updatedAt: nowIso,
  };
  const nextList = current.some((o) => String(o.orderId || o.id).trim() === targetKey)
    ? current.map((o) =>
        String(o.orderId || o.id).trim() === targetKey
          ? {
              ...o,
              ...extraFields,
              ...deliveredStamp,
              status: nextStatus,
              updatedAt: nowIso,
            }
          : o
      )
    : [updatedOrder, ...current];

  try {
    localStorage.setItem(INNER_STORAGE_KEYS.ORDERS, JSON.stringify(nextList));
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.ORDERS));
  } catch {}

  const docId = order.docId || getSafeBhitorerOrderDocId(order.orderId || order.id);
  if (docId) {
    for (const targetDb of [db, newDb]) {
      try {
        await setDoc(
          doc(targetDb, 'global_fashion_orders', docId),
          stripUndefinedDeep({
            id: updatedOrder.id,
            orderId: updatedOrder.orderId,
            customer: updatedOrder.customer,
            studentId: updatedOrder.studentId,
            phone: updatedOrder.phone,
            address: updatedOrder.address,
            amount: updatedOrder.amount,
            subtotal: updatedOrder.subtotal,
            deliveryCharge: updatedOrder.deliveryCharge,
            deliveryArea: updatedOrder.deliveryArea,
            paymentMethod: updatedOrder.paymentMethod,
            status: nextStatus,
            items: updatedOrder.items,
            date: updatedOrder.date,
            deliveredAt: updatedOrder.deliveredAt,
            returnStatus: updatedOrder.returnStatus,
            returnReason: updatedOrder.returnReason,
            returnRequestedAt: updatedOrder.returnRequestedAt,
            returnResolvedAt: updatedOrder.returnResolvedAt,
            commissionCancelled: updatedOrder.commissionCancelled,
            commissionSent: updatedOrder.commissionSent,
            commissionSentAt: updatedOrder.commissionSentAt,
            commissionSentDateLabel: updatedOrder.commissionSentDateLabel,
            commissionSentTaka: updatedOrder.commissionSentTaka,
            commissionSentCoins: updatedOrder.commissionSentCoins,
            commissionSentToStudentId: updatedOrder.commissionSentToStudentId,
            commissionDeducted: updatedOrder.commissionDeducted,
            commissionDeductedAt: updatedOrder.commissionDeductedAt,
            createdAt: updatedOrder.createdAt,
            updatedAt: nowIso,
          }),
          { merge: true }
        );
      } catch {}
    }
  }

  return nextList;
}

async function adjustStudentWalletInFirestore(params: {
  studentId: string;
  orderId: string;
  deltaCoins: number;
  deltaTaka: number;
  type: 'credit' | 'debit';
  title: string;
  description: string;
}): Promise<void> {
  const cleanStuId = String(params.studentId || '').trim().toUpperCase();
  if (!cleanStuId || cleanStuId === 'GUEST' || cleanStuId === 'CONTROL') return;
  const nowIso = new Date().toISOString();

  let matchedUserUid = '';

  try {
    const matchedDocs: Array<{ id: string; data: Record<string, unknown> }> = [];
    const seenIds = new Set<string>();

    const collectSnap = (snap: { forEach: (cb: (d: { id: string; data: () => unknown }) => void) => void }) => {
      snap.forEach((d) => {
        if (!seenIds.has(d.id)) {
          seenIds.add(d.id);
          matchedDocs.push({ id: d.id, data: (d.data() || {}) as Record<string, unknown> });
        }
      });
    };

    const q1 = await getDocs(query(collection(db, 'users'), where('studentId', '==', cleanStuId)));
    collectSnap(q1);

    if (matchedDocs.length === 0) {
      const q2 = await getDocs(query(collection(db, 'users'), where('stuId', '==', cleanStuId)));
      collectSnap(q2);
    }

    if (matchedDocs.length === 0) {
      const directSnap = await getDoc(doc(db, 'users', cleanStuId));
      if (directSnap.exists()) {
        matchedDocs.push({
          id: directSnap.id,
          data: (directSnap.data() || {}) as Record<string, unknown>,
        });
      }
    }

    if (matchedDocs.length === 0) {
      const allUsersSnap = await getDocs(collection(db, 'users'));
      allUsersSnap.forEach((d) => {
        const data = (d.data() || {}) as Record<string, unknown>;
        const dStu = String(data.studentId || data.stuId || '')
          .trim()
          .toUpperCase();
        if (dStu && dStu === cleanStuId && !seenIds.has(d.id)) {
          seenIds.add(d.id);
          matchedDocs.push({ id: d.id, data });
        }
      });
    }

    for (const u of matchedDocs) {
      if (!matchedUserUid) matchedUserUid = u.id;
      const curCoins = Number(u.data.coins ?? u.data.coinsBalance ?? 0);
      const nextCoinsVal = Math.max(0, curCoins + params.deltaCoins);
      const curEarnings = Number(u.data.totalEarnings || 0);
      const curStoreComm = Number(u.data.storeCommissionTaka || 0);
      await updateDoc(doc(db, 'users', u.id), {
        coins: nextCoinsVal,
        ...(u.data.coinsBalance !== undefined ? { coinsBalance: nextCoinsVal } : {}),
        totalEarnings: Math.max(0, curEarnings + params.deltaTaka),
        storeCommissionTaka: Math.max(0, curStoreComm + params.deltaTaka),
        updatedAt: nowIso,
      });
    }
  } catch {}

  try {
    const stuRef = doc(db, 'students', cleanStuId);
    const stuSnap = await getDoc(stuRef);
    if (stuSnap.exists()) {
      const sData = (stuSnap.data() || {}) as Record<string, unknown>;
      await setDoc(
        stuRef,
        {
          coins: Math.max(0, Number(sData.coins || 0) + params.deltaCoins),
          storeCommissionTaka: Math.max(0, Number(sData.storeCommissionTaka || 0) + params.deltaTaka),
          updatedAt: nowIso,
        },
        { merge: true }
      );
    }
  } catch {}

  try {
    await addDoc(collection(db, 'transactions'), {
      userId: matchedUserUid || cleanStuId,
      stuId: cleanStuId,
      type: params.type,
      category: 'store_commission',
      amount: Math.abs(params.deltaCoins),
      commissionTaka: Math.abs(params.deltaTaka),
      orderId: params.orderId,
      title: params.title,
      description: params.description,
      status: 'completed',
      createdAt: nowIso,
    });
  } catch {}

  try {
    await addDoc(collection(db, 'passbook'), {
      userId: matchedUserUid || cleanStuId,
      studentId: cleanStuId,
      type: params.type,
      title: params.title,
      reason: params.description,
      amount: Math.abs(params.deltaCoins),
      status: 'Approved',
      time: nowIso,
      createdAt: nowIso,
    });
  } catch {}

  // Update active browser student localStorage cache ONLY if it matches this exact Student ID
  try {
    const activeStuId = String(localStorage.getItem('fun_club_student_id') || '')
      .trim()
      .toUpperCase();
    if (activeStuId && activeStuId === cleanStuId) {
      const curCoins = parseInt(localStorage.getItem('fun_club_user_coins') || '0', 10) || 0;
      const nextCoins = Math.max(0, curCoins + params.deltaCoins);
      localStorage.setItem('fun_club_user_coins', String(nextCoins));
      const rawUser = localStorage.getItem('user');
      if (rawUser) {
        const parsedUser = JSON.parse(rawUser);
        if (parsedUser && typeof parsedUser === 'object') {
          parsedUser.coins = nextCoins;
          localStorage.setItem('user', JSON.stringify(parsedUser));
        }
      }
      const rawStuData = localStorage.getItem('fun_club_student_data');
      if (rawStuData) {
        const parsedStu = JSON.parse(rawStuData);
        if (parsedStu && typeof parsedStu === 'object') {
          parsedStu.coins = nextCoins;
          localStorage.setItem('fun_club_student_data', JSON.stringify(parsedStu));
        }
      }
      window.dispatchEvent(
        new CustomEvent('funclub_wallet_updated', {
          detail: { studentId: cleanStuId, deltaCoins: params.deltaCoins, nextCoins },
        })
      );
      window.dispatchEvent(new Event('storage'));
    }
  } catch {}
}

export async function sendBhitorerOrderCommission(
  order: BhitorerOrder,
  products: BhitorerProduct[]
): Promise<{ orders: BhitorerOrder[]; sentTaka: number; sentCoins: number; alreadySent: boolean }> {
  const latestFromStore =
    getBhitorerOrders().find(
      (o) => String(o.orderId || o.id).trim() === String(order.orderId || order.id).trim()
    ) || order;

  if (latestFromStore.commissionSent) {
    return {
      orders: getBhitorerOrders(),
      sentTaka: latestFromStore.commissionSentTaka || 0,
      sentCoins: latestFromStore.commissionSentCoins || 0,
      alreadySent: true,
    };
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const sentDateLabel = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const sendTaka = getBhitorerOrderCommissionTaka(latestFromStore, products);
  const sendCoins = sendTaka * 10;
  const targetStuId = String(latestFromStore.studentId || '').trim().toUpperCase();

  // Mark as Sent first to prevent double send
  const nextOrders = await updateBhitorerOrderStatus(latestFromStore, latestFromStore.status, {
    commissionSent: true,
    commissionSentAt: nowIso,
    commissionSentDateLabel: sentDateLabel,
    commissionSentTaka: sendTaka,
    commissionSentCoins: sendCoins,
    commissionSentToStudentId: targetStuId || latestFromStore.customer || 'Student',
    commissionCancelled: false,
  });

  if (targetStuId) {
    await adjustStudentWalletInFirestore({
      studentId: targetStuId,
      orderId: latestFromStore.orderId || latestFromStore.id,
      deltaCoins: sendCoins,
      deltaTaka: sendTaka,
      type: 'credit',
      title: `Store Commission Sent (${latestFromStore.orderId})`,
      description: `Sent ${sendTaka} Taka + ${sendCoins} Points for Order ${latestFromStore.orderId} to ${targetStuId}`,
    });
  }

  return {
    orders: nextOrders,
    sentTaka: sendTaka,
    sentCoins: sendCoins,
    alreadySent: false,
  };
}

export async function requestBhitorerOrderReturn(
  order: BhitorerOrder,
  returnReason: string
): Promise<BhitorerOrder[]> {
  const nowIso = new Date().toISOString();
  const cleanReason = returnReason.trim() || 'Customer requested return';
  return updateBhitorerOrderStatus(order, 'Return Requested', {
    returnStatus: 'Pending Return',
    returnReason: cleanReason,
    returnRequestedAt: nowIso,
    commissionCancelled: false,
  });
}

export async function resolveBhitorerOrderReturn(
  order: BhitorerOrder,
  decision: 'approve' | 'reject'
): Promise<BhitorerOrder[]> {
  const latestFromStore =
    getBhitorerOrders().find(
      (o) => String(o.orderId || o.id).trim() === String(order.orderId || order.id).trim()
    ) || order;
  const nowIso = new Date().toISOString();

  if (decision === 'approve') {
    const shouldDeductWallet =
      latestFromStore.commissionSent === true && latestFromStore.commissionDeducted !== true;
    const deductTaka = Number(latestFromStore.commissionSentTaka || 0);
    const deductCoins = Number(latestFromStore.commissionSentCoins || deductTaka * 10);
    const targetStuId = String(
      latestFromStore.commissionSentToStudentId || latestFromStore.studentId || ''
    )
      .trim()
      .toUpperCase();

    const nextOrders = await updateBhitorerOrderStatus(latestFromStore, 'Returned', {
      returnStatus: 'Approved',
      returnResolvedAt: nowIso,
      commissionCancelled: true,
      ...(shouldDeductWallet
        ? {
            commissionDeducted: true,
            commissionDeductedAt: nowIso,
          }
        : {}),
    });

    if (shouldDeductWallet && targetStuId && (deductCoins > 0 || deductTaka > 0)) {
      await adjustStudentWalletInFirestore({
        studentId: targetStuId,
        orderId: latestFromStore.orderId || latestFromStore.id,
        deltaCoins: -deductCoins,
        deltaTaka: -deductTaka,
        type: 'debit',
        title: `Return Approved Deduction (${latestFromStore.orderId})`,
        description: `Deducted ${deductTaka} Taka & ${deductCoins} Points on Return of Order ${latestFromStore.orderId}`,
      });
    }

    return nextOrders;
  }

  return updateBhitorerOrderStatus(latestFromStore, 'Delivered', {
    returnStatus: 'Rejected',
    returnResolvedAt: nowIso,
    commissionCancelled: false,
  });
}

export function getBhitorerOrderCommissionTaka(
  order: Pick<BhitorerOrder, 'items' | 'amount' | 'subtotal'>,
  products: BhitorerProduct[]
): number {
  if (order.items && order.items.length > 0) {
    return order.items.reduce((sum, it) => {
      const matched = products.find(
        (p) =>
          (it.productId && p.id === it.productId) ||
          p.name.trim().toLowerCase() === it.name.trim().toLowerCase()
      );
      const pct =
        it.commissionPercent !== undefined
          ? Math.max(0, Number(it.commissionPercent) || 0)
          : matched
          ? Math.max(0, Number(matched.commissionPercent) || 0)
          : 10;
      const qty = Math.max(1, Number(it.quantity) || 1);
      const taka =
        it.commissionTaka !== undefined
          ? Math.max(0, Math.round(Number(it.commissionTaka) || 0))
          : calculateCommissionEarn(Number(it.price) || 0, pct) * qty;
      return sum + taka;
    }, 0);
  }
  const baseAmt =
    typeof order.subtotal === 'number' && order.subtotal > 0
      ? order.subtotal
      : Number(String(order.amount || '').replace(/[^0-9.]/g, '')) || 0;
  return calculateCommissionEarn(baseAmt, 10);
}

export function getBhitorerOrderStudents(orders: BhitorerOrder[]): BhitorerOrderStudent[] {
  const studentMap = new Map<string, BhitorerOrderStudent>();

  orders.forEach((ord) => {
    const cleanPhone = String(ord.phone || '').replace(/\s+/g, '');
    const cleanStudentId = String(ord.studentId || '').trim();
    const cleanName = String(ord.customer || 'Student').trim();
    const key =
      cleanStudentId && cleanStudentId !== 'GFH-1024'
        ? `id:${cleanStudentId}`
        : cleanPhone
        ? `ph:${cleanPhone}`
        : `nm:${cleanName.toLowerCase()}`;

    const existing = studentMap.get(key);
    if (!existing) {
      studentMap.set(key, {
        key,
        name: cleanName,
        studentId: cleanStudentId,
        phone: ord.phone || '',
        address: ord.address || '',
        orderCount: 1,
        lastOrderId: ord.orderId || ord.id,
        lastOrderDate: ord.date || 'Today',
        lastAmount: ord.amount || '৳0',
      });
    } else {
      studentMap.set(key, {
        ...existing,
        name: existing.name || cleanName,
        studentId: existing.studentId || cleanStudentId,
        phone: existing.phone || ord.phone || '',
        address: existing.address || ord.address || '',
        orderCount: existing.orderCount + 1,
      });
    }
  });

  return Array.from(studentMap.values());
}

export function getLocalDateKey(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseOrderDateObject(order: Pick<BhitorerOrder, 'createdAt' | 'date'>): Date {
  if (order.createdAt) {
    const parsed = new Date(order.createdAt);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  const rawDate = String(order.date || '').trim();
  const lower = rawDate.toLowerCase();
  const now = new Date();
  if (!rawDate || lower === 'today') return now;
  if (lower === 'yesterday') {
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    return yest;
  }
  const parsedLabel = new Date(rawDate);
  if (!isNaN(parsedLabel.getTime())) return parsedLabel;
  return now;
}

function parseNumericOrderAmount(amount: string | number): number {
  if (typeof amount === 'number') return Math.max(0, amount);
  const cleaned = String(amount || '').replace(/[^0-9.]/g, '');
  return Math.max(0, Number(cleaned) || 0);
}

export function buildBhitorerCommissionEntries(
  orders: BhitorerOrder[],
  products: BhitorerProduct[]
): BhitorerCommissionEntry[] {
  const productByName = new Map<string, BhitorerProduct>();
  products.forEach((p) => {
    productByName.set(p.name.trim().toLowerCase(), p);
  });

  const entries: BhitorerCommissionEntry[] = [];

  orders.forEach((ord) => {
    // Accounting rule:
    // - Confirm = No money added yet
    // - Sent = Money added
    // - Return Approved = Money minus
    // - Total Commission Count = Total Sent - Total Returned (never double count)
    if (ord.commissionSent !== true) {
      return;
    }

    const statusLower = String(ord.status || '').trim().toLowerCase();
    if (
      statusLower === 'cancelled' ||
      statusLower === 'returned' ||
      ord.returnStatus === 'Approved' ||
      ord.commissionCancelled === true ||
      ord.commissionDeducted === true
    ) {
      return;
    }

    const dateSourceOrder = ord.commissionSentAt
      ? { createdAt: ord.commissionSentAt, date: ord.commissionSentDateLabel || ord.date }
      : ord;
    const dObj = parseOrderDateObject(dateSourceOrder);
    const dateKey = getLocalDateKey(dObj);
    const dateLabel = dObj.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const ts = dObj.getTime();
    const stuId = ord.commissionSentToStudentId || ord.studentId || ord.customer || 'Student';

    if (ord.items && ord.items.length > 0) {
      ord.items.forEach((item, idx) => {
        const matchedProd = productByName.get(item.name.trim().toLowerCase());
        const commPct =
          item.commissionPercent !== undefined
            ? Math.max(0, Number(item.commissionPercent) || 0)
            : matchedProd
            ? Math.max(0, Number(matchedProd.commissionPercent) || 0)
            : 10;
        const unitPrice =
          Number(item.price) > 0
            ? Number(item.price)
            : matchedProd
            ? matchedProd.memberPrice
            : 0;
        const qty = Math.max(1, Number(item.quantity) || 1);
        const commTaka =
          item.commissionTaka !== undefined
            ? Math.max(0, Math.round(Number(item.commissionTaka) || 0))
            : calculateCommissionEarn(unitPrice, commPct) * qty;

        entries.push({
          id: `${ord.orderId || ord.id}_${idx}`,
          orderId: ord.orderId || ord.id,
          studentId: stuId,
          customerName: ord.customer || 'Student',
          productName: qty > 1 ? `${item.name} × ${qty}` : item.name,
          quantity: qty,
          commissionPercent: commPct,
          commissionTaka: commTaka,
          status: ord.status || 'Pending',
          dateLabel,
          dateKey,
          timestampMs: ts,
        });
      });
    } else {
      const totalAmt = parseNumericOrderAmount(ord.amount);
      const commTaka = calculateCommissionEarn(totalAmt, 10);
      entries.push({
        id: `${ord.orderId || ord.id}_0`,
        orderId: ord.orderId || ord.id,
        studentId: stuId,
        customerName: ord.customer || 'Student',
        productName: `Order ${ord.orderId || ord.id}`,
        quantity: 1,
        commissionPercent: 10,
        commissionTaka: commTaka,
        status: ord.status || 'Pending',
        dateLabel,
        dateKey,
        timestampMs: ts,
      });
    }
  });

  return entries.sort((a, b) => b.timestampMs - a.timestampMs);
}

export function filterBhitorerCommissionEntries(
  entries: BhitorerCommissionEntry[],
  filter: BhitorerCommissionFilter,
  customDate: string
): BhitorerCommissionEntry[] {
  if (filter === 'all') return entries;

  if (filter === 'custom') {
    const target = customDate.trim();
    if (!target) return entries;
    return entries.filter((entry) => entry.dateKey === target);
  }

  const now = new Date();
  const todayKey = getLocalDateKey(now);
  if (filter === 'today' || filter === '1d') {
    return entries.filter((entry) => entry.dateKey === todayKey);
  }

  const todayMidnightUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const maxDiffDays =
    filter === '2d' ? 2 : filter === '3d' ? 3 : filter === '7d' ? 7 : 30;

  return entries.filter((entry) => {
    const parts = entry.dateKey.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return false;
    const entryMidnightUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    const diffDays = Math.round((todayMidnightUtc - entryMidnightUtc) / 86400000);
    return diffDays >= 0 && diffDays < maxDiffDays;
  });
}

export function buildBhitorerReturnedCommissionEntries(
  orders: BhitorerOrder[],
  products: BhitorerProduct[]
): BhitorerCommissionEntry[] {
  const entries: BhitorerCommissionEntry[] = [];

  orders.forEach((ord) => {
    if (ord.commissionSent !== true) return;
    const statusLower = String(ord.status || '').trim().toLowerCase();
    const isReturned =
      statusLower === 'returned' ||
      ord.returnStatus === 'Approved' ||
      ord.commissionCancelled === true ||
      ord.commissionDeducted === true;
    if (!isReturned) return;

    const dateSourceOrder = ord.returnResolvedAt
      ? { createdAt: ord.returnResolvedAt, date: ord.date }
      : ord.commissionSentAt
      ? { createdAt: ord.commissionSentAt, date: ord.commissionSentDateLabel || ord.date }
      : ord;
    const dObj = parseOrderDateObject(dateSourceOrder);
    const dateKey = getLocalDateKey(dObj);
    const dateLabel = dObj.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const ts = dObj.getTime();
    const stuId = ord.commissionSentToStudentId || ord.studentId || ord.customer || 'Student';
    const commTaka =
      ord.commissionSentTaka !== undefined
        ? Math.max(0, Math.round(Number(ord.commissionSentTaka) || 0))
        : getBhitorerOrderCommissionTaka(ord, products);

    entries.push({
      id: `${ord.orderId || ord.id}_ret`,
      orderId: ord.orderId || ord.id,
      studentId: stuId,
      customerName: ord.customer || 'Student',
      productName:
        ord.items && ord.items.length > 0
          ? ord.items.map((it) => it.name).join(', ')
          : `Order ${ord.orderId || ord.id}`,
      quantity: ord.items?.reduce((s, it) => s + Math.max(1, Number(it.quantity) || 1), 0) || 1,
      commissionPercent: 0,
      commissionTaka: commTaka,
      status: 'Returned',
      dateLabel,
      dateKey,
      timestampMs: ts,
    });
  });

  return entries.sort((a, b) => b.timestampMs - a.timestampMs);
}

// ---------------------------------------------------------------------------
// OFFER & GIFT SYSTEM (Admin Create/Edit/Delete + Student Read-Only & Leaderboard)
// ---------------------------------------------------------------------------

export type BhitorerOfferAudience = 'All Students' | 'Top Sellers';

export interface BhitorerOffer {
  id: string;
  title: string;
  description: string;
  image: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  offerFor: BhitorerOfferAudience;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_DEMO_OFFERS: BhitorerOffer[] = [
  {
    id: 'demo-offer-1',
    title: 'MEGA WINTER OFFER - Buy 2 Get 1 Free',
    description:
      'Order any 2 winter fashion items and get 1 extra product free! Valid for all Global Fashion House student members this season.',
    image: shirtImg,
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    offerFor: 'All Students',
    isActive: true,
  },
  {
    id: 'demo-offer-2',
    title: 'Festival Offer - Extra 100 Taka Commission',
    description:
      'Earn an extra 100 Taka bonus commission on festival combos, jackets, and premium watches during the Festival Offer period.',
    image: jacketImg,
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    offerFor: 'Top Sellers',
    isActive: true,
  },
  {
    id: 'demo-offer-3',
    title: 'New Student Bonus - 500 Points Free',
    description:
      'Welcome reward! New active students receive 500 bonus points upon placing their first confirmed order.',
    image: watchImg,
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    offerFor: 'All Students',
    isActive: true,
  },
];

export interface BhitorerGiftConfig {
  monthlyTarget: number;
  rewardPoints: number;
  giftTitle: string;
  updatedAt?: string;
}

export const DEFAULT_BHITORER_GIFT_CONFIG: BhitorerGiftConfig = {
  monthlyTarget: 50,
  rewardPoints: 15000,
  giftTitle: '15,000 Coin',
};

export function getGiftRewardPoints(cfg?: Partial<BhitorerGiftConfig> | null): number {
  const explicit = Number(cfg?.rewardPoints);
  if (!isNaN(explicit) && explicit > 0) {
    return Math.round(explicit);
  }
  const titleText = String(cfg?.giftTitle || '').replace(/,/g, '');
  const match = titleText.match(/\d+/);
  if (match) {
    const parsedFromTitle = Number(match[0]);
    if (!isNaN(parsedFromTitle) && parsedFromTitle > 0) {
      return Math.round(parsedFromTitle);
    }
  }
  return DEFAULT_BHITORER_GIFT_CONFIG.rewardPoints;
}

export interface BhitorerStudentProfileLite {
  studentId: string;
  name?: string;
  photo?: string;
}

export interface BhitorerGiftLeaderboardEntry {
  rank: number;
  studentKey: string;
  studentId: string;
  studentName: string;
  studentPhoto: string;
  monthlySold: number;
  target: number;
  progressPercent: number;
  badgeType: 'gift_unlocked' | 'top_seller_winner' | 'not_reached';
  badgeLabel: '🎁 Gift Unlocked' | '🏆 Top Seller - Gift Winner' | 'Target Not Reached';
  isFirstPlace: boolean;
  isWinner: boolean;
  lastOrderTimeMs: number;
}

function getLocalDeletedOfferIds(): string[] {
  try {
    const raw = localStorage.getItem(INNER_STORAGE_KEYS.DELETED_OFFER_IDS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function addLocalDeletedOfferId(id: string): void {
  try {
    const existing = new Set(getLocalDeletedOfferIds());
    existing.add(String(id));
    localStorage.setItem(INNER_STORAGE_KEYS.DELETED_OFFER_IDS, JSON.stringify(Array.from(existing)));
  } catch {}
}

function normalizeBhitorerOffer(raw: Partial<BhitorerOffer> & { id?: string }): BhitorerOffer {
  const today = getLocalDateKey(new Date());
  const startDate = String(raw.startDate || today).trim();
  const endDate = String(raw.endDate || today).trim();
  const expired = Boolean(endDate && endDate < today);
  return {
    id: String(raw.id || `offer_${Date.now()}`).trim(),
    title: String(raw.title || 'Special Offer').trim(),
    description: String(raw.description || '').trim(),
    image: String(raw.image || '').trim(),
    startDate,
    endDate,
    offerFor: raw.offerFor === 'Top Sellers' ? 'Top Sellers' : 'All Students',
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) && !expired : !expired,
    createdAt: raw.createdAt ? String(raw.createdAt) : new Date().toISOString(),
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : new Date().toISOString(),
  };
}

export function isBhitorerOfferExpired(offer: Pick<BhitorerOffer, 'endDate'>): boolean {
  const end = String(offer.endDate || '').trim();
  if (!end) return false;
  const todayKey = getLocalDateKey(new Date());
  return end < todayKey;
}

export function getBhitorerOffers(): BhitorerOffer[] {
  try {
    const deleted = new Set(getLocalDeletedOfferIds());
    const raw =
      localStorage.getItem(INNER_STORAGE_KEYS.OFFERS) || localStorage.getItem('offers');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.id && !deleted.has(String(item.id)))
      .map((item) => normalizeBhitorerOffer(item))
      .sort((a, b) => {
        const aTime = Date.parse(String(a.createdAt || a.updatedAt || '')) || 0;
        const bTime = Date.parse(String(b.createdAt || b.updatedAt || '')) || 0;
        return bTime - aTime;
      });
  } catch {
    return [];
  }
}

function saveLocalBhitorerOffers(offers: BhitorerOffer[]): void {
  try {
    const json = JSON.stringify(offers);
    localStorage.setItem(INNER_STORAGE_KEYS.OFFERS, json);
    localStorage.setItem('offers', json);
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.OFFERS));
  } catch {}
}

async function saveSingleBhitorerOfferToFirestore(offer: BhitorerOffer): Promise<void> {
  const payload = { ...offer };
  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'inner_store_offers', offer.id), payload, { merge: true });
    } catch {}
  }
}

export async function syncBhitorerOffersFromFirestore(): Promise<BhitorerOffer[]> {
  const deletedSet = new Set(getLocalDeletedOfferIds());
  const remoteMap = new Map<string, BhitorerOffer>();

  for (const targetDb of [db, newDb]) {
    try {
      const snap = await getDocs(collection(targetDb, 'inner_store_offers'));
      snap.forEach((d) => {
        const norm = normalizeBhitorerOffer({
          id: d.id,
          ...(d.data() as Partial<BhitorerOffer>),
        });
        if (!norm.id || deletedSet.has(norm.id)) return;
        const existing = remoteMap.get(norm.id);
        if (!existing) {
          remoteMap.set(norm.id, norm);
        } else {
          const curTime = Date.parse(String(existing.updatedAt || '')) || 0;
          const nextTime = Date.parse(String(norm.updatedAt || '')) || 0;
          if (nextTime >= curTime) remoteMap.set(norm.id, norm);
        }
      });
    } catch {}
  }

  const localList = getBhitorerOffers();
  localList.forEach((loc) => {
    if (deletedSet.has(loc.id)) return;
    const rem = remoteMap.get(loc.id);
    if (!rem) {
      remoteMap.set(loc.id, loc);
    } else {
      const locTime = Date.parse(String(loc.updatedAt || '')) || 0;
      const remTime = Date.parse(String(rem.updatedAt || '')) || 0;
      if (locTime > remTime) remoteMap.set(loc.id, loc);
    }
  });

  const merged = Array.from(remoteMap.values()).sort((a, b) => {
    const aTime = Date.parse(String(a.createdAt || a.updatedAt || '')) || 0;
    const bTime = Date.parse(String(b.createdAt || b.updatedAt || '')) || 0;
    return bTime - aTime;
  });

  saveLocalBhitorerOffers(merged);
  return merged;
}

export function subscribeToInnerStoreOffers(
  onUpdate?: (offers: BhitorerOffer[]) => void
): () => void {
  void syncBhitorerOffersFromFirestore().then((list) => {
    if (onUpdate) onUpdate(list);
  });

  const handleLocal = () => {
    if (onUpdate) onUpdate(getBhitorerOffers());
  };
  const handleStorage = (ev: StorageEvent) => {
    if (
      ev.key === INNER_STORAGE_KEYS.OFFERS ||
      ev.key === 'offers' ||
      ev.key === INNER_STORAGE_KEYS.DELETED_OFFER_IDS ||
      ev.key === null
    ) {
      if (onUpdate) onUpdate(getBhitorerOffers());
    }
  };
  window.addEventListener(INNER_STORE_EVENTS.OFFERS, handleLocal);
  window.addEventListener('storage', handleStorage);

  const unsubs: Array<() => void> = [];
  for (const targetDb of [db, newDb]) {
    try {
      const unsub = onSnapshot(
        collection(targetDb, 'inner_store_offers'),
        (snap) => {
          const deletedSet = new Set(getLocalDeletedOfferIds());
          const map = new Map<string, BhitorerOffer>();
          getBhitorerOffers().forEach((o) => {
            if (!deletedSet.has(o.id)) map.set(o.id, o);
          });
          snap.forEach((d) => {
            const norm = normalizeBhitorerOffer({
              id: d.id,
              ...(d.data() as Partial<BhitorerOffer>),
            });
            if (!norm.id || deletedSet.has(norm.id)) return;
            const prev = map.get(norm.id);
            if (!prev) {
              map.set(norm.id, norm);
            } else {
              const prevTime = Date.parse(String(prev.updatedAt || '')) || 0;
              const nextTime = Date.parse(String(norm.updatedAt || '')) || 0;
              if (nextTime >= prevTime) map.set(norm.id, norm);
            }
          });
          const merged = Array.from(map.values()).sort((a, b) => {
            const aTime = Date.parse(String(a.createdAt || a.updatedAt || '')) || 0;
            const bTime = Date.parse(String(b.createdAt || b.updatedAt || '')) || 0;
            return bTime - aTime;
          });
          saveLocalBhitorerOffers(merged);
          if (onUpdate) onUpdate(merged);
        },
        () => {}
      );
      unsubs.push(unsub);
    } catch {}
  }

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.OFFERS, handleLocal);
    window.removeEventListener('storage', handleStorage);
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

export async function upsertBhitorerOffer(offer: BhitorerOffer): Promise<BhitorerOffer[]> {
  const normalized = normalizeBhitorerOffer({
    ...offer,
    updatedAt: new Date().toISOString(),
  });
  const current = getBhitorerOffers();
  const idx = current.findIndex((o) => o.id === normalized.id);
  const next = idx >= 0
    ? current.map((o, i) => (i === idx ? normalized : o))
    : [normalized, ...current];

  saveLocalBhitorerOffers(next);
  await saveSingleBhitorerOfferToFirestore(normalized);
  return next;
}

export async function deleteBhitorerOffer(offerId: string): Promise<BhitorerOffer[]> {
  const cleanId = String(offerId || '').trim();
  if (!cleanId) return getBhitorerOffers();
  addLocalDeletedOfferId(cleanId);
  const next = getBhitorerOffers().filter((o) => o.id !== cleanId);
  saveLocalBhitorerOffers(next);

  for (const targetDb of [db, newDb]) {
    try {
      await deleteDoc(doc(targetDb, 'inner_store_offers', cleanId));
    } catch {}
  }
  return next;
}

function normalizeBhitorerGiftConfig(raw?: Partial<BhitorerGiftConfig> | null): BhitorerGiftConfig {
  const parsedTarget = Number(raw?.monthlyTarget);
  const monthlyTarget =
    !isNaN(parsedTarget) && parsedTarget > 0
      ? Math.round(parsedTarget)
      : DEFAULT_BHITORER_GIFT_CONFIG.monthlyTarget;
  const rewardPoints = getGiftRewardPoints(raw);
  const rawTitle = String(raw?.giftTitle || '')
    .replace(/\bpoints?\b/gi, 'Coin')
    .replace(/পয়েন্ট/g, 'Coin')
    .trim();
  const giftTitle = rawTitle || `${rewardPoints.toLocaleString()} Coin`;
  return {
    monthlyTarget,
    rewardPoints,
    giftTitle,
    updatedAt: raw?.updatedAt ? String(raw.updatedAt) : undefined,
  };
}

export function getBhitorerGiftConfig(): BhitorerGiftConfig {
  try {
    const raw =
      localStorage.getItem(INNER_STORAGE_KEYS.GIFT_CONFIG) || localStorage.getItem('gift_config');
    if (!raw) return DEFAULT_BHITORER_GIFT_CONFIG;
    return normalizeBhitorerGiftConfig(JSON.parse(raw));
  } catch {
    return DEFAULT_BHITORER_GIFT_CONFIG;
  }
}

export async function saveBhitorerGiftConfig(
  cfg: Partial<BhitorerGiftConfig> & { monthlyTarget: number; giftTitle?: string }
): Promise<BhitorerGiftConfig> {
  const normalized = normalizeBhitorerGiftConfig({
    ...cfg,
    updatedAt: new Date().toISOString(),
  });
  try {
    const json = JSON.stringify(normalized);
    localStorage.setItem(INNER_STORAGE_KEYS.GIFT_CONFIG, json);
    localStorage.setItem('gift_config', json);
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.GIFT_CONFIG));
  } catch {}

  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'settings', 'inner_store_gift_config'), normalized, {
        merge: true,
      });
    } catch {}
  }
  return normalized;
}

export function subscribeToInnerStoreGiftConfig(
  onUpdate?: (cfg: BhitorerGiftConfig) => void
): () => void {
  const persistAndNotify = (next: BhitorerGiftConfig) => {
    try {
      const json = JSON.stringify(next);
      localStorage.setItem(INNER_STORAGE_KEYS.GIFT_CONFIG, json);
      localStorage.setItem('gift_config', json);
    } catch {}
    if (onUpdate) onUpdate(next);
  };

  void (async () => {
    for (const targetDb of [db, newDb]) {
      try {
        const snap = await getDoc(doc(targetDb, 'settings', 'inner_store_gift_config'));
        if (snap.exists()) {
          persistAndNotify(normalizeBhitorerGiftConfig(snap.data() as Partial<BhitorerGiftConfig>));
          break;
        }
      } catch {}
    }
  })();

  const handleLocal = () => {
    if (onUpdate) onUpdate(getBhitorerGiftConfig());
  };
  const handleStorage = (ev: StorageEvent) => {
    if (
      ev.key === INNER_STORAGE_KEYS.GIFT_CONFIG ||
      ev.key === 'gift_config' ||
      ev.key === null
    ) {
      if (onUpdate) onUpdate(getBhitorerGiftConfig());
    }
  };
  window.addEventListener(INNER_STORE_EVENTS.GIFT_CONFIG, handleLocal);
  window.addEventListener('storage', handleStorage);

  const unsubs: Array<() => void> = [];
  for (const targetDb of [db, newDb]) {
    try {
      const unsub = onSnapshot(
        doc(targetDb, 'settings', 'inner_store_gift_config'),
        (snap) => {
          if (!snap.exists()) return;
          const next = normalizeBhitorerGiftConfig(snap.data() as Partial<BhitorerGiftConfig>);
          persistAndNotify(next);
        },
        () => {}
      );
      unsubs.push(unsub);
    } catch {}
  }

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.GIFT_CONFIG, handleLocal);
    window.removeEventListener('storage', handleStorage);
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

// =========================================================================
// SYSTEM 1 (SEPARATE): OFFER BANNER ON / OFF
// =========================================================================

function parseBooleanSetting(rawVal: unknown, fallback: boolean = true): boolean {
  if (typeof rawVal === 'boolean') return rawVal;
  if (typeof rawVal === 'string') {
    const lower = rawVal.trim().toLowerCase();
    if (lower === 'false' || lower === '0' || lower === 'off') return false;
    if (lower === 'true' || lower === '1' || lower === 'on') return true;
  }
  return fallback;
}

export function getBhitorerOfferBannerEnabled(): boolean {
  try {
    const raw =
      localStorage.getItem(INNER_STORAGE_KEYS.OFFER_BANNER_ENABLED) ??
      localStorage.getItem('offer_banner_enabled');
    if (raw === null) return true;
    return parseBooleanSetting(raw, true);
  } catch {
    return true;
  }
}

export async function saveBhitorerOfferBannerEnabled(enabled: boolean): Promise<boolean> {
  const val = Boolean(enabled);
  const payload = {
    enabled: val,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.OFFER_BANNER_ENABLED, String(val));
    localStorage.setItem('offer_banner_enabled', String(val));
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.OFFER_BANNER_TOGGLE));
  } catch {}

  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'settings', 'inner_store_offer_banner_toggle'), payload, {
        merge: true,
      });
    } catch {}
  }
  return val;
}

export function subscribeToOfferBannerEnabled(
  onUpdate?: (enabled: boolean) => void
): () => void {
  const persistAndNotify = (nextVal: boolean) => {
    try {
      localStorage.setItem(INNER_STORAGE_KEYS.OFFER_BANNER_ENABLED, String(nextVal));
      localStorage.setItem('offer_banner_enabled', String(nextVal));
    } catch {}
    if (onUpdate) onUpdate(nextVal);
  };

  void (async () => {
    for (const targetDb of [db, newDb]) {
      try {
        const snap = await getDoc(doc(targetDb, 'settings', 'inner_store_offer_banner_toggle'));
        if (snap.exists()) {
          const data = snap.data() as { enabled?: unknown };
          persistAndNotify(parseBooleanSetting(data?.enabled, true));
          break;
        }
      } catch {}
    }
  })();

  const handleLocal = () => {
    if (onUpdate) onUpdate(getBhitorerOfferBannerEnabled());
  };
  const handleStorage = (ev: StorageEvent) => {
    if (
      ev.key === INNER_STORAGE_KEYS.OFFER_BANNER_ENABLED ||
      ev.key === 'offer_banner_enabled' ||
      ev.key === null
    ) {
      if (onUpdate) onUpdate(getBhitorerOfferBannerEnabled());
    }
  };
  window.addEventListener(INNER_STORE_EVENTS.OFFER_BANNER_TOGGLE, handleLocal);
  window.addEventListener('storage', handleStorage);

  const unsubs: Array<() => void> = [];
  for (const targetDb of [db, newDb]) {
    try {
      const unsub = onSnapshot(
        doc(targetDb, 'settings', 'inner_store_offer_banner_toggle'),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data() as { enabled?: unknown };
          persistAndNotify(parseBooleanSetting(data?.enabled, true));
        },
        () => {}
      );
      unsubs.push(unsub);
    } catch {}
  }

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.OFFER_BANNER_TOGGLE, handleLocal);
    window.removeEventListener('storage', handleStorage);
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

// =========================================================================
// SYSTEM 2 (SEPARATE): GIFT / TARGET ON / OFF (MANUAL)
// =========================================================================

export function getBhitorerGiftTargetEnabled(): boolean {
  try {
    const raw =
      localStorage.getItem(INNER_STORAGE_KEYS.GIFT_TARGET_ENABLED) ??
      localStorage.getItem('gift_target_enabled');
    if (raw === null) return true;
    return parseBooleanSetting(raw, true);
  } catch {
    return true;
  }
}

export async function saveBhitorerGiftTargetEnabled(enabled: boolean): Promise<boolean> {
  const val = Boolean(enabled);
  const payload = {
    enabled: val,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(INNER_STORAGE_KEYS.GIFT_TARGET_ENABLED, String(val));
    localStorage.setItem('gift_target_enabled', String(val));
    window.dispatchEvent(new Event(INNER_STORE_EVENTS.GIFT_TARGET_TOGGLE));
  } catch {}

  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'settings', 'inner_store_gift_target_toggle'), payload, {
        merge: true,
      });
    } catch {}
  }
  return val;
}

export function subscribeToGiftTargetEnabled(
  onUpdate?: (enabled: boolean) => void
): () => void {
  const persistAndNotify = (nextVal: boolean) => {
    try {
      localStorage.setItem(INNER_STORAGE_KEYS.GIFT_TARGET_ENABLED, String(nextVal));
      localStorage.setItem('gift_target_enabled', String(nextVal));
    } catch {}
    if (onUpdate) onUpdate(nextVal);
  };

  void (async () => {
    for (const targetDb of [db, newDb]) {
      try {
        const snap = await getDoc(doc(targetDb, 'settings', 'inner_store_gift_target_toggle'));
        if (snap.exists()) {
          const data = snap.data() as { enabled?: unknown };
          persistAndNotify(parseBooleanSetting(data?.enabled, true));
          break;
        }
      } catch {}
    }
  })();

  const handleLocal = () => {
    if (onUpdate) onUpdate(getBhitorerGiftTargetEnabled());
  };
  const handleStorage = (ev: StorageEvent) => {
    if (
      ev.key === INNER_STORAGE_KEYS.GIFT_TARGET_ENABLED ||
      ev.key === 'gift_target_enabled' ||
      ev.key === null
    ) {
      if (onUpdate) onUpdate(getBhitorerGiftTargetEnabled());
    }
  };
  window.addEventListener(INNER_STORE_EVENTS.GIFT_TARGET_TOGGLE, handleLocal);
  window.addEventListener('storage', handleStorage);

  const unsubs: Array<() => void> = [];
  for (const targetDb of [db, newDb]) {
    try {
      const unsub = onSnapshot(
        doc(targetDb, 'settings', 'inner_store_gift_target_toggle'),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data() as { enabled?: unknown };
          persistAndNotify(parseBooleanSetting(data?.enabled, true));
        },
        () => {}
      );
      unsubs.push(unsub);
    } catch {}
  }

  return () => {
    window.removeEventListener(INNER_STORE_EVENTS.GIFT_TARGET_TOGGLE, handleLocal);
    window.removeEventListener('storage', handleStorage);
    unsubs.forEach((fn) => {
      try {
        fn();
      } catch {}
    });
  };
}

export async function fetchStudentProfilesForLeaderboard(): Promise<
  Record<string, BhitorerStudentProfileLite>
> {
  const profileMap: Record<string, BhitorerStudentProfileLite> = {};
  const ingest = (idKey: string, nameVal?: unknown, photoVal?: unknown) => {
    const cleanKey = String(idKey || '').trim().toUpperCase();
    if (!cleanKey) return;
    const prev = profileMap[cleanKey] || { studentId: cleanKey };
    const nextName = String(nameVal || '').trim();
    const nextPhoto = String(photoVal || '').trim();
    profileMap[cleanKey] = {
      studentId: cleanKey,
      name: prev.name || nextName || undefined,
      photo: prev.photo || nextPhoto || undefined,
    };
  };

  for (const targetDb of [db, newDb]) {
    try {
      const stuSnap = await getDocs(collection(targetDb, 'students'));
      stuSnap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const sid = String(data.studentId || d.id || '').trim();
        ingest(sid, data.name || data.studentName, data.photo || data.photoUrl || data.avatar);
      });
    } catch {}

    try {
      const usrSnap = await getDocs(collection(targetDb, 'users'));
      usrSnap.forEach((d) => {
        const data = d.data() as Record<string, unknown>;
        const sid = String(data.studentId || data.uid || d.id || '').trim();
        ingest(
          sid,
          data.name || data.displayName || data.studentName,
          data.photo || data.photoUrl || data.photoURL || data.avatar
        );
      });
    } catch {}
  }

  return profileMap;
}

export function buildMonthlyGiftLeaderboard(
  orders: BhitorerOrder[],
  targetInput: number = DEFAULT_BHITORER_GIFT_CONFIG.monthlyTarget,
  profilesByStudentId?: Record<string, BhitorerStudentProfileLite>,
  referenceDate: Date = new Date()
): BhitorerGiftLeaderboardEntry[] {
  const target = Math.max(1, Math.round(Number(targetInput) || 30));
  const targetYear = referenceDate.getFullYear();
  const targetMonth = referenceDate.getMonth();

  interface Agg {
    studentKey: string;
    studentId: string;
    studentName: string;
    studentPhoto: string;
    monthlySold: number;
    lastOrderTimeMs: number;
  }

  const byStudent = new Map<string, Agg>();

  orders.forEach((ord) => {
    const statusLower = String(ord.status || '').trim().toLowerCase();
    if (
      statusLower === 'cancelled' ||
      statusLower === 'returned' ||
      ord.returnStatus === 'Approved' ||
      ord.commissionCancelled === true
    ) {
      return;
    }

    const orderDate = parseOrderDateObject(ord);
    if (orderDate.getFullYear() !== targetYear || orderDate.getMonth() !== targetMonth) {
      return;
    }

    const rawStuId = String(ord.studentId || '').trim();
    const rawName = String(ord.customer || '').trim();
    const stuKey = (rawStuId || rawName || 'GUEST').toUpperCase();
    const displayStuId = rawStuId || rawName || 'Student';

    const productQty =
      Array.isArray(ord.items) && ord.items.length > 0
        ? ord.items.reduce((sum, it) => sum + Math.max(1, Number(it.quantity) || 1), 0)
        : 1;

    const orderTimeMs = orderDate.getTime();
    const profileMatch = profilesByStudentId?.[stuKey];
    const resolvedName =
      profileMatch?.name || rawName || displayStuId;
    const resolvedPhoto = profileMatch?.photo || '';

    const prev = byStudent.get(stuKey);
    if (!prev) {
      byStudent.set(stuKey, {
        studentKey: stuKey,
        studentId: displayStuId,
        studentName: resolvedName,
        studentPhoto: resolvedPhoto,
        monthlySold: productQty,
        lastOrderTimeMs: orderTimeMs,
      });
    } else {
      byStudent.set(stuKey, {
        ...prev,
        studentName: prev.studentName || resolvedName,
        studentPhoto: prev.studentPhoto || resolvedPhoto,
        monthlySold: prev.monthlySold + productQty,
        lastOrderTimeMs: Math.max(prev.lastOrderTimeMs, orderTimeMs),
      });
    }
  });

  // Sort strictly highest -> lowest by monthlySold
  const sorted = Array.from(byStudent.values()).sort((a, b) => {
    if (b.monthlySold !== a.monthlySold) {
      return b.monthlySold - a.monthlySold;
    }
    if (b.lastOrderTimeMs !== a.lastOrderTimeMs) {
      return b.lastOrderTimeMs - a.lastOrderTimeMs;
    }
    return a.studentName.localeCompare(b.studentName);
  });

  const anyoneReachedTarget = sorted.some((s) => s.monthlySold >= target);

  return sorted.map((item, idx) => {
    const reachedTarget = item.monthlySold >= target;
    let badgeType: BhitorerGiftLeaderboardEntry['badgeType'] = 'not_reached';
    let badgeLabel: BhitorerGiftLeaderboardEntry['badgeLabel'] = 'Target Not Reached';

    if (reachedTarget) {
      // RULE 1: Completing target unlocks gift
      badgeType = 'gift_unlocked';
      badgeLabel = '🎁 Gift Unlocked';
    } else if (!anyoneReachedTarget && idx === 0 && item.monthlySold > 0) {
      // RULE 2: Nobody reached target -> ONLY #1 Top Seller wins gift
      badgeType = 'top_seller_winner';
      badgeLabel = '🏆 Top Seller - Gift Winner';
    } else {
      badgeType = 'not_reached';
      badgeLabel = 'Target Not Reached';
    }

    return {
      rank: idx + 1,
      studentKey: item.studentKey,
      studentId: item.studentId,
      studentName: item.studentName,
      studentPhoto: item.studentPhoto,
      monthlySold: item.monthlySold,
      target,
      progressPercent: Math.min(100, Math.round((item.monthlySold / target) * 100)),
      badgeType,
      badgeLabel,
      isFirstPlace: idx === 0,
      isWinner: badgeType === 'gift_unlocked' || badgeType === 'top_seller_winner',
      lastOrderTimeMs: item.lastOrderTimeMs,
    };
  });
}


