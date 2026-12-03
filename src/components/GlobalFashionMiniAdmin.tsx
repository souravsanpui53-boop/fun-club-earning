import React, { useState } from 'react';

interface OrderItem {
  id: string;
  customer: string;
  status: 'Delivered' | 'Pending' | 'Shipped' | 'Cancelled';
  amount: string;
  date: 'Today' | '2 Days' | '7 Days' | '1 Month' | string;
}

interface GlobalFashionMiniAdminProps {
  onBack?: () => void;
}

type TimeframeOption = 'All Time' | 'Today' | '2 Days' | '7 Days' | '1 Month';

export function GlobalFashionMiniAdmin({ onBack }: GlobalFashionMiniAdminProps) {
  // Table date filter
  const [filter, setFilter] = useState<'All' | 'Today' | '2 Days' | '7 Days' | '1 Month'>('All');

  // Individual Dropdowns for each of the 4 Cards
  const [ordersRange, setOrdersRange] = useState<TimeframeOption>('All Time');
  const [salesRange, setSalesRange] = useState<TimeframeOption>('All Time');
  const [studentsRange, setStudentsRange] = useState<TimeframeOption>('All Time');
  const [pendingRange, setPendingRange] = useState<TimeframeOption>('All Time');

  // Store controls
  const [discountPercent, setDiscountPercent] = useState<number>(10);
  const [bannerText, setBannerText] = useState<string>('👗 Mega Student Store: Up to 50% Coins Off on Streetwear & Hoodies!');
  const [bannerColor, setBannerColor] = useState<string>('bg-gradient-to-r from-purple-900/60 to-pink-900/60');
  
  // Interactive Modals
  const [activeModal, setActiveModal] = useState<'none' | 'addProduct' | 'changePhoto' | 'discount' | 'banner'>('none');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form inputs
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('₹1,450');
  const [photoPriceInput, setPhotoPriceInput] = useState('₹1,890');
  const [photoUrlInput, setPhotoUrlInput] = useState('https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=500');

  // Orders State
  const [orders, setOrders] = useState<OrderItem[]>(() => {
    try {
      const stored = localStorage.getItem('gfh_recent_orders');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return [
            ...parsed,
            { id: '#GFH1024', customer: 'Rahul S.', status: 'Delivered', amount: '₹2,400', date: 'Today' },
            { id: '#GFH1023', customer: 'Anjali D.', status: 'Pending', amount: '₹1,890', date: 'Today' },
            { id: '#GFH1022', customer: 'Suman K.', status: 'Shipped', amount: '₹3,200', date: '2 Days' },
            { id: '#GFH1021', customer: 'Pritam B.', status: 'Cancelled', amount: '₹950', date: '7 Days' },
          ];
        }
      }
    } catch (e) {}
    return [
      { id: '#GFH1024', customer: 'Rahul S.', status: 'Delivered', amount: '₹2,400', date: 'Today' },
      { id: '#GFH1023', customer: 'Anjali D.', status: 'Pending', amount: '₹1,890', date: 'Today' },
      { id: '#GFH1022', customer: 'Suman K.', status: 'Shipped', amount: '₹3,200', date: '2 Days' },
      { id: '#GFH1021', customer: 'Pritam B.', status: 'Cancelled', amount: '₹950', date: '7 Days' },
      { id: '#GFH1020', customer: 'Sourav P.', status: 'Pending', amount: '₹2,100', date: 'Today' },
      { id: '#GFH1019', customer: 'Neha M.', status: 'Delivered', amount: '₹1,350', date: '1 Month' },
      { id: '#GFH1018', customer: 'Vikram R.', status: 'Shipped', amount: '₹2,850', date: '2 Days' },
      { id: '#GFH1017', customer: 'Rishi K.', status: 'Pending', amount: '₹1,100', date: '7 Days' },
    ];
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filter orders according to selected Filter Button
  const filteredOrders = filter === 'All' ? orders : orders.filter(o => o.date === filter);

  // Confirm order action
  const handleConfirmOrder = (orderId: string) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return { ...o, status: 'Delivered' };
      }
      return o;
    }));
    showToast(`✅ Order ${orderId} confirmed & marked as Delivered!`);
  };

  // Add product submission
  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;
    const newId = `#GFH${Math.floor(1025 + Math.random() * 800)}`;
    setOrders(prev => [
      { id: newId, customer: `${newProductName.slice(0, 10)} (New)`, status: 'Pending', amount: newProductPrice, date: 'Today' },
      ...prev
    ]);
    setActiveModal('none');
    setNewProductName('');
    showToast(`✨ Product "${newProductName}" added to Mini Store!`);
  };

  // Change photo / price submission
  const handleUpdatePricePhoto = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveModal('none');
    showToast(`📸 Photo & Price (${photoPriceInput}) updated!`);
  };

  // Set discount submission
  const handleApplyDiscount = (pct: number) => {
    setDiscountPercent(pct);
    setActiveModal('none');
    showToast(`🏷️ Store discount set to ${pct}% OFF!`);
  };

  // Save banner submission
  const handleSaveBanner = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveModal('none');
    showToast(`🎨 Promotional store banner updated!`);
  };

  // Dynamic values based on each card's individual dropdown
  const getOrdersCardData = () => {
    switch (ordersRange) {
      case 'Today': return { count: '42', diff: '↑ +8.4% from yesterday' };
      case '2 Days': return { count: '89', diff: '↑ +5.1% from last 2 days' };
      case '7 Days': return { count: '315', diff: '↑ +14.2% from last week' };
      case '1 Month': return { count: '984', diff: '↑ +18.0% from last month' };
      default: return { count: '1,248', diff: '↑ +12.5% from last month' };
    }
  };

  const getSalesCardData = () => {
    switch (salesRange) {
      case 'Today': return { total: '₹3,840', diff: '↑ +6.5% from yesterday' };
      case '2 Days': return { total: '₹7,950', diff: '↑ +4.2% from last 2 days' };
      case '7 Days': return { total: '₹28,400', diff: '↑ +11.3% from last week' };
      case '1 Month': return { total: '₹68,200', diff: '↑ +15.0% from last month' };
      default: return { total: '₹84,392', diff: '↑ +8.2% from last month' };
    }
  };

  const getStudentsCardData = () => {
    switch (studentsRange) {
      case 'Today': return { count: '8', diff: '+3 registered today' };
      case '2 Days': return { count: '19', diff: '+8 this 2-day period' };
      case '7 Days': return { count: '64', diff: '+14 active learners' };
      case '1 Month': return { count: '210', diff: '+42 new enrollments' };
      default: return { count: '326', diff: '+5 new this week' };
    }
  };

  const getPendingCardData = () => {
    switch (pendingRange) {
      case 'Today': return { count: '6', diff: '2 in preparation' };
      case '2 Days': return { count: '14', diff: '5 awaiting packing' };
      case '7 Days': return { count: '28', diff: '11 ready for courier' };
      case '1 Month': return { count: '39', diff: 'All reviewed' };
      default: return { count: '42', diff: '↓ -3 from yesterday' };
    }
  };

  const ordersStat = getOrdersCardData();
  const salesStat = getSalesCardData();
  const studentsStat = getStudentsCardData();
  const pendingStat = getPendingCardData();

  return (
    <div className="p-4 bg-slate-900 min-h-screen text-white relative">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-bold border border-pink-400/40 animate-in fade-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <span>👗</span>
          <span>Global Fashion Mini Admin</span>
        </h1>
        {onBack && (
          <button
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition border border-slate-700 cursor-pointer"
          >
            ← Back to Admin
          </button>
        )}
      </div>
      <p className="text-slate-400 text-sm mb-4">Student store & marketing control</p>

      {/* Optional Live Announcement Banner */}
      <div className={`p-3 rounded-xl border border-purple-500/30 text-xs font-semibold mb-6 flex items-center justify-between gap-2 shadow-inner ${bannerColor}`}>
        <div className="flex items-center gap-2 truncate">
          <span>📢</span>
          <span className="truncate">{bannerText}</span>
          <span className="bg-pink-500/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
            {discountPercent}% OFF LIVE
          </span>
        </div>
        <button
          onClick={() => setActiveModal('banner')}
          className="text-[11px] text-purple-300 hover:text-white underline underline-offset-2 shrink-0 cursor-pointer"
        >
          Edit
        </button>
      </div>

      {/* 1. উপরে 4 টা Card - Total Orders, Total Sale, Total Students, Pending Orders - প্রত্যেকটার উপরে Dropdown থাকবে */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        
        {/* Card 1: Total Orders */}
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-1">
            <p className="text-slate-400 text-xs font-medium">Total Orders</p>
            <select 
              value={ordersRange}
              onChange={(e) => setOrdersRange(e.target.value as TimeframeOption)}
              className="bg-slate-700 hover:bg-slate-650 text-xs text-white rounded px-2 py-1 outline-none border border-slate-600/60 cursor-pointer"
            >
              <option value="All Time">All Time</option>
              <option value="Today">Today</option>
              <option value="2 Days">2 Days</option>
              <option value="7 Days">7 Days</option>
              <option value="1 Month">1 Month</option>
            </select>
          </div>
          <h2 className="text-2xl font-bold mt-1 text-white">{ordersStat.count}</h2>
          <p className="text-green-400 text-xs mt-2">{ordersStat.diff}</p>
        </div>

        {/* Card 2: Total Sale */}
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-1">
            <p className="text-slate-400 text-xs font-medium">Total Sale</p>
            <select 
              value={salesRange}
              onChange={(e) => setSalesRange(e.target.value as TimeframeOption)}
              className="bg-slate-700 hover:bg-slate-650 text-xs text-white rounded px-2 py-1 outline-none border border-slate-600/60 cursor-pointer"
            >
              <option value="All Time">All Time</option>
              <option value="Today">Today</option>
              <option value="2 Days">2 Days</option>
              <option value="7 Days">7 Days</option>
              <option value="1 Month">1 Month</option>
            </select>
          </div>
          <h2 className="text-2xl font-bold mt-1 text-white">{salesStat.total}</h2>
          <p className="text-green-400 text-xs mt-2">{salesStat.diff}</p>
        </div>

        {/* Card 3: Total Students */}
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-1">
            <p className="text-slate-400 text-xs font-medium">Total Students</p>
            <select 
              value={studentsRange}
              onChange={(e) => setStudentsRange(e.target.value as TimeframeOption)}
              className="bg-slate-700 hover:bg-slate-650 text-xs text-white rounded px-2 py-1 outline-none border border-slate-600/60 cursor-pointer"
            >
              <option value="All Time">All Time</option>
              <option value="Today">Today</option>
              <option value="2 Days">2 Days</option>
              <option value="7 Days">7 Days</option>
              <option value="1 Month">1 Month</option>
            </select>
          </div>
          <h2 className="text-2xl font-bold mt-1 text-white">{studentsStat.count}</h2>
          <p className="text-blue-400 text-xs mt-2">{studentsStat.diff}</p>
        </div>

        {/* Card 4: Pending Orders */}
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-1">
            <p className="text-slate-400 text-xs font-medium">Pending Orders</p>
            <select 
              value={pendingRange}
              onChange={(e) => setPendingRange(e.target.value as TimeframeOption)}
              className="bg-slate-700 hover:bg-slate-650 text-xs text-white rounded px-2 py-1 outline-none border border-slate-600/60 cursor-pointer"
            >
              <option value="All Time">All Time</option>
              <option value="Today">Today</option>
              <option value="2 Days">2 Days</option>
              <option value="7 Days">7 Days</option>
              <option value="1 Month">1 Month</option>
            </select>
          </div>
          <h2 className="text-2xl font-bold mt-1 text-white">{pendingStat.count}</h2>
          <p className="text-orange-400 text-xs mt-2">{pendingStat.diff}</p>
        </div>

      </div>

      {/* 2. নিচে 5 টা Filter Button - All | Today | 2 Days | 7 Days | 1 Month */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {(['All', 'Today', '2 Days', '7 Days', '1 Month'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
              filter === f 
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Product Control (বাম পাশে) + Recent Orders Table (ডান পাশে) */}
      <div className="grid md:grid-cols-3 gap-4">
        
        {/* 3. বাম পাশে Product Control - Add New Product, Change Photo/Price, Set Discount, Banner Change */}
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 h-fit">
          <h3 className="font-bold mb-3 flex items-center gap-1.5 text-white">
            <span>🛒</span>
            <span>Product Control</span>
          </h3>
          <button 
            onClick={() => setActiveModal('addProduct')}
            className="w-full bg-purple-600 hover:bg-purple-500 py-2 rounded-lg text-sm font-bold mb-2 transition cursor-pointer shadow-md active:scale-98 text-white"
          >
            + Add New Product
          </button>
          <div className="space-y-2 text-sm">
            <button 
              onClick={() => setActiveModal('changePhoto')}
              className="w-full bg-slate-700 hover:bg-slate-600 py-2 rounded-lg transition cursor-pointer text-left px-3 flex items-center justify-between text-slate-200"
            >
              <span>📸 Change Photo / Price</span>
              <span className="text-xs text-slate-400 font-mono">₹1,890</span>
            </button>
            <button 
              onClick={() => setActiveModal('discount')}
              className="w-full bg-slate-700 hover:bg-slate-600 py-2 rounded-lg transition cursor-pointer text-left px-3 flex items-center justify-between text-slate-200"
            >
              <span>🏷️ Set Discount ({discountPercent}% OFF)</span>
              <span className="text-xs text-amber-400 font-bold">Active</span>
            </button>
            <button 
              onClick={() => setActiveModal('banner')}
              className="w-full bg-slate-700 hover:bg-slate-600 py-2 rounded-lg transition cursor-pointer text-left px-3 flex items-center justify-between text-slate-200"
            >
              <span>🎨 Banner Change</span>
              <span className="text-xs text-pink-400">Custom</span>
            </button>
          </div>
        </div>

        {/* 4. ডান পাশে Recent Orders Table - Order ID, Customer, Status, Amount, Confirm Button - Filter Button এ Click করলে Table Filter হবে */}
        <div className="md:col-span-2 bg-slate-800 rounded-xl p-4 border border-slate-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-white">Recent Orders - {filter}</h3>
            <span className="text-xs text-slate-400 font-mono">
              Showing {filteredOrders.length} orders
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-slate-400 border-b border-slate-700">
                <tr>
                  <th className="text-left py-2 font-semibold">Order ID</th>
                  <th className="text-left font-semibold">Customer</th>
                  <th className="text-left font-semibold">Status</th>
                  <th className="text-left font-semibold">Amount</th>
                  <th className="text-left font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400 text-xs">
                      No orders found for time frame "{filter}"
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(o => (
                    <tr key={o.id} className="border-b border-slate-700/50 hover:bg-slate-750 transition">
                      <td className="py-3 font-mono font-medium text-slate-200">{o.id}</td>
                      <td className="text-white font-medium">{o.customer}</td>
                      <td>
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          o.status === 'Pending' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                          o.status === 'Delivered' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                          o.status === 'Shipped' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 
                          'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="font-mono font-medium text-amber-300">{o.amount}</td>
                      <td>
                        <button 
                          onClick={() => handleConfirmOrder(o.id)}
                          disabled={o.status === 'Delivered'}
                          className={`px-3 py-1 rounded text-xs font-bold transition cursor-pointer active:scale-95 ${
                            o.status === 'Delivered' 
                              ? 'bg-slate-750 text-slate-500 border border-slate-700 cursor-not-allowed'
                              : 'bg-green-600 hover:bg-green-500 text-white shadow-sm'
                          }`}
                        >
                          {o.status === 'Delivered' ? 'Confirmed' : 'Confirm'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* ======================================================== */}
      {/* MODAL 1: ADD NEW PRODUCT                                 */}
      {/* ======================================================== */}
      {activeModal === 'addProduct' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white shadow-2xl">
            <h3 className="font-bold text-base mb-3 flex items-center gap-2">
              <span>🛒</span>
              <span>Add New Fashion Product</span>
            </h3>
            <form onSubmit={handleAddProduct} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Graphic Oversized Tee"
                  value={newProductName}
                  onChange={e => setNewProductName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Price (INR / Taka)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ₹1,450"
                  value={newProductPrice}
                  onChange={e => setNewProductPrice(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold shadow-md cursor-pointer"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: CHANGE PHOTO / PRICE                            */}
      {/* ======================================================== */}
      {activeModal === 'changePhoto' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white shadow-2xl">
            <h3 className="font-bold text-base mb-3 flex items-center gap-2">
              <span>📸</span>
              <span>Change Photo & Price</span>
            </h3>
            <form onSubmit={handleUpdatePricePhoto} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">New Price</label>
                <input
                  type="text"
                  required
                  value={photoPriceInput}
                  onChange={e => setPhotoPriceInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Photo Image URL</label>
                <input
                  type="url"
                  required
                  value={photoUrlInput}
                  onChange={e => setPhotoUrlInput(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold shadow-md cursor-pointer"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: SET DISCOUNT                                    */}
      {/* ======================================================== */}
      {activeModal === 'discount' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white shadow-2xl">
            <h3 className="font-bold text-base mb-3 flex items-center gap-2">
              <span>🏷️</span>
              <span>Set Store Discount</span>
            </h3>
            <p className="text-xs text-slate-400 mb-3">
              Select promotional discount applied across all student store items:
            </p>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[5, 10, 20, 30].map(pct => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleApplyDiscount(pct)}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    discountPercent === pct ? 'bg-purple-600 text-white' : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                  }`}
                >
                  {pct}% OFF
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="w-full py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: BANNER CHANGE                                   */}
      {/* ======================================================== */}
      {activeModal === 'banner' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white shadow-2xl">
            <h3 className="font-bold text-base mb-3 flex items-center gap-2">
              <span>🎨</span>
              <span>Change Store Banner</span>
            </h3>
            <form onSubmit={handleSaveBanner} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Banner Announcement Text</label>
                <textarea
                  rows={2}
                  required
                  value={bannerText}
                  onChange={e => setBannerText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold shadow-md cursor-pointer"
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default GlobalFashionMiniAdmin;

