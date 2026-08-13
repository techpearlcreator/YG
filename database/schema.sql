-- Y.G Hing E-Commerce Database Schema
-- Database Name: yg_ecom_db

CREATE DATABASE IF NOT EXISTS `yg_ecom_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `yg_ecom_db`;

-- Table 1: users (Customers & Guests)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) UNIQUE DEFAULT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `address` TEXT DEFAULT NULL,
  `city` VARCHAR(100) DEFAULT NULL,
  `state` VARCHAR(100) DEFAULT 'Tamil Nadu',
  `pincode` VARCHAR(10) DEFAULT NULL,
  `role` ENUM('customer', 'guest') DEFAULT 'customer',
  `status` ENUM('active', 'suspended') DEFAULT 'active',
  `referral_code` VARCHAR(20) UNIQUE DEFAULT NULL,
  `referred_by_code` VARCHAR(20) DEFAULT NULL,
  `points_balance` INT DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 1c: referrals — one row per referred signup, marked completed once
-- the referred user's first order is paid. Pure tracking, no automatic
-- reward — admin/referrals.php aggregates order counts per referral code
-- for a human to decide on any bonus manually. `points_awarded` is legacy
-- (unused since referrals stopped auto-crediting points).
CREATE TABLE IF NOT EXISTS `referrals` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `referrer_user_id` INT NOT NULL,
  `referred_user_id` INT NOT NULL UNIQUE,
  `status` ENUM('pending', 'completed') DEFAULT 'pending',
  `completed_at` DATETIME NULL,
  `points_awarded` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`referrer_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`referred_user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 1d: coupons — admin-created, single-use-globally promo codes. Each
-- code is a fixed-rupee discount consumed exactly once, the moment the
-- order that redeemed it is confirmed paid (see helpers/coupons.php).
CREATE TABLE IF NOT EXISTS `coupons` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `discount_amount` DECIMAL(10, 2) NOT NULL,
  `status` ENUM('active', 'used', 'disabled') NOT NULL DEFAULT 'active',
  `used_at` DATETIME NULL,
  `used_by_order_id` INT NULL,
  `created_by_admin_id` INT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 1d: points_ledger — full audit trail; users.points_balance is a
-- cached running total kept in sync inside the same transaction as each row.
CREATE TABLE IF NOT EXISTS `points_ledger` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `delta` INT NOT NULL,
  `reason` VARCHAR(50) NOT NULL,
  `reference_id` INT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 1b: customer_sessions (Bearer token store for the new money-relevant
-- customer surfaces — blog likes/submission, points, referral, redemption.
-- Mirrors admin_sessions. Existing features like reviews/orders/wishlist
-- deliberately keep their old client-trusted user_id pattern — only new
-- surfaces where real value is at stake require a verified token.)
CREATE TABLE IF NOT EXISTS `customer_sessions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `token` VARCHAR(64) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 2: admin_users (Administrators)
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `role` ENUM('super_admin', 'manager', 'officer') DEFAULT 'super_admin',
  `is_active` TINYINT(1) DEFAULT 1,
  `last_login` DATETIME DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 2b: admin_sessions (Bearer token store for admin API auth, DB-backed
-- so it works across cross-origin requests where the PHP session cookie
-- would otherwise be dropped by the browser)
CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `token` VARCHAR(64) NOT NULL UNIQUE,
  `admin_id` INT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  FOREIGN KEY (`admin_id`) REFERENCES `admin_users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 2c: admin_permissions (per-section access + "own items only" grants
-- for the 'officer' role — super_admin/manager bypass this entirely)
CREATE TABLE IF NOT EXISTS `admin_permissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `admin_id` INT NOT NULL,
  `section` VARCHAR(50) NOT NULL,
  `can_access` TINYINT(1) DEFAULT 0,
  `own_only` TINYINT(1) DEFAULT 0,
  UNIQUE KEY `unique_admin_section` (`admin_id`, `section`),
  FOREIGN KEY (`admin_id`) REFERENCES `admin_users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 3: categories
CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT DEFAULT NULL,
  `created_by_admin_id` INT NULL,
  `image` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 4: products
CREATE TABLE IF NOT EXISTS `products` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `sku` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `category_id` INT NOT NULL,
  `created_by_admin_id` INT NULL,
  `description` TEXT DEFAULT NULL,
  `mrp` DECIMAL(10, 2) NOT NULL,
  `sale_price` DECIMAL(10, 2) NOT NULL,
  `points_value` INT DEFAULT 0,
  `discount_percent` INT DEFAULT 0,
  `stock_quantity` INT DEFAULT 100,
  `sold_quantity` INT DEFAULT 0,
  `rating` DECIMAL(3, 2) DEFAULT 5.00,
  `reviews_count` INT DEFAULT 0,
  `badge` VARCHAR(50) DEFAULT NULL,
  `image` LONGTEXT NOT NULL,
  `gallery_json` LONGTEXT DEFAULT NULL,
  `video_url` LONGTEXT DEFAULT NULL, -- holds an uploaded video as base64 data (drag-and-drop, no external URL), same pattern as `image`
  `variants_json` LONGTEXT DEFAULT NULL,
  `combo_items_json` LONGTEXT DEFAULT NULL,
  `is_hot_selling` TINYINT(1) DEFAULT 0,
  `is_combo` TINYINT(1) DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 5: product_specifications
CREATE TABLE IF NOT EXISTS `product_specifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `product_id` INT NOT NULL,
  `spec_key` VARCHAR(100) NOT NULL,
  `spec_value` VARCHAR(255) NOT NULL,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 6: orders
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_number` VARCHAR(50) NOT NULL UNIQUE,
  `user_id` INT DEFAULT NULL,
  `customer_name` VARCHAR(100) NOT NULL,
  `customer_email` VARCHAR(150) DEFAULT NULL,
  `customer_phone` VARCHAR(20) NOT NULL,
  `shipping_address` TEXT NOT NULL,
  `city` VARCHAR(100) DEFAULT NULL,
  `state` VARCHAR(100) DEFAULT 'Tamil Nadu',
  `pincode` VARCHAR(10) DEFAULT NULL,
  `total_amount` DECIMAL(10, 2) NOT NULL,
  `points_redeemed` INT DEFAULT 0,
  `points_discount` DECIMAL(10, 2) DEFAULT 0,
  `coupon_code` VARCHAR(50) DEFAULT NULL,
  `coupon_discount` DECIMAL(10, 2) DEFAULT 0,
  `payment_method` VARCHAR(50) DEFAULT 'PhonePe',
  `payment_status` ENUM('pending', 'paid', 'failed') DEFAULT 'pending',
  `transaction_id` VARCHAR(100) DEFAULT NULL,
  `order_status` ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
  `notes` TEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 7: order_items
CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `product_id` INT NOT NULL,
  `product_name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `quantity` INT NOT NULL,
  `total` DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 8: reviews
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `product_id` INT NOT NULL,
  `user_id` INT DEFAULT NULL,
  `customer_name` VARCHAR(100) NOT NULL,
  `rating` INT NOT NULL CHECK (`rating` >= 1 AND `rating` <= 5),
  `comment` TEXT NOT NULL,
  `is_approved` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE, -- wait, should be products(id)
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 9: white_label_inquiries
CREATE TABLE IF NOT EXISTS `white_label_inquiries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `company_name` VARCHAR(150) DEFAULT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `product_interest` VARCHAR(100) NOT NULL,
  `estimated_quantity` VARCHAR(100) DEFAULT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('new', 'contacted', 'closed') DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 10: contact_messages
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) DEFAULT NULL,
  `subject` VARCHAR(200) DEFAULT 'General Inquiry',
  `message` TEXT NOT NULL,
  `status` ENUM('unread', 'read', 'replied') DEFAULT 'unread',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 10b: newsletter_subscribers — emails captured via the storefront's
-- newsletter signup form.
CREATE TABLE IF NOT EXISTS `newsletter_subscribers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 11: site_settings (also holds the points economy — seeded with
-- points_per_blog=50, points_redeem_rate=1 [₹ per point],
-- points_max_redeem_percent=20, points_min_redeem_threshold=100 [customer
-- must have saved at least this many points before redeeming any] —
-- admin-editable, not hardcoded, via backend/api/admin/rewards_settings.php.
-- Referrals are pure order-count tracking now, no points — see referrals
-- table and admin/referrals.php)
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `setting_key` VARCHAR(100) NOT NULL UNIQUE,
  `setting_value` TEXT NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 12: pincodes
CREATE TABLE IF NOT EXISTS `pincodes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `pincode` VARCHAR(10) NOT NULL UNIQUE,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL DEFAULT 'Tamil Nadu',
  `is_serviceable` TINYINT(1) DEFAULT 1,
  `delivery_days` INT DEFAULT 3,
  `shipping_fee` DECIMAL(10, 2) DEFAULT 0.00,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 13: blogs
CREATE TABLE IF NOT EXISTS `blogs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL UNIQUE,
  `author` VARCHAR(100) DEFAULT 'Mayil Agro Culinary Team',
  `category` VARCHAR(100) DEFAULT 'Recipes & Wellness',
  `created_by_admin_id` INT NULL,
  `submitted_by_user_id` INT NULL,
  `status` ENUM('approved', 'pending', 'rejected') DEFAULT 'approved',
  `excerpt` TEXT NOT NULL,
  `content` LONGTEXT NOT NULL,
  `image` LONGTEXT DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `views` INT DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 13b: blog_likes — one like per user per blog, enforced at the DB
-- level so no application-level race condition can double-count a like.
CREATE TABLE IF NOT EXISTS `blog_likes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `blog_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `unique_blog_user` (`blog_id`, `user_id`),
  FOREIGN KEY (`blog_id`) REFERENCES `blogs`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 14: knowledge_chunks (RAG Knowledge Base Chunks)
CREATE TABLE IF NOT EXISTS `knowledge_chunks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `chunk_id` VARCHAR(50) NOT NULL UNIQUE,
  `topic` VARCHAR(100) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `keywords` TEXT NOT NULL,
  `content` TEXT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 15: chatbot_logs (Audit Trail for User Queries & RAG Responses)
CREATE TABLE IF NOT EXISTS `chatbot_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT DEFAULT NULL,
  `user_query` TEXT NOT NULL,
  `retrieved_chunk_ids` VARCHAR(255) DEFAULT NULL,
  `bot_response` TEXT NOT NULL,
  `is_fallback` TINYINT(1) DEFAULT 0,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 16: support_tickets (Chatbot-raised order disputes/escalations —
-- used by api/tickets/create.php and api/tickets/list.php). Definition
-- matches the table as it already exists on the live database; this was
-- missing from schema.sql itself (a fresh install from this file alone
-- would have been missing the table), not missing from the running site.
CREATE TABLE IF NOT EXISTS `support_tickets` (
  `id` VARCHAR(50) PRIMARY KEY,
  `order_id` VARCHAR(50) NOT NULL,
  `customer_name` VARCHAR(100) NOT NULL,
  `customer_phone` VARCHAR(50) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `status` VARCHAR(50) DEFAULT 'Pending Manual Verification',
  `description` TEXT DEFAULT NULL,
  `admin_notes` TEXT DEFAULT NULL,
  `raised_via` VARCHAR(50) DEFAULT 'Chatbot (Yogi)',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table 17: home_testimonials (Homepage "Why People Love Y.G" carousel —
-- previously admin-editable in name only: it lived purely in the admin's
-- own browser localStorage, so edits were never visible to any other
-- visitor. This table is the real, shared store.)
CREATE TABLE IF NOT EXISTS `home_testimonials` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `location` VARCHAR(150) DEFAULT 'Verified Customer',
  `rating` INT NOT NULL DEFAULT 5,
  `comment` TEXT NOT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_by_admin_id` INT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

