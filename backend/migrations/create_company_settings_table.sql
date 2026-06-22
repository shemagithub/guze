-- Company Settings Table
CREATE TABLE IF NOT EXISTS company_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT,
  setting_type ENUM('text', 'number', 'boolean', 'json', 'url', 'email') DEFAULT 'text',
  category VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Company Contact Information Table
CREATE TABLE IF NOT EXISTS company_contact_info (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contact_type VARCHAR(50) NOT NULL,
  contact_value TEXT NOT NULL,
  display_name VARCHAR(100),
  is_primary BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Social Media Links Table
CREATE TABLE IF NOT EXISTS social_media_links (
  id INT AUTO_INCREMENT PRIMARY KEY,
  platform VARCHAR(50) NOT NULL,
  url TEXT NOT NULL,
  username VARCHAR(100),
  display_name VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Team Members Table
CREATE TABLE IF NOT EXISTS team_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  profile_image_url TEXT,
  bio TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Company Values Table
CREATE TABLE IF NOT EXISTS company_values (
  id INT AUTO_INCREMENT PRIMARY KEY,
  value_name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default company settings
INSERT INTO company_settings (setting_key, setting_value, setting_type, category) VALUES
('company_name', 'GUZE', 'text', 'basic_info'),
('founded_year', '2020', 'number', 'basic_info'),
('company_description', 'We specialize in bringing your unique style to life through custom fashion, bespoke shoe designs, and vibrant graphic art.', 'text', 'basic_info'),
('mission_statement', 'To empower individuals to express their unique style through innovative custom designs and exceptional craftsmanship.', 'text', 'basic_info'),
('vision_statement', 'To become the leading platform for custom design services, inspiring creativity and self-expression worldwide.', 'text', 'basic_info'),
('company_logo_url', '/src/assets/img/img-guze-menu-logo.png', 'url', 'branding'),
('company_size', '10-50', 'text', 'basic_info'),
('company_tagline', 'Express Your Unique Style', 'text', 'basic_info');

-- Insert default contact information
INSERT INTO company_contact_info (contact_type, contact_value, display_name, is_primary) VALUES
('email', 'support@guze.com', 'Main Email', TRUE),
('phone', '+1 (555) 123-4567', 'Main Phone', TRUE),
('website', 'https://guze.com', 'Company Website', TRUE),
('address', '123 Fashion Street, Design District, New York, NY 10001', 'Business Address', TRUE),
('business_hours', 'Mon-Fri: 9AM-6PM', 'Business Hours', FALSE),
('support_email', 'support@guze.com', 'Support Email', FALSE),
('sales_email', 'sales@guze.com', 'Sales Email', FALSE),
('press_email', 'press@guze.com', 'Press Email', FALSE),
('emergency_contact', '+1 (555) 911-0000', 'Emergency Contact', FALSE);

-- Insert default social media links
INSERT INTO social_media_links (platform, url, username, display_name, is_active, sort_order) VALUES
('whatsapp', 'https://wa.me/1234567890', '@guze_official', 'GUZE Official', TRUE, 1),
('instagram', 'https://instagram.com/guze_official', '@guze_official', 'GUZE Official', TRUE, 2),
('facebook', 'https://facebook.com/guze.official', 'guze.official', 'GUZE Official', TRUE, 3),
('twitter', 'https://twitter.com/guze_official', '@guze_official', 'GUZE Official', TRUE, 4),
('linkedin', 'https://linkedin.com/company/guze', 'guze', 'GUZE Company', TRUE, 5);

-- Insert default team members
INSERT INTO team_members (name, role, email, phone, is_active, sort_order) VALUES
('Alex Johnson', 'Founder & Creative Director', 'alex@guze.com', '+1 (555) 123-4567', TRUE, 1),
('Sarah Chen', 'Lead Designer', 'sarah@guze.com', '+1 (555) 123-4568', TRUE, 2),
('Marcus Rodriguez', 'Production Manager', 'marcus@guze.com', '+1 (555) 123-4569', TRUE, 3),
('Emma Thompson', 'Customer Experience Lead', 'emma@guze.com', '+1 (555) 123-4570', TRUE, 4);

-- Insert default company values
INSERT INTO company_values (value_name, description, is_active, sort_order) VALUES
('Creativity', 'We believe in pushing boundaries and exploring new possibilities in design.', TRUE, 1),
('Quality', 'We are committed to delivering exceptional craftsmanship in every product.', TRUE, 2),
('Innovation', 'We continuously seek new ways to enhance our services and products.', TRUE, 3),
('Customer Focus', 'Our customers are at the heart of everything we do.', TRUE, 4),
('Sustainability', 'We are committed to environmentally responsible practices.', FALSE, 5);
