-- Y.G Hing E-Commerce Database Complete Seed Script
USE `yg_ecom_db`;

-- Clear existing sample records to ensure a fresh, clean database state
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `order_items`;
TRUNCATE TABLE `orders`;
TRUNCATE TABLE `product_specifications`;
TRUNCATE TABLE `reviews`;
TRUNCATE TABLE `products`;
TRUNCATE TABLE `categories`;
TRUNCATE TABLE `pincodes`;
TRUNCATE TABLE `blogs`;
TRUNCATE TABLE `site_settings`;
-- 0. Seed Admin Users
INSERT INTO `admin_users` (`id`, `username`, `email`, `password_hash`, `name`, `role`) VALUES
(1, 'admin', 'admin@yghing.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Y.G Super Admin', 'super_admin')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- 1. Seed Categories
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `image`) VALUES
(1, 'Health Mix', 'health-mix', 'Traditional multigrain health mix formulations packed with natural vitamins & minerals.', '/images/health_mix.webp'),
(2, 'Asafoetida', 'asafoetida', 'Authentic Tirunelveli Asafoetida (Hing) cakes, granules, and powders crafted since 1932.', '/images/yg_100g_cake_box.jpg'),
(3, 'Gluten Free', 'gluten-free', 'Certified 100% Gluten-Free Asafoetida formulations safe for Celiac diets.', '/images/yg_50g_gluten_free.jpg'),
(4, 'Benzoin', 'benzoin', 'Pure natural Sambrani and Loban for spiritual purity and soothing fragrance.', '/images/yg_all_products.jpg');

-- 2. Seed All 10 Products with Exact High-Res Image Paths & Specifications
INSERT INTO `products` (`id`, `sku`, `name`, `slug`, `category_id`, `description`, `mrp`, `sale_price`, `discount_percent`, `stock_quantity`, `sold_quantity`, `rating`, `reviews_count`, `badge`, `image`, `is_hot_selling`, `is_active`) VALUES
(1, 'yg-hm-500', 'Buy Y.G 500g Health Mix (+ Free 50g Premium Hing Powder)', 'yg-500g-health-mix-free-hing', 1, 'Fuel your body with the ultimate blend of nutrition and traditional Tamil Nadu energy. Made from handpicked multigrains, sprouted millets, roasted almonds, cashews, and cardamom, bundled with a complimentary 50g jar of authentic Y.G Asafoetida Powder.', 350.00, 335.00, 4, 150, 42, 4.90, 42, 'COMBO OFFER', '/images/health_mix.webp', 1, 1),
(2, 'yg-hm-200', 'Buy Y.G 200g Health Mix (+ Free 50g Gold Asafoetida Cake)', 'yg-200g-health-mix-free-cake', 1, 'Compact nutritious 200g sprouted multigrain health mix paired with a complimentary 50g block of Y.G Gold Compound Asafoetida Cake.', 140.00, 99.00, 29, 85, 27, 4.80, 28, '29% OFF', '/images/health_mix.png', 1, 1),
(3, 'yg-ac-100', 'Y.G Gold Compound Asafoetida Cake (100g Jar)', 'yg-gold-compound-asafoetida-cake-100g', 2, 'Handcrafted using a 90-year-old traditional Tamil Nadu family formulation. Extremely potent, aromatic compounded Asafoetida cake block.', 185.00, 165.00, 11, 200, 89, 4.95, 65, 'BESTSELLER', '/images/yg_100g_cake_box.jpg', 1, 1),
(4, 'yg-hp-100', 'Y.G Premium Powdered Asafoetida (100g Easy Pour Jar)', 'yg-premium-powdered-asafoetida-100g', 2, 'Finely ground, instant free-flowing Asafoetida powder packaged in a dual-flip moisture-seal shaker jar.', 160.00, 145.00, 9, 110, 22, 4.85, 39, 'POPULAR', '/images/yg_100g_gold_powder.jpg', 1, 1),
(5, 'yg-gf-100', 'Y.G Pure Gluten-Free Asafoetida (100g Organic Jar)', 'yg-pure-gluten-free-asafoetida-100g', 3, 'Specially formulated for gluten-sensitive individuals, Celiac diets, and digestive health. Blended without any wheat flour starch.', 220.00, 195.00, 11, 90, 18, 4.90, 31, '100% GLUTEN-FREE', '/images/yg_50g_gluten_free.jpg', 1, 1),
(6, 'yg-sb-100', 'Y.G Natural Loban Sambrani Dhoop Cups (Pack of 12 Cups)', 'yg-natural-loban-sambrani-dhoop-cups', 4, 'Handcrafted temple-grade dhoop cups filled with pure natural Benzoin (Loban) resin. When lit, releases a divine, soothing fragrance.', 150.00, 120.00, 20, 300, 145, 4.80, 22, 'DIVINE AROMA', '/images/yg_all_products.jpg', 1, 1),
(7, 'yg-hc-100', 'Y.G® Authentic Hing Chips (Granules / Flakes)', 'yg-authentic-hing-chips-granules', 2, 'Coarse, golden-brown Asafoetida resin chips and granules. Slow-dissolving in oil or ghee tempering.', 150.00, 135.00, 10, 60, 44, 4.90, 34, 'NEW ARRIVAL', '/images/yg_hing_chips.jpg', 1, 1),
(8, 'yg-hp-pellets', 'Y.G® Premium Hing Pellets (Solid Tablets)', 'yg-premium-hing-pellets-tablets', 2, 'Pre-portioned solid Hing pellets engineered for effortless cooking. Drop 1 pellet into hot ghee to instantly release concentrated hing.', 175.00, 155.00, 11, 75, 16, 4.88, 28, 'PRE-PORTIONED', '/images/yg_hing_pellets.jpg', 1, 1),
(9, 'yg-gold-500', 'Y.G® 500g Gold Asafoetida Powder Bulk Jar', 'yg-500g-gold-asafoetida-powder-bulk-jar', 2, 'High-volume 500g commercial family jar of fine Gold Asafoetida powder. Engineered for catering services and joint families.', 690.00, 620.00, 10, 50, 19, 4.95, 52, 'BULK VALUE', '/images/yg_500g_gold_powder.jpg', 1, 1),
(10, 'yg-gf-50', 'Y.G® 50g Pure Gluten-Free Asafoetida Jar', 'yg-50g-pure-gluten-free-asafoetida-jar', 3, 'Compact 50g jar of certified 100% gluten-free Asafoetida powder. Perfect for trial use and travel.', 120.00, 105.00, 12, 130, 52, 4.85, 19, '10% OFF', '/images/yg_50g_gluten_free.jpg', 0, 1);

-- 3. Seed Specifications
INSERT INTO `product_specifications` (`product_id`, `spec_key`, `spec_value`) VALUES
(1, 'Speciality', 'Natural Multigrain Energy Mix'),
(1, 'Weight', '500g + 50g Free Hing'),
(1, 'Ingredient Type', '100% Vegetarian'),
(1, 'Country of Origin', 'India'),
(3, 'Speciality', 'Pungent Traditional Hing Cake'),
(3, 'Weight', '100g'),
(3, 'Ingredient Type', '100% Pure Veg'),
(3, 'Form', 'Compounded Cake'),
(3, 'Country of Origin', 'India'),
(4, 'Speciality', 'Finely Ground Instant Hing'),
(4, 'Weight', '100g'),
(4, 'Ingredient Type', '100% Veg'),
(4, 'Form', 'Powder'),
(5, 'Speciality', 'Zero Wheat Flour Blend'),
(5, 'Weight', '100g'),
(5, 'Ingredient Type', 'Gluten-Free 100% Veg'),
(6, 'Speciality', 'Natural Benzoin Resin Cups'),
(6, 'Form', 'Ready-to-Light Dhoop Cups');

-- 4. Seed Pincodes (free shipping nationwide)
INSERT INTO `pincodes` (`pincode`, `city`, `state`, `is_serviceable`, `delivery_days`, `shipping_fee`) VALUES
('600001', 'Chennai', 'Tamil Nadu', 1, 2, 0.00),
('627001', 'Tirunelveli', 'Tamil Nadu', 1, 1, 0.00),
('641001', 'Coimbatore', 'Tamil Nadu', 1, 2, 0.00),
('625001', 'Madurai', 'Tamil Nadu', 1, 2, 0.00),
('560001', 'Bengaluru', 'Karnataka', 1, 3, 0.00),
('500001', 'Hyderabad', 'Telangana', 1, 3, 0.00),
('400001', 'Mumbai', 'Maharashtra', 1, 4, 0.00),
('110001', 'New Delhi', 'Delhi', 1, 4, 0.00),
('700001', 'Kolkata', 'West Bengal', 1, 5, 0.00),
('682001', 'Kochi', 'Kerala', 1, 3, 0.00);

-- 5. Seed Site Settings
INSERT INTO `site_settings` (`setting_key`, `setting_value`) VALUES
('store_name', 'Y.G — Mayil Agro Foods'),
('contact_email', 'sales@yghing.com'),
('contact_phone', '+91 462 233 5555'),
('contact_phone_alt', '+91 7200 6222 21'),
('address', '#1/303, M.K Nagar, Near HP Fuel Station, Tenkasi Main Road, Abishekapatti, Tirunelveli – 627012, Tamil Nadu'),
('free_shipping_threshold', '499.00');
