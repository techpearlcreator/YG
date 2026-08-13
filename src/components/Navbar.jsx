import React, { useState, useEffect } from 'react';
import { ShoppingBag, Heart, Search, Phone, Menu, X, Home, Info, PackageCheck, Mail, ChevronRight, Store, User, LogIn, LogOut, UserCheck, Globe, Shield, BookOpen, Truck, Factory, Gift, Coins } from 'lucide-react';
import { PRODUCTS_DATA } from '../data/productsData';
import { apiService } from '../services/api';

export default function Navbar({ cartCount, wishlistCount, onOpenCart, onOpenWishlist, onSelectProduct, activePage = 'home', setActivePage, currentUser, onOpenAuth, onLogout, productsList = [], catalogLoading, onOpenRewards }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pointsBalance, setPointsBalance] = useState(null);

  useEffect(() => {
    (async () => {
      if (!currentUser?.token) {
        setPointsBalance(null);
        return;
      }
      const rewards = await apiService.fetchRewards(currentUser.token);
      if (rewards) setPointsBalance(rewards.points_balance);
    })();
  }, [currentUser]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 30) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Search is user-triggered (not shown on first paint), but still avoid
  // surfacing bundled demo products in results while the real catalog is
  // still loading — same reasoning as ProductsPage/HotSellingProducts.
  const catalog = (productsList && productsList.length > 0) ? productsList : (catalogLoading ? [] : PRODUCTS_DATA);

  const filteredProducts = searchQuery.trim() === '' ? [] : catalog.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.category && p.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const NAV_ITEMS = [
    { name: 'Home', pageId: 'home', icon: Home },
    { name: 'Products', pageId: 'products', icon: Store },
    { name: 'Track Order', pageId: 'track-order', icon: Truck },
    { name: 'Blog', pageId: 'blog', icon: BookOpen },
    { name: 'About Us', pageId: 'about', icon: Info },
    { name: 'White Labeling', pageId: 'white-labeling', icon: Factory },
    { name: 'Export', pageId: 'export', icon: Globe },
    { name: 'Contact', pageId: 'contact', icon: Phone },
  ];

  const handleNavClick = (pageId) => {
    if (setActivePage) {
      setActivePage(pageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Main Header / Unitree Go2 Style Floating Navbar */}
      <header className="sticky top-0 z-50 px-3 sm:px-8 transition-all duration-300">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-4">

          {/* Left: Lemon Yellow Square Logo Container (Hanging Label Tag Touching Top Edge) */}
          <button
            onClick={() => handleNavClick('home')}
            className="-mt-2 sm:-mt-3 self-start aspect-square w-24 h-24 sm:w-32 sm:h-32 bg-[#FFF44F] backdrop-blur-xl rounded-t-none rounded-b-3xl border-x border-b border-amber-200/80 shadow-2xl flex items-center justify-center p-2.5 sm:p-3 hover:scale-105 transition-transform group z-10 text-left cursor-pointer"
          >
            <img loading="lazy" decoding="async"
              src="/images/yg_logo.png"
              alt="Y.G® Logo"
              className="w-full h-full object-contain drop-shadow-sm"
            />
          </button>

          {/* Center: Desktop Floating Glassmorphic Pill Nav Bar (Moved Up) */}
          <nav className="hidden lg:flex items-center gap-1 -mt-3 sm:-mt-4 bg-[#F79300] backdrop-blur-xl p-1.5 px-3 rounded-full border border-[#F79300] shadow-2xl shadow-orange-900/20 text-xs font-medium text-white">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.pageId;

              return (
                <button
                  key={item.name}
                  onClick={() => handleNavClick(item.pageId)}
                  className={`transition-all duration-300 px-4 py-2 rounded-full flex items-center gap-1.5 font-semibold ${isActive
                    ? 'bg-[#7A2A00] text-white shadow-md font-bold'
                    : 'hover:bg-[#7A2A00] text-white'
                    }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5" />}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Circle Action Buttons (Moved Up) */}
          <div className="flex items-center gap-2 sm:gap-2.5 -mt-3 sm:-mt-4">

            {/* Search Circle Trigger */}
            <div className="relative">
              <button
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F79300] backdrop-blur-xl border border-[#F79300] text-white hover:bg-[#e08400] transition flex items-center justify-center shadow-xl shadow-orange-900/20"
                title="Search Products"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Search Popup Dropdown */}
              {isSearchOpen && (
                <div className="absolute right-0 top-12 w-72 sm:w-80 bg-white rounded-2xl p-3 shadow-2xl border border-amber-200 z-50 animate-fade-in">
                  <div className="relative mb-2">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search Hing, Health Mix..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-amber-50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium text-slate-900"
                    />
                    <Search className="w-3.5 h-3.5 text-amber-600 absolute left-2.5 top-2.5" />
                  </div>

                  {searchQuery.trim() !== '' && (
                    <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                      {filteredProducts.length > 0 ? (
                        filteredProducts.map(p => (
                          <div
                            key={p.id}
                            onClick={() => {
                              onSelectProduct(p);
                              setIsSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="p-2 flex items-center gap-2.5 hover:bg-amber-50 cursor-pointer rounded-lg transition"
                          >
                            <img loading="lazy" decoding="async" src={p.image} alt={p.name} className="w-8 h-8 object-contain bg-amber-50 p-1 rounded" />
                            <div className="flex-1">
                              <h4 className="text-[11px] font-bold text-slate-800 line-clamp-1">{p.name}</h4>
                              <span className="text-[10px] font-bold text-amber-700">₹{p.price}.00</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-center text-xs text-slate-500">No products found</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Account / Auth Trigger */}
            <div className="relative">
              <button
                onClick={() => {
                  if (!currentUser && onOpenAuth) {
                    onOpenAuth('login');
                  } else {
                    setIsUserMenuOpen(!isUserMenuOpen);
                  }
                }}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full backdrop-blur-xl border transition flex items-center justify-center shadow-xl ${
                  currentUser
                    ? 'bg-emerald-700 text-white border-emerald-500 shadow-emerald-700/30'
                    : 'bg-[#F79300] border-[#F79300] text-white hover:bg-[#e08400]'
                }`}
                title={currentUser ? currentUser.name : "Login / Sign Up"}
              >
                {currentUser ? <UserCheck className="w-4 h-4" /> : <User className="w-4 h-4 text-white" />}
              </button>

              {/* Logged-In User Account Dropdown */}
              {currentUser && isUserMenuOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl p-4 shadow-2xl border border-amber-200 z-50 animate-fade-in text-slate-900 space-y-3">
                  <div className="border-b border-slate-100 pb-2">
                    <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest">Account Details</span>
                    <h4 className="font-extrabold text-sm text-slate-900 truncate">{currentUser.name}</h4>
                    <p className="text-[11px] text-slate-500">Mobile: {currentUser.mobile}</p>
                    <span className="inline-block text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-1 uppercase">
                      Role: {currentUser.role}
                    </span>
                  </div>

                  {pointsBalance !== null && (
                    <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                        <Coins className="w-3.5 h-3.5 text-amber-600" /> Rewards Points
                      </span>
                      <span className="text-sm font-black text-amber-800">{pointsBalance}</span>
                    </div>
                  )}

                  <div className="text-xs text-slate-600 space-y-1">
                    <span className="font-bold text-slate-800 text-[11px]">Saved Address:</span>
                    <p className="text-[11px] leading-snug line-clamp-2 text-slate-500">{currentUser.address}</p>
                  </div>

                  <button
                    onClick={() => {
                      onOpenRewards && onOpenRewards();
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs py-2 rounded-xl border border-amber-200 transition flex items-center justify-center gap-1.5"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>My Rewards & Referral</span>
                  </button>

                  <button
                    onClick={() => {
                      onLogout();
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs py-2 rounded-xl border border-rose-200 transition flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout Account</span>
                  </button>
                </div>
              )}
            </div>

            {/* Wishlist Circle Trigger */}
            <button
              onClick={onOpenWishlist}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F79300] backdrop-blur-xl border border-[#F79300] text-white hover:bg-[#e08400] transition flex items-center justify-center shadow-xl shadow-orange-900/20"
              title="Wishlist"
            >
              <Heart className="w-4 h-4 text-white" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-[#FFFBEA]">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Cart Drawer Circle Trigger */}
            <button
              onClick={onOpenCart}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F79300] text-white hover:bg-[#e08400] transition flex items-center justify-center shadow-xl shadow-orange-900/20 group"
              title="Shopping Cart"
            >
              <ShoppingBag className="w-4 h-4 group-hover:scale-110 transition-transform" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFFBEA] text-[#F79300] text-[9px] font-extrabold w-4.5 h-4.5 rounded-full flex items-center justify-center border border-[#F79300]">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F79300] backdrop-blur-xl border border-[#F79300] text-white flex items-center justify-center shadow-xl"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

          </div>

        </div>

        {/* Mobile Navigation Dropdown Menu Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-3 bg-[#F79300] backdrop-blur-2xl rounded-3xl p-5 border border-[#F79300] shadow-2xl text-white space-y-4 animate-fade-in">

            {/* Search Input inside Mobile Menu */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search products in mobile..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl bg-[#FFFBEA] border border-[#FFFBEA] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F79300] font-medium"
              />
              <Search className="w-4 h-4 text-[#F79300] absolute left-3 top-3" />
            </div>

            {/* Account Login Status inside Mobile Menu */}
            <div className="bg-[#FFFBEA] p-3 rounded-2xl border border-[#FFFBEA] flex items-center justify-between text-xs">
              {currentUser ? (
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold text-slate-900">{currentUser.name}</div>
                    <div className="text-[10px] text-[#F79300]">({currentUser.mobile})</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between w-full">
                  <span className="text-slate-800 font-semibold">Customer Account</span>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="bg-[#F79300] text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 shadow-sm"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Login / Sign Up
                  </button>
                </div>
              )}

              {currentUser && (
                <button
                  onClick={() => {
                    onLogout();
                    setIsMobileMenuOpen(false);
                  }}
                  className="text-rose-600 font-bold hover:underline text-[11px]"
                >
                  Logout
                </button>
              )}
            </div>

            {/* Page Navigation Links */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-white/80 uppercase tracking-widest px-2">Navigation Menu</span>
              {NAV_ITEMS.map(item => {
                const Icon = item.icon;
                const isActive = activePage === item.pageId;

                return (
                  <button
                    key={item.name}
                    onClick={() => handleNavClick(item.pageId)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#7A2A00] text-white shadow-md'
                        : 'text-white hover:bg-[#7A2A00]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-white" />
                      <span>{item.name}</span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                  </button>
                );
              })}
            </div>

            {/* Quick Contact & WhatsApp Bar */}
            <div className="pt-2 border-t border-white/30 flex items-center justify-between text-[11px] text-white">
              <a href="tel:+917200622221" className="flex items-center gap-1.5 hover:text-white">
                <Phone className="w-3.5 h-3.5 text-white" /> +91 72006 22221
              </a>
              <a href="mailto:sales@yghing.com" className="flex items-center gap-1.5 hover:text-white">
                <Mail className="w-3.5 h-3.5 text-white" /> sales@yghing.com
              </a>
            </div>

          </div>
        )}

      </header>
    </>
  );
}
