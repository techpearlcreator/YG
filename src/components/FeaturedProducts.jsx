import React, { useState } from 'react';
import { ShoppingBag, Eye, Heart, Star, Sparkles } from 'lucide-react';
import { PRODUCTS_DATA } from '../data/productsData';

export default function FeaturedProducts({ onAddToCart, onBuyNow, onQuickView, toggleWishlist, wishlist, productsList = [] }) {
  const [activeCategory, setActiveCategory] = useState('All');

  const catalog = (productsList && productsList.length > 0) ? productsList : PRODUCTS_DATA;

  // Derived from the live catalog so a category created in admin appears
  // here as soon as a product uses it.
  const CATEGORIES = ['All', ...Array.from(new Set(catalog.map(p => p.category).filter(Boolean))).sort()];

  const filteredProducts = activeCategory === 'All'
    ? catalog
    : catalog.filter(p => p.category === activeCategory);

  return (
    <section id="products" className="py-10 sm:py-16 bg-[#FFFDF7] border-b border-amber-100">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Pure Traditional Goodness</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-serif-heading">
            Featured Products & Combo Offers
          </h2>
          <p className="text-slate-600 text-xs sm:text-base">
            Handcrafted with 90+ years of heritage. Order pure Asafoetida, multigrain Health Mix, and natural Sambrani with authentic taste assured.
          </p>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-bold transition-all ${
                  activeCategory === cat
                    ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                    : 'bg-white text-slate-700 border border-amber-200 hover:bg-amber-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Flipkart-Style 2-Column Square Product Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map(product => {
            const isWishlisted = wishlist.includes(product.id);

            return (
              <div
                key={product.id}
                className="group relative bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-amber-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                
                {/* Top Badges & Wishlist Trigger */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="bg-amber-100 text-amber-900 text-[9px] sm:text-[10px] font-extrabold px-2 py-0.5 sm:py-1 rounded-full uppercase tracking-wider">
                    {product.badge}
                  </span>

                  <button
                    onClick={() => toggleWishlist(product.id)}
                    className={`p-1.5 rounded-full transition shadow-xs ${
                      isWishlisted ? 'bg-rose-50 text-rose-600' : 'bg-slate-100/80 text-slate-400 hover:text-rose-500'
                    }`}
                    title="Add to Wishlist"
                  >
                    <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
                  </button>
                </div>

                {/* Flipkart 1:1 Aspect Square Product Image Box */}
                <div className="relative w-full aspect-square bg-amber-50/40 rounded-xl sm:rounded-2xl p-2 sm:p-4 flex items-center justify-center mb-3 group-hover:bg-amber-50/80 transition-colors overflow-hidden border border-amber-100/60">
                  <img loading="lazy" decoding="async"
                    src={product.image}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Quick View Hover Trigger */}
                  <button
                    onClick={() => onQuickView(product)}
                    className="absolute inset-x-2 bottom-2 bg-white/95 backdrop-blur-xs text-amber-900 text-[10px] sm:text-xs font-bold py-1.5 rounded-lg sm:rounded-xl border border-amber-200 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 shadow-md hover:bg-white"
                  >
                    <Eye className="w-3 h-3 text-amber-600" />
                    <span>Quick View</span>
                  </button>
                </div>

                {/* Content Info */}
                <div className="space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Flipkart Rating & Category */}
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-1 gap-1">
                      <span className="font-semibold text-amber-800 truncate max-w-[90px]">{product.category}</span>
                      <div className="flex items-center gap-1">
                        <span className="bg-emerald-700 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          {product.rating} <Star className="w-2.5 h-2.5 fill-white" />
                        </span>
                        <span className="text-slate-400 hidden sm:inline font-normal">({product.reviewsCount})</span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3
                      className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 leading-snug hover:text-amber-700 transition cursor-pointer"
                      onClick={() => onQuickView(product)}
                    >
                      {product.name}
                    </h3>
                  </div>

                  {/* Flipkart Pricing & Discount Strip */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-baseline flex-wrap gap-1 sm:gap-2">
                      <span className="text-base sm:text-lg font-black text-slate-900">₹{product.price}</span>
                      {product.mrp > product.price && (
                        <span className="text-[10px] sm:text-xs text-slate-400 line-through">₹{product.mrp}</span>
                      )}
                      {product.discount > 0 && (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded">
                          {product.discount}% off
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Flipkart Action Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2">
                    <button
                      onClick={() => onAddToCart(product)}
                      className="w-full bg-amber-100 text-amber-950 hover:bg-amber-200 font-bold text-[11px] sm:text-xs py-2 rounded-lg sm:rounded-xl transition flex items-center justify-center gap-1"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                    
                    <button
                      onClick={() => onBuyNow(product)}
                      className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold text-[11px] sm:text-xs py-2 rounded-lg sm:rounded-xl transition shadow-xs"
                    >
                      <span>Buy Now</span>
                    </button>
                  </div>

                </div>

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
