import React, { useState } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import TrustStrip from './components/TrustStrip';
import HotSellingProducts from './components/HotSellingProducts';
import ProductsPage from './components/ProductsPage';
import AboutPage from './components/AboutPage';
import WhiteLabelingPage from './components/WhiteLabelingPage';
import ContactPage from './components/ContactPage';
import TestimonialsAndSocial from './components/TestimonialsAndSocial';
import Newsletter from './components/Newsletter';
import ProductModal from './components/ProductModal';
import AuthModal from './components/AuthModal';
import WishlistModal from './components/WishlistModal';
import Footer from './components/Footer';
import Chatbot from './components/Chatbot';
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';
import SEOHead from './components/SEOHead';
import BlogPage, { DEFAULT_BLOGS } from './components/BlogPage';
import PoliciesPage from './components/PoliciesPage';
import CheckoutPage from './components/CheckoutPage';
import TrackOrderPage from './components/TrackOrderPage';
import CustomCursor from './components/CustomCursor';
import { PRODUCTS_DATA } from './data/productsData';
import { apiService } from './services/api';
import { getPathForState, getStateForPath } from './utils/routing';

export default function App() {
  const initialRoute = (() => {
    try {
      const hash = window.location.hash.toLowerCase();
      const search = window.location.search.toLowerCase();
      if (hash.includes('#admin') || search.includes('admin=true')) {
        const savedSession = localStorage.getItem('yg_admin_session');
        return { activePage: savedSession ? 'admin-dashboard' : 'admin-login' };
      }
      return getStateForPath(window.location.pathname);
    } catch (e) {
      return { activePage: 'home' };
    }
  })();

  const [activePage, setActivePage] = useState(() => {
    // Admin dashboard still requires an active session even if the URL
    // claims it directly (e.g. a stale bookmark).
    if (initialRoute.activePage === 'admin-dashboard') {
      try {
        return localStorage.getItem('yg_admin_session') ? 'admin-dashboard' : 'admin-login';
      } catch (e) {
        return 'admin-login';
      }
    }
    return initialRoute.activePage;
  });
  // A product/blog slug found in the initial URL that we can't resolve to
  // a real object until the catalog/blog list has loaded.
  const [pendingProductId, setPendingProductId] = useState(initialRoute.productId || null);
  const [pendingBlogSlug, setPendingBlogSlug] = useState(initialRoute.blogSlug || null);
  const [allProducts, setAllProducts] = useState(PRODUCTS_DATA);
  const [isBackendOffline, setIsBackendOffline] = useState(false);

  // Clear legacy localStorage product caches so image flickers don't occur on refresh
  React.useEffect(() => {
    try {
      localStorage.removeItem('yg_admin_products');
      localStorage.removeItem('yg_catalog_version');
    } catch (e) {}
  }, []);

  // Keep allProducts synced across components and database fetches
  React.useEffect(() => {
    async function loadDbData() {
      const connected = await apiService.isBackendConnected();
      setIsBackendOffline(!connected);
      if (!connected) return;

      try {
        const dbProducts = await apiService.fetchProducts();
        if (dbProducts && Array.isArray(dbProducts) && dbProducts.length > 0) {
          setAllProducts(dbProducts);
        }
        // Note: inquiries and newsletter subscribers are admin-only data and are
        // NOT fetched here — a public visitor has no admin session to fetch them
        // with. AdminDashboard fetches both itself once actually logged in.
        const dbBlogs = await apiService.fetchBlogs();
        if (dbBlogs && Array.isArray(dbBlogs) && dbBlogs.length > 0) {
          setAllBlogs(dbBlogs);
        }
        const dbReviews = await apiService.fetchProductReviews();
        if (dbReviews && Array.isArray(dbReviews) && dbReviews.length > 0) {
          setAllReviews(dbReviews);
        }
      } catch (e) {}
    }

    loadDbData();

    const syncProducts = () => {
      loadDbData();
    };
    window.addEventListener('yg_data_updated', syncProducts);

    // If the backend was unreachable, keep retrying in the background so the
    // storefront recovers automatically once it comes back — instead of
    // being stuck showing the static bundled catalog until a full page reload.
    const retryTimer = setInterval(() => {
      if (isBackendOffline) loadDbData();
    }, 15000);

    return () => {
      window.removeEventListener('yg_data_updated', syncProducts);
      clearInterval(retryTimer);
    };
  }, [isBackendOffline]);

  // Database is the source of truth for all four of these — AdminDashboard
  // independently fetches its own real copies on mount (loadAdminData /
  // refreshLiveData) and syncs changes back up via onSyncX below purely to
  // keep this in-memory copy fresh for other components; nothing here is
  // read from or written to localStorage. These starting values are only
  // ever visible for the instant before that first fetch resolves.
  const [allSubscribers, setAllSubscribers] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [allReviews, setAllReviews] = useState([]);
  const [allInquiries, setAllInquiries] = useState([]);
  const [allBlogs, setAllBlogs] = useState(DEFAULT_BLOGS);

  const [trackOrderQuery, setTrackOrderQuery] = useState('');

  // Listen for custom navigation events across components
  React.useEffect(() => {
    const handleNav = (e) => {
      if (e.detail) {
        if (typeof e.detail === 'object') {
          setActivePage(e.detail.page || 'home');
          if (e.detail.query) setTrackOrderQuery(e.detail.query);
        } else {
          setActivePage(e.detail);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('yg_navigate_page', handleNav);
    return () => window.removeEventListener('yg_navigate_page', handleNav);
  }, []);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_customer_cart');
      return saved ? JSON.parse(saved) : [
        {
          id: 'yg-hm-500',
          name: 'Buy Y.G 500g Health Mix (+ Free 50g Premium Hing Powder)',
          price: 335,
          quantity: 1,
          image: '/images/health_mix.webp'
        }
      ];
    } catch (e) {
      return [];
    }
  });

  // Keep cart item prices in sync with the live catalog. Cart items snapshot
  // their price at add-to-cart time, so a price correction made in admin
  // (e.g. fixing a bad negative entry) would otherwise never reach a cart
  // that already held that item — clamping the total alone only hides the
  // bad value, it doesn't fix it.
  React.useEffect(() => {
    if (!allProducts || allProducts.length === 0) return;
    setCart(prev => {
      let changed = false;
      const updated = prev.map(item => {
        const match = allProducts.find(p => String(p.id) === String(item.id));
        if (!match) return item;
        const livePrice = Number(match.price ?? match.sale_price ?? item.price);
        if (livePrice > 0 && livePrice !== item.price) {
          changed = true;
          return { ...item, price: livePrice, name: match.name || item.name, image: match.image || item.image };
        }
        return item;
      });
      if (!changed) return prev;
      localStorage.setItem('yg_customer_cart', JSON.stringify(updated));
      return updated;
    });
  }, [allProducts]);

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_customer_wishlist');
      return saved ? JSON.parse(saved) : ['yg-ac-100'];
    } catch (e) {
      return ['yg-ac-100'];
    }
  });
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [readingBlogSlug, setReadingBlogSlug] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  // Once a blog post is actively open, drop the "pending" marker so a later
  // remount of BlogPage doesn't keep forcing that same initial post back open.
  React.useEffect(() => {
    if (readingBlogSlug) setPendingBlogSlug(null);
  }, [readingBlogSlug]);

  // Resolve a product referenced by the initial URL (e.g. /products/9)
  // once the real catalog has loaded — the static placeholder catalog
  // rarely has a matching id, so this keeps retrying as allProducts updates.
  React.useEffect(() => {
    if (!pendingProductId || !allProducts || allProducts.length === 0) return;
    const match = allProducts.find(p => String(p.id) === String(pendingProductId));
    if (match) {
      setSelectedProduct(match);
      setPendingProductId(null);
    }
  }, [pendingProductId, allProducts]);

  // Keep the browser URL in sync with what's actually showing, so every
  // page/product is a real, bookmarkable, crawlable URL instead of the
  // whole site living behind a single "/". Skipped on first render since
  // the initial URL is what produced this state in the first place.
  const isFirstRouteRender = React.useRef(true);
  React.useEffect(() => {
    if (isFirstRouteRender.current) {
      isFirstRouteRender.current = false;
      return;
    }
    const path = getPathForState({ activePage, selectedProduct, readingBlogSlug });
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
  }, [activePage, selectedProduct, readingBlogSlug]);

  // Handle browser Back/Forward buttons by re-deriving state from the URL.
  React.useEffect(() => {
    const handlePopState = () => {
      const route = getStateForPath(window.location.pathname);
      setActivePage(route.activePage);
      setSelectedProduct(null);
      setPendingProductId(route.productId || null);
      setReadingBlogSlug(route.blogSlug || null);
      setPendingBlogSlug(route.blogSlug || null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Authentication State (Customer vs Guest) with localStorage session persistence
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_customer_session');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState('login');
  const [authPromptReason, setAuthPromptReason] = useState('');

  // Admin Portal State with localStorage session persistence on refresh
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = localStorage.getItem('yg_admin_session');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [productsInitialCategory, setProductsInitialCategory] = useState('All');

  // Handlers for Global Data Persistence across Public Store & Admin Portal
  const handleSubscribeEmail = (email) => {
    const newSub = { id: Date.now(), email, created_at: new Date().toISOString().replace('T', ' ').slice(0, 19) };
    setAllSubscribers(prev => [newSub, ...prev.filter(s => s.email !== email)]);
    window.dispatchEvent(new Event('yg_data_updated'));
  };

  const handleAddCustomer = (customerObj) => {
    const newCust = {
      id: customerObj.id || Date.now(),
      name: customerObj.name || 'Valued Customer',
      phone: customerObj.mobile || customerObj.phone || '',
      email: customerObj.email || '',
      address: customerObj.address || 'Address provided at checkout',
      role: 'customer',
      total_orders: 1,
      total_spent: 335,
      status: 'active',
      created_at: new Date().toISOString().split('T')[0]
    };

    setAllCustomers(prev => [newCust, ...prev.filter(c => c.phone !== newCust.phone)]);
  };

  const handleAddReview = (reviewObj) => {
    setAllReviews(prev => [reviewObj, ...prev]);
    window.dispatchEvent(new Event('yg_data_updated'));
    if (reviewObj.is_approved === 0) {
      showToast('⚠️ Review submitted with flagged terms — Sent for Admin Moderation.');
    } else {
      showToast('✨ Thank you! Your review has been published.');
    }
  };

  const handleSyncCustomers = (updated) => setAllCustomers(updated);
  const handleSyncSubscribers = (updated) => setAllSubscribers(updated);
  const handleSyncReviews = (updated) => setAllReviews(updated);
  const handleSyncInquiries = (updated) => setAllInquiries(updated);

  const handleUpdateProductsCatalog = (productObj, isEdit = false, isDelete = false) => {
    // Database is the source of truth (apiService.saveAdminProduct/
    // deleteAdminProduct already ran before this is called) — this just
    // keeps the in-memory storefront catalog in sync. No localStorage write:
    // that used to throw an uncaught QuotaExceededError on products with
    // large images, and the key it wrote to gets deleted on every app load
    // anyway (see the cleanup effect above).
    setAllProducts(prev => {
      if (isDelete) {
        return prev.filter(p => String(p.id) !== String(productObj.id));
      } else if (isEdit) {
        return prev.map(p => String(p.id) === String(productObj.id) ? productObj : p);
      }
      return [productObj, ...prev];
    });
    window.dispatchEvent(new Event('yg_data_updated'));
    showToast(isDelete ? '🗑️ Product removed from catalog.' : `Catalog updated: ${productObj.name ? productObj.name.slice(0, 25) : 'Product'}...`);
  };

  // URL listener for dedicated separate Admin route (/admin or #admin)
  React.useEffect(() => {
    const handleUrlCheck = () => {
      const path = window.location.pathname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      const search = window.location.search.toLowerCase();
      if (path.includes('/admin') || hash.includes('#admin') || search.includes('admin=true')) {
        const savedSession = localStorage.getItem('yg_admin_session');
        const activeAdmin = adminUser || (savedSession ? JSON.parse(savedSession) : null);
        setActivePage(activeAdmin ? 'admin-dashboard' : 'admin-login');
      }
    };
    handleUrlCheck();
    window.addEventListener('hashchange', handleUrlCheck);
    window.addEventListener('popstate', handleUrlCheck);
    return () => {
      window.removeEventListener('hashchange', handleUrlCheck);
      window.removeEventListener('popstate', handleUrlCheck);
    };
  }, [adminUser]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleOpenAuth = (tab = 'login', reason = '') => {
    setAuthInitialTab(tab);
    setAuthPromptReason(reason);
    setIsAuthModalOpen(true);
  };

  const handleUserLogin = (userObj) => {
    setCurrentUser(userObj);
    localStorage.setItem('yg_customer_session', JSON.stringify(userObj));
    handleAddCustomer(userObj);
    showToast(`Welcome ${userObj.name}! Logged in successfully.`);
  };

  const handleUserLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('yg_customer_session');
    showToast('Logged out of account.');
  };

  const handleAdminLoginSuccess = (adminObj) => {
    setAdminUser(adminObj);
    localStorage.setItem('yg_admin_session', JSON.stringify(adminObj));
    setActivePage('admin-dashboard');
    showToast(`Welcome Admin ${adminObj.name}! Logged into WAMP Control Panel.`);
  };

  const handleAdminLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('yg_admin_session');
    setActivePage('home');
    window.location.hash = '';
    showToast('Logged out of Admin Control Panel.');
  };

  // Two different variants of the same product (e.g. a 200g pack vs a 1kg
  // pack) must land in separate cart lines with their own price — keying
  // purely by product id would otherwise merge them into one line and
  // silently keep whichever price was added first.
  const cartLineKey = (item) => `${item.id}::${item.selectedVariant?.id || 'std'}`;

  const handleAddToCart = (product, quantity = 1) => {
    // Every add-to-cart path (product cards, quick-add, the modal's variant
    // picker, Buy Now) funnels through here, so this is the one place stock
    // actually gets enforced instead of letting a customer order more units
    // than exist. A product/variant with no known stock figure (undefined)
    // is treated as unlimited rather than blocked.
    const maxStock = (product.available === undefined || product.available === null)
      ? Infinity
      : Number(product.available);

    const key = cartLineKey(product);
    const existing = cart.find(item => cartLineKey(item) === key);
    const currentQty = existing ? existing.quantity : 0;
    const desiredQty = currentQty + quantity;
    const finalQty = Math.min(desiredQty, maxStock);
    const clamped = finalQty < desiredQty;

    if (finalQty <= currentQty) {
      showToast(`"${product.name.slice(0, 25)}..." is out of stock.`);
      return;
    }

    const updated = existing
      ? cart.map(item => cartLineKey(item) === key ? { ...item, quantity: finalQty } : item)
      : [...cart, {
          id: product.id,
          name: product.name,
          price: product.price || product.sale_price,
          mrp: product.mrp,
          discount: product.discount || product.discount_percent || 0,
          category: product.category,
          sku: product.sku,
          selectedVariant: product.selectedVariant || null,
          quantity: finalQty,
          image: product.image,
          available: Number.isFinite(maxStock) ? maxStock : undefined
        }];

    setCart(updated);
    localStorage.setItem('yg_customer_cart', JSON.stringify(updated));

    if (clamped) {
      showToast(`Only ${maxStock} of "${product.name.slice(0, 25)}..." available — added the max to your cart.`);
    } else {
      showToast(`Added "${product.name.slice(0, 25)}..." to cart!`);
    }
  };

  const handleBuyNow = (product, quantity = 1) => {
    handleAddToCart(product, quantity);
    setActivePage('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateQuantity = (id, newQty, variantId) => {
    if (newQty <= 0) {
      removeFromCart(id, variantId);
      return;
    }
    setCart(prev => {
      const updated = prev.map(item => {
        if (item.id !== id || (item.selectedVariant?.id || null) !== (variantId || null)) return item;
        const cappedQty = item.available === undefined ? newQty : Math.min(newQty, item.available);
        return { ...item, quantity: cappedQty };
      });
      localStorage.setItem('yg_customer_cart', JSON.stringify(updated));
      return updated;
    });
  };

  const removeFromCart = (id, variantId) => {
    setCart(prev => {
      const updated = prev.filter(item =>
        !(item.id === id && (item.selectedVariant?.id || null) === (variantId || null))
      );
      localStorage.setItem('yg_customer_cart', JSON.stringify(updated));
      return updated;
    });
  };

  const toggleWishlist = (productId) => {
    setWishlist(prev => {
      let updated;
      if (prev.includes(productId)) {
        showToast('Removed item from Wishlist');
        updated = prev.filter(id => id !== productId);
      } else {
        showToast('Added item to Wishlist!');
        updated = [...prev, productId];
      }
      localStorage.setItem('yg_customer_wishlist', JSON.stringify(updated));
      return updated;
    });
  };

  // Manage Admin Portal class on body for standard browser cursor in admin portal
  React.useEffect(() => {
    const isAdmin = activePage === 'admin-login' || activePage === 'admin-dashboard';
    if (isAdmin) {
      document.body.classList.add('admin-portal-mode');
    } else {
      document.body.classList.remove('admin-portal-mode');
    }
  }, [activePage]);

  // Dedicated Admin Portal View (Isolated from public website with normal cursor)
  if (activePage === 'admin-login') {
    return (
      <div data-admin-portal="true" className="admin-portal-mode min-h-screen">
        <AdminLogin
          onAdminLoginSuccess={handleAdminLoginSuccess}
          onBackToStore={() => {
            setActivePage('home');
            window.location.hash = '';
          }}
        />
      </div>
    );
  }

  if (activePage === 'admin-dashboard') {
    return (
      <div data-admin-portal="true" className="admin-portal-mode min-h-screen">
        <AdminDashboard
          adminUser={adminUser}
          onAdminLogout={handleAdminLogout}
          onReturnToStore={() => {
            setActivePage('home');
            window.location.hash = '';
          }}
          onUpdateProductsCatalog={handleUpdateProductsCatalog}
          initialCustomers={allCustomers}
          initialSubscribers={allSubscribers}
          initialReviews={allReviews}
          initialInquiries={allInquiries}
          onSyncCustomers={handleSyncCustomers}
          onSyncSubscribers={handleSyncSubscribers}
          onSyncReviews={handleSyncReviews}
          onSyncInquiries={handleSyncInquiries}
        />
      </div>
    );
  }

  // Dynamic Page & Product SEO Meta Data Configuration
  let seoTitle = 'Y.G® | Best Asafoetida (Hing) & Health Mix Manufacturer Since 1932';
  let seoDesc = 'Buy 100% pure Asafoetida (Hing Powder & Solid Cake) and Sprouted Multigrain Health Mix from Y.G® (Mayil Agro Foods). Heritage manufacturer in Tirunelveli since 1932. Free shipping across India!';
  let seoCanonical = 'https://yghing.com/';
  let seoOgImage = 'https://yghing.com/images/asafoetida_cake.webp';
  let breadcrumbs = null;

  if (selectedProduct) {
    seoTitle = `${selectedProduct.name} | Y.G® Pure Hing & Spices Since 1932`;
    seoDesc = selectedProduct.description || `Buy ${selectedProduct.name} crafted by Y.G Brand in Tirunelveli. 100% natural, FSSAI certified, free shipping across India.`;
    seoCanonical = `https://yghing.com/products/${selectedProduct.id}`;
    if (selectedProduct.image) seoOgImage = selectedProduct.image;
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'Products', url: 'https://yghing.com/products' },
      { name: selectedProduct.name, url: seoCanonical }
    ];
  } else if (activePage === 'products') {
    seoTitle = 'Shop Pure Asafoetida (Hing), Cakes & Health Mix | Y.G® Store';
    seoDesc = 'Explore Y.G® collection of Compounded Asafoetida Powder, Pure Hing Blocks, Gluten Free Hing, and 27-Ingredient Multigrain Health Mix. Tirunelveli heritage since 1932.';
    seoCanonical = 'https://yghing.com/products';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'Products Catalog', url: 'https://yghing.com/products' }
    ];
  } else if (activePage === 'about') {
    seoTitle = 'About Y.G® Brand | 90+ Years Heritage Spice Manufacturer Since 1932';
    seoDesc = 'Learn about Y.G Brand (Mayil Agro Foods) founded in 1932 by Shri P. Subramanian in Tirunelveli. Over 90+ years of traditional spice crafting, FSSAI certified excellence.';
    seoCanonical = 'https://yghing.com/about';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'About Y.G Brand', url: 'https://yghing.com/about' }
    ];
  } else if (activePage === 'white-labeling') {
    seoTitle = 'B2B Asafoetida Wholesale & White Label Private Labeling | Y.G®';
    seoDesc = 'Partner with Y.G® Mayil Agro Foods for bulk Asafoetida (Hing) supply, private label packaging, and international export contracts. FSSAI & MSME certified factory.';
    seoCanonical = 'https://yghing.com/white-labeling';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'White Labeling & Exports', url: 'https://yghing.com/white-labeling' }
    ];
  } else if (activePage === 'contact') {
    seoTitle = 'Contact Y.G® Brand | Factory & Registered Office Tirunelveli';
    seoDesc = 'Contact Y.G® Mayil Agro Foods headquarters in Tirunelveli, Tamil Nadu. Helpline: +91 72006 22221. Email: sales@yghing.com. Visit our factory plant!';
    seoCanonical = 'https://yghing.com/contact';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'Contact Us', url: 'https://yghing.com/contact' }
    ];
  } else if (activePage === 'blog' && readingBlogSlug) {
    const openBlogPost = (allBlogs || []).find(b => b.slug === readingBlogSlug);
    seoCanonical = `https://yghing.com/blog/${readingBlogSlug}`;
    if (openBlogPost) {
      seoTitle = `${openBlogPost.title} | Y.G® Blog`;
      seoDesc = openBlogPost.excerpt || seoDesc;
      if (openBlogPost.image) seoOgImage = openBlogPost.image.startsWith('http') ? openBlogPost.image : `https://yghing.com${openBlogPost.image}`;
    }
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'Blog', url: 'https://yghing.com/blog' },
      { name: openBlogPost?.title || 'Article', url: seoCanonical }
    ];
  } else if (activePage === 'blog') {
    seoTitle = 'Heritage Spice Recipes & Wellness Blog | Y.G® Mayil Agro Foods';
    seoDesc = 'Traditional Tirunelveli cooking secrets, Asafoetida health benefits, and family nutrition guides from the Y.G® culinary team since 1932.';
    seoCanonical = 'https://yghing.com/blog';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'Blog', url: 'https://yghing.com/blog' }
    ];
  }

  const faqList = [
    { q: 'What makes Y.G Asafoetida (Hing) unique?', a: 'Y.G Asafoetida has been handcrafted in Tirunelveli since 1932 using aged natural gum resin formulated for rich aroma and smooth digestion.' },
    { q: 'Is Y.G Health Mix suitable for all age groups?', a: 'Yes! Y.G Sprouted Multigrain Health Mix contains 27 natural grains, nuts, and pulses with 0 added sugar or artificial preservatives, ideal for toddlers, adults, and seniors.' },
    { q: 'Does Y.G offer Cash on Delivery across India?', a: 'No, Cash on Delivery (COD) is not offered. We accept 100% Secure Online Prepaid Payments via PhonePe Gateway (UPI, Cards, NetBanking), with free shipping nationwide for orders above ₹499.' }
  ];

  return (
    <div className="min-h-screen bg-[#FFFDF7] font-sans antialiased text-slate-800 flex flex-col">
      <CustomCursor isAdminPage={activePage === 'admin-login' || activePage === 'admin-dashboard'} />
      {/* Dynamic Technical SEO & Schema.org JSON-LD Injector */}
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonicalUrl={seoCanonical}
        ogImage={seoOgImage}
        product={selectedProduct}
        breadcrumbs={breadcrumbs}
        faqItems={faqList}
      />

      {/* Offline/stale-data indicator — the storefront had no visibility into
          this before; it would silently show the bundled static catalog
          with zero indication anything was wrong. */}
      {isBackendOffline && (
        <div className="fixed top-0 inset-x-0 z-50 bg-red-700 text-white text-center text-xs font-semibold py-1.5 px-4">
          ⚠️ Can't reach the store server right now — showing demo/offline data, not live products or prices.
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-amber-950 text-white px-5 py-3 rounded-2xl shadow-2xl border border-amber-500/50 flex items-center gap-2 text-xs font-bold animate-bounce">
          <span>✨ {toastMessage}</span>
        </div>
      )}

      {/* Main Header & Floating Navbar */}
      <Navbar
        cartCount={cart.reduce((a, b) => a + b.quantity, 0)}
        wishlistCount={wishlist.length}
        onOpenCart={() => {
          setActivePage('checkout');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        activePage={activePage}
        setActivePage={setActivePage}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onLogout={handleUserLogout}
        productsList={allProducts}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activePage === 'home' && (
          <>
            {/* Hero Section */}
            <HeroBanner
              onExploreProducts={() => {
                setProductsInitialCategory('All');
                setActivePage('products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Trust & USP Strip */}
            <TrustStrip />

            {/* Hot Selling Products Only */}
            <HotSellingProducts
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onQuickView={(p) => setSelectedProduct(p)}
              toggleWishlist={toggleWishlist}
              wishlist={wishlist}
              productsList={allProducts}
              onViewAllProducts={() => {
                setProductsInitialCategory('All');
                setActivePage('products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Reviews & Social Proof */}
            <TestimonialsAndSocial />

            {/* Newsletter Signup */}
            <Newsletter onSubscribeEmail={handleSubscribeEmail} />
          </>
        )}

        {activePage === 'products' && (
          <ProductsPage
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onQuickView={(p) => setSelectedProduct(p)}
            toggleWishlist={toggleWishlist}
            wishlist={wishlist}
            productsList={allProducts}
            initialCategory={productsInitialCategory}
          />
        )}

        {activePage === 'about' && (
          <AboutPage />
        )}

        {activePage === 'blog' && (
          <BlogPage
            initialBlogs={allBlogs}
            initialSlug={pendingBlogSlug}
            onSelectBlog={(blog) => setReadingBlogSlug(blog ? blog.slug : null)}
          />
        )}

        {activePage.startsWith('policy_') && (
          <PoliciesPage activePolicyKey={activePage.replace('policy_', '')} />
        )}

        {activePage === 'white-labeling' && (
          <WhiteLabelingPage />
        )}

        {activePage === 'contact' && (
          <ContactPage />
        )}

        {activePage === 'checkout' && (
          <CheckoutPage
            cartItems={cart}
            onUpdateQuantity={updateQuantity}
            onRemoveItem={removeFromCart}
            onClearCart={() => {
              setCart([]);
              localStorage.removeItem('yg_customer_cart');
            }}
            onNavigateHome={() => {
              setActivePage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateProducts={() => {
              setProductsInitialCategory('All');
              setActivePage('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            currentUser={currentUser}
          />
        )}

        {activePage === 'track-order' && (
          <TrackOrderPage
            initialSearchQuery={trackOrderQuery}
            onNavigateToStore={() => {
              setActivePage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {/* Footer */}
      <Footer onNavigate={(pageId) => setActivePage(pageId)} />

      {/* Wishlist Modal */}
      <WishlistModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlist={wishlist}
        toggleWishlist={toggleWishlist}
        onAddToCart={handleAddToCart}
        onQuickView={(p) => setSelectedProduct(p)}
        productsList={allProducts}
      />

      {/* Quick View Product Modal */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          toggleWishlist={toggleWishlist}
          wishlist={wishlist}
          onSelectProduct={(p) => setSelectedProduct(p)}
          onAddReview={handleAddReview}
          allReviews={allReviews}
          globalReviews={allReviews}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          allProductsList={allProducts}
        />
      )}

      {/* Customer Login / Sign Up / Guest Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLogin={handleUserLogin}
        onGuestLogin={handleUserLogin}
        initialTab={authInitialTab}
        promptReason={authPromptReason}
      />

      {/* Floating E-Commerce Chatbot */}
      <Chatbot
        onNavigateProducts={(targetCategory) => {
          setProductsInitialCategory(targetCategory || 'All');
          setActivePage('products');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        productsList={allProducts}
      />
    </div>
  );
}
