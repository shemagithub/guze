-- Migration: Remove unique constraint on contacts.email
-- This allows multiple contact entries with the same email address
-- Run this SQL directly in your MySQL database if the constraint still exists

-- Drop the unique constraint if it exists
ALTER TABLE contacts DROP INDEX uniq_contact_email;

-- Verify the constraint was removed
SHOW INDEX FROM contacts WHERE Key_name = 'uniq_contact_email';

