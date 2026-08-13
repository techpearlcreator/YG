# Deploying Y.G Hing to cPanel

This site is a React (Vite) frontend + PHP/MySQL backend. Both are built to sit in the **same domain, same document root** — no Node.js needs to run on the server; the frontend is a static build.

Everything below assumes the live domain is **yghing.com** (already hardcoded in `backend/config/cors.php` and referenced throughout the chatbot/content). If that's wrong, tell me and I'll update the CORS/config references before you upload anything.

---

## 1. What's already prepared for you

- `dist/` — the production frontend build (regenerate with `npm run build` after any code change). This is the standard, fully working SPA build — real visitors always get this regardless of prerendering below.
- ⚠️ **Prerendering didn't complete.** `npm run build:seo` runs sitemap generation → `vite build` → a Playwright-driven prerender pass that snapshots each page as static HTML for crawlers that don't execute JS. The first two steps succeeded (the sitemap and the `dist/` build below are both good), but the prerender step hung indefinitely on its very first route and never produced any output — I stopped it rather than leave it stuck. This does **not** block deployment (the SPA works normally without it — it's a pure SEO nice-to-have, not required functionality), but it needs debugging separately. My guess is `chromium.launch()` against the hardcoded Edge path (`scripts/prerender.mjs`, `EDGE_PATH`) isn't working in this environment; worth checking that path is correct and Edge launches manually before re-running `npm run build:seo`.
- `deploy/production_schema.sql` — the **real, verified** database structure (pulled directly from the live working database, not hand-written — confirmed to import with zero errors into a fresh test database).
- `deploy/production_data.sql` — your real catalog: products, categories, specifications, site settings, pincodes, homepage testimonials, your admin login, and your one real published blog post. Deliberately **excludes**: customers, orders, reviews, coupons, sessions, and logs — those start empty on a fresh launch, per what you asked for. One inactive product literally named "test" was also left out.
- `backend/config/db.production.example.php` — a template for your production database credentials.
- `public/.htaccess` (already baked into every `dist/` build) — handles SPA routing (deep links like `/products/9` work on refresh), blocks direct web access to backend internals, and sets basic caching/security headers.

---

## 2. Create the database in cPanel

1. cPanel → **MySQL Databases**.
2. Create a database (e.g. `yg_ecom_db`) — cPanel will prefix it, e.g. `yourcpaneluser_yg_ecom_db`. Note the **full prefixed name**.
3. Create a database user with a strong password, and note the **full prefixed username**.
4. Add that user to that database with **All Privileges**.

## 3. Import the database

1. cPanel → **phpMyAdmin** → select your new database.
2. **Import** tab → choose `deploy/production_schema.sql` → Go. (Creates all 25 tables, empty.)
3. **Import** again → choose `deploy/production_data.sql` → Go. (Populates your real catalog/settings/admin login.)
   - This file is **~6.2MB** — real product photos, stored as base64. If phpMyAdmin rejects it as too large (its own upload limit, separate from your site's PHP settings), either raise phpMyAdmin's `upload_max_filesize`/`post_max_size` via cPanel's MultiPHP INI Editor (select the phpMyAdmin domain/alias if listed, or your main domain), or use phpMyAdmin's **Import → "more" → paste via URL/gzip** option, or ask your host to run it via SSH (`mysql -u user -p dbname < production_data.sql`) if you have terminal access.
4. Sanity check: click the `products` table, confirm your real products are there.

## 4. Upload the files

Recommended layout — frontend and backend merged into one `public_html/`, exactly matching how the code already expects to find its own API (`src/services/api.js` tries a same-origin relative path first):

```
public_html/
├── index.html            ← from dist/
├── assets/                ← from dist/assets/
├── images/, video/        ← from dist/
├── sitemap.xml, robots.txt, llms.txt, favicon.svg, icons.svg  ← from dist/
├── .htaccess               ← from dist/.htaccess (already included)
├── api/                    ← from backend/api/
├── config/                 ← from backend/config/  (see step 5 — do NOT upload db.php as-is)
├── helpers/                 ← from backend/helpers/
├── middleware/               ← from backend/middleware/
└── data/                     ← from backend/data/
```

In other words: upload **everything inside `dist/`** and **everything inside `backend/`** into the same `public_html/` folder, so `backend/api/products/list.php` ends up at `public_html/api/products/list.php` (URL: `https://yghing.com/api/products/list.php`) — not nested inside an extra `backend/` folder.

One file to leave behind: `backend/data/chatbot_logs.json` currently holds my own local test conversations from building/testing this session — skip uploading it (the chatbot endpoint creates it fresh automatically on its first real conversation, so nothing breaks by omitting it).

Use cPanel's File Manager → Upload (zip both folders' contents first, upload the zips, then Extract — much faster than uploading hundreds of files individually over FTP).

## 5. Configure the backend for production

**Database credentials** — do NOT upload your local `backend/config/db.php` (it points at WAMP's passwordless root MySQL, which doesn't exist on the server):
1. Open `backend/config/db.production.example.php`, fill in the 4 values from step 2 (host stays `localhost`, fill in the real prefixed DB name/user, and the password you set).
2. Upload it as `public_html/config/db.php`.

**Gemini API key** (powers the Piyu chatbot):
1. Upload your local `backend/config/env.php` as-is to `public_html/config/env.php` — it already has your real key.

**PhonePe payments** — no file edit needed. It defaults to SANDBOX mode. Once you have real PhonePe merchant credentials, log into the admin dashboard (`https://yghing.com/#admin` or wherever the admin route lands) → **PhonePe Settings** (super admin only) and enter them there, switching the environment to PRODUCTION. The payment callback URL is derived automatically from the domain that received the request, so this works with no code change.

**File permissions** — these folders need to be writable by PHP (standard 755, or 775 if your host is strict):
- `public_html/data/` (chatbot conversation logs)
- `public_html/config/certs/` (PhonePe's cached auth token)

## 6. PHP version & settings

- **PHP version**: set to **8.1 or higher** in cPanel → **MultiPHP Manager** (the code uses `str_contains()` and other PHP 8.0+ syntax).
- **Upload/memory limits**: product image/video uploads need higher-than-default limits. cPanel → **MultiPHP INI Editor** → select your domain → set:
  - `post_max_size` = `40M`
  - `upload_max_filesize` = `40M`
  - `memory_limit` = `256M`
  (These are the same values this fixed a real bug with locally — without them, video uploads silently fail.)
- **SSL**: cPanel → **SSL/TLS Status** → run **AutoSSL** if not already on (free Let's Encrypt cert). PhonePe and the site's own CORS/cookie behavior expect HTTPS in production.

## 7. Test before calling it done

- [ ] Homepage loads at `https://yghing.com`
- [ ] A deep link works on a hard refresh, e.g. `https://yghing.com/products` (confirms `.htaccess` SPA fallback is active)
- [ ] Products page shows your real catalog
- [ ] Log into `/admin` with your existing admin credentials (from `production_data.sql`) — Dashboard, Products, and Combo Packs tabs all show real data
- [ ] Open the chatbot (bottom-right bubble), ask a product question — confirms the Gemini key + CA bundle work on this server
- [ ] Try registering a new customer account, then placing a test order in PhonePe SANDBOX mode
- [ ] Visiting `https://yghing.com/config/db.php` or `.../data/knowledge_chunks.json` directly should return a **403 Forbidden** (confirms the `.htaccess` protection is active) — try this from an incognito window
- [ ] `https://yghing.com/sitemap.xml` and `/robots.txt` load correctly

## 8. After going live

- Switch PhonePe from SANDBOX to PRODUCTION in the admin dashboard once you have real merchant credentials, and place one real low-value test order to confirm end-to-end.
- Re-run `npm run build` (or `npm run build:seo` once prerendering is fixed) and re-upload the contents of `dist/` whenever you make frontend changes — the backend `api/` files can be updated independently (same one-file-per-endpoint structure this project has used in local dev).
