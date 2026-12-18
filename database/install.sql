-- Y.G Asafoetida - fresh install (schema + catalogue + promos + settings + admin users).
-- Import in phpMyAdmin: select your database, Import tab, choose this file, Go. Safe to run once on an empty database.
SET NAMES utf8mb4;
-- ==============================================================================
-- Y.G ASAFOETIDA — PRODUCTION CPANEL MYSQL RELATIONAL SCHEMA
-- Engine: InnoDB (Full ACID Transaction & Concurrent Row-Locking Support)
-- Collation: utf8mb4_unicode_ci (Full Unicode & Multilingual Support)
-- ==============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS `categories` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `label` VARCHAR(128) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` BIGINT NOT NULL DEFAULT 0,
  INDEX `idx_categories_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS `products` (
  `slug` VARCHAR(128) NOT NULL PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `tagline` VARCHAR(255) DEFAULT '',
  `format` VARCHAR(64) NOT NULL,
  `gluten_free` TINYINT(1) NOT NULL DEFAULT 0,
  `bestseller` TINYINT(1) NOT NULL DEFAULT 0,
  `image` VARCHAR(255) NOT NULL,
  `gallery` LONGTEXT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `ingredients` TEXT DEFAULT NULL,
  `usage_instructions` TEXT DEFAULT NULL,
  `shelf_life` VARCHAR(64) DEFAULT '18 months from packing',
  `in_stock` TINYINT(1) NOT NULL DEFAULT 1,
  `stock_left` INT DEFAULT NULL,
  `rating` DECIMAL(2,1) NOT NULL DEFAULT 4.8,
  `reviews` INT NOT NULL DEFAULT 42,
  `created_at` BIGINT NOT NULL,
  `updated_at` BIGINT NOT NULL,
  INDEX `idx_products_format` (`format`),
  INDEX `idx_products_in_stock` (`in_stock`),
  INDEX `idx_products_bestseller` (`bestseller`),
  INDEX `idx_products_rating` (`rating`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. PRODUCT VARIANTS & PRICING TABLE (Transactional Stock Controls)
CREATE TABLE IF NOT EXISTS `product_variants` (
  `id` VARCHAR(64) NOT NULL,
  `product_slug` VARCHAR(128) NOT NULL,
  `label` VARCHAR(64) NOT NULL,
  `price` DECIMAL(10,2) NOT NULL,
  `mrp` DECIMAL(10,2) DEFAULT NULL,
  `stock` INT NOT NULL DEFAULT 50,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`product_slug`, `id`),
  INDEX `idx_variants_slug` (`product_slug`),
  INDEX `idx_variants_stock` (`stock`),
  CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_slug`) REFERENCES `products` (`slug`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. ORDERS TABLE
CREATE TABLE IF NOT EXISTS `orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `order_number` VARCHAR(32) NOT NULL UNIQUE,
  `customer_name` VARCHAR(128) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `customer_phone` VARCHAR(32) NOT NULL,
  `shipping_address` LONGTEXT NOT NULL,
  `subtotal` DECIMAL(10,2) NOT NULL,
  `discount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `shipping_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(10,2) NOT NULL,
  `payment_method` VARCHAR(32) NOT NULL DEFAULT 'cod',
  `payment_status` VARCHAR(32) NOT NULL DEFAULT 'pending',
  `order_status` VARCHAR(32) NOT NULL DEFAULT 'placed',
  `delivery_type` VARCHAR(32) NOT NULL DEFAULT 'standard',
  `promo_code` VARCHAR(64) DEFAULT NULL,
  `gift_wrap_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `cod_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `is_gift` TINYINT(1) NOT NULL DEFAULT 0,
  `gift_message` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `tracking_number` VARCHAR(64) DEFAULT NULL,
  `resolution_json` TEXT DEFAULT NULL,
  `created_at` BIGINT NOT NULL,
  `updated_at` BIGINT DEFAULT NULL,
  INDEX `idx_orders_status` (`order_status`),
  INDEX `idx_orders_customer_email` (`customer_email`),
  INDEX `idx_orders_payment_status` (`payment_status`),
  INDEX `idx_orders_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. ORDER ITEMS TABLE (Line item breakdown)
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` VARCHAR(64) NOT NULL,
  `product_slug` VARCHAR(128) NOT NULL,
  `variant_id` VARCHAR(64) NOT NULL,
  `product_name` VARCHAR(255) NOT NULL,
  `variant_label` VARCHAR(64) NOT NULL,
  `qty` INT NOT NULL,
  `unit_price` DECIMAL(10,2) NOT NULL,
  `total_price` DECIMAL(10,2) NOT NULL,
  INDEX `idx_items_order_id` (`order_id`),
  INDEX `idx_items_product_slug` (`product_slug`),
  CONSTRAINT `fk_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. CUSTOMER INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `reference_no` VARCHAR(32) NOT NULL UNIQUE,
  `name` VARCHAR(128) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(32) DEFAULT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) DEFAULT 'General Inquiry',
  `message` TEXT NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'unread',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `admin_notes` TEXT DEFAULT NULL,
  `reply_text` TEXT DEFAULT NULL,
  `replied_at` BIGINT DEFAULT NULL,
  `replied_by` VARCHAR(64) DEFAULT NULL,
  `created_at` BIGINT NOT NULL,
  `updated_at` BIGINT DEFAULT NULL,
  INDEX `idx_inquiries_email` (`email`),
  INDEX `idx_inquiries_status` (`status`),
  INDEX `idx_inquiries_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. ADMIN USERS & RBAC TABLE
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `username` VARCHAR(64) NOT NULL UNIQUE,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `name` VARCHAR(128) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `salt` VARCHAR(64) NOT NULL,
  `role` VARCHAR(32) NOT NULL DEFAULT 'Admin',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login` BIGINT DEFAULT NULL,
  `created_at` BIGINT NOT NULL,
  `updated_at` BIGINT DEFAULT NULL,
  INDEX `idx_admin_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. EXPORT DEALS TABLE
CREATE TABLE IF NOT EXISTS `export_deals` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `company_name` VARCHAR(191) NOT NULL,
  `contact_person` VARCHAR(128) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(32) DEFAULT NULL,
  `destination_country` VARCHAR(128) NOT NULL,
  `port_of_delivery` VARCHAR(128) NOT NULL,
  `products_requested` TEXT NOT NULL,
  `volume_kg` INT NOT NULL,
  `container_type` VARCHAR(64) NOT NULL,
  `incoterm` VARCHAR(16) NOT NULL,
  `currency` VARCHAR(8) DEFAULT 'USD',
  `estimated_value` DECIMAL(12,2) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'new_inquiry',
  `spices_board_cert` TINYINT(1) DEFAULT 1,
  `iso22000_cert` TINYINT(1) DEFAULT 1,
  `notes` TEXT DEFAULT NULL,
  `created_at` BIGINT NOT NULL,
  `updated_at` BIGINT DEFAULT NULL,
  INDEX `idx_export_country` (`destination_country`),
  INDEX `idx_export_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. CALCULATION METRICS TABLE
CREATE TABLE IF NOT EXISTS `calculation_metrics` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `product_slug` VARCHAR(128) NOT NULL,
  `product_name` VARCHAR(191) NOT NULL,
  `batch_size_kg` DECIMAL(10,2) NOT NULL,
  `raw_resin_cost` DECIMAL(10,2) NOT NULL,
  `carrier_starch_cost` DECIMAL(10,2) NOT NULL,
  `milling_cost` DECIMAL(10,2) NOT NULL,
  `packaging_cost` DECIMAL(10,2) NOT NULL,
  `labor_overhead` DECIMAL(10,2) NOT NULL,
  `target_margin_pct` DECIMAL(5,2) NOT NULL,
  `calculated_mrp` DECIMAL(10,2) NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `updated_at` BIGINT NOT NULL,
  INDEX `idx_metrics_product` (`product_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `admin` VARCHAR(64) NOT NULL,
  `action` VARCHAR(64) NOT NULL,
  `resource` VARCHAR(64) NOT NULL,
  `details` TEXT DEFAULT NULL,
  `timestamp` BIGINT NOT NULL,
  INDEX `idx_audit_timestamp` (`timestamp`),
  INDEX `idx_audit_admin` (`admin`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `product_slug` VARCHAR(128) NOT NULL,
  `user_name` VARCHAR(128) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL,
  `rating` INT NOT NULL DEFAULT 5,
  `headline` VARCHAR(255) NOT NULL,
  `review_text` TEXT NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'approved',
  `created_at` BIGINT NOT NULL,
  INDEX `idx_reviews_slug` (`product_slug`),
  INDEX `idx_reviews_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. QUESTIONS & ANSWERS TABLE
CREATE TABLE IF NOT EXISTS `questions` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `product_slug` VARCHAR(128) NOT NULL,
  `question` TEXT NOT NULL,
  `asked_by` VARCHAR(128) NOT NULL,
  `answer` TEXT DEFAULT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'pending',
  `created_at` BIGINT NOT NULL,
  INDEX `idx_questions_slug` (`product_slug`),
  INDEX `idx_questions_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. SUPPORT TICKETS TABLE
CREATE TABLE IF NOT EXISTS `tickets` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `contact` VARCHAR(191) NOT NULL,
  `topic` VARCHAR(128) NOT NULL,
  `message` TEXT NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'open',
  `reply` TEXT DEFAULT NULL,
  `created_at` BIGINT NOT NULL,
  INDEX `idx_tickets_status` (`status`),
  INDEX `idx_tickets_contact` (`contact`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. PROMO CODES TABLE
CREATE TABLE IF NOT EXISTS `promos` (
  `code` VARCHAR(64) NOT NULL PRIMARY KEY,
  `label` VARCHAR(128) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `percent_off` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `amount_off` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `min_subtotal` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `free_shipping` TINYINT(1) NOT NULL DEFAULT 0,
  `automatic` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. STORE SETTINGS & CMS KEY-VALUE TABLE
CREATE TABLE IF NOT EXISTS `store_settings` (
  `setting_key` VARCHAR(64) NOT NULL PRIMARY KEY,
  `setting_value` LONGTEXT NOT NULL,
  `updated_at` BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

SET FOREIGN_KEY_CHECKS = 0;
INSERT INTO `categories` (`id`, `label`, `sort_order`, `created_at`) VALUES ('powder', 'Compounded Hing Powder', 0, 1792152261358) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`);
INSERT INTO `categories` (`id`, `label`, `sort_order`, `created_at`) VALUES ('granules', 'Pure Hing Pellets & Granules', 1, 1792152261358) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`);
INSERT INTO `categories` (`id`, `label`, `sort_order`, `created_at`) VALUES ('cake', 'Traditional Solid Hing Cake (Pindi)', 2, 1792152261358) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`);
INSERT INTO `categories` (`id`, `label`, `sort_order`, `created_at`) VALUES ('sambrani', 'Temple Puja Sambrani', 3, 1792152261358) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`);
INSERT INTO `categories` (`id`, `label`, `sort_order`, `created_at`) VALUES ('sathu-maavu', 'Organic Sathu Maavu & Health Mixes', 4, 1792152261358) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('premium-asafoetida-powder', 'Y.G Premium Asafoetida Powder', 'Master Chef\'s High-Concentration Hing Powder', 'powder', 0, 1, '/products/50g-premium-asafoetida-powder/img-1.jpg', '[\"/products/50g-premium-asafoetida-powder/img-1.jpg\",\"/products/100g-premium-asafoetida-powder/img-1.jpg\",\"/products/200g-premium-asafoetida-powder/img-1.jpg\",\"/products/500g-premium-asafoetida-powder/img-1.jpg\",\"/products/100g-premium-asafoetida-powder/img-2.jpg\"]', 'Superior chef-grade asafoetida with higher natural resin concentration for deep, pungent aroma and unmatched digestive tempering potency.', 'Selected Asafoetida (Ferula asafoetida), edible starch, gum arabic.', 'A small pinch in hot oil or ghee is sufficient for a family curry.', '24 months from packing in a sealed jar.', 1, NULL, 4.8, 890, 1790759659932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'premium-asafoetida-powder', '50 g', 195, 225, 90, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'premium-asafoetida-powder', '100 g', 360, 410, 110, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'premium-asafoetida-powder', '200 g', 690, 790, 60, 2) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('500g', 'premium-asafoetida-powder', '500 g', 1650, 1890, 35, 3) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('gold-asafoetida-powder', 'Y.G Gold Asafoetida Powder', 'Heritage Gold Compounded Asafoetida Powder', 'powder', 0, 1, '/products/50g-gold-asafoetida-powder/img-1.jpg', '[\"/products/50g-gold-asafoetida-powder/img-1.jpg\",\"/products/100g-gold-asafoetida-powder/img-1.jpg\",\"/products/200g-gold-asafoetida-powder/img-1.jpg\",\"/products/500g-gold-asafoetida-powder/img-1.jpg\",\"/products/100g-gold-asafoetida-powder/img-2.jpg\"]', 'Our signature Gold grade compounded hing powder crafted to age-old Tirunelveli traditions since 1932. Rich, intense aromatic profile that elevates every sambar, rasam, kootu, and tadka with wholesome flavor.', 'Asafoetida (Ferula asafoetida), edible starch, edible gum, refined vegetable oil.', 'Add 1/4 teaspoon to hot ghee or oil during tempering.', '18 months from packing. Store in an airtight container.', 1, NULL, 4.9, 1420, 1790846059932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'gold-asafoetida-powder', '50 g', 67, 96, 80, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'gold-asafoetida-powder', '100 g', 130, 186, 120, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'gold-asafoetida-powder', '200 g', 245, 350, 50, 2) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('500g', 'gold-asafoetida-powder', '500 g', 595, 850, 40, 3) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('bottle-jar-asafoetida', 'Y.G Heritage Bottle Jar Asafoetida', 'Collector\'s Glass Bottle Jar with Airtight Aroma Seal', 'powder', 0, 1, '/products/bottle-jar/img-1.jpg', '[\"/products/bottle-jar/img-1.jpg\",\"/products/bottle-jar/img-2.jpg\",\"/products/bottle-jar/img-3.jpg\",\"/products/bottle-jar/img-4.jpg\",\"/products/bottle-jar/img-5.jpg\"]', 'Presented in our signature airtight glass bottle jar with hermetic seal to preserve volatile aromatic oils for years. Reusable and collector-worthy.', 'Compounded Asafoetida (Ferula asafoetida), edible starch, edible gum.', 'Keep on kitchen counter for easy daily spooning.', '36 months in aroma-lock glass jar.', 1, NULL, 4.7, 460, 1790932459932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'bottle-jar-asafoetida', '100 g Glass Jar', 380, 440, 40, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('250g', 'bottle-jar-asafoetida', '250 g Glass Jar', 850, 990, 30, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('gluten-free-asafoetida-powder', 'Y.G Gluten Free Asafoetida Powder', 'Wheat-Free Rice Starch Base — 100\% Celiac Safe', 'gluten-free', 1, 1, '/products/50g-gluten-free-asafoetida-powder/img-1.jpg', '[\"/products/50g-gluten-free-asafoetida-powder/img-1.jpg\",\"/products/100g-gluten-free-asafoetida-powder/img-1.jpg\",\"/products/50g-gluten-free-asafoetida-powder/img-2.jpg\",\"/products/50g-gluten-free-asafoetida-powder/img-3.jpg\",\"/products/50g-gluten-free-asafoetida-powder/img-4.jpg\"]', 'Made exclusively with pure rice starch base without any wheat flour. Delivers 100\% authentic hing aroma for gluten-sensitive and celiac households.', 'Asafoetida (Ferula asafoetida), rice starch, edible gum. Certified gluten-free.', 'Use exactly like classic powder — 1/4 tsp per dish.', '18 months from packing.', 1, 8, 4.8, 512, 1791018859932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'gluten-free-asafoetida-powder', '50 g', 220, 250, 65, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'gluten-free-asafoetida-powder', '100 g', 395, 450, 75, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('crystal-asafoetida', 'Y.G Crystal Asafoetida (Granules / Pellets)', 'Crisp Granular Pellets for Curd Rice & Sambar Tempering', 'crystal', 0, 0, '/products/hing-pellets/img-1.jpg', '[\"/products/hing-pellets/img-1.jpg\",\"/products/hing-pellets/img-2.jpg\",\"/products/hing-pellets/img-3.jpg\",\"/products/hing-pellets/img-4.jpg\"]', 'Free-flowing, crisp hing pellets that dissolve smoothly and puff lightly when dropped in hot oil. The ideal choice for curd rice, buttermilk, vathal kuzhambu, and potato roasts.', 'Asafoetida, natural gum, edible cereal starch.', 'Crush a pellet or drop whole into hot oil during tadka.', '24 months.', 1, NULL, 4.5, 310, 1791105259932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'crystal-asafoetida', '50 g', 250, 290, 55, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'crystal-asafoetida', '100 g', 475, 540, 60, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('hing-chips', 'Y.G Hing Chips (Flakes / Khada)', 'Sun-Dried Asafoetida Flakes — Slow Blooming Flavor', 'crystal', 0, 0, '/products/hing-chips/img-1.jpg', '[\"/products/hing-chips/img-1.jpg\",\"/products/hing-chips/img-2.jpg\"]', 'Coarse sun-cured hing flakes that bloom slowly in sizzling ghee, infusing sambars, curries, and rasams with deep, lingering flavor.', 'Asafoetida (Ferula foetida resin), edible gum, edible flour.', 'Drop 2-3 flakes into warm ghee before adding spices.', '24 months in an airtight jar.', 1, NULL, 4.6, 215, 1791191659932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'hing-chips', '50 g', 260, 300, 45, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'hing-chips', '100 g', 490, 560, 50, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('pure-raw-hing', 'Y.G Pure Raw Hing Lump (Kashmiri Resin)', '100\% Uncut Natural Ferula Gum Resin', 'crystal', 0, 0, '/products/hing/img-1.jpg', '[\"/products/hing/img-1.jpg\",\"/products/hing/img-2.jpg\",\"/products/hing/img-3.jpg\",\"/products/hing/img-4.jpg\"]', 'The raw, unadulterated gum oleoresin directly harvested from the mountain roots of Ferula. Extremely potent and medicinal — a microscopic piece will transform an entire banquet.', '100\% Raw Asafoetida Oleoresin (Ferula foetida). Zero additives.', 'Scrape a tiny pinhead amount and dissolve in warm liquid.', '60 months. Indefinite when kept dry and sealed.', 1, NULL, 4.4, 195, 1791278059932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'pure-raw-hing', '50 g', 720, 820, 40, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'pure-raw-hing', '100 g', 1350, 1550, 25, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('premium-cake', 'Y.G Asafoetida Premium Cake', 'Premium Block Hing Cake for Master Chefs & Feasts', 'cake', 0, 1, '/products/50g-asafoetida-gold-cake/img-1.jpg', '[\"/products/50g-asafoetida-gold-cake/img-1.jpg\",\"/products/100g-asafoetida-gold-cake/img-1.jpg\",\"/products/50g-asafoetida-gold-cake/img-3.jpg\",\"/products/100g-asafoetida-gold-cake/img-3.jpg\"]', 'Ultra-potent solid compounded premium hing cake block. Scrape or shave a small flake into hot oil to release intense, unbroken culinary fragrance, or soak in warm water for aromatic gravy infusion.', 'Asafoetida (Ferula asafoetida), edible gum, edible starch.', 'Shave a pea-sized piece into tempering or dissolve in 2 tbsp warm water.', '36 months. Keep wrapped in foil inside airtight container.', 1, NULL, 4.7, 340, 1791364459932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'premium-cake', '50 g', 240, 280, 50, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'premium-cake', '100 g', 450, 520, 60, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('asafoetida-gold-cake', 'Y.G Asafoetida Gold Cake (Pindi Hing)', 'Solid Block Pindi Hing for Pickles & Traditional Tadka', 'cake', 0, 0, '/products/50g-asafoetida-gold-cake/img-2.jpg', '[\"/products/50g-asafoetida-gold-cake/img-2.jpg\",\"/products/100g-asafoetida-gold-cake/img-2.jpg\",\"/products/50g-asafoetida-gold-cake/img-4.jpg\",\"/products/100g-asafoetida-gold-cake/img-4.jpg\"]', 'Pure concentrated gold hing cake block. Scrape or shave a small flake into hot oil to release intense, unbroken culinary fragrance, or soak in warm water for aromatic gravy infusion.', 'Asafoetida (Ferula asafoetida), edible gum, edible starch.', 'Shave a pea-sized piece into tempering or dissolve in 2 tbsp warm water.', '36 months. Keep wrapped in foil inside airtight container.', 1, NULL, 4.8, 340, 1791450859932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'asafoetida-gold-cake', '50 g', 60, 86, 50, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'asafoetida-gold-cake', '100 g', 115, 164, 60, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('traditional-health-mix', 'Y.G Traditional Health Mix (Sathu Maavu)', '18 Multigrain Energy Porridge with Millets, Pulses & Nuts', 'health-mix', 0, 1, '/products/traditional-health-mix/200g.jpg', '[\"/products/traditional-health-mix/200g.jpg\",\"/products/traditional-health-mix/500g.jpg\",\"/products/traditional-health-mix/200g-2.jpg\",\"/products/traditional-health-mix/500g-2.jpg\",\"/products/traditional-health-mix/img-1.jpg\"]', 'Handcrafted traditional Sathu Maavu multigrain porridge mix slowly dry-roasted on wood-fired irons and stone-ground from 18 traditional grains, pulses, millets, cardamom, and roasted nuts. Ideal daily morning nourishment for all ages.', 'Ragi, Kambu (Pearl Millet), Red Rice, Roasted Gram, Green Gram, Wheat, Sorghum, Almonds, Cashews, Cardamom, Dry Ginger.', 'Mix 2 tbsp in 250ml water or milk, simmer for 3-5 minutes with country jaggery or salt & buttermilk.', '9 months from packing. Store in an airtight container.', 1, NULL, 4.9, 310, 1791537259932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'traditional-health-mix', '200 g', 140, 165, 90, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('500g', 'traditional-health-mix', '500 g', 320, 380, 65, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('pure-benzoin-sambrani', 'Y.G Pure Natural Benzoin (Pooja Sambrani)', 'Sacred Temple Loban Resin for Puja & Daily Fragrance', 'sambrani', 1, 1, '/products/pure-benzoin-sambrani/50g.png', '[\"/products/pure-benzoin-sambrani/50g.png\",\"/products/pure-benzoin-sambrani/500g.jpg\",\"/products/pure-benzoin-sambrani/img-1.png\",\"/products/pure-benzoin-sambrani/img-2.jpg\",\"/products/pure-benzoin-sambrani/img-3.jpg\"]', 'Pure natural Benzoin resin (Loban / Paal Sambrani) sourced directly from natural balsamic trees. Produces divine, authentic temple aroma and clears airborne impurities when sprinkled on glowing charcoal.', '100\% Pure Natural Benzoin Resin (Styrax benzoin).', 'Sprinkle a small piece onto glowing coconut shell charcoal or dhoop burner.', '36 months. Store in a dry place.', 1, NULL, 4.8, 185, 1791623659932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('50g', 'pure-benzoin-sambrani', '50 g', 160, 190, 95, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('500g', 'pure-benzoin-sambrani', '500 g', 1250, 1450, 35, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('crispy-appalam', 'Y.G Crispy Appalam', 'Authentic Tirunelveli Sun-Dried Crunchy Lentil Papad', 'crispy-appalam', 0, 1, '/products/crispy-appalam/img-1.jpg', '[\"/products/crispy-appalam/img-1.jpg\"]', 'Traditional South Indian Crispy Appalams prepared with stone-ground urad dal, infused with signature Y.G compounded hing and sun-dried to delicate golden perfection. Puffs up light, airy, and crunchily irresistible in warm oil or over an open flame.', 'Urad Dal Flour, Rice Flour, Y.G Asafoetida, Edible Salt, Calcium Carbonate.', 'Deep fry in hot oil for 5 seconds until puffed, or roast over fire.', '12 months from packing. Store in an airtight container.', 1, NULL, 4.6, 245, 1791710059932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('100g', 'crispy-appalam', '100 g', 65, 80, 120, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'crispy-appalam', '200 g', 120, 150, 90, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('300g', 'crispy-appalam', '300 g', 170, 210, 70, 2) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('traditional-idli-podi', 'Vismaya Traditional Idli Podi', 'Artisanal Wood-Roasted Gunpowder with Pure Hing & Lentils', 'vismaya', 0, 1, '/products/traditional-idli-podi/img-1.jpg', '[\"/products/traditional-idli-podi/img-1.jpg\",\"/products/traditional-idli-podi/img-2.jpg\",\"/products/traditional-idli-podi/img-3.jpg\",\"/products/traditional-idli-podi/img-4.jpg\"]', 'Grandmother\'s heritage recipe of slow-roasted urad dal, chana dal, sun-dried Guntur chillies, fresh curry leaves, and a generous pinch of authentic Y.G compounded hing. Coarsely ground for the signature crunchy texture that pairs exquisitely with hot idlis, crispy dosas, and cold-pressed sesame oil or ghee.', 'Urad Dal, Chana Dal, Dry Red Chillies, White Sesame, Curry Leaves, Y.G Compounded Asafoetida, Rock Salt.', 'Mix 1-2 tbsp with cold-pressed gingelly (sesame) oil or hot melted A2 ghee as a dip for idlis and dosas.', '9 months from packing. Keep jar sealed.', 1, NULL, 4.7, 260, 1791796459932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'traditional-idli-podi', '200 g', 135, 160, 110, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('ellu-podi', 'Vismaya Ellu Podi (Black Sesame Gunpowder)', 'Traditional Sun-Dried High-Calcium Black Sesame Podi', 'vismaya', 1, 1, '/products/black-sesame-seeds/img-1.jpg', '[\"/products/black-sesame-seeds/img-1.jpg\",\"/products/black-sesame-seeds/img-2.jpg\",\"/products/black-sesame-seeds/img-3.jpg\",\"/products/black-sesame-seeds/img-4.jpg\"]', 'Carefully selected and wood-roasted indigenous South Indian Black Sesame (Karuppu Ellu) with lentils, red chillies, and asafoetida. Rich in natural calcium, iron, and deep nutty aroma. Perfect for idlis, dosas, and hot steamed rice.', 'Indigenous Black Sesame Seeds (Karuppu Ellu), Roasted Lentils, Red Chillies, Asafoetida, Curry Leaves, Salt.', 'Mix with sesame oil or hot melted ghee for idlis, or blend with warm rice.', '9 months from packing. Store in an airtight container.', 1, NULL, 4.4, 145, 1791882859932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'ellu-podi', '200 g', 135, 160, 100, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('andhra-special-paruppu-podi', 'Vismaya Andhra Special Paruppu Podi (Kandi Podi)', 'Authentic Guntur Roasted Lentil & Cumin Spice Blend', 'vismaya', 0, 1, '/products/andhra-special-paruppu-podi/img-1.jpg', '[\"/products/andhra-special-paruppu-podi/img-1.jpg\"]', 'Classic spicy Andhra Kandi Podi formulated with slow-roasted toor dal, moong dal, roasted cumin seeds, garlic, fiery red chillies, and pure compounded hing. A staple delicacy that elevates hot rice and ghee into culinary nirvana.', 'Roasted Toor Dal, Roasted Moong Dal, Guntur Red Chillies, Cumin Seeds, Garlic, Asafoetida, Salt.', 'Serve with piping hot steamed rice and generous dollop of pure melted ghee.', '9 months from packing.', 1, NULL, 4.8, 135, 1791969259932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'andhra-special-paruppu-podi', '200 g', 140, 165, 85, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('tirunelveli-special-paruppu-podi', 'Vismaya Tirunelveli Special Paruppu Podi', 'Heritage Tamaraibarani Wood-Roasted Lentil Podi with Pepper', 'vismaya', 0, 1, '/products/tirunelveli-special-paruppu-podi/img-1.jpg', '[\"/products/tirunelveli-special-paruppu-podi/img-1.jpg\"]', 'Signature Southern Tamil Nadu roasted paruppu podi with golden roasted lentils, Tellicherry black peppercorns, curry leaves, and heritage Y.G hing. Comforting, digestive, and deeply satisfying with hot rice and sesame oil.', 'Selected Toor Dal, Bengal Gram, Black Pepper, Dry Ginger, Y.G Compounded Hing, Curry Leaves, Salt.', 'Mix with hot steamed ponni rice and pure sesame oil or cow ghee.', '9 months from packing.', 1, NULL, 4.6, 160, 1792055659932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'tirunelveli-special-paruppu-podi', '200 g', 140, 165, 90, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('kodo-pongal-mix', 'Vismaya Kodo Pongal Mix', 'Nutrient-Dense Wholesome Foxtail & Kodo Millet Breakfast Blend', 'vismaya', 1, 1, '/products/millet-pongal-mix/img-1.jpg', '[\"/products/millet-pongal-mix/img-1.jpg\",\"/products/millet-pongal-mix/img-2.jpg\"]', 'A hearty, low-glycemic traditional South Indian breakfast blend combining unpolished heritage Kodo and Foxtail millets with yellow moong dal, crushed Tellicherry black pepper, cumin seeds, roasted cashews, and ginger. Cooks into a piping-hot, comforting Ven Pongal in under 10 minutes.', 'Kodo Millet (Varagu), Foxtail Millet (Thinai), Yellow Moong Dal, Crushed Black Pepper, Cumin Seeds, Whole Cashews, Ginger, Curry Leaves, Y.G Pure Hing, Salt.', 'Pressure cook 1 cup mix with 3.5 cups water for 3 whistles, or simmer in a pot. Top with 1 spoon hot ghee.', '9 months from packing.', 1, NULL, 4.5, 178, 1792142059932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('250g', 'kodo-pongal-mix', '250 g', 125, 150, 85, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('kodo-sambar-mix', 'Vismaya Kodo Sambar Mix', 'Authentic Tirunelveli Sambar Rice with Ancient Millets & Spices', 'vismaya', 0, 1, '/products/millet-sambar-mix/img-1.jpg', '[\"/products/millet-sambar-mix/img-1.jpg\",\"/products/millet-sambar-mix/img-2.jpg\"]', 'One-pot nourishing South Indian comfort food crafted with Kodo and Barnyard millets, protein-rich toor dal, and an artisanal roasted spice blend infused with tangy tamarind and signature Y.G asafoetida.', 'Kodo Millet (Varagu), Barnyard Millet (Kuthiraivali), Toor Dal, Roasted Coriander, Red Chillies, Cumin, Fenugreek, Tamarind, Turmeric, Y.G Compounded Hing, Rock Salt.', 'Add 1 cup mix to 4 cups boiling water in a pressure cooker with vegetables of choice, cook for 3 whistles, finish with a drizzle of ghee.', '9 months from packing.', 1, NULL, 4.7, 162, 1792228459932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('250g', 'kodo-sambar-mix', '250 g', 130, 155, 90, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('multi-millet-adai-dosa-mix', 'Vismaya Multi Millet Adai Dosa Mix', 'High-Protein Heritage Multi-Millet & 4-Lentil Crisp Adai Blend', 'vismaya', 1, 1, '/products/multi-millet-adai-dosa-mix/img-1.jpg', '[\"/products/multi-millet-adai-dosa-mix/img-1.jpg\",\"/products/multi-millet-adai-dosa-mix/img-2.jpg\"]', 'A rustic, protein-packed traditional South Indian Adai mix blending 5 ancient millets with four hearty lentils, dry chillies, fennel seeds, fresh ginger, and hing. Delivers crispy, golden, wholesome adai dosas without long soaking or fermenting.', 'Foxtail Millet, Kodo Millet, Little Millet, Toor Dal, Chana Dal, Urad Dal, Moong Dal, Red Chillies, Cumin, Fennel, Asafoetida, Salt.', 'Mix 1 cup with 1.25 cups water into medium batter, rest 15 mins, spread onto hot tawa, roast with ghee or sesame oil.', '9 months from packing.', 1, NULL, 4.6, 190, 1792314859932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('500g', 'multi-millet-adai-dosa-mix', '500 g', 230, 270, 80, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('moringa-paruppu-podi', 'Vismaya Moringa Paruppu Podi (Murungai Keerai)', 'Immunity-Boosting Drumstick Leaf Herbal Lentil Gunpowder', 'vismaya', 0, 1, '/products/moringa-paruppu-podi/img-1.jpg', '[\"/products/moringa-paruppu-podi/img-1.jpg\"]', 'Superfood drumstick leaves (Moringa Oleifera) sun-cured and slow-roasted with protein-rich lentils, roasted garlic, black pepper, and pure hing. Packed with iron, calcium, and vitality.', 'Sun-Dried Moringa Leaves, Toor Dal, Roasted Gram, Red Chillies, Garlic, Black Pepper, Asafoetida, Rock Salt.', 'Sprinkle over hot ghee rice, breakfast idlis, or warm rotis.', '9 months from packing.', 1, NULL, 4.5, 140, 1792401259932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'moringa-paruppu-podi', '200 g', 145, 170, 75, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('curry-leave-paruppu-podi', 'Vismaya Curry Leave Paruppu Podi (Kariveppilai)', 'Digestive Rich Curry Leaves & Roasted Lentil Chutney Powder', 'vismaya', 0, 0, '/products/curry-leave-paruppu-podi/img-1.jpg', '[\"/products/curry-leave-paruppu-podi/img-1.jpg\"]', 'Hand-plucked fresh curry leaves gently shade-dried and wood-roasted with indigenous dals, pepper, cumin, and hing. Renowned in Siddha traditions for natural digestive support and hair nourishment.', 'Selected Curry Leaves (Kariveppilai), Urad Dal, Chana Dal, Pepper, Cumin, Dry Red Chillies, Asafoetida, Salt.', 'Mix with sesame oil or hot melted ghee for idlis, dosas, and rice.', '9 months from packing.', 1, NULL, 4.7, 118, 1792487659932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'curry-leave-paruppu-podi', '200 g', 145, 170, 70, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('pirandai-paruppu-podi', 'Vismaya Pirandai Paruppu Podi (Adamant Creeper)', 'Ancient Bone Health & Digestive Herbal Lentil Spice Blend', 'vismaya', 0, 1, '/products/pirandai-paruppu-podi/img-1.jpg', '[\"/products/pirandai-paruppu-podi/img-1.jpg\"]', 'Traditional therapeutic Pirandai (Cissus quadrangularis) slow-roasted in sesame oil to eliminate itchiness and blended with roasted lentils, ginger, tamarind, and asafoetida. Revered in Tamil Siddha heritage for bone density and joint wellness.', 'Pirandai (Cissus quadrangularis), Toor Dal, Urad Dal, Dry Red Chillies, Tamarind, Dry Ginger, Asafoetida, Salt.', 'Consume 1-2 spoons with hot steamed rice and melted ghee or cold-pressed sesame oil.', '9 months from packing.', 1, NULL, 4.4, 125, 1792574059932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('200g', 'pirandai-paruppu-podi', '200 g', 150, 175, 65, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `products` (`slug`, `name`, `tagline`, `format`, `gluten_free`, `bestseller`, `image`, `gallery`, `description`, `ingredients`, `usage_instructions`, `shelf_life`, `in_stock`, `stock_left`, `rating`, `reviews`, `created_at`, `updated_at`) VALUES ('all-product-heritage-combo', 'Y.G Complete Heritage Asafoetida Combo', 'Grand All-in-One Collection Box with Spoon & Notes', 'combo', 0, 1, '/products/all-product/img-1.jpg', '[\"/products/all-product/img-1.jpg\",\"/products/all-product/img-2.jpg\",\"/products/all-product/img-3.jpg\",\"/products/all-product/img-4.jpg\",\"/products/all-product/img-5.jpg\",\"/products/all-product/img-6.jpg\"]', 'The definitive Y.G tasting experience containing Gold Powder, Premium Cake, Pellets, Chips, and Bottle Jar alongside an engraved brass spoon and heritage recipe cards.', 'Contains: Gold Powder (100g), Cake (50g), Pellets (50g), Chips (50g), Brass Spoon.', 'The ultimate culinary gift for gourmet cooks and heritage lovers.', '24 months.', 1, NULL, 4.9, 280, 1792660459932, 1791623659932) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `in_stock` = VALUES(`in_stock`), `updated_at` = VALUES(`updated_at`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('4in1', 'all-product-heritage-combo', '4-in-1 Heritage Box', 999, 1299, 50, 0) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `product_variants` (`id`, `product_slug`, `label`, `price`, `mrp`, `stock`, `sort_order`) VALUES ('deluxe', 'all-product-heritage-combo', 'Deluxe Hamper Box', 1799, 2299, 30, 1) ON DUPLICATE KEY UPDATE `price` = VALUES(`price`), `mrp` = VALUES(`mrp`), `stock` = VALUES(`stock`);
INSERT INTO `calculation_metrics` (`id`, `product_slug`, `product_name`, `batch_size_kg`, `raw_resin_cost`, `carrier_starch_cost`, `milling_cost`, `packaging_cost`, `labor_overhead`, `target_margin_pct`, `calculated_mrp`, `notes`, `updated_at`) VALUES ('calc-1', 'premium-asafoetida-powder', 'Y.G Premium Asafoetida Powder 100g', 50, 120, 18, 15, 22, 12, 0, 0, NULL, 1729000000000) ON DUPLICATE KEY UPDATE `calculated_mrp` = VALUES(`calculated_mrp`);
INSERT INTO `calculation_metrics` (`id`, `product_slug`, `product_name`, `batch_size_kg`, `raw_resin_cost`, `carrier_starch_cost`, `milling_cost`, `packaging_cost`, `labor_overhead`, `target_margin_pct`, `calculated_mrp`, `notes`, `updated_at`) VALUES ('calc-2', 'traditional-health-mix', 'Y.G Traditional Health Mix 500g', 100, 0, 140, 35, 28, 15, 0, 0, NULL, 1729000000000) ON DUPLICATE KEY UPDATE `calculated_mrp` = VALUES(`calculated_mrp`);

-- Promo codes seeded from yg_store.json
INSERT INTO `promos` (`code`, `label`, `description`, `percent_off`, `amount_off`, `min_subtotal`, `free_shipping`, `automatic`, `is_active`) VALUES ('HERITAGE10', '10% off', '10% off your order — our 1932 heritage welcome offer.', 10, 0, 0, 0, 0, 1) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`), `percent_off` = VALUES(`percent_off`), `amount_off` = VALUES(`amount_off`), `min_subtotal` = VALUES(`min_subtotal`), `free_shipping` = VALUES(`free_shipping`), `automatic` = VALUES(`automatic`), `is_active` = VALUES(`is_active`);
INSERT INTO `promos` (`code`, `label`, `description`, `percent_off`, `amount_off`, `min_subtotal`, `free_shipping`, `automatic`, `is_active`) VALUES ('FREESHIP', 'Free shipping', 'Free delivery on any order.', 0, 0, 0, 1, 0, 1) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`), `percent_off` = VALUES(`percent_off`), `amount_off` = VALUES(`amount_off`), `min_subtotal` = VALUES(`min_subtotal`), `free_shipping` = VALUES(`free_shipping`), `automatic` = VALUES(`automatic`), `is_active` = VALUES(`is_active`);
INSERT INTO `promos` (`code`, `label`, `description`, `percent_off`, `amount_off`, `min_subtotal`, `free_shipping`, `automatic`, `is_active`) VALUES ('BULK15', '15% off ₹999+', 'Automatic 15% off when your basket crosses ₹999.', 15, 0, 999, 0, 1, 1) ON DUPLICATE KEY UPDATE `label` = VALUES(`label`), `percent_off` = VALUES(`percent_off`), `amount_off` = VALUES(`amount_off`), `min_subtotal` = VALUES(`min_subtotal`), `free_shipping` = VALUES(`free_shipping`), `automatic` = VALUES(`automatic`), `is_active` = VALUES(`is_active`);

INSERT INTO `store_settings` (`setting_key`,`setting_value`,`updated_at`) VALUES ('siteName', 'Y.G Asafoetida', 1797599060473),
('tagline', 'Authentic Tirunelveli Stone-Compounded Hing Since 1932', 1797599060473),
('currency', 'INR', 1797599060473),
('currencySymbol', '₹', 1797599060473),
('freeShippingThreshold', '499', 1797599060473),
('standardShippingFee', '49', 1797599060473),
('expressShippingFee', '99', 1797599060473),
('maintenanceMode', 'false', 1797599060473),
('allowGuestCheckout', 'true', 1797599060473),
('enableStockAlerts', 'true', 1797599060473),
('supportPhone', '0462 - 233 5555', 1797599060473),
('salesMobile', '+91 7200622221', 1797599060473),
('social', '{"instagram":"https://instagram.com/ygasafoetida","facebook":"https://facebook.com/ygasafoetida","youtube":"https://youtube.com/@ygasafoetida","whatsapp":"https://wa.me/917200622221"}', 1797599060473),
('cms', '{"announcement":"FREE SHIPPING ACROSS INDIA ON ORDERS ABOVE ₹499 · DIRECT FROM TIRUNELVELI ","hero":{"eyebrow":"Heritage Pure Compounded Hing · Estd. 1932","title":"Stone-Compounded in Tirunelveli for Nine Decades","subtitle":"Procured from alpine mountain roots, compounded on traditional granite rollers, and sealed fresh for authentic South Indian kitchens worldwide."},"contact":{"companyName":"Mayil Agro Foods","brandName":"Y.G Asafoetida","addressLine1":"1/303, M.K. Nagar, near HP fuel station","addressLine2":"Tenkasi - Tirunelveli Main Road","city":"Tirunelveli","pin":"627012","state":"Tamil Nadu","telephone":"0462 - 233 5555","mobile":"+91 7200622221","salesDesk":"+91 790 456 7979","salesEmail":"sales@yghing.com","exportEmail":"exports@yghing.com","b2bEmail":"b2bsales@yghing.com","supportEmail":"support@yghing.com"},"storyTimeline":[{"id":"1931","chapterNo":"Chapter 01","year":"1931","category":"The Genesis","title":"A Humble Beginning","lead":"YG began in 1931 through our grandfather\'s initiative, procuring authentic Ferula oleoresin tears to establish culinary truth in Tirunelveli.","quote":"Our journey began with a vision, dedication, and a commitment to quality.","image":"/story/1931-founder.jpg","alt":"Vintage illustration of the founder weighing pure spices on brass balance scales"},{"id":"1932","chapterNo":"Chapter 02","year":"1932","category":"Brand Conception","title":"The Birth of YG","lead":"The business received the name YG, perfecting standardized hand-compounded recipes with stone mortar pits on South Car Street.","quote":"Two letters that came to define genuine aromatic trust.","image":"/logo.png","alt":"Prominent YG logo treatment on archival seal","isLogo":true},{"id":"1980","chapterNo":"Chapter 03","year":"1980","category":"Formulation Breakthrough","title":"Cake Powder","lead":"A major milestone in the development of cake powder products, engineering controlled milling that preserved essential oils and delicate baking texture.","image":"/story/1980-cake-powder.jpg","alt":"Cake powder, a bowl of powder, and a freshly baked cake"},{"id":"1982","chapterNo":"Chapter 04","year":"1982","category":"Pioneering Sachet","title":"India\'s First Sachet","lead":"Introduction of India\'s first sachet, according to our brand history, locking in fresh aromatic fragrance in affordable single-use packs.","historicClaim":true,"image":"/story/1982-sachet.jpg","alt":"Vintage 1982 YG sachet packaging on antique wood"},{"id":"2013","chapterNo":"Chapter 05","year":"2013","category":"Third Generation","title":"Third Generation Enters","lead":"The third generation joined the business, continuing the family\'s entrepreneurial legacy while adopting international food safety standards.","image":"/story/2013-generations.jpg","alt":"Illustration showing generational connection and craft mentorship"},{"id":"2014","chapterNo":"Chapter 06","year":"2014","category":"Category Research","title":"Exploring Appalam","lead":"The business began studying and exploring the Appalam category, stone-grinding urad dal flour blended with signature hing and sun-drying in open courtyards.","image":"/story/2014-appalam.jpg","alt":"Traditional sun-dried appalam discs in a heritage courtyard"},{"id":"2016","chapterNo":"Chapter 07","year":"2016","category":"Wellness Expansion","title":"Traditional Health Mix","lead":"Formulating multigrain Sathu Maavu health mix made from slow-roasted indigenous millets, pulses, and nuts for daily family vitality.","image":"/products/traditional-health-mix/img-1.jpg","alt":"Traditional Health Mix Sathu Maavu packaging"},{"id":"2019","chapterNo":"Chapter 08","year":"2019","category":"Ancient Grains","title":"Ancient Millet Innovations","lead":"Pioneering nutrient-dense traditional blends including multi-millet adai dosa mix, kodo pongal, and kodo sambar mixes.","image":"/products/multi-millet-adai-dosa-mix/img-1.jpg","alt":"Multi-millet adai dosa and grain mix"},{"id":"2025","chapterNo":"Chapter 09","year":"2025","category":"Spice Heritage","title":"Vismaya Rice Powders & Podis","lead":"Launching the Vismaya culinary line of roasted paruppu podi, traditional idli podi, ellu podi, and nourishing moringa and pirandai podis.","image":"/products/tirunelveli-special-paruppu-podi/img-1.jpg","alt":"Vismaya authentic Tirunelveli paruppu podi"},{"id":"2026","chapterNo":"Chapter 10","year":"2026","category":"Global Footprint","title":"Ready-to-Cook & Worldwide Exports","lead":"Reaching dinner tables and container ports across 30+ international markets with certified food safety and authentic South Indian culinary craft.","image":"/products/all-product/img-1.jpg","alt":"Complete heritage range and global export collection"}]}', 1797599060473) ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `admin_users` (`id`,`username`,`email`,`name`,`password_hash`,`salt`,`role`,`is_active`,`created_at`) VALUES ('usr-super-1','admin','admin@yghing.com','Super Administrator','$2y$11$4ZxqOu1BmTFyMV12uMF.d.ygTlMdLR.znie56rf71hZbetn6U.xFa','','Super Admin',1,1797599060473) ON DUPLICATE KEY UPDATE `password_hash`=VALUES(`password_hash`);
INSERT INTO `admin_users` (`id`,`username`,`email`,`name`,`password_hash`,`salt`,`role`,`is_active`,`created_at`) VALUES ('usr-prod-2','product_lead','products@yghing.com','Culinary Master Blender','$2y$11$x2uOxksRLS7PsTRNwX6QEe/jMQBBIl6pOU8jTI/.U9SezPDhvVzze','','Product Manager',1,1797599060473) ON DUPLICATE KEY UPDATE `password_hash`=VALUES(`password_hash`);
INSERT INTO `admin_users` (`id`,`username`,`email`,`name`,`password_hash`,`salt`,`role`,`is_active`,`created_at`) VALUES ('usr-order-3','dispatch_lead','orders@yghing.com','Fulfillment Coordinator','$2y$11$dXzjaahINDpob0.llf29puj01KausyISCEp8m4ubRvl5XVXQ9ldFa','','Order Manager',1,1797599060473) ON DUPLICATE KEY UPDATE `password_hash`=VALUES(`password_hash`);
SET FOREIGN_KEY_CHECKS = 1;
