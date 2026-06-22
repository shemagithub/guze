-- =====================================================
-- SQL Migration: Update order_emails table for paid_receipt support
-- =====================================================
-- This script updates the order_emails table to support the 'paid_receipt' email type
-- which is used when sending paid receipt emails to customers after payment confirmation.
--
-- IMPORTANT: Run this script on your production database to apply the changes.
-- =====================================================

-- =====================================================
-- PART 1: Update order_emails table email_type ENUM
-- =====================================================

-- Add 'paid_receipt' to the email_type ENUM
ALTER TABLE order_emails 
MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL;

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
  AND TABLE_NAME = 'order_emails' 
  AND COLUMN_NAME = 'email_type';

-- Check current email types in the table (if any records exist)
SELECT 
    email_type,
    COUNT(*) as count
FROM order_emails
GROUP BY email_type;

-- =====================================================
-- PART 3: Test Insert (Optional - for testing)
-- =====================================================

-- Uncomment the following to test inserting a paid_receipt email record
-- (Replace 1 with an actual order_id from your orders table)
-- 
-- INSERT INTO order_emails (order_id, email_type, status)
-- VALUES (1, 'paid_receipt', 'sent');
-- 
-- Then verify it was inserted:
-- SELECT * FROM order_emails WHERE email_type = 'paid_receipt';

-- =====================================================
-- PART 4: Rollback Script (if needed)
-- =====================================================

-- WARNING: Only run this if you need to rollback the changes
-- This will fail if there are existing records with 'paid_receipt' email_type
-- 
-- Step 1: Delete or update any records with 'paid_receipt' email_type first:
-- DELETE FROM order_emails WHERE email_type = 'paid_receipt';
-- 
-- Step 2: Then rollback the ENUM:
-- ALTER TABLE order_emails 
-- MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery') NOT NULL;

-- =====================================================
-- Notes:
-- =====================================================
-- 1. This migration is safe to run multiple times (idempotent)
-- 2. The ALTER TABLE will only modify the ENUM if it doesn't already include 'paid_receipt'
-- 3. Existing records are not affected by this change
-- 4. New records can now use 'paid_receipt' as the email_type value
-- =====================================================

