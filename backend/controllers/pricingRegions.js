import { pool } from '../db.js';
import {
  listPricingRegions,
  resolvePricingRegion,
  applyRegionalPrice,
  detectGeoFromRequest,
  buildCurrencyPricingMap,
} from '../services/pricingRegionService.js';

export async function getPricingGeo(req, res) {
  try {
    const geo = await detectGeoFromRequest(req);
    return res.status(200).json({ success: true, data: geo });
  } catch (error) {
    console.error('Error detecting pricing geo:', error);
    return res.status(500).json({ success: false, message: 'Failed to detect location pricing' });
  }
}

export async function getPricingQuote(req, res) {
  try {
    const { country, countryCode, amount = 0 } = req.query;
    const region = await resolvePricingRegion({ country, countryCode });
    const baseAmount = Number(amount) || 0;
    const adjustedAmount = applyRegionalPrice(baseAmount, region.multiplier);
    return res.status(200).json({
      success: true,
      data: {
        base_amount: baseAmount,
        adjusted_amount: adjustedAmount,
        multiplier: region.multiplier,
        continent: region.continent,
        default_currency: region.default_currency,
        tier: region.tier,
      },
    });
  } catch (error) {
    console.error('Error quoting regional price:', error);
    return res.status(500).json({ success: false, message: 'Failed to quote regional price' });
  }
}

export async function getActivePricingRegions(req, res) {
  try {
    const regions = await listPricingRegions({ activeOnly: true });
    return res.status(200).json({ success: true, data: regions });
  } catch (error) {
    console.error('Error fetching pricing regions:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch pricing regions' });
  }
}

export async function getCurrencyPricingMap(req, res) {
  try {
    const regions = await listPricingRegions({ activeOnly: true });
    const map = buildCurrencyPricingMap(regions);
    return res.status(200).json({
      success: true,
      data: { map, regions },
    });
  } catch (error) {
    console.error('Error fetching currency pricing map:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch currency pricing map' });
  }
}

export async function getAllPricingRegions(req, res) {
  try {
    const regions = await listPricingRegions();
    return res.status(200).json({ success: true, data: regions });
  } catch (error) {
    console.error('Error fetching pricing regions:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch pricing regions' });
  }
}

export async function createPricingRegion(req, res) {
  try {
    const {
      continent,
      country_code,
      country_name,
      price_multiplier = 1,
      default_currency,
      label,
      is_active = true,
    } = req.body;

    if (!continent || price_multiplier == null) {
      return res.status(400).json({
        success: false,
        message: 'continent and price_multiplier are required',
      });
    }

    const [result] = await pool.query(
      `INSERT INTO pricing_regions
        (continent, country_code, country_name, price_multiplier, default_currency, label, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        String(continent).trim(),
        country_code ? String(country_code).trim().toUpperCase() : null,
        country_name ? String(country_name).trim() : null,
        Number(price_multiplier),
        default_currency ? String(default_currency).trim().toUpperCase() : null,
        label ? String(label).trim() : null,
        Boolean(is_active),
      ]
    );

    const [rows] = await pool.query('SELECT * FROM pricing_regions WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error creating pricing region:', error);
    return res.status(500).json({ success: false, message: 'Failed to create pricing region' });
  }
}

export async function updatePricingRegion(req, res) {
  try {
    const { id } = req.params;
    const {
      continent,
      country_code,
      country_name,
      price_multiplier,
      default_currency,
      label,
      is_active,
    } = req.body;

    const [existing] = await pool.query('SELECT id FROM pricing_regions WHERE id = ?', [id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Pricing region not found' });
    }

    await pool.query(
      `UPDATE pricing_regions SET
        continent = ?,
        country_code = ?,
        country_name = ?,
        price_multiplier = ?,
        default_currency = ?,
        label = ?,
        is_active = ?
       WHERE id = ?`,
      [
        String(continent).trim(),
        country_code ? String(country_code).trim().toUpperCase() : null,
        country_name ? String(country_name).trim() : null,
        Number(price_multiplier),
        default_currency ? String(default_currency).trim().toUpperCase() : null,
        label ? String(label).trim() : null,
        Boolean(is_active),
        id,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM pricing_regions WHERE id = ?', [id]);
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error updating pricing region:', error);
    return res.status(500).json({ success: false, message: 'Failed to update pricing region' });
  }
}

export async function deletePricingRegion(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM pricing_regions WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pricing region not found' });
    }
    return res.status(200).json({ success: true, message: 'Pricing region deleted' });
  } catch (error) {
    console.error('Error deleting pricing region:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete pricing region' });
  }
}
