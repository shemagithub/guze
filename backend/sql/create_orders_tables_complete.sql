-- =====================================================
-- Complete SQL Script: Create Orders System Tables
-- =====================================================
-- This script creates all three tables needed for the orders system:
-- 1. orders - Main orders table
-- 2. order_items - Order line items
-- 3. order_emails - Email tracking for orders
--
-- IMPORTANT: 
-- - Make sure the 'users' and 'products' tables exist before running this script
-- - Foreign key constraints reference these tables
-- - Run this script on a fresh database or use DROP TABLE IF EXISTS first
-- =====================================================

-- =====================================================
-- PART 1: Create orders table
-- =====================================================

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  order_number VARCHAR(50) UNIQUE NOT NULL,
  status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
  payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL,
  payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
  subtotal DECIMAL(10, 2) NOT NULL,
  shipping DECIMAL(10, 2) DEFAULT 0.00,
  total DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'RWF',
  
  -- Customer Information
  customer_first_name VARCHAR(100) NOT NULL,
  customer_last_name VARCHAR(100) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(20),
  
  -- Shipping Address
  shipping_address TEXT NOT NULL,
  shipping_city VARCHAR(100) NOT NULL,
  shipping_state VARCHAR(100) NOT NULL,
  shipping_country VARCHAR(100) NOT NULL,
  shipping_postal_code VARCHAR(20) NOT NULL,
  
  -- Billing Address (if different)
  billing_address TEXT,
  billing_city VARCHAR(100),
  billing_state VARCHAR(100),
  billing_country VARCHAR(100),
  billing_postal_code VARCHAR(20),
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign key constraint
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  
  -- Indexes
  INDEX idx_user_id (user_id),
  INDEX idx_order_number (order_number),
  INDEX idx_status (status),
  INDEX idx_payment_status (payment_status),
  INDEX idx_payment_method (payment_method),
  INDEX idx_created_at (created_at),
  INDEX idx_customer_email (customer_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- PART 2: Create order_items table
-- =====================================================

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT,
  product_name VARCHAR(255) NOT NULL,
  product_description TEXT,
  product_image VARCHAR(500),
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  
  -- Product details
  material VARCHAR(100),
  size VARCHAR(50),
  washable BOOLEAN DEFAULT TRUE,
  
  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign key constraints
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  
  -- Indexes
  INDEX idx_order_id (order_id),
  INDEX idx_product_id (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- PART 3: Create order_emails table
-- =====================================================

CREATE TABLE IF NOT EXISTS order_emails (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('sent', 'failed') DEFAULT 'sent',
  error_message TEXT,
  
  -- Foreign key constraint
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  
  -- Indexes
  INDEX idx_order_id (order_id),
  INDEX idx_email_type (email_type),
  INDEX idx_sent_at (sent_at),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================
-- PART 4: Verification Queries
-- =====================================================

-- Verify orders table was created
SELECT 
    'orders' as table_name,
    COUNT(*) as column_count
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'orders';

-- Verify order_items table was created
SELECT 
    'order_items' as table_name,
    COUNT(*) as column_count
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_items';

-- Verify order_emails table was created
SELECT 
    'order_emails' as table_name,
    COUNT(*) as column_count
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_emails';

-- Check payment_method ENUM values
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'orders' 
  AND COLUMN_NAME = 'payment_method';

-- Check email_type ENUM values
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_emails' 
  AND COLUMN_NAME = 'email_type';

-- =====================================================
-- PART 5: Show table structures
-- =====================================================

-- Show orders table structure
DESCRIBE orders;

-- Show order_items table structure
DESCRIBE order_items;

-- Show order_emails table structure
DESCRIBE order_emails;

-- =====================================================
-- Notes:
-- =====================================================
-- 1. All tables use InnoDB engine for foreign key support
-- 2. All tables use utf8mb4 charset for full Unicode support
-- 3. Foreign keys ensure data integrity:
--    - order_items are deleted when order is deleted (CASCADE)
--    - order_emails are deleted when order is deleted (CASCADE)
--    - user_id is set to NULL if user is deleted (SET NULL)
--    - product_id is set to NULL if product is deleted (SET NULL)
-- 4. Indexes are created for performance on frequently queried columns
-- 5. Timestamps are automatically managed (created_at, updated_at)
-- =====================================================

