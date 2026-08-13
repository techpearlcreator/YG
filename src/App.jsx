import React, { useState } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import TrustStrip from './components/TrustStrip';
import HotSellingProducts from './components/HotSellingProducts';
import ProductsPage from './components/ProductsPage';
import AboutPage from './components/AboutPage';
import WhiteLabelingPage from './components/WhiteLabelingPage';
import ExportPage from './components/ExportPage';
import ContactPage from './components/ContactPage';
import TestimonialsAndSocial from './components/TestimonialsAndSocial';
import CertificationsAndMarkets from './components/CertificationsAndMarkets';
import Newsletter from './components/Newsletter';
import ProductModal from './components/ProductModal';
import AuthModal from './components/AuthModal';
import RewardsPanel from './components/RewardsPanel';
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
  // Starts empty (not the bundled demo catalog) so a fast, healthy backend
  // never causes a visible "flash" of the wrong products/images on refresh —
  // several child components fall back to the bundled PRODUCTS_DATA
  // whenever they're handed an empty list, so seeding this with that same
  // bundled data up front just relocates the flash rather than fixing it.
  // `catalogLoading` tells those children "we haven't checked yet" so they
  // can show nothing/a skeleton instead, and only reach for the bundled
  // fallback once the backend is genuinely confirmed unreachable below.
  const [allProducts, setAllProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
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
      if (!connected) {
        // Genuinely unreachable — this is the one case the bundled demo
        // catalog/blogs are meant for, so fall back to them explicitly
        // instead of leaving the page empty.
        setAllProducts(prev => (prev.length > 0 ? prev : PRODUCTS_DATA));
        setAllBlogs(prev => (prev.length > 0 ? prev : DEFAULT_BLOGS));
        setCatalogLoading(false);
        return;
      }

      try {
        // A successful fetch that legitimately returns zero rows (every
        // product deactivated, every blog post deleted, no reviews yet) is
        // real data, not a failed fetch — apiService.fetchX already returns
        // null (not []) when the fetch itself fails, so Array.isArray is
        // the correct check here. Requiring .length > 0 as well meant a
        // genuinely empty table could never override the bundled demo
        // content (PRODUCTS_DATA / DEFAULT_BLOGS / demo reviews), which is
        // exactly what happened with blogs: the database has 0 real posts,
        // so the public site kept showing the 3 fake ones forever, while
        // the admin panel (already fixed) correctly showed empty.
        const dbProducts = await apiService.fetchProducts();
        if (Array.isArray(dbProducts)) {
          setAllProducts(dbProducts);
        } else {
          // Backend reported "connected" but this particular fetch still
          // failed (a transient error, not a genuine outage) — fall back to
          // the bundled catalog rather than leaving the page with nothing,
          // but only if nothing real is already showing.
          setAllProducts(prev => (prev.length > 0 ? prev : PRODUCTS_DATA));
        }
        // Note: inquiries and newsletter subscribers are admin-only data and are
        // NOT fetched here — a public visitor has no admin session to fetch them
        // with. AdminDashboard fetches both itself once actually logged in.
        const dbBlogs = await apiService.fetchBlogs(currentUser?.token);
        if (Array.isArray(dbBlogs)) {
          setAllBlogs(dbBlogs);
        } else {
          setAllBlogs(prev => (prev.length > 0 ? prev : DEFAULT_BLOGS));
        }
        const dbReviews = await apiService.fetchProductReviews();
        if (Array.isArray(dbReviews)) {
          setAllReviews(dbReviews);
        }
      } catch (e) {
        setAllProducts(prev => (prev.length > 0 ? prev : PRODUCTS_DATA));
      } finally {
        setCatalogLoading(false);
      }
    }

    loadDbData();

    const syncProducts = () => {
      loadDbData();
    };
    window.addEventListener('yg_data_updated', syncProducts);

    // 'yg_data_updated' is a same-window CustomEvent, so it only reaches the
    // tab that made the admin change. The native 'storage' event fires in
    // every OTHER tab/window sharing this origin whenever localStorage
    // changes (never in the tab that set it), so pairing the two covers both
    // cases: same-tab admin edits AND admin open in a separate tab from the
    // public storefront, which would otherwise keep showing stale data
    // until a manual reload.
    const syncAcrossTabs = (e) => {
      if (e.key === 'yg_data_sync_tick') loadDbData();
    };
    window.addEventListener('storage', syncAcrossTabs);

    // If the backend was unreachable, keep retrying in the background so the
    // storefront recovers automatically once it comes back — instead of
    // being stuck showing the static bundled catalog until a full page reload.
    const retryTimer = setInterval(() => {
      if (isBackendOffline) loadDbData();
    }, 15000);

    return () => {
      window.removeEventListener('yg_data_updated', syncProducts);
      window.removeEventListener('storage', syncAcrossTabs);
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
      return saved ? JSON.parse(saved) : [];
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
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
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
  const [isRewardsPanelOpen, setIsRewardsPanelOpen] = useState(false);
  // Captured once on load so a shared referral link (?ref=CODE) survives
  // through to whenever the visitor actually signs up, not just if they
  // happen to sign up on this exact page load.
  const [pendingReferralCode] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('ref') || '';
    } catch (e) {
      return '';
    }
  });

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

  // Adds a single resolved line (a real product, never the combo container
  // itself) into a working cart array, clamped to real stock. Shared by the
  // normal single-product path and the combo-unpacking path below so both
  // get identical stock enforcement and merge-with-existing-line behavior.
  const addSingleLineToCart = (workingCart, product, quantity, idOverride) => {
    const maxStock = (product.available === undefined || product.available === null)
      ? Infinity
      : Number(product.available);

    const lineItem = idOverride ? { ...product, id: idOverride } : product;
    const key = cartLineKey(lineItem);
    const existing = workingCart.find(item => cartLineKey(item) === key);
    const currentQty = existing ? existing.quantity : 0;
    const desiredQty = currentQty + quantity;
    const finalQty = Math.min(desiredQty, maxStock);
    const clamped = finalQty < desiredQty;

    if (finalQty <= currentQty) {
      return { cart: workingCart, added: false, clamped: false, outOfStock: true, name: product.name, finalQty, maxStock };
    }

    const nextCart = existing
      ? workingCart.map(item => cartLineKey(item) === key ? { ...item, quantity: finalQty } : item)
      : [...workingCart, {
          id: lineItem.id,
          name: product.name,
          price: product.price || product.sale_price,
          mrp: product.mrp,
          discount: product.discount || product.discount_percent || 0,
          category: product.category,
          sku: product.sku,
          selectedVariant: product.selectedVariant || null,
          quantity: finalQty,
          image: product.image,
          comboSource: product.comboSource || null,
          available: Number.isFinite(maxStock) ? maxStock : undefined
        }];

    return { cart: nextCart, added: true, clamped, outOfStock: false, name: product.name, finalQty, maxStock };
  };

  const handleAddToCart = (product, quantity = 1) => {
    // Every add-to-cart path (product cards, quick-add, the modal's variant
    // picker, Buy Now) funnels through here, so this is the one place stock
    // actually gets enforced instead of letting a customer order more units
    // than exist. A product/variant with no known stock figure (undefined)
    // is treated as unlimited rather than blocked.

    // A combo is never added as one opaque cart line — it's unpacked into
    // its real constituent products so the customer can see exactly what
    // they're buying and manage each item's quantity individually. The
    // combo's own bundle price is preserved by prorating it across the
    // resolved items in proportion to their normal retail prices, rather
    // than charging each at full price (which would silently erase the
    // combo discount the customer was actually buying).
    if (product.isCombo && Array.isArray(product.comboItems) && product.comboItems.length > 0) {
      const resolved = product.comboItems.map(ci => {
        const catalogMatch = allProducts.find(p => String(p.id) === String(ci.product_id));
        if (!catalogMatch) return null;
        let unitPrice = Number(catalogMatch.price ?? catalogMatch.sale_price ?? 0);
        let variantStock = catalogMatch.available;
        let variantName = null;
        if (ci.variant_name && Array.isArray(catalogMatch.variants)) {
          const v = catalogMatch.variants.find(v => v.name === ci.variant_name);
          if (v) {
            unitPrice = Number(v.price ?? v.sale_price ?? unitPrice);
            variantStock = v.stock ?? variantStock;
            variantName = v.name;
          }
        }
        return {
          catalogMatch, unitPrice, variantStock, variantName,
          comboQty: Math.max(1, Number(ci.quantity) || 1)
        };
      }).filter(Boolean);

      if (resolved.length === 0) {
        showToast(`Could not add "${product.name.slice(0, 25)}..." — its combo items are no longer available.`);
        return;
      }

      const naturalTotal = resolved.reduce((sum, r) => sum + r.unitPrice * r.comboQty, 0);
      const bundleTotal = Number(product.price || product.sale_price || naturalTotal);
      const prorationRatio = naturalTotal > 0 ? bundleTotal / naturalTotal : 1;

      let workingCart = cart;
      let anyAdded = false;
      let anyClamped = false;
      const outOfStockNames = [];

      for (const r of resolved) {
        const proratedUnitPrice = Math.round(r.unitPrice * prorationRatio * 100) / 100;
        const lineProduct = {
          ...r.catalogMatch,
          price: proratedUnitPrice,
          sale_price: proratedUnitPrice,
          mrp: r.catalogMatch.mrp,
          discount: 0,
          available: r.variantStock,
          selectedVariant: r.variantName ? { id: r.variantName, name: r.variantName } : null,
          comboSource: product.name
        };
        // Distinct cart line id so this combo-derived line never merges
        // with (and silently reprices) a standalone purchase of the same
        // product the customer bought separately at full price.
        const idOverride = `${r.catalogMatch.id}-combo-${product.id}${r.variantName ? '-' + r.variantName : ''}`;
        const result = addSingleLineToCart(workingCart, lineProduct, r.comboQty * quantity, idOverride);
        workingCart = result.cart;
        if (result.added) anyAdded = true;
        if (result.clamped) anyClamped = true;
        if (result.outOfStock) outOfStockNames.push(result.name);
      }

      if (!anyAdded) {
        showToast(`"${product.name.slice(0, 25)}..." is out of stock.`);
        return;
      }

      setCart(workingCart);
      localStorage.setItem('yg_customer_cart', JSON.stringify(workingCart));

      if (outOfStockNames.length > 0) {
        showToast(`Added what's available from "${product.name.slice(0, 25)}..." — ${outOfStockNames.join(', ')} ${outOfStockNames.length > 1 ? 'are' : 'is'} out of stock.`);
      } else if (anyClamped) {
        showToast(`Added items from "${product.name.slice(0, 25)}..." to cart — some quantities were capped by available stock.`);
      } else {
        showToast(`Added all ${resolved.length} items from "${product.name.slice(0, 25)}..." to your cart!`);
      }
      return;
    }

    const result = addSingleLineToCart(cart, product, quantity);
    if (!result.added) {
      showToast(`"${product.name.slice(0, 25)}..." is out of stock.`);
      return;
    }

    setCart(result.cart);
    localStorage.setItem('yg_customer_cart', JSON.stringify(result.cart));

    if (result.clamped) {
      showToast(`Only ${result.maxStock} of "${product.name.slice(0, 25)}..." available — added the max to your cart.`);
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
  let seoArticle = null;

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
    seoDesc = 'Partner with Y.G® Mayil Agro Foods for bulk Asafoetida (Hing) supply and private label packaging. FSSAI & MSME certified factory.';
    seoCanonical = 'https://yghing.com/white-labeling';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'White Labeling', url: 'https://yghing.com/white-labeling' }
    ];
  } else if (activePage === 'export') {
    seoTitle = 'Asafoetida Export From India | International Trade | Y.G®';
    seoDesc = 'Y.G® Mayil Agro Foods exports pure compounded Asafoetida (Hing) resin cakes and powders to 15+ countries across the Middle East, North America, Southeast Asia, and Europe.';
    seoCanonical = 'https://yghing.com/export';
    breadcrumbs = [
      { name: 'Home', url: 'https://yghing.com/' },
      { name: 'Export', url: 'https://yghing.com/export' }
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
      seoArticle = openBlogPost;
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
        article={seoArticle}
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
        catalogLoading={catalogLoading}
        onOpenRewards={() => setIsRewardsPanelOpen(true)}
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
              catalogLoading={catalogLoading}
              onViewAllProducts={() => {
                setProductsInitialCategory('All');
                setActivePage('products');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />

            {/* Reviews & Social Proof */}
            <TestimonialsAndSocial />

            {/* Certifications & Marketplace Presence */}
            <CertificationsAndMarkets />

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
            catalogLoading={catalogLoading}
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
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {activePage.startsWith('policy_') && (
          <PoliciesPage activePolicyKey={activePage.replace('policy_', '')} />
        )}

        {activePage === 'white-labeling' && (
          <WhiteLabelingPage productsList={allProducts} />
        )}

        {activePage === 'export' && (
          <ExportPage />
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
        referralCode={pendingReferralCode}
      />

      {isRewardsPanelOpen && (
        <RewardsPanel currentUser={currentUser} onClose={() => setIsRewardsPanelOpen(false)} />
      )}

      {/* Floating E-Commerce Chatbot */}
      <Chatbot
        onNavigateProducts={(targetCategory) => {
          setProductsInitialCategory(targetCategory || 'All');
          setActivePage('products');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        productsList={allProducts}
        currentUser={currentUser}
      />
    </div>
  );
}
