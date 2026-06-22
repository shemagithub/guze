-- =====================================================
-- SQL Migration: Update order_items table to support Gallery Items
-- =====================================================
-- This script modifies the order_items table to allow product_id
-- to reference either products from the products table OR items
-- from the gallery table.
--
-- IMPORTANT: 
-- - This removes the foreign key constraint on product_id
-- - product_id can now store either product IDs or gallery item IDs
-- - The application logic determines which table to reference
-- =====================================================

-- Step 1: Check current foreign key constraints on order_items.product_id
-- This query shows existing foreign keys (run this first to see what needs to be dropped)
SELECT 
    CONSTRAINT_NAME,
    TABLE_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'order_items'
  AND COLUMN_NAME = 'product_id'
  AND REFERENCED_TABLE_NAME IS NOT NULL;

-- Step 2: Drop the foreign key constraint on product_id
-- Note: Replace 'fk_product_id' with the actual constraint name from Step 1
-- Common constraint names: order_items_ibfk_2, fk_product_id, etc.
-- If you don't know the constraint name, use the query below to find it

-- Find the exact constraint name (run this if Step 1 doesn't show the name clearly)
SELECT 
    CONSTRAINT_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'order_items'
  AND COLUMN_NAME = 'product_id'
  AND REFERENCED_TABLE_NAME = 'products';

-- Drop the foreign key constraint
-- Replace 'order_items_ibfk_2' with the actual constraint name from above query
ALTER TABLE order_items 
DROP FOREIGN KEY order_items_ibfk_2;

-- Alternative: If the constraint name is different, use this pattern:
-- ALTER TABLE order_items DROP FOREIGN KEY <constraint_name>;

-- Step 3: Verify product_id is nullable (it should already be, but let's ensure)
ALTER TABLE order_items 
MODIFY COLUMN product_id INT NULL;

-- Step 4: Add a comment to document that product_id can reference products OR gallery
ALTER TABLE order_items 
MODIFY COLUMN product_id INT NULL 
COMMENT 'Can reference either products.id or gallery.id (application logic determines which)';

-- Step 5: Verify the changes
DESCRIBE order_items;

-- Step 6: Check that foreign key constraint was removed
SELECT 
    CONSTRAINT_NAME,
    TABLE_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'order_items'
  AND COLUMN_NAME = 'product_id';

-- =====================================================
-- Verification Queries
-- =====================================================

-- Verify product_id is nullable
SELECT 
    COLUMN_NAME,
    IS_NULLABLE,
    COLUMN_TYPE,
    COLUMN_COMMENT
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'order_items'
  AND COLUMN_NAME = 'product_id';

-- =====================================================
-- Notes:
-- =====================================================
-- 1. The product_id field can now store:
--    - Product IDs (from products table)
--    - Gallery item IDs (from gallery table)
--    - NULL (for custom items or deleted products/gallery items)
--
-- 2. The application code (backend/controllers/orders.js) handles:
--    - Checking if product_id exists in products table
--    - If not found, checking gallery table
--    - Fetching appropriate item details
--
-- 3. Foreign key constraint was removed because:
--    - MySQL foreign keys can only reference one table
--    - We need to support references to both products and gallery tables
--    - Application-level validation ensures data integrity
--
-- 4. Data integrity is maintained by:
--    - Application logic checking both tables
--    - Storing complete item information (name, price, description, image) in order_items
--    - This ensures orders remain valid even if original product/gallery item is deleted
-- =====================================================

