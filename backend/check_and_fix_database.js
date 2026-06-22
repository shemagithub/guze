#!/usr/bin/env node

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DB_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  port: process.env.MYSQL_PORT || 3306,
  database: process.env.MYSQL_DATABASE || 'guze',
};

async function checkAndFixDatabase() {
  let connection;
  
  try {
    console.log('🔄 Connecting to MySQL database...');
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Connected to MySQL database');

    // Check current table structure
    console.log('🔄 Checking users table structure...');
    const [columns] = await connection.execute('DESCRIBE users');
    const columnNames = columns.map(col => col.Field);
    
    console.log('Current columns:', columnNames);
    
    // Check if reset password fields exist
    const hasResetToken = columnNames.includes('reset_password_token');
    const hasResetExpiry = columnNames.includes('reset_password_expires_at');
    
    console.log('Has reset_password_token:', hasResetToken);
    console.log('Has reset_password_expires_at:', hasResetExpiry);
    
    if (!hasResetToken || !hasResetExpiry) {
      console.log('🔄 Adding missing reset password fields...');
      
      if (!hasResetToken) {
        await connection.execute('ALTER TABLE users ADD COLUMN reset_password_token VARCHAR(255) NULL');
        console.log('✅ Added reset_password_token column');
      }
      
      if (!hasResetExpiry) {
        await connection.execute('ALTER TABLE users ADD COLUMN reset_password_expires_at TIMESTAMP NULL');
        console.log('✅ Added reset_password_expires_at column');
      }
      
      // Add indexes
      try {
        await connection.execute('CREATE INDEX idx_reset_token ON users(reset_password_token)');
        console.log('✅ Added index for reset_password_token');
      } catch (e) {
        if (e.code === 'ER_DUP_KEYNAME') {
          console.log('✅ Index for reset_password_token already exists');
        } else {
          console.log('⚠️ Could not add index for reset_password_token:', e.message);
        }
      }
      
      try {
        await connection.execute('CREATE INDEX idx_reset_expiry ON users(reset_password_expires_at)');
        console.log('✅ Added index for reset_password_expires_at');
      } catch (e) {
        if (e.code === 'ER_DUP_KEYNAME') {
          console.log('✅ Index for reset_password_expires_at already exists');
        } else {
          console.log('⚠️ Could not add index for reset_password_expires_at:', e.message);
        }
      }
    } else {
      console.log('✅ Reset password fields already exist');
    }
    
    // Test the table structure
    console.log('🔄 Testing table structure...');
    const [testColumns] = await connection.execute('DESCRIBE users');
    const testColumnNames = testColumns.map(col => col.Field);
    
    console.log('Final columns:', testColumnNames);
    
    if (testColumnNames.includes('reset_password_token') && testColumnNames.includes('reset_password_expires_at')) {
      console.log('🎉 Database is ready for password reset functionality!');
    } else {
      console.log('❌ Database setup incomplete');
    }

  } catch (error) {
    console.error('❌ Database check failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Make sure MySQL is running');
    console.log('2. Check your .env file configuration');
    console.log('3. Verify database exists and is accessible');
    console.log('4. Check MySQL user permissions');
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ Database connection closed');
    }
  }
}

// Run the check and fix
checkAndFixDatabase();
