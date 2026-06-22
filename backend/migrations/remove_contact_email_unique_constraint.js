import { pool } from '../index.js';

/**
 * Migration: Remove unique constraint on contacts.email
 * This allows multiple contact entries with the same email address
 */
async function removeContactEmailUniqueConstraint() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    console.log('🔄 Removing unique constraint on contacts.email...');
    
    // Check if the constraint exists
    const [indexes] = await connection.query(`
      SELECT INDEX_NAME 
      FROM INFORMATION_SCHEMA.STATISTICS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'contacts' 
      AND INDEX_NAME = 'uniq_contact_email'
    `);
    
    if (indexes.length > 0) {
      await connection.query('ALTER TABLE contacts DROP INDEX uniq_contact_email');
      console.log('✅ Successfully removed unique constraint on contacts.email');
    } else {
      console.log('ℹ️ Unique constraint does not exist (already removed or never existed)');
    }
    
  } catch (err) {
    console.error('❌ Error removing unique constraint:', err.message);
    throw err;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

// Run migration if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  removeContactEmailUniqueConstraint()
    .then(() => {
      console.log('✅ Migration completed');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Migration failed:', err);
      process.exit(1);
    });
}

export default removeContactEmailUniqueConstraint;

