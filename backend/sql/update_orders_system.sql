-- =====================================================
-- SQL Migration: Update Orders System Tables
-- =====================================================
-- This script updates all order-related tables to support the latest features:
-- 1. Adds 'paid_receipt' email type to order_emails table
-- 2. Ensures all order-related tables are up to date
--
-- IMPORTANT: 
-- - Backup your database before running this script
-- - Run this script on your production database to apply the changes
-- - Test in a development environment first
-- =====================================================

-- =====================================================
-- PART 1: Update orders table payment_method ENUM
-- =====================================================

-- Add 'whatsapp_assisted' to the payment_method ENUM in orders table
-- This allows orders to be created with WhatsApp-assisted payment method
ALTER TABLE orders 
MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL;

-- =====================================================
-- PART 2: Update order_emails table
-- =====================================================

-- Add 'paid_receipt' to the email_type ENUM in order_emails table
-- This allows tracking of paid receipt emails sent to customers
ALTER TABLE order_emails 
MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL;

-- =====================================================
-- PART 3: Verify orders table structure
-- =====================================================

-- Check if orders table has all required columns
-- If any columns are missing, you may need to add them
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'orders'
ORDER BY ORDINAL_POSITION;

-- =====================================================
-- PART 4: Verify order_items table structure
-- =====================================================

-- Check if order_items table has all required columns
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_items'
ORDER BY ORDINAL_POSITION;

-- =====================================================
-- PART 5: Verify order_emails table structure
-- =====================================================

-- Verify the email_type ENUM was updated correctly
SELECT 
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_DEFAULT
FROM information_schema.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'order_emails' 
  AND COLUMN_NAME = 'email_type';

-- Expected result should show: 
-- ENUM('invoice','confirmation','shipping','delivery','paid_receipt')

-- =====================================================
-- PART 6: Check for existing data
-- =====================================================

-- Count orders by status
SELECT 
    status,
    COUNT(*) as count
FROM orders
GROUP BY status;

-- Count orders by payment_status
SELECT 
    payment_status,
    COUNT(*) as count
FROM orders
GROUP BY payment_status;

-- Count order_emails by email_type
SELECT 
    email_type,
    status,
    COUNT(*) as count
FROM order_emails
GROUP BY email_type, status;

-- =====================================================
-- PART 7: Optional - Add indexes if they don't exist
-- =====================================================

-- These indexes should already exist, but adding them won't hurt if they're missing
-- MySQL will ignore the CREATE INDEX if the index already exists

-- Index on orders.status (if not exists)
CREATE INDEX IF NOT EXISTS idx_status ON orders(status);

-- Index on orders.payment_status (if not exists)
CREATE INDEX IF NOT EXISTS idx_payment_status ON orders(payment_status);

-- Index on orders.created_at (if not exists)
CREATE INDEX IF NOT EXISTS idx_created_at ON orders(created_at);

-- Index on order_items.order_id (if not exists)
CREATE INDEX IF NOT EXISTS idx_order_id ON order_items(order_id);

-- Index on order_emails.order_id (if not exists)
CREATE INDEX IF NOT EXISTS idx_order_emails_order_id ON order_emails(order_id);

-- Index on order_emails.email_type (if not exists)
CREATE INDEX IF NOT EXISTS idx_order_emails_email_type ON order_emails(email_type);

-- =====================================================
-- PART 8: Test Queries (Optional)
-- =====================================================

-- Test: Verify you can insert a paid_receipt email record
-- (Uncomment and replace 1 with an actual order_id)
-- 
-- INSERT INTO order_emails (order_id, email_type, status)
-- VALUES (1, 'paid_receipt', 'sent');
-- 
-- SELECT * FROM order_emails WHERE email_type = 'paid_receipt';
-- 
-- DELETE FROM order_emails WHERE email_type = 'paid_receipt' AND order_id = 1;

-- =====================================================
-- PART 9: Rollback Script (if needed)
-- =====================================================

-- WARNING: Only run rollback if you need to revert the changes
-- 
-- Step 1: Update any records with 'whatsapp_assisted' payment_method first:
-- UPDATE orders SET payment_method = 'mobile' WHERE payment_method = 'whatsapp_assisted';
-- 
-- Step 2: Rollback payment_method ENUM:
-- ALTER TABLE orders 
-- MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto') NOT NULL;
-- 
-- Step 3: Delete any records with 'paid_receipt' email_type first:
-- DELETE FROM order_emails WHERE email_type = 'paid_receipt';
-- 
-- Step 4: Rollback email_type ENUM:
-- ALTER TABLE order_emails 
-- MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery') NOT NULL;


-- =====================================================
-- Summary of Changes
-- =====================================================
-- ✅ Updated orders.payment_method ENUM to include 'whatsapp_assisted'
-- ✅ Updated order_emails.email_type ENUM to include 'paid_receipt'
-- ✅ Verified table structures
-- ✅ Added indexes (if missing)
-- ✅ Provided verification queries
-- ✅ Included rollback script
-- =====================================================

-- =====================================================
-- Next Steps After Running This Script
-- =====================================================
-- 1. Verify the changes using the verification queries above
-- 2. Test creating an order and check if paid_receipt emails are logged
-- 3. Monitor the application logs for any errors
-- 4. Check that existing functionality still works
-- =====================================================

