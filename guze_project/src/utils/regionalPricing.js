import { API_BASE_URL } from '~config/api';

const STORAGE_KEY = 'guze_pricing_region';
const STORAGE_TIMESTAMP_KEY = 'guze_pricing_region_at';
const CURRENCY_MAP_KEY = 'guze_currency_pricing_map';
const MANUAL_CURRENCY_KEY = 'currencyManuallySet';
const GEO_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export const STOREFRONT_CURRENCIES = ['RWF', 'USD', 'CAD', 'EUR', 'GBP', 'KES', 'UGX'];

const CONTINENT_CODE_MAP = {
  AF: 'Africa',
  AN: 'Antarctica',
  AS: 'Asia',
  EU: 'Europe',
  NA: 'North America',
  OC: 'Oceania',
  SA: 'South America',
};

const DEFAULT_REGION = {
  continent: 'Africa',
  country_code: null,
  country_name: null,
  multiplier: 1,
  default_currency: 'RWF',
  detected: false,
  source: 'default',
};

function normalizeContinent(value) {
  if (!value) return null;
  const raw = String(value).trim();
  if (CONTINENT_CODE_MAP[raw.toUpperCase()]) {
    return CONTINENT_CODE_MAP[raw.toUpperCase()];
  }
  return raw;
}

function getSelectedCurrencyCode() {
  try {
    return String(localStorage.getItem('selectedCurrency') || 'RWF').toUpperCase();
  } catch {
    return 'RWF';
  }
}

export function getCurrencyPricingMap() {
  try {
    const raw = localStorage.getItem(CURRENCY_MAP_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function setCurrencyPricingMap(map) {
  try {
    if (map && typeof map === 'object') {
      localStorage.setItem(CURRENCY_MAP_KEY, JSON.stringify(map));
    }
  } catch {
    /* ignore */
  }
}

export function getRegionalPricing() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_REGION };
    return { ...DEFAULT_REGION, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_REGION };
  }
}

export function setRegionalPricing(data) {
  try {
    const payload = { ...getRegionalPricing(), ...data };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    localStorage.setItem(STORAGE_TIMESTAMP_KEY, String(Date.now()));
    window.dispatchEvent(new CustomEvent('pricing:updated', { detail: payload }));
    window.dispatchEvent(new Event('currency:updated'));
  } catch {
    /* ignore */
  }
}

/**
 * Multiplier for a currency: geo tier when currency matches detected default,
 * otherwise the currency's regional pricing tier from admin config.
 */
export function getRegionalMultiplier(currencyCode = null) {
  const currency = (currencyCode || getSelectedCurrencyCode()).toUpperCase();
  const region = getRegionalPricing();

  if (
    region?.default_currency &&
    currency === String(region.default_currency).toUpperCase() &&
    region.multiplier
  ) {
    const mult = Number(region.multiplier);
    return Number.isFinite(mult) && mult > 0 ? mult : 1;
  }

  const map = getCurrencyPricingMap();
  const entry = map[currency];
  if (entry?.multiplier) {
    const mult = Number(entry.multiplier);
    return Number.isFinite(mult) && mult > 0 ? mult : 1;
  }

  const fallback = Number(region?.multiplier);
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 1;
}

/** Apply geo/currency price multiplier to base RWF catalog price (whole numbers). */
export function applyRegionalPrice(basePriceRwf, currencyCode = null) {
  const base = Number(basePriceRwf) || 0;
  return Math.round(base * getRegionalMultiplier(currencyCode));
}

export function getCurrencyPricingLabel(currencyCode) {
  const currency = String(currencyCode || '').toUpperCase();
  const map = getCurrencyPricingMap();
  return map[currency]?.label || null;
}

function isGeoCacheFresh() {
  try {
    const ts = Number(localStorage.getItem(STORAGE_TIMESTAMP_KEY) || 0);
    const region = getRegionalPricing();
    return Boolean(region.detected && ts && Date.now() - ts < GEO_TTL_MS);
  } catch {
    return false;
  }
}

/**
 * Detect visitor country from their network connection (browser → public IP geo APIs).
 */
export async function detectVisitorCountryFromNetwork() {
  const providers = [
    async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch('https://ipwho.is/', { signal: controller.signal });
        if (!res.ok) return null;
        const data = await res.json();
        if (!data?.success || !data?.country_code) return null;
        return {
          countryCode: String(data.country_code).toUpperCase(),
          country: data.country || null,
          continent: normalizeContinent(data.continent),
          source: 'network:ipwho',
        };
      } finally {
        clearTimeout(timer);
      }
    },
    async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
        if (!res.ok) return null;
        const data = await res.json();
        if (!data?.country_code || data.error) return null;
        return {
          countryCode: String(data.country_code).toUpperCase(),
          country: data.country_name || null,
          continent: normalizeContinent(data.continent_code),
          source: 'network:ipapi',
        };
      } finally {
        clearTimeout(timer);
      }
    },
  ];

  for (const provider of providers) {
    try {
      const result = await provider();
      if (result?.countryCode) return result;
    } catch {
      /* try next provider */
    }
  }
  return null;
}

export async function fetchPricingGeo({ country, countryCode } = {}) {
  const params = new URLSearchParams();
  if (country) params.set('country', country);
  if (countryCode) params.set('countryCode', countryCode);
  const qs = params.toString();
  const res = await fetch(`${API_BASE_URL}/pricing-regions/geo${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error('Failed to detect regional pricing');
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Failed to detect regional pricing');
  return data.data;
}

export async function fetchCurrencyPricingMap() {
  const res = await fetch(`${API_BASE_URL}/pricing-regions/currency-map`);
  if (!res.ok) throw new Error('Failed to fetch currency pricing map');
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Failed to fetch currency pricing map');
  return data.data?.map || {};
}

export async function fetchPricingQuote({ amount, country, countryCode }) {
  const params = new URLSearchParams({
    amount: String(amount || 0),
  });
  if (country) params.set('country', country);
  if (countryCode) params.set('countryCode', countryCode);
  const res = await fetch(`${API_BASE_URL}/pricing-regions/quote?${params}`);
  if (!res.ok) throw new Error('Failed to quote price');
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Failed to quote price');
  return data.data;
}

function applySuggestedCurrency(defaultCurrency) {
  const manualCurrency = localStorage.getItem(MANUAL_CURRENCY_KEY) === 'true';
  if (manualCurrency || !defaultCurrency) return;
  if (STOREFRONT_CURRENCIES.includes(defaultCurrency)) {
    localStorage.setItem('selectedCurrency', defaultCurrency);
    window.dispatchEvent(new Event('currency:updated'));
  }
}

/**
 * When user picks a currency, apply that currency's geo pricing tier multiplier.
 */
export function syncRegionalPricingForCurrency(currencyCode) {
  const currency = String(currencyCode || '').toUpperCase();
  if (!currency) return;

  const region = getRegionalPricing();
  const map = getCurrencyPricingMap();
  const entry = map[currency];

  if (
    region.detected &&
    region.default_currency &&
    currency === String(region.default_currency).toUpperCase()
  ) {
    return;
  }

  if (entry) {
    setRegionalPricing({
      multiplier: entry.multiplier,
      continent: entry.continent,
      currency_label: entry.label,
      pricing_currency: currency,
      source: region.source === 'checkout:country' ? 'checkout:country' : 'currency:select',
    });
  }
}

/**
 * Auto-detect visitor region from network, resolve pricing rules, update storefront prices.
 */
export async function initRegionalPricing({ force = false } = {}) {
  if (!force && isGeoCacheFresh()) {
    return getRegionalPricing();
  }

  try {
    const [network, currencyMap] = await Promise.all([
      detectVisitorCountryFromNetwork(),
      fetchCurrencyPricingMap().catch(() => getCurrencyPricingMap()),
    ]);

    if (currencyMap && Object.keys(currencyMap).length) {
      setCurrencyPricingMap(currencyMap);
    }

    let geo;
    if (network?.countryCode) {
      geo = await fetchPricingGeo({
        countryCode: network.countryCode,
        country: network.country,
      });
      geo = {
        ...geo,
        detected: true,
        country_code: network.countryCode,
        country_name: network.country || geo.country_name,
        continent: geo.continent || network.continent || 'Africa',
        source: network.source,
      };
    } else {
      geo = await fetchPricingGeo();
      geo = {
        ...geo,
        source: geo.detected ? 'server:ip' : 'default',
      };
    }

    if (geo.currency_map && Object.keys(geo.currency_map).length) {
      setCurrencyPricingMap(geo.currency_map);
    }

    setRegionalPricing(geo);
    applySuggestedCurrency(geo.default_currency);

    const selected = getSelectedCurrencyCode();
    if (localStorage.getItem(MANUAL_CURRENCY_KEY) === 'true') {
      syncRegionalPricingForCurrency(selected);
    }

    return geo;
  } catch (error) {
    console.warn('Regional pricing detection failed, using defaults:', error);
    return getRegionalPricing();
  }
}

export async function updateRegionalPricingFromCountry(country, countryCode = null) {
  try {
    const geo = await fetchPricingGeo({ country, countryCode });
    if (geo.currency_map && Object.keys(geo.currency_map).length) {
      setCurrencyPricingMap(geo.currency_map);
    }
    setRegionalPricing({
      ...geo,
      detected: Boolean(country || countryCode),
      source: 'checkout:country',
    });
    applySuggestedCurrency(geo.default_currency);
    const selected = getSelectedCurrencyCode();
    if (localStorage.getItem(MANUAL_CURRENCY_KEY) === 'true') {
      syncRegionalPricingForCurrency(selected);
    }
    return geo;
  } catch (error) {
    console.warn('Failed to update regional pricing for country:', error);
    return getRegionalPricing();
  }
}

export function markCurrencyManuallySet() {
  try {
    localStorage.setItem(MANUAL_CURRENCY_KEY, 'true');
  } catch {
    /* ignore */
  }
}
