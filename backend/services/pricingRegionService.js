import { pool } from '../db.js';

/** ISO-2 country code → continent (UN M49-style grouping). */
export const COUNTRY_CONTINENT = {
  RW: 'Africa', UG: 'Africa', KE: 'Africa', TZ: 'Africa', ET: 'Africa', NG: 'Africa',
  GH: 'Africa', ZA: 'Africa', EG: 'Africa', MA: 'Africa', SN: 'Africa', CI: 'Africa',
  CM: 'Africa', AO: 'Africa', MZ: 'Africa', ZM: 'Africa', ZW: 'Africa', BW: 'Africa',
  US: 'North America', CA: 'North America', MX: 'North America',
  GB: 'Europe', FR: 'Europe', DE: 'Europe', IT: 'Europe', ES: 'Europe', PT: 'Europe',
  NL: 'Europe', BE: 'Europe', CH: 'Europe', AT: 'Europe', IE: 'Europe', SE: 'Europe',
  NO: 'Europe', DK: 'Europe', FI: 'Europe', PL: 'Europe', CZ: 'Europe', RO: 'Europe',
  GR: 'Europe', UA: 'Europe', RU: 'Europe',
  CN: 'Asia', JP: 'Asia', IN: 'Asia', KR: 'Asia', SG: 'Asia', AE: 'Asia', SA: 'Asia',
  TH: 'Asia', VN: 'Asia', MY: 'Asia', ID: 'Asia', PH: 'Asia', PK: 'Asia', BD: 'Asia',
  TR: 'Asia', IL: 'Asia', HK: 'Asia', TW: 'Asia',
  BR: 'South America', AR: 'South America', CL: 'South America', CO: 'South America',
  PE: 'South America', VE: 'South America', EC: 'South America', UY: 'South America',
  AU: 'Oceania', NZ: 'Oceania', FJ: 'Oceania',
};

const CONTINENT_DEFAULT_CURRENCY = {
  Africa: 'RWF',
  Europe: 'EUR',
  'North America': 'USD',
  'South America': 'USD',
  Asia: 'USD',
  Oceania: 'USD',
  Antarctica: 'USD',
};

const DEFAULT_MULTIPLIER = 1;

export async function ensurePricingRegionsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pricing_regions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      continent VARCHAR(50) NOT NULL,
      country_code VARCHAR(2) NULL,
      country_name VARCHAR(100) NULL,
      price_multiplier DECIMAL(8, 3) NOT NULL DEFAULT 1.000,
      default_currency VARCHAR(3) NULL,
      label VARCHAR(150) NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_continent (continent),
      INDEX idx_country_code (country_code),
      INDEX idx_active (is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM pricing_regions');
  if (Number(rows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT INTO pricing_regions
        (continent, country_code, country_name, price_multiplier, default_currency, label, is_active)
       VALUES
         ('Africa', NULL, NULL, 1.000, 'RWF', 'Africa (default)', TRUE),
         ('Europe', NULL, NULL, 1.250, 'EUR', 'Europe (default)', TRUE),
         ('North America', NULL, NULL, 1.350, 'USD', 'North America (default)', TRUE),
         ('South America', NULL, NULL, 1.200, 'USD', 'South America (default)', TRUE),
         ('Asia', NULL, NULL, 1.150, 'USD', 'Asia (default)', TRUE),
         ('Oceania', NULL, NULL, 1.300, 'USD', 'Oceania (default)', TRUE),
         ('Africa', 'RW', 'Rwanda', 1.000, 'RWF', 'Rwanda', TRUE),
         ('Africa', 'KE', 'Kenya', 1.050, 'KES', 'Kenya', TRUE),
         ('Africa', 'UG', 'Uganda', 1.050, 'UGX', 'Uganda', TRUE),
         ('Europe', 'GB', 'United Kingdom', 1.280, 'GBP', 'United Kingdom', TRUE),
         ('North America', 'US', 'United States', 1.350, 'USD', 'United States', TRUE),
         ('North America', 'CA', 'Canada', 1.000, 'CAD', 'Canada', TRUE)`
    );
  }

  // CAD display uses Google FX (1 CAD = 1049.46 RWF) — no regional markup
  await pool.query(
    `UPDATE pricing_regions
     SET price_multiplier = 1.000, default_currency = 'CAD', updated_at = NOW()
     WHERE country_code = 'CA'`
  );
}

export function continentFromCountryCode(countryCode) {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!code) return null;
  return COUNTRY_CONTINENT[code] || null;
}

export function applyRegionalPrice(basePriceRwf, multiplier = DEFAULT_MULTIPLIER) {
  const base = Number(basePriceRwf) || 0;
  const mult = Number(multiplier) || DEFAULT_MULTIPLIER;
  return Math.round(base * mult);
}

/** Storefront currencies tied to regional pricing tiers. */
export const STOREFRONT_CURRENCIES = ['RWF', 'USD', 'CAD', 'EUR', 'GBP', 'KES', 'UGX'];

/**
 * Build currency → { multiplier, continent, label, ... } from active pricing_regions.
 * Country-specific tiers win over continent defaults for the same currency.
 */
export function buildCurrencyPricingMap(regions) {
  const map = {};
  const active = (regions || []).filter(
    (r) => r.is_active !== false && r.is_active !== 0 && r.default_currency
  );

  const sorted = [...active].sort((a, b) => {
    const aCountry = a.country_code ? 1 : 0;
    const bCountry = b.country_code ? 1 : 0;
    return bCountry - aCountry;
  });

  for (const currency of STOREFRONT_CURRENCIES) {
    const matches = sorted.filter(
      (r) => String(r.default_currency).trim().toUpperCase() === currency
    );
    const tier = matches.find((r) => r.country_code) || matches[0];
    if (tier) {
      map[currency] = {
        currency,
        multiplier: Number(tier.price_multiplier) || DEFAULT_MULTIPLIER,
        continent: tier.continent,
        label: tier.label,
        country_code: tier.country_code,
        country_name: tier.country_name,
        region_id: tier.id,
      };
    }
  }

  return map;
}

export async function resolvePricingByCurrency(currencyCode) {
  const code = String(currencyCode || '').trim().toUpperCase();
  if (!code) return null;
  const regions = await listPricingRegions({ activeOnly: true });
  const map = buildCurrencyPricingMap(regions);
  return map[code] || null;
}

/**
 * Multiplier for checkout: delivery country's tier when currency matches,
 * otherwise the selected currency's geo tier.
 */
export async function resolveOrderPricingMultiplier({ country, countryCode, currency } = {}) {
  const deliveryRegion = await resolvePricingRegion({ country, countryCode });
  const selected = String(currency || '').trim().toUpperCase();

  if (selected && selected === deliveryRegion.default_currency) {
    return {
      multiplier: deliveryRegion.multiplier,
      source: 'delivery_region',
      delivery_region: deliveryRegion,
      currency_tier: null,
    };
  }

  if (selected) {
    const currencyTier = await resolvePricingByCurrency(selected);
    if (currencyTier) {
      return {
        multiplier: currencyTier.multiplier,
        source: 'currency_tier',
        delivery_region: deliveryRegion,
        currency_tier: currencyTier,
      };
    }
  }

  return {
    multiplier: deliveryRegion.multiplier,
    source: 'delivery_region',
    delivery_region: deliveryRegion,
    currency_tier: null,
  };
}

/**
 * Resolve pricing region: country-specific tier first, then continent default.
 */
export async function resolvePricingRegion({ country, countryCode } = {}) {
  const code = String(countryCode || '').trim().toUpperCase();
  const name = String(country || '').trim();
  let continent = continentFromCountryCode(code);

  if (!continent && name) {
    const [byName] = await pool.query(
      `SELECT continent, country_code FROM pricing_regions
       WHERE is_active = TRUE AND country_name IS NOT NULL AND LOWER(country_name) = LOWER(?)
       LIMIT 1`,
      [name]
    );
    if (byName.length) {
      continent = byName[0].continent;
    }
  }

  if (!continent) {
    continent = 'Africa';
  }

  let tier = null;

  if (code) {
    const [byCode] = await pool.query(
      `SELECT * FROM pricing_regions
       WHERE is_active = TRUE AND country_code IS NOT NULL AND UPPER(country_code) = ?
       ORDER BY id ASC LIMIT 1`,
      [code]
    );
    if (byCode.length) tier = byCode[0];
  }

  if (!tier && name) {
    const [byName] = await pool.query(
      `SELECT * FROM pricing_regions
       WHERE is_active = TRUE AND country_name IS NOT NULL AND LOWER(country_name) = LOWER(?)
       ORDER BY id ASC LIMIT 1`,
      [name]
    );
    if (byName.length) tier = byName[0];
  }

  if (!tier) {
    const [byContinent] = await pool.query(
      `SELECT * FROM pricing_regions
       WHERE is_active = TRUE AND continent = ? AND country_code IS NULL
       ORDER BY id ASC LIMIT 1`,
      [continent]
    );
    if (byContinent.length) tier = byContinent[0];
  }

  const multiplier = Number(tier?.price_multiplier) || DEFAULT_MULTIPLIER;
  const defaultCurrency =
    tier?.default_currency ||
    CONTINENT_DEFAULT_CURRENCY[continent] ||
    'RWF';

  return {
    continent,
    country_code: code || tier?.country_code || null,
    country_name: name || tier?.country_name || null,
    multiplier,
    default_currency: defaultCurrency,
    tier: tier
      ? {
          id: tier.id,
          label: tier.label,
          price_multiplier: multiplier,
          default_currency: defaultCurrency,
        }
      : null,
    matched: Boolean(tier),
  };
}

export async function listPricingRegions({ activeOnly = false } = {}) {
  const where = activeOnly ? 'WHERE is_active = TRUE' : '';
  const [rows] = await pool.query(
    `SELECT * FROM pricing_regions ${where}
     ORDER BY continent ASC, country_name IS NULL DESC, country_name ASC`
  );
  return rows;
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return String(forwarded).split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (realIp) return String(realIp).trim();
  return req.socket?.remoteAddress || req.ip || null;
}

function isPrivateIp(ip) {
  if (!ip) return true;
  const normalized = ip.replace('::ffff:', '');
  return (
    normalized === '127.0.0.1' ||
    normalized === '::1' ||
    normalized.startsWith('10.') ||
    normalized.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(normalized)
  );
}

async function lookupCountryByIp(ip) {
  const providers = ip
    ? [
        `https://ipwho.is/${encodeURIComponent(ip)}`,
        `https://ipapi.co/${encodeURIComponent(ip)}/country_code/`,
      ]
    : [];

  for (const url of providers) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) continue;

      if (url.includes('ipwho.is')) {
        const data = await res.json();
        if (data?.success && data?.country_code) {
          return String(data.country_code).toUpperCase();
        }
      } else {
        const text = (await res.text()).trim();
        if (text && text.length === 2) return text.toUpperCase();
      }
    } catch {
      /* try next */
    }
  }
  return null;
}

/**
 * Detect country from CDN/proxy headers or optional IP lookup (dev).
 */
export async function detectGeoFromRequest(req) {
  const headerCode =
    req.headers['cf-ipcountry'] ||
    req.headers['x-vercel-ip-country'] ||
    req.headers['cloudfront-viewer-country'] ||
    req.headers['x-appengine-country'] ||
    req.headers['x-country-code'] ||
    req.query.countryCode;

  let countryCode = headerCode ? String(headerCode).trim().toUpperCase() : null;
  if (countryCode === 'XX' || countryCode === 'T1') countryCode = null;

  if (!countryCode && req.query.country) {
    const region = await resolvePricingRegion({ country: req.query.country });
    countryCode = region.country_code;
  }

  let source = 'default';
  if (countryCode) {
    source = 'header';
  }

  if (!countryCode) {
    const ip = getClientIp(req);
    if (ip && !isPrivateIp(ip)) {
      countryCode = await lookupCountryByIp(ip);
      if (countryCode) source = 'server:ip';
    }
  }

  const region = await resolvePricingRegion({ countryCode });
  const regions = await listPricingRegions({ activeOnly: true });
  const currency_map = buildCurrencyPricingMap(regions);

  return {
    detected: Boolean(countryCode),
    country_code: countryCode,
    source,
    currency_map,
    ...region,
  };
}
