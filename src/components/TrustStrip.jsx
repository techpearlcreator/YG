import React from 'react';
import { Truck, RotateCcw, ShieldCheck, Headphones } from 'lucide-react';

const USPS = [
  {
    icon: Truck,
    title: 'Free Delivery',
    description: 'For all orders over ₹499 across India',
    badge: 'Express Shipping'
  },
  {
    icon: RotateCcw,
    title: '7 Days Return Policy',
    description: 'Hassle-free returns if goods have issues',
    badge: '100% Guaranteed'
  },
  {
    icon: ShieldCheck,
    title: '100% Secure Payment',
    description: 'Protected payments via UPI & Cards',
    badge: 'SSL Encrypted'
  },
  {
    icon: Headphones,
    title: '12/7 Dedicated Support',
    description: 'Direct assistance 9 AM to 8 PM',
    badge: 'Fast Response'
  }
];

export default function TrustStrip() {
  return (
    <section className="bg-amber-900 text-amber-50 py-8 border-y border-amber-800 shadow-inner">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {USPS.map((usp, idx) => {
            const Icon = usp.icon;
            return (
              <div
                key={idx}
                className="flex items-center gap-4 bg-amber-950/40 p-4 rounded-2xl border border-amber-700/50 hover:border-amber-500/80 hover:bg-amber-950/70 transition group"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform flex-shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{usp.title}</h3>
                  </div>
                  <p className="text-xs text-amber-200/90 mt-0.5 leading-snug">{usp.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
