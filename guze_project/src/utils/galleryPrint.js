const DEFAULT_PRINT_SIZES = [
  { id: 'standard', label: 'Standard', price_rwf: 50000, enabled: true },
  { id: 'medium', label: 'Medium', price_rwf: 75000, enabled: true },
  { id: 'large', label: 'Large', price_rwf: 140000, enabled: true },
  { id: 'xlarge', label: 'Extra large', price_rwf: 180000, enabled: true },
];

const DEFAULT_DISCLAIMER =
  "Please understand that you're buying a copy of the artwork, not the original painting.";

const LEGACY_USD_TO_RWF = 1300;

function resolveSizePriceRwf(row) {
  if (row?.price_rwf != null && row.price_rwf !== '') {
    return Math.max(0, Number(row.price_rwf) || 0);
  }
  if (row?.price_usd != null && row.price_usd !== '') {
    return Math.max(0, Math.round(Number(row.price_usd) * LEGACY_USD_TO_RWF));
  }
  return 0;
}

function resolveExtraRwf(rwfValue, usdFallback, defaultRwf) {
  if (rwfValue != null && rwfValue !== '') {
    return Math.max(0, Number(rwfValue) || defaultRwf);
  }
  const legacy = Number(usdFallback);
  if (Number.isFinite(legacy) && legacy > 0 && legacy < 1000) {
    return Math.round(legacy * LEGACY_USD_TO_RWF);
  }
  return Math.max(0, legacy || defaultRwf);
}

export function resolvePrintConfig(artwork) {
  const config = artwork?.print_config;
  const rawSizes = config?.sizes || artwork?.print_sizes || DEFAULT_PRINT_SIZES;

  const sizes = (Array.isArray(rawSizes) ? rawSizes : DEFAULT_PRINT_SIZES)
    .map((row, index) => ({
      id: String(row.id || `size-${index + 1}`),
      label: row.label || `Size ${index + 1}`,
      price_rwf: resolveSizePriceRwf(row),
      enabled: row.enabled !== false && row.enabled !== 'false',
    }))
    .filter((row) => row.enabled && row.price_rwf >= 0);

  return {
    available: config?.available ?? artwork?.print_available ?? true,
    disclaimer: config?.disclaimer || artwork?.print_disclaimer || DEFAULT_DISCLAIMER,
    framedExtraRwf: resolveExtraRwf(
      config?.framed_extra_rwf ?? artwork?.print_framed_extra_rwf,
      config?.framed_extra_usd ?? artwork?.print_framed_extra_usd,
      40000
    ),
    canvasExtraRwf: resolveExtraRwf(
      config?.canvas_extra_rwf ?? artwork?.print_canvas_extra_rwf,
      config?.canvas_extra_usd ?? artwork?.print_canvas_extra_usd,
      80000
    ),
    sizes: sizes.length > 0 ? sizes : DEFAULT_PRINT_SIZES,
  };
}

export function isPrintAvailable(artwork) {
  return Boolean(resolvePrintConfig(artwork).available);
}
