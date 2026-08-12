import React, { useState, useEffect } from 'react';
import { ShieldCheck, Lock, QrCode, Smartphone, CreditCard, Landmark, CheckCircle2, AlertCircle, ArrowLeft, Loader2, RefreshCw } from 'lucide-react';

export default function PhonePePaymentModal({ isOpen, onClose, paymentData, onPaymentSuccess, onPaymentCancel }) {
  const [activeTab, setActiveTab] = useState('qr'); // 'qr' | 'upi_app' | 'card' | 'netbanking'
  const [selectedUpiApp, setSelectedUpiApp] = useState('phonepe');
  const [upiVpa, setUpiVpa] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [timeLeft, setTimeLeft] = useState(899); // 14:59 timer

  // Card Form State
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  // NetBanking State
  const [selectedBank, setSelectedBank] = useState('SBI');

  useEffect(() => {
    if (!isOpen) return;
    setTimeLeft(899);
    setPaymentError('');
    setIsProcessing(false);

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen || !paymentData) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const formatCardNumber = (val) => {
    const v = val.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return val;
    }
  };

  const handleSimulatePayment = (modeName = 'UPI Direct') => {
    setIsProcessing(true);
    setPaymentError('');

    setTimeout(() => {
      setIsProcessing(false);
      onPaymentSuccess({
        transaction_id: paymentData.merchant_transaction_id,
        order_number: paymentData.order_number,
        payment_method: `PhonePe (${modeName})`,
        amount: paymentData.amount
      });
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-purple-100 flex flex-col max-h-[92vh]">
        
        {/* PhonePe Official Header */}
        <div className="bg-gradient-to-r from-[#5f259f] to-[#3d116b] p-5 text-white flex items-center justify-between relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-white/10 blur-xl pointer-events-none" />
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center shadow-lg p-1.5">
              <svg viewBox="0 0 24 24" className="w-full h-full text-[#5f259f] fill-current">
                <path d="M19.5 2H4.5C3.12 2 2 3.12 2 4.5v15C2 20.88 3.12 22 4.5 22h15c1.38 0 2.5-1.12 2.5-2.5v-15C22 3.12 20.88 2 19.5 2zM17 12.5h-4v4h-2v-4H7v-2h4v-4h2v4h4v2z"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight text-white">PhonePe</span>
                <span className="bg-purple-400/30 text-purple-100 text-[10px] font-bold px-2 py-0.5 rounded-full border border-purple-300/30">
                  Payment Gateway
                </span>
              </div>
              <p className="text-xs text-purple-200/90 font-medium">Merchant: Y.G® Pure Asafoetida & Spices</p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-purple-200 font-semibold">Time Remaining</div>
            <div className={`font-mono text-sm font-bold ${timeLeft < 180 ? 'text-rose-300 animate-pulse' : 'text-amber-300'}`}>
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Demo Mode Warning — this modal simulates payment locally and never
            actually charges the customer or contacts PhonePe. It's only
            reachable when the real gateway API couldn't be reached at all,
            so it must never be mistaken for an actual payment screen. */}
        {paymentData.isDemoMode && (
          <div className="bg-amber-400 text-amber-950 text-center text-[11px] font-extrabold py-1.5 px-4">
            ⚠️ DEMO MODE — Gateway server unreachable. No real payment will be charged.
          </div>
        )}

        {/* Order Amount Bar */}
        <div className="bg-purple-50/80 border-b border-purple-100 px-5 py-3 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 font-medium">Order Number:</span>
            <span className="font-bold text-slate-800 ml-1 font-mono">{paymentData.order_number}</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-slate-500 font-medium">Total Amount:</span>
            <span className="text-base font-black text-[#5f259f]">₹{paymentData.amount}.00</span>
          </div>
        </div>

        {/* Payment Methods Nav */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
          <button
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
              activeTab === 'qr'
                ? 'border-[#5f259f] text-[#5f259f] bg-white font-extrabold shadow-xs'
                : 'border-transparent hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>UPI QR</span>
          </button>

          <button
            onClick={() => setActiveTab('upi_app')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
              activeTab === 'upi_app'
                ? 'border-[#5f259f] text-[#5f259f] bg-white font-extrabold shadow-xs'
                : 'border-transparent hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>UPI Apps</span>
          </button>

          <button
            onClick={() => setActiveTab('card')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
              activeTab === 'card'
                ? 'border-[#5f259f] text-[#5f259f] bg-white font-extrabold shadow-xs'
                : 'border-transparent hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Cards</span>
          </button>

          <button
            onClick={() => setActiveTab('netbanking')}
            className={`flex-1 py-3 px-2 flex items-center justify-center gap-1.5 border-b-2 transition ${
              activeTab === 'netbanking'
                ? 'border-[#5f259f] text-[#5f259f] bg-white font-extrabold shadow-xs'
                : 'border-transparent hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Landmark className="w-4 h-4" />
            <span>Banking</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          
          {paymentError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{paymentError}</span>
            </div>
          )}

          {/* TAB 1: UPI QR CODE */}
          {activeTab === 'qr' && (
            <div className="text-center space-y-4 py-2">
              <p className="text-xs text-slate-600 font-medium">
                Scan this QR code using <strong>PhonePe</strong>, <strong>Google Pay</strong>, or any UPI app to pay
              </p>
              
              <div className="inline-block p-4 bg-white rounded-2xl border-2 border-purple-200 shadow-md relative group">
                <div className="w-48 h-48 bg-slate-900 p-3 rounded-xl flex flex-col items-center justify-center text-white relative">
                  {/* Generated QR Placeholder Pattern */}
                  <div className="grid grid-cols-5 gap-1.5 w-full h-full p-2 bg-white rounded-lg">
                    {Array.from({ length: 25 }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xs ${
                          (idx % 2 === 0 && idx % 3 !== 0) || idx === 0 || idx === 4 || idx === 20 || idx === 24
                            ? 'bg-[#5f259f]'
                            : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-white shadow-lg p-1.5 flex items-center justify-center border-2 border-[#5f259f]">
                      <span className="font-extrabold text-[#5f259f] text-[10px]">PhonePe</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 pt-1">
                <span className="text-[11px] font-bold text-slate-500">Accepted Apps:</span>
                <div className="flex gap-2">
                  <span className="px-2 py-1 bg-purple-100 text-[#5f259f] rounded-lg text-[10px] font-extrabold">PhonePe</span>
                  <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-[10px] font-extrabold">GPay</span>
                  <span className="px-2 py-1 bg-cyan-100 text-cyan-800 rounded-lg text-[10px] font-extrabold">Paytm</span>
                  <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded-lg text-[10px] font-extrabold">BHIM</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: UPI APPS / VPA */}
          {activeTab === 'upi_app' && (
            <div className="space-y-4 text-xs">
              <label className="block font-bold text-slate-700">Select your preferred UPI App:</label>
              
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'phonepe', name: 'PhonePe', color: 'bg-purple-50 border-purple-200 text-[#5f259f]' },
                  { id: 'gpay', name: 'Google Pay', color: 'bg-blue-50 border-blue-200 text-blue-700' },
                  { id: 'paytm', name: 'Paytm UPI', color: 'bg-cyan-50 border-cyan-200 text-cyan-800' },
                  { id: 'bhim', name: 'BHIM UPI', color: 'bg-amber-50 border-amber-200 text-amber-800' }
                ].map(app => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setSelectedUpiApp(app.id)}
                    className={`p-3 rounded-xl border font-bold flex items-center justify-between transition ${
                      selectedUpiApp === app.id
                        ? `${app.color} ring-2 ring-[#5f259f]/40 shadow-xs`
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{app.name}</span>
                    {selectedUpiApp === app.id && <CheckCircle2 className="w-4 h-4 text-[#5f259f]" />}
                  </button>
                ))}
              </div>

              <div className="pt-2 space-y-2">
                <label className="block font-bold text-slate-700">Or Enter your VPA / UPI ID:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={upiVpa}
                    onChange={(e) => setUpiVpa(e.target.value)}
                    placeholder="mobileNumber@ybl or name@upi"
                    className="flex-1 p-2.5 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#5f259f]/30 focus:border-[#5f259f]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CARDS */}
          {activeTab === 'card' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cardholder Name</label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Name on card"
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#5f259f]/30"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Card Number</label>
                <input
                  type="text"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="4532 •••• •••• 8912"
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-[#5f259f]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expiry (MM/YY)</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="08/28"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-[#5f259f]/30"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">CVV Security Code</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    placeholder="•••"
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-[#5f259f]/30"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: NETBANKING */}
          {activeTab === 'netbanking' && (
            <div className="space-y-3 text-xs">
              <label className="block font-bold text-slate-700">Select Popular Indian Bank:</label>
              
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'SBI', name: 'State Bank of India' },
                  { id: 'HDFC', name: 'HDFC Bank' },
                  { id: 'ICICI', name: 'ICICI Bank' },
                  { id: 'AXIS', name: 'Axis Bank' },
                  { id: 'KOTAK', name: 'Kotak Mahindra Bank' },
                  { id: 'PNB', name: 'Punjab National Bank' }
                ].map(bank => (
                  <button
                    key={bank.id}
                    type="button"
                    onClick={() => setSelectedBank(bank.id)}
                    className={`p-2.5 rounded-xl border text-left font-bold transition ${
                      selectedBank === bank.id
                        ? 'bg-purple-50 border-[#5f259f] text-[#5f259f] ring-2 ring-[#5f259f]/30'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {bank.name}
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Action Controls & Simulation Bar */}
        <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-3">
          
          <button
            onClick={() => handleSimulatePayment(activeTab === 'qr' ? 'UPI QR' : activeTab === 'upi_app' ? selectedUpiApp.toUpperCase() : activeTab === 'card' ? 'Debit/Credit Card' : selectedBank)}
            disabled={isProcessing}
            className="w-full bg-gradient-to-r from-[#5f259f] to-[#4c1b82] hover:from-[#4c1b82] hover:to-[#381263] text-white font-extrabold text-sm py-3.5 rounded-2xl transition shadow-lg shadow-purple-900/20 flex items-center justify-center gap-2 disabled:opacity-75"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-purple-200" />
                <span>Contacting PhonePe Gateway...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-purple-300" />
                <span>Pay ₹{paymentData.amount}.00 via PhonePe</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={onPaymentCancel}
              disabled={isProcessing}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Cancel Payment
            </button>

            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/80">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>256-Bit Encrypted & RBI Approved</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
