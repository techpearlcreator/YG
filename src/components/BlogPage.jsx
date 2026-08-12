import React, { useState } from 'react';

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

export default function BlogPage({ initialBlogs = DEFAULT_BLOGS, initialSlug = null, onSelectBlog }) {
  const [blogs, setBlogs] = useState(initialBlogs);

  React.useEffect(() => {
    if (initialBlogs && initialBlogs.length > 0) {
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
      <div className="bg-gradient-to-br from-amber-950 via-amber-900 to-yellow-950 text-amber-50 p-8 sm:p-12 rounded-3xl mb-10 shadow-2xl relative overflow-hidden border border-amber-700/50">
        <div className="relative z-10 max-w-3xl">
          <span className="bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full border border-amber-400/30 inline-block mb-3">
            MAYIL AGRO FOODS BLOG & RECIPES
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-serif mb-4 leading-tight">
            Heritage Spice Recipes & Digestive Wellness Tips
          </h1>
          <p className="text-amber-200 text-sm sm:text-base leading-relaxed">
            Explore traditional Tirunelveli cooking secrets, Asafoetida health benefits, and family nutrition guides curated by the Y.G® culinary team since 1932.
          </p>
        </div>
      </div>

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
                  : 'bg-amber-100/70 text-amber-900 hover:bg-amber-200'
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
          {filteredBlogs.map(blog => (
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
                  className="w-full py-2.5 bg-amber-50 hover:bg-amber-800 text-amber-900 hover:text-white rounded-xl text-xs font-bold transition-all border border-amber-200 text-center"
                >
                  Read Full Article →
                </button>
              </div>
            </article>
          ))}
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

            <div className="mt-8 pt-6 border-t border-amber-200 flex justify-end">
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
    </div>
  );
}
