/**
 * Regenerates public/sitemap.xml from the live database (via the public
 * API), so product/blog entries always match what's actually live instead
 * of going stale the moment the catalog changes. Run before/alongside the
 * prerender step: `npm run build:seo` does both.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, '..', 'public', 'sitemap.xml');
const SITE_URL = 'https://yghing.com';
const API_URL = process.env.PRERENDER_API_URL || 'http://localhost:8000';

async function fetchJson(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch (e) {
    console.warn(`[sitemap] Could not fetch ${url}: ${e.message}`);
    return [];
  }
}

function urlEntry({ loc, lastmod, changefreq, priority, image }) {
  const imageBlock = image
    ? `\n    <image:image>\n      <image:loc>${image.loc}</image:loc>\n      <image:title>${image.title}</image:title>\n    </image:image>`
    : '';
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>${imageBlock}\n  </url>`;
}

async function main() {
  const today = new Date().toISOString().split('T')[0];
  const entries = [];

  entries.push(urlEntry({ loc: `${SITE_URL}/`, lastmod: today, changefreq: 'daily', priority: '1.0' }));
  entries.push(urlEntry({ loc: `${SITE_URL}/products`, lastmod: today, changefreq: 'daily', priority: '0.9' }));

  const products = await fetchJson(`${API_URL}/api/products/list.php`);
  for (const p of products) {
    entries.push(urlEntry({
      loc: `${SITE_URL}/products/${p.id}`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.8',
      image: p.image ? { loc: p.image.startsWith('http') ? p.image : `${SITE_URL}${p.image}`, title: p.name.replace(/&/g, '&amp;') } : null
    }));
  }

  entries.push(urlEntry({ loc: `${SITE_URL}/about`, lastmod: today, changefreq: 'monthly', priority: '0.7' }));
  entries.push(urlEntry({ loc: `${SITE_URL}/white-labeling`, lastmod: today, changefreq: 'monthly', priority: '0.7' }));
  entries.push(urlEntry({ loc: `${SITE_URL}/export`, lastmod: today, changefreq: 'monthly', priority: '0.7' }));
  entries.push(urlEntry({ loc: `${SITE_URL}/contact`, lastmod: today, changefreq: 'monthly', priority: '0.7' }));
  entries.push(urlEntry({ loc: `${SITE_URL}/blog`, lastmod: today, changefreq: 'weekly', priority: '0.7' }));

  const blogs = await fetchJson(`${API_URL}/api/blogs/list.php`);
  for (const b of blogs) {
    entries.push(urlEntry({
      loc: `${SITE_URL}/blog/${b.slug}`,
      lastmod: (b.updated_at || b.created_at || today).split(' ')[0],
      changefreq: 'monthly',
      priority: '0.6'
    }));
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n\n${entries.join('\n\n')}\n\n</urlset>\n`;

  writeFileSync(OUT_PATH, xml, 'utf-8');
  console.log(`[sitemap] Wrote ${entries.length} URLs to public/sitemap.xml`);
}

main();
