-- ONLY for a database created from the OLD schema (variants primary key was `id` alone).
-- A fresh install does NOT need this. Run once in phpMyAdmin. If it says the key/constraint does not exist, that part is already done.
ALTER TABLE `product_variants` DROP FOREIGN KEY `fk_variants_product`;
ALTER TABLE `product_variants` DROP PRIMARY KEY, ADD PRIMARY KEY (`product_slug`, `id`);
ALTER TABLE `product_variants` ADD CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_slug`) REFERENCES `products` (`slug`) ON DELETE CASCADE ON UPDATE CASCADE;
-- (The order fee/gift columns are added automatically by the site on the first order.)
