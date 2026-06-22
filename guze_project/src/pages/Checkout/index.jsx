import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import LoadingScreen from '../../components/LoadingScreen';
import Paymentinformation from '../../components/form/Paymentinformation';
import PaymentMethodModal from '../../components/checkout/PaymentMethodModal';
import { formatCurrencySync, formatFrw, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import { API_BASE_URL } from '~config/api';
import { apiFetch } from '~utils/apiClient';
import { toast } from 'react-hot-toast';

const Pay = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [formData, setFormData] = useState(location.state?.formData || null);
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState(null); // { code, type, value, minAmount, maxDiscount }
  const [couponError, setCouponError] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedSubtotal, setConvertedSubtotal] = useState('');
  const [convertedDiscount, setConvertedDiscount] = useState('');
  const [convertedTotal, setConvertedTotal] = useState('');
  const [convertedShipping, setConvertedShipping] = useState('');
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
  // Redirect to cart if no cart data and coming from cart
  if (fromCart && !cartData) {
    navigate('/cart');
      return;
    }

    // Check if user is authenticated
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', {
        state: {
          from: '/checkout',
          source,
          cartData,
          product: navProduct
        }
      });
      return;
    }

    // If coming from cart without form data, show payment form inline
    if (fromCart && cartData && !formData) {
      setShowPaymentForm(true);
    }
  }, [formData, cartData, fromCart, source, navProduct, navigate]);

  // Update formData when location state changes
  useEffect(() => {
    if (location.state?.formData) {
      setFormData(location.state.formData);
    }
  }, [location.state?.formData]);

  // Show loading state only if we don't have cart data
  if (!cartData) {
    return <LoadingScreen fullScreen text="Preparing your checkout..." bgClassName="bg-[#FEF7DD]" />;
  }


  const handlePaymentFormSubmit = (paymentFormData) => {
    // Update the form data and hide the payment form
    setFormData(paymentFormData);
    setShowPaymentForm(false);
  };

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
      
      // Convert total
      const totalNum = totalAfterDiscount || 0;
      setConvertedTotal(formatCurrencySync(totalNum, currency));
      
      // Convert shipping
      const shippingNum = cartData?.shipping || 0;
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
  }, [cartSubtotal, calculatedDiscount, totalAfterDiscount, cartData?.shipping]);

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
      shipping: cartData.shipping || 0,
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
  }, [cartData, cartSubtotal, totalAfterDiscount, calculatedDiscount, couponInfo]);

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
      setShowPaymentForm(true);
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
      setShowPaymentForm(true);
      return;
    }

    setOrderSuccess(null);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = ({ orderId, orderNumber, paymentMethod, paymentStatus }) => {
    setOrderSuccess({
      orderId,
      orderNumber,
      paymentMethod,
      paymentStatus: paymentStatus || 'pending',
    });
    setShowPaymentModal(false);
  };


  // Show payment form if coming from cart without form data
  if (showPaymentForm) {
    return (
      <div className="bg-[#FEF7DD] min-h-screen pt-8 sm:pt-16 md:pt-20 pb-4 sm:pb-6 px-2 sm:px-4 md:px-6">
        <div className="max-w-[1440px] mx-auto">
          {/* Cart Information Indicator */}
          <div className="mb-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <span className="text-primary font-medium">
                Processing {cartData.itemCount} item{cartData.itemCount !== 1 ? 's' : ''} from your cart
              </span>
            </div>
          </div>
          
          {/* Back Button */}
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <button 
              onClick={() => navigate('/cart')}
              className="w-6 h-6 sm:w-8 sm:h-8 bg-white rounded-full flex items-center justify-center 
                border border-black shadow-md hover:shadow-lg transition-all duration-200
                active:scale-95"
            >
              <FaArrowLeft className="text-black text-sm sm:text-lg" />
            </button>
            <div className="w-6 sm:w-8" />
          </div>
          
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#030303] mb-4">
            Complete Your Order
          </h1>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Payment Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-lg font-bold mb-4">Payment Information</h2>
              <Paymentinformation 
                onSubmit={handlePaymentFormSubmit}
                cartData={cartData}
                fromCart={fromCart}
              />
            </div>
            
            {/* Cart Summary */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-lg font-bold mb-4">Order Summary</h2>
              <div className="space-y-3">
                {cartData.items.map((item) => {
                  const itemTotal = (item.price || 0) * (item.quantity || 1);
                  return (
                  <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <img 
                      src={item.image} 
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium text-sm">{item.name}</h3>
                      <p className="text-gray-500 text-xs">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                        {selectedCurrency !== 'RWF' ? (
                          <div className="flex flex-col items-end">
                            <p className="text-xs text-gray-500 line-through">{formatFrw(itemTotal)}</p>
                            <p className="font-bold text-sm">{formatCurrencySync(itemTotal, selectedCurrency)}</p>
                    </div>
                        ) : (
                          <p className="font-bold text-sm">{formatFrw(itemTotal)}</p>
                        )}
                  </div>
                    </div>
                  );
                })}
                <div className="border-t pt-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold">Total</span>
                    {selectedCurrency !== 'RWF' ? (
                      <div className="flex flex-col items-end">
                        <span className="text-xs text-gray-500 line-through">{formatFrw(totalAfterDiscount)}</span>
                        <span className="font-bold text-lg text-[#ffb400]">{convertedTotal || formatFrw(totalAfterDiscount)}</span>
                      </div>
                    ) : (
                      <span className="font-bold text-lg text-[#ffb400]">{formatFrw(totalAfterDiscount)}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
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
              onClick={() => navigate(-1)}
              className="w-6 h-6 sm:w-8 sm:h-8 bg-white rounded-full flex items-center justify-center 
                border border-black shadow-md hover:shadow-lg transition-all duration-200
                active:scale-95"
            >
              <FaArrowLeft className="text-black text-sm sm:text-lg" />
            </button>
            <div className="w-6 sm:w-8" />
          </div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#030303] mb-4">
            {showPaymentModal ? 'Choose your payment method' : 'Complete Your Payment'}
          </h1>

          {orderSuccess && (
            <div className={`mb-6 rounded-xl border p-4 ${
              orderSuccess.paymentStatus === 'paid'
                ? 'border-green-300 bg-green-50 text-green-800'
                : 'border-[#3F4491]/30 bg-[#FEF7DD] text-[#3F4491]'
            }`}>
              <p className="font-bold">
                {orderSuccess.paymentStatus === 'paid'
                  ? 'Payment completed!'
                  : 'Order created — complete payment on your phone or in the TouchPay window.'}
              </p>
              <p className="mt-1 text-sm">
                Order <strong>{orderSuccess.orderNumber}</strong> — {orderSuccess.paymentMethod}
                {orderSuccess.paymentStatus === 'pending' &&
                  ' · If you paid by phone, approve the MoMo prompt. For card, finish in the TouchPay window.'}
              </p>
              <button
                type="button"
                onClick={() => navigate(`/orders/${orderSuccess.orderId}`)}
                className="mt-3 text-sm font-semibold text-[#3F4491] underline hover:opacity-80"
              >
                View order details
              </button>
            </div>
          )}

          {showPaymentModal ? (
            <PaymentMethodModal
              embedded
              isOpen={showPaymentModal}
              onClose={() => setShowPaymentModal(false)}
              onSuccess={handlePaymentSuccess}
              formData={formData}
              cartData={preparedCartData}
              selectedCurrency={selectedCurrency}
              convertedTotal={convertedTotal}
              totalAfterDiscount={totalAfterDiscount}
            />
          ) : (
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
                    Review your order summary, then choose card or mobile money on this page.
                  </p>
                  <p className="text-gray-500 text-sm sm:text-base">
                    You can pay securely with Visa, Mastercard, MTN, or Airtel.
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
                    <div className="flex justify-between text-base font-bold">
                      <span>Total</span>
                      {selectedCurrency !== 'RWF' ? (
                        <div className="flex flex-col items-end">
                          <span className="text-xs line-through text-gray-500">{formatFrw(totalAfterDiscount)}</span>
                          <span className="text-[#FFA500]">{convertedTotal || formatFrw(totalAfterDiscount)}</span>
                        </div>
                      ) : (
                      <span className="text-[#FFA500]">{formatFrw(totalAfterDiscount)}</span>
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
                    <p className="text-gray-500 text-sm">Click &quot;PAY NOW&quot; to open payment options (card or mobile money).</p>
                    {calculatedDiscount > 0 && (
                      <p className="text-green-700 text-xs mt-2">
                        Coupon {couponInfo?.code} applied. New total:{' '}
                        {selectedCurrency !== 'RWF'
                          ? `${convertedTotal || totalAfterDiscount.toLocaleString()} (${formatFrw(totalAfterDiscount)})`
                          : formatFrw(totalAfterDiscount)}
                      </p>
                    )}
                  </div>
                </div>
            </div>
          </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Pay;
