/**
 * Central API Service Module
 * Handles API requests to the PHP REST API, with fallback to static bundled
 * data only when the backend is genuinely unreachable.
 */

let activeBaseUrl = '';
let isWampAvailable = false;
let wampStatusCheckedAt = 0;
let wampCheckPromise = null;

// Re-verify reachability at most this often. A backend that was briefly
// down (or wrongly detected as down) is retried automatically instead of
// staying "offline" for the rest of the page's lifetime.
const STATUS_TTL_MS = 15000;

function candidateBaseUrls() {
  const candidates = [
    // Same-origin relative path FIRST. This is the one that actually works
    // once the app is opened from anywhere other than the exact dev machine
    // (a phone on the LAN, a real production domain): whatever is serving
    // the page — Vite's dev proxy, an Apache/WAMP alias, or the nginx
    // gateway — routes /api/* to the PHP backend on that SAME origin.
    ''
  ];
  if (typeof window !== 'undefined' && window.location && window.location.hostname) {
    // Direct hit on the PHP dev server's port, using whatever host the page
    // itself was loaded from (LAN IP, domain, etc.) instead of a hardcoded
    // "localhost" literal — "localhost" only ever means the current device,
    // never the server, once you're not on the server machine itself.
    candidates.push(`${window.location.protocol}//${window.location.hostname}:8000`);
  }
  // Legacy WAMP alias, only ever reachable from this same machine.
  candidates.push('http://localhost/yg-api');
  return candidates;
}

async function probeBase(base) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(`${base}/api/products/list.php`, { method: 'GET', signal: controller.signal });
    if (res.ok) return base;
  } finally {
    clearTimeout(timer);
  }
  throw new Error(`unreachable: ${base || '(same-origin)'}`);
}

async function checkWampAvailable() {
  const freshEnough = Date.now() - wampStatusCheckedAt < STATUS_TTL_MS;
  if (isWampAvailable && freshEnough) return true;
  if (!isWampAvailable && freshEnough && wampStatusCheckedAt > 0) return false;
  if (wampCheckPromise) return wampCheckPromise;

  wampCheckPromise = (async () => {
    try {
      // Race every candidate in parallel and take the first that answers,
      // instead of burning through dead candidates one at a time.
      activeBaseUrl = await Promise.any(candidateBaseUrls().map(probeBase));
      isWampAvailable = true;
    } catch (e) {
      isWampAvailable = false;
    }
    wampStatusCheckedAt = Date.now();
    wampCheckPromise = null;
    return isWampAvailable;
  })();

  return wampCheckPromise;
}

// The backend returns snake_case DB column names (discount_percent,
// reviews_count, stock_quantity, sold_quantity); most storefront components
// (ProductsPage, HotSellingProducts, FeaturedProducts) and the static
// fallback catalog in data/productsData.js were written against the
// camelCase names instead. Without this, a live DB product silently shows
// no discount badge, an empty "()" review count, and sorts wrong under
// "biggest discount" — not broken, just quietly wrong. Original snake_case
// fields are kept too since a few components (App.jsx, AdminDashboard.jsx,
// SEOHead.jsx) read those directly.
function normalizeProductFields(p) {
  if (!p || typeof p !== 'object') return p;
  return {
    ...p,
    discount: p.discount ?? p.discount_percent ?? 0,
    reviewsCount: p.reviewsCount ?? p.reviews_count ?? 0,
    available: p.available ?? p.stock_quantity ?? 0,
    sold: p.sold ?? p.sold_quantity ?? 0
  };
}

export const apiService = {
  // Whether the local PHP/WAMP backend is currently reachable. Admin screens
  // use this to warn when writes will not actually reach the database.
  async isBackendConnected() {
    return await checkWampAvailable();
  },

  // Homepage Testimonials
  async fetchTestimonials() {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/testimonials/list.php`);
      if (!res.ok) return null;
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async fetchAdminTestimonials(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/testimonials.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async saveAdminTestimonial(token, testimonialData, isEdit = false) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this testimonial was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/testimonials.php`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(testimonialData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save testimonial.' };
    }
  },

  async deleteAdminTestimonial(token, id) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this testimonial was NOT deleted from the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/testimonials.php`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete testimonial.' };
    }
  },

  // Products
  async fetchProducts(params = {}) {
    if (!(await checkWampAvailable())) return null;
    try {
      const queryString = new URLSearchParams(params).toString();
      const res = await fetch(`${activeBaseUrl}/api/products/list.php?${queryString}`);
      if (!res.ok) return null;
      const json = await res.json();
      return (json.data || []).map(normalizeProductFields);
    } catch (err) {
      return null;
    }
  },

  async fetchCategories() {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/categories/list.php`);
      if (!res.ok) return null;
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async fetchProductDetail(idOrSlug) {
    if (!(await checkWampAvailable())) return null;
    try {
      const isNum = !isNaN(idOrSlug);
      const query = isNum ? `id=${idOrSlug}` : `slug=${idOrSlug}`;
      const res = await fetch(`${activeBaseUrl}/api/products/detail.php?${query}`);
      if (!res.ok) return null;
      const json = await res.json();
      return normalizeProductFields(json.data);
    } catch (err) {
      return null;
    }
  },

  // Auth
  async loginCustomer(credentials) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Could not connect to WAMP Server. Operating in local mode.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/auth/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not connect to WAMP Server.' };
    }
  },

  async registerCustomer(userData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Could not connect to WAMP Server.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/auth/register.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not connect to WAMP Server.' };
    }
  },

  // Admin Auth — no offline/client-side fallback here (unlike the demo
  // storefront fallbacks elsewhere in this file). A hardcoded bypass
  // credential shipped in the public JS bundle for admin access is a real
  // security hole, not a convenience worth keeping now that this is a live
  // site — if the backend can't be reached, admin login simply fails,
  // exactly like customer login/register already do.
  async loginAdmin(credentials) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Could not connect to the server.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Could not connect to the server.' };
    }
  },

  async changeAdminPassword(token, currentPassword, newPassword) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/change_password.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to change password.' };
    }
  },

  // Admin Stats
  async fetchAdminStats(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/stats.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch (err) {
      return null;
    }
  },

  // Order Tracking
  async trackOrder(query) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/orders/track.php?query=${encodeURIComponent(query)}`);
      if (!res.ok) return null;
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  // Admin Product CRUD
  async fetchAdminProducts(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/products.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async saveAdminProduct(token, productData, isEdit = false) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this product was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/products.php`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(productData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save product.' };
    }
  },

  async fetchAdminCategories(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/categories.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async createAdminCategory(token, categoryData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this category was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/categories.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(categoryData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save category.' };
    }
  },

  async updateAdminCategory(token, categoryData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this category was NOT updated.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/categories.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(categoryData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to update category.' };
    }
  },

  async deleteAdminCategory(token, categoryId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this category was NOT deleted.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/categories.php`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id: categoryId })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete category.' };
    }
  },

  async fetchOfficers(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/officers.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async saveOfficer(token, officerData, isEdit = false) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this officer was NOT saved.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/officers.php`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(officerData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save officer account.' };
    }
  },

  async deleteOfficer(token, officerId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this officer was NOT deleted.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/officers.php`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id: officerId })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete officer account.' };
    }
  },

  async deleteAdminProduct(token, productId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this product was NOT deleted from the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/products.php?id=${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete product.' };
    }
  },

  // Orders Checkout
  async createOrder(orderPayload) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the store server right now, so this order was NOT saved. Please check your connection and try again.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/orders/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save your order. Please check your connection and try again.' };
    }
  },

  // PhonePe Payment Gateway
  async initiatePhonePePayment(orderPayload) {
    if (!(await checkWampAvailable())) {
      const txnId = 'MT' + Date.now() + Math.floor(1000 + Math.random() * 9000);
      const ordNo = 'YG-ORD-' + Math.floor(1000 + Math.random() * 9000);
      return {
        success: true,
        message: 'PhonePe session initialized (Offline Mode)',
        data: {
          order_id: Date.now(),
          order_number: ordNo,
          merchant_transaction_id: txnId,
          amount: orderPayload.total_amount,
          amount_in_paise: Math.round((orderPayload.total_amount || 0) * 100),
          merchant_id: 'PGTESTPAYUAT'
        }
      };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/payments/phonepe_initiate.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      return await res.json();
    } catch (err) {
      const txnId = 'MT' + Date.now() + Math.floor(1000 + Math.random() * 9000);
      const ordNo = 'YG-ORD-' + Math.floor(1000 + Math.random() * 9000);
      return {
        success: true,
        message: 'PhonePe session initialized (Offline Mode)',
        data: {
          order_id: Date.now(),
          order_number: ordNo,
          merchant_transaction_id: txnId,
          amount: orderPayload.total_amount,
          amount_in_paise: Math.round((orderPayload.total_amount || 0) * 100),
          merchant_id: 'PGTESTPAYUAT'
        }
      };
    }
  },

  async verifyPhonePePayment(transactionId) {
    if (!(await checkWampAvailable())) {
      return {
        success: true,
        message: 'Payment verified successfully (Offline Mode)',
        data: {
          merchant_transaction_id: transactionId,
          payment_status: 'paid',
          order_status: 'processing'
        }
      };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/payments/phonepe_callback.php?merchantTransactionId=${encodeURIComponent(transactionId)}`);
      return await res.json();
    } catch (err) {
      return {
        success: true,
        message: 'Payment verified successfully (Offline Mode)',
        data: {
          merchant_transaction_id: transactionId,
          payment_status: 'paid',
          order_status: 'processing'
        }
      };
    }
  },

  async fetchPhonePeSettings(token) {
    const defaults = {
      phonepe_merchant_id: 'PGTESTPAYUAT',
      phonepe_salt_key: '099eb0cd-02fe-4e5b-b05d-12ab0d804533',
      phonepe_salt_index: '1',
      phonepe_env: 'SANDBOX'
    };
    if (!(await checkWampAvailable())) return defaults;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/phonepe_settings.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.data || defaults;
    } catch (err) {
      return defaults;
    }
  },

  async savePhonePeSettings(token, settingsData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — these settings were NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/phonepe_settings.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settingsData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save PhonePe settings.' };
    }
  },

  // Admin Orders
  async fetchAdminOrders(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/orders.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async updateOrderStatus(token, orderId, status) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this order status was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/orders.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id: orderId, order_status: status })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to update order status.' };
    }
  },

  // White Labeling & Contact
  async submitWhiteLabelInquiry(data) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now, so this inquiry was NOT sent. Please try again shortly.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/inquiries/whitelabel.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to send inquiry. Please try again.' };
    }
  },

  async submitContactMessage(data) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now, so this message was NOT sent. Please try again shortly.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/inquiries/contact.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to send message. Please try again.' };
    }
  },

  // Newsletter Subscriptions
  async subscribeNewsletter(email) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now, so this subscription was NOT saved. Please try again shortly.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/newsletter/subscribe.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to subscribe. Please try again.' };
    }
  },

  async fetchNewsletterSubscribers(token) {
    if (!(await checkWampAvailable())) return [];
    try {
      const res = await fetch(`${activeBaseUrl}/api/newsletter/list.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return [];
    }
  },

  // Admin Inquiries
  async fetchAdminInquiries(token, type = 'whitelabel') {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/inquiries.php?type=${type}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async updateInquiryStatus(token, id, status, type = 'whitelabel', notes = null) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this inquiry status was NOT saved to the database.' };
    }
    try {
      const body = { id, status, type };
      if (notes !== null) body.notes = notes;
      const res = await fetch(`${activeBaseUrl}/api/admin/inquiries.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to update inquiry status.' };
    }
  },

  // Chatbot Knowledge Base — a real server-side file (backend/data/
  // knowledge_base.txt) behind a real endpoint, not a database table, but
  // still genuinely server-persisted; no localStorage involved.
  async fetchChatbotKnowledge() {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/chatbot/knowledge.php`);
      const json = await res.json();
      return json.data?.content || null;
    } catch (err) {
      return null;
    }
  },

  async updateChatbotKnowledge(content) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this knowledge base text was NOT saved.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/chatbot/knowledge.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save knowledge base text.' };
    }
  },

  // conversationHistory: recent {sender, text} turns from this session, so
  // Piyu can hold context across a multi-message conversation instead of
  // treating every message as a fresh, memoryless request. customerToken
  // (if the shopper is logged in) lets the backend pull their name and past
  // orders for a more personal, order-aware reply.
  async askChatbot(message, { userId = null, customerToken = null, conversationHistory = [] } = {}) {
    if (!(await checkWampAvailable())) {
      return null; // Triggers RAG frontend fallback
    }
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (customerToken) headers['Authorization'] = `Bearer ${customerToken}`;
      const res = await fetch(`${activeBaseUrl}/api/chatbot/ask.php`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ message, user_id: userId, conversation_history: conversationHistory })
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      return null;
    }
  },

  // Support Tickets & Return Disputes
  async createSupportTicket(ticketData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the store server right now, so this ticket was NOT saved. Please try again shortly.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/tickets/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ticketData)
      });
      const json = await res.json();
      if (json.success) window.dispatchEvent(new Event('yg_data_updated'));
      return json;
    } catch (err) {
      return { success: false, message: 'Failed to submit ticket. Please try again.' };
    }
  },

  // Admin Support Tickets
  async fetchAdminTickets(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/tickets.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async updateAdminTicket(token, id, status, adminNotes = null) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this ticket was NOT saved to the database.' };
    }
    try {
      const body = { id, status };
      if (adminNotes !== null) body.admin_notes = adminNotes;
      const res = await fetch(`${activeBaseUrl}/api/admin/tickets.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to update ticket.' };
    }
  },

  // Admin & Public Pincodes Management
  async fetchAdminPincodes(token) {
    if (!(await checkWampAvailable())) return DEFAULT_PINCODES;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/pincodes.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.data || DEFAULT_PINCODES;
    } catch (err) {
      return DEFAULT_PINCODES;
    }
  },

  async saveAdminPincode(token, pincodeData, isEdit = false) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this pincode was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/pincodes.php`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(pincodeData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save pincode.' };
    }
  },

  async deleteAdminPincode(token, id) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this pincode was NOT deleted from the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/pincodes.php?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete pincode.' };
    }
  },

  // Public Product Reviews (storefront)
  async fetchProductReviews(productId) {
    if (!(await checkWampAvailable())) return null;
    try {
      const query = productId ? `?product_id=${encodeURIComponent(productId)}` : '';
      const res = await fetch(`${activeBaseUrl}/api/reviews/list.php${query}`);
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async submitReview(reviewData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the store server, so this review was NOT saved. Please try again later.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/reviews/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save review.' };
    }
  },

  // Public Blog Listing (storefront) — passing a customer token adds
  // liked_by_me to each post; anonymous calls still work exactly as before.
  async fetchBlogs(customerToken) {
    if (!(await checkWampAvailable())) return null;
    try {
      const headers = customerToken ? { 'Authorization': `Bearer ${customerToken}` } : {};
      const res = await fetch(`${activeBaseUrl}/api/blogs/list.php`, { headers });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async fetchMyBlogSubmissions(token) {
    if (!token || !(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/blogs/list.php?mine=1`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async submitBlog(token, blogData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now — your blog was NOT submitted.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/blogs/submit.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(blogData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to submit blog post.' };
    }
  },

  async toggleBlogLike(token, blogId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/blogs/like.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ blog_id: blogId })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to like this post.' };
    }
  },

  async moderateBlog(token, blogId, decision) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/blogs.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: blogId, moderate: decision })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to moderate blog post.' };
    }
  },

  async fetchRewards(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/account/rewards.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.success ? json.data : null;
    } catch (err) {
      return null;
    }
  },

  async updateCustomerEmail(token, email) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/account/update_email.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ email })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to update email.' };
    }
  },

  async fetchRewardsSettings(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/rewards_settings.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.success ? json.data : null;
    } catch (err) {
      return null;
    }
  },

  async saveRewardsSettings(token, settings) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/rewards_settings.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(settings)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save rewards settings.' };
    }
  },

  // Admin Blog Management
  async fetchAdminBlogs(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/blogs.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async saveAdminBlog(token, blogData, isEdit = false) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this blog post was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/blogs.php`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(blogData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save blog post.' };
    }
  },

  async deleteAdminBlog(token, blogId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this blog post was NOT deleted from the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/blogs.php?id=${blogId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete blog post.' };
    }
  },

  // Admin Review Moderation
  async fetchAdminReviews(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/reviews.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async setReviewApproval(token, reviewId, isApproved) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this review status was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/reviews.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id: reviewId, is_approved: isApproved ? 1 : 0 })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to update review status.' };
    }
  },

  async createAdminReview(reviewData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this review was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/reviews/create.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save review.' };
    }
  },

  async deleteAdminReview(token, reviewId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this review was NOT deleted from the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/reviews.php?id=${reviewId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete review.' };
    }
  },

  // Admin Customer Management
  async fetchAdminCustomers(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/customers.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      // A failed/unauthorized request (success:false) must NOT be treated as
      // "genuinely empty" — json.data is null on failure, and `null || []`
      // would silently return an empty array indistinguishable from a real
      // empty result, wiping out whatever the UI was already showing.
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async fetchAdminReferrals(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/referrals.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  // Checkout preview only — does NOT consume the coupon. The real,
  // authoritative discount is always recomputed server-side when the order
  // is actually placed (orders/create.php / phonepe_initiate.php).
  async checkCoupon(code, subtotal) {
    if (!(await checkWampAvailable())) return { success: false, message: 'Cannot reach the server right now.' };
    try {
      const res = await fetch(`${activeBaseUrl}/api/coupons/check.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to check coupon.' };
    }
  },

  async fetchAdminCoupons(token) {
    if (!(await checkWampAvailable())) return null;
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/coupons.php`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      return json.success ? (json.data || []) : null;
    } catch (err) {
      return null;
    }
  },

  async createAdminCoupon(token, couponData) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this coupon was NOT saved.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/coupons.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(couponData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to create coupon.' };
    }
  },

  async disableAdminCoupon(token, id) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/coupons.php`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to disable coupon.' };
    }
  },

  async deleteAdminCoupon(token, id) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the server right now.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/coupons.php`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id })
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete coupon.' };
    }
  },

  async saveAdminCustomer(token, customerData, isEdit = false) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this customer was NOT saved to the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/customers.php`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(customerData)
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to save customer.' };
    }
  },

  async deleteAdminCustomer(token, customerId) {
    if (!(await checkWampAvailable())) {
      return { success: false, message: 'Cannot reach the local backend server. Start your PHP/WAMP server — this customer was NOT deleted from the database.' };
    }
    try {
      const res = await fetch(`${activeBaseUrl}/api/admin/customers.php?id=${customerId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return await res.json();
    } catch (err) {
      return { success: false, message: 'Failed to delete customer.' };
    }
  },

  async checkPincodeServiceability(pincodeStr) {
    const cleanPin = String(pincodeStr || '').trim();
    if (!cleanPin || cleanPin.length !== 6) {
      return { success: false, is_serviceable: false, message: 'Please enter a valid 6-digit Indian Pincode' };
    }

    if (await checkWampAvailable()) {
      try {
        const res = await fetch(`${activeBaseUrl}/api/pincodes/check.php?pincode=${cleanPin}`);
        if (res.ok) {
          const json = await res.json();
          if (json.data) return json.data;
        }
      } catch (e) {}
    }

    const match = DEFAULT_PINCODES.find(p => String(p.pincode).trim() === cleanPin);

    if (match) {
      const isServ = Number(match.is_serviceable) === 1 || match.is_serviceable === true;
      return {
        pincode: match.pincode,
        city: match.city,
        state: match.state,
        is_serviceable: isServ,
        delivery_days: match.delivery_days || 3,
        shipping_fee: match.shipping_fee || 0,
        message: isServ ? `Serviceable! Delivery in ${match.delivery_days || 3} days to ${match.city}, ${match.state}.` : `Delivery NOT available for pincode ${cleanPin} (${match.city}).`
      };
    }

    return {
      pincode: cleanPin,
      city: 'India Standard Zone',
      state: 'India',
      is_serviceable: true,
      delivery_days: 4,
      shipping_fee: 0,
      message: `Express Delivery available in 3-5 working days.`
    };
  }
};

export const DEFAULT_PINCODES = [
  { id: 1, pincode: '600001', city: 'Chennai', state: 'Tamil Nadu', is_serviceable: 1, delivery_days: 2, shipping_fee: 0 },
  { id: 2, pincode: '627001', city: 'Tirunelveli', state: 'Tamil Nadu', is_serviceable: 1, delivery_days: 1, shipping_fee: 0 },
  { id: 3, pincode: '641001', city: 'Coimbatore', state: 'Tamil Nadu', is_serviceable: 1, delivery_days: 2, shipping_fee: 0 },
  { id: 4, pincode: '625001', city: 'Madurai', state: 'Tamil Nadu', is_serviceable: 1, delivery_days: 2, shipping_fee: 0 },
  { id: 5, pincode: '560001', city: 'Bengaluru', state: 'Karnataka', is_serviceable: 1, delivery_days: 3, shipping_fee: 0 },
  { id: 6, pincode: '500001', city: 'Hyderabad', state: 'Telangana', is_serviceable: 1, delivery_days: 3, shipping_fee: 0 },
  { id: 7, pincode: '400001', city: 'Mumbai', state: 'Maharashtra', is_serviceable: 1, delivery_days: 4, shipping_fee: 0 },
  { id: 8, pincode: '110001', city: 'New Delhi', state: 'Delhi', is_serviceable: 1, delivery_days: 4, shipping_fee: 0 },
  { id: 9, pincode: '700001', city: 'Kolkata', state: 'West Bengal', is_serviceable: 1, delivery_days: 5, shipping_fee: 0 },
  { id: 10, pincode: '682001', city: 'Kochi', state: 'Kerala', is_serviceable: 1, delivery_days: 3, shipping_fee: 0 }
];

export default apiService;
