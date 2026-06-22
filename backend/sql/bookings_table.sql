-- ============================================
-- BOOKINGS TABLE - SQL COMMANDS
-- ============================================

-- 1. CREATE TABLE STATEMENT (Current Structure)
-- ============================================
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service VARCHAR(255) NOT NULL,
  number_of_people INT NOT NULL DEFAULT 1,
  booking_date DATE NOT NULL,
  booking_time TIME NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NULL,
  email VARCHAR(255) NOT NULL,
  session VARCHAR(100) NULL,
  status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_booking_date (booking_date),
  INDEX idx_booking_time (booking_time),
  INDEX idx_email (email),
  INDEX idx_status (status),
  INDEX idx_service (service),
  INDEX idx_booking_datetime (booking_date, booking_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- 2. ALTER TABLE STATEMENTS (Modify Structure)
-- ============================================

-- Add a new column (if needed)
-- ALTER TABLE bookings ADD COLUMN new_column_name VARCHAR(100) NULL AFTER existing_column;

-- Modify an existing column
-- ALTER TABLE bookings MODIFY COLUMN phone VARCHAR(50) NULL;

-- Add index to existing column
-- ALTER TABLE bookings ADD INDEX idx_phone (phone);

-- Drop a column (use with caution!)
-- ALTER TABLE bookings DROP COLUMN column_name;

-- Change column name
-- ALTER TABLE bookings CHANGE COLUMN old_name new_name VARCHAR(100);

-- Add foreign key constraint (if user_id exists)
-- ALTER TABLE bookings ADD COLUMN user_id INT NULL;
-- ALTER TABLE bookings ADD INDEX idx_user_id (user_id);
-- ALTER TABLE bookings ADD CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================
-- 3. UPDATE STATEMENTS (Modify Data)
-- ============================================

-- Update a single booking by ID
-- UPDATE bookings 
-- SET status = 'confirmed', 
--     notes = 'Booking confirmed by admin'
-- WHERE id = 1;

-- Update booking status by ID
-- UPDATE bookings 
-- SET status = 'confirmed'
-- WHERE id = 1;

-- Update multiple bookings
-- UPDATE bookings 
-- SET status = 'cancelled'
-- WHERE booking_date < CURDATE() 
--   AND status = 'pending';

-- Update booking with new service
-- UPDATE bookings 
-- SET service = 'PaintGuze - Group session'
-- WHERE id = 1;

-- Update customer information
-- UPDATE bookings 
-- SET first_name = 'John', 
--     last_name = 'Doe', 
--     email = 'john.doe@example.com',
--     phone = '+1234567890'
-- WHERE id = 1;

-- Update booking date and time
-- UPDATE bookings 
-- SET booking_date = '2024-12-25',
--     booking_time = '14:00:00'
-- WHERE id = 1;

-- Add notes to existing booking
-- UPDATE bookings 
-- SET notes = CONCAT(COALESCE(notes, ''), ' - Additional note: Customer requested changes')
-- WHERE id = 1;

-- Reset status of old completed bookings
-- UPDATE bookings 
-- SET status = 'completed'
-- WHERE booking_date < CURDATE() 
--   AND status IN ('pending', 'confirmed');

-- ============================================
-- 4. COMMON MAINTENANCE QUERIES
-- ============================================

-- View all bookings
-- SELECT * FROM bookings ORDER BY created_at DESC;

-- View bookings by status
-- SELECT * FROM bookings WHERE status = 'pending' ORDER BY booking_date ASC;

-- View upcoming bookings
-- SELECT * FROM bookings 
-- WHERE booking_date >= CURDATE() 
--   AND status IN ('pending', 'confirmed')
-- ORDER BY booking_date ASC, booking_time ASC;

-- Count bookings by status
-- SELECT status, COUNT(*) as count 
-- FROM bookings 
-- GROUP BY status;

-- Find bookings for a specific date
-- SELECT * FROM bookings 
-- WHERE booking_date = '2024-12-25'
-- ORDER BY booking_time ASC;

-- Find bookings by customer email
-- SELECT * FROM bookings 
-- WHERE email = 'customer@example.com'
-- ORDER BY booking_date DESC;

-- Update all old pending bookings to cancelled
-- UPDATE bookings 
-- SET status = 'cancelled',
--     notes = CONCAT(COALESCE(notes, ''), ' - Auto-cancelled: Booking date passed')
-- WHERE booking_date < CURDATE() 
--   AND status = 'pending';

-- Delete old cancelled bookings (older than 1 year)
-- DELETE FROM bookings 
-- WHERE status = 'cancelled' 
--   AND created_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);

-- ============================================
-- 5. BACKUP AND RESTORE
-- ============================================

-- Backup bookings table structure and data
-- mysqldump -u root -p guze bookings > bookings_backup.sql

-- Restore bookings table from backup
-- mysql -u root -p guze < bookings_backup.sql

-- ============================================
-- 6. USEFUL SELECT QUERIES WITH UPDATES
-- ============================================

-- Find and update duplicate bookings (same date, time, email)
-- UPDATE bookings b1
-- INNER JOIN (
--   SELECT booking_date, booking_time, email, MIN(id) as min_id
--   FROM bookings
--   GROUP BY booking_date, booking_time, email
--   HAVING COUNT(*) > 1
-- ) b2 ON b1.booking_date = b2.booking_date 
--     AND b1.booking_time = b2.booking_time 
--     AND b1.email = b2.email 
--     AND b1.id > b2.min_id
-- SET b1.status = 'cancelled',
--     b1.notes = CONCAT(COALESCE(b1.notes, ''), ' - Duplicate booking, cancelled');

-- ============================================
-- END OF SQL COMMANDS
-- ============================================

