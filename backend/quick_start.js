#!/usr/bin/env node

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

async function quickStart() {
  console.log('🚀 Guze Backend Quick Start');
  console.log('============================\n');

  try {
    // Check if .env file exists
    const envPath = path.join(process.cwd(), '.env');
    if (!fs.existsSync(envPath)) {
      console.log('📝 Creating .env file...');
      const envContent = `# Database Configuration
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=guze
MYSQL_PORT=3306

# JWT Secret
JWT_SECRET=your-secret-key-change-this-in-production

# Server Configuration
PORT=5000

# Email — cPanel SSL/TLS (info@guzekustomz.com)
EMAIL_HOST=guzekustomz.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=info@guzekustomz.com
EMAIL_PASSWORD=your-mailbox-password
IMAP_HOST=guzekustomz.com
IMAP_PORT=993
IMAP_SECURE=true
MAIL_FROM=info@guzekustomz.com
ADMIN_EMAIL=guzekustomz@gmail.com
ADMIN_LOGIN_VERIFY_EMAIL=rhemankunda@gmail.com`;

      fs.writeFileSync(envPath, envContent);
      console.log('✅ .env file created');
    } else {
      console.log('✅ .env file already exists');
    }

    // Test database connection
    console.log('\n🔍 Testing database connection...');
    try {
      await execAsync('node test_connection.js');
      console.log('✅ Database connection successful');
    } catch (error) {
      console.log('❌ Database connection failed');
      console.log('\n🔧 Setting up database...');
      
      try {
        await execAsync('node setup_database.js');
        console.log('✅ Database setup completed');
      } catch (setupError) {
        console.error('❌ Database setup failed:', setupError.message);
        console.log('\n📖 Please check the DATABASE_SETUP_GUIDE.md for manual setup instructions');
        return;
      }
    }

    // Check if node_modules exists
    if (!fs.existsSync('node_modules')) {
      console.log('\n📦 Installing dependencies...');
      await execAsync('npm install');
      console.log('✅ Dependencies installed');
    } else {
      console.log('✅ Dependencies already installed');
    }

    console.log('\n🎉 Setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Make sure MySQL is running on your system');
    console.log('2. Update your .env file with correct database credentials');
    console.log('3. Start the server: npm start');
    console.log('4. Test the API: curl http://localhost:5000/health');
    console.log('\n📖 For detailed setup instructions, see DATABASE_SETUP_GUIDE.md');

  } catch (error) {
    console.error('❌ Quick start failed:', error.message);
    console.log('\n🔧 Manual setup required. Please check DATABASE_SETUP_GUIDE.md');
  }
}

quickStart();
