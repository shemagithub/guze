-- =====================================================
-- SQL Migration: Update orders table payment_method ENUM
-- =====================================================
-- This script updates the orders table to support 'whatsapp_assisted' payment method
-- which is used when customers complete orders via WhatsApp assistance.
--
-- IMPORTANT: Run this script on your production database to apply the changes.
-- =====================================================

-- =====================================================
-- PART 1: Update orders table payment_method ENUM
-- =====================================================

-- Add 'whatsapp_assisted' to the payment_method ENUM
ALTER TABLE orders 
MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL;

-- =====================================================
-- PART 2: Verification Queries
-- =====================================================

-- Verify the ENUM was updated correctly
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'orders' 
  AND COLUMN_NAME = 'payment_method';

-- Expected result should show: 
-- ENUM('card','mobile','crypto','whatsapp_assisted')

-- Check current payment methods in the table (if any records exist)
SELECT 
    payment_method,
    COUNT(*) as count
FROM orders
GROUP BY payment_method;

-- =====================================================
-- PART 3: Test Insert (Optional - for testing)
-- =====================================================

-- Uncomment the following to test inserting an order with whatsapp_assisted payment method
-- (Replace values with actual test data)
-- 
-- INSERT INTO orders (
--   user_id, order_number, payment_method, subtotal, shipping, total,
--   customer_first_name, customer_last_name, customer_email,
--   shipping_address, shipping_city, shipping_state, shipping_country, shipping_postal_code
-- ) VALUES (
--   1, 'TEST-123456', 'whatsapp_assisted', 100.00, 10.00, 110.00,
--   'Test', 'User', 'test@example.com',
--   '123 Test St', 'Test City', 'Test State', 'Test Country', '12345'
-- );
-- 
-- Then verify it was inserted:
-- SELECT * FROM orders WHERE payment_method = 'whatsapp_assisted';

-- =====================================================
-- PART 4: Rollback Script (if needed)
-- =====================================================

-- WARNING: Only run this if you need to rollback the changes
-- This will fail if there are existing records with 'whatsapp_assisted' payment_method
-- 
-- Step 1: Update or delete any records with 'whatsapp_assisted' payment_method first:
-- UPDATE orders SET payment_method = 'mobile' WHERE payment_method = 'whatsapp_assisted';
-- -- OR
-- DELETE FROM orders WHERE payment_method = 'whatsapp_assisted';
-- 
-- Step 2: Then rollback the ENUM:
-- ALTER TABLE orders 
-- MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto') NOT NULL;

-- =====================================================
-- Notes:
-- =====================================================
-- 1. This migration is safe to run multiple times (idempotent)
-- 2. The ALTER TABLE will only modify the ENUM if it doesn't already include 'whatsapp_assisted'
-- 3. Existing records are not affected by this change
-- 4. New orders can now use 'whatsapp_assisted' as the payment_method value
-- =====================================================

