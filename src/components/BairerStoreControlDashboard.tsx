import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Filter,
  Gift,
  Image as ImageIcon,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import { AddProductPage, BairerProduct } from './AddProductPage';
import {
  DeliveryAreasConfig,
  FreeGiftRuleConfig,
  HelpLineMessage,
  OUTER_STORE_EVENTS,
  OrderTimelineState,
  OuterStoreOrder,
  PANT_SIZE_OPTIONS,
  PopularCategoryConfig,
  ProductViewStats,
  SHIRT_SIZE_OPTIONS,
  StoreBannerConfig,
  StorePaymentConfig,
  formatOrderTimelineTime,
  formatOrderItemLine,
  formatWhatsAppPhoneBD,
  deleteBairerProductSafe,
  getBairerProducts,
  getControlDemoOrders,
  getDeliveryAreasConfig,
  getFreeGiftRule,
  getHelpLineMessages,
  getNormalizedOrderTimeline,
  getNotificationEnabled,
  getOuterStoreOrders,
  getPopularCategories,
  getProductViewStats,
  getStoreBanners,
  getStorePaymentConfig,
  isProductOutOfStock,
  markHelpLineMessageRead,
  parseNumericStock,
  replyToHelpLineMessage,
  saveBairerProducts,
  saveControlDemoOrders,
  saveFreeGiftRule,
  saveNotificationEnabled,
  saveOuterStoreOrders,
  savePopularCategories,
  saveSingleBairerProductToFirestore,
  saveStoreBanners,
  saveStorePaymentConfig,
  subscribeToOuterStoreProducts,
  syncOuterStoreOrdersFromFirestore,
  upsertBairerProduct,
} from '../lib/outerStoreSync';
import { isActiveGlobalFashionControlId } from '../lib/firebase';

export type { BairerProduct };

type ControlPageId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'visitor'
  | 'loyal'
  | 'payment'
  | 'notif'
  | 'gift'
  | 'offer'
  | 'category'
  | 'helpline';

interface BairerStoreControlDashboardProps {
  onBack: () => void;
  onLogout?: () => void;
}

const MENU_ITEMS: { id: ControlPageId; label: string; emoji: string }[] = [
  { id: 'dashboard', label: '1. Dashboard', emoji: '📊' },
  { id: 'orders', label: '2. New Orders', emoji: '🧾' },
  { id: 'products', label: '3. Product List - Live Store', emoji: '📦' },
  { id: 'visitor', label: '4. Visitor - Product Views', emoji: '👁️' },
  { id: 'loyal', label: '5. Loyal Customer 1x 2x 3x 4x 5x', emoji: '⭐' },
  { id: 'payment', label: '6. Payment Settings - bKash Nagad', emoji: '💳' },
  { id: 'notif', label: '7. Notification Settings', emoji: '🔔' },
  { id: 'gift', label: '8. Free Gift Rule - 4x = 5th FREE', emoji: '🎁' },
  { id: 'offer', label: '9. Offer Settings - 3 Banner Loop', emoji: '🎯' },
  { id: 'category', label: '10. Popular Categories - Photo Settings', emoji: '🖼️' },
  { id: 'helpline', label: '11. Help Line', emoji: '💬' },
];

export const BairerStoreControlDashboard: React.FC<BairerStoreControlDashboardProps> = ({
  onBack,
  onLogout,
}) => {
  const [activePage, setActivePage] = useState<ControlPageId>('dashboard');
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Products & AddProductPage state
  const [products, setProducts] = useState<BairerProduct[]>(() => getBairerProducts());
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [isAddProductPageOpen, setIsAddProductPageOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<BairerProduct | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<BairerProduct | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState<boolean>(false);
  const canControlDelete = isActiveGlobalFashionControlId();

  // 3. Product List - Live Store & Product Detail state
  const [productListSearch, setProductListSearch] = useState('');
  const [liveOnlyFilter, setLiveOnlyFilter] = useState<boolean>(true);
  const [selectedProductDetailId, setSelectedProductDetailId] = useState<string | null>(null);
  const [detailSize, setDetailSize] = useState<string>('L');
  const [detailColor, setDetailColor] = useState<string>('#111111');

  // 5. Loyal Customer 1x 2x 3x 4x 5x state
  const [loyalSearch, setLoyalSearch] = useState('');
  const [loyalTierTab, setLoyalTierTab] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [selectedLoyalPhone, setSelectedLoyalPhone] = useState<string | null>(null);
  const [sentGiftPhones, setSentGiftPhones] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('gf_loyal_gifts_sent');
      if (raw) return JSON.parse(raw) || {};
    } catch {}
    return {};
  });

  // Orders, Views, Payment, Notifications, Gift Rule, Banners, Categories
  const [realOrders, setRealOrders] = useState<OuterStoreOrder[]>(() => getOuterStoreOrders());
  const [demoOrders, setDemoOrders] = useState<OuterStoreOrder[]>(() => getControlDemoOrders());
  const [orderTab, setOrderTab] = useState<'new' | 'confirmed' | 'delivered' | 'return'>('new');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [viewingScreenshotUrl, setViewingScreenshotUrl] = useState<string | null>(null);
  const orders = useMemo(() => {
    const seen = new Set(realOrders.map((o) => o.orderId));
    return [...realOrders, ...demoOrders.filter((d) => !seen.has(d.orderId))];
  }, [realOrders, demoOrders]);

  const [viewStats, setViewStats] = useState<ProductViewStats>(() => getProductViewStats());
  const [paymentConfig, setPaymentConfig] = useState<StorePaymentConfig>(() =>
    getStorePaymentConfig()
  );
  const [notifEnabled, setNotifEnabled] = useState<boolean>(() => getNotificationEnabled());
  const [browserPerm, setBrowserPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [giftRule, setGiftRule] = useState<FreeGiftRuleConfig>(() => getFreeGiftRule());
  const [banners, setBanners] = useState<StoreBannerConfig[]>(() => getStoreBanners());
  const [bannerPreviewIdx, setBannerPreviewIdx] = useState(0);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [photoBannerId, setPhotoBannerId] = useState<string | null>(null);
  const bannerFileRef = useRef<HTMLInputElement | null>(null);
  const [categories, setCategories] = useState<PopularCategoryConfig[]>(() =>
    getPopularCategories()
  );

  const [newCatName, setNewCatName] = useState('');
  const [newCatImg, setNewCatImg] = useState('');
  const catFileRef = useRef<HTMLInputElement | null>(null);
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryAreasConfig>(() =>
    getDeliveryAreasConfig()
  );
  const [helpLineMessages, setHelpLineMessages] = useState<HelpLineMessage[]>(() =>
    getHelpLineMessages()
  );
  const [selectedHelpLineId, setSelectedHelpLineId] = useState<string | null>(null);
  const [helpLineReplyText, setHelpLineReplyText] = useState<string>('');

  usePhoneBackLayer(
    'bairer-ctrl-page',
    activePage !== 'dashboard',
    () => {
      if (activePage === 'loyal' || activePage === 'offer') {
        setActivePage('dashboard');
        setIsMenuOpen(true);
      } else {
        setActivePage('dashboard');
      }
    },
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'bairer-ctrl-menu',
    isMenuOpen,
    () => setIsMenuOpen(false),
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'bairer-ctrl-add-product',
    isAddProductPageOpen,
    () => {
      setIsAddProductPageOpen(false);
      setEditingProduct(null);
    },
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'bairer-ctrl-product-detail',
    Boolean(selectedProductDetailId),
    () => setSelectedProductDetailId(null),
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'bairer-ctrl-loyal-detail',
    Boolean(selectedLoyalPhone),
    () => setSelectedLoyalPhone(null),
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'bairer-ctrl-order-detail',
    Boolean(selectedOrderId),
    () => setSelectedOrderId(null),
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'bairer-ctrl-helpline-detail',
    Boolean(selectedHelpLineId),
    () => {
      setSelectedHelpLineId(null);
      setHelpLineReplyText('');
    },
    BACK_PRIORITY.DETAIL
  );

  usePhoneBackLayer(
    'bairer-ctrl-edit-banner',
    Boolean(editingBannerId),
    () => setEditingBannerId(null),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'bairer-ctrl-delete-product',
    Boolean(pendingDeleteProduct),
    () => setPendingDeleteProduct(null),
    BACK_PRIORITY.MODAL + 1
  );

  usePhoneBackLayer(
    'bairer-ctrl-screenshot',
    Boolean(viewingScreenshotUrl),
    () => setViewingScreenshotUrl(null),
    BACK_PRIORITY.MEDIA
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  // Sync listeners if Outer Store writes orders/views while Control is mounted
  useEffect(() => {
    const syncProducts = () => setProducts(getBairerProducts());
    const syncOrders = () => {
      setRealOrders(getOuterStoreOrders());
      setDemoOrders(getControlDemoOrders());
    };
    const syncViews = () => setViewStats(getProductViewStats());
    const syncAreas = () => setDeliveryAreas(getDeliveryAreasConfig());
    const syncHelpLine = () => setHelpLineMessages(getHelpLineMessages());
    const syncStorage = () => {
      syncProducts();
      syncOrders();
      syncViews();
      syncAreas();
      syncHelpLine();
    };
    const unsubFirestoreProducts = subscribeToOuterStoreProducts((synced) => {
      setProducts(synced);
    });
    void syncOuterStoreOrdersFromFirestore().then((syncedOrders) => {
      if (syncedOrders.length > 0) setRealOrders(syncedOrders);
    });
    window.addEventListener(OUTER_STORE_EVENTS.PRODUCTS, syncProducts);
    window.addEventListener(OUTER_STORE_EVENTS.ORDERS, syncOrders);
    window.addEventListener(OUTER_STORE_EVENTS.VIEWS, syncViews);
    window.addEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    window.addEventListener(OUTER_STORE_EVENTS.HELPLINE_MESSAGES, syncHelpLine);
    window.addEventListener('storage', syncStorage);
    return () => {
      unsubFirestoreProducts();
      window.removeEventListener(OUTER_STORE_EVENTS.PRODUCTS, syncProducts);
      window.removeEventListener(OUTER_STORE_EVENTS.ORDERS, syncOrders);
      window.removeEventListener(OUTER_STORE_EVENTS.VIEWS, syncViews);
      window.removeEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      window.removeEventListener(OUTER_STORE_EVENTS.HELPLINE_MESSAGES, syncHelpLine);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  const persistProducts = (next: BairerProduct[]) => {
    setProducts(next);
    try {
      saveBairerProducts(next);
    } catch (e) {
      showToast('Storage full! Try removing unused photos.');
    }
  };

  const visibleCount = products.filter((p) => p.isVisible).length;
  const totalLiveProducts = visibleCount;
  const totalOrdersCount = orders.length;

  const openPage = (pageId: ControlPageId) => {
    playSound('click');
    setIsMenuOpen(false);
    setSelectedOrderId(null);
    setSelectedProductDetailId(null);
    setSelectedLoyalPhone(null);
    setSelectedHelpLineId(null);
    setHelpLineReplyText('');
    if (pageId === 'orders') {
      setOrderTab('new');
    }
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAddForm = () => {
    playSound('click');
    setEditingProduct(null);
    setIsAddProductPageOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (product: BairerProduct) => {
    playSound('click');
    setEditingProduct(product);
    setIsAddProductPageOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleVisibility = async (id: string) => {
    playSound('click');
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const updated: BairerProduct = {
      ...target,
      isVisible: !target.isVisible,
      updatedAt: new Date().toISOString(),
    };
    try {
      const next = await upsertBairerProduct(updated);
      setProducts(next);
      showToast(updated.isVisible ? 'Product is now Live' : 'Product hidden from store');
    } catch {
      playSound('lose');
      showToast('Failed to update product in database');
    }
  };

  const handleRequestDeleteProduct = (product: BairerProduct) => {
    if (!isActiveGlobalFashionControlId()) {
      playSound('lose');
      return;
    }
    playSound('click');
    setPendingDeleteProduct(product);
  };

  const handleConfirmDeleteProduct = async () => {
    if (!pendingDeleteProduct || !isActiveGlobalFashionControlId() || isDeletingProduct) return;
    setIsDeletingProduct(true);
    playSound('click');
    const targetId = pendingDeleteProduct.id;
    try {
      const res = await deleteBairerProductSafe(targetId);
      if (res.success) {
        setProducts(res.products);
        if (selectedProductDetailId === targetId) {
          setSelectedProductDetailId(null);
        }
        setPendingDeleteProduct(null);
        showToast('Product deleted');
      } else {
        setPendingDeleteProduct(null);
        showToast(res.error || 'Only Global Fashion Control ID can delete products.');
      }
    } finally {
      setIsDeletingProduct(false);
    }
  };

  const handleAdjustStock = async (id: string, delta: number) => {
    playSound('click');
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const cur = parseNumericStock(target.stock);
    const base = cur !== null ? cur : 40;
    const updatedStock = Math.max(0, base + delta);
    const updatedTotal = Math.max(target.totalStock || updatedStock, updatedStock);
    const updated: BairerProduct = {
      ...target,
      stock: String(updatedStock),
      totalStock: updatedTotal,
      updatedAt: new Date().toISOString(),
    };
    try {
      const next = await upsertBairerProduct(updated);
      setProducts(next);
    } catch {
      playSound('lose');
      showToast('Failed to save stock update');
    }
  };

  // Confirm / Deliver / Return order by ID & auto-decrement matching product stock
  const handleOrderStatusUpdate = (
    orderId: string,
    nextStatus: OuterStoreOrder['status']
  ) => {
    playSound('click');
    const target = orders.find((o) => o.orderId === orderId);
    if (!target) return;

    let stockWasDeducted = Boolean(target.stockDeducted);
    if (nextStatus === 'Confirmed' && !stockWasDeducted) {
      const orderQty = Math.max(1, Number(target.quantity) || 1);
      const prodId = target.product?.id;
      const prodName = (target.product?.name || '').toLowerCase();

      let matchedProduct: BairerProduct | null = null;
      const updatedProducts = products.map((p, idx) => {
        const isMatch =
          (prodId && p.id === prodId) ||
          (prodName && p.name.toLowerCase() === prodName) ||
          (!prodId && idx === 0);

        if (isMatch && !matchedProduct) {
          const curStock = parseNumericStock(p.stock);
          if (curStock !== null) {
            const newStock = Math.max(0, curStock - orderQty);
            matchedProduct = {
              ...p,
              stock: String(newStock),
              totalStock: p.totalStock || Math.max(curStock, newStock),
              updatedAt: new Date().toISOString(),
            };
            return matchedProduct;
          }
        }
        return p;
      });

      if (matchedProduct) {
        persistProducts(updatedProducts);
        void saveSingleBairerProductToFirestore(matchedProduct).catch(() => {});
        stockWasDeducted = true;
      }
    }

    const nowStamp = formatOrderTimelineTime();
    const baseTimeline = getNormalizedOrderTimeline(target);
    const updatedTimeline: OrderTimelineState = {
      ...baseTimeline,
      confirmed:
        nextStatus === 'Confirmed' || nextStatus === 'Shipped' || nextStatus === 'Delivered'
          ? true
          : baseTimeline.confirmed,
      confirmedAt:
        nextStatus === 'Confirmed' || nextStatus === 'Shipped' || nextStatus === 'Delivered'
          ? baseTimeline.confirmed && baseTimeline.confirmedAt !== 'Pending'
            ? baseTimeline.confirmedAt
            : nowStamp
          : baseTimeline.confirmedAt,
      shipment:
        nextStatus === 'Shipped' || nextStatus === 'Delivered'
          ? true
          : baseTimeline.shipment,
      shipmentAt:
        nextStatus === 'Shipped' || nextStatus === 'Delivered'
          ? baseTimeline.shipment && baseTimeline.shipmentAt !== 'Pending'
            ? baseTimeline.shipmentAt
            : nowStamp
          : baseTimeline.shipmentAt,
    };

    const inReal = realOrders.some((o) => o.orderId === orderId);
    if (inReal) {
      const updatedReal = realOrders.map((o) =>
        o.orderId === orderId
          ? {
              ...o,
              status: nextStatus,
              stockDeducted: stockWasDeducted,
              timeline: updatedTimeline,
            }
          : o
      );
      setRealOrders(updatedReal);
      saveOuterStoreOrders(updatedReal);
    } else {
      const updatedDemo = demoOrders.map((o) =>
        o.orderId === orderId
          ? {
              ...o,
              status: nextStatus,
              stockDeducted: stockWasDeducted,
              timeline: updatedTimeline,
            }
          : o
      );
      setDemoOrders(updatedDemo);
      saveControlDemoOrders(updatedDemo);
    }

    if (nextStatus === 'Confirmed') {
      playSound('win');
      showToast(`Order ${orderId} Confirmed! এখন Confirm Order ট্যাবে চলে গেছে।`);
      setSelectedOrderId(null);
      setOrderTab('confirmed');
      if (
        notifEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('GLOBAL FASHION CONTROL', {
            body: `Order ${target.orderId} Confirmed & Stock Updated.`,
          });
        } catch (e) {}
      }
    } else if (nextStatus === 'Delivered') {
      playSound('win');
      showToast(`Order ${orderId} Delivered!`);
      setSelectedOrderId(null);
      setOrderTab('delivered');
    } else if (nextStatus === 'Returned') {
      showToast(`Order ${orderId} marked Returned`);
      setSelectedOrderId(null);
      setOrderTab('return');
    } else {
      showToast(`Order marked ${nextStatus}`);
    }
  };

  const handleToggleTimelineStep = (
    orderId: string,
    stepKey: 'confirmed' | 'payment' | 'shipment'
  ) => {
    playSound('click');
    const target = orders.find((o) => o.orderId === orderId);
    if (!target) return;

    const current = getNormalizedOrderTimeline(target);
    const nextValue = !current[stepKey];
    const stamp = nextValue ? formatOrderTimelineTime() : 'Pending';

    const nextTimeline: OrderTimelineState = {
      ...current,
      [stepKey]: nextValue,
      ...(stepKey === 'confirmed' ? { confirmedAt: stamp } : {}),
      ...(stepKey === 'payment' ? { paymentAt: stamp } : {}),
      ...(stepKey === 'shipment' ? { shipmentAt: stamp } : {}),
    };

    let nextStatus = target.status;
    if (stepKey === 'confirmed' && nextValue && target.status === 'Pending') {
      nextStatus = 'Confirmed';
    } else if (stepKey === 'shipment' && nextValue && (target.status === 'Pending' || target.status === 'Confirmed')) {
      nextStatus = 'Shipped';
    }

    const inReal = realOrders.some((o) => o.orderId === orderId);
    if (inReal) {
      const updatedReal = realOrders.map((o) =>
        o.orderId === orderId ? { ...o, status: nextStatus, timeline: nextTimeline } : o
      );
      setRealOrders(updatedReal);
      saveOuterStoreOrders(updatedReal);
    } else {
      const updatedDemo = demoOrders.map((o) =>
        o.orderId === orderId ? { ...o, status: nextStatus, timeline: nextTimeline } : o
      );
      setDemoOrders(updatedDemo);
      saveControlDemoOrders(updatedDemo);
    }

    const labelMap = {
      confirmed: 'Order Confirmed',
      payment: 'Payment Received',
      shipment: 'Product Shipment',
    };
    showToast(`${labelMap[stepKey]}: ${nextValue ? 'Done ✓' : 'Pending ○'} — Customer Timeline synced`);
  };

  // Loyal Customer grouping (Net = Orders - Returns)
  const loyalCustomers = useMemo(() => {
    const SEEDED_LOYAL_PROFILES: {
      phone: string;
      name: string;
      orders: number;
      returns: number;
      spent: number;
      img: string;
      joined: string;
    }[] = [
      {
        phone: '+880 1711-324578',
        name: 'Ayesha Rahman',
        orders: 5,
        returns: 1,
        spent: 48520,
        img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
        joined: '12 Mar 2024',
      },
      {
        phone: '+880 1819-902133',
        name: 'Karim Hossain',
        orders: 4,
        returns: 1,
        spent: 32140,
        img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
        joined: '05 Feb 2024',
      },
      {
        phone: '+880 1623-778901',
        name: 'Sumaiya Akter',
        orders: 4,
        returns: 0,
        spent: 29600,
        img: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
        joined: '22 Jan 2024',
      },
      {
        phone: '+880 1755-221809',
        name: 'Mahmud Hasan',
        orders: 10,
        returns: 1,
        spent: 25340,
        img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200',
        joined: '30 Mar 2024',
      },
      {
        phone: '+880 1711-998877',
        name: 'Rahim Uddin',
        orders: 3,
        returns: 0,
        spent: 18500,
        img: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200',
        joined: '10 Apr 2024',
      },
    ];

    const map = new Map<
      string,
      {
        phone: string;
        name: string;
        orders: number;
        returns: number;
        net: number;
        spent: number;
        img: string;
        joined: string;
        count: number;
        deliveredCount: number;
        returnedCount: number;
        totalOrders: number;
        lastOrderAt: string;
      }
    >();

    SEEDED_LOYAL_PROFILES.forEach((p) => {
      const net = Math.max(0, p.orders - p.returns);
      map.set(p.phone, {
        phone: p.phone,
        name: p.name,
        orders: p.orders,
        returns: p.returns,
        net,
        spent: p.spent,
        img: p.img,
        joined: p.joined,
        count: net,
        deliveredCount: net,
        returnedCount: p.returns,
        totalOrders: p.orders,
        lastOrderAt: new Date().toISOString(),
      });
    });

    orders.forEach((o) => {
      const phone = String(o.mobileNumber || 'Unknown').trim();
      const orderAmt = (Number(o.product?.price) || 0) * (Number(o.quantity) || 1);
      const existing = map.get(phone);

      if (!existing) {
        const initOrders = Math.max(1, Number(o.totalOrdersCount) || 1);
        const initReturns =
          o.status === 'Returned'
            ? Math.max(1, Number(o.returnCount) || 1)
            : Number(o.returnCount) || 0;
        const net = Math.max(0, initOrders - initReturns);
        map.set(phone, {
          phone,
          name: o.customerName || 'Customer',
          orders: initOrders,
          returns: initReturns,
          net,
          spent: orderAmt || 1250,
          img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
          joined: new Date(o.createdAt || Date.now()).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          count: net,
          deliveredCount: o.status === 'Delivered' ? Math.max(1, net) : Number(o.deliveredCount) || net,
          returnedCount: initReturns,
          totalOrders: initOrders,
          lastOrderAt: o.createdAt || new Date().toISOString(),
        });
      } else {
        existing.orders += 1;
        existing.totalOrders += 1;
        existing.spent += orderAmt;
        if (o.status === 'Returned') {
          existing.returns += 1;
          existing.returnedCount += 1;
        } else if (o.status === 'Delivered') {
          existing.deliveredCount += 1;
        }
        existing.net = Math.max(0, existing.orders - existing.returns);
        existing.count = existing.net;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.net - a.net || b.spent - a.spent);
  }, [orders]);

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('win');
    const clean: StorePaymentConfig = {
      bkash: paymentConfig.bkash.trim() || '01700-000000',
      nagad: paymentConfig.nagad.trim() || '01700-000000',
    };
    setPaymentConfig(clean);
    saveStorePaymentConfig(clean);
    showToast('Payment Saved - Outer Store এ চেঞ্জ হয়ে গেছে!');
  };

  const handleSaveNotif = () => {
    playSound('win');
    saveNotificationEnabled(notifEnabled);
    showToast(notifEnabled ? 'Notification ON Saved' : 'Notification OFF Saved');
  };

  const handleRequestBrowserNotif = async () => {
    playSound('click');
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications not supported here');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setBrowserPerm(perm);
      if (perm === 'granted') {
        setNotifEnabled(true);
        saveNotificationEnabled(true);
        showToast('Chrome Notification Allowed & ON!');
      } else {
        showToast(`Notification permission: ${perm}`);
      }
    } catch (e) {
      showToast('Could not request permission');
    }
  };

  const handleSaveGiftRule = (e: React.FormEvent) => {
    e.preventDefault();
    playSound('win');
    saveFreeGiftRule(giftRule);
    showToast('Free Gift Rule Saved!');
  };

  const handleSaveBanners = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    playSound('win');
    saveStoreBanners(banners);
    showToast('Banner Saved - Outer Store এ আপডেট হয়েছে!');
  };

  const handleAddBanner = () => {
    playSound('click');
    const palette = ['#E6393A', '#2A9DCC', '#7A4ACB', '#15803D', '#7A4A2B'];
    const emojis = ['👕', '👔', '🎁', '⭐', '🔥'];
    const nextIdx = banners.length;
    const newId = `banner_${Date.now()}`;
    const nextBanner: StoreBannerConfig = {
      id: newId,
      title: `New Offer Banner ${nextIdx + 1}`,
      subtitle: 'All Time Offer • Sobar Jonno',
      color: palette[nextIdx % palette.length],
      emoji: emojis[nextIdx % emojis.length],
      active: true,
    };
    setBanners((prev) => [...prev, nextBanner]);
    setEditingBannerId(newId);
    setBannerPreviewIdx(nextIdx);
  };

  const handleDeleteBanner = (id: string) => {
    if (banners.length <= 1) {
      playSound('lose');
      showToast('কমপক্ষে ১ টা ব্যানার থাকতে হবে!');
      return;
    }
    playSound('click');
    setBanners((prev) => {
      const next = prev.filter((b) => b.id !== id);
      if (bannerPreviewIdx >= next.length) {
        setBannerPreviewIdx(0);
      }
      return next;
    });
    if (editingBannerId === id) setEditingBannerId(null);
    showToast('Banner deleted (click Save to publish)');
  };

  const handleBannerPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !photoBannerId) return;
    const targetId = photoBannerId;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        setBanners((prev) =>
          prev.map((b) => (b.id === targetId ? { ...b, image: dataUrl } : b))
        );
        showToast('Banner photo updated!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCategoryImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewCatImg(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newCatName.trim();
    const cleanImg = newCatImg.trim();
    if (!cleanName || !cleanImg) {
      playSound('lose');
      showToast('নাম + ফটো দাও');
      return;
    }
    const next: PopularCategoryConfig[] = [
      ...categories,
      {
        id: `cat_${Date.now()}`,
        name: cleanName,
        image: cleanImg,
      },
    ];
    setCategories(next);
    savePopularCategories(next);
    setNewCatName('');
    setNewCatImg('');
    playSound('win');
    showToast('Category Added to Outer Store!');
  };

  const handleRemoveCategory = (id: string) => {
    playSound('click');
    const next = categories.filter((c) => c.id !== id);
    setCategories(next);
    savePopularCategories(next);
    showToast('Category removed');
  };

  const activeMenuMeta = MENU_ITEMS.find((m) => m.id === activePage);
  const viewEntries = Object.entries(viewStats.viewsByProduct).sort(
    (a, b) => b[1].count - a[1].count
  );
  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.orderId === selectedOrderId) || null
    : null;
  const selectedHelpLineMsg = selectedHelpLineId
    ? helpLineMessages.find((m) => m.id === selectedHelpLineId) || null
    : null;
  const showBottomOrderNav = activePage === 'orders' && !selectedOrder;

  const filteredTabOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderTab === 'new') return !o.status || o.status === 'Pending';
      if (orderTab === 'confirmed') return o.status === 'Confirmed' || o.status === 'Shipped';
      if (orderTab === 'delivered') return o.status === 'Delivered';
      return o.status === 'Returned';
    });
  }, [orders, orderTab]);

  const orderTabTitles: Record<'new' | 'confirmed' | 'delivered' | 'return', string> = {
    new: 'New Orders',
    confirmed: 'Confirmed Orders',
    delivered: 'Delivered Orders',
    return: 'Return Orders',
  };

  const selectedLiveProduct = useMemo(() => {
    if (!selectedProductDetailId) return null;
    return products.find((p) => p.id === selectedProductDetailId) || null;
  }, [products, selectedProductDetailId]);

  const filteredLiveProducts = useMemo(() => {
    const q = productListSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (liveOnlyFilter && !p.isVisible) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [products, productListSearch, liveOnlyFilter]);

  const getProductViewsCount = (p: BairerProduct): number => {
    return viewStats.viewsByProduct[p.id]?.count ?? 0;
  };

  const getProductOrdersCount = (p: BairerProduct): number => {
    const nameLower = p.name.toLowerCase();
    return orders.filter(
      (o) =>
        o.product?.id === p.id ||
        (o.product?.name || '').toLowerCase().includes(nameLower)
    ).length;
  };

  const selectedLoyalCustomer = useMemo(() => {
    if (!selectedLoyalPhone) return null;
    return loyalCustomers.find((c) => c.phone === selectedLoyalPhone) || null;
  }, [loyalCustomers, selectedLoyalPhone]);

  const filteredLoyalCustomers = useMemo(() => {
    const q = loyalSearch.trim().toLowerCase();
    return loyalCustomers.filter((c) => {
      const net = c.net;
      if (loyalTierTab !== 'all') {
        if (loyalTierTab === 5 && net < 5) return false;
        if (
          (loyalTierTab === 1 || loyalTierTab === 2 || loyalTierTab === 3 || loyalTierTab === 4) &&
          net !== loyalTierTab
        ) {
          return false;
        }
      }
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
    });
  }, [loyalCustomers, loyalTierTab, loyalSearch]);

  const buildLoyalWhatsAppData = (phone: string, name: string, net: number) => {
    const digits = phone.replace(/[^0-9]/g, '');
    const waPhone = digits.startsWith('880')
      ? digits
      : digits.startsWith('01') && digits.length === 11
      ? `88${digits}`
      : digits.startsWith('88')
      ? digits
      : `880${digits.replace(/^0+/, '')}`;

    let msg = '';
    if (net === 4) {
      msg =
        `আসসালামু আলাইকুম ${name}! 🙏\n\n` +
        `আপনি GLOBAL FASHION এর Lucky Member! 🎉\n` +
        `আপনি ৪ বার অর্ডার করেছেন।\n` +
        `আর মাত্র ১ বার অর্ডার দিলেই কোম্পানির তরফ থেকে একটা Premium T-Shirt একদম FREE পাবেন! 👕🎁\n\n` +
        `আজকেই অর্ডার করুন, আপনার গিফটটা মিস করবেন না!`;
    } else if (net === 3) {
      msg =
        `আসসালামু আলাইকুম ${name}! 🙏\n\n` +
        `আপনি GLOBAL FASHION এর Lucky Member! 🎉\n` +
        `আপনি ৩ বার অর্ডার করেছেন।\n` +
        `আর মাত্র ২ বার অর্ডার দিলেই কোম্পানির তরফ থেকে একটা Premium T-Shirt একদম FREE পাবেন! 👕🎁\n\n` +
        `আর মাত্র ২ বার বাকি, আপনার গিফটটা রেডি!`;
    } else if (net === 2) {
      msg =
        `আসসালামু আলাইকুম ${name}! 🙏\n\n` +
        `আপনি GLOBAL FASHION এর Lucky Member! 🎉\n` +
        `আপনি ২ বার অর্ডার করেছেন।\n` +
        `আর মাত্র ৩ বার অর্ডার দিলেই Premium T-Shirt FREE পাবেন! 👕`;
    } else if (net === 1) {
      msg =
        `আসসালামু আলাইকুম ${name}! 🙏\n\n` +
        `আপনি GLOBAL FASHION এর Lucky Member! 🎉\n` +
        `আপনি ১ বার অর্ডার করেছেন।\n` +
        `আর মাত্র ৪ বার অর্ডার দিলেই Premium T-Shirt FREE পাবেন! 👕`;
    } else {
      msg =
        `আসসালামু আলাইকুম ${name}! 🙏\n\n` +
        `আপনি GLOBAL FASHION এর Lucky Member! 🎉\n` +
        `৫ বার অর্ডার দিলেই Premium T-Shirt FREE পাবেন!`;
    }

    return {
      message: msg,
      url: `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`,
    };
  };

  const handleSendLoyalGift = (phone: string, name: string) => {
    playSound('win');
    const next = { ...sentGiftPhones, [phone]: true };
    setSentGiftPhones(next);
    try {
      localStorage.setItem('gf_loyal_gifts_sent', JSON.stringify(next));
    } catch {}
    showToast(`${name} কে গিফট পাঠানো হলো! 🎁`);
  };

  if (isAddProductPageOpen) {
    return (
      <AddProductPage
        initialProduct={editingProduct}
        onBack={() => {
          setIsAddProductPageOpen(false);
          setEditingProduct(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSaved={(updatedProducts) => {
          setProducts(updatedProducts);
          setIsAddProductPageOpen(false);
          setEditingProduct(null);
          showToast('Product saved to Outer Store!');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  const isBrownThemePage =
    activePage === 'products' || activePage === 'loyal' || activePage === 'offer';

  return (
    <div
      className={`min-h-screen w-full flex flex-col text-[#2b2118] overflow-y-auto ${
        isBrownThemePage ? 'bg-[#FFF8F0]' : 'bg-[#f5efe6]'
      }`}
    >
      {/* Subtle Feedback Toast (replaces window.alert) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-16 right-4 z-[120] px-4 py-2.5 rounded-xl bg-[#0a8a4a] text-white text-xs font-bold shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* TOP HEADER */}
      <header
        className={`sticky top-0 z-40 w-full text-white px-4 py-3.5 shadow-sm transition-colors ${
          isBrownThemePage ? 'bg-[#7A4A2B]' : 'bg-[#143d2a]'
        }`}
      >
        <div className="w-full max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                if (activePage === 'orders' && selectedOrder) {
                  setSelectedOrderId(null);
                } else if (activePage === 'products' && selectedLiveProduct) {
                  setSelectedProductDetailId(null);
                } else if (activePage === 'loyal' && selectedLoyalCustomer) {
                  setSelectedLoyalPhone(null);
                } else if (activePage === 'helpline' && selectedHelpLineMsg) {
                  setSelectedHelpLineId(null);
                  setHelpLineReplyText('');
                } else if (activePage !== 'dashboard') {
                  setActivePage('dashboard');
                } else {
                  onBack();
                }
              }}
              aria-label={
                selectedOrder
                  ? 'Back to Orders List'
                  : selectedLiveProduct
                  ? 'Back to Live Store List'
                  : selectedLoyalCustomer
                  ? 'Back to Loyal Customers List'
                  : selectedHelpLineMsg
                  ? 'Back to Help Line Messages'
                  : activePage !== 'dashboard'
                  ? 'Back to Outer Store Dashboard'
                  : 'Back to Control ID Admin Panel'
              }
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0 leading-tight">
              <h1 className="text-sm sm:text-[15px] font-extrabold tracking-tight text-white truncate">
                GLOBAL FASHION CONTROL
              </h1>
              <p
                className={`text-[11px] font-bold truncate mt-0.5 ${
                  isBrownThemePage ? 'text-[#FFE7C8]' : 'text-[#c9f0c9]'
                }`}
              >
                {selectedOrder
                  ? `Order Details • ${selectedOrder.orderId}`
                  : selectedLiveProduct
                  ? `Product Detail • ${selectedLiveProduct.name}`
                  : selectedLoyalCustomer
                  ? `Customer Detail • ${selectedLoyalCustomer.name}`
                  : selectedHelpLineMsg
                  ? `Help Line • ${selectedHelpLineMsg.customerName}`
                  : activeMenuMeta
                  ? `Admin Panel • ${activeMenuMeta.label}`
                  : '1. Dashboard'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activePage === 'products' && (
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  if (selectedLiveProduct) {
                    setSelectedProductDetailId(null);
                  } else {
                    openAddForm();
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer transition"
              >
                {selectedLiveProduct ? (
                  <span>🏪 Live Store</span>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsMenuOpen(true);
              }}
              aria-label="Open Control Menu"
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* FULL SCREEN 10-ITEM MENU OVERLAY */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-[100] bg-white overflow-y-auto p-4 sm:p-6">
          <div className="max-w-xl mx-auto space-y-2.5">
            <div className="flex items-center justify-between pb-3 border-b border-[#ece3d5]">
              <h2 className="text-base sm:text-lg font-black text-[#2b2118]">
                GLOBAL FASHION CONTROL
              </h2>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setIsMenuOpen(false);
                }}
                aria-label="Close Menu"
                className="w-9 h-9 rounded-xl bg-[#f5efe6] hover:bg-[#eadcc5] text-[#2b2118] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 pt-1">
              {MENU_ITEMS.map((item) => {
                const isSelected = activePage === item.id;
                const pendingCount = orders.filter((o) => !o.status || o.status === 'Pending').length;
                const unreadHelpCount = helpLineMessages.filter((m) => !m.isRead).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openPage(item.id)}
                    className={`w-full px-4 py-3.5 rounded-xl text-left text-sm font-bold flex items-center justify-between transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#c9974d] text-white shadow-xs'
                        : 'bg-[#fdf6ec] hover:bg-[#f5ead9] text-[#2b2118]'
                    }`}
                  >
                    <span>
                      {item.emoji} {item.label}
                    </span>
                    {item.id === 'orders' && pendingCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#1a7a3a] text-white">
                        {pendingCount} New
                      </span>
                    )}
                    {item.id === 'helpline' && unreadHelpCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#1a7a3a] text-white">
                        {unreadHelpCount} New
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setIsMenuOpen(false);
                if (onLogout) {
                  onLogout();
                } else {
                  onBack();
                }
              }}
              className="w-full py-3.5 rounded-xl bg-[#c00] hover:bg-[#a00] text-white text-sm font-extrabold flex items-center justify-center gap-2 mt-3 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN PAGE CONTENT */}
      <main
        className={`w-full max-w-xl mx-auto px-4 py-4 space-y-3 ${
          showBottomOrderNav ? 'pb-24' : 'pb-6'
        }`}
      >
        {/* ================= 1. DASHBOARD ================= */}
        {activePage === 'dashboard' && (
          <>
            {/* 4 boxes in 2-column grid */}
            <section className="grid grid-cols-2 gap-2.5">
              <div className="bg-white border border-[#e5d8c5] rounded-xl p-3.5 max-h-[90px] flex flex-col justify-center">
                <span className="text-xs font-semibold text-[#6b543f]">
                  Total Live Products
                </span>
                <strong className="text-xl font-black text-[#1a120b] mt-0.5 tabular-nums">
                  {125 + totalLiveProducts}
                </strong>
              </div>
              <div className="bg-white border border-[#e5d8c5] rounded-xl p-3.5 max-h-[90px] flex flex-col justify-center">
                <span className="text-xs font-semibold text-[#6b543f]">
                  Total Orders
                </span>
                <strong className="text-xl font-black text-[#1a120b] mt-0.5 tabular-nums">
                  {342 + totalOrdersCount}
                </strong>
              </div>
              <div className="bg-white border border-[#e5d8c5] rounded-xl p-3.5 max-h-[90px] flex flex-col justify-center">
                <span className="text-xs font-semibold text-[#6b543f]">
                  Total Visitors
                </span>
                <strong className="text-xl font-black text-[#1a120b] mt-0.5 tabular-nums">
                  {viewStats.totalVisitors}
                </strong>
              </div>
              <div className="bg-white border border-[#e5d8c5] rounded-xl p-3.5 max-h-[90px] flex flex-col justify-center">
                <span className="text-xs font-semibold text-[#6b543f]">
                  Total Offers
                </span>
                <strong className="text-xl font-black text-[#1a120b] mt-0.5 tabular-nums">
                  {2 + banners.length}
                </strong>
              </div>
            </section>

            {/* + ADD PRODUCT button */}
            <button
              type="button"
              onClick={openAddForm}
              className="w-full h-[48px] bg-[#a67c4d] hover:bg-[#8f683d] text-white font-extrabold text-sm rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.99]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>ADD PRODUCT</span>
            </button>

            {/* PRODUCT LISTING */}
            <section className="space-y-2.5 pt-1">
              <h2 className="text-xs font-extrabold tracking-wider uppercase text-[#4a3728]">
                PRODUCT LISTING
              </h2>

              <div className="space-y-2.5">
                {products.map((product) => {
                  const imgFailed = !!failedImages[product.id];
                  const stockNum = parseNumericStock(product.stock);
                  const outOfStock = isProductOutOfStock(product);
                  return (
                    <div
                      key={product.id}
                      className={`bg-white border border-[#eadcc5] rounded-2xl p-3 flex items-center gap-3.5 shadow-xs transition ${
                        !product.isVisible ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="w-20 h-20 rounded-xl bg-[#f5ead9] border border-[#eadcc5] overflow-hidden shrink-0 flex items-center justify-center">
                        {!imgFailed && product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ShoppingBag className="w-7 h-7 text-[#8c5e35]" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm sm:text-base font-bold text-[#1f1711] truncate">
                            {product.name}
                          </h3>
                          {!product.isVisible && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 shrink-0">
                              HIDDEN
                            </span>
                          )}
                          {outOfStock && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 shrink-0">
                              Out of Stock
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs sm:text-sm font-extrabold text-[#8c5e35] tabular-nums">
                          <span>৳ {product.price}</span>
                          {stockNum !== null && (
                            <span className="text-[11px] font-bold text-[#5c4838]">
                              Stock: {stockNum} / {product.totalStock || stockNum}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(product)}
                            className="px-2.5 py-1 rounded-lg bg-[#f5ead9] hover:bg-[#ebd9bd] border border-[#dfceb0] text-[#3a2a1d] text-[11px] font-extrabold uppercase tracking-wide flex items-center gap-1 cursor-pointer transition active:scale-95"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>EDIT</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(product.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#eef4ec] hover:bg-[#dce8d8] border border-[#c6dac0] text-[#284b26] text-[11px] font-extrabold uppercase tracking-wide flex items-center gap-1 cursor-pointer transition active:scale-95"
                          >
                            {product.isVisible ? (
                              <EyeOff className="w-3 h-3" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                            <span>{product.isVisible ? 'HIDE' : 'SHOW'}</span>
                          </button>

                          {canControlDelete && (
                            <button
                              type="button"
                              onClick={() => handleRequestDeleteProduct(product)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-extrabold uppercase tracking-wide flex items-center gap-1 cursor-pointer transition active:scale-95"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>DELETE</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Free Gift Rule Green Card */}
            <div className="bg-[#c9f0c9] border-2 border-[#2aa84a] rounded-[14px] p-4 shadow-xs">
              <strong className="text-sm sm:text-base font-extrabold text-[#1a120b] block">
                🎁 Free Gift Rule
              </strong>
              <p className="mt-1.5 text-sm font-extrabold text-[#0a6a2a]">
                {giftRule.requiredDeliveries}x Delivery Done = 5th Order FREE T-Shirt
              </p>
              <p className="mt-1 text-xs sm:text-sm font-bold text-[#143d1f]">
                ✅ Return No Punishment
              </p>
              <p className="text-xs sm:text-sm font-bold text-[#143d1f]">
                ✅ Reputation Safe
              </p>
            </div>

            {/* CONFIRM ORDER Full-Width Pill Button */}
            <button
              type="button"
              onClick={() => openPage('orders')}
              className="w-full py-3.5 rounded-full bg-[#1a120b] hover:bg-[#2d2116] text-white font-black text-sm sm:text-base tracking-wide cursor-pointer shadow-sm transition active:scale-[0.99]"
            >
              CONFIRM ORDER
            </button>
          </>
        )}

        {/* ================= 2. NEW ORDERS & ORDER DETAILS ================= */}
        {activePage === 'orders' && (
          selectedOrder ? (
            /* ORDER DETAILS PAGE */
            <section className="space-y-3 bg-white rounded-[16px] p-4 border border-[#e5d8c5] shadow-xs">
              <div className="flex items-center justify-between border-b border-[#f0e7d8] pb-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedOrderId(null);
                    }}
                    aria-label="Back to orders list"
                    className="w-8 h-8 rounded-lg bg-[#f5efe6] hover:bg-[#ebdecb] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <h2 className="text-base font-extrabold text-[#1a120b]">Order Details</h2>
                </div>
                <span className="text-xs font-extrabold text-[#1a7a3a] tabular-nums">
                  {selectedOrder.orderId}
                </span>
              </div>

              <img
                src={
                  selectedOrder.product?.image ||
                  'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800'
                }
                alt={selectedOrder.product?.name || 'Order product'}
                referrerPolicy="no-referrer"
                className="w-full aspect-[16/10] object-cover rounded-xl bg-[#f5efe6]"
              />

              <div>
                <h3 className="text-base font-extrabold text-[#1a120b]">
                  {selectedOrder.product?.name || 'Cotton Kurti • Size: M'}
                </h3>
                <p className="text-xs font-semibold text-[#666] mt-0.5">
                  {selectedOrder.size ? (
                    <>
                      Size: <strong className="text-[#1a7a3a]">{selectedOrder.size}</strong> •{' '}
                    </>
                  ) : null}
                  Quantity: {selectedOrder.quantity || 1}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="text-[#444]">Payment</span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white ${
                      selectedOrder.paymentType === 'Cash on Delivery'
                        ? 'bg-[#8a5a2b]'
                        : 'bg-[#1a7a3a]'
                    }`}
                  >
                    {selectedOrder.paymentType === 'Cash on Delivery'
                      ? '💵 Cash on Delivery'
                      : '✓ Advance Paid'}
                  </span>
                </div>
                <strong className="text-base font-black text-[#1a120b] tabular-nums">
                  Total: ৳{(selectedOrder.product?.price || 1250).toLocaleString()}
                </strong>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#444]">
                <span>
                  Delivery Charge: ৳{selectedOrder.deliveryCharge ?? deliveryAreas.area2Charge}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#8a5a2b] text-white text-[11px] font-bold">
                    {selectedOrder.deliveryArea || selectedOrder.area || deliveryAreas.area2Name}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#e6f5ea] text-[#1a7a3a] text-[11px] font-bold">
                    ✓ Paid
                  </span>
                </div>
              </div>

              {/* Customer Order History */}
              <div className="pt-2 space-y-1">
                <h4 className="text-sm font-extrabold text-[#1a120b] pb-1">
                  Customer Order History
                </h4>
                <div className="flex items-center justify-between py-2 border-b border-[#eee] text-xs sm:text-sm">
                  <span>
                    📦 Total Orders {selectedOrder.totalOrdersCount ?? 5} times
                  </span>
                  <strong className="text-base">{selectedOrder.totalOrdersCount ?? 5}</strong>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#eee] text-xs sm:text-sm">
                  <span>✅ Delivered</span>
                  <strong className="text-base">{selectedOrder.deliveredCount ?? 4}</strong>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#eee] text-xs sm:text-sm">
                  <span>↩️ Return {selectedOrder.returnCount ?? 1} time</span>
                  <strong className="text-base">{selectedOrder.returnCount ?? 1}</strong>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#eee] text-xs sm:text-sm">
                  <span>🛡️ Advance Delivery Charge Paid</span>
                  <strong className="text-base text-[#1a7a3a]">
                    {selectedOrder.paymentType === 'Cash on Delivery' ? 'COD' : 'Yes'}
                  </strong>
                </div>
              </div>

              {/* Customer Details + Payment Screenshot Thumbnail */}
              <div className="pt-1 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <h4 className="text-sm font-extrabold text-[#1a120b]">Customer</h4>
                  <p className="text-sm font-extrabold text-[#2b2118]">
                    {selectedOrder.customerName || 'Nusrat Jahan'}
                  </p>
                  <p className="text-xs font-mono text-[#555]">{selectedOrder.mobileNumber}</p>
                  <p className="text-xs text-[#444]">
                    Address: {selectedOrder.address || 'Agrabad C/A, Chittagong-4100'}
                  </p>
                  {selectedOrder.trxId && (
                    <p className="text-xs text-[#444]">
                      {selectedOrder.paymentMethod ? `${selectedOrder.paymentMethod} ` : ''}TrxID:{' '}
                      <strong className="font-mono">{selectedOrder.trxId}</strong>
                    </p>
                  )}
                </div>

                {selectedOrder.screenshotDataUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setViewingScreenshotUrl(selectedOrder.screenshotDataUrl || null);
                    }}
                    className="shrink-0 w-24 sm:w-28 rounded-xl bg-[#fbf5e8] hover:bg-[#f5ebd6] border border-[#decbb0] p-1.5 text-center space-y-1 cursor-pointer transition active:scale-[0.98]"
                  >
                    <img
                      src={selectedOrder.screenshotDataUrl}
                      alt="Payment Screenshot"
                      className="w-16 h-20 sm:w-20 sm:h-24 mx-auto rounded-lg object-cover border border-[#e5d8c5] bg-white"
                    />
                    <span className="block text-[10px] leading-tight font-bold text-[#5c4838]">
                      Payment Screenshot - Tap to View
                    </span>
                  </button>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    playSound('click');
                    try {
                      await navigator.clipboard.writeText(selectedOrder.mobileNumber);
                    } catch {}
                    showToast(`Customer phone copied: ${selectedOrder.mobileNumber}`);
                  }}
                  className="flex-1 py-3 px-3 rounded-xl bg-white hover:bg-[#f9f6f0] border border-[#333] text-[#1a120b] text-xs sm:text-sm font-extrabold cursor-pointer transition"
                >
                  Contact Customer
                </button>

                {(!selectedOrder.status || selectedOrder.status === 'Pending') ? (
                  <button
                    type="button"
                    onClick={() => handleOrderStatusUpdate(selectedOrder.orderId, 'Confirmed')}
                    className="flex-1 py-3 px-3 rounded-xl bg-[#1a7a3a] hover:bg-[#14612e] text-white text-xs sm:text-sm font-extrabold cursor-pointer transition"
                  >
                    Confirm &amp; Process
                  </button>
                ) : selectedOrder.status === 'Confirmed' || selectedOrder.status === 'Shipped' ? (
                  <button
                    type="button"
                    onClick={() => handleOrderStatusUpdate(selectedOrder.orderId, 'Delivered')}
                    className="flex-1 py-3 px-3 rounded-xl bg-[#1a7a3a] hover:bg-[#14612e] text-white text-xs sm:text-sm font-extrabold cursor-pointer transition"
                  >
                    Mark Delivered
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex-1 py-3 px-3 rounded-xl bg-[#e6f5ea] text-[#1a7a3a] text-xs sm:text-sm font-extrabold"
                  >
                    {selectedOrder.status === 'Delivered' ? '✓ Delivered' : '↩️ Returned'}
                  </button>
                )}
              </div>

              {/* Status Timeline - Selectable Circles */}
              {(() => {
                const timeline = getNormalizedOrderTimeline(selectedOrder);
                const steps: {
                  key: 'confirmed' | 'payment' | 'shipment';
                  title: string;
                  subtitle: string;
                  done: boolean;
                }[] = [
                  {
                    key: 'confirmed',
                    title: 'Order Confirmed',
                    subtitle: timeline.confirmed
                      ? timeline.confirmedAt || 'Today'
                      : 'Pending',
                    done: timeline.confirmed,
                  },
                  {
                    key: 'payment',
                    title: 'Payment Received',
                    subtitle: timeline.payment
                      ? `First Time • ${timeline.paymentAt || 'Today'}`
                      : 'Pending',
                    done: timeline.payment,
                  },
                  {
                    key: 'shipment',
                    title: 'Product Shipment',
                    subtitle: timeline.shipment
                      ? timeline.shipmentAt || 'Shipped'
                      : 'Pending',
                    done: timeline.shipment,
                  },
                ];

                return (
                  <div className="bg-white rounded-[14px] p-3.5 border border-[#eadcc5] space-y-1">
                    <div className="flex items-center justify-between pb-1">
                      <h4 className="text-sm font-extrabold text-[#1a120b]">Status Timeline</h4>
                      <span className="text-[11px] font-bold text-[#6b7264]">
                        Tap circle to toggle
                      </span>
                    </div>

                    {steps.map((step) => (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => handleToggleTimelineStep(selectedOrder.orderId, step.key)}
                        className="w-full flex items-center gap-3 py-2.5 px-1.5 rounded-xl hover:bg-[#f9f6f0] transition text-left cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-black shrink-0 border-2 transition ${
                            step.done
                              ? 'bg-[#1a7a3a] border-[#1a7a3a] text-white'
                              : 'bg-white border-[#999] text-[#666]'
                          }`}
                        >
                          {step.done ? '✓' : '○'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-extrabold text-[#1a120b]">
                            {step.title}
                          </div>
                          <div className="text-xs text-[#666]">{step.subtitle}</div>
                        </div>
                      </button>
                    ))}

                    <div className="flex gap-2.5 pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleOrderStatusUpdate(selectedOrder.orderId, 'Delivered')
                        }
                        className="flex-1 bg-[#1a7a3a] hover:bg-[#14612e] text-white border-0 py-3 rounded-[10px] text-sm font-bold cursor-pointer transition"
                      >
                        Deliver
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleOrderStatusUpdate(selectedOrder.orderId, 'Returned')
                        }
                        className="flex-1 bg-white hover:bg-[#f9f6f0] text-[#1a120b] border border-[#333] py-3 rounded-[10px] text-sm font-bold cursor-pointer transition"
                      >
                        Return
                      </button>
                    </div>
                  </div>
                );
              })()}

              {viewingScreenshotUrl && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Full Payment Screenshot"
                  onClick={() => setViewingScreenshotUrl(null)}
                  className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative max-w-md w-full bg-white rounded-2xl p-3 shadow-2xl border border-[#e5d8c5] space-y-2.5"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="text-sm font-extrabold text-[#1a120b]">
                        Payment Screenshot
                      </span>
                      <button
                        type="button"
                        aria-label="Close payment screenshot"
                        onClick={() => setViewingScreenshotUrl(null)}
                        className="w-8 h-8 rounded-full bg-[#f5efe6] hover:bg-[#eadcc5] text-[#1a120b] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <img
                      src={viewingScreenshotUrl}
                      alt="Full Payment Screenshot"
                      className="w-full max-h-[75vh] object-contain rounded-xl bg-[#f9f6f0] border border-[#eee]"
                    />
                  </div>
                </div>
              )}
            </section>
          ) : (
            /* ORDERS LIST VIEW */
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl font-black text-[#1a120b]">
                  {orderTabTitles[orderTab]}
                </h2>
                <span className="px-3 py-1 rounded-full bg-[#1a7a3a] text-white text-xs font-extrabold tabular-nums">
                  {filteredTabOrders.length} {filteredTabOrders.length === 1 ? 'Order' : 'Orders'}
                </span>
              </div>

              {filteredTabOrders.length === 0 ? (
                <div className="bg-white border border-[#e5d8c5] rounded-[14px] p-8 text-center space-y-2">
                  <Package className="w-9 h-9 text-[#a67c4d] mx-auto" />
                  <p className="text-sm font-bold text-[#666]">
                    এখনো কোনো অর্ডার নাই।
                    <br />
                    Confirm করলে এখানে লিস্ট হবে।
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredTabOrders.map((ord) => {
                    const isCod = ord.paymentType === 'Cash on Delivery';
                    const displayPrice = ord.product?.price ?? 1250;
                    return (
                      <div
                        key={ord.orderId}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          playSound('click');
                          setSelectedOrderId(ord.orderId);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedOrderId(ord.orderId);
                          }
                        }}
                        className="bg-white hover:bg-[#fcfaf6] border border-[#e5d8c5] rounded-[14px] p-3.5 shadow-xs cursor-pointer transition active:scale-[0.99]"
                      >
                        <div className="text-[11px] font-bold text-[#666] mb-1">
                          Order ID {ord.orderId}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-extrabold text-white ${
                              isCod ? 'bg-[#8a5a2b]' : 'bg-[#1a7a3a]'
                            }`}
                          >
                            {isCod ? '💵 Cash on Delivery' : '✓ Advance Paid'}
                          </span>
                          <span className="text-xl font-black text-[#1a120b] tabular-nums">
                            ৳{displayPrice.toLocaleString()}
                          </span>
                        </div>
                        <div className="font-extrabold text-sm text-[#1a120b] mt-2">
                          📞 {ord.customerName || 'Customer'}
                        </div>
                        <div className="text-xs font-mono text-[#555]">{ord.mobileNumber}</div>
                        <div className="text-xs text-[#444] mt-2 leading-snug">
                          🕒{' '}
                          {formatOrderItemLine(
                            ord.product?.name || 'Order Item',
                            ord.size,
                            ord.quantity || 1
                          )}
                          <br />
                          <span className="text-[#666]">
                            {ord.timeLabel || new Date(ord.createdAt || Date.now()).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )
        )}

        {/* ================= 3. PRODUCT LIST - LIVE STORE & PRODUCT DETAIL ================= */}
        {activePage === 'products' && (
          selectedLiveProduct ? (
            /* PRODUCT DETAIL VIEW */
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSelectedProductDetailId(null);
                  }}
                  className="text-xs sm:text-sm font-extrabold text-[#7A4A2B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to List</span>
                </button>
                <span className="text-xs font-bold text-[#6b543f]">Product Detail</span>
              </div>

              <h2 className="text-2xl font-black text-[#1f1711]">Product Detail</h2>

              {/* Large Product Image with LIVE / HIDDEN badge */}
              <div className="relative bg-white rounded-2xl border border-[#eadcc5] overflow-hidden shadow-xs">
                {!failedImages[selectedLiveProduct.id] && selectedLiveProduct.image ? (
                  <img
                    src={selectedLiveProduct.image}
                    alt={selectedLiveProduct.name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [selectedLiveProduct.id]: true,
                      }))
                    }
                    className="w-full aspect-[4/3] sm:aspect-[16/10] object-cover bg-[#f5ead9]"
                  />
                ) : (
                  <div className="w-full aspect-[4/3] bg-[#f5ead9] flex items-center justify-center">
                    <ShoppingBag className="w-12 h-12 text-[#7A4A2B]" />
                  </div>
                )}

                <span
                  className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-extrabold text-white shadow-xs ${
                    selectedLiveProduct.isVisible ? 'bg-[#22A55B]' : 'bg-slate-500'
                  }`}
                >
                  ● {selectedLiveProduct.isVisible ? 'LIVE' : 'HIDDEN'}
                </span>
              </div>

              {/* Title, Price, Views & Orders */}
              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-black text-[#1f1711]">
                  {selectedLiveProduct.name}
                </h3>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xl font-black text-[#7A4A2B] tabular-nums">
                    {selectedLiveProduct.price.toLocaleString()} Taka
                  </span>
                  <div className="flex items-center gap-3 text-xs sm:text-sm font-bold text-[#5c4838]">
                    <span>👁️ Views {getProductViewsCount(selectedLiveProduct)}</span>
                    <span>🛍️ Orders {getProductOrdersCount(selectedLiveProduct)}</span>
                  </div>
                </div>

                {/* Live Stock Inline Pill */}
                <div className="flex items-center justify-between bg-white border border-[#eadcc5] rounded-xl px-3.5 py-2">
                  <span className="text-xs font-bold text-[#5c4838]">
                    Stock:{' '}
                    <strong
                      className={
                        isProductOutOfStock(selectedLiveProduct)
                          ? 'text-rose-600'
                          : 'text-[#22A55B]'
                      }
                    >
                      {(() => {
                        const cur = parseNumericStock(selectedLiveProduct.stock);
                        const total =
                          selectedLiveProduct.totalStock || (cur !== null ? cur : 40);
                        return cur !== null
                          ? `${cur} / ${total}`
                          : selectedLiveProduct.stock || 'In Stock';
                      })()}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(selectedLiveProduct.id, -1)}
                      className="px-2.5 py-1 rounded-lg bg-[#FFF3E6] hover:bg-[#f5e3cf] border border-[#dfceb0] text-xs font-extrabold text-[#7A4A2B] cursor-pointer"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjustStock(selectedLiveProduct.id, 1)}
                      className="px-2.5 py-1 rounded-lg bg-[#FFF3E6] hover:bg-[#f5e3cf] border border-[#dfceb0] text-xs font-extrabold text-[#7A4A2B] cursor-pointer"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <h4 className="text-base font-extrabold text-[#1f1711]">Description</h4>
                <p className="text-xs sm:text-sm text-[#4a3a2d] leading-relaxed">
                  {selectedLiveProduct.description ||
                    `${selectedLiveProduct.name} - Premium quality product available in GLOBAL FASHION Outer Store.`}
                </p>
              </div>

              {/* Size Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-extrabold text-[#1f1711]">Available Sizes</h4>
                  <span className="text-xs font-bold text-[#7A4A2B]">
                    {deliveryAreas.area1Name} ৳{deliveryAreas.area1Charge} / {deliveryAreas.area2Name} ৳
                    {deliveryAreas.area2Charge}
                  </span>
                </div>
                {selectedLiveProduct.sizeType === 'none' ||
                selectedLiveProduct.noSize === true ||
                (Array.isArray(selectedLiveProduct.sizes) &&
                  selectedLiveProduct.sizes.length === 0) ? (
                  <div className="py-2.5 px-3 rounded-xl bg-[#e6f5ea] border border-[#b7e4c7] text-xs sm:text-sm font-extrabold text-[#1a7a3a] text-center">
                    No Size / Free Size
                  </div>
                ) : selectedLiveProduct.sizeType === 'combo' ? (
                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <span className="block text-xs font-extrabold text-[#5c4838]">
                        Shirt Size
                      </span>
                      <div className="grid grid-cols-5 gap-2">
                        {SHIRT_SIZE_OPTIONS.map((sz) => {
                          const prodShirtSizes = Array.isArray(selectedLiveProduct.shirtSizes)
                            ? selectedLiveProduct.shirtSizes
                            : Array.isArray(selectedLiveProduct.sizes)
                            ? selectedLiveProduct.sizes
                            : [...SHIRT_SIZE_OPTIONS];
                          const isAvailable = prodShirtSizes.includes(sz);
                          return (
                            <div
                              key={`admin-combo-shirt-${sz}`}
                              className={`py-2 rounded-xl border text-center text-sm font-extrabold ${
                                isAvailable
                                  ? 'bg-white text-[#1f1711] border-[#ddd]'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-50'
                              }`}
                            >
                              {sz}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="block text-xs font-extrabold text-[#5c4838]">
                        Pant Size
                      </span>
                      <div className="grid grid-cols-4 gap-2">
                        {PANT_SIZE_OPTIONS.map((sz) => {
                          const prodPantSizes = Array.isArray(selectedLiveProduct.pantSizes)
                            ? selectedLiveProduct.pantSizes
                            : Array.isArray(selectedLiveProduct.sizes)
                            ? selectedLiveProduct.sizes
                            : [...PANT_SIZE_OPTIONS];
                          const isAvailable = prodPantSizes.includes(sz);
                          return (
                            <div
                              key={`admin-combo-pant-${sz}`}
                              className={`py-2 rounded-xl border text-center text-sm font-extrabold ${
                                isAvailable
                                  ? 'bg-white text-[#1f1711] border-[#ddd]'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-50'
                              }`}
                            >
                              {sz}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (() => {
                  const isPantType =
                    selectedLiveProduct.sizeType === 'pant' ||
                    (Array.isArray(selectedLiveProduct.sizes) &&
                      selectedLiveProduct.sizes.some((s) =>
                        (PANT_SIZE_OPTIONS as readonly string[]).includes(s)
                      ));
                  const sizeChoices = isPantType ? PANT_SIZE_OPTIONS : SHIRT_SIZE_OPTIONS;
                  const prodSizes = Array.isArray(selectedLiveProduct.sizes)
                    ? selectedLiveProduct.sizes
                    : [...sizeChoices];
                  return (
                    <div
                      className={`grid gap-2 ${
                        isPantType ? 'grid-cols-4' : 'grid-cols-5'
                      }`}
                    >
                      {sizeChoices.map((sz) => {
                        const isAvailable = prodSizes.includes(sz);
                        const active = isAvailable && detailSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => {
                              if (!isAvailable) return;
                              playSound('click');
                              setDetailSize(sz);
                            }}
                            className={`py-2.5 rounded-xl border text-sm font-extrabold transition ${
                              !isAvailable
                                ? 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-50 cursor-not-allowed'
                                : active
                                ? 'bg-[#7A4A2B] text-white border-[#7A4A2B] cursor-pointer'
                                : 'bg-white text-[#1f1711] border-[#ddd] hover:border-[#7A4A2B] cursor-pointer'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Color Swatches */}
              <div className="space-y-2">
                <h4 className="text-base font-extrabold text-[#1f1711]">Color</h4>
                <div className="flex items-center gap-3">
                  {['#111111', '#1e3a5f', '#a67c52', '#ebe2cf'].map((hex) => {
                    const selected = detailColor === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setDetailColor(hex);
                        }}
                        aria-label={`Select color ${hex}`}
                        style={{ backgroundColor: hex }}
                        className={`w-11 h-11 rounded-full flex items-center justify-center border-2 cursor-pointer transition ${
                          selected
                            ? 'border-[#7A4A2B] ring-2 ring-[#7A4A2B]/30'
                            : 'border-[#d6cab6]'
                        }`}
                      >
                        {selected && (
                          <span
                            className={`text-sm font-black ${
                              hex === '#ebe2cf' ? 'text-[#1f1711]' : 'text-white'
                            }`}
                          >
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => openEditForm(selectedLiveProduct)}
                  className="w-full py-3.5 rounded-xl bg-[#7A4A2B] hover:bg-[#643b21] text-white text-base font-extrabold cursor-pointer shadow-xs transition active:scale-[0.99]"
                >
                  Edit Product
                </button>

                <div className={`grid gap-2.5 ${canControlDelete ? 'grid-cols-2' : 'grid-cols-1'}`}>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleVisibility(selectedLiveProduct.id);
                      showToast(
                        selectedLiveProduct.isVisible
                          ? 'Hidden from Outside Store'
                          : 'Now LIVE in Outside Store'
                      );
                    }}
                    className="py-3 rounded-xl bg-white hover:bg-[#FFF3E6] border border-[#7A4A2B] text-[#7A4A2B] text-sm font-extrabold cursor-pointer transition"
                  >
                    {selectedLiveProduct.isVisible ? 'Hide from Store' : 'Show in Store'}
                  </button>
                  {canControlDelete && (
                    <button
                      type="button"
                      onClick={() => handleRequestDeleteProduct(selectedLiveProduct)}
                      className="py-3 rounded-xl bg-white hover:bg-rose-50 border border-[#C00] text-[#C00] text-sm font-extrabold cursor-pointer transition"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </section>
          ) : (
            /* 3. PRODUCT LIST - LIVE STORE */
            <section className="space-y-3">
              <div>
                <h2 className="text-[22px] sm:text-2xl font-black text-[#1f1711]">
                  3. Product List - Live Store
                </h2>
                <p className="text-xs sm:text-sm text-[#6b543f] mt-0.5">
                  Products currently live in outside store
                </p>
              </div>

              {/* Search + Live Only Toggle */}
              <div className="bg-white border border-[#e5d8c5] rounded-2xl p-1.5 flex items-center gap-2 shadow-xs">
                <Search className="w-4 h-4 text-[#7A4A2B] ml-2.5 shrink-0" />
                <input
                  type="text"
                  value={productListSearch}
                  onChange={(e) => setProductListSearch(e.target.value)}
                  placeholder="Search products..."
                  className="flex-1 min-w-0 py-2 bg-transparent text-sm text-[#1f1711] placeholder:text-[#8c7865] focus:outline-none"
                />
                {productListSearch && (
                  <button
                    type="button"
                    onClick={() => setProductListSearch('')}
                    aria-label="Clear search"
                    className="w-7 h-7 rounded-full hover:bg-[#FFF3E6] text-[#7A4A2B] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setLiveOnlyFilter((prev) => !prev);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer transition ${
                    liveOnlyFilter
                      ? 'bg-[#7A4A2B] text-white'
                      : 'bg-[#FFF3E6] text-[#7A4A2B] border border-[#dfceb0]'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>{liveOnlyFilter ? 'Live Only' : 'All'}</span>
                </button>
              </div>

              {/* Product Cards List */}
              {filteredLiveProducts.length === 0 ? (
                <div className="bg-white border border-[#e5d8c5] rounded-[16px] p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-[#6b543f]">
                    {products.length === 0
                      ? 'No Products Yet - New Original Products Coming Soon'
                      : 'No matching products found'}
                  </p>
                  <button
                    type="button"
                    onClick={openAddForm}
                    className="px-4 py-2 rounded-xl bg-[#7A4A2B] text-white text-xs font-extrabold cursor-pointer"
                  >
                    + Add Product
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLiveProducts.map((p) => {
                    const imgFailed = !!failedImages[p.id];
                    const viewsCount = getProductViewsCount(p);
                    const ordersCount = getProductOrdersCount(p);
                    const curStock = parseNumericStock(p.stock);
                    const out = isProductOutOfStock(p);

                    return (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          playSound('click');
                          setSelectedProductDetailId(p.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedProductDetailId(p.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                        className={`bg-white hover:bg-[#fffdf9] border border-[#eadcc5] hover:border-[#7A4A2B] rounded-[14px] p-3 flex items-center gap-3.5 shadow-xs cursor-pointer transition active:scale-[0.99] ${
                          !p.isVisible ? 'opacity-70' : ''
                        }`}
                      >
                        <div className="w-[90px] h-[90px] rounded-[10px] bg-[#f5ead9] border border-[#eadcc5] overflow-hidden shrink-0 flex items-center justify-center">
                          {!imgFailed && p.image ? (
                            <img
                              src={p.image}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [p.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ShoppingBag className="w-7 h-7 text-[#7A4A2B]" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <h3 className="text-[15px] sm:text-base font-extrabold text-[#1f1711] truncate">
                            {p.name}
                          </h3>

                          <div>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white ${
                                p.isVisible ? 'bg-[#22A55B]' : 'bg-slate-400'
                              }`}
                            >
                              ● {p.isVisible ? 'LIVE' : 'HIDDEN'}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs font-semibold text-[#5c4838]">
                            <span>👁️ Views: {viewsCount}</span>
                            <span>🛍️ Orders: {ordersCount}</span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-[18px] font-black text-[#7A4A2B] tabular-nums">
                              ৳ {p.price.toLocaleString()}
                            </span>
                            {curStock !== null && (
                              <span
                                className={`text-[11px] font-bold ${
                                  out ? 'text-rose-600' : 'text-[#6b543f]'
                                }`}
                              >
                                {out ? 'Out of Stock' : `Stock: ${curStock}`}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )
        )}

        {/* ================= 4. VISITOR - PRODUCT VIEWS ================= */}
        {activePage === 'visitor' && (
          <section className="space-y-3">
            <div className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold">Visitor - Product Views</h2>
                <p className="text-xs text-[#6b543f]">
                  Total Visitors: {viewStats.totalVisitors} · Classic T-Shirt viewed 128 times · Views:{' '}
                  {products.length * 42}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[11px] font-bold text-[#6b543f] block">Total Visitors</span>
                <strong className="text-xl font-black text-[#0a8a4a] tabular-nums">
                  {viewStats.totalVisitors}
                </strong>
              </div>
            </div>

            {viewEntries.length === 0 ? (
              <div className="bg-white border border-[#e5d8c5] rounded-[18px] p-8 text-center space-y-2">
                <Eye className="w-8 h-8 text-[#a67c4d] mx-auto" />
                <p className="text-sm font-bold">Outer Store এ প্রোডাক্টে ক্লিক করলেই লাইভ ভিউ দেখাবে</p>
                <p className="text-xs text-[#6b543f]">
                  Currently tracking {viewStats.totalVisitors} store visits.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {viewEntries.map(([prodId, stat]) => (
                  <div
                    key={prodId}
                    className="bg-white border border-[#e5d8c5] rounded-[14px] p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold">{stat.name}</p>
                      <p className="text-[11px] text-[#6b543f]">
                        Last viewed: {new Date(stat.lastViewedAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#f5efe6] text-xs font-extrabold text-[#2b2118] tabular-nums">
                      👁️ {stat.count} Views
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= 5. LOYAL CUSTOMER 1x 2x 3x 4x 5x ================= */}
        {activePage === 'loyal' && (() => {
          const getTierBadge = (net: number) => {
            if (net >= 5) return { text: '👑 ROYAL', cls: 'bg-[#4A2B6B] text-white' };
            if (net === 4) return { text: '⭐ GOLD', cls: 'bg-[#D9A441] text-white' };
            if (net === 3) return { text: '⭐ SILVER', cls: 'bg-[#999] text-white' };
            return { text: 'BRONZE', cls: 'bg-[#B07A4A] text-white' };
          };

          const getGiftBannerText = (net: number, isSent: boolean) => {
            if (isSent) {
              return '🎁 এই কাস্টমারকে ৫ম অর্ডারের গিফট পাঠানো হয়েছে! ✓';
            }
            if (net >= 5) {
              return '🎁 ৫ বার কমপ্লিট! গিফট পেয়ে গেছে / পাবে';
            }
            const left = Math.max(1, 5 - net);
            return `🎁 গিফট পেতে আরো ${left} বার অর্ডার দিতে হবে`;
          };

          if (selectedLoyalCustomer) {
            const c = selectedLoyalCustomer;
            const badge = getTierBadge(c.net);
            const isGiftComplete = c.net >= 5;
            const isAlmostGift = c.net >= 4;
            const isGiftAlreadySent = Boolean(sentGiftPhones[c.phone]);
            const wa = buildLoyalWhatsAppData(c.phone, c.name, c.net);

            return (
              <section className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSelectedLoyalPhone(null);
                  }}
                  className="text-xs sm:text-sm font-extrabold text-[#7A4A2B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to List</span>
                </button>

                <div className="bg-white rounded-[16px] border border-[#eadcc5] p-5 text-center space-y-2 shadow-xs">
                  <img
                    src={c.img}
                    alt={c.name}
                    referrerPolicy="no-referrer"
                    className="w-[90px] h-[90px] rounded-full object-cover mx-auto border-2 border-[#eadcc5]"
                  />
                  <h2 className="text-xl font-black text-[#1f1711]">{c.name}</h2>
                  <p className="text-xs sm:text-sm text-[#5c4838] font-mono">
                    {c.phone} | Joined: {c.joined}
                  </p>
                  <div className="pt-1">
                    <span
                      className={`inline-block text-xs px-3 py-1 rounded-full font-extrabold ${badge.cls}`}
                    >
                      {badge.text}
                    </span>
                  </div>

                  <div className="mt-4 bg-[#FFFBF5] border border-[#eee] rounded-[12px] p-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs sm:text-[13px] font-semibold text-[#3a2a1d]">
                    <span>🛍️ Orders: {c.orders}</span>
                    <span>🔄 Returns: {c.returns}</span>
                    <span className="font-extrabold text-[#0A7A2B]">
                      ✅ আসল: {c.net} বার
                    </span>
                    <span>💰 Spent: ৳ {c.spent.toLocaleString()}</span>
                  </div>

                  <div
                    className={`mt-3 p-3 rounded-[12px] text-center font-extrabold text-xs sm:text-[13px] ${
                      isAlmostGift
                        ? 'bg-[#E6FFE6] text-[#0A7A2B] border border-[#22A55B]'
                        : 'bg-[#FFF3E6] text-[#7A4A2B]'
                    }`}
                  >
                    {getGiftBannerText(c.net, isGiftAlreadySent)}
                  </div>
                </div>

                <div className="bg-white rounded-[14px] border border-[#eadcc5] p-3.5 text-xs sm:text-sm text-[#4a3a2d] leading-relaxed">
                  <strong className="text-[#1f1711] block mb-0.5">
                    Free Gift Rule: 5x = গিফট!
                  </strong>
                  আসল নিছে = Orders - Returns
                  <br />
                  আসল ৫ বার হলেই কোম্পানির তরফ থেকে Premium T-Shirt FREE।
                </div>

                <div className="space-y-2.5">
                  <a
                    href={wa.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={async () => {
                      playSound('click');
                      try {
                        await navigator.clipboard.writeText(wa.message);
                      } catch {}
                      showToast(`WhatsApp Lucky SMS রেডি — ${c.name}`);
                    }}
                    className={`block w-full text-center py-3.5 rounded-[10px] text-white text-sm sm:text-base font-extrabold cursor-pointer transition no-underline ${
                      c.net === 4
                        ? 'bg-[#E6393A] hover:bg-[#cc2f30]'
                        : 'bg-[#25D366] hover:bg-[#1ebe5d]'
                    }`}
                  >
                    💬 WhatsApp এ Lucky SMS পাঠাও
                  </a>

                  {isGiftComplete && (
                    <button
                      type="button"
                      onClick={() => handleSendLoyalGift(c.phone, c.name)}
                      className={`w-full py-3.5 rounded-[10px] text-white text-sm sm:text-base font-extrabold cursor-pointer transition ${
                        isGiftAlreadySent
                          ? 'bg-[#15803D]'
                          : 'bg-[#22A55B] hover:bg-[#1c8a4b]'
                      }`}
                    >
                      {isGiftAlreadySent
                        ? '✓ Gift পাঠানো হয়েছে'
                        : '🎁 Gift পাঠিয়ে দাও'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      playSound('click');
                      try {
                        await navigator.clipboard.writeText(c.phone);
                      } catch {}
                      showToast(`Customer phone copied: ${c.phone}`);
                    }}
                    className="w-full py-3.5 rounded-[10px] bg-[#7A4A2B] hover:bg-[#643b21] text-white text-sm sm:text-base font-extrabold cursor-pointer transition"
                  >
                    📞 Call Customer
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setSelectedLoyalPhone(null);
                    }}
                    className="w-full py-3 rounded-[10px] bg-white hover:bg-[#FFF3E6] border border-[#7A4A2B] text-[#7A4A2B] text-sm font-extrabold cursor-pointer transition"
                  >
                    Back
                  </button>
                </div>
              </section>
            );
          }

          const tierTitleLabel =
            loyalTierTab === 'all'
              ? 'All Loyal Customers'
              : loyalTierTab === 5
              ? '5x+ Tier Customers'
              : `${loyalTierTab}x Tier Customers`;

          return (
            <section className="space-y-3 pb-16">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActivePage('dashboard');
                    setIsMenuOpen(true);
                  }}
                  className="text-xs sm:text-sm font-extrabold text-[#7A4A2B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Menu</span>
                </button>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#7A4A2B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={loyalSearch}
                  onChange={(e) => setLoyalSearch(e.target.value)}
                  placeholder="Search by name or phone..."
                  className="w-full pl-10 pr-8 py-3 rounded-[12px] border border-[#eee] bg-white text-sm shadow-xs focus:outline-none focus:border-[#7A4A2B]"
                />
                {loyalSearch && (
                  <button
                    type="button"
                    onClick={() => setLoyalSearch('')}
                    aria-label="Clear customer search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-[#FFF3E6] text-[#7A4A2B] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Tier Tabs: All | 1x | 2x | 3x | 4x 🔥 | 5x+ */}
              <div className="flex gap-2 overflow-x-auto pb-0.5">
                {(
                  [
                    { val: 'all', label: 'All' },
                    { val: 1, label: '1x' },
                    { val: 2, label: '2x' },
                    { val: 3, label: '3x' },
                    { val: 4, label: '4x 🔥' },
                    { val: 5, label: '5x+' },
                  ] as const
                ).map((t) => {
                  const active = loyalTierTab === t.val;
                  return (
                    <button
                      key={String(t.val)}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setLoyalTierTab(t.val);
                      }}
                      className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer transition border ${
                        active
                          ? 'bg-[#7A4A2B] text-white border-[#7A4A2B]'
                          : 'bg-white text-[#7A4A2B] border-[#E8D5C0] hover:bg-[#FFF3E6]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Tier Title + Customer Count */}
              <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#1f1711] px-0.5">
                <span>{tierTitleLabel}</span>
                <span className="font-semibold text-[#7A4A2B]">
                  {filteredLoyalCustomers.length} customers
                </span>
              </div>

              {/* Customer Cards */}
              {filteredLoyalCustomers.length === 0 ? (
                <div className="bg-white border border-[#e5d8c5] rounded-[14px] p-8 text-center text-sm font-bold text-[#6b543f]">
                  কোনো কাস্টমার নেই
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLoyalCustomers.map((c) => {
                    const badge = getTierBadge(c.net);
                    const isAlmostGift = c.net >= 4;
                    const isGiftSent = Boolean(sentGiftPhones[c.phone]);
                    const wa = buildLoyalWhatsAppData(c.phone, c.name, c.net);
                    const left = Math.max(0, 5 - c.net);
                    const waLabel =
                      c.net === 4
                        ? '🔥 💬 WhatsApp করো - আর ১ বার দিলেই গিফট!'
                        : c.net >= 5
                        ? '💬 WhatsApp করো - ৫ বার কমপ্লিট Gift মেসেজ!'
                        : `💬 WhatsApp করো - আর ${left} বার দিলেই গিফট!`;

                    return (
                      <div
                        key={c.phone}
                        className="bg-white border border-[#eadcc5] rounded-[14px] p-3.5 shadow-xs space-y-2.5"
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            playSound('click');
                            setSelectedLoyalPhone(c.phone);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedLoyalPhone(c.phone);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          }}
                          className="cursor-pointer space-y-2.5"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={c.img}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              className="w-[55px] h-[55px] rounded-full object-cover border border-[#eadcc5] shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <b className="block text-sm sm:text-base font-extrabold text-[#1f1711] truncate">
                                {c.name}
                              </b>
                              <span className="text-xs text-[#5c4838] font-mono">
                                📞 {c.phone}
                              </span>
                            </div>
                            <span
                              className={`text-[11px] px-2.5 py-1 rounded-full font-extrabold whitespace-nowrap shrink-0 ${badge.cls}`}
                            >
                              {badge.text}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-x-3 gap-y-1 bg-[#FFFBF5] px-2.5 py-2 rounded-[10px] text-xs text-[#3a2a1d] border-t border-[#eee]">
                            <span>🛍️ Orders: {c.orders}</span>
                            <span>🔄 Returns: {c.returns}</span>
                            <span>💰 Spent: {c.spent.toLocaleString()} Taka</span>
                            <span className="font-extrabold text-[#0A7A2B]">
                              ✅ আসল নিছে: {c.net} বার
                            </span>
                          </div>

                          <div
                            className={`py-2 px-2.5 rounded-[10px] text-center font-extrabold text-xs ${
                              isAlmostGift
                                ? 'bg-[#E6FFE6] text-[#0A7A2B] border border-[#22A55B]'
                                : 'bg-[#FFF3E6] text-[#7A4A2B]'
                            }`}
                          >
                            {getGiftBannerText(c.net, isGiftSent)}
                          </div>
                        </div>

                        <a
                          href={wa.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={async (e) => {
                            e.stopPropagation();
                            playSound('click');
                            try {
                              await navigator.clipboard.writeText(wa.message);
                            } catch {}
                            showToast(`WhatsApp Lucky SMS প্রস্তুত — ${c.name}`);
                          }}
                          className={`block w-full text-center py-3 px-3 rounded-[10px] text-white text-xs sm:text-[13px] font-extrabold cursor-pointer transition no-underline ${
                            c.net === 4
                              ? 'bg-[#E6393A] hover:bg-[#cc2f30]'
                              : 'bg-[#25D366] hover:bg-[#1ebe5d]'
                          }`}
                        >
                          {waLabel}
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })()}

        {/* ================= 6. PAYMENT SETTINGS - bKash Nagad ================= */}
        {activePage === 'payment' && (
          <section className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#0a8a4a]" />
              <div>
                <h2 className="text-base font-extrabold">Payment Settings</h2>
                <p className="text-xs text-[#6b543f]">
                  এখানে চেঞ্জ করলেই বাইরের স্টোরে চেঞ্জ হবে।
                </p>
              </div>
            </div>

            <form onSubmit={handleSavePayment} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#4a3728] mb-1">
                  bKash Personal Number
                </label>
                <input
                  type="text"
                  value={paymentConfig.bkash}
                  onChange={(e) =>
                    setPaymentConfig((prev) => ({ ...prev, bkash: e.target.value }))
                  }
                  placeholder="bKash"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4a3728] mb-1">
                  Nagad Personal Number
                </label>
                <input
                  type="text"
                  value={paymentConfig.nagad}
                  onChange={(e) =>
                    setPaymentConfig((prev) => ({ ...prev, nagad: e.target.value }))
                  }
                  placeholder="Nagad"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm font-mono font-bold"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#0a8a4a] hover:bg-[#08733d] text-white text-sm font-extrabold cursor-pointer transition"
              >
                Save Payment
              </button>
            </form>
          </section>
        )}

        {/* ================= 7. NOTIFICATION SETTINGS ================= */}
        {activePage === 'notif' && (
          <section className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-[#a67c4d]" />
              <div>
                <h2 className="text-base font-extrabold">Notification Settings</h2>
                <p className="text-xs text-[#6b543f]">Chrome এ Allow করো। ON রাখো।</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#f5efe6] text-xs font-bold flex items-center justify-between gap-2">
              <span>Browser Permission: {browserPerm.toUpperCase()}</span>
              <button
                type="button"
                onClick={handleRequestBrowserNotif}
                className="px-3 py-1.5 rounded-lg bg-[#2b2118] text-white text-[11px] font-bold cursor-pointer"
              >
                Allow Chrome Notification
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4a3728] mb-1">
                Order Notification Status
              </label>
              <select
                value={notifEnabled ? 'ON' : 'OFF'}
                onChange={(e) => setNotifEnabled(e.target.value === 'ON')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm font-bold"
              >
                <option value="ON">ON</option>
                <option value="OFF">OFF</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleSaveNotif}
              className="w-full py-3.5 rounded-full bg-[#1a120b] hover:bg-[#2d2116] text-white text-sm font-extrabold cursor-pointer transition"
            >
              Save
            </button>
          </section>
        )}

        {/* ================= 8. FREE GIFT RULE ================= */}
        {activePage === 'gift' && (
          <section className="space-y-3">
            <div className="bg-[#c9f0c9] border-2 border-[#2aa84a] rounded-[18px] p-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#0a6a2a]" />
                <strong className="text-base font-extrabold text-[#1a120b]">
                  Free Gift Rule
                </strong>
              </div>
              <p className="text-sm font-extrabold text-[#0a6a2a]">
                {giftRule.requiredDeliveries}x Delivery Done = 5th Order FREE T-Shirt
              </p>
              <p className="text-xs sm:text-sm font-bold text-[#143d1f]">
                ✅ Return No Punishment
              </p>
              <p className="text-xs sm:text-sm font-bold text-[#143d1f]">
                ✅ Reputation Safe
              </p>
            </div>

            <form
              onSubmit={handleSaveGiftRule}
              className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-[#4a3728] mb-1">
                  Required Deliveries Count
                </label>
                <input
                  type="number"
                  min="1"
                  value={giftRule.requiredDeliveries}
                  onChange={(e) =>
                    setGiftRule((prev) => ({
                      ...prev,
                      requiredDeliveries: Math.max(1, Number(e.target.value) || 4),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4a3728] mb-1">
                  Reward Message
                </label>
                <input
                  type="text"
                  value={giftRule.rewardText}
                  onChange={(e) =>
                    setGiftRule((prev) => ({ ...prev, rewardText: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm font-bold"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={giftRule.enabled}
                  onChange={(e) =>
                    setGiftRule((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#0a8a4a]"
                />
                <span>Enable Free Gift Rule</span>
              </label>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#0a8a4a] hover:bg-[#08733d] text-white text-sm font-extrabold cursor-pointer transition"
              >
                Save Free Gift Rule
              </button>
            </form>
          </section>
        )}

        {/* ================= 9. OFFER SETTINGS - 3 BANNER LOOP ================= */}
        {activePage === 'offer' && (() => {
          const safePreviewIdx =
            banners.length > 0 ? bannerPreviewIdx % banners.length : 0;
          const previewBanner = banners[safePreviewIdx] || {
            id: 'default',
            title: 'Lucky Winner!',
            subtitle: 'Premium T-Shirt FREE Offer',
            color: '#E6393A',
            emoji: '👕',
            active: true,
          };

          return (
            <section className="space-y-3.5 pb-6">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setActivePage('dashboard');
                    setIsMenuOpen(true);
                  }}
                  className="text-xs sm:text-sm font-extrabold text-[#7A4A2B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Menu</span>
                </button>
              </div>

              <div className="text-center space-y-0.5">
                <h2 className="text-[22px] font-black text-[#1f1711]">Offer Settings</h2>
                <p className="text-xs sm:text-sm text-[#888]">Banner Change</p>
              </div>

              {/* Hidden File Input for Banner Photo */}
              <input
                ref={bannerFileRef}
                type="file"
                accept="image/*"
                onChange={handleBannerPhotoChange}
                className="hidden"
              />

              {/* Interactive Banner Preview (click cycles through loop) */}
              <div className="space-y-1.5">
                <b className="text-sm font-extrabold text-[#1f1711] block">Banner Preview</b>
                <div className="bg-[#FFF8E8] border border-[#f0e1c2] p-3 rounded-[14px]">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      playSound('click');
                      setBannerPreviewIdx((prev) =>
                        banners.length > 0 ? (prev + 1) % banners.length : 0
                      );
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setBannerPreviewIdx((prev) =>
                          banners.length > 0 ? (prev + 1) % banners.length : 0
                        );
                      }
                    }}
                    style={{
                      backgroundColor: previewBanner.color || '#E6393A',
                      backgroundImage: previewBanner.image
                        ? `linear-gradient(rgba(0,0,0,0.45), rgba(0,0,0,0.45)), url(${previewBanner.image})`
                        : undefined,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                    className="rounded-[12px] p-4.5 text-white relative overflow-hidden min-h-[110px] cursor-pointer flex flex-col justify-center shadow-xs transition active:scale-[0.99]"
                  >
                    <h3 className="text-lg sm:text-xl font-black leading-snug pr-16">
                      {previewBanner.emoji ? `${previewBanner.emoji} ` : '⭐ '}
                      {previewBanner.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-white/95 mt-1 pr-16">
                      {previewBanner.subtitle}
                    </p>
                    <span
                      className={`absolute right-2.5 bottom-2.5 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full text-white ${
                        previewBanner.active !== false ? 'bg-[#22A55B]' : 'bg-slate-500'
                      }`}
                    >
                      {previewBanner.active !== false ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </div>

                  {/* Loop Dots */}
                  <div className="flex items-center justify-center gap-1.5 mt-2.5">
                    {banners.map((b, i) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-label={`Preview banner ${i + 1}`}
                        onClick={() => {
                          playSound('click');
                          setBannerPreviewIdx(i);
                        }}
                        className={`text-sm leading-none cursor-pointer transition ${
                          i === safePreviewIdx ? 'text-[#7A4A2B] scale-110' : 'text-[#ccc]'
                        }`}
                      >
                        ●
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-[11px] text-[#888] mt-1">
                    Preview তে ক্লিক করলে পরের ব্যানার দেখবে - Loop এর মতো
                  </p>
                </div>
              </div>

              {/* Banners List Header */}
              <div className="flex items-center justify-between pt-1">
                <h3 className="text-base font-black text-[#1f1711]">
                  Banners ({banners.length})
                </h3>
                <span className="text-xs font-semibold text-[#888]">Loop চলবে</span>
              </div>

              {/* Banner Cards */}
              <div className="space-y-3">
                {banners.map((b, idx) => {
                  const isEditing = editingBannerId === b.id;
                  const isActive = b.active !== false;

                  return (
                    <div
                      key={b.id}
                      className="bg-white border border-[#eadcc5] rounded-[14px] p-3.5 shadow-xs"
                    >
                      <div className="flex gap-3 items-start">
                        {/* Left Thumbnail */}
                        <div
                          style={{ backgroundColor: b.color || '#E6393A' }}
                          className="w-[65px] h-[55px] rounded-[10px] overflow-hidden flex items-center justify-center text-[26px] shrink-0 text-white"
                        >
                          {b.image ? (
                            <img
                              src={b.image}
                              alt={b.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{b.emoji || '🎁'}</span>
                          )}
                        </div>

                        {/* Right Info & Actions */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <b className="block text-sm sm:text-base font-extrabold text-[#1f1711] truncate">
                                {b.title}
                              </b>
                              <p className="text-xs text-[#666] truncate mt-0.5">
                                {b.subtitle}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setBanners((prev) =>
                                  prev.map((item) =>
                                    item.id === b.id
                                      ? { ...item, active: item.active === false }
                                      : item
                                  )
                                );
                              }}
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 cursor-pointer ${
                                isActive
                                  ? 'bg-[#E6FFE6] text-[#1A7A3A]'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {isActive ? 'ACTIVE' : 'PAUSED'}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setEditingBannerId(isEditing ? null : b.id);
                                setBannerPreviewIdx(idx);
                              }}
                              className="px-3 py-1.5 rounded-[8px] border border-[#333] bg-white hover:bg-[#FFF3E6] text-xs font-bold text-[#1f1711] cursor-pointer"
                            >
                              {isEditing ? 'Close' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setPhotoBannerId(b.id);
                                bannerFileRef.current?.click();
                              }}
                              className="px-3 py-1.5 rounded-[8px] border border-[#333] bg-white hover:bg-[#FFF3E6] text-xs font-bold text-[#1f1711] cursor-pointer"
                            >
                              Photo
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBanner(b.id)}
                              className="px-3 py-1.5 rounded-[8px] border border-[#C00] bg-white hover:bg-rose-50 text-xs font-bold text-[#C00] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Inline Edit Drawer */}
                      {isEditing && (
                        <div className="bg-[#FFF3E6] p-3 rounded-[10px] mt-3 space-y-2 border border-[#ebd7bc]">
                          <input
                            type="text"
                            value={b.title}
                            onChange={(e) =>
                              setBanners((prev) =>
                                prev.map((item) =>
                                  item.id === b.id ? { ...item, title: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Banner Title"
                            className="w-full px-3 py-2 rounded-[8px] border border-[#ddd] bg-white text-xs sm:text-sm font-bold"
                          />
                          <input
                            type="text"
                            value={b.subtitle}
                            onChange={(e) =>
                              setBanners((prev) =>
                                prev.map((item) =>
                                  item.id === b.id
                                    ? { ...item, subtitle: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="Banner Subtitle"
                            className="w-full px-3 py-2 rounded-[8px] border border-[#ddd] bg-white text-xs"
                          />

                          <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                            <div className="flex items-center gap-1.5">
                              {['#E6393A', '#2A9DCC', '#7A4ACB', '#15803D', '#7A4A2B'].map(
                                (hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    aria-label={`Color ${hex}`}
                                    onClick={() =>
                                      setBanners((prev) =>
                                        prev.map((item) =>
                                          item.id === b.id ? { ...item, color: hex } : item
                                        )
                                      )
                                    }
                                    style={{ backgroundColor: hex }}
                                    className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                                      b.color === hex ? 'border-[#1f1711]' : 'border-white'
                                    }`}
                                  />
                                )
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {['👕', '👔', '🎁', '⭐', '🔥'].map((emo) => (
                                <button
                                  key={emo}
                                  type="button"
                                  onClick={() =>
                                    setBanners((prev) =>
                                      prev.map((item) =>
                                        item.id === b.id ? { ...item, emoji: emo } : item
                                      )
                                    )
                                  }
                                  className={`w-7 h-7 rounded-md text-sm cursor-pointer ${
                                    b.emoji === emo
                                      ? 'bg-[#7A4A2B] text-white'
                                      : 'bg-white border border-[#ddd]'
                                  }`}
                                >
                                  {emo}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            {b.image ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setBanners((prev) =>
                                    prev.map((item) =>
                                      item.id === b.id ? { ...item, image: undefined } : item
                                    )
                                  )
                                }
                                className="text-xs font-bold text-[#C00] hover:underline cursor-pointer"
                              >
                                Remove Photo
                              </button>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingBannerId(null)}
                              className="px-4 py-1.5 rounded-[8px] bg-[#7A4A2B] text-white text-xs font-extrabold cursor-pointer"
                            >
                              Done
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add New Banner & Save */}
              <button
                type="button"
                onClick={handleAddBanner}
                className="w-full py-3.5 rounded-[10px] border border-[#7A4A2B] bg-white hover:bg-[#FFF3E6] text-[#7A4A2B] font-extrabold text-sm sm:text-base cursor-pointer transition"
              >
                + Add New Banner
              </button>

              <button
                type="button"
                onClick={() => handleSaveBanners()}
                className="w-full py-3.5 rounded-[10px] bg-[#2B1A12] hover:bg-[#3f271c] text-white font-extrabold text-sm sm:text-base cursor-pointer transition"
              >
                Save
              </button>
            </section>
          );
        })()}

        {/* ================= 10. POPULAR CATEGORIES - PHOTO SETTINGS ================= */}
        {activePage === 'category' && (
          <section className="space-y-3">
            <div className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#0a8a4a]" />
                <div>
                  <h2 className="text-base font-extrabold">
                    Popular Categories - Photo Settings
                  </h2>
                  <p className="text-xs text-[#6b543f]">Auto Scroll Right to Left - ON</p>
                </div>
              </div>

              <form onSubmit={handleAddCategory} className="space-y-2.5">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm font-semibold"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatImg}
                    onChange={(e) => setNewCatImg(e.target.value)}
                    placeholder="Photo URL"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] text-sm"
                  />
                  <input
                    ref={catFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCategoryImageFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => catFileRef.current?.click()}
                    className="px-3 py-2.5 rounded-xl bg-[#f5efe6] hover:bg-[#eadcc5] border border-[#dfceb0] text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    Upload
                  </button>
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full bg-[#0a8a4a] hover:bg-[#08733d] text-white text-sm font-extrabold cursor-pointer transition"
                >
                  Add Category Photo
                </button>
              </form>
            </div>

            <div className="space-y-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-white border border-[#e5d8c5] rounded-[14px] p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-[#e5d8c5] shrink-0"
                    />
                    <span className="text-sm font-bold truncate">{cat.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cat.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ================= 11. HELP LINE MESSAGES ================= */}
        {activePage === 'helpline' && (
          <section className="space-y-3">
            {selectedHelpLineMsg ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSelectedHelpLineId(null);
                    setHelpLineReplyText('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#e5d8c5] text-xs font-extrabold text-[#2b2118] flex items-center gap-1.5 cursor-pointer hover:bg-[#f9f6f0]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Help Line Messages</span>
                </button>

                <div className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 sm:p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-[#f0e7d8] pb-3">
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-base font-extrabold text-[#1a120b] truncate">
                        {selectedHelpLineMsg.customerName}
                      </h2>
                      <p className="text-xs font-bold text-[#0a8a4a] flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{selectedHelpLineMsg.customerPhone}</span>
                      </p>
                      <p className="text-[11px] font-semibold text-[#7a644e]">
                        {formatOrderTimelineTime(selectedHelpLineMsg.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                        selectedHelpLineMsg.adminReply
                          ? 'bg-[#e6f7ec] text-[#0a8a4a]'
                          : 'bg-[#fef3c7] text-[#92400e]'
                      }`}
                    >
                      {selectedHelpLineMsg.adminReply ? 'Replied' : 'Pending Reply'}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#6b543f]">
                      Customer Message
                    </span>
                    <div className="rounded-xl bg-[#f9f6f0] border border-[#e5d8c5] p-3.5 text-sm font-medium text-[#1f1711] whitespace-pre-wrap">
                      {selectedHelpLineMsg.message}
                    </div>
                  </div>

                  {selectedHelpLineMsg.adminReply && (
                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0a8a4a]">
                        Your Reply
                        {selectedHelpLineMsg.repliedAt
                          ? ` • ${formatOrderTimelineTime(selectedHelpLineMsg.repliedAt)}`
                          : ''}
                      </span>
                      <div className="rounded-xl bg-[#ECFDF5] border border-[#86EFAC] p-3.5 text-sm font-semibold text-[#15803D] whitespace-pre-wrap">
                        {selectedHelpLineMsg.adminReply}
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const cleanReply = helpLineReplyText.trim();
                      if (!cleanReply) {
                        playSound('lose');
                        showToast('Please write a reply message');
                        return;
                      }
                      const updated = replyToHelpLineMessage(selectedHelpLineMsg.id, cleanReply);
                      setHelpLineMessages(updated);
                      playSound('coin');
                      showToast('Reply sent to customer!');
                    }}
                    className="space-y-2.5 pt-1"
                  >
                    <label
                      htmlFor="admin-helpline-reply"
                      className="block text-xs font-extrabold text-[#2b2118]"
                    >
                      Reply to Customer
                    </label>
                    <textarea
                      id="admin-helpline-reply"
                      rows={3}
                      value={helpLineReplyText}
                      onChange={(e) => setHelpLineReplyText(e.target.value)}
                      placeholder="Write your reply here..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#f9f6f0] border border-[#ddd1be] focus:border-[#0a8a4a] focus:outline-none text-sm font-medium text-[#1f1711] resize-y"
                    />
                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-[#0a8a4a] hover:bg-[#08733d] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.99]"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send Reply</span>
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-white border border-[#e5d8c5] rounded-[18px] p-4 sm:p-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MessageCircle className="w-5 h-5 text-[#0a8a4a]" />
                    <div>
                      <h2 className="text-base font-extrabold text-[#1a120b]">Help Line</h2>
                      <p className="text-xs text-[#6b543f]">
                        {helpLineMessages.length} Customer{' '}
                        {helpLineMessages.length === 1 ? 'Message' : 'Messages'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPage('dashboard')}
                    className="px-3 py-1.5 rounded-lg bg-[#f5efe6] hover:bg-[#eadcc5] text-xs font-extrabold text-[#2b2118] cursor-pointer"
                  >
                    Dashboard
                  </button>
                </div>

                {helpLineMessages.length === 0 ? (
                  <div className="bg-white border border-[#e5d8c5] rounded-[18px] p-8 text-center space-y-2">
                    <MessageCircle className="w-8 h-8 text-[#9c8468] mx-auto" />
                    <p className="text-sm font-extrabold text-[#2b2118]">
                      No Help Line messages yet
                    </p>
                    <p className="text-xs text-[#6b543f]">
                      Customer messages sent from the Help Line chat button will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {helpLineMessages.map((msg) => (
                      <button
                        key={msg.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          const updated = markHelpLineMessageRead(msg.id);
                          setHelpLineMessages(updated);
                          setSelectedHelpLineId(msg.id);
                          setHelpLineReplyText(msg.adminReply || '');
                        }}
                        className="w-full text-left bg-white hover:bg-[#fdf9f2] border border-[#e5d8c5] rounded-[16px] p-3.5 sm:p-4 space-y-1.5 shadow-xs transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-[#1a120b] truncate">
                            {msg.customerName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                              msg.adminReply
                                ? 'bg-[#e6f7ec] text-[#0a8a4a]'
                                : !msg.isRead
                                ? 'bg-[#16a34a] text-white'
                                : 'bg-[#f5efe6] text-[#6b543f]'
                            }`}
                          >
                            {msg.adminReply ? 'Replied' : !msg.isRead ? 'New' : 'Read'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0a8a4a]">
                          <span className="tabular-nums">{msg.customerPhone}</span>
                          <span className="text-[11px] font-semibold text-[#7a644e] shrink-0">
                            {formatOrderTimelineTime(msg.createdAt)}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm font-medium text-[#3b2d22] line-clamp-2">
                          {msg.message}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </main>

      {/* BOTTOM 4-TAB BAR FOR ORDERS MANAGEMENT (Hidden on Dashboard, other pages, and Order Details) */}
      {showBottomOrderNav && (
        <nav
          aria-label="Orders Status Tabs"
          className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#ddd] shadow-lg"
        >
          <div className="max-w-xl mx-auto grid grid-cols-4 py-2">
            {(
              [
                { id: 'new', label: 'Order', icon: '🧾' },
                { id: 'confirmed', label: 'Confirm Order', icon: '✓' },
                { id: 'delivered', label: 'Deliver', icon: '🚚' },
                { id: 'return', label: 'Return', icon: '↩️' },
              ] as const
            ).map((tab) => {
              const isActive = orderTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setSelectedOrderId(null);
                    setOrderTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1 text-xs cursor-pointer transition ${
                    isActive ? 'text-[#1a7a3a] font-black' : 'text-[#555] font-semibold'
                  }`}
                >
                  <span className="text-lg leading-none">{tab.icon}</span>
                  <span className="truncate max-w-full px-1">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* BOTTOM 4-TAB BAR FOR LOYAL CUSTOMERS PAGE */}
      {activePage === 'loyal' && !selectedLoyalCustomer && (
        <nav
          aria-label="Loyal Customer Navigation"
          className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#eee] shadow-lg"
        >
          <div className="max-w-xl mx-auto grid grid-cols-4 py-2">
            <button
              type="button"
              onClick={() => openPage('dashboard')}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs text-[#888] font-semibold cursor-pointer"
            >
              <span className="text-base leading-none">☰</span>
              <span>Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedLoyalPhone(null)}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs text-[#7A4A2B] font-extrabold cursor-pointer"
            >
              <span className="text-base leading-none">👤</span>
              <span>Customers</span>
            </button>
            <button
              type="button"
              onClick={() => openPage('orders')}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs text-[#888] font-semibold cursor-pointer"
            >
              <span className="text-base leading-none">📊</span>
              <span>Orders</span>
            </button>
            <button
              type="button"
              onClick={() => openPage('gift')}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-xs text-[#888] font-semibold cursor-pointer"
            >
              <span className="text-base leading-none">⚙️</span>
              <span>Settings</span>
            </button>
          </div>
        </nav>
      )}

      {pendingDeleteProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-[#e5d8c5] p-5 shadow-2xl space-y-4 text-center">
            <h3 className="text-base font-extrabold text-[#1f1711]">
              Confirm Delete
            </h3>
            <p className="text-sm font-bold text-[#3a2a1d] leading-relaxed">
              Tumi ki sotti ei product ta delete korte chao?
            </p>
            <p className="text-xs font-semibold text-[#7a644e] truncate">
              {pendingDeleteProduct.name}
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={() => {
                  playSound('click');
                  setPendingDeleteProduct(null);
                }}
                className="py-2.5 rounded-xl bg-[#f5ead9] hover:bg-[#ead8be] border border-[#d6cbb7] text-[#3a2a1d] font-extrabold text-sm cursor-pointer transition"
              >
                NO
              </button>
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={handleConfirmDeleteProduct}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm cursor-pointer transition disabled:opacity-60"
              >
                {isDeletingProduct ? '...' : 'YES'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
