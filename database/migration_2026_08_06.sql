-- Migration: fixes for admin portal data-storage issues (2026-08-06)
-- Run this ONCE against an existing `yg_ecom_db` database that was created
-- from an older copy of schema.sql. Fresh installs can just run schema.sql,
-- which already includes these changes.
USE `yg_ecom_db`;

-- Product images were stored as base64 data URLs but the column was only
-- VARCHAR(255), so real image uploads silently failed to save.
ALTER TABLE `products` MODIFY `image` LONGTEXT NOT NULL;
ALTER TABLE `blogs` MODIFY `image` LONGTEXT DEFAULT NULL;

-- Product gallery images (additional photos) were never persisted at all.
ALTER TABLE `products` ADD COLUMN `gallery_json` LONGTEXT DEFAULT NULL AFTER `image`;

-- Needed for the admin Customers screen (active/suspend toggle).
ALTER TABLE `users` ADD COLUMN `status` ENUM('active', 'suspended') DEFAULT 'active' AFTER `role`;

-- DB-backed admin bearer tokens, so admin auth works reliably across the
-- cross-origin Vite <-> PHP dev setup instead of relying on PHP session
-- cookies (which browsers drop on cross-site fetch requests).
CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `token` VARCHAR(64) NOT NULL UNIQUE,
  `admin_id` INT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  FOREIGN KEY (`admin_id`) REFERENCES `admin_users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
