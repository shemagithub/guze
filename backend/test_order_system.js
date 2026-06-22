// Test script for the order system
import { testEmailConfiguration } from './services/emailService.js';

async function testOrderSystem() {
  console.log('🧪 Testing Order System...\n');
  
  // Test email configuration
  console.log('1. Testing email configuration...');
  const emailTest = await testEmailConfiguration();
  if (emailTest.success) {
    console.log('✅ Email configuration is working\n');
  } else {
    console.log('❌ Email configuration failed:', emailTest.error, '\n');
  }
  
  // Test database connection
  console.log('2. Testing database connection...');
  try {
    const { pool } = await import('./index.js');
    const connection = await pool.getConnection();
    console.log('✅ Database connection successful');
    
    // Test if orders table exists
    const [tables] = await connection.execute("SHOW TABLES LIKE 'orders'");
    if (tables.length > 0) {
      console.log('✅ Orders table exists');
    } else {
      console.log('❌ Orders table does not exist');
    }
    
    // Test if order_items table exists
    const [itemsTables] = await connection.execute("SHOW TABLES LIKE 'order_items'");
    if (itemsTables.length > 0) {
      console.log('✅ Order_items table exists');
    } else {
      console.log('❌ Order_items table does not exist');
    }
    
    // Test if order_emails table exists
    const [emailsTables] = await connection.execute("SHOW TABLES LIKE 'order_emails'");
    if (emailsTables.length > 0) {
      console.log('✅ Order_emails table exists');
    } else {
      console.log('❌ Order_emails table does not exist');
    }
    
    connection.release();
    console.log('\n✅ Order system is ready!');
  } catch (error) {
    console.log('❌ Database connection failed:', error.message);
  }
}

// Run the test
testOrderSystem().catch(console.error);
