import React, { useState } from 'react';

/**
 * Authentic Clean Vector SVG & Custom Image Loader for E-commerce Marketplaces
 * Loads exact clean images from `/images/marketplace/`:
 * - amozon.jpg
 * - flipkart.png
 * - bigbasket.png
 * - joimart.png
 * - blinkit.png
 * - zepto.png
 */

const MARKETPLACE_IMAGE_MAP = {
  amazon: '/images/marketplace/amozon.jpg',
  flipkart: '/images/marketplace/flipkart.png',
  bigbasket: '/images/marketplace/bigbasket.png',
  jiomart: '/images/marketplace/joimart.png',
  blinkit: '/images/marketplace/blinkit.png',
  zepto: '/images/marketplace/zepto.png'
};

export function AmazonLogo({ className = "h-8 w-auto" }) {
  return (
    <svg viewBox="0 0 160 50" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Amazon">
      <path fill="#000000" d="M22.8 24.1c0-2.8.2-4.9-1.4-7.1-1.7-2.1-4.2-2.7-6.6-2.7-4.9 0-9.1 2.7-10.2 7.7l4.4.9c.6-2.7 2.7-4.3 5.5-4.3 1.7 0 3.5.6 4.3 2 .6 1.3.6 2.8.6 4.4v.8c-1.9 0-4.1 0-6 .3-5.2.6-8.8 2.8-8.8 7.7 0 4.4 3 6.8 7.1 6.8 3.3 0 5.8-1.6 7.1-4.1v3.5h4.9V24.1zm-5.1 7.9c-.6 2-2.5 3.5-4.7 3.5-2 0-3.5-1.3-3.5-3.3 0-2.8 2.5-3.6 5.2-3.8 2.1-.2 3-.2 3 .2v3.4zm16.9-17.5h-4.9v25.3h4.9v-11c0-3.6 1.4-6 4.4-6 2.7 0 3.6 1.9 3.6 4.9v12.1h4.9v-12.9c0-5.3-2.8-8.2-7.2-8.2-2.8 0-4.7 1.4-5.7 3.6v-2.7zm38.7 11.6c0-6.6-4.9-11.6-11.6-11.6-6.7 0-11.8 5-11.8 11.6 0 6.8 5 11.6 11.8 11.6 6.7 0 11.6-4.9 11.6-11.6zm-18.4 0c0-4.2 2.8-7.4 6.8-7.4 3.9 0 6.7 3.1 6.7 7.4 0 4.3-2.8 7.4-6.7 7.4-4 0-6.8-3.1-6.8-7.4zm44 11.6h-15.5l12.1-14.9h-11.5V20.2h16.3l-12.1 14.9h11.1v2.6zm15.1-11.6c0-6.6-4.9-11.6-11.6-11.6-6.7 0-11.8 5-11.8 11.6 0 6.8 5 11.6 11.8 11.6 6.7 0 11.6-4.9 11.6-11.6zm-18.4 0c0-4.2 2.8-7.4 6.8-7.4 3.9 0 6.7 3.1 6.7 7.4 0 4.3-2.8 7.4-6.7 7.4-4 0-6.8-3.1-6.8-7.4zm28.7-11.6h-4.9v25.3h4.9v-11c0-3.6 1.4-6 4.4-6 2.7 0 3.6 1.9 3.6 4.9v12.1h4.9v-12.9c0-5.3-2.8-8.2-7.2-8.2-2.8 0-4.7 1.4-5.7 3.6v-2.7z"/>
      <path fill="#FF9900" d="M133.2 41.5c-12.4 9.1-30.5 13.9-45.9 13.9-21.7 0-41.2-8-56-21.5-1.1-.9-.2-2.4 1.1-1.6 16.2 9.6 36 15.4 56.3 15.4 13.8 0 29.7-3.6 43.4-11.2 2.1-1.1 3.6 1.1 1.1 3.4z"/>
      <path fill="#FF9900" d="M137.4 37.3c-.6-.8-4.2-.5-5.8-.2-.5 0-.6-.5-.2-.8 2.7-1.9 6.9-1.4 7.8-.3.9 1.1-.2 5.3-2.7 7.7-.5.5-.9.2-.8-.3.6-1.6 2.2-5.3 1.7-6.1z"/>
    </svg>
  );
}

export function FlipkartLogo({ className = "h-8 w-auto" }) {
  return (
    <svg viewBox="0 0 145 42" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Flipkart">
      <text x="0" y="30" fontFamily="Inter, sans-serif" fontWeight="800" fontSize="24" fontStyle="italic" fill="#2874F0" letterSpacing="-0.5">Flipkart</text>
      <g transform="translate(104, 5)">
        <path d="M 2 5 C 2 3 4 2 7 2 L 25 2 C 28 2 30 3 30 5 L 31 8 L 1 8 Z" fill="#F79E1B" />
        <rect x="1" y="8" width="30" height="23" rx="2" fill="#FFE11B" />
        <path d="M 9 5 C 9 0 23 0 23 5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M 12 24 L 12 13 C 12 11 14 10 17 10 L 22 10 C 23 10 23 12 22 12 L 16 12 C 15 12 14 13 14 14 L 14 16 L 21 16 C 22 16 22 18 21 18 L 14 18 L 14 24 Z" fill="#2874F0" />
        <path d="M 6 17 L 11 17" stroke="#2874F0" strokeWidth="2" strokeLinecap="round" />
        <path d="M 8 20 L 11 20" stroke="#2874F0" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function BigBasketLogo({ className = "h-8 w-auto" }) {
  return (
    <svg viewBox="0 0 120 52" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="BigBasket">
      <rect x="40" y="0" width="40" height="34" rx="8" fill="#84C225" />
      <path d="M 48 5 L 53 5 L 53 14 C 55 12 58 12 61 14 C 64 17 64 22 61 26 C 58 29 53 29 48 26 Z M 53 19 L 53 23 C 55 24 58 24 58 21 C 58 18 55 18 53 19 Z" fill="#E23744" />
      <path d="M 58 5 L 63 5 L 63 14 C 65 12 68 12 71 14 C 74 17 74 22 68 29 63 29 58 26 Z M 63 19 L 63 23 C 65 24 68 24 68 21 C 68 18 65 18 63 19 Z" fill="#1E1E1E" />
      <text x="14" y="48" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="17" fill="#E23744">big</text>
      <text x="47" y="48" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="17" fill="#1E1E1E">basket</text>
    </svg>
  );
}

export function JioMartLogo({ className = "h-8 w-auto" }) {
  return (
    <svg viewBox="0 0 120 50" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="JioMart">
      <circle cx="60" cy="16" r="15" fill="#D6001C" />
      <path d="M 52 13 C 52 10.5 63 10.5 63 13 L 65 23 C 65 25 64 26 62 26 L 53 26 C 51 26 50 25 50 23 Z" fill="#FFFFFF" />
      <path d="M 54.5 13 C 54.5 10 60.5 10 60.5 13" stroke="#D6001C" strokeWidth="2" fill="none" strokeLinecap="round" />
      <text x="60" y="46" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight="800" fontSize="18" fill="#111111" letterSpacing="-0.3">JioMart</text>
    </svg>
  );
}

export function BlinkitLogo({ className = "h-8 w-auto" }) {
  return (
    <svg viewBox="0 0 135 44" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Blinkit">
      <rect width="135" height="44" rx="6" fill="#F7C400" />
      <text x="14" y="31" fontFamily="Inter, system-ui, sans-serif" fontWeight="900" fontSize="24" fill="#000000" letterSpacing="-0.8">blink</text>
      <text x="92" y="31" fontFamily="Inter, system-ui, sans-serif" fontWeight="900" fontSize="24" fill="#0C831F" letterSpacing="-0.8">it</text>
    </svg>
  );
}

export function ZeptoLogo({ className = "h-8 w-auto" }) {
  return (
    <svg viewBox="0 0 115 38" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-label="Zepto">
      <text x="0" y="30" fontFamily="Inter, system-ui, sans-serif" fontWeight="800" fontSize="32" fill="#7C2CE0" letterSpacing="-1">zepto</text>
    </svg>
  );
}

export function MarketplaceLogo({ id, className = "h-10 w-auto" }) {
  const [imgError, setImgError] = useState(false);
  const imagePath = MARKETPLACE_IMAGE_MAP[id?.toLowerCase()];

  if (imagePath && !imgError) {
    return (
      <img loading="lazy" decoding="async"
        src={imagePath}
        alt={id}
        className={`${className} object-contain max-h-32 sm:max-h-36 w-auto rounded-2xl shadow-xs border border-slate-100`}
        onError={() => setImgError(true)}
      />
    );
  }

  switch (id?.toLowerCase()) {
    case 'amazon':
      return <AmazonLogo className={className} />;
    case 'flipkart':
      return <FlipkartLogo className={className} />;
    case 'bigbasket':
      return <BigBasketLogo className={className} />;
    case 'jiomart':
      return <JioMartLogo className={className} />;
    case 'blinkit':
      return <BlinkitLogo className={className} />;
    case 'zepto':
      return <ZeptoLogo className={className} />;
    default:
      return null;
  }
}
