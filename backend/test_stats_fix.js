import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testStatsFix() {
  console.log('🧪 Testing Stats Fix...\n');

  try {
    // Test 1: Get service statistics
    console.log('1. Testing GET /api/services/stats');
    const statsResponse = await fetch(`${API_BASE_URL}/services/stats`);
    console.log(`   Status: ${statsResponse.status}`);
    
    if (statsResponse.ok) {
      const data = await statsResponse.json();
      console.log(`   ✅ Stats retrieved successfully!`);
      console.log(`   Stats data:`, JSON.stringify(data.stats, null, 2));
      
      // Check if averageRating is a number
      const avgRating = data.stats?.averageRating;
      console.log(`   Average Rating Type: ${typeof avgRating}`);
      console.log(`   Average Rating Value: ${avgRating}`);
      
      if (typeof avgRating === 'number') {
        console.log(`   ✅ Average Rating is a number: ${avgRating.toFixed(1)}`);
      } else if (avgRating === null) {
        console.log(`   ✅ Average Rating is null (no services yet)`);
      } else {
        console.log(`   ⚠️ Average Rating is not a number: ${avgRating}`);
      }
    } else {
      const errorText = await statsResponse.text();
      console.log(`   ❌ Error: ${errorText}`);
    }
    console.log('');

    // Test 2: Create a test service to get real stats
    console.log('2. Creating test service for stats...');
    const testService = {
      name: 'Test Service for Stats',
      description: 'This service is created to test statistics',
      price: '$100 - $200',
      duration: '1 week',
      category: 'Testing',
      icon: '🧪',
      rating: 4.5,
      is_active: true
    };

    const createResponse = await fetch(`${API_BASE_URL}/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testService)
    });
    
    if (createResponse.ok) {
      const data = await createResponse.json();
      console.log(`   ✅ Test service created! ID: ${data.service.id}`);
      
      // Test 3: Get updated stats
      console.log('\n3. Testing updated stats...');
      const updatedStatsResponse = await fetch(`${API_BASE_URL}/services/stats`);
      
      if (updatedStatsResponse.ok) {
        const updatedData = await updatedStatsResponse.json();
        console.log(`   ✅ Updated stats retrieved!`);
        console.log(`   Total Services: ${updatedData.stats.total}`);
        console.log(`   Average Rating: ${updatedData.stats.averageRating}`);
        console.log(`   Average Rating Type: ${typeof updatedData.stats.averageRating}`);
        
        if (typeof updatedData.stats.averageRating === 'number') {
          console.log(`   ✅ Average Rating is now a number: ${updatedData.stats.averageRating.toFixed(1)}`);
        }
      }
      
      // Clean up - delete the test service
      console.log('\n4. Cleaning up test service...');
      const deleteResponse = await fetch(`${API_BASE_URL}/services/${data.service.id}`, {
        method: 'DELETE'
      });
      
      if (deleteResponse.ok) {
        console.log(`   ✅ Test service deleted successfully!`);
      } else {
        console.log(`   ⚠️ Could not delete test service`);
      }
    } else {
      const errorText = await createResponse.text();
      console.log(`   ❌ Error creating test service: ${errorText}`);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the test
testStatsFix();
