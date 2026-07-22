import { pool } from '../index.js';
import fs from 'fs';
import path from 'path';
import {
  formatGalleryItem,
  parsePrintFieldsFromBody,
} from '../services/galleryPrintService.js';

async function deleteOldGalleryImages(galleryId) {
  try {
    const [rows] = await pool.query(
      'SELECT frontimage, image1, image2, image3, image4 FROM gallery WHERE id = ?',
      [galleryId]
    );

    if (rows.length > 0) {
      const gallery = rows[0];
      const imageFields = ['frontimage', 'image1', 'image2', 'image3', 'image4'];

      for (const field of imageFields) {
        if (gallery[field]) {
          const imagePath = path.join('galleryImage', gallery[field]);
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }
        }
      }
    }
  } catch (err) {
    console.error('Error deleting old gallery images:', err);
  }
}

export async function createGalleryItem(req, res) {
  try {
    const { title, description, medium_description, artist, price } = req.body;

    if (!title || price == null || price === '') {
      return res.status(400).json({ error: 'Title and price are required fields.' });
    }

    const printFields = parsePrintFieldsFromBody(req.body);

    const frontimage = req.files?.frontimage ? req.files.frontimage[0].filename : null;
    const image1 = req.files?.image1 ? req.files.image1[0].filename : null;
    const image2 = req.files?.image2 ? req.files.image2[0].filename : null;
    const image3 = req.files?.image3 ? req.files.image3[0].filename : null;
    const image4 = req.files?.image4 ? req.files.image4[0].filename : null;

    const [result] = await pool.query(
      `INSERT INTO gallery (
        title, description, medium_description, artist, price,
        frontimage, image1, image2, image3, image4,
        print_available, print_disclaimer, print_framed_extra_rwf,
        print_canvas_extra_rwf, print_sizes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        description || null,
        medium_description || null,
        artist || null,
        price,
        frontimage,
        image1,
        image2,
        image3,
        image4,
        printFields.print_available ? 1 : 0,
        printFields.print_disclaimer,
        printFields.print_framed_extra_rwf,
        printFields.print_canvas_extra_rwf,
        printFields.print_sizes,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM gallery WHERE id = ?', [result.insertId]);
    res.status(201).json(formatGalleryItem(rows[0]));
  } catch (err) {
    console.error('Error creating gallery item:', err);
    res.status(500).json({ error: 'Failed to create gallery item.' });
  }
}

export async function getGalleryItems(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM gallery ORDER BY created_at DESC');
    res.json(rows.map(formatGalleryItem));
  } catch (err) {
    console.error('Error fetching gallery items:', err);
    res.status(500).json({ error: 'Failed to fetch gallery items.' });
  }
}

export async function getGalleryItemById(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM gallery WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }

    res.json(formatGalleryItem(rows[0]));
  } catch (err) {
    console.error('Error fetching gallery item by ID:', err);
    res.status(500).json({ error: 'Failed to fetch gallery item.' });
  }
}

export async function updateGalleryItem(req, res) {
  try {
    const { id } = req.params;
    const { title, description, medium_description, artist, price } = req.body;

    const [existingItem] = await pool.query('SELECT * FROM gallery WHERE id = ?', [id]);
    if (existingItem.length === 0) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }

    const printFields = parsePrintFieldsFromBody(req.body);

    const frontimage = req.files?.frontimage ? req.files.frontimage[0].filename : null;
    const image1 = req.files?.image1 ? req.files.image1[0].filename : null;
    const image2 = req.files?.image2 ? req.files.image2[0].filename : null;
    const image3 = req.files?.image3 ? req.files.image3[0].filename : null;
    const image4 = req.files?.image4 ? req.files.image4[0].filename : null;

    const fields = [];
    const values = [];

    if (title) {
      fields.push('title = ?');
      values.push(title);
    }
    if (description !== undefined) {
      fields.push('description = ?');
      values.push(description);
    }
    if (medium_description !== undefined) {
      fields.push('medium_description = ?');
      values.push(medium_description);
    }
    if (artist !== undefined) {
      fields.push('artist = ?');
      values.push(artist);
    }
    if (price !== undefined && price !== '') {
      fields.push('price = ?');
      values.push(price);
    }
    if (frontimage) {
      fields.push('frontimage = ?');
      values.push(frontimage);
    }
    if (image1) {
      fields.push('image1 = ?');
      values.push(image1);
    }
    if (image2) {
      fields.push('image2 = ?');
      values.push(image2);
    }
    if (image3) {
      fields.push('image3 = ?');
      values.push(image3);
    }
    if (image4) {
      fields.push('image4 = ?');
      values.push(image4);
    }

    fields.push('print_available = ?');
    values.push(printFields.print_available ? 1 : 0);
    fields.push('print_disclaimer = ?');
    values.push(printFields.print_disclaimer);
    fields.push('print_framed_extra_rwf = ?');
    values.push(printFields.print_framed_extra_rwf);
    fields.push('print_canvas_extra_rwf = ?');
    values.push(printFields.print_canvas_extra_rwf);
    fields.push('print_sizes = ?');
    values.push(printFields.print_sizes);

    values.push(id);
    await pool.query(`UPDATE gallery SET ${fields.join(', ')} WHERE id = ?`, values);

    const [rows] = await pool.query('SELECT * FROM gallery WHERE id = ?', [id]);
    res.json(formatGalleryItem(rows[0]));
  } catch (err) {
    console.error('Error updating gallery item:', err);
    res.status(500).json({ error: 'Failed to update gallery item.' });
  }
}

export async function deleteGalleryItem(req, res) {
  try {
    const { id } = req.params;

    const [existingItem] = await pool.query('SELECT * FROM gallery WHERE id = ?', [id]);
    if (existingItem.length === 0) {
      return res.status(404).json({ error: 'Gallery item not found.' });
    }

    await deleteOldGalleryImages(id);

    const [result] = await pool.query('DELETE FROM gallery WHERE id = ?', [id]);

    res.json({ message: 'Gallery item deleted successfully', affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Error deleting gallery item:', err);
    res.status(500).json({ error: 'Failed to delete gallery item.' });
  }
}

export async function searchGalleryItems(req, res) {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ error: 'Search query is required.' });
    }

    const searchTerm = `%${q}%`;
    const [rows] = await pool.query(
      'SELECT * FROM gallery WHERE title LIKE ? OR artist LIKE ? OR description LIKE ? OR medium_description LIKE ? ORDER BY created_at DESC',
      [searchTerm, searchTerm, searchTerm, searchTerm]
    );

    res.json(rows.map(formatGalleryItem));
  } catch (err) {
    console.error('Error searching gallery items:', err);
    res.status(500).json({ error: 'Failed to search gallery items.' });
  }
}

export async function getGalleryItemsByArtist(req, res) {
  try {
    const { artist } = req.params;
    const [rows] = await pool.query(
      'SELECT * FROM gallery WHERE artist = ? ORDER BY created_at DESC',
      [artist]
    );

    res.json(rows.map(formatGalleryItem));
  } catch (err) {
    console.error('Error fetching gallery items by artist:', err);
    res.status(500).json({ error: 'Failed to fetch gallery items by artist.' });
  }
}

export async function getGalleryItemsByPriceRange(req, res) {
  try {
    const { min, max } = req.query;

    if (!min || !max) {
      return res.status(400).json({ error: 'Both min and max price are required.' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM gallery WHERE price BETWEEN ? AND ? ORDER BY price ASC',
      [parseFloat(min), parseFloat(max)]
    );

    res.json(rows.map(formatGalleryItem));
  } catch (err) {
    console.error('Error fetching gallery items by price range:', err);
    res.status(500).json({ error: 'Failed to fetch gallery items by price range.' });
  }
}
