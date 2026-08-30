import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaStar } from 'react-icons/fa';
import { formatCurrencySync, formatFrw, getSelectedCurrency } from "~components/CurrencySelector"
import ProductImageGrid from '~components/gallery/ProductImageGrid';
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';
import { buildAuthHeaders, getStoredAuthToken, handleUnauthorizedResponse } from '~utils/authSession';
import LoadingScreen from '~components/LoadingScreen';
import { API_BASE_URL, PRODUCT_IMAGE_BASE } from '~config/api';

const Payment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, token: authToken } = useAuth();
  const [productDetails, setProductDetails] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [ratedLocked, setRatedLocked] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [pendingRating, setPendingRating] = useState(0);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [serverAverage, setServerAverage] = useState(0);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedPrice, setConvertedPrice] = useState('');

  // Helper function to build image URLs from product data
  const buildImageUrls = (product) => {
    if (!product) return [];
    
    const images = [];
    // Check if images are already in the correct format
    if (product.images && Array.isArray(product.images.additionalImages)) {
      return product.images.additionalImages.filter(Boolean);
    }
    
    // Build from database fields
    if (product.frontimage) images.push(`${PRODUCT_IMAGE_BASE}${product.frontimage}`);
    if (product.image1) images.push(`${PRODUCT_IMAGE_BASE}${product.image1}`);
    if (product.image2) images.push(`${PRODUCT_IMAGE_BASE}${product.image2}`);
    if (product.image3) images.push(`${PRODUCT_IMAGE_BASE}${product.image3}`);
    if (product.image4) images.push(`${PRODUCT_IMAGE_BASE}${product.image4}`);
    
    // Fallback: check if images array exists (from Store page)
    if (images.length === 0 && product.images && Array.isArray(product.images)) {
      product.images.forEach(img => {
        if (typeof img === 'string') {
          images.push(img);
        } else if (img?.url) {
          images.push(img.url);
        }
      });
    }
    
    return images.filter(Boolean);
  };

  // Fetch full product details from API
  useEffect(() => {
    const fetchProductDetails = async (productId) => {
      if (!productId || productId === 'cart-checkout') return;
      
      setLoadingProduct(true);
      try {
        const res = await fetch(`${API_BASE_URL}/products/${productId}`);
        if (!res.ok) throw new Error('Failed to fetch product');
        
        const productData = await res.json();
        
        // Build image URLs from database fields
        const additionalImages = [];
        if (productData.frontimage) additionalImages.push(`${PRODUCT_IMAGE_BASE}${productData.frontimage}`);
        if (productData.image1) additionalImages.push(`${PRODUCT_IMAGE_BASE}${productData.image1}`);
        if (productData.image2) additionalImages.push(`${PRODUCT_IMAGE_BASE}${productData.image2}`);
        if (productData.image3) additionalImages.push(`${PRODUCT_IMAGE_BASE}${productData.image3}`);
        if (productData.image4) additionalImages.push(`${PRODUCT_IMAGE_BASE}${productData.image4}`);
        
        // Update product details with complete data
        setProductDetails(prev => ({
          ...prev,
          id: productData.id,
          name: productData.title || prev?.name,
          title: productData.title || prev?.name,
          price: String(productData.price || prev?.price || ''),
          description: productData.details || productData.description || prev?.description || '',
          details: {
            material: productData.material || prev?.details?.material || '',
            size: productData.size || prev?.details?.size || '',
            washable: productData.washable ?? prev?.details?.washable
          },
          images: {
            mainImage: additionalImages[0] || prev?.images?.mainImage || '',
            additionalImages: additionalImages.length > 0 ? additionalImages : (prev?.images?.additionalImages || [])
          }
        }));
      } catch (error) {
        console.error('Error fetching product details:', error);
      } finally {
        setLoadingProduct(false);
      }
    };

    const productId = location.state?.productDetails?.id;
    if (productId) {
      fetchProductDetails(productId);
    }
  }, [location.state?.productDetails?.id]);

  const proceedToCheckout = () => {
    if (!productDetails) return;
    const payload = {
      source: location.state?.cartData ? 'cart' : 'product',
      cartData: location.state?.cartData || null,
      product: productDetails
    };
    navigateToCheckout(navigate, isAuthenticated, payload);
  };

  useEffect(() => {
    if (location.state?.productDetails) {
      const incomingProduct = location.state.productDetails;
      
      // Build image URLs if not already built
      let additionalImages = [];
      if (incomingProduct.images?.additionalImages && Array.isArray(incomingProduct.images.additionalImages)) {
        additionalImages = incomingProduct.images.additionalImages;
      } else {
        // Build from raw product data if available
        additionalImages = buildImageUrls(incomingProduct);
      }
      
      // If no images found, try to use existing structure
      if (additionalImages.length === 0 && incomingProduct.images) {
        if (Array.isArray(incomingProduct.images)) {
          additionalImages = incomingProduct.images.map(img => 
            typeof img === 'string' ? img : (img?.url || img)
          ).filter(Boolean);
        }
      }
      
      setProductDetails({
        ...incomingProduct,
        name: incomingProduct.name || incomingProduct.title,
        images: {
          mainImage: additionalImages[0] || '',
          additionalImages: additionalImages.length > 0 ? additionalImages : [incomingProduct.images?.mainImage || ''].filter(Boolean)
        }
      });
      
      try {
        const initial = Array.isArray(incomingProduct.reviews)
          ? incomingProduct.reviews
          : [];
        setReviews(initial);
      } catch {}
      
      // Reset image index when product changes
      setCurrentImageIndex(0);
    } else if (location.state?.cartData) {
      // Handle cart data - create a mock product for display
      const cartData = location.state.cartData;
      setProductDetails({
        id: 'cart-checkout',
        title: 'Cart Checkout',
        price: cartData.total,
        images: {
          mainImage: '/placeholder-cart.jpg',
          additionalImages: []
        },
        reviews: []
      });
    } else {
      navigate('/store');
    }
  }, [location, navigate]);

  const averageRating = useMemo(() => {
    const list = Array.isArray(reviews) ? reviews : [];
    if (!list.length) return 0;
    const sum = list.reduce((acc, r) => acc + (Number(r?.rating) || 0), 0);
    return Math.round((sum / list.length) * 10) / 10;
  }, [reviews]);

  const displayedRating = useMemo(() => {
    return (hoverRating || userRating || serverAverage || averageRating) || 0;
  }, [hoverRating, userRating, serverAverage, averageRating]);

  useEffect(() => {
    // Load current user's rating for this product if available
    const token = authToken || getStoredAuthToken();
    const productId = productDetails?.id;
    if (!token || !productId) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/products/me/ratings`, {
          headers: buildAuthHeaders(),
        });
        if (!res.ok) return;
        const data = await res.json();
        const found = (data.items || []).find((r) => Number(r.productId) === Number(productId));
        if (found) {
          setUserRating(Number(found.rating) || 0);
          setRatedLocked(true);
        }
      } catch {}
    })();
  }, [productDetails, authToken]);

  useEffect(() => {
    // Fetch product average rating from DB for display
    const productId = productDetails?.id;
    if (!productId) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/products/${productId}/ratings`);
        if (!res.ok) return;
        const data = await res.json();
        setServerAverage(Number(data.average) || 0);
      } catch {}
    })();
  }, [productDetails]);

  // Currency conversion effect
  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);
      
      if (productDetails?.price) {
        const priceNum = parseFloat(String(productDetails.price).replace(/,/g, '')) || 0;
        const formatted = formatCurrencySync(priceNum, currency);
        setConvertedPrice(formatted);
      }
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
  }, [productDetails?.price]);

  // Get images array safely
  const images = useMemo(() => {
    return productDetails?.images?.additionalImages || 
           (productDetails?.images && Array.isArray(productDetails.images) 
             ? productDetails.images.map(img => typeof img === 'string' ? img : (img?.url || ''))
             : []) || 
           [];
  }, [productDetails]);

  // Reset image index if out of bounds
  useEffect(() => {
    if (images.length > 0 && currentImageIndex >= images.length) {
      setCurrentImageIndex(0);
    }
  }, [images.length, currentImageIndex]);

  const washableLabel = useMemo(() => {
    const w = productDetails?.details?.washable;
    if (w === true || w === 1 || w === '1' || w === 'true') return 'Yes';
    if (w === false || w === 0 || w === '0' || w === 'false') return 'No';
    return w ? String(w) : '—';
  }, [productDetails?.details?.washable]);

  const handlePayNow = () => {
    const cartData = {
      items: [{
        id: productDetails?.id,
        name: productDetails?.name || productDetails?.title || 'Product',
        price: parseFloat(productDetails?.price) || 0,
        quantity: 1,
        image: displayImages[0] || productDetails?.images?.mainImage || '',
        description: productDetails?.description || '',
        details: productDetails?.details || {},
      }],
      subtotal: parseFloat(productDetails?.price) || 0,
      shipping: 0,
      total: parseFloat(productDetails?.price) || 0,
      itemCount: 1,
    };

    navigateToCheckout(navigate, isAuthenticated, {
      cartData,
      source: 'product',
      fromPayment: true,
      productDetails,
    });
  };

  if (!productDetails || loadingProduct) {
    return <LoadingScreen fullScreen text="Loading product..." bgClassName="bg-[#FEF7DD]" />;
  }

  // Ensure we have at least one image
  const displayImages = images.length > 0 ? images : ['/placeholder-image.jpg'];

  return (
    <div className="bg-[#FEF7DD] min-h-screen pt-16 sm:pt-20 md:pt-24 pb-6 sm:pb-8 px-3 sm:px-4 md:px-6">
      <div className="max-w-[1440px] mx-auto">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <button 
            onClick={() => navigate('/store')}
            className="w-8 h-8 bg-white rounded-full flex items-center justify-center 
              border border-black shadow-md hover:shadow-lg transition-all duration-200
              active:scale-95"
          >
            <FaArrowLeft className="text-black text-lg" />
          </button>
          <div className="w-8" /> {/* Spacer for alignment */}
        </div>
        <h1 className="text-xl sm:text-3xl md:text-3xl font-bold text-[#030303]">
          Payment
        </h1>

        {/* Product card — matches payment mockup */}
        <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
          <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr]">
            {/* Left — image + dot pagination */}
            <div className="flex flex-col justify-center border-b border-gray-200 p-5 sm:p-6 md:border-b-0 md:border-r">
              <ProductImageGrid
                variant="payment"
                images={displayImages}
                title={productDetails?.name || productDetails?.title || 'Product'}
                currentIndex={currentImageIndex}
                onIndexChange={setCurrentImageIndex}
              />
            </div>

            {/* Right — details, price, pay */}
            <div className="flex flex-col p-5 sm:p-6 md:min-h-[320px]">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold leading-tight text-[#030303] sm:text-xl md:text-2xl">
                  {productDetails?.name || productDetails?.title || 'Product'}
                </h2>
                <div className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                  <div className="flex items-center gap-1.5">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <button
                        key={i}
                        type="button"
                        disabled={ratedLocked || savingReview}
                        onMouseEnter={() => !ratedLocked && setHoverRating(i)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => {
                          if (ratedLocked || savingReview) return;
                          if (!isAuthenticated()) {
                            setReviewMessage('Sign in to leave a review.');
                            navigate('/login', {
                              state: {
                                from: '/payment',
                                productDetails,
                              },
                            });
                            return;
                          }
                          setPendingRating(i);
                          setUserRating(i);
                          setReviewMessage('');
                        }}
                        className="focus:outline-none disabled:cursor-default"
                        aria-label={`Rate ${i} star`}
                      >
                        <FaStar
                          className={`text-sm sm:text-base ${
                            i <= Math.round(displayedRating) ? 'text-[#FFA500]' : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-sm font-medium text-gray-500">{displayedRating}</span>
                  </div>
                  {reviewMessage && (
                    <p className="max-w-[220px] text-right text-xs text-gray-500">{reviewMessage}</p>
                  )}
                </div>
              </div>

              {!ratedLocked && pendingRating > 0 && isAuthenticated() && (
                <div className="mt-3 rounded-xl border border-[#333B8A]/10 bg-[#FEF7DD]/60 p-3">
                  <label className="mb-1.5 block text-xs font-medium text-[#333B8A]">
                    Share your experience (optional)
                  </label>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value.slice(0, 600))}
                    rows={3}
                    placeholder="What did you like about Guze / this product?"
                    className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-[#FFA500]"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={() => {
                        setPendingRating(0);
                        setReviewComment('');
                        setUserRating(0);
                      }}
                      className="rounded-full px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={async () => {
                        const productId = productDetails?.id;
                        if (!productId || !pendingRating) return;
                        if (!isAuthenticated() || !(authToken || getStoredAuthToken())) {
                          setReviewMessage('Sign in to leave a review.');
                          navigate('/login', {
                            state: {
                              from: '/payment',
                              productDetails,
                            },
                          });
                          return;
                        }
                        try {
                          setSavingReview(true);
                          setReviewMessage('');
                          const saveRes = await fetch(`${API_BASE_URL}/products/${productId}/ratings`, {
                            method: 'POST',
                            headers: buildAuthHeaders(),
                            body: JSON.stringify({
                              rating: pendingRating,
                              comment: reviewComment.trim() || undefined,
                            }),
                          });
                          if (!saveRes.ok) {
                            if (handleUnauthorizedResponse(saveRes)) {
                              setReviewMessage('Your session expired. Please sign in again.');
                              navigate('/login', {
                                state: {
                                  from: '/payment',
                                  productDetails,
                                },
                              });
                              return;
                            }
                            const err = await saveRes.json().catch(() => ({}));
                            throw new Error(err.error || err.message || 'Could not save review');
                          }
                          setUserRating(pendingRating);
                          setRatedLocked(true);
                          setPendingRating(0);
                          setReviewMessage('Thanks — your review was saved.');
                          const res = await fetch(`${API_BASE_URL}/products/${productId}/ratings`);
                          if (res.ok) {
                            const data = await res.json();
                            setServerAverage(Number(data?.average) || 0);
                            try {
                              window.dispatchEvent(new Event('ratings:updated'));
                            } catch {}
                          }
                        } catch (e) {
                          setReviewMessage(e instanceof Error ? e.message : 'Could not save review');
                        } finally {
                          setSavingReview(false);
                        }
                      }}
                      className="rounded-full bg-[#333B8A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2c2c6c] disabled:opacity-60"
                    >
                      {savingReview ? 'Saving…' : 'Submit review'}
                    </button>
                  </div>
                </div>
              )}

              <p className="mt-3 text-sm leading-relaxed text-gray-500 sm:text-base">
                {productDetails?.description || 'No description available.'}
              </p>

              <div className="mt-4 space-y-1 text-sm text-gray-400">
                <p>
                  <span className="font-medium text-gray-400">Material: </span>
                  {productDetails?.details?.material || '—'}
                </p>
                <p>
                  <span className="font-medium text-gray-400">Size: </span>
                  {productDetails?.details?.size || '—'}
                </p>
                <p>
                  <span className="font-medium text-gray-400">Washable: </span>
                  {washableLabel}
                </p>
              </div>

              <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-8">
                <div className="rounded-xl bg-white px-4 py-2.5 shadow-[4px_6px_26px_-4px_rgba(0,0,0,0.25)]">
                  {selectedCurrency !== 'RWF' ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-gray-500 line-through sm:text-sm">
                        {formatFrw(productDetails?.price)}
                      </span>
                      <span className="text-base font-bold text-[#2c2c6c] sm:text-lg">
                        {convertedPrice || formatFrw(productDetails?.price)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-base font-bold text-[#2c2c6c] sm:text-lg">
                      {formatFrw(productDetails?.price)}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handlePayNow}
                  className="rounded-full bg-[#FFA500] px-8 py-2.5 text-sm font-bold uppercase tracking-wide text-[#2c2c6c] shadow-[0_4px_8px_-1px_rgba(0,0,0,0.2)] transition-all duration-200 hover:bg-[#ffb400] hover:shadow-[0_8px_16px_-2px_rgba(0,0,0,0.25)] active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#ffb400]/50 sm:px-10 sm:py-3 sm:text-base"
                >
                  PAY NOW
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Checkout information */}
        <div className="mt-8 sm:mt-10">
          <div className="text-center">
            <h3 className="text-lg font-bold text-black sm:text-xl">
              Ready to Complete Your Purchase?
            </h3>
            <p className="mt-2 text-sm text-gray-600 sm:text-base">
              Click &quot;PAY NOW&quot; above to proceed to secure checkout where you can enter your payment details and shipping address.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment; 