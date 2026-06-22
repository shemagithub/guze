-- Quick Update: Add 'paid_receipt' to order_emails.email_type ENUM
-- Run this script to update your database

ALTER TABLE order_emails 
MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL;

