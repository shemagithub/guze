import crypto from 'crypto';
import { pool } from '../index.js';
import { sendReviewInviteEmail } from '../services/emailService.js';
import { assertAdminRequest } from '../utils/authUser.js';

function resolveAuthUserId(user) {
  if (!user) return null;
  return user.id ?? user.ID ?? null;
}

function sanitizeReviewComment(raw) {
  const text = String(raw || '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, 600);
  return text || null;
}

function storefrontBaseUrl() {
  const raw =
    process.env.STOREFRONT_URL ||
    process.env.FRONTEND_URL ||
    'https://guzekustomz.com';
  return String(raw).replace(/\/$/, '');
}

function buildInviteUrl(token) {
  return `${storefrontBaseUrl()}/review/${encodeURIComponent(token)}`;
}

function generateToken() {
  return crypto.randomBytes(24).toString('hex');
}

/** Allow guest (no-account) reviews by making user_id nullable. */
async function ensureGuestRatingsSupport() {
  try {
    const [col] = await pool.query(
      `SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'product_ratings'
         AND COLUMN_NAME = 'user_id'
       LIMIT 1`
    );
    if (col[0]?.IS_NULLABLE === 'NO') {
      await pool.query('ALTER TABLE product_ratings MODIFY user_id INT NULL');
    }
  } catch (e) {
    console.warn('product_ratings user_id nullable migration:', e.message);
  }

  try {
    const [cols] = await pool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'product_ratings'
         AND COLUMN_NAME = 'source'`
    );
    if (!cols.length) {
      await pool.query(
        `ALTER TABLE product_ratings
         ADD COLUMN source VARCHAR(32) NULL DEFAULT 'user' AFTER reviewer_name`
      );
    }
  } catch (e) {
    if (e.code !== 'ER_DUP_FIELDNAME') {
      console.warn('product_ratings source column migration:', e.message);
    }
  }
}

async function ensureReviewRequestsTable() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS review_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      token VARCHAR(64) NOT NULL,
      recipient_name VARCHAR(120) NULL,
      recipient_email VARCHAR(255) NULL,
      personal_message TEXT NULL,
      product_id INT NULL,
      custom_title VARCHAR(255) NULL,
      status ENUM('pending','completed','expired','revoked') NOT NULL DEFAULT 'pending',
      created_by INT NULL,
      rating_id INT NULL,
      expires_at DATETIME NULL,
      completed_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_review_request_token (token),
      INDEX idx_review_request_status (status),
      INDEX idx_review_request_email (recipient_email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
  );
  await ensureGuestRatingsSupport();
}

function mapRequestRow(row, { includeToken = false } = {}) {
  if (!row) return null;
  const status = resolveStatus(row);
  const out = {
    id: row.id,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    personalMessage: row.personal_message,
    productId: row.product_id,
    productTitle: row.product_title || null,
    customTitle: row.custom_title,
    status,
    ratingId: row.rating_id,
    expiresAt: row.expires_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    inviteUrl: buildInviteUrl(row.token),
  };
  if (includeToken) out.token = row.token;
  return out;
}

function resolveStatus(row) {
  if (!row) return 'pending';
  if (row.status === 'completed' || row.status === 'revoked') return row.status;
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return 'expired';
  return row.status || 'pending';
}

async function getRequestByToken(token) {
  const [rows] = await pool.query(
    `SELECT rr.*, p.title AS product_title
     FROM review_requests rr
     LEFT JOIN products p ON p.id = rr.product_id
     WHERE rr.token = ?
     LIMIT 1`,
    [token]
  );
  return rows[0] || null;
}

/** Admin: create invite link (optionally email it). */
export async function createReviewRequest(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }

    await ensureReviewRequestsTable();

    const recipientName = String(req.body?.recipientName || '').trim().slice(0, 120);
    const recipientEmail = String(req.body?.recipientEmail || '')
      .trim()
      .toLowerCase()
      .slice(0, 255);
    const personalMessage = String(req.body?.personalMessage || '').trim().slice(0, 1000);
    const customTitle = String(req.body?.customTitle || '').trim().slice(0, 255);
    const rawProductId = req.body?.productId;
    const productId = rawProductId ? parseInt(String(rawProductId), 10) : null;
    const sendEmail = Boolean(req.body?.sendEmail);
    const expiresInDays = Math.min(
      90,
      Math.max(1, parseInt(String(req.body?.expiresInDays ?? '30'), 10) || 30)
    );

    if (recipientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (sendEmail && !recipientEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email is required when “Send invite email” is enabled.',
      });
    }

    if (productId) {
      const [products] = await pool.query('SELECT id, title FROM products WHERE id = ? LIMIT 1', [
        productId,
      ]);
      if (!products.length) {
        return res.status(404).json({ success: false, message: 'Selected product was not found.' });
      }
    }

    const token = generateToken();
    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
    const createdBy = resolveAuthUserId(req.user);

    const [result] = await pool.query(
      `INSERT INTO review_requests
         (token, recipient_name, recipient_email, personal_message, product_id, custom_title,
          status, created_by, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [
        token,
        recipientName || null,
        recipientEmail || null,
        personalMessage || null,
        productId || null,
        productId ? null : customTitle || null,
        createdBy,
        expiresAt,
      ]
    );

    const inviteUrl = buildInviteUrl(token);
    let emailSent = false;
    let emailError = null;

    if (sendEmail && recipientEmail) {
      try {
        await sendReviewInviteEmail({
          to: recipientEmail,
          recipientName: recipientName || 'there',
          personalMessage,
          inviteUrl,
          expiresAt,
          productTitle: customTitle || undefined,
        });
        emailSent = true;
      } catch (err) {
        emailError = err.message || 'Failed to send email';
        console.error('Review invite email failed:', err.message);
      }
    }

    const [rows] = await pool.query(
      `SELECT rr.*, p.title AS product_title
       FROM review_requests rr
       LEFT JOIN products p ON p.id = rr.product_id
       WHERE rr.id = ?
       LIMIT 1`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: emailSent
        ? 'Invite created and email sent.'
        : 'Invite link created. Copy and share it with your customer.',
      request: mapRequestRow(rows[0], { includeToken: true }),
      inviteUrl,
      emailSent,
      emailError,
    });
  } catch (err) {
    console.error('createReviewRequest error:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to create invite.' });
  }
}

/** Admin: list invites. */
export async function listReviewRequests(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }
    await ensureReviewRequestsTable();

    const status = String(req.query?.status || '').trim().toLowerCase();
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query?.limit || '50'), 10) || 50));

    let sql = `SELECT rr.*, p.title AS product_title
               FROM review_requests rr
               LEFT JOIN products p ON p.id = rr.product_id`;
    const params = [];
    if (['pending', 'completed', 'expired', 'revoked'].includes(status)) {
      if (status === 'expired') {
        sql += ` WHERE rr.status = 'pending' AND rr.expires_at IS NOT NULL AND rr.expires_at < NOW()`;
      } else if (status === 'pending') {
        sql += ` WHERE rr.status = 'pending' AND (rr.expires_at IS NULL OR rr.expires_at >= NOW())`;
      } else {
        sql += ` WHERE rr.status = ?`;
        params.push(status);
      }
    }
    sql += ` ORDER BY rr.created_at DESC LIMIT ?`;
    params.push(limit);

    const [rows] = await pool.query(sql, params);

    // Auto-mark expired rows for clarity (best-effort)
    const expiredIds = rows
      .filter((r) => r.status === 'pending' && r.expires_at && new Date(r.expires_at) < new Date())
      .map((r) => r.id);
    if (expiredIds.length) {
      await pool.query(
        `UPDATE review_requests SET status = 'expired' WHERE id IN (?) AND status = 'pending'`,
        [expiredIds]
      );
    }

    res.json({
      success: true,
      requests: rows.map((r) => mapRequestRow(r)),
    });
  } catch (err) {
    console.error('listReviewRequests error:', err);
    res.status(500).json({ success: false, message: 'Failed to load invites.' });
  }
}

/** Admin: revoke a pending invite. */
export async function revokeReviewRequest(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }
    await ensureReviewRequestsTable();
    const id = parseInt(String(req.params.id), 10);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid invite id.' });

    const [result] = await pool.query(
      `UPDATE review_requests SET status = 'revoked'
       WHERE id = ? AND status = 'pending'`,
      [id]
    );
    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Pending invite not found (it may already be used or revoked).',
      });
    }
    res.json({ success: true, message: 'Invite revoked.' });
  } catch (err) {
    console.error('revokeReviewRequest error:', err);
    res.status(500).json({ success: false, message: 'Failed to revoke invite.' });
  }
}

/** Admin: resend invite email. */
export async function resendReviewRequestEmail(req, res) {
  try {
    if (!(await assertAdminRequest(req))) {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }
    await ensureReviewRequestsTable();
    const id = parseInt(String(req.params.id), 10);
    const [rows] = await pool.query(
      `SELECT rr.*, p.title AS product_title
       FROM review_requests rr
       LEFT JOIN products p ON p.id = rr.product_id
       WHERE rr.id = ? LIMIT 1`,
      [id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ success: false, message: 'Invite not found.' });

    const status = resolveStatus(row);
    if (status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot email an invite with status “${status}”.`,
      });
    }
    if (!row.recipient_email) {
      return res.status(400).json({
        success: false,
        message: 'This invite has no email. Copy the link and share it manually.',
      });
    }

    const inviteUrl = buildInviteUrl(row.token);
    await sendReviewInviteEmail({
      to: row.recipient_email,
      recipientName: row.recipient_name || 'there',
      personalMessage: row.personal_message || '',
      inviteUrl,
      expiresAt: row.expires_at,
      productTitle: row.product_title || row.custom_title || undefined,
    });

    res.json({ success: true, message: 'Invite email resent.', inviteUrl });
  } catch (err) {
    console.error('resendReviewRequestEmail error:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to resend email.' });
  }
}

/** Public: load invite form context by token. */
export async function getPublicReviewInvite(req, res) {
  try {
    await ensureReviewRequestsTable();
    const token = String(req.params.token || '').trim();
    if (!token || token.length < 16) {
      return res.status(404).json({ success: false, message: 'This review link is invalid.' });
    }

    const row = await getRequestByToken(token);
    if (!row) {
      return res.status(404).json({ success: false, message: 'This review link is invalid or was removed.' });
    }

    const status = resolveStatus(row);
    if (status === 'revoked') {
      return res.status(410).json({
        success: false,
        status,
        message: 'This review invite was cancelled. Please contact GUZE if you still want to leave feedback.',
      });
    }
    if (status === 'expired') {
      return res.status(410).json({
        success: false,
        status,
        message: 'This review invite has expired. Ask GUZE for a fresh link.',
      });
    }
    if (status === 'completed') {
      return res.json({
        success: true,
        status: 'completed',
        message: 'Thanks — your review was already submitted.',
        invite: {
          recipientName: row.recipient_name,
          personalMessage: null,
          productTitle: row.product_title || row.custom_title || null,
          alreadySubmitted: true,
        },
      });
    }

    res.json({
      success: true,
      status: 'pending',
      invite: {
        recipientName: row.recipient_name,
        personalMessage: row.personal_message,
        productTitle: row.product_title || row.custom_title || null,
        productId: row.product_id,
        expiresAt: row.expires_at,
        alreadySubmitted: false,
      },
    });
  } catch (err) {
    console.error('getPublicReviewInvite error:', err);
    res.status(500).json({ success: false, message: 'Could not load this review invite.' });
  }
}

/** Public: submit review via invite token (no account required). */
export async function submitPublicReviewInvite(req, res) {
  try {
    await ensureReviewRequestsTable();
    const token = String(req.params.token || '').trim();
    if (!token || token.length < 16) {
      return res.status(404).json({ success: false, message: 'This review link is invalid.' });
    }

    const row = await getRequestByToken(token);
    if (!row) {
      return res.status(404).json({ success: false, message: 'This review link is invalid or was removed.' });
    }

    const status = resolveStatus(row);
    if (status === 'completed') {
      return res.status(409).json({
        success: false,
        status,
        message: 'This review was already submitted. Thank you!',
      });
    }
    if (status === 'revoked' || status === 'expired') {
      return res.status(410).json({
        success: false,
        status,
        message:
          status === 'expired'
            ? 'This invite has expired. Please ask for a new link.'
            : 'This invite was cancelled.',
      });
    }

    const reviewerName = String(req.body?.reviewerName || row.recipient_name || '')
      .trim()
      .slice(0, 120);
    const value = Math.max(1, Math.min(5, parseInt(String(req.body?.rating), 10) || 0));
    const comment = sanitizeReviewComment(req.body?.comment);
    const reviewImage = req.file?.filename || null;

    if (!reviewerName) {
      return res.status(400).json({ success: false, message: 'Please enter your name.' });
    }
    if (!value) {
      return res.status(400).json({ success: false, message: 'Please choose a star rating (1–5).' });
    }
    if (!comment) {
      return res.status(400).json({
        success: false,
        message: 'Please write a short review so we know what you loved.',
      });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Re-check lock under transaction
      const [locked] = await connection.query(
        `SELECT * FROM review_requests WHERE token = ? FOR UPDATE`,
        [token]
      );
      const current = locked[0];
      if (!current || current.status !== 'pending') {
        await connection.rollback();
        return res.status(409).json({
          success: false,
          message: 'This invite is no longer available.',
        });
      }
      if (current.expires_at && new Date(current.expires_at) < new Date()) {
        await connection.query(`UPDATE review_requests SET status = 'expired' WHERE id = ?`, [
          current.id,
        ]);
        await connection.commit();
        return res.status(410).json({
          success: false,
          message: 'This invite has expired. Please ask for a new link.',
        });
      }

      const [insertResult] = await connection.query(
        `INSERT INTO product_ratings
           (user_id, product_id, rating, comment, review_image, custom_title, reviewer_name, source)
         VALUES (NULL, ?, ?, ?, ?, ?, ?, 'invite')`,
        [
          current.product_id || null,
          value,
          comment,
          reviewImage,
          current.product_id ? null : current.custom_title || 'Customer review',
          reviewerName,
        ]
      );

      await connection.query(
        `UPDATE review_requests
         SET status = 'completed', rating_id = ?, completed_at = NOW()
         WHERE id = ?`,
        [insertResult.insertId, current.id]
      );

      await connection.commit();

      res.status(201).json({
        success: true,
        message: 'Thank you! Your review was submitted successfully.',
        ratingId: insertResult.insertId,
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error('submitPublicReviewInvite error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit review. Please try again.' });
  }
}
