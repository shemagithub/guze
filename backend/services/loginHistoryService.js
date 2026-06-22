import { pool } from '../index.js';

// Log user login
export async function logUserLogin(userId, loginData = {}) {
  try {
    const {
      ipAddress = null,
      userAgent = null,
      loginMethod = 'email',
      success = true
    } = loginData;

    await pool.execute(`
      INSERT INTO login_history (user_id, ip_address, user_agent, login_method, success)
      VALUES (?, ?, ?, ?, ?)
    `, [userId, ipAddress, userAgent, loginMethod, success]);

    console.log(`Login logged for user ${userId}`);
    return { success: true };
  } catch (error) {
    console.error('Error logging user login:', error);
    return { success: false, error: error.message };
  }
}

// Get user login history
export async function getUserLoginHistory(userId, limit = 50, offset = 0) {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        id,
        login_time,
        ip_address,
        user_agent,
        login_method,
        success,
        created_at
      FROM login_history 
      WHERE user_id = ? 
      ORDER BY login_time DESC 
      LIMIT ? OFFSET ?
    `, [userId, limit, offset]);

    // Get total count for pagination
    const [countRows] = await pool.execute(`
      SELECT COUNT(*) as total 
      FROM login_history 
      WHERE user_id = ?
    `, [userId]);

    const total = countRows[0].total;

    return {
      success: true,
      logins: rows,
      total,
      hasMore: offset + rows.length < total
    };
  } catch (error) {
    console.error('Error fetching user login history:', error);
    return { success: false, error: error.message };
  }
}

// Get login statistics
export async function getLoginStatistics(userId) {
  try {
    // Total logins
    const [totalRows] = await pool.execute(`
      SELECT COUNT(*) as total_logins 
      FROM login_history 
      WHERE user_id = ? AND success = true
    `, [userId]);

    // Last login
    const [lastLoginRows] = await pool.execute(`
      SELECT login_time 
      FROM login_history 
      WHERE user_id = ? AND success = true 
      ORDER BY login_time DESC 
      LIMIT 1
    `, [userId]);

    // Logins this month
    const [monthlyRows] = await pool.execute(`
      SELECT COUNT(*) as monthly_logins 
      FROM login_history 
      WHERE user_id = ? AND success = true 
      AND login_time >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
    `, [userId]);

    // Login methods distribution
    const [methodsRows] = await pool.execute(`
      SELECT login_method, COUNT(*) as count 
      FROM login_history 
      WHERE user_id = ? AND success = true 
      GROUP BY login_method
    `, [userId]);

    return {
      success: true,
      statistics: {
        totalLogins: totalRows[0].total_logins,
        lastLogin: lastLoginRows[0]?.login_time || null,
        monthlyLogins: monthlyRows[0].monthly_logins,
        loginMethods: methodsRows.reduce((acc, row) => {
          acc[row.login_method] = row.count;
          return acc;
        }, {})
      }
    };
  } catch (error) {
    console.error('Error fetching login statistics:', error);
    return { success: false, error: error.message };
  }
}

// Clean old login history (optional - for maintenance)
export async function cleanOldLoginHistory(daysToKeep = 90) {
  try {
    const [result] = await pool.execute(`
      DELETE FROM login_history 
      WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `, [daysToKeep]);

    console.log(`Cleaned ${result.affectedRows} old login records`);
    return { success: true, deletedCount: result.affectedRows };
  } catch (error) {
    console.error('Error cleaning old login history:', error);
    return { success: false, error: error.message };
  }
}
