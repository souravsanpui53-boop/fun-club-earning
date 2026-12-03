import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { OuterStoreOrder, getNormalizedOrderTimeline } from '../lib/outerStoreSync';
import { playSound } from '../lib/sound';
import fallbackImg from '../assets/images/offer_premium_tshirt_1794601396695.jpg';

interface TrackOrderViewProps {
  order: OuterStoreOrder;
  onBack: () => void;
  onViewDetails?: () => void;
}

export const TrackOrderView: React.FC<TrackOrderViewProps> = ({
  order,
  onBack,
  onViewDetails,
}) => {
  const timeline = getNormalizedOrderTimeline(order);
  const isDelivered = order.status === 'Delivered';
  const isReturned = order.status === 'Returned';

  // Determine which step gets the yellow CURRENT highlight
  let currentStepKey: 'confirmed' | 'payment' | 'shipment' | 'out_for_delivery' | 'final' =
    'confirmed';
  if (isDelivered || isReturned) {
    currentStepKey = 'final';
  } else if (timeline.shipment) {
    currentStepKey = 'out_for_delivery';
  } else if (timeline.confirmed && timeline.payment) {
    currentStepKey = 'shipment';
  } else if (timeline.confirmed && !timeline.payment) {
    currentStepKey = 'payment';
  } else {
    currentStepKey = 'confirmed';
  }

  const productName =
    order.product?.id === 'argan-oil'
      ? 'Argan Oil 50ml Hair Treatment'
      : order.product?.name || 'Product';
  const productImage = order.product?.image || fallbackImg;
  const productPrice = Number(order.product?.price) || 0;

  const expectedSubtitle = isDelivered
    ? 'Delivered successfully'
    : isReturned
    ? 'Marked as returned order'
    : 'Today • Expected by 8:00 PM';

  const steps: {
    key: string;
    title: string;
    subtitle: string;
    dotType: 'done' | 'black' | 'grey' | 'returned';
    dotSymbol: string;
    isCurrent: boolean;
  }[] = [
    {
      key: 'confirmed',
      title: 'Order Confirmed',
      subtitle: timeline.confirmed
        ? timeline.confirmedAt || 'Confirmed'
        : 'Waiting for store confirmation',
      dotType: timeline.confirmed ? 'done' : 'grey',
      dotSymbol: timeline.confirmed ? '✓' : '○',
      isCurrent: currentStepKey === 'confirmed',
    },
    {
      key: 'payment',
      title: 'Payment received',
      subtitle: timeline.payment
        ? `${timeline.paymentAt || 'Today'} • TrxID: ${order.trxId}`
        : 'Pending payment verification',
      dotType: timeline.payment ? 'black' : 'grey',
      dotSymbol: timeline.payment ? '৳' : '○',
      isCurrent: currentStepKey === 'payment',
    },
    {
      key: 'shipment',
      title: 'Shipped',
      subtitle: timeline.shipment
        ? `${timeline.shipmentAt || 'Dispatched'}`
        : 'Pending courier dispatch',
      dotType: timeline.shipment ? 'done' : 'grey',
      dotSymbol: timeline.shipment ? '✓' : '○',
      isCurrent: currentStepKey === 'shipment',
    },
    {
      key: 'out_for_delivery',
      title: 'Out for Delivery',
      subtitle: isDelivered
        ? 'Completed handover'
        : timeline.shipment
        ? `Courier on the way to ${order.customerName?.trim() || 'Customer'}`
        : 'Will start after shipment',
      dotType: isDelivered ? 'done' : timeline.shipment && !isReturned ? 'done' : 'grey',
      dotSymbol: isDelivered ? '✓' : timeline.shipment && !isReturned ? '🚚' : '○',
      isCurrent: currentStepKey === 'out_for_delivery',
    },
    {
      key: 'final',
      title: isReturned ? 'Order Returned' : 'Delivered',
      subtitle: isDelivered
        ? 'Delivered successfully'
        : isReturned
        ? 'Marked as returned order'
        : `Delivery to ${order.customerName?.trim() || 'Customer'}`,
      dotType: isDelivered ? 'done' : isReturned ? 'returned' : 'grey',
      dotSymbol: isDelivered ? '✓' : isReturned ? '↩' : '○',
      isCurrent: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f2f2f2] text-[#111] px-3 pt-2 pb-6">
      <div className="max-w-lg mx-auto">
        {/* Top Header */}
        <div className="flex items-center gap-3 pt-1.5 pb-3">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              onBack();
            }}
            aria-label="Back"
            className="w-9 h-9 rounded-full hover:bg-black/5 flex items-center justify-center cursor-pointer transition"
          >
            <ArrowLeft className="w-6 h-6 text-[#111]" />
          </button>
          <h1 className="text-[26px] font-black tracking-tight text-[#111]">Track Order</h1>
        </div>

        {/* Product & Expected Delivery Card */}
        <div className="bg-white rounded-[16px] p-3.5 shadow-xs">
          <div className="flex gap-3">
            <img
              src={productImage}
              alt={productName}
              referrerPolicy="no-referrer"
              className="w-[104px] h-[104px] sm:w-[110px] sm:h-[110px] object-cover rounded-[10px] bg-[#f5efe6] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <b className="block text-[17px] leading-[1.3] font-extrabold text-[#111]">
                {productName}
              </b>
              <p className="text-[#555] text-[14px] mt-1.5">
                {order.size ? `Size: ${order.size} • ` : ''}
                Qty: {order.quantity || 1}
                {productPrice > 0 ? ` • ৳${productPrice.toLocaleString()}` : ''}
              </p>
              <p className="text-[#555] text-[14px] mt-1 font-mono">
                Order ID: {order.orderId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-[#fff7e8] rounded-[10px] p-2.5 mt-3.5 text-[14px]">
            <span className="text-lg leading-none">🚚</span>
            <div>
              <b className="text-[#b45300] block font-extrabold">Expected delivery</b>
              <span className="text-[#444] text-[13px]">{expectedSubtitle}</span>
            </div>
          </div>
        </div>

        {/* Delivery Status Card */}
        <div className="bg-white rounded-[16px] p-3.5 mt-3 shadow-xs">
          <h2 className="text-[20px] font-extrabold text-[#111] mb-3.5">Delivery Status</h2>

          <div>
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              const dotBg =
                step.dotType === 'done'
                  ? 'bg-[#16a34a]'
                  : step.dotType === 'black'
                  ? 'bg-[#111]'
                  : step.dotType === 'returned'
                  ? 'bg-amber-600'
                  : 'bg-[#9ca3af]';

              return (
                <div
                  key={step.key}
                  className={`relative flex gap-3.5 ${isLast ? 'pb-0' : 'pb-[22px]'}`}
                >
                  {!isLast && (
                    <div
                      className="absolute left-[20px] top-[44px] bottom-0 w-[2px] bg-[#ddd]"
                      aria-hidden="true"
                    />
                  )}
                  <div
                    className={`w-[42px] h-[42px] min-w-[42px] rounded-full flex items-center justify-center text-[19px] font-black text-white z-[1] ${dotBg}`}
                  >
                    {step.dotSymbol}
                  </div>
                  <div
                    className={`flex-1 min-w-0 ${
                      step.isCurrent
                        ? 'bg-[#ffe88a] rounded-[12px] py-2.5 px-3 -ml-[56px] pl-[56px]'
                        : 'py-0.5'
                    }`}
                  >
                    <div className="flex items-center flex-wrap gap-1.5">
                      <b className="text-[17px] font-extrabold text-[#111]">{step.title}</b>
                      {step.isCurrent && (
                        <span className="bg-white text-[#b45300] text-[11px] px-2 py-0.5 rounded-[20px] font-black">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <small className="block text-[#666] text-[13px] mt-0.5">
                      {step.subtitle}
                    </small>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => {
                playSound('click');
                if (onViewDetails) {
                  onViewDetails();
                } else {
                  onBack();
                }
              }}
              className="flex-1 bg-white hover:bg-blue-50 border-[1.5px] border-[#1e40af] text-[#1e40af] py-3 rounded-[10px] font-black text-[15px] cursor-pointer transition"
            >
              Order Details
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                onBack();
              }}
              className="flex-1 bg-[#1e5eff] hover:bg-[#164cd6] border-0 text-white py-3 rounded-[10px] font-black text-[15px] cursor-pointer transition"
            >
              Back to Orders
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackOrderView;
