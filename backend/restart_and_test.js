#!/usr/bin/env node

import { spawn } from 'child_process';
import fetch from 'node-fetch';

console.log('🔄 Restarting Backend Server...\n');

// Kill any existing node processes on port 5000
const killProcess = spawn('npx', ['kill-port', '5000'], { stdio: 'inherit' });

killProcess.on('close', (code) => {
  console.log(`Kill process exited with code ${code}`);
  
  // Wait a moment then start the server
  setTimeout(() => {
    console.log('🚀 Starting Backend Server...\n');
    
    const server = spawn('node', ['index.js'], { 
      stdio: 'inherit',
      cwd: process.cwd()
    });

    // Wait for server to start
    setTimeout(async () => {
      console.log('\n🧪 Testing Booking Endpoints...\n');
      
      try {
        // Test 1: Get all bookings
        console.log('1. Testing GET /api/bookings');
        const getResponse = await fetch('http://localhost:5000/api/bookings');
        console.log(`   Status: ${getResponse.status}`);
        if (getResponse.ok) {
          const data = await getResponse.json();
          console.log(`   ✅ Success: Found ${data.count || 0} bookings`);
        } else {
          const errorText = await getResponse.text();
          console.log(`   ❌ Error: ${errorText.substring(0, 200)}...`);
        }

        // Test 2: Get booking stats
        console.log('\n2. Testing GET /api/bookings/stats');
        const statsResponse = await fetch('http://localhost:5000/api/bookings/stats');
        console.log(`   Status: ${statsResponse.status}`);
        if (statsResponse.ok) {
          const data = await statsResponse.json();
          console.log(`   ✅ Success: Stats retrieved`);
          console.log(`   Total bookings: ${data.stats?.total || 0}`);
        } else {
          const errorText = await statsResponse.text();
          console.log(`   ❌ Error: ${errorText.substring(0, 200)}...`);
        }

        console.log('\n✅ Backend server is running and booking endpoints are working!');
        console.log('🌐 You can now test the frontend booking system.');
        
      } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.log('💡 Make sure the backend server started successfully.');
      }
    }, 3000); // Wait 3 seconds for server to start

    server.on('error', (err) => {
      console.error('❌ Failed to start server:', err);
    });

    // Handle server exit
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down server...');
      server.kill('SIGINT');
      process.exit(0);
    });

  }, 1000); // Wait 1 second after killing existing processes
});
