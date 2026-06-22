-- Create contacts table (without UNIQUE constraint on email to allow multiple contacts with same email)
-- This allows users to submit multiple contact forms even if they use the same email address

CREATE TABLE IF NOT EXISTS contacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_contact_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Optional: Add comments to columns
ALTER TABLE contacts 
  MODIFY COLUMN id INT AUTO_INCREMENT PRIMARY KEY COMMENT 'Primary key',
  MODIFY COLUMN first_name VARCHAR(100) NOT NULL COMMENT 'Contact first name',
  MODIFY COLUMN last_name VARCHAR(100) NOT NULL COMMENT 'Contact last name',
  MODIFY COLUMN email VARCHAR(255) NOT NULL COMMENT 'Contact email address (can be duplicate)',
  MODIFY COLUMN phone VARCHAR(30) NULL COMMENT 'Contact phone number',
  MODIFY COLUMN notes TEXT NULL COMMENT 'Contact message/notes',
  MODIFY COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
  MODIFY COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record update timestamp';

