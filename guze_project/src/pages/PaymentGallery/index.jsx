import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import SwipeableImageGallery from '~components/gallery/SwipeableImageGallery';
import { formatCurrencySync, formatFrw, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';

const PaymentGallery = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [productDetails, setProductDetails] = useState(location.state?.productDetails || null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedPrice, setConvertedPrice] = useState('');

  const images = useMemo(() => {
    const raw = productDetails?.images?.additionalImages;
    return Array.isArray(raw) ? raw.filter(Boolean) : [];
  }, [productDetails]);

  useEffect(() => {
    if (!productDetails) {
      navigate('/artgallery');
    }
  }, [productDetails, navigate]);

  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);

      const priceNum = parseFloat(String(productDetails?.price || 200000).replace(/,/g, '')) || 200000;
      setConvertedPrice(formatCurrencySync(priceNum, currency));
    };

    updateCurrency();
    window.addEventListener('currency:updated', updateCurrency);
    return () => window.removeEventListener('currency:updated', updateCurrency);
  }, [productDetails?.price]);

  if (!productDetails) return null;

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-4 sm:pt-8 md:pt-12 pb-4 sm:pb-6 px-4 sm:px-6">
      <div className="max-w-[1440px] mx-auto">
        <div className="flex items-center justify-between mb-4 mt-20 sm:mt-10 sm:mb-6">
          <button
            type="button"
            onClick={() => navigate('/artgallery')}
            className="w-8 h-8 bg-white rounded-full flex items-center justify-center
              border border-black shadow-md hover:shadow-lg transition-all duration-200 active:scale-95"
          >
            <FaArrowLeft className="text-black text-lg" />
          </button>
          <div className="w-8" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 max-w-8xl mx-auto bg-white rounded-2xl p-6 sm:p-6 lg:p-8 shadow-[0_10px_30px_rgb(0,0,0,0.12)]">
          <div className="w-full min-h-[320px] sm:min-h-[400px] lg:min-h-[480px]">
            <SwipeableImageGallery
              images={images}
              title={productDetails.name}
              imageFit="cover"
              className="h-full min-h-[300px] sm:min-h-[380px] lg:min-h-[460px]"
              currentIndex={currentImageIndex}
              onIndexChange={setCurrentImageIndex}
            />
          </div>

          <div className="flex flex-col justify-between h-full p-2 sm:p-2 lg:ml-2">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-5xl xl:text-6xl font-bold text-black mb-4 sm:mb-6 lg:mb-10">
                {productDetails.name}
              </h1>

              <div className="space-y-4 sm:space-y-6 lg:space-y-8">
                <div>
                  <h2 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-black mb-2 lg:mb-4">Description:</h2>
                  <p className="text-sm sm:text-base lg:text-lg xl:text-xl text-gray-700 leading-relaxed">
                    {productDetails.description}
                  </p>
                </div>

                {productDetails.details?.material && (
                  <div>
                    <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-black mb-2">Material:</h2>
                    <p className="text-sm sm:text-base text-gray-700">{productDetails.details.material}</p>
                  </div>
                )}

                {productDetails.details?.size && (
                  <div>
                    <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-black mb-2">Size:</h2>
                    <p className="text-sm sm:text-base text-gray-700">{productDetails.details.size}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 lg:mt-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex flex-col items-center bg-[#fff3e0] px-6 py-2 rounded-xl shadow-md w-full sm:w-auto text-center gap-1">
                {selectedCurrency !== 'RWF' ? (
                  <>
                    <span className="text-sm text-gray-600 line-through">
                      {productDetails.price ? formatFrw(productDetails.price) : '200,000FRW'}
                    </span>
                    <span className="text-xl sm:text-2xl font-bold text-gray-900">{convertedPrice}</span>
                  </>
                ) : (
                  <span className="text-xl sm:text-2xl font-bold text-gray-900">
                    {productDetails.price ? formatFrw(productDetails.price) : '200,000FRW'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-black mb-4">Ready to Purchase?</h2>
            <p className="text-gray-600 mb-6">Proceed to secure checkout with your artwork details.</p>
            <button
              type="button"
              onClick={() => {
                const cartData = {
                  items: [{
                    id: productDetails.id,
                    name: productDetails.name,
                    price: parseFloat(productDetails.price) || 200000,
                    quantity: 1,
                    image: productDetails.images?.mainImage,
                    description: productDetails.description,
                    details: productDetails.details,
                  }],
                  subtotal: parseFloat(productDetails.price) || 200000,
                  shipping: 0,
                  total: parseFloat(productDetails.price) || 200000,
                  itemCount: 1,
                };
                navigateToCheckout(navigate, isAuthenticated, {
                  cartData,
                  source: 'gallery',
                  fromGallery: true,
                  productDetails,
                });
              }}
              className="w-full sm:w-auto bg-[#ffb400] text-white px-8 py-3 rounded-xl text-lg font-bold hover:bg-[#ffc133] shadow-lg active:scale-[0.98]"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentGallery;
