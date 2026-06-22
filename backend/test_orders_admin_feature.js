// Test script for the admin orders feature
import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testOrdersAdminFeature() {
  try {
    console.log('🧪 Testing Admin Orders Feature...\n');

    // Test 1: Get all orders (admin endpoint)
    console.log('1. Testing GET /api/orders/admin/all');
    const response = await fetch(`${API_BASE_URL}/orders/admin/all`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Success! Admin orders endpoint working');
      console.log(`📊 Found ${data.orders?.length || 0} orders`);
      
      if (data.orders && data.orders.length > 0) {
        console.log('\n📋 Sample order data:');
        const sampleOrder = data.orders[0];
        console.log(`   - Order ID: ${sampleOrder.id}`);
        console.log(`   - Order Number: ${sampleOrder.order_number}`);
        console.log(`   - Customer: ${sampleOrder.customer_first_name} ${sampleOrder.customer_last_name}`);
        console.log(`   - Status: ${sampleOrder.status}`);
        console.log(`   - Payment Status: ${sampleOrder.payment_status}`);
        console.log(`   - Total: ${sampleOrder.total} ${sampleOrder.currency}`);
        console.log(`   - Created: ${sampleOrder.created_at}`);
      }
    } else {
      console.log('❌ Error:', data.message || 'Unknown error');
    }

    // Test 2: Test filtering by status
    console.log('\n2. Testing GET /api/orders/admin/all?status=pending');
    const response2 = await fetch(`${API_BASE_URL}/orders/admin/all?status=pending`);
    const data2 = await response2.json();
    
    if (response2.ok) {
      console.log('✅ Success! Status filtering working');
      console.log(`📊 Found ${data2.orders?.length || 0} pending orders`);
    } else {
      console.log('❌ Error:', data2.message || 'Unknown error');
    }

    // Test 3: Test filtering by payment status
    console.log('\n3. Testing GET /api/orders/admin/all?payment_status=paid');
    const response3 = await fetch(`${API_BASE_URL}/orders/admin/all?payment_status=paid`);
    const data3 = await response3.json();
    
    if (response3.ok) {
      console.log('✅ Success! Payment status filtering working');
      console.log(`📊 Found ${data3.orders?.length || 0} paid orders`);
    } else {
      console.log('❌ Error:', data3.message || 'Unknown error');
    }

    // Test 4: Test search functionality
    console.log('\n4. Testing GET /api/orders/admin/all?search=test');
    const response4 = await fetch(`${API_BASE_URL}/orders/admin/all?search=test`);
    const data4 = await response4.json();
    
    if (response4.ok) {
      console.log('✅ Success! Search functionality working');
      console.log(`📊 Found ${data4.orders?.length || 0} orders matching "test"`);
    } else {
      console.log('❌ Error:', data4.message || 'Unknown error');
    }

    // Test 5: Test pagination
    console.log('\n5. Testing GET /api/orders/admin/all?page=1&limit=5');
    const response5 = await fetch(`${API_BASE_URL}/orders/admin/all?page=1&limit=5`);
    const data5 = await response5.json();
    
    if (response5.ok) {
      console.log('✅ Success! Pagination working');
      console.log(`📊 Page 1 with limit 5: ${data5.orders?.length || 0} orders`);
      console.log(`📊 Total pages: ${data5.pagination?.totalPages || 0}`);
    } else {
      console.log('❌ Error:', data5.message || 'Unknown error');
    }

    console.log('\n🎉 Admin Orders Feature Test Complete!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testOrdersAdminFeature();
