#!/usr/bin/env node

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

dotenv.config();

const DB_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  port: process.env.MYSQL_PORT || 3306,
  database: process.env.MYSQL_DATABASE || 'guze',
};

async function fixPasswordReset() {
  let connection;
  
  try {
    console.log('🔧 Fixing Password Reset Functionality\n');
    
    // Step 1: Fix Database
    console.log('1️⃣ Checking and fixing database...');
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Connected to database');

    // Check current table structure
    const [columns] = await connection.execute('DESCRIBE users');
    const columnNames = columns.map(col => col.Field);
    
    console.log('Current columns:', columnNames);
    
    // Add missing fields
    if (!columnNames.includes('reset_password_token')) {
      await connection.execute('ALTER TABLE users ADD COLUMN reset_password_token VARCHAR(255) NULL');
      console.log('✅ Added reset_password_token column');
    } else {
      console.log('✅ reset_password_token column already exists');
    }
    
    if (!columnNames.includes('reset_password_expires_at')) {
      await connection.execute('ALTER TABLE users ADD COLUMN reset_password_expires_at TIMESTAMP NULL');
      console.log('✅ Added reset_password_expires_at column');
    } else {
      console.log('✅ reset_password_expires_at column already exists');
    }
    
    // Add indexes
    try {
      await connection.execute('CREATE INDEX idx_reset_token ON users(reset_password_token)');
      console.log('✅ Added index for reset_password_token');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('✅ Index for reset_password_token already exists');
      }
    }
    
    try {
      await connection.execute('CREATE INDEX idx_reset_expiry ON users(reset_password_expires_at)');
      console.log('✅ Added index for reset_password_expires_at');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('✅ Index for reset_password_expires_at already exists');
      }
    }
    
    await connection.end();
    console.log('✅ Database fixed\n');
    
    // Step 2: Test Endpoints
    console.log('2️⃣ Testing password reset endpoints...');
    
    // Wait a moment for server to be ready
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: 'test@example.com' })
      });

      const data = await response.json();
      
      if (response.ok) {
        console.log('✅ Password reset endpoint working');
        console.log('Response:', data);
      } else {
        console.log('⚠️ Password reset endpoint returned error');
        console.log('Status:', response.status);
        console.log('Response:', data);
      }
    } catch (error) {
      console.log('⚠️ Could not test endpoint (server might not be running)');
      console.log('Error:', error.message);
    }
    
    console.log('\n🎉 Password reset functionality should now be working!');
    console.log('\n📋 Next steps:');
    console.log('1. Make sure your backend server is running');
    console.log('2. Test the password reset from the frontend');
    console.log('3. Check your email for reset links');

  } catch (error) {
    console.error('❌ Fix failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('1. Make sure MySQL is running');
    console.log('2. Check your .env file configuration');
    console.log('3. Verify database exists and is accessible');
    console.log('4. Check MySQL user permissions');
  }
}

// Run the fix
fixPasswordReset();
