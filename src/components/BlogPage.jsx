import React, { useState } from 'react';
import { Heart, X, Send, PenSquare, Gift, Upload, ListChecks, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { apiService } from '../services/api';
import { optimizeImageFile } from '../utils/imageOptimizer';

export const DEFAULT_BLOGS = [
  {
    id: 1,
    title: '5 Incredible Health Benefits of Pure Asafoetida (Hing) in Daily South Indian Cooking',
    slug: 'health-benefits-pure-asafoetida-hing',
    author: 'Y.G Culinary Research Team',
    category: 'Wellness & Health',
    created_at: '2026-08-01',
    image: '/images/asafoetida_cake.webp',
    excerpt: 'Discover why Tirunelveli Asafoetida (Hing) is more than just a culinary spice. From relieving bloating and gas to improving digestion and respiratory health, learn how Y.G Hing elevates Indian meals.',
    content: `Asafoetida (Hing) has been an indispensable pillar of Indian Ayurveda and South Indian cooking for centuries. Derived from the natural gum resin of Ferula plants, compounded Asafoetida delivers a distinct savory aroma essential for sambar, rasam, and tadka.

1. **Relieves Digestive Gas & Bloating**: Hing contains natural anti-spasmodic properties that reduce gastrointestinal cramps, flatulence, and IBS symptoms. A pinch of Y.G Hing powder dissolved in warm buttermilk acts as an instant home remedy for digestion.

2. **Enhances Gut Immunity**: Pure Hing blocks harmful bacterial overgrowth in the digestive tract, ensuring optimal nutrient absorption.

3. **Natural Anti-Inflammatory**: High in antioxidants and ferulic acid, daily consumption supports respiratory health and eases asthma or bronchitis congestion.

4. **Regulates Blood Sugar**: Studies indicate that ferulic acid in Asafoetida assists in regulating blood glucose levels when consumed regularly in spice blends.

5. **Essential for Sattvic & Jain Cooking**: For diets that exclude onion and garlic, Y.G Asafoetida provides that rich, umami depth and savory aroma without garlic irritants.`
  },
  {
    id: 2,
    title: 'Traditional South Indian Asafoetida Chicken Curry Recipe — Authentic Tirunelveli Style',
    slug: 'asafoetida-chicken-curry-recipe',
    author: 'Chef S. Subramanian',
    category: 'Recipe Guides',
    created_at: '2026-08-02',
    image: '/images/asafoetida_powder.png',
    excerpt: 'Elevate your sunday chicken gravy with a secret pinch of Y.G Premium Hing Cake. This authentic Tirunelveli recipe infused with roasted spices will make your kitchen smell divine!',
    content: `Tirunelveli cuisine is renowned across Tamil Nadu for its aromatic spice blends. Adding a small piece of Y.G Asafoetida Cake diluted in warm water during chicken marination transforms the gravy into a restaurant-quality dish.

### Ingredients:
- 500g Fresh Chicken (Curry Cut)
- 10g **Y.G Premium Asafoetida Cake (diluted in 2 tbsp warm water)**
- 2 Large Onions (Finely Chopped)
- 2 Tomatoes (Pureed)
- 1 tbsp Ginger-Garlic Paste
- 2 tbsp Mayil/Y.G Special Chicken Masala Powder
- Fresh Curry Leaves & Mustard Seeds for Tadka

### Method:
1. Marinate chicken with turmeric, salt, and diluted Y.G Asafoetida liquid for 20 minutes.
2. Heat sesame oil in a clay pot. Temper with mustard seeds and curry leaves.
3. Saute onions until golden brown, add ginger-garlic paste and tomato puree.
4. Add marinated chicken and Y.G Chicken Masala. Cook covered on low heat for 25 minutes until chicken is tender and oil floats to top.
5. Garnish with coriander and serve hot with steamed rice or parotta!`
  },
  {
    id: 3,
    title: 'Why Sprouted Multigrain Health Mix is the Best Breakfast Choice for Toddlers & Seniors',
    slug: 'sprouted-multigrain-health-mix-benefits',
    author: 'Nutritionist Dr. Meenakshi R.',
    category: 'Nutrition & Family',
    created_at: '2026-08-03',
    image: '/images/health_mix.webp',
    excerpt: 'Nourish your family with 27 natural sprouted grains, nuts, and pulses. Learn why sprouting increases protein absorption by 300% and provides sustained energy all day.',
    content: `Y.G Sprouted Multigrain Health Mix combines 27 carefully selected ingredients including Ragi, Kambu, Wheat, Almonds, Cashews, Cardamom, and Green Gram. Sprouting activates enzymes that break down complex starches into easily digestible nutrients.

### Key Benefits:
- **3x Higher Nutrient Bioavailability**: Sprouting neutralizes phytic acid, allowing maximum absorption of Iron, Calcium, and Zinc.
- **Zero Added Sugar**: 100% natural grain sweetness — ideal for diabetic seniors and growing toddlers.
- **Rich in Dietary Fiber**: Promotes healthy bowel movements and prevents infant constipation.`
  }
];

function ReferralBanner({ currentUser, onOpenSubmit, onOpenAuth, onOpenMySubmissions }) {
  const [imgError, setImgError] = useState(false);
  const bannerImage = '/images/banner_all_products.webp';

  return (
    <div className="relative w-full aspect-[16/3] min-h-[140px] sm:min-h-[180px] rounded-3xl overflow-hidden border border-amber-200/80 bg-amber-950 flex flex-col justify-center items-start p-6 sm:p-10 text-white group mb-10">
      {!imgError && (
        <img loading="lazy" decoding="async"
          src={bannerImage}
          alt="Write a Blog, Earn Rewards"
          onError={() => setImgError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-102"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-transparent" />
      <div className="relative z-10 space-y-2 max-w-xl">
        <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-amber-300 uppercase tracking-widest bg-amber-900/80 px-3 py-1 rounded-full border border-amber-700">
          <Gift className="w-3.5 h-3.5" /> Y.G® Rewards
        </span>
        <h3 className="text-lg sm:text-2xl font-extrabold font-serif leading-tight">
          Write a Blog or Refer a Friend — Earn Points, Use Instead of Cash
        </h3>
        <p className="text-xs sm:text-sm text-amber-100/90">
          Get points for every approved blog post and every friend who joins with your referral code — redeem them for a discount at checkout.
        </p>
        <div className="pt-2 flex flex-wrap gap-2">
          <button
            onClick={() => currentUser ? onOpenSubmit() : onOpenAuth('login', 'Log in to write a blog post and start earning points.')}
            className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-full transition inline-flex items-center gap-1.5"
          >
            <PenSquare className="w-3.5 h-3.5" /> Write a Blog
          </button>
          {currentUser && (
            <button
              onClick={onOpenMySubmissions}
              className="bg-white/10 hover:bg-white/20 border border-white/30 text-white text-xs font-bold px-4 py-2 rounded-full transition inline-flex items-center gap-1.5"
            >
              <ListChecks className="w-3.5 h-3.5" /> My Submissions
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BlogPage({ initialBlogs = DEFAULT_BLOGS, initialSlug = null, onSelectBlog, currentUser, onOpenAuth }) {
  const [blogs, setBlogs] = useState(initialBlogs);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [submitForm, setSubmitForm] = useState({ title: '', excerpt: '', content: '', category: 'Recipes & Wellness', image: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState('');
  const [isMySubmissionsOpen, setIsMySubmissionsOpen] = useState(false);
  const [mySubmissions, setMySubmissions] = useState(null);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  const openMySubmissions = async () => {
    setIsMySubmissionsOpen(true);
    setLoadingSubmissions(true);
    const res = await apiService.fetchMyBlogSubmissions(currentUser.token);
    setMySubmissions(Array.isArray(res) ? res : []);
    setLoadingSubmissions(false);
  };
  // Optimistic like state, keyed by blog id — merged over whatever list.php
  // last returned so a like/unlike click doesn't need a full re-fetch.
  const [likeOverrides, setLikeOverrides] = useState({});

  React.useEffect(() => {
    // Sync to whatever the real fetch found, including a genuinely empty
    // result — App.jsx starts with the bundled DEFAULT_BLOGS as an instant
    // paint before its own database fetch resolves, then updates this prop
    // once it does. Requiring .length > 0 here meant that once the real
    // (empty) result arrived, this component refused to accept it and kept
    // showing the 3 bundled demo posts forever instead of the true empty
    // state.
    if (Array.isArray(initialBlogs)) {
      setBlogs(initialBlogs);
    }
  }, [initialBlogs]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingBlog, setReadingBlog] = useState(null);

  // Deep-link support: /blog/{slug} should open straight to that post once
  // the (possibly still-loading) blog list contains a match.
  React.useEffect(() => {
    if (!initialSlug || readingBlog) return;
    const match = blogs.find(b => b.slug === initialSlug);
    if (match) setReadingBlog(match);
  }, [initialSlug, blogs]);

  const openBlog = (blog) => {
    setReadingBlog(blog);
    if (onSelectBlog) onSelectBlog(blog);
  };

  const getLikeState = (blog) => {
    const override = likeOverrides[blog.id];
    if (override) return override;
    return { liked: !!blog.liked_by_me, count: blog.likes_count || 0 };
  };

  const handleToggleLike = async (blog) => {
    if (!currentUser) {
      onOpenAuth && onOpenAuth('login', 'Log in to like a blog post.');
      return;
    }
    const current = getLikeState(blog);
    // Optimistic flip so the UI feels instant; corrected below once the
    // server responds (or reverted if the request fails).
    setLikeOverrides(prev => ({ ...prev, [blog.id]: { liked: !current.liked, count: current.count + (current.liked ? -1 : 1) } }));
    const res = await apiService.toggleBlogLike(currentUser.token, blog.id);
    if (res.success) {
      setLikeOverrides(prev => ({ ...prev, [blog.id]: { liked: res.data.liked, count: res.data.likes_count } }));
    } else {
      setLikeOverrides(prev => ({ ...prev, [blog.id]: current }));
    }
  };

  const handleSubmitBlog = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!submitForm.title.trim() || !submitForm.excerpt.trim() || !submitForm.content.trim()) {
      setSubmitResult('error:Title, excerpt, and content are all required.');
      return;
    }
    setSubmitting(true);
    const res = await apiService.submitBlog(currentUser.token, submitForm);
    setSubmitting(false);
    if (res.success) {
      setSubmitResult('success:' + res.message);
      setSubmitForm({ title: '', excerpt: '', content: '', category: 'Recipes & Wellness', image: '' });
    } else {
      setSubmitResult('error:' + (res.message || 'Failed to submit your blog post.'));
    }
  };

  const handleCoverImageDrop = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const res = await optimizeImageFile(file, 1000, 0.82);
      setSubmitForm(prev => ({ ...prev, image: res.dataUrl }));
    } catch (err) {
      console.error('Failed to optimize cover image:', err);
    }
  };

  // Derived from the actual blog posts rather than a hardcoded list, so a
  // filter pill can never claim a category that no post actually has (the
  // previous hardcoded list included "Recipes & Wellness", which no post
  // was ever tagged with — a permanently dead filter).
  const categories = ['All', ...Array.from(new Set(blogs.map(b => b.category).filter(Boolean))).sort()];

  const filteredBlogs = blogs.filter(b => {
    const matchCat = selectedCategory === 'All' || b.category === selectedCategory;
    const matchSearch = b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        b.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
      {/* Blog Hero Header */}
      <div className="bg-gradient-to-br from-amber-50 via-amber-100 to-yellow-50 text-slate-900 p-8 sm:p-12 rounded-3xl mb-10 shadow-2xl relative overflow-hidden border border-amber-200">
        <div className="relative z-10 max-w-3xl">
          <span className="bg-amber-900/90 text-amber-100 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-amber-700 inline-block mb-3">
            MAYIL AGRO FOODS BLOG & RECIPES
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-serif mb-4 leading-tight">
            Heritage Spice Recipes & Digestive Wellness Tips
          </h1>
          <p className="text-amber-800 text-sm sm:text-base leading-relaxed">
            Explore traditional Tirunelveli cooking secrets, Asafoetida health benefits, and family nutrition guides curated by the Y.G® culinary team since 1932.
          </p>
        </div>
      </div>

      <ReferralBanner
        currentUser={currentUser}
        onOpenSubmit={() => { setSubmitResult(''); setIsSubmitModalOpen(true); }}
        onOpenAuth={onOpenAuth}
        onOpenMySubmissions={openMySubmissions}
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? 'bg-amber-800 text-white shadow-md'
                  : 'bg-amber-900/90 text-amber-50 hover:bg-amber-950'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <input
            type="text"
            placeholder="Search articles or recipes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-amber-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-amber-600 shadow-sm"
          />
          <span className="absolute left-3 top-3 text-amber-700 text-xs">🔍</span>
        </div>
      </div>

      {/* Blog Posts Grid */}
      {filteredBlogs.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-amber-100 p-8">
          <p className="text-slate-500 text-sm">No blog articles match your filter criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredBlogs.map(blog => {
            const likeState = getLikeState(blog);
            return (
            <article
              key={blog.id}
              className="bg-white rounded-3xl overflow-hidden border border-amber-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
            >
              <div className="h-48 overflow-hidden bg-amber-50 relative">
                <img loading="lazy" decoding="async"
                  src={blog.image || '/images/asafoetida_cake.webp'}
                  alt={blog.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 bg-amber-950/80 backdrop-blur-md text-amber-300 text-[10px] font-bold px-3 py-1 rounded-full border border-amber-500/30">
                  {blog.category}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); handleToggleLike(blog); }}
                  className={`absolute top-3 right-3 flex items-center gap-1 backdrop-blur-md text-[10px] font-bold px-2.5 py-1 rounded-full border transition ${
                    likeState.liked ? 'bg-rose-600 text-white border-rose-500' : 'bg-black/50 text-white border-white/30 hover:bg-rose-600 hover:border-rose-500'
                  }`}
                  title={likeState.liked ? 'Unlike' : 'Like this post'}
                >
                  <Heart className="w-3 h-3" fill={likeState.liked ? 'currentColor' : 'none'} />
                  <span>{likeState.count}</span>
                </button>
              </div>

              <div className="p-6 flex-1 flex flex-col">
                <div className="text-[11px] text-amber-800 font-semibold mb-2 flex items-center gap-2">
                  <span>📅 {blog.created_at}</span>
                  <span>•</span>
                  <span>✍️ {blog.author}</span>
                </div>

                <h3 className="font-serif font-bold text-lg text-slate-900 group-hover:text-amber-800 transition-colors mb-3 line-clamp-2">
                  {blog.title}
                </h3>

                <p className="text-slate-600 text-xs leading-relaxed line-clamp-3 mb-6 flex-1">
                  {blog.excerpt}
                </p>

                <button
                  onClick={() => openBlog(blog)}
                  className="w-full py-2.5 bg-amber-800 hover:bg-amber-900 text-amber-50 rounded-xl text-xs font-bold transition-all border border-amber-700 text-center"
                >
                  Read Full Article →
                </button>
              </div>
            </article>
            );
          })}
        </div>
      )}

      {/* Article Reader Modal */}
      {readingBlog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFDF7] rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto relative shadow-2xl border border-amber-200 p-6 sm:p-8">
            <button
              onClick={() => openBlog(null)}
              className="absolute top-4 right-4 bg-amber-900/10 hover:bg-amber-900/20 text-amber-950 w-9 h-9 rounded-full flex items-center justify-center font-bold"
            >
              ✕
            </button>

            <span className="text-amber-700 text-xs font-bold uppercase tracking-wider block mb-2">
              {readingBlog.category} • {readingBlog.created_at}
            </span>

            <h2 className="text-2xl sm:text-3xl font-extrabold font-serif text-slate-900 mb-4">
              {readingBlog.title}
            </h2>

            <div className="flex items-center gap-3 text-xs text-slate-500 mb-6 pb-4 border-b border-amber-200">
              <span className="font-semibold text-amber-900">Written by {readingBlog.author}</span>
              <span>•</span>
              <span>Y.G® Heritage Blog</span>
            </div>

            <div className="mb-6 rounded-2xl overflow-hidden max-h-72">
              <img loading="lazy" decoding="async" src={readingBlog.image} alt={readingBlog.title} className="w-full h-full object-cover" />
            </div>

            <div className="prose prose-amber max-w-none text-slate-700 text-sm leading-relaxed whitespace-pre-line space-y-4">
              {readingBlog.content}
            </div>

            <div className="mt-8 pt-6 border-t border-amber-200 flex items-center justify-between">
              {(() => {
                const likeState = getLikeState(readingBlog);
                return (
                  <button
                    onClick={() => handleToggleLike(readingBlog)}
                    className={`flex items-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl border transition ${
                      likeState.liked ? 'bg-rose-600 text-white border-rose-500' : 'bg-white text-rose-600 border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    <Heart className="w-4 h-4" fill={likeState.liked ? 'currentColor' : 'none'} />
                    <span>{likeState.liked ? 'Liked' : 'Like'} ({likeState.count})</span>
                  </button>
                );
              })()}
              <button
                onClick={() => openBlog(null)}
                className="px-6 py-2.5 bg-amber-800 text-white rounded-xl text-xs font-bold hover:bg-amber-900"
              >
                Close Article
              </button>
            </div>
          </div>
        </div>
      )}

      {/* My Submissions Modal — status tracker so writing a post isn't a
          black box: without this, a customer had no way to find out if
          their post was approved, rejected, or still pending review. */}
      {isMySubmissionsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-y-auto relative shadow-2xl border border-amber-200 p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-lg font-serif flex items-center gap-2">
                <ListChecks className="w-5 h-5 text-amber-700" /> My Blog Submissions
              </h3>
              <button onClick={() => setIsMySubmissionsOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingSubmissions ? (
              <p className="text-xs text-slate-500 text-center py-8">Loading your submissions...</p>
            ) : !mySubmissions || mySubmissions.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <p className="text-sm text-slate-500">You haven't submitted any blog posts yet.</p>
                <button
                  onClick={() => { setIsMySubmissionsOpen(false); setSubmitResult(''); setIsSubmitModalOpen(true); }}
                  className="inline-flex items-center gap-1.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold px-4 py-2 rounded-full transition"
                >
                  <PenSquare className="w-3.5 h-3.5" /> Write Your First Post
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {mySubmissions.map(b => {
                  const statusMeta = {
                    approved: { label: 'Approved & Live', icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                    pending: { label: 'Pending Review', icon: Clock, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                    rejected: { label: 'Not Approved', icon: XCircle, cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                  }[b.status] || { label: b.status, icon: Clock, cls: 'bg-slate-50 text-slate-600 border-slate-200' };
                  const StatusIcon = statusMeta.icon;
                  return (
                    <div key={b.id} className="border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900 text-sm truncate">{b.title}</h4>
                        <p className="text-[11px] text-slate-500">{b.category} · Submitted {b.created_at}</p>
                      </div>
                      <span className={`shrink-0 inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${statusMeta.cls}`}>
                        <StatusIcon className="w-3.5 h-3.5" /> {statusMeta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Submit Your Blog Modal */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto relative shadow-2xl border border-amber-200 p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-amber-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-lg font-serif flex items-center gap-2">
                <PenSquare className="w-5 h-5 text-amber-700" /> Write a Blog Post
              </h3>
              <button
                onClick={() => setIsSubmitModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitResult.startsWith('success:') ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-5 text-center space-y-2">
                <p className="text-sm font-bold">{submitResult.replace('success:', '')}</p>
                <button
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="mt-2 bg-emerald-700 text-white text-xs font-bold px-5 py-2 rounded-full hover:bg-emerald-800 transition"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitBlog} className="space-y-3 text-xs">
                {submitResult.startsWith('error:') && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 font-bold">
                    ⚠️ {submitResult.replace('error:', '')}
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Title *</label>
                  <input
                    type="text" required
                    value={submitForm.title}
                    onChange={(e) => setSubmitForm({ ...submitForm, title: e.target.value })}
                    placeholder="e.g. My Grandmother's Asafoetida Rasam Secret"
                    className="w-full px-3 py-2.5 rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={submitForm.category}
                    onChange={(e) => setSubmitForm({ ...submitForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-800"
                  >
                    <option>Recipes & Wellness</option>
                    <option>Recipe Guides</option>
                    <option>Wellness & Health</option>
                    <option>Nutrition & Family</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Short Excerpt *</label>
                  <textarea
                    required rows={2}
                    value={submitForm.excerpt}
                    onChange={(e) => setSubmitForm({ ...submitForm, excerpt: e.target.value })}
                    placeholder="A 1-2 sentence summary shown on the blog card"
                    className="w-full px-3 py-2.5 rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Full Content *</label>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      {submitForm.content.trim() ? submitForm.content.trim().split(/\s+/).length : 0} words
                    </span>
                  </div>
                  <textarea
                    required rows={16}
                    value={submitForm.content}
                    onChange={(e) => setSubmitForm({ ...submitForm, content: e.target.value })}
                    placeholder="Write your full blog post here — leave a blank line between paragraphs, they'll be preserved when published."
                    className="w-full px-3 py-2.5 rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium resize-y"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Cover Image (optional)</label>
                  <label className="flex items-center gap-2 justify-center border border-dashed border-amber-300 rounded-xl p-4 cursor-pointer hover:bg-amber-50/50 transition">
                    {submitForm.image ? (
                      <img src={submitForm.image} alt="Cover preview" className="h-20 object-contain rounded-lg" />
                    ) : (
                      <span className="flex items-center gap-1.5 text-slate-500 font-medium"><Upload className="w-4 h-4" /> Upload a cover photo</span>
                    )}
                    <input type="file" accept="image/*" onChange={handleCoverImageDrop} className="hidden" />
                  </label>
                </div>

                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  Your post will be reviewed by our team before it appears publicly. Approved posts earn you reward points!
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs py-3 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit for Review'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
