import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaHeart, FaShoppingCart, FaEllipsisH, FaUser, FaTrash, FaHome, FaCog, FaPalette, FaStore, FaEnvelope } from 'react-icons/fa';
import Logo from "~assets/img/img-guze-menu-logo.png";
import img1 from "~assets/img/img-gitanu-png.png";
import { toast } from 'react-hot-toast';
import SearchInput from "~components/Search"
import CurrencySelector, { formatFrw } from "~components/CurrencySelector"
import { useAuth } from '~contexts/AuthContext';
import {
  API_BASE_URL,
  IMAGE_BASE,
  PRODUCT_IMAGE_BASE,
  GALLERY_IMAGE_BASE,
  HERO_IMAGE_BASE,
  BACKEND_ORIGIN,
} from '~config/api';
import {
  fetchGuestCartProducts,
  fetchGuestWishlistProducts,
  updateGuestCartQuantity,
  removeFromGuestCart,
  removeFromGuestWishlist,
} from '~utils/guestStorage';
import { handleUnauthorizedResponse } from '~utils/authSession';
import BlueSmokeLoader from '~components/BlueSmokeLoader';
import { navigateToCheckout } from '~utils/checkoutAuth';

const Navbar = () => {
  // Resolve relative media paths to backend host
  const toAbsoluteMediaUrl = (input) => {
    if (!input) return undefined;
    const url = String(input).trim();
    if (!url) return undefined;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
    if (url.startsWith('/')) return `${BACKEND_ORIGIN}${url}`;
    if (url.startsWith('logoImage/') || url.startsWith('profileImage/') || url.startsWith('memberImage/')) {
      return `${BACKEND_ORIGIN}/${url}`;
    }
    return url;
  };

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [activeSearchTab, setActiveSearchTab] = useState('all');
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAuthenticated, loading: authLoading, token: authToken } = useAuth();

  // Company logo fetched from backend public settings
  const [companyLogoUrl, setCompanyLogoUrl] = useState('');
  useEffect(() => {
    const fetchBasicSettings = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/company-settings/public/basic`);
        if (!res.ok) return;
        const data = await res.json();
        const url = data?.data?.company_logo_url || '';
        setCompanyLogoUrl(url);
      } catch {}
    };
    fetchBasicSettings();
  }, []);

  // Add useRef and useEffect for click outside handling
  const wishlistRef = useRef(null);
  const cartDropdownRef = useRef(null);
  const searchRef = useRef(null);

  // Remove the problematic click outside handler completely
  // We'll handle it with backdrop clicks instead

  // Debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch(searchQuery);
      } else {
        setSearchResults([]);
        setShowSearchDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);


  // Add this effect for keyboard support
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        if (isCartOpen) setIsCartOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isCartOpen]);

  // Ensure navbars stay fixed - prevent any movement on scroll
  useEffect(() => {
    const handleScroll = () => {
      // Force navbar to stay fixed by resetting any transform
      const navbars = document.querySelectorAll('nav[class*="fixed"]');
      navbars.forEach(nav => {
        if (nav) {
          nav.style.transform = 'translateZ(0)';
          nav.style.webkitTransform = 'translateZ(0)';
        }
      });
    };

    // Use passive listener for better performance
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('touchmove', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('touchmove', handleScroll);
    };
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const handleProfileClick = () => {
    if (isAuthenticated()) {
      navigate('/profile');
    } else {
      navigate('/login');
    }
    // Scroll to top after navigation
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (path) => {
    navigate(path);
    // Scroll to top immediately when clicking nav links
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchClick = () => {
    setIsSearchExpanded(true);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      performSearch(searchQuery);
    }
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleSearchClose = () => {
    setIsSearchExpanded(false);
    setSearchQuery('');
    setShowSearchDropdown(false);
    setSearchResults([]);
  };

  // Search function similar to Search component
  const performSearch = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }

    setIsSearchLoading(true);
    try {
      const [productsResponse, galleryResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/products/search?q=${encodeURIComponent(query)}`),
        fetch(`${API_BASE_URL}/gallery/search?q=${encodeURIComponent(query)}`)
      ]);

      const products = productsResponse.ok ? await productsResponse.json() : [];
      const galleryItems = galleryResponse.ok ? await galleryResponse.json() : [];

      // Format results
      const formattedResults = {
        products: products.map(item => ({
          id: item.id,
          type: 'product',
          title: item.title || 'Product',
          description: item.description || item.details || '',
          price: item.price,
          image: item.frontimage ? `${IMAGE_BASE}${item.frontimage}` : null,
          category: 'Store'
        })),
        gallery: galleryItems.map(item => ({
          id: item.id,
          type: 'gallery',
          title: item.title || 'Artwork',
          description: item.description || item.medium_description || '',
          price: item.price,
          image: item.frontimage ? `${IMAGE_BASE}${item.frontimage}` : null,
          artist: item.artist,
          category: 'Art Gallery'
        }))
      };

      setSearchResults(formattedResults);
      setShowSearchDropdown(true);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearchLoading(false);
    }
  };

  // Handle search result click
  const handleSearchResultClick = (result) => {
    if (result.type === 'product') {
      navigate('/store');
    } else if (result.type === 'gallery') {
      navigate('/artgallery');
    }
    setShowSearchDropdown(false);
    setSearchQuery('');
    setIsSearchExpanded(false);
  };

  // Get filtered results based on active tab
  const getFilteredSearchResults = () => {
    if (activeSearchTab === 'products') return searchResults.products || [];
    if (activeSearchTab === 'gallery') return searchResults.gallery || [];
    return [...(searchResults.products || []), ...(searchResults.gallery || [])];
  };



  const navLinks = [
    { name: "Home", path: "/", icon: FaHome },
    { name: "Services", path: "/services", icon: FaCog },
    { name: "Art Gallery", path: "/artgallery", icon: FaPalette },
    { name: "Store", path: "/store", icon: FaStore },
    { name: "Contact", path: "/contact", icon: FaEnvelope },
  ];

  const [wishlistItems, setWishlistItems] = useState([]);

  // Fetch wishlist from backend and map to product details
  const fetchWishlist = useCallback(async () => {
    if (authLoading) return;
    try {
      if (!isAuthenticated() || !authToken) {
        const items = await fetchGuestWishlistProducts(API_BASE_URL, IMAGE_BASE, img1);
        setWishlistItems(items);
        return;
      }

      const wres = await fetch(`${API_BASE_URL}/wishlist`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (handleUnauthorizedResponse(wres)) {
        logout();
        const items = await fetchGuestWishlistProducts(API_BASE_URL, IMAGE_BASE, img1);
        setWishlistItems(items);
        return;
      }
      if (!wres.ok) {
        const items = await fetchGuestWishlistProducts(API_BASE_URL, IMAGE_BASE, img1);
        setWishlistItems(items);
        return;
      }
      const wdata = await wres.json();
      const ids = Array.isArray(wdata.items) ? wdata.items : [];
      localStorage.setItem('wishlist_ids', JSON.stringify(ids));

      if (ids.length === 0) {
        setWishlistItems([]);
        return;
      }

      const pres = await fetch(`${API_BASE_URL}/products`);
      const products = await pres.json();
      const idSet = new Set(ids);
      const items = (Array.isArray(products) ? products : [])
        .filter(p => idSet.has(p.id))
        .map(p => ({
          id: p.id,
          name: p.title || 'Product',
          image: p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : img1,
          price: p.price,
          details: p.details || '',
          material: p.material || '',
          size: p.size || '',
          raw: p
        }));
      setWishlistItems(items);
    } catch {
      const items = await fetchGuestWishlistProducts(API_BASE_URL, IMAGE_BASE, img1);
      setWishlistItems(items);
    }
  }, [authLoading, authToken, isAuthenticated, logout]);

  useEffect(() => {
    if (!authLoading) fetchWishlist();
  }, [fetchWishlist, authLoading]);

  // Listen for runtime updates via custom and storage events
  useEffect(() => {
    const onWishlistUpdated = () => fetchWishlist();
    const onStorage = (e) => {
      if (e.key === 'wishlist_ids') fetchWishlist();
    };
    window.addEventListener('wishlist:updated', onWishlistUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('wishlist:updated', onWishlistUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [fetchWishlist]);

  const [cartItems, setCartItems] = useState([]);

  const fetchCart = useCallback(async () => {
    if (authLoading) return;
    try {
      if (!isAuthenticated() || !authToken) {
        const items = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE, img1);
        setCartItems(items);
        return;
      }
      const res = await fetch(`${API_BASE_URL}/cart`, { headers: { 'Authorization': `Bearer ${authToken}` } });
      if (handleUnauthorizedResponse(res)) {
        logout();
        const items = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE, img1);
        setCartItems(items);
        return;
      }
      if (!res.ok) {
        const items = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE, img1);
        setCartItems(items);
        return;
      }
      const data = await res.json();
      const rawItems = Array.isArray(data.items) ? data.items : [];
      const items = rawItems.map(p => ({
        id: p.productId,
        name: p.title || 'Product',
        image: p.frontimage ? `${IMAGE_BASE}${p.frontimage}` : img1,
        price: p.price,
        quantity: p.quantity
      }));
      setCartItems(items);
      try { localStorage.setItem('cart_ids', JSON.stringify(items.map(i => i.id))); } catch {}
    } catch {
      const items = await fetchGuestCartProducts(API_BASE_URL, IMAGE_BASE, img1);
      setCartItems(items);
    }
  }, [authLoading, authToken, isAuthenticated, logout]);

  useEffect(() => {
    if (!authLoading) fetchCart();
  }, [fetchCart, authLoading]);
  useEffect(() => {
    const onSessionCleared = () => {
      fetchCart();
      fetchWishlist();
    };
    window.addEventListener('auth:session-cleared', onSessionCleared);
    return () => window.removeEventListener('auth:session-cleared', onSessionCleared);
  }, [fetchCart, fetchWishlist]);
  useEffect(() => {
    const onCartUpdated = () => fetchCart();
    window.addEventListener('cart:updated', onCartUpdated);
    return () => window.removeEventListener('cart:updated', onCartUpdated);
  }, [fetchCart]);

  const updateQuantity = (itemId, action) => {
    const current = cartItems.find(i => i.id === itemId);
    if (!current) return;
    const nextQty = action === 'increase' ? current.quantity + 1 : Math.max(0, current.quantity - 1);

    if (!isAuthenticated() || !authToken) {
      if (nextQty === 0) {
        removeFromGuestCart(itemId);
        setCartItems(prev => prev.filter(i => i.id !== itemId));
      } else {
        updateGuestCartQuantity(itemId, nextQty);
        setCartItems(prev => prev.map(i => i.id === itemId ? { ...i, quantity: nextQty } : i));
      }
      try { window.dispatchEvent(new Event('cart:updated')); } catch {}
      return;
    }

    fetch(`${API_BASE_URL}/cart/${itemId}`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${authToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: nextQty })
    }).then(() => {
      if (nextQty === 0) {
        setCartItems(prev => {
          const next = prev.filter(i => i.id !== itemId);
          try { localStorage.setItem('cart_ids', JSON.stringify(next.map(i => i.id))); } catch {}
          return next;
        });
      } else {
        setCartItems(prev => {
          const next = prev.map(i => i.id === itemId ? { ...i, quantity: nextQty } : i);
          try { localStorage.setItem('cart_ids', JSON.stringify(next.map(i => i.id))); } catch {}
          return next;
        });
      }
      try { window.dispatchEvent(new Event('cart:updated')); } catch {}
    }).catch(() => {});
  };

  const removeFromCart = (itemId) => {
    if (!isAuthenticated() || !authToken) {
      removeFromGuestCart(itemId);
      setCartItems(prev => prev.filter(i => i.id !== itemId));
      try { window.dispatchEvent(new Event('cart:updated')); } catch {}
      return;
    }
    fetch(`${API_BASE_URL}/cart/${itemId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${authToken}` }
    }).then(() => {
      setCartItems(prev => {
        const next = prev.filter(i => i.id !== itemId);
        try { localStorage.setItem('cart_ids', JSON.stringify(next.map(i => i.id))); } catch {}
        return next;
      });
      try { window.dispatchEvent(new Event('cart:updated')); } catch {}
    }).catch(() => {});
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + (Number(item.price) * Number(item.quantity)), 0).toFixed(2);
  };

  const buildCheckoutCartData = () => ({
    items: cartItems,
    subtotal: parseFloat(calculateTotal()),
    shipping: 0,
    total: parseFloat(calculateTotal()),
    itemCount: cartItems.length,
  });

  const goToCheckout = () => {
    if (cartItems.length === 0) {
      toast.error('Your cart is empty!', {
        position: 'bottom-center',
        autoClose: 2000,
      });
      return;
    }
    navigateToCheckout(navigate, isAuthenticated, { cartData: buildCheckoutCartData(), fromCart: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [loadingProduct, setLoadingProduct] = useState(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wishlistRef.current && !wishlistRef.current.contains(event.target)) {
                setShowWishlist(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        cartDropdownRef.current && 
        !cartDropdownRef.current.contains(event.target) &&
        !event.target.closest('.cart-trigger')
      ) {
                setIsCartOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Add this effect for keyboard support
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape' && isCartOpen) {
        setIsCartOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isCartOpen]);

  const [isWishlistOpen, setIsWishlistOpen] = useState(false);


  const WishlistDropdown = () => {
    const [isMobileOrTablet, setIsMobileOrTablet] = useState(window.innerWidth < 1024);

    useEffect(() => {
      const handleResize = () => {
        setIsMobileOrTablet(window.innerWidth < 1024);
      };

      const handleClickOutside = (event) => {
        if (isMobileOrTablet && 
            wishlistRef.current && 
            !wishlistRef.current.contains(event.target)) {
          // Close wishlist dropdown
          setShowWishlist(false);
        }
      };

      const handleTouchOutside = (event) => {
        if (isMobileOrTablet && 
            wishlistRef.current && 
            !wishlistRef.current.contains(event.target)) {
          // Close wishlist dropdown
          setShowWishlist(false);
        }
      };

      // Add event listeners
      window.addEventListener('resize', handleResize);
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleTouchOutside);

      // Cleanup
      return () => {
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('touchstart', handleTouchOutside);
      };
    }, [isMobileOrTablet]);

    return (
      <>
        {/* Backdrop */}
        <div 
          className="fixed inset-0 z-guze-modal bg-black/20 backdrop-blur-[1px]"
          onClick={() => setShowWishlist(false)}
          onTouchEnd={(e) => { e.preventDefault(); setShowWishlist(false); }}
          aria-hidden="true"
        />

        {/* Modal */}
      <div 
        ref={wishlistRef}
        id="wishlist-dropdown"
        role="dialog"
        aria-modal="true"
        aria-label="Wishlist"
        className={`absolute right-0 mt-2 w-screen 
          max-w-[240px] xs:max-w-[260px] sm:max-w-[320px] md:max-w-[380px] 
          bg-white rounded-lg shadow-lg border border-gray-200 
          transition-all duration-300 transform origin-top-right
          z-guze-modal-content
          ${isMobileOrTablet ? 'touch-action-manipulation' : ''}`}
      >
        <div className="p-2 sm:p-4">
          <div className="flex justify-between items-center mb-2 sm:mb-4">
            <h3 className="text-base sm:text-lg font-semibold">Wishlist</h3>
            <span className="text-xs sm:text-sm text-gray-500">{wishlistItems.length} items</span>
          </div>

          {/* Wishlist Items (styled like cart list) */}
          <div className="max-h-[50vh] sm:max-h-[60vh] overflow-y-auto">
            {wishlistItems.length > 0 ? (
              <div className="space-y-2 sm:space-y-4">
                {wishlistItems.map((item) => (
                  <div 
                    key={item.id}
                    className="flex gap-2 sm:gap-4 p-1.5 sm:p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-all duration-200 hover:shadow-sm group"
                    onClick={() => {
                      setShowWishlist(false);
                      const additionalImages = [];
                      const p = item.raw || {};
                      if (p.frontimage) additionalImages.push(`${IMAGE_BASE}${p.frontimage}`);
                      if (p.image1) additionalImages.push(`${IMAGE_BASE}${p.image1}`);
                      if (p.image2) additionalImages.push(`${IMAGE_BASE}${p.image2}`);
                      if (p.image3) additionalImages.push(`${IMAGE_BASE}${p.image3}`);
                      if (p.image4) additionalImages.push(`${IMAGE_BASE}${p.image4}`);
                      if (additionalImages.length === 0) additionalImages.push(item.image);

                      const productDetails = {
                        id: item.id,
                        name: item.name,
                        price: String(item.price ?? ''),
                        description: item.details || '',
                        details: {
                          material: item.material || '',
                          size: item.size || ''
                        },
                        images: {
                          mainImage: additionalImages[0],
                          additionalImages
                        },
                        currentImageIndex: 0
                      };
                      navigate('/payment', { state: { productDetails } });
                    }}
                  >
                    {/* Image */}
                    <img 
                      src={item.image} 
                      alt={item.name}
                      className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-md" 
                    />
                    
                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-xs sm:text-sm truncate group-hover:text-[#ffb400] transition-colors">{item.name}</h4>
                      <p className="text-gray-500 text-xs sm:text-sm">{item.price}</p>
                      <p className="text-[10px] text-gray-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Click to view details</p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-gray-400 group-hover:text-[#ffb400] transition-colors">
                        <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    <button 
                        className="text-gray-400 hover:text-red-500 active:text-red-600 transition-colors duration-200 p-1 rounded-full hover:bg-red-50 active:bg-red-100 touch-action-manipulation -webkit-tap-highlight-color-transparent"
                        aria-label="Remove from wishlist"
                      onClick={(e) => {
                        e.stopPropagation();
                          if (!isAuthenticated() || !authToken) {
                            removeFromGuestWishlist(item.id);
                            setWishlistItems(prev => prev.filter(w => w.id !== item.id));
                            return;
                          }
                          fetch(`${API_BASE_URL}/wishlist/${item.id}`, {
                            method: 'DELETE',
                            headers: { 'Authorization': `Bearer ${authToken}` }
                          }).then(() => {
                            setWishlistItems(prev => prev.filter(w => w.id !== item.id));
                            try {
                              const cached = JSON.parse(localStorage.getItem('wishlist_ids') || '[]');
                              const next = (cached || []).filter((id) => id !== item.id);
                              localStorage.setItem('wishlist_ids', JSON.stringify(next));
                            } catch {}
                            try { window.dispatchEvent(new Event('wishlist:updated')); } catch {}
                          }).catch(() => {});
                        }}
                      >
                        <FaHeart className="w-3 h-3 sm:w-4 sm:h-4 text-[#ffb400]" />
                    </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 sm:py-8">
                <div className="text-gray-400 mb-2">
                  <FaHeart className="w-8 h-8 sm:w-12 sm:h-12 mx-auto" />
                </div>
                <p className="text-gray-500 text-sm sm:text-base">Your wishlist is empty</p>
              </div>
            )}
          </div>

          {/* Footer */}
            <div className="mt-2 sm:mt-4 pt-2 sm:pt-4 border-t border-gray-200">
                <button
              onClick={() => {
                setIsWishlistOpen(false);
                    setShowWishlist(false);
                    requestAnimationFrame(() => {
                      navigate('/wishlist');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    });
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                setIsWishlistOpen(false);
                    setShowWishlist(false);
                    requestAnimationFrame(() => {
                      navigate('/wishlist');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    });
                  }}
              className="block w-full py-2 sm:py-3 px-4 sm:px-5 bg-[#ffb400] text-white rounded-lg text-center font-medium hover:bg-[#ffa200] transition-all duration-200 text-sm sm:text-base active:bg-[#ff9500] touch-action-manipulation -webkit-tap-highlight-color-transparent cursor-pointer select-none shadow-sm hover:shadow-md active:transform active:scale-95"
                  role="button"
                  aria-label="View Wishlist"
                >
                  View All Wishlist
                </button>
              </div>
            </div>
        </div>
      </>
    );
  };

  const CartDropdown = () => {
    if (!isCartOpen) return null;

    return (
      <>
        {/* Backdrop */}
        <div 
          className="fixed inset-0 z-guze-modal bg-black/20 backdrop-blur-[1px]"
          onClick={() => setIsCartOpen(false)}
          onTouchEnd={(e) => { e.preventDefault(); setIsCartOpen(false); }}
          aria-hidden="true"
        />
        
        {/* Modal */}
    <div 
      ref={cartDropdownRef}
      id="cart-dropdown"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      className={`absolute right-0 mt-2 w-screen 
        max-w-[240px] xs:max-w-[260px] sm:max-w-[320px] md:max-w-[380px] 
        bg-white rounded-lg shadow-lg border border-gray-200 
        transition-all duration-300 transform origin-top-right
        ${isCartOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}
        z-guze-modal-content`}
    >
      <div className="p-2 sm:p-4">
        <div className="flex justify-between items-center mb-2 sm:mb-4">
          <h3 className="text-base sm:text-lg font-semibold">Shopping Cart</h3>
          <span className="text-xs sm:text-sm text-gray-500">
            {cartItems.length} items
          </span>
        </div>

        {/* Cart Items */}
        <div className="max-h-[50vh] sm:max-h-[60vh] overflow-y-auto">
          {cartItems.length > 0 ? (
            <div className="space-y-2 sm:space-y-4">
              {cartItems.map((item) => (
                <div 
                  key={item.id} 
                  className="flex gap-2 sm:gap-4 p-1.5 sm:p-2 hover:bg-gray-50 rounded-lg cursor-pointer 
                    transition-all duration-200 hover:shadow-sm group"
                  onClick={() => {
                    if (loadingProduct === item.id) return; // Prevent multiple clicks
                    
                    setLoadingProduct(item.id);
                    setIsCartOpen(false);
                    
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
                          description: productData.details || productData.description || '',
                          details: {
                            material: productData.material || '',
                            size: productData.size || '',
                            washable: productData.washable || 'Yes'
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
                          description: '',
                          details: {
                            material: '',
                            size: '',
                            washable: 'Yes'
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
                  }}
                >
                  {/* Product Image */}
                  <img 
                    src={item.image} 
                    alt={item.name}
                    className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-md" 
                  />
                  
                  {/* Product Details */}
                  <div className="flex-1 min-w-0"> {/* min-w-0 prevents text overflow */}
                    <h4 className="font-medium text-xs sm:text-sm truncate group-hover:text-[#ffb400] transition-colors">
                      {item.name}
                    </h4>
                    <p className="text-gray-500 text-xs sm:text-sm">
                      {formatFrw(item.price)} × {item.quantity}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {loadingProduct === item.id ? 'Loading...' : 'Click to proceed to payment'}
                    </p>
                    
                    {/* Quantity Controls */}
                    <div className="flex items-center gap-1 sm:gap-2 mt-1">
                      <button 
                        onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, 'decrease'); }}
                        className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center 
                          bg-gray-100 rounded-full hover:bg-gray-200 active:bg-gray-300
                          text-xs sm:text-sm font-medium
                          touch-action-manipulation
                          -webkit-tap-highlight-color-transparent
                          transition-colors duration-150"
                        aria-label="Decrease quantity"
                      >
                        -
                      </button>
                      <span className="text-xs sm:text-sm w-4 text-center font-medium">{item.quantity}</span>
                      <button 
                        onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, 'increase'); }}
                        className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center 
                          bg-gray-100 rounded-full hover:bg-gray-200 active:bg-gray-300
                          text-xs sm:text-sm font-medium
                          touch-action-manipulation
                          -webkit-tap-highlight-color-transparent
                          transition-colors duration-150"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col items-center gap-1">
                    {/* Click to Payment Arrow or Loading */}
                    {loadingProduct === item.id ? (
                      <BlueSmokeLoader size={28} text="" />
                    ) : (
                      <div className="text-gray-400 group-hover:text-[#ffb400] transition-colors">
                        <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    )}

                  {/* Remove Button */}
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeFromCart(item.id); }}
                      className="text-gray-400 hover:text-red-500 active:text-red-600
                        transition-colors duration-200 p-1 rounded-full
                        hover:bg-red-50 active:bg-red-100
                        touch-action-manipulation
                        -webkit-tap-highlight-color-transparent"
                      aria-label="Remove item from cart"
                  >
                    <FaTrash className="w-3 h-3 sm:w-4 sm:h-4" />
                  </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 sm:py-8">
              <div className="text-gray-400 mb-2">
                <FaShoppingCart className="w-8 h-8 sm:w-12 sm:h-12 mx-auto" />
              </div>
              <p className="text-gray-500 text-sm sm:text-base">Your cart is empty</p>
            </div>
          )}
        </div>

        {/* Cart Footer */}
        {cartItems.length > 0 && (
          <div className="mt-2 sm:mt-4 pt-2 sm:pt-4 border-t border-gray-200">
            <div className="flex justify-between mb-2 sm:mb-4">
              <span className="font-medium text-sm sm:text-base">Total:</span>
              <span className="font-semibold text-sm sm:text-base">
                {formatFrw(calculateTotal())}
              </span>
            </div>
            
            <div className="space-y-2 sm:space-y-3">
              <button
                onClick={() => {
                  setIsCartOpen(false);
                  
                  requestAnimationFrame(() => {
                    navigate('/cart');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  });
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  setIsCartOpen(false);
                  
                  requestAnimationFrame(() => {
                    navigate('/cart');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  });
                }}
                className="block w-full py-2 sm:py-3 px-4 sm:px-5 bg-[#ffb400] text-white 
                  rounded-lg text-center font-medium hover:bg-[#ffa200] 
                  transition-all duration-200 text-sm sm:text-base
                  active:bg-[#ff9500] touch-action-manipulation
                  -webkit-tap-highlight-color-transparent
                  cursor-pointer select-none
                  shadow-sm hover:shadow-md
                  active:transform active:scale-95"
                role="button"
                aria-label="View Cart"
              >
                View Cart
              </button>

              <button
                onClick={() => {
                  setIsCartOpen(false);
                  
                  // Add haptic feedback
                  if (window.navigator && window.navigator.vibrate) {
                    window.navigator.vibrate(50);
                  }

                  requestAnimationFrame(() => goToCheckout());
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  setIsCartOpen(false);
                  
                  // Add haptic feedback
                  if (window.navigator && window.navigator.vibrate) {
                    window.navigator.vibrate(50);
                  }

                  requestAnimationFrame(() => goToCheckout());
                }}
                className="block w-full py-2 sm:py-3 px-4 sm:px-5 bg-[#2c2c6c] text-white 
                  rounded-lg text-center font-medium hover:bg-gray-800 
                  transition-all duration-200 text-sm sm:text-base
                  active:bg-gray-900 touch-action-manipulation
                  -webkit-tap-highlight-color-transparent
                  cursor-pointer select-none
                  shadow-sm hover:shadow-md
                  active:transform active:scale-95
                  disabled:opacity-50 disabled:cursor-not-allowed
                  disabled:hover:bg-[#2c2c6c]"
                role="button"
                aria-label="Proceed to Checkout"
                disabled={cartItems.length === 0}
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
  };

  return (
    <>
      {/* Desktop Top Navbar */}
      <nav 
        className="bg-[#FEF7DD] fixed w-full top-0 z-[9999] hidden xl:block"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          width: '100%',
          willChange: 'transform',
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          overflow: 'visible',
          pointerEvents: 'auto'
        }}
      >
        <div className="max-w-[1440px] mx-auto flex justify-between items-center px-4 md:px-6 py-3">
          {/* Logo and Search Bar */}
          <div className="flex items-center gap-4 md:gap-6">
            <Link to="/" className="flex-shrink-0">
            <img className="h-8 w-auto sm:h-10 md:h-12 xl:h-14" src={toAbsoluteMediaUrl(companyLogoUrl) || Logo} alt="Logo" />
            </Link>
              <SearchInput />
          </div>

        {/* Desktop Navigation Links and Icons */}
          <div className="flex items-center gap-8">
          {navLinks.map((link) => (
          <button
              key={link.path}
                onClick={() => handleNavClick(link.path)}
              className={`text-[#000000] text-lg relative group ${
                location.pathname === link.path 
                  ? "font-semibold" 
                  : "hover:text-[#000000]"
              } transition-all duration-200`}
            >
              {link.name}
              <span className={`absolute bottom-[-4px] left-0 w-full h-[2px] bg-[#000000] transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ${
                location.pathname === link.path ? "scale-x-100" : ""
              }`}></span>
          </button>
          ))}

          {/* Currency Selector */}
          <CurrencySelector variant="desktop" />

          {/* Desktop Wishlist and Cart Icons */}
          <div className="flex items-center gap-4">
            <div className="relative">
            <button
              onClick={() => { setShowWishlist(false); navigate('/wishlist'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="relative group p-1.5 hover:bg-black/5 rounded-full 
                transition-all duration-200"
              ref={wishlistRef}
            >
              <FaHeart className="text-[#000000] text-lg group-hover:scale-110 
                transition-transform duration-200" />
              <span className="absolute -top-1 -right-1 bg-[#ffb400] text-white 
                text-[10px] w-3.5 h-3.5 rounded-full 
                flex items-center justify-center">
                {wishlistItems.length}
              </span>
            </button>
          </div>
          <div className="relative group">
            <button
              className="relative group p-1.5 hover:bg-black/5 rounded-full 
                transition-all duration-200 cart-trigger"
               onClick={() => { setIsCartOpen(false); navigate('/cart'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
               aria-label={`Go to cart with ${cartItems.length} items`}
            >
              <FaShoppingCart className="text-[#000000] text-lg 
                group-hover:scale-110 transition-transform duration-200" />
              <span className="absolute -top-1 -right-1 bg-[#ffb400] text-white 
                text-[10px] w-3.5 h-3.5 rounded-full 
                flex items-center justify-center">
                {cartItems.length}
              </span>
            </button>
          </div>
             <Link
               to={isAuthenticated() ? "/profile" : "/login"}
               className="relative group p-2 hover:bg-black/5 rounded-full transition-all duration-200"
             >
               {isAuthenticated() && user?.profile_image ? (
                 <img 
                   src={`${BACKEND_ORIGIN}/profileImage/${user.profile_image}`}
                   alt="Profile"
                   className="w-8 h-8 rounded-full object-cover group-hover:scale-110 transition-transform duration-200"
                 />
               ) : (
                 <FaUser className="text-[#000000] text-xl group-hover:scale-110 transition-transform duration-200" />
               )}
             </Link>
        </div>
        </div>
      </div>
      </nav>

      {/* Mobile Top Bar - Only Logo and Icons */}
      <nav 
        className="bg-[#FEF7DD] fixed w-full top-0 z-[9999] xl:hidden"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          width: '100%',
          willChange: 'transform',
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          paddingTop: 'env(safe-area-inset-top)',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
          overflow: 'visible',
          pointerEvents: 'auto',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <div className="flex justify-between items-center px-4 py-3">
          {/* Logo - Hidden when search is expanded */}
          {!isSearchExpanded && (
            <Link to="/" className="flex-shrink-0">
              <img className="h-8 w-auto" src={toAbsoluteMediaUrl(companyLogoUrl) || Logo} alt="Logo" />
            </Link>
          )}

          {/* Search Input - Expanded when search is clicked */}
          {isSearchExpanded && (
            <div className="flex-1 flex items-center gap-3 relative" ref={searchRef}>
              <form onSubmit={handleSearchSubmit} className="flex-1">
            <input
              type="text"
                  placeholder="Search products and artworks..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full h-10 pl-4 pr-12 text-gray-600 
                    bg-white rounded-full border border-gray-300
                    focus:outline-none focus:ring-2 focus:ring-[#2c2c6c]/20 
                    transition-all duration-200"
                  autoFocus
                />
              </form>
            <button
                onClick={handleSearchClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

              {/* Search Dropdown */}
              {showSearchDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-200 z-guze-modal-content max-h-96 overflow-hidden">
                  {/* Tab Navigation */}
                  <div className="flex border-b border-gray-200">
                    <button
                      onClick={() => setActiveSearchTab('all')}
                      className={`flex-1 px-4 py-2 text-sm font-medium ${
                        activeSearchTab === 'all' 
                          ? 'text-[#2c2c6c] border-b-2 border-[#2c2c6c]' 
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      All ({getFilteredSearchResults().length})
                    </button>
                    <button
                      onClick={() => setActiveSearchTab('products')}
                      className={`flex-1 px-4 py-2 text-sm font-medium ${
                        activeSearchTab === 'products' 
                          ? 'text-[#2c2c6c] border-b-2 border-[#2c2c6c]' 
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Store ({(searchResults.products || []).length})
                    </button>
                    <button
                      onClick={() => setActiveSearchTab('gallery')}
                      className={`flex-1 px-4 py-2 text-sm font-medium ${
                        activeSearchTab === 'gallery' 
                          ? 'text-[#2c2c6c] border-b-2 border-[#2c2c6c]' 
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      Gallery ({(searchResults.gallery || []).length})
                    </button>
          </div>
          
                  {/* Results */}
                  <div className="max-h-80 overflow-y-auto">
                    {isSearchLoading ? (
                      <div className="flex flex-col items-center justify-center py-8">
                        <BlueSmokeLoader size={72} text="Searching..." />
                      </div>
                    ) : getFilteredSearchResults().length > 0 ? (
                      getFilteredSearchResults().map((result) => (
            <button
                          key={`${result.type}-${result.id}`}
                          onClick={() => handleSearchResultClick(result)}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {result.image ? (
                              <img
                                src={result.image}
                                alt={result.title}
                                className="w-12 h-12 object-cover rounded-lg"
                  />
                ) : (
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                                <span className="text-gray-400 text-xs">
                                  {result.type === 'product' ? '📦' : '🎨'}
              </span>
                  </div>
                )}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-gray-900 truncate">{result.title}</h4>
                              <p className="text-sm text-gray-600 truncate">
                                {result.description}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs bg-[#2c2c6c]/10 text-[#2c2c6c] px-2 py-1 rounded">
                                  {result.category}
                                </span>
                                {result.price && (
                                  <span className="text-sm font-medium text-green-600">
                                    ${result.price}
                                  </span>
                                )}
                </div>
              </div>
                          </div>
            </button>
                      ))
                    ) : searchQuery ? (
                      <div className="px-4 py-8 text-center text-gray-500">
                        <p>No results found for "{searchQuery}"</p>
                        <p className="text-sm mt-1">Try different keywords</p>
                      </div>
                    ) : null}
                  </div>

                  {/* Footer */}
                  {getFilteredSearchResults().length > 0 && (
                    <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
                      <p className="text-xs text-gray-500 text-center">
                        Click on any result to view in {activeSearchTab === 'products' ? 'Store' : activeSearchTab === 'gallery' ? 'Gallery' : 'Store or Gallery'}
                      </p>
          </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mobile Icons - Hidden when search is expanded */}
          {!isSearchExpanded && (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Search Button */}
          <button 
                onClick={handleSearchClick}
                className="relative group p-1.5 hover:bg-black/5 rounded-full 
                  transition-all duration-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#000000] group-hover:scale-110 transition-transform duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

              {/* Currency Selector - Mobile */}
              <CurrencySelector variant="mobile" />
              
              {/* Wishlist Button */}
              <div className="relative">
              <button
                  onClick={() => { setShowWishlist(false); navigate('/wishlist'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="relative group p-1.5 hover:bg-black/5 rounded-full 
                    transition-all duration-200"
                  data-wishlist-trigger
                >
                  <FaHeart className="text-[#000000] text-lg group-hover:scale-110 
                  transition-transform duration-200" />
                <span className="absolute -top-1 -right-1 bg-[#ffb400] text-white 
                    text-[10px] w-3.5 h-3.5 rounded-full 
                    flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              </button>
            </div>
              
              {/* Cart Button */}
            <div className="relative group">
              <button
                className="relative group p-1.5 hover:bg-black/5 rounded-full 
                  transition-all duration-200 cart-trigger"
                onClick={() => { setIsCartOpen(false); navigate('/cart'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  ref={cartDropdownRef}
              >
                  <FaShoppingCart className="text-[#000000] text-lg group-hover:scale-110 
                    transition-transform duration-200" />
                <span className="absolute -top-1 -right-1 bg-[#ffb400] text-white 
                    text-[10px] w-3.5 h-3.5 rounded-full 
                    flex items-center justify-center">
                  {cartItems.length}
                </span>
              </button>
            </div>
              {/* Profile Button (mobile top bar) */}
              <div className="relative">
                <button
                  onClick={handleProfileClick}
                  className="relative group p-1.5 hover:bg-black/5 rounded-full transition-all duration-200"
                  aria-label={isAuthenticated() ? 'Open profile' : 'Login'}
                >
                  {isAuthenticated() && user?.profile_image ? (
                    <img
                      src={`${BACKEND_ORIGIN}/profileImage/${user.profile_image}`}
                      alt="Profile"
                      className="w-6 h-6 rounded-full object-cover group-hover:scale-110 transition-transform duration-200"
                    />
                  ) : (
                    <FaUser className="text-[#000000] text-lg group-hover:scale-110 transition-transform duration-200" />
                  )}
                </button>
              </div>
          </div>
          )}
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav 
        className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-[9999] xl:hidden"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          width: '100%',
          willChange: 'transform',
          transform: 'translateZ(0)',
          WebkitTransform: 'translateZ(0)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingLeft: 'env(safe-area-inset-left)',
          paddingRight: 'env(safe-area-inset-right)',
          overflow: 'visible',
          pointerEvents: 'auto',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <div className="flex items-center py-2 px-2">
          <div className="flex justify-around items-center flex-1">
          {navLinks.map((link) => {
            const IconComponent = link.icon;
            const isProfile = link.path === '/profile';
            const isActive = isProfile 
              ? (location.pathname === '/profile' || (!isAuthenticated() && location.pathname === '/login'))
              : location.pathname === link.path;
            
            return (
            <button 
                key={link.path}
                onClick={() => {
                  if (isProfile) {
                    handleProfileClick();
                  } else {
                    handleNavClick(link.path);
                  }
                }}
                className={`flex flex-col items-center justify-center py-2 px-3 min-w-0 flex-1 relative ${
                  isActive 
                    ? 'text-[#2c2c6c]' 
                    : 'text-gray-500 hover:text-gray-700'
                } transition-colors duration-200`}
              >
                {isProfile && isAuthenticated() && user?.profile_image ? (
                  <img 
                    src={`${BACKEND_ORIGIN}/profileImage/${user.profile_image}`}
                    alt="Profile"
                    className={`w-6 h-6 rounded-full object-cover mb-1 ${isActive ? 'ring-2 ring-[#2c2c6c]' : ''}`}
                  />
                ) : (
                  <IconComponent className={`text-lg mb-1 ${isActive ? 'text-[#2c2c6c]' : 'text-gray-500'}`} />
                )}
                <span className="text-xs font-medium truncate">{link.name}</span>
                {isActive && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-[#2c2c6c] rounded-full"></div>
                )}
            </button>
            );
          })}
          </div>

          {/* Profile button placed on the right side of bottom nav */}
          <div className="ml-2 pr-1">
            <button
              onClick={handleProfileClick}
              className="p-2 bg-white rounded-full hover:bg-gray-50 shadow-sm border border-gray-100"
              aria-label={isAuthenticated() ? 'Open profile' : 'Login'}
            >
              {isAuthenticated() && user?.profile_image ? (
                <img
                  src={`${BACKEND_ORIGIN}/profileImage/${user.profile_image}`}
                  alt="Profile"
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <FaUser className="text-gray-700 text-base" />
              )}
            </button>
          </div>
        </div>
    </nav>
    </>
  );
};

export default Navbar;