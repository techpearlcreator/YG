import React from 'react';
import { Award, ShieldCheck, CheckCircle2, Leaf, Heart, MapPin, Users, History, Check, ArrowRight, ArrowDown } from 'lucide-react';
import CertificationsAndMarkets from './CertificationsAndMarkets';

export default function AboutPage() {
  return (
    <div className="py-12 bg-[#FFFDF7] min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Page Hero Header */}
        <div className="bg-gradient-to-r from-amber-950 via-amber-900 to-amber-950 rounded-3xl p-8 lg:p-14 text-white shadow-2xl relative overflow-hidden border border-amber-800">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-widest bg-amber-900/80 px-3 py-1 rounded-full border border-amber-700">
                <History className="w-3.5 h-3.5" /> Trusted Since 1932
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-serif-heading text-white leading-tight">
                90+ Years of Traditional Culinary Purity
              </h1>
              <p className="text-sm sm:text-base text-amber-200/90 leading-relaxed">
                Operating under Mayil Agro Foods in Tirunelveli, Tamil Nadu, THE BRAND Y.G® is a pioneer manufacturer of 100% natural Asafoetida (Hing), multigrain Health Mix, and aromatic Benzoin Sambrani.
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-xs font-bold text-amber-300">
                <span className="flex items-center gap-1 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                  📍 Abishekapatti, Tirunelveli
                </span>
                <span className="flex items-center gap-1 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                  🌿 100% Pure Vegetarian
                </span>
                <span className="flex items-center gap-1 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                  🏆 FSSAI & Government Certified
                </span>
              </div>
            </div>

            {/* Founder / Brand Emblem Badge */}
            <div className="lg:col-span-4 flex justify-center">
              <div className="bg-amber-900/40 backdrop-blur-md p-6 rounded-3xl border border-amber-700/80 text-center space-y-3 max-w-xs shadow-xl">
                <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-600 p-1 shadow-lg">
                  <img loading="lazy" decoding="async" src="/images/yg_logo.png" alt="Y.G Logo" className="w-full h-full object-contain bg-white rounded-xl p-1" />
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-base">THE BRAND Y.G®</h3>
                  <p className="text-xs text-amber-300 font-medium">Mayil Agro Foods</p>
                </div>
                <p className="text-xs text-amber-200/80 font-serif italic">
                  "Wholesome Goodness, Always...!"
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Detailed Brand Story Section + Dotted Line Connected Stat Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">
                Our Legacy & Leadership
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
                From A Small Town Enterprise to National Distinction
              </h2>
            </div>
            
            <p className="text-slate-600 text-sm leading-relaxed">
              Founded in <strong>1932 by Late Shri P. Subramanian</strong>, Y.G® began as a passion project in Tirunelveli, South India, dedicated to bringing untouched, unadulterated spice aromas into home kitchens. 
            </p>

            <p className="text-slate-600 text-sm leading-relaxed">
              Today, led by third-generation Director <strong>Shri P. Nellaiyappan</strong>, Mayil Agro Foods blends classic hand-grinding methods with modern hygienic stainless-steel processing. Our products are trusted by millions across Tamil Nadu, pan-India, and exported internationally.
            </p>

            {/* Core Values */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs space-y-1">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Pure & Unadulterated
                </h4>
                <p className="text-[11px] text-slate-500">Zero artificial additives or chemical preservatives.</p>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs space-y-1">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <Leaf className="w-4 h-4 text-emerald-600" /> 100% Vegetarian
                </h4>
                <p className="text-[11px] text-slate-500">Strictly segregated green-dot hygienic facility.</p>
              </div>
            </div>

          </div>

          {/* Stat Cards Grid (Clean layout, no arrows) */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              
              {/* Card 1: 90+ Heritage */}
              <div className="bg-gradient-to-br from-amber-500 to-amber-700 rounded-3xl p-6 text-white space-y-2 shadow-lg hover:scale-105 transition-transform border border-amber-400/40">
                <h3 className="text-4xl font-extrabold font-serif-heading">90+</h3>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-200">Years of Heritage</p>
                <p className="text-[11px] text-amber-100 leading-snug">Preserving original flavor secrets since 1932.</p>
              </div>
              
              {/* Card 2: 100% Purity */}
              <div className="bg-slate-900 rounded-3xl p-6 text-white space-y-2 shadow-lg hover:scale-105 transition-transform border border-slate-700">
                <h3 className="text-4xl font-extrabold font-serif-heading text-amber-400">100%</h3>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">Purity Guarantee</p>
                <p className="text-[11px] text-slate-300 leading-snug">Tested and certified for zero adulteration.</p>
              </div>

              {/* Card 3: 5M+ Households */}
              <div className="bg-white border-2 border-amber-200 rounded-3xl p-6 space-y-2 shadow-sm hover:scale-105 transition-transform">
                <h3 className="text-4xl font-extrabold font-serif-heading text-amber-900">5M+</h3>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Happy Households</p>
                <p className="text-[11px] text-slate-500 leading-snug">Regularly buying Y.G Asafoetida & Health Mix.</p>
              </div>

              {/* Card 4: 6+ Marketplaces */}
              <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-6 text-white space-y-2 shadow-lg hover:scale-105 transition-transform border border-emerald-400/30">
                <h3 className="text-4xl font-extrabold font-serif-heading">6+</h3>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">Marketplaces</p>
                <p className="text-[11px] text-emerald-100 leading-snug">Official stores on Amazon, Flipkart & BigBasket.</p>
              </div>

            </div>
          </div>

        </div>

        {/* MERGED: Quality Certifications & Marketplace Links */}
        <div className="pt-6">
          <CertificationsAndMarkets />
        </div>

        {/* Factory Infrastructure & Value Propositions */}
        <div className="bg-white rounded-3xl p-8 lg:p-12 border border-amber-200 shadow-lg space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">
              State-of-the-Art Infrastructure
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
              Our Manufacturing & Hygiene Standards
            </h2>
            <p className="text-slate-600 text-sm">
              Located at Tenkasi Main Road, Abishekapatti, Tirunelveli, our modern processing plant combines traditional compounding with stainless steel machinery.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                01
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">Ethical Raw Sourcing</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Handpicked raw Asafoetida resins (Loban/Hing) imported directly from authentic international gum resin origins.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                02
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">Hygienic Milling & Blending</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Processed under strict temperature controls using food-grade machinery to lock in natural essential volatile oils and aroma.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                03
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">Aroma Seal Packaging</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sealed in tamper-proof food grade tins, HDPE bottles, and zip-lock pouches for long-lasting freshness and aroma retention.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
