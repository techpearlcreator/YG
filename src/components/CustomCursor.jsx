import React, { useEffect, useState, useRef } from 'react';

export default function CustomCursor({ isAdminPage }) {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hoverText, setHoverText] = useState('');
  const [isVisible, setIsVisible] = useState(false);

  const pointerRef = useRef(null);
  const bubbleRef = useRef(null);

  // Mouse Target Position
  const pos = useRef({ x: -100, y: -100 });
  const animFrameId = useRef(null);

  useEffect(() => {
    // Check if on touch device or admin portal
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      setIsTouchDevice(true);
      return;
    }

    const checkAdmin = () => {
      const isHashAdmin = window.location.hash.toLowerCase().includes('admin');
      const isPathAdmin = window.location.pathname.toLowerCase().includes('admin');
      return isAdminPage || isHashAdmin || isPathAdmin;
    };

    if (checkAdmin()) {
      setIsVisible(false);
      return;
    }

    const handleMouseMove = (e) => {
      pos.current.x = e.clientX;
      pos.current.y = e.clientY;
      if (!isVisible) setIsVisible(true);

      const target = e.target;
      if (target) {
        // Disable custom cursor inside admin container
        if (target.closest('[data-admin-portal], .admin-portal')) {
          setIsVisible(false);
          return;
        }

        const interactiveEl = target.closest('button, a, input, textarea, select, [data-cursor], .cursor-pointer, [data-product-card], .product-card');
        if (interactiveEl) {
          setIsHovered(true);
          const customAttr = interactiveEl.getAttribute('data-cursor');
          const isProduct = interactiveEl.hasAttribute('data-product-card') || interactiveEl.classList.contains('product-card') || customAttr === 'product';

          if (customAttr === 'cart') {
            setHoverText('🛒 Add to Cart');
          } else if (customAttr === 'review' || interactiveEl.closest('[data-cursor="review"]')) {
            setHoverText('⭐ Customer Review');
          } else if (isProduct) {
            setHoverText('📦 Product Details');
          } else {
            setHoverText('✨ Select Action');
          }
        } else {
          setIsHovered(false);
          setHoverText('');
        }
      }
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    // Animation Loop (Fixed 1:1 mouse position without jumping or scaling)
    const render = () => {
      if (pointerRef.current) {
        pointerRef.current.style.transform = `translate3d(${pos.current.x}px, ${pos.current.y}px, 0)`;
      }
      if (bubbleRef.current) {
        // Position message bubble at TOP-RIGHT of cursor
        bubbleRef.current.style.transform = `translate3d(${pos.current.x + 12}px, ${pos.current.y - 32}px, 0)`;
      }

      animFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isVisible, isAdminPage]);

  // Don't render custom cursor for mobile touch or inside admin portal
  if (isTouchDevice || !isVisible || isAdminPage) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[99999] overflow-hidden">
      
      {/* 1. Brand Golden Arrow Cursor Pointer (Fixed 1:1 position) */}
      <div
        ref={pointerRef}
        className="fixed top-0 left-0"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-md"
        >
          {/* Custom Golden Amber Arrow Pointer */}
          <path
            d="M3 2L19 10L11 12.5L7.5 20.5L3 2Z"
            fill="url(#amberCursorGradient)"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="amberCursorGradient" x1="3" y1="2" x2="19" y2="20.5" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f59e0b" />
              <stop offset="1" stopColor="#b45309" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* 2. White Speech-Bubble Message Tooltip at Top-Right Position */}
      {isHovered && hoverText && (
        <div
          ref={bubbleRef}
          className="fixed top-0 left-0 transition-opacity duration-150 ease-out"
        >
          <div className="relative bg-white text-slate-900 text-[11px] font-extrabold px-3 py-1.5 rounded-xl shadow-xl shadow-slate-900/15 border border-amber-300/80 flex items-center gap-1.5 whitespace-nowrap animate-in fade-in duration-150">
            
            {/* Speech Bubble Tail (White Triangle at bottom-left pointing down to cursor tip) */}
            <div className="absolute -bottom-1.5 left-2.5 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-white" />
            
            <span>{hoverText}</span>
          </div>
        </div>
      )}

    </div>
  );
}
