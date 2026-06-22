import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaTrash, FaArrowLeft, FaShoppingCart } from 'react-icons/fa';
import BlueSmokeLoader from '../../components/BlueSmokeLoader';
import LoadingScreen from '../../components/LoadingScreen';
import { toast } from 'react-hot-toast';
import { formatCurrencySync, formatFrw, getSelectedCurrency, currencies } from "~components/CurrencySelector";
import { API_BASE_URL, IMAGE_BASE, PRODUCT_IMAGE_BASE } from '~config/api';
import {
  fetchGuestCartProducts,
  updateGuestCartQuantity,
  removeFromGuestCart,
} from '~utils/guestStorage';
import { handleUnauthorizedResponse } from '~utils/authSession';
import { useAuth } from '~contexts/AuthContext';
import { navigateToCheckout } from '~utils/checkoutAuth';

const Cart = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading, token: authToken, logout } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(null);
  const [updatingItemId, setUpdatingItemId] = useState(null);
  const [selectedCurrency, setSelectedCurrency] = useState('RWF');
  const [convertedTotal, setConvertedTotal] = useState('');

  // Fetch cart items from backend
  const fetchCartItems = useCallback(async () => {
    if (authLoading) return;
    try {
      setLoading(true);
      if (!isAuthenticated() || !authToken) {
        const guestItems = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE);
        setCartItems(guestItems);
        setError(null);
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/cart`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      
      if (handleUnauthorizedResponse(response)) {
        logout();
        const guestItems = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE);
        setCartItems(guestItems);
        setError(null);
        setLoading(false);
        return;
      }

      if (!response.ok) {
        const guestItems = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE);
        setCartItems(guestItems);
        setLoading(false);
        return;
      }

      const data = await response.json();
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const items = rawItems.map(p => ({
        id: p.productId,
        name: p.title || 'Product',
        image: p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : '/placeholder-image.jpg',
        price: p.price,
        quantity: p.quantity,
        description: p.description || p.details || '',
        material: p.material || '',
        size: p.size || '',
        washable: p.washable || 'Yes'
      }));
      
      setCartItems(items);
      setError(null);
    } catch (err) {
      console.error('Error fetching cart items:', err);
      setError('Failed to load cart items');
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  }, [authLoading, authToken, isAuthenticated, logout]);

  useEffect(() => {
    if (!authLoading) fetchCartItems();
  }, [fetchCartItems, authLoading]);

  // Listen for cart updates
  useEffect(() => {
    const onCartUpdated = () => fetchCartItems();
    window.addEventListener('cart:updated', onCartUpdated);
    return () => window.removeEventListener('cart:updated', onCartUpdated);
  }, [fetchCartItems]);

  const updateQuantity = async (itemId, action) => {
    const current = cartItems.find(i => i.id === itemId);
    if (!current) return;

    const nextQty = action === 'increase' ? current.quantity + 1 : Math.max(0, current.quantity - 1);

    if (!isAuthenticated() || !authToken) {
      const previousItems = cartItems;
      let nextItems;
      if (nextQty === 0) {
        nextItems = previousItems.filter(i => i.id !== itemId);
        removeFromGuestCart(itemId);
      } else {
        nextItems = previousItems.map(i => i.id === itemId ? { ...i, quantity: nextQty } : i);
        updateGuestCartQuantity(itemId, nextQty);
      }
      setCartItems(nextItems);
      toast.success(nextQty === 0 ? 'Item removed from cart' : 'Cart updated');
      return;
    }

    // Optimistic update
    const previousItems = cartItems;
    let nextItems;
    if (nextQty === 0) {
      nextItems = previousItems.filter(i => i.id !== itemId);
    } else {
      nextItems = previousItems.map(i => i.id === itemId ? { ...i, quantity: nextQty } : i);
    }
    setCartItems(nextItems);
    setUpdatingItemId(itemId);

    try {
      const response = await fetch(`${API_BASE_URL}/cart/${itemId}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: nextQty })
      });

      if (handleUnauthorizedResponse(response)) {
        logout();
        return;
      }

      if (!response.ok) {
        // Rollback on failure
        setCartItems(previousItems);
        toast.error('Failed to update cart');
        return;
      }

      toast.success(nextQty === 0 ? 'Item removed from cart' : 'Cart updated');
      window.dispatchEvent(new Event('cart:updated'));
    } catch (err) {
      console.error('Error updating quantity:', err);
      setCartItems(previousItems);
      toast.error('Failed to update cart');
    } finally {
      setUpdatingItemId(null);
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      if (!isAuthenticated() || !authToken) {
        removeFromGuestCart(itemId);
        setCartItems(prev => prev.filter(i => i.id !== itemId));
        toast.success('Item removed from cart');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/cart/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });

      if (handleUnauthorizedResponse(response)) {
        logout();
        return;
      }

      if (response.ok) {
        setCartItems(prev => prev.filter(i => i.id !== itemId));
        toast.success('Item removed from cart');
        window.dispatchEvent(new Event('cart:updated'));
      }
    } catch (err) {
      console.error('Error removing item:', err);
      toast.error('Failed to remove item');
    }
  };

  const calculateTotal = useMemo(() => {
    return cartItems.reduce((total, item) => total + (Number(item.price) * Number(item.quantity)), 0).toFixed(2);
  }, [cartItems]);

  // Currency conversion effect
  useEffect(() => {
    const updateCurrency = () => {
      const currency = getSelectedCurrency();
      setSelectedCurrency(currency);
      
      const totalNum = parseFloat(calculateTotal) || 0;
      setConvertedTotal(formatCurrencySync(totalNum, currency));
    };

    updateCurrency();

    const handleCurrencyUpdate = () => {
      updateCurrency();
    };

    window.addEventListener('currency:updated', handleCurrencyUpdate);
    return () => {
      window.removeEventListener('currency:updated', handleCurrencyUpdate);
    };
  }, [calculateTotal]);

  const goToCheckout = () => {
    const cartData = {
      items: cartItems,
      subtotal: parseFloat(calculateTotal),
      shipping: 0,
      total: parseFloat(calculateTotal),
      itemCount: cartItems.length,
    };
    navigateToCheckout(navigate, isAuthenticated, { cartData, fromCart: true });
  };

  const handleItemClick = useCallback((item) => {
    if (loadingProduct === item.id) return; // Prevent multiple clicks
    
    setLoadingProduct(item.id);
    
    // Fetch full product details for payment page
    fetch(`${API_BASE_URL}/products/${item.id}`)
      .then(res => res.json())
      .then(productData => {
        // Prepare additional images
        const additionalImages = [];
        if (productData.frontimage) additionalImages.push(`${IMAGE_BASE}${productData.frontimage}`);
        if (productData.image1) additionalImages.push(`${IMAGE_BASE}${productData.image1}`);
        if (productData.image2) additionalImages.push(`${IMAGE_BASE}${productData.image2}`);
        if (productData.image3) additionalImages.push(`${IMAGE_BASE}${productData.image3}`);
        if (productData.image4) additionalImages.push(`${IMAGE_BASE}${productData.image4}`);
        if (additionalImages.length === 0) additionalImages.push(item.image);

        // Prepare product details for payment page
        const productDetails = {
          id: item.id,
          name: productData.title || item.name,
          price: String(productData.price || item.price),
          description: productData.details || productData.description || item.description || '',
          details: {
            material: productData.material || item.material || '',
            size: productData.size || item.size || '',
            washable: productData.washable || item.washable || 'Yes'
          },
          images: {
            mainImage: additionalImages[0],
            additionalImages
          },
          currentImageIndex: 0,
          quantity: item.quantity
        };

        // Navigate to payment page with product details
        setLoadingProduct(null);
        navigate('/payment', { state: { productDetails } });
      })
      .catch(error => {
        console.error('Error fetching product details:', error);
        // Fallback with basic information
        const productDetails = {
          id: item.id,
          name: item.name,
          price: String(item.price),
          description: item.description || '',
          details: {
            material: item.material || '',
            size: item.size || '',
            washable: item.washable || 'Yes'
          },
          images: {
            mainImage: item.image,
            additionalImages: [item.image]
          },
          currentImageIndex: 0,
          quantity: item.quantity
        };
        setLoadingProduct(null);
        navigate('/payment', { state: { productDetails } });
      });
  }, [loadingProduct, navigate]);

  return (
    <div className="min-h-screen bg-[#FEF7DD]">
      {/* Header Section */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors active:scale-95"
              >
                <FaArrowLeft className="text-gray-600 text-lg sm:text-xl" />
              </button>
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold truncate">Shopping Cart</h1>
            </div>
            {cartItems.length > 0 && (
              <div className="flex items-center gap-2">
                <div className="text-sm text-gray-500 hidden sm:block">
                  {cartItems.length} item{cartItems.length !== 1 ? 's' : ''}
                </div>
                <button
                  onClick={goToCheckout}
                  className="sm:hidden bg-[#ffb400] text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#ffa200] transition-colors active:scale-95"
                >
                  Checkout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 lg:py-8">
        {loading ? (
          <div className="space-y-4">
            <LoadingScreen text="Loading cart..." size={110} />
            {/* Loading skeleton */}
            <div className="space-y-3 sm:space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-lg shadow-sm p-3 sm:p-4 lg:p-6 animate-pulse">
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 lg:gap-6">
                    <div className="w-full sm:w-24 lg:w-32 h-32 sm:h-24 lg:h-32 bg-gray-200 rounded-lg"></div>
                    <div className="flex-1 space-y-3">
                      <div className="h-4 sm:h-5 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                        {[1, 2, 3, 4].map((j) => (
                          <div key={j} className="h-12 sm:h-16 bg-gray-200 rounded-lg"></div>
                        ))}
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="h-8 sm:h-10 w-20 sm:w-24 bg-gray-200 rounded-lg"></div>
                        <div className="h-6 sm:h-8 w-20 sm:w-24 bg-gray-200 rounded-lg"></div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="flex justify-center items-center py-12 sm:py-20">
            <div className="text-center">
              <div className="text-lg sm:text-xl text-red-600 mb-2">{error}</div>
              <button 
                onClick={fetchCartItems}
                className="text-[#ffb400] hover:text-[#ffa200] font-medium"
              >
                Try again
              </button>
            </div>
          </div>
        ) : cartItems.length > 0 ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
            {/* Cart Items Section */}
            <div className="xl:col-span-2 order-2 xl:order-1">
              <div className="mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900 mb-1 sm:mb-2">
                  Your Cart Items
                </h2>
                <p className="text-sm sm:text-base text-gray-600">
                  Click on any item to proceed to payment with full product details
                </p>
              </div>
              <div className="space-y-3 sm:space-y-4">
              {cartItems.map((item) => (
                <div 
                  key={item.id}
                  className="bg-white rounded-lg shadow-sm p-3 sm:p-4 lg:p-6 flex flex-col sm:flex-row gap-3 sm:gap-4 lg:gap-6 items-start hover:shadow-md hover:border-2 hover:border-[#ffb400]/20 transition-all duration-200 cursor-pointer group"
                  onClick={() => handleItemClick(item)}
                >
                  {/* Product Image */}
                  <div className="flex-shrink-0 w-full sm:w-24 lg:w-32">
                    <img 
                      src={item.image}
                      alt={item.name}
                      className="w-full h-32 sm:h-24 lg:h-32 object-cover rounded-lg"
                    />
                  </div>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex justify-between items-start mb-2 sm:mb-3">
                      <div className="flex-1 min-w-0 pr-2">
                        <h3 className="font-bold text-base sm:text-lg lg:text-xl text-gray-900 mb-1 sm:mb-2 group-hover:text-[#ffb400] transition-colors line-clamp-2">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="text-gray-600 text-xs sm:text-sm mb-2 sm:mb-3 line-clamp-2">{item.description}</p>
                        )}
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity hidden sm:inline">
                            Click to proceed to payment
                          </span>
                          {loadingProduct === item.id && (
                            <div className="flex items-center gap-1 text-[#ffb400]">
                              <BlueSmokeLoader size={28} text="" />
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFromCart(item.id);
                        }}
                        className="text-gray-400 hover:text-red-500 
                          transition-colors duration-200 p-1 sm:p-2 flex-shrink-0"
                      >
                        <FaTrash className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </div>
                    
                    {/* Product Specifications */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3 sm:mb-4">
                      {item.material && (
                        <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                            Material
                          </div>
                          <div className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                            {item.material}
                          </div>
                        </div>
                      )}
                      
                      {item.size && (
                        <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                          <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                            Size
                          </div>
                          <div className="text-xs sm:text-sm font-semibold text-gray-900">
                            {item.size}
                          </div>
                        </div>
                      )}
                      
                      <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                          Washable
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-gray-900">
                          {item.washable}
                        </div>
                      </div>
                      
                      <div className="bg-gray-50 rounded-lg p-2 sm:p-3">
                        <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                          Price
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-gray-900">
                          {selectedCurrency !== 'RWF' ? (
                            <div className="flex flex-col">
                              <span className="text-[10px] text-gray-500 line-through">{formatFrw(item.price)}</span>
                              <span>{formatCurrencySync(parseFloat(item.price) || 0, selectedCurrency)}</span>
                            </div>
                          ) : (
                            <span>{formatFrw(item.price)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Quantity Controls and Total */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
                      <div className="flex items-center gap-2 sm:gap-3 bg-gray-100 rounded-lg p-2">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            updateQuantity(item.id, 'decrease');
                          }}
                          className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center 
                            hover:bg-gray-200 rounded-full transition-colors font-semibold text-sm sm:text-base"
                          disabled={updatingItemId === item.id}
                        >
                          -
                        </button>
                        <span className="w-8 sm:w-12 text-center font-semibold text-sm sm:text-lg">{item.quantity}</span>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            updateQuantity(item.id, 'increase');
                          }}
                          className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center 
                            hover:bg-gray-200 rounded-full transition-colors font-semibold text-sm sm:text-base"
                          disabled={updatingItemId === item.id}
                        >
                          +
                        </button>
                      </div>
                      <div className="text-right flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-between sm:justify-end">
                        <div>
                          <div className="text-xs sm:text-sm text-gray-500 mb-1">Total</div>
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-[#ffb400]">
                            {selectedCurrency !== 'RWF' ? (
                              <div className="flex flex-col items-end">
                                <span className="text-xs sm:text-sm text-gray-500 line-through">{formatFrw(item.price * item.quantity)}</span>
                                <span>{formatCurrencySync((item.price * item.quantity), selectedCurrency)}</span>
                              </div>
                            ) : (
                              <span>{formatFrw(item.price * item.quantity)}</span>
                            )}
                          </div>
                        </div>
                        <div className="text-gray-400 group-hover:text-[#ffb400] transition-colors">
                          <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </div>

            {/* Order Summary Section */}
            <div className="xl:col-span-1 order-1 xl:order-2">
              <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 sticky top-20 xl:top-4">
                <h2 className="text-lg sm:text-xl font-bold mb-3 sm:mb-4">Order Summary</h2>
                
                <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
                  <div className="flex justify-between text-gray-600 text-sm sm:text-base">
                    <span>Subtotal ({cartItems.length} items)</span>
                    {selectedCurrency !== 'RWF' ? (
                      <div className="flex flex-col items-end">
                        <span className="text-xs line-through">{formatFrw(calculateTotal)}</span>
                        <span>{convertedTotal || formatFrw(calculateTotal)}</span>
                      </div>
                    ) : (
                      <span>{formatFrw(calculateTotal)}</span>
                    )}
                  </div>
                  <div className="flex justify-between text-gray-600 text-sm sm:text-base">
                    <span>Shipping</span>
                    <span className="text-green-600 font-medium">Free</span>
                  </div>
                  <div className="border-t pt-2 sm:pt-3 flex justify-between font-semibold text-base sm:text-lg">
                    <span>Total</span>
                    {selectedCurrency !== 'RWF' ? (
                      <div className="flex flex-col items-end">
                        <span className="text-xs line-through text-gray-500">{formatFrw(calculateTotal)}</span>
                        <span className="text-[#ffb400]">{convertedTotal || formatFrw(calculateTotal)}</span>
                      </div>
                    ) : (
                      <span className="text-[#ffb400]">{formatFrw(calculateTotal)}</span>
                    )}
                  </div>
                  {selectedCurrency !== 'RWF' && (
                    <p className="text-xs text-gray-500 text-center pt-1">
                      {currencies.find(c => c.code === selectedCurrency)?.name}
                    </p>
                  )}
                </div>

                <button
                  onClick={goToCheckout}
                  className="w-full py-2.5 sm:py-3 px-4 bg-[#ffb400] text-white font-semibold 
                    rounded-lg hover:bg-[#ffa200] transition-all duration-200
                    flex items-center justify-center gap-2 text-sm sm:text-base
                    active:scale-95 shadow-md hover:shadow-lg"
                >
                  <FaShoppingCart className="w-4 h-4" />
                  Proceed to Checkout
                </button>

                <Link
                  to="/store"
                  className="mt-3 sm:mt-4 w-full py-2.5 sm:py-3 px-4 border border-gray-300 text-gray-700 
                    font-semibold rounded-lg hover:bg-gray-50 transition-all duration-200
                    flex items-center justify-center gap-2 text-sm sm:text-base
                    active:scale-95"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        ) : (
          // Empty Cart State
          <div className="text-center py-12 sm:py-16">
            <div className="text-gray-400 mb-4">
              <FaShoppingCart className="w-12 h-12 sm:w-16 sm:h-16 mx-auto" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mb-2">Your cart is empty</h2>
            <p className="text-gray-600 mb-6 sm:mb-8 text-sm sm:text-base px-4">
              Looks like you haven't added any items to your cart yet.
            </p>
            <Link
              to="/store"
              className="inline-flex items-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 bg-[#ffb400] 
                text-white font-semibold rounded-lg hover:bg-[#ffa200] 
                transition-all duration-200 text-sm sm:text-base active:scale-95 shadow-md hover:shadow-lg"
            >
              <FaShoppingCart className="w-4 h-4" />
              Start Shopping
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;