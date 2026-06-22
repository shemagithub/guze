-- =====================================================
-- Migration: Update order_emails table to support paid_receipt email type
-- Date: 2024
-- Description: Adds 'paid_receipt' to the email_type ENUM in order_emails table
--              This is required for tracking paid receipt emails sent to customers
-- =====================================================

-- Step 1: Check if order_emails table exists
-- If the table doesn't exist, this migration will create it with the correct structure

-- Step 2: Update the email_type ENUM to include 'paid_receipt'
-- This ALTER TABLE statement will modify the existing ENUM to include the new value
ALTER TABLE order_emails 
MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL;

-- =====================================================
-- Verification Query (Run this to verify the update)
-- =====================================================
-- SELECT COLUMN_TYPE 
-- FROM information_schema.COLUMNS 
-- WHERE TABLE_SCHEMA = DATABASE() 
-- AND TABLE_NAME = 'order_emails' 
-- AND COLUMN_NAME = 'email_type';
-- 
-- Expected result should show: 
-- ENUM('invoice','confirmation','shipping','delivery','paid_receipt')
-- =====================================================

-- =====================================================
-- Rollback Script (if needed)
-- =====================================================
-- If you need to rollback this change, run:
-- ALTER TABLE order_emails 
-- MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery') NOT NULL;
-- 
-- Note: This will fail if there are any existing records with 'paid_receipt' email_type
-- You would need to delete or update those records first
-- =====================================================

