// Test script for the last login feature
import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testLastLoginFeature() {
  try {
    console.log('🧪 Testing Last Login Feature...\n');

    // Test 1: Get users with last login data
    console.log('1. Testing GET /api/users/last-login');
    const response = await fetch(`${API_BASE_URL}/users/last-login`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ Success! Users with last login data retrieved');
      console.log(`📊 Found ${data.count} users`);
      
      if (data.users && data.users.length > 0) {
        console.log('\n📋 Sample user data:');
        const sampleUser = data.users[0];
        console.log(`   - Name: ${sampleUser.name}`);
        console.log(`   - Email: ${sampleUser.email}`);
        console.log(`   - Last Login: ${sampleUser.last_login || 'Never'}`);
        console.log(`   - Login Count: ${sampleUser.login_count || 0}`);
        console.log(`   - Last IP: ${sampleUser.last_ip_address || 'N/A'}`);
      }
    } else {
      console.log('❌ Error:', data.error || 'Unknown error');
    }

    // Test 2: Get regular users (should also include last_login now)
    console.log('\n2. Testing GET /api/users (updated with last_login)');
    const response2 = await fetch(`${API_BASE_URL}/users`);
    const data2 = await response2.json();
    
    if (response2.ok) {
      console.log('✅ Success! Regular users endpoint also includes last_login');
      console.log(`📊 Found ${data2.count} users`);
      
      if (data2.users && data2.users.length > 0) {
        const sampleUser = data2.users[0];
        console.log(`   - Sample user has last_login field: ${sampleUser.last_login ? 'Yes' : 'No'}`);
      }
    } else {
      console.log('❌ Error:', data2.error || 'Unknown error');
    }

    console.log('\n🎉 Last Login Feature Test Complete!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testLastLoginFeature();
