/**
 * Maps the app's page/selection state to real, distinct, bookmarkable URLs
 * (and back) using the native History API — no router library needed since
 * navigation already flows through one `activePage` state + a handful of
 * selection states (selectedProduct, blog post being read).
 *
 * Without this, the app was a single URL ("/") no matter what page was
 * showing: nothing was independently linkable or crawlable, so search
 * engines could only ever index the homepage regardless of how much
 * per-page SEO metadata existed.
 */

const STATIC_PAGE_PATHS = {
  'home': '/',
  'products': '/products',
  'about': '/about',
  'white-labeling': '/white-labeling',
  'export': '/export',
  'contact': '/contact',
  'blog': '/blog',
  'track-order': '/track-order',
  'checkout': '/checkout',
  'admin-login': '/admin',
  'admin-dashboard': '/admin/dashboard'
};

export function getPathForState({ activePage, selectedProduct, readingBlogSlug }) {
  if (selectedProduct) return `/products/${selectedProduct.id}`;
  if (activePage === 'blog' && readingBlogSlug) return `/blog/${readingBlogSlug}`;
  return STATIC_PAGE_PATHS[activePage] || '/';
}

/**
 * Parses a pathname into { activePage, productId, blogSlug }. Falls back to
 * 'home' for anything unrecognized (e.g. a stale/invalid bookmarked URL)
 * rather than showing a blank page.
 */
export function getStateForPath(pathname) {
  const path = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';

  if (path === '/admin') return { activePage: 'admin-login' };
  if (path === '/admin/dashboard') return { activePage: 'admin-dashboard' };

  const productMatch = path.match(/^\/products\/([^/]+)$/);
  if (productMatch) return { activePage: 'products', productId: decodeURIComponent(productMatch[1]) };

  const blogMatch = path.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) return { activePage: 'blog', blogSlug: decodeURIComponent(blogMatch[1]) };

  for (const [page, p] of Object.entries(STATIC_PAGE_PATHS)) {
    if (p !== '/' && path === p) return { activePage: page };
  }

  return { activePage: 'home' };
}
