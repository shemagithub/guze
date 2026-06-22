import { useState, useRef, useEffect } from 'react';
import { FaChevronDown } from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import BlueSmokeLoader from '~components/BlueSmokeLoader';

// Currency data
export const currencies = [
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RWF' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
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
const BASE_CURRENCY = 'RWF';
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
const CACHE_KEY = 'exchange_rates_cache';
const CACHE_TIMESTAMP_KEY = 'exchange_rates_timestamp';
let hasWarnedMissingKey = false;

// Fallback exchange rates (used if API fails)
const fallbackRates = {
  RWF: 1,
  USD: 0.0008,
  EUR: 0.00074,
  GBP: 0.00063,
  KES: 0.10,
  UGX: 2.5,
};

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
    // Build API URL - if no key provided, try without key (may have rate limits)
    const apiUrl = `${EXCHANGE_RATE_API_URL}/${EXCHANGE_RATE_API_KEY}/latest/${BASE_CURRENCY}`;
    
    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.result === 'success' && data.conversion_rates) {
      const rates = data.conversion_rates;
      
      // Ensure RWF is always 1
      rates[BASE_CURRENCY] = 1;
      
      // Filter only the currencies we support
      const filteredRates = {};
      currencies.forEach(currency => {
        if (rates[currency.code] !== undefined) {
          filteredRates[currency.code] = rates[currency.code];
        }
      });
      
      // Ensure all currencies have rates (use fallback if missing)
      currencies.forEach(currency => {
        if (!filteredRates[currency.code]) {
          filteredRates[currency.code] = fallbackRates[currency.code] || 1;
        }
      });
      
      // Cache the rates
      cacheRates(filteredRates);
      
      return filteredRates;
    } else {
      throw new Error(data['error-type'] || 'Unknown API error');
    }
  } catch (error) {
    console.warn('Failed to fetch exchange rates from API, using fallback:', error);
    
    // Return fallback rates if API fails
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

// Convert amount from RWF to selected currency (async)
export const convertCurrency = async (amountInRWF, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  
  if (currency === 'RWF') {
    return Number(amountInRWF).toFixed(2);
  }

  try {
    const rates = await getExchangeRates();
    const rate = rates[currency];
    
    if (!rate) {
      console.warn(`Rate not found for ${currency}, using fallback`);
      const fallbackRate = fallbackRates[currency] || 1;
      return (Number(amountInRWF) * fallbackRate).toFixed(2);
    }
    
    return (Number(amountInRWF) * rate).toFixed(2);
  } catch (error) {
    console.error('Error converting currency:', error);
    const fallbackRate = fallbackRates[currency] || 1;
    return (Number(amountInRWF) * fallbackRate).toFixed(2);
  }
};

// Synchronous version using cached rates (for immediate display)
export const convertCurrencySync = (amountInRWF, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  
  if (currency === 'RWF') {
    return Number(amountInRWF).toFixed(2);
  }

  // Try to get cached rates
  const cached = getCachedRates();
  const rates = cached || fallbackRates;
  const rate = rates[currency] || fallbackRates[currency] || 1;
  
  return (Number(amountInRWF) * rate).toFixed(2);
};

// Format Rwandan Franc with commas: 1000000 → "1,000,000FRW"
export const formatFrw = (amount, fallback = '0FRW') => {
  if (amount == null || amount === '') return fallback;
  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  return `${Math.round(num).toLocaleString('en-US')}FRW`;
};

export const formatMoney = (amount, currency = 'RWF', fallback = '0FRW') => {
  const code = String(currency || 'RWF').toUpperCase();
  if (code === 'RWF' || code === 'FRW') return formatFrw(amount, fallback);
  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${code}`;
};

// Format currency amount with symbol (async)
export const formatCurrency = async (amount, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const currencyObj = currencies.find(c => c.code === currency) || currencies[0];

  if (currency === 'RWF') {
    return formatFrw(amount);
  }
  const convertedAmount = await convertCurrency(amount, currency);
  return `${currencyObj.symbol}${Number(convertedAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

// Synchronous version for immediate display
export const formatCurrencySync = (amount, currencyCode = null) => {
  const currency = currencyCode || getSelectedCurrency();
  const currencyObj = currencies.find(c => c.code === currency) || currencies[0];

  if (currency === 'RWF') {
    return formatFrw(amount);
  }
  const convertedAmount = convertCurrencySync(amount, currency);
  return `${currencyObj.symbol}${Number(convertedAmount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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
  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    return getSelectedCurrency();
  });

  // Fetch exchange rates on component mount
  useEffect(() => {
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

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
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
      localStorage.setItem('selectedCurrency', currencyCode);
      window.dispatchEvent(new Event('currency:updated'));
      toast.success(`Currency changed to ${currencies.find(c => c.code === currencyCode)?.name}`);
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
    return rates[currencyCode] || 1;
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
                    {currency.code !== 'RWF' && (
                      <span className={`${isMobile ? 'text-[9px] sm:text-[10px]' : 'text-[10px]'} text-gray-400 mt-0.5`}>
                        1 RWF = {rate.toFixed(6)} {currency.code}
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

