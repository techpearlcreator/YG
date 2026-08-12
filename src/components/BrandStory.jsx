import React from 'react';
import { Award, Clock, Heart, Shield, Sparkles, CheckCircle2 } from 'lucide-react';

export default function BrandStory() {
  return (
    <section id="about" className="py-16 bg-[#FFFDF7] border-b border-amber-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Decorative Image Column */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl bg-gradient-to-br from-amber-600 to-amber-900 p-1 shadow-2xl">
              <div className="bg-white rounded-[22px] p-6 space-y-6">
                
                <div className="text-center space-y-2 border-b border-amber-100 pb-6">
                  <div className="bg-white p-3 rounded-2xl mx-auto w-fit border-2 border-amber-300 shadow-md">
                    <img loading="lazy" decoding="async" src="/images/yg_logo.png" alt="Y.G® Logo" className="h-14 w-auto object-contain" />
                  </div>
                  <h3 className="font-brand text-xl font-bold text-slate-900">Y.G® Legacy</h3>
                  <p className="text-xs font-bold text-amber-700 uppercase tracking-widest">
                    "Wholesome Goodness, Always…!"
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-amber-50 p-4 rounded-2xl text-center border border-amber-200/60">
                    <div className="text-2xl font-black text-amber-900">1932</div>
                    <div className="text-[11px] font-semibold text-slate-600">Established Year</div>
                  </div>
                  <div className="bg-amber-50 p-4 rounded-2xl text-center border border-amber-200/60">
                    <div className="text-2xl font-black text-amber-900">90+</div>
                    <div className="text-[11px] font-semibold text-slate-600">Years of Heritage</div>
                  </div>
                  <div className="bg-amber-50 p-4 rounded-2xl text-center border border-amber-200/60">
                    <div className="text-2xl font-black text-amber-900">100%</div>
                    <div className="text-[11px] font-semibold text-slate-600">Pure Quality</div>
                  </div>
                  <div className="bg-amber-50 p-4 rounded-2xl text-center border border-amber-200/60">
                    <div className="text-2xl font-black text-amber-900">Global</div>
                    <div className="text-[11px] font-semibold text-slate-600">Export Network</div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-900 text-white text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1 text-amber-300">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Founder's Vision
                  </div>
                  <p className="text-amber-100/90 leading-snug">
                    Founded by Late Shri P. Subramanian in Tirunelveli, Tamil Nadu, and led by Shri P. Nellaiyappan (Director).
                  </p>
                </div>

              </div>
            </div>
          </div>

          {/* Right Text Story Column */}
          <div className="lg:col-span-7 space-y-6">
            
            <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>Over Nine Decades of Trust</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-serif-heading leading-tight">
              Crafting Pure Asafoetida & Health Mix Since 1932
            </h2>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Trusted since 1932, <strong>Y.G® (Mayil Agro Foods)</strong> began as a small visionary venture in Tirunelveli, Tamil Nadu, founded by <strong>Late Shri P. Subramanian</strong>. Over the last nine decades, Y.G® has grown into one of South India's premier Asafoetida and Health Mix producers.
            </p>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Today, under the leadership of the third generation led by <strong>Shri P. Nellaiyappan (Director)</strong>, Y.G® continues to honor the founder's unyielding commitment to unadulterated quality, traditional stone compounding techniques, and modern food processing standards serving customers across India and abroad.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-start gap-3 p-4 bg-amber-50/70 rounded-2xl border border-amber-200/60">
                <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5">
                  1
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Authentic Compounding</h4>
                  <p className="text-xs text-slate-600 mt-0.5">Prepared using traditional resin curing to preserve natural enzymes & digestion benefits.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-amber-50/70 rounded-2xl border border-amber-200/60">
                <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5">
                  2
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">No Artificial Additives</h4>
                  <p className="text-xs text-slate-600 mt-0.5">Zero synthetic colors or harsh preservatives. Pure, authentic culinary richness.</p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
