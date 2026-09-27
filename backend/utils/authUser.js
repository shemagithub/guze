import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { getJwtSecret } from '../loadEnv.js';

export function resolveAuthUserId(user) {
  if (!user) return null;

  const candidates = [user.id, user.ID, user.userId, user.Name];
  for (const value of candidates) {
    if (value == null || value === '') continue;
    const asNumber = Number(value);
    // Prefer real numeric primary keys (avoid using display Name strings).
    if (Number.isFinite(asNumber) && String(value).trim() !== '' && /^\d+$/.test(String(value).trim())) {
      return asNumber;
    }
  }

  // Last resort: first defined candidate (legacy Name-as-id schemas).
  for (const value of candidates) {
    if (value != null && value !== '') return value;
  }
  return null;
}

export function resolveUserRole(user) {
  if (!user) return '';
  return String(
    user.role ?? user.Role ?? user.user_role ?? user.USER_ROLE ?? ''
  )
    .trim()
    .toLowerCase();
}

export function isAdminRoleValue(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'staff';
}

export function normalizeUserRecord(user) {
  if (!user) return user;
  const id = resolveAuthUserId(user);
  if (id != null) {
    user.id = id;
  }
  const role = resolveUserRole(user);
  if (role) {
    user.role = role;
  }
  if (user.name == null && user.Name != null) {
    user.name = user.Name;
  }
  if (user.email == null && user.Email != null) {
    user.email = user.Email;
  }
  if (user.status == null && user.Status != null) {
    user.status = String(user.Status).toLowerCase();
  }
  return user;
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const trimmed = header.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^Bearer\s+(.+)$/i);
  const token = (match ? match[1] : trimmed).trim();
  if (!token || token === 'null' || token === 'undefined') return null;
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) return null;
  return token;
}

/**
 * Ensure req.user is populated from Authorization Bearer JWT when middleware was skipped.
 * Safe to call repeatedly.
 */
export async function ensureRequestUser(req) {
  if (req.user && (req.user.id || req.user.ID || req.user.Name)) {
    req.user = normalizeUserRecord(req.user);
    return req.user;
  }

  const token = extractBearerToken(req);
  if (!token) return null;

  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
  if (!decoded?.userId) return null;

  let [users] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [decoded.userId]);
  if (!users.length) {
    [users] = await pool.query('SELECT * FROM users WHERE Name = ? LIMIT 1', [decoded.userId]);
  }
  if (!users.length) return null;

  const user = normalizeUserRecord(users[0]);
  // Prefer JWT role claim if DB role missing
  if (!resolveUserRole(user) && decoded.role) {
    user.role = String(decoded.role).trim().toLowerCase();
  }
  req.user = user;
  return user;
}

export function isAdminUser(req) {
  if (isAdminRoleValue(resolveUserRole(req?.user))) return true;
  // Last resort: JWT claim without DB round-trip
  try {
    const token = extractBearerToken(req);
    if (!token) return false;
    const decoded = jwt.verify(token, getJwtSecret());
    return isAdminRoleValue(decoded?.role);
  } catch {
    return false;
  }
}

/** Async admin check that also hydrates req.user when middleware was missing. */
export async function assertAdminRequest(req) {
  await ensureRequestUser(req);
  return isAdminUser(req);
}
