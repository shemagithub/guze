const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:5000/api/subscriptions';

async function testSubscriptionSystem() {
  console.log('🧪 Testing Subscription System...\n');

  try {
    // Test 1: Subscribe to newsletter
    console.log('1. Testing POST /api/subscriptions/subscribe');
    const subscribeResponse = await fetch(`${BASE_URL}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com' })
    });
    const subscribeData = await subscribeResponse.json();
    
    console.log('✅ Subscribe response:', subscribeData.success ? 'SUCCESS' : 'FAILED');
    console.log('   Message:', subscribeData.message);
    if (subscribeData.emailSent) {
      console.log('   📧 Email sent successfully');
    }

    // Test 2: Try to subscribe with same email (should handle duplicate)
    console.log('\n2. Testing duplicate subscription');
    const duplicateResponse = await fetch(`${BASE_URL}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com' })
    });
    const duplicateData = await duplicateResponse.json();
    
    console.log('✅ Duplicate subscription:', duplicateData.success ? 'SUCCESS' : 'FAILED');
    console.log('   Message:', duplicateData.message);
    if (duplicateData.alreadySubscribed) {
      console.log('   ℹ️  Already subscribed handled correctly');
    }

    // Test 3: Test invalid email
    console.log('\n3. Testing invalid email');
    const invalidResponse = await fetch(`${BASE_URL}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid-email' })
    });
    const invalidData = await invalidResponse.json();
    
    console.log('✅ Invalid email:', invalidData.success ? 'FAILED (should fail)' : 'SUCCESS (correctly rejected)');
    console.log('   Message:', invalidData.message);

    // Test 4: Test missing email
    console.log('\n4. Testing missing email');
    const missingResponse = await fetch(`${BASE_URL}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const missingData = await missingResponse.json();
    
    console.log('✅ Missing email:', missingData.success ? 'FAILED (should fail)' : 'SUCCESS (correctly rejected)');
    console.log('   Message:', missingData.message);

    // Test 5: Unsubscribe
    console.log('\n5. Testing POST /api/subscriptions/unsubscribe');
    const unsubscribeResponse = await fetch(`${BASE_URL}/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com' })
    });
    const unsubscribeData = await unsubscribeResponse.json();
    
    console.log('✅ Unsubscribe response:', unsubscribeData.success ? 'SUCCESS' : 'FAILED');
    console.log('   Message:', unsubscribeData.message);

    // Test 6: Try to unsubscribe non-existent email
    console.log('\n6. Testing unsubscribe non-existent email');
    const nonExistentResponse = await fetch(`${BASE_URL}/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nonexistent@example.com' })
    });
    const nonExistentData = await nonExistentResponse.json();
    
    console.log('✅ Non-existent unsubscribe:', nonExistentData.success ? 'FAILED (should fail)' : 'SUCCESS (correctly rejected)');
    console.log('   Message:', nonExistentData.message);

    // Test 7: Resubscribe (should work)
    console.log('\n7. Testing resubscription');
    const resubscribeResponse = await fetch(`${BASE_URL}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com' })
    });
    const resubscribeData = await resubscribeResponse.json();
    
    console.log('✅ Resubscribe response:', resubscribeData.success ? 'SUCCESS' : 'FAILED');
    console.log('   Message:', resubscribeData.message);
    if (resubscribeData.emailSent) {
      console.log('   📧 Welcome back email sent');
    }

    console.log('\n🎉 Subscription system test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testSubscriptionSystem();
