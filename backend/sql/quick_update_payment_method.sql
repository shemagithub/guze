-- Quick Update: Add 'whatsapp_assisted' to orders.payment_method ENUM
-- Run this script to update your database immediately

ALTER TABLE orders 
MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL;

