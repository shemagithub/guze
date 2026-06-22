-- Create custom_orders table
CREATE TABLE IF NOT EXISTS custom_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  names VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  idea TEXT NULL,
  status ENUM('pending', 'reviewing', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  -- Foreign key constraint (optional, allows NULL for guest orders)
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  
  -- Indexes
  INDEX idx_user_id (user_id),
  INDEX idx_email (email),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create custom_order_images table
CREATE TABLE IF NOT EXISTS custom_order_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  custom_order_id INT NOT NULL,
  image_filename VARCHAR(255) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Foreign key constraint
  FOREIGN KEY (custom_order_id) REFERENCES custom_orders(id) ON DELETE CASCADE,
  
  -- Indexes
  INDEX idx_custom_order_id (custom_order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

