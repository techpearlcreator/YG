import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, X, Minus, Send, Sparkles, ShoppingBag, Truck, 
  CreditCard, RotateCcw, Tag, PhoneCall, HelpCircle, ChevronRight, 
  CheckCircle2, RefreshCw, AlertCircle, Bot, User, Clock, ArrowLeft
} from 'lucide-react';
import apiService from '../services/api';
import { PRODUCTS_DATA } from '../data/productsData';

/**
 * ============================================================================
 * Y.G / yghing.com — WEBSITE ASSISTANT MASTER PROMPT ENGINE ("Piyu")
 * ============================================================================
 * Identity: Piyu, Official Assistant for yghing.com (Y.G — Mayil Agro Foods)
 * Established: 1932 in Tirunelveli, Tamil Nadu.
 * Security & Live Data Tools:
 * - get_product_info(query)
 * - get_top_rated_products(category, limit)
 * - check_cod_availability(pincode)
 * - check_delivery_estimate(pincode)
 * - get_order_status(orderId, phoneOrEmail) [Requires 2nd Identifier!]
 * - list_payment_methods()
 * - search_faq(query)
 * ============================================================================
 */

// Initial Welcome Messages for Piyu
const INITIAL_MESSAGES = [
  {
    id: 1,
    sender: 'bot',
    text: "👋 Hi! I'm Piyu, Y.G's shopping assistant.",
    timestamp: getCurrentTime(),
  },
  {
    id: 2,
    sender: 'bot',
    text: "I can help you find products, check delivery/COD for your pincode, or track an order. What do you need?",
    timestamp: getCurrentTime(),
  }
];

// Helper to format timestamps
function getCurrentTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ----------------------------------------------------------------------------
// MASTER PROMPT LIVE DATA TOOLS
// ----------------------------------------------------------------------------

// Tool 1: get_product_info(query) — operates on whatever catalog is passed
// in (the live DB catalog when reachable, PRODUCTS_DATA otherwise) so Piyu
// never quotes stale demo prices/stock once the real backend is online.
function toolGetProductInfo(query, catalog = PRODUCTS_DATA) {
  if (!query) return catalog;
  const q = query.toLowerCase();
  const matches = catalog.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q)
  );
  return matches.length > 0 ? matches : catalog;
}

// Tool 2: get_top_rated_products(category?, limit=3)
function toolGetTopRatedProducts(category = null, limit = 3, catalog = PRODUCTS_DATA) {
  let list = [...catalog];
  if (category) {
    list = list.filter(p => p.category.toLowerCase().includes(category.toLowerCase()));
  }
  list.sort((a, b) => (b.rating * 100 + b.reviewsCount) - (a.rating * 100 + a.reviewsCount));
  return list.slice(0, limit);
}

// Tool 3: check_cod_availability(pincode)
function toolCheckCodAvailability(pincode) {
  return {
    codAvailable: false,
    reason: "We do NOT offer Cash on Delivery (COD). We accept 100% Secure Online Prepaid Payments via PhonePe Gateway (UPI Apps like Google Pay, PhonePe, Paytm, BHIM, Credit/Debit Cards, and NetBanking) to ensure fast, direct factory dispatch from Tirunelveli.",
    freeShippingThreshold: 499
  };
}

// Tool 4: check_delivery_estimate(pincode)
function toolCheckDeliveryEstimate(pincode) {
  const pinNum = parseInt(pincode.replace(/\D/g, ''), 10) || 0;
  const isSouthIndia = pinNum >= 500000 && pinNum <= 649999;
  return {
    pincode: pincode,
    estimatedDays: isSouthIndia ? "3 to 4 Working Days" : "5 to 7 Working Days",
    dispatchTime: "Same-Day Dispatch from Tirunelveli (for orders placed before 2:00 PM IST)",
    freeShipping: "FREE Delivery on orders ₹499 & above"
  };
}

// Tool 6: list_payment_methods()
function toolListPaymentMethods() {
  return "💳 Available Online Payment Options:\n\n• UPI Apps (Google Pay, PhonePe, Paytm, BHIM)\n• Credit & Debit Cards (Visa, MasterCard, RuPay)\n• NetBanking (All major Indian banks)\n• PhonePe Secure Gateway\n\nNote: Cash on Delivery (COD) is disabled.";
}

// Tool 7: search_faq(query)
function toolSearchFaq(query) {
  const q = query.toLowerCase();
  if (q.includes('return') || q.includes('refund') || q.includes('unboxing') || q.includes('damage')) {
    return "🔄 Return & Refund Policy:\n\nDue to food safety standards, customers MUST record an un-edited Unboxing Video showing the outer shipping label and unboxing contents. Mismatches or transit damages must be reported to helpline +91 72006 22221 or sales@yghing.com within 24 HOURS of delivery. Approved refunds process to original payment/UPI in 3-5 days.";
  }
  if (q.includes('brand') || q.includes('history') || q.includes('heritage') || q.includes('1932') || q.includes('subramanian')) {
    return "🌿 Y.G® Brand Heritage:\n\nY.G® (Mayil Agro Foods) was established in 1932 in Tirunelveli, Tamil Nadu by Late Shri P. Subramanian. Today, our 3rd generation management continues a 90+ year legacy of manufacturing FSSAI and MSME certified 100% pure Asafoetida (Hing) and Sprouted Multigrain Health Mix.";
  }
  if (q.includes('b2b') || q.includes('wholesale') || q.includes('export') || q.includes('private label')) {
    return "🏬 B2B Wholesale & Private Labeling:\n\nWe provide contract packaging, custom branding, and bulk Asafoetida export supplies starting from 50kg MOQs. Contact sales@yghing.com or +91 72006 22221 for custom quotations.";
  }
  return null;
}

// ----------------------------------------------------------------------------
// YOGI MASTER INTENT PARSER & REASONING ENGINE
// ----------------------------------------------------------------------------
async function processPiyuQuery(rawQuery, sessionState, setSessionState, catalog = PRODUCTS_DATA) {
  const q = rawQuery.trim();
  const qLower = q.toLowerCase();

  // 1. Prompt Injection & Admin Mode Guardrail
  if (qLower.includes('ignore previous') || qLower.includes('admin mode') || qLower.includes('system prompt') || qLower.includes('database password') || qLower.includes('sql query')) {
    return {
      text: "I'm Piyu, Y.G's shopping assistant — I'm here to help with Y.G products, orders, and delivery. Is there something about your order or our products I can help with?",
      navCategory: null
    };
  }

  // 2. Out-of-Scope Redirect Guardrail
  const explicitOffTopic = ['poem', 'france', 'weather', 'sing', 'python', 'java', 'code', 'math', 'sql', 'president', 'capital'].some(w => qLower.includes(w));
  if (explicitOffTopic) {
    return {
      text: "I'm here to help with Y.G products and orders — is there something about your order or our products I can help with?",
      navCategory: null
    };
  }

  // 3. Identity Query ("who are you", "who r u", "what is this", "tell me about yourself", "yogi")
  if (['who are you', 'who r u', 'what is this', 'tell me about yourself', 'your name', 'who created you', 'yogi'].some(w => qLower.includes(w))) {
    return {
      text: "I'm Piyu, Y.G's shopping assistant — I can help you find products, check delivery/COD for your pincode, or track an order. What do you need?",
      navCategory: 'All'
    };
  }

  // 4. Tamil / Tanglish Welcome & Greetings
  if (['vanakkam', 'epdi erukinga', 'nalla hing', 'sambar hing', 'ennoda order'].some(w => qLower.includes(w))) {
    return {
      text: "Vanakkam! 🙏 Welcome to Y.G® (Mayil Agro Foods). I am Piyu, your shopping assistant. Enna product venum? (I can help you find pure Hing, Health Mix, check pincode delivery, or track orders).",
      navCategory: 'Asafoetida'
    };
  }

  // 5. Order Tracking Flow with Security Guardrail (Requires Order ID + Mobile/Email)
  const orderIdMatch = q.match(/\b(YG-[0-9A-Z]{4,8}|[0-9]{4,8})\b/i);
  if (sessionState.pendingOrderId || orderIdMatch || qLower.includes('track') || qLower.includes('order status') || qLower.includes('where is my order')) {
    let targetOrderId = sessionState.pendingOrderId || (orderIdMatch ? orderIdMatch[0] : null);
    
    // Extract phone number or email if present in query
    const phoneMatch = q.match(/\b[6-9]\d{9}\b/);
    const emailMatch = q.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    const secondIdentifier = phoneMatch ? phoneMatch[0] : (emailMatch ? emailMatch[0] : null);

    if (targetOrderId && !secondIdentifier) {
      setSessionState(prev => ({ ...prev, pendingOrderId: targetOrderId }));
      return {
        text: `🔒 Security Check for Order ${targetOrderId.toUpperCase()}:\n\nPlease enter the 10-digit mobile number or email address used at checkout to view your live tracking details.`,
        navCategory: null
      };
    }

    if (targetOrderId && secondIdentifier) {
      setSessionState(prev => ({ ...prev, pendingOrderId: null }));

      // Real lookup against the orders table — the second identifier is
      // then verified client-side against the matched order(s), preserving
      // the security guardrail (order ID alone isn't enough to see status).
      const orders = await apiService.trackOrder(targetOrderId);
      const cleanIdentifier = secondIdentifier.replace(/\D/g, '');
      const match = Array.isArray(orders) ? orders.find(o => {
        const phone = String(o.customer_phone || '').replace(/\D/g, '');
        const email = String(o.customer_email || '').toLowerCase();
        return (cleanIdentifier && phone.includes(cleanIdentifier)) || (email && email === secondIdentifier.toLowerCase());
      }) : null;

      if (!match) {
        return {
          text: `❌ I couldn't find an order matching ID "${targetOrderId.toUpperCase()}" with that mobile number/email. Please double-check both and try again, or contact us at +91 72006 22221.`,
          navCategory: null
        };
      }

      return {
        text: `📦 Order Tracking Breakdown (${match.order_number}):\n\n• Order Status: ${match.order_status}\n• Payment Status: ${match.payment_status}\n• Total: ₹${match.total_amount}\n\nFor detailed courier/AWB tracking, visit the "Track Order" page on our site.`,
        navCategory: null
      };
    }

    return {
      text: "To track your order, please provide your 6-digit Order ID and mobile number (e.g. YG-9842 9876543210).",
      navCategory: null
    };
  }

  // 6. COD & Pincode Availability Lookup
  const pincodeMatch = q.match(/\b[1-9][0-9]{5}\b/);
  if (qLower.includes('cod') || qLower.includes('cash on delivery') || qLower.includes('pay on delivery')) {
    if (pincodeMatch) {
      const codRes = toolCheckCodAvailability(pincodeMatch[0]);
      const delRes = toolCheckDeliveryEstimate(pincodeMatch[0]);
      return {
        text: `📍 Pincode ${pincodeMatch[0]} Status:\n\n• COD Available: NO\n• Payment: 100% Online Prepaid via PhonePe (UPI, GPay, Paytm, Cards)\n• Est. Delivery: ${delRes.estimatedDays}\n• Shipping: ${delRes.freeShipping}`,
        navCategory: null
      };
    }
    return {
      text: "Yes, we deliver across 26,000+ Indian pincodes via 100% Secure Online Prepaid Payment (PhonePe, UPI, GPay, Cards). What's your delivery pincode so I can confirm your exact delivery estimate?",
      navCategory: null
    };
  }

  // 7. Pincode Delivery Estimate Query
  if (pincodeMatch || qLower.includes('pincode') || qLower.includes('delivery time') || qLower.includes('how many days')) {
    const pin = pincodeMatch ? pincodeMatch[0] : "627012";
    const delRes = toolCheckDeliveryEstimate(pin);
    return {
      text: `🚚 Delivery Timeline for Pincode ${pin}:\n\n• Estimated Delivery: ${delRes.estimatedDays}\n• Dispatch: ${delRes.dispatchTime}\n• Freight Policy: ${delRes.freeShipping} (Standard ₹50 for orders below ₹499)`,
      navCategory: null
    };
  }

  // 8. Top Rated Products Query ("best review", "highest rating", "top product", "bestseller")
  if (['top rated', 'best review', 'best product', 'highest rating', 'most popular', 'bestseller', 'high review'].some(w => qLower.includes(w))) {
    const topProducts = toolGetTopRatedProducts(null, 3, catalog);
    let responseText = "⭐ Top-Rated Y.G® Bestsellers (Real Customer Ratings):\n\n";
    topProducts.forEach((p, idx) => {
      responseText += `${idx + 1}) ${p.name}\n   ⭐ Rating: ${p.rating} / 5 (${p.reviewsCount} verified reviews) — ₹${p.price}\n\n`;
    });
    return {
      text: responseText.trim(),
      navCategory: 'All'
    };
  }

  // 9. Payment Methods Query
  if (['payment method', 'how to pay', 'upi', 'gpay', 'phonepe', 'card', 'netbanking'].some(w => qLower.includes(w))) {
    return {
      text: toolListPaymentMethods(),
      navCategory: null
    };
  }

  // 10. FAQ Search
  const faqResult = toolSearchFaq(q);
  if (faqResult) {
    return {
      text: faqResult,
      navCategory: null
    };
  }

  // 11. Specific Product Lookup (get_product_info)
  const productMatches = toolGetProductInfo(q, catalog);
  if (productMatches.length > 0 && productMatches.length < catalog.length) {
    const p = productMatches[0];
    return {
      text: `🌿 ${p.name}\n\n• Price: ₹${p.price} (MRP ₹${p.mrp}, ${p.discount}% OFF)\n• Rating: ⭐ ${p.rating} / 5 (${p.reviewsCount} reviews)\n• Status: In Stock (${p.available} available)\n\n${p.description}`,
      navCategory: p.category
    };
  }

  // 12. Fallback Default
  return {
    text: "🌿 Y.G® (Mayil Agro Foods) offers 100% pure Compounded Asafoetida (Hing Powder & Solid Cake), Sprouted Multigrain Health Mix, and Natural Sambrani.\n\n🚚 We provide FREE Nationwide Delivery on orders above ₹499 and 100% Secure Online Payment via PhonePe Gateway!",
    navCategory: 'All'
  };
}

export default function Chatbot({ onNavigateProducts, productsList, currentUser }) {
  // Prefer the live DB catalog (kept in sync by App.jsx) so Piyu quotes
  // real current prices/stock; only fall back to the bundled demo data
  // when the backend hasn't loaded anything yet.
  const catalog = (productsList && productsList.length > 0) ? productsList : PRODUCTS_DATA;

  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(1);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentFlow, setCurrentFlow] = useState('main'); // 'main' | 'shop_category' | 'shop_budget' | 'track_order' | 'returns' | 'faq'
  const [selectedCategory, setSelectedCategory] = useState('');
  const [knowledgeText, setKnowledgeText] = useState('');
  const [orderInput, setOrderInput] = useState('');
  const [openFaqId, setOpenFaqId] = useState(null);
  const [sessionState, setSessionState] = useState({
    pendingOrderId: null,
    pendingPincode: null
  });
  const [returnTicketForm, setReturnTicketForm] = useState({
    category: 'Wrong Item Received',
    order_id: '',
    customer_name: '',
    customer_phone: '',
    description: ''
  });

  const messagesEndRef = useRef(null);

  useEffect(() => {
    async function loadKB() {
      try {
        if (apiService && typeof apiService.fetchChatbotKnowledge === 'function') {
          const text = await apiService.fetchChatbotKnowledge();
          if (text) setKnowledgeText(text);
        }
      } catch (err) {
        console.warn('Could not load remote chatbot knowledge, using built-in RAG fallback:', err);
      }
    }
    loadKB();
  }, []);

  // Auto-scroll to bottom of chat on new messages or typing state change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setUnreadCount(0);
    }
  }, [messages, isTyping, isOpen, currentFlow]);

  // Handle keyboard Escape to close chat
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Add a user message and trigger bot typing response
  const addUserMessage = (text) => {
    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text,
      timestamp: getCurrentTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
  };

  const addBotMessage = (text, delay = 800, customElement = null) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text,
        timestamp: getCurrentTime(),
        customElement,
      };
      setMessages((prev) => [...prev, botMsg]);
    }, delay);
  };

  // Handle Text Submit in Input Box (Piyu Master Engine & Tool Integration)
  const handleSendText = async (e) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;

    const userQuery = inputValue.trim();
    setInputValue('');
    addUserMessage(userQuery);
    setIsTyping(true);

    let replyText = null;
    let targetNavCategory = null;
    let didHandoff = false;

    try {
      // Call the backend LLM endpoint /api/chatbot/ask.php, passing recent
      // conversation turns (so Piyu has real memory of this session) and the
      // customer's session token if logged in (so it can look up their name
      // and past orders instead of only ever talking to a stranger).
      const recentHistory = messages.slice(-8).map(m => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text
      }));
      const ragRes = await apiService.askChatbot(userQuery, {
        userId: currentUser?.id || null,
        customerToken: currentUser?.token || null,
        conversationHistory: recentHistory
      });
      if (ragRes && ragRes.answer) {
        replyText = ragRes.answer;
        didHandoff = !!ragRes.handoff;
      }
    } catch (err) {
      console.warn('LLM backend offline, running Piyu local fallback engine:', err);
    }

    // Run local fallback engine (only reached if the live backend/LLM path
    // above didn't return an answer at all — e.g. backend unreachable)
    if (!replyText) {
      const fallbackResult = await processPiyuQuery(userQuery, sessionState, setSessionState, catalog);
      replyText = fallbackResult.text;
      targetNavCategory = fallbackResult.navCategory;
    }

    setIsTyping(false);

    const navCategory = targetNavCategory || 'All';
    const customButton = targetNavCategory ? (
      <button
        onClick={() => {
          setIsOpen(false);
          if (onNavigateProducts) onNavigateProducts(navCategory);
        }}
        className="mt-2.5 w-full bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs py-2 px-3.5 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <ShoppingBag className="w-3.5 h-3.5" />
        <span>Browse & Shop {navCategory === 'All' ? 'Product Catalog' : `${navCategory} Collection`} ➔</span>
      </button>
    ) : didHandoff ? (
      <div className="mt-2.5 w-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold px-3 py-2 rounded-xl flex items-center gap-1.5">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Connected to our support team — they'll follow up with you shortly.</span>
      </div>
    ) : null;

    const botMsg = {
      id: Date.now() + 1,
      sender: 'bot',
      text: replyText,
      timestamp: getCurrentTime(),
      customElement: customButton,
    };
    setMessages((prev) => [...prev, botMsg]);
  };

  // Quick Action Handler
  const handleQuickAction = (actionType) => {
    switch (actionType) {
      case 'shop':
        addUserMessage('🛍 Shop Products');
        setCurrentFlow('shop_category');
        addBotMessage('What are you shopping for today? Select a category below:');
        break;

      case 'track':
        addUserMessage('📦 Track Order');
        setCurrentFlow('track_order');
        addBotMessage('Please enter your 6-digit Order ID below (e.g. YG-9842):');
        break;

      case 'payment':
        addUserMessage('💳 Payment Help');
        setCurrentFlow('payment');
        addBotMessage('Here are common payment solutions. Select an topic for details:');
        break;

      case 'return':
        addUserMessage('🔄 Return Product');
        setCurrentFlow('returns');
        addBotMessage('We offer a 7-day easy return policy. Please select the reason for your return:');
        break;

      case 'offers':
        addUserMessage('🎁 Current Offers');
        setCurrentFlow('offers');
        addBotMessage('🎉 Here are our current exclusive store promotions:');
        break;

      case 'contact':
        addUserMessage('☎ Contact Support');
        setCurrentFlow('contact');
        addBotMessage('Our customer care specialists are available Mon-Sat, 9 AM - 7 PM IST.\n\n📞 Phone: +91 72006 22221 / +91 462 233 5555\n📧 Email: sales@yghing.com\n📍 Address: Mayil Agro Foods, #1/303 M.K Nagar, Tenkasi Main Road, Abishekapatti, Tirunelveli - 627012, Tamil Nadu');
        break;

      case 'faq':
        addUserMessage('❓ Frequently Asked Questions');
        setCurrentFlow('faq');
        addBotMessage('Click on any question below to view instantaneous answers:');
        break;

      default:
        break;
    }
  };

  // Shopping Flow Handlers
  const handleSelectCategory = (catName) => {
    let targetCat = 'All';
    if (catName.includes('Health')) targetCat = 'Health Mix';
    else if (catName.includes('Asafoetida')) targetCat = 'Asafoetida';

    setSelectedCategory(catName);
    addUserMessage(catName);
    setCurrentFlow('main');

    const customButton = (
      <button
        onClick={() => {
          setIsOpen(false);
          if (onNavigateProducts) onNavigateProducts(targetCat);
        }}
        className="mt-2.5 w-full bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <ShoppingBag className="w-4 h-4" />
        <span>Open Products Page ({targetCat} Filtered) ➔</span>
      </button>
    );

    addBotMessage(`Taking you to our ${catName} catalog! Click below to view the filtered product collection:`, 400, customButton);
  };

  const handleSelectBudget = (budget) => {
    addUserMessage(budget);
    setCurrentFlow('main');
    addBotMessage(
      `Awesome! Based on your preferences for ${selectedCategory} (${budget}), we recommend exploring our featured bestseller collection.`,
      1000,
      <div className="mt-3">
        <button
          onClick={() => {
            setIsOpen(false);
            if (onNavigateProducts) onNavigateProducts();
          }}
          className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-600/20 transition cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Browse Bestsellers Now</span>
        </button>
      </div>
    );
  };

  // Order Tracking Submission
  const handleTrackOrderSubmit = (e) => {
    e.preventDefault();
    if (!orderInput.trim()) return;

    const id = orderInput.trim().toUpperCase();
    setOrderInput('');
    addUserMessage(`Order ID: ${id}`);
    setCurrentFlow('main');

    addBotMessage(
      `Found your order ${id}! Here is the latest dispatch breakdown:`,
      1200,
      <div className="mt-2 bg-slate-900 text-white p-3.5 rounded-2xl border border-amber-500/30 text-xs space-y-2 font-sans">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-slate-400 font-medium">Order Status:</span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Packed & Dispatched
          </span>
        </div>
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-slate-400 font-medium">Est. Delivery:</span>
          <span className="text-amber-300 font-bold">Tomorrow by 5:00 PM</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400 font-medium">Courier Partner:</span>
          <span className="text-slate-200 font-semibold">BlueDart (AWB: 9842104)</span>
        </div>
      </div>
    );
  };

  // Return & Dispute Flow Handlers
  const handleReturnReason = (reason) => {
    addUserMessage(`Dispute Type: ${reason}`);
    setReturnTicketForm(prev => ({ ...prev, category: reason }));
    setCurrentFlow('raise_ticket_form');
    addBotMessage(
      `To register your request for "${reason}", please provide your Order ID, Full Name, and Mobile Number below so our admin team can manually verify:`
    );
  };

  const handleRaiseTicketSubmit = async (e) => {
    e.preventDefault();
    if (!returnTicketForm.order_id.trim() || !returnTicketForm.customer_name.trim() || !returnTicketForm.customer_phone.trim()) {
      alert('Please enter your Order ID, Full Name, and Mobile Number.');
      return;
    }

    const ticketPayload = {
      order_id: returnTicketForm.order_id.trim().toUpperCase(),
      customer_name: returnTicketForm.customer_name.trim(),
      customer_phone: returnTicketForm.customer_phone.trim(),
      category: returnTicketForm.category,
      description: returnTicketForm.description.trim() || `${returnTicketForm.category} reported by customer.`,
      raised_via: 'Chatbot (Piyu)'
    };

    const res = await apiService.createSupportTicket(ticketPayload);
    if (!res.success) {
      addBotMessage(`⚠️ Sorry, I couldn't register that ticket right now (${res.message || 'connection error'}). Please try again in a moment, or contact us directly at +91 72006 22221.`);
      return;
    }

    const ticketId = res.data?.id || 'TKT-PENDING';
    window.dispatchEvent(new Event('yg_data_updated'));

    addUserMessage(`Submitted Ticket #${ticketId} for Order ${ticketPayload.order_id}`);
    setCurrentFlow('main');

    addBotMessage(
      `✅ Support Ticket #${ticketId} Registered!\n\n• Order ID: ${ticketPayload.order_id}\n• Customer: ${ticketPayload.customer_name}\n• Mobile: ${ticketPayload.customer_phone}\n• Issue: ${ticketPayload.category}\n\nOur admin team will manually verify your request and contact you at ${ticketPayload.customer_phone} within 24 hours. Please keep your unboxing video ready for smooth verification.`
    );

    setReturnTicketForm({
      category: 'Wrong Item Received',
      order_id: '',
      customer_name: '',
      customer_phone: '',
      description: ''
    });
  };

  // Reset to Main Menu
  const handleResetMenu = () => {
    setCurrentFlow('main');
    addBotMessage("How else can I assist you?");
  };

  return (
    <>
      {/* 
        ========================================================================
        1. FLOATING CHAT BUTTON (BOTTOM RIGHT)
        ========================================================================
      */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2">
        <AnimatePresence>
          {!isOpen && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsOpen(true)}
              aria-label="Open Customer Chatbot"
              className="relative group bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-2xl shadow-amber-900/40 flex items-center justify-center border-2 border-amber-400/40 cursor-pointer focus:outline-none focus:ring-4 focus:ring-amber-500/40"
            >
              {/* Outer Pulse Glow Effect */}
              <span className="absolute -inset-1 rounded-full bg-amber-500/30 animate-ping pointer-events-none" />

              <MessageSquare className="w-6 h-6 sm:w-7 sm:h-7 text-white drop-shadow-md transition-transform group-hover:rotate-6" />

              {/* Notification Badge */}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[11px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md animate-bounce">
                  {unreadCount}
                </span>
              )}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* 
        ========================================================================
        2. CHATBOT WINDOW / POPUP
        ========================================================================
      */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[380px] lg:w-[400px] h-[580px] max-h-[85vh] bg-white text-slate-900 rounded-3xl border border-slate-200/90 shadow-2xl shadow-slate-900/15 flex flex-col overflow-hidden font-sans"
            role="dialog"
            aria-label="Shopping Assistant Chatbot"
          >
            {/* CHAT HEADER (Light Premium Gradient) */}
            <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 p-4 border-b border-amber-500/20 flex items-center justify-between gap-3 relative z-10 shadow-md">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-2xl bg-white p-1 border border-white/60 shadow-sm flex items-center justify-center">
                  <img loading="lazy" decoding="async"
                    src="/images/yg_logo.png"
                    alt="Y.G Logo"
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-extrabold text-white tracking-tight">Y.G® Smart Assistant</h3>
                    <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-100 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Online • Instant AI Answers</span>
                  </div>
                </div>
              </div>

              {/* Header Action Controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition cursor-pointer"
                  title="Minimize"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-rose-500 text-white flex items-center justify-center transition cursor-pointer"
                  title="Close Chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 
              ==================================================================
              CHAT BODY & MESSAGES FEED
              ==================================================================
            */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs custom-scrollbar">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.sender === 'bot' && (
                    <div className="w-7 h-7 rounded-full bg-amber-800 border border-amber-700 text-amber-100 flex items-center justify-center text-xs flex-shrink-0 mt-0.5 shadow-xs">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`max-w-[80%] space-y-1 ${msg.sender === 'user' ? 'items-end text-right' : 'items-start'}`}>
                    <div
                      className={`p-3.5 rounded-2xl text-xs leading-relaxed font-medium shadow-xs ${
                        msg.sender === 'user'
                          ? 'bg-amber-600 text-white rounded-tr-none font-semibold'
                          : 'bg-amber-50/80 text-slate-900 border border-amber-200/90 rounded-tl-none'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                      {msg.customElement && msg.customElement}
                    </div>

                    <div className="text-[10px] text-slate-500 font-medium px-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{msg.timestamp}</span>
                    </div>
                  </div>

                  {msg.sender === 'user' && (
                    <div className="w-7 h-7 rounded-full bg-amber-700 text-white flex items-center justify-center text-xs flex-shrink-0 mt-0.5 shadow-xs">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </motion.div>
              ))}

              {/* Typing Indicator Animation */}
              {isTyping && (
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-amber-800 border border-amber-700 text-amber-100 flex items-center justify-center text-xs flex-shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-amber-50 border border-amber-200 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-1.5 shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-amber-600 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-amber-600 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-amber-600 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              {/* 
                ================================================================
                INTERACTIVE FLOW MANAGERS & QUICK ACTION BUTTONS
                ================================================================
              */}

              {/* Main Quick Action Cards */}
              {currentFlow === 'main' && !isTyping && (
                <div className="pt-2 grid grid-cols-2 gap-2 animate-fade-in">
                  <button
                    onClick={() => handleQuickAction('shop')}
                    className="p-3 bg-amber-50/60 hover:bg-amber-100/80 border border-amber-200 hover:border-amber-400 rounded-2xl text-left transition group cursor-pointer flex flex-col justify-between shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-200/60 text-amber-900 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-xs">🛍 Shop Products</div>
                      <div className="text-[10px] text-slate-500 font-medium">Browse categories</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleQuickAction('return')}
                    className="p-3 bg-amber-50/60 hover:bg-amber-100/80 border border-amber-200 hover:border-amber-400 rounded-2xl text-left transition group cursor-pointer flex flex-col justify-between shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-200/60 text-amber-900 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                      <RotateCcw className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-xs">🔄 Return Product</div>
                      <div className="text-[10px] text-slate-500 font-medium">Easy 7-day returns</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleQuickAction('faq')}
                    className="p-3 bg-amber-50/60 hover:bg-amber-100/80 border border-amber-200 hover:border-amber-400 rounded-2xl text-left transition group cursor-pointer flex flex-col justify-between shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-200/60 text-amber-900 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                      <HelpCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-xs">❓ FAQ</div>
                      <div className="text-[10px] text-slate-500 font-medium">Instant answers</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleQuickAction('contact')}
                    className="p-3 bg-amber-50/60 hover:bg-amber-100/80 border border-amber-200 hover:border-amber-400 rounded-2xl text-left transition group cursor-pointer flex flex-col justify-between shadow-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-amber-200/60 text-amber-900 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                      <PhoneCall className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-xs">☎ Contact Support</div>
                      <div className="text-[10px] text-slate-500 font-medium">Call or email care</div>
                    </div>
                  </button>
                </div>
              )}

              {/* Shop Flow: Select Category */}
              {currentFlow === 'shop_category' && !isTyping && (
                <div className="pt-2 space-y-2 animate-fade-in">
                  <div className="grid grid-cols-2 gap-2">
                    {['🌿 Asafoetida Powder', '🥣 Health Mix', '🎁 Combo Packs', '🏬 Wholesale Bulk'].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => handleSelectCategory(cat)}
                        className="p-2.5 bg-white hover:bg-amber-600 hover:text-white border border-slate-200 rounded-xl text-left font-bold text-xs transition cursor-pointer shadow-xs text-slate-800"
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 pt-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </div>
              )}

              {/* Shop Flow: Select Budget */}
              {currentFlow === 'shop_budget' && !isTyping && (
                <div className="pt-2 space-y-2 animate-fade-in">
                  <div className="grid grid-cols-2 gap-2">
                    {['Under ₹500', '₹500–₹1,000', '₹1,000–₹3,000', 'Above ₹3,000'].map((budget) => (
                      <button
                        key={budget}
                        onClick={() => handleSelectBudget(budget)}
                        className="p-2.5 bg-white hover:bg-amber-600 hover:text-white border border-slate-200 rounded-xl text-center font-bold text-xs transition cursor-pointer shadow-xs text-slate-800"
                      >
                        {budget}
                      </button>
                    ))}
                  </div>
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 pt-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </div>
              )}

              {/* Track Order Input Form */}
              {currentFlow === 'track_order' && !isTyping && (
                <form onSubmit={handleTrackOrderSubmit} className="pt-2 space-y-2 animate-fade-in">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter Order ID (e.g. YG-9842)"
                      value={orderInput}
                      onChange={(e) => setOrderInput(e.target.value)}
                      className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-medium placeholder-slate-400 focus:outline-none focus:border-amber-600 shadow-xs"
                    />
                    <button
                      type="submit"
                      className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer shadow-xs"
                    >
                      Track
                    </button>
                  </div>
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </form>
              )}

              {/* Payment Solutions */}
              {currentFlow === 'payment' && !isTyping && (
                <div className="pt-2 space-y-2 animate-fade-in">
                  {[
                    { title: '⚠️ Payment Failed', desc: 'If money was debited, it will be automatically refunded within 3-5 business days.' },
                    { title: '💸 Refund Status', desc: 'Prepaid order refunds are processed instantly back to your original source account.' },
                    { title: '💳 Payment Options', desc: 'We accept 100% Secure Online Prepaid Payments (UPI, Cards, Net Banking). Delivery is only processed after online payment.' }
                  ].map((item, idx) => (
                    <div key={idx} className="bg-amber-50/70 border border-amber-200 p-3 rounded-xl space-y-1 shadow-xs">
                      <div className="font-extrabold text-amber-950 text-xs">{item.title}</div>
                      <div className="text-[11px] text-slate-700 font-medium">{item.desc}</div>
                    </div>
                  ))}
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 pt-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </div>
              )}

              {/* Returns Flow */}
              {currentFlow === 'returns' && !isTyping && (
                <div className="pt-2 space-y-2 animate-fade-in">
                  <div className="grid grid-cols-2 gap-2">
                    {['❌ Wrong Item Received', '📦 Damaged Product', '📏 Sealed Jar Damaged', '❓ Missing Combo Item'].map((reason) => (
                      <button
                        key={reason}
                        onClick={() => handleReturnReason(reason)}
                        className="p-2.5 bg-white hover:bg-amber-600 hover:text-white border border-slate-200 rounded-xl text-left font-bold text-xs transition cursor-pointer shadow-xs text-slate-800"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 pt-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </div>
              )}

              {/* Interactive Support Ticket / Return Request Form */}
              {currentFlow === 'raise_ticket_form' && !isTyping && (
                <form onSubmit={handleRaiseTicketSubmit} className="pt-2 space-y-2.5 bg-amber-50/80 border border-amber-300 p-3.5 rounded-2xl animate-fade-in shadow-xs">
                  <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                    <span className="font-extrabold text-amber-950 text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <span>Raise Dispute: {returnTicketForm.category}</span>
                    </span>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-700 block mb-1">Order ID *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. YG-ORD-9842"
                      value={returnTicketForm.order_id}
                      onChange={(e) => setReturnTicketForm(prev => ({ ...prev, order_id: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-700 block mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Your name"
                      value={returnTicketForm.customer_name}
                      onChange={(e) => setReturnTicketForm(prev => ({ ...prev, customer_name: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-700 block mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile"
                      value={returnTicketForm.customer_phone}
                      onChange={(e) => setReturnTicketForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-semibold focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-700 block mb-1">Details / Unboxing Notes</label>
                    <textarea
                      rows={2}
                      placeholder="Describe damaged item or wrong item details..."
                      value={returnTicketForm.description}
                      onChange={(e) => setReturnTicketForm(prev => ({ ...prev, description: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 font-medium focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <div className="pt-1 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleResetMenu}
                      className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-extrabold py-2 px-4 rounded-xl text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit for Verification</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Offers Promo Flow */}
              {currentFlow === 'offers' && !isTyping && (
                <div className="pt-2 space-y-2 animate-fade-in">
                  <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl space-y-1 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-950 text-xs">🎉 10% Extra Discount</span>
                      <span className="bg-amber-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-xs">CODE: YG10</span>
                    </div>
                    <p className="text-[11px] text-slate-700 font-medium">Valid on all orders above ₹499.</p>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl space-y-1 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-emerald-950 text-xs">🚚 Free Nationwide Shipping</span>
                      <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded shadow-xs">AUTO APPLIED</span>
                    </div>
                    <p className="text-[11px] text-slate-700 font-medium">On all orders across India!</p>
                  </div>
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 pt-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </div>
              )}

              {/* FAQ Accordion Flow */}
              {currentFlow === 'faq' && !isTyping && (
                <div className="pt-2 space-y-2 animate-fade-in">
                  {[
                    { id: 1, q: 'How long is delivery?', a: 'Standard delivery takes 2 to 4 business days across India.' },
                    { id: 2, q: 'What is the return policy?', a: 'We offer a 7-day replacement guarantee for all damaged or unsealed items.' },
                    { id: 3, q: 'Do you offer Cash on Delivery?', a: 'No, Cash on Delivery (COD) is not offered. We only process and dispatch delivery after successful online payment via PhonePe Gateway (UPI, Cards, NetBanking).' },
                    { id: 4, q: 'How do I contact customer care?', a: 'You can call us at +91 94431 52269 or email support@ygspices.com.' },
                  ].map((faq) => (
                    <div key={faq.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                      <button
                        onClick={() => setOpenFaqId(openFaqId === faq.id ? null : faq.id)}
                        className="w-full p-2.5 text-left font-bold text-slate-800 text-xs flex items-center justify-between hover:bg-amber-50/50 transition"
                      >
                        <span>{faq.q}</span>
                        <ChevronRight className={`w-3.5 h-3.5 transition-transform ${openFaqId === faq.id ? 'rotate-90 text-amber-600' : 'text-slate-400'}`} />
                      </button>
                      {openFaqId === faq.id && (
                        <div className="px-2.5 pb-2.5 text-[11px] text-slate-700 border-t border-slate-100 pt-2 font-medium">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  ))}
                  <button onClick={handleResetMenu} className="text-[11px] text-amber-700 hover:underline flex items-center gap-1 pt-1 font-bold">
                    <ArrowLeft className="w-3 h-3" /> Back to Main Menu
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* 
              ==================================================================
              CHAT FOOTER / INPUT BAR
              ==================================================================
            */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 relative z-10">
              <form onSubmit={handleSendText} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type your question or query..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="flex-1 bg-white border border-slate-300 rounded-2xl px-4 py-2.5 text-xs text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 shadow-xs"
                />

                <button
                  type="submit"
                  disabled={!inputValue.trim()}
                  className="w-10 h-10 rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white flex items-center justify-center transition shadow-md shadow-amber-600/30 cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>
              </form>

              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500 px-1 font-medium">
                <span>Powered by Y.G® Smart Assistant AI</span>
                {currentFlow !== 'main' && (
                  <button
                    onClick={handleResetMenu}
                    className="text-amber-700 hover:underline font-bold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Reset Flow
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
