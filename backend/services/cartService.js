import { pool } from '../db.js';

async function columnExists(table, column) {
  try {
    const [rows] = await pool.query(`SHOW COLUMNS FROM \`${table}\` LIKE ?`, [column]);
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

async function tableExists(table) {
  try {
    const [rows] = await pool.query(
      `SELECT 1 FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? LIMIT 1`,
      [table]
    );
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

async function indexExists(table, indexName) {
  try {
    const [rows] = await pool.query(`SHOW INDEX FROM \`${table}\` WHERE Key_name = ?`, [indexName]);
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

async function tryAlter(sql) {
  try {
    await pool.query(sql);
    return true;
  } catch (err) {
    console.warn('cart schema alter skipped:', err.message);
    return false;
  }
}

let productTitleColumn = null;

export async function getProductTitleColumn() {
  if (productTitleColumn) return productTitleColumn;
  if (await columnExists('products', 'title')) productTitleColumn = 'title';
  else if (await columnExists('products', 'name')) productTitleColumn = 'name';
  else productTitleColumn = 'title';
  return productTitleColumn;
}

export async function ensureCartTable() {
  // Create minimal table without FKs (cPanel MySQL often rejects FK create).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      product_id INT NOT NULL,
      quantity INT NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_cart_user_product (user_id, product_id),
      INDEX idx_cart_user_id (user_id),
      INDEX idx_cart_product_id (product_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  if (!(await tableExists('cart_items'))) {
    throw new Error('cart_items table could not be created');
  }

  // Soft-upgrade older tables — never fail the request if ALTER is denied.
  if (!(await columnExists('cart_items', 'quantity'))) {
    await tryAlter('ALTER TABLE cart_items ADD COLUMN quantity INT NOT NULL DEFAULT 1');
  }
  if (!(await columnExists('cart_items', 'created_at'))) {
    await tryAlter(
      'ALTER TABLE cart_items ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP'
    );
  }
  if (!(await columnExists('cart_items', 'updated_at'))) {
    await tryAlter(
      'ALTER TABLE cart_items ADD COLUMN updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
    );
  }
  if (!(await indexExists('cart_items', 'uniq_cart_user_product'))) {
    await tryAlter(
      'ALTER TABLE cart_items ADD UNIQUE KEY uniq_cart_user_product (user_id, product_id)'
    );
  }

  // Drop FKs that block inserts when users/products PK names differ.
  try {
    const [fks] = await pool.query(
      `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'cart_items'
         AND CONSTRAINT_TYPE = 'FOREIGN KEY'`
    );
    for (const row of fks || []) {
      const name = row.CONSTRAINT_NAME;
      if (name) await tryAlter(`ALTER TABLE cart_items DROP FOREIGN KEY \`${name}\``);
    }
  } catch (err) {
    console.warn('cart FK cleanup skipped:', err.message);
  }
}

let cartTableReady = null;

export function ensureCartReady() {
  if (!cartTableReady) {
    cartTableReady = ensureCartTable().catch((err) => {
      cartTableReady = null;
      throw err;
    });
  }
  return cartTableReady;
}

export async function productExists(productId) {
  const [rows] = await pool.query('SELECT id FROM products WHERE id = ? LIMIT 1', [productId]);
  return rows.length > 0;
}
