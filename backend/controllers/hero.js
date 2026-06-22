import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', 'heroImage');

function ensureUploadDir() {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
}

export async function listHeroes(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM hero_sections ORDER BY created_at DESC');
    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error('Error listing heroes:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch hero sections' });
  }
}

export async function getHeroById(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM hero_sections WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Not found' });
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('Error getting hero:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch hero' });
  }
}

export async function createHero(req, res) {
  try {
    ensureUploadDir();
    const { title, description, imageTitle } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title is required' });
    const { files, titles } = collectFilesAndTitles(req);
    const images = files.map((f, idx) => ({ file: f.filename, title: titles[idx] || '' }));
    const [result] = await pool.query(
      'INSERT INTO hero_sections (title, description, image_title, images) VALUES (?, ?, ?, ?)',
      [title, description || null, imageTitle || null, JSON.stringify(images)]
    );
    const [rows] = await pool.query('SELECT * FROM hero_sections WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, message: 'Hero created', data: rows[0] });
  } catch (err) {
    console.error('Error creating hero:', err);
    return res.status(500).json({ success: false, message: 'Failed to create hero' });
  }
}

export async function updateHero(req, res) {
  try {
    ensureUploadDir();
    const { id } = req.params;
    const { title, description, imageTitle, keepImages } = req.body;
    const [existingRows] = await pool.query('SELECT * FROM hero_sections WHERE id = ?', [id]);
    if (existingRows.length === 0) return res.status(404).json({ success: false, message: 'Not found' });
    const current = existingRows[0];
    const currentImagesRaw = Array.isArray(tryParseJSON(current.images)) ? tryParseJSON(current.images) : [];
    const currentImages = normalizeImages(currentImagesRaw);
    const keepListRaw = parseList(keepImages);
    const keepList = normalizeImages(keepListRaw);
    const collected = collectFilesAndTitles(req);
    const newImages = collected.files.map((f, idx) => ({ file: f.filename, title: collected.titles[idx] || '' }));
    const nextImages = [...keepList.filter(Boolean), ...newImages];

    await pool.query(
      'UPDATE hero_sections SET title = ?, description = ?, image_title = ?, images = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [title ?? current.title, description ?? current.description, imageTitle ?? current.image_title, JSON.stringify(nextImages), id]
    );

    // Delete any removed files from disk
    const nextFiles = new Set(nextImages.map(i => i.file));
    const removed = currentImages.filter(img => !nextFiles.has(img.file));
    removed.forEach(img => safeUnlink(path.join(uploadDir, img.file)));

    const [rows] = await pool.query('SELECT * FROM hero_sections WHERE id = ?', [id]);
    return res.status(200).json({ success: true, message: 'Hero updated', data: rows[0] });
  } catch (err) {
    console.error('Error updating hero:', err);
    return res.status(500).json({ success: false, message: 'Failed to update hero' });
  }
}

export async function deleteHero(req, res) {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query('SELECT * FROM hero_sections WHERE id = ?', [id]);
    if (existingRows.length === 0) return res.status(404).json({ success: false, message: 'Not found' });
    const current = existingRows[0];
    const imgsRaw = Array.isArray(tryParseJSON(current.images)) ? tryParseJSON(current.images) : [];
    const imgs = normalizeImages(imgsRaw);
    await pool.query('DELETE FROM hero_sections WHERE id = ?', [id]);
    // Remove files from disk
    imgs.forEach(img => safeUnlink(path.join(uploadDir, img.file)));
    return res.status(200).json({ success: true, message: 'Hero deleted' });
  } catch (err) {
    console.error('Error deleting hero:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete hero' });
  }
}

function tryParseJSON(v) {
  try { return JSON.parse(v); } catch { return null; }
}

function parseList(v) {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
}

function safeUnlink(fp) {
  try { if (fs.existsSync(fp)) fs.unlinkSync(fp); } catch {}
}

function normalizeImages(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map(it => {
    if (typeof it === 'string') return { file: it, title: '' };
    if (it && typeof it === 'object') return { file: it.file || it.filename || '', title: it.title || '' };
    return null;
  }).filter(Boolean);
}

function parseTitlesArrayFromFields(req) {
  const titles = [];
  for (let i = 1; i <= 5; i++) {
    const v = req.body[`imagetitle${i}`];
    titles.push(v || '');
  }
  return titles.filter(Boolean);
}

function collectFilesAndTitles(req) {
  // Gather files from image1..image5 and heroImages[] fallback
  const files = [];
  for (let i = 1; i <= 5; i++) {
    const field = req.files && req.files[`image${i}`];
    if (field && field[0]) files.push(field[0]);
  }
  if (Array.isArray(req.files)) {
    // unlikely when using fields, but support legacy upload.array flow
    req.files.forEach(f => files.push(f));
  } else if (req.files && req.files.heroImages) {
    req.files.heroImages.forEach(f => files.push(f));
  }
  const titles = parseTitlesArrayFromFields(req);
  // Align length
  while (titles.length < files.length) titles.push('');
  return { files, titles };
}


