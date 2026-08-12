import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Search, 
  Truck, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Phone, 
  Calendar, 
  ShieldCheck, 
  AlertCircle, 
  ArrowRight,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  Copy,
  Check
} from 'lucide-react';
import { apiService } from '../services/api';

const DEFAULT_MOCK_ORDERS = [
  {
    id: 'YG-10024',
    order_number: 'YG-10024',
    customer_name: 'Anand Kumar',
    customer_phone: '7200622221',
    customer_email: 'anand.kumar@gmail.com',
    shipping_address: 'Plot No. 12, Anna Nagar, Chennai, Tamil Nadu - 600040',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600040',
    payment_method: 'PhonePe UPI',
    transaction_id: 'T260806114259881',
    payment_status: 'paid',
    order_status: 'Shipped',
    courier_name: 'Blue Dart Express',
    tracking_number: 'BD-884920119IN',
    estimated_delivery: '2-3 Business Days',
    total_amount: 585,
    created_at: '2026-08-04 14:20:00',
    items: [
      {
        id: 1,
        product_name: 'Sprouted Multigrain Health Mix (500g)',
        sku: 'yg-hm-500',
        price: 335,
        quantity: 1,
        image: '/images/health_mix.webp'
      },
      {
        id: 2,
        product_name: 'Compounded Asafoetida Powder (100g)',
        sku: 'yg-hp-100',
        price: 250,
        quantity: 1,
        image: '/images/asafoetida_cake.webp'
      }
    ]
  },
  {
    id: 'YG-10025',
    order_number: 'YG-10025',
    customer_name: 'Kavitha R.',
    customer_phone: '9876543210',
    customer_email: 'kavitha.r@gmail.com',
    shipping_address: '45, West Car Street, Tirunelveli, Tamil Nadu - 627001',
    city: 'Tirunelveli',
    state: 'Tamil Nadu',
    pincode: '627001',
    payment_method: 'PhonePe QR',
    transaction_id: 'T260805183011400',
    payment_status: 'paid',
    order_status: 'Processing',
    courier_name: 'India Post Speed Post',
    tracking_number: 'SP-99201412IN',
    estimated_delivery: '1-2 Days',
    total_amount: 335,
    created_at: '2026-08-05 18:30:00',
    items: [
      {
        id: 1,
        product_name: 'Sprouted Multigrain Health Mix (500g)',
        sku: 'yg-hm-500',
        price: 335,
        quantity: 1,
        image: '/images/health_mix.webp'
      }
    ]
  }
];

// 5-Stage Order Progress Definition
const ORDER_STAGES = [
  { key: 'Order Placed', label: 'Order Placed', desc: 'Received & order created', icon: Clock },
  { key: 'Payment Confirmed', label: 'Payment Confirmed', desc: 'PhonePe transaction verified', icon: ShieldCheck },
  { key: 'Processing', label: 'Processing & Packing', desc: 'Packed at Tirunelveli facility', icon: Package },
  { key: 'Shipped', label: 'In Transit / Shipped', desc: 'Handed over to courier partner', icon: Truck },
  { key: 'Delivered', label: 'Delivered', desc: 'Delivered to your doorstep', icon: CheckCircle2 }
];

export default function TrackOrderPage({ initialSearchQuery = '', onNavigateToStore }) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [searchedOrders, setSearchedOrders] = useState([]);
  const [selectedOrderIndex, setSelectedOrderIndex] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedTxn, setCopiedTxn] = useState(false);

  // Sync state with initialSearchQuery if passed
  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      handleSearch(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const handleSearch = async (queryToUse) => {
    const q = (queryToUse || searchQuery).trim();
    if (!q) {
      setErrorMsg('Please enter an Order ID (e.g. YG-10024) or Mobile Number.');
      return;
    }

    setErrorMsg('');
    setIsSearching(true);
    setHasSearched(true);

    try {
      // 1. Try Backend API first
      const apiResult = await apiService.trackOrder(q);
      if (apiResult && Array.isArray(apiResult) && apiResult.length > 0) {
        setSearchedOrders(apiResult);
        setSelectedOrderIndex(0);
        setIsSearching(false);
        return;
      }
    } catch (err) {}

    // 2. Fallback to demo orders (only reachable when the backend is down —
    // there's no real order data available client-side to fall back to)
    const cleanQ = q.toLowerCase().replace(/[^a-z0-9]/g, '');

    const matched = DEFAULT_MOCK_ORDERS.filter(order => {
      const orderIdStr = String(order.id || order.order_number || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const phoneStr = String(order.customer_phone || '').replace(/\D/g, '');
      const emailStr = String(order.customer_email || '').toLowerCase();
      
      return (
        orderIdStr.includes(cleanQ) || 
        phoneStr.includes(cleanQ) || 
        emailStr.includes(cleanQ.toLowerCase())
      );
    });

    if (matched.length > 0) {
      setSearchedOrders(matched);
      setSelectedOrderIndex(0);
    } else {
      setSearchedOrders([]);
      setErrorMsg(`No order found matching "${q}". Please check your Order ID or Mobile Number.`);
    }

    setIsSearching(false);
  };

  const currentOrder = searchedOrders[selectedOrderIndex] || null;

  // Determine stage progress level (1 to 5)
  const getStageIndex = (statusStr) => {
    const status = (statusStr || 'Order Placed').toLowerCase();
    if (status.includes('deliver')) return 4;
    if (status.includes('ship') || status.includes('transit') || status.includes('out for delivery')) return 3;
    if (status.includes('process') || status.includes('pack')) return 2;
    if (status.includes('pay') || status.includes('confirm')) return 1;
    if (status.includes('cancel')) return -1;
    return 0; // Default Order Placed
  };

  const stageIndex = currentOrder ? getStageIndex(currentOrder.order_status) : 0;
  const isCancelled = currentOrder && (currentOrder.order_status || '').toLowerCase().includes('cancel');

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedTxn(true);
    setTimeout(() => setCopiedTxn(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] pt-28 pb-20 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* TOP HERO HEADER */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold uppercase tracking-wider shadow-xs">
            <Truck size={14} className="text-amber-700 animate-pulse" />
            <span>Y.G® Real-Time Order Tracking</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-serif-heading tracking-tight">
            Track Your Order Status
          </h1>
          <p className="text-slate-600 text-sm max-w-xl mx-auto font-medium">
            Enter your Order ID (e.g. <span className="font-bold text-amber-800">YG-10024</span>) or 10-digit mobile number to view real-time shipping & delivery status.
          </p>
        </div>

        {/* SEARCH BOX */}
        <div className="bg-white border-2 border-amber-200/80 rounded-3xl p-4 sm:p-6 shadow-xl space-y-4">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-amber-600 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter Order ID (YG-10024) or Mobile Number"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl pl-12 pr-4 py-3.5 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white shadow-inner"
              />
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="px-7 py-3.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-extrabold rounded-2xl text-xs sm:text-sm shadow-lg shadow-amber-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isSearching ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <span>TRACK ORDER</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Help Suggestions */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-500 font-semibold">
            <span className="text-slate-400">Try demo order lookup:</span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('YG-10024');
                handleSearch('YG-10024');
              }}
              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg transition"
            >
              YG-10024
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('7200622221');
                handleSearch('7200622221');
              }}
              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg transition"
            >
              Mobile: 7200622221
            </button>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-3 text-xs font-bold flex items-center gap-2 animate-fade-in">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* MULTIPLE MATCHING ORDERS SELECTOR (IF SEARCHED BY MOBILE) */}
        {searchedOrders.length > 1 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
            <p className="text-xs font-bold text-amber-950">
              Found {searchedOrders.length} orders associated with your search. Select an order to view status:
            </p>
            <div className="flex flex-wrap gap-2">
              {searchedOrders.map((ord, idx) => (
                <button
                  key={ord.id || idx}
                  onClick={() => setSelectedOrderIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    selectedOrderIndex === idx
                      ? 'bg-amber-700 text-white border-amber-800 shadow-sm'
                      : 'bg-white text-slate-800 border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  Order #{ord.order_number || ord.id} ({ord.order_status || 'Order Placed'})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ACTIVE ORDER TRACKING DETAILS DISPLAY */}
        {currentOrder && (
          <div className="space-y-6 animate-fade-in">
            
            {/* ORDER SUMMARY HEADER CARD */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-md space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold text-slate-900 font-serif-heading">
                      Order #{currentOrder.order_number || currentOrder.id}
                    </h2>
                    <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                      isCancelled 
                        ? 'bg-rose-100 text-rose-800 border-rose-300' 
                        : stageIndex === 4
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-amber-100 text-amber-900 border-amber-300'
                    }`}>
                      {currentOrder.order_status || 'Order Placed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold mt-1">
                    Placed on {currentOrder.created_at ? new Date(currentOrder.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Total Amount</p>
                  <p className="text-2xl font-black text-amber-900">₹{currentOrder.total_amount}</p>
                  <p className="text-[11px] text-emerald-700 font-bold flex items-center sm:justify-end gap-1">
                    <ShieldCheck size={13} />
                    <span>{currentOrder.payment_method || 'PhonePe UPI'} (Paid)</span>
                  </p>
                </div>
              </div>

              {/* 5-STAGE VISUAL TRACKING TIMELINE */}
              {isCancelled ? (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                    <AlertCircle size={24} />
                  </div>
                  <h3 className="text-base font-extrabold text-rose-900">Order Cancelled</h3>
                  <p className="text-xs text-rose-700 max-w-md mx-auto">
                    This order has been cancelled by administrator or user request. If you have questions regarding refunds, please contact customer care below.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Live Delivery Progress
                    </h3>
                    {currentOrder.estimated_delivery && (
                      <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                        Est. Delivery: {currentOrder.estimated_delivery}
                      </span>
                    )}
                  </div>

                  {/* Horizontal Desktop Timeline */}
                  <div className="hidden md:flex items-center justify-between relative pt-2 pb-4">
                    {/* Connecting Progress Line */}
                    <div className="absolute top-7 left-8 right-8 h-1 bg-slate-200 -z-0">
                      <div 
                        className="h-full bg-gradient-to-r from-amber-600 to-amber-500 transition-all duration-700"
                        style={{ width: `${(stageIndex / (ORDER_STAGES.length - 1)) * 100}%` }}
                      ></div>
                    </div>

                    {ORDER_STAGES.map((stage, idx) => {
                      const isDone = idx <= stageIndex;
                      const isCurrent = idx === stageIndex;
                      const IconComp = stage.icon;

                      return (
                        <div key={stage.key} className="flex flex-col items-center text-center w-28 relative z-10">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                            isCurrent
                              ? 'bg-amber-600 text-white border-amber-800 ring-4 ring-amber-100 scale-110 shadow-lg'
                              : isDone
                              ? 'bg-amber-700 text-white border-amber-800'
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            <IconComp size={20} />
                          </div>
                          <span className={`text-xs font-bold mt-2.5 ${isCurrent ? 'text-amber-900 font-extrabold scale-105' : isDone ? 'text-slate-900' : 'text-slate-400'}`}>
                            {stage.label}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium leading-tight mt-0.5 max-w-[100px]">
                            {stage.desc}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Vertical Mobile Timeline */}
                  <div className="md:hidden space-y-4 pt-2">
                    {ORDER_STAGES.map((stage, idx) => {
                      const isDone = idx <= stageIndex;
                      const isCurrent = idx === stageIndex;
                      const IconComp = stage.icon;

                      return (
                        <div key={stage.key} className="flex items-start gap-3">
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center border shrink-0 mt-0.5 ${
                            isCurrent
                              ? 'bg-amber-600 text-white border-amber-800 ring-2 ring-amber-200'
                              : isDone
                              ? 'bg-amber-700 text-white border-amber-800'
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            <IconComp size={16} />
                          </div>
                          <div>
                            <p className={`text-xs font-bold ${isCurrent ? 'text-amber-900 font-extrabold' : isDone ? 'text-slate-900' : 'text-slate-400'}`}>
                              {stage.label}
                            </p>
                            <p className="text-[11px] text-slate-500 font-medium">
                              {stage.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>
              )}

              {/* COURIER & SHIPMENT DETAILS CARD (IF SHIPPED) */}
              {(currentOrder.courier_name || currentOrder.tracking_number) && (
                <div className="bg-amber-50/70 border border-amber-200/70 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Courier Partner</p>
                    <p className="text-xs font-extrabold text-slate-900">
                      {currentOrder.courier_name || 'Express Logistics'}
                    </p>
                    {currentOrder.tracking_number && (
                      <p className="text-xs text-slate-600 font-medium flex items-center gap-1.5">
                        <span>AWB / Tracking:</span>
                        <span className="font-mono font-bold text-slate-900">{currentOrder.tracking_number}</span>
                      </p>
                    )}
                  </div>

                  {currentOrder.transaction_id && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(currentOrder.transaction_id)}
                        className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedTxn ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                        <span>{copiedTxn ? 'Txn ID Copied!' : 'Copy PhonePe Txn ID'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

            </div>

            {/* ORDER ITEMS & DELIVERY ADDRESS GRID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* LEFT 2 COLS: ORDER ITEMS LIST */}
              <div className="md:col-span-2 bg-white border border-slate-200 rounded-3xl p-6 shadow-md space-y-4">
                <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-3">
                  Ordered Items ({currentOrder.items ? currentOrder.items.length : 1})
                </h3>

                <div className="divide-y divide-slate-100 space-y-3 pt-1">
                  {(currentOrder.items && currentOrder.items.length > 0) ? (
                    currentOrder.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-4 pt-3 first:pt-0">
                        <img loading="lazy" decoding="async"
                          src={item.image || '/images/asafoetida_cake.webp'}
                          alt={item.product_name}
                          className="w-14 h-14 object-cover rounded-xl border border-slate-200 shrink-0 bg-slate-50"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-extrabold text-slate-900 truncate">
                            {item.product_name || item.name || 'Y.G Product'}
                          </h4>
                          <p className="text-[11px] text-slate-500 font-semibold">
                            SKU: {item.sku || 'yg-hm-500'} | Qty: <span className="font-extrabold text-slate-800">{item.quantity}</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-black text-amber-900">₹{item.price * item.quantity}</p>
                          <p className="text-[10px] text-slate-400">₹{item.price} each</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-4 pt-2">
                      <img loading="lazy" decoding="async"
                        src="/images/health_mix.webp"
                        alt="Y.G Health Mix"
                        className="w-14 h-14 object-cover rounded-xl border border-slate-200 shrink-0 bg-slate-50"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-extrabold text-slate-900">
                          Buy Y.G 500g Health Mix (+ Free 50g Premium Hing)
                        </h4>
                        <p className="text-[11px] text-slate-500 font-semibold">
                          SKU: yg-hm-500 | Qty: <span className="font-extrabold text-slate-800">1</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-black text-amber-900">₹{currentOrder.total_amount || 335}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-4 text-xs font-bold text-slate-600 flex justify-between">
                  <span>Shipping & Delivery Fee</span>
                  <span className="text-emerald-700 uppercase">FREE (Prepaid Offer)</span>
                </div>
              </div>

              {/* RIGHT 1 COL: DELIVERY & CUSTOMER INFO */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-md space-y-4 h-fit">
                <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
                  <MapPin size={16} className="text-amber-700" />
                  <span>Delivery Address</span>
                </h3>

                <div className="space-y-2 text-xs">
                  <p className="font-extrabold text-slate-900 text-sm">
                    {currentOrder.customer_name || 'Customer'}
                  </p>
                  <p className="text-slate-600 leading-relaxed font-medium">
                    {currentOrder.shipping_address || currentOrder.address || 'Address provided at checkout'}
                  </p>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-slate-600 font-medium">
                    <p className="flex items-center gap-2">
                      <Phone size={14} className="text-amber-700 shrink-0" />
                      <span className="font-bold text-slate-800">{currentOrder.customer_phone || 'Contact provided'}</span>
                    </p>
                    {currentOrder.customer_email && (
                      <p className="text-[11px] text-slate-500 truncate">
                        {currentOrder.customer_email}
                      </p>
                    )}
                  </div>
                </div>

                {/* HELP & SUPPORT LINK */}
                <div className="pt-3 border-t border-slate-100">
                  <a
                    href="https://wa.me/917200622221?text=Hi%20Y.G%20Support,%20I%20want%20to%20inquire%20about%20my%20Order%20ID%3A%20"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 border border-emerald-200 transition cursor-pointer"
                  >
                    <MessageCircle size={16} className="text-emerald-600" />
                    <span>Need Help? Chat on WhatsApp</span>
                  </a>
                </div>

              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}
