import { pool } from '../db.js';

export const DEFAULT_PRINT_DISCLAIMER =
  "Please understand that you're buying a copy of the artwork, not the original painting.";

export const LEGACY_USD_TO_RWF = 1300;

export const DEFAULT_PRINT_SIZES = [
  { id: 'standard', label: 'Standard', price_rwf: 50000, enabled: true },
  { id: 'medium', label: 'Medium', price_rwf: 75000, enabled: true },
  { id: 'large', label: 'Large', price_rwf: 140000, enabled: true },
  { id: 'xlarge', label: 'Extra large', price_rwf: 180000, enabled: true },
];

export const DEFAULT_PRINT_EXTRAS = {
  framed_extra_rwf: 40000,
  canvas_extra_rwf: 80000,
};

function parseJson(value, fallback) {
  if (value == null || value === '') return fallback;
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return fallback;
  }
}

function resolveSizePriceRwf(row) {
  if (row.price_rwf != null && row.price_rwf !== '') {
    return Math.max(0, Number(row.price_rwf) || 0);
  }
  if (row.price_usd != null && row.price_usd !== '') {
    return Math.max(0, Math.round(Number(row.price_usd) * LEGACY_USD_TO_RWF));
  }
  if (row.price != null && row.price !== '') {
    return Math.max(0, Number(row.price) || 0);
  }
  return 0;
}

function normalizePrintSizes(raw) {
  const parsed = parseJson(raw, DEFAULT_PRINT_SIZES);
  if (!Array.isArray(parsed)) return DEFAULT_PRINT_SIZES;

  const sizes = parsed
    .map((row, index) => {
      const price_rwf = resolveSizePriceRwf(row);
      const id = String(row.id || `size-${index + 1}`).trim();
      const label = String(row.label || `Size ${index + 1}`).trim();
      return {
        id,
        label,
        price_rwf,
        enabled: row.enabled !== false && row.enabled !== 'false',
      };
    })
    .filter((row) => row.id && row.label);

  return sizes.length > 0 ? sizes : DEFAULT_PRINT_SIZES;
}

function resolveExtraRwf(rwfValue, usdColumnValue, defaultRwf) {
  if (rwfValue != null && rwfValue !== '') {
    return Math.max(0, Number(rwfValue) || defaultRwf);
  }
  const legacy = Number(usdColumnValue);
  if (!Number.isFinite(legacy)) return defaultRwf;
  // Values under 1000 were stored as USD in legacy deployments.
  if (legacy > 0 && legacy < 1000) {
    return Math.round(legacy * LEGACY_USD_TO_RWF);
  }
  return Math.max(0, legacy || defaultRwf);
}

export function buildPrintConfigFromRow(row) {
  if (!row) {
    return {
      available: true,
      disclaimer: DEFAULT_PRINT_DISCLAIMER,
      ...DEFAULT_PRINT_EXTRAS,
      sizes: DEFAULT_PRINT_SIZES,
    };
  }

  return {
    available:
      row.print_available === undefined || row.print_available === null
        ? true
        : Boolean(
            Number(row.print_available) ||
              row.print_available === true ||
              row.print_available === 'true'
          ),
    disclaimer: row.print_disclaimer?.trim() || DEFAULT_PRINT_DISCLAIMER,
    framed_extra_rwf: resolveExtraRwf(
      row.print_framed_extra_rwf,
      row.print_framed_extra_usd,
      DEFAULT_PRINT_EXTRAS.framed_extra_rwf
    ),
    canvas_extra_rwf: resolveExtraRwf(
      row.print_canvas_extra_rwf,
      row.print_canvas_extra_usd,
      DEFAULT_PRINT_EXTRAS.canvas_extra_rwf
    ),
    sizes: normalizePrintSizes(row.print_sizes),
  };
}

export function formatGalleryItem(row) {
  if (!row) return row;
  const print_config = buildPrintConfigFromRow(row);
  return {
    ...row,
    print_config,
    print_available: print_config.available,
    print_disclaimer: print_config.disclaimer,
    print_framed_extra_rwf: print_config.framed_extra_rwf,
    print_canvas_extra_rwf: print_config.canvas_extra_rwf,
    print_sizes: print_config.sizes,
  };
}

export function parsePrintFieldsFromBody(body = {}) {
  const availableRaw = body.print_available;
  let print_available = true;
  if (availableRaw === 'false' || availableRaw === false || availableRaw === 0 || availableRaw === '0') {
    print_available = false;
  }

  const sizes = normalizePrintSizes(body.print_sizes);

  return {
    print_available,
    print_disclaimer: String(body.print_disclaimer || DEFAULT_PRINT_DISCLAIMER).trim(),
    print_framed_extra_rwf: Math.max(
      0,
      Number(body.print_framed_extra_rwf ?? body.print_framed_extra_usd) ||
        DEFAULT_PRINT_EXTRAS.framed_extra_rwf
    ),
    print_canvas_extra_rwf: Math.max(
      0,
      Number(body.print_canvas_extra_rwf ?? body.print_canvas_extra_usd) ||
        DEFAULT_PRINT_EXTRAS.canvas_extra_rwf
    ),
    print_sizes: JSON.stringify(sizes),
  };
}

async function addColumnIfMissing(table, column, definition) {
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  if (cols.length === 0) {
    await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export async function ensureGalleryPrintColumns() {
  await addColumnIfMissing('gallery', 'print_available', 'TINYINT(1) NOT NULL DEFAULT 1');
  await addColumnIfMissing('gallery', 'print_disclaimer', 'TEXT NULL');
  await addColumnIfMissing('gallery', 'print_framed_extra_usd', 'DECIMAL(10,2) NOT NULL DEFAULT 30.00');
  await addColumnIfMissing('gallery', 'print_canvas_extra_usd', 'DECIMAL(10,2) NOT NULL DEFAULT 60.00');
  await addColumnIfMissing('gallery', 'print_usd_to_rwf', 'DECIMAL(10,2) NOT NULL DEFAULT 1300.00');
  await addColumnIfMissing('gallery', 'print_sizes', 'JSON NULL');
  await addColumnIfMissing('gallery', 'print_framed_extra_rwf', 'DECIMAL(10,2) NOT NULL DEFAULT 40000.00');
  await addColumnIfMissing('gallery', 'print_canvas_extra_rwf', 'DECIMAL(10,2) NOT NULL DEFAULT 80000.00');
}
