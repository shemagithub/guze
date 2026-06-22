-- ============================================
-- SQL UPDATE STATEMENTS FOR CUSTOM_ORDERS TABLE
-- ============================================

-- ============================================
-- ALTER TABLE STATEMENTS (Modify Table Structure)
-- ============================================

-- Add a notes/admin_notes column (optional)
ALTER TABLE custom_orders 
ADD COLUMN IF NOT EXISTS admin_notes TEXT NULL 
AFTER idea;

-- Add priority column (optional)
ALTER TABLE custom_orders 
ADD COLUMN IF NOT EXISTS priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium' 
AFTER status;

-- Add estimated_completion_date column (optional)
ALTER TABLE custom_orders 
ADD COLUMN IF NOT EXISTS estimated_completion_date DATE NULL 
AFTER status;

-- Add total_price column (optional)
ALTER TABLE custom_orders 
ADD COLUMN IF NOT EXISTS total_price DECIMAL(10, 2) NULL 
AFTER idea;

-- Add currency column (optional)
ALTER TABLE custom_orders 
ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'USD' 
AFTER total_price;

-- Modify existing columns (if needed)
-- Example: Increase phone field length
-- ALTER TABLE custom_orders 
-- MODIFY COLUMN phone VARCHAR(50) NOT NULL;

-- Example: Change idea field to allow longer text
-- ALTER TABLE custom_orders 
-- MODIFY COLUMN idea LONGTEXT NULL;

-- Add index on priority (if you add priority column)
-- CREATE INDEX IF NOT EXISTS idx_priority ON custom_orders(priority);

-- Add index on estimated_completion_date (if you add the column)
-- CREATE INDEX IF NOT EXISTS idx_estimated_completion_date ON custom_orders(estimated_completion_date);

-- ============================================
-- UPDATE STATEMENTS (Modify Data)
-- ============================================

-- Update order status
-- UPDATE custom_orders 
-- SET status = 'reviewing' 
-- WHERE id = 1;

-- Update order status for multiple orders
-- UPDATE custom_orders 
-- SET status = 'in_progress' 
-- WHERE status = 'reviewing' AND created_at < DATE_SUB(NOW(), INTERVAL 7 DAY);

-- Update admin notes for a specific order
-- UPDATE custom_orders 
-- SET admin_notes = 'Customer requested rush order. Please prioritize.' 
-- WHERE id = 1;

-- Update priority for urgent orders
-- UPDATE custom_orders 
-- SET priority = 'urgent' 
-- WHERE status = 'pending' AND created_at < DATE_SUB(NOW(), INTERVAL 14 DAY);

-- Update estimated completion date
-- UPDATE custom_orders 
-- SET estimated_completion_date = DATE_ADD(NOW(), INTERVAL 30 DAY) 
-- WHERE id = 1 AND status = 'in_progress';

-- Update total price
-- UPDATE custom_orders 
-- SET total_price = 299.99, currency = 'USD' 
-- WHERE id = 1;

-- Bulk update: Mark old pending orders as cancelled
-- UPDATE custom_orders 
-- SET status = 'cancelled' 
-- WHERE status = 'pending' AND created_at < DATE_SUB(NOW(), INTERVAL 90 DAY);

-- Update multiple fields at once
-- UPDATE custom_orders 
-- SET 
--   status = 'completed',
--   admin_notes = 'Order completed successfully',
--   updated_at = NOW()
-- WHERE id = 1;

-- ============================================
-- UPDATE WITH JOIN (Update based on related data)
-- ============================================

-- Update orders based on user information
-- UPDATE custom_orders co
-- INNER JOIN users u ON co.user_id = u.id
-- SET co.priority = 'high'
-- WHERE u.role = 'vip' AND co.status = 'pending';

-- ============================================
-- SAFE UPDATE EXAMPLES (With WHERE conditions)
-- ============================================

-- Always use WHERE clause to avoid updating all rows accidentally
-- Example: Update specific order by ID
-- UPDATE custom_orders 
-- SET status = 'completed' 
-- WHERE id = 1;

-- Example: Update orders by status
-- UPDATE custom_orders 
-- SET status = 'reviewing' 
-- WHERE status = 'pending' AND created_at >= DATE_SUB(NOW(), INTERVAL 1 DAY);

-- Example: Update with validation
-- UPDATE custom_orders 
-- SET status = 'in_progress' 
-- WHERE id = 1 AND status = 'reviewing';

-- ============================================
-- UPDATE CUSTOM_ORDER_IMAGES TABLE
-- ============================================

-- Note: Usually images are not updated, but if needed:

-- Update original filename (if file was renamed)
-- UPDATE custom_order_images 
-- SET original_filename = 'new_filename.jpg' 
-- WHERE id = 1;

-- Update image filename (if file was moved/renamed on server)
-- UPDATE custom_order_images 
-- SET image_filename = 'new_server_filename.jpg' 
-- WHERE id = 1;

-- ============================================
-- USEFUL QUERIES FOR UPDATES
-- ============================================

-- Check current table structure
-- DESCRIBE custom_orders;

-- View all columns and their types
-- SHOW COLUMNS FROM custom_orders;

-- Check current data before updating
-- SELECT * FROM custom_orders WHERE id = 1;

-- Check how many rows will be affected (use SELECT first)
-- SELECT COUNT(*) FROM custom_orders WHERE status = 'pending';

-- ============================================
-- ROLLBACK EXAMPLE (If you need to undo)
-- ============================================

-- Always backup before major updates!
-- CREATE TABLE custom_orders_backup AS SELECT * FROM custom_orders;

-- If you need to restore:
-- TRUNCATE TABLE custom_orders;
-- INSERT INTO custom_orders SELECT * FROM custom_orders_backup;

