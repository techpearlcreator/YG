/**
 * Post-build static prerendering for AEO/GEO (AI answer engines and other
 * crawlers that don't execute JavaScript).
 *
 * The app is a client-rendered SPA — real users always get the fast,
 * interactive experience via the normal bundle. This script separately
 * visits each known route in a real browser (after `vite build`, against
 * `vite preview`) and overwrites that route's HTML file in dist/ with the
 * fully-rendered DOM, so a crawler that never runs JS still sees real
 * content on first load. The page's own <script> tags are preserved in the
 * captured HTML, so it still boots and hydrates normally for real visitors
 * who land on a prerendered URL.
 *
 * Uses playwright-core (no bundled browser download) driving the system's
 * installed Edge, since a real browser is required to execute the SPA's JS
 * before capturing the DOM.
 */
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PREVIEW_PORT = 4173;
const PREVIEW_URL = `http://localhost:${PREVIEW_PORT}`;
const API_URL = process.env.PRERENDER_API_URL || 'http://localhost:8000';

const EDGE_PATH = process.env.PRERENDER_EDGE_PATH
  || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const STATIC_ROUTES = [
  '/', '/products', '/about', '/white-labeling', '/export', '/contact', '/blog', '/track-order'
];

async function fetchJson(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (e) {
    console.warn(`[prerender] Could not fetch ${url}: ${e.message}`);
    return null;
  }
}

async function collectRoutes() {
  const routes = new Set(STATIC_ROUTES);

  const products = await fetchJson(`${API_URL}/api/products/list.php`);
  if (Array.isArray(products)) {
    for (const p of products) routes.add(`/products/${p.id}`);
  }

  const blogs = await fetchJson(`${API_URL}/api/blogs/list.php`);
  if (Array.isArray(blogs)) {
    for (const b of blogs) routes.add(`/blog/${b.slug}`);
  }

  return Array.from(routes);
}

// "/products/17" -> dist/products/17/index.html — the directory+index.html
// convention most static hosts (and Apache with DirectoryIndex) resolve
// automatically for an extensionless request, matching how the app's own
// client-side router already produces trailing-slash-free paths.
function routeToFilePath(route) {
  if (route === '/') return path.join(DIST, 'index.html');
  return path.join(DIST, route, 'index.html');
}

function startPreviewServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn('npx', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], {
      cwd: ROOT,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let resolved = false;
    const onData = (data) => {
      const text = data.toString();
      if (!resolved && text.includes('Local:')) {
        resolved = true;
        resolve(proc);
      }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', onData);
    proc.on('error', reject);
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(proc); // best-effort — proceed even if we didn't see the log line
      }
    }, 8000);
  });
}

async function main() {
  if (!existsSync(DIST)) {
    console.error('[prerender] dist/ not found — run `npm run build` first.');
    process.exit(1);
  }
  if (!existsSync(EDGE_PATH)) {
    console.error(`[prerender] Edge not found at ${EDGE_PATH}. Set PRERENDER_EDGE_PATH to your browser executable, or skip prerendering.`);
    process.exit(1);
  }

  console.log('[prerender] Starting preview server...');
  const previewProc = await startPreviewServer();

  // Give the server a moment past its "Local:" log line to actually accept connections.
  await new Promise(r => setTimeout(r, 1500));

  console.log('[prerender] Collecting routes (static + live products/blogs)...');
  const routes = await collectRoutes();
  console.log(`[prerender] ${routes.length} routes to prerender.`);

  const browser = await chromium.launch({ executablePath: EDGE_PATH, headless: true });
  const page = await browser.newPage();

  let successCount = 0;
  for (const route of routes) {
    try {
      await page.goto(`${PREVIEW_URL}${route}`, { waitUntil: 'networkidle', timeout: 20000 });
      // Give React a brief extra moment for any async data-driven render pass.
      await page.waitForTimeout(300);
      const html = await page.content();

      const filePath = routeToFilePath(route);
      mkdirSync(path.dirname(filePath), { recursive: true });
      writeFileSync(filePath, html, 'utf-8');
      successCount++;
    } catch (e) {
      console.warn(`[prerender] Failed on ${route}: ${e.message}`);
    }
  }

  await browser.close();
  previewProc.kill();

  console.log(`[prerender] Done — ${successCount}/${routes.length} routes prerendered into dist/.`);
}

main().catch((e) => {
  console.error('[prerender] Fatal error:', e);
  process.exit(1);
});
