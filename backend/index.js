import './loadEnv.js';
import express from 'express';
import { pool, testDatabaseConnection } from './db.js';
import usersRouter from './routes/users.js';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import multer from 'multer';

import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import addressesRouter from './routes/addresses.js';
import wishlistRouter from './routes/wishlist.js';
import cartRouter from './routes/cart.js';
import galleryRouter from './routes/gallery.js';
import contactRouter from './routes/contact.js';
import bookingRouter from './routes/booking.js';
import servicesRouter from './routes/services.js';
import ordersRouter from './routes/orders.js';
import loginHistoryRouter from './routes/loginHistory.js';
import companySettingsRouter from './routes/companySettings.js';
import searchRouter from './routes/search.js';
import transactionsRouter from './routes/transactions.js';
import heroRouter from './routes/hero.js';
import returnsRouter from './routes/returns.js';
import helpCenterRouter from './routes/helpCenter.js';
import contactinfoRouter from './routes/contactinfo.js';
import subscriptionsRouter from './routes/subscriptions.js';
import couponsRouter from './routes/coupons.js';
import customOrdersRouter from './routes/customOrders.js';
import paymentsRouter from './routes/payments.js';
import deliveryFeesRouter from './routes/deliveryFees.js';
import pricingRegionsRouter from './routes/pricingRegions.js';
import mailboxRouter from './routes/mailbox.js';
import notificationsRouter from './routes/notifications.js';
import reviewRequestsRouter from './routes/reviewRequests.js';
import { xentriPayCallback } from './controllers/xentriPay.js';
import bookingReminderService from './services/bookingReminderService.js';
import { ensureDeliveryFeesTable } from './services/deliveryFeeService.js';
import { ensurePricingRegionsTable } from './services/pricingRegionService.js';
import { ensureGalleryPrintColumns } from './services/galleryPrintService.js';
import { ensureCartTable } from './services/cartService.js';
import { ensureNotificationTables } from './services/notificationService.js';
import { envStatus } from './loadEnv.js';

const app = express();
const port = Number(process.env.PORT) || 5000;
const host = process.env.HOST || '0.0.0.0';

app.set('trust proxy', 1);






// Ensure productImage folder exists
const productImageDir = path.join(process.cwd(), 'productImage');
if (!fs.existsSync(productImageDir)) {
  try {
    fs.mkdirSync(productImageDir);
    console.log('Created productImage directory');
  } catch (err) {
    console.error('Error creating productImage directory:', err);
  }
}

// Ensure galleryImage folder exists
const galleryImageDir = path.join(process.cwd(), 'galleryImage');
if (!fs.existsSync(galleryImageDir)) {
  try {
    fs.mkdirSync(galleryImageDir);
    console.log('Created galleryImage directory');
  } catch (err) {
    console.error('Error creating galleryImage directory:', err);
  }
}

// Ensure profileImage folder exists
const profileImageDir = path.join(process.cwd(), 'profileImage');
if (!fs.existsSync(profileImageDir)) {
  try {
    fs.mkdirSync(profileImageDir);
    console.log('Created profileImage directory');
  } catch (err) {
    console.error('Error creating profileImage directory:', err);
  }
}

// Ensure logoImage folder exists
const logoImageDir = path.join(process.cwd(), 'logoImage');
if (!fs.existsSync(logoImageDir)) {
  try {
    fs.mkdirSync(logoImageDir);
    console.log('Created logoImage directory');
  } catch (err) {
    console.error('Error creating logoImage directory:', err);
  }
}

// Ensure memberImage folder exists
const memberImageDir = path.join(process.cwd(), 'memberImage');
// Ensure heroImage folder exists
const heroImageDir = path.join(process.cwd(), 'heroImage');
if (!fs.existsSync(heroImageDir)) {
  try {
    fs.mkdirSync(heroImageDir);
    console.log('Created heroImage directory');
  } catch (err) {
    console.error('Error creating heroImage directory:', err);
  }
}

// Ensure customOrderImage folder exists
const customOrderImageDir = path.join(process.cwd(), 'customOrderImage');
if (!fs.existsSync(customOrderImageDir)) {
  try {
    fs.mkdirSync(customOrderImageDir);
    console.log('Created customOrderImage directory');
  } catch (err) {
    console.error('Error creating customOrderImage directory:', err);
  }
}

// Ensure reviewImage folder exists
const reviewImageDir = path.join(process.cwd(), 'reviewImage');
if (!fs.existsSync(reviewImageDir)) {
  try {
    fs.mkdirSync(reviewImageDir);
    console.log('Created reviewImage directory');
  } catch (err) {
    console.error('Error creating reviewImage directory:', err);
  }
}
if (!fs.existsSync(memberImageDir)) {
  try {
    fs.mkdirSync(memberImageDir);
    console.log('Created memberImage directory');
  } catch (err) {
    console.error('Error creating memberImage directory:', err);
  }
}

// Test connection on startup (non-fatal — server still listens for cPanel/Passenger)
testDatabaseConnection();

// Ensure required tables exist (idempotent) with better error handling
async function ensureAddressesTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS addresses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(30) NOT NULL,
        street_address VARCHAR(255) NOT NULL,
        street_address2 VARCHAR(255) NULL,
        country VARCHAR(100) NOT NULL,
        province VARCHAR(100) NOT NULL,
        zip_code VARCHAR(30) NOT NULL,
        city VARCHAR(100) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_email (email),
        INDEX idx_city (city),
        CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured addresses table exists');
  } catch (err) {
    console.error('❌ Failed to ensure addresses table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

// Run table ensures with delay to allow connection to establish
setTimeout(() => {
  ensureAddressesTable();
}, 1000);
async function ensureContactsTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    // Drop unique constraint if it exists (to allow multiple contacts with same email)
    // Check if table exists first
    try {
      const [tables] = await pool.query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'contacts'
      `);
      
      if (tables.length > 0) {
        // Table exists, try to drop the constraint
        try {
          await pool.query('ALTER TABLE contacts DROP INDEX uniq_contact_email');
          console.log('✅ Removed unique constraint on email');
        } catch (dropErr) {
          // Ignore error if constraint doesn't exist
          const errMsg = dropErr.message || '';
          const errCode = dropErr.code || '';
          if (errCode === 'ER_CANT_DROP_FIELD_OR_KEY' || 
              errMsg.includes("doesn't exist") || 
              errMsg.includes("Unknown key") ||
              errMsg.includes("check that column/key exists")) {
            console.log('ℹ️ Unique constraint does not exist (this is fine)');
          } else {
            console.log('ℹ️ Could not drop unique constraint:', dropErr.message);
          }
        }
      }
    } catch (checkErr) {
      // If we can't check, that's okay - table might not exist yet
      console.log('ℹ️ Could not check for contacts table (may not exist yet)');
    }
    
    const createSql = `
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
    `;
    await pool.query(createSql);
    console.log('✅ Ensured contacts table exists');
  } catch (err) {
    console.error('❌ Failed to ensure contacts table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureContactsTable();
}, 1500);

async function ensureContactInfoTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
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
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    
    // Insert default contact information if table is empty
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM contactinfo');
    if (rows[0].count === 0) {
      const insertSql = `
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
      `;
      await pool.query(insertSql);
    }
    
    console.log('✅ Ensured contactinfo table exists');
  } catch (err) {
    console.error('❌ Failed to ensure contactinfo table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

async function ensureSubscriptionsTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS subscriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        status ENUM('active', 'unsubscribed', 'pending') DEFAULT 'active',
        subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        unsubscribed_at TIMESTAMP NULL,
        ip_address VARCHAR(45),
        user_agent TEXT,
        source VARCHAR(100) DEFAULT 'website',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        INDEX idx_email (email),
        INDEX idx_status (status),
        INDEX idx_subscribed_at (subscribed_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    
    console.log('✅ Ensured subscriptions table exists');
  } catch (err) {
    console.error('❌ Failed to ensure subscriptions table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

async function ensureCouponsTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS coupons (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        type ENUM('percentage', 'fixed') NOT NULL DEFAULT 'percentage',
        value DECIMAL(10,2) NOT NULL,
        min_amount DECIMAL(10,2) DEFAULT 0,
        max_discount DECIMAL(10,2) DEFAULT NULL,
        usage_limit INT DEFAULT NULL,
        used_count INT DEFAULT 0,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        INDEX idx_code (code),
        INDEX idx_active (is_active),
        INDEX idx_dates (start_date, end_date),
        INDEX idx_type (type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    
    console.log('✅ Ensured coupons table exists');
  } catch (err) {
    console.error('❌ Failed to ensure coupons table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

async function ensureDeliveryFeesTableSafe() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    await ensureDeliveryFeesTable();
    console.log('✅ Ensured delivery_fees table exists');
  } catch (err) {
    console.error('❌ Failed to ensure delivery_fees table:', err.message);
  }
}

async function ensurePricingRegionsTableSafe() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    await ensurePricingRegionsTable();
    console.log('✅ Ensured pricing_regions table exists');
  } catch (err) {
    console.error('❌ Failed to ensure pricing_regions table:', err.message);
  }
}

async function ensureGalleryPrintColumnsSafe() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    await ensureGalleryPrintColumns();
    console.log('✅ Ensured gallery print columns exist');
  } catch (err) {
    console.error('❌ Failed to ensure gallery print columns:', err.message);
  }
}

setTimeout(() => {
  ensureContactInfoTable();
  ensureSubscriptionsTable();
  ensureCouponsTable();
  ensureDeliveryFeesTableSafe();
  ensurePricingRegionsTableSafe();
  ensureGalleryPrintColumnsSafe();
}, 2000);
async function ensureWishlistTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS wishlist (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_user_product (user_id, product_id),
        INDEX idx_user_id (user_id),
        INDEX idx_product_id (product_id),
        CONSTRAINT fk_wishlist_user FOREIGN KEY (user_id) REFERENCES users(id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_wishlist_product FOREIGN KEY (product_id) REFERENCES products(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured wishlist table exists');
  } catch (err) {
    console.error('❌ Failed to ensure wishlist table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureWishlistTable();
}, 2000);

async function ensureCartTableSafe() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    await ensureCartTable();
    console.log('✅ Ensured cart_items table exists');
  } catch (err) {
    console.error('❌ Failed to ensure cart_items table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureCartTableSafe();
}, 2500);

setTimeout(() => {
  ensureNotificationTables()
    .then(() => console.log('✅ Ensured notifications tables exist'))
    .catch((err) => console.error('❌ Failed to ensure notifications tables:', err.message));
}, 2800);

async function ensureBookingsTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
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
    `;
    await pool.query(createSql);
    console.log('✅ Ensured bookings table exists');
  } catch (err) {
    console.error('❌ Failed to ensure bookings table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureBookingsTable();
}, 3000);

async function ensureBookingRemindersTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS booking_reminders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        reminder_type ENUM('immediate', 'advance') NOT NULL,
        reminder_date DATE NOT NULL,
        sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_booking_reminder (booking_id, reminder_type, reminder_date),
        INDEX idx_booking_id (booking_id),
        INDEX idx_reminder_date (reminder_date),
        INDEX idx_sent_at (sent_at),
        CONSTRAINT fk_booking_reminders_booking FOREIGN KEY (booking_id) REFERENCES bookings(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured booking_reminders table exists');
  } catch (err) {
    console.error('❌ Failed to ensure booking_reminders table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureBookingRemindersTable();
}, 3500);

async function ensureServicesTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS services (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        price VARCHAR(100) NOT NULL,
        duration VARCHAR(100) NOT NULL,
        category VARCHAR(100) NOT NULL,
        icon VARCHAR(10) DEFAULT '🔧',
        rating DECIMAL(2,1) DEFAULT 4.5,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_is_active (is_active),
        INDEX idx_rating (rating),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured services table exists');
    
    // Insert default services if table is empty
    const [existingServices] = await pool.query('SELECT COUNT(*) as count FROM services');
    if (existingServices[0].count === 0) {
      const defaultServices = [
        {
          name: 'Web Development',
          description: 'Custom website development with modern technologies',
          price: '$2,500 - $15,000',
          duration: '2-8 weeks',
          category: 'Development',
          icon: '💻',
          rating: 4.8
        },
        {
          name: 'Mobile App Development',
          description: 'iOS and Android app development services',
          price: '$5,000 - $25,000',
          duration: '4-12 weeks',
          category: 'Development',
          icon: '📱',
          rating: 4.9
        },
        {
          name: 'UI/UX Design',
          description: 'User interface and experience design',
          price: '$1,500 - $8,000',
          duration: '1-4 weeks',
          category: 'Design',
          icon: '🎨',
          rating: 4.7
        },
        {
          name: 'Digital Marketing',
          description: 'SEO, PPC, and social media marketing',
          price: '$500 - $3,000/month',
          duration: 'Ongoing',
          category: 'Marketing',
          icon: '📈',
          rating: 4.6
        },
        {
          name: 'Cloud Solutions',
          description: 'AWS, Azure, and Google Cloud services',
          price: '$1,000 - $10,000',
          duration: '1-6 weeks',
          category: 'Infrastructure',
          icon: '☁️',
          rating: 4.8
        },
        {
          name: 'Consulting',
          description: 'Technology consulting and strategy',
          price: '$150 - $300/hour',
          duration: 'Flexible',
          category: 'Consulting',
          icon: '💡',
          rating: 4.9
        }
      ];
      
      for (const service of defaultServices) {
        await pool.query(
          'INSERT INTO services (name, description, price, duration, category, icon, rating) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [service.name, service.description, service.price, service.duration, service.category, service.icon, service.rating]
        );
      }
      console.log('✅ Inserted default services');
    }
  } catch (err) {
    console.error('❌ Failed to ensure services table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureServicesTable();
}, 4000);

async function ensureOrdersTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        order_number VARCHAR(50) UNIQUE NOT NULL,
        status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
        payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL,
        payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
        subtotal DECIMAL(10, 2) NOT NULL,
        shipping DECIMAL(10, 2) DEFAULT 0.00,
        total DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(3) DEFAULT 'RWF',
        
        -- Customer Information
        customer_first_name VARCHAR(100) NOT NULL,
        customer_last_name VARCHAR(100) NOT NULL,
        customer_email VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(20),
        
        -- Shipping Address
        shipping_address TEXT NOT NULL,
        shipping_city VARCHAR(100) NOT NULL,
        shipping_state VARCHAR(100) NOT NULL,
        shipping_country VARCHAR(100) NOT NULL,
        shipping_postal_code VARCHAR(20) NOT NULL,
        
        -- Billing Address (if different)
        billing_address TEXT,
        billing_city VARCHAR(100),
        billing_state VARCHAR(100),
        billing_country VARCHAR(100),
        billing_postal_code VARCHAR(20),
        
        -- Timestamps
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        -- Foreign key constraint
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        
        -- Indexes
        INDEX idx_user_id (user_id),
        INDEX idx_order_number (order_number),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured orders table exists');
    
    // Update existing table to add 'whatsapp_assisted' to payment_method ENUM if table already exists
    try {
      // Check if table exists
      const [tableExists] = await pool.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE() 
        AND table_name = 'orders'
      `);
      
      if (tableExists[0].count > 0) {
        // Check current ENUM values
        const [enumInfo] = await pool.query(`
          SELECT COLUMN_TYPE 
          FROM information_schema.COLUMNS 
          WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'orders' 
          AND COLUMN_NAME = 'payment_method'
        `);
        
        if (enumInfo.length > 0 && !enumInfo[0].COLUMN_TYPE.includes('whatsapp_assisted')) {
          await pool.query(`
            ALTER TABLE orders 
            MODIFY COLUMN payment_method ENUM('card', 'mobile', 'crypto', 'whatsapp_assisted') NOT NULL
          `);
          console.log('✅ Updated orders.payment_method ENUM to include whatsapp_assisted');
        }
      }
    } catch (alterError) {
      // Ignore error if it's not critical
      console.log('Note: Could not update orders payment_method ENUM:', alterError.message);
    }
  } catch (err) {
    console.error('❌ Failed to ensure orders table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

async function ensureOrderItemsTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT,
        product_name VARCHAR(255) NOT NULL,
        product_description TEXT,
        product_image VARCHAR(500),
        quantity INT NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        total_price DECIMAL(10, 2) NOT NULL,
        
        -- Product details
        material VARCHAR(100),
        size VARCHAR(50),
        washable BOOLEAN DEFAULT TRUE,
        
        -- Timestamps
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        
        -- Foreign key constraint
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        
        -- Indexes
        INDEX idx_order_id (order_id),
        INDEX idx_product_id (product_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured order_items table exists');
  } catch (err) {
    console.error('❌ Failed to ensure order_items table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

async function ensureOrderEmailsTable() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
      CREATE TABLE IF NOT EXISTS order_emails (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status ENUM('sent', 'failed') DEFAULT 'sent',
        error_message TEXT,
        
        -- Foreign key constraint
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        
        -- Indexes
        INDEX idx_order_id (order_id),
        INDEX idx_email_type (email_type),
        INDEX idx_sent_at (sent_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;
    
    await pool.query(createSql);
    
    // Update existing table to add 'paid_receipt' to ENUM if table already exists
    try {
      // Check if table exists and has the column
      const [tableExists] = await pool.query(`
        SELECT COUNT(*) as count 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE() 
        AND table_name = 'order_emails'
      `);
      
      if (tableExists[0].count > 0) {
        // Check current ENUM values
        const [enumInfo] = await pool.query(`
          SELECT COLUMN_TYPE 
          FROM information_schema.COLUMNS 
          WHERE TABLE_SCHEMA = DATABASE() 
          AND TABLE_NAME = 'order_emails' 
          AND COLUMN_NAME = 'email_type'
        `);
        
        if (enumInfo.length > 0 && !enumInfo[0].COLUMN_TYPE.includes('paid_receipt')) {
          await pool.query(`
            ALTER TABLE order_emails 
            MODIFY COLUMN email_type ENUM('invoice', 'confirmation', 'shipping', 'delivery', 'paid_receipt') NOT NULL
          `);
          console.log('✅ Updated order_emails.email_type ENUM to include paid_receipt');
        }
      }
    } catch (alterError) {
      // Ignore error if it's not critical
      console.log('Note: Could not update order_emails email_type ENUM:', alterError.message);
    }
    await pool.query(createSql);
    console.log('✅ Ensured order_emails table exists');
  } catch (err) {
    console.error('❌ Failed to ensure order_emails table:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureOrdersTable();
}, 4500);

setTimeout(() => {
  ensureOrderItemsTable();
}, 5000);

setTimeout(() => {
  ensureOrderEmailsTable();
}, 5500);

async function ensureHeroSectionsTable() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    const createSql = `
      CREATE TABLE IF NOT EXISTS hero_sections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        image_title VARCHAR(255) NULL,
        images JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await pool.query(createSql);
    console.log('✅ Ensured hero_sections table exists');
  } catch (err) {
    console.error('❌ Failed to ensure hero_sections table:', err.message);
  }
}

async function ensureCompanySettingsTables() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    // Read and execute the company settings migration
    const migrationPath = path.join(process.cwd(), 'migrations', 'create_company_settings_table.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute only CREATE TABLE statements to avoid duplicate seed inserts
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt && /^CREATE\s+TABLE/i.test(stmt));

    for (const statement of statements) {
      await pool.query(statement);
    }
    
    console.log('✅ Ensured company settings tables exist');
  } catch (err) {
    console.error('❌ Failed to ensure company settings tables:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

setTimeout(() => {
  ensureCompanySettingsTables();
}, 6000);

setTimeout(() => {
  ensureHeroSectionsTable();
}, 6500);

async function ensureCustomOrdersTables() {
  try {
    // First check if database connection is available
    const connection = await pool.getConnection();
    connection.release();
    
    const createSql = `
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
    `;
    await pool.query(createSql);
    console.log('✅ Ensured custom_orders table exists');
    
    const createImagesSql = `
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
    `;
    await pool.query(createImagesSql);
    console.log('✅ Ensured custom_order_images table exists');
    await migrateCustomOrdersColumns();
  } catch (err) {
    console.error('❌ Failed to ensure custom_orders tables:', err.message);
    if (err.code === 'ETIMEDOUT') {
      console.log('💡 This is likely a database connection timeout. Make sure MySQL is running.');
    }
  }
}

async function migrateCustomOrdersColumns() {
  try {
    const [cols] = await pool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'custom_orders'`
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));

    const addColumn = async (sql) => {
      try {
        await pool.query(sql);
      } catch (e) {
        if (e.code !== 'ER_DUP_FIELDNAME') throw e;
      }
    };

    if (!existing.has('quoted_price')) {
      await addColumn('ALTER TABLE custom_orders ADD COLUMN quoted_price DECIMAL(12,2) NULL AFTER status');
    }
    if (!existing.has('currency')) {
      await addColumn("ALTER TABLE custom_orders ADD COLUMN currency VARCHAR(10) NOT NULL DEFAULT 'RWF' AFTER quoted_price");
    }
    if (!existing.has('payment_status')) {
      await addColumn(
        "ALTER TABLE custom_orders ADD COLUMN payment_status ENUM('none','awaiting_payment','paid','failed') NOT NULL DEFAULT 'none' AFTER currency"
      );
    }
    if (!existing.has('estimated_completion_date')) {
      await addColumn('ALTER TABLE custom_orders ADD COLUMN estimated_completion_date DATE NULL AFTER payment_status');
    }
    if (!existing.has('quote_message')) {
      await addColumn('ALTER TABLE custom_orders ADD COLUMN quote_message TEXT NULL AFTER estimated_completion_date');
    }
    if (!existing.has('quoted_at')) {
      await addColumn('ALTER TABLE custom_orders ADD COLUMN quoted_at TIMESTAMP NULL AFTER quote_message');
    }
    if (!existing.has('paid_at')) {
      await addColumn('ALTER TABLE custom_orders ADD COLUMN paid_at TIMESTAMP NULL AFTER quoted_at');
    }
    if (!existing.has('shoe_option')) {
      await addColumn(
        "ALTER TABLE custom_orders ADD COLUMN shoe_option ENUM('company', 'own') NOT NULL DEFAULT 'company' AFTER idea"
      );
    }
    if (!existing.has('shoe_image_filename')) {
      await addColumn(
        'ALTER TABLE custom_orders ADD COLUMN shoe_image_filename VARCHAR(255) NULL AFTER shoe_option'
      );
    }
    if (!existing.has('shoe_image_original_filename')) {
      await addColumn(
        'ALTER TABLE custom_orders ADD COLUMN shoe_image_original_filename VARCHAR(255) NULL AFTER shoe_image_filename'
      );
    }

    await pool.query(`
      ALTER TABLE custom_orders
      MODIFY COLUMN status ENUM('pending', 'reviewing', 'awaiting_payment', 'in_progress', 'completed', 'cancelled')
      DEFAULT 'pending'
    `);

    console.log('✅ Custom orders payment columns migrated');
  } catch (err) {
    console.error('❌ Custom orders column migration:', err.message);
  }
}

setTimeout(() => {
  ensureCustomOrdersTables();
}, 7000);

export { pool };

// CORS configuration - must be before routes
const corsAllowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://guzekustomz.com',
  'https://guzekustomz.com',
  'http://www.guzekustomz.com',
  'https://www.guzekustomz.com',
  'http://guzekustomz.com',
  'https://guzekustomz.com',
  'http://www.guzekustomz.com',
  'https://www.guzekustomz.com',
  'http://admin.guzekustomz.com',
  'https://admin.guzekustomz.com',
  'http://www.admin.guzekustomz.com',
  'https://www.admin.guzekustomz.com',
  'http://admin.guzekustomz.com',
  'https://admin.guzekustomz.com',
  'http://www.admin.guzekustomz.com',
  'https://www.admin.guzekustomz.com',
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (process.env.FRONTEND_URL === '*' || corsAllowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (/^https?:\/\/localhost(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      if (/^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

app.options('*', cors());

// Serve static files for product images (cache 7 days)
const imageStaticOptions = { maxAge: '7d', etag: true, lastModified: true };
app.use('/productImage', express.static(productImageDir, imageStaticOptions));

// Serve static files for gallery images
app.use('/galleryImage', express.static(galleryImageDir, imageStaticOptions));

// Serve static files for profile images
app.use('/profileImage', express.static(profileImageDir, imageStaticOptions));

// Serve static files for logo images
app.use('/logoImage', express.static(logoImageDir, imageStaticOptions));

// Serve static files for team member images
app.use('/memberImage', express.static(memberImageDir, imageStaticOptions));

// Serve static files for hero images
app.use('/heroImage', express.static(heroImageDir, imageStaticOptions));

// Serve static files for custom order images
app.use('/customOrderImage', express.static(customOrderImageDir, imageStaticOptions));
app.use('/reviewImage', express.static(reviewImageDir, imageStaticOptions));

// Body parsing middleware - only for non-multipart requests
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use('/api/users', usersRouter);
app.use('/api/search', searchRouter);

app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/addresses', addressesRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/cart', cartRouter);
app.use('/api/gallery', galleryRouter);
app.use('/api/contact', contactRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/services', servicesRouter);
app.use('/api/orders', ordersRouter);
// Public — XentriPay/UrubutoPay card return (GET) must not require auth
app.get('/api/payments/xentripay/callback', xentriPayCallback);
app.post('/api/payments/xentripay/callback', xentriPayCallback);
app.use('/api/payments', paymentsRouter);
app.use('/api/login-history', loginHistoryRouter);
app.use('/api/company-settings', companySettingsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/returns', returnsRouter);
app.use('/api/help-center', helpCenterRouter);
app.use('/api/contactinfo', contactinfoRouter);
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/api/coupons', couponsRouter);
app.use('/api/delivery-fees', deliveryFeesRouter);
app.use('/api/pricing-regions', pricingRegionsRouter);
app.use('/api/mailbox', mailboxRouter);
app.use('/api/hero', heroRouter);
app.use('/api/custom-orders', customOrdersRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/review-requests', reviewRequestsRouter);

// Handle OPTIONS requests for CORS preflight
app.options('*', cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Dashboard summary endpoint — revenue is paid RWF only (Rwanda cash basis)
app.get('/api/dashboard/summary', async (req, res) => {
  try {
    // Paid store orders (money actually collected in RWF)
    const [[ordersTotals]] = await pool.query(
      `SELECT 
         COUNT(*) AS totalOrders,
         COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total ELSE 0 END), 0) AS totalRevenue,
         SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paidOrders
       FROM orders`
    );

    // Paid custom-order quotes (also RWF)
    let customPaidRevenue = 0;
    let customPaidCount = 0;
    try {
      const [[customTotals]] = await pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN quoted_price ELSE 0 END), 0) AS revenue,
           SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paidCount
         FROM custom_orders`
      );
      customPaidRevenue = Number(customTotals?.revenue || 0);
      customPaidCount = Number(customTotals?.paidCount || 0);
    } catch (_) {
      /* custom_orders table may be unavailable */
    }

    const totalRevenue = Math.round(Number(ordersTotals.totalRevenue || 0) + customPaidRevenue);

    // Active users
    let activeUsers = 0;
    try {
      const [[usersRow]] = await pool.query(`SELECT COUNT(*) AS cnt FROM users`);
      activeUsers = usersRow?.cnt || 0;
    } catch (_) {
      activeUsers = 0;
    }

    // Month-to-date vs previous calendar month (standard Rwanda business reporting)
    const [[thisMonth]] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS orders
       FROM orders
       WHERE payment_status = 'paid'
         AND updated_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
         AND updated_at < DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01')`
    );
    const [[lastMonth]] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS orders
       FROM orders
       WHERE payment_status = 'paid'
         AND updated_at >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01')
         AND updated_at < DATE_FORMAT(CURDATE(), '%Y-%m-01')`
    );

    let thisMonthCustom = 0;
    let lastMonthCustom = 0;
    try {
      const [[cmThis]] = await pool.query(
        `SELECT COALESCE(SUM(quoted_price), 0) AS revenue
         FROM custom_orders
         WHERE payment_status = 'paid'
           AND COALESCE(paid_at, updated_at) >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
           AND COALESCE(paid_at, updated_at) < DATE_FORMAT(DATE_ADD(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01')`
      );
      const [[cmLast]] = await pool.query(
        `SELECT COALESCE(SUM(quoted_price), 0) AS revenue
         FROM custom_orders
         WHERE payment_status = 'paid'
           AND COALESCE(paid_at, updated_at) >= DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 1 MONTH), '%Y-%m-01')
           AND COALESCE(paid_at, updated_at) < DATE_FORMAT(CURDATE(), '%Y-%m-01')`
      );
      thisMonthCustom = Number(cmThis?.revenue || 0);
      lastMonthCustom = Number(cmLast?.revenue || 0);
    } catch (_) {
      /* ignore */
    }

    const thisMonthRevenue = Math.round(Number(thisMonth.revenue || 0) + thisMonthCustom);
    const lastMonthRevenue = Math.round(Number(lastMonth.revenue || 0) + lastMonthCustom);

    const pct = (a, b) => {
      const cur = Number(a) || 0;
      const prev = Number(b) || 0;
      if (prev === 0 && cur === 0) return 0;
      if (prev === 0) return 100;
      return Number((((cur - prev) / prev) * 100).toFixed(1));
    };

    const revenueDelta = pct(thisMonthRevenue, lastMonthRevenue);
    const ordersDelta = pct(Number(thisMonth.orders || 0), Number(lastMonth.orders || 0));

    const paidOrderCount = Number(ordersTotals.paidOrders || 0) + customPaidCount;
    const conversionRate = ordersTotals.totalOrders
      ? Number(((Number(ordersTotals.paidOrders || 0) / ordersTotals.totalOrders) * 100).toFixed(1))
      : 0;

    res.json({
      success: true,
      data: {
        totalRevenue,
        currency: 'RWF',
        thisMonthRevenue,
        lastMonthRevenue,
        paidOrders: paidOrderCount,
        totalOrders: Number(ordersTotals.totalOrders || 0),
        activeUsers: Number(activeUsers || 0),
        conversionRate,
        deltas: {
          revenue: revenueDelta,
          orders: ordersDelta,
          users: 0,
          conversion: 0,
        },
      },
    });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    res.status(500).json({ success: false, message: 'Failed to load summary' });
  }
});

// Orders daily stats endpoint
app.get('/api/orders/stats/daily', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT 
         DATE_FORMAT(DATE(created_at), '%W') AS label,
         DATE(created_at) AS d,
         COUNT(*) AS count
       FROM orders
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(created_at)
       ORDER BY DATE(created_at)`
    );

    // Ensure 7 days output (fill missing days)
    const map = new Map(rows.map(r => [String(r.d), { label: r.label, count: Number(r.count) }]));
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
      const v = map.get(key) || { label: weekday, count: 0 };
      out.push({ label: v.label, count: v.count });
    }

    res.json({ success: true, data: out });
  } catch (err) {
    console.error('Daily orders stats error:', err);
    res.status(500).json({ success: false, message: 'Failed to load daily stats' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  // Handle multipart parsing errors
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ 
      error: 'File too large. Maximum file size is 5MB per image.' 
    });
  }
  
  // Handle JSON parsing errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ 
      error: 'Invalid request format. For file uploads, use multipart/form-data.' 
    });
  }
  
  // Handle multer errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ 
        error: 'File too large. Maximum file size is 5MB per image.' 
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(413).json({ 
        error: 'Too many files. Maximum 5 images per request.' 
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ 
        error: 'Unexpected file field. Please check your form field names.' 
      });
    }
  }
  
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.get('/', (req, res) => {
  res.send('backend guzekustomz services backend is running!');
});

app.get('/health', async (req, res) => {
  const env = envStatus();
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'ok',
      db: true,
      env: {
        jwtSecretSet: env.hasJwtSecret,
        mysqlConfigured: env.hasMysql,
        mailPasswordSet: env.hasMailPassword,
        xentriPayKeySet: env.hasXentriPay,
      },
    });
  } catch (err) {
    res.status(200).json({
      status: 'degraded',
      db: false,
      error: err.message,
      env: {
        jwtSecretSet: env.hasJwtSecret,
        mysqlConfigured: env.hasMysql,
        mailPasswordSet: env.hasMailPassword,
        xentriPayKeySet: env.hasXentriPay,
      },
    });
  }
});

app.listen(port, host, () => {
  console.log(`Server running on http://${host}:${port}`);

  setTimeout(() => {
    bookingReminderService.start();
  }, 5000);
}); 