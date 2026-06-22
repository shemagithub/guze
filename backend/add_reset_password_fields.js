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

async function addResetPasswordFields() {
  let connection;
  
  try {
    console.log('🔄 Connecting to MySQL database...');
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Connected to MySQL database');

    // Add reset password fields to users table
    console.log('🔄 Adding reset password fields to users table...');
    
    // Check if fields already exist
    const [columns] = await connection.execute('DESCRIBE users');
    const columnNames = columns.map(col => col.Field);
    
    if (!columnNames.includes('reset_password_token')) {
      await connection.execute(`
        ALTER TABLE users 
        ADD COLUMN reset_password_token VARCHAR(255) NULL,
        ADD COLUMN reset_password_expiry TIMESTAMP NULL
      `);
      console.log('✅ Added reset_password_token and reset_password_expiry columns');
    } else {
      console.log('✅ Reset password fields already exist');
    }

    // Add indexes for better performance
    console.log('🔄 Adding indexes for reset password fields...');
    
    try {
      await connection.execute('CREATE INDEX idx_reset_token ON users(reset_password_token)');
      console.log('✅ Added index for reset_password_token');
    } catch (indexError) {
      if (indexError.code === 'ER_DUP_KEYNAME') {
        console.log('✅ Index for reset_password_token already exists');
      } else {
        throw indexError;
      }
    }

    try {
      await connection.execute('CREATE INDEX idx_reset_expiry ON users(reset_password_expiry)');
      console.log('✅ Added index for reset_password_expiry');
    } catch (indexError) {
      if (indexError.code === 'ER_DUP_KEYNAME') {
        console.log('✅ Index for reset_password_expiry already exists');
      } else {
        throw indexError;
      }
    }

    console.log('\n🎉 Database migration completed successfully!');
    console.log('\n📋 Reset password fields added:');
    console.log('- reset_password_token (VARCHAR(255))');
    console.log('- reset_password_expiry (TIMESTAMP)');
    console.log('- Indexes for better performance');

  } catch (error) {
    console.error('❌ Database migration failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Make sure MySQL is running on your system');
    console.log('2. Check your MySQL credentials in .env file');
    console.log('3. Verify the database exists and is accessible');
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ Database connection closed');
    }
  }
}

// Run the migration
addResetPasswordFields();
