import { pool } from '../index.js';

/**
 * Unified transactions list: store orders + client custom-order payments.
 * Custom rows only appear once a quote exists and payment is in play
 * (awaiting_payment / paid / failed).
 */
export const listTransactions = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const status = (req.query.status || '').trim();
    const sourceFilter = (req.query.source || req.query.type || '').trim().toLowerCase();
    const dateFrom = (req.query.dateFrom || '').trim();
    const dateTo = (req.query.dateTo || '').trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize || '10'), 10) || 10));
    const offset = (page - 1) * pageSize;

    const includeStore = !sourceFilter || sourceFilter === 'all' || sourceFilter === 'store';
    const includeCustom =
      !sourceFilter || sourceFilter === 'all' || sourceFilter === 'custom';

    const unionParts = [];
    const unionParams = [];

    if (includeStore) {
      unionParts.push(`
        SELECT
          o.id AS id,
          o.order_number AS reference,
          'store' AS source,
          o.user_id AS user_id,
          o.status AS order_status,
          o.payment_status AS payment_status,
          o.payment_method AS payment_method,
          o.total AS total_amount,
          COALESCE(NULLIF(o.currency, ''), 'RWF') AS currency,
          TRIM(CONCAT(COALESCE(o.customer_first_name, ''), ' ', COALESCE(o.customer_last_name, ''))) AS customer_name,
          o.customer_email AS customer_email,
          o.customer_phone AS customer_phone,
          o.created_at AS created_at
        FROM orders o
      `);
    }

    if (includeCustom) {
      unionParts.push(`
        SELECT
          co.id AS id,
          CONCAT('CO-', co.id) AS reference,
          'custom' AS source,
          co.user_id AS user_id,
          co.status AS order_status,
          CASE co.payment_status
            WHEN 'awaiting_payment' THEN 'pending'
            ELSE co.payment_status
          END AS payment_status,
          (
            SELECT pt.payment_method
            FROM payment_transactions pt
            WHERE pt.custom_order_id = co.id
            ORDER BY pt.created_at DESC
            LIMIT 1
          ) AS payment_method,
          co.quoted_price AS total_amount,
          COALESCE(NULLIF(co.currency, ''), 'RWF') AS currency,
          co.names AS customer_name,
          co.email AS customer_email,
          co.phone AS customer_phone,
          COALESCE(co.paid_at, co.quoted_at, co.updated_at, co.created_at) AS created_at
        FROM custom_orders co
        WHERE co.payment_status IN ('awaiting_payment', 'paid', 'failed')
          AND co.quoted_price IS NOT NULL
      `);
    }

    if (!unionParts.length) {
      return res.json({ success: true, page, pageSize, total: 0, items: [] });
    }

    const unionSql = unionParts.join(' UNION ALL ');

    let outerWhere = 'WHERE 1=1';
    const outerParams = [];

    if (q) {
      const term = `%${q}%`;
      // Support searching "CO-12" / "co 12" / bare id / email / name
      outerWhere += ` AND (
        t.reference LIKE ?
        OR t.payment_status LIKE ?
        OR t.customer_name LIKE ?
        OR t.customer_email LIKE ?
        OR t.customer_phone LIKE ?
        OR CAST(t.id AS CHAR) LIKE ?
        OR (t.source = 'custom' AND CONCAT('CO-', t.id) LIKE ?)
      )`;
      outerParams.push(term, term, term, term, term, term, term);
    }

    if (status && status.toLowerCase() !== 'all') {
      outerWhere += ' AND t.payment_status = ?';
      outerParams.push(status);
    }

    if (dateFrom) {
      outerWhere += ' AND t.created_at >= ?';
      outerParams.push(dateFrom);
    }

    if (dateTo) {
      // Inclusive end date if only YYYY-MM-DD is provided
      const end = /^\d{4}-\d{2}-\d{2}$/.test(dateTo) ? `${dateTo} 23:59:59` : dateTo;
      outerWhere += ' AND t.created_at <= ?';
      outerParams.push(end);
    }

    const fromUnion = `FROM (${unionSql}) t ${outerWhere}`;

    let total = 0;
    let rows = [];

    try {
      const [countRows] = await pool.query(
        `SELECT COUNT(*) AS cnt ${fromUnion}`,
        [...unionParams, ...outerParams]
      );
      total = Number(countRows[0]?.cnt || 0);

      const [sel] = await pool.query(
        `SELECT
           t.id,
           t.reference AS order_number,
           t.source,
           t.user_id,
           t.order_status AS status,
           t.payment_status,
           t.payment_method,
           t.total_amount,
           t.total_amount AS total,
           t.currency,
           t.customer_name,
           t.customer_email,
           t.customer_phone,
           t.created_at
         ${fromUnion}
         ORDER BY t.created_at DESC
         LIMIT ? OFFSET ?`,
        [...unionParams, ...outerParams, pageSize, offset]
      );
      rows = sel;
    } catch (err) {
      // Fallback: custom_orders / payment_transactions may be missing — store only
      if (
        err &&
        (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR') &&
        includeStore
      ) {
        console.warn('listTransactions union failed, falling back to orders only:', err.message);
        return listStoreOrdersOnly(req, res, { q, status, dateFrom, dateTo, page, pageSize, offset });
      }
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

async function listStoreOrdersOnly(req, res, { q, status, dateFrom, dateTo, page, pageSize, offset }) {
  let where = 'WHERE 1=1';
  const params = [];
  if (q) {
    where += ' AND (order_number LIKE ? OR payment_status LIKE ? OR CAST(id AS CHAR) LIKE ? OR customer_email LIKE ? OR CONCAT(COALESCE(customer_first_name,\'\'), \' \', COALESCE(customer_last_name,\'\')) LIKE ?)';
    const term = `%${q}%`;
    params.push(term, term, term, term, term);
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
    const end = /^\d{4}-\d{2}-\d{2}$/.test(dateTo) ? `${dateTo} 23:59:59` : dateTo;
    where += ' AND created_at <= ?';
    params.push(end);
  }

  try {
    const [countRows] = await pool.query(`SELECT COUNT(*) as cnt FROM orders ${where}`, params);
    const total = countRows[0]?.cnt || 0;
    const [sel] = await pool.query(
      `SELECT id, order_number, user_id, status, payment_status, payment_method, total, currency, created_at,
              TRIM(CONCAT(COALESCE(customer_first_name, ''), ' ', COALESCE(customer_last_name, ''))) AS customer_name,
              customer_email, customer_phone
       FROM orders
       ${where}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    const items = sel.map((row) => ({
      ...row,
      source: 'store',
      total_amount: row.total,
    }));
    return res.json({ success: true, page, pageSize, total, items });
  } catch (err) {
    if (err && (err.code === 'ER_NO_SUCH_TABLE' || err.code === 'ER_BAD_FIELD_ERROR')) {
      return res.json({ success: true, page, pageSize, total: 0, items: [] });
    }
    throw err;
  }
}
