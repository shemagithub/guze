-- Contact Information Table
CREATE TABLE IF NOT EXISTS contactinfo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contact_type VARCHAR(50) NOT NULL,
  contact_value TEXT NOT NULL,
  display_name VARCHAR(100),
  is_primary BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_contact_type (contact_type)
);

-- Insert default contact information
INSERT INTO contactinfo (contact_type, contact_value, display_name, is_primary, sort_order) VALUES
('email', 'support@guze.com', 'Main Email', TRUE, 1),
('phone', '+1 (555) 123-4567', 'Main Phone', TRUE, 2),
('website', 'https://guze.com', 'Company Website', TRUE, 3),
('address', '123 Fashion Street, Design District, New York, NY 10001', 'Business Address', TRUE, 4),
('business_hours', 'Mon-Fri: 9AM-6PM', 'Business Hours', FALSE, 5),
('support_email', 'support@guze.com', 'Support Email', FALSE, 6),
('sales_email', 'sales@guze.com', 'Sales Email', FALSE, 7),
('press_email', 'press@guze.com', 'Press Email', FALSE, 8),
('emergency_contact', '+1 (555) 911-0000', 'Emergency Contact', FALSE, 9),
('company_username', '@guze_official', 'Company Username', FALSE, 10),
('display_name', 'GUZE Official', 'Display Name', FALSE, 11);
