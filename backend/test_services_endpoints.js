import fetch from 'node-fetch';

const API_BASE_URL = 'https://backend.guzekustomz.com/api';

async function testServicesAPI() {
  console.log('🧪 Testing Services API Endpoints...\n');

  try {
    // Test 1: Get all services
    console.log('1. Testing GET /api/services');
    const getResponse = await fetch(`${API_BASE_URL}/services`);
    console.log(`   Status: ${getResponse.status}`);
    if (getResponse.ok) {
      const data = await getResponse.json();
      console.log(`   ✅ Found ${data.count} services`);
      console.log(`   Services:`, data.services.map(s => s.name).join(', '));
    } else {
      const errorText = await getResponse.text();
      console.log(`   ❌ Error: ${errorText}`);
    }
    console.log('');

    // Test 2: Get service categories
    console.log('2. Testing GET /api/services/categories');
    const categoriesResponse = await fetch(`${API_BASE_URL}/services/categories`);
    console.log(`   Status: ${categoriesResponse.status}`);
    if (categoriesResponse.ok) {
      const data = await categoriesResponse.json();
      console.log(`   ✅ Categories:`, data.categories.join(', '));
    } else {
      const errorText = await categoriesResponse.text();
      console.log(`   ❌ Error: ${errorText}`);
    }
    console.log('');

    // Test 3: Get service statistics
    console.log('3. Testing GET /api/services/stats');
    const statsResponse = await fetch(`${API_BASE_URL}/services/stats`);
    console.log(`   Status: ${statsResponse.status}`);
    if (statsResponse.ok) {
      const data = await statsResponse.json();
      console.log(`   ✅ Stats:`, JSON.stringify(data.stats, null, 2));
    } else {
      const errorText = await statsResponse.text();
      console.log(`   ❌ Error: ${errorText}`);
    }
    console.log('');

    // Test 4: Create a new service
    console.log('4. Testing POST /api/services (Create new service)');
    const newService = {
      name: 'Test Service',
      description: 'This is a test service created by the API test script',
      price: '$100 - $500',
      duration: '1-2 weeks',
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
      body: JSON.stringify(newService)
    });
    
    console.log(`   Status: ${createResponse.status}`);
    if (createResponse.ok) {
      const data = await createResponse.json();
      console.log(`   ✅ Service created successfully!`);
      console.log(`   Service ID: ${data.service.id}`);
      console.log(`   Service Name: ${data.service.name}`);
      
      const createdServiceId = data.service.id;

      // Test 5: Get service by ID
      console.log('\n5. Testing GET /api/services/:id');
      const getByIdResponse = await fetch(`${API_BASE_URL}/services/${createdServiceId}`);
      console.log(`   Status: ${getByIdResponse.status}`);
      if (getByIdResponse.ok) {
        const data = await getByIdResponse.json();
        console.log(`   ✅ Service retrieved: ${data.service.name}`);
      } else {
        const errorText = await getByIdResponse.text();
        console.log(`   ❌ Error: ${errorText}`);
      }

      // Test 6: Update service
      console.log('\n6. Testing PUT /api/services/:id (Update service)');
      const updateData = {
        name: 'Updated Test Service',
        description: 'This service has been updated',
        price: '$200 - $600',
        rating: 4.8
      };

      const updateResponse = await fetch(`${API_BASE_URL}/services/${createdServiceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      });
      
      console.log(`   Status: ${updateResponse.status}`);
      if (updateResponse.ok) {
        const data = await updateResponse.json();
        console.log(`   ✅ Service updated successfully!`);
        console.log(`   Updated Name: ${data.service.name}`);
        console.log(`   Updated Rating: ${data.service.rating}`);
      } else {
        const errorText = await updateResponse.text();
        console.log(`   ❌ Error: ${errorText}`);
      }

      // Test 7: Search services
      console.log('\n7. Testing GET /api/services/search');
      const searchResponse = await fetch(`${API_BASE_URL}/services/search?q=test&category=Testing`);
      console.log(`   Status: ${searchResponse.status}`);
      if (searchResponse.ok) {
        const data = await searchResponse.json();
        console.log(`   ✅ Search completed!`);
        console.log(`   Found ${data.count} services matching search criteria`);
        console.log(`   Services:`, data.services.map(s => s.name).join(', '));
      } else {
        const errorText = await searchResponse.text();
        console.log(`   ❌ Error: ${errorText}`);
      }

      // Test 8: Delete service
      console.log('\n8. Testing DELETE /api/services/:id');
      const deleteResponse = await fetch(`${API_BASE_URL}/services/${createdServiceId}`, {
        method: 'DELETE'
      });
      
      console.log(`   Status: ${deleteResponse.status}`);
      if (deleteResponse.ok) {
        const data = await deleteResponse.json();
        console.log(`   ✅ Service deleted successfully!`);
        console.log(`   Deleted Service: ${data.deletedService.name}`);
      } else {
        const errorText = await deleteResponse.text();
        console.log(`   ❌ Error: ${errorText}`);
      }
      
    } else {
      const errorText = await createResponse.text();
      console.log(`   ❌ Error creating service: ${errorText}`);
    }
    console.log('');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
testServicesAPI();
