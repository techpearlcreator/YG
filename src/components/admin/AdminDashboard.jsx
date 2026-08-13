import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, ShoppingBag, ShoppingCart, MessageSquare, 
  Users, Settings, LogOut, Plus, Edit2, Trash2, CheckCircle2, 
  Clock, PackageCheck, AlertCircle, RefreshCw, Eye, Search, Filter, Shield, Sparkles, Layers, FileText, Image as ImageIcon,
  Upload, Star, Bot, Mail, Send, Check, X, ArrowRight, Download, Sliders, ListFilter, UserPlus, Ban, UserCheck, Quote, BookOpen, MapPin, RotateCcw, Play, Gift, Tag, Package, KeyRound
} from 'lucide-react';
import { apiService, DEFAULT_PINCODES } from '../../services/api';
import { PRODUCTS_DATA, TESTIMONIALS } from '../../data/productsData';
import { DEFAULT_BLOGS } from '../BlogPage';
import { optimizeImageFile } from '../../utils/imageOptimizer';

const DEFAULT_INITIAL_ORDERS = [
  { id: 1, order_number: 'YG-ORD-9842', customer_name: 'Kavitha R.', customer_phone: '+91 98765 43210', total_amount: 670, order_status: 'Delivered', payment_status: 'Paid', payment_method: 'PhonePe', created_at: '2026-08-01 10:15:00', items_count: 2 },
  { id: 2, order_number: 'YG-ORD-9843', customer_name: 'Suresh Kumar', customer_phone: '+91 91234 56789', total_amount: 1450, order_status: 'Shipped', payment_status: 'Paid', payment_method: 'PhonePe', created_at: '2026-08-02 11:30:00', items_count: 3 },
  { id: 3, order_number: 'YG-ORD-9844', customer_name: 'Anitha V.', customer_phone: '+91 94431 88888', total_amount: 335, order_status: 'Processing', payment_status: 'Paid', payment_method: 'PhonePe', created_at: '2026-08-03 09:45:00', items_count: 1 },
  { id: 4, order_number: 'YG-ORD-9845', customer_name: 'Ramesh P.', customer_phone: '+91 98421 77777', total_amount: 2890, order_status: 'Delivered', payment_status: 'Paid', payment_method: 'PhonePe', created_at: '2026-08-03 14:20:00', items_count: 4 }
];

const DEFAULT_INITIAL_TICKETS = [
  {
    id: 'TKT-894201',
    created_at: '2026-08-05 14:30:00',
    order_id: 'YG-ORD-9842',
    customer_name: 'Kavitha R.',
    customer_phone: '+91 98765 43210',
    category: 'Wrong Item Received',
    status: 'Pending Manual Verification',
    description: 'Received Health Mix 200g instead of Health Mix 500g combo pack. Please verify unboxing video and send replacement.',
    admin_notes: '',
    raised_via: 'Chatbot (Yogi)'
  },
  {
    id: 'TKT-894202',
    created_at: '2026-08-06 09:15:00',
    order_id: 'YG-ORD-9843',
    customer_name: 'Suresh Kumar',
    customer_phone: '+91 91234 56789',
    category: 'Damaged Product / Transit Defect',
    status: 'Verified & Approved',
    description: 'Hing jar lid was cracked during transit courier handling. Outer box unboxing video attached.',
    admin_notes: 'Unboxing video verified. Replacement parcel dispatched via BlueDart AWB #9842011.',
    raised_via: 'Chatbot (Yogi)'
  }
];

// Sections a super_admin/manager can always see. Officers are restricted to
// whichever of these their permissions grant (see adminUser.permissions,
// returned by login.php) — PhonePe settings and Officer Management itself
// are never grantable to an officer, to prevent privilege escalation.
const OFFICER_SECTIONS = ['products', 'categories', 'blogs', 'testimonials', 'pincodes', 'reviews', 'tickets', 'inquiries'];

export default function AdminDashboard({ adminUser, onAdminLogout, onReturnToStore, onUpdateProductsCatalog, initialCustomers, initialSubscribers, initialReviews, initialInquiries, onSyncCustomers, onSyncSubscribers, onSyncReviews, onSyncInquiries }) {
  const isOfficer = adminUser?.role === 'officer';
  const isSuperAdmin = adminUser?.role === 'super_admin';
  const officerPermissions = adminUser?.permissions || [];
  // Section names here map to this dashboard's own tab ids where they
  // differ from the backend's section key ('home_reviews' tab === backend's
  // 'testimonials' section).
  const hasTabAccess = (tabId) => {
    if (!isOfficer) return true;
    if (tabId === 'dashboard') return true; // summary overview, harmless for any officer
    const section = tabId === 'home_reviews' ? 'testimonials' : tabId;
    if (!OFFICER_SECTIONS.includes(section)) return false;
    const perm = officerPermissions.find(p => p.section === section);
    return !!(perm && Number(perm.can_access));
  };

  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'products' | 'orders' | 'tickets' | 'inquiries' | 'reviews' | 'customers' | 'pincodes' | 'officers'
  const [officers, setOfficers] = useState([]);
  const [isOfficerModalOpen, setIsOfficerModalOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState(null);
  const [officerForm, setOfficerForm] = useState({
    username: '', email: '', password: '', name: '', is_active: true,
    permissions: OFFICER_SECTIONS.reduce((acc, s) => ({ ...acc, [s]: { can_access: false, own_only: false } }), {})
  });
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState(PRODUCTS_DATA);
  const [orders, setOrders] = useState([]);
  // DEFAULT_INITIAL_TICKETS is just a synchronous placeholder shown for the
  // instant before loadAdminData's real fetch resolves — the database is
  // the only actual source of truth (see fetchAdminTickets below).
  const [tickets, setTickets] = useState(DEFAULT_INITIAL_TICKETS);
  const [ticketFilterStatus, setTicketFilterStatus] = useState('all'); // 'all' | 'Pending Manual Verification' | 'Verified & Approved' | 'Rejected' | 'Resolved'
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketAdminNotes, setTicketAdminNotes] = useState('');
  const [ticketStatusForm, setTicketStatusForm] = useState('Pending Manual Verification');

  const [pincodes, setPincodes] = useState(DEFAULT_PINCODES);

  const [isPincodeModalOpen, setIsPincodeModalOpen] = useState(false);
  const [editingPincode, setEditingPincode] = useState(null);
  const [pincodeForm, setPincodeForm] = useState({
    pincode: '',
    city: '',
    state: 'Tamil Nadu',
    is_serviceable: true,
    delivery_days: 3,
    shipping_fee: 0
  });

  const [pincodeFilterStatus, setPincodeFilterStatus] = useState('all'); // 'all' | 'serviceable' | 'unserviceable'

  const [phonePeSettings, setPhonePeSettings] = useState({
    phonepe_merchant_id: 'PGTESTPAYUAT',
    phonepe_salt_key: '099eb0cd-02fe-4e5b-b05d-12ab0d804533',
    phonepe_salt_index: '1',
    phonepe_env: 'SANDBOX'
  });
  const [phonePeSaveSuccess, setPhonePeSaveSuccess] = useState(false);
  
  const [inquiries, setInquiries] = useState(initialInquiries || []);
  const [contactMessages, setContactMessages] = useState([]);
  const [subscribers, setSubscribers] = useState(initialSubscribers || []);
  const [customers, setCustomers] = useState(initialCustomers || []);
  const [referrals, setReferrals] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [couponForm, setCouponForm] = useState({ code: '', discount_amount: '' });
  const [couponFormError, setCouponFormError] = useState('');
  const [isSavingCoupon, setIsSavingCoupon] = useState(false);
  const [reviews, setReviews] = useState(initialReviews || []);
  const [homeReviews, setHomeReviews] = useState(TESTIMONIALS);

  const [isHomeReviewModalOpen, setIsHomeReviewModalOpen] = useState(false);
  const [editingHomeReview, setEditingHomeReview] = useState(null);
  const [homeReviewForm, setHomeReviewForm] = useState({
    name: '',
    location: 'Verified Customer',
    rating: 5,
    comment: '',
    is_active: true
  });

  const [adminBlogs, setAdminBlogs] = useState(DEFAULT_BLOGS);

  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState(null);
  const [viewingBlogDetail, setViewingBlogDetail] = useState(null);
  const [blogForm, setBlogForm] = useState({
    title: '',
    author: 'Mayil Agro Culinary Team',
    category: 'Wellness & Health',
    image: '/images/asafoetida_cake.webp',
    excerpt: '',
    content: '',
    is_published: true
  });
  const [blogOptimizationStats, setBlogOptimizationStats] = useState(null);
  const [isBlogOptimizing, setIsBlogOptimizing] = useState(false);
  const [isBlogDragging, setIsBlogDragging] = useState(false);

  const handleBlogFileProcess = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setIsBlogOptimizing(true);
    try {
      const res = await optimizeImageFile(file, 1200, 0.82);
      setBlogForm(prev => ({ ...prev, image: res.dataUrl }));
      setBlogOptimizationStats(res);
    } catch (e) {
      console.error('Failed to optimize blog asset:', e);
    } finally {
      setIsBlogOptimizing(false);
    }
  };

  // Backend is the source of truth for everything here — every one of
  // these is a real database table (or, for chatbot knowledge, a real
  // server-side file) with a working fetch endpoint, so nothing in this
  // function reads or writes localStorage. No local pre-set means the
  // admin never sees a flash of stale/local data before the real fetch
  // resolves, and nothing here can throw a quota error on a large payload.
  const refreshLiveData = () => {
    const token = adminUser?.token || 'token';
    try {
      apiService.fetchAdminOrders(token).then(fetchedOrders => {
        if (Array.isArray(fetchedOrders)) setOrders(fetchedOrders);
      });
      apiService.fetchAdminTickets(token).then(fetchedTickets => {
        if (Array.isArray(fetchedTickets)) setTickets(fetchedTickets);
      });
      apiService.fetchNewsletterSubscribers(token).then(fetchedSubs => {
        if (Array.isArray(fetchedSubs)) setSubscribers(fetchedSubs);
      });
      apiService.fetchAdminInquiries(token, 'whitelabel').then(fetchedInquiries => {
        if (Array.isArray(fetchedInquiries)) setInquiries(fetchedInquiries);
      });
      apiService.fetchAdminInquiries(token, 'contact').then(fetchedContact => {
        if (Array.isArray(fetchedContact)) setContactMessages(fetchedContact);
      });
      apiService.fetchAdminProducts(token).then(fetchedProds => {
        if (Array.isArray(fetchedProds)) setProducts(fetchedProds);
      });
      apiService.fetchAdminCategories(token).then(fetchedCats => {
        if (Array.isArray(fetchedCats)) setCategories(fetchedCats);
      });
      apiService.fetchAdminTestimonials(token).then(fetchedTestimonials => {
        if (Array.isArray(fetchedTestimonials)) setHomeReviews(fetchedTestimonials);
      });
      apiService.fetchAdminBlogs(token).then(fetchedBlogs => {
        if (Array.isArray(fetchedBlogs)) setAdminBlogs(fetchedBlogs);
      });
      apiService.fetchAdminReviews(token).then(fetchedReviews => {
        if (Array.isArray(fetchedReviews)) setReviews(fetchedReviews);
      });
      apiService.fetchAdminCustomers(token).then(fetchedCustomers => {
        if (Array.isArray(fetchedCustomers)) setCustomers(fetchedCustomers);
      });
      apiService.fetchAdminReferrals(token).then(fetchedReferrals => {
        if (Array.isArray(fetchedReferrals)) setReferrals(fetchedReferrals);
      });
      apiService.fetchAdminCoupons(token).then(fetchedCoupons => {
        if (Array.isArray(fetchedCoupons)) setCoupons(fetchedCoupons);
      });
      apiService.fetchPhonePeSettings(token).then(fetchedSettings => {
        if (fetchedSettings) setPhonePeSettings(fetchedSettings);
      });
      apiService.fetchAdminPincodes(token).then(fetchedPincodes => {
        if (Array.isArray(fetchedPincodes)) setPincodes(fetchedPincodes);
      });
    } catch (e) {}
  };

  useEffect(() => {
    refreshLiveData();
    window.addEventListener('yg_data_updated', refreshLiveData);
    window.addEventListener('storage', refreshLiveData);
    return () => {
      window.removeEventListener('yg_data_updated', refreshLiveData);
      window.removeEventListener('storage', refreshLiveData);
    };
  }, [initialCustomers, initialSubscribers, initialReviews, initialInquiries]);

  const [loading, setLoading] = useState(false);
  // Separate search state per tab — sharing one field meant leftover text
  // typed while searching (say) Pincodes would silently filter the
  // Products table down to zero rows after switching tabs.
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [ticketSearchTerm, setTicketSearchTerm] = useState('');
  const [pincodeSearchTerm, setPincodeSearchTerm] = useState('');

  // Live PHP/WAMP backend connectivity — surfaced to the admin so a save
  // that can't reach the database is never mistaken for a real save.
  const [isBackendConnected, setIsBackendConnected] = useState(null); // null = checking
  useEffect(() => {
    let cancelled = false;
    apiService.isBackendConnected().then(connected => {
      if (!cancelled) setIsBackendConnected(connected);
    });
    return () => { cancelled = true; };
  }, []);
  
  // Filter States
  const [reviewFilter, setReviewFilter] = useState('all'); // 'all' | 'approved' | 'pending' | 'rejected'
  const [inquiryFilter, setInquiryFilter] = useState('all'); // 'all' | 'new' | 'Quotation Sent' | 'contacted' | 'closed'
  
  // Drag & Drop Product Image Upload State
  const [isDragOver, setIsDragOver] = useState(false);

  // Selected Inquiry for Modal View & Notes
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [inquiryAdminNotes, setInquiryAdminNotes] = useState('');
  
  // Review Image Lightbox Modal State
  const [previewModalImage, setPreviewModalImage] = useState(null);

  // Customer Edit/Add Modal State
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    role: 'customer',
    status: 'active'
  });

  // Review Add Modal State
  const [isAddReviewModalOpen, setIsAddReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    product_id: 'yg-hm-500',
    customer_name: '',
    rating: 5,
    comment: ''
  });
  
  // Chatbot Knowledge Text State
  const [knowledgeText, setKnowledgeText] = useState(`Y.G (THE BRAND Y.G) — Mayil Agro Foods Knowledge Base
Location: #1/303, M.K Nagar, Tenkasi Main Road, Abishekapatti, Tirunelveli - 627012, Tamil Nadu, India.
Contact: +91 462 233 5555 | +91 7200 6222 21 | Email: sales@yghing.com

BRAND LEGACY:
- Founded in 1932 by Late Shri P. Subramanian in Tirunelveli, Tamil Nadu. Over 90+ years of legacy.
- Certified by FSSAI, MSME, and NSIC.

CORE PRODUCTS:
1. Asafoetida (Hing): Cakes, Powders, Granules, Gluten-Free.
2. Health Mix: 500g Combo with free 50g Hing.
3. Benzoin: Pure natural Loban Sambrani cups.

SHIPPING:
- Free delivery over ₹499.
- 7 Days return policy.`);

  const [chatbotTestQuery, setChatbotTestQuery] = useState('');
  const [chatbotTestLogs, setChatbotTestLogs] = useState([
    { sender: 'bot', text: '🤖 Chatbot knowledge base active. Type a query to test live responses!' }
  ]);

  // Product Form State & Detail View State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProductDetail, setViewingProductDetail] = useState(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);
  const [isVideoDragOver, setIsVideoDragOver] = useState(false);
  const [videoUploadError, setVideoUploadError] = useState('');
  const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20MB raw file — comfortably under the server's 40M post_max_size once base64-inflated
  const [productForm, setProductForm] = useState({
    id: '',
    name: '',
    category: 'Asafoetida',
    category_id: 2,
    mrp: 176,
    price: 169,
    sale_price: 169,
    points_value: 0,
    discount: 4,
    rating: 4.9,
    reviewsCount: 15,
    available: 100,
    sold: 12,
    badge: 'Popular',
    image: '/images/asafoetida_cake.webp',
    galleryImages: '/images/asafoetida_cake.webp, /images/hing_powder.webp',
    video_url: '',
    description: 'Authentic 100g Hing Cake for daily Indian cooking. Aged resin formula providing rich aroma, smooth digestion support, and authentic South Indian flavor.',
    suggestedProductIds: 'yg-hm-500, yg-gp-100',
    isCombo: false,
    comboItems: [],
    is_hot_selling: true,
    is_active: true,
    spec_speciality: '100% Natural, No Synthetic Colors',
    spec_weight: '100g',
    spec_ingredientType: '100% Vegetarian',
    spec_brand: 'Y.G® Authentic',
    spec_form: 'Cake Block',
    spec_ageRange: 'Adult / Family',
    spec_netQuantity: '100g',
    spec_countryOfOrigin: 'India'
  });

  // Combo Packs — a dedicated section, separate from the regular product
  // form. A combo is still stored as a `products` row (isCombo: true,
  // comboItems), but is only ever created/edited/deleted from here now.
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [changePasswordForm, setChangePasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [changePasswordError, setChangePasswordError] = useState('');
  const [changePasswordSuccess, setChangePasswordSuccess] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangePasswordError('');
    if (changePasswordForm.new_password.length < 8) {
      setChangePasswordError('New password must be at least 8 characters.');
      return;
    }
    if (changePasswordForm.new_password !== changePasswordForm.confirm_password) {
      setChangePasswordError('New password and confirmation do not match.');
      return;
    }
    setIsSavingPassword(true);
    const token = adminUser?.token || 'token';
    const res = await apiService.changeAdminPassword(token, changePasswordForm.current_password, changePasswordForm.new_password);
    setIsSavingPassword(false);
    if (!res.success) {
      setChangePasswordError(res.message || 'Failed to change password.');
      return;
    }
    setChangePasswordSuccess(true);
    setChangePasswordForm({ current_password: '', new_password: '', confirm_password: '' });
  };

  const [isComboModalOpen, setIsComboModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState(null);
  const [comboDragOver, setComboDragOver] = useState(false);
  const [comboForm, setComboForm] = useState({
    id: '', name: '', category: 'Asafoetida', category_id: 2,
    mrp: 0, price: 0, image: '', description: '', is_active: true,
    items: []
  });

  const resetComboForm = () => {
    setComboForm({
      id: 'yg-combo-' + Math.floor(1000 + Math.random() * 9000),
      name: '', category: 'Asafoetida', category_id: 2,
      mrp: 0, price: 0, image: '', description: '', is_active: true,
      items: []
    });
    setEditingCombo(null);
  };

  const openCreateComboModal = () => {
    resetComboForm();
    setIsComboModalOpen(true);
  };

  const openEditComboModal = (combo) => {
    setEditingCombo(combo);
    setComboForm({
      id: combo.id,
      name: combo.name || '',
      category: combo.category || 'Asafoetida',
      category_id: combo.category_id || 2,
      mrp: combo.mrp || 0,
      price: combo.price || combo.sale_price || 0,
      image: combo.image || '',
      description: combo.description || '',
      is_active: combo.is_active !== false,
      items: Array.isArray(combo.comboItems) ? combo.comboItems : []
    });
    setIsComboModalOpen(true);
  };

  const handleComboImageFile = async (file) => {
    if (!file) return;
    try {
      const res = await optimizeImageFile(file, 1000, 0.82);
      setComboForm(prev => ({ ...prev, image: res.dataUrl }));
    } catch (err) {
      console.error('Failed to optimize combo image:', err);
    }
  };

  const handleSaveCombo = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingCombo;

    const mrpVal = Math.max(0, floatval(comboForm.mrp));
    const priceVal = Math.max(0, floatval(comboForm.price));
    if (!comboForm.name.trim()) {
      alert('⚠️ Combo name is required.');
      return;
    }
    if (priceVal <= 0) {
      alert('⚠️ Combo price must be greater than ₹0.');
      return;
    }
    const cleanItems = (comboForm.items || []).filter(ci => ci.product_id);
    if (cleanItems.length === 0) {
      alert('⚠️ Add at least one product to this combo.');
      return;
    }
    const calcDiscount = mrpVal > priceVal ? Math.round(((mrpVal - priceVal) / mrpVal) * 100) : 0;

    const comboPayload = {
      id: comboForm.id || (isEdit ? editingCombo.id : 'yg-combo-' + Date.now()),
      name: comboForm.name,
      category: comboForm.category,
      category_id: comboForm.category_id,
      mrp: mrpVal,
      price: priceVal,
      sale_price: priceVal,
      discount: calcDiscount,
      image: comboForm.image || '/images/asafoetida_cake.webp',
      description: comboForm.description,
      isCombo: true,
      comboItems: cleanItems,
      is_active: comboForm.is_active
    };

    const res = await apiService.saveAdminProduct(token, comboPayload, isEdit);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save combo to the database.'}`);
      return;
    }

    const refreshed = await apiService.fetchAdminProducts(token);
    if (Array.isArray(refreshed)) {
      setProducts(refreshed);
      if (onUpdateProductsCatalog) onUpdateProductsCatalog(refreshed, true);
    }
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}

    setIsComboModalOpen(false);
    setEditingCombo(null);
  };

  // Categories power the product form's dropdown. Seeded with the site's
  // original fixed set so the form still works before the DB fetch resolves
  // (or while offline); the DB list (which includes anything the admin has
  // since added) replaces it as soon as it loads.
  const [categories, setCategories] = useState([
    { id: 2, name: 'Asafoetida' },
    { id: 1, name: 'Health Mix' },
    { id: 4, name: 'Benzoin' },
    { id: 3, name: 'Gluten Free' }
  ]);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    setIsSavingCategory(true);
    const token = adminUser?.token || 'token';
    const res = await apiService.createAdminCategory(token, { name });
    setIsSavingCategory(false);
    if (res && res.success) {
      const newCat = res.data;
      setCategories(prev => [...prev, newCat].sort((a, b) => a.name.localeCompare(b.name)));
      setProductForm(prev => ({ ...prev, category: newCat.name, category_id: newCat.id }));
      setNewCategoryName('');
      setIsAddingCategory(false);
    } else {
      alert(`⚠️ ${res?.message || 'Failed to create category.'}`);
    }
  };

  // Category Management Tab (full CRUD, separate from the product form's
  // inline quick-create above)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', image: '' });

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCategoryForm({ name: '', description: '', image: '' });
  };

  const openEditCategoryModal = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({ name: cat.name || '', description: cat.description || '', image: cat.image || '' });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingCategory;
    const res = isEdit
      ? await apiService.updateAdminCategory(token, { id: editingCategory.id, ...categoryForm })
      : await apiService.createAdminCategory(token, categoryForm);

    if (res.success) {
      const fetched = await apiService.fetchAdminCategories(token);
      if (Array.isArray(fetched)) setCategories(fetched);
      setIsCategoryModalOpen(false);
      resetCategoryForm();
    } else {
      alert(`⚠️ ${res.message || 'Failed to save category.'}`);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"? This only works if no active products use it.`)) return;
    const token = adminUser?.token || 'token';
    const res = await apiService.deleteAdminCategory(token, cat.id);
    if (res.success) {
      setCategories(prev => prev.filter(c => c.id !== cat.id));
    } else {
      alert(`⚠️ ${res.message || 'Failed to delete category.'}`);
    }
  };

  const loadAdminData = async () => {
    setLoading(true);
    const token = adminUser?.token || 'token';

    const fetchedStats = await apiService.fetchAdminStats(token);
    if (fetchedStats) setStats(fetchedStats);

    const fetchedProducts = await apiService.fetchAdminProducts(token);
    if (Array.isArray(fetchedProducts)) setProducts(fetchedProducts);

    const fetchedCategories = await apiService.fetchAdminCategories(token);
    if (Array.isArray(fetchedCategories)) setCategories(fetchedCategories);

    const fetchedOrders = await apiService.fetchAdminOrders(token);
    if (fetchedOrders) setOrders(fetchedOrders);

    const fetchedTickets = await apiService.fetchAdminTickets(token);
    if (Array.isArray(fetchedTickets)) setTickets(fetchedTickets);

    const fetchedInquiries = await apiService.fetchAdminInquiries(token, 'whitelabel');
    if (Array.isArray(fetchedInquiries)) setInquiries(fetchedInquiries);

    const fetchedContact = await apiService.fetchAdminInquiries(token, 'contact');
    if (Array.isArray(fetchedContact)) setContactMessages(fetchedContact);

    const fetchedSubs = await apiService.fetchNewsletterSubscribers(token);
    if (Array.isArray(fetchedSubs)) setSubscribers(fetchedSubs);

    const fetchedTestimonials = await apiService.fetchAdminTestimonials(token);
    if (Array.isArray(fetchedTestimonials)) setHomeReviews(fetchedTestimonials);

    const fetchedBlogs = await apiService.fetchAdminBlogs(token);
    if (Array.isArray(fetchedBlogs)) setAdminBlogs(fetchedBlogs);

    const fetchedReviews = await apiService.fetchAdminReviews(token);
    if (Array.isArray(fetchedReviews)) setReviews(fetchedReviews);

    const fetchedCustomers = await apiService.fetchAdminCustomers(token);
    if (Array.isArray(fetchedCustomers)) setCustomers(fetchedCustomers);

    const fetchedReferrals = await apiService.fetchAdminReferrals(token);
    if (Array.isArray(fetchedReferrals)) setReferrals(fetchedReferrals);

    const fetchedCoupons = await apiService.fetchAdminCoupons(token);
    if (Array.isArray(fetchedCoupons)) setCoupons(fetchedCoupons);

    const fetchedPhonePeSettings = await apiService.fetchPhonePeSettings(token);
    if (fetchedPhonePeSettings) setPhonePeSettings(fetchedPhonePeSettings);

    const fetchedPincodes = await apiService.fetchAdminPincodes(token);
    if (Array.isArray(fetchedPincodes)) setPincodes(fetchedPincodes);

    const kbText = await apiService.fetchChatbotKnowledge();
    if (kbText) setKnowledgeText(kbText);

    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  useEffect(() => {
    if (!isSuperAdmin) return;
    (async () => {
      const token = adminUser?.token || 'token';
      const fetched = await apiService.fetchOfficers(token);
      if (Array.isArray(fetched)) setOfficers(fetched);
      const rewards = await apiService.fetchRewardsSettings(token);
      if (rewards) setRewardsSettingsForm(rewards);
    })();
  }, [isSuperAdmin]);

  const [rewardsSettingsForm, setRewardsSettingsForm] = useState({
    points_per_blog: 50, points_redeem_rate: 1, points_max_redeem_percent: 20, points_min_redeem_threshold: 100
  });
  const [rewardsSettingsSaved, setRewardsSettingsSaved] = useState(false);

  const handleSaveRewardsSettings = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const res = await apiService.saveRewardsSettings(token, rewardsSettingsForm);
    if (res.success) {
      setRewardsSettingsSaved(true);
      setTimeout(() => setRewardsSettingsSaved(false), 2500);
    } else {
      alert(`⚠️ ${res.message || 'Failed to save rewards settings.'}`);
    }
  };

  const resetOfficerForm = () => {
    setEditingOfficer(null);
    setOfficerForm({
      username: '', email: '', password: '', name: '', is_active: true,
      permissions: OFFICER_SECTIONS.reduce((acc, s) => ({ ...acc, [s]: { can_access: false, own_only: false } }), {})
    });
  };

  const openEditOfficerModal = (officer) => {
    setEditingOfficer(officer);
    const permMap = OFFICER_SECTIONS.reduce((acc, s) => ({ ...acc, [s]: { can_access: false, own_only: false } }), {});
    (officer.permissions || []).forEach(p => {
      if (permMap[p.section]) {
        permMap[p.section] = { can_access: !!Number(p.can_access), own_only: !!Number(p.own_only) };
      }
    });
    setOfficerForm({
      username: officer.username, email: officer.email, password: '', name: officer.name,
      is_active: !!Number(officer.is_active), permissions: permMap
    });
    setIsOfficerModalOpen(true);
  };

  const handleSaveOfficer = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingOfficer;
    const permissionsPayload = OFFICER_SECTIONS.map(s => ({
      section: s,
      can_access: officerForm.permissions[s].can_access,
      own_only: officerForm.permissions[s].own_only
    }));

    const payload = isEdit
      ? { id: editingOfficer.id, name: officerForm.name, email: officerForm.email, is_active: officerForm.is_active, password: officerForm.password || undefined, permissions: permissionsPayload }
      : { username: officerForm.username, email: officerForm.email, password: officerForm.password, name: officerForm.name, permissions: permissionsPayload };

    const res = await apiService.saveOfficer(token, payload, isEdit);
    if (res.success) {
      const fetched = await apiService.fetchOfficers(token);
      if (Array.isArray(fetched)) setOfficers(fetched);
      setIsOfficerModalOpen(false);
      resetOfficerForm();
    } else {
      alert(`⚠️ ${res.message || 'Failed to save officer account.'}`);
    }
  };

  const handleDeleteOfficer = async (officerId) => {
    if (!window.confirm('Delete this officer account? This cannot be undone.')) return;
    const token = adminUser?.token || 'token';
    const res = await apiService.deleteOfficer(token, officerId);
    if (res.success) {
      setOfficers(prev => prev.filter(o => o.id !== officerId));
    } else {
      alert(`⚠️ ${res.message || 'Failed to delete officer account.'}`);
    }
  };

  const handleImageFileDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer ? e.dataTransfer.files : e.target.files;
    if (files && files[0]) {
      const file = files[0];
      try {
        const res = await optimizeImageFile(file, 1000, 0.82);
        setProductForm(prev => ({
          ...prev,
          image: res.dataUrl
        }));
      } catch (err) {
        console.error('Failed to optimize uploaded photo:', err);
      }
    }
  };

  const openAddProductModal = () => {
    setEditingProduct(null);
    setProductForm({
      id: 'yg-' + Math.floor(100 + Math.random() * 900),
      name: '',
      category: 'Asafoetida',
      category_id: 2,
      mrp: 180,
      price: 165,
      sale_price: 165,
      discount: 8,
      rating: 5.0,
      reviewsCount: 1,
      available: 100,
      sold: 0,
      badge: 'New SKU',
      image: '/images/asafoetida_cake.webp',
      galleryList: ['/images/asafoetida_cake.webp', '/images/hing_powder.webp', '', '', '', ''],
      description: 'Handcrafted premium Asafoetida resin block formulated for rich aroma and authentic culinary excellence.',
      isCombo: false,
      is_hot_selling: true,
      is_active: true,
      spec_speciality: '100% Natural, No Additives',
      spec_weight: '100g',
      spec_ingredientType: 'Vegetarian',
      spec_brand: 'Y.G® Authentic',
      spec_form: 'Cake',
      spec_ageRange: 'All Ages',
      spec_netQuantity: '100g',
      spec_countryOfOrigin: 'India',
      variants: [
        { id: 'v1', name: '100g Jar', mrp: 185, price: 165, stock: 50, sku: 'yg-v-100' },
        { id: 'v2', name: '250g Container', mrp: 420, price: 380, stock: 30, sku: 'yg-v-250' }
      ]
    });
    setIsProductModalOpen(true);
  };

  // Shared by both drag-and-drop and click-to-browse for a gallery slot —
  // images are uploaded as files only (no URL paste), matching how the
  // video field below works.
  const applyGalleryFile = async (file, slotIdx) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const res = await optimizeImageFile(file, 1000, 0.82);
      setProductForm(prev => {
        const newArr = [...(prev.galleryList || ['', '', '', '', '', ''])];
        newArr[slotIdx] = res.dataUrl;
        return { ...prev, galleryList: newArr, image: newArr[0] || prev.image };
      });
    } catch (err) {
      console.error('Failed to optimize product photo:', err);
    }
  };

  const applyVideoFile = (file) => {
    setVideoUploadError('');
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setVideoUploadError('Please drop a video file (MP4, WebM, MOV, etc.).');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setVideoUploadError(`That video is ${(file.size / (1024 * 1024)).toFixed(1)}MB — please use a file under ${MAX_VIDEO_BYTES / (1024 * 1024)}MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProductForm(prev => ({ ...prev, video_url: reader.result }));
    };
    reader.onerror = () => {
      setVideoUploadError('Failed to read that video file — please try again.');
    };
    reader.readAsDataURL(file);
  };

  const openEditProductModal = (product) => {
    setEditingProduct(product);
    const specs = product.specifications || {};
    let existingGallery = [];
    if (Array.isArray(product.galleryImages)) {
      existingGallery = [...product.galleryImages];
    } else if (typeof product.galleryImages === 'string') {
      existingGallery = product.galleryImages.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (existingGallery.length === 0 && product.image) {
      existingGallery = [product.image];
    }
    // Ensure array of exactly 6 slots
    while (existingGallery.length < 6) existingGallery.push('');
    existingGallery = existingGallery.slice(0, 6);

    let existingVariants = [];
    if (Array.isArray(product.variants)) {
      existingVariants = product.variants.map((v, i) => ({
        id: v.id || `v-${i + 1}`,
        name: v.name || '',
        mrp: v.mrp || 0,
        price: v.price || v.sale_price || 0,
        stock: v.stock !== undefined ? v.stock : (v.stock_quantity || 50),
        sku: v.sku || '',
        points: v.points || 0
      }));
    }

    setProductForm({
      id: product.id,
      name: product.name,
      category: product.category || 'Asafoetida',
      category_id: product.category_id || 2,
      mrp: product.mrp || 0,
      price: product.price || product.sale_price || 0,
      sale_price: product.price || product.sale_price || 0,
      points_value: product.points_value || 0,
      discount: product.discount || product.discount_percent || 0,
      rating: product.rating || 5.0,
      reviewsCount: product.reviewsCount || product.reviews_count || 10,
      available: product.available || product.stock_quantity || 100,
      sold: product.sold || product.sold_quantity || 0,
      badge: product.badge || '',
      image: product.image || '/images/asafoetida_cake.webp',
      galleryList: existingGallery,
      video_url: product.video_url || '',
      description: product.description || '',
      isCombo: !!product.isCombo,
      comboItems: Array.isArray(product.comboItems) ? product.comboItems : [],
      is_hot_selling: !!product.is_hot_selling,
      is_active: product.is_active !== undefined ? !!product.is_active : true,
      spec_speciality: specs.speciality || '100% Natural',
      spec_weight: specs.weight || '100g',
      spec_ingredientType: specs.ingredientType || '100% Vegetarian',
      spec_brand: specs.brand || 'Y.G® Authentic',
      spec_form: specs.form || 'Cake',
      spec_ageRange: specs.ageRange || 'Adult / Family',
      spec_netQuantity: specs.netQuantity || '100g',
      spec_countryOfOrigin: specs.countryOfOrigin || 'India',
      variants: existingVariants
    });
    setIsProductModalOpen(true);
  };

  const floatval = (val) => isNaN(parseFloat(val)) ? 0 : parseFloat(val);
  const intval = (val) => isNaN(parseInt(val, 10)) ? 0 : parseInt(val, 10);

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingProduct;

    const mrpVal = Math.max(0, floatval(productForm.mrp));
    const priceVal = Math.max(0, floatval(productForm.price));
    if (priceVal <= 0) {
      alert('⚠️ Sale price must be greater than ₹0.');
      return;
    }
    const calcDiscount = mrpVal > priceVal ? Math.round(((mrpVal - priceVal) / mrpVal) * 100) : 0;

    const validGallery = (productForm.galleryList || []).filter(Boolean).slice(0, 6);
    const primaryImg = validGallery[0] || productForm.image || '/images/asafoetida_cake.webp';

    const cleanVariants = (productForm.variants || [])
      .filter(v => v.name && v.name.trim() !== '')
      .map((v, idx) => ({
        id: v.id || `v-${idx + 1}`,
        name: v.name.trim(),
        mrp: floatval(v.mrp),
        price: floatval(v.price),
        sale_price: floatval(v.price),
        stock: intval(v.stock),
        sku: v.sku ? v.sku.trim() : `${productForm.id}-v${idx + 1}`,
        points: intval(v.points || 0)
      }));

    const updatedProductObj = {
      id: productForm.id || (isEdit ? editingProduct.id : 'yg-' + Date.now()),
      name: productForm.name,
      category: productForm.category,
      category_id: productForm.category_id,
      mrp: mrpVal,
      price: priceVal,
      sale_price: priceVal,
      points_value: intval(productForm.points_value),
      discount: calcDiscount,
      rating: floatval(productForm.rating),
      reviewsCount: intval(productForm.reviewsCount),
      available: intval(productForm.available),
      stock_quantity: intval(productForm.available),
      sold: intval(productForm.sold),
      sold_quantity: intval(productForm.sold),
      badge: productForm.badge,
      image: primaryImg,
      galleryImages: validGallery,
      video_url: productForm.video_url ? productForm.video_url.trim() : '',
      description: productForm.description,
      isCombo: productForm.isCombo,
      comboItems: productForm.isCombo ? (productForm.comboItems || []).filter(ci => ci.product_id) : [],
      is_hot_selling: productForm.is_hot_selling,
      is_active: productForm.is_active,
      variants: cleanVariants,
      specifications: {
        speciality: productForm.spec_speciality,
        weight: productForm.spec_weight,
        ingredientType: productForm.spec_ingredientType,
        brand: productForm.spec_brand,
        form: productForm.spec_form,
        ageRange: productForm.spec_ageRange,
        netQuantity: productForm.spec_netQuantity,
        countryOfOrigin: productForm.spec_countryOfOrigin
      }
    };

    // The database (via apiService.saveAdminProduct below) is the source of
    // truth — this just keeps the in-memory table in sync with no
    // localStorage write, which used to throw a false "saved in memory"
    // quota error on products with large images even when the real save
    // succeeded, and wrote to a key App.jsx deletes on every load anyway.
    setProducts(prev => {
      if (isEdit) {
        return prev.map(p => p.id === editingProduct.id ? updatedProductObj : p);
      }
      return [updatedProductObj, ...prev];
    });

    if (onUpdateProductsCatalog) {
      onUpdateProductsCatalog(updatedProductObj, isEdit);
    }

    const res = await apiService.saveAdminProduct(token, updatedProductObj, isEdit);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save product to the database.'}`);
    }
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}

    setIsProductModalOpen(false);
    setEditingProduct(null);
  };

  const handleDeleteProduct = async (productId, productName) => {
    if (window.confirm(`Are you sure you want to delete "${productName}" (ID: ${productId}) from the catalog? This will remove it from the storefront.`)) {
      const token = adminUser?.token || 'token';
      const res = await apiService.deleteAdminProduct(token, productId);
      if (!res.success) {
        alert(`⚠️ ${res.message || 'Failed to delete product from the database.'}`);
        return;
      }

      const updatedList = products.filter(p => String(p.id) !== String(productId));
      setProducts(updatedList);

      if (onUpdateProductsCatalog) {
        onUpdateProductsCatalog({ id: productId }, false, true);
      }
      window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
    }
  };

  const handleRestoreDefaultProducts = async () => {
    // This writes real rows to the live database (upserting each factory
    // default product by its SKU — it does not delete any other product
    // you've added), so it needs a stronger confirmation than a plain OK/Cancel.
    const typed = window.prompt(
      `This will reset all ${PRODUCTS_DATA.length} factory-default Y.G products in the database back to their original name/price/description/specs. Products you've added yourself are not touched or removed.\n\nType RESTORE to confirm:`
    );
    if (typed !== 'RESTORE') return;

    const token = adminUser?.token || 'token';
    let failCount = 0;

    for (const p of PRODUCTS_DATA) {
      const catMatch = categories.find(c => c.name === p.category);
      const existing = products.find(existing => existing.sku === p.id || existing.id === p.id);
      const payload = {
        id: p.id,
        sku: p.id,
        name: p.name,
        category: p.category,
        category_id: catMatch ? catMatch.id : 2,
        mrp: p.mrp,
        price: p.price,
        sale_price: p.price,
        discount: p.discount,
        available: p.available,
        stock_quantity: p.available,
        sold: p.sold,
        sold_quantity: p.sold,
        badge: p.badge,
        image: p.image,
        galleryImages: p.galleryImages,
        description: p.description,
        isCombo: !!p.isCombo,
        is_active: true,
        variants: p.variants,
        specifications: p.specifications
      };
      const res = await apiService.saveAdminProduct(token, payload, !!existing);
      if (!res.success) failCount++;
    }

    const refreshed = await apiService.fetchAdminProducts(token);
    if (Array.isArray(refreshed)) setProducts(refreshed);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}

    if (failCount > 0) {
      alert(`⚠️ Restored with ${failCount} of ${PRODUCTS_DATA.length} default products failing to save. Check your connection and try again.`);
    } else {
      alert(`✅ ${PRODUCTS_DATA.length} factory-default products restored in the database.`);
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const token = adminUser?.token || 'token';
    const res = await apiService.updateOrderStatus(token, orderId, newStatus);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save order status to the database.'}`);
      return;
    }
    const updated = orders.map(o => String(o.id) === String(orderId) ? { ...o, order_status: newStatus } : o);
    setOrders(updated);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
  };

  const handleUpdateInquiryStatus = async (inquiryId, newStatus, newNotes = null) => {
    const token = adminUser?.token || 'token';
    const noteText = newNotes !== null ? newNotes : inquiryAdminNotes;

    const res = await apiService.updateInquiryStatus(token, inquiryId, newStatus, 'whitelabel', noteText);
    setSelectedInquiry(null);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save inquiry status to the database.'}`);
      return;
    }

    const updated = inquiries.map(i =>
      String(i.id) === String(inquiryId)
        ? { ...i, status: newStatus, notes: noteText }
        : i
    );
    setInquiries(updated);
    if (onSyncInquiries) onSyncInquiries(updated);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
  };

  const handleMarkContactMessageRead = async (id) => {
    const token = adminUser?.token || 'token';
    const res = await apiService.updateInquiryStatus(token, id, 'read', 'contact');
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to update this message.'}`);
      return;
    }
    setContactMessages(prev => prev.map(m => String(m.id) === String(id) ? { ...m, status: 'read' } : m));
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setCouponFormError('');
    const discountAmount = parseFloat(couponForm.discount_amount);
    if (!discountAmount || discountAmount <= 0) {
      setCouponFormError('Enter a discount amount greater than 0.');
      return;
    }
    setIsSavingCoupon(true);
    const token = adminUser?.token || 'token';
    const res = await apiService.createAdminCoupon(token, {
      code: couponForm.code.trim(),
      discount_amount: discountAmount
    });
    setIsSavingCoupon(false);
    if (!res.success) {
      setCouponFormError(res.message || 'Failed to create coupon.');
      return;
    }
    setCoupons(prev => [{ ...res.data, used_by_order_number: null }, ...prev]);
    setCouponForm({ code: '', discount_amount: '' });
  };

  const handleDisableCoupon = async (id) => {
    const token = adminUser?.token || 'token';
    const res = await apiService.disableAdminCoupon(token, id);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to disable coupon.'}`);
      return;
    }
    setCoupons(prev => prev.map(c => c.id === id ? { ...c, status: 'disabled' } : c));
  };

  const handleDeleteCoupon = async (id) => {
    if (!confirm('Delete this coupon permanently?')) return;
    const token = adminUser?.token || 'token';
    const res = await apiService.deleteAdminCoupon(token, id);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to delete coupon.'}`);
      return;
    }
    setCoupons(prev => prev.filter(c => c.id !== id));
  };

  const handleSavePhonePeSettings = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const res = await apiService.savePhonePeSettings(token, phonePeSettings);
    if (res.success) {
      setPhonePeSaveSuccess(true);
      setTimeout(() => setPhonePeSaveSuccess(false), 3000);
    } else {
      alert(`⚠️ ${res.message || 'Failed to save PhonePe settings to the database.'}`);
    }
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingCustomer;
    const payload = isEdit ? { ...customerForm, id: editingCustomer.id } : customerForm;

    const res = await apiService.saveAdminCustomer(token, payload, isEdit);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save customer to the database.'}`);
      return;
    }

    let updated;
    if (isEdit) {
      updated = customers.map(c => c.id === editingCustomer.id ? { ...c, ...customerForm } : c);
    } else {
      const newId = res.data?.id || Date.now();
      updated = [{ id: newId, ...customerForm, total_orders: 0, total_spent: 0, created_at: new Date().toISOString().split('T')[0] }, ...customers];
    }
    setCustomers(updated);
    if (onSyncCustomers) onSyncCustomers(updated);
    setIsCustomerModalOpen(false);
    setEditingCustomer(null);
  };

  const handleToggleCustomerStatus = async (customerId) => {
    const token = adminUser?.token || 'token';
    const target = customers.find(c => c.id === customerId);
    if (!target) return;
    const newStatus = target.status === 'active' ? 'suspended' : 'active';

    const res = await apiService.saveAdminCustomer(token, { ...target, id: customerId, status: newStatus }, true);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save customer status to the database.'}`);
      return;
    }

    const updated = customers.map(c => c.id === customerId ? { ...c, status: newStatus } : c);
    setCustomers(updated);
    if (onSyncCustomers) onSyncCustomers(updated);
  };

  const handleDeleteCustomer = async (customerId) => {
    if (confirm('Are you sure you want to remove this customer record?')) {
      const token = adminUser?.token || 'token';
      const res = await apiService.deleteAdminCustomer(token, customerId);
      if (!res.success) {
        alert(`⚠️ ${res.message || 'Failed to delete customer from the database.'}`);
        return;
      }

      const updated = customers.filter(c => String(c.id) !== String(customerId));
      setCustomers(updated);
      if (onSyncCustomers) onSyncCustomers(updated);
    }
  };

  const handleToggleReviewStatus = async (reviewId, isApproved) => {
    const token = adminUser?.token || 'token';
    const res = await apiService.setReviewApproval(token, reviewId, isApproved);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save review status to the database.'}`);
      return;
    }
    const updated = reviews.map(r => String(r.id) === String(reviewId) ? { ...r, is_approved: isApproved ? 1 : 0 } : r);
    setReviews(updated);
    if (onSyncReviews) onSyncReviews(updated);
  };

  const handleDeleteReview = async (reviewId) => {
    if (confirm('Delete this product review?')) {
      const token = adminUser?.token || 'token';
      const res = await apiService.deleteAdminReview(token, reviewId);
      if (!res.success) {
        alert(`⚠️ ${res.message || 'Failed to delete review from the database.'}`);
        return;
      }
      const updated = reviews.filter(r => String(r.id) !== String(reviewId));
      setReviews(updated);
      if (onSyncReviews) onSyncReviews(updated);
    }
  };

  const handleSaveNewReview = async (e) => {
    e.preventDefault();
    const prod = products.find(p => p.id === reviewForm.product_id);

    const res = await apiService.createAdminReview({
      product_id: reviewForm.product_id,
      customer_name: reviewForm.customer_name,
      rating: intval(reviewForm.rating),
      comment: reviewForm.comment
    });
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save review to the database.'}`);
    }

    const newRev = {
      id: (res.success && res.data?.review_id) ? res.data.review_id : Date.now(),
      product_id: reviewForm.product_id,
      product_name: prod ? prod.name : 'Asafoetida Product',
      customer_name: reviewForm.customer_name,
      rating: intval(reviewForm.rating),
      comment: reviewForm.comment,
      is_approved: 1,
      created_at: new Date().toISOString().split('T')[0]
    };
    const updated = [newRev, ...reviews];
    setReviews(updated);
    if (onSyncReviews) onSyncReviews(updated);
    setIsAddReviewModalOpen(false);
    setReviewForm({ product_id: 'yg-hm-500', customer_name: '', rating: 5, comment: '' });
  };

  const openAddHomeReviewModal = () => {
    setEditingHomeReview(null);
    setHomeReviewForm({
      name: '',
      location: 'Verified Customer',
      rating: 5,
      comment: '',
      is_active: true
    });
    setIsHomeReviewModalOpen(true);
  };

  const openEditHomeReviewModal = (item) => {
    setEditingHomeReview(item);
    setHomeReviewForm({
      name: item.name || '',
      location: item.location || 'Verified Customer',
      rating: item.rating || 5,
      comment: item.comment || '',
      is_active: item.is_active !== false
    });
    setIsHomeReviewModalOpen(true);
  };

  const handleSaveHomeReview = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingHomeReview;
    const payload = {
      id: isEdit ? editingHomeReview.id : undefined,
      name: homeReviewForm.name,
      location: homeReviewForm.location || 'Verified Customer',
      rating: Number(homeReviewForm.rating),
      comment: homeReviewForm.comment,
      is_active: homeReviewForm.is_active
    };

    const res = await apiService.saveAdminTestimonial(token, payload, isEdit);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save testimonial to the database.'}`);
      return;
    }

    let finalList;
    if (isEdit) {
      finalList = homeReviews.map(r => r.id === editingHomeReview.id ? { ...r, ...payload } : r);
    } else {
      finalList = [{ ...payload, id: res.data?.id || Date.now(), created_at: new Date().toISOString().split('T')[0] }, ...homeReviews];
    }

    setHomeReviews(finalList);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
    setIsHomeReviewModalOpen(false);
    setEditingHomeReview(null);
  };

  const handleDeleteHomeReview = async (id) => {
    if (window.confirm('Are you sure you want to delete this homepage review?')) {
      const token = adminUser?.token || 'token';
      const res = await apiService.deleteAdminTestimonial(token, id);
      if (!res.success) {
        alert(`⚠️ ${res.message || 'Failed to delete testimonial from the database.'}`);
        return;
      }
      const filtered = homeReviews.filter(r => String(r.id) !== String(id));
      setHomeReviews(filtered);
      window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
    }
  };

  const handleToggleHomeReviewActive = async (id) => {
    const token = adminUser?.token || 'token';
    const target = homeReviews.find(r => r.id === id);
    if (!target) return;
    const newActive = target.is_active === false;

    const res = await apiService.saveAdminTestimonial(token, { ...target, id, is_active: newActive }, true);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save testimonial status to the database.'}`);
      return;
    }

    const updated = homeReviews.map(r => r.id === id ? { ...r, is_active: newActive } : r);
    setHomeReviews(updated);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
  };

  // Blog Management Handlers
  const openAddBlogModal = () => {
    setEditingBlog(null);
    setBlogForm({
      title: '',
      author: 'Mayil Agro Culinary Team',
      category: 'Wellness & Health',
      image: '/images/asafoetida_cake.webp',
      excerpt: '',
      content: '',
      is_published: true
    });
    setIsBlogModalOpen(true);
  };

  const openEditBlogModal = (item) => {
    setEditingBlog(item);
    setBlogForm({
      title: item.title || '',
      author: item.author || 'Mayil Agro Culinary Team',
      category: item.category || 'Wellness & Health',
      image: item.image || '/images/asafoetida_cake.webp',
      excerpt: item.excerpt || '',
      content: item.content || '',
      is_published: item.is_published !== false
    });
    setIsBlogModalOpen(true);
  };

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const isEdit = !!editingBlog;
    let finalList;
    const slug = blogForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const blogPayload = {
      id: isEdit ? editingBlog.id : undefined,
      title: blogForm.title,
      slug,
      author: blogForm.author || 'Mayil Agro Culinary Team',
      category: blogForm.category || 'Wellness & Health',
      image: blogForm.image || '/images/asafoetida_cake.webp',
      excerpt: blogForm.excerpt,
      content: blogForm.content,
      is_published: blogForm.is_published
    };

    const res = await apiService.saveAdminBlog(token, blogPayload, isEdit);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save blog post to the database.'}`);
      return;
    }

    if (isEdit) {
      finalList = adminBlogs.map(b => b.id === editingBlog.id ? { ...b, ...blogPayload } : b);
    } else {
      const newBlog = {
        ...blogPayload,
        id: res.data?.id || Date.now(),
        created_at: new Date().toISOString().split('T')[0]
      };
      finalList = [newBlog, ...adminBlogs];
    }

    setAdminBlogs(finalList);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
    setIsBlogModalOpen(false);
    setEditingBlog(null);
  };

  const handleDeleteBlog = async (id) => {
    if (window.confirm('Are you sure you want to delete this blog post?')) {
      const token = adminUser?.token || 'token';
      const res = await apiService.deleteAdminBlog(token, id);
      if (!res.success) {
        alert(`⚠️ ${res.message || 'Failed to delete blog post from the database.'}`);
        return;
      }
      const filtered = adminBlogs.filter(b => String(b.id) !== String(id));
      setAdminBlogs(filtered);
      window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
    }
  };

  const handleModerateBlog = async (id, decision) => {
    const token = adminUser?.token || 'token';
    const res = await apiService.moderateBlog(token, id, decision);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to moderate this blog post.'}`);
      return;
    }
    setAdminBlogs(prev => prev.map(b => String(b.id) === String(id)
      ? { ...b, status: decision === 'approve' ? 'approved' : 'rejected', is_published: decision === 'approve' ? 1 : 0 }
      : b
    ));
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
  };

  // Pincodes Management Handlers
  const openAddPincodeModal = () => {
    setEditingPincode(null);
    setPincodeForm({
      pincode: '',
      city: '',
      state: 'Tamil Nadu',
      is_serviceable: true,
      delivery_days: 3,
      shipping_fee: 0
    });
    setIsPincodeModalOpen(true);
  };

  const openEditPincodeModal = (item) => {
    setEditingPincode(item);
    setPincodeForm({
      pincode: item.pincode || '',
      city: item.city || '',
      state: item.state || 'Tamil Nadu',
      is_serviceable: Number(item.is_serviceable) === 1 || item.is_serviceable === true,
      delivery_days: item.delivery_days || 3,
      shipping_fee: item.shipping_fee || 0
    });
    setIsPincodeModalOpen(true);
  };

  const handleSavePincode = async (e) => {
    e.preventDefault();
    const token = adminUser?.token || 'token';
    const cleanPin = String(pincodeForm.pincode).trim();
    if (!cleanPin || cleanPin.length !== 6) {
      alert('Please enter a valid 6-digit Indian Pincode');
      return;
    }

    const updatedObj = {
      id: editingPincode ? editingPincode.id : Date.now(),
      pincode: cleanPin,
      city: pincodeForm.city.trim(),
      state: pincodeForm.state.trim() || 'Tamil Nadu',
      is_serviceable: pincodeForm.is_serviceable ? 1 : 0,
      delivery_days: intval(pincodeForm.delivery_days),
      shipping_fee: floatval(pincodeForm.shipping_fee)
    };

    const res = await apiService.saveAdminPincode(token, updatedObj, !!editingPincode);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save pincode to the database.'}`);
      return;
    }

    let finalList;
    if (editingPincode) {
      finalList = pincodes.map(p => p.id === editingPincode.id ? updatedObj : p);
    } else {
      finalList = [updatedObj, ...pincodes];
    }
    setPincodes(finalList);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}

    setIsPincodeModalOpen(false);
    setEditingPincode(null);
  };

  const handleTogglePincodeStatus = async (id) => {
    const token = adminUser?.token || 'token';
    const target = pincodes.find(p => p.id === id);
    if (!target) return;
    const newServ = !(Number(target.is_serviceable) === 1 || target.is_serviceable === true);

    const res = await apiService.saveAdminPincode(token, { ...target, is_serviceable: newServ ? 1 : 0 }, true);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save pincode status to the database.'}`);
      return;
    }

    const updatedList = pincodes.map(p => p.id === id ? { ...p, is_serviceable: newServ ? 1 : 0 } : p);
    setPincodes(updatedList);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
  };

  const handleDeletePincode = async (id, pincodeNum) => {
    if (window.confirm(`Are you sure you want to delete pincode ${pincodeNum} from delivery rules?`)) {
      const token = adminUser?.token || 'token';
      const res = await apiService.deleteAdminPincode(token, id);
      if (!res.success) {
        alert(`⚠️ ${res.message || 'Failed to delete pincode from the database.'}`);
        return;
      }
      const updatedList = pincodes.filter(p => String(p.id) !== String(id));
      setPincodes(updatedList);
      window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
    }
  };

  const handleRestoreDefaultPincodes = async () => {
    // Writes real rows to the live database (upserted by pincode number, so
    // any other pincodes you've added stay untouched) — stronger
    // confirmation than a plain OK/Cancel given it's a real DB write.
    const typed = window.prompt(
      `This will reset the ${DEFAULT_PINCODES.length} standard default Indian metro/regional pincodes in the database back to their original serviceability/delivery-day/fee values. Other pincodes you've added are not touched.\n\nType RESTORE to confirm:`
    );
    if (typed !== 'RESTORE') return;

    const token = adminUser?.token || 'token';
    let failCount = 0;

    for (const p of DEFAULT_PINCODES) {
      const res = await apiService.saveAdminPincode(token, {
        pincode: p.pincode,
        city: p.city,
        state: p.state,
        is_serviceable: p.is_serviceable,
        delivery_days: p.delivery_days,
        shipping_fee: p.shipping_fee
      });
      if (!res.success) failCount++;
    }

    const refreshed = await apiService.fetchAdminPincodes(token);
    if (Array.isArray(refreshed)) setPincodes(refreshed);
    window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}

    if (failCount > 0) {
      alert(`⚠️ Restored with ${failCount} of ${DEFAULT_PINCODES.length} default pincodes failing to save. Check your connection and try again.`);
    } else {
      alert(`✅ ${DEFAULT_PINCODES.length} default pincodes restored in the database.`);
    }
  };

  const handleSaveKnowledgeText = async () => {
    const res = await apiService.updateChatbotKnowledge(knowledgeText);
    if (!res.success) {
      alert(`⚠️ ${res.message || 'Failed to save knowledge base text.'}`);
      return;
    }
    alert('✅ Chatbot Knowledge Base Text Document (knowledge_base.txt) updated!');
  };

  const handleTestChatbotQuery = (e) => {
    e.preventDefault();
    if (!chatbotTestQuery.trim()) return;

    const userQuery = chatbotTestQuery.trim();
    const qUpper = userQuery.toUpperCase();
    const userWords = qUpper.split(/[^A-Z0-9]+/).filter(w => w.length >= 2);
    const lines = knowledgeText.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    
    let bestMatchAnswer = null;
    let maxScore = 0;

    for (const line of lines) {
      const match = line.match(/^([^:]+):\s*"([^"]+)"/i) || line.match(/^([^:]+):\s*(.+)$/i);
      if (match) {
        const keywordsStr = match[1].toUpperCase();
        const answerText = match[2].trim();

        let score = 0;
        for (const word of userWords) {
          if (keywordsStr.includes(word)) score += 3;
          else if (answerText.toUpperCase().includes(word)) score += 1;
        }

        if (score > maxScore) {
          maxScore = score;
          bestMatchAnswer = answerText;
        }
      }
    }

    const reply = bestMatchAnswer 
      ? `Based on Y.G® Knowledge Base: "${bestMatchAnswer}"`
      : `Based on Y.G® Knowledge Base: We offer pure Asafoetida (Hing), Health Mix, and Sambrani. Free delivery on orders over ₹499.`;

    setChatbotTestLogs(prev => [
      ...prev,
      { sender: 'user', text: userQuery },
      { sender: 'bot', text: reply }
    ]);
    setChatbotTestQuery('');
  };

  const handleSendGmailQuotation = (inq) => {
    handleUpdateInquiryStatus(inq.id, 'Quotation Sent');

    const recipient = encodeURIComponent(inq.email || '');
    const subject = encodeURIComponent(`Y.G® Asafoetida & Health Mix Official B2B Quotation - ${inq.product_interest || 'Private Labeling'}`);
    const bodyText = `Dear ${inq.name || 'Valued Customer'},

Thank you for contacting Y.G® (Mayil Agro Foods) B2B Wholesale Division regarding your inquiry:
- Product Interest: ${inq.product_interest || 'Private Label Asafoetida'}
- Estimated Batch Quantity: ${inq.estimated_quantity || 'Bulk Order'}
- Enterprise / Business Name: ${inq.company_name || 'N/A'}

We are pleased to provide our official commercial catalog and bulk pricing quotation:

==================================================
Y.G® OFFICIAL COMMERCIAL QUOTATION:
1. Y.G® Asafoetida Cake (Pure Solid Hing Block) - ₹1,450 / kg (50kg Bulk Batch)
2. Y.G® Asafoetida Powder (Gold Quality Jar) - ₹1,200 / kg (50kg Bulk Batch)
3. Y.G® Traditional Multigrain Health Mix - ₹320 / kg (Private Label Included)
==================================================

Packaging Specifications: 50g, 100g, 200g, 500g Glass Jars, Tins & Pouch packs.
FSSAI License No: 12423026000934
GSTIN: 33AAAAM1234A1Z5

Please reply to this email or call our B2B Export Hotline (+91 72006 22221) to confirm your proforma invoice and sample dispatch.

Warm regards,
Wholesale & B2B Division
Y.G® Asafoetida (Mayil Agro Foods Since 1932)
Tirunelveli, Tamil Nadu, India`;

    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${recipient}&su=${subject}&body=${encodeURIComponent(bodyText)}`;
    window.open(gmailUrl, '_blank');
  };

  // Filtered Reviews & Inquiries
  const filteredReviews = reviews.filter(r => {
    if (reviewFilter === 'approved') return r.is_approved === 1;
    if (reviewFilter === 'pending') return r.is_approved === 0;
    if (reviewFilter === 'cancelled') return r.is_approved === -1;
    return true;
  });

  const filteredInquiries = inquiries.filter(i => {
    if (inquiryFilter === 'all') return true;
    return i.status === inquiryFilter;
  });

  const calculatedTotalSales = Array.isArray(orders)
    ? orders.reduce((sum, o) => sum + (parseFloat(o.total_amount || o.total || o.price || o.grandTotal || 0) || 0), 0)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex font-sans antialiased">
      {/* Light Theme Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-sm">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-amber-600 to-amber-500 text-white rounded-xl flex items-center justify-center font-black shadow-md shadow-amber-500/20">
            <Shield size={22} />
          </div>
          <div>
            <h1 className="font-black text-slate-900 text-sm">Y.G Admin Portal</h1>
            <p className="text-[10px] text-amber-700 font-extrabold uppercase tracking-wider">Mayil Agro Foods</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'dashboard' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard Overview</span>
          </button>

          {hasTabAccess('products') && (
          <button
            onClick={() => setActiveTab('products')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'products' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShoppingBag size={18} />
            <span>Products Catalog ({products.length})</span>
          </button>
          )}

          {hasTabAccess('products') && (
          <button
            onClick={() => setActiveTab('combos')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'combos' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Package size={18} />
            <span>Combo Packs ({products.filter(p => p.isCombo).length})</span>
          </button>
          )}

          {hasTabAccess('categories') && (
          <button
            onClick={() => setActiveTab('categories')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'categories' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers size={18} />
            <span>Categories ({categories.length})</span>
          </button>
          )}

          {hasTabAccess('blogs') && (
          <button
            onClick={() => setActiveTab('blogs')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'blogs' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BookOpen size={18} />
            <span>Blog Articles ({adminBlogs.length})</span>
          </button>
          )}

          {hasTabAccess('orders') && (
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'orders' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ShoppingCart size={18} />
            <span>Customer Orders</span>
          </button>
          )}

          {hasTabAccess('tickets') && (
          <button
            onClick={() => setActiveTab('tickets')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'tickets' ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <div className="flex items-center gap-3">
              <RotateCcw size={18} />
              <span>Return & Damage Requests</span>
            </div>
            {tickets.filter(t => t.status === 'Pending Manual Verification').length > 0 && (
              <span className="bg-rose-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse shadow-sm">
                {tickets.filter(t => t.status === 'Pending Manual Verification').length}
              </span>
            )}
          </button>
          )}

          {hasTabAccess('inquiries') && (
          <button
            onClick={() => setActiveTab('inquiries')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'inquiries' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <MessageSquare size={18} />
            <span>B2B Catalog & Quotation</span>
          </button>
          )}

          {hasTabAccess('reviews') && (
          <button
            onClick={() => setActiveTab('reviews')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'reviews' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Star size={18} />
            <span>Product Reviews</span>
          </button>
          )}

          {hasTabAccess('pincodes') && (
          <button
            onClick={() => setActiveTab('pincodes')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'pincodes' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <MapPin size={18} />
            <span>Delivery Pincodes ({pincodes.length})</span>
          </button>
          )}

          {hasTabAccess('home_reviews') && (
          <button
            onClick={() => setActiveTab('home_reviews')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'home_reviews' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Quote size={18} />
            <span>Homepage Reviews ({homeReviews.length})</span>
          </button>
          )}

          {!isOfficer && (
          <button
            onClick={() => setActiveTab('customers')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'customers' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Users size={18} />
            <span>Customer Control</span>
          </button>
          )}

          {!isOfficer && (
          <button
            onClick={() => setActiveTab('referrals')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'referrals' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Gift size={18} />
            <span>Referrals</span>
          </button>
          )}

          {!isOfficer && (
          <button
            onClick={() => setActiveTab('coupons')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'coupons' ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Tag size={18} />
            <span>Coupons</span>
          </button>
          )}

          {isSuperAdmin && (
          <button
            onClick={() => setActiveTab('phonepe')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'phonepe' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Shield size={18} />
            <span>PhonePe Gateway Config</span>
          </button>
          )}

          {isSuperAdmin && (
          <button
            onClick={() => setActiveTab('officers')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'officers' ? 'bg-slate-800 text-white shadow-md shadow-slate-800/20' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <UserPlus size={18} />
            <span>Officer Accounts ({officers.length})</span>
          </button>
          )}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <button
            onClick={() => {
              setChangePasswordForm({ current_password: '', new_password: '', confirm_password: '' });
              setChangePasswordError('');
              setChangePasswordSuccess(false);
              setIsChangePasswordModalOpen(true);
            }}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <KeyRound size={16} />
            <span>Change Password</span>
          </button>
          <button
            onClick={onReturnToStore}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors text-center"
          >
            ← View Customer Store
          </button>
          <button
            onClick={onAdminLogout}
            className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 border border-rose-200"
          >
            <LogOut size={16} />
            <span>Logout Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-black text-slate-900 capitalize">{activeTab} Control & Management</h2>
            <p className="text-xs text-slate-500 mt-1">Logged in as {adminUser?.name || 'Super Administrator'} ({adminUser?.role || 'super_admin'})</p>
          </div>
        </div>

        {isBackendConnected === false && (
          <div className="mb-8 -mt-4 flex items-start gap-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-xs font-semibold">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <div>
              Not connected to the local database (PHP/WAMP server unreachable). Anything you add, edit, or delete right now will NOT be saved — it will disappear when you refresh.
              Start your local backend (e.g. <code className="px-1 py-0.5 bg-rose-100 rounded">npm run backend</code> or your WAMP server) and reload this page.
            </div>
          </div>
        )}

        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">Total Sales Earned</span>
                  <ShoppingCart size={20} className="text-amber-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">₹{calculatedTotalSales.toLocaleString()}</div>
                <p className="text-[11px] font-bold text-emerald-600 mt-2">↑ Calculated from {orders.length} total customer orders</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">Products Catalog</span>
                  <ShoppingBag size={20} className="text-amber-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">{products.length} Products</div>
                <p className="text-[11px] font-bold text-amber-700 mt-2">{products.filter(p => p.is_hot_selling).length} Hot Selling Items</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">B2B Lead Requests</span>
                  <MessageSquare size={20} className="text-amber-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">{inquiries.length} Quotes</div>
                <p className="text-[11px] font-bold text-blue-600 mt-2">B2B Catalog & Quotation</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">Email Subscribers</span>
                  <Mail size={20} className="text-amber-600" />
                </div>
                <div className="text-3xl font-black text-slate-900">{subscribers.length} Emails</div>
                <p className="text-[11px] font-bold text-emerald-600 mt-2">Newsletter list</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-slate-900">Quick Administrative Shortcuts</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <button
                  onClick={openAddProductModal}
                  className="p-4 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 text-amber-900 font-bold text-xs flex flex-col items-center justify-center gap-2 transition-colors text-center"
                >
                  <Plus size={20} />
                  <span>Add New Product</span>
                </button>

                <button
                  onClick={() => setActiveTab('orders')}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-900 font-bold text-xs flex flex-col items-center justify-center gap-2 transition-colors text-center"
                >
                  <ShoppingCart size={20} />
                  <span>Manage Orders</span>
                </button>

                <button
                  onClick={() => setActiveTab('inquiries')}
                  className="p-4 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 text-blue-900 font-bold text-xs flex flex-col items-center justify-center gap-2 transition-colors text-center"
                >
                  <MessageSquare size={20} />
                  <span>B2B Quotations</span>
                </button>

                <button
                  onClick={() => setActiveTab('customers')}
                  className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 text-emerald-900 font-bold text-xs flex flex-col items-center justify-center gap-2 transition-colors text-center"
                >
                  <Users size={20} />
                  <span>Customer Control</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS CATALOG */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by title, SKU, category..."
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRestoreDefaultProducts}
                  className="px-3.5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 border border-slate-200 transition-all cursor-pointer"
                  title="Reset to factory catalog"
                >
                  <RefreshCw size={14} />
                  <span>Restore Factory Defaults</span>
                </button>

                <button
                  onClick={openAddProductModal}
                  className="px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-600/20 transition-all cursor-pointer"
                >
                  <Plus size={18} />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wider text-slate-600">
                    <tr>
                      <th className="py-4 px-6">Product & Image</th>
                      <th className="py-4 px-6">Category</th>
                      <th className="py-4 px-6">MRP</th>
                      <th className="py-4 px-6">Sale Price</th>
                      <th className="py-4 px-6">Stock / Sold</th>
                      <th className="py-4 px-6">Badge / Status</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.filter(p => p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) || (p.category && p.category.toLowerCase().includes(productSearchTerm.toLowerCase()))).map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-4 px-6 flex items-center gap-3 cursor-pointer group" onClick={() => setViewingProductDetail(p)}>
                          <img loading="lazy" decoding="async" src={p.image} alt={p.name} className="w-12 h-12 rounded-xl object-contain bg-amber-50/50 p-1 border border-slate-200 group-hover:border-amber-500 transition-colors shrink-0" />
                          <div>
                            <p className="font-bold text-slate-900 line-clamp-1 group-hover:text-amber-700 transition-colors">{p.name}</p>
                            <p className="text-[10px] text-slate-500 font-mono">ID: {p.id}</p>
                          </div>
                        </td>
                        <td className="py-4 px-6 font-semibold text-slate-700">{p.category || 'Asafoetida'}</td>
                        <td className="py-4 px-6 line-through text-slate-400 font-mono">₹{p.mrp}</td>
                        <td className="py-4 px-6 font-bold text-amber-700 font-mono">₹{p.price || p.sale_price}</td>
                        <td className="py-4 px-6">
                          <span className="font-bold text-slate-900">{p.available || p.stock_quantity || 100}</span> avail / <span className="text-slate-500">{p.sold || p.sold_quantity || 0} sold</span>
                        </td>
                        <td className="py-4 px-6 space-y-1">
                          {p.badge && (
                            <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-200">{p.badge}</span>
                          )}
                          <div>
                            {p.is_hot_selling && (
                              <span className="inline-block px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-bold">Hot Selling</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right space-x-2">
                          <button
                            onClick={() => setViewingProductDetail(p)}
                            className="p-2 bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-800 rounded-lg font-bold transition-colors border border-amber-200 cursor-pointer"
                            title="View Full Product Details & Analytics"
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            onClick={() => openEditProductModal(p)}
                            className="p-2 bg-slate-100 hover:bg-amber-600 hover:text-white rounded-lg text-slate-700 font-bold transition-colors cursor-pointer"
                            title="Edit Full Product Attributes"
                          >
                            <Edit2 size={15} />
                          </button>

                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-2 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg font-bold transition-colors border border-rose-200 cursor-pointer"
                            title="Delete Product from Catalog"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* COMBO PACKS: create/manage/delete combos from their own dedicated
            section, entirely separate from the regular product form. */}
        {activeTab === 'combos' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Package size={18} className="text-amber-600" /> Combo Packs
                </h3>
                <p className="text-xs text-slate-500">Bundle 2+ existing products (and variants) into a new sellable combo with its own price. When a customer buys it, every bundled item is added to their cart.</p>
              </div>
              <button
                onClick={openCreateComboModal}
                className="px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-600/20 transition-all cursor-pointer shrink-0"
              >
                <Plus size={18} />
                <span>Create Combo</span>
              </button>
            </div>

            {products.filter(p => p.isCombo).length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <Package size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-sm text-slate-500">No combo packs yet — click "Create Combo" to bundle your first one.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {products.filter(p => p.isCombo).map((combo) => (
                  <div key={combo.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                    <div className="aspect-video bg-amber-50/50 flex items-center justify-center overflow-hidden">
                      <img loading="lazy" decoding="async" src={combo.image} alt={combo.name} className="w-full h-full object-contain p-3" />
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-slate-900 text-sm line-clamp-2">{combo.name}</h4>
                        <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${combo.is_active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {combo.is_active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-black text-amber-700">₹{combo.price}</span>
                        {combo.mrp > combo.price && <span className="text-[11px] text-slate-400 line-through">₹{combo.mrp}</span>}
                      </div>
                      <p className="text-[11px] text-slate-500">{Array.isArray(combo.comboItems) ? combo.comboItems.length : 0} item{(combo.comboItems?.length || 0) !== 1 ? 's' : ''} bundled</p>
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          onClick={() => openEditComboModal(combo)}
                          className="flex-1 px-3 py-2 bg-slate-100 hover:bg-amber-600 hover:text-white text-slate-700 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(combo.id, combo.name)}
                          className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition-colors"
                          title="Delete Combo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ORDERS MANAGER */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-100 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wider text-slate-600">
                  <tr>
                    <th className="py-4 px-6">Order #</th>
                    <th className="py-4 px-6">Customer</th>
                    <th className="py-4 px-6">Payment Method</th>
                    <th className="py-4 px-6">Payment Status</th>
                    <th className="py-4 px-6">Total Amount</th>
                    <th className="py-4 px-6">Order Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-500">No active customer orders recorded yet.</td>
                    </tr>
                  ) : (
                    orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50">
                        <td className="py-4 px-6 font-mono font-bold text-amber-700">
                          <div>{ord.order_number || `YG-ORD-${ord.id}`}</div>
                          {ord.transaction_id && (
                            <div className="text-[9px] text-purple-700 font-mono font-normal">Txn: {ord.transaction_id}</div>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <div className="font-bold text-slate-900">{ord.customer_name}</div>
                          <div className="text-[10px] text-slate-500">{ord.customer_phone}</div>
                        </td>
                        <td className="py-4 px-6 font-bold">
                          {ord.payment_method === 'PhonePe' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-100 text-[#5f259f] border border-purple-200 text-[10px] font-extrabold">
                              PhonePe PG
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-extrabold">
                              {ord.payment_method || 'PhonePe'}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            ord.payment_status === 'Paid' || ord.payment_status === 'paid'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : ord.payment_status === 'failed'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {ord.payment_status || 'Pending'}
                          </span>
                        </td>
                        <td className="py-4 px-6 font-bold text-slate-900">₹{ord.total_amount}</td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            ord.order_status === 'delivered' || ord.order_status === 'Delivered'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : ord.order_status === 'shipped' || ord.order_status === 'Shipped'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {ord.order_status || 'pending'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right space-x-2">
                          <button
                            onClick={() => handleUpdateOrderStatus(ord.id, 'shipped')}
                            className="px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white rounded-lg text-[10px] font-bold border border-blue-200 transition-colors"
                          >
                            Mark Shipped
                          </button>
                          <button
                            onClick={() => handleUpdateOrderStatus(ord.id, 'delivered')}
                            className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg text-[10px] font-bold border border-emerald-200 transition-colors"
                          >
                            Mark Delivered
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: RETURN & DAMAGE REQUESTS (TICKETS) */}
        {activeTab === 'tickets' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <RotateCcw className="text-rose-600" size={20} />
                  <span>Return, Exchange & Damage Requests</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Requests submitted by customers via Chatbot (Yogi) or Store Support for manual verification
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Order ID, Name, Phone..."
                  value={ticketSearchTerm}
                  onChange={(e) => setTicketSearchTerm(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 shadow-xs"
                />
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[
                { id: 'all', label: `All Requests (${tickets.length})` },
                { id: 'Pending Manual Verification', label: `🟡 Pending Verification (${tickets.filter(t => t.status === 'Pending Manual Verification').length})` },
                { id: 'Verified & Approved', label: `🟢 Approved (${tickets.filter(t => t.status === 'Verified & Approved').length})` },
                { id: 'Rejected', label: `🔴 Rejected (${tickets.filter(t => t.status === 'Rejected').length})` },
                { id: 'Resolved', label: `🔵 Resolved (${tickets.filter(t => t.status === 'Resolved').length})` }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setTicketFilterStatus(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    ticketFilterStatus === f.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Tickets Table */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wider text-slate-600">
                    <tr>
                      <th className="py-4 px-6">Ticket ID & Date</th>
                      <th className="py-4 px-6">Customer & Contact</th>
                      <th className="py-4 px-6">Order ID</th>
                      <th className="py-4 px-6">Dispute Reason</th>
                      <th className="py-4 px-6">Channel</th>
                      <th className="py-4 px-6">Verification Status</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tickets.filter(t => {
                      const matchesStatus = ticketFilterStatus === 'all' || t.status === ticketFilterStatus;
                      const matchesSearch = !ticketSearchTerm ||
                        t.id.toLowerCase().includes(ticketSearchTerm.toLowerCase()) ||
                        t.order_id.toLowerCase().includes(ticketSearchTerm.toLowerCase()) ||
                        t.customer_name.toLowerCase().includes(ticketSearchTerm.toLowerCase()) ||
                        t.customer_phone.toLowerCase().includes(ticketSearchTerm.toLowerCase());
                      return matchesStatus && matchesSearch;
                    }).length === 0 ? (
                      <tr>
                        <td colSpan="7" className="py-10 text-center text-slate-500">
                          No return or damage request tickets found matching filters.
                        </td>
                      </tr>
                    ) : (
                      tickets.filter(t => {
                        const matchesStatus = ticketFilterStatus === 'all' || t.status === ticketFilterStatus;
                        const matchesSearch = !ticketSearchTerm ||
                          t.id.toLowerCase().includes(ticketSearchTerm.toLowerCase()) ||
                          t.order_id.toLowerCase().includes(ticketSearchTerm.toLowerCase()) ||
                          t.customer_name.toLowerCase().includes(ticketSearchTerm.toLowerCase()) ||
                          t.customer_phone.toLowerCase().includes(ticketSearchTerm.toLowerCase());
                        return matchesStatus && matchesSearch;
                      }).map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-4 px-6 font-mono font-bold text-slate-900">
                            <div>#{t.id}</div>
                            <div className="text-[10px] text-slate-400 font-normal">{t.created_at}</div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="font-bold text-slate-900">{t.customer_name}</div>
                            <a href={`https://wa.me/${t.customer_phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="text-[10px] text-emerald-700 font-mono font-semibold hover:underline">
                              {t.customer_phone} 💬
                            </a>
                          </td>
                          <td className="py-4 px-6 font-mono font-extrabold text-amber-700">{t.order_id}</td>
                          <td className="py-4 px-6 font-bold text-slate-800">{t.category}</td>
                          <td className="py-4 px-6">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold">
                              <Bot size={12} /> {t.raised_via || 'Chatbot'}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                              t.status === 'Verified & Approved' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' :
                              t.status === 'Rejected' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                              t.status === 'Resolved' ? 'bg-blue-100 text-blue-800 border-blue-300' :
                              'bg-amber-100 text-amber-900 border-amber-300 animate-pulse'
                            }`}>
                              {t.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              onClick={() => {
                                setSelectedTicket(t);
                                setTicketStatusForm(t.status || 'Pending Manual Verification');
                                setTicketAdminNotes(t.admin_notes || '');
                                setIsTicketModalOpen(true);
                              }}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-lg text-xs transition-colors shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Shield size={14} />
                              <span>Verify Request</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: B2B CATALOG & QUOTATION MANAGEMENT (UPGRADED) */}
        {activeTab === 'inquiries' && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-amber-600" />
                <span className="text-xs font-bold text-slate-700">Filter Quotes:</span>
                {['all', 'new', 'Quotation Sent', 'contacted', 'closed'].map(st => (
                  <button
                    key={st}
                    onClick={() => setInquiryFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                      inquiryFilter === st ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-black text-slate-900 mb-2">Request B2B Catalog & Quotation Management</h3>
              <p className="text-xs text-slate-500 mb-6">Manage private label, contract manufacturing, and bulk export inquiries submitted via the White Labeling page.</p>

              <div className="space-y-4">
                {filteredInquiries.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No matching B2B quotation leads found.</p>
                ) : (
                  filteredInquiries.map((inq) => (
                    <div key={inq.id} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 shadow-xs">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-extrabold text-slate-900 text-sm">{inq.name}</span>
                          <span className="text-amber-700 font-bold ml-2">({inq.company_name || 'Individual Enterprise'})</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          inq.status === 'Quotation Sent' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                          inq.status === 'contacted' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          inq.status === 'closed' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          Status: {inq.status || 'new'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        <p><strong>Requirement:</strong> {inq.product_interest}</p>
                        <p><strong>Volume:</strong> {inq.estimated_quantity || '50kg+'}</p>
                        <p><strong>Phone:</strong> {inq.phone}</p>
                        <p><strong>Email:</strong> {inq.email}</p>
                      </div>

                      <p className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200 leading-relaxed font-medium">
                        <strong>Customer Message:</strong> {inq.message}
                      </p>

                      {inq.notes && (
                        <p className="text-xs text-blue-900 bg-blue-50 p-3 rounded-xl border border-blue-200 font-medium">
                          <strong>Admin Follow-up Note:</strong> {inq.notes}
                        </p>
                      )}
                      
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                        <button
                          onClick={() => {
                            setSelectedInquiry(inq);
                            setInquiryAdminNotes(inq.notes || '');
                          }}
                          className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1"
                        >
                          <Edit2 size={13} /> Edit Note & Status
                        </button>
                        <button
                          onClick={() => handleSendGmailQuotation(inq)}
                          className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs"
                          title="Open Gmail web compose tab with pre-filled lead email and commercial quote"
                        >
                          <Mail size={13} /> Send Quotation (Open Gmail)
                        </button>
                        <button
                          onClick={() => handleUpdateInquiryStatus(inq.id, 'contacted')}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                        >
                          Mark Contacted
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Contact Form Messages — backend already saved these to
                contact_messages via the public Contact page, but this admin
                view never fetched or displayed them until now. */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-base font-black text-slate-900">Contact Form Messages</h3>
                {contactMessages.filter(m => m.status === 'unread').length > 0 && (
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                    {contactMessages.filter(m => m.status === 'unread').length} Unread
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mb-6">Messages submitted through the public Contact page.</p>

              <div className="space-y-4">
                {contactMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No contact messages yet.</p>
                ) : (
                  contactMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-5 border rounded-2xl space-y-3 shadow-xs ${m.status === 'unread' ? 'bg-amber-50/50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-extrabold text-slate-900 text-sm">{m.name}</span>
                          <span className="text-amber-700 font-bold ml-2">{m.subject}</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          m.status === 'unread' ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {m.status || 'unread'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        <p><strong>Email:</strong> {m.email}</p>
                        <p><strong>Phone:</strong> {m.phone || '—'}</p>
                      </div>

                      <p className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200 leading-relaxed font-medium">
                        {m.message}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <span className="text-[10px] text-slate-400 font-medium">{m.created_at}</span>
                        <div className="flex items-center gap-2">
                          <a
                            href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message to Y.G'))}`}
                            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                          >
                            <Mail size={13} /> Reply by Email
                          </a>
                          {m.status === 'unread' && (
                            <button
                              onClick={() => handleMarkContactMessageRead(m.id)}
                              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                            >
                              Mark Read
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4.5: PHONEPE GATEWAY CONFIGURATION */}
        {activeTab === 'phonepe' && (
          <div className="space-y-6 max-w-3xl">
            <div className="bg-white border border-purple-200 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-purple-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#5f259f] flex items-center justify-center font-black">
                    <Shield size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">PhonePe Payment Gateway Settings</h3>
                    <p className="text-xs text-slate-500">Configure your official PhonePe Merchant API keys and environment for live payments.</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                  phonePeSettings.phonepe_env === 'PRODUCTION' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {phonePeSettings.phonepe_env || 'SANDBOX'} Mode
                </span>
              </div>

              {phonePeSaveSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3 rounded-xl text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  <span>PhonePe API Gateway Settings Saved Successfully!</span>
                </div>
              )}

              <form onSubmit={handleSavePhonePeSettings} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Gateway Environment</label>
                  <select
                    value={phonePeSettings.phonepe_env}
                    onChange={(e) => setPhonePeSettings(prev => ({ ...prev, phonepe_env: e.target.value }))}
                    className="w-full p-3 border border-slate-200 rounded-xl font-bold bg-slate-50 text-slate-800"
                  >
                    <option value="SANDBOX">SANDBOX (Test Mode - UAT URL)</option>
                    <option value="PRODUCTION">PRODUCTION (Live Mode - Real Payments)</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">Use SANDBOX for UAT testing and PRODUCTION for live online store transactions.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">PhonePe Client ID *</label>
                  <input
                    type="text"
                    required
                    value={phonePeSettings.phonepe_merchant_id}
                    onChange={(e) => setPhonePeSettings(prev => ({ ...prev, phonepe_merchant_id: e.target.value.trim() }))}
                    placeholder="PGTESTPAYUAT or M22xxxxxxxx"
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono text-slate-900 font-bold focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">From Developer Settings → API Keys in your PhonePe Business dashboard.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">PhonePe Client Secret *</label>
                  <input
                    type="password"
                    required
                    value={phonePeSettings.phonepe_salt_key}
                    onChange={(e) => setPhonePeSettings(prev => ({ ...prev, phonepe_salt_key: e.target.value.trim() }))}
                    placeholder="099eb0cd-02fe-4e5b-b05d-12ab0d804533"
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono text-slate-900 font-bold focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Shown as "API Key" (click "Show Key") in Developer Settings → API Keys.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">PhonePe Client Version *</label>
                  <input
                    type="text"
                    required
                    value={phonePeSettings.phonepe_salt_index}
                    onChange={(e) => setPhonePeSettings(prev => ({ ...prev, phonepe_salt_index: e.target.value.trim() }))}
                    placeholder="1"
                    className="w-full p-3 border border-slate-200 rounded-xl font-mono text-slate-900 font-bold focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Shown as "Key Index" in Developer Settings → API Keys (usually 1).</p>
                </div>

                <div className="pt-3">
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#5f259f] hover:bg-[#4c1b82] text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
                  >
                    <CheckCircle2 size={16} /> Save PhonePe Credentials
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 5: PRODUCT REVIEWS CONTROL (UPGRADED) */}
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-amber-600" />
                <span className="text-xs font-bold text-slate-700">Filter Reviews:</span>
                {['all', 'approved', 'pending', 'cancelled'].map(st => (
                  <button
                    key={st}
                    onClick={() => setReviewFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                      reviewFilter === st ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'cancelled' ? 'Cancelled by User' : st}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsAddReviewModalOpen(true)}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/20"
              >
                <Plus size={16} /> Add Verified Review
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h3 className="text-base font-black text-slate-900 mb-2">Product Reviews Control & Moderation</h3>
              <p className="text-xs text-slate-500 mb-6">Review, approve, reject, or delete customer product ratings and reviews submitted on individual product pages.</p>

              <div className="space-y-4">
                {filteredReviews.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No matching reviews found.</p>
                ) : (
                  filteredReviews.map((rev, idx) => (
                    <div key={rev.id || `rev-${idx}`} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-extrabold text-slate-900 text-sm">{rev.customer_name}</span>
                          <span className="text-xs font-bold text-amber-700 ml-2">for {rev.product_name}</span>
                        </div>
                        <div className="flex items-center gap-1 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                          <Star size={14} className="fill-amber-500 text-amber-500" />
                          <span className="text-xs font-black text-amber-900">{rev.rating}.0 Stars</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200 leading-relaxed font-medium">{rev.comment}</p>

                      {/* Customer Uploaded Photos Preview in Admin Panel */}
                      {(rev.userPhotos || rev.user_photos) && (rev.userPhotos || rev.user_photos).length > 0 && (
                        <div className="space-y-1 bg-white p-3 rounded-xl border border-slate-200">
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                            Customer Attached Photos ({(rev.userPhotos || rev.user_photos).length}):
                          </span>
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {(rev.userPhotos || rev.user_photos).map((photo, pIdx) => (
                              <img loading="lazy" decoding="async"
                                key={pIdx}
                                src={photo}
                                alt={`Customer upload ${pIdx + 1}`}
                                onClick={() => setPreviewModalImage(photo)}
                                className="w-16 h-16 rounded-xl bg-amber-50/60 border border-amber-300 object-contain p-1 cursor-pointer hover:border-amber-600 hover:scale-105 transition-all shadow-xs"
                                title="Click to view high-resolution image"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider ${
                          rev.is_approved === 1 ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                          rev.is_approved === -1 ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                          'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {rev.is_approved === 1 ? '✓ Approved & Live on Store' :
                           rev.is_approved === -1 ? '❌ Cancelled by User (Sensitive Words)' :
                           '⏳ Pending Admin Approval'}
                        </span>

                        <div className="flex items-center gap-2">
                          {rev.is_approved === 1 ? (
                            <button
                              onClick={() => handleToggleReviewStatus(rev.id, false)}
                              className="px-3 py-1.5 bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-lg text-xs font-bold"
                            >
                              Unapprove
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleReviewStatus(rev.id, true)}
                              className="px-3.5 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-bold"
                            >
                              Approve & Publish
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteReview(rev.id)}
                            className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white rounded-lg text-xs font-bold border border-rose-200 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: CUSTOMER CONTROL & SUBSCRIBERS (UPGRADED) */}
        {activeTab === 'customers' && (
          <div className="space-y-8">
            {/* Customer Control Management Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900">Customer Account Control ({customers.length})</h3>
                  <p className="text-xs text-slate-500">Manage registered customer profiles, guest buyers, order counts, and account statuses.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingCustomer(null);
                    setCustomerForm({ name: '', phone: '', email: '', address: '', role: 'customer', status: 'active' });
                    setIsCustomerModalOpen(true);
                  }}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-600/20"
                >
                  <UserPlus size={16} /> Add Customer
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wider text-slate-600">
                    <tr>
                      <th className="py-4 px-6">Customer Name</th>
                      <th className="py-4 px-6">Phone Number</th>
                      <th className="py-4 px-6">Email Address</th>
                      <th className="py-4 px-6">Orders / Spent</th>
                      <th className="py-4 px-6">Account Status</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-4 px-6">
                          <p className="font-bold text-slate-900">{c.name}</p>
                          <span className="text-[10px] font-bold text-amber-700 uppercase">{c.role}</span>
                        </td>
                        <td className="py-4 px-6 font-semibold">{c.phone}</td>
                        <td className="py-4 px-6 text-slate-500">{c.email || 'N/A'}</td>
                        <td className="py-4 px-6">
                          <span className="font-bold text-slate-900">{c.total_orders} orders</span> / <span className="font-bold text-emerald-600 font-mono">₹{c.total_spent}</span>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            c.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {c.status || 'active'}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right space-x-2">
                          <button
                            onClick={() => {
                              setEditingCustomer(c);
                              setCustomerForm({ name: c.name, phone: c.phone, email: c.email, address: c.address, role: c.role, status: c.status });
                              setIsCustomerModalOpen(true);
                            }}
                            className="p-2 bg-slate-100 hover:bg-amber-600 hover:text-white rounded-lg text-slate-700 transition-colors"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleToggleCustomerStatus(c.id)}
                            className="p-2 bg-slate-100 hover:bg-rose-600 hover:text-white rounded-lg text-slate-700 transition-colors"
                            title={c.status === 'active' ? 'Suspend Customer' : 'Activate Customer'}
                          >
                            {c.status === 'active' ? <Ban size={14} /> : <UserCheck size={14} />}
                          </button>
                          <button
                            onClick={() => handleDeleteCustomer(c.id)}
                            className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Newsletter Email Subscribers */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900">Newsletter Email Subscribers ({subscribers.length})</h3>
                  <p className="text-xs text-slate-500">Captured via the email newsletter signup form on the storefront.</p>
                </div>
                <button
                  onClick={() => {
                    const csvContent = "data:text/csv;charset=utf-8," + subscribers.map(s => s.email).join("\n");
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement("a");
                    link.setAttribute("href", encodedUri);
                    link.setAttribute("download", "yg_newsletter_subscribers.csv");
                    document.body.appendChild(link);
                    link.click();
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-200"
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {subscribers.map((sub, idx) => (
                  <div key={sub.id || idx} className="py-3 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{sub.email}</span>
                    <span className="text-[10px] text-slate-400">{sub.created_at || 'Recent'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* REFERRALS: one row per referral code, showing every order placed
            by everyone who signed up with it — no automatic reward, purely
            for admin to see real referral volume and hand out a bonus
            gift/coupon manually to whoever they decide. */}
        {activeTab === 'referrals' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Gift size={18} className="text-amber-600" /> Referral Code Activity
                </h3>
                <p className="text-xs text-slate-500">Every referral code that's actually been used, with the total orders and revenue it's driven — use this to decide who earns a manual bonus gift or coupon.</p>
              </div>

              {referrals.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">No referral codes have been used yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-100 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wider text-slate-600">
                      <tr>
                        <th className="py-3 px-4">Referral Code</th>
                        <th className="py-3 px-4">Referrer</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Friends Signed Up</th>
                        <th className="py-3 px-4">Total Orders</th>
                        <th className="py-3 px-4">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {referrals.map((r) => (
                        <tr key={r.referrer_id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <code className="font-black text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200">{r.referral_code}</code>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">{r.referrer_name}</td>
                          <td className="py-3 px-4 text-slate-500">
                            {r.referrer_phone}{r.referrer_email ? ` • ${r.referrer_email}` : ' • no email on file'}
                          </td>
                          <td className="py-3 px-4">{r.referred_users_count}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{r.total_orders}</td>
                          <td className="py-3 px-4 font-bold text-emerald-600 font-mono">₹{r.total_revenue}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* COUPONS: single-use, fixed-amount promo codes. Each code is
            consumed exactly once — the moment an order using it is
            confirmed paid — and can never be redeemed again by anyone. */}
        {activeTab === 'coupons' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Tag size={18} className="text-amber-600" /> Create Coupon Code
                </h3>
                <p className="text-xs text-slate-500">Each code is single-use — once redeemed on a paid order, it can never be used again by anyone.</p>
              </div>
              <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">Code (optional — auto-generated if blank)</label>
                  <input
                    type="text"
                    placeholder="e.g. WELCOME100"
                    value={couponForm.code}
                    onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-bold text-xs uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">Discount Amount (₹)</label>
                  <input
                    type="number" min="1" step="1"
                    placeholder="e.g. 100"
                    value={couponForm.discount_amount}
                    onChange={(e) => setCouponForm({ ...couponForm, discount_amount: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-bold text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSavingCoupon}
                  className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-amber-600/20"
                >
                  <Plus size={16} /> {isSavingCoupon ? 'Creating...' : 'Create Coupon'}
                </button>
              </form>
              {couponFormError && (
                <p className="text-[11px] font-bold text-rose-600">{couponFormError}</p>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-slate-900">All Coupons ({coupons.length})</h3>
              {coupons.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">No coupons created yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-100 border-b border-slate-200 uppercase font-extrabold text-[10px] tracking-wider text-slate-600">
                      <tr>
                        <th className="py-3 px-4">Code</th>
                        <th className="py-3 px-4">Discount</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Used On Order</th>
                        <th className="py-3 px-4">Created</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {coupons.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <code className="font-black text-amber-800 bg-amber-50 px-2 py-1 rounded border border-amber-200">{c.code}</code>
                          </td>
                          <td className="py-3 px-4 font-bold text-emerald-600 font-mono">₹{c.discount_amount}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              c.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                              c.status === 'used' ? 'bg-slate-200 text-slate-700' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500">{c.used_by_order_number || '—'}</td>
                          <td className="py-3 px-4 text-slate-400">{c.created_at}</td>
                          <td className="py-3 px-4 text-right space-x-2">
                            {c.status === 'active' && (
                              <button
                                onClick={() => handleDisableCoupon(c.id)}
                                className="p-2 bg-slate-100 hover:bg-rose-600 hover:text-white rounded-lg text-slate-700 transition-colors"
                                title="Disable Coupon"
                              >
                                <Ban size={14} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteCoupon(c.id)}
                              className="p-2 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition-colors"
                              title="Delete Coupon"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: HOMEPAGE REVIEWS MANAGEMENT ("Why People Love Y.G® Products") */}
        {activeTab === 'home_reviews' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                  Homepage Experience Control
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  "Why People Love Y.G® Products" Reviews ({homeReviews.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Add, edit, delete, or toggle real customer quotes displayed under Google Ratings on the storefront homepage.
                </p>
              </div>

              <button
                onClick={openAddHomeReviewModal}
                className="px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition-all shrink-0 cursor-pointer"
              >
                <Plus size={16} /> Add Homepage Review
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {homeReviews.map((item) => (
                <div
                  key={item.id}
                  className={`bg-white border rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 transition-all relative ${
                    item.is_active !== false ? 'border-slate-200' : 'border-rose-200 bg-rose-50/40 opacity-75'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(item.rating || 5)].map((_, i) => (
                          <Star key={i} size={14} className="fill-amber-500 text-amber-500" />
                        ))}
                      </div>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.is_active !== false}
                          onChange={() => handleToggleHomeReviewActive(item.id)}
                          className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
                        />
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                          item.is_active !== false ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}>
                          {item.is_active !== false ? 'Live on Homepage' : 'Hidden'}
                        </span>
                      </label>
                    </div>

                    <p className="text-xs text-slate-700 italic leading-relaxed">
                      "{item.comment}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-900 text-xs">{item.name}</p>
                      <p className="text-[10px] text-slate-500">{item.location || 'Verified Customer'}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditHomeReviewModal(item)}
                        className="p-2 bg-slate-100 hover:bg-amber-600 hover:text-white text-slate-700 rounded-lg transition-colors cursor-pointer"
                        title="Edit Testimonial"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteHomeReview(item.id)}
                        className="p-2 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer"
                        title="Delete Testimonial"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: BLOG ARTICLES MANAGEMENT */}
        {activeTab === 'blogs' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                  Content Marketing & SEO
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  Public Storefront Blog Articles ({adminBlogs.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Create, edit, publish, or remove blog posts, culinary recipes, and nutrition guides displayed on the public site.
                </p>
              </div>

              <button
                onClick={openAddBlogModal}
                className="px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition-all shrink-0 cursor-pointer"
              >
                <Plus size={16} /> Create New Blog Article
              </button>
            </div>

            {adminBlogs.some(b => b.status === 'pending') && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 text-xs font-bold text-amber-900 flex items-center gap-2">
                <AlertCircle size={16} className="text-amber-700 shrink-0" />
                {adminBlogs.filter(b => b.status === 'pending').length} customer-submitted post(s) awaiting your review below.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {adminBlogs.map((b) => (
                <div
                  key={b.id}
                  className={`bg-white border rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4 relative ${
                    b.status === 'pending' ? 'border-amber-400 bg-amber-50/40' : b.is_published !== false ? 'border-slate-200' : 'border-amber-200 bg-amber-50/20'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                        {b.category}
                      </span>
                      {b.status === 'pending' ? (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500 text-white animate-pulse">
                          Pending Review
                        </span>
                      ) : b.status === 'rejected' ? (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200">
                          Rejected
                        </span>
                      ) : (
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                          b.is_published !== false ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {b.is_published !== false ? 'Published' : 'Draft / Hidden'}
                        </span>
                      )}
                    </div>

                    <h4 className="font-extrabold text-slate-900 text-sm line-clamp-2">{b.title}</h4>
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{b.excerpt}</p>
                    {b.submitted_by_user_id && (
                      <p className="text-[10px] text-amber-700 font-bold">✍️ Customer submission — approving awards them reward points.</p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[10px] text-slate-400 font-medium">By {b.author} • {b.created_at}</span>

                    <div className="flex items-center gap-2">
                      {b.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => setViewingBlogDetail(b)}
                            className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1"
                            title="Read the full post before deciding"
                          >
                            <Eye size={14} /> Read Full Post
                          </button>
                          <button
                            onClick={() => handleModerateBlog(b.id, 'approve')}
                            className="px-2.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1"
                            title="Approve & Publish"
                          >
                            <CheckCircle2 size={14} /> Approve
                          </button>
                          <button
                            onClick={() => handleModerateBlog(b.id, 'reject')}
                            className="px-2.5 py-2 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer text-[11px] font-bold"
                            title="Reject"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => openEditBlogModal(b)}
                            className="p-2 bg-slate-100 hover:bg-amber-600 hover:text-white text-slate-700 rounded-lg transition-colors cursor-pointer"
                            title="Edit Article"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteBlog(b.id)}
                            className="p-2 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer"
                            title="Delete Article"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 9: PINCODES SERVICEABILITY & COVERAGE CONTROL */}
        {activeTab === 'pincodes' && (
          <div className="space-y-6">
            {/* Header & Metrics Strip */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                  Logistics & Delivery Control
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  Delivery Pincodes & Serviceability ({pincodes.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Control delivery availability, estimated delivery days, and custom shipping fees per Indian pincode.
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <button
                  onClick={handleRestoreDefaultPincodes}
                  className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border border-slate-200"
                >
                  <RefreshCw size={14} /> Restore Default Pincodes
                </button>
                <button
                  onClick={openAddPincodeModal}
                  className="px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition-all cursor-pointer"
                >
                  <Plus size={16} /> Add New Pincode
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total Configured</span>
                <p className="text-xl font-black text-slate-900">{pincodes.length} Pincodes</p>
              </div>
              <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-xs space-y-1 bg-emerald-50/30">
                <span className="text-[10px] font-bold text-emerald-700 uppercase">Active Serviceable</span>
                <p className="text-xl font-black text-emerald-800">
                  {pincodes.filter(p => Number(p.is_serviceable) === 1 || p.is_serviceable === true).length} Zones
                </p>
              </div>
              <div className="bg-white border border-rose-200/80 rounded-2xl p-4 shadow-xs space-y-1 bg-rose-50/30">
                <span className="text-[10px] font-bold text-rose-700 uppercase">Blocked / Out of Coverage</span>
                <p className="text-xl font-black text-rose-800">
                  {pincodes.filter(p => Number(p.is_serviceable) === 0 || p.is_serviceable === false).length} Zones
                </p>
              </div>
              <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-xs space-y-1 bg-amber-50/30">
                <span className="text-[10px] font-bold text-amber-800 uppercase">Avg Delivery Timeline</span>
                <p className="text-xl font-black text-amber-900">2-3 Working Days</p>
              </div>
            </div>

            {/* Search & Filter Options */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={pincodeSearchTerm}
                  onChange={(e) => setPincodeSearchTerm(e.target.value)}
                  placeholder="Search Pincode (e.g. 600001) or City..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-bold w-full sm:w-auto justify-end">
                <span className="text-slate-500">Filter Status:</span>
                <button
                  onClick={() => setPincodeFilterStatus('all')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    pincodeFilterStatus === 'all' ? 'bg-amber-600 text-white font-black' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All ({pincodes.length})
                </button>
                <button
                  onClick={() => setPincodeFilterStatus('serviceable')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    pincodeFilterStatus === 'serviceable' ? 'bg-emerald-700 text-white font-black' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Serviceable
                </button>
                <button
                  onClick={() => setPincodeFilterStatus('unserviceable')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    pincodeFilterStatus === 'unserviceable' ? 'bg-rose-700 text-white font-black' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Blocked
                </button>
              </div>
            </div>

            {/* Pincodes Table */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs divide-y divide-slate-200">
                  <thead className="bg-slate-50 font-bold text-slate-600 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3.5 px-4">Pincode</th>
                      <th className="py-3.5 px-4">City / Region</th>
                      <th className="py-3.5 px-4">State</th>
                      <th className="py-3.5 px-4">Serviceability Status</th>
                      <th className="py-3.5 px-4">Delivery Timeline</th>
                      <th className="py-3.5 px-4">Shipping Fee</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {pincodes
                      .filter(p => {
                        const matchesSearch = String(p.pincode).includes(pincodeSearchTerm) || (p.city && p.city.toLowerCase().includes(pincodeSearchTerm.toLowerCase()));
                        const isServ = Number(p.is_serviceable) === 1 || p.is_serviceable === true;
                        if (pincodeFilterStatus === 'serviceable') return matchesSearch && isServ;
                        if (pincodeFilterStatus === 'unserviceable') return matchesSearch && !isServ;
                        return matchesSearch;
                      })
                      .map((p) => {
                        const isServ = Number(p.is_serviceable) === 1 || p.is_serviceable === true;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3.5 px-4 font-black text-amber-900 font-mono text-sm">{p.pincode}</td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">{p.city}</td>
                            <td className="py-3.5 px-4 text-slate-600">{p.state}</td>
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => handleTogglePincodeStatus(p.id)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border cursor-pointer transition ${
                                  isServ
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200'
                                    : 'bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200'
                                }`}
                                title="Click to toggle status"
                              >
                                {isServ ? '✅ Serviceable (Active)' : '❌ Unserviceable (Blocked)'}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 font-bold">
                              {p.delivery_days || 3} Working Days
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900">
                              {Number(p.shipping_fee) === 0 ? (
                                <span className="text-emerald-700 font-extrabold">FREE Shipping</span>
                              ) : (
                                `₹${p.shipping_fee}`
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right space-x-1.5">
                              <button
                                onClick={() => openEditPincodeModal(p)}
                                className="p-1.5 bg-slate-100 hover:bg-amber-600 hover:text-white text-slate-700 rounded-lg transition-colors cursor-pointer"
                                title="Edit Pincode Rule"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => handleDeletePincode(p.id, p.pincode)}
                                className="p-1.5 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer"
                                title="Delete Pincode Entry"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'officers' && isSuperAdmin && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Points & Referral Economy</h3>
                <p className="text-xs text-slate-500 mt-1">Configure how many points customers earn and how much they're worth at checkout — admin-editable, not hardcoded.</p>
              </div>
              {rewardsSettingsSaved && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-3 rounded-xl text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" /> Rewards settings saved!
                </div>
              )}
              <form onSubmit={handleSaveRewardsSettings} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Points per Approved Blog</label>
                  <input
                    type="number" min={0}
                    value={rewardsSettingsForm.points_per_blog}
                    onChange={(e) => setRewardsSettingsForm({ ...rewardsSettingsForm, points_per_blog: parseInt(e.target.value, 10) || 0 })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Redemption Rate (₹ per point)</label>
                  <input
                    type="number" min={0} step="0.1"
                    value={rewardsSettingsForm.points_redeem_rate}
                    onChange={(e) => setRewardsSettingsForm({ ...rewardsSettingsForm, points_redeem_rate: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Redeemable (% of order)</label>
                  <input
                    type="number" min={0} max={100}
                    value={rewardsSettingsForm.points_max_redeem_percent}
                    onChange={(e) => setRewardsSettingsForm({ ...rewardsSettingsForm, points_max_redeem_percent: parseInt(e.target.value, 10) || 0 })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Minimum Balance to Redeem (points)</label>
                  <input
                    type="number" min={0}
                    value={rewardsSettingsForm.points_min_redeem_threshold}
                    onChange={(e) => setRewardsSettingsForm({ ...rewardsSettingsForm, points_min_redeem_threshold: parseInt(e.target.value, 10) || 0 })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-bold"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Customers can't redeem any points until their saved balance reaches this amount.</p>
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-5 py-2.5 rounded-xl transition">
                    Save Rewards Settings
                  </button>
                </div>
              </form>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Officer Accounts</h3>
                <p className="text-xs text-slate-500 mt-1">Create restricted admin accounts scoped to specific sections. Officers with "own items only" can manage only what they personally created.</p>
              </div>
              <button
                onClick={() => { resetOfficerForm(); setIsOfficerModalOpen(true); }}
                className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
              >
                <UserPlus size={16} />
                <span>Create Officer</span>
              </button>
            </div>

            {officers.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                No officer accounts yet. Create one to give restricted admin access to a team member.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="p-4 font-bold text-slate-600">Name / Username</th>
                      <th className="p-4 font-bold text-slate-600">Email</th>
                      <th className="p-4 font-bold text-slate-600">Sections Granted</th>
                      <th className="p-4 font-bold text-slate-600">Status</th>
                      <th className="p-4 font-bold text-slate-600 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {officers.map((o) => {
                      const granted = (o.permissions || []).filter(p => Number(p.can_access));
                      return (
                        <tr key={o.id}>
                          <td className="p-4">
                            <div className="font-bold text-slate-900">{o.name}</div>
                            <div className="text-[11px] text-slate-500">@{o.username}</div>
                          </td>
                          <td className="p-4 text-slate-600">{o.email}</td>
                          <td className="p-4">
                            {granted.length === 0 ? (
                              <span className="text-slate-400">No sections granted</span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {granted.map(p => (
                                  <span key={p.section} className="bg-amber-800 text-amber-50 text-[10px] font-bold px-2 py-0.5 rounded-full capitalize">
                                    {p.section}{Number(p.own_only) ? ' (own)' : ''}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-4">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${Number(o.is_active) ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                              {Number(o.is_active) ? 'Active' : 'Deactivated'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-2">
                            <button
                              onClick={() => openEditOfficerModal(o)}
                              className="p-1.5 bg-amber-50 hover:bg-amber-600 hover:text-white text-amber-700 rounded-lg transition-colors border border-amber-200 cursor-pointer inline-flex"
                              title="Edit Officer"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteOfficer(o.id)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer inline-flex"
                              title="Delete Officer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
                  Product Organization
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  Product Categories ({categories.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Create, edit, or delete the categories products are organized under (e.g. Asafoetida, Powder, Health Mix).
                </p>
              </div>
              <button
                onClick={() => { resetCategoryForm(); setIsCategoryModalOpen(true); }}
                className="px-4 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition-all shrink-0 cursor-pointer"
              >
                <Plus size={16} /> Create New Category
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
                  <div className="flex items-center gap-3">
                    {cat.image ? (
                      <img src={cat.image} alt={cat.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Layers size={20} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-slate-900 text-sm truncate">{cat.name}</h4>
                      <p className="text-[10px] text-slate-400 font-mono truncate">/{cat.slug}</p>
                    </div>
                  </div>
                  {cat.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{cat.description}</p>
                  )}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      {cat.product_count ?? 0} product{(cat.product_count ?? 0) === 1 ? '' : 's'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditCategoryModal(cat)}
                        className="p-2 bg-slate-100 hover:bg-amber-600 hover:text-white text-slate-700 rounded-lg transition-colors cursor-pointer"
                        title="Edit Category"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-2 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer"
                        title="Delete Category"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ADD / EDIT CATEGORY MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-sm">{editingCategory ? 'Edit Category' : 'Create New Category'}</h3>
              <button onClick={() => { setIsCategoryModalOpen(false); resetCategoryForm(); }} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text" required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g. Powder, Asafoetida"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  placeholder="Short description shown on the storefront category grid"
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Image URL</label>
                <input
                  type="text"
                  value={categoryForm.image}
                  onChange={(e) => setCategoryForm({ ...categoryForm, image: e.target.value })}
                  placeholder="/images/..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                />
              </div>
              <button type="submit" className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-xl transition">
                {editingCategory ? 'Save Changes' : 'Create Category'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT OFFICER MODAL */}
      {isOfficerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-sm">{editingOfficer ? 'Edit Officer Account' : 'Create Officer Account'}</h3>
              <button onClick={() => { setIsOfficerModalOpen(false); resetOfficerForm(); }} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveOfficer} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text" required
                    value={officerForm.name}
                    onChange={(e) => setOfficerForm({ ...officerForm, name: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text" required disabled={!!editingOfficer}
                    value={officerForm.username}
                    onChange={(e) => setOfficerForm({ ...officerForm, username: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-medium disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email" required
                    value={officerForm.email}
                    onChange={(e) => setOfficerForm({ ...officerForm, email: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{editingOfficer ? 'New Password (optional)' : 'Password *'}</label>
                  <input
                    type="password" required={!editingOfficer} minLength={6}
                    value={officerForm.password}
                    onChange={(e) => setOfficerForm({ ...officerForm, password: e.target.value })}
                    placeholder={editingOfficer ? 'Leave blank to keep current' : 'Min 6 characters'}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-medium"
                  />
                </div>
              </div>

              {editingOfficer && (
                <label className="flex items-center gap-2 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={officerForm.is_active}
                    onChange={(e) => setOfficerForm({ ...officerForm, is_active: e.target.checked })}
                    className="accent-amber-600 w-4 h-4"
                  />
                  Account Active
                </label>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <p className="font-black text-slate-800 uppercase tracking-wide text-[11px]">Section Access</p>
                <p className="text-[11px] text-slate-500">Tick the sections this officer can access. "Own items only" restricts them to items they personally created — customer-initiated sections (Tickets, Inquiries, Reviews, Pincodes) don't have an "own" concept, so only full access applies there.</p>
                <div className="space-y-1.5">
                  {OFFICER_SECTIONS.map((section) => {
                    const canOwnOnly = ['products', 'categories', 'blogs', 'testimonials'].includes(section);
                    return (
                      <div key={section} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                        <label className="flex items-center gap-2 font-bold text-slate-800 capitalize cursor-pointer">
                          <input
                            type="checkbox"
                            checked={officerForm.permissions[section].can_access}
                            onChange={(e) => setOfficerForm({
                              ...officerForm,
                              permissions: {
                                ...officerForm.permissions,
                                [section]: { ...officerForm.permissions[section], can_access: e.target.checked, own_only: e.target.checked ? officerForm.permissions[section].own_only : false }
                              }
                            })}
                            className="accent-amber-600 w-4 h-4"
                          />
                          {section === 'home_reviews' ? 'testimonials' : section}
                        </label>
                        {canOwnOnly && officerForm.permissions[section].can_access && (
                          <label className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={officerForm.permissions[section].own_only}
                              onChange={(e) => setOfficerForm({
                                ...officerForm,
                                permissions: { ...officerForm.permissions, [section]: { ...officerForm.permissions[section], own_only: e.target.checked } }
                              })}
                              className="accent-amber-600 w-3.5 h-3.5"
                            />
                            Own items only
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-xl transition"
              >
                {editingOfficer ? 'Save Changes' : 'Create Officer Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT PINCODE MODAL */}
      {isPincodeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <MapPin className="text-amber-600" size={20} />
                <span>{editingPincode ? `Edit Pincode Rule (${editingPincode.pincode})` : 'Add New Delivery Pincode'}</span>
              </h3>
              <button
                onClick={() => setIsPincodeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSavePincode} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">6-Digit Pincode *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincodeForm.pincode}
                    onChange={(e) => setPincodeForm({ ...pincodeForm, pincode: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-mono text-sm font-bold text-amber-900 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="600001"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">City / District *</label>
                  <input
                    type="text"
                    required
                    value={pincodeForm.city}
                    onChange={(e) => setPincodeForm({ ...pincodeForm, city: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="Chennai"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={pincodeForm.state}
                    onChange={(e) => setPincodeForm({ ...pincodeForm, state: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="Tamil Nadu"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Est. Delivery (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={pincodeForm.delivery_days}
                    onChange={(e) => setPincodeForm({ ...pincodeForm, delivery_days: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Shipping Fee (₹0 = Free)</label>
                <input
                  type="number"
                  min={0}
                  value={pincodeForm.shipping_fee}
                  onChange={(e) => setPincodeForm({ ...pincodeForm, shipping_fee: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pincodeForm.is_serviceable}
                  onChange={(e) => setPincodeForm({ ...pincodeForm, is_serviceable: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span>Active Serviceable Zone (Uncheck to block delivery)</span>
              </label>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPincodeModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg shadow-amber-600/20 cursor-pointer"
                >
                  Save Pincode Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* READ-ONLY VIEW OF A PENDING SUBMISSION — lets an admin read the full
          post before deciding, instead of only ever seeing a 3-line excerpt
          and having to Approve (which publishes it) just to read the rest. */}
      {viewingBlogDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Eye className="text-amber-600" size={20} />
                <span>Reviewing Submission</span>
              </h3>
              <button onClick={() => setViewingBlogDetail(null)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 inline-block">
                {viewingBlogDetail.category}
              </span>
              <h2 className="text-xl font-black text-slate-900 font-serif">{viewingBlogDetail.title}</h2>
              <p className="text-[11px] text-slate-400 font-medium">By {viewingBlogDetail.author} • {viewingBlogDetail.created_at}</p>
            </div>

            {viewingBlogDetail.image && (
              <img loading="lazy" decoding="async" src={viewingBlogDetail.image} alt={viewingBlogDetail.title} className="w-full h-56 object-cover rounded-2xl border border-slate-200" />
            )}

            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3">
              <span className="text-[10px] font-extrabold uppercase text-amber-700">Excerpt</span>
              <p className="text-xs text-slate-700 mt-1">{viewingBlogDetail.excerpt}</p>
            </div>

            <div className="whitespace-pre-line text-sm text-slate-700 leading-relaxed">
              {viewingBlogDetail.content}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                onClick={() => { handleModerateBlog(viewingBlogDetail.id, 'reject'); setViewingBlogDetail(null); }}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 rounded-lg transition-colors border border-rose-200 cursor-pointer text-xs font-bold"
              >
                Reject
              </button>
              <button
                onClick={() => { handleModerateBlog(viewingBlogDetail.id, 'approve'); setViewingBlogDetail(null); }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors cursor-pointer text-xs font-bold flex items-center gap-1.5"
              >
                <CheckCircle2 size={14} /> Approve & Publish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BLOG ARTICLE EDIT / CREATE MODAL */}
      {isBlogModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <BookOpen className="text-amber-600" size={20} />
                <span>{editingBlog ? 'Edit Blog Article' : 'Create New Blog Article'}</span>
              </h3>
              <button
                onClick={() => setIsBlogModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBlog} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Article Title</label>
                <input
                  type="text"
                  required
                  value={blogForm.title}
                  onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="e.g. 5 Health Benefits of Pure Asafoetida"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Author Name</label>
                  <input
                    type="text"
                    value={blogForm.author}
                    onChange={(e) => setBlogForm({ ...blogForm, author: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="e.g. Mayil Agro Culinary Team"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={blogForm.category}
                    onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="Wellness & Health">Wellness & Health</option>
                    <option value="Recipe Guides">Recipe Guides</option>
                    <option value="Nutrition & Family">Nutrition & Family</option>
                    <option value="Recipes & Wellness">Recipes & Wellness</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Banner Image (Drag & Drop or Enter URL)</label>

                {/* Drag & Drop Fast Asset Optimization Dropzone */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsBlogDragging(true); }}
                  onDragLeave={() => setIsBlogDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsBlogDragging(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleBlogFileProcess(e.dataTransfer.files[0]);
                    }
                  }}
                  className={`border-2 border-dashed rounded-2xl p-4 text-center transition-all cursor-pointer ${
                    isBlogDragging ? 'border-amber-600 bg-amber-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  {isBlogOptimizing ? (
                    <div className="flex items-center justify-center gap-2 py-3 text-amber-700 font-bold">
                      <RefreshCw size={16} className="animate-spin" />
                      <span>⚡ Executing Fast Asset Optimization (Converting MBs ➔ Lightweight WebP)...</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-2 text-slate-600">
                        <Upload size={20} className="text-amber-600" />
                        <span className="font-bold">Drag & Drop Image Here or</span>
                        <label className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-3 py-1.5 rounded-lg text-[11px] cursor-pointer shadow-xs">
                          Browse File
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleBlogFileProcess(e.target.files[0]);
                              }
                            }}
                          />
                        </label>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Auto-executes Fast Asset Compression (Supports JPG, PNG, WEBP of any MB size)
                      </p>
                    </div>
                  )}

                  {blogOptimizationStats && (
                    <div className={`mt-3 p-2.5 border rounded-xl text-[11px] font-bold flex items-center justify-between ${
                      blogOptimizationStats.metTarget
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}>
                      <span className="flex items-center gap-1.5">
                        <Sparkles size={14} className={blogOptimizationStats.metTarget ? 'text-emerald-600' : 'text-amber-600'} />
                        <span>
                          {blogOptimizationStats.metTarget ? '⚡ Asset Optimized: ' : '⚠️ Compressed as much as possible: '}
                          {blogOptimizationStats.originalSizeMB} MB ➔ {blogOptimizationStats.compressedSizeKB} KB WebP ({blogOptimizationStats.dimensions})
                          {!blogOptimizationStats.metTarget && ` — still above the ${blogOptimizationStats.targetSizeKB}KB target`}
                        </span>
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] text-white ${blogOptimizationStats.metTarget ? 'bg-emerald-600' : 'bg-amber-600'}`}>
                        -{blogOptimizationStats.reductionPct}% Size
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-2">
                  <input
                    type="text"
                    value={blogForm.image}
                    onChange={(e) => setBlogForm({ ...blogForm, image: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-[11px] focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="Or enter Image URL (e.g. /images/asafoetida_cake.webp)"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Short Excerpt (Summary)</label>
                <textarea
                  rows="2"
                  required
                  value={blogForm.excerpt}
                  onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="Short summary displayed on article preview cards..."
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Article Body Content</label>
                <textarea
                  rows="6"
                  required
                  value={blogForm.content}
                  onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="Write full article body text..."
                />
              </div>

              <label className="flex items-center gap-2 pt-1 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={blogForm.is_published}
                  onChange={(e) => setBlogForm({ ...blogForm, is_published: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span>Publish Article Live on Public Storefront Blog Page</span>
              </label>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBlogModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg shadow-amber-600/20 cursor-pointer"
                >
                  Save Blog Article
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HOMEPAGE REVIEW EDIT / ADD MODAL */}
      {isHomeReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Quote className="text-amber-600" size={20} />
                <span>{editingHomeReview ? 'Edit Homepage Testimonial' : 'Add New Homepage Testimonial'}</span>
              </h3>
              <button
                onClick={() => setIsHomeReviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveHomeReview} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Full Name</label>
                <input
                  type="text"
                  required
                  value={homeReviewForm.name}
                  onChange={(e) => setHomeReviewForm({ ...homeReviewForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="e.g. Kavitha R."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location / Tagline</label>
                  <input
                    type="text"
                    value={homeReviewForm.location}
                    onChange={(e) => setHomeReviewForm({ ...homeReviewForm, location: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="e.g. Chennai, TN"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Star Rating (1 to 5)</label>
                  <select
                    value={homeReviewForm.rating}
                    onChange={(e) => setHomeReviewForm({ ...homeReviewForm, rating: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value={5}>5 Stars ★★★★★</option>
                    <option value={4}>4 Stars ★★★★</option>
                    <option value={3}>3 Stars ★★★</option>
                    <option value={2}>2 Stars ★★</option>
                    <option value={1}>1 Star ★</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Review Quote / Comment</label>
                <textarea
                  rows="4"
                  required
                  value={homeReviewForm.comment}
                  onChange={(e) => setHomeReviewForm({ ...homeReviewForm, comment: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 font-medium focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="Write customer feedback quote..."
                />
              </div>

              <label className="flex items-center gap-2 pt-1 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={homeReviewForm.is_active}
                  onChange={(e) => setHomeReviewForm({ ...homeReviewForm, is_active: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span>Show Live on Homepage Carousel & Grid</span>
              </label>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsHomeReviewModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg shadow-amber-600/20 cursor-pointer"
                >
                  Save Testimonial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER EDIT / ADD MODAL */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <h3 className="text-lg font-black">{editingCustomer ? 'Edit Customer Details' : 'Add New Customer Profile'}</h3>
            <form onSubmit={handleSaveCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Full Name</label>
                <input
                  type="text"
                  required
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={customerForm.phone}
                  onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={customerForm.email}
                  onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Shipping Address</label>
                <textarea
                  rows="2"
                  value={customerForm.address}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCustomerModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-600 text-white rounded-xl font-bold"
                >
                  Save Customer Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MANUAL REVIEW MODAL */}
      {isAddReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <h3 className="text-lg font-black">Add Verified Product Review</h3>
            <form onSubmit={handleSaveNewReview} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Target Product</label>
                <select
                  value={reviewForm.product_id}
                  onChange={(e) => setReviewForm({ ...reviewForm, product_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 font-semibold"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  required
                  value={reviewForm.customer_name}
                  onChange={(e) => setReviewForm({ ...reviewForm, customer_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                  placeholder="Kavitha R. (Verified Buyer)"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rating (1 to 5 Stars)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  required
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Customer Review Message</label>
                <textarea
                  rows="3"
                  required
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
                  placeholder="Sambar aroma is incredible! Pure Tirunelveli Asafoetida..."
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddReviewModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-amber-600 text-white rounded-xl font-bold"
                >
                  Publish Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT INQUIRY NOTE MODAL */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <h3 className="text-lg font-black">Edit B2B Quote Lead Note & Status</h3>
            <div className="space-y-3 text-xs">
              <p><strong>Lead Name:</strong> {selectedInquiry.name} ({selectedInquiry.company_name})</p>
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">Status Workflow</label>
                <select
                  value={selectedInquiry.status}
                  onChange={(e) => setSelectedInquiry({ ...selectedInquiry, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold"
                >
                  <option value="new">New Inquiry</option>
                  <option value="Quotation Sent">Quotation Sent</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed / Deal Finalized</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Admin Internal Follow-up Notes</label>
                <textarea
                  rows="4"
                  value={inquiryAdminNotes}
                  onChange={(e) => setInquiryAdminNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  placeholder="Type internal notes (e.g. Quoted ₹140/kg for 100kg batch on Aug 3)..."
                />
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  onClick={() => setSelectedInquiry(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleUpdateInquiryStatus(selectedInquiry.id, selectedInquiry.status, inquiryAdminNotes)}
                  className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold transition shadow-lg shadow-amber-600/20 cursor-pointer"
                >
                  Save Note & Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HIGH-FIDELITY PRODUCT DETAILS INSPECTION MODAL */}
      {viewingProductDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-900 my-8 space-y-6 max-h-[85vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px] uppercase border border-amber-200">
                    {viewingProductDetail.category || 'Asafoetida'}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full font-extrabold text-[10px] uppercase border ${
                    viewingProductDetail.is_active !== false ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-rose-100 text-rose-800 border-rose-200'
                  }`}>
                    {viewingProductDetail.is_active !== false ? 'Active on Storefront' : 'Hidden / Inactive'}
                  </span>
                  {viewingProductDetail.is_hot_selling && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px] uppercase">
                      🔥 Hot Selling
                    </span>
                  )}
                  {viewingProductDetail.badge && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-extrabold text-[10px] uppercase border border-indigo-200">
                      {viewingProductDetail.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-black text-slate-900">{viewingProductDetail.name}</h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">SKU / Product ID: {viewingProductDetail.id}</p>
              </div>

              <button
                onClick={() => setViewingProductDetail(null)}
                className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 font-bold hover:bg-slate-200 hover:text-slate-800 flex items-center justify-center cursor-pointer transition shrink-0"
              >
                ✕
              </button>
            </div>

            {/* Media & Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
              {/* Product Image Gallery */}
              <div className="sm:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="w-full aspect-square bg-white rounded-xl border border-slate-200 p-2 flex items-center justify-center overflow-hidden shadow-xs">
                  <img loading="lazy" decoding="async"
                    src={viewingProductDetail.image || '/images/asafoetida_cake.webp'}
                    alt={viewingProductDetail.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                
                {Array.isArray(viewingProductDetail.galleryImages) && viewingProductDetail.galleryImages.filter(Boolean).length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Gallery Thumbnails:</span>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {viewingProductDetail.galleryImages.filter(Boolean).map((img, i) => (
                        <img loading="lazy" decoding="async"
                          key={i}
                          src={img}
                          alt={`Thumbnail ${i+1}`}
                          className="w-10 h-10 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Pricing & Stock Overview Cards */}
              <div className="sm:col-span-7 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Sale Price</span>
                    <p className="text-2xl font-black text-amber-950 font-mono">₹{viewingProductDetail.price || viewingProductDetail.sale_price}</p>
                    <p className="text-[10px] text-slate-500 line-through">MRP: ₹{viewingProductDetail.mrp}</p>
                  </div>

                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Customer Savings</span>
                    <p className="text-2xl font-black text-emerald-950 font-mono">{viewingProductDetail.discount || viewingProductDetail.discount_percent || 0}% OFF</p>
                    <p className="text-[10px] text-emerald-700 font-bold">Save ₹{Math.max(0, (viewingProductDetail.mrp || 0) - (viewingProductDetail.price || viewingProductDetail.sale_price || 0))}</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Available Stock</span>
                    <p className="text-xl font-black text-slate-900">{viewingProductDetail.available || viewingProductDetail.stock_quantity || 0} Units</p>
                    <p className="text-[10px] text-slate-500">In Tirunelveli Warehouse</p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Sales</span>
                    <p className="text-xl font-black text-slate-900">{viewingProductDetail.sold || viewingProductDetail.sold_quantity || 0} Sold</p>
                    <p className="text-[10px] text-slate-500">Verified Completed Orders</p>
                  </div>
                </div>

                {/* Rating & Review Stats */}
                <div className="p-3 bg-slate-100 rounded-2xl border border-slate-200 flex items-center justify-between text-xs font-semibold">
                  <div className="flex items-center gap-1.5 text-amber-700 font-bold">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span>{viewingProductDetail.rating || 5.0} Rating Score</span>
                  </div>
                  <span className="text-slate-600">({viewingProductDetail.reviewsCount || viewingProductDetail.reviews_count || 0} Verified Reviews)</span>
                </div>
              </div>
            </div>

            {/* Description & Culinary Story */}
            {viewingProductDetail.description && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">Product Description & Story</h4>
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 p-3.5 rounded-2xl">
                  {viewingProductDetail.description}
                </p>
              </div>
            )}

            {/* Product Variants (if configured) */}
            {Array.isArray(viewingProductDetail.variants) && viewingProductDetail.variants.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={14} className="text-amber-600" /> Selectable Pack Variants ({viewingProductDetail.variants.length})
                </h4>
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3">Variant Name / Size</th>
                        <th className="py-2.5 px-3">MRP</th>
                        <th className="py-2.5 px-3">Sale Price</th>
                        <th className="py-2.5 px-3">Stock Qty</th>
                        <th className="py-2.5 px-3">SKU</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                      {viewingProductDetail.variants.map((v, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-900">{v.name}</td>
                          <td className="py-2.5 px-3 line-through text-slate-400">₹{v.mrp}</td>
                          <td className="py-2.5 px-3 font-extrabold text-amber-700">₹{v.price || v.sale_price}</td>
                          <td className="py-2.5 px-3 font-bold">{v.stock !== undefined ? v.stock : 50} units</td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{v.sku || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Technical Specifications */}
            {viewingProductDetail.specifications && Object.keys(viewingProductDetail.specifications).length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={14} className="text-amber-600" /> Technical Specifications
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {Object.entries(viewingProductDetail.specifications).map(([key, val]) => (
                    <div key={key} className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase capitalize">{key}</span>
                      <p className="font-extrabold text-slate-900">{val}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewingProductDetail(null)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition cursor-pointer text-xs"
              >
                Close Details
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetProd = viewingProductDetail;
                  setViewingProductDetail(null);
                  openEditProductModal(targetProd);
                }}
                className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg shadow-amber-600/20 transition cursor-pointer text-xs flex items-center justify-center gap-1.5"
              >
                <Edit2 size={15} />
                <span>Edit Product Attributes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPREHENSIVE ADD / EDIT PRODUCT MODAL WITH DRAG & DROP UPLOADER */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-900 my-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  {editingProduct ? `Edit Product (${productForm.id})` : 'Add New Product to Catalog'}
                </h3>
                <p className="text-xs text-slate-500">All fields automatically update the customer shop and modal views.</p>
              </div>

              <button
                onClick={() => setIsProductModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 font-bold hover:bg-slate-200 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-6 max-h-[75vh] overflow-y-auto pr-2 text-xs">
              <div className="space-y-4">
                <h4 className="font-black text-amber-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <PackageCheck size={16} /> 1. Basic Product Attributes
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Product SKU / ID</label>
                    <input
                      type="text"
                      required
                      disabled={!!editingProduct}
                      value={productForm.id}
                      onChange={(e) => setProductForm({ ...productForm, id: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-60 disabled:cursor-not-allowed"
                      placeholder="yg-hm-500"
                      title={editingProduct ? 'The ID/SKU of an existing product cannot be changed here — it identifies which row gets updated.' : undefined}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Product Title</label>
                    <input
                      type="text"
                      required
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="Buy Y.G 500g Health Mix (+ Free 50g Hing)"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category</label>
                    <select
                      value={productForm.category}
                      onChange={(e) => {
                        const cat = e.target.value;
                        if (cat === '__add_new__') {
                          setIsAddingCategory(true);
                          return;
                        }
                        const match = categories.find(c => c.name === cat);
                        setProductForm({ ...productForm, category: cat, category_id: match ? match.id : productForm.category_id });
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                      <option value="__add_new__">+ Add New Category...</option>
                    </select>
                    {isAddingCategory && (
                      <div className="mt-2 flex gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCreateCategory(); } }}
                          placeholder="New category name"
                          className="flex-1 bg-white border border-amber-300 rounded-xl px-3.5 py-2 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <button
                          type="button"
                          disabled={isSavingCategory || !newCategoryName.trim()}
                          onClick={handleCreateCategory}
                          className="px-3 py-2 rounded-xl bg-amber-500 text-white font-bold text-sm disabled:opacity-50"
                        >
                          {isSavingCategory ? 'Adding...' : 'Add'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsAddingCategory(false); setNewCategoryName(''); }}
                          className="px-3 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">MRP Price (₹)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={productForm.mrp}
                      onChange={(e) => setProductForm({ ...productForm, mrp: Math.max(0, e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Sale Price (₹)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={productForm.price}
                      onChange={(e) => {
                        const val = Math.max(0, e.target.value);
                        setProductForm({ ...productForm, price: val, sale_price: val });
                      }}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Reward Points Earned</label>
                    <input
                      type="number"
                      min="0"
                      value={productForm.points_value}
                      onChange={(e) => setProductForm({ ...productForm, points_value: Math.max(0, e.target.value) })}
                      placeholder="e.g. 20"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">Points a customer earns for buying this product (default, unless a variant overrides it below).</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Available Stock</label>
                    <input
                      type="number"
                      value={productForm.available}
                      onChange={(e) => setProductForm({ ...productForm, available: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Sold Quantity</label>
                    <input
                      type="number"
                      value={productForm.sold}
                      onChange={(e) => setProductForm({ ...productForm, sold: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Promo Badge Text</label>
                    <input
                      type="text"
                      value={productForm.badge}
                      onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="COMBO OFFER / Best Seller"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 1B: PRODUCT VARIANTS MANAGEMENT */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-amber-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Layers size={16} /> Product Variants (Multiple Sizes / Weights & Pricing)
                    </h4>
                    <p className="text-[11px] text-slate-500">Allow customers to choose different pack sizes (e.g., 50g, 100g, 250g, 500g) on the storefront.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newVar = {
                        id: `v-${Date.now()}`,
                        name: '',
                        mrp: 0,
                        price: 0,
                        stock: 50,
                        sku: `${productForm.id}-v${(productForm.variants || []).length + 1}`
                      };
                      setProductForm({
                        ...productForm,
                        variants: [...(productForm.variants || []), newVar]
                      });
                    }}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-xl text-xs flex items-center gap-1 cursor-pointer shadow-xs"
                  >
                    <Plus size={14} /> Add Variant Option
                  </button>
                </div>

                {(!productForm.variants || productForm.variants.length === 0) ? (
                  <div className="p-4 bg-amber-50/50 border border-amber-200/60 rounded-2xl text-center text-slate-600 text-xs">
                    <p className="font-semibold">No custom variants added yet.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Click "+ Add Variant Option" above to create selectable sizes/weights for this product.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {productForm.variants.map((variant, vIdx) => (
                      <div key={variant.id || vIdx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center shadow-xs">
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Variant Weight/Name</label>
                          <input
                            type="text"
                            required
                            value={variant.name}
                            onChange={(e) => {
                              const updated = [...productForm.variants];
                              updated[vIdx].name = e.target.value;
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            placeholder="e.g. 100g Jar"
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">MRP (₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={variant.mrp}
                            onChange={(e) => {
                              const updated = [...productForm.variants];
                              updated[vIdx].mrp = Math.max(0, e.target.value);
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Sale Price (₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={variant.price}
                            onChange={(e) => {
                              const updated = [...productForm.variants];
                              updated[vIdx].price = Math.max(0, e.target.value);
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Stock Qty</label>
                          <input
                            type="number"
                            value={variant.stock}
                            onChange={(e) => {
                              const updated = [...productForm.variants];
                              updated[vIdx].stock = e.target.value;
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Points Earned</label>
                          <input
                            type="number"
                            min="0"
                            value={variant.points || 0}
                            onChange={(e) => {
                              const updated = [...productForm.variants];
                              updated[vIdx].points = Math.max(0, e.target.value);
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            placeholder="e.g. 15"
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-600 mb-0.5">SKU Code</label>
                          <input
                            type="text"
                            value={variant.sku}
                            onChange={(e) => {
                              const updated = [...productForm.variants];
                              updated[vIdx].sku = e.target.value;
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            placeholder="yg-v-100"
                            className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="sm:col-span-1 flex items-center justify-center pt-3 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = productForm.variants.filter((_, idx) => idx !== vIdx);
                              setProductForm({ ...productForm, variants: updated });
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                            title="Remove Variant"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SECTION 2: PRODUCT GALLERY IMAGES (UP TO 6 IMAGES MAX) */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-amber-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon size={16} /> 2. Product Gallery Images (Up to 6 Images Max)
                    </h4>
                    <p className="text-[11px] text-slate-500">First image is the primary store thumbnail. Drag & drop or click to upload up to 6 product photos.</p>
                  </div>
                  <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full border border-amber-200">
                    {(productForm.galleryList || []).filter(Boolean).length} / 6 Loaded
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
                    const imgUrl = (productForm.galleryList && productForm.galleryList[slotIdx]) || '';
                    const isDragOver = dragOverSlot === slotIdx;
                    return (
                      <div key={slotIdx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2 relative shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                            slotIdx === 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {slotIdx === 0 ? '⭐ Main Cover' : `Slot ${slotIdx + 1}`}
                          </span>
                          {imgUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const newArr = [...(productForm.galleryList || ['', '', '', '', '', ''])];
                                newArr[slotIdx] = '';
                                setProductForm({
                                  ...productForm,
                                  galleryList: newArr,
                                  image: slotIdx === 0 ? (newArr.find(Boolean) || '') : productForm.image
                                });
                              }}
                              className="text-rose-600 hover:text-rose-800 text-[10px] font-bold cursor-pointer"
                            >
                              Remove ✕
                            </button>
                          )}
                        </div>

                        <div
                          className={`w-full aspect-square bg-white rounded-xl border-2 flex items-center justify-center overflow-hidden p-1 relative group transition-colors ${
                            isDragOver ? 'border-amber-500 bg-amber-50 border-solid' : 'border-slate-200 border-dashed'
                          }`}
                          onDragOver={(e) => { e.preventDefault(); setDragOverSlot(slotIdx); }}
                          onDragLeave={() => setDragOverSlot(prev => (prev === slotIdx ? null : prev))}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOverSlot(null);
                            applyGalleryFile(e.dataTransfer.files && e.dataTransfer.files[0], slotIdx);
                          }}
                        >
                          {imgUrl ? (
                            <img loading="lazy" decoding="async" src={imgUrl} alt={`Slot ${slotIdx + 1}`} className="w-full h-full object-contain" />
                          ) : (
                            <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer text-slate-400 hover:text-amber-600">
                              <Upload size={18} />
                              <span className="text-[10px] font-bold mt-1 text-center px-1">Drag & drop or click to upload</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => applyGalleryFile(e.target.files && e.target.files[0], slotIdx)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-amber-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Play size={16} /> Product Video (Optional)
                  </h4>
                  {productForm.video_url && (
                    <button
                      type="button"
                      onClick={() => setProductForm({ ...productForm, video_url: '' })}
                      className="text-rose-600 hover:text-rose-800 text-[10px] font-bold cursor-pointer"
                    >
                      Remove ✕
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">Drag & drop or click to upload a short product video (max {MAX_VIDEO_BYTES / (1024 * 1024)}MB) — shown as an embedded player on the product page.</p>

                {productForm.video_url ? (
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-black aspect-video max-w-sm">
                    <video src={productForm.video_url} controls className="w-full h-full" />
                  </div>
                ) : (
                  <div
                    className={`w-full rounded-xl border-2 flex flex-col items-center justify-center py-8 transition-colors ${
                      isVideoDragOver ? 'border-amber-500 bg-amber-50 border-solid' : 'border-slate-200 border-dashed bg-slate-50'
                    }`}
                    onDragOver={(e) => { e.preventDefault(); setIsVideoDragOver(true); }}
                    onDragLeave={() => setIsVideoDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsVideoDragOver(false);
                      applyVideoFile(e.dataTransfer.files && e.dataTransfer.files[0]);
                    }}
                  >
                    <label className="flex flex-col items-center cursor-pointer text-slate-400 hover:text-amber-600">
                      <Upload size={22} />
                      <span className="text-xs font-bold mt-2">Drag & drop a video here, or click to browse</span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => applyVideoFile(e.target.files && e.target.files[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
                {videoUploadError && (
                  <p className="text-[11px] font-bold text-rose-600">{videoUploadError}</p>
                )}
              </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Detailed Description (Product Story)</label>
                  <textarea
                    rows="3"
                    value={productForm.description}
                    onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

              {/* SECTION 3: SPECIFICATIONS TABLE MATCHING STOREFRONT */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h4 className="font-black text-amber-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={16} /> 3. Technical Specifications
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Brand</label>
                    <input
                      type="text"
                      value={productForm.spec_brand}
                      onChange={(e) => setProductForm({ ...productForm, spec_brand: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Speciality</label>
                    <input
                      type="text"
                      value={productForm.spec_speciality}
                      onChange={(e) => setProductForm({ ...productForm, spec_speciality: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Weight (shown as "Net Weight")</label>
                    <input
                      type="text"
                      value={productForm.spec_weight}
                      onChange={(e) => setProductForm({ ...productForm, spec_weight: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Ingredient Type</label>
                    <input
                      type="text"
                      value={productForm.spec_ingredientType}
                      onChange={(e) => setProductForm({ ...productForm, spec_ingredientType: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Form (Cake/Powder/Granules)</label>
                    <input
                      type="text"
                      value={productForm.spec_form}
                      onChange={(e) => setProductForm({ ...productForm, spec_form: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Country of Origin</label>
                    <input
                      type="text"
                      value={productForm.spec_countryOfOrigin}
                      onChange={(e) => setProductForm({ ...productForm, spec_countryOfOrigin: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4: DISPLAY FLAGS */}
              <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-slate-100">
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_hot_selling}
                    onChange={(e) => setProductForm({ ...productForm, is_hot_selling: e.target.checked })}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span>Feature in Hot Selling Grid</span>
                </label>

                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.is_active}
                    onChange={(e) => setProductForm({ ...productForm, is_active: e.target.checked })}
                    className="w-4 h-4 text-amber-600 rounded"
                  />
                  <span>Product Active on Store</span>
                </label>
              </div>

              <div className="flex items-center gap-4 pt-6 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg shadow-amber-600/25 transition-all"
                >
                  Save Product & Update Storefront
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT COMBO MODAL — its own dedicated form, separate from
          the regular product modal above. */}
      {isComboModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Package className="text-amber-600" size={20} />
                <span>{editingCombo ? 'Edit Combo Pack' : 'Create Combo Pack'}</span>
              </h3>
              <button onClick={() => setIsComboModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCombo} className="space-y-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1 text-xs">Combo Name *</label>
                <input
                  type="text"
                  required
                  value={comboForm.name}
                  onChange={(e) => setComboForm({ ...comboForm, name: e.target.value })}
                  placeholder="e.g. Diwali Special Combo"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">Category</label>
                  <select
                    value={comboForm.category}
                    onChange={(e) => {
                      const cat = e.target.value;
                      const match = categories.find(c => c.name === cat);
                      setComboForm({ ...comboForm, category: cat, category_id: match ? match.id : comboForm.category_id });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">MRP (₹)</label>
                  <input
                    type="number" min="0" step="0.01"
                    value={comboForm.mrp}
                    onChange={(e) => setComboForm({ ...comboForm, mrp: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">Combo Price (₹) *</label>
                  <input
                    type="number" min="0" step="0.01" required
                    value={comboForm.price}
                    onChange={(e) => setComboForm({ ...comboForm, price: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-xs">Description</label>
                <textarea
                  rows={2}
                  value={comboForm.description}
                  onChange={(e) => setComboForm({ ...comboForm, description: e.target.value })}
                  placeholder="Short description shown on the storefront"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-xs">Combo Image</label>
                <div
                  className={`w-full rounded-xl border-2 flex items-center justify-center overflow-hidden transition-colors ${
                    comboDragOver ? 'border-amber-500 bg-amber-50 border-solid' : 'border-slate-200 border-dashed bg-slate-50'
                  } ${comboForm.image ? 'aspect-video' : 'py-8'}`}
                  onDragOver={(e) => { e.preventDefault(); setComboDragOver(true); }}
                  onDragLeave={() => setComboDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setComboDragOver(false);
                    handleComboImageFile(e.dataTransfer.files && e.dataTransfer.files[0]);
                  }}
                >
                  {comboForm.image ? (
                    <div className="relative w-full h-full group">
                      <img loading="lazy" decoding="async" src={comboForm.image} alt="Combo" className="w-full h-full object-contain p-2" />
                      <button
                        type="button"
                        onClick={() => setComboForm({ ...comboForm, image: '' })}
                        className="absolute top-2 right-2 bg-rose-600 text-white text-[10px] font-bold px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center cursor-pointer text-slate-400 hover:text-amber-600">
                      <Upload size={22} />
                      <span className="text-xs font-bold mt-2">Drag & drop or click to upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleComboImageFile(e.target.files && e.target.files[0])}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-amber-700 text-xs uppercase tracking-wider">Combo Contents *</h4>
                    <p className="text-[11px] text-slate-500">Pick from existing products (and optionally a variant) — every item here is what gets added to the customer's cart when they buy this combo.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComboForm({
                      ...comboForm,
                      items: [...(comboForm.items || []), { product_id: '', variant_name: '', quantity: 1 }]
                    })}
                    className="px-3 py-2 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Plus size={14} /> Add Item
                  </button>
                </div>

                {(comboForm.items || []).length === 0 ? (
                  <p className="text-xs text-slate-400 bg-slate-50 rounded-xl p-3 text-center">No items added yet — click "Add Item" to build this combo.</p>
                ) : (
                  <div className="space-y-2">
                    {comboForm.items.map((ci, ciIdx) => {
                      const chosenProduct = products.find(p => String(p.id) === String(ci.product_id) && !p.isCombo);
                      const availableVariants = Array.isArray(chosenProduct?.variants) ? chosenProduct.variants : [];
                      return (
                        <div key={ciIdx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          <div className="sm:col-span-5">
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Product</label>
                            <select
                              value={ci.product_id}
                              onChange={(e) => {
                                const updated = [...comboForm.items];
                                updated[ciIdx] = { ...updated[ciIdx], product_id: e.target.value, variant_name: '' };
                                setComboForm({ ...comboForm, items: updated });
                              }}
                              className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            >
                              <option value="">Select a product...</option>
                              {products.filter(p => !p.isCombo).map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Variant (optional)</label>
                            {availableVariants.length > 0 ? (
                              <select
                                value={ci.variant_name}
                                onChange={(e) => {
                                  const updated = [...comboForm.items];
                                  updated[ciIdx] = { ...updated[ciIdx], variant_name: e.target.value };
                                  setComboForm({ ...comboForm, items: updated });
                                }}
                                className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                              >
                                <option value="">Base product</option>
                                {availableVariants.map((v, vi) => (
                                  <option key={vi} value={v.name}>{v.name}</option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                disabled
                                placeholder="No variants for this product"
                                className="w-full bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-400"
                              />
                            )}
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Qty</label>
                            <input
                              type="number"
                              min="1"
                              value={ci.quantity}
                              onChange={(e) => {
                                const updated = [...comboForm.items];
                                updated[ciIdx] = { ...updated[ciIdx], quantity: Math.max(1, parseInt(e.target.value, 10) || 1) };
                                setComboForm({ ...comboForm, items: updated });
                              }}
                              className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                          </div>

                          <div className="sm:col-span-1 flex items-center justify-center pt-3 sm:pt-0">
                            <button
                              type="button"
                              onClick={() => {
                                const updated = comboForm.items.filter((_, idx) => idx !== ciIdx);
                                setComboForm({ ...comboForm, items: updated });
                              }}
                              className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer"
                              title="Remove Item"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer pt-2 border-t border-slate-100">
                <input
                  type="checkbox"
                  checked={comboForm.is_active}
                  onChange={(e) => setComboForm({ ...comboForm, is_active: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span className="text-xs">Combo Active on Store</span>
              </label>

              <div className="flex items-center gap-4 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsComboModalOpen(false)}
                  className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-lg shadow-amber-600/25 transition-all"
                >
                  {editingCombo ? 'Save Combo' : 'Create Combo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL — requires the current password to be
          re-entered, so a stolen/left-open session alone can't be used to
          silently lock the real owner out. */}
      {isChangePasswordModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <KeyRound className="text-amber-600" size={20} />
                <span>Change Password</span>
              </h3>
              <button onClick={() => setIsChangePasswordModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            {changePasswordSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-5 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
                <p className="text-sm font-bold">Password changed successfully!</p>
                <p className="text-[11px] text-emerald-700">Any other device/browser logged into this account has been signed out — this one stays logged in.</p>
                <button
                  onClick={() => setIsChangePasswordModalOpen(false)}
                  className="mt-2 bg-emerald-700 text-white text-xs font-bold px-5 py-2 rounded-full hover:bg-emerald-800 transition"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-3">
                {changePasswordError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-bold">
                    ⚠️ {changePasswordError}
                  </div>
                )}
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">Current Password</label>
                  <input
                    type="password"
                    required
                    value={changePasswordForm.current_password}
                    onChange={(e) => setChangePasswordForm({ ...changePasswordForm, current_password: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">New Password (min. 8 characters)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={changePasswordForm.new_password}
                    onChange={(e) => setChangePasswordForm({ ...changePasswordForm, new_password: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={changePasswordForm.confirm_password}
                    onChange={(e) => setChangePasswordForm({ ...changePasswordForm, confirm_password: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-xl font-bold text-sm shadow-lg shadow-amber-600/25 transition-all"
                >
                  {isSavingPassword ? 'Saving...' : 'Change Password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* High-Resolution Review Image Lightbox Modal */}
      {previewModalImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in"
          onClick={() => setPreviewModalImage(null)}
        >
          <div 
            className="relative max-w-3xl max-h-[85vh] bg-white rounded-3xl p-4 shadow-2xl border border-slate-200 overflow-hidden flex flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewModalImage(null)}
              className="absolute top-4 right-4 bg-slate-900 hover:bg-black text-white p-2 rounded-full shadow-lg transition z-10"
              title="Close Preview"
            >
              <X size={20} />
            </button>
            <img loading="lazy" decoding="async"
              src={previewModalImage}
              alt="Customer Review Attached Image"
              className="max-w-full max-h-[75vh] object-contain rounded-2xl p-1"
            />
            <p className="text-xs font-bold text-slate-700 mt-2 text-center">Admin Inspection: Customer Attached Unboxing Photo</p>
          </div>
        </div>
      )}

      {/* MANUAL TICKET VERIFICATION MODAL */}
      {isTicketModalOpen && selectedTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-fade-in font-sans">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Shield className="text-rose-600" size={20} />
                  <span>Manual Ticket Verification: #{selectedTicket.id}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Inspect dispute details & update manual verification status</p>
              </div>
              <button
                onClick={() => setIsTicketModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Summary Details */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">Order ID</span>
                  <span className="font-mono font-black text-amber-700 text-sm">{selectedTicket.order_id}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">Dispute Reason</span>
                  <span className="font-bold text-slate-900">{selectedTicket.category}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">Customer Name</span>
                  <span className="font-bold text-slate-900">{selectedTicket.customer_name}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block text-[10px] uppercase">Mobile Number</span>
                  <a href={`https://wa.me/${selectedTicket.customer_phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="font-mono font-bold text-emerald-700 hover:underline">
                    {selectedTicket.customer_phone} 💬
                  </a>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-2">
                <span className="text-slate-400 font-bold block text-[10px] uppercase mb-1">Customer Comments / Notes</span>
                <p className="text-slate-800 font-medium bg-white p-3 rounded-xl border border-slate-200 whitespace-pre-line">
                  {selectedTicket.description}
                </p>
              </div>
            </div>

            {/* Admin Form */}
            <form onSubmit={async (e) => {
              e.preventDefault();
              const token = adminUser?.token || 'token';
              const res = await apiService.updateAdminTicket(token, selectedTicket.id, ticketStatusForm, ticketAdminNotes);
              if (!res.success) {
                alert(`⚠️ ${res.message || 'Failed to save ticket to the database.'}`);
                return;
              }

              const updated = tickets.map(t => {
                if (t.id === selectedTicket.id) {
                  return {
                    ...t,
                    status: ticketStatusForm,
                    admin_notes: ticketAdminNotes
                  };
                }
                return t;
              });
              setTickets(updated);
              window.dispatchEvent(new Event('yg_data_updated'));
    try { localStorage.setItem('yg_data_sync_tick', String(Date.now())); } catch (e) {}
              setIsTicketModalOpen(false);
              setSelectedTicket(null);
            }} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Verification Status *</label>
                <select
                  value={ticketStatusForm}
                  onChange={(e) => setTicketStatusForm(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Pending Manual Verification">🟡 Pending Manual Verification</option>
                  <option value="Verified & Approved">🟢 Verified & Approved (Dispatch Replacement / Refund)</option>
                  <option value="Rejected">🔴 Rejected (Invalid / Video Verification Failed)</option>
                  <option value="Resolved">🔵 Resolved & Closed</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Admin Resolution Notes / Internal Comments</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Unboxing video verified. Replacement parcel dispatched via BlueDart AWB #9842011..."
                  value={ticketAdminNotes}
                  onChange={(e) => setTicketAdminNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsTicketModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-xl text-xs shadow-md transition cursor-pointer"
                >
                  Save Verification Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
