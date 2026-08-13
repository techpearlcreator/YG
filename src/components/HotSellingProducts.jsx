import React from 'react';
import { Flame, Star, ShoppingBag, Eye, Heart, ArrowRight } from 'lucide-react';
import { PRODUCTS_DATA } from '../data/productsData';

export default function HotSellingProducts({ onAddToCart, onBuyNow, onQuickView, toggleWishlist, wishlist, onViewAllProducts, productsList, catalogLoading }) {
  // While the real catalog is still being fetched, show nothing (a skeleton,
  // below) rather than the bundled demo products — falling straight to
  // PRODUCTS_DATA here caused a visible flash of the wrong product images on
  // every page load/refresh, since the real data almost always arrives a
  // moment later and replaces it. Only reach for the bundled fallback once
  // the fetch has actually finished and still came back empty.
  const sourceProducts = (productsList && productsList.length > 0)
    ? productsList
    : (catalogLoading ? [] : PRODUCTS_DATA);
  // Select top hot selling products (bestsellers, high rating, combos, or is_hot_selling flag)
  const hotSellingProducts = sourceProducts.filter(p =>
    p.is_hot_selling || p.badge === 'BESTSELLER' || p.badge === 'COMBO OFFER' || p.rating >= 4.8
  ).slice(0, 4);
  const showSkeleton = catalogLoading && hotSellingProducts.length === 0;

  return (
    <section id="hot-selling" className="py-10 sm:py-16 bg-[#FFFDF7] border-b border-amber-100">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5 text-orange-600 animate-pulse" />
              <span>Customer Favorites</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-serif-heading">
              Hot Selling Products
            </h2>
            <p className="text-slate-600 text-xs sm:text-base">
              Our top-rated authentic Asafoetida & Health Mix combos, loved by thousands of households across India.
            </p>
          </div>

          <button
            onClick={onViewAllProducts}
            className="inline-flex items-center gap-2 bg-amber-900 hover:bg-black text-amber-300 font-bold text-xs px-5 sm:px-6 py-2.5 sm:py-3 rounded-full transition shadow-md border border-amber-700 self-start md:self-auto group"
          >
            <span>View All Products</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Flipkart-Style 2-Column Responsive Square Card Grid */}
        {showSkeleton ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-amber-100 animate-pulse space-y-3">
                <div className="aspect-square bg-amber-50 rounded-xl sm:rounded-2xl" />
                <div className="h-3 bg-amber-50 rounded w-2/3" />
                <div className="h-3 bg-amber-50 rounded w-1/2" />
                <div className="h-8 bg-amber-50 rounded-xl" />
              </div>
            ))}
          </div>
        ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {hotSellingProducts.map(product => {
            const isWishlisted = wishlist.includes(product.id);

            return (
              <div
                key={product.id}
                data-cursor="cart"
                className="group relative bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-amber-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                
                {/* Top Badges & Wishlist Trigger */}
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="bg-gradient-to-r from-orange-500 to-amber-600 text-white text-[9px] sm:text-[10px] font-extrabold px-2 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-xs flex items-center gap-0.5 sm:gap-1">
                    <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white" />
                    <span className="truncate max-w-[80px] sm:max-w-none">{product.badge}</span>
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
                  <img
                    src={product.image}
                    alt={`${product.name} - Y.G Brand Pure Asafoetida & Health Mix Since 1932`}
                    className="max-h-full max-w-full object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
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
                    {/* Flipkart Style Rating Pill & Category */}
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-1 gap-1">
                      <span className="font-semibold text-amber-800 truncate max-w-[90px]">{product.category}</span>
                      <div data-cursor="review" className="flex items-center gap-1 cursor-pointer" onClick={() => onQuickView(product)}>
                        <span className="bg-emerald-700 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          {product.rating} <Star className="w-2.5 h-2.5 fill-white" />
                        </span>
                        <span className="text-slate-400 hidden sm:inline font-normal">({product.reviewsCount})</span>
                      </div>
                    </div>

                    {/* Title (2 lines clamp) */}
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
                      className="w-full bg-amber-800 text-amber-50 hover:bg-amber-900 font-bold text-[11px] sm:text-xs py-2 rounded-lg sm:rounded-xl transition flex items-center justify-center gap-1"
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
        )}

        {/* Bottom Shop Navigation Banner */}
        <div className="mt-6 sm:mt-10 bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-2xl sm:rounded-3xl p-6 text-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl border border-amber-200">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-base sm:text-xl font-extrabold font-serif-heading text-slate-900">
              Explore Our Complete Range of Pure Asafoetida, Health Mix & Sambrani
            </h3>
            <p className="text-xs text-amber-800/80">
              Browse all 100% vegetarian products crafted with 90+ years of Tamil Nadu heritage.
            </p>
          </div>
          <button
            onClick={onViewAllProducts}
            className="bg-amber-500 hover:bg-amber-400 text-amber-950 font-extrabold text-xs px-5 py-2.5 rounded-full transition shadow-lg whitespace-nowrap flex items-center gap-2"
          >
            <span>View All Products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
}
