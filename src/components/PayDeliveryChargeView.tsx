import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Leaf,
  MapPin,
  ShoppingBag,
  X,
} from 'lucide-react';
import { playSound } from '../lib/sound';
import {
  DeliveryAreasConfig,
  OUTER_STORE_EVENTS,
  StorePaymentConfig,
  getDeliveryAreasConfig,
  getStorePaymentConfig,
} from '../lib/outerStoreSync';
import type { AddressCheckoutItem, AddressDetailsPayload } from './AddressPageView';
import type { StoreProduct } from './ProductStoreHome';

export interface AdvancePayConfirmPayload {
  paymentMethod: 'bKash' | 'Nagad';
  trxId: string;
  mobileNumber: string;
  deliveryArea: string;
  deliveryCharge: number;
  screenshotName?: string;
  screenshotDataUrl?: string;
}

interface PayDeliveryChargeViewProps {
  product: StoreProduct;
  items?: AddressCheckoutItem[];
  addressDetails: AddressDetailsPayload;
  size?: string;
  quantity?: number;
  onBack: () => void;
  onConfirmOrder?: (payload: AdvancePayConfirmPayload) => void;
}

export const PayDeliveryChargeView: React.FC<PayDeliveryChargeViewProps> = ({
  product,
  items,
  addressDetails,
  size,
  quantity = 1,
  onBack,
  onConfirmOrder,
}) => {
  const [paymentConfig, setPaymentConfig] = useState<StorePaymentConfig>(() =>
    getStorePaymentConfig()
  );
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryAreasConfig>(() =>
    getDeliveryAreasConfig()
  );
  const [selectedMethod, setSelectedMethod] = useState<'bKash' | 'Nagad'>('bKash');
  const [trxId, setTrxId] = useState('');
  const [mobileNumber, setMobileNumber] = useState<string>(
    addressDetails?.customerPhone || ''
  );
  const [screenshotName, setScreenshotName] = useState<string>('');
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  const [copiedMethod, setCopiedMethod] = useState<'bKash' | 'Nagad' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoToast, setInfoToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trxInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncPay = () => setPaymentConfig(getStorePaymentConfig());
    const syncAreas = () => setDeliveryAreas(getDeliveryAreasConfig());
    const syncAll = () => {
      syncPay();
      syncAreas();
    };
    window.addEventListener(OUTER_STORE_EVENTS.PAYMENT, syncPay);
    window.addEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener(OUTER_STORE_EVENTS.PAYMENT, syncPay);
      window.removeEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const lineItems: AddressCheckoutItem[] =
    items && items.length > 0
      ? items
      : [{ product, quantity: Math.max(1, quantity || 1), size }];

  const areaKey = addressDetails?.areaKey || 'area1';
  const resolvedAreaName =
    areaKey === 'area2'
      ? deliveryAreas.area2Name
      : deliveryAreas.area1Name || addressDetails?.deliveryArea;
  const resolvedDeliveryCharge =
    areaKey === 'area2'
      ? deliveryAreas.area2Charge
      : typeof deliveryAreas.area1Charge === 'number'
      ? deliveryAreas.area1Charge
      : addressDetails?.deliveryCharge;

  const productSubtotal = lineItems.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0) * Math.max(1, item.quantity || 1),
    0
  );
  const isAdvancePayment = addressDetails?.paymentType === 'Advance Paid';
  const totalToPay = isAdvancePayment
    ? productSubtotal + resolvedDeliveryCharge
    : resolvedDeliveryCharge;

  const showToast = (msg: string) => {
    setInfoToast(msg);
    setTimeout(() => setInfoToast(null), 2400);
  };

  const handleCopyNumber = async (method: 'bKash' | 'Nagad', num: string) => {
    if (!num) return;
    playSound('click');
    setSelectedMethod(method);
    try {
      await navigator.clipboard.writeText(num);
    } catch {}
    setCopiedMethod(method);
    showToast(`${method} number copied`);
    setTimeout(() => setCopiedMethod((prev) => (prev === method ? null : prev)), 1800);
  };

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Screenshot file size must be up to 5MB');
      return;
    }
    setErrorMsg(null);
    setScreenshotName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmClick = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTrx = trxId.trim();
    const cleanMobile = mobileNumber.trim();

    if (!cleanTrx) {
      playSound('lose');
      setErrorMsg('Please enter your bKash/Nagad TrxID');
      trxInputRef.current?.focus();
      return;
    }

    if (!cleanMobile) {
      playSound('lose');
      setErrorMsg('Please enter your mobile number');
      mobileInputRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    playSound('coin');

    if (onConfirmOrder) {
      onConfirmOrder({
        paymentMethod: selectedMethod,
        trxId: cleanTrx,
        mobileNumber: cleanMobile,
        deliveryArea: resolvedAreaName,
        deliveryCharge: resolvedDeliveryCharge,
        screenshotName: screenshotName || undefined,
        screenshotDataUrl: screenshotPreview || undefined,
      });
    } else {
      showToast('Order submitted cleanly');
    }
  };

  const extraCount = lineItems.length > 1 ? lineItems.length - 1 : 0;

  return (
    <div className="flex-1 flex flex-col bg-[#FFF8E7] text-[#1C241E]">
      {/* Subtle Feedback Toast */}
      {infoToast && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 px-4 py-2.5 rounded-xl bg-[#15803D] text-[#FFF8E7] text-xs font-semibold shadow-lg flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{infoToast}</span>
        </div>
      )}

      {/* TOP BAR: Back Arrow + FUN CLUB Logo */}
      <header className="sticky top-0 z-40 bg-[#FFF8E7]/95 backdrop-blur-md border-b border-[#E9DFC6]">
        <div className="max-w-xl mx-auto px-3.5 sm:px-4 py-3 grid grid-cols-3 items-center">
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label="Back to Delivery Info"
              className="w-10 h-10 rounded-xl bg-white border border-[#E6DEC8] hover:border-[#15803D] text-[#1C241E] flex items-center justify-center transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 whitespace-nowrap">
            <div className="w-8 h-8 rounded-xl bg-[#15803D] text-[#FFF8E7] flex items-center justify-center shadow-sm shrink-0">
              <Leaf className="w-4 h-4" />
            </div>
            <span
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[#15803D] whitespace-nowrap"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              FUN CLUB
            </span>
          </div>

          <div aria-hidden="true" className="w-10 justify-self-end" />
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-3.5 sm:px-5 pt-4 pb-8 space-y-4">
        {/* Title Row */}
        <div className="flex items-baseline justify-between gap-2">
          <h1
            className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Pay Delivery Charge
          </h1>
          <span className="text-sm sm:text-base font-bold text-[#475569] tabular-nums shrink-0">
            3/3
          </span>
        </div>

        {/* Product Summary Card */}
        <section
          aria-label="Product Delivery Summary"
          className="rounded-2xl bg-white border border-[#E6DEC8] p-3 flex items-center gap-3.5 shadow-xs"
        >
          <div className="w-14 h-14 rounded-xl bg-[#F6EFE0] border border-[#E6DEC8] overflow-hidden shrink-0 flex items-center justify-center">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <ShoppingBag className="w-6 h-6 text-[#15803D]" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E293B] truncate">
              {product.name}
              {extraCount > 0 ? ` + ${extraCount} more` : ''}
            </h2>
            {isAdvancePayment ? (
              <div className="text-xs sm:text-sm font-semibold text-[#475569] space-y-0.5 tabular-nums pt-0.5">
                <div>Product Price: {productSubtotal} Taka</div>
                <div>Delivery Charge: {resolvedDeliveryCharge} Taka</div>
                <div className="font-extrabold text-[#15803D]">
                  Total to Pay: {totalToPay} Taka
                </div>
              </div>
            ) : (
              <p className="text-xs sm:text-sm font-semibold text-[#475569] flex items-center gap-1 flex-wrap tabular-nums">
                <span>
                  Delivery Charge • {resolvedDeliveryCharge} Taka • {resolvedAreaName}
                </span>
                <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              </p>
            )}
          </div>
        </section>

        {/* Step 1: Send Money to bKash Personal Number */}
        <section
          onClick={() => setSelectedMethod('bKash')}
          className={`rounded-2xl bg-[#EFF6FF] border-2 p-4 flex items-center justify-between gap-3 shadow-xs transition cursor-pointer ${
            selectedMethod === 'bKash' ? 'border-[#3B82F6]' : 'border-[#BFDBFE]'
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <span className="block text-base sm:text-lg font-extrabold text-[#1D4ED8]">
              Step 1
            </span>
            <p className="text-xs sm:text-sm font-semibold text-[#1E293B]">
              Send Money to bKash Personal Number
            </p>
            <strong className="block text-lg sm:text-xl font-extrabold font-mono text-[#0F172A] tabular-nums pt-0.5">
              {paymentConfig.bkash}
            </strong>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopyNumber('bKash', paymentConfig.bkash);
            }}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#BFDBFE] text-[#1D4ED8] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer active:scale-95"
          >
            {copiedMethod === 'bKash' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </section>

        {/* Step 2: Or Nagad Personal Number */}
        <section
          onClick={() => setSelectedMethod('Nagad')}
          className={`rounded-2xl bg-[#FAF5FF] border-2 p-4 flex items-center justify-between gap-3 shadow-xs transition cursor-pointer ${
            selectedMethod === 'Nagad' ? 'border-[#9333EA]' : 'border-[#E9D5FF]'
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <span className="block text-base sm:text-lg font-extrabold text-[#7E22CE]">
              Step 2
            </span>
            <p className="text-xs sm:text-sm font-semibold text-[#1E293B]">
              Or Nagad Personal Number
            </p>
            <strong className="block text-lg sm:text-xl font-extrabold font-mono text-[#0F172A] tabular-nums pt-0.5">
              {paymentConfig.nagad}
            </strong>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopyNumber('Nagad', paymentConfig.nagad);
            }}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#E9D5FF] text-[#7E22CE] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer active:scale-95"
          >
            {copiedMethod === 'Nagad' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </section>

        {/* Note Banner */}
        <div className="rounded-xl bg-[#FEF3C7] border border-[#FDE68A] px-3.5 py-2.5 flex items-center justify-center gap-2 text-center">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
          <p className="text-xs sm:text-sm font-bold text-[#451A03]">
            Note: Send Money only, do not use Cash Out.
          </p>
        </div>

        {/* Form: TrxID, Screenshot, Mobile Number, Confirm Order */}
        <form onSubmit={handleConfirmClick} className="space-y-4" noValidate>
          {/* Transaction ID / TrxID */}
          <div className="space-y-1.5">
            <label
              htmlFor="store-payment-trxid"
              className="block text-sm font-bold text-[#1E293B]"
            >
              Transaction ID / TrxID
            </label>
            <input
              ref={trxInputRef}
              id="store-payment-trxid"
              type="text"
              value={trxId}
              onChange={(e) => {
                setTrxId(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Enter your bKash/Nagad TrxID"
              className="w-full h-12 px-4 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#15803D] focus:outline-none text-sm font-mono font-semibold text-[#1E293B] placeholder:text-[#94A3B8] shadow-xs"
            />
          </div>

          {/* Upload Screenshot */}
          <div className="space-y-1.5">
            <span className="block text-sm font-bold text-[#1E293B] text-center">
              Upload Screenshot
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/*"
              onChange={handleScreenshotChange}
              className="hidden"
            />
            {!screenshotPreview ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl bg-white hover:bg-[#F8FAFC] border-2 border-dashed border-[#CBD5E1] hover:border-[#15803D] py-5 px-4 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition shadow-xs"
              >
                <Camera className="w-7 h-7 text-[#64748B]" />
                <span className="text-sm font-bold text-[#1E293B]">
                  Tap to upload payment screenshot
                </span>
                <span className="text-xs text-[#64748B]">PNG, JPG up to 5MB</span>
              </button>
            ) : (
              <div className="rounded-2xl bg-white border-2 border-[#15803D] p-3 flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={screenshotPreview}
                    alt="Payment screenshot preview"
                    className="w-12 h-12 rounded-xl object-cover border border-[#E5E7EB] shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-bold text-[#15803D] truncate">
                    {screenshotName || 'Screenshot attached'}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Remove screenshot"
                  onClick={() => {
                    setScreenshotPreview('');
                    setScreenshotName('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Your Mobile Number */}
          <div className="space-y-1.5">
            <label
              htmlFor="store-payment-mobile"
              className="block text-sm font-bold text-[#1E293B]"
            >
              Your Mobile Number
            </label>
            <input
              ref={mobileInputRef}
              id="store-payment-mobile"
              type="tel"
              value={mobileNumber}
              onChange={(e) => {
                setMobileNumber(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="+880 1XXXXXXXX"
              className="w-full h-12 px-4 rounded-xl bg-white border border-[#CBD5E1] focus:border-[#15803D] focus:outline-none text-sm font-mono font-semibold text-[#1E293B] placeholder:text-[#94A3B8] shadow-xs"
            />
          </div>

          {/* Validation Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#B91C1C] text-center"
            >
              {errorMsg}
            </div>
          )}

          {/* Confirm Order Button -> Goes to Existing Orders Page */}
          <button
            type="submit"
            className="w-full py-4 px-6 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-base sm:text-lg font-extrabold shadow-md transition cursor-pointer active:scale-[0.99]"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Confirm Order
          </button>
        </form>
      </main>
    </div>
  );
};

export default PayDeliveryChargeView;
