import React, { useEffect, useState } from 'react';
import { ArrowLeft, Star } from 'lucide-react';
import { playSound } from '../lib/sound';
import {
  DeliveryAreasConfig,
  OUTER_STORE_EVENTS,
  getDeliveryAreasConfig,
} from '../lib/outerStoreSync';
import type { StoreProduct } from './ProductStoreHome';

interface DeliveryAdvanceChargeViewProps {
  product: StoreProduct;
  onBack: () => void;
  onPayDeliveryCharge?: () => void;
}

export const DeliveryAdvanceChargeView: React.FC<DeliveryAdvanceChargeViewProps> = ({
  onBack,
  onPayDeliveryCharge,
}) => {
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryAreasConfig>(() =>
    getDeliveryAreasConfig()
  );

  useEffect(() => {
    const syncAreas = () => setDeliveryAreas(getDeliveryAreasConfig());
    window.addEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
    window.addEventListener('storage', syncAreas);
    return () => {
      window.removeEventListener(OUTER_STORE_EVENTS.DELIVERY_AREAS, syncAreas);
      window.removeEventListener('storage', syncAreas);
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col">
      {/* 1. TOP BAR: Back Arrow <- + FUN CLUB Logo (Green + Star) Centered */}
      <header className="sticky top-0 z-40 bg-[#FFF8E7]/95 backdrop-blur-md border-b border-[#E9DFC6]">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-3 grid grid-cols-3 items-center">
          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              aria-label="Back to Product Store"
              className="w-10 h-10 rounded-xl bg-white border border-[#E6DEC8] hover:border-[#15803D] text-[#1C241E] flex items-center justify-center transition cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 whitespace-nowrap">
            <div className="w-8 h-8 rounded-xl bg-[#15803D] text-[#FDE047] flex items-center justify-center shadow-sm shrink-0">
              <Star className="w-4 h-4 fill-[#FDE047] text-[#FDE047]" />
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

      {/* MAIN CONTENT */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-3.5 sm:px-5 pt-5 pb-8 space-y-5">
        {/* 2. TITLE: Centered, Large, Bold */}
        <h1
          className="text-2xl sm:text-3xl font-extrabold text-center text-[#1C241E] tracking-tight"
          style={{ fontFamily: "'Outfit', sans-serif", textWrap: 'balance' }}
        >
          Delivery &amp; Advance Charge
        </h1>

        {/* 3. YELLOW INFO BOX */}
        <section
          aria-label="Delivery Charge Explanation"
          className="rounded-2xl bg-[#FEF9C3] border border-[#FDE047] p-4 sm:p-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <span className="text-xl sm:text-2xl leading-none shrink-0 mt-0.5" aria-hidden="true">
              💡
            </span>
            <p className="text-xs sm:text-sm font-medium text-[#422006] leading-relaxed">
              ডেলিভারি চার্জ অগ্রিম কেন? - ফেক অর্ডার বন্ধ করতে আর আপনার পার্সেল দ্রুত কনফার্ম
              করতে আমরা শুধু ডেলিভারি চার্জটি অগ্রিম নিচ্ছি। প্রোডাক্টের দাম আপনি পার্সেল হাতে
              পেয়ে ক্যাশে দিবেন। ডেলিভারি চার্জ পেমেন্টের পর সর্বোচ্চ ৩০ মিনিটের মধ্যে আমাদের টিম
              আপনাকে কল করে অর্ডার কনফার্ম করবে।
            </p>
          </div>
        </section>

        {/* 4. 4 BOXES - 2x2 Grid, Green Border, White Background */}
        <section
          aria-label="Delivery and Quality Policies"
          className="grid grid-cols-2 gap-3 sm:gap-4 items-stretch"
        >
          {/* Box 1 */}
          <div className="rounded-2xl bg-white border-2 border-[#16A34A] p-3.5 sm:p-5 shadow-xs flex flex-col gap-2">
            <h2 className="text-xs sm:text-base font-extrabold text-[#15803D] leading-snug">
              🚚 Fast Nationwide Delivery
            </h2>
            <ul className="text-[11px] sm:text-sm text-[#374151] space-y-1 leading-snug">
              <li>
                • {deliveryAreas.area1Name} (৳{deliveryAreas.area1Charge}) — 24-48 hours
              </li>
              <li>
                • {deliveryAreas.area2Name} (৳{deliveryAreas.area2Charge}) — 2-4 business days
              </li>
            </ul>
          </div>

          {/* Box 2 */}
          <div className="rounded-2xl bg-white border-2 border-[#16A34A] p-3.5 sm:p-5 shadow-xs flex flex-col gap-2">
            <h2 className="text-xs sm:text-base font-extrabold text-[#15803D] leading-snug">
              🔄 7-Day Return Policy
            </h2>
            <p className="text-[11px] sm:text-sm text-[#374151] leading-snug">
              Defective, damaged or mismatched product replacement or refund.
            </p>
          </div>

          {/* Box 3 */}
          <div className="rounded-2xl bg-white border-2 border-[#16A34A] p-3.5 sm:p-5 shadow-xs flex flex-col gap-2">
            <h2 className="text-xs sm:text-base font-extrabold text-[#15803D] leading-snug">
              🛡️ Authentic &amp; Quality Checked
            </h2>
            <p className="text-[11px] sm:text-sm text-[#374151] leading-snug">
              All products are quality checked for authenticity before shipping.
            </p>
          </div>

          {/* Box 4 */}
          <div className="rounded-2xl bg-white border-2 border-[#16A34A] p-3.5 sm:p-5 shadow-xs flex flex-col gap-2">
            <h2 className="text-xs sm:text-base font-extrabold text-[#15803D] leading-snug">
              💵 Cash on Delivery Available
            </h2>
            <p className="text-[11px] sm:text-sm text-[#374151] leading-snug">
              Product price pay in cash on delivery, only delivery charge advance via bKash /
              Nagad.
            </p>
          </div>
        </section>

        {/* 5. 4 SMALL TRUST ITEMS - Light Green Background, Single Line */}
        <section aria-label="Guarantees">
          <div className="rounded-xl bg-[#DCFCE7] border border-[#86EFAC] px-2.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between sm:justify-center gap-1.5 sm:gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="text-[10px] sm:text-xs font-bold text-[#14532D] whitespace-nowrap shrink-0">
              ✅ 100% Authentic
            </span>
            <span className="text-[#86EFAC] text-xs shrink-0" aria-hidden="true">
              |
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-[#14532D] whitespace-nowrap shrink-0">
              🚚 Fast Delivery
            </span>
            <span className="text-[#86EFAC] text-xs shrink-0" aria-hidden="true">
              |
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-[#14532D] whitespace-nowrap shrink-0">
              🔄 7 Days Return
            </span>
            <span className="text-[#86EFAC] text-xs shrink-0" aria-hidden="true">
              |
            </span>
            <span className="text-[10px] sm:text-xs font-bold text-[#14532D] whitespace-nowrap shrink-0">
              💵 Cash On Delivery
            </span>
          </div>
        </section>

        {/* 6. BIG GREEN BUTTON (2 lines, Large, Bold — click action reserved for CODE 4) */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              if (onPayDeliveryCharge) {
                playSound('click');
                onPayDeliveryCharge();
              }
            }}
            className="w-full rounded-2xl bg-[#15803D] hover:bg-[#166534] text-[#FFF8E7] py-4 px-6 shadow-md flex flex-col items-center justify-center text-center cursor-pointer transition active:scale-[0.99]"
          >
            <span
              className="text-lg sm:text-xl font-extrabold leading-tight"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Pay Delivery Charge
            </span>
            <span className="text-base sm:text-lg font-bold text-[#FEF08A] leading-tight mt-0.5">
              Confirm Order
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};

export default DeliveryAdvanceChargeView;
