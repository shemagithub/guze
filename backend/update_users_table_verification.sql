-- Add email verification fields to users table
-- Run this script to upgrade your existing users table

-- Add verification fields
ALTER TABLE users 
ADD COLUMN email_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN verification_code VARCHAR(6) NULL,
ADD COLUMN verification_code_expires_at TIMESTAMP NULL,
ADD COLUMN reset_password_token VARCHAR(255) NULL,
ADD COLUMN reset_password_expires_at TIMESTAMP NULL,
ADD COLUMN email_verified_at TIMESTAMP NULL;

-- Add indexes for better performance
CREATE INDEX idx_users_email_verified ON users(email_verified);
CREATE INDEX idx_users_verification_code ON users(verification_code);
CREATE INDEX idx_users_reset_password_token ON users(reset_password_token);

-- Update existing users to be verified (optional - remove if you want all users to verify)
-- UPDATE users SET email_verified = TRUE, email_verified_at = NOW() WHERE email_verified IS NULL;

-- Show the updated table structure
DESCRIBE users;
