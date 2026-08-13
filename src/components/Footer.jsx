import React from 'react';
import { Phone, Mail, MapPin, ArrowUp } from 'lucide-react';

const FacebookIcon = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const YoutubeIcon = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
  </svg>
);

const InstagramIcon = (props) => (
  <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

export default function Footer({ onNavigate }) {
  const handleLinkClick = (pageId) => {
    if (onNavigate) {
      onNavigate(pageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-gradient-to-b from-amber-950 via-slate-950 to-black text-amber-100/90 border-t border-amber-900/60 pt-16 pb-8 relative overflow-hidden">

      {/* Decorative top ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-px bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 relative z-10">
        
        {/* Main Footer Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          
          {/* Brand Info & Address (Cols 1-4) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-xl border border-amber-300 shadow-md">
                <img loading="lazy" decoding="async" src="/images/yg_logo.png" alt="Y.G® Logo" className="w-10 h-10 object-contain" />
              </div>
              <div>
                <span className="font-brand text-2xl font-bold tracking-wider text-white">Y.G®</span>
                <p className="text-[10px] font-semibold text-amber-300 uppercase tracking-widest">Mayil Agro Foods</p>
              </div>
            </div>

            <p className="text-xs text-amber-200/80 leading-relaxed max-w-sm">
              Tirunelveli's pioneer manufacturer of pure Asafoetida (Hing), multigrain Health Mix, and aromatic Sambrani resin cups. Trusted since 1932 for 100% vegetarian culinary perfection.
            </p>

            {/* Social Media Links */}
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://facebook.com/mayilindia"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-amber-900/80 hover:bg-amber-700 flex items-center justify-center text-amber-200 hover:text-white transition border border-amber-700"
                title="Facebook"
              >
                <FacebookIcon />
              </a>
              <a
                href="https://instagram.com/yg_hing"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-amber-900/80 hover:bg-amber-700 flex items-center justify-center text-amber-200 hover:text-white transition border border-amber-700"
                title="Instagram"
              >
                <InstagramIcon />
              </a>
              <a
                href="https://youtube.com/@mayilagrofoods"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-amber-900/80 hover:bg-amber-700 flex items-center justify-center text-amber-200 hover:text-white transition border border-amber-700"
                title="YouTube"
              >
                <YoutubeIcon />
              </a>
            </div>
          </div>

          {/* Quick Navigation (Cols 5-7) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider border-b border-amber-800 pb-2">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-amber-200/80">
              <li><button onClick={() => handleLinkClick('home')} className="hover:text-white transition text-left">Home</button></li>
              <li><button onClick={() => handleLinkClick('products')} className="hover:text-white transition text-left">Products & Shop</button></li>
              <li><button onClick={() => handleLinkClick('track-order')} className="text-amber-400 font-extrabold hover:text-white transition text-left flex items-center gap-1">🚚 Track Order Status</button></li>
              <li><button onClick={() => handleLinkClick('blog')} className="hover:text-white transition text-left">Y.G® Blog & Recipes</button></li>
              <li><button onClick={() => handleLinkClick('about')} className="hover:text-white transition text-left">About Y.G®</button></li>
              <li><button onClick={() => handleLinkClick('white-labeling')} className="hover:text-white transition text-left">White Labeling</button></li>
              <li><button onClick={() => handleLinkClick('export')} className="hover:text-white transition text-left">Export</button></li>
              <li><button onClick={() => handleLinkClick('contact')} className="hover:text-white transition text-left">Contact & Inquiry</button></li>
            </ul>
          </div>

          {/* Customer Policies (Cols 8-9) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider border-b border-amber-800 pb-2">
              Customer Care
            </h4>
            <ul className="space-y-2 text-xs text-amber-200/80">
              <li><button onClick={() => handleLinkClick('track-order')} className="hover:text-white transition text-left">Track Order</button></li>
              <li><button onClick={() => handleLinkClick('policy_terms')} className="hover:text-white transition text-left">Terms & Conditions</button></li>
              <li><button onClick={() => handleLinkClick('policy_privacy')} className="hover:text-white transition text-left">Privacy Policy</button></li>
              <li><button onClick={() => handleLinkClick('policy_shipping')} className="hover:text-white transition text-left">Shipping Policy</button></li>
              <li><button onClick={() => handleLinkClick('policy_refund')} className="hover:text-white transition text-left">Return & Refund Policy</button></li>
              <li><button onClick={() => handleLinkClick('white-labeling')} className="hover:text-white transition text-left">Help & B2B Inquiry</button></li>
            </ul>
          </div>

          {/* Contact & Registered Office (Cols 10-12) */}
          <div className="lg:col-span-4 space-y-3" id="contact">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider border-b border-amber-800 pb-2">
              Registered Office & Factory
            </h4>
            <div className="space-y-2.5 text-xs text-amber-200/90">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">MAYIL AGRO FOODS (Y.G® Brand)</strong><br />
                  #1/303, M.K Nagar, Tenkasi Main Road, Abishekapatti, Tirunelveli<br />
                  – 627012, Tamil Nadu, India.
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-0.5">
                <Phone className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>+91 72006 22221 / +91 94431 52269</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>sales@yghing.com / support@ygspices.com</span>
              </div>

              <div className="pt-1 text-[11px] text-amber-300/80 border-t border-amber-900/50">
                <span>🛡 FSSAI Lic No: <strong>12423026000934</strong> | Established 1932</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Back to Top */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-amber-300/70 pt-8 border-t border-amber-900/60">
          <p>© 2026 MAYIL AGRO FOODS. All Rights Reserved. Y.G® is a registered trademark.</p>

          <button
            onClick={scrollToTop}
            className="flex items-center gap-1.5 bg-amber-900/60 hover:bg-amber-800 text-amber-200 hover:text-white px-4 py-2 rounded-full border border-amber-700 transition cursor-pointer"
          >
            <span>Back to Top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </footer>
  );
}
