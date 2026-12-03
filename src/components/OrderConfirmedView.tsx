import React, { useEffect, useState } from 'react';
import { Check, Info, Sparkles, X, PhoneCall, PackageCheck, Truck, CheckCircle2 } from 'lucide-react';
import { playSound } from '../lib/sound';
import { OUTER_STORE_EVENTS, getDeliveryAreasConfig } from '../lib/outerStoreSync';
import type { AddressCheckoutItem } from './AddressPageView';
import type { StoreProduct } from './ProductStoreHome';

export interface ConfirmedOrderData {
  orderId: string;
  product: StoreProduct;
  items?: AddressCheckoutItem[];
  size?: string;
  quantity?: number;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  deliveryArea?: string;
  deliveryCharge?: number;
  paymentMethod?: 'bKash' | 'Nagad';
  paymentType?: 'Advance Paid' | 'Cash on Delivery';
  trxId: string;
  mobileNumber: string;
}

interface OrderConfirmedViewProps {
  order: ConfirmedOrderData;
  onBackToHome: () => void;
  onTrackOrder?: () => void;
}

export const OrderConfirmedView: React.FC<OrderConfirmedViewProps> = ({
  order,
  onBackToHome,
  onTrackOrder,
}) => {
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [defaultAreas, setDefaultAreas] = useState(() => getDeliveryAreasConfig());

  useEffect(() => {
    const syncAreas = () => setDefaultAreas(getDeliveryAreasConfig());
    window.addEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    window.addEventListener('storage', syncAreas);
    return () => {
      window.removeEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      window.removeEventListener('storage', syncAreas);
    };
  }, []);

  const deliveryAreaName = order.deliveryArea || defaultAreas.area1Name;
  const deliveryChargeAmount =
    typeof order.deliveryCharge === 'number'
      ? order.deliveryCharge
      : defaultAreas.area1Charge;
  const paymentMethodLabel = order.paymentMethod || 'bKash';

  const lineItems: AddressCheckoutItem[] =
    order.items && order.items.length > 0
      ? order.items
      : [
          {
            product: order.product,
            quantity: Math.max(1, order.quantity || 1),
            size: order.size,
          },
        ];

  const productSubtotal = lineItems.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0) * Math.max(1, item.quantity || 1),
    0
  );

  const displayProductTitle =
    order.product.id === 'argan-oil'
      ? 'Argan Oil 50ml Hair Treatment'
      : order.product.name;

  return (
    <div className="flex-1 flex flex-col bg-[#F4F6F5] text-[#1E293B]">
      <div className="max-w-xl w-full mx-auto px-4 pt-3 pb-6 space-y-5">
        {/* TOP HEADER */}
        <header className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_16px_rgba(15,23,42,0.06)] px-4 py-3.5 grid grid-cols-3 items-center">
          <div aria-hidden="true" />

          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
            <Sparkles
              className="w-6 h-6 text-[#0C9A4B] fill-[#0C9A4B] shrink-0"
              aria-hidden="true"
            />
            <span
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1E293B] whitespace-nowrap"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              FUN CLUB
            </span>
          </div>

          <span className="justify-self-end text-xs sm:text-sm font-bold text-[#0C9A4B] tabular-nums">
            Success
          </span>
        </header>

        {/* CENTER CONFIRMATION HERO */}
        <section aria-label="Order Confirmation" className="text-center pt-2 pb-1 space-y-2.5">
          <div className="w-20 h-20 rounded-full bg-[#0C9A4B] mx-auto flex items-center justify-center shadow-[0_8px_22px_rgba(12,154,75,0.28)]">
            <Check className="w-10 h-10 text-white" strokeWidth={3.2} />
          </div>

          <div className="pt-1 space-y-1">
            <h1
              className="text-2xl sm:text-[28px] font-extrabold text-[#1E293B] tracking-tight leading-tight"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Order Received! We will call you to confirm.
            </h1>
            <p
              className="text-lg sm:text-xl font-bold text-[#0C9A4B] leading-snug"
              style={{ fontFamily: "'Hind Siliguri', sans-serif" }}
            >
              অর্ডার রিসিভ হয়েছে! কনফার্ম করতে আমরা আপনাকে কল করবো।
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-[#0C9A4B] shadow-xs">
            <span className="text-xs sm:text-sm font-bold text-[#64748B]">Order Number:</span>
            <strong className="text-base sm:text-lg font-extrabold text-[#0C9A4B] tabular-nums">
              {order.orderId}
            </strong>
          </div>
        </section>

        {/* WHITE CARD - ORDER DETAILS */}
        <section
          aria-label="Order Details"
          className="rounded-2xl bg-white border border-slate-100 shadow-[0_6px_24px_rgba(15,23,42,0.06)] px-5 py-1.5 divide-y divide-slate-100"
        >
          {/* Order Number */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">Order Number:</span>
            <span className="text-xs sm:text-sm font-extrabold text-[#0C9A4B] tabular-nums">
              {order.orderId}
            </span>
          </div>

          {/* Customer Name */}
          {order.customerName && (
            <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
              <span className="text-xs sm:text-sm text-[#64748B] font-medium">Customer:</span>
              <span className="text-xs sm:text-sm font-semibold text-[#1E293B]">
                {order.customerName}
              </span>
            </div>
          )}

          {/* Phone */}
          {(order.customerPhone || order.mobileNumber) && (
            <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
              <span className="text-xs sm:text-sm text-[#64748B] font-medium">Phone:</span>
              <span className="text-xs sm:text-sm font-semibold font-mono text-[#1E293B] tabular-nums">
                {order.customerPhone || order.mobileNumber}
              </span>
            </div>
          )}

          {/* Address */}
          {order.customerAddress && (
            <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-start gap-3">
              <span className="text-xs sm:text-sm text-[#64748B] font-medium">Address:</span>
              <span className="text-xs sm:text-sm font-medium text-[#1E293B]">
                {order.customerAddress}
              </span>
            </div>
          )}

          {/* Product(s) */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-start gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">Product:</span>
            <div className="space-y-1 text-xs sm:text-sm font-semibold text-[#1E293B]">
              {lineItems.map((item, idx) => (
                <div key={`${item.product.id}-${idx}`}>
                  {item.product.name}
                  {item.size ? ` (Size: ${item.size})` : ''} × {item.quantity || 1}
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Area */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">Delivery Area:</span>
            <span className="text-xs sm:text-sm font-bold text-[#1E293B]">
              {deliveryAreaName}
            </span>
          </div>

          {/* Delivery Charge */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">
              Delivery Charge:
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#1E293B] tabular-nums">
              {deliveryChargeAmount} Taka • Advance via {paymentMethodLabel}
            </span>
          </div>

          {/* TrxID */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">TrxID:</span>
            <span className="text-xs sm:text-sm font-bold font-mono text-[#1E293B] tabular-nums break-all">
              {order.trxId}
            </span>
          </div>

          {/* Product Price */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">
              Product Price:
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#0C9A4B] tabular-nums">
              ৳{productSubtotal.toLocaleString()} •{' '}
              {order.paymentType === 'Advance Paid'
                ? `Advance Payment (${paymentMethodLabel})`
                : 'Pay on Delivery (Cash)'}
            </span>
          </div>

          {/* Payment Method */}
          <div className="py-3 grid grid-cols-[130px_1fr] sm:grid-cols-[150px_1fr] items-center gap-3">
            <span className="text-xs sm:text-sm text-[#64748B] font-medium">
              Payment Method:
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#1E293B]">
              {order.paymentType === 'Advance Paid' ? 'Advance Payment' : 'Cash on Delivery'} (
              {paymentMethodLabel})
            </span>
          </div>
        </section>

        {/* HALKA GREEN INFO BOX */}
        <section
          aria-label="Confirmation Note"
          className="rounded-xl bg-[#E8F4EB] border border-[#D2E8D7] px-4 py-3.5"
        >
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-[#0C9A4B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs sm:text-sm font-bold text-[#1E293B] leading-snug">
                Order Received! Our team will call you shortly to confirm your order.
              </p>
              <p className="text-xs text-[#475569]">Thank you for shopping with FUN CLUB.</p>
            </div>
          </div>
        </section>

        {/* 2 BUTTONS SIDE-BY-SIDE */}
        <section className="grid grid-cols-2 gap-3.5 pt-1">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              if (onTrackOrder) {
                onTrackOrder();
              } else {
                setIsTrackModalOpen(true);
              }
            }}
            className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-[#F0FDF4] border-[1.5px] border-[#0C9A4B] text-[#0C9A4B] text-sm sm:text-base font-bold shadow-xs transition cursor-pointer active:scale-[0.99] whitespace-nowrap"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Track Order
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBackToHome();
            }}
            className="w-full py-3.5 px-4 rounded-xl bg-[#0C9A4B] hover:bg-[#15803D] text-white text-sm sm:text-base font-bold shadow-sm transition cursor-pointer active:scale-[0.99] whitespace-nowrap"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            Back to Home
          </button>
        </section>
      </div>

      {/* Track Order Modal */}
      {isTrackModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="track-order-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2
                  id="track-order-title"
                  className="text-base sm:text-lg font-extrabold text-[#1E293B]"
                  style={{ fontFamily: "'Outfit', sans-serif" }}
                >
                  Order Tracking
                </h2>
                <p className="text-xs font-bold text-[#0C9A4B] tabular-nums">{order.orderId}</p>
              </div>
              <button
                type="button"
                aria-label="Close tracking modal"
                onClick={() => setIsTrackModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#475569] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F4F6F5] p-3.5 text-xs sm:text-sm space-y-1">
              <p className="font-bold text-[#1E293B]">{displayProductTitle}</p>
              <p className="text-[#475569] tabular-nums">
                TrxID: <span className="font-semibold text-[#1E293B]">{order.trxId}</span> • Phone:{' '}
                <span className="font-semibold text-[#1E293B]">{order.mobileNumber}</span>
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#DCFCE7] text-[#0C9A4B] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#1E293B]">
                    Advance Delivery Charge Paid
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#64748B] tabular-nums">
                    {deliveryChargeAmount} Taka ({deliveryAreaName}) via {paymentMethodLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#FEF9C3] text-[#B45309] flex items-center justify-center shrink-0">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#1E293B]">
                    Confirmation Call (In Progress)
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#64748B]">
                    Our team will call you to confirm
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 opacity-60">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#1E293B]">
                    Quality Check &amp; Packing
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#64748B]">
                    Parcel prepared after phone confirmation
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 opacity-60">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#1E293B]">
                    Pay on Delivery (Cash)
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#64748B]">
                    Pay product price in cash upon delivery
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsTrackModalOpen(false)}
              className="w-full py-3 rounded-xl bg-[#0C9A4B] hover:bg-[#15803D] text-white text-sm font-bold cursor-pointer transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderConfirmedView;
