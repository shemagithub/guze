import { pool } from '../db.js';

export async function ensureDeliveryFeesTable() {
  const createSql = `
    CREATE TABLE IF NOT EXISTS delivery_fees (
      id INT AUTO_INCREMENT PRIMARY KEY,
      country_code VARCHAR(2) NULL,
      country_name VARCHAR(100) NOT NULL,
      fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      min_order_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      free_shipping_min DECIMAL(10, 2) NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_country_name (country_name),
      INDEX idx_country_code (country_code),
      INDEX idx_active (is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `;
  await pool.query(createSql);

  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM delivery_fees');
  if (Number(rows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT INTO delivery_fees (country_code, country_name, fee, min_order_amount, free_shipping_min, is_active)
       VALUES
         ('RW', 'Rwanda', 2000.00, 0.00, 100000.00, TRUE),
         ('UG', 'Uganda', 15000.00, 0.00, NULL, TRUE),
         ('KE', 'Kenya', 20000.00, 0.00, NULL, TRUE),
         ('TZ', 'Tanzania', 18000.00, 0.00, NULL, TRUE),
         ('US', 'United States', 50000.00, 0.00, 200000.00, TRUE),
         ('GB', 'United Kingdom', 45000.00, 0.00, 200000.00, TRUE)`
    );
  }
}

function normalizeCountryInput({ country, countryCode }) {
  const name = String(country || '').trim();
  const code = String(countryCode || '').trim().toUpperCase();
  return { name, code };
}

/**
 * Resolve delivery fee for a country and order subtotal.
 * Picks the active tier with the highest min_order_amount that the subtotal satisfies.
 */
export async function resolveDeliveryFee({ country, countryCode, subtotal = 0 }) {
  const { name, code } = normalizeCountryInput({ country, countryCode });
  const orderSubtotal = Math.max(0, Number(subtotal) || 0);

  if (!name && !code) {
    return { fee: 0, matched: false, tier: null };
  }

  let rows = [];
  if (code) {
    const [byCode] = await pool.query(
      `SELECT * FROM delivery_fees
       WHERE is_active = TRUE AND UPPER(country_code) = ?
       ORDER BY min_order_amount DESC`,
      [code]
    );
    rows = byCode;
  }

  if (rows.length === 0 && name) {
    const [byName] = await pool.query(
      `SELECT * FROM delivery_fees
       WHERE is_active = TRUE AND LOWER(country_name) = LOWER(?)
       ORDER BY min_order_amount DESC`,
      [name]
    );
    rows = byName;
  }

  if (rows.length === 0) {
    return { fee: 0, matched: false, tier: null };
  }

  const tier =
    rows.find((row) => orderSubtotal >= Number(row.min_order_amount || 0)) || rows[rows.length - 1];

  const freeMin = tier.free_shipping_min != null ? Number(tier.free_shipping_min) : null;
  const baseFee = Number(tier.fee) || 0;
  const fee = freeMin != null && orderSubtotal >= freeMin ? 0 : baseFee;

  return {
    fee: Math.round(fee * 100) / 100,
    matched: true,
    tier: {
      id: tier.id,
      country_code: tier.country_code,
      country_name: tier.country_name,
      fee: baseFee,
      min_order_amount: Number(tier.min_order_amount) || 0,
      free_shipping_min: freeMin,
    },
  };
}

export async function listDeliveryFees({ activeOnly = false } = {}) {
  const where = activeOnly ? 'WHERE is_active = TRUE' : '';
  const [rows] = await pool.query(
    `SELECT * FROM delivery_fees ${where} ORDER BY country_name ASC, min_order_amount ASC`
  );
  return rows;
}
