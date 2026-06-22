#!/usr/bin/env node

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DB_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'guzedeveloper_developer',
  password: process.env.MYSQL_PASSWORD || 'efR6qPAnsL@K',
  database: process.env.MYSQL_DATABASE || 'guzedeveloper_guzedatabase',
  port: Number(process.env.MYSQL_PORT) || 3306,
  connectTimeout: 10000,
};

async function testConnection() {
  let connection;
  
  try {
    console.log('🔄 Testing database connection...');
    console.log('Configuration:', {
      host: DB_CONFIG.host,
      user: DB_CONFIG.user,
      database: DB_CONFIG.database,
      port: DB_CONFIG.port
    });
    
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('✅ Database connection successful!');
    
    // Test a simple query
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('✅ Database query test successful:', rows[0]);
    
    // Check if database exists and show tables
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('📋 Available tables:', tables.map(row => Object.values(row)[0]));
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n🔧 Access denied. Check your MySQL credentials:');
      console.log('- Username:', DB_CONFIG.user);
      console.log('- Password:', DB_CONFIG.password ? '***' : '(empty)');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('\n🔧 Database does not exist. Run: node setup_database.js');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Connection refused. Make sure MySQL is running:');
      console.log('- Windows: Start MySQL service');
      console.log('- Linux: sudo service mysql start');
      console.log('- Mac: brew services start mysql');
    } else if (error.code === 'ETIMEDOUT') {
      console.log('\n🔧 Connection timeout. Check:');
      console.log('- MySQL is running');
      console.log('- Port 3306 is accessible');
      console.log('- Firewall settings');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('✅ Connection closed');
    }
  }
}

testConnection();
