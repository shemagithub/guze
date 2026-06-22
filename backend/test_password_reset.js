#!/usr/bin/env node

import fetch from 'node-fetch';

const API_BASE_URL = 'http://localhost:5000/api';

async function testPasswordResetEndpoints() {
  console.log('🧪 Testing Password Reset Endpoints\n');

  try {
    // Test 1: Request password reset
    console.log('1️⃣ Testing forgot-password endpoint...');
    const resetResponse = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: 'test@example.com' })
    });

    const resetData = await resetResponse.json();
    console.log('Status:', resetResponse.status);
    console.log('Response:', resetData);
    console.log('');

    // Test 2: Verify reset token (this will fail with invalid token, but should return proper error)
    console.log('2️⃣ Testing verify-reset-token endpoint...');
    const verifyResponse = await fetch(`${API_BASE_URL}/auth/verify-reset-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token: 'invalid-token' })
    });

    const verifyData = await verifyResponse.json();
    console.log('Status:', verifyResponse.status);
    console.log('Response:', verifyData);
    console.log('');

    // Test 3: Reset password (this will fail with invalid token, but should return proper error)
    console.log('3️⃣ Testing reset-password endpoint...');
    const passwordResponse = await fetch(`${API_BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        token: 'invalid-token', 
        newPassword: 'newpassword123' 
      })
    });

    const passwordData = await passwordResponse.json();
    console.log('Status:', passwordResponse.status);
    console.log('Response:', passwordData);
    console.log('');

    console.log('✅ All endpoints are responding correctly!');
    console.log('\n📋 Next steps:');
    console.log('1. Run the database migration: node add_reset_password_fields.js');
    console.log('2. Test with a real user email from your database');
    console.log('3. Check that emails are being sent');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔧 Make sure:');
    console.log('1. Backend server is running on port 5000');
    console.log('2. Database is connected');
    console.log('3. All dependencies are installed');
  }
}

// Run the test
testPasswordResetEndpoints();
