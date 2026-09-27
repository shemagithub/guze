import { pool } from '../index.js';
import fs from 'fs';
import path from 'path';
import { assertAdminRequest, isAdminUser as sharedIsAdminUser } from '../utils/authUser.js';

const PRODUCT_STATUSES = ['available', 'sold'];
const PRODUCT_REORDER_VALUES = ['on', 'off'];

function normalizeProductStatus(value) {
  const status = String(value || 'available').trim().toLowerCase();
  return status === 'sold' ? 'sold' : 'available';
}

function normalizeProductReorder(value) {
  const reorder = String(value ?? 'on').trim().toLowerCase();
  return reorder === 'off' ? 'off' : 'on';
}

async function ensureProductStatusColumn() {
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM products LIKE 'status'");
    if (!Array.isArray(cols) || cols.length === 0) {
      await pool.query(
        "ALTER TABLE products ADD COLUMN status ENUM('available', 'sold') NOT NULL DEFAULT 'available' AFTER discount_price"
      );
    }
  } catch (err) {
    console.error('Error ensuring products.status column:', err);
  }
}

async function ensureProductReorderColumn() {
  try {
    const [cols] = await pool.query("SHOW COLUMNS FROM products LIKE 'reorder'");
    if (!Array.isArray(cols) || cols.length === 0) {
      await pool.query(
        "ALTER TABLE products ADD COLUMN reorder ENUM('on', 'off') NOT NULL DEFAULT 'on' AFTER status"
      );
    }
  } catch (err) {
    console.error('Error ensuring products.reorder column:', err);
  }
}

async function ensureProductColumns() {
  await ensureProductStatusColumn();
  await ensureProductReorderColumn();
}

// Helper function to delete old images when updating
async function deleteOldImages(productId) {
  try {
    const [rows] = await pool.query(
      'SELECT frontimage, image1, image2, image3, image4 FROM products WHERE id = ?',
      [productId]
    );
    
    if (rows.length > 0) {
      const product = rows[0];
      const imageFields = ['frontimage', 'image1', 'image2', 'image3', 'image4'];
      
      for (const field of imageFields) {
        if (product[field]) {
          const imagePath = path.join('productImage', product[field]);
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }
        }
      }
    }
  } catch (err) {
    console.error('Error deleting old images:', err);
  }
}

export async function createProduct(req, res) {
  try {
    await ensureProductColumns();

    const {
      title,
      details,
      material,
      size,
      washable,
      price,
      discount_price,
      status,
      reorder,
    } = req.body;

    if (!title || !price) {
      return res.status(400).json({ error: 'Title and price are required fields.' });
    }

    const productStatus = normalizeProductStatus(status);
    const productReorder = normalizeProductReorder(reorder);

    // Handle multiple image uploads
    const frontimage = req.files?.frontimage ? req.files.frontimage[0].filename : null;
    const image1 = req.files?.image1 ? req.files.image1[0].filename : null;
    const image2 = req.files?.image2 ? req.files.image2[0].filename : null;
    const image3 = req.files?.image3 ? req.files.image3[0].filename : null;
    const image4 = req.files?.image4 ? req.files.image4[0].filename : null;

    const [result] = await pool.query(
      `INSERT INTO products (title, details, material, size, washable, price, discount_price, status, reorder, frontimage, image1, image2, image3, image4) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, details, material, size, washable, price, discount_price, productStatus, productReorder, frontimage, image1, image2, image3, image4]
    );

    res.status(201).json({
      id: result.insertId,
      title,
      details,
      material,
      size,
      washable,
      price,
      discount_price,
      status: productStatus,
      reorder: productReorder,
      frontimage,
      image1,
      image2,
      image3,
      image4
    });
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(500).json({ error: 'Failed to create product.' });
  }
}

export async function getProducts(req, res) {
  try {
    await ensureProductColumns();

    const { status } = req.query;
    let query = 'SELECT * FROM products';
    const params = [];

    if (status) {
      const normalized = normalizeProductStatus(status);
      query += ' WHERE status = ?';
      params.push(normalized);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Failed to fetch products.' });
  }
}

export async function getProductById(req, res) {
  try {
    await ensureProductColumns();

    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    
    res.json(rows[0]);
  } catch (err) {
    console.error('Error fetching product by ID:', err);
    res.status(500).json({ error: 'Failed to fetch product.' });
  }
}

export async function updateProduct(req, res) {
  try {
    await ensureProductColumns();

    const { id } = req.params;
    const {
      title,
      details,
      material,
      size,
      washable,
      price,
      discount_price,
      status,
      reorder,
    } = req.body;

    // Check if product exists
    const [existingProduct] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existingProduct.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    // Handle multiple image uploads
    const frontimage = req.files?.frontimage ? req.files.frontimage[0].filename : null;
    const image1 = req.files?.image1 ? req.files.image1[0].filename : null;
    const image2 = req.files?.image2 ? req.files.image2[0].filename : null;
    const image3 = req.files?.image3 ? req.files.image3[0].filename : null;
    const image4 = req.files?.image4 ? req.files.image4[0].filename : null;

    // Build update query dynamically
    let fields = [];
    let values = [];
    
    if (title) { fields.push('title = ?'); values.push(title); }
    if (details !== undefined) { fields.push('details = ?'); values.push(details); }
    if (material !== undefined) { fields.push('material = ?'); values.push(material); }
    if (size !== undefined) { fields.push('size = ?'); values.push(size); }
    if (washable !== undefined) { fields.push('washable = ?'); values.push(washable); }
    if (price) { fields.push('price = ?'); values.push(price); }
    if (discount_price !== undefined) { fields.push('discount_price = ?'); values.push(discount_price); }
    if (status !== undefined) {
      const productStatus = normalizeProductStatus(status);
      if (!PRODUCT_STATUSES.includes(productStatus)) {
        return res.status(400).json({ error: 'Status must be available or sold.' });
      }
      fields.push('status = ?');
      values.push(productStatus);
    }
    if (reorder !== undefined) {
      const productReorder = normalizeProductReorder(reorder);
      if (!PRODUCT_REORDER_VALUES.includes(productReorder)) {
        return res.status(400).json({ error: 'Reorder must be on or off.' });
      }
      fields.push('reorder = ?');
      values.push(productReorder);
    }
    if (frontimage) { fields.push('frontimage = ?'); values.push(frontimage); }
    if (image1) { fields.push('image1 = ?'); values.push(image1); }
    if (image2) { fields.push('image2 = ?'); values.push(image2); }
    if (image3) { fields.push('image3 = ?'); values.push(image3); }
    if (image4) { fields.push('image4 = ?'); values.push(image4); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    values.push(id);
    const [result] = await pool.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json({
      message: 'Product updated successfully',
      affectedRows: result.affectedRows,
      product: rows[0] || null,
    });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
}

export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;
    
    // Check if product exists
    const [existingProduct] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existingProduct.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    // Delete associated images from filesystem
    await deleteOldImages(id);

    // Delete product from database
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    
    res.json({ message: 'Product deleted successfully', affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
}

// Search products by title or material
export async function searchProducts(req, res) {
  try {
    await ensureProductColumns();
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    const searchTerm = `%${q}%`;
    const [rows] = await pool.query(
      'SELECT * FROM products WHERE title LIKE ? OR material LIKE ? OR details LIKE ? ORDER BY created_at DESC',
      [searchTerm, searchTerm, searchTerm]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error searching products:', err);
    res.status(500).json({ error: 'Failed to search products.' });
  }
}

// Get products by price range
export async function getProductsByPriceRange(req, res) {
  try {
    await ensureProductColumns();
    const { min, max } = req.query;
    
    if (!min || !max) {
      return res.status(400).json({ error: 'Both min and max price are required.' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM products WHERE price BETWEEN ? AND ? ORDER BY price ASC',
      [parseFloat(min), parseFloat(max)]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error fetching products by price range:', err);
    res.status(500).json({ error: 'Failed to fetch products by price range.' });
  }
} 

// Ratings
async function ensureProductRatingsTable() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS product_ratings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      product_id INT NULL,
      rating TINYINT NOT NULL,
      comment TEXT NULL,
      review_image VARCHAR(255) NULL,
      custom_title VARCHAR(255) NULL,
      reviewer_name VARCHAR(120) NULL,
      source VARCHAR(32) NULL DEFAULT 'user',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_product_id (product_id),
      CONSTRAINT fk_rating_user FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
  );

  await migrateProductRatingsSchema();
}

async function migrateProductRatingsSchema() {
  const addColumn = async (name, definition) => {
    const [cols] = await pool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'product_ratings'
         AND COLUMN_NAME = ?`,
      [name]
    );
    if (!cols.length) {
      await pool.query(`ALTER TABLE product_ratings ADD COLUMN ${name} ${definition}`);
    }
  };

  try {
    await addColumn('comment', 'TEXT NULL AFTER rating');
    await addColumn('review_image', 'VARCHAR(255) NULL AFTER comment');
    await addColumn('custom_title', 'VARCHAR(255) NULL AFTER review_image');
    await addColumn('reviewer_name', 'VARCHAR(120) NULL AFTER custom_title');
  } catch (e) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.warn('product_ratings column migration:', e.message);
    }
  }

  try {
    const [col] = await pool.query(
      `SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'product_ratings'
         AND COLUMN_NAME = 'product_id'
       LIMIT 1`
    );
    if (col[0]?.IS_NULLABLE === 'NO') {
      const [fks] = await pool.query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'product_ratings'
           AND CONSTRAINT_TYPE = 'FOREIGN KEY'
           AND CONSTRAINT_NAME = 'fk_rating_product'`
      );
      if (fks.length) {
        await pool.query('ALTER TABLE product_ratings DROP FOREIGN KEY fk_rating_product');
      }
      try {
        await pool.query('ALTER TABLE product_ratings DROP INDEX uniq_user_product');
      } catch {
        // legacy installs may not have this index
      }
      await pool.query('ALTER TABLE product_ratings MODIFY product_id INT NULL');
    }

    const [fkCheck] = await pool.query(
      `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'product_ratings'
         AND CONSTRAINT_TYPE = 'FOREIGN KEY'
         AND CONSTRAINT_NAME = 'fk_rating_product'`
    );
    if (!fkCheck.length) {
      await pool.query(
        `ALTER TABLE product_ratings
         ADD CONSTRAINT fk_rating_product
         FOREIGN KEY (product_id) REFERENCES products(id)
         ON DELETE SET NULL ON UPDATE CASCADE`
      );
    }
  } catch (e) {
    console.warn('product_ratings nullable migration:', e.message);
  }
}

function isAdminUser(req) {
  return sharedIsAdminUser(req);
}

function sanitizeReviewComment(raw) {
  const text = String(raw || '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, 600);
  return text || null;
}

function firstPublicName(full) {
  const n = String(full || '').trim();
  if (!n) return 'Guze customer';
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]}.`;
}

function resolveAuthUserId(user) {
  if (!user) return null;
  return user.id ?? user.ID ?? user.Name ?? null;
}

export async function addProductRating(req, res) {
  try {
    const { id } = req.params; // product id
    const { rating, comment } = req.body || {};
    if (!id) return res.status(400).json({ error: 'Product id is required.' });
    const value = Math.max(1, Math.min(5, parseInt(rating, 10) || 0));
    if (!value) return res.status(400).json({ error: 'Valid rating (1-5) is required.' });

    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const reviewComment = sanitizeReviewComment(comment);
    await ensureProductRatingsTable();

    await pool.query(
      `INSERT INTO product_ratings (user_id, product_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         rating = VALUES(rating),
         comment = COALESCE(VALUES(comment), comment),
         updated_at = CURRENT_TIMESTAMP`,
      [userId, id, value, reviewComment]
    );

    res.status(201).json({
      message: 'Rating saved',
      productId: Number(id),
      rating: value,
      comment: reviewComment,
    });
  } catch (err) {
    console.error('Error adding product rating:', err);
    res.status(500).json({ error: 'Failed to save rating.' });
  }
}

export async function getProductAverageRating(req, res) {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ error: 'Product id is required.' });

    await ensureProductRatingsTable();

    const [rows] = await pool.query(
      `SELECT AVG(rating) AS average, COUNT(*) AS count FROM product_ratings WHERE product_id = ?`,
      [id]
    );
    const average = rows?.[0]?.average ? Math.round(rows[0].average * 10) / 10 : 0;
    const count = rows?.[0]?.count || 0;
    res.json({ average, count });
  } catch (err) {
    console.error('Error fetching product average rating:', err);
    res.status(500).json({ error: 'Failed to fetch average rating.' });
  }
}

export async function listUserRatings(req, res) {
  try {
    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    await ensureProductRatingsTable();

    const [rows] = await pool.query(
      `SELECT pr.product_id AS productId, pr.rating, pr.comment, pr.updated_at,
              p.title, p.price, p.frontimage
       FROM product_ratings pr
       JOIN products p ON p.id = pr.product_id
       WHERE pr.user_id = ?
       ORDER BY pr.updated_at DESC`,
      [userId]
    );

    res.json({ items: rows });
  } catch (err) {
    console.error('Error listing user ratings:', err);
    res.status(500).json({ error: 'Failed to fetch user ratings.' });
  }
}

/** Public homepage/store reviews — real client ratings (prefer written comments). */
export async function getPublicProductReviews(req, res) {
  try {
    await ensureProductRatingsTable();
    const limit = Math.min(24, Math.max(1, parseInt(String(req.query.limit || '12'), 10) || 12));

    const [withComments] = await pool.query(
      `SELECT pr.id, pr.rating, pr.comment, pr.review_image, pr.custom_title, pr.reviewer_name,
              pr.created_at, pr.updated_at,
              p.id AS product_id,
              COALESCE(p.title, pr.custom_title) AS product_title,
              u.name AS customer_name, u.profile_image AS profile_image
       FROM product_ratings pr
       LEFT JOIN products p ON p.id = pr.product_id
       LEFT JOIN users u ON u.id = pr.user_id
       WHERE pr.rating >= 4
         AND pr.comment IS NOT NULL
         AND TRIM(pr.comment) <> ''
       ORDER BY pr.updated_at DESC
       LIMIT ?`,
      [limit]
    );

    let rows = withComments;
    if (rows.length < 2) {
      const [starsOnly] = await pool.query(
        `SELECT pr.id, pr.rating, pr.comment, pr.review_image, pr.custom_title, pr.reviewer_name,
                pr.created_at, pr.updated_at,
                p.id AS product_id,
                COALESCE(p.title, pr.custom_title) AS product_title,
                u.name AS customer_name, u.profile_image AS profile_image
         FROM product_ratings pr
         LEFT JOIN products p ON p.id = pr.product_id
         LEFT JOIN users u ON u.id = pr.user_id
         WHERE pr.rating >= 4
         ORDER BY pr.updated_at DESC
         LIMIT ?`,
        [limit]
      );
      rows = starsOnly;
    }

    const [stats] = await pool.query(
      `SELECT AVG(rating) AS average, COUNT(*) AS count FROM product_ratings`
    );

    const reviews = rows.map((r) => {
      const comment = String(r.comment || '').trim();
      const displayName = firstPublicName(r.reviewer_name || r.customer_name);
      return {
        id: r.id,
        rating: Number(r.rating) || 0,
        comment: comment || null,
        text:
          comment ||
          `Rated ${r.product_title || 'Guze'} ${Number(r.rating) || 0}/5`,
        name: displayName,
        profileImage: r.profile_image || null,
        reviewImage: r.review_image || null,
        productTitle: r.product_title || null,
        productId: r.product_id,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });

    res.json({
      success: true,
      average: stats?.[0]?.average ? Math.round(Number(stats[0].average) * 10) / 10 : 0,
      count: Number(stats?.[0]?.count || 0),
      reviews,
    });
  } catch (err) {
    console.error('Error fetching public product reviews:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch reviews.' });
  }
}

// Get all product ratings with product and user information (for admin)
export async function getAllProductRatings(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    await ensureProductRatingsTable();

    const [rows] = await pool.query(
      `SELECT pr.id, pr.user_id, pr.product_id, pr.rating, pr.comment,
              pr.review_image, pr.custom_title, pr.reviewer_name,
              pr.created_at, pr.updated_at,
              p.title, p.price, p.frontimage, p.material, p.size,
              u.name, u.email, u.profile_image
       FROM product_ratings pr
       LEFT JOIN products p ON p.id = pr.product_id
       LEFT JOIN users u ON u.id = pr.user_id
       ORDER BY pr.created_at DESC`
    );

    res.json({ ratings: rows });
  } catch (err) {
    console.error('Error fetching all product ratings:', err);
    res.status(500).json({ error: 'Failed to fetch product ratings.' });
  }
}

// Delete a product rating (for admin)
export async function deleteProductRating(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const { id } = req.params;
    
    // Check if rating exists
    const [existingRating] = await pool.query(
      'SELECT * FROM product_ratings WHERE id = ?',
      [id]
    );

    if (existingRating.length === 0) {
      return res.status(404).json({ error: 'Rating not found.' });
    }

    // Delete rating
    const [result] = await pool.query(
      'DELETE FROM product_ratings WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Rating not found.' });
    }

    res.json({
      message: 'Rating deleted successfully',
      deletedRating: existingRating[0]
    });

  } catch (err) {
    console.error('Error deleting product rating:', err);
    res.status(500).json({ error: 'Failed to delete rating.' });
  }
}

export async function createAdminReview(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const userId = resolveAuthUserId(req.user);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const rawProductId = req.body?.productId;
    const productId = rawProductId ? parseInt(String(rawProductId), 10) : null;
    const customTitle = String(req.body?.customTitle || '').trim().slice(0, 255);
    const reviewerName = String(req.body?.reviewerName || req.user?.name || req.user?.Name || '').trim().slice(0, 120);
    const value = Math.max(1, Math.min(5, parseInt(req.body?.rating, 10) || 0));
    const reviewComment = sanitizeReviewComment(req.body?.comment);
    const reviewImage = req.file?.filename || null;

    if (!value) return res.status(400).json({ error: 'Valid rating (1-5) is required.' });
    if (!productId && !customTitle && !reviewImage) {
      return res.status(400).json({
        error: 'Add a custom title, upload a review image, or link a catalog product.',
      });
    }

    if (productId) {
      const [products] = await pool.query('SELECT id FROM products WHERE id = ? LIMIT 1', [productId]);
      if (!products.length) {
        return res.status(404).json({ error: 'Selected product was not found.' });
      }
    }

    await ensureProductRatingsTable();

    const [result] = await pool.query(
      `INSERT INTO product_ratings
         (user_id, product_id, rating, comment, review_image, custom_title, reviewer_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        productId || null,
        value,
        reviewComment,
        reviewImage,
        productId ? null : customTitle || null,
        reviewerName || null,
      ]
    );

    res.status(201).json({
      message: 'Review created',
      id: result.insertId,
      rating: value,
    });
  } catch (err) {
    console.error('Error creating admin review:', err);
    res.status(500).json({ error: 'Failed to create review.' });
  }
}

export async function updateAdminReview(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM product_ratings WHERE id = ? LIMIT 1', [id]);
    if (!existingRows.length) {
      return res.status(404).json({ error: 'Review not found.' });
    }
    const existing = existingRows[0];

    const rawProductId = req.body?.productId;
    const hasProductId = rawProductId !== undefined && rawProductId !== null && String(rawProductId).trim() !== '';
    const productId = hasProductId ? parseInt(String(rawProductId), 10) : null;
    const customTitle = String(req.body?.customTitle ?? existing.custom_title ?? '').trim().slice(0, 255);
    const reviewerName = String(req.body?.reviewerName ?? existing.reviewer_name ?? '').trim().slice(0, 120);
    const value = Math.max(1, Math.min(5, parseInt(req.body?.rating ?? existing.rating, 10) || 0));
    const reviewComment = sanitizeReviewComment(req.body?.comment ?? existing.comment);
    const reviewImage = req.file?.filename || existing.review_image || null;

    if (!value) return res.status(400).json({ error: 'Valid rating (1-5) is required.' });

    if (productId) {
      const [products] = await pool.query('SELECT id FROM products WHERE id = ? LIMIT 1', [productId]);
      if (!products.length) {
        return res.status(404).json({ error: 'Selected product was not found.' });
      }
    }

    await ensureProductRatingsTable();

    await pool.query(
      `UPDATE product_ratings
       SET product_id = ?, rating = ?, comment = ?, review_image = ?, custom_title = ?, reviewer_name = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        productId,
        value,
        reviewComment,
        reviewImage,
        productId ? null : customTitle || null,
        reviewerName || null,
        id,
      ]
    );

    res.json({ message: 'Review updated', id: Number(id), rating: value });
  } catch (err) {
    console.error('Error updating admin review:', err);
    res.status(500).json({ error: 'Failed to update review.' });
  }
}