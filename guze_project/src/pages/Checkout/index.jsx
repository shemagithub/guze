import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import LoadingScreen from '../../components/LoadingScreen';
import { formatCurrencySync, formatFrw, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';
import { fetchDeliveryFeeQuote } from '~api/deliveryFeesService';
import { toast } from 'react-hot-toast';

const Pay = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const formData = location.state?.formData || null;
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedSubtotal, setConvertedSubtotal] = useState('');
  const [convertedDiscount, setConvertedDiscount] = useState('');
  const [convertedTotal, setConvertedTotal] = useState('');
  const [convertedShipping, setConvertedShipping] = useState('');
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [deliveryFeeLoading, setDeliveryFeeLoading] = useState(false);
  const source = location.state?.source;
  const navCartData = location.state?.cartData || null;
  const navProduct = location.state?.product || null;
  const isProductFlow = useMemo(() => !!(source === 'product' && navProduct), [source, navProduct]);
  const cartData = useMemo(() => {
    if (isProductFlow) {
      const p = navProduct;
      const price = parseFloat(p?.price) || 0;
      return {
        items: [{
          id: p?.id,
          name: p?.name || p?.title || 'Item',
          description: p?.description || '',
          price,
          quantity: 1,
          image: p?.images?.mainImage || '',
          material: p?.details?.material || '',
          size: p?.details?.size || '',
          washable: p?.details?.washable !== false
        }],
        subtotal: price,
        shipping: 0,
        total: price,
        itemCount: 1
      };
    }
    return navCartData;
  }, [isProductFlow, navProduct, navCartData]);
  const fromCart = !isProductFlow;

  // Debug: Log checkout page data
  // console.log('Checkout page received data:', {
  //   formData,
  //   cartData,
  //   fromCart,
  //   productDetails,
  //   fromPayment
  // });

  // Handle redirects in useEffect to avoid render-time navigation
  useEffect(() => {
    if (fromCart && !cartData) {
      navigate('/cart');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', {
        state: {
          from: '/checkout',
          ...location.state,
          source,
          cartData,
          product: navProduct,
        },
      });
      return;
    }

    if (cartData && !formData) {
      navigate('/complete-order', {
        replace: true,
        state: location.state,
      });
    }
  }, [formData, cartData, fromCart, source, navProduct, navigate, location.state]);

  const cartSubtotal = useMemo(() => Number(cartData?.subtotal || cartData?.total || 0), [cartData]);
  const calculatedDiscount = useMemo(() => {
    if (!couponInfo) return 0;
    // Only apply if meets min amount
    if (couponInfo.minAmount && cartSubtotal < Number(couponInfo.minAmount)) return 0;
    let discount = 0;
    if (couponInfo.type === 'percentage') {
      discount = (cartSubtotal * Number(couponInfo.value)) / 100;
    } else if (couponInfo.type === 'fixed') {
      discount = Number(couponInfo.value);
    }
    if (couponInfo.maxDiscount) {
      discount = Math.min(discount, Number(couponInfo.maxDiscount));
    }
    discount = Math.max(0, Math.min(discount, cartSubtotal));
    return Math.round(discount * 100) / 100;
  }, [couponInfo, cartSubtotal]);
  const totalAfterDiscount = useMemo(() => {
    const base = Number(cartData?.total || cartSubtotal);
    return Math.max(0, Math.round((base - calculatedDiscount) * 100) / 100);
  }, [cartData, cartSubtotal, calculatedDiscount]);

  const grandTotal = useMemo(
    () => Math.max(0, Math.round((totalAfterDiscount + deliveryFee) * 100) / 100),
    [totalAfterDiscount, deliveryFee]
  );

  const resolveCountryForQuote = useCallback((countryValue) => {
    if (!countryValue) return { country: '', countryCode: '' };
    if (typeof countryValue === 'object') {
      return {
        country: countryValue.name || '',
        countryCode: countryValue.code || '',
      };
    }
    return { country: String(countryValue).trim(), countryCode: '' };
  }, []);

  const loadDeliveryFee = useCallback(
    async (countryValue, subtotal) => {
      const { country, countryCode } = resolveCountryForQuote(countryValue);
      if (!country && !countryCode) {
        setDeliveryFee(0);
        return;
      }
      try {
        setDeliveryFeeLoading(true);
        const quote = await fetchDeliveryFeeQuote({ country, countryCode, subtotal });
        setDeliveryFee(Number(quote?.fee) || 0);
      } catch {
        setDeliveryFee(0);
      } finally {
        setDeliveryFeeLoading(false);
      }
    },
    [resolveCountryForQuote]
  );

  useEffect(() => {
    const countryValue = formData?.country;
    loadDeliveryFee(countryValue, cartSubtotal);
  }, [formData?.country, cartSubtotal, loadDeliveryFee]);

  // Currency conversion effect
  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);
      
      // Convert subtotal
      const subtotalNum = cartSubtotal || 0;
      setConvertedSubtotal(formatCurrencySync(subtotalNum, currency));
      
      // Convert discount
      const discountNum = calculatedDiscount || 0;
      setConvertedDiscount(formatCurrencySync(discountNum, currency));
      
      // Convert total (including delivery)
      const totalNum = grandTotal || 0;
      setConvertedTotal(formatCurrencySync(totalNum, currency));
      
      // Convert shipping
      const shippingNum = deliveryFee || 0;
      setConvertedShipping(formatCurrencySync(shippingNum, currency));
    };

    // Initial update
    updateCurrency();

    // Listen for currency changes
    const handleCurrencyUpdate = () => {
      updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, [cartSubtotal, calculatedDiscount, grandTotal, deliveryFee]);

  const preparedCartData = useMemo(() => {
    if (!cartData) return null;
    
    const normalizedItems = Array.isArray(cartData.items)
      ? cartData.items.map((item) => {
          const price = Number(item.price ?? item.unit_price ?? 0);
          const quantity = Number(item.quantity || 1);
          const imageSource = item.image || item.product_image || item.images?.mainImage || '';
          const name = item.name || item.product_name || 'Product';
          const description = item.description || item.product_description || '';

          return {
            ...item,
            id: item.id ?? item.product_id ?? null,
            product_id: item.product_id ?? item.id ?? null,
            name,
            product_name: name,
            description,
            product_description: description,
            price,
            unit_price: Number(item.unit_price ?? price),
            total: price * quantity,
            total_price: price * quantity,
            quantity,
            image: imageSource,
            product_image: imageSource,
            material: item.material || '',
            size: item.size || '',
            washable: item.washable !== false
          };
        })
      : [];

    return {
      ...cartData,
      items: normalizedItems,
      subtotal: cartSubtotal,
      total: totalAfterDiscount,
      discount: calculatedDiscount,
      shipping: deliveryFee,
      coupon: couponInfo
        ? {
            code: couponInfo.code,
            type: couponInfo.type,
            value: couponInfo.value,
            minAmount: couponInfo.minAmount,
            maxDiscount: couponInfo.maxDiscount
          }
        : null
    };
  }, [cartData, cartSubtotal, totalAfterDiscount, calculatedDiscount, couponInfo, deliveryFee]);

  const applyCoupon = async (e) => {
    e?.preventDefault?.();
    setCouponError('');
    setCouponInfo(null);
    const code = String(couponCode || '').trim();
    if (!code) return;
    try {
      setIsValidatingCoupon(true);
      const { response: res, data } = await apiFetch(`${API_BASE_URL}/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!res.ok || !data?.success) {
        setCouponError(data?.message || 'Invalid coupon');
      } else {
        setCouponInfo({ code: data.data.code, type: data.data.type, value: data.data.value, minAmount: data.data.minAmount, maxDiscount: data.data.maxDiscount });
      }
    } catch (err) {
      setCouponError(err.message || 'Failed to validate coupon');
    } finally { setIsValidatingCoupon(false); }
  };

  // Quick responsive validation as user types (debounced)
  useEffect(() => {
    const code = String(couponCode || '').trim();
    if (!code) {
      setCouponError('');
      setCouponInfo(null);
      setIsValidatingCoupon(false);
      return;
    }
    setIsValidatingCoupon(true);
    const timeoutId = setTimeout(async () => {
      try {
        const { response: res, data } = await apiFetch(`${API_BASE_URL}/coupons/validate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });
        if (!res.ok || !data?.success) {
          setCouponInfo(null);
          setCouponError(data?.message || 'Invalid coupon');
        } else {
          setCouponError('');
          setCouponInfo({ code: data.data.code, type: data.data.type, value: data.data.value, minAmount: data.data.minAmount, maxDiscount: data.data.maxDiscount });
        }
      } catch (err) {
        setCouponInfo(null);
        setCouponError(err.message || 'Failed to validate coupon');
      } finally {
        setIsValidatingCoupon(false);
      }
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [couponCode]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData || typeof formData !== 'object') {
      toast.error('Please complete shipping details first.', { position: 'bottom-center' });
      navigate('/complete-order', { state: location.state });
      return;
    }

    const requiredFields = ['firstName', 'lastName', 'email', 'address', 'city', 'state', 'country', 'postalCode'];
    const missingFields = requiredFields.filter((field) => {
      const val = formData[field];
      if (field === 'country' && val && typeof val === 'object') return !val.name;
      return !val || (typeof val === 'string' && val.trim() === '');
    });

    if (missingFields.length > 0) {
      toast.error(`Missing: ${missingFields.join(', ')}`, { position: 'bottom-center' });
      navigate('/complete-order', { state: location.state });
      return;
    }

    navigate('/choose-payment-method', {
      state: {
        formData,
        cartData: preparedCartData,
        selectedCurrency,
        convertedTotal,
        totalAfterDiscount,
        grandTotal,
        deliveryFee,
        source,
        product: navProduct,
        fromCart,
      },
    });
  };


  if (!cartData || !formData) {
    return <LoadingScreen fullScreen text="Preparing your checkout..." bgClassName="bg-[#FEF7DD]" />;
  }

  return (
      <div className="bg-[#FEF7DD] min-h-screen pt-8 sm:pt-16 md:pt-20 pb-4 sm:pb-6 px-2 sm:px-4 md:px-6">
        <div className="max-w-[1440px] mx-auto">
          {/* Cart Information Indicator */}
          {fromCart && cartData && (
            <div className="mb-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span className="text-primary font-medium">
                  Processing {cartData.itemCount} item{cartData.itemCount !== 1 ? 's' : ''} from your cart
                </span>
              </div>
            </div>
          )}
          
          {/* Back Button */}
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <button 
              type="button"
              onClick={() => navigate('/complete-order', { state: location.state })}
              className="w-6 h-6 sm:w-8 sm:h-8 bg-white rounded-full flex items-center justify-center 
                border border-black shadow-md hover:shadow-lg transition-all duration-200
                active:scale-95"
            >
              <FaArrowLeft className="text-black text-sm sm:text-lg" />
            </button>
            <div className="w-6 sm:w-8" />
          </div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#030303] mb-4">
            Complete Your Payment
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-start">
            <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-lg">
              <div className="text-center mb-8">
                <div className="mb-6">
                  <div className="w-20 h-20 mx-auto mb-4 bg-[#FEF9E6] rounded-full flex items-center justify-center">
                    <svg className="w-10 h-10 text-[#F7A600]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#2E3192] mb-3">
                    Ready to pay
                  </h2>
                  <p className="text-gray-600 text-base sm:text-lg mb-2">
                    Review your order summary, then continue to choose card or mobile money.
                  </p>
                  <p className="text-gray-500 text-sm sm:text-base">
                    You can pay securely with Visa, Mastercard, MTN, or Airtel on the next page.
                  </p>
                </div>

                <form onSubmit={handleSubmit}>
                  <button
                    type="submit"
                    className="w-full sm:w-80 md:w-64 lg:w-96 h-12 sm:h-14 md:h-14 lg:h-16 text-white text-lg sm:text-xl md:text-xl lg:text-2xl font-bold rounded-full transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl bg-[#F7A600] hover:opacity-95"
                  >
                    PAY NOW
                  </button>
                </form>
              </div>
            </div>

            <div className="transition-all duration-500 ease-in-out">
              {/* Coupon Box */}
              <div className="bg-white rounded-xl p-4 shadow mb-4">
                <div>
                <h3 className="font-bold mb-2">Have a coupon?</h3>
                <form onSubmit={applyCoupon} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className={`w-48 sm:flex-1 h-10 px-3 border rounded-lg bg-[#FEF7DD] focus:outline-none ${couponInfo ? 'border-green-400' : couponError ? 'border-red-400' : 'border-gray-300'}`}
                  />
                  <button type="submit" className="w-24 sm:w-auto px-3 sm:px-4 h-10 rounded-lg bg-[#FFA500] text-white font-semibold text-sm sm:text-base" disabled={isValidatingCoupon}>
                    {isValidatingCoupon ? 'Checking...' : 'Apply'}
                  </button>
                </form>
                {isValidatingCoupon && !couponError && !couponInfo && (
                  <p className="text-gray-600 text-sm mt-2">Validating code...</p>
                )}
                {couponError && <p className="text-red-600 text-sm mt-2">{couponError}</p>}
                {couponInfo && !couponError && (
                  <p className="text-green-700 text-sm mt-2">Coupon applied: {couponInfo.code}</p>
                )}
                </div>
              </div>

              <div className="bg-white rounded-1xl w-full font-['Typodermic'] p-6 shadow-lg relative overflow-hidden">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Subtotal</span>
                      {selectedCurrency !== 'RWF' ? (
                        <div className="flex flex-col items-end">
                          <span className="text-xs line-through">{formatFrw(cartSubtotal)}</span>
                          <span>{convertedSubtotal || formatFrw(cartSubtotal)}</span>
                        </div>
                      ) : (
                      <span>{formatFrw(cartSubtotal)}</span>
                      )}
                    </div>
                    {calculatedDiscount > 0 && (
                      <div className="flex justify-between text-sm text-green-700">
                        <span>Discount ({couponInfo?.code})</span>
                        {selectedCurrency !== 'RWF' ? (
                          <div className="flex flex-col items-end">
                            <span className="text-xs line-through">-{formatFrw(calculatedDiscount)}</span>
                            <span>-{convertedDiscount || formatFrw(calculatedDiscount)}</span>
                          </div>
                        ) : (
                        <span>-{formatFrw(calculatedDiscount)}</span>
                        )}
                      </div>
                    )}
                    {formData?.country && (
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>
                          Delivery to {typeof formData.country === 'object' ? formData.country.name : formData.country}
                          {deliveryFeeLoading ? ' (calculating…)' : ''}
                        </span>
                        {selectedCurrency !== 'RWF' ? (
                          <div className="flex flex-col items-end">
                            {deliveryFee > 0 ? (
                              <>
                                <span className="text-xs line-through">{formatFrw(deliveryFee)}</span>
                                <span>{convertedShipping || formatFrw(deliveryFee)}</span>
                              </>
                            ) : (
                              <span>{deliveryFeeLoading ? '…' : 'Free'}</span>
                            )}
                          </div>
                        ) : (
                          <span>{deliveryFee > 0 ? formatFrw(deliveryFee) : deliveryFeeLoading ? '…' : 'Free'}</span>
                        )}
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold">
                      <span>Total</span>
                      {selectedCurrency !== 'RWF' ? (
                        <div className="flex flex-col items-end">
                          <span className="text-xs line-through text-gray-500">{formatFrw(grandTotal)}</span>
                          <span className="text-[#FFA500]">{convertedTotal || formatFrw(grandTotal)}</span>
                        </div>
                      ) : (
                      <span className="text-[#FFA500]">{formatFrw(grandTotal)}</span>
                      )}
                    </div>
                    {selectedCurrency !== 'RWF' && (
                      <div className="pt-2 border-t border-gray-200">
                        <p className="text-xs text-gray-500 text-center">
                          {currencies.find(c => c.code === selectedCurrency)?.name}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="text-center mt-6">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Order Total</h3>
                    <p className="text-gray-500 text-sm">Click &quot;PAY NOW&quot; to choose card or mobile money.</p>
                    {calculatedDiscount > 0 && (
                      <p className="text-green-700 text-xs mt-2">
                        Coupon {couponInfo?.code} applied. New total:{' '}
                        {selectedCurrency !== 'RWF'
                          ? `${convertedTotal || grandTotal.toLocaleString()} (${formatFrw(grandTotal)})`
                          : formatFrw(grandTotal)}
                      </p>
                    )}
                  </div>
                </div>
            </div>
          </div>
        </div>
      </div>
  );
};

export default Pay;
