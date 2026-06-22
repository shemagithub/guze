#!/usr/bin/env node

import fetch from 'node-fetch';

async function testPasswordResetFix() {
  try {
    console.log('🧪 Testing Password Reset Fix\n');
    
    // Test the forgot-password endpoint
    console.log('1️⃣ Testing forgot-password endpoint...');
    const response = await fetch('http://localhost:5000/api/auth/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: 'shemapd2@gmail.com' })
    });

    const data = await response.json();
    
    console.log('Status:', response.status);
    console.log('Response:', data);
    
    if (response.ok) {
      console.log('✅ Password reset endpoint is working!');
      console.log('🎉 The 500 error has been fixed!');
    } else if (response.status === 404) {
      console.log('❌ User not found - this is expected if the email doesn\'t exist in database');
    } else {
      console.log('⚠️ Endpoint returned error:', data);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔧 Make sure:');
    console.log('1. Backend server is running on port 5000');
    console.log('2. Database is connected');
    console.log('3. All dependencies are installed');
  }
}

testPasswordResetFix();
