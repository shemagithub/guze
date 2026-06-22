#!/usr/bin/env node

import fetch from 'node-fetch';

async function testForgotPassword() {
  try {
    console.log('🧪 Testing forgot-password endpoint...');
    
    const response = await fetch('http://localhost:5000/api/auth/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: 'shemapd2@gmail.com' })
    });

    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);
    
    const data = await response.json();
    console.log('Response:', data);
    
    if (response.ok) {
      console.log('✅ Endpoint working correctly');
    } else {
      console.log('❌ Endpoint returned error');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔧 Make sure:');
    console.log('1. Backend server is running on port 5000');
    console.log('2. Database is connected');
    console.log('3. All dependencies are installed');
  }
}

testForgotPassword();
