import React from 'react';
import { X, Heart, ShoppingBag, Trash2, ArrowRight, Eye } from 'lucide-react';
import { PRODUCTS_DATA } from '../data/productsData';

export default function WishlistModal({ isOpen, onClose, wishlist = [], toggleWishlist, onAddToCart, onQuickView, productsList = [] }) {
  if (!isOpen) return null;

  const catalog = (productsList && productsList.length > 0) ? productsList : PRODUCTS_DATA;

  const wishlistedProducts = catalog.filter(p => wishlist.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-amber-200 overflow-hidden z-10 flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 text-slate-900 flex items-center justify-between border-b border-amber-200">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
            <h2 className="text-lg font-extrabold font-serif-heading">Your Saved Wishlist ({wishlistedProducts.length})</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-amber-200 text-amber-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {wishlistedProducts.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-rose-50 flex items-center justify-center text-rose-500 border border-rose-100">
                <Heart className="w-8 h-8" />
              </div>
              <h3 className="font-bold text-slate-800 text-base">Your Wishlist is Empty</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Save your favorite Asafoetida & Health Mix items here by tapping the heart icon on any product!
              </p>
              <button
                onClick={onClose}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-6 py-2.5 rounded-full transition shadow-md"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wishlistedProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl p-4 border border-amber-100 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-3 relative group"
                >
                  <button
                    onClick={() => toggleWishlist(p.id)}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition border border-rose-200"
                    title="Remove from wishlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-xl bg-amber-50 p-1 border border-amber-100 shrink-0 flex items-center justify-center">
                      <img loading="lazy" decoding="async" src={p.image} alt={p.name} className="w-full h-full object-contain" />
                    </div>
                    <div className="space-y-1 pr-6">
                      <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        {p.category}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">{p.name}</h4>
                      <div className="text-xs font-black text-amber-900">₹{Math.max(0, p.price)}.00</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => {
                        onQuickView(p);
                        onClose();
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      onClick={() => {
                        onAddToCart(p);
                      }}
                      className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-1 shadow-sm"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add to Cart</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {wishlistedProducts.length > 0 && (
          <div className="p-4 bg-slate-50 border-t border-amber-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">All items stored in your local session</span>
            <button
              onClick={onClose}
              className="bg-amber-900 text-white font-bold px-4 py-2 rounded-xl hover:bg-black transition"
            >
              Close
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
