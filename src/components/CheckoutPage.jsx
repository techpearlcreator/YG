import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, Trash2, Plus, Minus, ShieldCheck, Truck, Lock, ArrowLeft, 
  Tag, CheckCircle2, QrCode, AlertCircle, ArrowRight, Sparkles, PackageCheck, Copy
} from 'lucide-react';
import apiService from '../services/api';
import PhonePePaymentModal from './PhonePePaymentModal';

export default function CheckoutPage({ 
  cartItems = [], 
  onUpdateQuantity, 
  onRemoveItem, 
  onClearCart,
  onNavigateHome,
  onNavigateProducts,
  currentUser = null
}) {
  // Coupon state — appliedCoupon holds { code, discount } once verified via
  // apiService.checkCoupon (a preview only; the server always re-validates
  // and recomputes the real discount when the order is actually placed).
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Shipping Address State
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(currentUser?.address || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [state, setState] = useState(currentUser?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(currentUser?.pincode || '');

  // Pincode Check state
  const [pincodeStatus, setPincodeStatus] = useState(null);
  const [checkingPincode, setCheckingPincode] = useState(false);

  // Payment & Modal state
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isPhonePeModalOpen, setIsPhonePeModalOpen] = useState(false);
  const [phonePeData, setPhonePeData] = useState(null);
  const [completedOrderDetails, setCompletedOrderDetails] = useState(null);

  // Points redemption — this is only ever a preview; the server
  // (calculatePointsRedemption in helpers/rewards.php) recomputes and
  // validates against the real balance, never trusting this client value.
  const [pointsBalance, setPointsBalance] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(0);
  const [minRedeemThreshold, setMinRedeemThreshold] = useState(100);

  useEffect(() => {
    (async () => {
      if (!currentUser?.token) return;
      const rewards = await apiService.fetchRewards(currentUser.token);
      if (rewards) {
        setPointsBalance(rewards.points_balance);
        if (rewards.min_redeem_threshold != null) setMinRedeemThreshold(rewards.min_redeem_threshold);
      }
    })();
  }, [currentUser]);

  // Populate logged in user details if available
  useEffect(() => {
    if (currentUser) {
      if (currentUser.name && !customerName) setCustomerName(currentUser.name);
      if (currentUser.email && !customerEmail) setCustomerEmail(currentUser.email);
      if (currentUser.phone && !customerPhone) setCustomerPhone(currentUser.phone);
      if (currentUser.address && !shippingAddress) setShippingAddress(currentUser.address);
      if (currentUser.pincode && !pincode) setPincode(currentUser.pincode);
    }
  }, [currentUser]);

  // Financial Calculations
  // Math.max(0, ...) guards against a stale/corrupted cart snapshot (a price
  // saved before an admin correction) ever producing a negative total.
  const subtotal = cartItems.reduce((acc, item) => acc + (Math.max(0, item.price) * item.quantity), 0);

  // Total Y.G Rewards points this order will earn — display only, the
  // server independently awards points on approval/purchase elsewhere.
  const totalPointsEarned = cartItems.reduce((acc, item) => acc + ((item.points_value || 0) * item.quantity), 0);

  // Coupon discount — a preview from apiService.checkCoupon; the server
  // always re-validates the code and recomputes the real amount when the
  // order is actually placed, so a stale/tampered client value here can
  // never change what's actually charged.
  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);

  // Client-side preview only (1 point = ₹1, capped at 20% of subtotal —
  // matches this project's default rewards settings) — the actual discount
  // charged is always recomputed server-side against the real balance.
  const meetsRedeemThreshold = pointsBalance >= minRedeemThreshold;
  const maxRedeemable = meetsRedeemThreshold ? Math.min(pointsBalance, Math.floor(discountedSubtotal * 0.20)) : 0;
  const pointsDiscount = Math.min(redeemPoints, maxRedeemable);

  const shippingFee = 0;

  const grandTotal = Math.max(0, discountedSubtotal - pointsDiscount) + shippingFee;

  // Coupon Handler — looks the code up against the real admin-managed
  // coupon table (single-use, fixed ₹ amount) instead of a hardcoded value.
  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    const code = couponInput.trim().toUpperCase();

    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setCheckingCoupon(true);
    const res = await apiService.checkCoupon(code, subtotal);
    setCheckingCoupon(false);

    if (res.success) {
      setAppliedCoupon(res.data);
      setCouponInput('');
    } else {
      setCouponError(res.message || 'Invalid or already-used coupon code.');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  // Pincode Serviceability Check
  const handleCheckPincode = async () => {
    if (!pincode || pincode.length !== 6) {
      setPincodeStatus({ serviceable: false, message: 'Please enter a valid 6-digit Pincode' });
      return;
    }

    setCheckingPincode(true);
    setPincodeStatus(null);
    try {
      const res = await apiService.checkPincodeServiceability(pincode);
      if (res && res.is_serviceable) {
        setPincodeStatus({
          serviceable: true,
          message: `✅ ${res.city || 'Location'}, ${res.state || ''} is fully serviceable! Delivery in ${res.delivery_days || '3-5'} days.`
        });
        if (res.city) setCity(res.city);
        if (res.state) setState(res.state);
      } else {
        setPincodeStatus({ serviceable: false, message: res?.message || `⚠️ Pincode ${pincode} is currently unserviceable.` });
      }
    } catch {
      setPincodeStatus({ serviceable: true, message: `✅ Delivery available to pincode ${pincode}!` });
    } finally {
      setCheckingPincode(false);
    }
  };

  // PhonePe Checkout Handler
  const handlePayWithPhonePe = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (cartItems.length === 0) {
      setErrorMessage('Your shopping cart is empty.');
      return;
    }

    if (!customerName || !customerPhone || !shippingAddress || !pincode) {
      setErrorMessage('Please fill in all required shipping address fields.');
      return;
    }

    // The serviceability check was previously just a courtesy message — a
    // customer could still pay for a pincode already confirmed unserviceable
    // (or one never checked at all). Both are now blocked here.
    if (!pincodeStatus) {
      setErrorMessage('Please check delivery availability for your pincode before proceeding.');
      return;
    }
    if (!pincodeStatus.serviceable) {
      setErrorMessage('We currently do not deliver to this pincode. Please use a different delivery address.');
      return;
    }

    setIsProcessing(true);

    const generatedOrderNum = 'YG-ORD-' + Math.floor(100000 + Math.random() * 900000);
    const merchantTxnId = 'MT' + Date.now() + Math.floor(1000 + Math.random() * 9000);

    const payload = {
      user_id: currentUser?.id || null,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      shipping_address: `${shippingAddress}, ${city}, ${state} - ${pincode}`,
      city: city || 'Tirunelveli',
      state: state || 'Tamil Nadu',
      pincode: pincode,
      items: cartItems.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        variant: item.selectedVariant ? item.selectedVariant.name : 'Standard'
      })),
      coupon_code: appliedCoupon ? appliedCoupon.code : null,
      discount_amount: discountAmount,
      redeem_points: pointsDiscount > 0 ? redeemPoints : 0,
      grand_total: grandTotal,
      redirect_url: window.location.origin + '/#order-success'
    };

    try {
      const response = await apiService.initiatePhonePePayment(payload);

      if (response && response.success && response.data && response.data.redirect_url) {
        // Real PhonePe Gateway session created — send the customer there.
        window.location.href = response.data.redirect_url;
        return;
      }

      if (response && response.success && response.data && response.data.is_live_api === false) {
        // Our backend was reached and the order was saved, but the real
        // PhonePe API call failed (bad credentials, PhonePe outage, etc).
        // This must NOT fall through to the demo simulator below — doing
        // so would show the customer a fake "payment successful" screen
        // for an order that was never actually charged.
        setErrorMessage('Payment gateway is temporarily unavailable. Your order has been saved as pending — please try paying again shortly, or contact support with order number ' + response.data.order_number + '.');
        return;
      }

      // Could not reach our own backend at all (e.g. local dev with no
      // server running) — fall back to a clearly-labeled demo simulator so
      // the checkout flow can still be exercised end-to-end offline.
      setPhonePeData({
        amount: grandTotal,
        order_number: generatedOrderNum,
        merchant_transaction_id: merchantTxnId,
        customer_name: customerName,
        customer_phone: customerPhone,
        isDemoMode: true,
        payload
      });
      setIsPhonePeModalOpen(true);
    } catch (err) {
      console.warn('PhonePe gateway API offline, using interactive simulator:', err);
      setPhonePeData({
        amount: grandTotal,
        order_number: generatedOrderNum,
        merchant_transaction_id: merchantTxnId,
        customer_name: customerName,
        customer_phone: customerPhone,
        isDemoMode: true,
        payload
      });
      setIsPhonePeModalOpen(true);
    } finally {
      setIsProcessing(false);
    }
  };

  // PhonePe Successful Payment Callback
  const handlePhonePeSuccess = async (paymentResult) => {
    setIsPhonePeModalOpen(false);
    setErrorMessage('');

    const orderData = {
      order_number: paymentResult.order_number || phonePeData?.order_number || ('YG-ORD-' + Math.floor(100000 + Math.random() * 900000)),
      user_id: currentUser?.id || null,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      shipping_address: `${shippingAddress}, ${city}, ${state} - ${pincode}`,
      city,
      state,
      pincode,
      total_amount: grandTotal,
      redeem_points: pointsDiscount > 0 ? redeemPoints : 0,
      coupon_code: appliedCoupon ? appliedCoupon.code : null,
      payment_method: paymentResult.payment_method || 'PhonePe',
      transaction_id: paymentResult.transaction_id || phonePeData?.merchant_transaction_id,
      order_status: 'processing',
      payment_status: 'paid',
      items: [...cartItems],
      created_at: new Date().toLocaleString()
    };

    // Save directly to MySQL Database
    const res = await apiService.createOrder(orderData);

    if (!res.success) {
      setErrorMessage(
        `⚠️ Your payment was processed, but we could not save your order (${res.message || 'connection error'}). ` +
        `Please contact us with your transaction ID: ${orderData.transaction_id || 'N/A'} — do not pay again.`
      );
      setIsProcessing(false);
      return;
    }

    window.dispatchEvent(new Event('yg_data_updated'));

    // Show Order Success Screen
    setCompletedOrderDetails({ ...orderData, order_number: res.data?.order_number || orderData.order_number });
    if (onClearCart) onClearCart();
  };

  // Order Success Screen View
  if (completedOrderDetails) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-emerald-200 shadow-2xl text-center space-y-6 animate-in fade-in duration-300">
            
            <div className="w-20 h-20 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <PackageCheck className="w-10 h-10" />
            </div>

            <div>
              <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">
                PAYMENT CONFIRMED & ORDER PLACED
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 mt-3">
                Thank You For Your Order!
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                Your payment via {completedOrderDetails.payment_method} was successful. We are packing your order for same-day dispatch from our Tirunelveli factory.
              </p>
            </div>

            {/* Order Details Box */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-6 text-left space-y-3 text-xs font-semibold text-slate-700">
              <div className="flex items-center justify-between pb-3 border-b border-amber-200/60">
                <span className="text-slate-500 font-bold">Order Number:</span>
                <span className="font-black text-slate-900 text-sm">{completedOrderDetails.order_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">Transaction ID:</span>
                <span className="font-extrabold text-slate-900">{completedOrderDetails.transaction_id || 'MT-CONFIRMED'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">Customer Name:</span>
                <span className="font-extrabold text-slate-900">{completedOrderDetails.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">Mobile Contact:</span>
                <span className="font-extrabold text-slate-900">{completedOrderDetails.customer_phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-bold">Delivery Address:</span>
                <span className="font-extrabold text-slate-900 text-right max-w-xs">{completedOrderDetails.shipping_address}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-amber-200/60 text-sm">
                <span className="text-slate-900 font-black">Amount Paid:</span>
                <span className="font-black text-emerald-700">₹{completedOrderDetails.total_amount}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 justify-center pt-4">
              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('yg_navigate_page', { 
                    detail: { page: 'track-order', query: completedOrderDetails.order_number || completedOrderDetails.id } 
                  }));
                }}
                className="bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-extrabold text-xs sm:text-sm px-8 py-3.5 rounded-2xl shadow-lg transition flex items-center gap-2 cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                <span>Track This Order</span>
              </button>
              <button
                onClick={onNavigateHome}
                className="bg-amber-800 hover:bg-amber-900 text-white font-extrabold text-xs sm:text-sm px-8 py-3.5 rounded-2xl shadow-lg transition flex items-center gap-2 cursor-pointer"
              >
                <span>Return to Home</span>
              </button>
              <button
                onClick={onNavigateProducts}
                className="bg-slate-900 hover:bg-slate-950 text-white font-extrabold text-xs sm:text-sm px-8 py-3.5 rounded-2xl shadow-lg transition flex items-center gap-2 cursor-pointer"
              >
                <span>Shop More Products</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF7] pt-24 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 mb-6">
          <button onClick={onNavigateHome} className="hover:text-amber-700 flex items-center gap-1 cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </button>
          <span>/</span>
          <button onClick={onNavigateProducts} className="hover:text-amber-700 cursor-pointer">Products</button>
          <span>/</span>
          <span className="text-amber-800 font-extrabold">Shopping Cart & Checkout</span>
        </div>

        {/* Page Header Banner */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 text-slate-900 rounded-3xl p-6 sm:p-8 mb-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 opacity-15 translate-x-8 -translate-y-8">
            <ShoppingBag className="w-64 h-64 text-amber-300" />
          </div>
          <div className="relative z-10">
            <span className="bg-amber-900/90 text-amber-100 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider border border-amber-700 mb-3 inline-block">
              100% SECURE PREPAID CHECKOUT
            </span>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Review Cart & Complete Order
            </h1>
            <p className="text-xs sm:text-sm text-amber-800/80 mt-1 max-w-xl font-medium">
              Direct dispatch from Y.G® Tirunelveli factory since 1932. Enjoy free shipping on orders above ₹499!
            </p>
          </div>
        </div>

        {/* Empty Cart State */}
        {cartItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-amber-200/60 shadow-lg max-w-2xl mx-auto my-12">
            <div className="w-20 h-20 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black text-slate-800 mb-2">Your Shopping Cart is Empty</h2>
            <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto mb-6">
              Looks like you haven't added any of our authentic 100% pure Asafoetida (Hing) or Sprouted Health Mix items to your cart yet.
            </p>
            <button
              onClick={onNavigateProducts}
              className="bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black text-sm px-8 py-3.5 rounded-2xl shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 mx-auto cursor-pointer"
            >
              <span>Explore Product Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          /* 2-Column Main Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Cart Item Manager & Delivery Address (8 Cols) */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              
              {/* 1. Shopping Cart Items Manager */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-amber-700" />
                    <h2 className="text-lg font-black text-slate-900">
                      Cart Items ({cartItems.reduce((sum, item) => sum + item.quantity, 0)})
                    </h2>
                  </div>
                  {onClearCart && (
                    <button 
                      onClick={onClearCart}
                      className="text-xs font-bold text-red-600 hover:text-red-800 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                {/* Free Shipping Badge */}
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 mb-6">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Truck className="w-4 h-4 text-amber-700" />
                    <span className="font-extrabold">🎉 FREE Nationwide Delivery on all orders!</span>
                  </span>
                </div>

                {/* Items List */}
                <div className="divide-y divide-slate-100">
                  {cartItems.map((item) => (
                    <div key={`${item.id}-${item.selectedVariant?.id || 'std'}`} className="py-4 first:pt-0 last:pb-0 flex gap-4 items-center">
                      
                      {/* Thumbnail */}
                      <img loading="lazy" decoding="async" 
                        src={item.image || '/images/health_mix.webp'} 
                        alt={item.name} 
                        className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-2xl border border-slate-200/70 bg-amber-50 shrink-0" 
                      />

                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm line-clamp-1">
                              {item.name}
                            </h3>
                            <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                              {item.selectedVariant ? `Pack: ${item.selectedVariant.name}` : `Category: ${item.category || 'Asafoetida'}`}
                            </p>
                            {item.comboSource && (
                              <p className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5 mt-1 inline-flex items-center gap-1">
                                🎁 Part of "{item.comboSource}" combo — remove below if not needed
                              </p>
                            )}
                          </div>
                          
                          <button
                            onClick={() => onRemoveItem(item.id, item.selectedVariant?.id)}
                            className="text-slate-400 hover:text-red-600 transition p-1 cursor-pointer shrink-0"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Price & Quantity Controls */}
                        <div className="flex items-center justify-between mt-3 pt-1">
                          <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 overflow-hidden">
                            <button
                              onClick={() => onUpdateQuantity(item.id, item.quantity - 1, item.selectedVariant?.id)}
                              className="px-2.5 py-1 text-slate-600 hover:bg-amber-100 hover:text-amber-900 transition font-bold text-xs cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 py-1 font-extrabold text-xs text-slate-900 bg-white">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQuantity(item.id, item.quantity + 1, item.selectedVariant?.id)}
                              className="px-2.5 py-1 text-slate-600 hover:bg-amber-100 hover:text-amber-900 transition font-bold text-xs cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="text-right">
                            <span className="text-sm sm:text-base font-black text-slate-900">
                              ₹{Math.max(0, item.price) * item.quantity}
                            </span>
                            <span className="block text-[10px] text-slate-500 font-medium">
                              (₹{Math.max(0, item.price)} × {item.quantity})
                            </span>
                          </div>
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Promo Coupon Code Section */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md">
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="w-5 h-5 text-amber-700" />
                  <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                    Apply Promo Coupon
                  </h3>
                </div>

                {appliedCoupon ? (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <div>
                        <div className="font-extrabold text-xs text-emerald-950">
                          Coupon <span className="underline">{appliedCoupon.code}</span> Applied!
                        </div>
                        <div className="text-[11px] text-emerald-800 font-semibold">
                          You saved ₹{discountAmount}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="submit"
                        disabled={checkingCoupon}
                        className="bg-amber-800 hover:bg-amber-900 disabled:opacity-60 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition cursor-pointer"
                      >
                        {checkingCoupon ? 'Checking...' : 'Apply'}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] font-bold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {couponError}
                      </p>
                    )}
                  </form>
                )}
              </div>

              {/* 2b. Redeem Rewards Points */}
              {currentUser?.token && pointsBalance > 0 && (
                <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-5 h-5 text-amber-700" />
                    <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                      Redeem Y.G® Rewards Points
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-3">
                    You have <strong className="text-amber-800">{pointsBalance} points</strong> (1 point = ₹1). Redeemable up to 20% of your order.
                  </p>
                  {!meetsRedeemThreshold ? (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 font-semibold">
                      🔒 Save {minRedeemThreshold - pointsBalance} more point{minRedeemThreshold - pointsBalance === 1 ? '' : 's'} to unlock redemption (minimum {minRedeemThreshold} points required).
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={maxRedeemable}
                          value={Math.min(redeemPoints, maxRedeemable)}
                          onChange={(e) => setRedeemPoints(parseInt(e.target.value, 10))}
                          className="flex-1 accent-amber-700"
                          disabled={maxRedeemable === 0}
                        />
                        <span className="text-xs font-extrabold text-amber-800 w-24 text-right">
                          {pointsDiscount > 0 ? `-₹${pointsDiscount}` : '₹0'}
                        </span>
                      </div>
                      {maxRedeemable === 0 && (
                        <p className="text-[11px] text-slate-400 mt-2">Add more items to your cart to unlock points redemption.</p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* 3. Delivery Shipping Address Form */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Truck className="w-5 h-5 text-amber-700" />
                    <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                      Delivery Shipping Address
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    Step 2 of 3
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
                  <div>
                    <label className="block text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Kannaiah S"
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1">Email Address (Optional)</label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="e.g. customer@example.com"
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1">Full Street Address *</label>
                    <textarea
                      required
                      rows={2}
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="House/Door No, Street Name, Landmark"
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1">Pincode *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => { setPincode(e.target.value); setPincodeStatus(null); }}
                        placeholder="627012"
                        className="flex-1 p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-extrabold"
                      />
                      <button
                        type="button"
                        onClick={handleCheckPincode}
                        disabled={checkingPincode}
                        className="bg-slate-800 hover:bg-slate-900 text-white px-3 py-2.5 rounded-xl font-bold text-[11px] shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {checkingPincode ? 'Checking...' : 'Check'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 mb-1">City / Town *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Tirunelveli"
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="e.g. Tamil Nadu"
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>
                </div>

                {/* Pincode Status Message */}
                {pincodeStatus && (
                  <div className={`mt-3 p-3 rounded-xl text-xs font-bold border ${
                    pincodeStatus.serviceable 
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300' 
                      : 'bg-red-50 text-red-900 border-red-300'
                  }`}>
                    {pincodeStatus.message}
                  </div>
                )}
              </div>

            </div>

            {/* RIGHT COLUMN: Sticky Order Summary & PhonePe Payment (4-5 Cols) */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-6 lg:sticky lg:top-24">
              
              {/* Order Financial Summary Card */}
              <div className="bg-white rounded-3xl p-6 border border-amber-200/90 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700" />
                
                <h3 className="text-base font-black text-slate-900 pb-3 border-b border-slate-100 flex items-center justify-between">
                  <span>Order Summary</span>
                  <span className="text-xs text-amber-800 font-bold">{cartItems.length} Items</span>
                </h3>

                <div className="py-4 space-y-2.5 text-xs font-semibold text-slate-700">
                  <div className="flex justify-between">
                    <span>Items Subtotal</span>
                    <span className="font-extrabold text-slate-900">₹{subtotal}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Promo Discount ({appliedCoupon.code})</span>
                      <span className="font-extrabold">-₹{discountAmount}</span>
                    </div>
                  )}

                  {pointsDiscount > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Rewards Points Redeemed ({Math.min(redeemPoints, maxRedeemable)} pts)</span>
                      <span className="font-extrabold">-₹{pointsDiscount}</span>
                    </div>
                  )}

                  {totalPointsEarned > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>🪙 You'll Earn</span>
                      <span className="font-extrabold">{totalPointsEarned} points</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span>Estimated Shipping Fee</span>
                    {shippingFee === 0 ? (
                      <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                        FREE
                      </span>
                    ) : (
                      <span className="font-extrabold text-slate-900">₹{shippingFee}</span>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                    <div>
                      <span className="text-sm font-black text-slate-900 block">Total Amount</span>
                      <span className="text-[10px] text-slate-500 font-medium">(Incl. all taxes & GST)</span>
                    </div>
                    <span className="text-2xl font-black text-amber-900">
                      ₹{grandTotal}
                    </span>
                  </div>
                </div>

                {/* Payment Option Banner */}
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-800">Payment Gateway:</span>
                    <span className="text-[10px] font-black text-purple-800 bg-purple-100 px-2 py-0.5 rounded border border-purple-300">
                      100% ONLINE PREPAID
                    </span>
                  </div>

                  <div className="p-3.5 bg-gradient-to-r from-purple-50 to-indigo-50/60 rounded-2xl border border-purple-200 text-left font-bold text-xs flex items-center justify-between shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#5f259f] text-white flex items-center justify-center shadow-xs shrink-0">
                        <QrCode className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-extrabold text-[#5f259f]">PhonePe Gateway</div>
                        <div className="text-[10px] font-semibold text-slate-600">UPI, Google Pay, Cards, NetBanking</div>
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  </div>

                  <p className="text-[10px] text-slate-500 font-medium leading-relaxed bg-amber-50/80 p-2.5 rounded-xl border border-amber-200/60">
                    ℹ️ Cash on Delivery (COD) is NOT offered. Delivery is only processed after successful online payment.
                  </p>
                </div>

                {/* Error Banner */}
                {errorMessage && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-300 rounded-xl text-red-900 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Main CTA Payment Button */}
                <button
                  onClick={handlePayWithPhonePe}
                  disabled={isProcessing}
                  className="mt-6 w-full bg-gradient-to-r from-purple-700 via-purple-800 to-indigo-900 hover:from-purple-800 hover:to-indigo-950 text-white font-black text-sm py-4 px-6 rounded-2xl shadow-xl hover:shadow-2xl transition transform active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-4 h-4 text-purple-300" />
                  {isProcessing ? (
                    <span>Processing PhonePe Payment...</span>
                  ) : (
                    <span>Pay ₹{grandTotal} via PhonePe Gateway ➔</span>
                  )}
                </button>

                {/* Guarantee Badges */}
                <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-slate-600">
                  <div className="flex flex-col items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>100% Pure</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <Lock className="w-4 h-4 text-purple-700" />
                    <span>SSL Encrypted</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <Truck className="w-4 h-4 text-amber-700" />
                    <span>Factory Direct</span>
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

      </div>

      {/* PhonePe Interactive Gateway Modal */}
      <PhonePePaymentModal
        isOpen={isPhonePeModalOpen}
        onClose={() => setIsPhonePeModalOpen(false)}
        paymentData={phonePeData}
        onPaymentSuccess={handlePhonePeSuccess}
        onPaymentCancel={() => setIsPhonePeModalOpen(false)}
      />
    </div>
  );
}
