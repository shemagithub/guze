import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

async function addVerificationColumns() {
  let connection;
  
  try {
    console.log('🔧 Adding verification columns to users table...');
    
    // Connect to database
    connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'guze',
      port: process.env.MYSQL_PORT || 3306
    });

    console.log('✅ Connected to database');

    // Add verification columns
    const alterQueries = [
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT FALSE',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code VARCHAR(6) NULL',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code_expires_at TIMESTAMP NULL',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_token VARCHAR(255) NULL',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_expires_at TIMESTAMP NULL',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMP NULL'
    ];

    for (const query of alterQueries) {
      try {
        await connection.execute(query);
        console.log(`✅ Executed: ${query}`);
      } catch (error) {
        if (error.code === 'ER_DUP_FIELDNAME') {
          console.log(`⚠️  Column already exists: ${query}`);
        } else {
          console.error(`❌ Error: ${error.message}`);
        }
      }
    }

    // Add indexes
    const indexQueries = [
      'CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified)',
      'CREATE INDEX IF NOT EXISTS idx_users_verification_code ON users(verification_code)',
      'CREATE INDEX IF NOT EXISTS idx_users_reset_password_token ON users(reset_password_token)'
    ];

    for (const query of indexQueries) {
      try {
        await connection.execute(query);
        console.log(`✅ Executed: ${query}`);
      } catch (error) {
        if (error.code === 'ER_DUP_KEYNAME') {
          console.log(`⚠️  Index already exists: ${query}`);
        } else {
          console.error(`❌ Error: ${error.message}`);
        }
      }
    }

    // Show table structure
    console.log('\n📊 Current users table structure:');
    const [columns] = await connection.execute('DESCRIBE users');
    columns.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });

    console.log('\n🎉 Verification columns added successfully!');

  } catch (error) {
    console.error('❌ Error adding verification columns:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the script
addVerificationColumns();
