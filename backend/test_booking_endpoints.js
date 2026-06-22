import fetch from 'node-fetch';

const API_BASE_URL = 'https://backend.guzekustomz.com/api';

async function testBookingEndpoints() {
  console.log('🧪 Testing Booking Endpoints...\n');

  try {
    // Test 1: Get all bookings
    console.log('1. Testing GET /api/bookings');
    const getResponse = await fetch(`${API_BASE_URL}/bookings`);
    console.log(`   Status: ${getResponse.status}`);
    if (getResponse.ok) {
      const data = await getResponse.json();
      console.log(`   Response: ${JSON.stringify(data, null, 2)}`);
    } else {
      const errorText = await getResponse.text();
      console.log(`   Error: ${errorText}`);
    }
    console.log('');

    // Test 2: Get booking stats
    console.log('2. Testing GET /api/bookings/stats');
    const statsResponse = await fetch(`${API_BASE_URL}/bookings/stats`);
    console.log(`   Status: ${statsResponse.status}`);
    if (statsResponse.ok) {
      const data = await statsResponse.json();
      console.log(`   Response: ${JSON.stringify(data, null, 2)}`);
    } else {
      const errorText = await statsResponse.text();
      console.log(`   Error: ${errorText}`);
    }
    console.log('');

    // Test 3: Create a test booking
    console.log('3. Testing POST /api/bookings');
    const testBooking = {
      service: 'Haircut & Styling',
      number_of_people: 1,
      booking_date: '2024-02-15',
      booking_time: '10:00',
      first_name: 'John',
      last_name: 'Doe',
      phone: '123-456-7890',
      email: 'john.doe@example.com',
      notes: 'Test booking'
    };

    const createResponse = await fetch(`${API_BASE_URL}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testBooking)
    });
    console.log(`   Status: ${createResponse.status}`);
    if (createResponse.ok) {
      const data = await createResponse.json();
      console.log(`   Response: ${JSON.stringify(data, null, 2)}`);
    } else {
      const errorText = await createResponse.text();
      console.log(`   Error: ${errorText}`);
    }
    console.log('');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
testBookingEndpoints();
