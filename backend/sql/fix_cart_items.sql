-- Run this once in phpMyAdmin on database: guzebalw_guze
-- Fixes cart 500 errors when cart_items is missing or has bad foreign keys.

CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_cart_user_product (user_id, product_id),
  INDEX idx_cart_user_id (user_id),
  INDEX idx_cart_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Drop foreign keys if they exist (ignore errors if constraint name differs)
-- Check names with: SHOW CREATE TABLE cart_items;

-- ALTER TABLE cart_items DROP FOREIGN KEY fk_cart_user;
-- ALTER TABLE cart_items DROP FOREIGN KEY fk_cart_product;
