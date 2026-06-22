// Test script for the order details and invoice feature
import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testOrderDetailsFeature() {
  try {
    console.log('🧪 Testing Order Details and Invoice Feature...\n');

    // Test 1: Get all orders first to get an order ID
    console.log('1. Testing GET /api/orders/admin/all');
    const response = await fetch(`${API_BASE_URL}/orders/admin/all`);
    const data = await response.json();
    
    if (!response.ok) {
      console.log('❌ Error:', data.message || 'Unknown error');
      return;
    }

    console.log('✅ Success! Admin orders endpoint working');
    console.log(`📊 Found ${data.orders?.length || 0} orders`);

    if (data.orders && data.orders.length > 0) {
      const orderId = data.orders[0].id;
      console.log(`\n🔍 Using order ID: ${orderId} for detailed testing`);

      // Test 2: Get order details with items
      console.log(`\n2. Testing GET /api/orders/admin/${orderId}`);
      const response2 = await fetch(`${API_BASE_URL}/orders/admin/${orderId}`);
      const data2 = await response2.json();
      
      if (response2.ok) {
        console.log('✅ Success! Order details endpoint working');
        console.log(`📋 Order Details:`);
        console.log(`   - Order Number: ${data2.order.order_number}`);
        console.log(`   - Customer: ${data2.order.customer_first_name} ${data2.order.customer_last_name}`);
        console.log(`   - Email: ${data2.order.customer_email}`);
        console.log(`   - Status: ${data2.order.status}`);
        console.log(`   - Payment Status: ${data2.order.payment_status}`);
        console.log(`   - Total: ${data2.order.total} ${data2.order.currency}`);
        console.log(`   - Items Count: ${data2.order.order_items?.length || 0}`);
        
        if (data2.order.order_items && data2.order.order_items.length > 0) {
          console.log(`\n📦 Order Items:`);
          data2.order.order_items.forEach((item, index) => {
            console.log(`   ${index + 1}. ${item.product_name}`);
            console.log(`      - Quantity: ${item.quantity}`);
            console.log(`      - Price: ${item.unit_price} ${data2.order.currency}`);
            console.log(`      - Total: ${item.total_price} ${data2.order.currency}`);
            if (item.material) console.log(`      - Material: ${item.material}`);
            if (item.size) console.log(`      - Size: ${item.size}`);
            console.log(`      - Washable: ${item.washable ? 'Yes' : 'No'}`);
          });
        }
      } else {
        console.log('❌ Error:', data2.message || 'Unknown error');
      }

      // Test 3: Test send invoice functionality
      console.log(`\n3. Testing POST /api/orders/${orderId}/send-invoice`);
      const response3 = await fetch(`${API_BASE_URL}/orders/${orderId}/send-invoice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      const data3 = await response3.json();
      
      if (response3.ok) {
        console.log('✅ Success! Send invoice endpoint working');
        console.log(`📧 Invoice sent: ${data3.message}`);
      } else {
        console.log('❌ Error:', data3.message || 'Unknown error');
      }

    } else {
      console.log('⚠️  No orders found to test with. Please create some orders first.');
    }

    console.log('\n🎉 Order Details and Invoice Feature Test Complete!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testOrderDetailsFeature();
