-- =====================================================
-- Simple SQL Migration: Update order_items for Gallery Items
-- =====================================================
-- Quick version - run these commands in order
-- =====================================================

-- 1. Find the foreign key constraint name
SET @constraint_name = (
    SELECT CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'order_items'
      AND COLUMN_NAME = 'product_id'
      AND REFERENCED_TABLE_NAME = 'products'
    LIMIT 1
);

-- 2. Drop the foreign key constraint (if it exists)
SET @sql = CONCAT('ALTER TABLE order_items DROP FOREIGN KEY ', @constraint_name);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3. Ensure product_id is nullable and add comment
ALTER TABLE order_items 
MODIFY COLUMN product_id INT NULL 
COMMENT 'Can reference either products.id or gallery.id (application logic determines which)';

-- 4. Verify changes
DESCRIBE order_items;

