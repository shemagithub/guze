import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storage } from '../utils/storage';
import { apiFetch } from '../utils/apiClient';
import { t as translate } from '../i18n';

const AppContext = createContext(null);

/** Match guze_project CurrencySelector list */
export const CURRENCY_META = [
  { code: 'RWF', name: 'Rwandan Franc', hint: null },
  { code: 'USD', name: 'US Dollar', hint: 'United States · x1.35' },
  { code: 'CAD', name: 'Canadian Dollar', hint: null },
  { code: 'EUR', name: 'Euro', hint: 'Europe (default) · x1.15' },
  { code: 'GBP', name: 'British Pound', hint: null },
  { code: 'KES', name: 'Kenyan Shilling', hint: null },
  { code: 'UGX', name: 'Ugandan Shilling', hint: null },
];

const CURRENCIES = CURRENCY_META.map((c) => c.code);

/** Target currency per 1 RWF (same idea as guze_project fallbackRates) */
const FALLBACK_RATES = {
  RWF: 1,
  USD: 0.00071,
  CAD: 1 / 1049.46,
  EUR: 0.00065,
  GBP: 0.00056,
  KES: 0.094,
  UGX: 2.85,
};

function sanitizeRate(code, rate) {
  let n = Number(rate);
  if (!Number.isFinite(n) || n <= 0) return FALLBACK_RATES[code] ?? null;
  if (['USD', 'CAD', 'EUR', 'GBP'].includes(code) && n >= 1) n = 1 / n;
  return n;
}

export function AppProvider({ children }) {
  const [currency, setCurrencyState] = useState('RWF');
  const [rates, setRates] = useState(FALLBACK_RATES);
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState(Date.now());

  useEffect(() => {
    (async () => {
      try {
        const c = await storage.getItem('currency');
        if (c && CURRENCIES.includes(c)) setCurrencyState(c);
      } catch {
        /* ignore */
      }
      try {
        const { response, data } = await apiFetch('/pricing-regions/currency-map');
        if (response.ok && data) {
          const map = data.map || data.rates || data;
          if (map && typeof map === 'object') {
            const next = { ...FALLBACK_RATES };
            CURRENCIES.forEach((code) => {
              if (map[code] != null) {
                const s = sanitizeRate(code, map[code]);
                if (s) next[code] = s;
              }
            });
            next.CAD = FALLBACK_RATES.CAD;
            next.RWF = 1;
            setRates(next);
            setRatesUpdatedAt(Date.now());
          }
        }
      } catch {
        /* keep fallbacks */
      }
    })();
  }, []);

  const setCurrency = useCallback(async (code) => {
    const next = CURRENCIES.includes(code) ? code : 'RWF';
    setCurrencyState(next);
    await storage.setItem('currency', next);
  }, []);

  const convertFromRwf = useCallback(
    (amountRwf) => {
      const value = Number(amountRwf) || 0;
      if (currency === 'RWF') return value;
      const rate = sanitizeRate(currency, rates[currency]) ?? FALLBACK_RATES[currency] ?? 1;
      return value * rate;
    },
    [currency, rates]
  );

  const t = useCallback((key, options) => translate(key, options), []);

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      currencies: CURRENCIES,
      currencyMeta: CURRENCY_META,
      convertFromRwf,
      t,
      rates,
      ratesUpdatedAt,
    }),
    [currency, setCurrency, convertFromRwf, t, rates, ratesUpdatedAt]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
