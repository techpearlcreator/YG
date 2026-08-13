import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Sparkles, Award } from 'lucide-react';

const TIMELINE_EVENTS = [
  { year: '1932', text: 'Founded in Tirunelveli, Tamil Nadu by P. Subramanian', image: '/images/founder.jpg' },
  { year: '1950s', text: 'Established strong presence across Southern Part of Tamil Nadu', image: '/images/asafoetida_cake.webp' },
  { year: '1980s', text: 'Introducing Hing Powder to Consumers', image: '/images/hing_powder.webp' },
  { year: '1982s', text: 'Expanded distribution network', image: '/images/yg_hing_granules.webp' },
  { year: '1984s', text: 'Modernized Pouch Packaging — 1st in India for Asafoetida (Hing) Powder', image: '/images/yg_50g_premium_powder.webp' },
  { year: '2000s', text: 'Manufacturing excellence and Quality systems', image: '/images/certificates/fssai.jpg' },
  { year: '2014s', text: 'Trusted Partner for Private Label Solutions', image: '/images/health_mix.webp' },
  { year: '2018s', text: 'Expanded Export Operations Globally', image: '/images/banner_gold_powder.webp' },
  { year: 'Today', text: 'Leading Asafoetida (Hing) Innovators in South India', image: '/images/yg_all_products.webp' },
];

const HERITAGE_HIGHLIGHTS = [
  '90+ Years of Industry Experience',
  '3 Generations of Manufacturing Excellence',
  '1st in India to Introduce Hing Powder Pouch Packaging',
  'Thousands of Retail Touchpoints Across South India',
  'Trusted Private Label Manufacturing Partner',
  'Growing Global Export Presence',
];

// One milestone: a circular framed photo sitting on the spine, and a
// content banner that fades/slides in once scrolled into view.
function TimelinePoint({ event, dotOnRight }) {
  return (
    <div className="relative min-h-[150px] sm:min-h-[220px]">
      {/* Circular frame — sits on the spine (left-8 on mobile, dead center on desktop) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.6 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="absolute z-20 top-1/2 left-8 sm:left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-24 sm:h-24 rounded-full overflow-hidden border-4 border-[#F79300] shadow-xl bg-white"
      >
        <img loading="lazy" decoding="async" src={event.image} alt={`Y.G ${event.year}`} className="w-full h-full object-cover" />
      </motion.div>

      {/* Year chip, just under the circle (desktop only — mobile shows the year inside the banner) */}
      <motion.span
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="hidden sm:block absolute z-20 top-[calc(50%+3.2rem)] left-1/2 -translate-x-1/2 text-[11px] font-extrabold text-[#7A2A00] bg-[#FFFBEA] px-2.5 py-0.5 rounded-full border border-[#F79300]/60 whitespace-nowrap"
      >
        {event.year}
      </motion.span>

      {/* Content banner — alternates sides of the spine on desktop */}
      <motion.div
        initial={{ opacity: 0, x: dotOnRight ? -40 : 40 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.55, ease: 'easeOut', delay: 0.1 }}
        className={`hidden sm:block absolute top-1/2 -translate-y-1/2 w-52 lg:w-56 ${
          dotOnRight ? 'right-[calc(50%+3.5rem)] text-right' : 'left-[calc(50%+3.5rem)] text-left'
        }`}
      >
        <div className="bg-white rounded-2xl p-4 border border-amber-200/80 shadow-lg">
          <span className="text-xs font-extrabold text-[#F79300]">{event.year}</span>
          {/* Narrow card width forces short entries to wrap; min-h is a
              belt-and-suspenders guarantee of at least 2 lines of space. */}
          <p className="text-[12px] text-slate-600 leading-snug mt-1 min-h-[2.75em]">{event.text}</p>
        </div>
      </motion.div>

      {/* Mobile: banner always sits to the right of the circle */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="sm:hidden absolute z-10 top-1/2 -translate-y-1/2 left-20 right-3"
      >
        <div className="bg-white rounded-2xl p-3.5 border border-amber-200/80 shadow-md max-w-[220px]">
          <span className="text-xs font-extrabold text-[#F79300]">{event.year}</span>
          <p className="text-[11px] text-slate-600 leading-snug mt-1 min-h-[2.75em]">{event.text}</p>
        </div>
      </motion.div>
    </div>
  );
}

export default function Timeline() {
  const trackRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start center', 'end center'],
  });
  // The colored spine "draws" downward as this section scrolls through view.
  const lineHeight = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  return (
    <div className="space-y-12">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-800 px-3 py-1 rounded-full">
          <Sparkles className="w-3.5 h-3.5" /> Our Legacy
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
          Nine Decades of Trust, Innovation &amp; Leadership
        </h2>
        <p className="text-slate-600 text-sm leading-relaxed">
          For over 90 years, Y.G® has been shaping the asafoetida industry through pioneering innovations, uncompromising quality, and enduring customer relationships. What began as a family-founded enterprise in Tirunelveli has evolved into one of South India's most respected asafoetida manufacturers and private-label partners.
        </p>
      </div>

      {/* Scroll-drawn straight-line roadmap */}
      <div ref={trackRef} className="relative max-w-5xl mx-auto">
        {/* Background spine (full height, faint) */}
        <div className="absolute left-8 sm:left-1/2 top-0 bottom-0 w-1 sm:-translate-x-1/2 bg-amber-200/70 rounded-full" />
        {/* Foreground spine that grows with scroll progress */}
        <motion.div
          style={{ height: lineHeight }}
          className="absolute left-8 sm:left-1/2 top-0 w-1 sm:-translate-x-1/2 bg-[#F79300] rounded-full origin-top"
        />

        <div className="relative space-y-2 sm:space-y-0">
          {TIMELINE_EVENTS.map((event, i) => (
            <TimelinePoint key={event.year + i} event={event} index={i} dotOnRight={i % 2 === 1} />
          ))}
        </div>
      </div>

      {/* Heritage Highlights */}
      <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 lg:p-10 text-slate-900 shadow-xl border border-amber-200">
        <h3 className="text-xl font-extrabold font-serif-heading mb-6 text-center">Heritage Highlights</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {HERITAGE_HIGHLIGHTS.map((h) => (
            <div key={h} className="flex items-center gap-2.5 bg-amber-900/90 border border-amber-700/60 rounded-xl px-4 py-3">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-xs font-medium text-amber-100">{h}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
