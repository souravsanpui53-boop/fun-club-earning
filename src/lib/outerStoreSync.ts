import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { db, isActiveControlIdGFC001, newDb } from './firebase';
import tshirtImg from '../assets/images/offer_premium_tshirt_1794601396695.jpg';
import perfumeImg from '../assets/images/product_argan_oil_1794601396442.jpg';

export type ProductSizeType = 'shirt' | 'pant' | 'none' | 'combo';

export const SHIRT_SIZE_OPTIONS = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export const PANT_SIZE_OPTIONS = ['28', '30', '32', '34'] as const;

export interface BairerProduct {
  id: string;
  name: string;
  category?: string;
  price: number;
  oldPrice?: number;
  stock?: string;
  totalStock?: number;
  rating?: string;
  description?: string;
  quantity?: number;
  deliveryOutsideDhaka?: number;
  deliveryDhaka?: number;
  area1Name?: string;
  area1Charge?: number;
  area2Name?: string;
  area2Charge?: number;
  images?: string[];
  image: string;
  sizeType?: ProductSizeType;
  sizes?: string[];
  shirtSizes?: string[];
  pantSizes?: string[];
  noSize?: boolean;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeliveryAreasConfig {
  area1Name: string;
  area1Charge: number;
  area2Name: string;
  area2Charge: number;
}

export interface StoreBannerConfig {
  id: string;
  title: string;
  subtitle: string;
  color?: string;
  emoji?: string;
  image?: string;
  active?: boolean;
}

export interface PopularCategoryConfig {
  id: string;
  name: string;
  image: string;
}

export interface StorePaymentConfig {
  bkash: string;
  nagad: string;
}

export interface FreeGiftRuleConfig {
  requiredDeliveries: number;
  rewardText: string;
  enabled: boolean;
}

export interface OrderTimelineState {
  confirmed: boolean;
  confirmedAt?: string;
  payment: boolean;
  paymentAt?: string;
  shipment: boolean;
  shipmentAt?: string;
}

export interface OuterStoreOrder {
  orderId: string;
  product?: {
    id?: string;
    name?: string;
    price?: number;
    image?: string;
  };
  quantity?: number;
  size?: string;
  trxId: string;
  mobileNumber: string;
  customerName?: string;
  deliveryCharge?: number;
  deliveryArea?: string;
  paymentMethod?: 'bKash' | 'Nagad';
  paymentType?: 'Advance Paid' | 'Cash on Delivery';
  area?: string;
  address?: string;
  timeLabel?: string;
  totalOrdersCount?: number;
  deliveredCount?: number;
  returnCount?: number;
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Returned';
  createdAt: string;
  stockDeducted?: boolean;
  screenshotName?: string;
  screenshotDataUrl?: string;
  timeline?: OrderTimelineState;
}

export interface ProductViewStats {
  totalVisitors: number;
  viewsByProduct: Record<string, { name: string; count: number; lastViewedAt: string }>;
}

export interface HelpLineMessage {
  id: string;
  customerName: string;
  customerPhone: string;
  message: string;
  createdAt: string;
  adminReply?: string;
  repliedAt?: string;
  isRead?: boolean;
}

export const OUTER_STORAGE_KEYS = {
  PRODUCTS: 'bairer_products',
  ORDERS: 'fc_recent_orders',
  PAYMENT: 'gf_pay',
  DELIVERY_AREAS: 'gf_delivery_areas',
  BANNERS: 'gf_banners',
  CATEGORIES: 'gf_cats',
  GIFT_RULE: 'gf_gift_rule',
  NOTIF: 'gf_notif',
  VIEWS: 'gf_product_views',
  CONTROL_DEMO_ORDERS: 'gf_control_demo_orders',
  HELPLINE_MESSAGES: 'gf_helpline_messages',
} as const;

export const OUTER_STORE_EVENTS = {
  PRODUCTS: 'bairer_products_updated',
  ORDERS: 'gf_orders_updated',
  PAYMENT: 'gf_pay_updated',
  DELIVERY_AREAS: 'gf_delivery_areas_updated',
  BANNERS: 'gf_banners_updated',
  CATEGORIES: 'gf_cats_updated',
  GIFT_RULE: 'gf_gift_rule_updated',
  VIEWS: 'gf_views_updated',
  HELPLINE_MESSAGES: 'gf_helpline_messages_updated',
} as const;

export const DEFAULT_DELIVERY_AREAS: DeliveryAreasConfig = {
  area1Name: 'Chittagong',
  area1Charge: 60,
  area2Name: 'Outside Chittagong',
  area2Charge: 120,
};

export const DEFAULT_BAIRER_PRODUCTS: BairerProduct[] = [
  {
    id: 'bp_1',
    name: 'Classic Cotton T-Shirt',
    category: 'Fashion',
    price: 850,
    oldPrice: 1100,
    stock: '40',
    totalStock: 40,
    rating: '4.9',
    description: '100% pure cotton comfortable everyday T-shirt.',
    quantity: 1,
    deliveryOutsideDhaka: 120,
    deliveryDhaka: 60,
    images: [tshirtImg],
    image: tshirtImg,
    sizeType: 'shirt',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    noSize: false,
    isVisible: true,
  },
  {
    id: 'bp_2',
    name: 'Silk Saree - Pink Gold',
    category: 'Fashion',
    price: 2100,
    oldPrice: 2650,
    stock: '40',
    totalStock: 40,
    rating: '4.8',
    description: 'Elegant pink gold silk saree for festive occasions.',
    quantity: 1,
    deliveryOutsideDhaka: 120,
    deliveryDhaka: 60,
    images: ['https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80'],
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=400&q=80',
    sizeType: 'none',
    sizes: [],
    noSize: true,
    isVisible: true,
  },
  {
    id: 'bp_3',
    name: 'Floral Perfume 50ml',
    category: 'Beauty & Care',
    price: 1200,
    oldPrice: 1550,
    stock: '40',
    totalStock: 40,
    rating: '4.8',
    description: 'Long-lasting fresh floral fragrance 50ml bottle.',
    quantity: 1,
    deliveryOutsideDhaka: 120,
    deliveryDhaka: 60,
    images: [perfumeImg],
    image: perfumeImg,
    sizeType: 'none',
    sizes: [],
    noSize: true,
    isVisible: true,
  },
];

export const DEFAULT_STORE_BANNERS: StoreBannerConfig[] = [
  {
    id: 'lucky-winner',
    title: 'Lucky Winner - Premium T-Shirt FREE Offer',
    subtitle: 'All Time Offer • Sobar Jonno',
    color: '#E6393A',
    emoji: '👕',
    active: true,
  },
  {
    id: 'order-3000',
    title: '3000 Taka Ekshathe Kinle - Premium T-Shirt FREE',
    subtitle: 'All Time Offer • Sobar Jonno',
    color: '#2A9DCC',
    emoji: '👔',
    active: true,
  },
  {
    id: 'order-5-times',
    title: '5 Bar Order Korle - T-Shirt GIFT',
    subtitle: 'All Time Offer • Sobar Jonno',
    color: '#7A4ACB',
    emoji: '🎁',
    active: true,
  },
];

export const DEFAULT_POPULAR_CATEGORIES: PopularCategoryConfig[] = [
  {
    id: 'cat_toys',
    name: 'Toys',
    image: 'https://images.unsplash.com/photo-1558060370-d644479cb6f7?auto=format&fit=crop&w=240&q=80',
  },
  {
    id: 'cat_fashion',
    name: 'Fashion',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=240&q=80',
  },
  {
    id: 'cat_furniture',
    name: 'Furniture',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=240&q=80',
  },
  {
    id: 'cat_health',
    name: 'Health',
    image: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=240&q=80',
  },
  {
    id: 'cat_beauty',
    name: 'Beauty',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=240&q=80',
  },
];

export const DEFAULT_PAYMENT_CONFIG: StorePaymentConfig = {
  bkash: '01700-000000',
  nagad: '01700-000000',
};

export const DEFAULT_FREE_GIFT_RULE: FreeGiftRuleConfig = {
  requiredDeliveries: 4,
  rewardText: '4x Delivery = 5th FREE T-Shirt',
  enabled: true,
};

export function parseNumericStock(stock?: string): number | null {
  if (!stock) return null;
  const trimmed = String(stock).trim();
  if (/^\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }
  const match = trimmed.match(/^(\d+)/);
  if (match) {
    return parseInt(match[1], 10);
  }
  if (trimmed.toLowerCase().includes('out of stock')) return 0;
  return null;
}

export function isProductOutOfStock(product: Pick<BairerProduct, 'stock'>): boolean {
  const num = parseNumericStock(product.stock);
  if (num !== null) return num <= 0;
  return String(product.stock || '').toLowerCase().includes('out of stock');
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val as Record<string, any>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function getLocalDeletedIds(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((id) => String(id).trim()).filter(Boolean);
      }
    }
  } catch {}
  return [];
}

function saveLocalDeletedIds(storageKey: string, ids: string[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(new Set(ids))));
  } catch {}
}

async function fetchOuterStoreMetaDeletedIds(): Promise<{
  deletedProductIds: string[];
  deletedOrderIds: string[];
}> {
  const prodSet = new Set<string>(getLocalDeletedIds('gf_deleted_product_ids'));
  const orderSet = new Set<string>(getLocalDeletedIds('gf_deleted_order_ids'));

  for (const targetDb of [db, newDb]) {
    try {
      const snap = await getDoc(doc(targetDb, 'settings', 'outer_store_meta'));
      if (snap.exists()) {
        const data = snap.data() as any;
        if (Array.isArray(data?.deletedProductIds)) {
          data.deletedProductIds.forEach((id: any) => {
            if (id) prodSet.add(String(id).trim());
          });
        }
        if (Array.isArray(data?.deletedOrderIds)) {
          data.deletedOrderIds.forEach((id: any) => {
            if (id) orderSet.add(String(id).trim());
          });
        }
      }
    } catch {}
  }

  const deletedProductIds = Array.from(prodSet);
  const deletedOrderIds = Array.from(orderSet);
  saveLocalDeletedIds('gf_deleted_product_ids', deletedProductIds);
  saveLocalDeletedIds('gf_deleted_order_ids', deletedOrderIds);
  return { deletedProductIds, deletedOrderIds };
}

export async function saveSingleBairerProductToFirestore(
  product: BairerProduct
): Promise<void> {
  if (!product || !product.id) return;
  const payload = stripUndefinedDeep({
    ...product,
    id: String(product.id),
    name: String(product.name || 'Product'),
    price: Number(product.price) || 0,
    oldPrice: Number(product.oldPrice ?? product.price) || 0,
    stock: String(product.stock ?? '40'),
    description: String(product.description ?? ''),
    image: String(product.image || product.images?.[0] || ''),
    images:
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [],
    isVisible: product.isVisible !== false,
    updatedAt: product.updatedAt || new Date().toISOString(),
  });

  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'outer_store_products', String(product.id)), payload, {
        merge: true,
      });
    } catch (err) {
      // Fallback if multi-photo base64 payload exceeds 1MB Firestore document limit
      try {
        const compactPayload = {
          ...payload,
          images: payload.image ? [payload.image] : payload.images.slice(0, 1),
        };
        await setDoc(
          doc(targetDb, 'outer_store_products', String(product.id)),
          compactPayload,
          { merge: true }
        );
      } catch {}
    }
  }
}

export async function persistProductsListToFirestore(
  products: BairerProduct[]
): Promise<void> {
  if (!Array.isArray(products)) return;
  for (const p of products) {
    if (p && p.id) {
      await saveSingleBairerProductToFirestore(p);
    }
  }
}

export function getBairerProducts(): BairerProduct[] {
  const deletedIds = new Set(getLocalDeletedIds('gf_deleted_product_ids'));
  try {
    const raw =
      localStorage.getItem(OUTER_STORAGE_KEYS.PRODUCTS) ||
      localStorage.getItem('bairer_store_products');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter((p) => p && p.id && !deletedIds.has(String(p.id)));
        if (filtered.length > 0) {
          return filtered;
        }
        if (localStorage.getItem('bairer_products_initialized') === 'true') {
          return [];
        }
      }
    }
  } catch (e) {}
  const seeded = DEFAULT_BAIRER_PRODUCTS.filter((p) => !deletedIds.has(p.id));
  try {
    localStorage.setItem(OUTER_STORAGE_KEYS.PRODUCTS, JSON.stringify(seeded));
    localStorage.setItem('bairer_products_initialized', 'true');
  } catch (e) {}
  return seeded;
}

export function saveBairerProducts(products: BairerProduct[]): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  localStorage.setItem('bairer_products_initialized', 'true');
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.PRODUCTS));
  void persistProductsListToFirestore(products);
}

export async function deleteBairerProductSafe(productId: string): Promise<{
  success: boolean;
  products: BairerProduct[];
  error?: string;
}> {
  if (!isActiveControlIdGFC001()) {
    return {
      success: false,
      products: getBairerProducts(),
      error: 'Only Control ID (GFC001) can delete products.',
    };
  }

  const targetId = String(productId || '').trim();
  if (!targetId) {
    return {
      success: false,
      products: getBairerProducts(),
      error: 'Invalid product ID.',
    };
  }

  // Delete ONLY this 1 selected product locally, leaving all others untouched
  const current = getBairerProducts();
  const next = current.filter((p) => String(p.id) !== targetId);

  try {
    localStorage.setItem(OUTER_STORAGE_KEYS.PRODUCTS, JSON.stringify(next));
    localStorage.setItem('bairer_products_initialized', 'true');
  } catch {}

  const deletedIds = Array.from(
    new Set([...getLocalDeletedIds('gf_deleted_product_ids'), targetId])
  );
  saveLocalDeletedIds('gf_deleted_product_ids', deletedIds);

  // Persist explicit Control-ID-authorized single deletion to Firestore
  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(
        doc(targetDb, 'settings', 'outer_store_meta'),
        {
          deletedProductIds: deletedIds,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {}
    try {
      await deleteDoc(doc(targetDb, 'outer_store_products', targetId));
    } catch {}
  }

  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.PRODUCTS));
  return { success: true, products: next };
}

let isSyncingProducts = false;

export async function syncBairerProductsFromFirestore(): Promise<BairerProduct[]> {
  if (isSyncingProducts) return getBairerProducts();
  isSyncingProducts = true;
  try {
    const { deletedProductIds } = await fetchOuterStoreMetaDeletedIds();
    const deletedSet = new Set(deletedProductIds);

    const remoteMap = new Map<string, BairerProduct>();
    for (const targetDb of [db, newDb]) {
      try {
        const snap = await getDocs(collection(targetDb, 'outer_store_products'));
        snap.forEach((d) => {
          const data = { id: d.id, ...(d.data() as any) } as BairerProduct;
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

    let localRawList: BairerProduct[] = [];
    try {
      const raw =
        localStorage.getItem(OUTER_STORAGE_KEYS.PRODUCTS) ||
        localStorage.getItem('bairer_store_products');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          localRawList = parsed.filter(
            (p) => p && p.id && !deletedSet.has(String(p.id))
          );
        }
      }
    } catch {}

    const mergedMap = new Map<string, BairerProduct>(remoteMap);
    const localToBackup: BairerProduct[] = [];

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

    // Never auto-wipe; if both remote & local are completely empty on very first boot, seed defaults
    if (
      mergedMap.size === 0 &&
      localStorage.getItem('bairer_products_initialized') !== 'true'
    ) {
      for (const def of DEFAULT_BAIRER_PRODUCTS) {
        if (!deletedSet.has(def.id)) {
          mergedMap.set(def.id, def);
          localToBackup.push(def);
        }
      }
    }

    const mergedList = Array.from(mergedMap.values()).sort((a, b) => {
      const aCustom = String(a.id).startsWith('bp_1') ? 1 : 0;
      const bCustom = String(b.id).startsWith('bp_1') ? 1 : 0;
      if (aCustom !== bCustom) return bCustom - aCustom;
      const aTime = Date.parse(String(a.updatedAt || a.createdAt || '')) || 0;
      const bTime = Date.parse(String(b.updatedAt || b.createdAt || '')) || 0;
      return bTime - aTime;
    });

    if (mergedList.length > 0 || localStorage.getItem('bairer_products_initialized') === 'true') {
      try {
        localStorage.setItem(OUTER_STORAGE_KEYS.PRODUCTS, JSON.stringify(mergedList));
        localStorage.setItem('bairer_products_initialized', 'true');
        window.dispatchEvent(new Event(OUTER_STORE_EVENTS.PRODUCTS));
      } catch {}
    }

    // Back up any local-only or newer products up to Firestore permanently
    for (const item of localToBackup) {
      await saveSingleBairerProductToFirestore(item);
    }

    return mergedList;
  } finally {
    isSyncingProducts = false;
  }
}

export function subscribeToOuterStoreProducts(
  onUpdate?: (products: BairerProduct[]) => void
): () => void {
  void syncBairerProductsFromFirestore().then((list) => {
    if (onUpdate) onUpdate(list);
  });

  const unsub = onSnapshot(
    collection(db, 'outer_store_products'),
    (snap) => {
      if (snap.empty) return;
      const deletedSet = new Set(getLocalDeletedIds('gf_deleted_product_ids'));
      const currentLocal = getBairerProducts();
      const mergedMap = new Map<string, BairerProduct>();

      currentLocal.forEach((p) => {
        if (p && p.id && !deletedSet.has(String(p.id))) {
          mergedMap.set(String(p.id), p);
        }
      });

      snap.forEach((d) => {
        const data = { id: d.id, ...(d.data() as any) } as BairerProduct;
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
        localStorage.setItem(OUTER_STORAGE_KEYS.PRODUCTS, JSON.stringify(mergedList));
        localStorage.setItem('bairer_products_initialized', 'true');
        window.dispatchEvent(new Event(OUTER_STORE_EVENTS.PRODUCTS));
      } catch {}
      if (onUpdate) onUpdate(mergedList);
    },
    () => {}
  );

  return () => {
    try {
      unsub();
    } catch {}
  };
}

export function getStorePaymentConfig(): StorePaymentConfig {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.PAYMENT);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        bkash: String(parsed.bkash || DEFAULT_PAYMENT_CONFIG.bkash),
        nagad: String(parsed.nagad || DEFAULT_PAYMENT_CONFIG.nagad),
      };
    }
  } catch (e) {}
  return DEFAULT_PAYMENT_CONFIG;
}

export function saveStorePaymentConfig(config: StorePaymentConfig): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.PAYMENT, JSON.stringify(config));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.PAYMENT));
}

export function getDeliveryAreasConfig(): DeliveryAreasConfig {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.DELIVERY_AREAS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        area1Name: String(parsed.area1Name || DEFAULT_DELIVERY_AREAS.area1Name).trim() || DEFAULT_DELIVERY_AREAS.area1Name,
        area1Charge:
          parsed.area1Charge !== undefined && !isNaN(Number(parsed.area1Charge))
            ? Number(parsed.area1Charge)
            : DEFAULT_DELIVERY_AREAS.area1Charge,
        area2Name: String(parsed.area2Name || DEFAULT_DELIVERY_AREAS.area2Name).trim() || DEFAULT_DELIVERY_AREAS.area2Name,
        area2Charge:
          parsed.area2Charge !== undefined && !isNaN(Number(parsed.area2Charge))
            ? Number(parsed.area2Charge)
            : DEFAULT_DELIVERY_AREAS.area2Charge,
      };
    }
  } catch (e) {}
  return DEFAULT_DELIVERY_AREAS;
}

export function saveDeliveryAreasConfig(config: DeliveryAreasConfig): void {
  const clean: DeliveryAreasConfig = {
    area1Name: String(config.area1Name || '').trim() || DEFAULT_DELIVERY_AREAS.area1Name,
    area1Charge: !isNaN(Number(config.area1Charge)) ? Math.max(0, Number(config.area1Charge)) : DEFAULT_DELIVERY_AREAS.area1Charge,
    area2Name: String(config.area2Name || '').trim() || DEFAULT_DELIVERY_AREAS.area2Name,
    area2Charge: !isNaN(Number(config.area2Charge)) ? Math.max(0, Number(config.area2Charge)) : DEFAULT_DELIVERY_AREAS.area2Charge,
  };
  localStorage.setItem(OUTER_STORAGE_KEYS.DELIVERY_AREAS, JSON.stringify(clean));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.DELIVERY_AREAS));
}

export function formatWhatsAppPhoneBD(phone?: string): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (!digits) return '8801700000000';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('01') && digits.length === 11) return `88${digits}`;
  if (digits.startsWith('88')) return digits;
  return `880${digits.replace(/^0+/, '')}`;
}

export function formatOrderItemLine(
  productName: string,
  size?: string,
  quantity = 1
): string {
  const safeQty = Math.max(1, Number(quantity) || 1);
  if (size && size.trim()) {
    return `${productName} - Size: ${size.trim()} - Qty: ${safeQty}`;
  }
  return `${productName} - Qty: ${safeQty}`;
}

export function getStoreBanners(): StoreBannerConfig[] {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.BANNERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item: any, idx: number) => {
          const def = DEFAULT_STORE_BANNERS[idx % DEFAULT_STORE_BANNERS.length];
          if (typeof item === 'string') {
            return {
              id: def?.id || `banner_${idx}`,
              title: item || def?.title || 'Special Offer',
              subtitle: def?.subtitle || 'All Time Offer • Sobar Jonno',
              color: def?.color || '#E6393A',
              emoji: def?.emoji || '🎁',
              active: true,
            };
          }
          if (item && typeof item === 'object') {
            return {
              id: String(item.id || def?.id || `banner_${idx}`),
              title: String(item.title || def?.title || 'Special Offer'),
              subtitle: String(item.subtitle ?? def?.subtitle ?? ''),
              color: String(item.color || def?.color || '#E6393A'),
              emoji: String(item.emoji || def?.emoji || '🎁'),
              image: item.image ? String(item.image) : undefined,
              active: item.active !== false,
            };
          }
          return def;
        });
      }
    }
  } catch (e) {}
  return DEFAULT_STORE_BANNERS;
}

export function saveStoreBanners(banners: StoreBannerConfig[]): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.BANNERS, JSON.stringify(banners));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.BANNERS));
}

export function getPopularCategories(): PopularCategoryConfig[] {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.CATEGORIES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((c: any, idx: number) => ({
          id: String(c.id || `cat_${idx}_${String(c.name || '').toLowerCase()}`),
          name: String(c.name || 'Category'),
          image: String(c.image || c.img || DEFAULT_POPULAR_CATEGORIES[0].image),
        }));
      }
    }
  } catch (e) {}
  return DEFAULT_POPULAR_CATEGORIES;
}

export function savePopularCategories(cats: PopularCategoryConfig[]): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.CATEGORIES, JSON.stringify(cats));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.CATEGORIES));
}

export function getFreeGiftRule(): FreeGiftRuleConfig {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.GIFT_RULE);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        requiredDeliveries: Number(parsed.requiredDeliveries) || 4,
        rewardText: String(parsed.rewardText || DEFAULT_FREE_GIFT_RULE.rewardText),
        enabled: parsed.enabled !== false,
      };
    }
  } catch (e) {}
  return DEFAULT_FREE_GIFT_RULE;
}

export function saveFreeGiftRule(rule: FreeGiftRuleConfig): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.GIFT_RULE, JSON.stringify(rule));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.GIFT_RULE));
}

export function getNotificationEnabled(): boolean {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.NOTIF);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed.enabled !== false;
    }
  } catch (e) {}
  return true;
}

export function saveNotificationEnabled(enabled: boolean): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.NOTIF, JSON.stringify({ enabled }));
}

export function formatOrderTimelineTime(dateInput?: string | number | Date): string {
  try {
    const d = dateInput ? new Date(dateInput) : new Date();
    const t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `Today ${t}`;
  } catch {
    return 'Today';
  }
}

export function getNormalizedOrderTimeline(order: Partial<OuterStoreOrder>): OrderTimelineState {
  const isConfirmedStatus =
    order.status === 'Confirmed' || order.status === 'Shipped' || order.status === 'Delivered';
  const isShippedStatus = order.status === 'Shipped' || order.status === 'Delivered';
  const isPaidDefault = order.paymentType !== 'Cash on Delivery';
  const defaultStamp = order.timeLabel || formatOrderTimelineTime(order.createdAt);

  const existing = order.timeline;
  if (existing) {
    return {
      confirmed: Boolean(existing.confirmed),
      confirmedAt: existing.confirmed ? existing.confirmedAt || defaultStamp : 'Pending',
      payment: Boolean(existing.payment),
      paymentAt: existing.payment ? existing.paymentAt || defaultStamp : 'Pending',
      shipment: Boolean(existing.shipment),
      shipmentAt: existing.shipment ? existing.shipmentAt || defaultStamp : 'Pending',
    };
  }

  return {
    confirmed: isConfirmedStatus,
    confirmedAt: isConfirmedStatus ? defaultStamp : 'Pending',
    payment: isPaidDefault,
    paymentAt: isPaidDefault ? defaultStamp : 'Pending',
    shipment: isShippedStatus,
    shipmentAt: isShippedStatus ? defaultStamp : 'Pending',
  };
}

function getSafeOrderDocId(orderId: string): string {
  return String(orderId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function saveSingleOuterStoreOrderToFirestore(
  order: OuterStoreOrder
): Promise<void> {
  if (!order || !order.orderId) return;
  const docId = getSafeOrderDocId(order.orderId);
  if (!docId) return;
  const payload = stripUndefinedDeep({
    ...order,
    updatedAt: new Date().toISOString(),
  });
  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(doc(targetDb, 'outer_store_orders', docId), payload, {
        merge: true,
      });
    } catch {}
  }
}

export async function persistOrdersListToFirestore(
  orders: OuterStoreOrder[]
): Promise<void> {
  if (!Array.isArray(orders)) return;
  for (const o of orders) {
    if (o && o.orderId) {
      await saveSingleOuterStoreOrderToFirestore(o);
    }
  }
}

export function getOuterStoreOrders(): OuterStoreOrder[] {
  const deletedOrderIds = new Set(getLocalDeletedIds('gf_deleted_order_ids'));
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.ORDERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (o) => o && o.orderId && !deletedOrderIds.has(String(o.orderId))
        );
      }
    }
  } catch (e) {}
  return [];
}

export function generateNextOrderNumber(): string {
  const existing = getOuterStoreOrders();
  let seq = 100;
  try {
    const saved = Number(localStorage.getItem('gf_order_seq'));
    if (!isNaN(saved) && saved >= 100) {
      seq = saved;
    }
  } catch (e) {}

  let nextNum = seq + 1;
  while (existing.some((o) => o.orderId === `CTG-${nextNum}`)) {
    nextNum += 1;
  }

  try {
    localStorage.setItem('gf_order_seq', String(nextNum));
  } catch (e) {}

  return `CTG-${nextNum}`;
}

export function saveOuterStoreOrders(orders: OuterStoreOrder[]): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.ORDERS));
  void persistOrdersListToFirestore(orders);
}

export async function deleteOuterStoreOrderSafe(orderId: string): Promise<{
  success: boolean;
  orders: OuterStoreOrder[];
  error?: string;
}> {
  if (!isActiveControlIdGFC001()) {
    return {
      success: false,
      orders: getOuterStoreOrders(),
      error: 'Only Control ID (GFC001) can delete orders.',
    };
  }
  const targetId = String(orderId || '').trim();
  const current = getOuterStoreOrders();
  const next = current.filter((o) => String(o.orderId) !== targetId);
  try {
    localStorage.setItem(OUTER_STORAGE_KEYS.ORDERS, JSON.stringify(next));
  } catch {}

  const deletedOrderIds = Array.from(
    new Set([...getLocalDeletedIds('gf_deleted_order_ids'), targetId])
  );
  saveLocalDeletedIds('gf_deleted_order_ids', deletedOrderIds);

  const docId = getSafeOrderDocId(targetId);
  for (const targetDb of [db, newDb]) {
    try {
      await setDoc(
        doc(targetDb, 'settings', 'outer_store_meta'),
        {
          deletedOrderIds,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {}
    if (docId) {
      try {
        await deleteDoc(doc(targetDb, 'outer_store_orders', docId));
      } catch {}
    }
  }
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.ORDERS));
  return { success: true, orders: next };
}

let isSyncingOrders = false;

export async function syncOuterStoreOrdersFromFirestore(): Promise<OuterStoreOrder[]> {
  if (isSyncingOrders) return getOuterStoreOrders();
  isSyncingOrders = true;
  try {
    const { deletedOrderIds } = await fetchOuterStoreMetaDeletedIds();
    const deletedSet = new Set(deletedOrderIds);
    const mergedMap = new Map<string, OuterStoreOrder>();

    for (const targetDb of [db, newDb]) {
      try {
        const snap = await getDocs(collection(targetDb, 'outer_store_orders'));
        snap.forEach((d) => {
          const data = d.data() as OuterStoreOrder;
          if (!data?.orderId || deletedSet.has(String(data.orderId))) return;
          if (!mergedMap.has(data.orderId)) {
            mergedMap.set(data.orderId, data);
          }
        });
      } catch {}
    }

    const localList = getOuterStoreOrders();
    const localToBackup: OuterStoreOrder[] = [];
    for (const lo of localList) {
      if (!lo?.orderId || deletedSet.has(String(lo.orderId))) continue;
      if (!mergedMap.has(lo.orderId)) {
        mergedMap.set(lo.orderId, lo);
        localToBackup.push(lo);
      }
    }

    const merged = Array.from(mergedMap.values()).sort((a, b) => {
      const aTime = Date.parse(String(a.createdAt || '')) || 0;
      const bTime = Date.parse(String(b.createdAt || '')) || 0;
      return bTime - aTime;
    });

    if (merged.length > 0) {
      try {
        localStorage.setItem(OUTER_STORAGE_KEYS.ORDERS, JSON.stringify(merged));
        window.dispatchEvent(new Event(OUTER_STORE_EVENTS.ORDERS));
      } catch {}
    }

    for (const item of localToBackup) {
      await saveSingleOuterStoreOrderToFirestore(item);
    }

    return merged;
  } finally {
    isSyncingOrders = false;
  }
}

export const DEFAULT_CONTROL_DEMO_ORDERS: OuterStoreOrder[] = [
  {
    orderId: '#GF-1001',
    customerName: 'Nusrat Jahan',
    mobileNumber: '+880 1712-345678',
    product: {
      id: 'bp_2',
      name: 'Cotton Kurti • Size: M',
      price: 1250,
      image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800',
    },
    quantity: 1,
    trxId: 'TXN-89412A',
    paymentType: 'Advance Paid',
    area: 'Outside Chittagong',
    deliveryCharge: 120,
    address: '27/8 Agrabad, Chittagong-4100',
    timeLabel: 'Today 2:15 PM',
    totalOrdersCount: 5,
    deliveredCount: 4,
    returnCount: 1,
    status: 'Pending',
    createdAt: new Date().toISOString(),
  },
  {
    orderId: '#GF-1002',
    customerName: 'Rakib Hasan',
    mobileNumber: '+880 1888-112244',
    product: {
      id: 'bp_1',
      name: 'Linen Shirt • Size: L',
      price: 950,
      image: tshirtImg,
    },
    quantity: 1,
    trxId: 'COD-1002',
    paymentType: 'Cash on Delivery',
    area: 'Chittagong',
    deliveryCharge: 60,
    address: 'House 14, Road 6, Nasirabad, Chittagong',
    timeLabel: 'Today 1:40 PM',
    totalOrdersCount: 3,
    deliveredCount: 3,
    returnCount: 0,
    status: 'Pending',
    createdAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
  },
  {
    orderId: '#GF-1003',
    customerName: 'Sharmin Akter',
    mobileNumber: '+880 1633-556677',
    product: {
      id: 'bp_3',
      name: 'Denim Jacket • Size: XL',
      price: 2180,
      image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    },
    quantity: 1,
    trxId: 'TXN-55410K',
    paymentType: 'Advance Paid',
    area: 'Outside Chittagong',
    deliveryCharge: 120,
    address: 'Agrabad C/A, Chattogram-4100',
    timeLabel: 'Today 11:22 AM',
    totalOrdersCount: 4,
    deliveredCount: 4,
    returnCount: 0,
    status: 'Pending',
    createdAt: new Date(Date.now() - 160 * 60 * 1000).toISOString(),
  },
];

export function getControlDemoOrders(): OuterStoreOrder[] {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.CONTROL_DEMO_ORDERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  try {
    localStorage.setItem(
      OUTER_STORAGE_KEYS.CONTROL_DEMO_ORDERS,
      JSON.stringify(DEFAULT_CONTROL_DEMO_ORDERS)
    );
  } catch (e) {}
  return DEFAULT_CONTROL_DEMO_ORDERS;
}

export function saveControlDemoOrders(orders: OuterStoreOrder[]): void {
  localStorage.setItem(OUTER_STORAGE_KEYS.CONTROL_DEMO_ORDERS, JSON.stringify(orders));
  window.dispatchEvent(new Event(OUTER_STORE_EVENTS.ORDERS));
}

export function getProductViewStats(): ProductViewStats {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.VIEWS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        totalVisitors: Number(parsed.totalVisitors) || 1250,
        viewsByProduct: parsed.viewsByProduct && typeof parsed.viewsByProduct === 'object'
          ? parsed.viewsByProduct
          : {},
      };
    }
  } catch (e) {}
  return { totalVisitors: 1250, viewsByProduct: {} };
}

export function recordStoreVisit(): void {
  try {
    const stats = getProductViewStats();
    stats.totalVisitors += 1;
    localStorage.setItem(OUTER_STORAGE_KEYS.VIEWS, JSON.stringify(stats));
    window.dispatchEvent(new Event(OUTER_STORE_EVENTS.VIEWS));
  } catch (e) {}
}

export function recordProductView(productId: string, productName: string): void {
  try {
    const stats = getProductViewStats();
    const existing = stats.viewsByProduct[productId] || {
      name: productName,
      count: 0,
      lastViewedAt: new Date().toISOString(),
    };
    stats.viewsByProduct[productId] = {
      name: productName || existing.name,
      count: existing.count + 1,
      lastViewedAt: new Date().toISOString(),
    };
    localStorage.setItem(OUTER_STORAGE_KEYS.VIEWS, JSON.stringify(stats));
    window.dispatchEvent(new Event(OUTER_STORE_EVENTS.VIEWS));
  } catch (e) {}
}

export function getHelpLineMessages(): HelpLineMessage[] {
  try {
    const raw = localStorage.getItem(OUTER_STORAGE_KEYS.HELPLINE_MESSAGES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

export function saveHelpLineMessages(messages: HelpLineMessage[]): void {
  try {
    localStorage.setItem(OUTER_STORAGE_KEYS.HELPLINE_MESSAGES, JSON.stringify(messages));
    window.dispatchEvent(new Event(OUTER_STORE_EVENTS.HELPLINE_MESSAGES));
  } catch (e) {}
}

export function addHelpLineMessage(payload: {
  customerName: string;
  customerPhone: string;
  message: string;
}): HelpLineMessage {
  const entry: HelpLineMessage = {
    id: `hl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    customerName: payload.customerName.trim(),
    customerPhone: payload.customerPhone.trim(),
    message: payload.message.trim(),
    createdAt: new Date().toISOString(),
    isRead: false,
  };
  const existing = getHelpLineMessages();
  saveHelpLineMessages([entry, ...existing]);
  return entry;
}

export function replyToHelpLineMessage(id: string, replyText: string): HelpLineMessage[] {
  const cleanReply = replyText.trim();
  const next = getHelpLineMessages().map((m) =>
    m.id === id
      ? {
          ...m,
          adminReply: cleanReply,
          repliedAt: new Date().toISOString(),
          isRead: true,
        }
      : m
  );
  saveHelpLineMessages(next);
  return next;
}

export function markHelpLineMessageRead(id: string): HelpLineMessage[] {
  const next = getHelpLineMessages().map((m) =>
    m.id === id && !m.isRead ? { ...m, isRead: true } : m
  );
  saveHelpLineMessages(next);
  return next;
}

