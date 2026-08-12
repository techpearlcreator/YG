import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Play, Pause, Volume2, VolumeX, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * ============================================================================
 * FULL-SCREEN DUAL-VIDEO CAROUSEL (Plays Full Video Duration + Left Aligned)
 * ============================================================================
 * Features:
 * - Plays each video completely to 100% completion before advancing (via onEnded)
 * - Text quotes and CTA buttons aligned to bottom-left to keep video center fully visible
 * - Pure white crisp text typography
 * - Framer Motion slide transition animations
 * - Interactive chevrons & slide indicator pills
 * ============================================================================
 */

const VIDEO_SLIDES = [
  {
    id: 1,
    tag: "ESTABLISHED 1932 • TIRUNELVELI HERITAGE",
    quote: "“Purity is not merely an ingredient — it is our 90-year promise passed down through generations.”",
    author: "— Y.G. Heritage Kitchens",
    ctaText: "Explore Bestselling Products",
    mp4: "/video/slide1_opt.mp4",
    webm: "/video/slide1.webm",
    poster: "/images/slide1_poster.webp",
    durationMs: 10000
  },
  {
    id: 2,
    tag: "AIRTIGHT PURITY & FRESH AROMA",
    quote: "“Crafted in precision airtight jars to preserve 100% natural aroma, digestive wellness & fresh flavor.”",
    author: "— Mayil Agro Foods Assured",
    ctaText: "Shop Pure Asafoetida & Combos",
    mp4: "/video/slide2_opt.mp4",
    webm: "/video/slide2.webm",
    poster: "/images/slide2_poster.webp",
    durationMs: 10000
  },
  {
    id: 3,
    tag: "AUTHENTIC CULINARY EXCELLENCE",
    quote: "“Transforming everyday home cooking into rich, aromatic feasts with authentic Tirunelveli spices.”",
    author: "— Y.G. Culinary Experience",
    ctaText: "Shop Spices & Health Mix",
    mp4: "/video/slide3_opt.mp4",
    webm: "/video/slide3.webm",
    poster: "/images/slide3_poster.webp",
    objectPosition: "center 15%",
    objectFit: "cover",
    durationMs: 12000
  },
  {
    id: 4,
    tag: "RADIANT AROMA & PURE BRILLIANCE",
    quote: "“Infusing everyday dishes with radiant golden aroma, unmatched purity, and authentic traditional taste.”",
    author: "— Y.G. Golden Master Spice",
    ctaText: "Discover Premium Asafoetida Jars",
    mp4: "/video/slide4_opt.mp4",
    webm: "/video/slide4.webm",
    poster: "/images/slide4_poster.webp",
    objectPosition: "center center",
    objectFit: "cover",
    durationMs: 12000
  }
];

export default function HeroBanner({ onExploreProducts }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const handleNextSlide = () => {
    setIsVideoLoaded(false);
    setCurrentSlideIndex((prev) => (prev + 1) % VIDEO_SLIDES.length);
  };

  const handlePrevSlide = () => {
    setIsVideoLoaded(false);
    setCurrentSlideIndex((prev) => (prev - 1 + VIDEO_SLIDES.length) % VIDEO_SLIDES.length);
  };

  // Synchronized Slide Transition & Fallback Timer
  useEffect(() => {
    setIsVideoLoaded(false);
    if (videoRef.current) {
      videoRef.current.load();
      if (isPlaying) {
        const p = videoRef.current.play();
        if (p !== undefined) p.catch(() => {});
      }
    }

    if (!isPlaying) return;

    // Safety fallback timer (triggers only if video onEnded does not fire)
    const currentDuration = (VIDEO_SLIDES[currentSlideIndex]?.durationMs || 10000) + 3000;
    const timer = setTimeout(() => {
      handleNextSlide();
    }, currentDuration);

    return () => clearTimeout(timer);
  }, [currentSlideIndex, isPlaying]);

  // Called automatically when the current video finishes playing completely
  const handleVideoEnded = () => {
    handleNextSlide();
  };

  const handleCanPlayThrough = () => {
    setIsVideoLoaded(true);
    if (videoRef.current) {
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => console.warn('Autoplay prevented:', err));
      }
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const currentSlide = VIDEO_SLIDES[currentSlideIndex];

  return (
    <section 
      ref={containerRef}
      className="relative w-full h-screen min-h-screen -mt-24 sm:-mt-32 overflow-hidden bg-black select-none"
    >
      {/* 
        ========================================================================
        1. DUAL VIDEO BACKGROUND PLAYER (Full duration playback)
        ========================================================================
      */}
      <div className="absolute inset-0 w-full h-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="relative w-full h-full bg-slate-950"
          >
            {/* Ambient Blur Backdrop for Contained Zoomed-Out Video */}
            {currentSlide.objectFit === 'contain' && (
              <img loading="lazy" decoding="async"
                src={currentSlide.poster}
                alt="Ambient Backdrop"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none"
              />
            )}
            {/* Lightweight WebP Poster Frame Placeholder (Instant LCP) */}
            <img
              src={currentSlide.poster}
              alt="Y.G Heritage Kitchens Showcase"
              loading="eager"
              decoding="async"
              style={{
                objectPosition: currentSlide.objectPosition || 'center center',
                objectFit: currentSlide.objectFit || 'cover'
              }}
              className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${
                isVideoLoaded ? 'opacity-0' : 'opacity-100'
              }`}
            />

            {/* Optimized Multi-Format Video Element (WebM VP9 Primary + Faststart H264 Fallback) */}
            <video
              ref={videoRef}
              key={currentSlide.id}
              poster={currentSlide.poster}
              autoPlay
              muted={isMuted}
              playsInline
              preload="metadata"
              onCanPlayThrough={handleCanPlayThrough}
              onLoadedData={handleCanPlayThrough}
              onEnded={handleVideoEnded}
              style={{
                objectPosition: currentSlide.objectPosition || 'center center',
                objectFit: currentSlide.objectFit || 'cover'
              }}
              className={`absolute inset-0 w-full h-full transition-opacity duration-1000 ${
                isVideoLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {currentSlide.webm && <source src={currentSlide.webm} type="video/webm" />}
              <source src={currentSlide.mp4} type="video/mp4" />
            </video>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 
        ========================================================================
        2. MANUAL SLIDE CHEVRON CONTROLS (LEFT & RIGHT)
        ========================================================================
      */}
      <button
        onClick={handlePrevSlide}
        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/40 hover:bg-amber-500 hover:text-slate-950 text-white border border-amber-500/30 flex items-center justify-center transition backdrop-blur-md cursor-pointer shadow-2xl"
        title="Previous Video"
      >
        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      <button
        onClick={handleNextSlide}
        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/40 hover:bg-amber-500 hover:text-slate-950 text-white border border-amber-500/30 flex items-center justify-center transition backdrop-blur-md cursor-pointer shadow-2xl"
        title="Next Video"
      >
        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
      </button>

      {/* 
        ========================================================================
        3. BOTTOM-LEFT ALIGNED PURE WHITE QUOTE & CTA BUTTON OVERLAY
        (Leaves video center 100% visible & unobstructed)
        ========================================================================
      */}
      <div className="absolute left-6 sm:left-12 lg:left-16 bottom-12 sm:bottom-16 z-20 max-w-xl text-left space-y-4">
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="space-y-3"
          >
            {/* Badge Tag */}
            <div className="inline-flex items-center gap-2 text-amber-300 text-[10px] sm:text-xs font-bold tracking-widest uppercase bg-black/60 px-3.5 py-1.5 rounded-full border border-amber-500/30 backdrop-blur-md shadow-xl">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
              <span>{currentSlide.tag}</span>
            </div>

            {/* Pure White H1 Title Keyword Statement */}
            <h1 className="text-white font-serif text-base sm:text-xl lg:text-2xl font-bold leading-snug drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] max-w-lg">
              {currentSlide.quote}
            </h1>

            {/* Author Attribution */}
            <div className="text-amber-300 font-semibold text-xs sm:text-sm tracking-wide drop-shadow-md">
              {currentSlide.author}
            </div>

            {/* Smart Animated Slide CTA Button */}
            <div className="pt-2">
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05, boxShadow: "0px 0px 30px rgba(245, 158, 11, 0.6)" }}
                whileTap={{ scale: 0.95 }}
                onClick={onExploreProducts}
                className="group relative inline-flex items-center gap-3 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 text-white font-extrabold px-7 sm:px-9 py-3.5 sm:py-4 rounded-full shadow-2xl shadow-black/80 hover:shadow-amber-500/50 transition-all text-sm sm:text-base cursor-pointer backdrop-blur-md overflow-hidden"
              >
                <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
                <span className="relative z-10">{currentSlide.ctaText}</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 relative z-10 group-hover:translate-x-1.5 transition-transform" />
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slide Indicator Bar */}
        <div className="flex items-center gap-2 pt-1">
          {VIDEO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              onClick={() => {
                setIsVideoLoaded(false);
                setCurrentSlideIndex(idx);
              }}
              className={`h-2 rounded-full transition-all duration-500 cursor-pointer ${
                currentSlideIndex === idx ? 'w-8 bg-amber-400 shadow-md shadow-amber-500/50' : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
              aria-label={`Go to video slide ${idx + 1}`}
            />
          ))}
        </div>

      </div>

      {/* 
        ========================================================================
        4. DISCREET FLOATING PLAY & MUTE CONTROLS (BOTTOM RIGHT)
        ========================================================================
      */}
      <div className="absolute bottom-6 right-6 z-30 flex items-center gap-2 bg-black/60 backdrop-blur-xl p-2 rounded-full border border-amber-500/30 shadow-2xl">
        <button
          onClick={togglePlay}
          className="w-9 h-9 rounded-full bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-amber-300 border border-amber-500/40 flex items-center justify-center transition backdrop-blur-md cursor-pointer"
          title={isPlaying ? 'Pause Video' : 'Play Video'}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <button
          onClick={toggleMute}
          className="w-9 h-9 rounded-full bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-amber-300 border border-amber-500/40 flex items-center justify-center transition backdrop-blur-md cursor-pointer"
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </section>
  );
}








