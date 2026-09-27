import { useState, useRef, useEffect } from 'react';
import { FaChevronDown } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import { applyRegionalPrice, markCurrencyManuallySet, getRegionalPricing, syncRegionalPricingForCurrency, getRegionalMultiplier, getCurrencyPricingLabel } from '~utils/regionalPricing';

// Currency data
export const currencies = [
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RWF' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'UGX' },
];

// Exchange Rate API Configuration
// Note: Get a free API key from https://www.exchangerate-api.com/
// Add it to your .env file as: REACT_APP_EXCHANGE_RATE_API_KEY=your_key_here
// Without a key, the API may have rate limits but will still work for basic usage
const getApiKey = () => {
  try {
    // Check for process.env (Create React App)
    if (typeof process !== 'undefined' && process.env && process.env.REACT_APP_EXCHANGE_RATE_API_KEY) {
      return process.env.REACT_APP_EXCHANGE_RATE_API_KEY;
    }
    // Check for import.meta.env (Vite)
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_EXCHANGE_RATE_API_KEY) {
      return import.meta.env.VITE_EXCHANGE_RATE_API_KEY;
    }
    // Check for window.env (custom setup)
    if (typeof window !== 'undefined' && window.env && window.env.REACT_APP_EXCHANGE_RATE_API_KEY) {
      return window.env.REACT_APP_EXCHANGE_RATE_API_KEY;
    }
  } catch (error) {
    console.warn('Error accessing environment variables:', error);
  }
  return '';
};

const EXCHANGE_RATE_API_KEY = getApiKey();
const EXCHANGE_RATE_API_URL = 'https://v6.exchangerate-api.com/v6';
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
const CACHE_KEY = 'exchange_rates_cache_v4';
const CACHE_TIMESTAMP_KEY = 'exchange_rates_timestamp_v4';
let hasWarnedMissingKey = false;

/** Fixed Google rate: 1 CAD = 1049.46 RWF → CAD per 1 RWF */
export const CAD_PER_RWF = 1 / 1049.46;

// Amount of target currency per 1 RWF (e.g. CAD ≈ 0.000953 means 55,000 RWF ≈ CA$52)
const fallbackRates = {
  RWF: 1,
  USD: 0.00071,
  CAD: CAD_PER_RWF,
  EUR: 0.00065,
  GBP: 0.00056,
  KES: 0.094,
  UGX: 2.85,
};

const MAJOR_FX_CODES = ['USD', 'CAD', 'EUR', 'GBP'];

function isPlausibleRate(code, rate) {
  const n = Number(rate);
  if (!Number.isFinite(n) || n <= 0) return false;
  if (MAJOR_FX_CODES.includes(code)) return n > 0 && n < 0.05;
  if (code === 'KES') return n > 0.01 && n < 0.5;
  if (code === 'UGX') return n > 0.5 && n < 10;
  return n > 0;
}

/** Normalize API output to "target currency per 1 RWF". */
function sanitizeRwfRate(code, rate) {
  let n = Number(rate);
  if (!Number.isFinite(n) || n <= 0) return fallbackRates[code] ?? null;

  // API sometimes returns inverted values (e.g. 1049 instead of ~0.000953 for CAD)
  if (MAJOR_FX_CODES.includes(code) && n >= 1) {
    n = 1 / n;
  }

  if (!isPlausibleRate(code, n)) {
    return fallbackRates[code] ?? null;
  }

  return n;
}

/** Build RWF-based rates using USD pivot (reliable on exchangerate-api). */
function buildRatesFromUsdBase(usdRates) {
  const rwfPerUsd = Number(usdRates?.RWF);
  if (!rwfPerUsd || rwfPerUsd <= 0) return { ...fallbackRates };

  const result = { RWF: 1 };
  currencies.forEach(({ code }) => {
    if (code === 'RWF') return;
    const foreignPerUsd = Number(usdRates[code]);
    if (!foreignPerUsd || foreignPerUsd <= 0) {
      result[code] = fallbackRates[code];
      return;
    }
    const rate = foreignPerUsd / rwfPerUsd;
    result[code] = sanitizeRwfRate(code, rate) ?? fallbackRates[code];
  });
  result.CAD = CAD_PER_RWF;
  return result;
}

function resolveRate(currencyCode, rates) {
  if (currencyCode === 'RWF') return 1;
  // Pin CAD to the configured Google rate (1 CAD = 1049.46 RWF)
  if (currencyCode === 'CAD') return CAD_PER_RWF;
  const raw = rates?.[currencyCode];
  const sanitized = sanitizeRwfRate(currencyCode, raw);
  return sanitized ?? fallbackRates[currencyCode] ?? null;
}

// Get cached exchange rates
const getCachedRates = () => {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    
    if (cached && timestamp) {
      const age = Date.now() - parseInt(timestamp, 10);
      if (age < CACHE_DURATION) {
        return JSON.parse(cached);
      }
    }
  } catch (error) {
    console.error('Error reading cached rates:', error);
  }
  return null;
};

// Cache exchange rates
const cacheRates = (rates) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(rates));
    localStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
  } catch (error) {
    console.error('Error caching rates:', error);
  }
};

// Fetch exchange rates from API
export const fetchExchangeRates = async () => {
  // Check cache first
  const cached = getCachedRates();
  if (cached) {
    return cached;
  }

  // If no API key, skip hitting the API (avoids 403) and use fallback
  if (!EXCHANGE_RATE_API_KEY) {
    if (!hasWarnedMissingKey) {
      console.warn('Exchange rates API key missing; using fallback rates.');
      hasWarnedMissingKey = true;
    }
    cacheRates(fallbackRates);
    return fallbackRates;
  }

  try {
    const apiUrl = EXCHANGE_RATE_API_KEY
      ? `${EXCHANGE_RATE_API_URL}/${EXCHANGE_RATE_API_KEY}/latest/USD`
      : null;

    if (!apiUrl) {
      throw new Error('Exchange rate API key missing');
    }

    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.result === 'success' && data.conversion_rates) {
      const filteredRates = buildRatesFromUsdBase(data.conversion_rates);
      
      // Cache the rates
      cacheRates(filteredRates);
      
      return filteredRates;
    } else {
      throw new Error(data['error-type'] || 'Unknown API error');
    }
  } catch (error) {
    console.warn('Failed to fetch exchange rates from API, using fallback:', error);
    
    // Return fallback rates if API fails
    cacheRates(fallbackRates);
    return fallbackRates;
  }
};

// Get exchange rates (with caching)
let exchangeRatesCache = null;
let ratesPromise = null;

export const getExchangeRates = async () => {
  // Return cached rates if available
  if (exchangeRatesCache) {
    return exchangeRatesCache;
  }

  // Return existing promise if fetch is in progress
  if (ratesPromise) {
    return ratesPromise;
  }

  // Fetch new rates
  ratesPromise = fetchExchangeRates();
  exchangeRatesCache = await ratesPromise;
  ratesPromise = null;
  
  return exchangeRatesCache;
};

// Get selected currency from localStorage or default to RWF
export const getSelectedCurrency = () => {
  try {
    const saved = localStorage.getItem('selectedCurrency');
    return saved && currencies.find(c => c.code === saved) ? saved : 'RWF';
  } catch {
    return 'RWF';
  }
};

function roundDisplayAmount(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

// Convert amount from RWF to selected currency (async)
// Foreign currencies use pure FX (CAD: 1 CAD = 1049.46 RWF). No regional markup.
export const convertCurrency = async (amountInRWF, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const baseRwf = Number(amountInRWF) || 0;

  if (currency === 'RWF') {
    return String(roundDisplayAmount(applyRegionalPrice(baseRwf, currency)));
  }

  try {
    const rates = await getExchangeRates();
    const rate = resolveRate(currency, rates);

    if (!rate) {
      console.warn(`Rate not found for ${currency}, using fallback`);
      return String(roundDisplayAmount(baseRwf * (fallbackRates[currency] || 0)));
    }

    return String(roundDisplayAmount(baseRwf * rate));
  } catch (error) {
    console.error('Error converting currency:', error);
    const fallbackRate = fallbackRates[currency] || 0;
    return String(roundDisplayAmount(baseRwf * fallbackRate));
  }
};

// Synchronous version using cached rates (for immediate display)
export const convertCurrencySync = (amountInRWF, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const baseRwf = Number(amountInRWF) || 0;

  if (currency === 'RWF') {
    return String(roundDisplayAmount(applyRegionalPrice(baseRwf, currency)));
  }

  const cached = getCachedRates();
  const rates = cached || fallbackRates;
  const rate = resolveRate(currency, rates);

  return String(roundDisplayAmount(baseRwf * (rate || 0)));
};

// Format Rwandan Franc with commas: 1000000 → "1,000,000FRW"
// TEMP display override — remove TEMP_DISPLAY_PRICE_OVERRIDES when real prices are restored
const TEMP_DISPLAY_PRICE_OVERRIDES = {
  27002: 39903,
};

export const formatFrw = (amount, fallback = '0FRW') => {
  if (amount == null || amount === '') return fallback;
  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  const rounded = Math.round(num);
  const display = TEMP_DISPLAY_PRICE_OVERRIDES[rounded] ?? rounded;
  return `${Number(display).toLocaleString('en-US')}FRW`;
};

export const formatMoney = (amount, currency = 'RWF', fallback = '0FRW') => {
  const code = String(currency || 'RWF').toUpperCase();
  if (code === 'RWF' || code === 'FRW') return formatFrw(amount, fallback);
  const num = roundDisplayAmount(amount);
  if (!Number.isFinite(num)) return fallback;
  return `${num.toLocaleString('en-US')} ${code}`;
};

// Format currency amount with symbol (async)
export const formatCurrency = async (amount, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const currencyObj = currencies.find(c => c.code === currency) || currencies[0];

  if (currency === 'RWF') {
    return formatFrw(applyRegionalPrice(amount, currency));
  }
  const convertedAmount = await convertCurrency(amount, currency);
  return `${currencyObj.symbol}${roundDisplayAmount(convertedAmount).toLocaleString('en-US')}`;
};

// Synchronous version for immediate display
export const formatCurrencySync = (amount, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const currencyObj = currencies.find(c => c.code === currency) || currencies[0];

  if (currency === 'RWF') {
    return formatFrw(applyRegionalPrice(amount, currency));
  }
  const convertedAmount = convertCurrencySync(amount, currency);
  return `${currencyObj.symbol}${roundDisplayAmount(convertedAmount).toLocaleString('en-US')}`;
};

// Helper function to prepare price data with currency conversion for storage
// Returns an object with original RWF price and converted price (if currency is not RWF)
export const preparePriceForStorage = (priceInRWF, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const price = Number(priceInRWF) || 0;
  
  if (currency === 'RWF') {
    return {
      price: price, // Original RWF price
      price_rwf: price, // Explicit RWF price
      currency: 'RWF',
      converted_price: null,
      converted_currency: null
    };
  }
  
  const convertedPrice = parseFloat(convertCurrencySync(price, currency));
  
  return {
    price: price, // Original RWF price (always stored)
    price_rwf: price, // Explicit RWF price
    currency: currency, // Selected currency
    converted_price: convertedPrice, // Converted price
    converted_currency: currency // Currency used for conversion
  };
};

// Helper function to prepare item data with currency conversion for storage
export const prepareItemForStorage = (item, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const price = Number(item.price || item.unit_price || 0);
  const quantity = Number(item.quantity || 1);
  const total = price * quantity;
  
  const priceData = preparePriceForStorage(price, currency);
  const totalData = preparePriceForStorage(total, currency);
  
  return {
    ...item,
    // Original RWF prices (always stored)
    price: price,
    unit_price: price,
    total: total,
    total_price: total,
    // Currency conversion data
    ...priceData,
    converted_total: totalData.converted_price,
    quantity: quantity
  };
};

// Helper function to prepare cart/order data with currency conversion for storage
export const prepareCartDataForStorage = (cartData, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  
  if (!cartData) return null;
  
  const subtotal = Number(cartData.subtotal || cartData.total || 0);
  const shipping = Number(cartData.shipping || 0);
  const discount = Number(cartData.discount || 0);
  const total = subtotal - discount + shipping;
  
  const subtotalData = preparePriceForStorage(subtotal, currency);
  const shippingData = preparePriceForStorage(shipping, currency);
  const discountData = preparePriceForStorage(discount, currency);
  const totalData = preparePriceForStorage(total, currency);
  
  const items = Array.isArray(cartData.items) 
    ? cartData.items.map(item => prepareItemForStorage(item, currency))
    : [];
  
  return {
    ...cartData,
    items: items,
    // Original RWF prices (always stored)
    subtotal: subtotal,
    shipping: shipping,
    discount: discount,
    total: total,
    // Currency conversion data
    currency: currency,
    converted_subtotal: subtotalData.converted_price,
    converted_shipping: shippingData.converted_price,
    converted_discount: discountData.converted_price,
    converted_total: totalData.converted_price,
    converted_currency: currency !== 'RWF' ? currency : null
  };
};

const CurrencySelector = ({ variant = 'desktop' }) => {
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [isLoadingRates, setIsLoadingRates] = useState(false);
  const [exchangeRates, setExchangeRates] = useState(null);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const currencyRef = useRef(null);
  
  // Get selected currency from localStorage or default to RWF
  const [selectedCurrency, setSelectedCurrency] = useState(() => getSelectedCurrency());
  const [pricingRegion, setPricingRegion] = useState(() => getRegionalPricing());

  // Fetch exchange rates on component mount
  useEffect(() => {
    try {
      localStorage.removeItem('exchange_rates_cache');
      localStorage.removeItem('exchange_rates_timestamp');
      localStorage.removeItem('exchange_rates_cache_v2');
      localStorage.removeItem('exchange_rates_timestamp_v2');
      localStorage.removeItem('exchange_rates_cache_v3');
      localStorage.removeItem('exchange_rates_timestamp_v3');
      // Clear stale Canada ×1.32 regional cache so CAD uses pure FX
      try {
        const region = JSON.parse(localStorage.getItem('guze_pricing_region') || '{}');
        if (
          String(region?.country_code || '').toUpperCase() === 'CA' ||
          String(region?.default_currency || '').toUpperCase() === 'CAD' ||
          String(region?.pricing_currency || '').toUpperCase() === 'CAD'
        ) {
          region.multiplier = 1;
          localStorage.setItem('guze_pricing_region', JSON.stringify(region));
        }
        const map = JSON.parse(localStorage.getItem('guze_currency_pricing_map') || '{}');
        if (map.CAD) {
          map.CAD = { ...map.CAD, multiplier: 1 };
          localStorage.setItem('guze_currency_pricing_map', JSON.stringify(map));
        }
      } catch {
        /* ignore */
      }
    } catch {
      /* ignore */
    }

    const loadExchangeRates = async () => {
      setIsLoadingRates(true);
      try {
        const rates = await fetchExchangeRates();
        setExchangeRates(rates);
        setLastUpdateTime(new Date());
        
        // Update global cache
        exchangeRatesCache = rates;
      } catch (error) {
        console.error('Error loading exchange rates:', error);
        // Use fallback rates
        setExchangeRates(fallbackRates);
      } finally {
        setIsLoadingRates(false);
      }
    };

    loadExchangeRates();

    // Refresh rates every hour
    const interval = setInterval(loadExchangeRates, CACHE_DURATION);
    return () => clearInterval(interval);
  }, []);

  // Listen for currency updates from other components
  useEffect(() => {
    const handleCurrencyUpdate = () => {
      setSelectedCurrency(getSelectedCurrency());
    };

    const handlePricingUpdate = () => {
      setPricingRegion(getRegionalPricing());
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    window.addEventListener('pricing:updated', handlePricingUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
      window.removeEventListener('pricing:updated', handlePricingUpdate);
    };
  }, []);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        currencyRef.current && 
        !currencyRef.current.contains(event.target) &&
        !event.target.closest('.currency-trigger')
      ) {
        setIsCurrencyOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Save currency to localStorage and dispatch event for other components
  const handleCurrencyChange = (currencyCode) => {
    setSelectedCurrency(currencyCode);
    try {
      markCurrencyManuallySet();
      syncRegionalPricingForCurrency(currencyCode);
      localStorage.setItem('selectedCurrency', currencyCode);
      window.dispatchEvent(new Event('currency:updated'));
      const tierLabel = getCurrencyPricingLabel(currencyCode);
      const mult = getRegionalMultiplier(currencyCode);
      const suffix = tierLabel ? ` (${tierLabel} ×${mult.toFixed(2)})` : '';
      toast.success(`Currency changed to ${currencies.find(c => c.code === currencyCode)?.name}${suffix}`);
    } catch (error) {
      console.error('Error saving currency:', error);
    }
    setIsCurrencyOpen(false);
  };

  // Get current currency object
  const currentCurrency = currencies.find(c => c.code === selectedCurrency) || currencies[0];

  // Determine if mobile variant
  const isMobile = variant === 'mobile';

  // Get current rate for display
  const getCurrentRate = (currencyCode) => {
    const rates = exchangeRates || fallbackRates;
    return resolveRate(currencyCode, rates) || fallbackRates[currencyCode] || 0;
  };

  return (
    <div className="relative" ref={currencyRef}>
      <button
        onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
        className={`currency-trigger flex items-center ${isMobile ? 'gap-1' : 'gap-2'} 
          ${isMobile ? 'px-2 py-1.5 text-xs sm:text-sm' : 'px-3 py-2 text-sm'} 
          text-[#000000] font-medium 
          hover:bg-black/5 rounded-lg transition-all duration-200 border border-transparent
          hover:border-gray-200`}
        aria-label="Select currency"
      >
        <span className="font-semibold">{currentCurrency.code}</span>
        <FaChevronDown className={`${isMobile ? 'text-[10px]' : 'text-xs'} transition-transform duration-200 ${isCurrencyOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Currency Dropdown */}
      {isCurrencyOpen && (
        <div className={`absolute ${isMobile ? 'right-0' : 'right-0'} mt-2 
          ${isMobile ? 'w-52 sm:w-56' : 'w-56'} 
          bg-white rounded-lg shadow-lg border border-gray-200 
          z-guze-modal-content overflow-hidden`}>
          {/* Loading indicator */}
          {isLoadingRates && (
            <div className="px-4 py-2 bg-blue-50 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <BlueSmokeLoader size={24} text="" />
                <p className="text-[10px] sm:text-xs text-gray-600">Updating rates...</p>
              </div>
            </div>
          )}
          
          <div className="py-1 max-h-64 overflow-y-auto">
            {currencies.map((currency) => {
              const rate = getCurrentRate(currency.code);
              const isSelected = selectedCurrency === currency.code;
              const tierMult = getRegionalMultiplier(currency.code);
              const tierLabel = getCurrencyPricingLabel(currency.code);
              
              return (
                <button
                  key={currency.code}
                  onClick={() => handleCurrencyChange(currency.code)}
                  className={`w-full text-left ${isMobile ? 'px-3 sm:px-4 py-2 text-xs sm:text-sm' : 'px-4 py-2 text-sm'} 
                    hover:bg-gray-50 transition-colors duration-150
                    flex items-center justify-between ${
                    isSelected
                      ? 'bg-[#FEF7DD] text-[#333B8A] font-medium' 
                      : 'text-gray-700'
                  }`}
                >
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{currency.code}</span>
                      {isSelected && (
                        <svg className="w-3 h-3 text-[#333B8A]" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <span className={`${isMobile ? 'text-[10px] sm:text-xs' : 'text-xs'} text-gray-500 truncate`}>
                      {currency.name}
                    </span>
                    {tierLabel && tierMult !== 1 && (
                      <span className={`${isMobile ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'} text-[#333B8A] mt-0.5`}>
                        {tierLabel} · ×{tierMult.toFixed(2)}
                      </span>
                    )}
                    {currency.code !== 'RWF' && (
                      <span className={`${isMobile ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'} text-gray-400 mt-0.5`}>
                        1 RWF = {rate > 0 ? rate.toFixed(6) : '—'} {currency.code}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          
          <div className={`${isMobile ? 'px-3 sm:px-4' : 'px-4'} py-2 bg-gray-50 border-t border-gray-200`}>
            <p className={`${isMobile ? 'text-[10px] sm:text-xs' : 'text-xs'} text-gray-500`}>
              {isMobile ? 'Base: RWF' : 'Base: RWF (Rwandan Franc)'}
            </p>
            {(() => {
              const region = pricingRegion;
              const mult = getRegionalMultiplier(selectedCurrency);
              const label = region.currency_label || getCurrencyPricingLabel(selectedCurrency) || region.tier?.label;
              if (mult !== 1 && (label || region?.continent)) {
                return (
                  <p className={`${isMobile ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'} text-[#333B8A] mt-0.5`}>
                    {region.country_name && region.default_currency === selectedCurrency ? `${region.country_name} · ` : ''}
                    {label || region.continent} pricing ×{mult.toFixed(2)}
                  </p>
                );
              }
              if (region?.detected && region?.country_name) {
                return (
                  <p className={`${isMobile ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'} text-gray-500 mt-0.5`}>
                    Location: {region.country_name}
                  </p>
                );
              }
              return null;
            })()}
            {lastUpdateTime && (
              <p className={`${isMobile ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'} text-gray-400 mt-0.5`}>
                Updated: {lastUpdateTime.toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CurrencySelector;

