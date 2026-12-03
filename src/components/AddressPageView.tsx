import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, MapPin, Phone, ShoppingBag, ShieldCheck, Truck, User } from 'lucide-react';
import { playSound } from '../lib/sound';
import {
  DeliveryAreasConfig,
  OUTER_STORE_EVENTS,
  getDeliveryAreasConfig,
} from '../lib/outerStoreSync';
import type { StoreProduct } from './ProductStoreHome';

export interface AddressCheckoutItem {
  product: StoreProduct;
  quantity: number;
  size?: string;
}

export interface AddressDetailsPayload {
  customerName: string;
  customerPhone: string;
  address: string;
  areaKey: 'area1' | 'area2';
  deliveryArea: string;
  deliveryCharge: number;
  paymentType: 'Cash on Delivery' | 'Advance Paid';
}

interface AddressPageViewProps {
  items: AddressCheckoutItem[];
  initialData?: Partial<AddressDetailsPayload> | null;
  onBack: () => void;
  onConfirmAddress: (payload: AddressDetailsPayload) => void;
}

export const AddressPageView: React.FC<AddressPageViewProps> = ({
  items,
  initialData,
  onBack,
  onConfirmAddress,
}) => {
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryAreasConfig>(() =>
    getDeliveryAreasConfig()
  );
  const [customerName, setCustomerName] = useState<string>(
    initialData?.customerName && initialData.customerName !== 'Guest Shopper'
      ? initialData.customerName
      : ''
  );
  const [customerPhone, setCustomerPhone] = useState<string>(
    initialData?.customerPhone || ''
  );
  const [address, setAddress] = useState<string>(initialData?.address || '');
  const [areaKey, setAreaKey] = useState<'area1' | 'area2'>(
    initialData?.areaKey || 'area1'
  );
  const [paymentType, setPaymentType] = useState<'Cash on Delivery' | 'Advance Paid'>(
    initialData?.paymentType || 'Cash on Delivery'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const addressRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const syncAreas = () => setDeliveryAreas(getDeliveryAreasConfig());
    window.addEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    window.addEventListener('storage', syncAreas);
    return () => {
      window.removeEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      window.removeEventListener('storage', syncAreas);
    };
  }, []);

  const selectedAreaName =
    areaKey === 'area1' ? deliveryAreas.area1Name : deliveryAreas.area2Name;
  const selectedDeliveryCharge =
    areaKey === 'area1' ? deliveryAreas.area1Charge : deliveryAreas.area2Charge;

  const productSubtotal = items.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0) * Math.max(1, item.quantity || 1),
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    const cleanAddress = address.trim();

    if (!cleanName) {
      playSound('lose');
      setErrorMsg('Please enter your full name');
      nameRef.current?.focus();
      return;
    }
    if (!cleanPhone) {
      playSound('lose');
      setErrorMsg('Please enter your mobile phone number');
      phoneRef.current?.focus();
      return;
    }
    if (!cleanAddress) {
      playSound('lose');
      setErrorMsg('Please enter your full delivery address');
      addressRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    playSound('click');
    onConfirmAddress({
      customerName: cleanName,
      customerPhone: cleanPhone,
      address: cleanAddress,
      areaKey,
      deliveryArea: selectedAreaName,
      deliveryCharge: selectedDeliveryCharge,
      paymentType,
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-[#FFF8E7] text-[#1C241E]">
      {/* TOP BAR */}
      <header className="sticky top-0 z-40 bg-[#FFF8E7]/95 backdrop-blur-md border-b border-[#E9DFC6]">
        <div className="max-w-xl mx-auto px-3.5 sm:px-4 py-3 grid grid-cols-3 items-center">
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label="Back to Product"
              className="w-10 h-10 rounded-xl bg-white border border-[#E6DEC8] hover:border-[#15803D] text-[#1C241E] flex items-center justify-center transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          <span
            className="text-center text-base sm:text-lg font-extrabold tracking-tight text-[#15803D] whitespace-nowrap"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            FUN CLUB
          </span>

          <span className="justify-self-end text-xs sm:text-sm font-bold text-[#64748B] tabular-nums">
            Step 1/3
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-3.5 sm:px-5 pt-4 pb-8 space-y-4">
        <div className="space-y-0.5">
          <h1
            className="text-xl sm:text-2xl font-extrabold text-[#1E293B]"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Delivery Address
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] font-medium">
            Enter your name, phone number &amp; delivery address to confirm your order.
          </p>
        </div>

        {/* COMPACT ORDER ITEMS SUMMARY */}
        <section
          aria-label="Order Summary"
          className="rounded-2xl bg-white border border-[#E6DEC8] p-3.5 space-y-2.5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#F1EAD8] pb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
              Order Items ({items.reduce((s, i) => s + Math.max(1, i.quantity || 1), 0)})
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-[#15803D] tabular-nums">
              Product Price: ৳{productSubtotal.toLocaleString()} (COD)
            </span>
          </div>

          <div className="space-y-2">
            {items.map((entry, idx) => (
              <div
                key={`${entry.product.id}-${entry.size || 'nosize'}-${idx}`}
                className="flex items-center gap-3"
              >
                <div className="w-12 h-12 rounded-xl bg-[#F6EFE0] border border-[#E6DEC8] overflow-hidden shrink-0 flex items-center justify-center">
                  {entry.product.image ? (
                    <img
                      src={entry.product.image}
                      alt={entry.product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ShoppingBag className="w-5 h-5 text-[#15803D]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-extrabold text-[#1E293B] truncate">
                    {entry.product.name}
                  </p>
                  <p className="text-[11px] sm:text-xs font-semibold text-[#475569] tabular-nums">
                    {entry.size ? `Size: ${entry.size} • ` : ''}
                    Qty: {entry.quantity || 1} • ৳
                    {(
                      (Number(entry.product.price) || 0) * Math.max(1, entry.quantity || 1)
                    ).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ADDRESS FORM */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <section className="rounded-2xl bg-white border border-[#E6DEC8] p-4 space-y-3.5 shadow-xs">
            {/* Name */}
            <div className="space-y-1">
              <label
                htmlFor="checkout-customer-name"
                className="block text-xs sm:text-sm font-bold text-[#1E293B]"
              >
                Full Name <span className="text-[#B91C1C]">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={nameRef}
                  id="checkout-customer-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Enter your name"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#FFFDF7] border border-[#CBD5E1] focus:border-[#15803D] focus:outline-none text-sm font-medium text-[#1E293B] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1">
              <label
                htmlFor="checkout-customer-phone"
                className="block text-xs sm:text-sm font-bold text-[#1E293B]"
              >
                Phone Number <span className="text-[#B91C1C]">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={phoneRef}
                  id="checkout-customer-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#FFFDF7] border border-[#CBD5E1] focus:border-[#15803D] focus:outline-none text-sm font-mono font-semibold text-[#1E293B] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1">
              <label
                htmlFor="checkout-customer-address"
                className="block text-xs sm:text-sm font-bold text-[#1E293B]"
              >
                Full Delivery Address <span className="text-[#B91C1C]">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5 pointer-events-none" />
                <textarea
                  ref={addressRef}
                  id="checkout-customer-address"
                  rows={2}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="House, Road, Area, Thana, District..."
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FFFDF7] border border-[#CBD5E1] focus:border-[#15803D] focus:outline-none text-sm font-medium text-[#1E293B] placeholder:text-[#94A3B8] resize-y"
                />
              </div>
            </div>

            {/* Delivery Area Selection (Global Single Source) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#1E293B] flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#15803D]" />
                  <span>Select Delivery Area</span>
                </span>
                <span className="text-xs font-extrabold text-[#15803D] tabular-nums">
                  {selectedDeliveryCharge} Taka
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      key: 'area1',
                      name: deliveryAreas.area1Name,
                      charge: deliveryAreas.area1Charge,
                    },
                    {
                      key: 'area2',
                      name: deliveryAreas.area2Name,
                      charge: deliveryAreas.area2Charge,
                    },
                  ] as const
                ).map((opt) => {
                  const active = areaKey === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        playSound('click');
                        setAreaKey(opt.key);
                      }}
                      className={`rounded-xl border-2 px-3 py-2.5 text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#ECFDF5] border-[#15803D] text-[#14532D] shadow-xs'
                          : 'bg-[#FFF8E7] border-[#E6DEC8] text-[#1E293B] hover:border-[#15803D]'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-extrabold truncate">{opt.name}</div>
                      <div className="text-xs font-bold text-[#15803D] tabular-nums">
                        {opt.charge} Taka
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Select Payment Method: Only 2 boxes (no subtitle) */}
            <div className="space-y-2 pt-1">
              <span className="block text-xs sm:text-sm font-bold text-[#1E293B]">
                Select Payment Method
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { key: 'Cash on Delivery', label: 'Cash on Delivery' },
                    { key: 'Advance Paid', label: 'Advance Payment' },
                  ] as const
                ).map((opt) => {
                  const active = paymentType === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        playSound('click');
                        setPaymentType(opt.key);
                      }}
                      className={`rounded-xl border-2 px-3 py-3 text-center transition cursor-pointer ${
                        active
                          ? 'bg-[#ECFDF5] border-[#15803D] text-[#14532D] shadow-xs'
                          : 'bg-[#FFF8E7] border-[#E6DEC8] text-[#1E293B] hover:border-[#15803D]'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-extrabold truncate">{opt.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ADVANCE DELIVERY INFO */}
          <div className="rounded-xl bg-[#FEF9C3] border border-[#FDE047] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#422006]">
            <ShieldCheck className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <p className="leading-snug font-medium">
              {paymentType === 'Advance Paid' ? (
                <>
                  Next step: Pay Product Price (<strong>৳{productSubtotal.toLocaleString()}</strong>) +{' '}
                  Delivery Charge (<strong>{selectedDeliveryCharge} Taka</strong>) = Total{' '}
                  <strong>{(productSubtotal + selectedDeliveryCharge).toLocaleString()} Taka</strong> in advance.
                </>
              ) : (
                <>
                  Next step: Pay only the advance delivery charge (<strong>{selectedDeliveryCharge} Taka</strong> for{' '}
                  <strong>{selectedAreaName}</strong>) to confirm. Product price{' '}
                  <strong>৳{productSubtotal.toLocaleString()}</strong> is Pay on Delivery (Cash).
                </>
              )}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#B91C1C] text-center"
            >
              {errorMsg}
            </div>
          )}

          {/* CONFIRM ORDER BUTTON -> GOES TO ADVANCE DELIVERY CHARGE PAGE */}
          <button
            type="submit"
            className="w-full py-4 px-6 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white text-base sm:text-lg font-extrabold shadow-md transition cursor-pointer active:scale-[0.99]"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Confirm Order
          </button>
        </form>
      </main>
    </div>
  );
};

export default AddressPageView;
