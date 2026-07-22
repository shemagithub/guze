import { pool } from '../index.js';

export const listTransactions = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const status = (req.query.status || '').trim();
    const dateFrom = (req.query.dateFrom || '').trim();
    const dateTo = (req.query.dateTo || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize || '10'), 10) || 10));
    const offset = (page - 1) * pageSize;

    let where = 'WHERE 1=1';
    const params = [];
    if (q) {
      where += ' AND (order_number LIKE ? OR payment_status LIKE ? OR CAST(id AS CHAR) LIKE ?)';
      const term = `%${q}%`;
      params.push(term, term, `%${q}%`);
    }
    if (status && status.toLowerCase() !== 'all') {
      where += ' AND payment_status = ?';
      params.push(status);
    }
    if (dateFrom) {
      where += ' AND created_at >= ?';
      params.push(dateFrom);
    }
    if (dateTo) {
      where += ' AND created_at <= ?';
      params.push(dateTo);
    }

    let total = 0;
    try {
      const [countRows] = await pool.query(`SELECT COUNT(*) as cnt FROM orders ${where}`, params);
      total = countRows[0]?.cnt || 0;
    } catch (err) {
      if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR')) {
        return res.json({ success: true, page, pageSize, total: 0, items: [] });
      }
      throw err;
    }

    let rows = [];
    try {
      const [sel] = await pool.query(
        `SELECT id, order_number, user_id, status, payment_status, payment_method, total, currency, created_at
         FROM orders
         ${where}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      rows = sel.map((row) => ({
        ...row,
        total_amount: row.total,
      }));
    } catch (err) {
      if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR')) {
        return res.json({ success: true, page, pageSize, total: 0, items: [] });
      }
      throw err;
    }

    return res.json({ success: true, page, pageSize, total, items: rows });
  } catch (error) {
    console.error('listTransactions error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch transactions' });
  }
};
