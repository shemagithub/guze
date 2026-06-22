-- =====================================================
-- SQL Script: Create order_return table
-- =====================================================
-- This script creates the order_return table for tracking
-- order returns, refunds, and exchanges
--
-- IMPORTANT: 
-- - Make sure the 'orders' table exists before running this script
-- - Foreign key constraint references the orders table
-- =====================================================

-- Create order_return table
CREATE TABLE IF NOT EXISTS order_return (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  return_number VARCHAR(50) UNIQUE NOT NULL,
  return_type ENUM('refund', 'exchange', 'store_credit') NOT NULL DEFAULT 'refund',
  status ENUM('pending', 'approved', 'rejected', 'processing', 'completed', 'cancelled') DEFAULT 'pending',
  reason TEXT NOT NULL,
  return_reason_category ENUM('defective', 'wrong_item', 'not_as_described', 'damaged', 'size_issue', 'color_issue', 'quality_issue', 'other') DEFAULT 'other',
  
  -- Return Details
  requested_by INT, -- User ID who requested the return
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_by INT, -- Admin user ID who processed the return
  processed_at TIMESTAMP NULL,
  
  -- Refund/Exchange Details
  refund_amount DECIMAL(10, 2) DEFAULT 0.00,
  refund_method ENUM('original_payment', 'store_credit', 'bank_transfer', 'cash') DEFAULT 'original_payment',
  refund_status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  refund_transaction_id VARCHAR(255), -- For tracking refund transactions
  
  -- Exchange Details (if return_type is 'exchange')
  exchange_order_id INT, -- Reference to new order if exchanging
  
  -- Shipping Details
  return_shipping_required BOOLEAN DEFAULT TRUE,
  return_tracking_number VARCHAR(100),
  return_carrier VARCHAR(50),
  return_shipping_cost DECIMAL(10, 2) DEFAULT 0.00,
  
  -- Admin Notes
  admin_notes TEXT,
  customer_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign key constraints
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT,
  FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (exchange_order_id) REFERENCES orders(id) ON DELETE SET NULL,
  
  -- Indexes
  INDEX idx_order_id (order_id),
  INDEX idx_return_number (return_number),
  INDEX idx_status (status),
  INDEX idx_return_type (return_type),
  INDEX idx_requested_by (requested_by),
  INDEX idx_requested_at (requested_at),
  INDEX idx_refund_status (refund_status),
  INDEX idx_exchange_order_id (exchange_order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- Create order_return_items table (for tracking which items are being returned)
-- =====================================================

CREATE TABLE IF NOT EXISTS order_return_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  return_id INT NOT NULL,
  order_item_id INT NOT NULL, -- Reference to order_items table
  quantity INT NOT NULL DEFAULT 1,
  return_reason TEXT,
  condition_received ENUM('new', 'used', 'damaged', 'defective') DEFAULT 'new',
  refund_amount DECIMAL(10, 2) DEFAULT 0.00,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign key constraints
  FOREIGN KEY (return_id) REFERENCES order_return(id) ON DELETE CASCADE,
  FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE RESTRICT,
  
  -- Indexes
  INDEX idx_return_id (return_id),
  INDEX idx_order_item_id (order_item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- Verification Queries
-- =====================================================

-- Verify order_return table was created
SELECT 
    'order_return' as table_name,
    COUNT(*) as column_count
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_return';

-- Verify order_return_items table was created
SELECT 
    'order_return_items' as table_name,
    COUNT(*) as column_count
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_return_items';

-- Show order_return table structure
SHOW CREATE TABLE order_return;

-- Show order_return_items table structure
SHOW CREATE TABLE order_return_items;

-- =====================================================
-- Notes:
-- =====================================================
-- 1. order_return table tracks the main return request
-- 2. order_return_items table tracks which specific items are being returned
-- 3. return_number should be unique (e.g., RET-20240101-ABC123)
-- 4. Foreign keys ensure data integrity:
--    - order_id: RESTRICT delete (can't delete order if return exists)
--    - return_items: CASCADE delete (delete items when return is deleted)
-- 5. Supports multiple return types: refund, exchange, store credit
-- 6. Tracks full return lifecycle from request to completion
-- 7. Can link to exchange order if customer is exchanging items
-- =====================================================

