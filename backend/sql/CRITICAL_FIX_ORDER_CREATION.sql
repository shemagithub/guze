-- =====================================================
-- CRITICAL FIX: Update orders table for order creation
-- =====================================================
-- This script fixes the 500 error when creating orders
-- Run this IMMEDIATELY to fix order creation issues
-- =====================================================

-- Step 1: Update payment_method ENUM to include 'whatsapp_assisted'
ALTER TABLE orders 
MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL;

-- Step 2: Verify the update
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'orders' 
  AND COLUMN_NAME = 'payment_method';

-- Expected result should show: 
-- ENUM('card','mobile','crypto','whatsapp_assisted')

-- =====================================================
-- If you get an error, the table might not exist or have a different structure
-- Check if orders table exists:
-- =====================================================
-- SHOW TABLES LIKE 'orders';
-- 
-- If table doesn't exist, run the full table creation script:
-- source backend/create_orders_table.sql;
-- =====================================================

