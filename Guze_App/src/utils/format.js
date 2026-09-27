export function formatMoney(amount, currency = 'RWF') {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'RWF' ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
}

export function productPrice(product) {
  const discount = Number(product?.discount_price);
  const price = Number(product?.price);
  if (discount > 0 && discount < price) return discount;
  return price || 0;
}
