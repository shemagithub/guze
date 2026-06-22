-- Create help_center table for FAQ management
CREATE TABLE IF NOT EXISTS help_center (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  section_type ENUM('introduction', 'faq') NOT NULL DEFAULT 'faq',
  title VARCHAR(255) NOT NULL,
  content TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_help_center_type (section_type),
  KEY idx_help_center_active (is_active),
  KEY idx_help_center_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default FAQ items
INSERT INTO help_center (section_type, title, content, sort_order, is_active) VALUES
('introduction', 'Welcome to Help Center', 'Welcome to GUZE Help Center! We''re here to assist you with any questions about our custom design services, orders, or general inquiries.', 0, TRUE),
('faq', 'How do I create an account?', '', 1, TRUE),
('faq', 'How do I reset my password?', '', 2, TRUE),
('faq', 'How do I track my order?', '', 3, TRUE),
('faq', 'Can I cancel my order?', '', 4, TRUE),
('faq', 'What are your shipping options?', '', 5, TRUE),
('faq', 'Do you ship internationally?', '', 6, TRUE),
('faq', 'What is your return policy?', '', 7, TRUE),
('faq', 'How do I return an item?', '', 8, TRUE);
