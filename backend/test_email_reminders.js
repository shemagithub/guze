import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testEmailReminders() {
  console.log('🧪 Testing Email Reminder System...\n');

  try {
    // Test 1: Check reminder service status
    console.log('1. Testing GET /api/bookings/reminder-status');
    const statusResponse = await fetch(`${API_BASE_URL}/bookings/reminder-status`);
    console.log(`   Status: ${statusResponse.status}`);
    if (statusResponse.ok) {
      const data = await statusResponse.json();
      console.log(`   Response:`, JSON.stringify(data, null, 2));
    } else {
      const errorText = await statusResponse.text();
      console.log(`   Error: ${errorText}`);
    }
    console.log('');

    // Test 2: Create a test booking for today
    console.log('2. Creating test booking for today...');
    const today = new Date().toISOString().split('T')[0];
    const currentTime = new Date();
    const testTime = `${currentTime.getHours().toString().padStart(2, '0')}:${(currentTime.getMinutes() + 1).toString().padStart(2, '0')}`;
    
    const testBooking = {
      service: 'Haircut & Styling',
      number_of_people: 1,
      booking_date: today,
      booking_time: testTime,
      first_name: 'Test',
      last_name: 'User',
      phone: '123-456-7890',
      email: 'test@example.com',
      notes: 'Test booking for email reminder'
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
      console.log(`   ✅ Test booking created successfully!`);
      console.log(`   Booking ID: ${data.booking.id}`);
      console.log(`   Booking Time: ${data.booking.booking_time}`);
      
      // Test 3: Send test reminder
      console.log('\n3. Testing POST /api/bookings/:id/send-test-reminder');
      const reminderResponse = await fetch(`${API_BASE_URL}/bookings/${data.booking.id}/send-test-reminder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log(`   Status: ${reminderResponse.status}`);
      if (reminderResponse.ok) {
        const reminderData = await reminderResponse.json();
        console.log(`   ✅ Test reminder sent successfully!`);
        console.log(`   Response:`, JSON.stringify(reminderData, null, 2));
      } else {
        const errorText = await reminderResponse.text();
        console.log(`   ❌ Error: ${errorText}`);
      }
      
    } else {
      const errorText = await createResponse.text();
      console.log(`   ❌ Error creating test booking: ${errorText}`);
    }
    console.log('');

    // Test 4: Trigger manual reminder check
    console.log('4. Testing POST /api/bookings/trigger-reminder-check');
    const triggerResponse = await fetch(`${API_BASE_URL}/bookings/trigger-reminder-check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`   Status: ${triggerResponse.status}`);
    if (triggerResponse.ok) {
      const data = await triggerResponse.json();
      console.log(`   ✅ Reminder check triggered successfully!`);
      console.log(`   Response:`, JSON.stringify(data, null, 2));
    } else {
      const errorText = await triggerResponse.text();
      console.log(`   ❌ Error: ${errorText}`);
    }
    console.log('');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run the tests
testEmailReminders();
