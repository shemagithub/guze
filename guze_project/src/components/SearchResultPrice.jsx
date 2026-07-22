import { useState, useEffect } from 'react';
import { formatCurrencySync, getSelectedCurrency } from '~components/CurrencySelector';

export default function SearchResultPrice({ price, className = '' }) {
  const [selectedCurrency, setSelectedCurrency] = useState(() => getSelectedCurrency());

  useEffect(() => {
    const updateCurrency = () => setSelectedCurrency(getSelectedCurrency());
    window.addEventListener('currency:updated', updateCurrency);
    window.addEventListener('pricing:updated', updateCurrency);
    return () => {
      window.removeEventListener('currency:updated', updateCurrency);
      window.removeEventListener('pricing:updated', updateCurrency);
    };
  }, []);

  if (price == null || price === '') return null;

  const priceNum = parseFloat(String(price).replace(/,/g, '')) || 0;

  return (
    <span className={`text-sm font-medium text-green-600 ${className}`}>
      {formatCurrencySync(priceNum, selectedCurrency)}
    </span>
  );
}
