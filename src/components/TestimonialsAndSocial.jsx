import React, { useState, useEffect } from 'react';
import { Star, Quote, CheckCircle2, ChevronLeft, ChevronRight, RotateCw, Sparkles, ExternalLink, Flame } from 'lucide-react';
import { TESTIMONIALS } from '../data/productsData';
import { apiService } from '../services/api';

const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

function SingleInstagramBanner4x1() {
  const [imgError, setImgError] = useState(false);

  const bannerImage = '/images/instagram/banner.jpeg';
  const fallbackImage = '/images/asafoetida_cake.webp';

  const displayImage = !imgError ? bannerImage : fallbackImage;

  return (
    <div className="relative w-full aspect-[4/1] min-h-[220px] sm:min-h-[280px] rounded-3xl overflow-hidden border border-amber-200/80 bg-amber-950 flex flex-col justify-center items-start p-6 sm:p-10 md:p-12 text-white group">
      
      {/* 4:1 Background Image - 100% Crystal Clear */}
      <img loading="lazy" decoding="async"
        src={displayImage}
        alt="Y.G Traditional Banner"
        onError={() => setImgError(true)}
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-102"
      />

      {/* Soft Vignette Overlay for Text Contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/50 to-transparent" />

      {/* Left-Middle Content Container */}
      <div className="relative z-10 space-y-3 max-w-3xl">
        <span className="inline-block text-xs font-extrabold text-amber-300 uppercase tracking-widest bg-amber-950/90 px-3.5 py-1 rounded-full border border-amber-700/80">
          Heritage Since 1932
        </span>
        
        {/* Increased Font Size Heading (Shadow Removed) */}
        <h3 className="text-2xl sm:text-4xl lg:text-5xl font-black font-serif-heading text-white leading-tight">
          Authentic Asafoetida & Traditional Health Mix
        </h3>
        
        {/* Increased Font Size Traditional Quote */}
        <p className="text-sm sm:text-lg lg:text-xl text-amber-200/95 italic font-serif leading-relaxed">
          "A pinch of pure aroma, a lifetime of traditional health and wholesome goodness..."
        </p>

        {/* Minimal Action Button (White Text, No Shadow) */}
        <div className="pt-2">
          <a
            href="https://instagram.com/yg_hing"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs sm:text-sm px-6 py-2.5 rounded-full transition hover:scale-105"
          >
            <span>Follow Us</span>
            <ExternalLink className="w-4 h-4 text-white" />
          </a>
        </div>
      </div>

    </div>
  );
}

export default function TestimonialsAndSocial() {
  // TESTIMONIALS (the bundled demo data) is only ever shown until the real
  // fetch resolves, or if the backend is unreachable — the database (via
  // apiService.fetchTestimonials) is the actual source, shared by every
  // visitor. This used to read a localStorage key the admin's own browser
  // wrote, so an admin's edits were only ever visible in their own browser,
  // never to any actual site visitor.
  const [testimonials, setTestimonials] = useState(TESTIMONIALS);

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const refreshTestimonials = async () => {
    const fetched = await apiService.fetchTestimonials();
    // Trust any real array, including an empty one — an admin deactivating
    // every testimonial is a legitimate state, not a fetch failure, and it
    // shouldn't keep showing the bundled demo reviews as if they were real.
    if (Array.isArray(fetched)) setTestimonials(fetched);
  };

  useEffect(() => {
    refreshTestimonials();
    window.addEventListener('yg_data_updated', refreshTestimonials);
    return () => {
      window.removeEventListener('yg_data_updated', refreshTestimonials);
    };
  }, []);

  const activeTestimonials = testimonials.filter(t => t.is_active !== false);

  // Mobile Auto-Slide Timer (Rotates every 4s)
  useEffect(() => {
    if (isPaused || activeTestimonials.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % activeTestimonials.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [isPaused, activeTestimonials.length]);

  // Genuinely zero active testimonials (not a fetch failure — that's
  // handled above) — the Prev/Next controls below assume at least one
  // slide (they compute `% activeTestimonials.length`), so render nothing
  // rather than a carousel with dead buttons and no cards.
  if (activeTestimonials.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 bg-gradient-to-b from-white via-amber-50/40 to-white border-b border-amber-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
        
        {/* Google Reviews Badge Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 bg-amber-800 text-amber-50 text-xs font-bold px-4 py-1.5 rounded-full border border-amber-700">
            <span className="flex items-center text-yellow-500">
              <Star className="w-4 h-4 fill-yellow-500" />
              <Star className="w-4 h-4 fill-yellow-500" />
              <Star className="w-4 h-4 fill-yellow-500" />
              <Star className="w-4 h-4 fill-yellow-500" />
              <Star className="w-4 h-4 fill-yellow-500" />
            </span>
            <span>4.9 / 5.0 Rating based on 33+ Google Reviews</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-serif-heading">
            Why People Love Y.G® Products
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm">
            Read real feedback from home cooks and families who rely on Y.G® Asafoetida and Health Mix for authentic taste and nutrition.
          </p>
        </div>

        {/* Auto-Sliding Multi-Card Carousel Container (Mobile 1 Card | Desktop 3 Cards Auto-Sliding) */}
        <div
          className="relative bg-white rounded-3xl p-6 sm:p-8 border border-amber-200/80 shadow-md transition-all space-y-6"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          {/* Mobile Single Card View (< md) */}
          <div className="block md:hidden">
            {activeTestimonials.map((t, index) => {
              if (index !== currentSlide) return null;

              return (
                <div key={t.id} className="space-y-4 animate-fade-in relative min-h-[160px] flex flex-col justify-between">
                  <Quote className="w-8 h-8 text-amber-300 absolute -top-2 right-0 opacity-50" />

                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[...Array(t.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-500" />
                      ))}
                    </div>

                    <p className="text-sm text-slate-700 italic leading-relaxed">
                      "{t.comment}"
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 mt-3">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{t.name}</h4>
                      <span className="text-[11px] text-slate-500">{t.location || 'Verified Customer'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Verified Customer</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop 3-Card Auto-Sliding Window (>= md) */}
          <div className="hidden md:grid md:grid-cols-3 gap-6" data-cursor="review">
            {activeTestimonials.length > 0 && Array.from({ length: Math.min(3, activeTestimonials.length) }).map((_, slotIdx) => {
              const itemIdx = (currentSlide + slotIdx) % activeTestimonials.length;
              const t = activeTestimonials[itemIdx];
              if (!t) return null;

              return (
                <div
                  key={`${t.id}-${slotIdx}`}
                  className="bg-amber-50/30 rounded-2xl p-6 border border-amber-200/60 shadow-2xs hover:shadow-md transition-all relative flex flex-col justify-between min-h-[200px] animate-fade-in"
                >
                  <Quote className="w-7 h-7 text-amber-300 absolute top-4 right-4 opacity-50" />

                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[...Array(t.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-500" />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 italic leading-relaxed line-clamp-4">
                      "{t.comment}"
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/60 pt-4 mt-4">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{t.name}</h4>
                      <span className="text-[11px] text-slate-500">{t.location || 'Verified Customer'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>Verified</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Carousel Controls & Pagination Dots */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setCurrentSlide(prev => (prev - 1 + activeTestimonials.length) % activeTestimonials.length)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-800 hover:bg-amber-600 hover:text-white text-amber-50 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              title="Previous Review"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            {/* Slide Position Indicator Dots */}
            <div className="flex items-center gap-2">
              {activeTestimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentSlide(i)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    currentSlide === i ? 'w-8 bg-amber-600 shadow-xs' : 'w-2.5 bg-amber-200 hover:bg-amber-300'
                  }`}
                  title={`Go to slide ${i + 1}`}
                />
              ))}
            </div>

            <button
              onClick={() => setCurrentSlide(prev => (prev + 1) % activeTestimonials.length)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-800 hover:bg-amber-600 hover:text-white text-amber-50 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              title="Next Review"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4:1 Ratio Ultra-Wide Single Banner */}
        <div>
          <SingleInstagramBanner4x1 />
        </div>

      </div>
    </section>
  );
}
