import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'guze',
  port: Number(process.env.MYSQL_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,
  enableKeepAlive: true,
});

console.log('Database Configuration:');
console.log('Host:', process.env.MYSQL_HOST || 'localhost');
console.log('User:', process.env.MYSQL_USER || 'root');
console.log('Database:', process.env.MYSQL_DATABASE || 'guze');
console.log('Port:', process.env.MYSQL_PORT || '3306');

export async function testDatabaseConnection(retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      console.log(`🔄 Attempting database connection (${i + 1}/${retries})...`);
      const connection = await pool.getConnection();
      console.log('✅ Database connected successfully!');
      connection.release();
      return true;
    } catch (error) {
      console.error(`❌ Database connection attempt ${i + 1} failed:`, error.message);

      if (i === retries - 1) {
        console.error('\n🔧 Database connection failed after all retries.');
        return false;
      }

      console.log('⏳ Waiting 2 seconds before retry...');
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  return false;
}
