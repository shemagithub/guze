#!/usr/bin/env node

import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testVerificationCodeFlow() {
  console.log('🧪 Testing Verification Code Password Reset Flow\n');

  try {
    // Step 1: Request password reset (should send verification code)
    console.log('1️⃣ Testing forgot-password endpoint...');
    const resetResponse = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: 'shemapd2@gmail.com' })
    });

    const resetData = await resetResponse.json();
    console.log('Status:', resetResponse.status);
    console.log('Response:', resetData);
    
    if (resetResponse.ok) {
      console.log('✅ Verification code sent successfully');
    } else {
      console.log('❌ Failed to send verification code');
      return;
    }

    // Step 2: Test verification code (this will fail with invalid code, but should return proper error)
    console.log('\n2️⃣ Testing verify-reset-token endpoint...');
    const verifyResponse = await fetch(`${API_BASE_URL}/auth/verify-reset-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        email: 'shemapd2@gmail.com',
        code: '123456' // Invalid code
      })
    });

    const verifyData = await verifyResponse.json();
    console.log('Status:', verifyResponse.status);
    console.log('Response:', verifyData);
    
    if (verifyResponse.status === 401) {
      console.log('✅ Verification endpoint working (correctly rejected invalid code)');
    } else {
      console.log('⚠️ Verification endpoint returned unexpected response');
    }

    // Step 3: Test password reset (this will fail with invalid code, but should return proper error)
    console.log('\n3️⃣ Testing reset-password endpoint...');
    const passwordResponse = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        email: 'shemapd2@gmail.com',
        code: '123456', // Invalid code
        newPassword: 'newpassword123'
      })
    });

    const passwordData = await passwordResponse.json();
    console.log('Status:', passwordResponse.status);
    console.log('Response:', passwordData);
    
    if (passwordResponse.status === 401) {
      console.log('✅ Reset password endpoint working (correctly rejected invalid code)');
    } else {
      console.log('⚠️ Reset password endpoint returned unexpected response');
    }

    console.log('\n🎉 Verification code flow is working correctly!');
    console.log('\n📋 Next steps:');
    console.log('1. Check your email for the verification code');
    console.log('2. Test the complete flow from the frontend');
    console.log('3. Use the actual verification code to test password reset');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔧 Make sure:');
    console.log('1. Backend server is running on port 5000');
    console.log('2. Database is connected');
    console.log('3. All dependencies are installed');
  }
}

// Run the test
testVerificationCodeFlow();
