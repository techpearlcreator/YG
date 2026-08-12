import React, { useState } from 'react';
import { ShieldCheck, Check, ExternalLink } from 'lucide-react';
import { CERTIFICATIONS, MARKETPLACES } from '../data/productsData';
import { MarketplaceLogo } from './MarketplaceLogos';

function CertLogo({ item }) {
  const [imgError, setImgError] = React.useState(false);

  if (item.image && !imgError) {
    return (
      <img loading="lazy" decoding="async"
        src={item.image}
        alt={item.name}
        className="max-h-20 sm:max-h-24 h-20 sm:h-24 w-auto object-contain rounded-2xl shadow-xs border border-slate-100/80"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-500 to-yellow-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
      <ShieldCheck className="w-8 h-8" />
    </div>
  );
}

export default function CertificationsAndMarkets() {
  return (
    <section id="certifications" className="py-16 bg-gradient-to-b from-amber-50/50 via-white to-amber-50/30 border-b border-amber-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Part 1: Our Certifications (Section 2.4) */}
        <div>
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">
              Quality Assurance
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
              Our Certifications & Quality Marks
            </h2>
            <p className="text-slate-600 text-sm">
              We adhere strictly to government standards and food safety protocols to ensure 100% purity in every gram.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CERTIFICATIONS.map((cert) => (
              <div
                key={cert.id}
                className="bg-white rounded-3xl p-6 sm:p-7 border border-amber-200/70 shadow-md hover:shadow-xl transition-all text-center space-y-3 relative group flex flex-col items-center justify-between min-h-[310px] sm:min-h-[330px]"
              >
                {/* Logo Image or Icon Container with Medium Zoom */}
                <div className="w-full h-24 flex items-center justify-center p-1 group-hover:scale-105 transition-transform duration-300">
                  <CertLogo item={cert} />
                </div>

                <div className="space-y-1 flex-1 flex flex-col justify-center">
                  <h3 className="font-extrabold text-slate-900 text-base">{cert.name}</h3>
                  <p className="text-xs font-semibold text-amber-700">{cert.code}</p>
                  <p className="text-xs text-slate-500 leading-relaxed pt-1 px-1">{cert.desc}</p>
                </div>
                
                {/* Verified & Compliant Badge - Always visible, never cut off */}
                <div className="pt-3 border-t border-slate-100 w-full flex items-center justify-center gap-1.5 text-xs text-emerald-700 font-bold shrink-0">
                  <Check className="w-4 h-4 text-emerald-600" /> Verified & Compliant
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Part 2: Marketplace Presence (2 x 3 Matrix Layout) */}
        <div className="bg-gradient-to-r from-slate-950 via-amber-950 to-slate-950 rounded-3xl p-8 lg:p-12 text-white shadow-2xl relative overflow-hidden border border-amber-900/50 space-y-8">
          
          {/* Decorative glow elements */}
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
          
          {/* Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3 relative z-10">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-widest bg-amber-900/90 px-3.5 py-1 rounded-full border border-amber-700/60 shadow-sm">
              Marketplace Presence
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-serif-heading text-white leading-tight">
              Available On Your Favorite Platforms
            </h2>
            <p className="text-xs sm:text-sm text-amber-200/90 leading-relaxed">
              Prefer ordering via your trusted shopping app? Y.G® products are officially listed with genuine seal protection & express nationwide delivery options.
            </p>
            <div className="pt-1 text-xs font-semibold text-amber-400 flex items-center justify-center gap-1.5">
              <Check className="w-4 h-4 text-emerald-400" /> Guaranteed 100% Authentic Product Listings
            </div>
          </div>

          {/* 2 x 3 Matrix Cards Grid (2 rows of 3 extra-large zoomed-in cards with curved logos) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 relative z-10 max-w-6xl mx-auto">
            {MARKETPLACES.map((mp) => (
              <a
                key={mp.id}
                href={mp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white hover:bg-amber-50/95 border border-slate-200 hover:border-amber-400 p-6 sm:p-8 rounded-3xl transition-all duration-300 shadow-xl hover:shadow-2xl hover:-translate-y-2 group flex flex-col items-center justify-between text-center relative overflow-hidden h-56 sm:h-64"
              >
                {/* External link indicator */}
                <div className="absolute top-4 right-4 text-slate-400 group-hover:text-amber-700 transition-colors">
                  <ExternalLink className="w-5 h-5" />
                </div>

                {/* Marketplace Logo Display - Extra Zoomed & Curved Corners */}
                <div className="w-full flex-1 flex items-center justify-center py-2 px-2 group-hover:scale-105 transition-transform duration-300 overflow-hidden">
                  <MarketplaceLogo id={mp.id} className="h-24 sm:h-28 w-auto max-w-[250px] sm:max-w-[280px] object-contain rounded-2xl shadow-xs" />
                </div>

                {/* Badges & Tags */}
                <div className="space-y-1 w-full pt-3 border-t border-slate-100">
                  <span className="inline-block text-xs font-extrabold text-amber-900 bg-amber-100/90 group-hover:bg-amber-200 px-4 py-1 rounded-full border border-amber-300/80">
                    {mp.tag}
                  </span>
                  <p className="text-xs text-slate-500 font-semibold tracking-tight">
                    {mp.badge}
                  </p>
                </div>
              </a>
            ))}
          </div>

        </div>

      </div>
    </section>
  );
}
