-- Migration: Add currency conversion fields to orders and order_items tables
-- This migration adds support for storing converted prices alongside original RWF prices

-- Add currency conversion fields to orders table
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS converted_currency VARCHAR(3) DEFAULT NULL COMMENT 'Currency used for conversion (e.g., USD, EUR)',
ADD COLUMN IF NOT EXISTS converted_subtotal DECIMAL(10, 2) DEFAULT NULL COMMENT 'Subtotal in converted currency',
ADD COLUMN IF NOT EXISTS converted_shipping DECIMAL(10, 2) DEFAULT NULL COMMENT 'Shipping in converted currency',
ADD COLUMN IF NOT EXISTS converted_discount DECIMAL(10, 2) DEFAULT NULL COMMENT 'Discount in converted currency',
ADD COLUMN IF NOT EXISTS converted_total DECIMAL(10, 2) DEFAULT NULL COMMENT 'Total in converted currency';

-- Add currency conversion fields to order_items table
ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS converted_currency VARCHAR(3) DEFAULT NULL COMMENT 'Currency used for conversion',
ADD COLUMN IF NOT EXISTS converted_unit_price DECIMAL(10, 2) DEFAULT NULL COMMENT 'Unit price in converted currency',
ADD COLUMN IF NOT EXISTS converted_total_price DECIMAL(10, 2) DEFAULT NULL COMMENT 'Total price in converted currency';

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_orders_converted_currency ON orders(converted_currency);
CREATE INDEX IF NOT EXISTS idx_order_items_converted_currency ON order_items(converted_currency);

-- Update currency column to allow longer currency codes if needed (keeping RWF as default)
-- Note: This is already VARCHAR(3) which is sufficient for standard currency codes

