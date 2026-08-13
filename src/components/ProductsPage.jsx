import React, { useState, useEffect } from 'react';
import { ShoppingBag, Eye, Heart, Star, Search, SlidersHorizontal, Package, Flame } from 'lucide-react';
import { PRODUCTS_DATA } from '../data/productsData';
import { apiService } from '../services/api';

export default function ProductsPage({ onAddToCart, onBuyNow, onQuickView, toggleWishlist, wishlist, productsList, catalogLoading, initialCategory = 'All' }) {
  const [activeCategory, setActiveCategory] = useState(initialCategory || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [showCombosOnly, setShowCombosOnly] = useState(false);

  // While the real catalog is still loading, show nothing rather than the
  // bundled demo products — defaulting straight to PRODUCTS_DATA here caused
  // a visible flash of the wrong product images on every refresh, since the
  // real catalog almost always replaces it a moment later anyway.
  const getCatalog = () => (productsList && productsList.length > 0)
    ? productsList
    : (catalogLoading ? [] : PRODUCTS_DATA);

  const [productList, setProductList] = useState(getCatalog());

  useEffect(() => {
    setProductList(getCatalog());
  }, [productsList]);

  useEffect(() => {
    if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (productsList && productsList.length > 0) {
      setProductList(productsList);
    } else {
      async function loadLiveProducts() {
        const data = await apiService.fetchProducts();
        if (data && data.length > 0) {
          setProductList(data);
        }
      }
      loadLiveProducts();
    }
  }, [productsList]);

  // Category pills are derived from whatever categories actually appear in
  // the live catalog, so a category created in admin shows up here as soon
  // as a product uses it — no separate list to keep in sync.
  const CATEGORIES = ['All', ...Array.from(new Set(productList.map(p => p.category).filter(Boolean))).sort()];

  // Filter products by Category & Search (or, when the Combo Packs toggle is
  // on, ignore category entirely and show only combo products)
  let products = productList.filter(p => {
    if (showCombosOnly) return !!p.isCombo;
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.category && p.category.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Sort products
  if (sortBy === 'price-low') {
    products = [...products].sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-high') {
    products = [...products].sort((a, b) => b.price - a.price);
  } else if (sortBy === 'rating') {
    products = [...products].sort((a, b) => b.rating - a.rating);
  } else if (sortBy === 'discount') {
    products = [...products].sort((a, b) => b.discount - a.discount);
  }

  return (
    <div className="py-8 sm:py-12 bg-[#FFFDF7] min-h-screen">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-6 sm:space-y-10">
        
        {/* Page Banner Header */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-2xl sm:rounded-3xl p-6 sm:p-10 text-slate-900 shadow-2xl relative overflow-hidden border border-amber-200">
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-900/90 px-3 py-1 rounded-full border border-amber-700">
              <Package className="w-3.5 h-3.5" /> Full Catalog & Shop
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold font-serif-heading text-slate-900">
              Our Products Collection
            </h1>
            <p className="text-xs sm:text-sm text-amber-800/90 leading-relaxed">
              Discover authentic 100% vegetarian Asafoetida (Hing), multigrain Health Mix powders, and aromatic Sambrani resin cups crafted with 90+ years of legacy.
            </p>
          </div>
        </div>

        {/* Filters, Search & Sorting Bar */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-6 border border-amber-200/80 shadow-sm space-y-3">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <input
                type="text"
                placeholder="Search Asafoetida, Health Mix..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
              />
              <Search className="w-4 h-4 text-amber-700 absolute left-3 top-2.5" />
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 w-full lg:w-auto">
              <button
                onClick={() => setShowCombosOnly(prev => !prev)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 ${
                  showCombosOnly
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'bg-emerald-800/90 text-emerald-50 border border-emerald-700 hover:bg-emerald-900'
                }`}
              >
                🎁 Combo Packs
              </button>
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => { setActiveCategory(cat); setShowCombosOnly(false); }}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-all ${
                    !showCombosOnly && activeCategory === cat
                      ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                      : 'bg-amber-800/90 text-amber-50 border border-amber-700 hover:bg-amber-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 self-end lg:self-auto text-xs font-semibold text-slate-600">
              <SlidersHorizontal className="w-4 h-4 text-amber-700" />
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-amber-50/80 border border-amber-200 text-slate-800 text-xs font-bold rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="featured">Featured First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>

          </div>

          <div className="flex items-center justify-between text-xs font-medium text-slate-500 pt-2 border-t border-slate-100">
            <span>Showing <strong className="text-slate-900">{products.length}</strong> products</span>
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-amber-700 font-bold hover:underline">
                Clear Search
              </button>
            )}
          </div>
        </div>

        {/* Flipkart-Style 2-Column Square Product Grid */}
        {products.length === 0 && catalogLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-amber-100 animate-pulse space-y-3">
                <div className="aspect-square bg-amber-50 rounded-xl sm:rounded-2xl" />
                <div className="h-3 bg-amber-50 rounded w-2/3" />
                <div className="h-3 bg-amber-50 rounded w-1/2" />
                <div className="h-8 bg-amber-50 rounded-xl" />
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {products.map(product => {
              const isWishlisted = wishlist.includes(product.id);

              return (
                <div
                  key={product.id}
                  data-cursor="cart"
                  className="group relative bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-amber-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                >
                  
                  {/* Top Badges & Wishlist Trigger */}
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="bg-amber-800 text-amber-50 text-[9px] sm:text-[10px] font-extrabold px-2 py-0.5 sm:py-1 rounded-full uppercase tracking-wider">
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
                      {/* Flipkart Rating & Category */}
                      <div className="flex items-center justify-between text-[10px] sm:text-[11px] mb-1 gap-1">
                        <span className="font-semibold text-amber-800 truncate max-w-[90px]">{product.category}</span>
                        <div data-cursor="review" className="flex items-center gap-1 cursor-pointer" onClick={() => onQuickView(product)}>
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
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-amber-200 space-y-3">
            <Package className="w-12 h-12 mx-auto text-amber-400" />
            <h3 className="text-lg font-bold text-slate-800">No products found</h3>
            <p className="text-xs text-slate-500">Try adjusting your search query or filter category.</p>
            <button
              onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
              className="bg-amber-600 text-white font-bold text-xs px-5 py-2.5 rounded-full hover:bg-amber-700 transition"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
