import React, { useState, useEffect } from 'react';
import { X, Star, ShoppingBag, Truck, ShieldCheck, Heart, Share2, Check, MapPin, Zap, ArrowLeft, ThumbsUp, Camera, MessageSquare, Plus, Sparkles, Flame, RefreshCw, Coins } from 'lucide-react';
import { PRODUCTS_DATA } from '../data/productsData';
import { optimizeImageFile } from '../utils/imageOptimizer';
import { apiService } from '../services/api';

// Converts a YouTube/Vimeo watch link into its embeddable form; returns
// null for direct video file URLs (.mp4 etc.), which render via <video>.
function getVideoEmbedUrl(url) {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]+)/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return null;
}

// 100% Automated Algorithmic Product Recommendation Engine (Zero Admin Effort)
//
// Same category as the product being viewed comes first, always — a
// customer looking at an Asafoetida item should see other Asafoetida
// items, not a Health Mix product that merely happens to be similarly
// priced. Cross-category items only fill in the remaining slots when the
// current category doesn't have enough other products to show on its own.
function scoreCandidate(currentProduct, p) {
  let score = 0;

  // Value Combo Complementarity
  let recReason = p.category === currentProduct.category ? '🥣 Same Category Pick' : '🌟 You Might Also Like';
  if (!currentProduct.isCombo && p.isCombo) {
    score += 30;
    recReason = '🎁 Value Combo Offer';
  } else if (currentProduct.isCombo && !p.isCombo) {
    score += 25;
    recReason = '🟫 Pure Single Pack';
  }

  // Price Proximity Ratio Score (Boost items close in price)
  const priceRatio = Math.min(p.price || p.sale_price || 0, currentProduct.price || currentProduct.sale_price || 1) / Math.max(p.price || p.sale_price || 1, currentProduct.price || currentProduct.sale_price || 1);
  score += priceRatio * 20;

  // Rating & Review Count Weighting
  score += (p.rating || 5) * 4;

  return { ...p, score, recReason };
}

function getRecommendedProducts(currentProduct, allProductsList = []) {
  if (!currentProduct) return [];

  const catalog = (allProductsList && allProductsList.length > 0) ? allProductsList : PRODUCTS_DATA;
  const candidates = catalog.filter(p => p.id !== currentProduct.id);

  const sameCategory = candidates
    .filter(p => p.category === currentProduct.category)
    .map(p => scoreCandidate(currentProduct, p))
    .sort((a, b) => b.score - a.score);

  if (sameCategory.length >= 4) return sameCategory.slice(0, 4);

  const otherCategory = candidates
    .filter(p => p.category !== currentProduct.category)
    .map(p => scoreCandidate(currentProduct, p))
    .sort((a, b) => b.score - a.score);

  return [...sameCategory, ...otherCategory].slice(0, 4);
}

export default function ProductModal({ product, onClose, onAddToCart, onBuyNow, toggleWishlist, wishlist = [], onSelectProduct, currentUser, onOpenAuth, onAddReview, globalReviews, allReviews, allProductsList = [] }) {
  // The catalog list endpoint (which populates `product` here) never
  // returns specifications — only the single-product detail endpoint does.
  // Without this, the spec table always fell back to hardcoded placeholder
  // text ("100% Pure Hing & Spices", etc.) no matter what an admin actually
  // saved, since it never had the real data to show in the first place.
  const [liveSpecs, setLiveSpecs] = useState(null);
  // Product video can be large (a base64-encoded upload, not a lightweight
  // URL), so — like specifications — it's deliberately left out of the
  // catalog list endpoint to keep every product-grid page load small, and
  // only fetched here on demand once a shopper actually opens this product.
  const [liveVideoUrl, setLiveVideoUrl] = useState(null);
  useEffect(() => {
    setLiveSpecs(null);
    setLiveVideoUrl(null);
    if (!product?.id) return;
    let cancelled = false;
    apiService.fetchProductDetail(product.id).then(detail => {
      if (cancelled) return;
      if (detail?.specifications) setLiveSpecs(detail.specifications);
      if (detail?.video_url) setLiveVideoUrl(detail.video_url);
    });
    return () => { cancelled = true; };
  }, [product?.id]);
  const specs = liveSpecs || product.specifications;
  const videoUrl = liveVideoUrl || product.video_url;

  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'reviews' | 'specs'
  const [pincode, setPincode] = useState('600001');
  const [pincodeChecked, setPincodeChecked] = useState(false);
  const [pincodeResult, setPincodeResult] = useState(null);
  const [checkingPincode, setCheckingPincode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [helpfulCounts, setHelpfulCounts] = useState({});
  const [votedReviews, setVotedReviews] = useState([]);

  const handleCheckPincode = async () => {
    const cleanPin = String(pincode || '').trim();
    if (!cleanPin || cleanPin.length !== 6) {
      setPincodeResult({ success: false, is_serviceable: false, message: 'Please enter a valid 6-digit Pincode' });
      setPincodeChecked(true);
      return;
    }
    setCheckingPincode(true);
    const res = await apiService.checkPincodeServiceability(cleanPin);
    setCheckingPincode(false);
    setPincodeResult(res);
    setPincodeChecked(true);
  };

  // Review Form Modal State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newName, setNewName] = useState(currentUser?.name || '');
  const [newLocation, setNewLocation] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newComment, setNewComment] = useState('');
  const [customReviews, setCustomReviews] = useState([]);
  const [reviewSuccess, setReviewSuccess] = useState(false);
  
  // Drag & Drop Customer Photo Upload State
  const [reviewImages, setReviewImages] = useState([]);
  const [isDragOverReview, setIsDragOverReview] = useState(false);

  // Zoomed Image Lightbox Preview Modal State
  const [zoomedImage, setZoomedImage] = useState(null);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);

  if (!product) return null;

  const hasVariants = Array.isArray(product.variants) && product.variants.length > 0;

  const activeVariant = hasVariants && product.variants[selectedVariantIndex]
    ? product.variants[selectedVariantIndex]
    : null;

  const displayPrice = activeVariant
    ? (activeVariant.price || activeVariant.sale_price)
    : (product.price || product.sale_price || 0);

  const displayMrp = activeVariant
    ? activeVariant.mrp
    : product.mrp;

  const displayDiscount = (displayMrp && displayMrp > displayPrice)
    ? Math.round(((displayMrp - displayPrice) / displayMrp) * 100)
    : (product.discount || 0);

  const displayPoints = activeVariant
    ? (activeVariant.points || 0)
    : (product.points_value || 0);

  const getProductWithVariant = () => {
    if (!activeVariant) return { ...product, specifications: specs };
    return {
      ...product,
      name: product.name.includes(activeVariant.name) ? product.name : `${product.name} (${activeVariant.name})`,
      price: displayPrice,
      sale_price: displayPrice,
      mrp: displayMrp,
      discount: displayDiscount,
      points_value: displayPoints,
      selectedVariant: { id: activeVariant.id, name: activeVariant.name },
      sku: activeVariant.sku || product.id,
      available: activeVariant.stock ?? product.available,
      specifications: {
        ...specs,
        weight: activeVariant.name
      }
    };
  };

  const handleWriteReviewClick = () => {
    if (!currentUser || currentUser.role !== 'customer') {
      if (onOpenAuth) {
        onOpenAuth('signup', 'Customer login or sign up is required to post a verified product review.');
      }
    } else {
      setShowReviewForm(!showReviewForm);
      if (currentUser?.name) {
        setNewName(currentUser.name);
      }
    }
  };

  const handleReviewImageDrop = async (e) => {
    e.preventDefault();
    setIsDragOverReview(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    for (const file of files) {
      try {
        const res = await optimizeImageFile(file, 1000, 0.82);
        setReviewImages(prev => [...prev, res.dataUrl]);
      } catch (err) {
        console.error('Failed to optimize review image:', err);
      }
    }
  };

  const handleReviewImageSelect = async (e) => {
    const files = Array.from(e.target.files).filter(f => f.type.startsWith('image/'));
    for (const file of files) {
      try {
        const res = await optimizeImageFile(file, 1000, 0.82);
        setReviewImages(prev => [...prev, res.dataUrl]);
      } catch (err) {
        console.error('Failed to optimize review image:', err);
      }
    }
  };

  const removeReviewImage = (indexToRemove) => {
    setReviewImages(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const isWishlisted = wishlist.includes(product.id);
  const gallery = product.galleryImages || [product.image];
  const defaultReviews = product.customerReviews || [];
  
  const reviewsSource = (globalReviews && globalReviews.length > 0) 
    ? globalReviews 
    : ((allReviews && allReviews.length > 0) ? allReviews : []);

  const productGlobalReviews = reviewsSource.filter(r => {
    if (!r) return false;
    const isApproved = (Number(r.is_approved) === 1 || r.is_approved === true || r.is_approved === '1');
    const isProductMatch = (r.product_id === product.id || r.product_name === product.name);
    return isApproved && isProductMatch;
  });

  const rawReviews = [...customReviews, ...productGlobalReviews, ...defaultReviews];
  const seenIds = new Set();
  const displayReviews = [];
  for (const r of rawReviews) {
    const key = r.id || `${r.customer_name || r.name}-${r.comment}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      displayReviews.push(r);
    }
  }

  const recommendedProducts = getRecommendedProducts(product, allProductsList);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleHelpful = (revId, currentCount) => {
    setVotedReviews(prev => {
      const hasVoted = prev.includes(revId);
      if (hasVoted) {
        setHelpfulCounts(counts => ({
          ...counts,
          [revId]: (counts[revId] || (currentCount + 1)) - 1
        }));
        return prev.filter(id => id !== revId);
      } else {
        setHelpfulCounts(counts => ({
          ...counts,
          [revId]: (counts[revId] || currentCount) + 1
        }));
        return [...prev, revId];
      }
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newComment.trim()) return;

    const newRev = {
      id: `custom-rev-${Date.now()}`,
      product_id: product.id,
      product_name: product.name,
      customer_name: newName.trim(),
      name: newName.trim(),
      location: newLocation.trim() || 'Verified Customer',
      rating: Number(newRating),
      date: 'Just now',
      created_at: new Date().toISOString().split('T')[0],
      verified: true,
      title: newTitle.trim() || 'Product Feedback',
      comment: newComment.trim(),
      helpfulCount: 1,
      userPhotos: reviewImages,
      is_approved: 0 // Every review is queued for Admin Approval before going live
    };

    const res = await apiService.submitReview({
      product_id: product.id,
      customer_name: newRev.customer_name,
      rating: newRev.rating,
      comment: newRev.comment,
      is_approved: 0
    });
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Could not save your review to the server — it will only be visible on this device.'}`);
    }

    if (onAddReview) onAddReview(newRev);

    resetReviewFormState();
    setReviewSuccess(true);
    setTimeout(() => setReviewSuccess(false), 3000);
  };

  const resetReviewFormState = () => {
    setShowReviewForm(false);
    setNewName('');
    setNewLocation('');
    setNewTitle('');
    setNewComment('');
    setReviewImages([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto animate-fade-in">
      
      {/* Flipkart Single Product Page Container */}
      <div className="relative w-full h-full sm:h-auto max-w-full sm:max-w-4xl bg-white sm:rounded-3xl shadow-2xl border-0 sm:border border-amber-200 overflow-y-auto my-0 sm:my-8 flex flex-col justify-between max-h-none sm:max-h-[90vh]">
        
        {/* Flipkart Mobile Sticky Top Bar */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-4 py-3 border-b border-slate-100 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-700 transition"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5 sm:hidden" />
              <X className="w-5 h-5 hidden sm:block" />
            </button>
            <div>
              <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest">Y.G® Official Store</span>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">{product.name}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-full hover:bg-amber-50 text-slate-600 hover:text-amber-800 transition"
              title="Share Product"
            >
              <Share2 className="w-4 h-4" />
              {copied && <span className="absolute top-12 right-4 bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow">Copied!</span>}
            </button>
            
            {toggleWishlist && (
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`p-2 rounded-full transition ${
                  isWishlisted ? 'bg-rose-50 text-rose-600' : 'hover:bg-slate-100 text-slate-400'
                }`}
                title="Wishlist"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-600 sm:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Product Details Viewport */}
        <div className="p-4 sm:p-8 space-y-8 flex-1">
          
          {/* Top Section: Images Gallery + Core Info */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
            
            {/* Left Column: Flipkart Image Box & Gallery Thumbnails */}
            <div className="md:col-span-5 space-y-3">
              
              {/* Perfectly Aligned 1:1 Aspect Square Product Image Container */}
              <div className="relative w-full aspect-square max-w-[340px] sm:max-w-[380px] mx-auto bg-amber-50/50 rounded-2xl p-4 sm:p-6 flex items-center justify-center border border-amber-200/80 shadow-xs overflow-hidden">
                <span className="absolute top-3 left-3 z-10 bg-gradient-to-r from-orange-500 to-amber-600 text-white text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-xs">
                  {product.badge}
                </span>

                <img loading="lazy" decoding="async"
                  src={gallery[selectedImageIndex] || product.image}
                  alt={product.name}
                  className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-xl hover:scale-105 transition-transform duration-300 mx-auto block"
                />

                <div className="absolute bottom-2 left-2 right-2 bg-white/90 backdrop-blur-xs text-[10px] font-bold text-emerald-800 py-1.5 px-3 rounded-xl border border-emerald-200 flex items-center justify-center gap-1 shadow-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>100% Authentic Tamil Nadu Product</span>
                </div>
              </div>

              {/* Extra Images Gallery Thumbnails (Flipkart Style) */}
              {gallery.length > 1 && (
                <div className="flex items-center justify-center gap-2 pt-1">
                  {gallery.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`w-14 h-14 rounded-xl p-1 bg-amber-50/60 border-2 transition overflow-hidden flex items-center justify-center ${
                        selectedImageIndex === idx ? 'border-amber-600 shadow-md scale-105' : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img loading="lazy" decoding="async" src={img} alt={`Thumbnail ${idx + 1}`} className="max-h-full max-w-full object-contain" />
                    </button>
                  ))}
                </div>
              )}

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-semibold text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                <div className="space-y-0.5">
                  <Truck className="w-4 h-4 mx-auto text-amber-700" />
                  <span>Fast Shipping</span>
                </div>
                <div className="space-y-0.5">
                  <ShieldCheck className="w-4 h-4 mx-auto text-emerald-600" />
                  <span>Quality Tested</span>
                </div>
                <div className="space-y-0.5">
                  <Zap className="w-4 h-4 mx-auto text-orange-500" />
                  <span>90+ Yrs Legacy</span>
                </div>
              </div>
            </div>

            {/* Right Column: Title, Flipkart Rating, Price & Specifications */}
            <div className="md:col-span-7 space-y-4">
              
              {/* Title & Category */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-amber-800 uppercase tracking-wide">Category: {product.category}</span>
                  <button
                    onClick={() => setActiveTab('reviews')}
                    className="bg-emerald-700 text-white text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1 hover:bg-emerald-800 transition"
                  >
                    {product.rating} <Star className="w-3 h-3 fill-white" />
                  </button>
                </div>

                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-serif-heading leading-snug">
                  {product.name}
                </h1>

                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium pt-0.5">
                  <span className="text-amber-800 font-bold">{product.rating || 5} ★ Rating</span>
                  <span>•</span>
                  <button onClick={() => setActiveTab('reviews')} className="text-amber-700 font-bold hover:underline">
                    {displayReviews.length} Customer Reviews
                  </button>
                </div>
              </div>

              {/* Product Variant Selector */}
              {hasVariants && (
                <div className="space-y-2 bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200/80">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-amber-950 flex items-center gap-1.5">
                      Select Packaging / Pack Variant:
                    </span>
                    <span className="text-amber-50 font-extrabold text-[11px] bg-amber-800 px-2 py-0.5 rounded-md">
                      Selected: {activeVariant ? activeVariant.name : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {product.variants.map((v, vIdx) => {
                      const isSelected = selectedVariantIndex === vIdx;
                      const vPrice = v.price || v.sale_price || 0;
                      return (
                        <button
                          key={v.id || vIdx}
                          type="button"
                          onClick={() => setSelectedVariantIndex(vIdx)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                            isSelected
                              ? 'bg-amber-700 text-white border-amber-800 shadow-md shadow-amber-700/20 scale-102 font-extrabold'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-amber-400 hover:bg-amber-50/50'
                          }`}
                        >
                          <span>{v.name}</span>
                          <span className={`text-[11px] ${isSelected ? 'text-amber-200 font-extrabold' : 'text-amber-700 font-bold'}`}>
                            ₹{vPrice}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Flipkart Pricing Box */}
              <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 space-y-2">
                <div className="flex items-baseline flex-wrap gap-2.5">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">₹{displayPrice}.00</span>
                  {displayMrp > displayPrice && (
                    <span className="text-sm text-slate-400 line-through font-semibold">MRP ₹{displayMrp}.00</span>
                  )}
                  {displayDiscount > 0 && (
                    <span className="bg-emerald-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-md shadow-xs">
                      {displayDiscount}% OFF
                    </span>
                  )}
                </div>

                <div className="text-[11px] font-bold text-amber-50 bg-amber-800 px-3 py-1.5 rounded-xl border border-amber-700 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  <span>Special Offer: Buy 2 or more & get extra savings at checkout!</span>
                </div>

                {displayPoints > 0 && (
                  <div className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Earn {displayPoints} Y.G® Rewards points on this purchase!</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {product.description}
              </p>

              {/* Combo Contents — resolved against the live catalog so names/
                  images always reflect the current product data, not a stale
                  snapshot from whenever the combo was created. */}
              {product.isCombo && Array.isArray(product.comboItems) && product.comboItems.length > 0 && (
                <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200/80 space-y-2.5">
                  <h4 className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                    🎁 This Combo Includes
                  </h4>
                  <div className="space-y-1.5">
                    {product.comboItems.map((ci, i) => {
                      const catalog = (allProductsList && allProductsList.length > 0) ? allProductsList : PRODUCTS_DATA;
                      const refProduct = catalog.find(p => String(p.id) === String(ci.product_id));
                      if (!refProduct) return null;
                      return (
                        <div key={i} className="flex items-center gap-2.5 bg-white rounded-xl p-2 border border-emerald-100">
                          <img loading="lazy" decoding="async" src={refProduct.image} alt={refProduct.name} className="w-10 h-10 object-contain rounded-lg bg-emerald-50/50 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-slate-800 truncate">{refProduct.name}{ci.variant_name ? ` (${ci.variant_name})` : ''}</p>
                          </div>
                          <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">×{ci.quantity}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Product Video */}
              {videoUrl && (
                <div className="rounded-2xl overflow-hidden border border-amber-200/80 bg-black aspect-video">
                  {getVideoEmbedUrl(videoUrl) ? (
                    <iframe
                      src={getVideoEmbedUrl(videoUrl)}
                      title={`${product.name} — Product Video`}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video src={videoUrl} controls className="w-full h-full" />
                  )}
                </div>
              )}

              {/* Pincode Delivery Checker */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-amber-700" /> Check Delivery Availability
                  </span>
                  <span className="text-[11px] text-amber-800 font-bold">26,000+ Indian Pincodes</span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCheckPincode()}
                    placeholder="6-Digit Pincode"
                    className="bg-white border border-slate-300 text-slate-900 text-xs font-mono font-bold rounded-xl px-3.5 py-2 w-36 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={handleCheckPincode}
                    disabled={checkingPincode}
                    className="bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-1 shadow-sm"
                  >
                    {checkingPincode ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Check'}
                  </button>
                </div>

                {pincodeChecked && pincodeResult && (
                  <div className={`p-2.5 rounded-xl border text-xs font-semibold ${
                    pincodeResult.is_serviceable
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-rose-50 text-rose-900 border-rose-200'
                  }`}>
                    {pincodeResult.is_serviceable ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 font-extrabold text-emerald-800">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Delivery Available ({pincodeResult.city}, {pincodeResult.state})</span>
                        </div>
                        <p className="text-[11px] text-emerald-700 pl-5">
                          Estimated timeline: <strong className="font-extrabold">{pincodeResult.delivery_days || 3} Working Days</strong>.
                          {Number(pincodeResult.shipping_fee) === 0 ? ' (FREE Shipping)' : ` Shipping fee: ₹${pincodeResult.shipping_fee}`}
                        </p>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 font-bold text-rose-800">
                        <X className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Delivery NOT available for pincode {pincodeResult.pincode} ({pincodeResult.city || 'Out of coverage zone'}).</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quantity Counter */}
              <div className="flex items-center gap-3 pt-1">
                <span className="text-xs font-bold text-slate-700">Quantity:</span>
                <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3.5 py-1 text-slate-700 hover:bg-slate-100 font-bold"
                  >
                    -
                  </button>
                  <span className="px-4 py-1 text-xs font-extrabold text-slate-900">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3.5 py-1 text-slate-700 hover:bg-slate-100 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

            </div>

          </div>

          {/* Flipkart Tabs: Product Specifications vs Customer Reviews */}
          <div className="border-t border-slate-200 pt-6 space-y-4">
            
            <div className="flex border-b border-slate-200 gap-6 text-xs sm:text-sm font-bold">
              <button
                onClick={() => setActiveTab('overview')}
                className={`pb-2.5 transition flex items-center gap-1.5 ${
                  activeTab === 'overview' ? 'border-b-2 border-amber-600 text-amber-900 font-extrabold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>Product Specifications</span>
              </button>
              
              <button
                onClick={() => setActiveTab('reviews')}
                data-cursor="review"
                className={`pb-2.5 transition flex items-center gap-1.5 ${
                  activeTab === 'reviews' ? 'border-b-2 border-amber-600 text-amber-900 font-extrabold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageSquare className="w-4 h-4 text-amber-600" />
                <span>Ratings & Customer Reviews ({displayReviews.length})</span>
              </button>
            </div>

            {/* Tab 1: Specifications Table */}
            {activeTab === 'overview' && (
              <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 text-xs sm:text-sm space-y-3">
                <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs">Technical Specifications</h4>
                <table className="w-full text-left">
                  <tbody className="divide-y divide-slate-200/70">
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-500 w-1/3">Brand</td>
                      <td className="py-2.5 font-bold text-slate-900">{specs?.brand || 'Y.G® Authentic'}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-500">Speciality</td>
                      <td className="py-2.5 text-slate-800">{specs?.speciality || '100% Pure Hing & Spices'}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-500">Form</td>
                      <td className="py-2.5 text-slate-800">{specs?.form || 'Traditional Powder / Cake'}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-500">Net Weight</td>
                      <td className="py-2.5 text-slate-800">{specs?.weight || 'Standard Pack'}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-semibold text-slate-500">Country of Origin</td>
                      <td className="py-2.5 text-slate-800">{specs?.countryOfOrigin || 'India'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 2: Flipkart Ratings, Add Review Form & Customer Image Reviews */}
            {activeTab === 'reviews' && (
              <div className="space-y-6 animate-fade-in">
                
                {/* Ratings Breakdown Summary Box */}
                <div className="bg-amber-50/50 rounded-2xl p-5 border border-amber-200/80 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  
                  {/* Rating Average Box */}
                  <div className="sm:col-span-4 text-center sm:text-left space-y-2 sm:border-r border-amber-200/80 sm:pr-6">
                    <div className="text-4xl font-black text-slate-900 flex items-center justify-center sm:justify-start gap-2">
                      <span>{product.rating}</span>
                      <Star className="w-8 h-8 fill-amber-500 text-amber-500" />
                    </div>
                    <p className="text-xs font-bold text-slate-700">Overall Product Rating</p>
                    <p className="text-[11px] text-slate-500">Based on {displayReviews.length} verified buyer reviews</p>
                    
                    {/* Add Review Button */}
                    <button
                      onClick={handleWriteReviewClick}
                      className="inline-flex items-center gap-1.5 bg-amber-900 hover:bg-black text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> Write a Review
                    </button>
                  </div>

                  {/* Rating Progress Bars */}
                  <div className="sm:col-span-8 space-y-1.5 text-xs font-semibold text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="w-8">5 ★</span>
                      <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div className="bg-emerald-600 h-full rounded-full w-[88%]" />
                      </div>
                      <span className="w-8 text-right">88%</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-8">4 ★</span>
                      <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full w-[10%]" />
                      </div>
                      <span className="w-8 text-right">10%</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-8">3 ★</span>
                      <div className="flex-1 bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full w-[2%]" />
                      </div>
                      <span className="w-8 text-right">2%</span>
                    </div>
                  </div>

                </div>

                {/* Add Review Form Dropdown Drawer */}
                {showReviewForm && (
                  <form onSubmit={handleReviewSubmit} className="bg-white rounded-2xl p-5 border-2 border-amber-400 shadow-lg space-y-4 animate-fade-in">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" /> Write Your Customer Review
                      </h4>
                      <button type="button" onClick={() => setShowReviewForm(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {reviewSuccess ? (
                      <div className="bg-emerald-50 text-emerald-800 p-4 rounded-xl text-xs font-bold flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Thank you! Your review has been submitted and will appear after admin approval.</span>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Your Name *</label>
                            <input
                              type="text"
                              required
                              value={newName}
                              onChange={(e) => setNewName(e.target.value)}
                              placeholder="e.g. Anand Kumar"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Your City / Location</label>
                            <input
                              type="text"
                              value={newLocation}
                              onChange={(e) => setNewLocation(e.target.value)}
                              placeholder="e.g. Chennai, TN"
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Star Rating</label>
                            <select
                              value={newRating}
                              onChange={(e) => setNewRating(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                            >
                              <option value={5}>5 ★★★★★ (Excellent)</option>
                              <option value={4}>4 ★★★★☆ (Good)</option>
                              <option value={3}>3 ★★★☆☆ (Average)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Review Title</label>
                          <input
                            type="text"
                            value={newTitle}
                            onChange={(e) => setNewTitle(e.target.value)}
                            placeholder="e.g. Superb aroma and pure quality!"
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Detailed Review *</label>
                          <textarea
                            required
                            rows={3}
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Share your experience cooking with Y.G products..."
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                          />
                        </div>

                        {/* Drag & Drop Customer Photo Uploader */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Customer Photos & Unboxing Images (Optional Drag & Drop)
                          </label>
                          <div
                            onDragOver={(e) => { e.preventDefault(); setIsDragOverReview(true); }}
                            onDragLeave={() => setIsDragOverReview(false)}
                            onDrop={handleReviewImageDrop}
                            className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                              isDragOverReview
                                ? 'border-amber-600 bg-amber-100/70 scale-[0.99]'
                                : 'border-slate-300 bg-slate-50 hover:border-amber-500 hover:bg-amber-50/50'
                            }`}
                          >
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              onChange={handleReviewImageSelect}
                              className="hidden"
                              id="review-image-upload"
                            />
                            <label htmlFor="review-image-upload" className="cursor-pointer space-y-1 block">
                              <div className="w-9 h-9 bg-amber-100 text-amber-800 rounded-xl mx-auto flex items-center justify-center">
                                <Camera className="w-5 h-5 text-amber-700" />
                              </div>
                              <p className="text-xs font-bold text-slate-800">
                                Drag & Drop unboxing photos here, or <span className="text-amber-700 underline font-extrabold">browse files</span>
                              </p>
                              <p className="text-[10px] text-slate-500 font-medium">Supports JPG, PNG, WEBP images</p>
                            </label>
                          </div>

                          {/* Previews */}
                          {reviewImages.length > 0 && (
                            <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
                              {reviewImages.map((imgSrc, imgIdx) => (
                                <div key={imgIdx} className="relative group shrink-0">
                                  <img loading="lazy" decoding="async"
                                    src={imgSrc}
                                    alt={`Review upload ${imgIdx + 1}`}
                                    className="w-16 h-16 rounded-xl object-contain bg-white border border-slate-300 p-1 shadow-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removeReviewImage(imgIdx)}
                                    className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full p-0.5 shadow-md hover:bg-rose-700 transition"
                                    title="Remove photo"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <button
                          type="submit"
                          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md transition"
                        >
                          Submit Review
                        </button>
                      </>
                    )}
                  </form>
                )}

                {/* Flipkart Customer Photos Gallery Strip */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Camera className="w-4 h-4 text-amber-700" />
                    <span>Customer Photos & Unboxing Images</span>
                  </div>

                  <div className="flex items-center gap-3 overflow-x-auto pb-2">
                    {gallery.map((img, i) => (
                      <div
                        key={i}
                        onClick={() => setSelectedImageIndex(i)}
                        className="w-20 h-20 rounded-xl bg-amber-50 border border-amber-200 p-1 shrink-0 cursor-pointer hover:border-amber-600 transition"
                      >
                        <img loading="lazy" decoding="async" src={img} alt={`Customer photo ${i+1}`} className="w-full h-full object-contain" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Individual Customer Review Cards */}
                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">Top Customer Reviews</h4>

                  {displayReviews.length > 0 ? (
                    displayReviews.map((rev, idx) => {
                      const revKey = rev.id || `rev-${idx}`;
                      const currentHelpful = helpfulCounts[revKey] || rev.helpfulCount || 1;
                      const hasVoted = votedReviews.includes(revKey);

                      return (
                        <div key={revKey} className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2.5 shadow-xs">
                          {/* Review Rating & Title */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="bg-emerald-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                {rev.rating} <Star className="w-2.5 h-2.5 fill-white" />
                              </span>
                              <h5 className="font-bold text-slate-900 text-xs sm:text-sm">{rev.title}</h5>
                            </div>
                            <span className="text-[11px] text-slate-400">{rev.date}</span>
                          </div>

                          {/* Comment Body */}
                          <p className="text-xs text-slate-700 leading-relaxed">
                            "{rev.comment}"
                          </p>

                          {/* Customer Uploaded Photos in Review */}
                          {(rev.userPhotos || rev.user_photos) && (rev.userPhotos || rev.user_photos).length > 0 && (
                            <div className="flex items-center gap-2 pt-1 overflow-x-auto pb-1">
                              {(rev.userPhotos || rev.user_photos).map((photo, pIdx) => (
                                <img loading="lazy" decoding="async"
                                  key={pIdx}
                                  src={photo}
                                  alt="Customer Review Photo"
                                  onClick={() => setZoomedImage(photo)}
                                  className="w-14 h-14 rounded-xl bg-amber-50/70 border border-amber-300 object-contain p-1 cursor-pointer hover:border-amber-600 hover:scale-105 transition-all shadow-xs"
                                  title="Click to expand & view full resolution"
                                />
                              ))}
                            </div>
                          )}

                          {/* Author & Helpful Counter Footer */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-800">{rev.name}</span>
                              <span>({rev.location})</span>
                              {rev.verified && (
                                <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-200 flex items-center gap-0.5">
                                  <Check className="w-3 h-3 text-emerald-600" /> Verified Buyer
                                </span>
                              )}
                            </div>

                            <button
                              onClick={() => toggleHelpful(rev.id, rev.helpfulCount)}
                              className={`flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1 rounded-lg border transition ${
                                hasVoted
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold shadow-xs'
                                  : 'bg-slate-50 text-slate-600 hover:text-amber-800 border-slate-200'
                              }`}
                            >
                              <ThumbsUp className={`w-3.5 h-3.5 ${hasVoted ? 'text-emerald-600 fill-emerald-600' : 'text-amber-700'}`} />
                              <span>{hasVoted ? `Helpful (${currentHelpful}) ✓ Voted` : `Helpful (${currentHelpful})`}</span>
                            </button>
                          </div>

                        </div>
                      );
                    })
                  ) : (
                    <p className="text-xs text-slate-500 italic">No reviews yet for this product.</p>
                  )}
                </div>

              </div>
            )}

          </div>

          {/* Smart Recommended Products Algorithm Section (X-Axis Scroll Rail on Mobile) */}
          <div className="border-t border-slate-200 pt-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Smart Pairing Engine
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 font-serif-heading">
                  Frequently Bought Together & Recommended Pairs
                </h3>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">Click item to view or + Quick Add ➔</span>
            </div>

            {/* Mobile View: X-Axis Horizontal Scroll Rail | Desktop View: 4-Column Grid */}
            <div className="flex md:grid md:grid-cols-4 overflow-x-auto snap-x snap-mandatory gap-3 sm:gap-4 pb-3 scrollbar-none scroll-smooth">
              {recommendedProducts.map((rec) => (
                <div
                  key={rec.id}
                  onClick={() => {
                    if (onSelectProduct) {
                      onSelectProduct(rec);
                    }
                  }}
                  className="min-w-[170px] sm:min-w-0 snap-start bg-white rounded-2xl p-3 border border-amber-200/80 shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between group relative"
                >
                  <div className="space-y-2">
                    {/* Recommendation Reason Badge */}
                    <div className="bg-amber-800 text-amber-50 text-[9px] font-extrabold px-2 py-0.5 rounded-full inline-block truncate max-w-full">
                      {rec.recReason || rec.badge || 'Recommended'}
                    </div>

                    {/* Image Container */}
                    <div className="w-full aspect-square bg-amber-50/50 rounded-xl p-2 flex items-center justify-center border border-amber-100 relative">
                      <img loading="lazy" decoding="async"
                        src={rec.image}
                        alt={rec.name}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute top-1 right-1 bg-emerald-700 text-white text-[9px] font-extrabold px-1 rounded shadow-xs">
                        {rec.rating} ★
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className="font-bold text-slate-900 text-xs line-clamp-2 leading-snug group-hover:text-amber-700 transition">
                      {rec.name}
                    </h4>
                  </div>

                  {/* Price & Quick Add Button */}
                  <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="font-black text-slate-900 text-xs sm:text-sm">₹{rec.price}</span>
                      {rec.mrp > rec.price && (
                        <span className="text-[10px] text-slate-400 line-through block">₹{rec.mrp}</span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToCart(rec, 1);
                      }}
                      className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[10px] px-2.5 py-1.5 rounded-xl shadow-xs transition flex items-center gap-1"
                      title="Quick Add to Cart"
                    >
                      <Plus size={12} /> Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Flipkart Mobile Sticky Bottom Action Bar */}
        <div className="sticky bottom-0 z-30 bg-white border-t border-slate-200 p-3 sm:p-5 sm:rounded-b-3xl grid grid-cols-2 gap-3 shadow-2xl">
          <button
            onClick={() => {
              if (onAddToCart) onAddToCart(getProductWithVariant(), quantity);
              onClose();
            }}
            className="w-full bg-amber-800 hover:bg-amber-900 text-amber-50 font-extrabold text-xs sm:text-sm py-3.5 rounded-xl sm:rounded-2xl transition flex items-center justify-center gap-2 border border-amber-700 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-100" />
            <span>ADD TO CART</span>
          </button>
          
          <button
            onClick={() => {
              if (onBuyNow) onBuyNow(getProductWithVariant(), quantity);
              onClose();
            }}
            className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-extrabold text-xs sm:text-sm py-3.5 rounded-xl sm:rounded-2xl transition shadow-lg shadow-amber-600/30 cursor-pointer"
          >
            <span>BUY NOW</span>
          </button>
        </div>

        {/* High Resolution Lightbox Image Preview Modal */}
        {zoomedImage && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in"
            onClick={() => setZoomedImage(null)}
          >
            <div 
              className="relative max-w-3xl max-h-[85vh] bg-white rounded-3xl p-4 shadow-2xl border border-amber-300/40 overflow-hidden flex flex-col items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setZoomedImage(null)}
                className="absolute top-4 right-4 bg-slate-900/80 hover:bg-black text-white p-2 rounded-full shadow-lg transition z-10"
                title="Close Preview"
              >
                <X size={20} />
              </button>
              <img loading="lazy" decoding="async"
                src={zoomedImage}
                alt="Expanded Customer Unboxing Photo"
                className="max-w-full max-h-[75vh] object-contain rounded-2xl p-1"
              />
              <p className="text-xs font-bold text-slate-700 mt-2 text-center">Y.G® Customer Verified Photo Preview</p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
