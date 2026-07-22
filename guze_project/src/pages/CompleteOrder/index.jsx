import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import LoadingScreen from '~components/LoadingScreen';
import Paymentinformation from '~components/form/Paymentinformation';
import { formatCurrencySync, formatFrw, getSelectedCurrency } from '~components/CurrencySelector';
import { fetchDeliveryFeeQuote } from '~api/deliveryFeesService';
import { updateRegionalPricingFromCountry, getRegionalPricing } from '~utils/regionalPricing';

const CompleteOrder = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const source = location.state?.source;
  const navCartData = location.state?.cartData || null;
  const navProduct = location.state?.product || location.state?.productDetails || null;
  const isProductFlow = useMemo(
    () => !!(source === 'product' && navProduct) || !!(navProduct && !location.state?.fromCart),
    [source, navProduct, location.state?.fromCart]
  );

  const cartData = useMemo(() => {
    if (isProductFlow && navProduct) {
      const p = navProduct;
      const price = parseFloat(p?.price) || 0;
      return (
        location.state?.cartData || {
          items: [
            {
              id: p?.id,
              name: p?.name || p?.title || 'Item',
              description: p?.description || '',
              price,
              quantity: 1,
              image: p?.images?.mainImage || p?.image || '',
              material: p?.details?.material || '',
              size: p?.details?.size || '',
              washable: p?.details?.washable !== false,
            },
          ],
          subtotal: price,
          shipping: 0,
          total: price,
          itemCount: 1,
        }
      );
    }
    return navCartData;
  }, [isProductFlow, navProduct, navCartData, location.state?.cartData]);

  const fromCart = location.state?.fromCart ?? !isProductFlow;

  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [deliveryFeeLoading, setDeliveryFeeLoading] = useState(false);
  const [previewCountry, setPreviewCountry] = useState(null);
  const [pricingRegion, setPricingRegion] = useState(() => getRegionalPricing());

  const baseCartSubtotal = useMemo(
    () => Number(cartData?.subtotal || cartData?.total || 0),
    [cartData]
  );

  const cartSubtotal = useMemo(
    () => baseCartSubtotal,
    [baseCartSubtotal]
  );

  const grandTotal = useMemo(
    () => Math.max(0, Math.round((cartSubtotal + deliveryFee) * 100) / 100),
    [cartSubtotal, deliveryFee]
  );

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login', {
        state: {
          from: '/complete-order',
          ...location.state,
        },
      });
      return;
    }

    if (!cartData) {
      navigate(fromCart ? '/cart' : '/');
    }
  }, [cartData, fromCart, navigate, location.state]);

  useEffect(() => {
    const updateCurrency = () => setSelectedCurrency(getSelectedCurrency());
    updateCurrency();
    window.addEventListener('currency:updated', updateCurrency);
    return () => window.removeEventListener('currency:updated', updateCurrency);
  }, []);

  useEffect(() => {
    const onPricingUpdate = () => setPricingRegion(getRegionalPricing());
    window.addEventListener('pricing:updated', onPricingUpdate);
    window.addEventListener('currency:updated', onPricingUpdate);
    return () => {
      window.removeEventListener('pricing:updated', onPricingUpdate);
      window.removeEventListener('currency:updated', onPricingUpdate);
    };
  }, []);

  const loadDeliveryFee = useCallback(async (countryValue, subtotal) => {
    if (!countryValue) {
      setDeliveryFee(0);
      return;
    }
    const country =
      typeof countryValue === 'object' ? countryValue.name || '' : String(countryValue).trim();
    const countryCode =
      typeof countryValue === 'object' ? countryValue.code || '' : '';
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
  }, []);

  useEffect(() => {
    if (previewCountry) loadDeliveryFee(previewCountry, cartSubtotal);
    else setDeliveryFee(0);
  }, [previewCountry, cartSubtotal, loadDeliveryFee]);

  const handleCountryPreview = useCallback(async (country) => {
    setPreviewCountry(country);
    const countryName = typeof country === 'object' ? country?.name : country;
    const countryCode = typeof country === 'object' ? country?.code : null;
    if (countryName || countryCode) {
      await updateRegionalPricingFromCountry(countryName, countryCode);
      setPricingRegion(getRegionalPricing());
    }
  }, []);

  const handleFormSubmit = (formData) => {
    navigate('/checkout', {
      state: {
        ...location.state,
        formData,
        cartData,
        fromCart,
        source,
        product: navProduct,
        productDetails: location.state?.productDetails || navProduct,
      },
    });
  };

  if (!cartData) {
    return (
      <LoadingScreen fullScreen text="Preparing your order..." bgClassName="bg-[#FEF7DD]" />
    );
  }

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-8 sm:pt-16 md:pt-20 pb-4 sm:pb-6 px-2 sm:px-4 md:px-6">
      <div className="max-w-[1440px] mx-auto">
        {fromCart && (
          <div className="mb-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-primary rounded-full" />
              <span className="text-primary font-medium">
                Processing {cartData.itemCount} item{cartData.itemCount !== 1 ? 's' : ''} from your
                cart
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <button
            type="button"
            onClick={() => navigate(fromCart ? '/cart' : -1)}
            className="w-6 h-6 sm:w-8 sm:h-8 bg-white rounded-full flex items-center justify-center border border-black shadow-md hover:shadow-lg transition-all duration-200 active:scale-95"
            aria-label="Go back"
          >
            <FaArrowLeft className="text-black text-sm sm:text-lg" />
          </button>
          <div className="w-6 sm:w-8" />
        </div>

        <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-[#030303] mb-4">
          Complete Your Order
        </h1>
        <p className="text-sm text-gray-600 mb-6 max-w-2xl">
          Enter your delivery details below. You will review your total and pay on the next step.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-lg font-bold mb-4">Delivery Information</h2>
            <Paymentinformation
              onSubmit={handleFormSubmit}
              onCountryChange={handleCountryPreview}
              cartData={cartData}
              fromCart={fromCart}
            />
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 h-fit lg:sticky lg:top-24">
            <h2 className="text-lg font-bold mb-4">Order Summary</h2>
            {pricingRegion?.multiplier && pricingRegion.multiplier !== 1 && (
              <p className="mb-3 rounded-lg bg-[#FEF7DD] px-3 py-2 text-xs text-[#333B8A]">
                {pricingRegion.continent} regional pricing applied (×{Number(pricingRegion.multiplier).toFixed(2)})
              </p>
            )}
            <div className="space-y-3">
              {(cartData.items || []).map((item) => {
                const itemTotal = (item.price || 0) * (item.quantity || 1);
                return (
                  <div
                    key={item.id ?? item.name}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    <img
                      src={item.image || item.product_image}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm truncate">{item.name}</h3>
                      <p className="text-gray-500 text-xs">Qty: {item.quantity || 1}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {selectedCurrency !== 'RWF' ? (
                        <div className="flex flex-col items-end">
                          <p className="text-xs text-gray-500 line-through">{formatFrw(itemTotal)}</p>
                          <p className="font-bold text-sm">
                            {formatCurrencySync(itemTotal, selectedCurrency)}
                          </p>
                        </div>
                      ) : (
                        <p className="font-bold text-sm">{formatFrw(itemTotal)}</p>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between items-center text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatFrw(cartSubtotal)}</span>
                </div>
                {previewCountry && (
                  <div className="flex justify-between items-center text-sm text-gray-600">
                    <span>
                      Delivery
                      {deliveryFeeLoading ? ' (calculating…)' : ''}
                    </span>
                    <span>
                      {deliveryFee > 0
                        ? formatFrw(deliveryFee)
                        : deliveryFeeLoading
                          ? '…'
                          : 'Free'}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="font-bold">Estimated total</span>
                  {selectedCurrency !== 'RWF' ? (
                    <div className="flex flex-col items-end">
                      <span className="text-xs text-gray-500 line-through">
                        {formatFrw(grandTotal)}
                      </span>
                      <span className="font-bold text-lg text-[#ffb400]">
                        {formatCurrencySync(grandTotal, selectedCurrency)}
                      </span>
                    </div>
                  ) : (
                    <span className="font-bold text-lg text-[#ffb400]">{formatFrw(grandTotal)}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompleteOrder;
