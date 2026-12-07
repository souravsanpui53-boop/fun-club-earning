import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Gift,
  Home,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  MapPin,
  Menu,
  PackageCheck,
  PartyPopper,
  Phone,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  Trophy,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { playSound } from '../lib/sound';
import { BACK_PRIORITY, usePhoneBackLayer } from '../lib/phoneBack';
import {
  BHITORER_CATEGORIES,
  BHITORER_CATEGORY_MAP,
  BHITORER_PANT_SIZES,
  BHITORER_SHIRT_SIZES,
  BhitorerCategoryId,
  BhitorerCommissionFilter,
  BhitorerGiftConfig,
  BhitorerOffer,
  BhitorerOfferAudience,
  BhitorerOrder,
  BhitorerProduct,
  BhitorerSizeType,
  BhitorerStudentProfileLite,
  buildBhitorerCommissionEntries,
  buildBhitorerReturnedCommissionEntries,
  buildMonthlyGiftLeaderboard,
  calculateCommissionEarn,
  calculateDiscountPercent,
  compressImageFileToDataUrl,
  deleteBhitorerOffer,
  deleteBhitorerProductSafe,
  fetchStudentProfilesForLeaderboard,
  filterBhitorerCommissionEntries,
  getBhitorerGiftConfig,
  getBhitorerGiftTargetEnabled,
  getBhitorerOfferBannerEnabled,
  getBhitorerOffers,
  getBhitorerOrderCommissionTaka,
  getBhitorerOrderReturnState,
  getBhitorerOrderStudents,
  getBhitorerOrders,
  getBhitorerProducts,
  getGiftRewardPoints,
  getInnerDeliveryAreasConfig,
  getLocalDateKey,
  isBhitorerConfirmOrder,
  isBhitorerDeliveredOrder,
  isBhitorerNewOrder,
  isBhitorerOfferExpired,
  isBhitorerPendingDeliveryOrder,
  resolveBhitorerOrderReturn,
  saveBhitorerGiftConfig,
  saveBhitorerGiftTargetEnabled,
  saveBhitorerOfferBannerEnabled,
  saveInnerDeliveryAreasConfig,
  sendBhitorerOrderCommission,
  subscribeToGiftTargetEnabled,
  subscribeToInnerStoreGiftConfig,
  subscribeToInnerStoreOffers,
  subscribeToInnerStoreOrders,
  subscribeToInnerStoreProducts,
  subscribeToOfferBannerEnabled,
  updateBhitorerOrderStatus,
  upsertBhitorerOffer,
  upsertBhitorerProduct,
} from '../lib/innerStoreSync';

interface BhitorerStoreControlDashboardProps {
  onBack: () => void;
  onLogout?: () => void;
}

function getPhotoSlotLabel(index: number): string {
  if (index === 0) return 'Front';
  if (index === 1) return 'Back Side';
  if (index === 2) return 'Side View';
  return `Photo ${index + 1}`;
}

export const BhitorerStoreControlDashboard: React.FC<BhitorerStoreControlDashboardProps> = ({
  onBack,
  onLogout,
}) => {
  const [page, setPage] = useState<
    | 'home'
    | 'form'
    | 'new_orders'
    | 'students'
    | 'product_list'
    | 'dashboard'
    | 'confirm_orders'
    | 'commission_count'
    | 'delivery_orders'
    | 'return_orders'
    | 'offer_gift'
    | 'order_details'
  >('home');
  const [selectedOrderKey, setSelectedOrderKey] = useState<string | null>(null);
  const [selectedOrderSnapshot, setSelectedOrderSnapshot] = useState<BhitorerOrder | null>(null);
  const [orderDetailsReturnPage, setOrderDetailsReturnPage] = useState<
    'new_orders' | 'confirm_orders' | 'delivery_orders' | 'return_orders'
  >('new_orders');
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | 'pending_delivery' | 'delivered'>(
    'pending_delivery'
  );
  const [returnFilter, setReturnFilter] = useState<
    'all' | 'pending_return' | 'approved' | 'rejected'
  >('all');
  const [products, setProducts] = useState<BhitorerProduct[]>(() => getBhitorerProducts());
  const [orders, setOrders] = useState<BhitorerOrder[]>(() => getBhitorerOrders());
  const [offers, setOffers] = useState<BhitorerOffer[]>(() => getBhitorerOffers());
  const [giftConfig, setGiftConfig] = useState<BhitorerGiftConfig>(() => getBhitorerGiftConfig());
  const [studentProfilesMap, setStudentProfilesMap] = useState<
    Record<string, BhitorerStudentProfileLite>
  >({});
  // Offer & Gift Tab (Default Tab = 'gift')
  const [offerGiftTab, setOfferGiftTab] = useState<'offer' | 'gift'>('gift');
  // 2 Separate ON/OFF Systems (Do NOT mix them)
  const [offerBannerEnabled, setOfferBannerEnabled] = useState<boolean>(() =>
    getBhitorerOfferBannerEnabled()
  );
  const [giftTargetEnabled, setGiftTargetEnabled] = useState<boolean>(() =>
    getBhitorerGiftTargetEnabled()
  );
  // Create / Edit Offer Form State
  const [isOfferFormOpen, setIsOfferFormOpen] = useState<boolean>(false);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [offerTitle, setOfferTitle] = useState<string>('');
  const [offerDescription, setOfferDescription] = useState<string>('');
  const [offerImage, setOfferImage] = useState<string>('');
  const [offerStartDate, setOfferStartDate] = useState<string>(() => getLocalDateKey(new Date()));
  const [offerEndDate, setOfferEndDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return getLocalDateKey(d);
  });
  const [offerFor, setOfferFor] = useState<BhitorerOfferAudience>('All Students');
  const [isSavingOffer, setIsSavingOffer] = useState<boolean>(false);
  const [offerFormError, setOfferFormError] = useState<string | null>(null);
  const offerImageInputRef = useRef<HTMLInputElement | null>(null);
  // Gift Config Edit State (optional Admin edit)
  const [isEditingGiftConfig, setIsEditingGiftConfig] = useState<boolean>(false);
  const [giftTargetInput, setGiftTargetInput] = useState<string>(() =>
    String(getBhitorerGiftConfig().monthlyTarget)
  );
  const [giftPointsInput, setGiftPointsInput] = useState<string>(() =>
    String(getGiftRewardPoints(getBhitorerGiftConfig()))
  );
  const [giftTitleInput, setGiftTitleInput] = useState<string>(
    () => getBhitorerGiftConfig().giftTitle
  );
  const [isSavingGiftConfig, setIsSavingGiftConfig] = useState<boolean>(false);

  // 2-Step Permanent Delete Product Confirmation States
  const [productToDelete, setProductToDelete] = useState<BhitorerProduct | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState<boolean>(false);

  const [commissionFilter, setCommissionFilter] = useState<BhitorerCommissionFilter>('today');
  const [customCommissionDate, setCustomCommissionDate] = useState<string>(() =>
    getLocalDateKey(new Date())
  );
  const customDateInputRef = useRef<HTMLInputElement | null>(null);
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [productSearch, setProductSearch] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSendingCommission, setIsSendingCommission] = useState<boolean>(false);

  // Add / Edit Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [productName, setProductName] = useState<string>('');
  const [category, setCategory] = useState<BhitorerCategoryId>('jama');
  const [sizeType, setSizeType] = useState<BhitorerSizeType>('shirt');
  const [selectedSizes, setSelectedSizes] = useState<string[]>([...BHITORER_SHIRT_SIZES]);
  const [regularPrice, setRegularPrice] = useState<string>('900');
  const [oldPrice, setOldPrice] = useState<string>('1200');
  const [memberPrice, setMemberPrice] = useState<string>('550');
  const [stock, setStock] = useState<string>('40');
  const [rating, setRating] = useState<string>('4.8');
  const [description, setDescription] = useState<string>('');
  const [commissionPercent, setCommissionPercent] = useState<string>('10');
  const [quantity, setQuantity] = useState<string>('1');
  const [area1Name, setArea1Name] = useState<string>(() => getInnerDeliveryAreasConfig().area1Name);
  const [area1Charge, setArea1Charge] = useState<string>(() =>
    String(getInnerDeliveryAreasConfig().area1Charge)
  );
  const [area2Name, setArea2Name] = useState<string>(() => getInnerDeliveryAreasConfig().area2Name);
  const [area2Charge, setArea2Charge] = useState<string>(() =>
    String(getInnerDeliveryAreasConfig().area2Charge)
  );
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  usePhoneBackLayer(
    'bhitorer-ctrl-page',
    page !== 'home',
    () => {
      if (page === 'order_details') {
        setSelectedOrderKey(null);
        setSelectedOrderSnapshot(null);
        setPage(orderDetailsReturnPage || 'new_orders');
      } else if (
        page === 'delivery_orders' ||
        page === 'return_orders' ||
        page === 'commission_count'
      ) {
        setPage('home');
        setIsDrawerOpen(true);
      } else {
        setPage('home');
      }
    },
    BACK_PRIORITY.SUB_SCREEN
  );

  usePhoneBackLayer(
    'bhitorer-ctrl-drawer',
    isDrawerOpen,
    () => setIsDrawerOpen(false),
    BACK_PRIORITY.DRAWER
  );

  usePhoneBackLayer(
    'bhitorer-ctrl-offer-form',
    isOfferFormOpen,
    () => {
      setIsOfferFormOpen(false);
      setEditingOfferId(null);
    },
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'bhitorer-ctrl-gift-edit',
    isEditingGiftConfig,
    () => setIsEditingGiftConfig(false),
    BACK_PRIORITY.MODAL
  );

  usePhoneBackLayer(
    'bhitorer-ctrl-delete-product',
    Boolean(productToDelete),
    () => setProductToDelete(null),
    BACK_PRIORITY.MODAL + 1
  );

  useEffect(() => {
    const unsubProducts = subscribeToInnerStoreProducts((list) => {
      setProducts(list);
    });
    const unsubOrders = subscribeToInnerStoreOrders((orderList) => {
      setOrders(orderList);
    });
    const unsubOffers = subscribeToInnerStoreOffers((offerList) => {
      setOffers(offerList);
    });
    const unsubGiftCfg = subscribeToInnerStoreGiftConfig((cfg) => {
      setGiftConfig(cfg);
      setGiftTargetInput(String(cfg.monthlyTarget));
      setGiftPointsInput(String(getGiftRewardPoints(cfg)));
      setGiftTitleInput(cfg.giftTitle);
    });
    const unsubOfferBannerToggle = subscribeToOfferBannerEnabled((enabled) => {
      setOfferBannerEnabled(enabled);
    });
    const unsubGiftTargetToggle = subscribeToGiftTargetEnabled((enabled) => {
      setGiftTargetEnabled(enabled);
    });
    void fetchStudentProfilesForLeaderboard().then((map) => {
      setStudentProfilesMap(map);
    });
    return () => {
      unsubProducts();
      unsubOrders();
      unsubOffers();
      unsubGiftCfg();
      unsubOfferBannerToggle();
      unsubGiftTargetToggle();
    };
  }, []);

  const newOrdersList = useMemo(() => orders.filter((o) => isBhitorerNewOrder(o)), [orders]);
  const confirmedOrdersList = useMemo(
    () => orders.filter((o) => isBhitorerConfirmOrder(o)),
    [orders]
  );
  const pendingDeliveryOrdersList = useMemo(
    () => orders.filter((o) => isBhitorerPendingDeliveryOrder(o)),
    [orders]
  );
  const deliveredOrdersList = useMemo(
    () => orders.filter((o) => isBhitorerDeliveredOrder(o)),
    [orders]
  );
  const allDeliveryOrdersList = useMemo(
    () =>
      orders.filter(
        (o) => isBhitorerPendingDeliveryOrder(o) || isBhitorerDeliveredOrder(o)
      ),
    [orders]
  );
  const filteredDeliveryOrders = useMemo(() => {
    if (deliveryFilter === 'pending_delivery') return pendingDeliveryOrdersList;
    if (deliveryFilter === 'delivered') return deliveredOrdersList;
    return allDeliveryOrdersList;
  }, [deliveryFilter, pendingDeliveryOrdersList, deliveredOrdersList, allDeliveryOrdersList]);

  const allReturnOrdersList = useMemo(
    () =>
      orders
        .filter((o) => getBhitorerOrderReturnState(o) !== null)
        .sort((a, b) => {
          const rank = (ord: BhitorerOrder) => {
            const st = getBhitorerOrderReturnState(ord);
            return st === 'Pending Return' ? 0 : st === 'Approved' ? 1 : 2;
          };
          return rank(a) - rank(b);
        }),
    [orders]
  );
  const pendingReturnOrdersList = useMemo(
    () => allReturnOrdersList.filter((o) => getBhitorerOrderReturnState(o) === 'Pending Return'),
    [allReturnOrdersList]
  );
  const approvedReturnOrdersList = useMemo(
    () => allReturnOrdersList.filter((o) => getBhitorerOrderReturnState(o) === 'Approved'),
    [allReturnOrdersList]
  );
  const rejectedReturnOrdersList = useMemo(
    () => allReturnOrdersList.filter((o) => getBhitorerOrderReturnState(o) === 'Rejected'),
    [allReturnOrdersList]
  );
  const filteredReturnOrders = useMemo(() => {
    if (returnFilter === 'pending_return') return pendingReturnOrdersList;
    if (returnFilter === 'approved') return approvedReturnOrdersList;
    if (returnFilter === 'rejected') return rejectedReturnOrdersList;
    return allReturnOrdersList;
  }, [
    returnFilter,
    allReturnOrdersList,
    pendingReturnOrdersList,
    approvedReturnOrdersList,
    rejectedReturnOrdersList,
  ]);

  const newOrderCount = newOrdersList.length;
  const confirmedOrdersCount = confirmedOrdersList.length;
  const pendingDeliveryCount = pendingDeliveryOrdersList.length;
  const pendingReturnCount = pendingReturnOrdersList.length;
  const activeOffersCount = useMemo(
    () => offers.filter((o) => !isBhitorerOfferExpired(o)).length,
    [offers]
  );
  const monthlyGiftLeaderboard = useMemo(
    () => buildMonthlyGiftLeaderboard(orders, giftConfig.monthlyTarget, studentProfilesMap),
    [orders, giftConfig.monthlyTarget, studentProfilesMap]
  );
  const totalMonthlySoldProducts = useMemo(
    () => monthlyGiftLeaderboard.reduce((sum, entry) => sum + entry.monthlySold, 0),
    [monthlyGiftLeaderboard]
  );
  const orderStudents = useMemo(() => getBhitorerOrderStudents(orders), [orders]);
  const liveProductsCount = useMemo(
    () => products.filter((p) => p.isVisible !== false).length,
    [products]
  );

  const allCommissionEntries = useMemo(
    () => buildBhitorerCommissionEntries(orders, products),
    [orders, products]
  );

  const allReturnedCommissionEntries = useMemo(
    () => buildBhitorerReturnedCommissionEntries(orders, products),
    [orders, products]
  );

  const filteredCommissionEntries = useMemo(
    () =>
      filterBhitorerCommissionEntries(
        allCommissionEntries,
        commissionFilter,
        customCommissionDate
      ),
    [allCommissionEntries, commissionFilter, customCommissionDate]
  );

  const filteredReturnedCommissionEntries = useMemo(
    () =>
      filterBhitorerCommissionEntries(
        allReturnedCommissionEntries,
        commissionFilter,
        customCommissionDate
      ),
    [allReturnedCommissionEntries, commissionFilter, customCommissionDate]
  );

  const totalCommissionTaka = useMemo(
    () => filteredCommissionEntries.reduce((sum, entry) => sum + entry.commissionTaka, 0),
    [filteredCommissionEntries]
  );

  const totalReturnedTaka = useMemo(
    () => filteredReturnedCommissionEntries.reduce((sum, entry) => sum + entry.commissionTaka, 0),
    [filteredReturnedCommissionEntries]
  );

  const totalSentTaka = useMemo(
    () => totalCommissionTaka + totalReturnedTaka,
    [totalCommissionTaka, totalReturnedTaka]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return orderStudents;
    return orderStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
    );
  }, [orderStudents, studentSearch]);

  const filteredAllProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (BHITORER_CATEGORY_MAP[p.category]?.label || '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const activeDetailOrder = useMemo(() => {
    if (!selectedOrderKey) return selectedOrderSnapshot;
    return (
      orders.find((o) => String(o.orderId || o.id).trim() === selectedOrderKey) ||
      selectedOrderSnapshot
    );
  }, [orders, selectedOrderKey, selectedOrderSnapshot]);

  const openOrderDetails = (
    ord: BhitorerOrder,
    returnTo: 'new_orders' | 'confirm_orders' | 'delivery_orders' | 'return_orders'
  ) => {
    playSound('click');
    setSelectedOrderKey(String(ord.orderId || ord.id).trim());
    setSelectedOrderSnapshot(ord);
    setOrderDetailsReturnPage(returnTo);
    setPage('order_details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateFromDrawer = (
    targetPage:
      | 'home'
      | 'new_orders'
      | 'students'
      | 'product_list'
      | 'dashboard'
      | 'confirm_orders'
      | 'commission_count'
      | 'delivery_orders'
      | 'return_orders'
      | 'offer_gift'
  ) => {
    playSound('click');
    setIsDrawerOpen(false);
    if (targetPage === 'offer_gift') {
      setOfferGiftTab('gift');
    }
    setPage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToMenu = () => {
    playSound('click');
    setPage('home');
    setIsDrawerOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickToggleProductVisibility = async (prod: BhitorerProduct) => {
    playSound('click');
    try {
      const nextList = await upsertBhitorerProduct({
        ...prod,
        isVisible: prod.isVisible === false,
        updatedAt: new Date().toISOString(),
      });
      setProducts(nextList);
      showToast(prod.isVisible === false ? 'Product is now Visible' : 'Product hidden');
    } catch {
      playSound('lose');
      showToast('Failed to update product in database. Please check connection.');
    }
  };

  const handleChangeOrderStatus = async (order: BhitorerOrder, nextStatus: string) => {
    playSound('click');
    const nextOrders = await updateBhitorerOrderStatus(order, nextStatus);
    setOrders(nextOrders);
    if (
      selectedOrderKey &&
      String(order.orderId || order.id).trim() === selectedOrderKey
    ) {
      setSelectedOrderSnapshot({ ...order, status: nextStatus });
    }
    showToast(`Order ${order.orderId} marked as ${nextStatus}`);
  };

  const handleSendOrderCommission = async (order: BhitorerOrder) => {
    if (order.commissionSent || isSendingCommission) return;
    setIsSendingCommission(true);
    try {
      const res = await sendBhitorerOrderCommission(order, products);
      setOrders(res.orders);
      const updated = res.orders.find(
        (o) => String(o.orderId || o.id).trim() === String(order.orderId || order.id).trim()
      );
      if (
        updated &&
        selectedOrderKey &&
        String(order.orderId || order.id).trim() === selectedOrderKey
      ) {
        setSelectedOrderSnapshot(updated);
      }
      if (res.alreadySent) {
        showToast(`Commission already sent for ${order.orderId}`);
      } else {
        playSound('win');
        const targetId =
          updated?.commissionSentToStudentId || order.studentId || order.customer || 'Student';
        showToast(`Sent ${res.sentTaka} Taka + ${res.sentCoins} Coin to ${targetId}`);
      }
    } finally {
      setIsSendingCommission(false);
    }
  };

  const handleSendToDeliveryPage = async (order: BhitorerOrder) => {
    playSound('win');
    const nextOrders = isBhitorerDeliveredOrder(order)
      ? getBhitorerOrders()
      : await updateBhitorerOrderStatus(order, 'Delivered');
    setOrders(nextOrders);
    if (page === 'order_details') {
      setSelectedOrderKey(null);
      setSelectedOrderSnapshot(null);
      setPage(orderDetailsReturnPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    showToast('Order Moved to Delivery ✓');
  };

  const handleSendToReturnPage = async (order: BhitorerOrder) => {
    playSound('click');
    const isAlreadyReturned =
      String(order.status || '').trim().toLowerCase() === 'returned' ||
      order.returnStatus === 'Approved';
    const nextOrders = isAlreadyReturned
      ? getBhitorerOrders()
      : await resolveBhitorerOrderReturn(order, 'approve');
    setOrders(nextOrders);
    if (page === 'order_details') {
      setSelectedOrderKey(null);
      setSelectedOrderSnapshot(null);
      setPage(orderDetailsReturnPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    showToast('Order Moved to Return ✓');
  };

  const handleMarkAsDelivered = async (order: BhitorerOrder) => {
    playSound('win');
    const nextOrders = await updateBhitorerOrderStatus(order, 'Delivered');
    setOrders(nextOrders);
    if (
      selectedOrderKey &&
      String(order.orderId || order.id).trim() === selectedOrderKey
    ) {
      setSelectedOrderSnapshot({ ...order, status: 'Delivered' });
    }
    showToast(`Order ${order.orderId} moved to Delivered`);
  };

  const handleResolveReturnOrder = async (
    order: BhitorerOrder,
    decision: 'approve' | 'reject'
  ) => {
    playSound('click');
    const nextOrders = await resolveBhitorerOrderReturn(order, decision);
    setOrders(nextOrders);
    const updated = nextOrders.find(
      (o) => String(o.orderId || o.id).trim() === String(order.orderId || order.id).trim()
    );
    if (
      selectedOrderKey &&
      String(order.orderId || order.id).trim() === selectedOrderKey
    ) {
      setSelectedOrderSnapshot(
        updated || {
          ...order,
          status: decision === 'approve' ? 'Returned' : 'Delivered',
          returnStatus: decision === 'approve' ? 'Approved' : 'Rejected',
          commissionCancelled: decision === 'approve',
        }
      );
    }
    showToast(
      decision === 'approve'
        ? `Return approved for ${order.orderId} • Status Returned & Commission/Coin deducted`
        : `Return rejected for ${order.orderId} • Status stays Delivered`
    );
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const openCreateOfferForm = () => {
    playSound('click');
    const today = getLocalDateKey(new Date());
    const twoWeeksLater = new Date();
    twoWeeksLater.setDate(twoWeeksLater.getDate() + 15);
    setEditingOfferId(null);
    setOfferTitle('');
    setOfferDescription('');
    setOfferImage('');
    setOfferStartDate(today);
    setOfferEndDate(getLocalDateKey(twoWeeksLater));
    setOfferFor('All Students');
    setOfferFormError(null);
    setIsOfferFormOpen(true);
  };

  const openEditOfferForm = (offer: BhitorerOffer) => {
    playSound('click');
    setEditingOfferId(offer.id);
    setOfferTitle(offer.title);
    setOfferDescription(offer.description);
    setOfferImage(offer.image || '');
    setOfferStartDate(offer.startDate || getLocalDateKey(new Date()));
    setOfferEndDate(offer.endDate || getLocalDateKey(new Date()));
    setOfferFor(offer.offerFor || 'All Students');
    setOfferFormError(null);
    setIsOfferFormOpen(true);
  };

  const handleOfferImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setOfferImage(compressed);
      setOfferFormError(null);
    } catch {
      setOfferFormError('Could not process offer image. Please try another image.');
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerTitle.trim()) {
      setOfferFormError('Please enter Offer Title');
      return;
    }
    if (!offerStartDate || !offerEndDate) {
      setOfferFormError('Please select Start Date and End Date');
      return;
    }
    if (offerEndDate < offerStartDate) {
      setOfferFormError('End Date cannot be before Start Date');
      return;
    }
    setIsSavingOffer(true);
    setOfferFormError(null);
    try {
      const nowIso = new Date().toISOString();
      const existing = editingOfferId ? offers.find((o) => o.id === editingOfferId) : undefined;
      const nextList = await upsertBhitorerOffer({
        id: editingOfferId || `offer_${Date.now()}`,
        title: offerTitle.trim(),
        description: offerDescription.trim(),
        image: offerImage.trim(),
        startDate: offerStartDate,
        endDate: offerEndDate,
        offerFor,
        isActive: !isBhitorerOfferExpired({ endDate: offerEndDate }),
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      });
      setOffers(nextList);
      setIsOfferFormOpen(false);
      setEditingOfferId(null);
      playSound('win');
      showToast(editingOfferId ? 'Offer Updated ✓' : 'New Offer Created ✓');
    } finally {
      setIsSavingOffer(false);
    }
  };

  const handleDeleteOffer = async (offer: BhitorerOffer) => {
    playSound('click');
    const nextList = await deleteBhitorerOffer(offer.id);
    setOffers(nextList);
    if (editingOfferId === offer.id) {
      setIsOfferFormOpen(false);
      setEditingOfferId(null);
    }
    showToast(`Offer "${offer.title}" deleted`);
  };

  const handleSaveGiftConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetVal = Math.max(1, Math.round(Number(giftTargetInput) || 50));
    const pointsVal = Math.max(1, Math.round(Number(giftPointsInput) || 15000));
    const cleanTitle = giftTitleInput
      .replace(/\bpoints?\b/gi, 'Coin')
      .replace(/পয়েন্ট/g, 'Coin')
      .trim();
    const isNumericOnlyTitle = /^\d[\d,]*$/.test(cleanTitle);
    const titleVal =
      !cleanTitle || isNumericOnlyTitle
        ? `${pointsVal.toLocaleString()} Coin`
        : cleanTitle;
    setIsSavingGiftConfig(true);
    try {
      const saved = await saveBhitorerGiftConfig({
        monthlyTarget: targetVal,
        rewardPoints: pointsVal,
        giftTitle: titleVal,
      });
      setGiftConfig(saved);
      setGiftTargetInput(String(saved.monthlyTarget));
      setGiftPointsInput(String(getGiftRewardPoints(saved)));
      setGiftTitleInput(saved.giftTitle);
      setIsEditingGiftConfig(false);
      playSound('win');
      showToast('Monthly Target & Gift Coin Updated ✓');
    } finally {
      setIsSavingGiftConfig(false);
    }
  };

  const handleToggleOfferBanner = async () => {
    const nextVal = !offerBannerEnabled;
    playSound('click');
    setOfferBannerEnabled(nextVal);
    await saveBhitorerOfferBannerEnabled(nextVal);
    showToast(nextVal ? '🎉 Offer Banner: ON ✓' : '🎉 Offer Banner: OFF');
  };

  const handleToggleGiftTarget = async () => {
    const nextVal = !giftTargetEnabled;
    playSound('click');
    setGiftTargetEnabled(nextVal);
    await saveBhitorerGiftTargetEnabled(nextVal);
    showToast(nextVal ? '🎁 Gift / Target: ON ✓' : '🎁 Gift / Target: OFF');
  };

  const regNum = Math.max(0, Number(regularPrice) || 0);
  const oldNum = Math.max(0, Number(oldPrice) || 0);
  const memNum = Math.max(0, Number(memberPrice) || 0);
  const commNum = Math.max(0, Number(commissionPercent) || 0);

  const discountCompareBase = oldNum > regNum ? oldNum : regNum;
  const discountPercent = useMemo(
    () => calculateDiscountPercent(discountCompareBase, memNum),
    [discountCompareBase, memNum]
  );

  const earnAmount = useMemo(
    () => calculateCommissionEarn(memNum, commNum),
    [memNum, commNum]
  );

  const openAddPage = () => {
    playSound('click');
    const savedAreas = getInnerDeliveryAreasConfig();
    setEditingId(null);
    setPhotos([]);
    setProductName('');
    setCategory('jama');
    setSizeType('shirt');
    setSelectedSizes([...BHITORER_SHIRT_SIZES]);
    setRegularPrice('900');
    setOldPrice('1200');
    setMemberPrice('550');
    setStock('40');
    setRating('4.8');
    setDescription('');
    setCommissionPercent('10');
    setQuantity('1');
    setArea1Name(savedAreas.area1Name);
    setArea1Charge(String(savedAreas.area1Charge));
    setArea2Name(savedAreas.area2Name);
    setArea2Charge(String(savedAreas.area2Charge));
    setIsVisible(true);
    setFormError(null);
    setPage('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditPage = (prod: BhitorerProduct) => {
    playSound('click');
    const savedAreas = getInnerDeliveryAreasConfig();
    setEditingId(prod.id);
    setPhotos(
      prod.images && prod.images.length > 0
        ? prod.images.slice(0, 8)
        : prod.image
        ? [prod.image]
        : []
    );
    setProductName(prod.name);
    setCategory(prod.category);
    setSizeType(prod.sizeType || 'shirt');
    setSelectedSizes(
      prod.sizeType === 'none'
        ? []
        : prod.sizes && prod.sizes.length > 0
        ? prod.sizes
        : prod.sizeType === 'pant'
        ? [...BHITORER_PANT_SIZES]
        : prod.sizeType === 'combo'
        ? [...BHITORER_SHIRT_SIZES, ...BHITORER_PANT_SIZES]
        : [...BHITORER_SHIRT_SIZES]
    );
    setRegularPrice(String(prod.regularPrice));
    setOldPrice(String(prod.oldPrice || prod.regularPrice));
    setMemberPrice(String(prod.memberPrice));
    setStock(prod.stock || '40');
    setRating(prod.rating || '4.8');
    setDescription(prod.description || '');
    setCommissionPercent(String(prod.commissionPercent ?? 10));
    setQuantity(String(prod.quantity || 1));
    setArea1Name(prod.area1Name || savedAreas.area1Name);
    setArea1Charge(
      String(prod.area1Charge !== undefined ? prod.area1Charge : savedAreas.area1Charge)
    );
    setArea2Name(prod.area2Name || savedAreas.area2Name);
    setArea2Charge(
      String(prod.area2Charge !== undefined ? prod.area2Charge : savedAreas.area2Charge)
    );
    setIsVisible(prod.isVisible !== false);
    setFormError(null);
    setPage('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryChange = (nextCat: BhitorerCategoryId) => {
    playSound('click');
    setCategory(nextCat);
    const meta = BHITORER_CATEGORY_MAP[nextCat];
    setSizeType(meta.defaultSizeType);
    if (meta.defaultSizeType === 'none') {
      setSelectedSizes([]);
    } else if (meta.defaultSizeType === 'pant') {
      setSelectedSizes([...BHITORER_PANT_SIZES]);
    } else {
      setSelectedSizes([...BHITORER_SHIRT_SIZES]);
    }
  };

  const handleSelectSizeType = (nextType: BhitorerSizeType) => {
    playSound('click');
    setSizeType(nextType);
    if (nextType === 'none') {
      setSelectedSizes([]);
    } else if (nextType === 'combo') {
      setSelectedSizes([...BHITORER_SHIRT_SIZES, ...BHITORER_PANT_SIZES]);
    } else if (nextType === 'pant') {
      setSelectedSizes([...BHITORER_PANT_SIZES]);
    } else {
      setSelectedSizes([...BHITORER_SHIRT_SIZES]);
    }
  };

  const handleToggleSize = (size: string) => {
    playSound('click');
    if (sizeType === 'none') return;
    setSelectedSizes((prev) => {
      if (prev.includes(size)) {
        if (prev.length === 1) return prev;
        return prev.filter((s) => s !== size);
      }
      return [...prev, size];
    });
  };

  const handleUploadTrigger = () => {
    if (photos.length >= 8) {
      setFormError('Maximum 8 photos allowed');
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

    for (const file of filesToRead) {
      try {
        const compressed = await compressImageFileToDataUrl(file);
        loaded.push(compressed);
      } catch {}
    }

    if (loaded.length > 0) {
      playSound('click');
      setPhotos((prev) => [...prev, ...loaded].slice(0, 8));
      setFormError(null);
    } else {
      setFormError('Could not load selected image. Please try another file.');
    }

    e.target.value = '';
  };

  const handleRemovePhoto = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    playSound('click');
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setFormError(null);
  };

  const handleSaveProduct = async (e: React.FormEvent, overrideVisibility?: boolean) => {
    e.preventDefault();
    const trimmedName = productName.trim();
    if (!trimmedName) {
      setFormError('Please enter a Product Name.');
      return;
    }
    if (memNum <= 0) {
      setFormError('Please enter a valid Member Price.');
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

    saveInnerDeliveryAreasConfig({
      area1Name: cleanArea1Name,
      area1Charge: numericArea1Charge,
      area2Name: cleanArea2Name,
      area2Charge: numericArea2Charge,
    });

    const effectiveNoSize = sizeType === 'none';
    const shirtList = BHITORER_SHIRT_SIZES.filter((s) => selectedSizes.includes(s));
    const pantList = BHITORER_PANT_SIZES.filter((s) => selectedSizes.includes(s));
    const finalSizes = effectiveNoSize
      ? []
      : sizeType === 'combo'
      ? [
          ...(shirtList.length > 0 ? shirtList : [...BHITORER_SHIRT_SIZES]),
          ...(pantList.length > 0 ? pantList : [...BHITORER_PANT_SIZES]),
        ]
      : sizeType === 'pant'
      ? pantList.length > 0
        ? pantList
        : [...BHITORER_PANT_SIZES]
      : shirtList.length > 0
      ? shirtList
      : [...BHITORER_SHIRT_SIZES];

    setIsSaving(true);
    setFormError(null);
    try {
      const existing = editingId ? products.find((p) => p.id === editingId) : undefined;
      const fallbackImage = existing?.image || '';
      const finalImages = photos.length > 0 ? photos : fallbackImage ? [fallbackImage] : [];
      const finalReg = regNum > 0 ? regNum : oldNum > 0 ? oldNum : memNum;
      const finalOld = oldNum > 0 ? oldNum : finalReg;
      const finalVisible =
        overrideVisibility !== undefined ? overrideVisibility : isVisible;

      const payload: BhitorerProduct = {
        id: editingId || `bh_${Date.now()}`,
        name: trimmedName,
        category,
        sizeType,
        sizes: finalSizes,
        ...(sizeType === 'combo'
          ? {
              shirtSizes: shirtList.length > 0 ? shirtList : [...BHITORER_SHIRT_SIZES],
              pantSizes: pantList.length > 0 ? pantList : [...BHITORER_PANT_SIZES],
            }
          : {}),
        noSize: effectiveNoSize,
        selectedSize: effectiveNoSize ? 'Free Size' : finalSizes[0] || 'M',
        regularPrice: finalReg,
        oldPrice: finalOld,
        memberPrice: memNum,
        discountPercent: calculateDiscountPercent(
          finalOld > finalReg ? finalOld : finalReg,
          memNum
        ),
        commissionPercent: commNum,
        earnAmount: calculateCommissionEarn(memNum, commNum),
        stock: stock.trim() || '40',
        rating: rating.trim() || '4.8',
        quantity: Math.max(1, Number(quantity) || 1),
        area1Name: cleanArea1Name,
        area1Charge: numericArea1Charge,
        area2Name: cleanArea2Name,
        area2Charge: numericArea2Charge,
        image: finalImages[0] || fallbackImage,
        images: finalImages,
        description: description.trim(),
        isVisible: finalVisible,
        createdAt: existing?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const nextList = await upsertBhitorerProduct(payload);
      setProducts(nextList);
      playSound('win');
      showToast(editingId ? 'Product updated successfully' : 'Product saved permanently');
      setPage('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      playSound('lose');
      setFormError(
        err instanceof Error && err.message
          ? `Failed to save product: ${err.message}`
          : 'Failed to save product to database. Please check connection and try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCurrentProduct = () => {
    if (!editingId) return;
    playSound('click');
    const targetProd = products.find((p) => p.id === editingId);
    if (targetProd) {
      setProductToDelete(targetProd);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!productToDelete) return;
    setIsDeletingProduct(true);
    playSound('click');
    try {
      const res = await deleteBhitorerProductSafe(productToDelete.id, true);
      if (res.success) {
        setProducts(res.products);
        showToast(`"${productToDelete.name}" permanently deleted`);
        setProductToDelete(null);
        if (page === 'form') {
          setPage('product_list');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else {
        showToast(res.error || 'Failed to delete product');
      }
    } catch (err) {
      console.error('Delete product error:', err);
      showToast('Error deleting product');
    } finally {
      setIsDeletingProduct(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#1a1a2e] text-white px-4 py-4 sm:px-6 font-sans">
      {toastMsg && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#24244a] border border-[#ff6b9d] text-white text-xs sm:text-sm font-bold shadow-xl flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#7dff9a]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 2-STEP CONFIRMATION MODAL FOR PRODUCT DELETION */}
      {productToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#1e1e38] border-2 border-red-500/80 rounded-2xl p-5 sm:p-6 shadow-2xl text-center space-y-4"
          >
            {/* Warning Trash Icon */}
            <div className="w-14 h-14 rounded-full bg-red-500/20 border-2 border-red-500 text-red-400 flex items-center justify-center mx-auto shadow-md">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-base sm:text-lg font-black text-white leading-snug">
                Are you sure? Tumi ki sotti ei Product ta Delete korte chao?
              </h3>
              <p className="text-xs text-red-300 font-semibold leading-relaxed">
                Ei Product ta Database theke puro Delete hoye jabe. Eta ar fire pabe na.
              </p>

              {/* Product preview */}
              <div className="mt-2.5 p-2.5 rounded-xl bg-[#141428] border border-white/10 flex items-center gap-2.5 text-left">
                {productToDelete.image ? (
                  <img
                    src={productToDelete.image}
                    alt={productToDelete.name}
                    className="w-11 h-11 rounded-lg object-cover bg-black shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-[#24244a] flex items-center justify-center text-gray-400 shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{productToDelete.name}</p>
                  <p className="text-[10px] text-[#ff8fb0] font-semibold tabular-nums">
                    Member Price: ৳{productToDelete.memberPrice}
                  </p>
                </div>
              </div>
            </div>

            {/* 2 Buttons: Cancel and Yes, Delete */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={() => {
                  playSound('click');
                  setProductToDelete(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-gray-600 bg-gray-800 hover:bg-gray-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeletingProduct}
                onClick={handleConfirmPermanentDelete}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold transition cursor-pointer shadow-lg shadow-red-600/30 flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isDeletingProduct ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Yes, Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-xl mx-auto pb-10">
        {page !== 'form' ? (
          <div>
            <header className="flex items-center justify-between bg-[#24244a] px-4 py-3 rounded-[15px] shadow-md">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  if (page === 'order_details') {
                    setPage(orderDetailsReturnPage);
                  } else if (page !== 'home') {
                    setPage('home');
                  } else {
                    onBack();
                  }
                }}
                aria-label={
                  page === 'order_details'
                    ? 'Back to order list'
                    : page === 'home'
                    ? 'Back to Control Panel'
                    : 'Back to Home'
                }
                className="w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <b className="tracking-[2px] text-sm sm:text-base font-extrabold text-white whitespace-nowrap truncate px-2">
                GLOBAL FASHION
              </b>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    if (onLogout) onLogout();
                    else onBack();
                  }}
                  className="text-[#ff6b9d] hover:text-[#ff8fb0] text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 px-1.5 py-1"
                >
                  Logout
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setIsDrawerOpen(true);
                  }}
                  aria-label="Open menu"
                  className="relative w-9 h-9 rounded-[10px] bg-[#1a1a2e] border border-[#444] hover:border-[#ff6b9d] text-white flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </div>
            </header>

            {page === 'home' && (
              <div>
                <div className="text-center my-4">
                  <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Bhitorer Store - Home Page
                  </h1>
                </div>

            <div className="rounded-[15px] p-[18px] my-4 bg-gradient-to-r from-[#ff6b9d] to-[#c86bff] shadow-lg">
              <h2 className="text-[20px] font-bold text-white leading-tight">
                Premium Store Home
              </h2>
              <p className="text-sm text-white/95 mt-1">Add New Product</p>
            </div>

            <button
              type="button"
              onClick={openAddPage}
              className="w-full py-[15px] px-5 rounded-[30px] bg-[#ff4d7e] hover:bg-[#ff3b70] text-white text-[18px] font-bold my-2.5 flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer shadow-lg"
            >
              <Plus className="w-5 h-5 stroke-[2.6]" />
              <span>Add Product</span>
            </button>

            <div className="flex items-center justify-between mt-4 mb-2 px-1">
              <h3 className="text-base font-bold text-white">Your Products</h3>
              <span className="text-sm font-semibold text-[#ff8fb0] tabular-nums">
                {products.length} {products.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {products.length === 0 ? (
              <div className="bg-[#24244a] rounded-[15px] p-8 text-center mt-2">
                <ShoppingBag className="w-9 h-9 text-[#ff8fb0] mx-auto mb-2 opacity-80" />
                <p className="text-sm font-bold text-white">
                  No Products Yet - New Original Products Coming Soon
                </p>
                <p className="text-xs text-[#aaa] mt-1">
                  Tap + Add Product to publish your first member product.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {products.map((p) => {
                  const isImgBroken = failedImages[p.id] || !p.image;
                  const catLabel =
                    BHITORER_CATEGORY_MAP[p.category]?.label || 'Jamar / T-Shirt';
                  const sizeSummary = p.noSize
                    ? 'No Size'
                    : p.sizes && p.sizes.length > 0
                    ? p.sizes.join(', ')
                    : 'Free Size';
                  return (
                    <div
                      key={p.id}
                      className={`bg-[#24244a] p-3 rounded-[15px] flex items-center gap-3 shadow-sm ${
                        !p.isVisible ? 'opacity-70 border border-white/10' : ''
                      }`}
                    >
                      {!isImgBroken ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [p.id]: true }))
                          }
                          className="w-[70px] h-[70px] rounded-[10px] object-cover shrink-0 bg-[#1a1a2e]"
                        />
                      ) : (
                        <div className="w-[70px] h-[70px] rounded-[10px] bg-[#1a1a2e] border border-[#444] flex items-center justify-center text-[#ff8fb0] shrink-0">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <b className="block text-sm sm:text-base font-bold text-white truncate">
                          {p.name}
                        </b>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs sm:text-sm text-[#aaa] line-through tabular-nums">
                            {p.oldPrice || p.regularPrice}
                          </span>
                          {p.discountPercent > 0 && (
                            <span className="text-[11px] font-semibold text-[#ffd93d] tabular-nums">
                              {p.discountPercent}% OFF
                            </span>
                          )}
                        </div>
                        <span className="block text-xs sm:text-sm text-[#ff8fb0] font-bold tabular-nums mt-0.5">
                          Member Price {p.memberPrice}
                        </span>
                        <div className="text-[11px] text-[#ccc] mt-0.5 truncate">
                          {catLabel} · {sizeSummary} · Stock {p.stock || '40'} · {p.commissionPercent}% ({p.earnAmount} Taka)
                          {!p.isVisible ? ' · Hidden' : ''}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditPage(p)}
                        className="ml-auto border border-[#ff6b9d] text-[#ff6b9d] hover:bg-[#ff6b9d]/15 px-[14px] py-[6px] rounded-[8px] text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
              </div>
            )}

            {page === 'new_orders' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-bold text-white">New Order</h1>
                    <span className="bg-rose-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums">
                      {newOrderCount}
                    </span>
                  </div>
                  <span className="text-xs text-[#ccc] font-semibold">
                    Pending Confirmation
                  </span>
                </div>

                {newOrdersList.length === 0 ? (
                  <div className="bg-[#24244a] rounded-[15px] p-8 text-center">
                    <PackageCheck className="w-9 h-9 text-[#ff8fb0] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">No new incoming orders</p>
                    <p className="text-xs text-[#aaa] mt-1">
                      When students place orders, they will appear here with a Confirm button.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {newOrdersList.map((ord) => (
                      <div
                        key={ord.orderId || ord.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openOrderDetails(ord, 'new_orders')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openOrderDetails(ord, 'new_orders');
                          }
                        }}
                        className="bg-[#24244a] hover:bg-[#2a2a54] border border-transparent hover:border-[#ff6b9d]/50 rounded-[15px] p-4 space-y-2.5 shadow-sm transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-[#ffd93d] tabular-nums">
                            {ord.orderId}
                          </span>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            Pending
                          </span>
                        </div>

                        <div className="text-sm text-white font-bold">
                          {ord.customer}
                          {ord.studentId ? (
                            <span className="text-xs font-normal text-[#aaa] ml-2">
                              · ID: {ord.studentId}
                            </span>
                          ) : null}
                        </div>

                        <div className="text-xs text-[#ccc] space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-[#ff8fb0] shrink-0" />
                            <span className="tabular-nums">{ord.phone || 'Not provided'}</span>
                          </div>
                          <div className="flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#ff8fb0] shrink-0 mt-0.5" />
                            <span>{ord.address || 'Address not provided'}</span>
                          </div>
                        </div>

                        {ord.items && ord.items.length > 0 && (
                          <div className="bg-[#1a1a2e] rounded-[10px] p-2.5 space-y-1 text-xs text-[#ddd]">
                            {ord.items.map((it, idx) => (
                              <div
                                key={`${it.name}-${idx}`}
                                className="flex items-center justify-between gap-2"
                              >
                                <span className="truncate">
                                  {it.name} ({it.size}) × {it.quantity}
                                </span>
                                <span className="font-bold text-[#ff8fb0] tabular-nums shrink-0">
                                  ৳{(it.price * it.quantity).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                          <div className="text-xs text-[#aaa]">
                            <span>{ord.date}</span>
                            <span className="mx-1.5">·</span>
                            <b className="text-white text-sm tabular-nums">{ord.amount}</b>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleChangeOrderStatus(ord, 'Confirmed');
                            }}
                            className="px-4 py-2 rounded-[10px] bg-[#ff4d7e] hover:bg-[#ff3b70] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-sm"
                          >
                            <Check className="w-4 h-4 stroke-[2.5]" />
                            <span>Confirm</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {page === 'students' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-white">Order Student List</h1>
                  <span className="text-sm font-bold text-[#ff8fb0] tabular-nums">
                    {orderStudents.length} {orderStudents.length === 1 ? 'student' : 'students'}
                  </span>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#aaa] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search student name, phone, or address..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-[12px] border border-[#444] bg-[#24244a] text-white placeholder:text-[#888] text-sm focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>

                {filteredStudents.length === 0 ? (
                  <div className="bg-[#24244a] rounded-[15px] p-8 text-center">
                    <Users className="w-9 h-9 text-[#ff8fb0] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">No student orders found</p>
                    <p className="text-xs text-[#aaa] mt-1">
                      Students who place an order will be listed here with their phone and address.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredStudents.map((stu) => (
                      <div
                        key={stu.key}
                        className="bg-[#24244a] rounded-[15px] p-4 space-y-2 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-[#1a1a2e] border border-[#ff6b9d]/50 flex items-center justify-center text-[#ff8fb0] shrink-0">
                              <User className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <b className="block text-sm sm:text-base font-bold text-white truncate">
                                {stu.name}
                              </b>
                              {stu.studentId && (
                                <span className="block text-[11px] text-[#aaa] tabular-nums">
                                  ID: {stu.studentId}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#ffd93d] tabular-nums shrink-0">
                            {stu.orderCount} {stu.orderCount === 1 ? 'order' : 'orders'}
                          </span>
                        </div>

                        <div className="bg-[#1a1a2e] rounded-[10px] p-3 space-y-1.5 text-xs">
                          <div className="flex items-center gap-2 text-white">
                            <Phone className="w-3.5 h-3.5 text-[#7dff9a] shrink-0" />
                            <span className="font-semibold tabular-nums">
                              {stu.phone || 'Not provided'}
                            </span>
                          </div>
                          <div className="flex items-start gap-2 text-[#ddd]">
                            <MapPin className="w-3.5 h-3.5 text-[#ff8fb0] shrink-0 mt-0.5" />
                            <span>{stu.address || 'Not provided'}</span>
                          </div>
                        </div>

                        <div className="text-[11px] text-[#aaa] flex items-center justify-between">
                          <span>Last order: {stu.lastOrderId}</span>
                          <span className="text-[#ff8fb0] font-bold tabular-nums">
                            {stu.lastAmount} · {stu.lastOrderDate}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {page === 'product_list' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-white">Product List</h1>
                    <p className="text-xs text-[#ccc] mt-0.5 tabular-nums">
                      All products ({products.length}) · Live ({liveProductsCount})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddPage}
                    className="px-4 py-2 rounded-full bg-[#ff4d7e] hover:bg-[#ff3b70] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Product</span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#aaa] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search all products..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-[12px] border border-[#444] bg-[#24244a] text-white placeholder:text-[#888] text-sm focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>

                {filteredAllProducts.length === 0 ? (
                  <div className="bg-[#24244a] rounded-[15px] p-8 text-center">
                    <Layers className="w-9 h-9 text-[#ff8fb0] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">
                      {products.length === 0
                        ? 'No Products Yet - New Original Products Coming Soon'
                        : 'No matching products'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredAllProducts.map((p) => {
                      const isImgBroken = failedImages[p.id] || !p.image;
                      const catLabel =
                        BHITORER_CATEGORY_MAP[p.category]?.label || 'Jamar / T-Shirt';
                      return (
                        <div
                          key={p.id}
                          className={`bg-[#24244a] p-3 rounded-[15px] flex items-center gap-3 shadow-sm ${
                            p.isVisible === false ? 'opacity-75 border border-white/10' : ''
                          }`}
                        >
                          {!isImgBroken ? (
                            <img
                              src={p.image}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [p.id]: true }))
                              }
                              className="w-[66px] h-[66px] rounded-[10px] object-cover shrink-0 bg-[#1a1a2e]"
                            />
                          ) : (
                            <div className="w-[66px] h-[66px] rounded-[10px] bg-[#1a1a2e] border border-[#444] flex items-center justify-center text-[#ff8fb0] shrink-0">
                              <ImageIcon className="w-6 h-6" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <b className="block text-sm font-bold text-white truncate">
                              {p.name}
                            </b>
                            <div className="flex items-center gap-2 mt-0.5 text-xs tabular-nums">
                              <span className="text-[#aaa] line-through">
                                {p.oldPrice || p.regularPrice}
                              </span>
                              <span className="text-[#ff8fb0] font-bold">
                                Member {p.memberPrice}
                              </span>
                              {p.discountPercent > 0 && (
                                <span className="text-[#ffd93d] font-semibold">
                                  {p.discountPercent}% OFF
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#ccc] mt-0.5 truncate">
                              {catLabel} · Stock {p.stock || '40'} ·{' '}
                              <span
                                className={
                                  p.isVisible !== false ? 'text-[#7dff9a] font-semibold' : 'text-rose-300 font-semibold'
                                }
                              >
                                {p.isVisible !== false ? 'Live' : 'Hidden'}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditPage(p)}
                              className="border border-[#ff6b9d] text-[#ff6b9d] hover:bg-[#ff6b9d]/15 px-3 py-1 rounded-[8px] text-xs font-bold transition cursor-pointer whitespace-nowrap"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickToggleProductVisibility(p)}
                              className="border border-[#444] text-[#ddd] hover:border-white/50 px-3 py-1 rounded-[8px] text-[11px] font-semibold transition cursor-pointer whitespace-nowrap"
                            >
                              {p.isVisible !== false ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                playSound('click');
                                setProductToDelete(p);
                              }}
                              className="border border-red-500/70 text-red-400 hover:bg-red-500/20 hover:border-red-400 px-3 py-1 rounded-[8px] text-[11px] font-bold transition cursor-pointer whitespace-nowrap flex items-center justify-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {page === 'dashboard' && (
              <div className="space-y-4 mt-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white">Dashboard</h1>
                  <p className="text-xs text-[#ccc] mt-0.5">
                    Bhitorer Store live overview
                  </p>
                </div>

                {/* 3 STAT CARDS: Total Order, Total Student, Live Products */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigateFromDrawer('new_orders')}
                    className="bg-[#24244a] hover:bg-[#2a2a54] rounded-[15px] p-4 text-left transition cursor-pointer shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#ccc]">Total Order</span>
                      <ShoppingBag className="w-4 h-4 text-[#ff6b9d]" />
                    </div>
                    <div className="text-3xl font-extrabold text-white mt-2 tabular-nums">
                      {orders.length}
                    </div>
                    <div className="text-xs text-[#ff8fb0] font-semibold mt-1 tabular-nums">
                      {newOrderCount} new pending
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavigateFromDrawer('students')}
                    className="bg-[#24244a] hover:bg-[#2a2a54] rounded-[15px] p-4 text-left transition cursor-pointer shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#ccc]">Total Student</span>
                      <Users className="w-4 h-4 text-[#ffd93d]" />
                    </div>
                    <div className="text-3xl font-extrabold text-white mt-2 tabular-nums">
                      {orderStudents.length}
                    </div>
                    <div className="text-xs text-[#ffd93d] font-semibold mt-1">
                      Ordered students
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavigateFromDrawer('product_list')}
                    className="bg-[#24244a] hover:bg-[#2a2a54] rounded-[15px] p-4 text-left transition cursor-pointer shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#ccc]">Live Products</span>
                      <Layers className="w-4 h-4 text-[#7dff9a]" />
                    </div>
                    <div className="text-3xl font-extrabold text-white mt-2 tabular-nums">
                      {liveProductsCount}
                    </div>
                    <div className="text-xs text-[#7dff9a] font-semibold mt-1 tabular-nums">
                      of {products.length} total products
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleNavigateFromDrawer('home')}
                    className="py-3 px-4 rounded-[12px] bg-[#24244a] hover:bg-[#2d2d5b] border border-[#444] text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Home className="w-4 h-4 text-[#ff8fb0]" />
                    <span>Home Page</span>
                  </button>
                  <button
                    type="button"
                    onClick={openAddPage}
                    className="py-3 px-4 rounded-[12px] bg-[#ff4d7e] hover:bg-[#ff3b70] text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Product</span>
                  </button>
                </div>
              </div>
            )}

            {page === 'confirm_orders' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-xl sm:text-2xl font-bold text-white">Confirm Order</h1>
                    <span className="bg-[#1e4d2e] border border-[#7dff9a]/40 text-[#7dff9a] text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums">
                      {confirmedOrdersCount}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-[#7dff9a]">
                    Confirmed Orders
                  </span>
                </div>

                {confirmedOrdersList.length === 0 ? (
                  <div className="bg-[#24244a] rounded-[15px] p-8 text-center">
                    <CheckCircle2 className="w-9 h-9 text-[#7dff9a] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">No confirmed orders yet</p>
                    <p className="text-xs text-[#aaa] mt-1">
                      Confirmed orders from New Order will move here automatically.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {confirmedOrdersList.map((ord) => {
                      const statusLower = String(ord.status || '').trim().toLowerCase();
                      const isReturned =
                        statusLower === 'returned' ||
                        ord.returnStatus === 'Approved' ||
                        ord.commissionCancelled === true;
                      const isDelivered = !isReturned && isBhitorerDeliveredOrder(ord);
                      const isOutForDelivery = !isReturned && statusLower === 'out for delivery';
                      const isReturnRequested =
                        !isReturned &&
                        (statusLower === 'return requested' ||
                          ord.returnStatus === 'Pending Return');

                      return (
                        <div
                          key={`confirm-${ord.orderId || ord.id}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => openOrderDetails(ord, 'confirm_orders')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openOrderDetails(ord, 'confirm_orders');
                            }
                          }}
                          className="bg-[#24244a] hover:bg-[#2a2a54] rounded-[15px] p-4 space-y-2.5 shadow-sm border border-[#7dff9a]/20 hover:border-[#7dff9a]/60 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-[#ffd93d] tabular-nums">
                              {ord.orderId}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {ord.commissionSent && !isReturned && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                                  Sent ✓
                                </span>
                              )}
                              {isReturned ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-rose-500/20 border border-rose-500/40 text-rose-300">
                                  <RotateCcw className="w-3 h-3 shrink-0" />
                                  <span>Returned</span>
                                </span>
                              ) : isReturnRequested ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-orange-500/20 border border-orange-400/50 text-orange-300">
                                  <RotateCcw className="w-3 h-3 shrink-0" />
                                  <span>Return Requested</span>
                                </span>
                              ) : isDelivered ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>Delivered</span>
                                </span>
                              ) : isOutForDelivery ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-[#ffd93d]/15 border border-[#ffd93d]/50 text-[#ffd93d]">
                                  <Truck className="w-3 h-3 shrink-0" />
                                  <span>Out For Delivery</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-[#1e4d2e] border border-[#7dff9a]/50 text-[#7dff9a]">
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                  <span>Confirmed</span>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-sm text-white font-bold">
                            {ord.customer}
                            {ord.studentId ? (
                              <span className="text-xs font-normal text-[#aaa] ml-2">
                                · ID: {ord.studentId}
                              </span>
                            ) : null}
                          </div>

                          <div className="text-xs text-[#ccc] space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-[#ff8fb0] shrink-0" />
                              <span className="tabular-nums">{ord.phone || 'Not provided'}</span>
                            </div>
                            <div className="flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#ff8fb0] shrink-0 mt-0.5" />
                              <span>{ord.address || 'Address not provided'}</span>
                            </div>
                          </div>

                          {ord.items && ord.items.length > 0 && (
                            <div className="bg-[#1a1a2e] rounded-[10px] p-2.5 space-y-1 text-xs text-[#ddd]">
                              {ord.items.map((it, idx) => (
                                <div
                                  key={`${ord.orderId}-it-${idx}`}
                                  className="flex items-center justify-between gap-2"
                                >
                                  <span className="truncate">
                                    {it.name} ({it.size}) × {it.quantity}
                                  </span>
                                  <span className="font-bold text-[#ff8fb0] tabular-nums shrink-0">
                                    ৳{(it.price * it.quantity).toLocaleString()}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-white/10">
                            <div className="text-xs text-[#aaa]">
                              <span>{ord.date}</span>
                              <span className="mx-1.5">·</span>
                              <b className="text-white text-sm tabular-nums">{ord.amount}</b>
                            </div>

                            <span className="text-xs font-bold text-[#ffd93d]">
                              View Details →
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {page === 'order_details' && activeDetailOrder && (() => {
              const ord = activeDetailOrder;
              const statusLower = String(ord.status || '').trim().toLowerCase();
              const isOrderPending = isBhitorerNewOrder(ord);
              const isOrderDelivered = isBhitorerDeliveredOrder(ord);
              const isOrderReturned =
                statusLower === 'returned' ||
                ord.returnStatus === 'Approved' ||
                ord.commissionCancelled === true;
              const isOrderOutForDelivery = !isOrderReturned && statusLower === 'out for delivery';
              const isOrderReturnRequested =
                !isOrderReturned &&
                (statusLower === 'return requested' || ord.returnStatus === 'Pending Return');
              const returnBackLabel =
                orderDetailsReturnPage === 'confirm_orders'
                  ? 'Confirm Order'
                  : orderDetailsReturnPage === 'delivery_orders'
                  ? 'Delivery Order'
                  : orderDetailsReturnPage === 'return_orders'
                  ? 'Return Order'
                  : 'New Order';
              const itemsSubtotal =
                ord.subtotal !== undefined
                  ? ord.subtotal
                  : ord.items && ord.items.length > 0
                  ? ord.items.reduce(
                      (sum, it) =>
                        sum + (Number(it.price) || 0) * Math.max(1, Number(it.quantity) || 1),
                      0
                    )
                  : Number(String(ord.amount || '').replace(/[^0-9.]/g, '')) || 0;
              const deliveryChargeAmt =
                ord.deliveryCharge !== undefined ? Math.max(0, Number(ord.deliveryCharge) || 0) : 0;
              const numericAmount =
                Number(String(ord.amount || '').replace(/[^0-9.]/g, '')) ||
                itemsSubtotal + deliveryChargeAmt;

              const totalCommissionForOrder = getBhitorerOrderCommissionTaka(ord, products);
              const totalCommissionCoins = totalCommissionForOrder * 10;
              const displaySentTaka = ord.commissionSentTaka ?? totalCommissionForOrder;
              const displaySentCoins = ord.commissionSentCoins ?? totalCommissionCoins;
              const displaySentStuId =
                ord.commissionSentToStudentId || ord.studentId || ord.customer || 'Student';

              let formattedOrderDate = ord.date || 'Today';
              if (ord.createdAt) {
                const parsedDt = new Date(ord.createdAt);
                if (!isNaN(parsedDt.getTime())) {
                  formattedOrderDate = parsedDt.toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                }
              }

              const cleanPhoneDial = String(ord.phone || '').replace(/[^+\d]/g, '');

              return (
                <div className="space-y-4 mt-4">
                  {/* Top Back + Title Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setPage(orderDetailsReturnPage);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#24244a] hover:bg-[#2d2d5b] border border-[#444] text-white text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to {returnBackLabel}</span>
                    </button>

                    {isOrderPending ? (
                      <span className="text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Status: Pending
                      </span>
                    ) : isOrderReturned ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-rose-500/20 border border-rose-500/40 text-rose-300">
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span>Status: Returned</span>
                      </span>
                    ) : isOrderReturnRequested ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-orange-500/20 border border-orange-400/50 text-orange-300">
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span>Status: Return Requested</span>
                      </span>
                    ) : isOrderDelivered ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-[#1e4d2e] border border-[#7dff9a]/50 text-[#7dff9a]">
                        <Truck className="w-3 h-3 shrink-0" />
                        <span>Status: Delivered</span>
                      </span>
                    ) : isOrderOutForDelivery ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-[#ffd93d]/15 border border-[#ffd93d]/50 text-[#ffd93d]">
                        <Truck className="w-3 h-3 shrink-0" />
                        <span>Status: Out For Delivery</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-[#1e4d2e] border border-[#7dff9a]/50 text-[#7dff9a]">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Status: Confirmed</span>
                      </span>
                    )}
                  </div>

                  {/* Order Header Summary */}
                  <div className="bg-[#24244a] rounded-[15px] p-4 shadow-sm space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h1 className="text-lg sm:text-xl font-extrabold text-white">Order Details</h1>
                      <span className="text-sm font-extrabold text-[#ffd93d] tabular-nums">
                        {ord.orderId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#ccc]">
                      <span>Order Date: {formattedOrderDate}</span>
                      <span className="text-[#ff8fb0] font-semibold">
                        {ord.items?.length || 1} {(ord.items?.length || 1) === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  </div>

                  {/* Products Card: Image, Name, Size, Quantity, Price */}
                  <div className="bg-[#24244a] rounded-[15px] p-4 space-y-3 shadow-sm">
                    <h2 className="text-sm font-bold text-white">Ordered Products</h2>

                    {ord.items && ord.items.length > 0 ? (
                      <div className="space-y-2.5">
                        {ord.items.map((it, idx) => {
                          const matchedProd = products.find(
                            (p) =>
                              (it.productId && p.id === it.productId) ||
                              p.name.trim().toLowerCase() === it.name.trim().toLowerCase()
                          );
                          const imgSrc =
                            it.image || matchedProd?.images?.[0] || matchedProd?.image || '';
                          const imgKey = `ord-${ord.orderId}-${idx}`;
                          const isBroken = !imgSrc || failedImages[imgKey];

                          return (
                            <div
                              key={`${ord.orderId}-detail-it-${idx}`}
                              className="bg-[#1a1a2e] rounded-[12px] p-3 flex items-center gap-3"
                            >
                              {!isBroken ? (
                                <img
                                  src={imgSrc}
                                  alt={it.name}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                                  }
                                  className="w-16 h-16 rounded-[10px] object-cover shrink-0 bg-[#24244a]"
                                />
                              ) : (
                                <div className="w-16 h-16 rounded-[10px] bg-[#24244a] border border-[#444] flex items-center justify-center text-[#ff8fb0] shrink-0">
                                  <ImageIcon className="w-6 h-6" />
                                </div>
                              )}

                              <div className="min-w-0 flex-1 space-y-1">
                                <b className="block text-sm font-bold text-white truncate">
                                  {it.name}
                                </b>
                                <div className="text-xs text-[#ccc] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                                  <span>Size: <b className="text-[#ffd93d]">{it.size || 'Free Size'}</b></span>
                                  <span>·</span>
                                  <span>Qty: <b className="text-white">{it.quantity}</b></span>
                                  <span>·</span>
                                  <span>Price: <b className="text-white">৳{it.price.toLocaleString()}</b></span>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="text-sm font-extrabold text-[#ff8fb0] tabular-nums">
                                  ৳{(it.price * it.quantity).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="bg-[#1a1a2e] rounded-[12px] p-3 flex items-center gap-3">
                        <div className="w-16 h-16 rounded-[10px] bg-[#24244a] border border-[#444] flex items-center justify-center text-[#ff8fb0] shrink-0">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <b className="block text-sm font-bold text-white">
                            Order {ord.orderId}
                          </b>
                          <p className="text-xs text-[#ccc] mt-0.5 tabular-nums">
                            Size: Free Size · Qty: 1 · Price: {ord.amount}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Student & Delivery Details */}
                  <div className="bg-[#24244a] rounded-[15px] p-4 space-y-3 shadow-sm">
                    <h2 className="text-sm font-bold text-white">Student &amp; Delivery Info</h2>

                    <div className="bg-[#1a1a2e] rounded-[12px] p-3.5 space-y-2.5 text-xs sm:text-sm">
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <span className="text-[#aaa]">Student Name</span>
                        <b className="text-white text-right">{ord.customer || 'Student'}</b>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <span className="text-[#aaa]">Student ID</span>
                        <b className="text-[#ffd93d] tabular-nums text-right">
                          {ord.studentId || 'Not provided'}
                        </b>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <span className="text-[#aaa]">Phone</span>
                        <b className="text-white tabular-nums text-right">
                          {ord.phone || 'Not provided'}
                        </b>
                      </div>

                      <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-2">
                        <span className="text-[#aaa] shrink-0">Full Address</span>
                        <span className="text-white font-semibold text-right break-words">
                          {ord.address || 'Address not provided'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <span className="text-[#aaa]">Order Date</span>
                        <span className="text-white font-semibold tabular-nums text-right">
                          {formattedOrderDate}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#aaa] flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-[#ff8fb0]" />
                          <span>Payment Method</span>
                        </span>
                        <b className="text-[#ff8fb0] text-right">
                          {ord.paymentMethod || 'Cash on Delivery'}
                        </b>
                      </div>
                    </div>
                  </div>

                  {/* Pricing & Commission Card */}
                  <div className="bg-[#24244a] rounded-[15px] p-4 space-y-2.5 shadow-sm">
                    <h2 className="text-sm font-bold text-white">Payment &amp; Commission</h2>

                    <div className="space-y-2 text-xs sm:text-sm">
                      <div className="flex items-center justify-between text-[#ccc]">
                        <span>Product Subtotal</span>
                        <span className="font-semibold text-white tabular-nums">
                          ৳{itemsSubtotal.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[#ccc]">
                        <span className="flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-[#ff8fb0]" />
                          <span>
                            Delivery Charge{ord.deliveryArea ? ` (${ord.deliveryArea})` : ''}
                          </span>
                        </span>
                        <span className="font-semibold text-white tabular-nums">
                          ৳{deliveryChargeAmt.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <b className="text-white text-sm sm:text-base">Total</b>
                        <b className="text-[#ffd93d] text-base sm:text-lg tabular-nums">
                          ৳{numericAmount.toLocaleString()}
                        </b>
                      </div>
                    </div>

                    <div className="bg-[#1e4d2e] border border-[#2f6f46] rounded-[12px] p-3.5 space-y-2 mt-2">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <b className="block text-xs sm:text-sm font-extrabold text-[#7dff9a] tabular-nums leading-snug">
                            Commission - {totalCommissionForOrder.toLocaleString()} Taka +{' '}
                            <span className="text-[#ffd93d]">
                              {totalCommissionCoins.toLocaleString()} Coin
                            </span>
                          </b>
                          {!ord.commissionSent && ord.studentId && (
                            <span className="block text-[11px] text-[#cce8d5]/80 mt-0.5 tabular-nums">
                              Wallet Target: {ord.studentId}
                            </span>
                          )}
                        </div>

                        {ord.commissionSent ? (
                          <button
                            type="button"
                            disabled
                            className="px-4 py-2 rounded-[10px] bg-emerald-500 text-black text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 opacity-95 cursor-not-allowed shadow-sm"
                          >
                            Sent ✓
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isOrderPending || isOrderReturned || isSendingCommission}
                            onClick={() => void handleSendOrderCommission(ord)}
                            className="px-4 py-2 rounded-[10px] bg-[#ffd93d] hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-black text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer shadow-md transition"
                          >
                            {isSendingCommission ? 'Sending...' : 'SEND'}
                          </button>
                        )}
                      </div>

                      {ord.commissionSent && (
                        <p className="text-[11px] font-semibold text-[#cce8d5] pt-1 border-t border-white/15">
                          Sent on {ord.commissionSentDateLabel || formattedOrderDate} to{' '}
                          <span className="text-[#ffd93d] font-bold">{displaySentStuId}</span>
                        </p>
                      )}

                      {ord.commissionDeducted && (
                        <p className="text-[11px] font-bold text-rose-300">
                          Returned • -{displaySentTaka.toLocaleString()} Taka &amp; -
                          {displaySentCoins.toLocaleString()} Coin minus from {displaySentStuId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Area:
                      New Order Details -> Confirm Order + Call Student buttons
                      Confirm Order / Post-Confirm Details -> Delivery + Return full-width buttons */}
                  {isOrderPending && orderDetailsReturnPage === 'new_orders' ? (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <a
                        href={cleanPhoneDial ? `tel:${cleanPhoneDial}` : undefined}
                        onClick={async (e) => {
                          playSound('click');
                          if (!cleanPhoneDial) {
                            e.preventDefault();
                            showToast('Student phone number not provided');
                            return;
                          }
                          try {
                            await navigator.clipboard.writeText(ord.phone);
                          } catch {}
                          showToast(`Calling / Copied: ${ord.phone}`);
                        }}
                        className="py-3.5 px-4 rounded-[12px] bg-[#24244a] hover:bg-[#2d2d5b] border border-[#ff6b9d]/60 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
                      >
                        <Phone className="w-4 h-4 text-[#ff8fb0] shrink-0" />
                        <span>Call Student</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleChangeOrderStatus(ord, 'Confirmed')}
                        className="py-3.5 px-4 rounded-[12px] bg-[#ff4d7e] hover:bg-[#ff3b70] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap shadow-md"
                      >
                        <Check className="w-4 h-4 stroke-[2.5] shrink-0" />
                        <span>Confirm Order</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleSendToDeliveryPage(ord)}
                        className="w-full py-3.5 px-4 rounded-[12px] bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
                      >
                        <Truck className="w-4 h-4 shrink-0" />
                        <span>Delivery</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSendToReturnPage(ord)}
                        className="w-full py-3.5 px-4 rounded-[12px] bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" />
                        <span>Return</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {page === 'commission_count' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-white">Commission Count</h1>
                    <p className="text-xs text-[#ccc] mt-0.5">
                      Student ID, Product Name, Commission Taka & Date
                    </p>
                  </div>
                </div>

                {/* DATE FILTER ON TOP: Today, 1 Day, 2 Day, 3 Day, 7 Day, 1 Month, All + Calendar Icon */}
                <div className="bg-[#24244a] rounded-[15px] p-3 space-y-2.5 shadow-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'today', label: 'Today' },
                        { id: '1d', label: '1 Day' },
                        { id: '2d', label: '2 Day' },
                        { id: '3d', label: '3 Day' },
                        { id: '7d', label: '7 Day' },
                        { id: '1m', label: '1 Month' },
                        { id: 'all', label: 'All' },
                      ] as const
                    ).map((opt) => {
                      const active = commissionFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setCommissionFilter(opt.id);
                          }}
                          className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#ff4d7e] text-white shadow-sm'
                              : 'bg-[#1a1a2e] text-[#ccc] hover:text-white border border-[#444]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}

                    {/* Calendar icon for custom date pick */}
                    <div className="relative inline-flex items-center">
                      <button
                        type="button"
                        aria-label="Pick custom date"
                        onClick={() => {
                          playSound('click');
                          const inputEl = customDateInputRef.current;
                          if (inputEl) {
                            if (typeof inputEl.showPicker === 'function') {
                              try {
                                inputEl.showPicker();
                              } catch {
                                inputEl.click();
                              }
                            } else {
                              inputEl.click();
                            }
                          }
                        }}
                        className={`px-3 py-1.5 rounded-[8px] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                          commissionFilter === 'custom'
                            ? 'bg-[#ffd93d] text-black shadow-sm'
                            : 'bg-[#1a1a2e] text-[#ffd93d] hover:border-[#ffd93d] border border-[#444]'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {commissionFilter === 'custom' && customCommissionDate
                            ? customCommissionDate
                            : 'Date'}
                        </span>
                      </button>
                      <input
                        ref={customDateInputRef}
                        type="date"
                        aria-label="Custom commission date"
                        value={customCommissionDate}
                        onClick={(e) => {
                          playSound('click');
                          try {
                            e.currentTarget.showPicker?.();
                          } catch {}
                        }}
                        onChange={(e) => {
                          const picked = e.target.value;
                          if (picked) {
                            setCustomCommissionDate(picked);
                            setCommissionFilter('custom');
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {/* TOTAL COMMISSION CARD ON TOP: Total Commission = Total Sent - Total Returned */}
                <div className="bg-[#1e4d2e] border border-[#2f6f46] rounded-[15px] p-4 shadow-md space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="block text-xs font-bold text-[#cce8d5]">
                        Net Commission (
                        {commissionFilter === 'today'
                          ? 'Today'
                          : commissionFilter === '1d'
                          ? '1 Day'
                          : commissionFilter === '2d'
                          ? '2 Day'
                          : commissionFilter === '3d'
                          ? '3 Day'
                          : commissionFilter === '7d'
                          ? '7 Day'
                          : commissionFilter === '1m'
                          ? '1 Month'
                          : commissionFilter === 'all'
                          ? 'All History'
                          : customCommissionDate || 'Custom Date'}
                        )
                      </span>
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#7dff9a] mt-1 tabular-nums">
                        {totalCommissionTaka.toLocaleString()} Taka
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="w-10 h-10 rounded-full bg-[#1a1a2e]/60 border border-[#7dff9a]/40 flex items-center justify-center text-[#7dff9a] ml-auto">
                        <Coins className="w-5 h-5" />
                      </div>
                      <span className="block text-xs text-[#cce8d5] font-semibold mt-1.5 tabular-nums">
                        {filteredCommissionEntries.length}{' '}
                        {filteredCommissionEntries.length === 1 ? 'sent record' : 'sent records'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-[#cce8d5]">
                      Total Sent:{' '}
                      <b className="text-[#ffd93d]">{totalSentTaka.toLocaleString()} Taka</b>
                    </span>
                    <span className="text-rose-300">
                      Total Returned:{' '}
                      <b>-{totalReturnedTaka.toLocaleString()} Taka</b>
                    </span>
                  </div>
                </div>

                {/* COMMISSION LIST: Sent entries */}
                {filteredCommissionEntries.length === 0 &&
                filteredReturnedCommissionEntries.length === 0 ? (
                  <div className="bg-[#24244a] rounded-[15px] p-8 text-center">
                    <Coins className="w-9 h-9 text-[#7dff9a] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">No sent commission records found</p>
                    <p className="text-xs text-[#aaa] mt-1">
                      Commissions appear here after clicking SEND on confirmed orders.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredCommissionEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="bg-[#24244a] rounded-[15px] p-3.5 flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-[#ffd93d] tabular-nums">
                              ID: {entry.studentId}
                            </span>
                            <span className="text-[11px] text-[#aaa]">· {entry.orderId}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                              Sent ✓
                            </span>
                          </div>
                          <b className="block text-sm font-bold text-white truncate">
                            {entry.productName}
                          </b>
                          <div className="text-[11px] text-[#ccc]">
                            <span>Sent Date: {entry.dateLabel}</span>
                            <span className="mx-1.5">·</span>
                            <span>{entry.commissionPercent}%</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-sm sm:text-base font-extrabold text-[#7dff9a] tabular-nums">
                            +{entry.commissionTaka.toLocaleString()} Taka
                          </div>
                          <span className="block text-[11px] text-[#ffd93d] mt-0.5 tabular-nums">
                            +{(entry.commissionTaka * 10).toLocaleString()} Coin
                          </span>
                        </div>
                      </div>
                    ))}

                    {filteredReturnedCommissionEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="bg-[#2a1a24] border border-rose-500/35 rounded-[15px] p-3.5 flex items-center justify-between gap-3 shadow-sm"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-[#ffd93d] tabular-nums">
                              ID: {entry.studentId}
                            </span>
                            <span className="text-[11px] text-[#aaa]">· {entry.orderId}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                              Returned Minus
                            </span>
                          </div>
                          <b className="block text-sm font-bold text-white truncate">
                            {entry.productName}
                          </b>
                          <div className="text-[11px] text-[#ccc]">
                            <span>Returned Date: {entry.dateLabel}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-sm sm:text-base font-extrabold text-rose-300 tabular-nums">
                            -{entry.commissionTaka.toLocaleString()} Taka
                          </div>
                          <span className="block text-[11px] text-rose-300/80 mt-0.5 tabular-nums">
                            -{(entry.commissionTaka * 10).toLocaleString()} Coin
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {page === 'delivery_orders' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleBackToMenu}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#121212] hover:bg-[#1e1e1e] border border-[#ffd93d]/40 text-[#ffd93d] text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Menu</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-extrabold text-white">Delivery Order</h1>
                    <span className="bg-[#1e4d2e] border border-[#7dff9a]/50 text-[#7dff9a] text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums">
                      {pendingDeliveryCount}
                    </span>
                  </div>
                </div>

                {/* Top Filter Bar: All / Pending Delivery / Delivered */}
                <div className="bg-[#121212] border border-[#ffd93d]/25 rounded-[15px] p-2.5 flex flex-wrap items-center gap-2 shadow-sm">
                  {(
                    [
                      { id: 'all', label: 'All', count: allDeliveryOrdersList.length },
                      {
                        id: 'pending_delivery',
                        label: 'Pending Delivery',
                        count: pendingDeliveryOrdersList.length,
                      },
                      {
                        id: 'delivered',
                        label: 'Delivered',
                        count: deliveredOrdersList.length,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = deliveryFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setDeliveryFilter(tab.id);
                        }}
                        className={`px-3 py-1.5 rounded-[10px] text-xs font-extrabold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                          active
                            ? tab.id === 'delivered'
                              ? 'bg-emerald-500 text-black shadow-sm'
                              : 'bg-[#ffd93d] text-black shadow-sm'
                            : 'bg-[#1c1c1c] text-gray-300 hover:text-white border border-gray-800'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                            active ? 'bg-black/20 text-black' : 'bg-black/50 text-[#ffd93d]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {filteredDeliveryOrders.length === 0 ? (
                  <div className="bg-[#121212] border border-gray-800 rounded-[15px] p-8 text-center">
                    <Truck className="w-9 h-9 text-[#ffd93d] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">
                      {deliveryFilter === 'delivered'
                        ? 'No delivered orders yet'
                        : 'No orders pending delivery'}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {deliveryFilter === 'delivered'
                        ? 'Orders marked as Delivered will appear here.'
                        : 'Confirmed orders ready for delivery will appear here automatically.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredDeliveryOrders.map((ord) => {
                      const isDelivered = isBhitorerDeliveredOrder(ord);
                      const firstItem = ord.items?.[0];
                      const matchedProd = firstItem
                        ? products.find(
                            (p) =>
                              (firstItem.productId && p.id === firstItem.productId) ||
                              p.name.trim().toLowerCase() === firstItem.name.trim().toLowerCase()
                          )
                        : undefined;
                      const prodImage =
                        firstItem?.image || matchedProd?.images?.[0] || matchedProd?.image || '';
                      const imgKey = `deliv-${ord.orderId || ord.id}`;
                      const isBroken = !prodImage || failedImages[imgKey];
                      const productNameDisplay =
                        ord.items && ord.items.length > 0
                          ? ord.items.map((it) => `${it.name}${it.quantity > 1 ? ` × ${it.quantity}` : ''}`).join(', ')
                          : `Order ${ord.orderId}`;
                      const commissionTaka = getBhitorerOrderCommissionTaka(ord, products);
                      const locationDisplay = [ord.address, ord.deliveryArea]
                        .filter(Boolean)
                        .join(' · ');

                      return (
                        <div
                          key={`deliv-card-${ord.orderId || ord.id}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => openOrderDetails(ord, 'delivery_orders')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openOrderDetails(ord, 'delivery_orders');
                            }
                          }}
                          className={`bg-[#121212] hover:bg-[#181818] rounded-[15px] p-4 space-y-3 shadow-md border transition cursor-pointer ${
                            isDelivered
                              ? 'border-emerald-500/40 hover:border-emerald-400/70'
                              : 'border-[#ffd93d]/35 hover:border-[#ffd93d]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-[#ffd93d] font-mono tabular-nums">
                              {ord.orderId}
                            </span>
                            {isDelivered ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Delivered</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-[#ffd93d]/15 border border-[#ffd93d]/45 text-[#ffd93d]">
                                <Truck className="w-3.5 h-3.5 shrink-0" />
                                <span>Pending Delivery</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-start gap-3 bg-[#0a0a0a] border border-gray-800 rounded-[12px] p-2.5">
                            {!isBroken ? (
                              <img
                                src={prodImage}
                                alt={productNameDisplay}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                                }
                                className="w-16 h-16 rounded-[10px] object-contain bg-black border border-gray-800 shrink-0"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-[10px] bg-black border border-gray-800 flex items-center justify-center text-[#ffd93d] shrink-0">
                                <ImageIcon className="w-6 h-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1">
                              <b className="block text-sm font-extrabold text-white truncate">
                                {productNameDisplay}
                              </b>
                              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                                <span className="text-[#ffd93d] font-extrabold font-mono">
                                  Price: {ord.amount}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold font-mono">
                                  Commission: {commissionTaka.toLocaleString()} Taka
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-xs text-gray-300 space-y-1.5 bg-[#0a0a0a]/80 rounded-[10px] p-3 border border-gray-800/80">
                            <div className="flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-[#ffd93d] shrink-0" />
                              <span className="text-gray-400">Customer:</span>
                              <b className="text-white">{ord.customer}</b>
                            </div>
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="text-gray-400">Phone:</span>
                              <b className="text-white font-mono tabular-nums">
                                {ord.phone || 'Not provided'}
                              </b>
                            </div>
                            <div className="flex items-start gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#ffd93d] shrink-0 mt-0.5" />
                              <span className="text-gray-400 shrink-0">Location:</span>
                              <span className="text-white font-semibold">
                                {locationDisplay || 'Address not provided'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-800">
                            <span className="text-[11px] text-gray-400 font-mono">
                              {ord.date}
                            </span>

                            {!isDelivered ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleMarkAsDelivered(ord);
                                }}
                                className="px-4 py-2 rounded-[10px] bg-emerald-500 hover:bg-emerald-400 text-black text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-md"
                              >
                                <Check className="w-4 h-4 stroke-[2.6]" />
                                <span>Mark As Delivered</span>
                              </button>
                            ) : (
                              <span className="text-xs font-extrabold text-emerald-400 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Order Delivered</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {page === 'return_orders' && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleBackToMenu}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#121212] hover:bg-[#1e1e1e] border border-[#ffd93d]/40 text-[#ffd93d] text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Menu</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-extrabold text-white">Return Order</h1>
                    <span className="bg-[#2b2410] border border-[#ffd93d]/50 text-[#ffd93d] text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums">
                      {pendingReturnCount}
                    </span>
                  </div>
                </div>

                {/* Top Filter Bar: All / Pending Return / Approved / Rejected */}
                <div className="bg-[#121212] border border-[#ffd93d]/25 rounded-[15px] p-2.5 flex flex-wrap items-center gap-1.5 shadow-sm">
                  {(
                    [
                      { id: 'all', label: 'All', count: allReturnOrdersList.length },
                      {
                        id: 'pending_return',
                        label: 'Pending Return',
                        count: pendingReturnOrdersList.length,
                      },
                      {
                        id: 'approved',
                        label: 'Approved',
                        count: approvedReturnOrdersList.length,
                      },
                      {
                        id: 'rejected',
                        label: 'Rejected',
                        count: rejectedReturnOrdersList.length,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = returnFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setReturnFilter(tab.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-[10px] text-xs font-extrabold transition cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                          active
                            ? tab.id === 'approved'
                              ? 'bg-emerald-500 text-black shadow-sm'
                              : tab.id === 'rejected'
                              ? 'bg-rose-500 text-white shadow-sm'
                              : 'bg-[#ffd93d] text-black shadow-sm'
                            : 'bg-[#1c1c1c] text-gray-300 hover:text-white border border-gray-800'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                            active ? 'bg-black/20 text-current' : 'bg-black/50 text-[#ffd93d]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {filteredReturnOrders.length === 0 ? (
                  <div className="bg-[#121212] border border-gray-800 rounded-[15px] p-8 text-center">
                    <RotateCcw className="w-9 h-9 text-[#ffd93d] mx-auto mb-2 opacity-80" />
                    <p className="text-sm font-bold text-white">No return orders found</p>
                    <p className="text-xs text-gray-400 mt-1">
                      When customers request to return a delivered order, it will appear here with Approve / Reject actions.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredReturnOrders.map((ord) => {
                      const retState = getBhitorerOrderReturnState(ord);
                      const isPendingReturn = retState === 'Pending Return';
                      const isApproved = retState === 'Approved';
                      const firstItem = ord.items?.[0];
                      const matchedProd = firstItem
                        ? products.find(
                            (p) =>
                              (firstItem.productId && p.id === firstItem.productId) ||
                              p.name.trim().toLowerCase() === firstItem.name.trim().toLowerCase()
                          )
                        : undefined;
                      const prodImage =
                        firstItem?.image || matchedProd?.images?.[0] || matchedProd?.image || '';
                      const imgKey = `ret-${ord.orderId || ord.id}`;
                      const isBroken = !prodImage || failedImages[imgKey];
                      const productNameDisplay =
                        ord.items && ord.items.length > 0
                          ? ord.items.map((it) => `${it.name}${it.quantity > 1 ? ` × ${it.quantity}` : ''}`).join(', ')
                          : `Order ${ord.orderId}`;
                      const cancelledCommTaka = getBhitorerOrderCommissionTaka(ord, products);
                      const cancelledCoin = cancelledCommTaka * 10;

                      return (
                        <div
                          key={`ret-card-${ord.orderId || ord.id}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => openOrderDetails(ord, 'return_orders')}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openOrderDetails(ord, 'return_orders');
                            }
                          }}
                          className={`bg-[#121212] hover:bg-[#181818] rounded-[15px] p-4 space-y-3 shadow-md border transition cursor-pointer ${
                            isApproved
                              ? 'border-emerald-500/40'
                              : isPendingReturn
                              ? 'border-[#ffd93d]/45'
                              : 'border-rose-500/35'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-[#ffd93d] font-mono tabular-nums">
                              {ord.orderId}
                            </span>

                            {isPendingReturn ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-[#ffd93d]/15 border border-[#ffd93d]/50 text-[#ffd93d]">
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                <span>Pending Return</span>
                              </span>
                            ) : isApproved ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300">
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                <span>Returned</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/45 text-rose-300">
                                <X className="w-3.5 h-3.5 shrink-0" />
                                <span>Rejected • Delivered</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-start gap-3 bg-[#0a0a0a] border border-gray-800 rounded-[12px] p-2.5">
                            {!isBroken ? (
                              <img
                                src={prodImage}
                                alt={productNameDisplay}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                                }
                                className="w-16 h-16 rounded-[10px] object-contain bg-black border border-gray-800 shrink-0"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-[10px] bg-black border border-gray-800 flex items-center justify-center text-[#ffd93d] shrink-0">
                                <ImageIcon className="w-6 h-6" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1">
                              <b className="block text-sm font-extrabold text-white truncate">
                                {productNameDisplay}
                              </b>
                              <p className="text-xs font-extrabold text-[#ffd93d] font-mono tabular-nums">
                                Price: {ord.amount}
                              </p>
                              {isApproved && (
                                <p className="text-[11px] font-bold text-rose-300 font-mono">
                                  Commission &amp; Coin Cancelled: -{cancelledCommTaka} Taka | -{cancelledCoin} Coin
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-xs text-gray-300 space-y-1.5 bg-[#0a0a0a]/80 rounded-[10px] p-3 border border-gray-800/80">
                            <div className="flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-[#ffd93d] shrink-0" />
                              <span className="text-gray-400">Customer:</span>
                              <b className="text-white">{ord.customer}</b>
                            </div>
                            <div className="flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="text-gray-400">Phone:</span>
                              <b className="text-white font-mono tabular-nums">
                                {ord.phone || 'Not provided'}
                              </b>
                            </div>
                            <div className="flex items-start gap-2 pt-1 border-t border-gray-800/70">
                              <RotateCcw className="w-3.5 h-3.5 text-[#ffd93d] shrink-0 mt-0.5" />
                              <span className="text-gray-400 shrink-0">Return Reason:</span>
                              <span className="text-[#ffd93d] font-semibold">
                                {ord.returnReason || 'Customer requested return'}
                              </span>
                            </div>
                          </div>

                          {isPendingReturn ? (
                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleResolveReturnOrder(ord, 'approve');
                                }}
                                className="py-2.5 px-3 rounded-[10px] bg-emerald-500 hover:bg-emerald-400 text-black text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-md"
                              >
                                <Check className="w-4 h-4 stroke-[2.6]" />
                                <span>Approve Return</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleResolveReturnOrder(ord, 'reject');
                                }}
                                className="py-2.5 px-3 rounded-[10px] bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-md"
                              >
                                <X className="w-4 h-4 stroke-[2.6]" />
                                <span>Reject Return</span>
                              </button>
                            </div>
                          ) : isApproved ? (
                            <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-[10px] px-3 py-2 text-xs font-extrabold text-emerald-300 text-center">
                              Status: Returned • Commission (-{cancelledCommTaka} Taka) &amp; Coin (-{cancelledCoin} Coin) Cancelled
                            </div>
                          ) : (
                            <div className="bg-[#1c1c1c] border border-gray-700 rounded-[10px] px-3 py-2 text-xs font-extrabold text-gray-200 text-center">
                              Return Rejected • Status stays Delivered
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {page === 'offer_gift' && (
              /* PAGE 9 : OFFER & GIFT (2 TABS: 🎉 Offer | 🎁 Gift — Default Tab = Gift) */
              <div className="mt-4 space-y-4">
            <header className="flex items-center justify-between bg-[#0f0f0f] border border-[#ffd93d]/35 px-4 py-3 rounded-[15px] shadow-md">
              <button
                type="button"
                onClick={handleBackToMenu}
                className="flex items-center gap-1.5 text-sm font-bold text-white hover:text-[#ffd93d] transition cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Menu</span>
              </button>

              <b className="text-sm sm:text-base font-extrabold text-[#ffd93d] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#ffd93d]" />
                <span>Offer &amp; Gift</span>
              </b>

              <span className="text-xs font-extrabold text-black bg-[#ffd93d] px-2.5 py-0.5 rounded-full tabular-nums">
                {offerGiftTab === 'gift' ? `${monthlyGiftLeaderboard.length}` : `${offers.length}`}
              </span>
            </header>

            {/* 2 SEPARATE ON / OFF SWITCHES (ADMIN ONLY — INDEPENDENT SYSTEMS) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Switch 1: Offer Banner ON/OFF */}
              <button
                type="button"
                role="switch"
                aria-checked={offerBannerEnabled}
                onClick={() => void handleToggleOfferBanner()}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-[14px] border-2 transition cursor-pointer ${
                  offerBannerEnabled
                    ? 'bg-emerald-950/40 border-emerald-500/65 hover:border-emerald-400'
                    : 'bg-rose-950/35 border-rose-500/65 hover:border-rose-400'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 text-left">
                  <span className="text-base shrink-0">🎉</span>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-sm font-extrabold text-white truncate">
                      Offer Banner:
                    </span>
                    <span className="block text-[10px] text-gray-400 truncate">
                      Home Slider &amp; Offer Page
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black border ${
                      offerBannerEnabled
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-rose-500/20 border-rose-400 text-rose-300'
                    }`}
                  >
                    <span>{offerBannerEnabled ? '🟢 ON' : '🔴 OFF'}</span>
                  </span>
                  <span
                    className={`w-10 h-5 rounded-full p-0.5 transition flex items-center ${
                      offerBannerEnabled
                        ? 'bg-emerald-500 justify-end'
                        : 'bg-rose-500/70 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
                  </span>
                </div>
              </button>

              {/* Switch 2: Gift / Target ON/OFF */}
              <button
                type="button"
                role="switch"
                aria-checked={giftTargetEnabled}
                onClick={() => void handleToggleGiftTarget()}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-[14px] border-2 transition cursor-pointer ${
                  giftTargetEnabled
                    ? 'bg-emerald-950/40 border-emerald-500/65 hover:border-emerald-400'
                    : 'bg-rose-950/35 border-rose-500/65 hover:border-rose-400'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 text-left">
                  <span className="text-base shrink-0">🎁</span>
                  <div className="min-w-0">
                    <span className="block text-xs sm:text-sm font-extrabold text-white truncate">
                      Gift / Target:
                    </span>
                    <span className="block text-[10px] text-gray-400 truncate">
                      Target Page, Nav &amp; Leaderboard
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black border ${
                      giftTargetEnabled
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-rose-500/20 border-rose-400 text-rose-300'
                    }`}
                  >
                    <span>{giftTargetEnabled ? '🟢 ON' : '🔴 OFF'}</span>
                  </span>
                  <span
                    className={`w-10 h-5 rounded-full p-0.5 transition flex items-center ${
                      giftTargetEnabled
                        ? 'bg-emerald-500 justify-end'
                        : 'bg-rose-500/70 justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
                  </span>
                </div>
              </button>
            </div>

            {/* 2 TABS ON TOP: Tab 1 = 🎉 Offer | Tab 2 = 🎁 Gift (Default Tab = Gift) */}
            <div className="grid grid-cols-2 gap-2.5 bg-[#0f0f0f] border border-gray-800 p-1.5 rounded-[14px]">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setOfferGiftTab('offer');
                }}
                className={`py-2.5 px-3 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  offerGiftTab === 'offer'
                    ? 'bg-[#ffd93d] text-black shadow-md'
                    : 'bg-transparent text-gray-300 hover:text-white hover:bg-[#1a1a2e]'
                }`}
              >
                <span>🎉</span>
                <span>Offer</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                    offerGiftTab === 'offer'
                      ? 'bg-black/20 text-black'
                      : 'bg-gray-800 text-[#ffd93d]'
                  }`}
                >
                  {activeOffersCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setOfferGiftTab('gift');
                }}
                className={`py-2.5 px-3 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  offerGiftTab === 'gift'
                    ? 'bg-[#ffd93d] text-black shadow-md'
                    : 'bg-transparent text-gray-300 hover:text-white hover:bg-[#1a1a2e]'
                }`}
              >
                <span>🎁</span>
                <span>Gift</span>
              </button>
            </div>

            {offerGiftTab === 'offer' ? (
              /* TAB 1: OFFER PAGE (Admin Create / Edit / Delete) */
              <div className="space-y-4">
                {!offerBannerEnabled && (
                  <div className="px-3.5 py-2.5 rounded-[12px] bg-rose-950/50 border border-rose-500/45 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
                    <span>
                      🔴 Offer Banner is OFF — Home Offer Slider is hidden &amp; Student Offer Page shows &quot;কোনো Offer নেই&quot;. (Gift / Target is unaffected)
                    </span>
                  </div>
                )}
                {!isOfferFormOpen && (
                  <button
                    type="button"
                    onClick={openCreateOfferForm}
                    className="w-full py-3.5 px-4 rounded-[14px] bg-[#ffd93d] hover:bg-amber-300 text-black text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 transition cursor-pointer shadow-lg"
                  >
                    <Plus className="w-5 h-5 stroke-[2.6]" />
                    <span>+ Create New Offer</span>
                  </button>
                )}

                {isOfferFormOpen && (
                  <form
                    onSubmit={handleSaveOffer}
                    className="bg-[#0f0f0f] border border-[#ffd93d]/45 rounded-[16px] p-4 space-y-3.5 shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
                      <b className="text-sm sm:text-base font-extrabold text-[#ffd93d] flex items-center gap-1.5">
                        <PartyPopper className="w-4 h-4" />
                        <span>{editingOfferId ? 'Edit Offer' : 'Create New Offer'}</span>
                      </b>
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setIsOfferFormOpen(false);
                          setEditingOfferId(null);
                        }}
                        className="w-7 h-7 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {offerFormError && (
                      <div className="px-3 py-2 rounded-lg bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-bold">
                        {offerFormError}
                      </div>
                    )}

                    <div>
                      <label htmlFor="bh-offer-title" className="block text-xs font-bold text-gray-300">
                        Offer Title
                      </label>
                      <input
                        id="bh-offer-title"
                        type="text"
                        value={offerTitle}
                        onChange={(e) => setOfferTitle(e.target.value)}
                        placeholder="Ex: Winter Mega Offer"
                        className="w-full p-2.5 mt-1 rounded-[10px] border border-gray-700 bg-[#1a1a2e] text-white text-sm focus:outline-none focus:border-[#ffd93d]"
                      />
                    </div>

                    <div>
                      <label htmlFor="bh-offer-desc" className="block text-xs font-bold text-gray-300">
                        Offer Description
                      </label>
                      <textarea
                        id="bh-offer-desc"
                        rows={3}
                        value={offerDescription}
                        onChange={(e) => setOfferDescription(e.target.value)}
                        placeholder="Write offer details, bonus rewards, rules..."
                        className="w-full p-2.5 mt-1 rounded-[10px] border border-gray-700 bg-[#1a1a2e] text-white text-sm focus:outline-none focus:border-[#ffd93d] resize-y"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-bold text-gray-300 mb-1.5">
                        Offer Image Upload
                      </span>
                      <input
                        ref={offerImageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleOfferImageSelected}
                        className="hidden"
                      />
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => offerImageInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            offerImageInputRef.current?.click();
                          }
                        }}
                        className="w-full rounded-[12px] border border-dashed border-[#ffd93d]/60 bg-[#1a1a2e]/70 hover:bg-[#1a1a2e] p-3 text-center cursor-pointer transition"
                      >
                        {offerImage ? (
                          <div className="space-y-2">
                            <img
                              src={offerImage}
                              alt="Offer preview"
                              className="w-full max-h-52 object-contain rounded-[10px] bg-black mx-auto"
                            />
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-xs font-bold text-[#ffd93d]">
                                Tap to Change Photo
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOfferImage('');
                                }}
                                className="text-xs font-bold text-rose-400 hover:underline px-2 py-0.5 cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="py-3 flex flex-col items-center gap-1.5 text-gray-300">
                            <Camera className="w-6 h-6 text-[#ffd93d]" />
                            <span className="text-xs font-bold text-white">
                              Upload Offer Banner Photo
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="bh-offer-start" className="block text-xs font-bold text-gray-300">
                          Start Date
                        </label>
                        <input
                          id="bh-offer-start"
                          type="date"
                          value={offerStartDate}
                          onChange={(e) => setOfferStartDate(e.target.value)}
                          className="w-full p-2.5 mt-1 rounded-[10px] border border-gray-700 bg-[#1a1a2e] text-white text-xs sm:text-sm focus:outline-none focus:border-[#ffd93d]"
                        />
                      </div>

                      <div>
                        <label htmlFor="bh-offer-end" className="block text-xs font-bold text-gray-300">
                          End Date
                        </label>
                        <input
                          id="bh-offer-end"
                          type="date"
                          value={offerEndDate}
                          onChange={(e) => setOfferEndDate(e.target.value)}
                          className="w-full p-2.5 mt-1 rounded-[10px] border border-gray-700 bg-[#1a1a2e] text-white text-xs sm:text-sm focus:outline-none focus:border-[#ffd93d]"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-bold text-gray-300 mb-1.5">Offer For</span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['All Students', 'Top Sellers'] as const).map((aud) => (
                          <button
                            key={aud}
                            type="button"
                            onClick={() => {
                              playSound('click');
                              setOfferFor(aud);
                            }}
                            className={`py-2 px-3 rounded-[10px] text-xs font-extrabold border transition cursor-pointer ${
                              offerFor === aud
                                ? 'bg-[#ffd93d] text-black border-[#ffd93d]'
                                : 'bg-[#1a1a2e] text-gray-300 border-gray-700 hover:border-[#ffd93d]/50'
                            }`}
                          >
                            {aud}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setIsOfferFormOpen(false);
                          setEditingOfferId(null);
                        }}
                        className="flex-1 py-2.5 rounded-[10px] bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-bold cursor-pointer transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingOffer}
                        className="flex-1 py-2.5 rounded-[10px] bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-black text-xs sm:text-sm font-extrabold cursor-pointer transition"
                      >
                        {isSavingOffer
                          ? 'Saving...'
                          : editingOfferId
                          ? 'Update Offer'
                          : 'Publish Offer'}
                      </button>
                    </div>
                  </form>
                )}

                {offers.length === 0 ? (
                  <div className="bg-[#0f0f0f] border border-gray-800 rounded-[15px] p-8 text-center space-y-2">
                    <PartyPopper className="w-8 h-8 text-[#ffd93d] mx-auto" />
                    <p className="text-sm font-bold text-white">No Offers Created Yet</p>
                    <p className="text-xs text-gray-400">
                      Click "+ Create New Offer" to publish an offer for students.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {offers.map((offer) => {
                      const expired = isBhitorerOfferExpired(offer);
                      return (
                        <div
                          key={offer.id}
                          className="bg-[#0f0f0f] border border-gray-800 hover:border-[#ffd93d]/45 rounded-[16px] overflow-hidden shadow-lg"
                        >
                          {offer.image && (
                            <div className="w-full bg-black border-b border-gray-800">
                              <img
                                src={offer.image}
                                alt={offer.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-auto max-h-64 object-contain mx-auto block"
                              />
                            </div>
                          )}

                          <div className="p-4 space-y-2.5">
                            <div className="flex items-start justify-between gap-2 flex-wrap">
                              <h3 className="text-base font-extrabold text-white">
                                {offer.title}
                              </h3>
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
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#1a1a2e] border border-gray-700 text-[#ffd93d] font-mono font-bold">
                                <Calendar className="w-3 h-3" />
                                {offer.startDate} → {offer.endDate}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md bg-[#ffd93d]/15 border border-[#ffd93d]/40 text-[#ffd93d] font-bold">
                                For: {offer.offerFor}
                              </span>
                            </div>

                            {offer.description && (
                              <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-line">
                                {offer.description}
                              </p>
                            )}

                            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-gray-800/80">
                              <button
                                type="button"
                                onClick={() => openEditOfferForm(offer)}
                                className="py-2 px-3 rounded-[10px] bg-[#1a1a2e] hover:bg-[#24244a] border border-[#ffd93d]/40 text-[#ffd93d] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleDeleteOffer(offer)}
                                className="py-2 px-3 rounded-[10px] bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/45 text-rose-300 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* TAB 2: GIFT PAGE (Monthly Target Banner + Sorted Student Leaderboard) */
              (() => {
                const adminRewardPoints = getGiftRewardPoints(giftConfig);
                const adminTargetVal = Math.max(1, giftConfig.monthlyTarget);
                const topSale = monthlyGiftLeaderboard[0]?.monthlySold || 0;
                const bannerProgressPct = Math.min(
                  100,
                  Math.round((totalMonthlySoldProducts / adminTargetVal) * 100)
                );

                return (
              <div className="space-y-4">
                {!giftTargetEnabled && (
                  <div className="px-3.5 py-2.5 rounded-[12px] bg-rose-950/50 border border-rose-500/45 text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
                    <span>
                      🔴 Gift / Target is OFF — Target Page, Leaderboard, Gift Reward &amp; Bottom Nav Target are hidden from students. (Offer Banner is unaffected)
                    </span>
                  </div>
                )}
                {/* TOP BIG TARGET & GIFT BANNER */}
                <div className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#1b1506] via-[#0f0f0f] to-[#0c1d13] border-2 border-[#ffd93d]/70 p-4 sm:p-5 shadow-2xl space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#ffd93d]">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>
                          {new Date()
                            .toLocaleDateString('en-US', {
                              month: 'long',
                              year: 'numeric',
                            })
                            .toUpperCase()}{' '}
                          MONTHLY TARGET
                        </span>
                      </span>
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        Target: {adminTargetVal} Products
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playSound('click');
                        setGiftTargetInput(String(giftConfig.monthlyTarget));
                        setGiftPointsInput(String(adminRewardPoints));
                        setGiftTitleInput(giftConfig.giftTitle);
                        setIsEditingGiftConfig((prev) => !prev);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#ffd93d]/15 hover:bg-[#ffd93d]/25 border border-[#ffd93d]/45 text-[#ffd93d] text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer transition"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {isEditingGiftConfig && (
                    <form
                      onSubmit={handleSaveGiftConfig}
                      className="bg-black/80 border border-[#ffd93d]/40 rounded-xl p-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-300">
                            Monthly Target (Products)
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={giftTargetInput}
                            onChange={(e) => setGiftTargetInput(e.target.value)}
                            className="w-full p-2 mt-1 rounded-lg bg-[#1a1a2e] border border-gray-700 text-white text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#ffd93d]">
                            Reward Coin
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={giftPointsInput}
                            onChange={(e) => setGiftPointsInput(e.target.value)}
                            className="w-full p-2 mt-1 rounded-lg bg-[#1a1a2e] border border-[#ffd93d]/50 text-[#ffd93d] text-xs font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-300">
                            Gift Label (Optional)
                          </label>
                          <input
                            type="text"
                            value={giftTitleInput}
                            onChange={(e) => setGiftTitleInput(e.target.value)}
                            placeholder="e.g. 15,000 Coin"
                            className="w-full p-2 mt-1 rounded-lg bg-[#1a1a2e] border border-gray-700 text-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingGiftConfig(false)}
                          className="px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingGiftConfig}
                          className="px-3 py-1.5 rounded-lg bg-[#ffd93d] text-black text-xs font-extrabold cursor-pointer"
                        >
                          {isSavingGiftConfig ? 'Saving...' : 'Save Target & Reward'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Overall Progress Bar: Total Sale / Target */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-emerald-300">
                        Total Sale / Target: {totalMonthlySoldProducts} / {adminTargetVal}
                      </span>
                      <span className="text-[#ffd93d] font-mono tabular-nums">
                        {bannerProgressPct}% (Top Seller: {topSale})
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-black/80 border border-gray-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-[#ffd93d] to-amber-400 transition-all duration-500"
                        style={{ width: `${bannerProgressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* BIG GOLD GIFT BOX - LINKED WITH THIS TARGET */}
                  <div className="rounded-xl bg-gradient-to-br from-[#ffd93d] via-[#f5c438] to-[#eab308] text-black p-4 shadow-lg border border-amber-200 space-y-1.5 text-center">
                    <span className="inline-block text-[11px] font-black uppercase tracking-wider text-black/80">
                      🎁 TARGET REWARD - FOR THIS TARGET
                    </span>
                    <div className="text-2xl sm:text-3xl font-black tracking-tight text-black font-mono tabular-nums">
                      {adminRewardPoints.toLocaleString()} Coin
                    </div>
                    <p className="text-xs font-bold text-black/85">
                      এই {adminTargetVal} Products টার্গেট পূরণ করলেই পাবে {adminRewardPoints.toLocaleString()} Coin
                    </p>
                    <div className="pt-1.5 mt-1 border-t border-black/15 text-xs font-black text-black">
                      Target: {adminTargetVal} Products = Reward: {adminRewardPoints.toLocaleString()} Coin
                    </div>
                  </div>

                  {/* RULE TEXT */}
                  <div className="rounded-xl bg-black/65 border border-[#ffd93d]/35 p-3 space-y-1 text-xs text-gray-200">
                    <p className="font-semibold flex items-start gap-1.5">
                      <span className="text-emerald-400 shrink-0">✓</span>
                      <span>
                        {adminTargetVal} টা Complete করলে{' '}
                        <b className="text-[#ffd93d]">{adminRewardPoints.toLocaleString()} Coin</b>{' '}
                        তোমার Wallet এ Add হবে
                      </span>
                    </p>
                    <p className="font-semibold flex items-start gap-1.5">
                      <span className="text-[#ffd93d] shrink-0">🏆</span>
                      <span>
                        যদি কেউ {adminTargetVal} টা পূরণ করতে না পারে, তাহলে যে 1st হবে, শুধু সে একা এই{' '}
                        <b className="text-[#ffd93d]">{adminRewardPoints.toLocaleString()} Coin</b> পাবে
                      </span>
                    </p>
                  </div>
                </div>

                {/* LEADERBOARD LIST HEADER */}
                <div className="flex items-center justify-between px-1">
                  <b className="text-sm font-extrabold text-white flex items-center gap-2">
                    <span>🏆</span>
                    <span>This Month Student Leaderboard</span>
                  </b>
                  <span className="text-xs font-bold text-[#ffd93d] font-mono">
                    {monthlyGiftLeaderboard.length} Sellers
                  </span>
                </div>

                {/* STUDENT LEADERBOARD CARDS (Sorted High -> Low) */}
                {monthlyGiftLeaderboard.length === 0 ? (
                  <div className="bg-[#0f0f0f] border border-gray-800 rounded-[16px] p-8 text-center space-y-2">
                    <Gift className="w-8 h-8 text-[#ffd93d] mx-auto" />
                    <p className="text-sm font-bold text-white">No Sales Recorded This Month Yet</p>
                    <p className="text-xs text-gray-400">
                      Students who sell products this month will automatically rank here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {monthlyGiftLeaderboard.map((entry) => {
                      const initial = (entry.studentName || entry.studentId || 'S')
                        .charAt(0)
                        .toUpperCase();
                      const photoKey = `lb_${entry.studentKey}`;
                      const showPhoto = Boolean(entry.studentPhoto && !failedImages[photoKey]);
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
                          key={entry.studentKey}
                          className={`rounded-[16px] p-4 shadow-lg space-y-3 border-2 transition ${
                            entry.isFirstPlace
                              ? 'bg-gradient-to-br from-[#1f1907] via-[#121212] to-[#0f1c14] border-[#ffd93d] shadow-[0_0_24px_rgba(255,217,61,0.18)]'
                              : 'bg-[#0f0f0f] border-gray-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {/* Rank + Crown for 1st Place */}
                              <div
                                className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 font-black ${
                                  entry.isFirstPlace
                                    ? 'bg-[#ffd93d] text-black shadow-md'
                                    : 'bg-[#1a1a2e] text-gray-200 border border-gray-700'
                                }`}
                              >
                                {entry.isFirstPlace ? (
                                  <span className="text-base leading-none" title="1st Place">
                                    👑
                                  </span>
                                ) : null}
                                <span className="text-[11px] leading-tight font-mono">
                                  {rankOrdinal}
                                </span>
                              </div>

                              {/* Student Photo / Avatar */}
                              {showPhoto ? (
                                <img
                                  src={entry.studentPhoto}
                                  alt={entry.studentName}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedImages((prev) => ({ ...prev, [photoKey]: true }))
                                  }
                                  className={`w-11 h-11 rounded-full object-cover shrink-0 border-2 ${
                                    entry.isFirstPlace ? 'border-[#ffd93d]' : 'border-gray-700'
                                  }`}
                                />
                              ) : (
                                <div
                                  className={`w-11 h-11 rounded-full flex items-center justify-center font-black text-base shrink-0 border-2 ${
                                    entry.isFirstPlace
                                      ? 'bg-[#ffd93d]/20 border-[#ffd93d] text-[#ffd93d]'
                                      : 'bg-[#24244a] border-gray-700 text-white'
                                  }`}
                                >
                                  {initial}
                                </div>
                              )}

                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {entry.isFirstPlace && (
                                    <span className="text-sm" aria-hidden="true">
                                      👑
                                    </span>
                                  )}
                                  <b className="text-sm sm:text-base font-extrabold text-white truncate">
                                    {entry.studentName}
                                  </b>
                                </div>
                                <span className="block text-xs font-mono text-[#ffd93d] font-bold">
                                  ID: {entry.studentId}
                                </span>
                              </div>
                            </div>

                            {/* Large This Month Sell Count */}
                            <div className="text-right shrink-0">
                              <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                                This Month Sell
                              </span>
                              <b className="text-2xl font-black font-mono text-emerald-400 tabular-nums leading-tight">
                                {entry.monthlySold}
                              </b>
                            </div>
                          </div>

                          {/* Total Count + Progress Bar + Status Badge */}
                          <div className="space-y-1.5 bg-black/60 border border-gray-800/80 rounded-xl p-3">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="text-gray-300 font-bold">
                                Total Count:{' '}
                                <b className="text-white font-mono">{entry.monthlySold}</b> Products
                              </span>
                              <span className="font-mono font-extrabold text-[#ffd93d] tabular-nums">
                                {entry.monthlySold} / {entry.target}
                              </span>
                            </div>

                            <div className="w-full h-2.5 rounded-full bg-gray-900 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  entry.badgeType === 'gift_unlocked'
                                    ? 'bg-emerald-400'
                                    : entry.badgeType === 'top_seller_winner'
                                    ? 'bg-[#ffd93d]'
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
                                    ? 'bg-[#ffd93d]/20 border-[#ffd93d] text-[#ffd93d]'
                                    : 'bg-gray-900 border-gray-700 text-gray-400'
                                }`}
                              >
                                {entry.badgeLabel}
                              </span>

                              <span className="text-[11px] font-mono text-gray-400">
                                {entry.progressPercent}% Completed
                              </span>
                            </div>

                            <div className="text-xs font-extrabold text-[#ffd93d] flex items-center gap-1.5 pt-0.5">
                              <span>🎁</span>
                              <span>Reward: {adminRewardPoints.toLocaleString()} Coin</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
                );
              })()
            )}
          </div>
            )}
          </div>
        ) : (
          /* PAGE 2 : ADD / EDIT PRODUCT */
          <form onSubmit={(e) => handleSaveProduct(e)} className="space-y-4">
            <header className="flex items-center justify-between bg-[#24244a] px-4 py-3 rounded-[15px] shadow-md">
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setPage('home');
                }}
                className="flex items-center gap-1.5 text-sm font-bold text-white hover:text-[#ff8fb0] transition cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <b className="text-sm sm:text-base font-extrabold text-white">
                {editingId ? 'Edit Product' : 'Add Product'}
              </b>

              <span className="w-12 text-right text-xs text-[#ccc]" aria-hidden="true">
                •••
              </span>
            </header>

            {/* 1. TOP UPLOAD PRODUCT PHOTO (Up to 8 photos with Front, Back Side, Side View + Add More) */}
            <div
              role="button"
              tabIndex={0}
              onClick={handleUploadTrigger}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleUploadTrigger();
                }
              }}
              className="w-full rounded-[15px] border-2 border-dashed border-[#ff6b9d]/70 bg-[#24244a] hover:bg-[#2a2a54] p-4 transition cursor-pointer select-none"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />

              <div className="flex flex-col items-center justify-center text-center gap-1">
                <Camera className="w-8 h-8 text-[#ff8fb0]" />
                <p className="text-sm sm:text-base font-bold text-white">
                  Upload Product Photo
                </p>
                <p className="text-xs font-semibold text-[#ff8fb0] tabular-nums">
                  {photos.length}/8 photos selected
                </p>
              </div>

              {photos.length > 0 && (
                <div className="mt-4 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {photos.map((src, idx) => (
                    <div
                      key={`${idx}-${src.slice(0, 24)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="relative aspect-square rounded-[10px] bg-[#1a1a2e] border border-[#ff6b9d]/40 overflow-hidden shadow-sm"
                    >
                      <img
                        src={src}
                        alt={getPhotoSlotLabel(idx)}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#1a1a2e]/90 text-white text-[10px] font-bold">
                        {getPhotoSlotLabel(idx)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${getPhotoSlotLabel(idx)}`}
                        onClick={(e) => handleRemovePhoto(e, idx)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#1a1a2e]/90 hover:bg-rose-600 text-white border border-white/25 flex items-center justify-center cursor-pointer transition"
                      >
                        <X className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    </div>
                  ))}

                  {photos.length < 8 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleUploadTrigger();
                      }}
                      className="aspect-square rounded-[10px] border border-dashed border-[#ff6b9d]/70 bg-[#1a1a2e]/80 hover:bg-[#1a1a2e] flex flex-col items-center justify-center gap-1 text-[#ff8fb0] text-xs font-bold cursor-pointer transition"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Add More</span>
                    </button>
                  )}
                </div>
              )}

              {photos.length === 0 && (
                <div className="mt-3 flex items-center justify-center gap-3 text-[11px] text-[#ccc]">
                  <span>Front</span>
                  <span aria-hidden="true">·</span>
                  <span>Back Side</span>
                  <span aria-hidden="true">·</span>
                  <span>Side View</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#ffd93d] font-semibold">+ Add More (up to 8)</span>
                </div>
              )}
            </div>

            {formError && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs font-semibold">
                {formError}
              </div>
            )}

            {/* PRODUCT DETAILS CARD */}
            <section className="bg-[#24244a] rounded-[15px] p-4 space-y-3 shadow-md">
              <h3 className="text-base font-bold text-white">Product Details</h3>

              <div>
                <label htmlFor="bh-product-name" className="block text-[13px] text-[#ccc]">
                  Product Name
                </label>
                <input
                  id="bh-product-name"
                  type="text"
                  value={productName}
                  onChange={(e) => {
                    setProductName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="e.g. Classic Jamar Jacket"
                  className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white placeholder:text-[#888] text-sm focus:outline-none focus:border-[#ff6b9d]"
                />
              </div>

              <div>
                <label htmlFor="bh-category" className="block text-[13px] text-[#ccc]">
                  Category
                </label>
                <select
                  id="bh-category"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value as BhitorerCategoryId)}
                  className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm focus:outline-none focus:border-[#ff6b9d] cursor-pointer"
                >
                  {BHITORER_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id} className="bg-[#1a1a2e] text-white">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. PRICING GRID: Regular Price, Old Price, Member Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bh-reg-price" className="block text-[13px] text-[#ccc]">
                    Regular Price
                  </label>
                  <input
                    id="bh-reg-price"
                    type="number"
                    min="0"
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(e.target.value)}
                    className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>

                <div>
                  <label htmlFor="bh-old-price" className="block text-[13px] text-[#ccc]">
                    Old Price
                  </label>
                  <input
                    id="bh-old-price"
                    type="number"
                    min="0"
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    placeholder="1200"
                    className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bh-mem-price" className="block text-[13px] text-[#ccc]">
                  Member Price
                </label>
                <input
                  id="bh-mem-price"
                  type="number"
                  min="0"
                  value={memberPrice}
                  onChange={(e) => {
                    setMemberPrice(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                />
              </div>

              <div className="text-[#ffd93d] text-sm font-bold tabular-nums">
                Discount auto {discountPercent}% OFF
              </div>

              {/* STOCK & RATING */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bh-stock" className="block text-[13px] text-[#ccc]">
                    Stock
                  </label>
                  <input
                    id="bh-stock"
                    type="text"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="40"
                    className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>

                <div>
                  <label htmlFor="bh-rating" className="block text-[13px] text-[#ccc]">
                    Rating
                  </label>
                  <input
                    id="bh-rating"
                    type="text"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    placeholder="4.8"
                    className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>
              </div>

              {/* DESCRIPTION */}
              <div>
                <label htmlFor="bh-description" className="block text-[13px] text-[#ccc]">
                  Description
                </label>
                <textarea
                  id="bh-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter product description..."
                  className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white placeholder:text-[#888] text-sm focus:outline-none focus:border-[#ff6b9d] resize-y"
                />
              </div>

              {/* 3. SIZE TYPE BUTTONS: Shirt Size, Pant Size, No Size, Combo Shirt + Pant */}
              <div className="pt-1 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[13px] text-[#ccc]">Size Type</span>
                  <span className="text-xs font-semibold text-[#ffd93d]">
                    {sizeType === 'none'
                      ? 'No Size'
                      : sizeType === 'combo'
                      ? 'Combo Shirt + Pant'
                      : sizeType === 'pant'
                      ? 'Pant Size'
                      : 'Shirt Size'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'shirt', label: 'Shirt Size' },
                      { id: 'pant', label: 'Pant Size' },
                      { id: 'none', label: 'No Size' },
                      { id: 'combo', label: 'Combo Shirt + Pant' },
                    ] as const
                  ).map((opt) => {
                    const active = sizeType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectSizeType(opt.id)}
                        className={`py-2.5 px-3 rounded-[10px] text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#ffd93d] text-black shadow-sm'
                            : 'bg-[#1a1a2e] border border-[#444] text-white hover:border-[#ff6b9d]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {sizeType === 'combo' ? (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <span className="block text-xs text-[#ccc] mb-1.5">Shirt Size</span>
                      <div className="flex flex-wrap gap-2">
                        {BHITORER_SHIRT_SIZES.map((sz) => {
                          const isSelected = selectedSizes.includes(sz);
                          return (
                            <button
                              key={`combo-shirt-${sz}`}
                              type="button"
                              onClick={() => handleToggleSize(sz)}
                              className={`px-3.5 py-1.5 rounded-[8px] text-xs sm:text-sm transition cursor-pointer whitespace-nowrap ${
                                isSelected
                                  ? 'bg-[#ffd93d] text-black font-bold'
                                  : 'bg-[#333] text-white hover:bg-[#444]'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs text-[#ccc] mb-1.5">Pant Size</span>
                      <div className="flex flex-wrap gap-2">
                        {BHITORER_PANT_SIZES.map((sz) => {
                          const isSelected = selectedSizes.includes(sz);
                          return (
                            <button
                              key={`combo-pant-${sz}`}
                              type="button"
                              onClick={() => handleToggleSize(sz)}
                              className={`px-3.5 py-1.5 rounded-[8px] text-xs sm:text-sm transition cursor-pointer whitespace-nowrap ${
                                isSelected
                                  ? 'bg-[#ffd93d] text-black font-bold'
                                  : 'bg-[#333] text-white hover:bg-[#444]'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  sizeType !== 'none' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(sizeType === 'pant' ? BHITORER_PANT_SIZES : BHITORER_SHIRT_SIZES).map(
                        (sz) => {
                          const isSelected = selectedSizes.includes(sz);
                          return (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => handleToggleSize(sz)}
                              className={`px-4 py-2 rounded-[8px] text-xs sm:text-sm transition cursor-pointer whitespace-nowrap ${
                                isSelected
                                  ? 'bg-[#ffd93d] text-black font-bold shadow-sm'
                                  : 'bg-[#333] text-white hover:bg-[#444]'
                              }`}
                            >
                              {sz}
                            </button>
                          );
                        }
                      )}
                    </div>
                  )
                )}
              </div>

              {/* 4. DELIVERY AREAS: Area 1 Name + Charge, Area 2 Name + Charge */}
              <div className="rounded-[12px] bg-[#1a1a2e] border border-[#444] p-3.5 space-y-2.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[#ff8fb0]">
                  Delivery Areas
                </span>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="bh-area1-name" className="block text-xs text-[#ccc]">
                      Area 1 Name
                    </label>
                    <input
                      id="bh-area1-name"
                      type="text"
                      value={area1Name}
                      onChange={(e) => setArea1Name(e.target.value)}
                      placeholder="Chittagong"
                      className="w-full p-2.5 mt-1 rounded-[8px] border border-[#444] bg-[#24244a] text-white text-xs sm:text-sm focus:outline-none focus:border-[#ff6b9d]"
                    />
                  </div>

                  <div>
                    <label htmlFor="bh-area1-charge" className="block text-xs text-[#ccc]">
                      Area 1 Charge (৳)
                    </label>
                    <input
                      id="bh-area1-charge"
                      type="number"
                      min="0"
                      value={area1Charge}
                      onChange={(e) => setArea1Charge(e.target.value)}
                      placeholder="60"
                      className="w-full p-2.5 mt-1 rounded-[8px] border border-[#444] bg-[#24244a] text-white text-xs sm:text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                    />
                  </div>

                  <div>
                    <label htmlFor="bh-area2-name" className="block text-xs text-[#ccc]">
                      Area 2 Name
                    </label>
                    <input
                      id="bh-area2-name"
                      type="text"
                      value={area2Name}
                      onChange={(e) => setArea2Name(e.target.value)}
                      placeholder="Outside Chittagong"
                      className="w-full p-2.5 mt-1 rounded-[8px] border border-[#444] bg-[#24244a] text-white text-xs sm:text-sm focus:outline-none focus:border-[#ff6b9d]"
                    />
                  </div>

                  <div>
                    <label htmlFor="bh-area2-charge" className="block text-xs text-[#ccc]">
                      Area 2 Charge (৳)
                    </label>
                    <input
                      id="bh-area2-charge"
                      type="number"
                      min="0"
                      value={area2Charge}
                      onChange={(e) => setArea2Charge(e.target.value)}
                      placeholder="120"
                      className="w-full p-2.5 mt-1 rounded-[8px] border border-[#444] bg-[#24244a] text-white text-xs sm:text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                    />
                  </div>
                </div>
              </div>

              {/* 5. QUANTITY & STORE STATUS (Visible / Hide Product) */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="bh-quantity" className="block text-[13px] text-[#ccc]">
                    Quantity
                  </label>
                  <input
                    id="bh-quantity"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full p-3 mt-1.5 rounded-[10px] border border-[#444] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#ff6b9d]"
                  />
                </div>

                <div>
                  <span className="block text-[13px] text-[#ccc]">Store Status</span>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('click');
                      setIsVisible((prev) => !prev);
                    }}
                    className={`w-full p-3 mt-1.5 rounded-[10px] border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap ${
                      isVisible
                        ? 'border-[#7dff9a]/60 bg-[#1e4d2e]/70 text-[#7dff9a]'
                        : 'border-rose-400/60 bg-rose-950/60 text-rose-200'
                    }`}
                  >
                    {isVisible ? (
                      <>
                        <Eye className="w-4 h-4 shrink-0" />
                        <span>Visible</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-4 h-4 shrink-0" />
                        <span>Hide Product</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 6. COMMISSION % WITH AUTO YOU EARN CALCULATION */}
              <div className="bg-[#1e4d2e] p-3.5 rounded-[12px] space-y-2">
                <b className="block text-sm text-[#7dff9a] font-bold">Commission</b>

                <div>
                  <label htmlFor="bh-comm-per" className="block text-[13px] text-[#ccc]">
                    Commission %
                  </label>
                  <input
                    id="bh-comm-per"
                    type="number"
                    min="0"
                    max="100"
                    value={commissionPercent}
                    onChange={(e) => setCommissionPercent(e.target.value)}
                    className="w-full p-3 mt-1.5 rounded-[10px] border border-[#2f6f46] bg-[#1a1a2e] text-white text-sm tabular-nums focus:outline-none focus:border-[#7dff9a]"
                  />
                </div>

                <div className="text-sm text-white tabular-nums">
                  You Earn: <b className="text-[#7dff9a]">{earnAmount} Taka</b>
                </div>
                <small className="block text-xs text-[#cce8d5] tabular-nums">
                  Formula: {memNum} x {commNum}% = {earnAmount}
                </small>
              </div>
            </section>

            {/* SAVE & HIDE/SHOW & DELETE ACTIONS */}
            <div className="space-y-3">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-[14px] px-5 rounded-[30px] bg-[#ff6b9d] hover:bg-[#ff568f] disabled:opacity-60 text-white text-[17px] font-bold flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer shadow-lg"
              >
                <Check className="w-5 h-5 stroke-[2.6]" />
                <span>{isSaving ? 'Saving...' : 'Save Product'}</span>
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={(e) => {
                  const nextVis = !isVisible;
                  setIsVisible(nextVis);
                  if (editingId) {
                    void handleSaveProduct(e, nextVis);
                  } else {
                    playSound('click');
                  }
                }}
                className="w-full py-3 px-5 rounded-[30px] bg-[#24244a] hover:bg-[#2d2d5b] border border-[#444] text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {isVisible ? (
                  <>
                    <EyeOff className="w-4 h-4 text-[#ff8fb0]" />
                    <span>Hide Product</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 text-[#7dff9a]" />
                    <span>Show Product (Visible)</span>
                  </>
                )}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={handleDeleteCurrentProduct}
                  className="w-full py-3 px-5 rounded-[30px] bg-transparent border border-rose-500/50 text-rose-300 hover:bg-rose-500/15 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Product</span>
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* RIGHT SIDE DRAWER MENU */}
      {isDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bhitorer Store Menu"
          onClick={() => setIsDrawerOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[2px]"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[82%] max-w-[320px] h-full bg-[#1a1a2e] border-l border-[#363668] shadow-2xl flex flex-col p-4"
          >
            <div className="flex items-center justify-between pb-3.5 border-b border-white/10">
              <div>
                <b className="block text-sm font-extrabold tracking-[1.5px] text-white">
                  GLOBAL FASHION
                </b>
                <span className="block text-[11px] text-[#ff8fb0] font-semibold mt-0.5">
                  Bhitorer Store Menu
                </span>
              </div>

              <button
                type="button"
                aria-label="Close menu"
                onClick={() => {
                  playSound('click');
                  setIsDrawerOpen(false);
                }}
                className="w-9 h-9 rounded-[10px] bg-[#24244a] hover:bg-[#313163] text-white flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-4 space-y-2.5">
              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('new_orders')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'new_orders'
                    ? 'bg-[#ff4d7e] text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PackageCheck className="w-4 h-4 shrink-0 text-[#ffd93d]" />
                  <span className="text-sm font-bold truncate">1. New Order</span>
                </div>
                <span className="bg-rose-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shrink-0 shadow-sm">
                  {newOrderCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('students')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'students'
                    ? 'bg-[#ff4d7e] text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Users className="w-4 h-4 shrink-0 text-[#ff8fb0]" />
                  <span className="text-sm font-bold truncate">2. Order Student List</span>
                </div>
                <span className="text-xs text-[#ccc] font-semibold tabular-nums shrink-0">
                  {orderStudents.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('product_list')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'product_list'
                    ? 'bg-[#ff4d7e] text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Layers className="w-4 h-4 shrink-0 text-[#c86bff]" />
                  <span className="text-sm font-bold truncate">3. Product List</span>
                </div>
                <span className="text-xs text-[#ccc] font-semibold tabular-nums shrink-0">
                  {products.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('dashboard')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'dashboard'
                    ? 'bg-[#ff4d7e] text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BarChart3 className="w-4 h-4 shrink-0 text-[#7dff9a]" />
                  <span className="text-sm font-bold truncate">4. Dashboard</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('confirm_orders')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'confirm_orders'
                    ? 'bg-[#ff4d7e] text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#7dff9a]" />
                  <span className="text-sm font-bold truncate">5. Confirm Order</span>
                </div>
                <span className="bg-[#1e4d2e] border border-[#7dff9a]/40 text-[#7dff9a] text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
                  {confirmedOrdersCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('commission_count')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'commission_count'
                    ? 'bg-[#ff4d7e] text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Coins className="w-4 h-4 shrink-0 text-[#ffd93d]" />
                  <span className="text-sm font-bold truncate">6. Commission Count</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('delivery_orders')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'delivery_orders'
                    ? 'bg-[#1e4d2e] border border-[#7dff9a]/60 text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Truck className="w-4 h-4 shrink-0 text-[#ffd93d]" />
                  <span className="text-sm font-bold truncate">7. Delivery Order</span>
                </div>
                <span className="bg-[#1e4d2e] border border-[#7dff9a]/50 text-[#7dff9a] text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
                  {pendingDeliveryCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('return_orders')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                  page === 'return_orders'
                    ? 'bg-[#1e4d2e] border border-[#ffd93d]/60 text-white'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <RotateCcw className="w-4 h-4 shrink-0 text-[#ffd93d]" />
                  <span className="text-sm font-bold truncate">8. Return Order</span>
                </div>
                <span className="bg-[#2b2410] border border-[#ffd93d]/50 text-[#ffd93d] text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
                  {pendingReturnCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('offer_gift')}
                className={`w-full px-3.5 py-3 rounded-[12px] flex items-center justify-between gap-2 text-left transition cursor-pointer border ${
                  page === 'offer_gift'
                    ? 'bg-[#2b2410] border-[#ffd93d] text-[#ffd93d]'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] border-[#ffd93d]/35 text-[#ffd93d]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Gift className="w-4 h-4 shrink-0 text-[#ffd93d]" />
                  <span className="text-sm font-bold truncate">9. Offer &amp; Gift</span>
                </div>
                <span className="bg-[#ffd93d]/20 border border-[#ffd93d]/50 text-[#ffd93d] text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums shrink-0">
                  {activeOffersCount}
                </span>
              </button>
            </nav>

            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleNavigateFromDrawer('home')}
                className={`w-full py-2.5 px-3.5 rounded-[12px] text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  page === 'home'
                    ? 'bg-[#24244a] text-[#ff8fb0] border border-[#ff6b9d]/50'
                    : 'bg-[#24244a] hover:bg-[#2d2d5b] text-white'
                }`}
              >
                <Home className="w-4 h-4" />
                <span>Bhitorer Store Home</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
